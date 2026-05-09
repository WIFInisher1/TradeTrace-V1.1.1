import React from 'react';
import { ChevronLeft, Info, Library, Mail, CheckCircle2 } from 'lucide-react';

interface CancelSubscriptionInfoProps {
  onBack: () => void;
}

export const CancelSubscriptionInfo: React.FC<CancelSubscriptionInfoProps> = ({ onBack }) => {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-8 md:p-16 font-sans relative">
      <div className="max-w-3xl mx-auto">
        {/* Back Button */}
        <button 
          onClick={onBack}
          className="flex items-center gap-2 text-slate-500 hover:text-white transition-colors mb-8 group"
        >
          <ChevronLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
          <span className="font-bold uppercase tracking-widest text-xs">Back</span>
        </button>

        {/* Header */}
        <div className="flex items-center gap-4 mb-12">
          <div className="p-3 bg-rose-500/20 rounded-2xl">
            <Info className="w-8 h-8 text-rose-500" />
          </div>
          <h1 className="text-4xl font-black text-white tracking-tight uppercase italic">
            Subscription <span className="text-rose-500">Management</span>
          </h1>
        </div>
        
        <div className="space-y-8">
          {/* Main Content Card */}
          <div className="bg-slate-900/50 border border-slate-800 p-8 md:p-12 rounded-[2.5rem] shadow-2xl">
            <h2 className="text-2xl font-bold mb-10 text-white flex items-center gap-3">
              How to cancel your subscription
            </h2>

            <div className="space-y-12">
              {/* Option: Whop Dashboard */}
              <section>
                <div className="flex items-center gap-3 mb-4">
                  <Library className="w-5 h-5 text-rose-500" />
                  <h3 className="text-xl font-bold text-white">Via Whop Dashboard</h3>
                </div>
                <p className="text-slate-400 mb-6 ml-8">
                  The fastest way to manage your billing is through your Whop account.
                </p>
                <ul className="space-y-4 ml-8">
                  {[
                    <>Log in to your account at <span className="text-white font-medium">Whop.com</span></>,
                    <>Navigate to your <span className="text-white font-medium">Hub</span> or Dashboard</>,
                    <>Find the <span className="text-white font-medium">TradeTrace</span> membership</>,
                    <>Click on <span className="text-white font-medium">Manage</span> or the three dots (...)</>,
                    <>Select <span className="text-white font-medium">Cancel Membership</span> and confirm</>
                  ].map((item, index) => (
                    <li key={index} className="flex items-start gap-3 text-slate-300">
                      <CheckCircle2 className="w-5 h-5 text-slate-700 mt-0.5 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          </div>

          {/* Info Callout */}
          <div className="bg-blue-600/10 border border-blue-500/20 p-6 rounded-2xl">
            <p className="text-blue-400 text-sm font-bold flex items-center gap-3">
              <Info className="w-5 h-5 shrink-0" />
              Note: You will still have full access to all features until the end of your current billing period.
            </p>
          </div>
        </div>

        {/* Footer */}
        <footer className="mt-16 pt-8 border-t border-slate-800 text-center text-slate-500 text-sm">
          &copy; {new Date().getFullYear()} TradeTrace. All rights reserved.
        </footer>
      </div>
    </div>
  );
};