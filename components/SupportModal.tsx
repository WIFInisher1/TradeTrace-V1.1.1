
import React, { useState } from 'react';
import { Mail, MessageSquare, X, Send, ExternalLink } from 'lucide-react';
import { Button } from './Button';

interface SupportModalProps {
  onClose: () => void;
  onOpenFAQ?: () => void;
}

export const SupportModal: React.FC<SupportModalProps> = ({ onClose, onOpenFAQ }) => {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    const form = e.currentTarget;
    const formData = new FormData(form);
    
    try {
      const response = await fetch(form.action, {
        method: 'POST',
        body: formData,
        headers: {
          'Accept': 'application/json'
        }
      });
      
      if (response.ok) {
        // Force redirect to the custom thanks page with success parameter
        window.location.href = "https://xtradetrace.com?feedback_success=true";
      } else {
        const data = await response.json();
        alert(data.error || "Something went wrong. Please try again.");
      }
    } catch (error) {
      console.error("Form submission error:", error);
      alert("Network error. Please check your connection and try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 md:p-8 w-full max-w-2xl shadow-2xl animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto custom-scrollbar">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-600/20 rounded-xl">
              <MessageSquare className="w-6 h-6 text-blue-500" />
            </div>
            <h2 className="text-xl md:text-2xl font-bold text-white">Support & Feedback</h2>
          </div>
          <button 
            onClick={onClose}
            className="p-2 hover:bg-slate-800 rounded-xl text-slate-400 hover:text-white transition-all"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="space-y-8">
          {/* Contact Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button 
              onClick={onOpenFAQ}
              className="flex items-center gap-4 p-4 bg-blue-600/10 border border-blue-500/30 rounded-xl hover:bg-blue-600/20 hover:border-blue-500/50 transition-all group min-w-0"
            >
              <div className="flex-shrink-0 p-2 bg-blue-500/20 rounded-lg group-hover:bg-blue-500/30 transition-colors">
                <ExternalLink className="w-5 h-5 text-blue-500" />
              </div>
              <div className="min-w-0 text-left">
                <p className="text-[10px] text-blue-400 uppercase font-black tracking-widest">Help Center</p>
                <p className="text-sm text-white font-bold truncate">View FAQ</p>
              </div>
            </button>

            <a 
              href="mailto:tradetrace.support@gmail.com"
              className="flex items-center gap-4 p-4 bg-slate-950/50 border border-slate-800 rounded-xl hover:border-blue-500/50 transition-all group min-w-0"
            >
              <div className="flex-shrink-0 p-2 bg-blue-500/10 rounded-lg group-hover:bg-blue-500/20 transition-colors">
                <Mail className="w-5 h-5 text-blue-500" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] text-slate-500 uppercase font-black tracking-widest">Email Support</p>
                <p className="text-sm text-slate-200 font-medium truncate">tradetrace.support@gmail.com</p>
              </div>
            </a>

            <a 
              href="https://www.tiktok.com/@tradetraceofficial"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-4 p-4 bg-slate-950/50 border border-slate-800 rounded-xl hover:border-blue-500/50 transition-all group min-w-0"
            >
              <div className="flex-shrink-0 p-2 bg-pink-500/10 rounded-lg group-hover:bg-pink-500/20 transition-colors">
                <svg className="w-5 h-5 text-pink-500 fill-current" viewBox="0 0 24 24">
                  <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.17-2.89-.6-4.13-1.47-.13-.08-.26-.17-.38-.26v5.48c.01 3.82-2.06 7.46-5.73 8.54-3.47 1.07-7.5-.31-9.45-3.39C.65 15.68.57 11.16 3.04 8.33c1.77-2.02 4.54-2.86 7.11-2.22.02.13.04.26.06.39-.36.1-.71.24-1.05.4-1.81.88-3.12 2.79-3.06 4.82.06 2.12 1.56 4.03 3.64 4.51 2.1.49 4.46-.37 5.31-2.36.27-.62.39-1.3.37-1.98V.02z"/>
                </svg>
              </div>
              <div className="min-w-0">
                <p className="text-[10px] text-slate-500 uppercase font-black tracking-widest">TikTok</p>
                <p className="text-sm text-slate-200 font-medium truncate">@tradetraceofficial</p>
              </div>
            </a>
          </div>

          {/* Feedback Form */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Send className="w-4 h-4 text-blue-500" />
              <h3 className="text-lg font-bold text-white">Send Feedback</h3>
            </div>
            
            <form 
              onSubmit={handleSubmit}
              action="https://formspree.io/f/mzdkrogo" 
              method="POST"
              className="space-y-4"
            >
              <input type="hidden" name="_subject" value="New Feedback from TradeTrace" />
              
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-400">Your Email</label>
                <input 
                  type="email" 
                  name="email"
                  required
                  placeholder="trader@example.com"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-slate-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-400">Message</label>
                <textarea 
                  name="message"
                  required
                  placeholder="How can we improve TradeTrace?"
                  className="w-full h-32 bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-slate-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all resize-none custom-scrollbar"
                />
              </div>

              <Button type="submit" className="w-full h-12" isLoading={isSubmitting}>
                Submit Feedback
              </Button>
            </form>
          </div>

          <div className="pt-6 border-t border-slate-800 text-center">
            <p className="text-xs text-slate-500">
              Your feedback helps us build a better tool for traders worldwide.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
