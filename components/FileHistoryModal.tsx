
import React, { useEffect, useState } from 'react';
import { db, auth } from '../services/firebase';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { X, FileText, ExternalLink, Calendar, Search, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import { deleteFileAndSync } from '../services/syncService';
import { ConfirmationModal } from './ConfirmationModal';

interface FileRecord {
  id: string;
  url: string;
  notes: string;
  aiSummary: string;
  uploadedAt: any;
}

export const FileHistoryModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [files, setFiles] = useState<FileRecord[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [fileToDelete, setFileToDelete] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const user = auth.currentUser;
    if (!user) return;

    const q = query(
      collection(db, 'users', user.uid, 'files'),
      orderBy('uploadedAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as FileRecord[];
      setFiles(docs);
    });

    return () => unsubscribe();
  }, []);

  const filteredFiles = files.filter(f => 
    f.notes?.toLowerCase().includes(searchTerm.toLowerCase()) || 
    f.aiSummary?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const confirmDeleteFile = async () => {
    if (!fileToDelete) return;
    setIsDeleting(true);
    try {
      await deleteFileAndSync(fileToDelete);
      setFileToDelete(null);
    } catch (err) {
      console.error("Delete failed", err);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md animate-in fade-in duration-300">
      {fileToDelete && (
        <ConfirmationModal
          title="Delete Artifact?"
          message="Are you sure you want to delete this artifact permanently? This action cannot be undone."
          onConfirm={confirmDeleteFile}
          onCancel={() => setFileToDelete(null)}
          isLoading={isDeleting}
        />
      )}
      <div className="bg-slate-900 border border-slate-800 rounded-[2.5rem] w-full max-w-4xl max-h-[85vh] shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
        <div className="p-8 border-b border-slate-800 flex items-center justify-between bg-slate-900/50">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-emerald-600/20 rounded-2xl">
              <FileText className="w-6 h-6 text-emerald-500" />
            </div>
            <div>
              <h2 className="text-2xl font-black text-white uppercase italic">File <span className="text-emerald-500">History</span></h2>
              <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">Documented Strategy Artifacts</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 bg-slate-800 hover:bg-slate-700 rounded-xl text-slate-400 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 bg-slate-950/50 border-b border-slate-800">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
            <input 
              type="text"
              placeholder="Search through notes or AI summaries..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-2xl pl-12 pr-4 py-4 text-white font-medium focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar p-8 space-y-6">
          {filteredFiles.length === 0 ? (
            <div className="py-20 text-center">
              <FileText className="w-16 h-16 text-slate-800 mx-auto mb-4" />
              <p className="text-slate-500 font-bold uppercase tracking-widest">No documentation found</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {filteredFiles.map(file => (
                <div key={file.id} className="bg-slate-900 border border-slate-800 rounded-3xl p-6 flex items-start gap-6 hover:border-emerald-500/30 transition-all group">
                  <div className="w-32 h-32 rounded-2xl overflow-hidden bg-slate-950 flex-shrink-0 border border-slate-800">
                    <img src={file.url} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" alt="Artifact" />
                  </div>
                  <div className="flex-1 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-widest">
                        <Calendar className="w-3 h-3" />
                        {file.uploadedAt ? format(file.uploadedAt.toDate(), 'PPP p') : 'Syncing...'}
                      </div>
                      <div className="flex items-center gap-2">
                        <a href={file.url} target="_blank" rel="noreferrer" className="p-2 bg-slate-800 hover:bg-emerald-600 rounded-xl text-slate-400 hover:text-white transition-all">
                          <ExternalLink className="w-4 h-4" />
                        </a>
                        <button 
                          onClick={() => setFileToDelete(file.id)}
                          className="p-2 bg-slate-800 hover:bg-rose-600 rounded-xl text-slate-400 hover:text-white transition-all"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    {file.notes && (
                      <p className="text-sm text-slate-300 font-medium line-clamp-2">"{file.notes}"</p>
                    )}
                    {file.aiSummary && (
                      <div className="flex items-center gap-2 bg-emerald-500/5 border border-emerald-500/10 px-3 py-1.5 rounded-lg w-fit">
                        <span className="text-[10px] font-black text-emerald-500 uppercase tracking-widest">AI SUMMARY</span>
                        <span className="text-xs text-emerald-200/70 font-medium">{file.aiSummary}</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
