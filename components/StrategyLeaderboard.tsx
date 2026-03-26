
import React, { useState } from 'react';
import { Trophy, TrendingUp, TrendingDown, Target, ChevronDown, ChevronUp } from 'lucide-react';

interface LeaderboardEntry {
  id: string;
  name: string;
  expectancy: number;
  winRate: number;
  tradeCount: number;
  totalProfit: number;
}

interface StrategyLeaderboardProps {
  entries: LeaderboardEntry[];
}

export const StrategyLeaderboard: React.FC<StrategyLeaderboardProps> = ({ entries }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const sortedEntries = [...entries].sort((a, b) => b.expectancy - a.expectancy);

  if (entries.length === 0) return null;

  return (
    <div className="mt-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <button 
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between p-4 bg-slate-900/40 border border-slate-800 rounded-2xl hover:bg-slate-800/60 transition-all group"
      >
        <div className="flex items-center gap-3">
          <div className="p-2 bg-amber-500/10 rounded-lg group-hover:bg-amber-500/20 transition-colors">
            <Trophy className="w-5 h-5 text-amber-500" />
          </div>
          <div className="text-left">
            <h2 className="text-xl font-bold text-white">Strategy Leaderboard</h2>
            <p className="text-slate-500 text-[10px] font-black uppercase tracking-widest">Ranked by Expectancy</p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-slate-500 group-hover:text-white transition-colors">
          <span className="text-[10px] font-black uppercase tracking-widest">{isExpanded ? 'Hide' : 'Show'} Rankings</span>
          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </div>
      </button>

      {isExpanded && (
        <div className="mt-4 bg-slate-900/40 border border-slate-800 rounded-2xl overflow-hidden animate-in slide-in-from-top-2 duration-300">
          <div className="grid grid-cols-12 gap-2 md:gap-4 px-4 md:px-6 py-4 border-b border-slate-800 bg-slate-800/30 text-[10px] font-black text-slate-500 uppercase tracking-widest">
            <div className="col-span-2 md:col-span-1">Rank</div>
            <div className="col-span-6 md:col-span-4">Strategy</div>
            <div className="hidden md:block col-span-2 text-center">Trades</div>
            <div className="hidden md:block col-span-2 text-center">Win Rate</div>
            <div className="col-span-4 md:col-span-3 text-right">Expectancy</div>
          </div>

          <div className="divide-y divide-slate-800/50">
            {sortedEntries.map((entry, index) => {
              const isPositive = entry.expectancy >= 0;
              const rankEmoji = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : null;

              return (
                <div 
                  key={entry.id} 
                  className="grid grid-cols-12 gap-2 md:gap-4 px-4 md:px-6 py-4 items-center hover:bg-slate-800/30 transition-colors group"
                >
                  <div className="col-span-2 md:col-span-1 font-black text-slate-500 text-sm">
                    {rankEmoji ? <span className="text-lg">{rankEmoji}</span> : `#${index + 1}`}
                  </div>
                  <div className="col-span-6 md:col-span-4 min-w-0">
                    <p className="font-bold text-white group-hover:text-blue-400 transition-colors truncate">{entry.name}</p>
                    <div className="md:hidden flex items-center gap-2 mt-0.5">
                      <span className="text-[9px] text-slate-500 font-bold uppercase">{entry.tradeCount} Trades</span>
                      <span className={`text-[9px] font-bold uppercase ${entry.winRate >= 50 ? 'text-emerald-500' : 'text-amber-500'}`}>{entry.winRate}% WR</span>
                    </div>
                  </div>
                  <div className="hidden md:block col-span-2 text-center">
                    <p className="text-xs font-medium text-slate-400">{entry.tradeCount}</p>
                  </div>
                  <div className="hidden md:block col-span-2 text-center">
                    <div className="flex flex-col items-center">
                      <p className={`text-xs font-bold ${entry.winRate >= 50 ? 'text-emerald-400' : 'text-amber-400'}`}>
                        {entry.winRate}%
                      </p>
                      <div className="w-12 h-1 bg-slate-800 rounded-full mt-1 overflow-hidden">
                        <div 
                          className={`h-full rounded-full ${entry.winRate >= 50 ? 'bg-emerald-500' : 'bg-amber-500'}`}
                          style={{ width: `${entry.winRate}%` }}
                        />
                      </div>
                    </div>
                  </div>
                  <div className="col-span-4 md:col-span-3 text-right">
                    <div className="flex flex-col items-end">
                      <p className={`text-xs md:text-sm font-black ${isPositive ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {isPositive ? '+' : ''}${entry.expectancy.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </p>
                      <div className="flex items-center gap-1">
                        {isPositive ? (
                          <TrendingUp className="w-3 h-3 text-emerald-500/50" />
                        ) : (
                          <TrendingDown className="w-3 h-3 text-rose-500/50" />
                        )}
                        <span className="text-[8px] md:text-[9px] text-slate-600 font-bold uppercase">Per Trade</span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
