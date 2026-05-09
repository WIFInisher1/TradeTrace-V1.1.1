
import React from 'react';
import { ChevronLeft } from 'lucide-react';

interface FAQProps {
  onBack?: () => void;
}
///Questions and answears
        /*
        <div className="bg-slate-900/50 border border-slate-800 p-6 rounded-2xl">
            <h2 className="text-xl font-bold mb-3">Question</h2>
            <p className="text-slate-400 leading-relaxed">
              Answear
            </p>
          </div>
          */
export const FAQ: React.FC<FAQProps> = ({ onBack }) => {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-8 md:p-16 font-sans relative">
      <div className="max-w-3xl mx-auto">
        {onBack && (
          <button 
            onClick={onBack}
            className="flex items-center gap-2 text-slate-500 hover:text-white transition-colors mb-8 group"
          >
            <ChevronLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
            <span className="font-bold uppercase tracking-widest text-xs">Back</span>
          </button>
        )}
        <h1 className="text-4xl font-black mb-8 text-blue-500 tracking-tight">Frequently Asked Questions</h1>
        
        <div className="space-y-8">
        
          <div className="bg-slate-900/50 border border-slate-800 p-6 rounded-2xl">
            <h2 className="text-xl font-bold mb-3">💳 Billing & Trial</h2>
          </div>

          <div className="bg-slate-900/50 border border-slate-800 p-6 rounded-2xl">
            <h2 className="text-xl font-bold mb-3">How does the 14-day free trial work?</h2>
            <p className="text-slate-400 leading-relaxed">
              You will get access to all the basic plan features. You need to provide a credit card, but it won’t be charged before the 14 days pass.
            </p>
          </div>

          <div className="bg-slate-900/50 border border-slate-800 p-6 rounded-2xl">
            <h2 className="text-xl font-bold mb-3">Can I cancel my subscription at any time?</h2>
            <p className="text-slate-400 leading-relaxed">
              Your subscription can be cancelled at any time. You can cancel a subscription before the monthly payment and still benefit from it until expiration.
            </p>
          </div>

          <div className="bg-slate-900/50 border border-slate-800 p-6 rounded-2xl">
            <h2 className="text-xl font-bold mb-3">What happens to my data if I cancel my subscription?</h2>
            <p className="text-slate-400 leading-relaxed">
              Your data is your data. If a subscription is cancelled, the data associated with the account is still available for viewing. Even the data from the free trial is saved.
            </p>
          </div>

          <div className="bg-slate-900/50 border border-slate-800 p-6 rounded-2xl">
            <h2 className="text-xl font-bold mb-3">🔒 Security & Privacy</h2>
          </div>

          <div className="bg-slate-900/50 border border-slate-800 p-6 rounded-2xl">
            <h2 className="text-xl font-bold mb-3">How secure is my trading data?</h2>
            <p className="text-slate-400 leading-relaxed">
              Only the user can access/view his data. All the security measures are backed by and comply with Google Cloud. (ISO and SOC compliance)
            </p>
          </div>

          <div className="bg-slate-900/50 border border-slate-800 p-6 rounded-2xl">
            <h2 className="text-xl font-bold mb-3">Do you sell my data to third parties?</h2>
            <p className="text-slate-400 leading-relaxed">
              TradeTrace does not sell their customer’s data to propfirms, hedge funds or secret billionaires, your edge is safe.
            </p>
          </div>

          <div className="bg-slate-900/50 border border-slate-800 p-6 rounded-2xl">
            <h2 className="text-xl font-bold mb-3">📈 Features & Functionality</h2>
          </div>

          <div className="bg-slate-900/50 border border-slate-800 p-6 rounded-2xl">
            <h2 className="text-xl font-bold mb-3">Which assets does the journal support?</h2>
            <p className="text-slate-400 leading-relaxed">
              We have selected the top 500 most watched assets on TradingView.
            </p>
          </div>

          <div className="bg-slate-900/50 border border-slate-800 p-6 rounded-2xl">
            <h2 className="text-xl font-bold mb-3">Can I import trades from my broker?</h2>
            <p className="text-slate-400 leading-relaxed">
              You do not need a brokerage account to start journaling with TradeTrace. The pro plan offers MetaTrader linking if requested, but the basic plan has an easy to use built in AI that helps you manually inputing and managing trades just with a screenshot.
            </p>
          </div>

          <div className="bg-slate-900/50 border border-slate-800 p-6 rounded-2xl">
            <h2 className="text-xl font-bold mb-3">Does the app track psychological factors or "soft data"?</h2>
            <p className="text-slate-400 leading-relaxed">
              The pro plan offers an AI analysis how well you respect your own set of rules. In basic plan you can still track what you went through by adding notes to every individual trade.
            </p>
          </div>

          <div className="bg-slate-900/50 border border-slate-800 p-6 rounded-2xl">
            <h2 className="text-xl font-bold mb-3">Can I upload screenshots of my charts?</h2>
            <p className="text-slate-400 leading-relaxed">
              Yes, we actually recommend screenshotting and uploading every trade you go through.
            </p>
          </div>

          <div className="bg-slate-900/50 border border-slate-800 p-6 rounded-2xl">
            <h2 className="text-xl font-bold mb-3">💡 Strategy & Methodology</h2>
          </div>

          <div className="bg-slate-900/50 border border-slate-800 p-6 rounded-2xl">
            <h2 className="text-xl font-bold mb-3">Can I track multiple different strategies at once?</h2>
            <p className="text-slate-400 leading-relaxed">
              TradeTrace is actually built to test out multiple (unlimited) strategies and highlight the best one.
            </p>
          </div>

          <div className="bg-slate-900/50 border border-slate-800 p-6 rounded-2xl">
            <h2 className="text-xl font-bold mb-3">Does the app calculate R-Multiple and Win Rate automatically?</h2>
            <p className="text-slate-400 leading-relaxed">
              We handle the math so you can focus on the market. Win rate, Risk Reward Ratio, Consistency score… you can always find them in your advanced strategy insight.
            </p>
          </div>

          <div className="bg-slate-900/50 border border-slate-800 p-6 rounded-2xl">
            <h2 className="text-xl font-bold mb-3">Is there a mobile app or is it web-only?</h2>
            <p className="text-slate-400 leading-relaxed">
              TradeTrace is optimised for both P.C. and mobile so you can use it no matter the circumstances. We currently are available only online.
            </p>
          </div>

          <div className="bg-slate-900/50 border border-slate-800 p-6 rounded-2xl">
            <h2 className="text-xl font-bold mb-3">🛠 Help & Support</h2>
          </div>

          <div className="bg-slate-900/50 border border-slate-800 p-6 rounded-2xl">
            <h2 className="text-xl font-bold mb-3">I’m a beginner; is this too complex for me?</h2>
            <p className="text-slate-400 leading-relaxed">
              You don’t even need a real trading account. Also we got plenty of tutorials on tiktok and built in AI to help document your trade just with a simple screenshot, so stop waiting.
            </p>
          </div>

          <div className="bg-slate-900/50 border border-slate-800 p-6 rounded-2xl">
            <h2 className="text-xl font-bold mb-3">How do I get help if I run into a bug?</h2>
            <p className="text-slate-400 leading-relaxed">
              We have a special feedback and support tab. We appreciate all remarks made by our customers and for more serious issues contact our support team: tradetrace.support@gmail.com
            </p>
          </div>
        </div>

        <footer className="mt-16 pt-8 border-t border-slate-800 text-center text-slate-500 text-sm">
          &copy; {new Date().getFullYear()} TradeTrace. All rights reserved.
        </footer>
      </div>
    </div>
  );
};
