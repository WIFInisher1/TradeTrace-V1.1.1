
import { auth, storage, db } from './firebase';
import { ref, uploadString, getDownloadURL, deleteObject } from 'firebase/storage';
import { doc, getDoc, setDoc, deleteDoc, serverTimestamp, updateDoc, getDocs, collection, query, orderBy, limit, onSnapshot, where, writeBatch, arrayUnion, arrayRemove, increment } from 'firebase/firestore';
import { Journal, TradeEntry, Trade, MonthlyReport } from '../types';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// USER METRICS & SYNC
async function updateUserFileStats(uid: string, fileCountDelta: number = 0) {
  const path = `users/${uid}`;
  try {
    const filesRef = collection(db, 'users', uid, 'files');
    const q = query(filesRef, orderBy('uploadedAt', 'desc'), limit(1));
    const querySnapshot = await getDocs(q);
    
    let latestFile = null;
    if (!querySnapshot.empty) {
      const docData = querySnapshot.docs[0].data();
      latestFile = {
        id: querySnapshot.docs[0].id,
        url: docData.url,
        uploadedAt: docData.uploadedAt,
        name: docData.name
      };
    }

    const userDocRef = doc(db, 'users', uid);
    const updateData: any = {
      latestFile: latestFile,
      lastSyncAt: serverTimestamp()
    };

    if (fileCountDelta !== 0) {
      updateData.totalFiles = increment(fileCountDelta);
    }

    await setDoc(userDocRef, updateData, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function toggleFavoriteAsset(asset: string, isFavorite: boolean) {
  const user = auth.currentUser;
  if (!user) return;
  
  const path = `users/${user.uid}`;
  try {
    const userRef = doc(db, 'users', user.uid);
    await updateDoc(userRef, {
      favouriteAssets: isFavorite ? arrayUnion(asset) : arrayRemove(asset)
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function uploadFileAndSync(fileId: string, base64Data: string, metadata: { notes?: string; aiSummary?: string }) {
  const user = auth.currentUser;
  if (!user) throw new Error("User not authenticated");

  const storagePath = `user_uploads/${user.uid}/${fileId}`;
  const storageRef = ref(storage, storagePath);
  
  try {
    await uploadString(storageRef, base64Data, 'data_url');
    const downloadURL = await getDownloadURL(storageRef);

    const path = `users/${user.uid}/files/${fileId}`;
    const fileDocRef = doc(db, 'users', user.uid, 'files', fileId);
    await setDoc(fileDocRef, {
      url: downloadURL,
      storagePath,
      notes: metadata.notes || "",
      aiSummary: metadata.aiSummary || "",
      uploadedAt: serverTimestamp(),
      name: fileId,
      userId: user.uid,
      mimeType: base64Data.split(';')[0].split(':')[1] || 'image/png'
    });

    await updateUserFileStats(user.uid, 1);
    return downloadURL;
  } catch (error) {
    console.error("Upload or AI analysis failed", error);
    if (error instanceof Error && error.message.includes('permission')) {
      handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}/files/${fileId}`);
    }
    throw error;
  }
}

export async function deleteFileAndSync(fileId: string) {
  const user = auth.currentUser;
  if (!user) return;

  const storagePath = `user_uploads/${user.uid}/${fileId}`;
  const storageRef = ref(storage, storagePath);
  
  try {
    await deleteObject(storageRef);
  } catch (e) {
    console.warn("Storage file not found or already deleted", e);
  }

  const path = `users/${user.uid}/files/${fileId}`;
  try {
    const fileDocRef = doc(db, 'users', user.uid, 'files', fileId);
    await deleteDoc(fileDocRef);
    await updateUserFileStats(user.uid, -1);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function updateFileMetadata(fileId: string, metadata: { notes?: string; aiSummary?: string }) {
  const user = auth.currentUser;
  if (!user) return;

  const path = `users/${user.uid}/files/${fileId}`;
  try {
    const fileDocRef = doc(db, 'users', user.uid, 'files', fileId);
    await setDoc(fileDocRef, {
      ...metadata,
      updatedAt: serverTimestamp()
    }, { merge: true });
    
    await updateUserFileStats(user.uid, 0);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// JOURNAL OPERATIONS
export function subscribeToJournals(callback: (journals: Journal[]) => void) {
  const user = auth.currentUser;
  if (!user) return () => {};

  const path = `users/${user.uid}/journals`;
  const q = query(collection(db, 'users', user.uid, 'journals'), orderBy('createdAt', 'desc'));
  return onSnapshot(q, (snapshot) => {
    const journals = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Journal));
    callback(journals);
  }, (error) => {
    handleFirestoreError(error, OperationType.LIST, path);
  });
}

export async function createJournal(name: string, initialBalance: number, strategyDescription: string = '') {
  const user = auth.currentUser;
  if (!user) throw new Error("Unauthenticated");

  const journalId = Math.random().toString(36).substr(2, 9);
  const path = `users/${user.uid}/journals/${journalId}`;
  try {
    const journalDoc = doc(db, 'users', user.uid, 'journals', journalId);
    
    const journalData: Journal = {
      id: journalId,
      name,
      initialBalance,
      strategyDescription,
      createdAt: new Date().toISOString(),
    };

    await setDoc(journalDoc, journalData);
    return journalId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateJournalStrategy(journalId: string, strategyDescription: string) {
  const user = auth.currentUser;
  if (!user) throw new Error("Unauthenticated");

  const path = `users/${user.uid}/journals/${journalId}`;
  try {
    const journalDoc = doc(db, 'users', user.uid, 'journals', journalId);
    await updateDoc(journalDoc, { strategyDescription });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateJournalName(journalId: string, name: string) {
  const user = auth.currentUser;
  if (!user) throw new Error("Unauthenticated");

  const path = `users/${user.uid}/journals/${journalId}`;
  try {
    const journalDoc = doc(db, 'users', user.uid, 'journals', journalId);
    await updateDoc(journalDoc, { name });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteJournal(journalId: string) {
  const user = auth.currentUser;
  if (!user) return;

  const entriesRef = collection(db, 'users', user.uid, 'entries');
  const q = query(entriesRef, where('journalId', '==', journalId));
  const snapshot = await getDocs(q);
  
  const batch = writeBatch(db);
  
  // Cascade Deletion
  for (const entryDoc of snapshot.docs) {
    const entry = entryDoc.data() as TradeEntry;
    
    if (entry.trades) {
      for (const trade of entry.trades) {
        // 1. Delete granular Trade document
        batch.delete(doc(db, 'users', user.uid, 'Trade', trade.id));
        
        // 2. Delete linked Partials
        trade.partials?.forEach(p => {
          batch.delete(doc(db, 'users', user.uid, 'PartialProfit', p.id));
        });
        
        // 3. Delete linked Stop Loss levels
        trade.stopLossHistory?.forEach(sl => {
          batch.delete(doc(db, 'users', user.uid, 'StopLossLevel', sl.id));
        });

        // 4. Delete Storage Artifacts
        if (trade.screenshot) {
          // Note: deleteFileAndSync handles its own async storage and firestore file doc deletion
          await deleteFileAndSync(trade.id);
        }
      }
    }
    // 5. Delete Entry document
    batch.delete(entryDoc.ref);
  }

  await batch.commit();
  
  // 6. Delete Journal document
  await deleteDoc(doc(db, 'users', user.uid, 'journals', journalId));
}

// TRADE ENTRY OPERATIONS
export function subscribeToEntries(journalId: string, callback: (entries: Record<string, TradeEntry>) => void) {
  const user = auth.currentUser;
  if (!user) return () => {};

  const path = `users/${user.uid}/entries`;
  const q = query(collection(db, 'users', user.uid, 'entries'), where('journalId', '==', journalId));
  return onSnapshot(q, (snapshot) => {
    const entries: Record<string, TradeEntry> = {};
    snapshot.docs.forEach(d => {
      const data = d.data() as TradeEntry;
      entries[data.date] = { ...data, id: d.id };
    });
    callback(entries);
  }, (error) => {
    handleFirestoreError(error, OperationType.LIST, path);
  });
}

export async function deleteTrade(tradeId: string) {
  const user = auth.currentUser;
  if (!user) return;

  const path = `users/${user.uid}/Trade/${tradeId}`;
  try {
    // Delete from granular Trade collection
    const tradeDoc = doc(db, 'users', user.uid, 'Trade', tradeId);
    await deleteDoc(tradeDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// MONTHLY REPORT OPERATIONS
export async function saveMonthlyReport(report: MonthlyReport) {
  const user = auth.currentUser;
  if (!user) throw new Error("Unauthenticated");

  const path = `users/${user.uid}/journals/${report.journalId}/monthlyReports/${report.yearMonth}`;
  try {
    const reportRef = doc(db, 'users', user.uid, 'journals', report.journalId, 'monthlyReports', report.yearMonth);
    await setDoc(reportRef, {
      ...report,
      generatedAt: new Date().toISOString()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function getMonthlyReport(journalId: string, yearMonth: string): Promise<MonthlyReport | null> {
  const user = auth.currentUser;
  if (!user) return null;

  const path = `users/${user.uid}/journals/${journalId}/monthlyReports/${yearMonth}`;
  try {
    const reportRef = doc(db, 'users', user.uid, 'journals', journalId, 'monthlyReports', yearMonth);
    const docSnap = await getDoc(reportRef);
    
    if (docSnap.exists()) {
      return { id: docSnap.id, ...docSnap.data() } as MonthlyReport;
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
    return null;
  }
}

export async function saveTradeEntry(entry: TradeEntry) {
  const user = auth.currentUser;
  if (!user) throw new Error("Unauthenticated");

  const entryPath = `users/${user.uid}/entries/${entry.id}`;
  const entryDoc = doc(db, 'users', user.uid, 'entries', entry.id);

  try {
    // If there are no trades recorded in this entry, delete the entire entry document
    if (!entry.trades || entry.trades.length === 0) {
      await deleteDoc(entryDoc);
      return;
    }

    const batch = writeBatch(db);

    // 1. Save the main Entry document
    batch.set(entryDoc, {
      ...entry,
      updatedAt: serverTimestamp()
    });

    // 2. Sync individual Trade documents as per user schema
    entry.trades.forEach(trade => {
      const tradeDoc = doc(db, 'users', user.uid, 'Trade', trade.id);
      batch.set(tradeDoc, {
        ...trade,
        updatedAt: serverTimestamp()
      });

      // Sync Partials to their own collection
      trade.partials?.forEach(partial => {
        const pDoc = doc(db, 'users', user.uid, 'PartialProfit', partial.id);
        batch.set(pDoc, { ...partial, tradeId: trade.id, updatedAt: serverTimestamp() });
      });

      // Sync SL Levels to their own collection
      trade.stopLossHistory?.forEach(sl => {
        const slDoc = doc(db, 'users', user.uid, 'StopLossLevel', sl.id);
        batch.set(slDoc, { ...sl, tradeId: trade.id, updatedAt: serverTimestamp() });
      });
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, entryPath);
  }
}
