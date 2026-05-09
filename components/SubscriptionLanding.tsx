
import React, { useState } from 'react';
import { Check, Zap, Shield, ArrowRight, Star, Crown, Settings, LogOut, HelpCircle } from 'lucide-react';
import { Button } from './Button';
import { Logo } from './Logo';
import { auth } from '../services/firebase';
import { signOut } from 'firebase/auth';

interface SubscriptionLandingProps {
  userId: string;
  onBack?: () => void;
  onOpenFAQ?: () => void;
  onOpenCancelInfo?: () => void;
  hasHadSubscription?: boolean;
  isSubscribed?: boolean;
}

export const SubscriptionLanding: React.FC<SubscriptionLandingProps> = ({ userId, onBack, onOpenFAQ, onOpenCancelInfo, hasHadSubscription, isSubscribed }) => {
  const [showAlreadySubscribed, setShowAlreadySubscribed] = useState(false);

  const handleSignOut = async () => {
    try {
      await signOut(auth);
    } catch (err) {
      console.error("Sign out failed", err);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 relative">
      {showAlreadySubscribed && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[100] bg-blue-600 text-white px-6 py-3 rounded-2xl shadow-2xl shadow-blue-900/40 font-bold flex items-center gap-3 animate-in slide-in-from-top-4 duration-500">
          <Check className="w-5 h-5" />
          You already have an active subscription!
        </div>
      )}
      
      {/* Top Header Controls */}
      <div className="absolute top-8 left-8 right-8 flex items-center justify-between pointer-events-none">
        {onBack ? (
          <button 
            onClick={onBack}
            className="pointer-events-auto p-3 bg-slate-900 border border-slate-800 rounded-2xl text-slate-400 hover:text-white hover:border-slate-700 transition-all flex items-center gap-2 text-xs font-black uppercase tracking-widest group"
          >
            <ArrowRight className="w-4 h-4 rotate-180 group-hover:-translate-x-1 transition-transform" />
            {isSubscribed ? 'Dashboard' : 'Back'}
          </button>
        ) : (
          <button 
            onClick={handleSignOut}
            className="pointer-events-auto p-3 bg-slate-900 border border-slate-800 rounded-2xl text-slate-400 hover:text-white hover:border-slate-700 transition-all flex items-center gap-2 text-xs font-black uppercase tracking-widest group"
          >
            <ArrowRight className="w-4 h-4 rotate-180 group-hover:-translate-x-1 transition-transform" />
            Back to Home
          </button>
        )}

        {!onBack && (
          <button 
            onClick={handleSignOut}
            className="pointer-events-auto p-3 bg-slate-900 border border-slate-800 rounded-2xl text-slate-400 hover:text-rose-500 hover:border-rose-500/50 transition-all flex items-center gap-2 text-xs font-black uppercase tracking-widest"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        )}
      </div>
      <div className="max-w-5xl w-full">
        {/* Header */}
        <div className="text-center mb-16 animate-in fade-in slide-in-from-top-8 duration-700">
          <div className="flex items-center justify-center gap-3 mb-6">
            <div className="p-2 bg-blue-600 rounded-xl shadow-lg shadow-blue-900/40">
              <Logo className="text-white w-8 h-8" />
            </div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight">TradeTrace</h1>
          </div>
          <h2 className="text-4xl md:text-5xl font-black text-white mb-4 tracking-tight">
            Choose Your <span className="text-blue-500">Edge</span>
          </h2>
          <p className="text-slate-400 text-lg max-w-2xl mx-auto">
            Professional-grade journaling for traders who demand precision. 
            Select a plan to start documenting your journey to mastery.
          </p>
        </div>

        {/* Pricing Cards */}
        <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          {/* Basic Plan Card */}
          <div className="group relative bg-slate-900 border border-slate-800 rounded-[2.5rem] p-8 transition-all hover:border-blue-500/50 hover:shadow-2xl hover:shadow-blue-500/10 animate-in fade-in slide-in-from-left-8 duration-700 delay-150">
            <div className="absolute -top-4 left-8 px-4 py-1 bg-slate-800 border border-slate-700 rounded-full text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              Standard Edge
            </div>
            
            <div className="mb-8">
              <div className="w-12 h-12 bg-slate-800 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Zap className="w-6 h-6 text-blue-500" />
              </div>
              <h3 className="text-2xl font-bold text-white mb-2">Basic Plan</h3>
              <div className="flex items-baseline gap-1">
                <span className="text-4xl font-black text-white">$9.99</span>
                <span className="text-slate-500 font-medium">/ month</span>
              </div>
            </div>

            <ul className="space-y-4 mb-10">
              {[
                'Full Journal Access',
                'Unlimited Trade Entries',
                'Unlimited Strategies',
                'Advanced Strategy Insights',
                'AI Screenshot Trade Import',
                'Daily And Monthly AI Report'
              ].map((feature) => (
                <li key={feature} className="flex items-center gap-3 text-slate-300 text-sm">
                  <div className="p-1 bg-blue-500/10 rounded-full">
                    <Check className="w-3 h-3 text-blue-500" />
                  </div>
                  {feature}
                </li>
              ))}
            </ul>

            {isSubscribed ? (
              <button 
                onClick={() => {
                  setShowAlreadySubscribed(true);
                  setTimeout(() => setShowAlreadySubscribed(false), 5000);
                }}
                className="w-full py-6 text-lg rounded-2xl bg-blue-600 hover:bg-blue-500 text-white border-none shadow-xl shadow-blue-900/20 flex items-center justify-center gap-2 font-bold transition-all" 
              >
                Already Subscribed
                <Check className="w-5 h-5" />
              </button>
            ) : (
              <a 
                className="w-full py-6 text-lg rounded-2xl bg-blue-600 hover:bg-blue-500 text-white border-none shadow-xl shadow-blue-900/20 flex items-center justify-center gap-2 font-bold transition-all" 
                href={`https://whop.com/checkout/plan_McPEkPrDEmLKy?custom_userId=${userId}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Subscribe with Whop
                <ArrowRight className="w-5 h-5" />
              </a>
            )}

            {!hasHadSubscription && (
              <p className="text-center text-lg font-medium text-blue-400 mt-4">
                14 days free trial included
              </p>
            )}
          </div>

          {/* Pro Plan Card */}
          <div className="group relative bg-slate-900/50 border border-slate-800/50 rounded-[2.5rem] p-8 transition-all animate-in fade-in slide-in-from-right-8 duration-700 delay-300 grayscale opacity-60 cursor-not-allowed">
            <div className="absolute -top-4 left-8 px-4 py-1 bg-slate-800 border border-slate-700 rounded-full text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
              <Crown className="w-3 h-3" />
              Coming Soon
            </div>

            <div className="mb-8">
              <div className="w-12 h-12 bg-slate-800/50 rounded-2xl flex items-center justify-center mb-6">
                <Crown className="w-6 h-6 text-slate-600" />
              </div>
              <h3 className="text-2xl font-bold text-slate-400 mb-2">Pro Plan</h3>
              <div className="flex items-baseline gap-1">
                <span className="text-4xl font-black text-slate-500">$29.99</span>
                <span className="text-slate-600 font-medium">/ month</span>
              </div>
            </div>

            <ul className="space-y-4 mb-10">
              {[
                'Full Journal Access',
                'Unlimited Trade Entries',
                'Unlimited Strategies',
                'Advanced Strategy Insights',
                'AI Screenshot Trade Import',
                'Daily And Monthly AI Report',
                'AI Pine Script for Strategy',
                '(Custom Indicator)'
              ].map((feature) => (
                <li key={feature} className="flex items-center gap-3 text-slate-500 text-sm">
                  <div className="p-1 bg-slate-800 rounded-full">
                    <Check className="w-3 h-3 text-slate-600" />
                  </div>
                  {feature}
                </li>
              ))}
            </ul>

            <Button 
              disabled
              className="w-full py-6 text-lg rounded-2xl bg-slate-800 text-slate-500 border-none cursor-not-allowed"
            >
              Coming Soon
            </Button>
          </div>
        </div>

        {isSubscribed && (
          <div className="mt-12 flex justify-center">
            <button 
              onClick={onOpenCancelInfo}
              className="px-8 py-4 text-xs rounded-2xl bg-slate-900/50 hover:bg-slate-900 text-slate-500 hover:text-rose-500 border border-slate-800 hover:border-rose-500/30 transition-all font-black uppercase tracking-widest flex items-center gap-2" 
            >
              Cancel Subscription
            </button>
          </div>
        )}

        {/* Footer Info */}
        <div className="mt-16 flex flex-col items-center gap-8">
          <div className="flex flex-col md:flex-row items-center justify-center gap-8 text-slate-500 text-xs font-bold uppercase tracking-widest">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4" />
              Secure Payment Processing
            </div>
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4" />
              Instant Account Activation
            </div>
            <button 
              onClick={onOpenFAQ}
              className="flex items-center gap-2 hover:text-blue-500 transition-colors"
            >
              <HelpCircle className="w-4 h-4" />
              View FAQ
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
