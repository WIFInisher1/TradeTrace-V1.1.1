
import { auth, storage, db } from './firebase';
import { ref, uploadString, getDownloadURL, deleteObject } from 'firebase/storage';
import { doc, setDoc, deleteDoc, serverTimestamp, updateDoc, getDocs, collection, query, orderBy, limit, onSnapshot, where, writeBatch, arrayUnion, arrayRemove } from 'firebase/firestore';
import { Journal, TradeEntry, Trade } from '../types';

// USER METRICS & SYNC
async function updateUserFileStats(uid: string) {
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

  const allFilesSnapshot = await getDocs(filesRef);
  
  const userDocRef = doc(db, 'users', uid);
  await updateDoc(userDocRef, {
    totalFiles: allFilesSnapshot.size,
    latestFile: latestFile,
    lastSyncAt: serverTimestamp()
  });
}

export async function toggleFavoriteAsset(asset: string, isFavorite: boolean) {
  const user = auth.currentUser;
  if (!user) return;
  
  const userRef = doc(db, 'users', user.uid);
  await updateDoc(userRef, {
    favouriteAssets: isFavorite ? arrayUnion(asset) : arrayRemove(asset)
  });
}

// FILE OPERATIONS
export async function uploadFileAndSync(fileId: string, base64Data: string, metadata: { notes?: string; aiSummary?: string }) {
  const user = auth.currentUser;
  if (!user) throw new Error("User not authenticated");

  const storagePath = `user_uploads/${user.uid}/${fileId}`;
  const storageRef = ref(storage, storagePath);
  
  await uploadString(storageRef, base64Data, 'data_url');
  const downloadURL = await getDownloadURL(storageRef);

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

  await updateUserFileStats(user.uid);
  return downloadURL;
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

  const fileDocRef = doc(db, 'users', user.uid, 'files', fileId);
  await deleteDoc(fileDocRef);
  await updateUserFileStats(user.uid);
}

export async function updateFileMetadata(fileId: string, metadata: { notes?: string; aiSummary?: string }) {
  const user = auth.currentUser;
  if (!user) return;

  const fileDocRef = doc(db, 'users', user.uid, 'files', fileId);
  await setDoc(fileDocRef, {
    ...metadata,
    updatedAt: serverTimestamp()
  }, { merge: true });
  
  await updateUserFileStats(user.uid);
}

// JOURNAL OPERATIONS
export function subscribeToJournals(callback: (journals: Journal[]) => void) {
  const user = auth.currentUser;
  if (!user) return () => {};

  const q = query(collection(db, 'users', user.uid, 'journals'), orderBy('createdAt', 'desc'));
  return onSnapshot(q, (snapshot) => {
    const journals = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Journal));
    callback(journals);
  });
}

export async function createJournal(name: string, initialBalance: number, strategyDescription: string = '') {
  const user = auth.currentUser;
  if (!user) throw new Error("Unauthenticated");

  const journalId = Math.random().toString(36).substr(2, 9);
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
}

export async function updateJournalStrategy(journalId: string, strategyDescription: string) {
  const user = auth.currentUser;
  if (!user) throw new Error("Unauthenticated");

  const journalDoc = doc(db, 'users', user.uid, 'journals', journalId);
  await updateDoc(journalDoc, { strategyDescription });
}

export async function updateJournalName(journalId: string, name: string) {
  const user = auth.currentUser;
  if (!user) throw new Error("Unauthenticated");

  const journalDoc = doc(db, 'users', user.uid, 'journals', journalId);
  await updateDoc(journalDoc, { name });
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

  const q = query(collection(db, 'users', user.uid, 'entries'), where('journalId', '==', journalId));
  return onSnapshot(q, (snapshot) => {
    const entries: Record<string, TradeEntry> = {};
    snapshot.docs.forEach(d => {
      const data = d.data() as TradeEntry;
      entries[data.date] = { ...data, id: d.id };
    });
    callback(entries);
  });
}

export async function deleteTrade(tradeId: string) {
  const user = auth.currentUser;
  if (!user) return;

  // Delete from granular Trade collection
  const tradeDoc = doc(db, 'users', user.uid, 'Trade', tradeId);
  await deleteDoc(tradeDoc);
}

export async function saveTradeEntry(entry: TradeEntry) {
  const user = auth.currentUser;
  if (!user) throw new Error("Unauthenticated");

  const entryDoc = doc(db, 'users', user.uid, 'entries', entry.id);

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
}
