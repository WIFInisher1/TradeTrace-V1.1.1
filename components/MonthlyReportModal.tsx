
import React from 'react';
import { X, Book, Download, Share2, ClipboardCheck } from 'lucide-react';
import { Button } from './Button';

interface MonthlyReportModalProps {
  report: string;
  monthYear: string;
  onClose: () => void;
}

export const MonthlyReportModal: React.FC<MonthlyReportModalProps> = ({ report, monthYear, onClose }) => {
  const copyToClipboard = () => {
    navigator.clipboard.writeText(report);
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="bg-slate-900 w-full max-w-3xl max-h-[90vh] rounded-[2rem] border border-slate-800 shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-300">
        {/* Header */}
        <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-slate-900/50">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-yellow-500/10 rounded-2xl">
              <Book className="w-6 h-6 text-yellow-500" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight">Monthly Performance Report</h2>
              <p className="text-sm text-slate-500">{monthYear}</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 hover:bg-slate-800 rounded-xl transition-colors text-slate-400 hover:text-white"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-8 md:p-12 custom-scrollbar">
          <div className="prose prose-invert prose-yellow max-w-none">
            {report.split('\n').filter(line => {
              const trimmed = line.trim();
              if (trimmed === '--' || trimmed === '. --' || trimmed === '.-' || trimmed === '.- ') return false;
              return true;
            }).map((line, i) => {
              const trimmed = line.trim();
              if (trimmed === '') return <div key={i} className="h-4" />;
              
              // Handle the primary report header
              if (i === 0 && trimmed.startsWith('MONTHLY PERFORMANCE REPORT')) {
                return (
                  <div key={i} className="mb-2 border-b border-yellow-500/10 pb-2">
                    <h1 className="text-[11px] md:text-xs font-black text-yellow-400 uppercase tracking-[0.2em] leading-tight">
                      {trimmed}
                    </h1>
                  </div>
                );
              }

              // Handle explicit Markdown headers
              if (line.startsWith('###')) return <h3 key={i} className="text-base font-bold text-white mt-4 mb-2">{line.replace('###', '').trim()}</h3>;
              if (line.startsWith('##')) return <h2 key={i} className="text-lg font-bold text-white mt-6 mb-2 border-b border-slate-800 pb-1">{line.replace('##', '').trim()}</h2>;
              if (line.startsWith('#')) return <h1 key={i} className="text-xl font-black text-white mb-4 uppercase tracking-tight italic">{line.replace('#', '').trim()}</h1>;
              
              // Handle potential list items (circular bullets or dashes)
              if (trimmed.startsWith('•') || (trimmed.startsWith('-') && !trimmed.startsWith('---'))) {
                return (
                  <div key={i} className="flex gap-3 mb-2 ml-2 group">
                    <span className="text-yellow-500 shrink-0 mt-1.5 w-1.5 h-1.5 rounded-full bg-yellow-400 opacity-50 group-hover:opacity-100 transition-opacity" />
                    <p className="text-slate-300 text-sm md:text-base leading-relaxed">
                      {trimmed.startsWith('•') ? trimmed.substring(1).trim() : trimmed.substring(1).trim()}
                    </p>
                  </div>
                );
              }

              // Detect Section Titles (All Caps or ends with colon)
              const isSectionHeader = (trimmed === trimmed.toUpperCase() && trimmed.length > 5) || (trimmed.endsWith(':') && trimmed.length < 50);
              if (isSectionHeader) {
                return <h3 key={i} className="text-[10px] font-black text-yellow-400 mt-6 mb-1 uppercase tracking-[0.2em] border-l-2 border-yellow-400/30 pl-3">{trimmed.replace(':', '')}</h3>;
              }
              
              return <p key={i} className="text-slate-300 leading-relaxed mb-3 text-sm md:text-base opacity-90">{line}</p>;
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-slate-800 bg-slate-900/50 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Button variant="ghost" onClick={copyToClipboard} className="text-slate-400">
              <ClipboardCheck className="w-4 h-4 mr-2" />
              Copy
            </Button>
          </div>
          <Button onClick={onClose} className="px-8">
            Close Report
          </Button>
        </div>
      </div>
    </div>
  );
};
