
import React, { useState, useEffect, useMemo } from 'react';
import { Plus, TrendingUp, BookOpen, AlertCircle, Trash2, Wallet, LogOut, User as UserIcon, Loader2, Book, Pencil, Check, MessageSquare } from 'lucide-react';
import { Logo } from './components/Logo';
import { Journal, TradeEntry, Trade, UserProfile } from './types';
import { Button } from './components/Button';
import { JournalCalendar } from './components/JournalCalendar';
import { JournalInsightsModal } from './components/JournalInsightsModal';
import { StrategyModal } from './components/StrategyModal';
import { Auth } from './components/Auth';
import { ProfileModal } from './components/ProfileModal';
import { SupportModal } from './components/SupportModal';
import { FAQ } from './components/FAQ';
import { CancelSubscriptionInfo } from './components/CancelSubscriptionInfo';
import { StrategyLeaderboard } from './components/StrategyLeaderboard';
import { SubscriptionLanding } from './components/SubscriptionLanding';
import LandingPage from './components/LandingPage';
import { auth, db } from './services/firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, onSnapshot, collection } from 'firebase/firestore';
import { subscribeToJournals, createJournal, deleteJournal } from './services/syncService';

const StrategyInsightsIcon = ({ className }: { className?: string }) => (
  <svg 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2" 
    strokeLinecap="round" 
    strokeLinejoin="round" 
    className={className}
  >
    <circle cx="11" cy="11" r="8" />
    <line x1="21" y1="21" x2="16.65" y2="16.65" />
    <path d="M7 12l2-2 3 3 4-4" />
    <circle cx="7" cy="12" r="1" fill="currentColor" stroke="none" />
    <circle cx="9" cy="10" r="1" fill="currentColor" stroke="none" />
    <circle cx="12" cy="13" r="1" fill="currentColor" stroke="none" />
    <circle cx="16" cy="9" r="1" fill="currentColor" stroke="none" />
  </svg>
);

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [firestoreUser, setFirestoreUser] = useState<UserProfile | null>(null);
  const [isProfileLoaded, setIsProfileLoaded] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);
  const [showProfile, setShowProfile] = useState(false);
  const [showLanding, setShowLanding] = useState(false); // This is specifically for explicitly showing the SubscriptionLanding (pricing/manage)
  const [showSupport, setShowSupport] = useState(false);
  const [showFAQ, setShowFAQ] = useState(false);
  const [showCancelInfo, setShowCancelInfo] = useState(false);

  const [journals, setJournals] = useState<Journal[]>([]);
  const [allEntries, setAllEntries] = useState<TradeEntry[]>([]);
  const [activeJournalId, setActiveJournalId] = useState<string | null>(null);
  const [insightsJournalId, setInsightsJournalId] = useState<string | null>(null);
  const [strategyJournalId, setStrategyJournalId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [newJournalName, setNewJournalName] = useState('');
  const [initialBalance, setInitialBalance] = useState<string>('10000');
  const [strategyDescription, setStrategyDescription] = useState('');
  const [journalToDelete, setJournalToDelete] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [showSuccess, setShowSuccess] = useState(window.location.pathname === '/success' || window.location.search.includes('sale_id'));
  const [showFeedbackSuccess, setShowFeedbackSuccess] = useState(window.location.search.includes('feedback_success'));
  const [showFailure, setShowFailure] = useState(window.location.pathname === '/failure');
  const [isActivating, setIsActivating] = useState(false);

  useEffect(() => {
    if (showSuccess || showFailure || showFeedbackSuccess) {
      // Keep the success state for a bit to show the notification
      const timer = setTimeout(() => {
        setShowSuccess(false);
        setShowFailure(false);
        setShowFeedbackSuccess(false);
        window.history.replaceState({}, '', '/');
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [showSuccess, showFailure, showFeedbackSuccess]);

  useEffect(() => {
    let unsubscribeUserDoc: () => void = () => {};
    let unsubscribeJournals: () => void = () => {};
    let unsubscribeEntries: () => void = () => {};

    const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
      if (currentUser && currentUser.emailVerified) {
        setUser(currentUser);
        
        // Listen to User Profile
        const docRef = doc(db, 'users', currentUser.uid);
        unsubscribeUserDoc = onSnapshot(docRef, async (docSnap) => {
          if (docSnap.exists()) {
            const data = docSnap.data() as UserProfile;
            // Migration for testing: force 'no subscription' if it's 'free trial'
            if ((data as any).subscription === 'free trial') {
              const { updateDoc } = await import('firebase/firestore');
              await updateDoc(docRef, { subscription: 'no subscription' });
            }
            // Ensure hasHadSubscription is set if they have a plan
            if (data.subscription === 'basic plan' && !data.hasHadSubscription) {
              const { updateDoc } = await import('firebase/firestore');
              await updateDoc(docRef, { hasHadSubscription: true });
            }
            setFirestoreUser(data);
          }
          setIsProfileLoaded(true);
        });

        // Listen to Journals
        unsubscribeJournals = subscribeToJournals((updatedJournals) => {
          setJournals(updatedJournals);
          setIsInitializing(false);
        });

        // Listen to All Entries for Stats
        const entriesRef = collection(db, 'users', currentUser.uid, 'entries');
        unsubscribeEntries = onSnapshot(entriesRef, (snapshot) => {
          const entries = snapshot.docs.map(d => d.data() as TradeEntry);
          setAllEntries(entries);
        });

      } else {
        setUser(null);
        setFirestoreUser(null);
        setIsProfileLoaded(false);
        setIsInitializing(false);
        if (unsubscribeUserDoc) unsubscribeUserDoc();
        if (unsubscribeJournals) unsubscribeJournals();
        if (unsubscribeEntries) unsubscribeEntries();
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeUserDoc) unsubscribeUserDoc();
      if (unsubscribeJournals) unsubscribeJournals();
      if (unsubscribeEntries) unsubscribeEntries();
    };
  }, []);

  useEffect(() => {
    if (showSuccess && user && firestoreUser && firestoreUser.subscription !== 'basic plan') {
      const updateSubscriptionOnSuccess = async () => {
        setIsActivating(true);
        try {
          const { updateDoc } = await import('firebase/firestore');
          const userRef = doc(db, 'users', user.uid);
          await updateDoc(userRef, { 
            subscription: 'basic plan',
            hasHadSubscription: true,
            subscriptionUpdatedAt: new Date().toISOString()
          });
          // The onSnapshot will pick this up and update the UI
        } catch (err) {
          console.error("Failed to update subscription status on success:", err);
        } finally {
          setIsActivating(false);
        }
      };
      updateSubscriptionOnSuccess();
    }
  }, [showSuccess, user, firestoreUser]);

  // Calculate Stats per Journal
  const journalStats = useMemo(() => {
    const stats: Record<string, { totalPL: number; tradeCount: number; winCount: number }> = {};
    
    allEntries.forEach(entry => {
      if (!stats[entry.journalId]) {
        stats[entry.journalId] = { totalPL: 0, tradeCount: 0, winCount: 0 };
      }
      const journalStat = stats[entry.journalId];
      entry.trades?.forEach((trade: Trade) => {
        journalStat.totalPL += (trade.profit || 0);
        journalStat.tradeCount += 1;
        if (trade.profit > 0) journalStat.winCount += 1;
      });
    });

    return stats;
  }, [allEntries]);

  const leaderboardData = useMemo(() => {
    return journals.map(journal => {
      const stat = journalStats[journal.id] || { totalPL: 0, tradeCount: 0, winCount: 0 };
      const expectancy = stat.tradeCount > 0 ? stat.totalPL / stat.tradeCount : 0;
      const winRate = stat.tradeCount > 0 ? Math.round((stat.winCount / stat.tradeCount) * 100) : 0;
      
      return {
        id: journal.id,
        name: journal.name,
        expectancy,
        winRate,
        tradeCount: stat.tradeCount,
        totalProfit: stat.totalPL
      };
    }).filter(entry => entry.tradeCount > 0);
  }, [journals, journalStats]);

  const isAdminUser = useMemo(() => {
    if (!user) return false;
    const adminEmails = [
      "vlad.mihai.matei@gmail.com",
      "horia.andrei.matei@gmail.com"
    ];
    return adminEmails.includes(user.email || '');
  }, [user]);

  const isSubscribed = useMemo(() => {
    if (isAdminUser) return true;
    if (!firestoreUser) return false;
    return firestoreUser.subscription === 'basic plan' || firestoreUser.subscription === 'pro plan';
  }, [firestoreUser, isAdminUser]);

  const handleCreateJournal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newJournalName.trim()) return;

    setIsSyncing(true);
    try {
      await createJournal(newJournalName, Number(initialBalance) || 0, strategyDescription);
      setNewJournalName('');
      setInitialBalance('10000');
      setStrategyDescription('');
      setIsCreating(false);
    } catch (err) {
      console.error("Journal creation failed", err);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (journalToDelete) {
      setIsSyncing(true);
      try {
        await deleteJournal(journalToDelete);
        setJournalToDelete(null);
      } catch (err) {
        console.error("Delete failed", err);
      } finally {
        setIsSyncing(false);
      }
    }
  };

  if (isInitializing || (user && !isProfileLoaded)) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="animate-pulse flex flex-col items-center gap-4">
          <div className="p-3 bg-blue-600 rounded-2xl shadow-lg shadow-blue-900/40">
            <Logo className="text-white w-10 h-10" />
          </div>
          <p className="text-slate-500 font-bold uppercase tracking-[0.2em] text-xs">Initializing Secure Environment</p>
        </div>
      </div>
    );
  }

  // --- RENDERING LOGIC ---

  // 1. Unauthenticated users always see the main LandingPage
  if (!user) {
    return showFAQ ? (
      <FAQ onBack={() => setShowFAQ(false)} />
    ) : (
      <LandingPage onOpenFAQ={() => setShowFAQ(true)} />
    );
  }

  // 2. Users that never had a subscription see the main LandingPage
  if (!firestoreUser?.hasHadSubscription && !isSubscribed) {
    return (
      <LandingPage 
        onOpenFAQ={() => setShowFAQ(true)} 
        userEmail={user.email} 
        onJoin={() => setShowLanding(true)}
      />
    );
  }

  // 3. Subscription Management and Renewal Logic
  // If subscription ended (hasHadSubscription is true but !isSubscribed) OR explicitly requested
  if (!isSubscribed || showLanding) {
    return (
      <>
        {(showSuccess || isActivating) && (
          <div className="fixed inset-0 z-[200] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center">
            <div className="bg-slate-900 border border-slate-800 p-8 rounded-3xl shadow-2xl flex flex-col items-center gap-6 animate-in zoom-in-95 duration-300 max-w-sm text-center">
              <div className="p-4 bg-emerald-500/20 rounded-full">
                <Check className="w-12 h-12 text-emerald-500 animate-bounce" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-white mb-2">Payment Successful!</h2>
                <p className="text-slate-400 text-sm leading-relaxed">
                  We are activating your <span className="text-emerald-400 font-bold">Basic Plan</span>. 
                  You will be redirected to your dashboard in a moment.
                </p>
              </div>
              <div className="flex items-center gap-3 text-emerald-500 font-black uppercase tracking-widest text-[10px]">
                <Loader2 className="w-4 h-4 animate-spin" />
                Activating Secure Access
              </div>
            </div>
          </div>
        )}
        {showFailure && (
          <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[100] bg-rose-500 text-white px-6 py-3 rounded-2xl shadow-2xl shadow-rose-900/40 font-bold flex items-center gap-3 animate-in slide-in-from-top-4 duration-500">
            <AlertCircle className="w-5 h-5" />
            Checkout cancelled or failed.
          </div>
        )}
        {showFAQ ? (
          <FAQ onBack={() => setShowFAQ(false)} />
        ) : showCancelInfo ? (
          <CancelSubscriptionInfo onBack={() => setShowCancelInfo(false)} />
        ) : (
          <SubscriptionLanding 
            userId={user.uid} 
            onBack={() => setShowLanding(false)} 
            hasHadSubscription={firestoreUser?.hasHadSubscription}
            isSubscribed={isSubscribed}
            onOpenFAQ={() => setShowFAQ(true)}
            onOpenCancelInfo={() => setShowCancelInfo(true)}
          />
        )}
      </>
    );
  }

  const activeJournal = journals.find(j => j.id === activeJournalId);
  const insightsJournal = journals.find(j => j.id === insightsJournalId);
  const deletingJournalName = journals.find(j => j.id === journalToDelete)?.name;
  const favoriteAssets = firestoreUser?.favouriteAssets || [];

  return (
    <div className="min-h-screen p-4 md:p-8 max-w-7xl mx-auto">
      {/* Notifications */}
      {showSuccess && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[100] bg-emerald-500 text-white px-6 py-3 rounded-2xl shadow-2xl shadow-emerald-900/40 font-bold flex items-center gap-3 animate-in slide-in-from-top-4 duration-500">
          <Check className="w-5 h-5" />
          Subscription activated successfully!
        </div>
      )}
      {showFeedbackSuccess && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[100] bg-emerald-500 text-white px-6 py-3 rounded-2xl shadow-2xl shadow-emerald-900/40 font-bold flex items-center gap-3 animate-in slide-in-from-top-4 duration-500">
          <Check className="w-5 h-5" />
          Thank you!
        </div>
      )}
      {showFailure && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[100] bg-rose-500 text-white px-6 py-3 rounded-2xl shadow-2xl shadow-rose-900/40 font-bold flex items-center gap-3 animate-in slide-in-from-top-4 duration-500">
          <AlertCircle className="w-5 h-5" />
          Checkout cancelled or failed.
        </div>
      )}

      {/* Header */}
      <header className="flex items-start justify-between mb-8 md:mb-12">
        <div className="flex flex-col items-start gap-3">
          <div className="flex items-center gap-2 md:gap-3">
            <div className="p-1.5 md:p-2 bg-blue-600 rounded-xl shadow-lg shadow-blue-900/40">
              <Logo className="text-white w-6 h-6 md:w-8 md:h-8" />
            </div>
            <div>
              <h1 className="text-xl md:text-3xl font-extrabold text-white tracking-tight">TradeTrace</h1>
              <p className="text-slate-400 text-[10px] md:text-sm font-medium uppercase tracking-wider">Pro Trading Journal</p>
            </div>
          </div>
          <button 
            onClick={() => setShowSupport(true)}
            className="flex items-center gap-2 px-3 py-1.5 bg-slate-900/50 border border-slate-800/50 rounded-lg hover:bg-slate-800 hover:text-white transition-all group"
          >
            <MessageSquare className="w-3.5 h-3.5 text-blue-500 group-hover:scale-110 transition-transform" />
            <span className="font-bold uppercase tracking-widest text-[9px] text-slate-500 group-hover:text-slate-300">Support & Feedback</span>
          </button>
        </div>

        <div className="flex items-center gap-4">
          {isSyncing && <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />}
          
          <div className="flex items-center gap-2">
            {!activeJournalId && (
              <Button onClick={() => setIsCreating(true)} className="h-10 px-4">
                <Plus className="w-5 h-5" />
                <span className="hidden md:inline">New Journal</span>
              </Button>
            )}
            <button 
              onClick={() => setShowProfile(true)}
              className="p-2 bg-slate-900 border border-slate-800 rounded-xl text-slate-400 hover:text-white transition-all"
              title="Trader Identity"
            >
              <UserIcon className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main>
        {activeJournal ? (
          <JournalCalendar 
            journal={activeJournal} 
            favoriteAssets={favoriteAssets}
            onBack={() => setActiveJournalId(null)}
          />
        ) : (
          <>
            {journals.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 bg-slate-900/50 border-2 border-dashed border-slate-800 rounded-3xl animate-in fade-in duration-700">
                <BookOpen className="w-20 h-20 text-slate-700 mb-6" />
                <h2 className="text-2xl font-bold text-slate-300 mb-2">Your shelf is empty</h2>
                <p className="text-slate-500 text-center max-w-md mb-8">
                  Start documenting your trading strategy performance. Create your first journal to begin tracking your edge.
                </p>
                <Button onClick={() => setIsCreating(true)}>
                  <Plus className="w-6 h-6" />
                  Create First Journal
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                {journals.map(journal => {
                  const stat = journalStats[journal.id] || { totalPL: 0, tradeCount: 0, winCount: 0 };
                  const currentBalance = journal.initialBalance + stat.totalPL;
                  const winRate = stat.tradeCount > 0 ? Math.round((stat.winCount / stat.tradeCount) * 100) : 0;
                  const isProfitable = stat.totalPL >= 0;

                  return (
                    <div 
                      key={journal.id}
                      onClick={() => setActiveJournalId(journal.id)}
                      className="group relative bg-slate-900/60 border border-slate-800 p-6 rounded-2xl hover:bg-slate-800/80 hover:border-blue-500/50 cursor-pointer transition-all duration-300 transform hover:-translate-y-1"
                    >
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setJournalToDelete(journal.id);
                        }}
                        className="absolute -top-2 -right-2 p-1.5 bg-slate-800 hover:bg-rose-600 rounded-lg text-slate-400 hover:text-white opacity-0 group-hover:opacity-100 transition-all duration-200 z-10 shadow-lg border border-slate-700"
                        title="Delete Journal"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setStrategyJournalId(journal.id);
                        }}
                        className="absolute -top-2 -left-2 p-1.5 bg-slate-800 hover:bg-blue-600 rounded-lg text-slate-400 hover:text-white opacity-0 group-hover:opacity-100 transition-all duration-200 z-10 shadow-lg border border-slate-700"
                        title="View Strategy Description"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>

                      <div className="flex justify-between items-start mb-6">
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            setInsightsJournalId(journal.id);
                          }}
                          className="p-3 bg-slate-800 rounded-xl group-hover:bg-blue-600 transition-colors hover:ring-2 hover:ring-blue-400/50"
                          title="View Advanced Strategy Insights"
                        >
                          <StrategyInsightsIcon className="w-6 h-6 text-slate-400 group-hover:text-white" />
                        </button>
                        <div className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${isProfitable ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500'}`}>
                          {isProfitable ? 'Profitable' : 'Drawdown'}
                        </div>
                      </div>
                      <h3 className="text-xl font-bold text-white mb-2">{journal.name}</h3>
                      <p className="text-slate-500 text-sm mb-6">Established {new Date(journal.createdAt).toLocaleDateString()}</p>
                      
                      <div className="grid grid-cols-3 gap-2">
                        <div className="bg-slate-950/50 p-3 rounded-xl border border-slate-800/50 ring-1 ring-blue-500/10 shadow-inner">
                          <p className="text-[8px] text-blue-400/60 uppercase font-black mb-1">Balance</p>
                          <p className={`text-[11px] font-black ${isProfitable ? 'text-emerald-400' : 'text-rose-400'} truncate`}>
                            ${currentBalance.toLocaleString()}
                          </p>
                        </div>
                        <div className="bg-slate-950/50 p-3 rounded-xl border border-slate-800/50">
                          <p className="text-[8px] text-slate-500 uppercase font-black mb-1">Trades</p>
                          <p className="text-[11px] font-black text-slate-200 truncate">{stat.tradeCount}</p>
                        </div>
                        <div className="bg-slate-950/50 p-3 rounded-xl border border-slate-800/50">
                          <p className="text-[8px] text-slate-500 uppercase font-black mb-1">Winrate</p>
                          <p className={`text-[11px] font-black truncate ${winRate >= 50 ? 'text-emerald-400' : 'text-amber-400'}`}>{winRate}%</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {journals.length > 0 && leaderboardData.length > 0 && (
              <StrategyLeaderboard entries={leaderboardData} />
            )}
          </>
        )}
      </main>

      {showProfile && firestoreUser && (
        <ProfileModal 
          userData={firestoreUser} 
          onClose={() => setShowProfile(false)} 
          onRefresh={() => {}}
          onShowLanding={() => {
            setShowProfile(false);
            setShowLanding(true);
          }}
        />
      )}

      {insightsJournal && (
        <JournalInsightsModal 
          journal={insightsJournal} 
          onClose={() => setInsightsJournalId(null)} 
        />
      )}

      {strategyJournalId && journals.find(j => j.id === strategyJournalId) && (
        <StrategyModal 
          journal={journals.find(j => j.id === strategyJournalId)!} 
          onClose={() => setStrategyJournalId(null)} 
        />
      )}

      {isCreating && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 md:p-8 w-full max-w-md shadow-2xl animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto custom-scrollbar">
            <h2 className="text-xl md:text-2xl font-bold text-white mb-2">New Trading Journal</h2>
            <p className="text-slate-400 mb-6 md:mb-8 text-xs md:text-sm">Set your strategy name and starting capital to begin tracking performance.</p>
            
            <form onSubmit={handleCreateJournal} className="space-y-6">
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-300">Journal Name</label>
                  <input 
                    autoFocus
                    type="text"
                    required
                    value={newJournalName}
                    onChange={(e) => setNewJournalName(e.target.value)}
                    placeholder="e.g. ICT Silver Bullet"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-slate-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                  />
                </div>
                
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-300 flex items-center gap-2">
                    <Wallet className="w-4 h-4 text-blue-500" />
                    Initial Account Size ($)
                  </label>
                  <input 
                    type="number"
                    required
                    min="0"
                    value={initialBalance}
                    onChange={(e) => setInitialBalance(e.target.value)}
                    placeholder="10000"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-slate-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                  />
                  <p className="text-[10px] text-slate-500 italic">This will be the base for calculating your real-time performance.</p>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-300 flex items-center gap-2">
                    <Book className="w-4 h-4 text-blue-500" />
                    Strategy Description
                  </label>
                  <textarea 
                    value={strategyDescription}
                    onChange={(e) => setStrategyDescription(e.target.value)}
                    placeholder="Describe your trading strategy, rules, and edge..."
                    className="w-full h-32 bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-slate-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all resize-none custom-scrollbar"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <Button 
                  type="button"
                  variant="ghost" 
                  className="flex-1"
                  onClick={() => setIsCreating(false)}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit"
                  className="flex-1"
                  isLoading={isSyncing}
                >
                  Create Journal
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {journalToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 md:p-8 w-full max-w-md shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center gap-3 text-rose-500 mb-4">
              <AlertCircle className="w-5 h-5 md:w-6 md:h-6" />
              <h2 className="text-xl md:text-2xl font-bold">Delete Journal?</h2>
            </div>
            <p className="text-slate-400 mb-6 md:mb-8 text-xs md:text-sm leading-relaxed">
              Are you sure you want to delete <span className="text-white font-bold">"{deletingJournalName}"</span>? 
              This action is permanent and all trade history within this journal will be lost.
            </p>
            
            <div className="flex gap-3">
              <Button 
                variant="ghost" 
                className="flex-1"
                onClick={() => setJournalToDelete(null)}
              >
                No, Keep it
              </Button>
              <Button 
                variant="danger"
                className="flex-1"
                onClick={handleConfirmDelete}
                isLoading={isSyncing}
              >
                Yes, Delete
              </Button>
            </div>
          </div>
        </div>
      )}
      
      {showSupport && (
        <SupportModal onClose={() => setShowSupport(false)} onOpenFAQ={() => {
          setShowSupport(false);
          setShowFAQ(true);
        }} />
      )}

      {showFAQ && (
        <div className="fixed inset-0 z-[200] bg-slate-950 overflow-y-auto">
          <FAQ onBack={() => setShowFAQ(false)} />
        </div>
      )}

      <footer className="mt-20 pt-8 border-t border-slate-800 flex flex-col md:flex-row items-center justify-between gap-4 text-slate-500 text-xs">
        <div className="flex items-center gap-2">
          <AlertCircle className="w-3 h-3" />
          <span>Trading involves risk. Professional journaling helps manage it.</span>
        </div>
      </footer>
    </div>
  );
};

export default App;
