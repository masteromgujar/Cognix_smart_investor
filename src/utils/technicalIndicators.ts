import { TimeSeriesData } from '../types';

export interface TechnicalIndicator {
  date: string;
  value: number;
}

// RSI (Relative Strength Index)
export const calculateRSI = (data: TimeSeriesData[], period: number = 14): TechnicalIndicator[] => {
  if (data.length < period + 1) return [];

  const results: TechnicalIndicator[] = [];
  const prices = data.map(d => d.close);

  for (let i = period; i < prices.length; i++) {
    const slice = prices.slice(i - period, i + 1);
    let gains = 0;
    let losses = 0;

    for (let j = 1; j < slice.length; j++) {
      const change = slice[j] - slice[j - 1];
      if (change > 0) {
        gains += change;
      } else {
        losses += Math.abs(change);
      }
    }

    const avgGain = gains / period;
    const avgLoss = losses / period;

    if (avgLoss === 0) {
      results.push({ date: data[i].date, value: 100 });
    } else {
      const rs = avgGain / avgLoss;
      const rsi = 100 - (100 / (1 + rs));
      results.push({ date: data[i].date, value: rsi });
    }
  }

  return results;
};

// MACD (Moving Average Convergence Divergence)
export const calculateMACD = (
  data: TimeSeriesData[],
  fastPeriod: number = 12,
  slowPeriod: number = 26,
  signalPeriod: number = 9
): { date: string; macd: number; signal: number; histogram: number }[] => {
  if (data.length < slowPeriod + signalPeriod) return [];

  const prices = data.map(d => d.close);
  const emaFast = calculateEMA(prices, fastPeriod);
  const emaSlow = calculateEMA(prices, slowPeriod);

  const macdLine: number[] = [];
  for (let i = 0; i < Math.min(emaFast.length, emaSlow.length); i++) {
    macdLine.push(emaFast[i] - emaSlow[i]);
  }

  const signalLine = calculateEMA(macdLine, signalPeriod);

  const results: { date: string; macd: number; signal: number; histogram: number }[] = [];
  const startIdx = slowPeriod + signalPeriod - 2;

  for (let i = 0; i < signalLine.length; i++) {
    const idx = startIdx + i;
    if (idx < data.length) {
      results.push({
        date: data[idx].date,
        macd: macdLine[i + signalPeriod - 1] || 0,
        signal: signalLine[i] || 0,
        histogram: (macdLine[i + signalPeriod - 1] || 0) - (signalLine[i] || 0),
      });
    }
  }

  return results;
};

// EMA (Exponential Moving Average)
const calculateEMA = (prices: number[], period: number): number[] => {
  if (prices.length < period) return [];

  const multiplier = 2 / (period + 1);
  const ema: number[] = [];
  
  // Start with SMA
  let sum = 0;
  for (let i = 0; i < period; i++) {
    sum += prices[i];
  }
  ema.push(sum / period);

  // Calculate EMA
  for (let i = period; i < prices.length; i++) {
    ema.push((prices[i] - ema[ema.length - 1]) * multiplier + ema[ema.length - 1]);
  }

  return ema;
};

// Bollinger Bands
export const calculateBollingerBands = (
  data: TimeSeriesData[],
  period: number = 20,
  stdDev: number = 2
): { date: string; upper: number; middle: number; lower: number }[] => {
  if (data.length < period) return [];

  const prices = data.map(d => d.close);
  const results: { date: string; upper: number; middle: number; lower: number }[] = [];

  for (let i = period - 1; i < prices.length; i++) {
    const slice = prices.slice(i - period + 1, i + 1);
    const sma = slice.reduce((a, b) => a + b, 0) / period;
    
    const variance = slice.reduce((sum, price) => sum + Math.pow(price - sma, 2), 0) / period;
    const standardDeviation = Math.sqrt(variance);

    results.push({
      date: data[i].date,
      upper: sma + (standardDeviation * stdDev),
      middle: sma,
      lower: sma - (standardDeviation * stdDev),
    });
  }

  return results;
};

// Moving Averages
export const calculateSMA = (data: TimeSeriesData[], period: number): TechnicalIndicator[] => {
  if (data.length < period) return [];

  const prices = data.map(d => d.close);
  const results: TechnicalIndicator[] = [];

  for (let i = period - 1; i < prices.length; i++) {
    const slice = prices.slice(i - period + 1, i + 1);
    const sma = slice.reduce((a, b) => a + b, 0) / period;
    results.push({ date: data[i].date, value: sma });
  }

  return results;
};

export const calculateEMAIndicator = (data: TimeSeriesData[], period: number): TechnicalIndicator[] => {
  if (data.length < period) return [];

  const prices = data.map(d => d.close);
  const ema = calculateEMA(prices, period);
  const results: TechnicalIndicator[] = [];

  for (let i = 0; i < ema.length; i++) {
    const idx = period - 1 + i;
    if (idx < data.length) {
      results.push({ date: data[idx].date, value: ema[i] });
    }
  }

  return results;
};

