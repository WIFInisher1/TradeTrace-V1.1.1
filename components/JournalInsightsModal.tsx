import React, { useMemo, useState, useEffect } from 'react';
import { X, TrendingUp, TrendingDown, Target, BarChart3, PieChart, Activity, Zap, ShieldAlert, ArrowUpRight, Scale, Loader2, Info } from 'lucide-react';
import { Journal, Trade, TradeEntry } from '../types';
import { Button } from './Button';
import { EquityChart } from './EquityChart';
import { subscribeToEntries } from '../services/syncService';

const DisciplineGauge: React.FC<{ score: number }> = ({ score }) => {
  const normalizedScore = Math.min(100, Math.max(0, score));
  
  // Gauge parameters
  const radius = 80;
  const strokeWidth = 12;
  const center = 100;
  const startAngle = -180;
  const endAngle = 0;
  const angleRange = endAngle - startAngle;
  
  // Calculate polar to cartesian
  const polarToCartesian = (centerX: number, centerY: number, radius: number, angleInDegrees: number) => {
    const angleInRadians = (angleInDegrees * Math.PI) / 180.0;
    return {
      x: centerX + radius * Math.cos(angleInRadians),
      y: centerY + radius * Math.sin(angleInRadians),
    };
  };

  // Generate arc path
  const describeArc = (x: number, y: number, radius: number, startAngle: number, endAngle: number) => {
    const start = polarToCartesian(x, y, radius, endAngle);
    const end = polarToCartesian(x, y, radius, startAngle);
    const largeArcFlag = endAngle - startAngle <= 180 ? "0" : "1";
    return [
      "M", start.x, start.y,
      "A", radius, radius, 0, largeArcFlag, 0, end.x, end.y
    ].join(" ");
  };

  // Get color based on score
  const getColor = (val: number) => {
    if (val < 30) return '#ef4444'; // red-500
    if (val < 80) return '#eab308'; // yellow-500
    return '#22c55e'; // green-500
  };

  const getLabel = (val: number) => {
    if (val < 30) return 'Poor';
    if (val < 60) return 'Fair';
    if (val < 80) return 'Good';
    if (val < 95) return 'Very Good';
    return 'Excellent';
  };

  const currentColor = getColor(normalizedScore);
  const currentLabel = getLabel(normalizedScore);

  // Calculate the current angle for the score
  const currentAngle = startAngle + (normalizedScore / 100) * angleRange;

  return (
    <div className="bg-slate-900/60 p-6 rounded-[2rem] border border-slate-800 flex flex-col items-center relative overflow-hidden group">
      <div className="w-full flex justify-between items-center mb-6">
        <h4 className="text-lg font-bold text-white">Discipline Score</h4>
      </div>

      <div className="flex gap-4 mb-8">
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full bg-red-500" />
          <span className="text-[10px] font-bold text-slate-500 uppercase">0 - 30%</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full bg-yellow-500" />
          <span className="text-[10px] font-bold text-slate-500 uppercase">30 - 80%</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full bg-green-500" />
          <span className="text-[10px] font-bold text-slate-500 uppercase">80 - 100%</span>
        </div>
      </div>

      <div className="relative w-full max-w-[240px] aspect-[2/1] mb-4">
        <svg viewBox="0 0 200 120" className="w-full h-full">
          {/* Background Track */}
          <path
            d={describeArc(center, center, radius, startAngle, endAngle)}
            fill="none"
            stroke="#1e293b"
            strokeWidth={strokeWidth}
            strokeDasharray="1.5 1.5"
          />
          
          {/* Gradient Definition */}
          <defs>
            <linearGradient id="gaugeGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ef4444" />
              <stop offset="50%" stopColor="#eab308" />
              <stop offset="100%" stopColor="#22c55e" />
            </linearGradient>
          </defs>

          {/* Progress Arc */}
          <path
            d={describeArc(center, center, radius, startAngle, currentAngle)}
            fill="none"
            stroke="url(#gaugeGradient)"
            strokeWidth={strokeWidth}
            strokeDasharray="1.5 1.5"
            className="transition-all duration-1000 ease-out"
          />

          {/* Ticks/Markers */}
          {[0, 30, 50, 80, 100].map((tick) => {
            const angle = startAngle + (tick / 100) * angleRange;
            const point = polarToCartesian(center, center, radius + 15, angle);
            return (
              <text
                key={tick}
                x={point.x}
                y={point.y}
                textAnchor="middle"
                dominantBaseline="middle"
                className="text-[8px] font-black fill-slate-500"
              >
                {tick}%
              </text>
            );
          })}
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-end pb-2">
          <span className="text-3xl font-black text-white">{Math.round(normalizedScore)}%</span>
          <span className="text-sm font-bold uppercase tracking-widest" style={{ color: currentColor }}>
            {currentLabel}
          </span>
        </div>
      </div>
    </div>
  );
};

interface JournalInsightsModalProps {
  journal: Journal;
  onClose: () => void;
}

export const JournalInsightsModal: React.FC<JournalInsightsModalProps> = ({ journal, onClose }) => {
  const [entries, setEntries] = useState<Record<string, TradeEntry>>(journal.entries || {});
  const [loading, setLoading] = useState(!journal.entries);

  useEffect(() => {
    // If entries aren't passed in (which is the case when opening from the main list),
    // we subscribe to them for this specific journal.
    const unsubscribe = subscribeToEntries(journal.id, (updatedEntries) => {
      setEntries(updatedEntries);
      setLoading(false);
    });
    return () => unsubscribe();
  }, [journal.id]);

  const stats = useMemo(() => {
    // Safely handle missing entries using fallback to empty object
    const allEntries = (Object.values(entries || {}) as TradeEntry[])
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    const allTrades: Trade[] = allEntries.flatMap(entry => entry.trades || []);

    if (allTrades.length === 0) return null;

    // 2. Generate Equity Data with real dates
    let runningBalance = journal.initialBalance;
    const equityData: { date: string; balance: number }[] = [];
    
    // Starting point
    equityData.push({ date: 'Strategy Start', balance: journal.initialBalance });

    allEntries.forEach(entry => {
      (entry.trades || []).forEach(t => {
        runningBalance += t.profit;
        equityData.push({
          date: entry.date,
          balance: runningBalance
        });
      });
    });

    const wins = allTrades.filter(t => t.profit > 0);
    const losses = allTrades.filter(t => t.profit < 0);
    const totalTrades = allTrades.length;

    const totalProfit = wins.reduce((sum, t) => sum + t.profit, 0);
    const totalLoss = losses.reduce((sum, t) => sum + Math.abs(t.profit), 0);

    const winRate = (wins.length / totalTrades) * 100;
    const avgProfit = wins.length > 0 ? totalProfit / wins.length : 0;
    const avgLoss = losses.length > 0 ? totalLoss / losses.length : 0;
    const profitFactor = totalLoss === 0 ? totalProfit : totalProfit / totalLoss;

    const expectancy = (winRate / 100 * avgProfit) - ((1 - winRate / 100) * avgLoss);

    // RR Calculation: Average of planned Risk:Reward ratios for all trades
    const tradesWithRR = allTrades.filter(t => Math.abs(t.entry - t.stopLoss) > 0);
    const totalPlannedRR = tradesWithRR.reduce((sum, t) => {
      const risk = Math.abs(t.entry - t.stopLoss);
      const reward = Math.abs(t.takeProfit - t.entry);
      return sum + (reward / risk);
    }, 0);
    const avgRR = tradesWithRR.length > 0 ? totalPlannedRR / tradesWithRR.length : 0;

    // Avg Winning RR Calculation
    const winningTradesWithRR = tradesWithRR.filter(t => t.profit > 0);
    const totalWinningRR = winningTradesWithRR.reduce((sum, t) => {
      const risk = Math.abs(t.entry - t.stopLoss);
      const reward = Math.abs(t.takeProfit - t.entry);
      return sum + (reward / risk);
    }, 0);
    const avgWinningRR = winningTradesWithRR.length > 0 ? totalWinningRR / winningTradesWithRR.length : 0;

    // Sharpe Ratio
    const profits = allTrades.map(t => t.profit);
    const mean = profits.reduce((a, b) => a + b, 0) / totalTrades;
    const variance = profits.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / totalTrades;
    const stdDev = Math.sqrt(variance);
    const sharpeRatio = stdDev === 0 ? 0 : mean / stdDev;

    // Discipline Score Calculation
    // Formula: (1 - |Most Profitable or Losing Day| / Σ |Absolute Result of All Trading Days|) * 100%
    const dailyResults = allEntries.map(entry => {
      return (entry.trades || []).reduce((sum, t) => sum + t.profit, 0);
    });

    const absDailyResults = dailyResults.map(Math.abs);
    const sumAbsDailyResults = absDailyResults.reduce((a, b) => a + b, 0);
    const maxAbsDailyResult = absDailyResults.length > 0 ? Math.max(...absDailyResults) : 0;

    const disciplineScore = sumAbsDailyResults === 0 ? 0 : (1 - (maxAbsDailyResult / sumAbsDailyResults)) * 100;

    return {
      totalTrades,
      winRate,
      avgProfit,
      avgLoss,
      profitFactor,
      expectancy,
      avgRR,
      avgWinningRR,
      sharpeRatio,
      disciplineScore,
      wins: wins.length,
      losses: losses.length,
      equityData,
      totalNetPL: runningBalance - journal.initialBalance,
      currentBalance: runningBalance
    };
  }, [journal.initialBalance, entries]);

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-slate-950 animate-in fade-in duration-300">
      {/* Header */}
      <div className="p-4 md:p-6 border-b border-slate-800 flex items-center justify-between bg-slate-950 shrink-0">
        <div className="flex items-center gap-3 md:gap-4">
          <div className="p-2 md:p-3 bg-blue-600 rounded-xl md:rounded-2xl shadow-lg shadow-blue-900/40">
            <BarChart3 className="w-5 h-5 md:w-6 md:h-6 text-white" />
          </div>
          <div>
            <h2 className="text-lg md:text-2xl font-black text-white tracking-tight uppercase italic flex items-center gap-2">
              Advanced <span className="text-blue-500">Analytics</span>
            </h2>
            <p className="text-[10px] md:text-xs text-slate-500 font-bold tracking-widest uppercase">Strategy: {journal.name}</p>
          </div>
        </div>
        <button 
          onClick={onClose} 
          className="p-2 md:p-3 bg-slate-900 hover:bg-slate-800 rounded-xl md:rounded-2xl text-slate-400 hover:text-white transition-all border border-slate-800"
          aria-label="Close analytics"
        >
          <X className="w-5 h-5 md:w-6 md:h-6" />
        </button>
      </div>

      {/* Main Content Scrollable */}
      <div className="flex-1 overflow-y-auto custom-scrollbar">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-40 gap-4">
            <Loader2 className="w-10 h-10 text-blue-500 animate-spin" />
            <p className="text-slate-500 font-bold uppercase tracking-widest text-xs">Syncing Performance Data...</p>
          </div>
        ) : !stats ? (
          <div className="flex flex-col items-center justify-center py-40 gap-4 max-w-md mx-auto text-center px-6">
            <BarChart3 className="w-20 h-20 text-slate-800 mb-2" />
            <h3 className="text-xl font-bold text-slate-300">Insufficient Trade History</h3>
            <p className="text-slate-500 text-sm">Document more trades in your calendar to unlock advanced growth curves and efficiency metrics.</p>
            <Button variant="secondary" onClick={onClose} className="mt-4">Return to Journal</Button>
          </div>
        ) : (
          <div className="max-w-6xl mx-auto p-4 md:p-8 space-y-8 md:space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
            
            {/* Section 1: Visual Performance */}
            <div className="space-y-6">
              <div className="flex justify-between items-end">
                <div>
                  <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-1">Growth Curve</h3>
                  <p className="text-3xl font-black text-white">${stats.currentBalance.toLocaleString()}</p>
                </div>
              </div>
              
              <EquityChart data={stats.equityData} initialBalance={journal.initialBalance} />
            </div>

            {/* Section 2: Key Metrics Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
              <div className="bg-slate-900/60 p-5 md:p-6 rounded-2xl md:rounded-[2rem] border border-slate-800">
                <div className="p-4 bg-emerald-500/10 rounded-2xl w-fit mb-4">
                  <PieChart className="w-6 h-6 text-emerald-500" />
                </div>
                <p className="text-[10px] text-slate-500 uppercase font-black mb-1">Win Rate</p>
                <p className="text-3xl font-black text-white">{stats.winRate.toFixed(1)}%</p>
                <div className="mt-3 flex gap-2">
                  <span className="text-[10px] font-bold text-emerald-500 uppercase">{stats.wins} Wins</span>
                  <span className="text-[10px] font-bold text-slate-600 uppercase">/</span>
                  <span className="text-[10px] font-bold text-rose-500 uppercase">{stats.losses} Losses</span>
                </div>
              </div>

              <div className="bg-slate-900/60 p-5 md:p-6 rounded-2xl md:rounded-[2rem] border border-slate-800">
                <div className="p-4 bg-indigo-500/10 rounded-2xl w-fit mb-4">
                  <Target className="w-6 h-6 text-indigo-500" />
                </div>
                <p className="text-[10px] text-slate-500 uppercase font-black mb-1">Avg Risk:Reward</p>
                <div className="flex flex-col">
                  <p className="text-3xl font-black text-white">1:{stats.avgRR.toFixed(2)}</p>
                  <p className="text-[10px] font-bold text-emerald-500 uppercase mt-1">Avg Win RR: 1:{stats.avgWinningRR.toFixed(2)}</p>
                </div>
                <p className="text-[10px] text-slate-600 mt-3 font-bold uppercase italic">Planned Setup Ratio</p>
              </div>

              <div className="bg-slate-900/60 p-5 md:p-6 rounded-2xl md:rounded-[2rem] border border-slate-800">
                <div className="p-4 bg-blue-500/10 rounded-2xl w-fit mb-4">
                  <Activity className="w-6 h-6 text-blue-500" />
                </div>
                <p className="text-[10px] text-slate-500 uppercase font-black mb-1">Profit Factor</p>
                <p className={`text-3xl font-black ${stats.profitFactor >= 1.5 ? 'text-emerald-400' : 'text-blue-400'}`}>
                  {stats.profitFactor.toFixed(2)}
                </p>
                <p className="text-[10px] text-slate-600 mt-3 font-bold uppercase italic">Efficiency Index</p>
              </div>

              <div className="bg-slate-900/60 p-5 md:p-6 rounded-2xl md:rounded-[2rem] border border-slate-800">
                <div className="p-4 bg-amber-500/10 rounded-2xl w-fit mb-4">
                  <ShieldAlert className="w-6 h-6 text-amber-500" />
                </div>
                <p className="text-[10px] text-slate-500 uppercase font-black mb-1">Sharpe Ratio</p>
                <p className="text-3xl font-black text-white">{stats.sharpeRatio.toFixed(2)}</p>
                <p className="text-[10px] text-slate-600 mt-3 font-bold uppercase italic">Stability Score</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <DisciplineGauge score={stats.disciplineScore} />

              <div className="bg-slate-900/60 p-6 md:p-8 rounded-2xl md:rounded-[2rem] border border-slate-800 border-l-4 border-l-blue-500">
                <div className="flex items-center gap-4 mb-6 md:mb-8">
                  <div className="p-3 md:p-4 bg-blue-500/20 rounded-2xl">
                     <Zap className="w-6 h-6 md:w-8 md:h-8 text-blue-400" />
                  </div>
                  <div>
                     <p className="text-[10px] text-slate-500 uppercase font-black tracking-widest">Expected Value</p>
                     <h4 className="text-2xl md:text-3xl font-black text-white">Strategy Expectancy</h4>
                  </div>
                </div>
                <p className={`text-4xl md:text-6xl font-black mb-4 tracking-tighter ${stats.expectancy >= 0 ? 'text-white' : 'text-rose-400'}`}>
                  ${stats.expectancy.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                </p>
                <p className="text-sm text-slate-500 font-medium leading-relaxed">
                  This indicates the average dollar amount you can expect to win (or lose) per trade over the long term, 
                  factoring in your win rate and historical payouts.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-1 gap-4">
               <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 <div className="bg-slate-900/60 p-6 rounded-3xl border border-slate-800 flex justify-between items-center group">
                   <div>
                     <p className="text-[10px] text-slate-500 uppercase font-black mb-1">Average Win</p>
                     <p className="text-2xl font-black text-emerald-400">${stats.avgProfit.toLocaleString(undefined, { maximumFractionDigits: 2 })}</p>
                   </div>
                   <div className="p-3 bg-emerald-500/10 rounded-xl group-hover:scale-110 transition-transform">
                     <TrendingUp className="w-5 h-5 text-emerald-500" />
                   </div>
                 </div>
                 
                 <div className="bg-slate-900/60 p-6 rounded-3xl border border-slate-800 flex justify-between items-center group">
                   <div>
                     <p className="text-[10px] text-slate-500 uppercase font-black mb-1">Average Loss</p>
                     <p className="text-2xl font-black text-rose-400">${stats.avgLoss.toLocaleString(undefined, { maximumFractionDigits: 2 })}</p>
                   </div>
                   <div className="p-3 bg-rose-500/10 rounded-xl group-hover:scale-110 transition-transform">
                     <TrendingDown className="w-5 h-5 text-rose-500" />
                   </div>
                 </div>
               </div>
            </div>

            {/* Mobile Exit Button */}
            <div className="md:hidden pt-4">
              <Button 
                variant="secondary" 
                onClick={onClose} 
                className="w-full h-14 rounded-2xl text-lg font-bold"
              >
                Exit Analytics
              </Button>
            </div>
          </div>
        )}
        <div className="h-20" />
      </div>
    </div>
  );
};