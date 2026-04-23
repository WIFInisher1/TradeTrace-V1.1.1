
import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, PlusCircle, ArrowLeft, Loader2 } from 'lucide-react';
import { 
  format, 
  endOfMonth, 
  eachDayOfInterval, 
  isSameMonth, 
  isSameDay, 
  addMonths, 
  endOfWeek,
  differenceInDays,
  startOfDay,
  isAfter
} from 'date-fns';
import { Journal, TradeEntry, MonthlyReport } from '../types';
import { DailyEntryModal } from './DailyEntryModal';
import { MonthlyReportModal } from './MonthlyReportModal';
import { subscribeToEntries, saveTradeEntry, saveMonthlyReport, getMonthlyReport } from '../services/syncService';
import { generateMonthlyReport } from '../services/geminiService';
import { Book } from 'lucide-react';
import { Button } from './Button';

interface JournalCalendarProps {
  journal: Journal;
  favoriteAssets: string[];
  onBack: () => void;
}

export const JournalCalendar: React.FC<JournalCalendarProps> = ({ journal, favoriteAssets, onBack }) => {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [entries, setEntries] = useState<Record<string, TradeEntry>>({});
  const [isSyncing, setIsSyncing] = useState(false);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [showReport, setShowReport] = useState<MonthlyReport | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeToEntries(journal.id, (updatedEntries) => {
      setEntries(updatedEntries);
    });
    return () => unsubscribe();
  }, [journal.id]);

  const monthStart = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
  const monthEnd = endOfMonth(monthStart);
  const calendarStart = new Date(monthStart);
  calendarStart.setDate(monthStart.getDate() - monthStart.getDay());
  const calendarEnd = endOfWeek(monthEnd);

  const days = eachDayOfInterval({
    start: calendarStart,
    end: calendarEnd,
  });

  const nextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));
  const prevMonth = () => setCurrentMonth(addMonths(currentMonth, -1));

  const handleGenerateReport = async () => {
    const yearMonth = format(currentMonth, 'yyyy-MM');
    
    setIsGeneratingReport(true);
    try {
      // Re-enabled cache check: check if report already exists in Firestore
      const existingReport = await getMonthlyReport(journal.id, yearMonth);
      if (existingReport) {
        setShowReport(existingReport);
        setIsGeneratingReport(false);
        return;
      }

      // Filter entries for the current month
      const monthlyEntries = (Object.values(entries || {}) as TradeEntry[]).filter(entry => {
        return isSameMonth(new Date(entry.date), currentMonth);
      });

      if (monthlyEntries.length === 0) {
        alert("No trades found for this month to generate a report.");
        return;
      }

      const reportText = await generateMonthlyReport(journal, monthlyEntries, format(currentMonth, 'MMMM yyyy'));
      const newReport: MonthlyReport = {
        journalId: journal.id,
        yearMonth,
        report: reportText,
        generatedAt: new Date().toISOString()
      };

      await saveMonthlyReport(newReport);
      setShowReport(newReport);
    } catch (err) {
      console.error("Report generation failed", err);
      alert("Failed to generate monthly report. Please try again.");
    } finally {
      setIsGeneratingReport(false);
    }
  };

  // Fix: Object.values on Record can sometimes lose type information in certain TS environments. 
  // Casting to TradeEntry[] ensures 'entry' properties like 'date' and 'trades' are accessible 
  // and that totalMonthlyPL is correctly typed as a number for subsequent comparisons.
  const totalMonthlyPL = (Object.values(entries || {}) as TradeEntry[]).reduce((sum, entry) => {
    const entryDate = new Date(entry.date);
    if (isSameMonth(entryDate, currentMonth)) {
      const dailyProfit = entry.trades?.reduce((s, t) => s + (t.profit || 0), 0) || 0;
      return sum + dailyProfit;
    }
    return sum;
  }, 0);

  const handleUpdateEntry = async (date: string, entry: TradeEntry) => {
    setIsSyncing(true);
    try {
      await saveTradeEntry({ ...entry, journalId: journal.id });
    } catch (err) {
      console.error("Failed to save entry", err);
    } finally {
      setIsSyncing(false);
    }
  };

  const todayDate = startOfDay(new Date());
  const currentMonthEnd = startOfDay(endOfMonth(currentMonth));
  const isAvailable = !isAfter(currentMonthEnd, todayDate);
  const daysUntilAvailable = differenceInDays(currentMonthEnd, todayDate);

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-slate-800/40 p-4 md:p-6 rounded-2xl border border-slate-800">
        <div className="flex items-center gap-3 md:gap-4">
          <button onClick={onBack} className="p-2 hover:bg-slate-700 rounded-full transition-colors shrink-0">
            <ArrowLeft className="w-5 h-5 md:w-6 md:h-6 text-slate-400" />
          </button>
          <div className="min-w-0">
            <h2 className="text-lg md:text-2xl font-bold text-white truncate">{journal.name}</h2>
            <div className="flex items-center gap-2">
              <p className="text-[10px] md:text-sm text-slate-400">Performance Timeline</p>
              {isSyncing && <Loader2 className="w-3 h-3 text-blue-500 animate-spin" />}
            </div>
          </div>
        </div>
        
        <div className="flex flex-col lg:items-end gap-2">
          <Button 
            onClick={handleGenerateReport}
            disabled={isGeneratingReport || !isAvailable}
            variant="ghost" 
            className={`w-full lg:w-[180px] md:lg:w-[220px] h-10 md:h-12 font-black uppercase tracking-widest rounded-xl transition-all shadow-lg ${
              isAvailable 
                ? 'bg-yellow-500 hover:bg-yellow-600 text-slate-950 shadow-yellow-500/20' 
                : 'bg-yellow-500/20 text-yellow-500/60 cursor-not-allowed border border-yellow-500/30 shadow-none'
            }`}
          >
            {isGeneratingReport ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : !isAvailable ? (
              <span className="text-[10px] md:text-xs">Report in {daysUntilAvailable} days</span>
            ) : (
              <>
                <Book className="w-5 h-5 mr-2" />
                Monthly Report
              </>
            )}
          </Button>

          <div className="flex items-center justify-between lg:justify-end gap-4 md:gap-6 w-full">
            <div className="text-left lg:text-right shrink-0">
              <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Month P/L</p>
              <p className={`text-base md:text-xl font-bold ${totalMonthlyPL >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {totalMonthlyPL >= 0 ? '+' : ''}${totalMonthlyPL.toLocaleString()}
              </p>
            </div>

            <div className="flex items-center bg-slate-900 border border-slate-700 rounded-lg p-1 w-full lg:w-[180px] md:lg:w-[220px]">
              <button onClick={prevMonth} className="p-1.5 md:p-2 hover:bg-slate-800 rounded-md transition-colors flex-1 md:flex-none">
                <ChevronLeft className="w-4 h-4 md:w-5 md:h-5 mx-auto" />
              </button>
              <span className="px-2 md:px-4 font-semibold text-xs md:text-sm min-w-[100px] text-center flex-1">
                {format(currentMonth, 'MMM yyyy')}
              </span>
              <button onClick={nextMonth} className="p-1.5 md:p-2 hover:bg-slate-800 rounded-md transition-colors flex-1 md:flex-none">
                <ChevronRight className="w-4 h-4 md:w-5 md:h-5 mx-auto" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-px bg-slate-800 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, i) => (
          <div key={i} className="bg-slate-900/50 py-2 md:py-4 text-center text-[10px] md:text-xs font-bold text-slate-500 uppercase">
            <span className="hidden md:inline">{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][i]}</span>
            <span className="md:hidden">{day}</span>
          </div>
        ))}
        {days.map((day, idx) => {
          const dateStr = format(day, 'yyyy-MM-dd');
          const entry = entries[dateStr];
          const isCurrentMonth = isSameMonth(day, monthStart);
          
          const rawDailyProfit = entry?.trades?.reduce((s, t) => s + (t.profit || 0), 0) || 0;
          const dailyProfit = Math.round(rawDailyProfit * 100) / 100;
          const tradesCount = entry?.trades?.length || 0;
          const winCount = entry?.trades?.filter(t => t.profit > 0).length || 0;
          
          const thumbnail = entry?.trades?.find(t => t.screenshot)?.screenshot;
          
          return (
            <div 
              key={idx}
              onClick={() => setSelectedDate(day)}
              className={`
                min-h-[70px] md:min-h-[120px] p-1 md:p-1.5 transition-all cursor-pointer relative group
                ${isCurrentMonth ? 'bg-slate-900' : 'bg-slate-950 opacity-40'}
                hover:bg-slate-800/80
              `}
            >
              <div className="flex justify-between items-start mb-0.5 md:mb-1">
                <span className={`text-[10px] md:text-xs font-medium ${isSameDay(day, new Date()) ? 'bg-blue-600 px-1 py-0.5 rounded text-white' : 'text-slate-500'}`}>
                  {format(day, 'd')}
                </span>
                {!entry && isCurrentMonth && (
                  <PlusCircle className="w-3 h-3 md:w-4 md:h-4 text-slate-700 opacity-0 group-hover:opacity-100 transition-opacity" />
                )}
              </div>

              {entry && tradesCount > 0 && (
                <div className={`
                  p-0.5 md:p-1.5 rounded-md md:rounded-lg text-[8px] md:text-[10px] h-full flex flex-col justify-between
                  ${dailyProfit >= 0 ? 'bg-emerald-500/10 border border-emerald-500/20' : 'bg-rose-500/10 border border-rose-500/20'}
                `}>
                  <div>
                    <div className={`font-bold text-[9px] md:text-xs mb-0 md:mb-0.5 ${dailyProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'} truncate`}>
                      {dailyProfit >= 0 ? '+' : ''}$
                      {Math.abs(dailyProfit) >= 1000 ? (
                        (dailyProfit/1000).toFixed(1) + 'k'
                      ) : (
                        <>
                          <span className="md:hidden">{Math.round(dailyProfit).toLocaleString()}</span>
                          <span className="hidden md:inline">{dailyProfit.toLocaleString()}</span>
                        </>
                      )}
                    </div>
                    <div className="text-slate-500 hidden md:block text-[9px] leading-tight">
                      {tradesCount} {tradesCount === 1 ? 'Trade' : 'Trades'}
                    </div>
                  </div>
                  {thumbnail && (
                    <div className="mt-1 w-full h-14 md:h-28 bg-slate-800 rounded-md overflow-hidden shrink-0 border border-slate-700/50 shadow-sm">
                      <img src={thumbnail} className="w-full h-full object-cover hover:scale-110 transition-transform duration-500" alt="Chart" />
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {selectedDate && (
        <DailyEntryModal 
          date={format(selectedDate, 'yyyy-MM-dd')}
          initialData={entries[format(selectedDate, 'yyyy-MM-dd')]}
          initialBalance={journal.initialBalance}
          favoriteAssets={favoriteAssets}
          journal={journal}
          onClose={() => setSelectedDate(null)}
          onSave={(entry) => handleUpdateEntry(format(selectedDate, 'yyyy-MM-dd'), entry)}
        />
      )}

      {showReport && (
        <MonthlyReportModal 
          report={showReport.report}
          monthYear={format(currentMonth, 'MMMM yyyy')}
          onClose={() => setShowReport(null)}
        />
      )}
    </div>
  );
};
