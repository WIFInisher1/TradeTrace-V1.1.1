
import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { X, ClipboardList, Plus, Trash2, Crosshair, Check, ChevronLeft, ChevronDown, ChevronUp, Image as ImageIcon, MessageSquare, Edit2, Trophy, Star, ShieldCheck, Percent, Scale, AlertCircle, History, Settings, Clock, Sparkles } from 'lucide-react';
import { format } from 'date-fns';
import { Button } from './Button';
import { ImageUpload } from './ImageUpload';
import { TradeEntry, Trade, PartialProfit, StopLossLevel, Journal } from '../types';
import { deleteFileAndSync, updateFileMetadata, deleteTrade, toggleFavoriteAsset } from '../services/syncService';
import { ConfirmationModal } from './ConfirmationModal';
import { analyzeTrade } from '../services/geminiService';
import { Loader2 } from 'lucide-react';

const POPULAR_ASSETS = [
  'EURUSD', 'GBPUSD', 'USDJPY', 'AUDUSD', 'USDCAD', 'USDCHF', 'NZDUSD', 'EURGBP', 'EURJPY', 'GBPJPY', 'AUDJPY', 'EURAUD', 'EURCAD', 'GBPCAD',
  'BTCUSD', 'ETHUSD', 'SOLUSD', 'XRPUSD', 'ADAUSD', 'DOGEUSD', 'AVAXUSD', 'DOTUSD', 'LINKUSD', 'MATICUSD', 'LTCUSD', 'SHIBUSD',
  'NAS100', 'SPX500', 'US30', 'GER40', 'UK100', 'JPN225', 'HK50', 'XAUUSD', 'XAGUSD', 'WTI', 'BRENT',
  'AAPL', 'TSLA', 'NVDA', 'MSFT', 'AMZN', 'GOOGL', 'META', 'BRK.B', 'UNH', 'JNJ', 'XOM', 'V', 'TSM', 'WMT', 'PG', 'MA', 'AVGO'
].sort();

interface DailyEntryModalProps {
  date: string;
  initialData?: TradeEntry;
  initialBalance: number;
  favoriteAssets: string[];
  journal: Journal;
  onClose: () => void;
  onSave: (entry: TradeEntry) => void;
}

export const DailyEntryModal: React.FC<DailyEntryModalProps> = ({ date, initialData, initialBalance, favoriteAssets, journal, onClose, onSave }) => {
  const [trades, setTrades] = useState<Trade[]>(initialData?.trades || []);
  const [selectedTradeId, setSelectedTradeId] = useState<string | null>(null);
  const [isAddingTrade, setIsAddingTrade] = useState(false);
  const [isEditingSelected, setIsEditingSelected] = useState(false);
  const [assetSearch, setAssetSearch] = useState('');
  const [showAssetList, setShowAssetList] = useState(false);
  
  const [showPartialForm, setShowPartialForm] = useState(false);
  const [partialInputMode, setPartialInputMode] = useState<'profit' | 'percent'>('profit');
  const [partialData, setPartialData] = useState({ profit: '', price: '', exitTime: '00:00' });
  const [showFinalCloseForm, setShowFinalCloseForm] = useState<{ type: 'TP' | 'SL' } | null>(null);
  const [finalExitTime, setFinalExitTime] = useState('00:00');
  const [showAlteredSLForm, setShowAlteredSLForm] = useState(false);
  const [newSLPrice, setNewSLPrice] = useState('');
  const [riskMode, setRiskMode] = useState<'percent' | 'dollar'>('percent');
  const [tradeToDelete, setTradeToDelete] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isAnalyzingTrade, setIsAnalyzingTrade] = useState(false);
  const [isReportExpanded, setIsReportExpanded] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [editingPartialId, setEditingPartialId] = useState<string | null>(null);
  const [isDateConfirmed, setIsDateConfirmed] = useState(false);

  const todayStr = useMemo(() => format(new Date(), 'yyyy-MM-dd'), []);
  const isSelectedDateNotToday = date !== todayStr;
  const hasNoTrades = trades.length === 0;

  const assetDropdownRef = useRef<HTMLDivElement>(null);
  const isDirtyRef = useRef(false);
  const entryIdRef = useRef(initialData?.id || Math.random().toString(36).substr(2, 9));

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (assetDropdownRef.current && !assetDropdownRef.current.contains(event.target as Node)) {
        setShowAssetList(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleManualSave = useCallback(() => {
    if (!isDirtyRef.current) return;
    onSave({
      id: entryIdRef.current,
      journalId: initialData?.journalId || '',
      date,
      trades,
      notes: initialData?.notes || '',
      screenshot: initialData?.screenshot || '',
      editedScreenshot: initialData?.editedScreenshot || ''
    });
    isDirtyRef.current = false;
  }, [trades, date, initialData, onSave]);

  useEffect(() => {
    const timer = setTimeout(handleManualSave, 1500);
    return () => clearTimeout(timer);
  }, [handleManualSave]);

  const handleCloseModal = () => {
    let finalTrades = trades;
    let shouldSave = isDirtyRef.current;

    if (isAddingTrade) {
      const isFormEmpty = !newTrade.asset.trim() && !newTrade.entry && !newTrade.stopLoss && !newTrade.takeProfit;
      if (!isFormEmpty) {
        const errors = validateTrade(newTrade);
        if (errors.length > 0) {
          setFormError(errors[0]);
          return;
        }
        finalTrades = handleConfirmTrade();
        shouldSave = true;
      }
    } else if (isEditingSelected && tempEditTrade) {
      const errors = validateTrade(tempEditTrade);
      if (errors.length > 0) {
        setFormError(errors[0]);
        return;
      }
      finalTrades = commitEditTrade();
      shouldSave = true;
    }
    
    if (shouldSave) {
      onSave({
        id: entryIdRef.current,
        journalId: initialData?.journalId || '',
        date,
        trades: finalTrades,
        notes: initialData?.notes || '',
        screenshot: initialData?.screenshot || '',
        editedScreenshot: initialData?.editedScreenshot || ''
      });
      isDirtyRef.current = false;
    }
    setEditingPartialId(null);
    onClose();
  };

  const validateTrade = (trade: { asset: string, entry: string, stopLoss: string, takeProfit: string }) => {
    // All fields are now optional as per user request
    return [];
  };

  const [newTrade, setNewTrade] = useState({
    asset: '',
    entry: '',
    stopLoss: '',
    takeProfit: '',
    riskPercent: '1.0',
    result: 'Win' as 'Win' | 'Loss',
    timeStamp: '00:00'
  });

  const displayAssets = useMemo(() => {
    let filtered = POPULAR_ASSETS;
    if (assetSearch) {
      filtered = POPULAR_ASSETS.filter(s => s.toLowerCase().includes(assetSearch.toLowerCase()));
    }
    return [...filtered].sort((a, b) => {
      const aFav = favoriteAssets.includes(a);
      const bFav = favoriteAssets.includes(b);
      if (aFav && !bFav) return -1;
      if (!aFav && bFav) return 1;
      return a.localeCompare(b);
    });
  }, [assetSearch, favoriteAssets]);

  const dailyTotals = useMemo(() => {
    const rawProfit = trades.reduce((sum, t) => sum + (t.profit || 0), 0);
    const profit = Math.round(rawProfit * 100) / 100;
    const winCount = trades.filter(t => t.profit > 0).length;
    return { profit, winCount, count: trades.length };
  }, [trades]);

  const toggleFavorite = (e: React.MouseEvent, sym: string) => {
    e.stopPropagation();
    const isCurrentlyFavorite = favoriteAssets.includes(sym);
    toggleFavoriteAsset(sym, !isCurrentlyFavorite);
  };

  const calculateTradeResult = (t: { 
    entry: string | number; 
    stopLoss: string | number; 
    takeProfit: string | number; 
    riskPercent: string | number; 
    result?: string;
    partials?: PartialProfit[];
    stopLossHistory?: StopLossLevel[];
    status?: 'open' | 'closed';
    exitPrice?: number;
    closedBy?: 'TP' | 'SL';
  }) => {
    const entry = parseFloat(String(t.entry)) || 0;
    const sl = parseFloat(String(t.stopLoss)) || 0;
    const tp = parseFloat(String(t.takeProfit)) || 0;
    const riskPct = parseFloat(String(t.riskPercent)) || 0;
    const isOpen = t.status === 'open';

    const side: 'Long' | 'Short' = entry > sl ? 'Long' : 'Short';
    const riskAmount = initialBalance * (riskPct / 100);
    const riskDist = Math.abs(entry - sl);

    let totalProfit = 0;
    let percentageRemaining = 100;
    const partialProfits: Record<string, number> = {};
    let finalProfit = 0;

    if (t.partials && t.partials.length > 0) {
      t.partials.forEach(p => {
        const partialRiskAmount = riskAmount * (p.percentage / 100);
        const distanceToPartial = Math.abs(p.price - entry);
        const partialRR = riskDist === 0 ? 0 : distanceToPartial / riskDist;
        const isPartialProfit = side === 'Long' ? p.price > entry : p.price < entry;
        
        // Use manual profit if provided, otherwise calculate
        const profitValue = p.profit !== undefined ? p.profit : (isPartialProfit ? (partialRiskAmount * partialRR) : (-partialRiskAmount * partialRR));
        
        totalProfit += profitValue;
        percentageRemaining -= p.percentage;
        partialProfits[p.id] = Math.round(profitValue * 100) / 100;
      });
    }

    if (!isOpen) {
      const remainingRiskAmount = riskAmount * (Math.max(0, percentageRemaining) / 100);
      
      if (t.exitPrice !== undefined) {
        // Manual Exit Price Logic
        const distToExit = Math.abs(t.exitPrice - entry);
        const exitRR = riskDist === 0 ? 0 : distToExit / riskDist;
        const isExitProfit = side === 'Long' ? t.exitPrice > entry : t.exitPrice < entry;
        finalProfit = isExitProfit ? (remainingRiskAmount * exitRR) : (-remainingRiskAmount * exitRR);
      } else {
        // Fallback to TP/SL logic if no explicit exit price provided
        const latestSL = t.stopLossHistory && t.stopLossHistory.length > 0 ? t.stopLossHistory[t.stopLossHistory.length - 1] : null;
        const effectiveResult = t.closedBy ? (t.closedBy === 'SL' ? 'Loss' : 'Win') : t.result;
        
        if (effectiveResult === 'Loss') {
          const slPrice = latestSL ? latestSL.price : sl;
          const distToSL = Math.abs(slPrice - entry);
          const slRR = riskDist === 0 ? 0 : distToSL / riskDist;
          const isSLInProfit = side === 'Long' ? slPrice > entry : slPrice < entry;
          finalProfit = isSLInProfit ? (remainingRiskAmount * slRR) : (-remainingRiskAmount * slRR);
        } else {
          const rewardDist = Math.abs(tp - entry);
          const rr = riskDist === 0 ? 0 : rewardDist / riskDist;
          finalProfit = remainingRiskAmount * rr;
        }
      }
      totalProfit += finalProfit;
    }

    return { 
      side, 
      profit: Math.round(totalProfit * 100) / 100, 
      percentageRemaining: Math.max(0, percentageRemaining),
      partialProfits,
      finalProfit: Math.round(finalProfit * 100) / 100
    };
  };

  const handleConfirmTrade = () => {
    const errors = validateTrade(newTrade);
    if (errors.length > 0) {
      setFormError(errors[0]);
      return trades;
    }
    setFormError(null);

    const { side, profit } = calculateTradeResult({ ...newTrade, status: 'open' });
    const trade: Trade = {
      id: Math.random().toString(36).substr(2, 9),
      asset: newTrade.asset || 'UNKNOWN',
      type: side,
      entry: parseFloat(newTrade.entry) || 0,
      stopLoss: parseFloat(newTrade.stopLoss) || 0,
      takeProfit: parseFloat(newTrade.takeProfit) || 0,
      riskPercent: parseFloat(newTrade.riskPercent) || 0,
      profit: profit,
      notes: '',
      screenshot: '',
      partials: [],
      stopLossHistory: [],
      status: 'open',
      timeStamp: newTrade.timeStamp || '00:00'
    };
    const nextTrades = [...trades, trade];
    setTrades(nextTrades);
    isDirtyRef.current = true;
    resetAddForm();
    return nextTrades;
  };

  const resetAddForm = () => {
    setNewTrade({ asset: '', entry: '', stopLoss: '', takeProfit: '', riskPercent: '1.0', result: 'Win', timeStamp: '00:00' });
    setAssetSearch('');
    setIsAddingTrade(false);
    setShowAssetList(false);
    setFormError(null);
  };

  const startEditingTrade = (trade: Trade) => {
    setTempEditTrade({
      asset: trade.asset,
      entry: trade.entry.toString(),
      stopLoss: trade.stopLoss.toString(),
      takeProfit: trade.takeProfit.toString(),
      riskPercent: trade.riskPercent.toString(),
      result: trade.profit >= 0 ? 'Win' : 'Loss',
      timeStamp: trade.timeStamp || '00:00'
    });
    setAssetSearch('');
    setIsEditingSelected(true);
  };

  const commitEditTrade = () => {
    if (!tempEditTrade || !selectedTradeId) return trades;
    
    const errors = validateTrade(tempEditTrade);
    if (errors.length > 0) {
      setFormError(errors[0]);
      return trades;
    }
    setFormError(null);

    const currentTrade = trades.find(t => t.id === selectedTradeId);
    const { side, profit } = calculateTradeResult({
      ...tempEditTrade,
      partials: currentTrade?.partials,
      stopLossHistory: currentTrade?.stopLossHistory,
      status: currentTrade?.status,
      exitPrice: currentTrade?.exitPrice
    });
    const nextTrades = updateTradeContent(selectedTradeId, {
      asset: tempEditTrade.asset,
      type: side,
      entry: parseFloat(tempEditTrade.entry) || 0,
      stopLoss: parseFloat(tempEditTrade.stopLoss) || 0,
      takeProfit: parseFloat(tempEditTrade.takeProfit) || 0,
      riskPercent: parseFloat(tempEditTrade.riskPercent) || 0,
      profit: profit,
      timeStamp: tempEditTrade.timeStamp
    });
    setIsEditingSelected(false);
    setTempEditTrade(null);
    setShowAssetList(false);
    setAssetSearch('');
    return nextTrades;
  };

  const removeTrade = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setTradeToDelete(id);
  };

  const handleConfirmDeleteTrade = async () => {
    if (!tradeToDelete) return;
    setIsDeleting(true);
    try {
      const tradeToRemove = trades.find(t => t.id === tradeToDelete);
      if (tradeToRemove?.screenshot) {
        await deleteFileAndSync(tradeToDelete);
      }
      await deleteTrade(tradeToDelete);
      setTrades(prev => prev.filter(t => t.id !== tradeToDelete));
      isDirtyRef.current = true;
      if (selectedTradeId === tradeToDelete) setSelectedTradeId(null);
    } catch (err) {
      console.error("Delete failed", err);
    } finally {
      setIsDeleting(false);
      setTradeToDelete(null);
    }
  };

  const updateTradeContent = (id: string, updates: Partial<Trade> & { result?: 'Win' | 'Loss' }) => {
    isDirtyRef.current = true;
    const { result: forcedResult, ...tradeUpdates } = updates;
    const nextTrades = trades.map(t => {
      if (t.id === id) {
        const merged = { ...t, ...tradeUpdates };
        const resultCalc = calculateTradeResult({
          entry: merged.entry,
          stopLoss: merged.stopLoss,
          takeProfit: merged.takeProfit,
          riskPercent: merged.riskPercent,
          result: forcedResult || (merged.profit >= 0 ? 'Win' : 'Loss'),
          partials: merged.partials,
          stopLossHistory: merged.stopLossHistory,
          status: merged.status,
          exitPrice: merged.exitPrice,
          closedBy: merged.closedBy
        });

        // Auto-close if 100% position is reached via partials
        let finalStatus = merged.status;
        if (resultCalc.percentageRemaining === 0) {
          finalStatus = 'closed';
        }

        if (tradeUpdates.notes !== undefined && t.screenshot) {
          updateFileMetadata(id, { notes: tradeUpdates.notes });
        }
        return { ...merged, type: resultCalc.side, profit: resultCalc.profit, status: finalStatus };
      }
      return t;
    });
    setTrades(nextTrades);
    return nextTrades;
  };

  const selectedTrade = trades.find(t => t.id === selectedTradeId);
  const isSelectedTradeOpen = selectedTrade?.status === 'open';
  
  const currentTradeCalc = useMemo(() => {
    if (!selectedTrade) return null;
    return calculateTradeResult({
      ...selectedTrade,
      result: selectedTrade.closedBy === 'SL' ? 'Loss' : (selectedTrade.closedBy === 'TP' ? 'Win' : (selectedTrade.profit >= 0 ? 'Win' : 'Loss'))
    });
  }, [selectedTrade, initialBalance]);

  const remainingPos = currentTradeCalc?.percentageRemaining || 0;

  const handleAddPartial = () => {
    if (!selectedTradeId || !partialData.profit || !partialData.price) return;
    const currentTrade = trades.find(t => t.id === selectedTradeId);
    if (!currentTrade) return;

    const inputValue = parseFloat(partialData.profit);
    const exitPrice = parseFloat(partialData.price);
    const entry = currentTrade.entry;
    const sl = currentTrade.stopLoss;
    const riskPct = currentTrade.riskPercent;
    
    const riskAmount = initialBalance * (riskPct / 100);
    const riskDist = Math.abs(entry - sl);
    
    if (riskDist === 0 || riskAmount === 0) return;

    const priceDist = Math.abs(exitPrice - entry);
    if (priceDist === 0) return;

    let calculatedPercentage = 0;
    let profit = 0;

    if (partialInputMode === 'profit') {
      // % Closed = (Profit * |Entry - SL| * 100) / (RiskAmount * |ExitPrice - EntryPrice|)
      calculatedPercentage = (Math.abs(inputValue) * riskDist * 100) / (riskAmount * priceDist);
      profit = inputValue;
    } else {
      // Input is percentage
      calculatedPercentage = inputValue;
      // Profit = (Percentage / 100) * RiskAmount * (|ExitPrice - EntryPrice| / |Entry - SL|)
      const side: 'Long' | 'Short' = entry > sl ? 'Long' : 'Short';
      const isProfit = side === 'Long' ? exitPrice > entry : exitPrice < entry;
      const rr = priceDist / riskDist;
      profit = (calculatedPercentage / 100) * riskAmount * rr;
      if (!isProfit) profit = -profit;
    }

    calculatedPercentage = Math.round(calculatedPercentage * 100) / 100;

    // When editing, we should calculate remainingPos without the current partial
    let otherPartialsPercentage = 0;
    if (currentTrade.partials) {
      currentTrade.partials.forEach(p => {
        if (p.id !== editingPartialId) {
          otherPartialsPercentage += p.percentage;
        }
      });
    }
    const currentRemainingPos = 100 - otherPartialsPercentage;

    if (isNaN(calculatedPercentage) || calculatedPercentage <= 0 || calculatedPercentage > currentRemainingPos + 0.01) {
      if (calculatedPercentage > currentRemainingPos) calculatedPercentage = currentRemainingPos;
      else return;
    }

    let updatedPartials: PartialProfit[] = [];
    if (editingPartialId) {
      updatedPartials = (currentTrade.partials || []).map(p => 
        p.id === editingPartialId 
          ? { ...p, percentage: calculatedPercentage, price: exitPrice, profit: Math.round(profit * 100) / 100, exitTime: partialData.exitTime }
          : p
      );
    } else {
      const newPartial: PartialProfit = {
        id: Math.random().toString(36).substr(2, 9),
        percentage: calculatedPercentage,
        price: exitPrice,
        profit: Math.round(profit * 100) / 100,
        exitTime: partialData.exitTime
      };
      updatedPartials = [...(currentTrade.partials || []), newPartial];
    }

    updateTradeContent(selectedTradeId, { partials: updatedPartials });
    setShowPartialForm(false);
    setEditingPartialId(null);
    setPartialData({ profit: '', price: '', exitTime: '00:00' });
  };

  const startEditingPartial = (partial: PartialProfit) => {
    setEditingPartialId(partial.id);
    setPartialData({
      profit: partialInputMode === 'profit' ? Math.abs(partial.profit).toString() : partial.percentage.toString(),
      price: partial.price.toString(),
      exitTime: partial.exitTime || '00:00'
    });
    setShowPartialForm(true);
  };

  const handleAddNewSL = () => {
    if (!selectedTradeId || !newSLPrice) return;
    const currentTrade = trades.find(t => t.id === selectedTradeId);
    if (!currentTrade) return;
    const newSL: StopLossLevel = {
      id: Math.random().toString(36).substr(2, 9),
      price: parseFloat(newSLPrice),
      isHit: false,
      timestamp: new Date().toISOString()
    };
    const updatedHistory = [...(currentTrade.stopLossHistory || []), newSL];
    updateTradeContent(selectedTradeId, { stopLossHistory: updatedHistory });
    setShowAlteredSLForm(false);
    setNewSLPrice('');
  };

  const handleFinalClose = () => {
    if (!selectedTradeId || !showFinalCloseForm) return;
    updateTradeContent(selectedTradeId, { 
      result: showFinalCloseForm.type === 'TP' ? 'Win' : 'Loss', 
      status: 'closed',
      closedBy: showFinalCloseForm.type,
      exitTime: finalExitTime 
    });
    setShowFinalCloseForm(null);
    setFinalExitTime('00:00');
  };

  const removeSLFromHistory = (id: string) => {
    if (!selectedTradeId) return;
    const currentTrade = trades.find(t => t.id === selectedTradeId);
    if (!currentTrade) return;
    const updatedHistory = (currentTrade.stopLossHistory || []).filter(sl => sl.id !== id);
    updateTradeContent(selectedTradeId, { stopLossHistory: updatedHistory });
  };

  const removePartial = (id: string) => {
    if (!selectedTradeId) return;
    const currentTrade = trades.find(t => t.id === selectedTradeId);
    if (!currentTrade) return;
    const updatedPartials = (currentTrade.partials || []).filter(p => p.id !== id);
    updateTradeContent(selectedTradeId, { partials: updatedPartials });
  };

  const [tempEditTrade, setTempEditTrade] = useState<{
    asset: string;
    entry: string;
    stopLoss: string;
    takeProfit: string;
    riskPercent: string;
    result: 'Win' | 'Loss';
    timeStamp: string;
  } | null>(null);

  const handleAnalyzeTrade = async () => {
    if (!selectedTrade || selectedTrade.aiReport) return;
    
    setIsAnalyzingTrade(true);
    setIsReportExpanded(true);
    try {
      const report = await analyzeTrade(journal, selectedTrade);
      updateTradeContent(selectedTrade.id, { aiReport: report });
    } catch (err) {
      console.error("Trade analysis failed", err);
      // Fallback alert is safe enough here but alert isn't ideal. Usually fine in these apps.
    } finally {
      setIsAnalyzingTrade(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-0 md:p-4 bg-slate-950/80 backdrop-blur-sm">
      <div className="bg-slate-900 border-x md:border border-slate-800 rounded-none md:rounded-2xl w-full max-w-4xl h-full md:h-[85vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 md:p-6 border-b border-slate-800 shrink-0 bg-slate-900 z-10">
          <div className="flex items-center gap-4">
            {selectedTradeId && (
              <button 
                onClick={() => {
                  setSelectedTradeId(null);
                  setIsEditingSelected(false);
                  setTempEditTrade(null);
                  setShowAssetList(false);
                  setAssetSearch('');
                }}
                className="p-2 hover:bg-slate-800 rounded-lg transition-colors text-slate-400 hover:text-white"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}
            <div>
              <div className="flex items-center gap-3">
                <h2 className="text-xl font-bold text-white">
                  {selectedTradeId ? 'Trade Insights' : 'Daily Journal'}
                </h2>
              </div>
              <p className="text-sm text-slate-400">{new Date(date).toLocaleDateString('en-US', { dateStyle: 'full' })}</p>
            </div>
          </div>
          <button onClick={handleCloseModal} className="text-slate-400 hover:text-white transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-3 md:p-6 relative">
          {isSelectedDateNotToday && hasNoTrades && !isDateConfirmed && (
            <div className="mb-4 p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-3 animate-in fade-in slide-in-from-top-2 duration-300">
              <div className="flex items-center gap-2 text-amber-500">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  Not Current Date: {format(new Date(date), 'MMM d, yyyy')}
                </span>
              </div>
              <div className="flex gap-2 w-full sm:w-auto">
                <button 
                  className="flex-1 sm:flex-none px-3 py-1.5 text-[10px] font-black uppercase text-slate-400 hover:text-white transition-colors"
                  onClick={onClose}
                >
                  Go Back
                </button>
                <button 
                  className="flex-1 sm:flex-none px-4 py-1.5 bg-amber-500 text-slate-950 text-[10px] font-black uppercase rounded-lg hover:bg-amber-400 transition-colors"
                  onClick={() => setIsDateConfirmed(true)}
                >
                  Continue
                </button>
              </div>
            </div>
          )}

          {tradeToDelete && (
            <ConfirmationModal
              title="Delete Trade?"
              message="Are you sure you want to delete this trade? This action is permanent and cannot be undone."
              onConfirm={handleConfirmDeleteTrade}
              onCancel={() => setTradeToDelete(null)}
              isLoading={isDeleting}
            />
          )}
          {!selectedTradeId ? (
            <div className="space-y-8 animate-in fade-in duration-300">
              {/* Daily Stats Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 md:gap-4">
                <div className="bg-slate-800/40 p-3 md:p-4 rounded-xl border border-slate-800">
                  <p className="text-[10px] text-slate-500 uppercase font-bold mb-1">Total P/L</p>
                  <p className={`text-lg md:text-xl font-bold ${dailyTotals.profit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    ${dailyTotals.profit.toLocaleString()}
                  </p>
                </div>
                <div className="bg-slate-800/40 p-3 md:p-4 rounded-xl border border-slate-800">
                  <p className="text-[10px] text-slate-500 uppercase font-bold mb-1">Trades</p>
                  <p className="text-lg md:text-xl font-bold text-white">{dailyTotals.count}</p>
                </div>
                <div className="bg-slate-800/40 p-3 md:p-4 rounded-xl border border-slate-800">
                  <p className="text-[10px] text-slate-500 uppercase font-bold mb-1">Win Rate</p>
                  <p className="text-lg md:text-xl font-bold text-white">
                    {dailyTotals.count > 0 ? Math.round((dailyTotals.winCount / dailyTotals.count) * 100) : 0}%
                  </p>
                </div>
              </div>

              {/* Individual Trades List */}
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                  <Crosshair className="w-4 h-4" />
                  Your Trading Activity
                </h3>

                <div className="space-y-3">
                  {trades.map((t) => (
                    <div 
                      key={t.id} 
                      onClick={() => setSelectedTradeId(t.id)}
                      className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex flex-wrap md:flex-nowrap items-center justify-between gap-4 group hover:border-blue-500/50 cursor-pointer transition-all active:scale-[0.99]"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex flex-col">
                           <span className="text-sm font-black text-white">{t.asset}</span>
                           <span className={`text-[10px] font-bold uppercase ${t.type === 'Long' ? 'text-emerald-500' : 'text-rose-500'}`}>
                              {t.type}
                           </span>
                           <div className="flex items-center gap-1 text-slate-500 mt-0.5">
                             <Clock className="w-2.5 h-2.5" />
                             <span className="text-[10px] font-bold">{t.timeStamp || '00:00'}</span>
                           </div>
                        </div>
                        <div className="grid grid-cols-3 gap-4 text-xs ml-4 border-l border-slate-800 pl-4">
                          <div><span className="text-slate-500 block text-[9px] uppercase font-bold">Entry</span> <span className="text-slate-200">{t.entry}</span></div>
                          <div><span className="text-slate-500 block text-[9px] uppercase font-bold">SL</span> <span className="text-slate-200">{t.stopLoss}</span></div>
                          <div><span className="text-slate-500 block text-[9px] uppercase font-bold">TP</span> <span className="text-slate-200">{t.takeProfit}</span></div>
                        </div>
                      </div>
                      <div className="flex items-center gap-6">
                        <div className="flex gap-2">
                          {t.status === 'closed' && (
                            <div className="px-2 py-1 rounded bg-slate-800 text-[8px] font-black text-slate-400 uppercase tracking-wider">Closed</div>
                          )}
                          {(t.partials && t.partials.length > 0) && (
                            <div className="w-5 h-5 flex items-center justify-center bg-emerald-500/10 rounded-lg text-[8px] font-black text-emerald-500">TP</div>
                          )}
                        </div>
                        <div className="text-right min-w-[80px]">
                          <p className="text-[10px] text-slate-500 uppercase">P/L</p>
                          <p className={`font-bold ${t.profit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                            ${t.profit.toLocaleString()}
                          </p>
                        </div>
                        <button 
                          onClick={(e) => removeTrade(t.id, e)} 
                          className="p-2 text-slate-600 hover:text-rose-500 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {!isAddingTrade ? (
                  <button 
                    onClick={() => setIsAddingTrade(true)}
                    className="w-full py-6 border-2 border-dashed border-slate-800 rounded-xl text-slate-500 hover:text-blue-500 hover:border-blue-500/50 hover:bg-blue-500/5 transition-all flex items-center justify-center gap-2 font-semibold group"
                  >
                    <Plus className="w-5 h-5 group-hover:scale-110 transition-transform" />
                    Document New Execution
                  </button>
                ) : (
                  <div className="bg-slate-800/30 border border-blue-500/30 rounded-xl p-4 md:p-5 space-y-4 animate-in zoom-in-95 duration-200">
                    <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
                      <div className="space-y-1 relative" ref={assetDropdownRef}>
                        <label className="text-[10px] text-slate-500 uppercase font-bold">Asset</label>
                        <div className="relative">
                          <input 
                            type="text"
                            autoComplete="off"
                            value={assetSearch || newTrade.asset}
                            onFocus={() => {
                              setShowAssetList(true);
                              setAssetSearch(''); 
                            }}
                            onChange={(e) => {
                              setAssetSearch(e.target.value);
                              setNewTrade({...newTrade, asset: e.target.value});
                            }}
                            placeholder="e.g. NAS100"
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-2 text-base md:text-sm text-slate-200 outline-none focus:ring-1 focus:ring-blue-500"
                          />
                          {showAssetList && (
                            <div className="absolute top-full left-0 w-full mt-1 bg-slate-900 border border-slate-800 rounded-lg shadow-2xl z-[100] max-h-52 overflow-y-auto custom-scrollbar">
                              {displayAssets.map(sym => (
                                <div
                                  key={sym}
                                  className="w-full flex items-center justify-between px-3 py-2 text-xs border-b border-slate-800 last:border-0 hover:bg-slate-800 transition-colors cursor-pointer group"
                                  onClick={() => {
                                    setNewTrade({...newTrade, asset: sym});
                                    setAssetSearch(sym);
                                    setShowAssetList(false);
                                  }}
                                >
                                  <span className="text-slate-300 font-bold">{sym}</span>
                                  <button 
                                    onClick={(e) => toggleFavorite(e, sym)}
                                    className="p-1 hover:scale-110 transition-transform"
                                  >
                                    <Star 
                                      className={`w-3.5 h-3.5 ${favoriteAssets.includes(sym) ? 'text-blue-500 fill-blue-500' : 'text-slate-600'}`} 
                                    />
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <label className="text-[10px] text-slate-500 uppercase font-bold">Risk ({riskMode === 'percent' ? '%' : '$'})</label>
                          <button 
                            type="button"
                            onClick={() => setRiskMode(riskMode === 'percent' ? 'dollar' : 'percent')}
                            className="p-1 hover:bg-slate-800 rounded transition-colors text-slate-500 hover:text-blue-400"
                            title="Toggle Risk Mode"
                          >
                            <Settings className="w-3 h-3" />
                          </button>
                        </div>
                        <input 
                          type="text" inputMode="decimal" 
                          placeholder={riskMode === 'percent' ? "1.0" : "100"} 
                          value={riskMode === 'percent' ? newTrade.riskPercent : (parseFloat(newTrade.riskPercent) / 100 * initialBalance).toFixed(0)}
                          onFocus={(e) => e.target.select()}
                          onChange={(e) => {
                            const val = e.target.value.replace(',', '.');
                            if (riskMode === 'percent') {
                              setNewTrade({...newTrade, riskPercent: val});
                            } else {
                              const dollarVal = parseFloat(val) || 0;
                              const pct = (dollarVal / initialBalance) * 100;
                              setNewTrade({...newTrade, riskPercent: pct.toString()});
                            }
                          }}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-2 text-base md:text-sm text-slate-200 outline-none focus:ring-1 focus:ring-blue-500 font-bold text-blue-400"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] text-slate-500 uppercase font-bold">Entry</label>
                        <input 
                          type="text" inputMode="decimal" placeholder="0" value={newTrade.entry}
                          onFocus={(e) => e.target.select()}
                          onChange={(e) => setNewTrade({...newTrade, entry: e.target.value})}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-2 text-base md:text-sm text-slate-200 outline-none focus:ring-1 focus:ring-blue-500"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] text-slate-500 uppercase font-bold">Stop Loss</label>
                        <input 
                          type="text" inputMode="decimal" placeholder="0" value={newTrade.stopLoss}
                          onFocus={(e) => e.target.select()}
                          onChange={(e) => setNewTrade({...newTrade, stopLoss: e.target.value})}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-2 text-base md:text-sm text-slate-200 outline-none focus:ring-1 focus:ring-blue-500"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] text-slate-500 uppercase font-bold">Take Profit</label>
                        <input 
                          type="text" inputMode="decimal" placeholder="0" value={newTrade.takeProfit}
                          onFocus={(e) => e.target.select()}
                          onChange={(e) => setNewTrade({...newTrade, takeProfit: e.target.value})}
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-2 text-base md:text-sm text-slate-200 outline-none focus:ring-1 focus:ring-blue-500"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] text-slate-500 uppercase font-bold">Time</label>
                        <input 
                          type="text" 
                          placeholder="00:00" 
                          value={newTrade.timeStamp}
                          onFocus={(e) => e.target.select()}
                          onBlur={(e) => {
                            let val = e.target.value.replace(/[^0-9]/g, '');
                            if (val.length === 0) {
                              setNewTrade({...newTrade, timeStamp: '00:00'});
                              return;
                            }
                            val = val.padEnd(4, '0');
                            const formatted = val.slice(0, 2) + ':' + val.slice(2, 4);
                            setNewTrade({...newTrade, timeStamp: formatted});
                          }}
                          onChange={(e) => {
                            let val = e.target.value.replace(/[^0-9]/g, '');
                            if (val.length > 4) val = val.slice(0, 4);
                            if (val.length >= 2) {
                              const h = parseInt(val.slice(0, 2));
                              if (h > 23) val = '23' + val.slice(2);
                            }
                            if (val.length >= 4) {
                              const m = parseInt(val.slice(2, 4));
                              if (m > 59) val = val.slice(0, 2) + '59';
                            }
                            let formatted = val;
                            if (val.length > 2) {
                              formatted = val.slice(0, 2) + ':' + val.slice(2);
                            }
                            setNewTrade({...newTrade, timeStamp: formatted});
                          }}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-2 text-base md:text-sm text-slate-200 outline-none focus:ring-1 focus:ring-blue-500"
                        />
                      </div>
                    </div>
                    <div className="flex flex-col sm:flex-row items-center justify-between border-t border-slate-800 pt-4 gap-4">
                      <div className="flex flex-col gap-1">
                        {formError && (
                          <div className="flex items-center gap-1.5 text-rose-500 animate-in fade-in slide-in-from-left-2">
                            <AlertCircle className="w-3.5 h-3.5" />
                            <span className="text-[10px] font-bold uppercase tracking-wider">{formError}</span>
                          </div>
                        )}
                        <div className="flex flex-wrap gap-4 justify-center sm:justify-start">
                          <span className="text-[10px] text-slate-500 font-medium uppercase tracking-widest">
                             Side: <span className={`font-black ${parseFloat(newTrade.entry) > parseFloat(newTrade.stopLoss) ? 'text-emerald-400' : 'text-rose-400'}`}>
                                {parseFloat(newTrade.entry) > parseFloat(newTrade.stopLoss) ? 'LONG' : 'SHORT'}
                             </span>
                          </span>
                          <span className="text-[10px] text-slate-500 font-medium uppercase tracking-widest">
                             Potential Profit: <span className="font-black text-emerald-400">
                                ${calculateTradeResult({ ...newTrade, status: 'closed' }).profit.toLocaleString()}
                             </span>
                          </span>
                        </div>
                      </div>
                      <div className="flex gap-2 w-full sm:w-auto">
                        <Button onClick={resetAddForm} variant="ghost" className="flex-1 sm:flex-none px-4 text-xs h-9">
                          Cancel
                        </Button>
                        <Button onClick={handleConfirmTrade} variant="primary" className="flex-1 sm:flex-none px-6 h-9 text-xs">
                          Confirm Execution
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-8 animate-in slide-in-from-right-4 duration-300 pb-20">
              <div className="relative bg-slate-800/40 p-4 md:p-6 rounded-2xl border border-blue-500/20">
                <button 
                  onClick={() => {
                    if (isEditingSelected) {
                      commitEditTrade();
                    } else if (selectedTrade) {
                      startEditingTrade(selectedTrade);
                    }
                  }}
                  className={`absolute top-4 right-4 p-2 rounded-lg transition-all z-20 ${isEditingSelected ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/30' : 'bg-slate-900 text-slate-400 hover:text-white'}`}
                >
                  {isEditingSelected ? <Check className="w-4 h-4" /> : <Edit2 className="w-4 h-4" />}
                </button>

                {isEditingSelected && tempEditTrade ? (
                  <div className="space-y-4 animate-in fade-in duration-200">
                    {formError && (
                      <div className="flex items-center gap-1.5 text-rose-500 mb-2">
                        <AlertCircle className="w-3.5 h-3.5" />
                        <span className="text-[10px] font-bold uppercase tracking-wider">{formError}</span>
                      </div>
                    )}
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
                      <div className="space-y-1 relative" ref={assetDropdownRef}>
                        <label className="text-[10px] text-slate-500 uppercase font-bold">Asset</label>
                        <div className="relative">
                          <input 
                            type="text" 
                            autoComplete="off"
                            value={assetSearch || tempEditTrade.asset}
                            onFocus={() => {
                              setShowAssetList(true);
                              setAssetSearch(''); 
                            }}
                            onChange={(e) => {
                              setAssetSearch(e.target.value);
                              setTempEditTrade({...tempEditTrade, asset: e.target.value});
                            }}
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-2 text-base md:text-sm text-slate-200 font-bold outline-none focus:ring-1 focus:ring-blue-500"
                          />
                        </div>
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <label className="text-[10px] text-slate-500 uppercase font-bold">Risk {riskMode === 'percent' ? '%' : '$'}</label>
                          <button 
                            type="button"
                            onClick={() => setRiskMode(riskMode === 'percent' ? 'dollar' : 'percent')}
                            className="p-1 hover:bg-slate-800 rounded transition-colors text-slate-500 hover:text-blue-400"
                            title="Toggle Risk Mode"
                          >
                            <Settings className="w-3 h-3" />
                          </button>
                        </div>
                        <input 
                          type="text" 
                          value={riskMode === 'percent' ? tempEditTrade.riskPercent : (parseFloat(tempEditTrade.riskPercent) / 100 * initialBalance).toFixed(0)}
                          onChange={(e) => {
                            const val = e.target.value.replace(',', '.');
                            if (riskMode === 'percent') {
                              setTempEditTrade({...tempEditTrade, riskPercent: val});
                            } else {
                              const dollarVal = parseFloat(val) || 0;
                              const pct = (dollarVal / initialBalance) * 100;
                              setTempEditTrade({...tempEditTrade, riskPercent: pct.toString()});
                            }
                          }}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-2 text-sm text-slate-200 outline-none focus:ring-1 focus:ring-blue-500"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] text-slate-500 uppercase font-bold">Entry</label>
                        <input 
                          type="text" value={tempEditTrade.entry}
                          onChange={(e) => setTempEditTrade({...tempEditTrade, entry: e.target.value})}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-2 text-base md:text-sm text-slate-200 outline-none focus:ring-1 focus:ring-blue-500"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] text-slate-500 uppercase font-bold">Stop Loss</label>
                        <input 
                          type="text" value={tempEditTrade.stopLoss}
                          onChange={(e) => setTempEditTrade({...tempEditTrade, stopLoss: e.target.value})}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-2 text-base md:text-sm text-slate-200 outline-none focus:ring-1 focus:ring-blue-500"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] text-slate-500 uppercase font-bold">Take Profit</label>
                        <input 
                          type="text" value={tempEditTrade.takeProfit}
                          onChange={(e) => setTempEditTrade({...tempEditTrade, takeProfit: e.target.value})}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-2 text-base md:text-sm text-slate-200 outline-none focus:ring-1 focus:ring-blue-500"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] text-slate-500 uppercase font-bold">Time</label>
                        <input 
                          type="text" 
                          placeholder="00:00" 
                          value={tempEditTrade.timeStamp}
                          onFocus={(e) => e.target.select()}
                          onBlur={(e) => {
                            let val = e.target.value.replace(/[^0-9]/g, '');
                            if (val.length === 0) {
                              setTempEditTrade({...tempEditTrade, timeStamp: '00:00'});
                              return;
                            }
                            val = val.padEnd(4, '0');
                            const formatted = val.slice(0, 2) + ':' + val.slice(2, 4);
                            setTempEditTrade({...tempEditTrade, timeStamp: formatted});
                          }}
                          onChange={(e) => {
                            let val = e.target.value.replace(/[^0-9]/g, '');
                            if (val.length > 4) val = val.slice(0, 4);
                            if (val.length >= 2) {
                              const h = parseInt(val.slice(0, 2));
                              if (h > 23) val = '23' + val.slice(2);
                            }
                            if (val.length >= 4) {
                              const m = parseInt(val.slice(2, 4));
                              if (m > 59) val = val.slice(0, 2) + '59';
                            }
                            let formatted = val;
                            if (val.length > 2) {
                              formatted = val.slice(0, 2) + ':' + val.slice(2);
                            }
                            setTempEditTrade({...tempEditTrade, timeStamp: formatted});
                          }}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-2 text-base md:text-sm text-slate-200 outline-none focus:ring-1 focus:ring-blue-500"
                        />
                      </div>
                    </div>
                  </div>
                ) : selectedTrade ? (
                  <div className="flex flex-col sm:flex-row items-start justify-between gap-6 pr-0 md:pr-10">
                    <div className="flex flex-col sm:flex-row items-start gap-6">
                      <div className="flex flex-col gap-2">
                        <div className="px-2 py-1 rounded-lg bg-slate-950/30 border border-slate-800/50 flex items-center gap-1.5 w-fit">
                           <Clock className="w-3 h-3 text-slate-500" />
                           <span className="text-base md:text-[10px] font-bold text-slate-400">
                             {selectedTrade.timeStamp || '00:00'}
                           </span>
                        </div>
                        <div className="px-4 py-2 rounded-xl bg-slate-950/50 border border-slate-800">
                           <p className="text-[10px] text-slate-500 uppercase font-black tracking-widest mb-0.5">{selectedTrade.type}</p>
                           <p className="text-sm font-black text-white">{selectedTrade.asset}</p>
                        </div>
                      </div>
                      <div className="flex flex-col pt-4">
                        <p className="text-[10px] text-slate-500 uppercase font-bold flex items-center gap-1.5">
                          {selectedTrade.status === 'open' ? (
                            <>
                              <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                              UNREALIZED P/L
                            </>
                          ) : (selectedTrade.profit >= 0 ? 'CLOSED PROFIT' : 'CLOSED LOSS')}
                        </p>
                        <p className={`text-2xl font-bold ${selectedTrade.profit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                          ${selectedTrade.profit.toLocaleString()}
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex gap-8 pt-4">
                      <div className="text-center relative group">
                        <p className="text-[10px] text-slate-500 uppercase font-bold flex items-center justify-center gap-1">
                          Risk {riskMode === 'percent' ? '%' : '$'}
                          <button 
                            onClick={() => setRiskMode(riskMode === 'percent' ? 'dollar' : 'percent')}
                            className="p-0.5 hover:bg-slate-700 rounded transition-colors text-slate-600 hover:text-blue-400 opacity-0 group-hover:opacity-100"
                          >
                            <Settings className="w-2.5 h-2.5" />
                          </button>
                        </p>
                        <p className="text-lg font-bold text-blue-400">
                          {riskMode === 'percent' 
                            ? `${selectedTrade.riskPercent}%` 
                            : `$${(selectedTrade.riskPercent / 100 * initialBalance).toLocaleString()}`}
                        </p>
                      </div>
                      <div className="text-center">
                        <p className="text-[10px] text-slate-500 uppercase font-bold">Entry</p>
                        <p className="text-lg font-bold text-slate-200">{selectedTrade.entry}</p>
                      </div>
                      <div className="text-center">
                        <p className="text-[10px] text-slate-500 uppercase font-bold">SL</p>
                        <p className="text-lg font-bold text-slate-200">{selectedTrade.stopLoss}</p>
                      </div>
                      <div className="text-center">
                        <p className="text-[10px] text-slate-500 uppercase font-bold">TP</p>
                        <p className="text-lg font-bold text-slate-200">{selectedTrade.takeProfit}</p>
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>

              {selectedTrade && (
                <div className="space-y-6">
                  {/* Risk Management Section */}
                  <div className="bg-slate-950/50 border border-slate-800 rounded-2xl p-6 space-y-6">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-slate-300 flex items-center gap-2">
                        <ShieldCheck className="w-5 h-5 text-blue-500" />
                        Risk Management & Execution Control
                      </h3>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      {/* Partial Profits Control */}
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                           <p className="text-xs font-bold text-slate-500 uppercase">Partials Taken</p>
                           {remainingPos > 0 && (
                            <button 
                              onClick={() => {
                                setEditingPartialId(null);
                                setPartialData({ profit: '', price: '', exitTime: '00:00' });
                                setShowPartialForm(true);
                              }}
                              className="text-xs font-bold text-emerald-500 flex items-center gap-1 hover:text-emerald-400 transition-colors"
                            >
                              <Plus className="w-3 h-3" />
                              Partial Profits
                            </button>
                           )}
                        </div>

                        {showPartialForm && (
                          <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl space-y-3 animate-in slide-in-from-top-2">
                             <div className="grid grid-cols-2 gap-2">
                               <div>
                                 <label className="text-[10px] text-slate-500 font-bold mb-1 block uppercase">Exit Price</label>
                                 <input 
                                  type="number"
                                  placeholder="Price"
                                  value={partialData.price}
                                  onChange={(e) => setPartialData({...partialData, price: e.target.value})}
                                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-base md:text-xs outline-none focus:ring-1 focus:ring-emerald-500"
                                 />
                               </div>
                               <div>
                                 <div className="flex items-center justify-between mb-1">
                                   <label className="text-[10px] text-slate-500 font-bold block uppercase">
                                     {partialInputMode === 'profit' ? 'Profit ($)' : 'Percent (%)'}
                                   </label>
                                   <button 
                                     type="button"
                                     onClick={() => setPartialInputMode(prev => prev === 'profit' ? 'percent' : 'profit')}
                                     className="text-slate-600 hover:text-slate-400 transition-colors"
                                     title="Toggle Profit/Percent"
                                   >
                                     <Settings className="w-3 h-3" />
                                   </button>
                                 </div>
                                 <input 
                                  type="number"
                                  placeholder={partialInputMode === 'profit' ? "Profit amount" : "Percent of trade"}
                                  value={partialData.profit}
                                  onChange={(e) => setPartialData({...partialData, profit: e.target.value})}
                                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-base md:text-xs outline-none focus:ring-1 focus:ring-emerald-500"
                                 />
                               </div>
                             </div>
                             <div>
                               <label className="text-[10px] text-slate-500 font-bold mb-1 block uppercase">Exit Time</label>
                               <input 
                                type="text"
                                placeholder="00:00"
                                value={partialData.exitTime}
                                onFocus={(e) => e.target.select()}
                                onBlur={(e) => {
                                  let val = e.target.value.replace(/[^0-9]/g, '');
                                  if (val.length === 0) {
                                    setPartialData({...partialData, exitTime: '00:00'});
                                    return;
                                  }
                                  val = val.padEnd(4, '0');
                                  const formatted = val.slice(0, 2) + ':' + val.slice(2, 4);
                                  setPartialData({...partialData, exitTime: formatted});
                                }}
                                onChange={(e) => {
                                  let val = e.target.value.replace(/[^0-9]/g, '');
                                  if (val.length > 4) val = val.slice(0, 4);
                                  if (val.length >= 2) {
                                    const h = parseInt(val.slice(0, 2));
                                    if (h > 23) val = '23' + val.slice(2);
                                  }
                                  if (val.length >= 4) {
                                    const m = parseInt(val.slice(2, 4));
                                    if (m > 59) val = val.slice(0, 2) + '59';
                                  }
                                  let formatted = val;
                                  if (val.length > 2) {
                                    formatted = val.slice(0, 2) + ':' + val.slice(2);
                                  }
                                  setPartialData({...partialData, exitTime: formatted});
                                }}
                                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-base md:text-xs outline-none focus:ring-1 focus:ring-emerald-500"
                               />
                             </div>
                             <div className="flex gap-2">
                               <Button variant="ghost" className="flex-1 h-8 text-[10px]" onClick={() => {
                                 setShowPartialForm(false);
                                 setEditingPartialId(null);
                               }}>Cancel</Button>
                               <Button 
                                className="flex-1 h-8 text-[10px] bg-emerald-600 hover:bg-emerald-700" 
                                onClick={handleAddPartial}
                               >
                                {editingPartialId ? 'Update Partial' : 'Add Partial'}
                               </Button>
                             </div>
                          </div>
                        )}

                        <div className="space-y-2">
                           {selectedTrade.partials?.map(p => {
                             const pProfit = currentTradeCalc?.partialProfits[p.id] || 0;
                             return (
                               <div key={p.id} className="bg-slate-900/50 border border-slate-800 rounded-xl px-4 py-2.5 flex items-center justify-between group">
                                 <div className="flex items-center gap-3">
                                   <div className="w-6 h-6 flex items-center justify-center bg-emerald-500/10 rounded-lg shrink-0">
                                     <span className="text-[9px] font-black text-emerald-500">TP</span>
                                   </div>
                                   <p className="text-xs font-bold text-slate-300">Closed {p.percentage}% at {p.price} {p.exitTime && <span className="text-[10px] text-slate-500 font-normal ml-1">@{p.exitTime}</span>}</p>
                                 </div>
                                 <div className="flex items-center gap-3">
                                   <span className={`text-xs font-bold ${pProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                     {pProfit >= 0 ? '+' : ''}${pProfit.toLocaleString()}
                                   </span>
                                   <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all">
                                      <button onClick={() => startEditingPartial(p)} className="text-slate-600 hover:text-blue-400 p-1 transition-colors">
                                        <Edit2 className="w-3.5 h-3.5" />
                                      </button>
                                      <button onClick={() => removePartial(p.id)} className="text-slate-600 hover:text-rose-500 p-1 transition-colors">
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                 </div>
                               </div>
                             );
                           })}

                           {!isSelectedTradeOpen && (selectedTrade.closedBy === 'TP' || (!selectedTrade.closedBy && selectedTrade.profit >= 0)) && currentTradeCalc && (
                             <div className="bg-slate-900/50 border border-emerald-500/20 rounded-xl px-4 py-2.5 flex items-center justify-between group">
                               <div className="flex items-center gap-3">
                                 <div className="w-6 h-6 flex items-center justify-center bg-emerald-500/20 rounded-lg shrink-0">
                                   <span className="text-[9px] font-black text-emerald-500">TP</span>
                                 </div>
                                 <p className="text-xs font-bold text-slate-300">Final {currentTradeCalc.percentageRemaining}% at {selectedTrade.exitPrice || selectedTrade.takeProfit} {selectedTrade.exitTime && <span className="text-[10px] text-slate-500 font-normal ml-1">@{selectedTrade.exitTime}</span>}</p>
                               </div>
                               <span className={`text-xs font-bold ${currentTradeCalc.finalProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                 {currentTradeCalc.finalProfit >= 0 ? '+' : ''}${currentTradeCalc.finalProfit.toLocaleString()}
                               </span>
                             </div>
                           )}

                           {remainingPos > 0 && isSelectedTradeOpen && (
                             <>
                               <button
                                 onClick={() => setShowFinalCloseForm({ type: 'TP' })}
                                 className={`w-full py-2.5 border border-dashed border-emerald-500/30 rounded-xl text-[10px] font-black text-emerald-500 hover:bg-emerald-500/5 transition-all uppercase tracking-widest flex items-center justify-center gap-2 ${showFinalCloseForm?.type === 'TP' ? 'hidden' : ''}`}
                               >
                                 <Trophy className="w-3 h-3" />
                                 Final TP Hit ({selectedTrade.takeProfit})
                               </button>
                               {showFinalCloseForm?.type === 'TP' && (
                                 <div className="bg-slate-900 border border-emerald-500/30 p-4 rounded-xl space-y-3 animate-in slide-in-from-top-2">
                                   <div>
                                     <label className="text-[10px] text-slate-500 font-bold mb-1 block uppercase">Exit Time (TP)</label>
                                     <input 
                                       type="text"
                                       placeholder="00:00"
                                       value={finalExitTime}
                                       onFocus={(e) => e.target.select()}
                                       onBlur={(e) => {
                                         let val = e.target.value.replace(/[^0-9]/g, '');
                                         if (val.length === 0) {
                                           setFinalExitTime('00:00');
                                           return;
                                         }
                                         val = val.padEnd(4, '0');
                                         const formatted = val.slice(0, 2) + ':' + val.slice(2, 4);
                                         setFinalExitTime(formatted);
                                       }}
                                       onChange={(e) => {
                                         let val = e.target.value.replace(/[^0-9]/g, '');
                                         if (val.length > 4) val = val.slice(0, 4);
                                         if (val.length >= 2) {
                                           const h = parseInt(val.slice(0, 2));
                                           if (h > 23) val = '23' + val.slice(2);
                                         }
                                         if (val.length >= 4) {
                                           const m = parseInt(val.slice(2, 4));
                                           if (m > 59) val = val.slice(0, 2) + '59';
                                         }
                                         let formatted = val;
                                         if (val.length > 2) {
                                           formatted = val.slice(0, 2) + ':' + val.slice(2);
                                         }
                                         setFinalExitTime(formatted);
                                       }}
                                       className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-base md:text-xs outline-none focus:ring-1 focus:ring-emerald-500"
                                     />
                                   </div>
                                   <div className="flex gap-2">
                                     <Button variant="ghost" className="flex-1 h-8 text-[10px]" onClick={() => setShowFinalCloseForm(null)}>Cancel</Button>
                                     <Button className="flex-1 h-8 text-[10px] bg-emerald-600 hover:bg-emerald-700" onClick={handleFinalClose}>Confirm TP</Button>
                                   </div>
                                 </div>
                               )}
                             </>
                           )}
                           
                           {!isSelectedTradeOpen && (
                             null
                           )}
                        </div>
                      </div>

                      {/* STOP LOSS HISTORY TRACKING */}
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                           <p className="text-xs font-bold text-slate-500 uppercase">Stop Loss History</p>
                           {isSelectedTradeOpen && (
                             <button 
                              onClick={() => setShowAlteredSLForm(true)}
                              className="text-xs font-bold text-blue-500 flex items-center gap-1 hover:text-blue-400 transition-colors"
                             >
                              <Plus className="w-3 h-3" />
                              New Stop Loss
                             </button>
                           )}
                        </div>

                        {showAlteredSLForm && (
                          <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl space-y-3 animate-in slide-in-from-top-2 relative">
                             <div>
                               <label className="text-[10px] text-slate-500 font-bold mb-1 block uppercase">New Stop Loss Price</label>
                               <input 
                                type="number"
                                placeholder="Price"
                                value={newSLPrice}
                                onChange={(e) => setNewSLPrice(e.target.value)}
                                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-base md:text-xs outline-none focus:ring-1 focus:ring-blue-500"
                               />
                             </div>
                             <div className="flex items-end justify-between gap-4">
                               <div className="flex gap-2 flex-1">
                                 <Button variant="ghost" className="flex-1 h-8 text-[10px]" onClick={() => setShowAlteredSLForm(false)}>Cancel</Button>
                                 <Button className="flex-1 h-8 text-[10px] bg-blue-600 hover:bg-blue-700" onClick={handleAddNewSL}>Add Level</Button>
                                </div>
                               <div className="text-right shrink-0">
                                 <p className="text-[8px] text-slate-500 uppercase font-black tracking-widest">Exposure</p>
                                 <p className={`text-xs font-black text-blue-400`}>{remainingPos}%</p>
                               </div>
                             </div>
                          </div>
                        )}

                        <div className="space-y-3">
                           {selectedTrade.stopLossHistory?.map((sl, idx) => {
                             const isLatest = idx === selectedTrade.stopLossHistory!.length - 1;
                             return (
                               <div key={sl.id} className={`bg-slate-900/50 border ${isLatest && isSelectedTradeOpen ? 'border-blue-500/40 shadow-lg shadow-blue-500/5' : 'border-slate-800'} rounded-xl px-4 py-2.5 flex items-center justify-between group`}>
                                 <div className="flex items-center gap-3">
                                    <div className={`w-6 h-6 flex items-center justify-center rounded-lg ${isLatest && isSelectedTradeOpen ? 'bg-blue-500/20 text-blue-500' : 'bg-slate-800 text-slate-500'}`}>
                                       <span className="text-[9px] font-black uppercase">SL</span>
                                    </div>
                                    <p className="text-xs font-bold text-slate-300">Level {idx + 1} at {sl.price}</p>
                                 </div>
                                 {true && (
                                   <button onClick={() => removeSLFromHistory(sl.id)} className="text-slate-600 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-all">
                                     <Trash2 className="w-3.5 h-3.5" />
                                   </button>
                                 )}
                               </div>
                             );
                           })}

                           {!isSelectedTradeOpen && (selectedTrade.closedBy === 'SL' || (!selectedTrade.closedBy && selectedTrade.profit < 0)) && currentTradeCalc && (
                             <div className="bg-slate-900/50 border border-rose-500/20 rounded-xl px-4 py-2.5 flex items-center justify-between group">
                               <div className="flex items-center gap-3">
                                 <div className="w-6 h-6 flex items-center justify-center bg-rose-500/20 rounded-lg shrink-0">
                                   <span className="text-[9px] font-black text-rose-500">SL</span>
                                 </div>
                                 <p className="text-xs font-bold text-slate-300">Final {currentTradeCalc.percentageRemaining}% at {selectedTrade.exitPrice || (selectedTrade.stopLossHistory?.length ? selectedTrade.stopLossHistory[selectedTrade.stopLossHistory.length - 1].price : selectedTrade.stopLoss)} {selectedTrade.exitTime && <span className="text-[10px] text-slate-500 font-normal ml-1">@{selectedTrade.exitTime}</span>}</p>
                               </div>
                               <span className={`text-xs font-bold ${currentTradeCalc.finalProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                 {currentTradeCalc.finalProfit >= 0 ? '+' : ''}${currentTradeCalc.finalProfit.toLocaleString()}
                               </span>
                             </div>
                           )}
                           
                           {remainingPos > 0 && isSelectedTradeOpen && (
                             <>
                               <button
                                 onClick={() => setShowFinalCloseForm({ type: 'SL' })}
                                 className={`w-full py-2.5 border border-dashed border-rose-500/30 rounded-xl text-[10px] font-black text-rose-500 hover:bg-rose-500/5 transition-all uppercase tracking-widest flex items-center justify-center gap-2 ${showFinalCloseForm?.type === 'SL' ? 'hidden' : ''}`}
                               >
                                 <X className="w-3 h-3" />
                                 Stop Loss Hit ({selectedTrade.stopLossHistory?.length ? selectedTrade.stopLossHistory[selectedTrade.stopLossHistory.length - 1].price : selectedTrade.stopLoss})
                               </button>
                               {showFinalCloseForm?.type === 'SL' && (
                                 <div className="bg-slate-900 border border-rose-500/30 p-4 rounded-xl space-y-3 animate-in slide-in-from-top-2">
                                   <div>
                                     <label className="text-[10px] text-slate-500 font-bold mb-1 block uppercase">Exit Time (SL)</label>
                                     <input 
                                       type="text"
                                       placeholder="00:00"
                                       value={finalExitTime}
                                       onFocus={(e) => e.target.select()}
                                       onBlur={(e) => {
                                         let val = e.target.value.replace(/[^0-9]/g, '');
                                         if (val.length === 0) {
                                           setFinalExitTime('00:00');
                                           return;
                                         }
                                         val = val.padEnd(4, '0');
                                         const formatted = val.slice(0, 2) + ':' + val.slice(2, 4);
                                         setFinalExitTime(formatted);
                                       }}
                                       onChange={(e) => {
                                         let val = e.target.value.replace(/[^0-9]/g, '');
                                         if (val.length > 4) val = val.slice(0, 4);
                                         if (val.length >= 2) {
                                           const h = parseInt(val.slice(0, 2));
                                           if (h > 23) val = '23' + val.slice(2);
                                         }
                                         if (val.length >= 4) {
                                           const m = parseInt(val.slice(2, 4));
                                           if (m > 59) val = val.slice(0, 2) + '59';
                                         }
                                         let formatted = val;
                                         if (val.length > 2) {
                                           formatted = val.slice(0, 2) + ':' + val.slice(2);
                                         }
                                         setFinalExitTime(formatted);
                                       }}
                                       className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-base md:text-xs outline-none focus:ring-1 focus:ring-rose-500"
                                     />
                                   </div>
                                   <div className="flex gap-2">
                                     <Button variant="ghost" className="flex-1 h-8 text-[10px]" onClick={() => setShowFinalCloseForm(null)}>Cancel</Button>
                                     <Button className="flex-1 h-8 text-[10px] bg-rose-600 hover:bg-rose-700" onClick={handleFinalClose}>Confirm SL</Button>
                                   </div>
                                 </div>
                               )}
                             </>
                           )}

                           {!isSelectedTradeOpen && (
                             null
                           )}
                        </div>
                      </div>
                    </div>

                    {!isSelectedTradeOpen && (
                      <div className="flex justify-center pt-2">
                        <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/20 rounded-full">
                          <Check className="w-3 h-3 text-emerald-500" />
                          <span className="text-[9px] font-black text-emerald-500 uppercase tracking-widest">Position Finalized</span>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <label className="text-sm font-bold text-slate-300 flex items-center gap-2">
                        <ClipboardList className="w-4 h-4 text-blue-500" />
                        Trade Reflection & Insight
                      </label>
                      {selectedTrade.screenshot && !selectedTrade.aiReport && (
                        <Button 
                          onClick={handleAnalyzeTrade} 
                          disabled={isAnalyzingTrade}
                          className="h-8 px-3 bg-yellow-500/10 hover:bg-yellow-500/20 text-yellow-500 border border-yellow-500/20 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all"
                        >
                          {isAnalyzingTrade ? (
                            <Loader2 className="w-3 h-3 animate-spin mr-1.5" />
                          ) : (
                            <Sparkles className="w-3 h-3 mr-1.5" />
                          )}
                          AI Analyze Trade
                        </Button>
                      )}
                      {selectedTrade.aiReport && (
                        <Button 
                          onClick={() => setIsReportExpanded(!isReportExpanded)}
                          variant="ghost"
                          className="h-8 px-3 text-yellow-500/60 hover:text-yellow-500 hover:bg-yellow-500/10 text-[10px] font-bold uppercase tracking-widest gap-2"
                        >
                          {isReportExpanded ? 'Hide Analysis' : 'Show Analysis'}
                          {isReportExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                        </Button>
                      )}
                    </div>

                    {selectedTrade.aiReport && isReportExpanded && (
                      <div className="bg-slate-900 border border-yellow-500/10 rounded-xl p-4 md:p-6 space-y-4 animate-in fade-in slide-in-from-top-2">
                        <div className="prose prose-invert prose-yellow max-w-none">
                          {selectedTrade.aiReport.split('\n').map((line, i) => {
                            const trimmed = line.trim();
                            if (!trimmed) return <div key={i} className="h-2" />;

                            // List items
                            if (trimmed.startsWith('•') || trimmed.startsWith('-')) {
                              return (
                                <div key={i} className="flex gap-2 mb-1 group">
                                  <span className="text-yellow-500 shrink-0 mt-2 w-1 h-1 rounded-full bg-yellow-400 opacity-50" />
                                  <p className="text-slate-300 text-xs md:text-sm leading-relaxed">
                                    {trimmed.startsWith('•') ? trimmed.substring(1).trim() : trimmed.substring(1).trim()}
                                  </p>
                                </div>
                              );
                            }

                            // Headers (Brief sections)
                            const isHeader = trimmed === trimmed.toUpperCase() && trimmed.length > 5;
                            if (isHeader) {
                              return <h4 key={i} className="text-[10px] font-black text-yellow-500 mt-4 mb-1 uppercase tracking-widest border-l-2 border-yellow-500/30 pl-3">{trimmed}</h4>;
                            }

                            return <p key={i} className="text-slate-400 text-xs md:text-sm leading-relaxed mb-2 opacity-90">{line}</p>;
                          })}
                        </div>
                      </div>
                    )}

                    <textarea
                      value={selectedTrade.notes || ''}
                      onChange={(e) => updateTradeContent(selectedTrade.id, { notes: e.target.value })}
                      placeholder="Document your setup, psychology during the trade, and key takeaways..."
                      className="w-full h-40 bg-slate-950 border border-slate-800 rounded-xl p-4 text-slate-300 focus:ring-2 focus:ring-blue-500 outline-none resize-none placeholder:text-slate-700"
                    />
                  </div>

                  <div className="space-y-3">
                    <label className="text-sm font-bold text-slate-300 flex items-center gap-2">
                      <ImageIcon className="w-4 h-4 text-emerald-500" />
                      Chart Documentation
                    </label>
                    <ImageUpload 
                      tradeId={selectedTrade.id}
                      initialImage={selectedTrade.screenshot} 
                      notes={selectedTrade.notes}
                      onSave={(url, aiData) => {
                        const updates: any = { screenshot: url };
                        
                        if (aiData) {
                          updates.aiExtractedData = aiData;
                          
                          // Check if user has filled in data
                          const hasEntry = selectedTrade.entry !== 0;
                          const hasSL = selectedTrade.stopLoss !== 0;
                          const hasTP = selectedTrade.takeProfit !== 0;
                          
                          if (!hasEntry && !hasSL && !hasTP) {
                            // Auto-fill if all are empty
                            if (aiData.entry) updates.entry = aiData.entry;
                            if (aiData.stopLoss) updates.stopLoss = aiData.stopLoss;
                            if (aiData.takeProfit) updates.takeProfit = aiData.takeProfit;
                          } else {
                            // Check for mismatch
                            const entryMatch = !aiData.entry || Math.abs(selectedTrade.entry - aiData.entry) < 0.0001;
                            const slMatch = !aiData.stopLoss || Math.abs(selectedTrade.stopLoss - aiData.stopLoss) < 0.0001;
                            const tpMatch = !aiData.takeProfit || Math.abs(selectedTrade.takeProfit - aiData.takeProfit) < 0.0001;
                            
                            if (!entryMatch || !slMatch || !tpMatch) {
                              updates.showAiMismatchPrompt = true;
                            }
                          }
                        }
                        
                        updateTradeContent(selectedTrade.id, updates);
                      }} 
                    />
                    
                    {selectedTrade.showAiMismatchPrompt && selectedTrade.aiExtractedData && (
                      <div className="mt-4 p-4 bg-blue-500/10 border border-blue-500/20 rounded-xl animate-in fade-in slide-in-from-top-2">
                        <div className="flex items-start gap-3">
                          <Sparkles className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
                          <div className="space-y-3">
                            <p className="text-sm text-slate-300 font-medium">
                              Your provided trade info does not match the chart. Do you want me to modify it for you?
                            </p>
                            <div className="flex gap-2">
                              <button 
                                onClick={() => {
                                  const ai = selectedTrade.aiExtractedData!;
                                  updateTradeContent(selectedTrade.id, {
                                    entry: ai.entry || selectedTrade.entry,
                                    stopLoss: ai.stopLoss || selectedTrade.stopLoss,
                                    takeProfit: ai.takeProfit || selectedTrade.takeProfit,
                                    showAiMismatchPrompt: false
                                  });
                                }}
                                className="px-4 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-lg transition-colors"
                              >
                                Yes, Update
                              </button>
                              <button 
                                onClick={() => {
                                  updateTradeContent(selectedTrade.id, { showAiMismatchPrompt: false });
                                }}
                                className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-lg transition-colors"
                              >
                                No, Keep Mine
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="p-6 border-t border-slate-800 flex justify-end gap-3 shrink-0 bg-slate-900 z-10">
          <Button variant="ghost" onClick={handleCloseModal} className="px-8">
            Close
          </Button>
          <Button onClick={handleCloseModal} className="px-10">
            <Check className="w-4 h-4" />
            Sync Journal Entry
          </Button>
        </div>
      </div>
    </div>
  );
};
