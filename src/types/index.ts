export interface Stock {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
  marketCap?: number;
  shares?: number;
}

export interface PortfolioStock extends Stock {
  shares: number;
  purchasePrice: number;
  purchaseDate: string; // ISO date string
  totalValue: number;
  profitLoss: number;
  profitLossPercent: number;
  daysHeld?: number;
  annualizedReturn?: number;
  priceTarget?: number;
  priceTargetDate?: string;
}

export interface StockQuote {
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
  high: number;
  low: number;
  open: number;
  previousClose: number;
}

export interface TimeSeriesData {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface NewsArticle {
  title: string;
  description: string;
  url: string;
  publishedAt: string;
  source: string;
  sentiment?: 'positive' | 'negative' | 'neutral';
  sentimentScore?: number;
}

export interface XAIReasoning {
  symbol: string;
  overallScore: number;
  factors: {
    name: string;
    score: number;
    explanation: string;
    impact: 'positive' | 'negative' | 'neutral';
  }[];
  recommendation: 'buy' | 'hold' | 'sell';
  reasoning: string;
  confidence?: number;
  timeHorizon?: 'short' | 'medium' | 'long';
  riskRewardRatio?: number;
  technicalIndicators?: {
    rsi?: number;
    macd?: number;
    macdSignal?: number;
    macdHistogram?: number;
    bollingerUpper?: number;
    bollingerMiddle?: number;
    bollingerLower?: number;
    supportLevel?: number;
    resistanceLevel?: number;
  };
  valuation?: {
    peRatio?: number;
    pbRatio?: number;
    pegRatio?: number;
    dividendYield?: number;
  };
  volumeAnalysis?: {
    avgVolume?: number;
    currentVolume?: number;
    volumeRatio?: number;
    trend?: 'increasing' | 'decreasing' | 'stable';
  };
}

export interface WatchlistStock {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  addedDate: string;
}

export interface PriceAlert {
  symbol: string;
  name: string;
  targetPrice: number;
  condition: 'above' | 'below';
  isActive: boolean;
  createdAt: string;
  triggeredAt?: string;
}

export interface Transaction {
  id: string;
  symbol: string;
  type: 'buy' | 'sell';
  shares: number;
  price: number;
  date: string;
  totalValue: number;
}

export interface SectorAllocation {
  sector: string;
  value: number;
  percentage: number;
  stocks: string[];
}

export interface Dividend {
  id: string;
  symbol: string;
  amount: number;
  exDate: string;
  paymentDate: string;
  recordDate?: string;
  shares: number;
  totalAmount: number;
  status: 'upcoming' | 'paid' | 'missed';
}

export interface RebalancingSuggestion {
  symbol: string;
  currentAllocation: number;
  targetAllocation: number;
  difference: number;
  action: 'buy' | 'sell' | 'hold';
  suggestedShares: number;
  suggestedValue: number;
}

export interface EarningsEvent {
  symbol: string;
  name: string;
  reportDate: string;
  fiscalDateEnding: string;
  estimatedEPS?: number;
  reportedEPS?: number;
  surprise?: number;
  surprisePercent?: number;
  status: 'upcoming' | 'reported' | 'missed';
}
