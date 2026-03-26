
import React, { useState } from 'react';
import { auth, db } from '../services/firebase';
import { updateProfile, deleteUser, signOut } from 'firebase/auth';
import { doc, updateDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { X, User, Mail, LogOut, Trash2, AlertTriangle, Target, Clock, Save, Crown, Zap, Star, ArrowRight } from 'lucide-react';
import { Button } from './Button';

interface ProfileModalProps {
  onClose: () => void;
  userData: {
    name: string;
    email: string;
    subscription: string;
    tradingStyle?: string;
  };
  onRefresh: () => void;
  onShowLanding: () => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({ onClose, userData, onRefresh, onShowLanding }) => {
  const [name, setName] = useState(userData.name);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleUpdate = async () => {
    if (!name.trim()) return;
    setIsSaving(true);
    setError(null);
    try {
      const user = auth.currentUser;
      if (user) {
        await updateProfile(user, { displayName: name });
        await updateDoc(doc(db, 'users', user.uid), { 
          name,
          lastProfileUpdate: serverTimestamp()
        });
        onRefresh();
      }
    } catch (err: any) {
      setError(err.message || "Failed to update profile.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      onClose();
    } catch (err: any) {
      setError(err.message || "Failed to sign out.");
    }
  };

  const handleDeleteAccount = async () => {
    const user = auth.currentUser;
    if (!user) return;
    setIsDeleting(true);
    setError(null);
    try {
      await deleteDoc(doc(db, 'users', user.uid));
      await deleteUser(user);
      onClose();
    } catch (err: any) {
      if (err.code === 'auth/requires-recent-login') {
        setError("Security: Re-authentication required. Please log out and log back in to delete your account.");
      } else {
        setError(err.message || "Failed to delete account.");
      }
      setIsDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md animate-in fade-in duration-300">
      <div className="bg-slate-900 border border-slate-800 rounded-[2.5rem] w-full max-w-lg shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 max-h-[95vh] flex flex-col">
        <div className="p-8 border-b border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-blue-600/20 rounded-2xl">
              <User className="w-6 h-6 text-blue-500" />
            </div>
            <div>
              <h2 className="text-2xl font-black text-white uppercase italic tracking-tight">Trader <span className="text-blue-500">Identity</span></h2>
              <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">Your professional profile</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 bg-slate-800 hover:bg-slate-700 rounded-xl text-slate-400 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-8 space-y-6 overflow-y-auto flex-1 custom-scrollbar">
          {error && (
            <div className="p-4 bg-rose-500/10 border border-rose-500/20 rounded-2xl text-rose-500 text-xs flex items-start gap-3">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-2">
            <div className="flex justify-between items-center ml-1">
              <label className="text-[10px] text-slate-500 uppercase font-black tracking-widest">Display Name</label>
              {name !== userData.name && (
                <button onClick={handleUpdate} className="text-[10px] text-blue-500 font-black uppercase hover:underline">
                  Save Changes
                </button>
              )}
            </div>
            <div className="relative group">
              <User className="absolute left-4 top-4 w-5 h-5 text-slate-500 group-focus-within:text-blue-500 transition-colors" />
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-2xl pl-12 pr-4 py-4 text-white font-bold focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                placeholder="John Doe"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] text-slate-500 uppercase font-black ml-1 tracking-widest">Account Email</label>
            <div className="relative">
              <Mail className="absolute left-4 top-4 w-5 h-5 text-slate-700" />
              <input
                type="email"
                disabled
                value={userData.email}
                className="w-full bg-slate-950 border border-slate-800 rounded-2xl pl-12 pr-4 py-4 text-slate-500 font-medium cursor-not-allowed opacity-60"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] text-slate-500 uppercase font-black ml-1 tracking-widest">Current Plan</label>
            <button 
              onClick={onShowLanding}
              className={`w-full relative group p-4 rounded-2xl border flex items-center justify-between transition-all hover:scale-[1.01] active:scale-[0.99] ${
                userData.subscription === 'basic plan' 
                  ? 'bg-blue-600/10 border-blue-500/30 hover:border-blue-500/50' 
                  : 'bg-amber-500/10 border-amber-500/30 hover:border-amber-500/50'
              }`}
            >
              <div className="flex items-center gap-4">
                <div className={`p-2 rounded-xl ${
                  userData.subscription === 'basic plan' 
                    ? 'bg-blue-600/20 text-blue-500' 
                    : 'bg-amber-500/20 text-amber-500'
                }`}>
                  {userData.subscription === 'pro plan' ? <Crown className="w-5 h-5" /> : <Zap className="w-5 h-5" />}
                </div>
                <div className="text-left">
                  <p className="text-sm font-black text-white uppercase tracking-tight">
                    {userData.subscription === 'pro plan' ? 'Pro Trader' : 
                     userData.subscription === 'basic plan' ? 'Basic Plan' : 
                     'No Subscription'}
                  </p>
                  <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">
                    {userData.subscription}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 text-[10px] font-black text-slate-500 uppercase tracking-widest group-hover:text-white transition-colors">
                Manage
                <ArrowRight className="w-3 h-3" />
              </div>
            </button>
          </div>
        </div>

        <div className="p-8 border-t border-slate-800 flex flex-col gap-6 shrink-0">
          <Button 
            onClick={handleSignOut} 
            variant="secondary"
            className="w-full py-5 text-sm uppercase tracking-widest font-black bg-slate-800 hover:bg-slate-700 border border-slate-700"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </Button>

          <div className="flex items-center justify-center">
            {!showConfirmDelete ? (
              <button 
                onClick={() => setShowConfirmDelete(true)}
                className="text-xs font-bold text-rose-500/50 hover:text-rose-500 uppercase tracking-widest transition-colors flex items-center gap-2"
              >
                <Trash2 className="w-3 h-3" />
                Terminate Account
              </button>
            ) : (
              <div className="w-full p-6 bg-rose-500/5 border border-rose-500/10 rounded-3xl space-y-4 animate-in slide-in-from-top-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3 text-rose-500">
                    <AlertTriangle className="w-5 h-5" />
                    <p className="text-xs font-black uppercase tracking-widest">Confirm Termination</p>
                  </div>
                  <button onClick={() => setShowConfirmDelete(false)} className="text-slate-500 hover:text-white"><X className="w-4 h-4"/></button>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed font-medium">
                  Termination will wipe all journals, equity curves, and cloud artifacts. This is final.
                </p>
                <Button 
                  variant="danger" 
                  className="w-full h-10 text-xs uppercase font-black" 
                  onClick={handleDeleteAccount}
                  isLoading={isDeleting}
                >
                  Finalize Wipe
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
