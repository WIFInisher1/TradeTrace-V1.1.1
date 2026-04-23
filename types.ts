
export interface PartialProfit {
  id: string;
  percentage: number; // Percentage of the position closed (e.g., 50 for 50%)
  price: number;      // Price at which the partial was taken
  profit?: number;    // Actual profit amount for this partial
  exitTime?: string;  // Time the partial was taken
}

export interface StopLossLevel {
  id: string;
  price: number;
  isHit: boolean;
  timestamp: string;
}

export interface Trade {
  id: string;
  asset: string;
  entry: number;
  stopLoss: number;
  takeProfit: number;
  riskPercent: number;
  profit: number; // The calculated/actual money made/lost
  type: 'Long' | 'Short';
  notes?: string;
  screenshot?: string;
  partials?: PartialProfit[];
  stopLossHistory?: StopLossLevel[];
  status?: 'open' | 'closed';
  closedBy?: 'TP' | 'SL';
  exitPrice?: number;
  exitTime?: string; // Time the trade was fully closed
  timeStamp?: string;
  aiExtractedData?: {
    entry: number;
    stopLoss: number;
    takeProfit: number;
  };
  showAiMismatchPrompt?: boolean;
  aiReport?: string;
}

export interface TradeEntry {
  id: string;
  journalId: string; // Linking to the journal
  date: string; // ISO format
  trades: Trade[]; // List of individual trades
  notes: string;
  screenshot?: string; // base64 or URL
  editedScreenshot?: string; // base64 or URL
}

export interface MonthlyReport {
  id?: string;
  journalId: string;
  yearMonth: string; // e.g., "2024-03"
  report: string;
  generatedAt: string;
}

export interface Journal {
  id: string;
  name: string;
  initialBalance: number;
  strategyDescription?: string;
  createdAt: string;
  entries?: Record<string, TradeEntry>; // Optional, as entries might be fetched separately
}

export interface DailyStats {
  winRate: number;
  profitFactor: number;
  avgTrade: number;
}

export interface UserProfile {
  name: string;
  email: string;
  subscription: 'no subscription' | 'basic plan' | 'pro plan';
  subscriptionDate?: string;
  createdAt: string;
  favouriteAssets?: string[];
  hasHadSubscription?: boolean;
}

export interface Subscription {
  id: string;
  status: 'active' | 'trialing' | 'canceled' | 'past_due' | 'unpaid';
  plan: 'basic plan' | 'pro plan';
  current_period_end: string;
}
