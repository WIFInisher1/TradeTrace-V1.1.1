
import React, { useState, useEffect } from 'react';
import { X, Book, Save, Loader2, Edit3, Pencil, Check } from 'lucide-react';
import { Journal } from '../types';
import { Button } from './Button';
import { updateJournalStrategy, updateJournalName } from '../services/syncService';

interface StrategyModalProps {
  journal: Journal;
  onClose: () => void;
}

export const StrategyModal: React.FC<StrategyModalProps> = ({ journal, onClose }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [isRenaming, setIsRenaming] = useState(false);
  const [description, setDescription] = useState(journal.strategyDescription || '');
  const [journalName, setJournalName] = useState(journal.name);
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      if (description !== journal.strategyDescription) {
        await updateJournalStrategy(journal.id, description);
      }
      if (journalName !== journal.name) {
        await updateJournalName(journal.id, journalName);
      }
      setIsEditing(false);
      setIsRenaming(false);
    } catch (err) {
      console.error("Failed to update strategy", err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto custom-scrollbar">
        <div className="flex items-center justify-between p-6 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-600/20 rounded-lg">
              <Book className="w-5 h-5 text-blue-500" />
            </div>
            <div>
              {isRenaming ? (
                <div className="flex items-center gap-2">
                  <input 
                    autoFocus
                    type="text"
                    value={journalName}
                    onChange={(e) => setJournalName(e.target.value)}
                    className="bg-slate-950 border border-slate-700 rounded px-3 py-1.5 text-base font-bold text-white focus:ring-2 focus:ring-blue-500 outline-none w-64"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSave();
                      if (e.key === 'Escape') {
                        setJournalName(journal.name);
                        setIsRenaming(false);
                      }
                    }}
                  />
                  <button onClick={handleSave} className="p-2 bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20 rounded-lg transition-colors">
                    <Check className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2 group">
                  <h2 
                    className="text-xl font-bold text-white cursor-pointer hover:text-blue-400 transition-colors"
                    onClick={() => setIsRenaming(true)}
                  >
                    {journal.name}
                  </h2>
                  <button 
                    onClick={() => setIsRenaming(true)}
                    className="p-1 text-slate-600 hover:text-blue-400 opacity-0 group-hover:opacity-100 transition-all"
                    title="Rename Strategy"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
              <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Strategy Description</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-8">
          {isEditing ? (
            <div className="space-y-4">
              <textarea
                autoFocus
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe your edge, entry criteria, risk rules, and psychological anchors..."
                className="w-full h-64 bg-slate-950 border border-slate-800 rounded-xl p-4 text-slate-200 focus:ring-2 focus:ring-blue-500 outline-none transition-all resize-none custom-scrollbar"
              />
              <div className="flex justify-end gap-3">
                <Button variant="ghost" onClick={() => setIsEditing(false)}>Cancel</Button>
                <Button onClick={handleSave} isLoading={isSaving}>
                  <Save className="w-4 h-4" />
                  Save Strategy
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="bg-slate-950/50 border border-slate-800 rounded-xl p-6 min-h-[200px] max-h-[400px] overflow-y-auto custom-scrollbar">
                {description ? (
                  <p className="text-slate-300 whitespace-pre-wrap leading-relaxed">{description}</p>
                ) : (
                  <div className="flex flex-col items-center justify-center py-12 text-slate-600 italic">
                    <Book className="w-12 h-12 mb-4 opacity-20" />
                    <p>No strategy documented yet.</p>
                  </div>
                )}
              </div>
              <div className="flex justify-end">
                <Button variant="ghost" onClick={() => setIsEditing(true)} className="gap-2">
                  <Edit3 className="w-4 h-4" />
                  Edit Description
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
