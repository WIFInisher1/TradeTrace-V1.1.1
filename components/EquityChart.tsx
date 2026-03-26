
import React, { useMemo, useState } from 'react';
import { format } from 'date-fns';

interface DataPoint {
  date: string;
  balance: number;
}

interface EquityChartProps {
  data: DataPoint[];
  initialBalance: number;
}

export const EquityChart: React.FC<EquityChartProps> = ({ data, initialBalance }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const chartPoints = useMemo(() => {
    if (data.length < 1) return null;

    const balances = data.map(p => p.balance);
    const minBalance = Math.min(...balances, initialBalance) * 0.99;
    const maxBalance = Math.max(...balances, initialBalance) * 1.01;
    const range = maxBalance - minBalance;

    const width = 1000;
    const height = 340; // Reduced height
    const paddingX = 120; // Increased horizontal padding
    const paddingY = 60;

    const coords = data.map((p, i) => ({
      x: (i / (data.length - 1)) * (width - paddingX * 2) + paddingX,
      y: height - ((p.balance - minBalance) / range) * (height - paddingY * 2) - paddingY,
      balance: p.balance,
      date: p.date
    }));

    const linePath = coords.map((c, i) => (i === 0 ? `M ${c.x} ${c.y}` : `L ${c.x} ${c.y}`)).join(' ');
    const areaPath = `${linePath} L ${coords[coords.length - 1].x} ${height} L ${coords[0].x} ${height} Z`;
    
    const baselineY = height - ((initialBalance - minBalance) / range) * (height - paddingY * 2) - paddingY;
    const currentBalance = data[data.length - 1].balance;
    const currentY = height - ((currentBalance - minBalance) / range) * (height - paddingY * 2) - paddingY;

    return { 
      coords, 
      linePath, 
      areaPath, 
      width, 
      height, 
      paddingY, 
      paddingX,
      baselineY, 
      currentY, 
      minBalance, 
      maxBalance, 
      currentBalance 
    };
  }, [data, initialBalance]);

  if (!chartPoints) return (
    <div className="h-64 flex items-center justify-center text-slate-500 italic bg-slate-900/50 rounded-3xl border border-slate-800">
      Need more trade history to generate equity curve...
    </div>
  );

  const { width, height, paddingY, paddingX, linePath, areaPath, baselineY, currentY, currentBalance, maxBalance, minBalance, coords } = chartPoints;

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const svg = e.currentTarget;
    const rect = svg.getBoundingClientRect();
    const mouseX = ((e.clientX - rect.left) / rect.width) * width;
    
    let closestIdx = 0;
    let minDiff = Infinity;
    
    coords.forEach((coord, idx) => {
      const diff = Math.abs(coord.x - mouseX);
      if (diff < minDiff) {
        minDiff = diff;
        closestIdx = idx;
      }
    });
    
    setHoveredIdx(closestIdx);
  };

  const hoveredPoint = hoveredIdx !== null ? coords[hoveredIdx] : null;

  return (
    <div className="w-full bg-slate-900/40 p-4 md:p-8 rounded-2xl md:rounded-[2rem] border border-slate-800/50 relative overflow-visible group">
      {/* Background Decor */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-cyan-500/5 blur-[120px] rounded-full -translate-y-1/2 translate-x-1/2" />
      
      {/* Hover Tooltip */}
      {hoveredPoint && (
        <div 
          className="absolute z-50 pointer-events-none bg-white p-3 rounded-lg shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150"
          style={{ 
            left: `${(hoveredPoint.x / width) * 100}%`, 
            top: '20px',
            transform: 'translateX(-50%)'
          }}
        >
          <p className="text-[10px] font-bold text-slate-900 mb-2">
            Time: {hoveredPoint.date === 'Strategy Start' ? 'Initial' : format(new Date(hoveredPoint.date), 'd MMM yyyy, HH:mm')}
          </p>
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-blue-500" />
              <p className="text-[11px] font-bold text-slate-800">
                Balance: <span className="text-slate-900">${hoveredPoint.balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-slate-800" />
              <p className="text-[11px] font-bold text-slate-600">
                Account size: <span className="text-slate-900">${initialBalance.toLocaleString()}</span>
              </p>
            </div>
          </div>
        </div>
      )}

      <svg 
        viewBox={`0 0 ${width} ${height}`} 
        className="w-full h-auto overflow-visible cursor-crosshair"
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoveredIdx(null)}
      >
        <defs>
          <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#06b6d4" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Horizontal Baseline */}
        <line x1={paddingX} y1={baselineY} x2={width - paddingX} y2={baselineY} stroke="#334155" strokeWidth="1" strokeDasharray="4 4" />
        
        {/* Area Fill */}
        <path d={areaPath} fill="url(#areaGradient)" />

        {/* Main Line */}
        <path d={linePath} fill="none" stroke="#06b6d4" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />

        {/* Hover Indicator Line */}
        {hoveredPoint && (
          <line 
            x1={hoveredPoint.x} y1={paddingY} 
            x2={hoveredPoint.x} y2={height - paddingY} 
            stroke="#94a3b8" strokeWidth="1" strokeDasharray="4 4" 
          />
        )}

        {/* Baseline Label */}
        <g transform={`translate(${paddingX - 10}, ${baselineY})`}>
          <rect x="-110" y="-12" width="100" height="24" rx="4" fill="#000" />
          <text x="-60" y="5" fill="#fff" fontSize="12" fontWeight="700" textAnchor="middle">
            ${initialBalance.toLocaleString()}
          </text>
          <rect x="0" y="-12" width="90" height="24" rx="4" fill="#000" />
          <text x="45" y="5" fill="#fff" fontSize="11" fontWeight="500" textAnchor="middle">
            Account size
          </text>
        </g>

        {/* Current Balance Label */}
        <g transform={`translate(${width - paddingX + 10}, ${currentY})`}>
          <rect x="0" y="-12" width="100" height="24" rx="4" fill="#3b82f6" />
          <text x="50" y="5" fill="#fff" fontSize="12" fontWeight="700" textAnchor="middle">
            ${currentBalance.toLocaleString()}
          </text>
          <rect x="105" y="-12" width="70" height="24" rx="4" fill="#3b82f6" />
          <text x="140" y="5" fill="#fff" fontSize="11" fontWeight="500" textAnchor="middle">
            Balance
          </text>
          <line x1="-width" y1="0" x2="-10" y2="0" stroke="#3b82f6" strokeWidth="1" strokeDasharray="2 2" />
        </g>

        {/* Y Axis Prices */}
        <text x={width - paddingX + 185} y={height - paddingY} fill="#475569" fontSize="10" fontWeight="600" textAnchor="start">${Math.floor(minBalance).toLocaleString()}</text>
        <text x={width - paddingX + 185} y={paddingY} fill="#475569" fontSize="10" fontWeight="600" textAnchor="start">${Math.ceil(maxBalance).toLocaleString()}</text>
      </svg>
      
      {/* Removed the bottom legend/footer row as requested */}
    </div>
  );
};
