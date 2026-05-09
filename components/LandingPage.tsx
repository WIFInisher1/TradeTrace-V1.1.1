
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  TrendingUp, 
  ChevronRight, 
  ChevronLeft,
  ShieldCheck, 
  Zap, 
  Brain, 
  BarChart3, 
  Layout, 
  Timer, 
  CheckCircle2, 
  ArrowRight,
  Menu,
  X,
  Star,
  Sparkles,
  PieChart,
  Target
} from 'lucide-react';
import { Auth } from './Auth';
import { Logo } from './Logo';
import { Button } from './Button';

interface FeatureCardProps {
  icon: any;
  title: string;
  description: string;
  delay?: number;
}

const FeatureCard: React.FC<FeatureCardProps> = ({ icon: Icon, title, description, delay = 0 }) => (
  <motion.div 
    initial={{ opacity: 0, y: 20 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true }}
    transition={{ duration: 0.5, delay }}
    className="p-6 md:p-8 rounded-[2rem] bg-slate-900/50 border border-slate-800 hover:border-blue-500/30 transition-all group"
  >
    <div className="w-14 h-14 rounded-2xl bg-blue-600/10 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-500">
      <Icon className="w-7 h-7 text-blue-500" />
    </div>
    <h3 className="text-xl font-bold text-white mb-3 tracking-tight">{title}</h3>
    <p className="text-slate-400 text-sm leading-relaxed">{description}</p>
  </motion.div>
);

const LandingPage: React.FC<{ onOpenFAQ?: () => void, userEmail?: string | null, onJoin?: () => void }> = ({ onOpenFAQ, userEmail, onJoin }) => {
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleCTA = () => {
    if (userEmail) {
      onJoin?.();
    } else {
      setShowAuthModal(true);
    }
  };

  const features = [
    {
      icon: Layout,
      title: "Interactive Journaling",
      description: "A clean, performant calendar interface to track every trade and different strategies across your journey."
    },
    {
      icon: Brain,
      title: "AI Trade Analysis",
      description: "Our AI models analyze your entries and exits to identify psychological leaks and technical inconsistencies. Daily and monthly reports available."
    },
    {
      icon: BarChart3,
      title: "Advanced Insights",
      description: "Deep-dive into your performance with interactive charts, profit factors, and mathematical edge calculations."
    },
    {
      icon: Timer,
      title: "Management Review",
      description: "Track partial profits and stop-loss movements to verify if you're following your risk management rules."
    },
    {
      icon: Target,
      title: "Strategy Ranking",
      description: "Run multiple journals side-by-side to find which of your strategies has the highest expectancy in current market conditions."
    },
    {
      icon: ShieldCheck,
      title: "High Grade Security",
      description: "Your data is yours. We use enterprise encryption to ensure your strategies and performance remain private."
    }
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 selection:bg-blue-500/30 font-sans">
      {/* Navigation */}
      <nav className={`fixed top-0 inset-x-0 z-[100] transition-all duration-300 ${isScrolled ? 'bg-slate-950/80 backdrop-blur-md border-b border-slate-800 py-3' : 'bg-transparent py-4 md:py-6'}`}>
        <div className="max-w-7xl mx-auto px-4 md:px-6 flex items-center justify-between">
          <div className="flex items-center gap-2 md:gap-3">
            <div className="p-1.5 md:p-2 bg-blue-600 rounded-lg md:rounded-xl shadow-lg shadow-blue-900/40">
              <Logo className="text-white w-5 h-5 md:w-6 md:h-6" />
            </div>
            <span className="text-lg md:text-xl font-black text-white tracking-tighter">TradeTrace</span>
          </div>

          <div className="hidden md:flex items-center gap-8">
            <a href="#features" className="text-sm font-bold text-slate-400 hover:text-white transition-colors">Features</a>
            <a href="#analysis" className="text-sm font-bold text-slate-400 hover:text-white transition-colors">AI Analysis</a>
            <button onClick={onOpenFAQ} className="text-sm font-bold text-slate-400 hover:text-white transition-colors">FAQ</button>
          </div>

          <div className="flex items-center gap-2 md:gap-3">
            {userEmail ? (
              <div className="flex items-center gap-2 md:gap-3">
                <span className="hidden lg:inline text-[10px] md:text-xs font-bold text-slate-500 uppercase tracking-widest">Logged as {userEmail}</span>
                <button 
                  onClick={onJoin}
                  className="px-3 md:px-6 py-2 md:py-2.5 rounded-lg md:rounded-xl bg-blue-600 text-xs md:text-sm font-bold text-white hover:bg-blue-500 hover:shadow-lg hover:shadow-blue-900/40 transition-all"
                >
                  Pricing
                </button>
              </div>
            ) : (
              <>
                <button 
                  onClick={() => setShowAuthModal(true)}
                  className="px-3 md:px-6 py-2 md:py-2.5 rounded-lg md:rounded-xl bg-slate-900 border border-slate-800 text-xs md:text-sm font-bold text-white hover:bg-slate-800 hover:border-slate-700 transition-all whitespace-nowrap"
                >
                  Sign In
                </button>
                <button 
                  onClick={() => setShowAuthModal(true)}
                  className="px-3 md:px-6 py-2 md:py-2.5 rounded-lg md:rounded-xl bg-blue-600 text-xs md:text-sm font-bold text-white hover:bg-blue-500 hover:shadow-lg hover:shadow-blue-900/40 transition-all whitespace-nowrap"
                >
                  <span className="hidden sm:inline">Get Started</span>
                  <span className="sm:hidden">Join</span>
                </button>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 md:pt-48 md:pb-32 overflow-hidden">
        {/* Background Banner with Gradient Overlay */}
        <div className="absolute inset-0 z-0">
          <div className="absolute inset-0 bg-gradient-to-b from-slate-950/20 via-slate-950/80 to-slate-950 z-10" />
        </div>

        <div className="max-w-7xl mx-auto px-4 md:px-6 relative z-10">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <motion.div 
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8 }}
              className="flex flex-col items-center sm:items-start text-center sm:text-left"
            >
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-600/10 border border-blue-500/20 text-blue-500 text-[10px] font-black uppercase tracking-widest mb-6">
                <Sparkles className="w-3 h-3" />
                Next Generation Trade Tracking
              </div>
              <h1 className="text-3xl sm:text-5xl md:text-7xl font-black text-white tracking-tight leading-[1.2] md:leading-[0.9] mb-6">
                Stop guessing. <br />
                <span className="text-blue-600">Start scaling.</span>
              </h1>
              <p className="text-xs sm:text-sm md:text-xl text-slate-400 max-w-xl mx-auto sm:mx-0 leading-relaxed mb-10 text-balance">
                TradeTrace is a highly intuitive journaling ecosystem. 
                Document your edge, analyze your behavior, and eliminate the mistakes 
                holding you back from your desired performance.
              </p>
              
              <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4">
                <div className="relative group/btn w-max sm:w-auto mx-auto sm:mx-0">
                   <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 to-cyan-500 rounded-2xl blur opacity-25 group-hover/btn:opacity-50 transition duration-1000 group-hover/btn:duration-200"></div>
                   <Button 
                     onClick={handleCTA}
                     className="relative w-max sm:w-auto h-12 md:h-14 px-5 md:px-8 text-sm md:text-lg rounded-2xl bg-blue-600 hover:bg-blue-500 shadow-2xl transition-all"
                   >
                     <span className="hidden sm:inline">{userEmail ? 'View Pricing' : 'Start Your 14-Day Trial'}</span>
                     <span className="sm:hidden">{userEmail ? 'Pricing' : 'Start Free Trial'}</span>
                     <ArrowRight className="ml-2 w-4 h-4 md:w-5 md:h-5 transition-transform group-hover/btn:translate-x-1" />
                   </Button>
                </div>
                {!userEmail && (
                   <div className="flex flex-col items-center sm:items-start">
                      <span className="text-[10px] font-black text-blue-500 uppercase tracking-[0.2em] animate-pulse">0$ Commitment</span>
                      <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest leading-none">14 Days Free Trial</span>
                   </div>
                )}
              </div>

              <div className="mt-12 flex items-center justify-center sm:justify-start gap-6 md:gap-8 border-t border-slate-800 pt-8 flex-wrap">
                <div>
                  <p className="text-2xl font-black text-white">89%</p>
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Consistency Gain</p>
                </div>
                <div className="w-px h-10 bg-slate-800" />
                <div>
                  <p className="text-2xl font-black text-white">UNLIMITED</p>
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Trade Imports</p>
                </div>
                <div className="w-px h-10 bg-slate-800" />
                <div>
                  <p className="text-2xl font-black text-white">AI</p>
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Powered Insights</p>
                </div>
              </div>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 1, delay: 0.2 }}
              className="relative"
            >
              {/* Featured Asset Showcase (Real App Screenshot) */}
              <div className="relative rounded-[2.5rem] bg-slate-900 border border-white/10 shadow-3xl overflow-hidden group">
                <div className="absolute inset-0 bg-blue-600/5 group-hover:bg-blue-600/0 transition-colors duration-700 z-10 pointer-events-none" />
                <img 
                  src="/1imageLanding.png" 
                  alt="TradeTrace Dashboard" 
                  className="w-full h-auto object-cover transform transition-transform duration-1000 group-hover:scale-105"
                  referrerPolicy="no-referrer"
                />
              </div>
              
              {/* Floating Cards */}
              <motion.div 
                animate={{ y: [0, -10, 0] }} 
                transition={{ duration: 4, repeat: Infinity }}
                className="absolute -bottom-6 -left-6 p-4 rounded-2xl bg-slate-800/90 backdrop-blur-md border border-slate-700 shadow-xl hidden md:block z-20"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/20 flex items-center justify-center">
                    <TrendingUp className="w-6 h-6 text-emerald-500" />
                  </div>
                  <div>
                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Win Rate</p>
                    <p className="text-xl font-black text-white">82.4%</p>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="py-24 md:py-32 bg-slate-950">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-20">
            <h2 className="text-[11px] font-black text-blue-500 uppercase tracking-[0.4em] mb-4">The Ecosystem</h2>
            <h3 className="text-4xl md:text-5xl font-black text-white mb-6 tracking-tight">Built for Performance.</h3>
            <p className="text-slate-400 max-w-2xl mx-auto text-lg">
              Every feature is designed to reduce the cognitive load of data collection 
              while maximizing the value of your findings.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((f, i) => (
              <FeatureCard key={i} {...f} delay={i * 0.1} />
            ))}
          </div>
        </div>
      </section>

      {/* AI Section Showcase */}
      <section id="analysis" className="py-24 md:py-32 relative overflow-hidden">
         <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full bg-blue-600/5 blur-[120px] rounded-full pointer-events-none" />
         
         <div className="max-w-7xl mx-auto px-6 grid md:grid-cols-2 gap-16 items-center">
            <div className="relative order-2 md:order-1">
               <div className="p-8 rounded-[3rem] bg-slate-900/50 border border-slate-800 backdrop-blur-sm">
                  <div className="flex items-center gap-4 mb-8">
                     <div className="w-12 h-12 rounded-2xl bg-blue-600 flex items-center justify-center">
                        <Brain className="w-7 h-7 text-white" />
                     </div>
                     <div>
                        <h4 className="text-lg font-bold text-white">AI Analyst</h4>
                        <p className="text-xs text-blue-400 font-bold tracking-widest uppercase">Deep Core Analysis</p>
                     </div>
                  </div>
                  
                  <div className="space-y-6">
                     <motion.div 
                        initial={{ opacity: 0, x: -20 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        className="p-4 rounded-2xl bg-slate-950 border border-slate-800 text-sm italic text-slate-300 leading-relaxed"
                     >
                        • You are consistently entering short positions during 10:30 AM liquidity sweeps. Your win rate here is 84%, but you are trailing stops too tightly.
                     </motion.div>
                     <motion.div 
                        initial={{ opacity: 0, x: -20 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.2 }}
                        className="p-4 rounded-2xl bg-slate-950 border border-slate-800 text-sm italic text-slate-300 leading-relaxed"
                     >
                        • Your psychology indicator suggests high FOMO on Friday afternoons. Recommend closing for the week after lunch.
                     </motion.div>
                     <div className="pt-4 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                           <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                           <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">AI Sync Ready</span>
                        </div>
                        <Button variant="ghost" className="text-[10px] h-8 px-4 font-black">Generate Report</Button>
                     </div>
                  </div>
               </div>
            </div>

            <div className="order-1 md:order-2">
               <h2 className="text-[11px] font-black text-blue-500 uppercase tracking-[0.4em] mb-4">AI Driven</h2>
               <h3 className="text-3xl md:text-5xl font-black text-white mb-6 tracking-tight">Your Coach, Available 24/7.</h3>
               <p className="text-base md:text-lg text-slate-400 leading-relaxed mb-10">
                  Import a screenshot of your chart, and our AI automatically extracts entries, 
                  SL, and TP. It then reviews your trade against your stated strategy rules 
                  to provide actionable feedback you'd normally pay a mentor thousands for.
               </p>
               <ul className="space-y-4">
                  {[
                     "Automated Screenshot Data Extraction",
                     "Psychological Bias Detection",
                     "Monthly Behavioral Performance Reports",
                     "Conflict Detection with Strategy Rules"
                  ].map((item, i) => (
                     <li key={i} className="flex items-center gap-3 text-sm font-bold text-slate-200">
                        <CheckCircle2 className="w-5 h-5 text-blue-500" />
                        {item}
                     </li>
                  ))}
               </ul>
            </div>
         </div>
      </section>

      {/* Final CTA */}
      <section className="py-20 md:py-32">
         <div className="max-w-7xl mx-auto px-4 md:px-6 text-center">
            <div className="p-8 md:p-24 rounded-[2.5rem] md:rounded-[4rem] bg-blue-600 relative overflow-hidden group">
               <div className="absolute top-0 right-0 w-96 h-96 bg-white/10 blur-[100px] rounded-full -translate-y-1/2 translate-x-1/2 group-hover:scale-125 transition-transform duration-1000" />
               <div className="relative z-10">
                  <h2 className="text-3xl md:text-6xl font-black text-white mb-8 tracking-tight">Ready to master your edge?</h2>
                  <p className="text-blue-100 text-base md:text-xl max-w-2xl mx-auto mb-12 px-4">
                     Join thousands of traders documenting their way to profitability. 
                     Start your 14-day free trial today, cancel anytime.
                  </p>
                  <Button 
                    onClick={handleCTA}
                    className="h-14 md:h-16 px-8 md:px-12 text-lg md:text-xl rounded-2xl bg-white text-blue-600 hover:bg-slate-100 border-none shadow-3xl"
                  >
                     {userEmail ? 'Choose Your Edge' : 'Get Started Now'}
                     <ArrowRight className="ml-2 w-5 h-5 md:w-6 md:h-6" />
                  </Button>
               </div>
            </div>
         </div>
      </section>

      {/* Footer */}
      <footer className="py-20 border-t border-slate-900 bg-slate-950">
         <div className="max-w-7xl mx-auto px-6 grid md:grid-cols-4 gap-12">
            <div className="col-span-2">
               <div className="flex items-center gap-3 mb-6">
                  <div className="p-2 bg-blue-600 rounded-xl">
                     <Logo className="text-white w-6 h-6" />
                  </div>
                  <span className="text-xl font-black text-white tracking-tighter">TradeTrace</span>
               </div>
               <p className="text-slate-500 text-sm max-w-sm leading-relaxed">
                  The professional trading journal designed for performance. 
                  Document your journey, identify your leaks, and scale your edge.
               </p>
            </div>
            <div>
               <h4 className="text-white font-bold mb-6">Platform</h4>
               <ul className="space-y-4 text-sm text-slate-500 font-medium">
                  <li><a href="#features" className="hover:text-blue-500 transition-colors">Features</a></li>
                  <li><a href="#analysis" className="hover:text-blue-500 transition-colors">AI Processing</a></li>
               </ul>
            </div>
            <div>
               <h4 className="text-white font-bold mb-6">Support</h4>
               <ul className="space-y-4 text-sm text-slate-500 font-medium">
                  <li><a href="mailto:support@tradetrace.com" className="hover:text-blue-500 transition-colors">Support Email</a></li>
                  <li><button onClick={onOpenFAQ} className="hover:text-blue-500 transition-colors">FAQ</button></li>
               </ul>
            </div>
         </div>
         <div className="max-w-7xl mx-auto px-6 mt-20 pt-8 border-t border-slate-900 flex flex-col md:flex-row items-center justify-between gap-6 text-[10px] font-bold text-slate-600 uppercase tracking-[0.2em]">
            <p>© 2026 TradeTrace Pro Journaling. All rights reserved.</p>
            <div className="flex gap-8">
               <a href="#" className="hover:text-white transition-colors">Privacy Policy</a>
               <a href="#" className="hover:text-white transition-colors">Terms of Service</a>
            </div>
         </div>
      </footer>

      {/* Auth Modal Overlay */}
      <AnimatePresence>
        {showAuthModal && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md"
          >
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative w-full max-w-md max-h-[90vh] overflow-y-auto rounded-[2.5rem] custom-scrollbar"
            >
              <Auth 
                onClose={() => setShowAuthModal(false)}
                onOpenFAQ={() => {
                  setShowAuthModal(false);
                  onOpenFAQ?.();
                }} 
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default LandingPage;
