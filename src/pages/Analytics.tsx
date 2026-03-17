import { useState, useEffect } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { useCurrency } from '../context/CurrencyContext';
import { getTimeSeriesData, getCompanyOverview } from '../services/api';
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  ComposedChart,
  ScatterChart,
  Scatter,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
} from 'recharts';
import { TrendingUp, TrendingDown, Activity, DollarSign, BarChart3, PieChart as PieChartIcon, Target, AlertTriangle, Zap, Layers, Calendar, Sparkles, Grid3x3, Building2, TrendingUp as TrendingUpIcon, LineChart as LineChartIcon } from 'lucide-react';
import { TimeSeriesData } from '../types';
import { format } from 'date-fns';
import { calculateRSI, calculateMACD, calculateBollingerBands, calculateSMA, calculateEMAIndicator } from '../utils/technicalIndicators';

const Analytics = () => {
  const { portfolio } = usePortfolio();
  const { formatCurrency } = useCurrency();
  const [selectedStock, setSelectedStock] = useState<string | null>(portfolio[0]?.symbol || null);
  const [selectedStocks, setSelectedStocks] = useState<string[]>([]);
  const [timeSeriesData, setTimeSeriesData] = useState<{ [key: string]: TimeSeriesData[] }>({});
  const [loading, setLoading] = useState(false);
  const [timeframe, setTimeframe] = useState<number>(30);
  const [sectorData, setSectorData] = useState<{ [sector: string]: { value: number; stocks: string[] } }>({});
  const [benchmarkData, setBenchmarkData] = useState<TimeSeriesData[]>([]);
  const [loadingSectors, setLoadingSectors] = useState(false);

  useEffect(() => {
    if (portfolio.length > 0 && !selectedStock) {
      setSelectedStock(portfolio[0].symbol);
      setSelectedStocks([portfolio[0].symbol]);
    }
  }, [portfolio, selectedStock]);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      const data: { [key: string]: TimeSeriesData[] } = {};
      
      // Load data for all portfolio stocks to calculate risk metrics
      const allPortfolioSymbols = portfolio.map(s => s.symbol);
      const stocksToLoad = selectedStocks.length > 0 
        ? [...new Set([...selectedStocks, ...allPortfolioSymbols])] 
        : selectedStock 
          ? [...new Set([selectedStock, ...allPortfolioSymbols])]
          : allPortfolioSymbols;
      
      await Promise.all(
        stocksToLoad.map(async (symbol) => {
          try {
            const stockData = await getTimeSeriesData(symbol, timeframe);
            data[symbol] = stockData;
          } catch (error) {
            console.error(`Error loading data for ${symbol}:`, error);
            data[symbol] = [];
          }
        })
      );
      
      setTimeSeriesData(data);
      setLoading(false);
    };

    if (portfolio.length > 0) {
      loadData();
    }
  }, [selectedStock, selectedStocks, timeframe, portfolio]);

  // Load sector data and benchmark
  useEffect(() => {
    const loadSectorData = async () => {
      setLoadingSectors(true);
      const sectors: { [sector: string]: { value: number; stocks: string[] } } = {};
      
      // Load S&P 500 data for benchmark
      try {
        const spyData = await getTimeSeriesData('SPY', timeframe);
        setBenchmarkData(spyData);
      } catch (error) {
        console.error('Error loading benchmark data:', error);
      }

      // Load sector information for each stock
      await Promise.all(
        portfolio.map(async (stock) => {
          try {
            const overview = await getCompanyOverview(stock.symbol);
            if (overview && overview.Sector) {
              const sector = overview.Sector;
              if (!sectors[sector]) {
                sectors[sector] = { value: 0, stocks: [] };
              }
              sectors[sector].value += stock.totalValue;
              sectors[sector].stocks.push(stock.symbol);
            }
          } catch (error) {
            console.error(`Error loading sector for ${stock.symbol}:`, error);
          }
        })
      );
      
      setSectorData(sectors);
      setLoadingSectors(false);
    };

    if (portfolio.length > 0) {
      loadSectorData();
    }
  }, [portfolio, timeframe]);

  if (portfolio.length === 0) {
    return (
      <div className="max-w-4xl mx-auto text-center py-20">
        <Activity className="w-16 h-16 text-gray-600 mx-auto mb-4" />
        <h2 className="text-2xl font-bold mb-2">No Portfolio Data</h2>
        <p className="text-gray-400">Add stocks to view analytics</p>
      </div>
    );
  }

  // Calculate portfolio totals
  const totalValue = portfolio.reduce((sum, stock) => sum + stock.totalValue, 0);
  const totalCost = portfolio.reduce((sum, stock) => sum + stock.shares * stock.purchasePrice, 0);
  const totalProfitLoss = totalValue - totalCost;
  const totalProfitLossPercent = totalCost > 0 ? (totalProfitLoss / totalCost) * 100 : 0;

  // Portfolio allocation data
  const pieData = portfolio.map((stock) => ({
    name: stock.symbol,
    value: stock.totalValue,
    percentage: (stock.totalValue / totalValue) * 100,
  }));

  const COLORS = ['#0ea5e9', '#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#ef4444', '#6366f1', '#14b8a6', '#a855f7'];

  // Performance comparison data
  const portfolioPerformance = portfolio.map((stock) => ({
    symbol: stock.symbol,
    profitLoss: stock.profitLoss,
    profitLossPercent: stock.profitLossPercent,
    totalValue: stock.totalValue,
    return: stock.profitLossPercent,
  }));

  // Calculate advanced metrics
  const calculateMetrics = (data: TimeSeriesData[], symbol: string) => {
    if (!data || data.length === 0) return null;
    
    const prices = data.map(d => d.close);
    const returns = [];
    for (let i = 1; i < prices.length; i++) {
      returns.push((prices[i] - prices[i - 1]) / prices[i - 1]);
    }

    const maxPrice = Math.max(...prices);
    const minPrice = Math.min(...prices);
    const avgPrice = prices.reduce((a, b) => a + b, 0) / prices.length;
    
    // Volatility (standard deviation of returns)
    const meanReturn = returns.reduce((a, b) => a + b, 0) / returns.length;
    const variance = returns.reduce((sum, r) => sum + Math.pow(r - meanReturn, 2), 0) / returns.length;
    const volatility = Math.sqrt(variance) * 100; // Annualized
    
    // Sharpe Ratio (simplified, assuming risk-free rate of 0)
    const sharpeRatio = meanReturn !== 0 ? (meanReturn / Math.sqrt(variance)) * Math.sqrt(252) : 0;
    
    // RSI calculation (simplified)
    const gains = returns.filter(r => r > 0).reduce((a, b) => a + b, 0) / returns.length;
    const losses = Math.abs(returns.filter(r => r < 0).reduce((a, b) => a + b, 0) / returns.length);
    const rsi = losses !== 0 ? 100 - (100 / (1 + gains / losses)) : 50;
    
    // Moving averages
    const sma20 = prices.slice(-20).reduce((a, b) => a + b, 0) / Math.min(20, prices.length);
    const sma10 = prices.slice(-10).reduce((a, b) => a + b, 0) / Math.min(10, prices.length);
    
    // Price change
    const priceChange = prices[prices.length - 1] - prices[0];
    const priceChangePercent = ((prices[prices.length - 1] - prices[0]) / prices[0]) * 100;
    
    // Volume analysis
    const avgVolume = data.reduce((sum, d) => sum + d.volume, 0) / data.length;
    const currentVolume = data[data.length - 1]?.volume || 0;
    const volumeRatio = avgVolume > 0 ? currentVolume / avgVolume : 1;

    const stock = portfolio.find(s => s.symbol === symbol);
    
    return {
      symbol,
      maxPrice,
      minPrice,
      avgPrice,
      currentPrice: prices[prices.length - 1],
      volatility: volatility.toFixed(2),
      sharpeRatio: sharpeRatio.toFixed(2),
      rsi: rsi.toFixed(1),
      sma20,
      sma10,
      priceChange,
      priceChangePercent: parseFloat(priceChangePercent.toFixed(2)),
      avgVolume,
      currentVolume,
      volumeRatio: volumeRatio.toFixed(2),
      totalReturn: stock ? stock.profitLossPercent : priceChangePercent,
      beta: (volatility / 20).toFixed(2), // Simplified beta calculation
    };
  };

  // Correlation data
  const getCorrelationData = () => {
    if (selectedStocks.length < 2) return [];
    
    const correlations: { stock1: string; stock2: string; correlation: number }[] = [];
    
    for (let i = 0; i < selectedStocks.length; i++) {
      for (let j = i + 1; j < selectedStocks.length; j++) {
        const stock1 = selectedStocks[i];
        const stock2 = selectedStocks[j];
        const data1 = timeSeriesData[stock1] || [];
        const data2 = timeSeriesData[stock2] || [];
        
        if (data1.length > 0 && data2.length > 0) {
          const returns1 = [];
          const returns2 = [];
          
          for (let k = 1; k < Math.min(data1.length, data2.length); k++) {
            returns1.push((data1[k].close - data1[k - 1].close) / data1[k - 1].close);
            returns2.push((data2[k].close - data2[k - 1].close) / data2[k - 1].close);
          }
          
          if (returns1.length > 0) {
            const mean1 = returns1.reduce((a, b) => a + b, 0) / returns1.length;
            const mean2 = returns2.reduce((a, b) => a + b, 0) / returns2.length;
            
            let covariance = 0;
            let variance1 = 0;
            let variance2 = 0;
            
            for (let k = 0; k < returns1.length; k++) {
              covariance += (returns1[k] - mean1) * (returns2[k] - mean2);
              variance1 += Math.pow(returns1[k] - mean1, 2);
              variance2 += Math.pow(returns2[k] - mean2, 2);
            }
            
            const correlation = variance1 > 0 && variance2 > 0 
              ? covariance / Math.sqrt(variance1 * variance2)
              : 0;
            
            correlations.push({
              stock1,
              stock2,
              correlation: parseFloat((correlation * 100).toFixed(2)),
            });
          }
        }
      }
    }
    
    return correlations;
  };

  // Prepare chart data
  const currentData = selectedStock ? timeSeriesData[selectedStock] || [] : [];
  
  const priceData = currentData.map((d) => ({
    date: new Date(d.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    open: d.open,
    high: d.high,
    low: d.low,
    close: d.close,
    volume: d.volume,
  }));

  // Multi-stock comparison data
  const comparisonData: any[] = [];
  if (selectedStocks.length > 0) {
    const maxLength = Math.max(...selectedStocks.map(s => (timeSeriesData[s] || []).length));
    for (let i = 0; i < maxLength; i++) {
      const entry: any = {};
      selectedStocks.forEach(symbol => {
        const data = timeSeriesData[symbol] || [];
        if (data[i]) {
          entry.date = new Date(data[i].date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
          entry[symbol] = data[i].close;
        }
      });
      if (Object.keys(entry).length > 1) {
        comparisonData.push(entry);
      }
    }
  }

  // Risk metrics - Calculate for all portfolio stocks
  const riskMetrics = portfolio.map(stock => {
    const data = timeSeriesData[stock.symbol] || [];
    const metrics = calculateMetrics(data, stock.symbol);
    
    // If no metrics available, try to calculate basic ones from portfolio data
    if (!metrics && data.length === 0) {
      // Use portfolio stock data for basic calculations
      const priceChange = stock.price - stock.purchasePrice;
      const priceChangePercent = stock.purchasePrice > 0 ? (priceChange / stock.purchasePrice) * 100 : 0;
      const estimatedVolatility = Math.abs(priceChangePercent) * 0.5; // Rough estimate
      const estimatedBeta = estimatedVolatility / 20; // Simplified
      const estimatedSharpe = priceChangePercent > 0 ? (priceChangePercent / estimatedVolatility) * Math.sqrt(252) : 0;
      
      return {
        symbol: stock.symbol,
        volatility: estimatedVolatility.toFixed(2),
        sharpeRatio: estimatedSharpe.toFixed(2),
        beta: estimatedBeta.toFixed(2),
        maxDrawdown: Math.abs(priceChangePercent).toFixed(2),
      };
    }
    
    return {
      symbol: stock.symbol,
      volatility: metrics?.volatility || '0.00',
      sharpeRatio: metrics?.sharpeRatio || '0.00',
      beta: metrics?.beta || '0.00',
      maxDrawdown: metrics ? ((metrics.maxPrice - metrics.minPrice) / metrics.maxPrice * 100).toFixed(2) : '0.00',
    };
  });

  const selectedMetrics = selectedStock ? calculateMetrics(currentData, selectedStock) : null;

  // Calculate portfolio-wide analytics
  const portfolioAnalytics = (() => {
    const profitableStocks = portfolio.filter(s => s.profitLoss > 0);
    const losingStocks = portfolio.filter(s => s.profitLoss < 0);
    const winRate = portfolio.length > 0 ? (profitableStocks.length / portfolio.length) * 100 : 0;
    
    const bestPerformers = [...portfolio].sort((a, b) => b.profitLossPercent - a.profitLossPercent).slice(0, 5);
    const worstPerformers = [...portfolio].sort((a, b) => a.profitLossPercent - b.profitLossPercent).slice(0, 5);
    
    const avgHoldingPeriod = portfolio.length > 0
      ? portfolio.reduce((sum, s) => sum + (s.daysHeld || 0), 0) / portfolio.length
      : 0;
    
    // Calculate portfolio-level Sharpe ratio
    const portfolioReturns = portfolio.map(s => s.profitLossPercent / 100);
    const avgReturn = portfolioReturns.reduce((a, b) => a + b, 0) / portfolioReturns.length;
    const returnVariance = portfolioReturns.reduce((sum, r) => sum + Math.pow(r - avgReturn, 2), 0) / portfolioReturns.length;
    const portfolioVolatility = Math.sqrt(returnVariance) * Math.sqrt(252);
    const portfolioSharpe = portfolioVolatility > 0 ? (avgReturn * Math.sqrt(252)) / portfolioVolatility : 0;
    
    // Concentration risk (Herfindahl index)
    const weights = portfolio.map(s => s.totalValue / totalValue);
    const herfindahlIndex = weights.reduce((sum, w) => sum + w * w, 0);
    const concentrationRisk = herfindahlIndex * 100; // Convert to percentage
    
    // Performance attribution
    const topContributors = [...portfolio]
      .sort((a, b) => Math.abs(b.profitLoss) - Math.abs(a.profitLoss))
      .slice(0, 5)
      .map(s => ({
        symbol: s.symbol,
        contribution: s.profitLoss,
        contributionPercent: totalProfitLoss !== 0 ? (s.profitLoss / totalProfitLoss) * 100 : 0,
      }));
    
    return {
      winRate,
      profitableCount: profitableStocks.length,
      losingCount: losingStocks.length,
      bestPerformers,
      worstPerformers,
      avgHoldingPeriod,
      portfolioSharpe: portfolioSharpe.toFixed(2),
      concentrationRisk: concentrationRisk.toFixed(1),
      topContributors,
    };
  })();

  // Risk-Return scatter data
  const riskReturnData = portfolio.map(stock => {
    const data = timeSeriesData[stock.symbol] || [];
    const metrics = calculateMetrics(data, stock.symbol);
    return {
      symbol: stock.symbol,
      return: stock.profitLossPercent,
      risk: metrics ? parseFloat(metrics.volatility) : Math.abs(stock.profitLossPercent) * 0.5,
      value: stock.totalValue,
      sharpe: metrics ? parseFloat(metrics.sharpeRatio) : 0,
    };
  });

  // Portfolio value over time simulation
  const portfolioValueOverTime = (() => {
    if (portfolio.length === 0) return [];
    
    const allDates = new Set<string>();
    portfolio.forEach(stock => {
      if (stock.purchaseDate) {
        const purchaseDate = new Date(stock.purchaseDate);
        const today = new Date();
        const daysDiff = Math.floor((today.getTime() - purchaseDate.getTime()) / (1000 * 60 * 60 * 24));
        
        for (let i = 0; i <= Math.min(daysDiff, timeframe); i++) {
          const date = new Date(purchaseDate);
          date.setDate(date.getDate() + i);
          allDates.add(date.toISOString().split('T')[0]);
        }
      }
    });
    
    const sortedDates = Array.from(allDates).sort();
    const valueData = sortedDates.map(date => {
      let portfolioValue = 0;
      portfolio.forEach(stock => {
        if (stock.purchaseDate && date >= stock.purchaseDate) {
          const stockData = timeSeriesData[stock.symbol] || [];
          const dateData = stockData.find(d => d.date === date);
          if (dateData) {
            portfolioValue += stock.shares * dateData.close;
          } else {
            // Use current price if historical data not available
            portfolioValue += stock.totalValue;
          }
        }
      });
      return {
        date: format(new Date(date), 'MMM dd'),
        value: portfolioValue,
      };
    });
    
    return valueData.filter(d => d.value > 0);
  })();

  // Daily returns heatmap data
  const dailyReturnsData = (() => {
    if (selectedStocks.length === 0) return [];
    
    const returns: { [date: string]: { [symbol: string]: number } } = {};
    const dateObjects: { [date: string]: Date } = {};
    
    selectedStocks.forEach(symbol => {
      const data = timeSeriesData[symbol] || [];
      
      // Only process if we have real data
      if (data.length < 2) {
        console.warn(`Insufficient data for ${symbol}: ${data.length} data points`);
        return;
      }
      
      // Sort data by date to ensure chronological order
      const sortedData = [...data].sort((a, b) => {
        const dateA = new Date(a.date).getTime();
        const dateB = new Date(b.date).getTime();
        return dateA - dateB;
      });
      
      for (let i = 1; i < sortedData.length; i++) {
        const current = sortedData[i];
        const previous = sortedData[i - 1];
        
        // Validate data points
        if (!current.close || !previous.close || isNaN(current.close) || isNaN(previous.close)) {
          console.warn(`Invalid data for ${symbol} on ${current.date}`);
          continue;
        }
        
        const date = current.date;
        const returnPercent = ((current.close - previous.close) / previous.close) * 100;
        
        if (!returns[date]) {
          returns[date] = {};
          dateObjects[date] = new Date(date);
        }
        returns[date][symbol] = returnPercent;
      }
    });
    
    // Sort by date and take last 30 days
    const sortedDates = Object.keys(returns).sort((a, b) => {
      return dateObjects[a].getTime() - dateObjects[b].getTime();
    }).slice(-30);
    
    return sortedDates.map(date => {
      return {
        date: format(dateObjects[date], 'MMM dd'),
        dateSort: date, // Keep original date for sorting
        ...returns[date],
      };
    });
  })();

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-primary-400 to-primary-600 bg-clip-text text-transparent">
          Portfolio Analytics
        </h1>
        <p className="text-gray-400">Comprehensive analysis and insights</p>
      </div>

      {/* Portfolio Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="glass p-4 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Total Value</span>
            <DollarSign className="w-5 h-5 text-primary-400" />
          </div>
          <div className="text-2xl font-bold text-white">{formatCurrency(totalValue)}</div>
        </div>
        <div className="glass p-4 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Total Return</span>
            {totalProfitLossPercent >= 0 ? (
              <TrendingUp className="w-5 h-5 text-green-400" />
            ) : (
              <TrendingDown className="w-5 h-5 text-red-400" />
            )}
          </div>
          <div className={`text-2xl font-bold ${totalProfitLossPercent >= 0 ? 'text-green-400' : 'text-red-400'}`}>
            {totalProfitLossPercent >= 0 ? '+' : ''}{totalProfitLossPercent.toFixed(2)}%
          </div>
        </div>
        <div className="glass p-4 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Total P/L</span>
            {totalProfitLoss >= 0 ? (
              <TrendingUp className="w-5 h-5 text-green-400" />
            ) : (
              <TrendingDown className="w-5 h-5 text-red-400" />
            )}
          </div>
          <div className={`text-2xl font-bold ${totalProfitLoss >= 0 ? 'text-green-400' : 'text-red-400'}`}>
            {formatCurrency(totalProfitLoss)}
          </div>
        </div>
        <div className="glass p-4 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Holdings</span>
            <Layers className="w-5 h-5 text-primary-400" />
          </div>
          <div className="text-2xl font-bold text-white">{portfolio.length}</div>
        </div>
      </div>

      {/* Timeframe Selector */}
      <div className="glass p-4 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Timeframe</h3>
          <div className="flex gap-2">
            {[7, 30, 90, 180, 365].map((days) => (
              <button
                key={days}
                onClick={() => setTimeframe(days)}
                className={`px-3 py-1 rounded-lg text-sm transition-all ${
                  timeframe === days
                    ? 'bg-primary-500 text-white'
                    : 'bg-white/5 text-gray-300 hover:bg-white/10'
                }`}
              >
                {days}d
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Stock Selector */}
      <div className="glass p-4 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Select Stocks for Analysis</h3>
          <button
            onClick={() => setSelectedStocks(portfolio.map(s => s.symbol))}
            className="text-sm text-primary-400 hover:text-primary-300"
          >
            Select All
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {portfolio.map((stock) => {
            const isSelected = selectedStocks.includes(stock.symbol);
            return (
              <button
                key={stock.symbol}
                onClick={() => {
                  if (isSelected) {
                    setSelectedStocks(selectedStocks.filter(s => s !== stock.symbol));
                  } else {
                    setSelectedStocks([...selectedStocks, stock.symbol]);
                  }
                  setSelectedStock(stock.symbol);
                }}
                className={`px-4 py-2 rounded-lg transition-all ${
                  isSelected
                    ? 'bg-primary-500 text-white'
                    : 'bg-white/5 text-gray-300 hover:bg-white/10'
                }`}
              >
                {stock.symbol}
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <div className="text-center py-20">
          <div className="text-gray-400">Loading analytics...</div>
        </div>
      ) : (
        <>
          {/* Portfolio Overview Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            <div className="glass p-6">
              <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                <PieChartIcon className="w-5 h-5" />
                Portfolio Allocation
              </h2>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: number) => formatCurrency(value)} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="glass p-6">
              <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                <BarChart3 className="w-5 h-5" />
                Performance Comparison
              </h2>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={portfolioPerformance}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                  <XAxis dataKey="symbol" stroke="#9ca3af" />
                  <YAxis stroke="#9ca3af" />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                    formatter={(value: number) => formatCurrency(value)}
                  />
                  <Legend />
                  <Bar dataKey="profitLoss" fill="#10b981" name="Profit/Loss ($)" />
                  <Bar dataKey="return" fill="#0ea5e9" name="Return (%)" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Multi-Stock Comparison */}
          {selectedStocks.length > 1 && comparisonData.length > 0 && (
            <div className="glass p-6 mb-6">
              <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                <Activity className="w-5 h-5" />
                Multi-Stock Price Comparison
              </h2>
              <ResponsiveContainer width="100%" height={400}>
                <LineChart data={comparisonData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                  <XAxis dataKey="date" stroke="#9ca3af" />
                  <YAxis stroke="#9ca3af" />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                    formatter={(value: number) => `$${value.toFixed(2)}`}
                  />
                  <Legend />
                  {selectedStocks.map((symbol, index) => (
                    <Line
                      key={symbol}
                      type="monotone"
                      dataKey={symbol}
                      stroke={COLORS[index % COLORS.length]}
                      strokeWidth={2}
                      name={symbol}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Individual Stock Analysis */}
          {selectedStock && currentData.length > 0 && (
            <>
              {/* Price Trend with Moving Averages */}
              <div className="glass p-6 mb-6">
                <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                  <Activity className="w-5 h-5" />
                  Price Trend with Moving Averages - {selectedStock}
                </h2>
                <ResponsiveContainer width="100%" height={400}>
                  <ComposedChart data={priceData}>
                    <defs>
                      <linearGradient id="colorClose" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.8} />
                        <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis dataKey="date" stroke="#9ca3af" />
                    <YAxis stroke="#9ca3af" />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                      formatter={(value: number) => `$${value.toFixed(2)}`}
                    />
                    <Legend />
                    <Area
                      type="monotone"
                      dataKey="close"
                      stroke="#0ea5e9"
                      fillOpacity={1}
                      fill="url(#colorClose)"
                      name="Close Price"
                    />
                    <Line type="monotone" dataKey="high" stroke="#10b981" strokeWidth={1} name="High" />
                    <Line type="monotone" dataKey="low" stroke="#ef4444" strokeWidth={1} name="Low" />
                    {selectedMetrics && (
                      <>
                        <Line
                          type="monotone"
                          dataKey={() => selectedMetrics.sma20}
                          stroke="#8b5cf6"
                          strokeWidth={2}
                          strokeDasharray="5 5"
                          name="SMA 20"
                        />
                        <Line
                          type="monotone"
                          dataKey={() => selectedMetrics.sma10}
                          stroke="#f59e0b"
                          strokeWidth={2}
                          strokeDasharray="5 5"
                          name="SMA 10"
                        />
                      </>
                    )}
                  </ComposedChart>
                </ResponsiveContainer>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                {/* Volume Analysis */}
                <div className="glass p-6">
                  <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                    <DollarSign className="w-5 h-5" />
                    Volume Analysis
                  </h2>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={priceData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                      <XAxis dataKey="date" stroke="#9ca3af" />
                      <YAxis stroke="#9ca3af" />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                        formatter={(value: number) => value.toLocaleString()}
                      />
                      <Bar dataKey="volume" fill="#0ea5e9" name="Volume" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                {/* Price Range */}
                <div className="glass p-6">
                  <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                    <TrendingUp className="w-5 h-5" />
                    Daily Price Range
                  </h2>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={priceData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                      <XAxis dataKey="date" stroke="#9ca3af" />
                      <YAxis stroke="#9ca3af" />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                      />
                      <Legend />
                      <Bar dataKey="high" fill="#10b981" name="High" />
                      <Bar dataKey="low" fill="#ef4444" name="Low" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Portfolio Performance for Selected Stock */}
              {(() => {
                const portfolioStock = portfolio.find(s => s.symbol === selectedStock);
                return portfolioStock ? (
                  <div className="glass p-6 mb-6">
                    <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                      <TrendingUp className="w-5 h-5" />
                      Your Portfolio Performance - {selectedStock}
                    </h2>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="bg-white/5 p-4 rounded-lg">
                        <div className="text-sm text-gray-400 mb-1">Purchase Price</div>
                        <div className="text-xl font-bold text-white">${portfolioStock.purchasePrice.toFixed(2)}</div>
                      </div>
                      <div className="bg-white/5 p-4 rounded-lg">
                        <div className="text-sm text-gray-400 mb-1">Purchase Date</div>
                        <div className="text-xl font-bold text-white">
                          {portfolioStock.purchaseDate ? new Date(portfolioStock.purchaseDate).toLocaleDateString() : 'N/A'}
                        </div>
                      </div>
                      <div className="bg-white/5 p-4 rounded-lg">
                        <div className="text-sm text-gray-400 mb-1">Days Held</div>
                        <div className="text-xl font-bold text-white">{portfolioStock.daysHeld || 0} days</div>
                      </div>
                      <div className={`bg-white/5 p-4 rounded-lg ${portfolioStock.profitLoss >= 0 ? 'border-green-500/50' : 'border-red-500/50'} border-2`}>
                        <div className="text-sm text-gray-400 mb-1">Your P/L</div>
                        <div className={`text-xl font-bold ${portfolioStock.profitLoss >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                          {portfolioStock.profitLoss >= 0 ? '+' : ''}${portfolioStock.profitLoss.toFixed(2)} ({portfolioStock.profitLossPercent >= 0 ? '+' : ''}{portfolioStock.profitLossPercent.toFixed(2)}%)
                        </div>
                      </div>
                      {portfolioStock.annualizedReturn !== undefined && (
                        <div className="bg-white/5 p-4 rounded-lg">
                          <div className="text-sm text-gray-400 mb-1">Annualized Return</div>
                          <div className={`text-xl font-bold ${portfolioStock.annualizedReturn >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                            {portfolioStock.annualizedReturn >= 0 ? '+' : ''}{portfolioStock.annualizedReturn.toFixed(2)}%
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ) : null;
              })()}

              {/* Advanced Metrics */}
              {selectedMetrics && (
                <div className="glass p-6 mb-6">
                  <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                    <Target className="w-5 h-5" />
                    Advanced Metrics - {selectedStock}
                  </h2>
                  <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                    <div className="bg-white/5 p-4 rounded-lg">
                      <div className="text-sm text-gray-400 mb-1">Current Price</div>
                      <div className="text-xl font-bold text-white">${selectedMetrics.currentPrice.toFixed(2)}</div>
                    </div>
                    <div className="bg-white/5 p-4 rounded-lg">
                      <div className="text-sm text-gray-400 mb-1">Max Price</div>
                      <div className="text-xl font-bold text-white">${selectedMetrics.maxPrice.toFixed(2)}</div>
                    </div>
                    <div className="bg-white/5 p-4 rounded-lg">
                      <div className="text-sm text-gray-400 mb-1">Min Price</div>
                      <div className="text-xl font-bold text-white">${selectedMetrics.minPrice.toFixed(2)}</div>
                    </div>
                    <div className="bg-white/5 p-4 rounded-lg">
                      <div className="text-sm text-gray-400 mb-1">Avg Price</div>
                      <div className="text-xl font-bold text-white">${selectedMetrics.avgPrice.toFixed(2)}</div>
                    </div>
                    <div className="bg-white/5 p-4 rounded-lg">
                      <div className="text-sm text-gray-400 mb-1">Volatility</div>
                      <div className="text-xl font-bold text-white">{selectedMetrics.volatility}%</div>
                    </div>
                    <div className="bg-white/5 p-4 rounded-lg">
                      <div className="text-sm text-gray-400 mb-1">Sharpe Ratio</div>
                      <div className="text-xl font-bold text-white">{selectedMetrics.sharpeRatio}</div>
                    </div>
                    <div className="bg-white/5 p-4 rounded-lg">
                      <div className="text-sm text-gray-400 mb-1">RSI</div>
                      <div className={`text-xl font-bold ${parseFloat(selectedMetrics.rsi) > 70 ? 'text-red-400' : parseFloat(selectedMetrics.rsi) < 30 ? 'text-green-400' : 'text-white'}`}>
                        {selectedMetrics.rsi}
                      </div>
                    </div>
                    <div className="bg-white/5 p-4 rounded-lg">
                      <div className="text-sm text-gray-400 mb-1">Beta</div>
                      <div className="text-xl font-bold text-white">{selectedMetrics.beta}</div>
                    </div>
                    <div className="bg-white/5 p-4 rounded-lg">
                      <div className="text-sm text-gray-400 mb-1">Price Change</div>
                      <div className={`text-xl font-bold ${selectedMetrics.priceChangePercent >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                        {selectedMetrics.priceChangePercent >= 0 ? '+' : ''}{selectedMetrics.priceChangePercent}%
                      </div>
                    </div>
                    <div className="bg-white/5 p-4 rounded-lg">
                      <div className="text-sm text-gray-400 mb-1">SMA 20</div>
                      <div className="text-xl font-bold text-white">${selectedMetrics.sma20.toFixed(2)}</div>
                    </div>
                    <div className="bg-white/5 p-4 rounded-lg">
                      <div className="text-sm text-gray-400 mb-1">SMA 10</div>
                      <div className="text-xl font-bold text-white">${selectedMetrics.sma10.toFixed(2)}</div>
                    </div>
                    <div className="bg-white/5 p-4 rounded-lg">
                      <div className="text-sm text-gray-400 mb-1">Volume Ratio</div>
                      <div className="text-xl font-bold text-white">{selectedMetrics.volumeRatio}x</div>
                    </div>
                  </div>
                </div>
              )}

              {/* Risk Metrics Radar Chart */}
              {selectedMetrics && (
                <div className="glass p-6 mb-6">
                  <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5" />
                    Risk Profile - {selectedStock}
                  </h2>
                  <ResponsiveContainer width="100%" height={300}>
                    <RadarChart data={[{
                      metric: 'Volatility',
                      value: Math.min(parseFloat(selectedMetrics.volatility), 100),
                      fullMark: 100,
                    }, {
                      metric: 'Sharpe',
                      value: Math.min(Math.max(parseFloat(selectedMetrics.sharpeRatio) * 20, 0), 100),
                      fullMark: 100,
                    }, {
                      metric: 'Beta',
                      value: Math.min(parseFloat(selectedMetrics.beta) * 50, 100),
                      fullMark: 100,
                    }, {
                      metric: 'RSI',
                      value: parseFloat(selectedMetrics.rsi),
                      fullMark: 100,
                    }]}>
                      <PolarGrid />
                      <PolarAngleAxis dataKey="metric" stroke="#9ca3af" />
                      <PolarRadiusAxis angle={90} domain={[0, 100]} stroke="#9ca3af" />
                      <Radar name="Risk Metrics" dataKey="value" stroke="#0ea5e9" fill="#0ea5e9" fillOpacity={0.6} />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </>
          )}

          {/* Correlation Matrix */}
          {selectedStocks.length >= 2 && (
            <div className="glass p-6 mb-6">
              <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                <Zap className="w-5 h-5" />
                Stock Correlation Analysis
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-white/10">
                      <th className="text-left py-3 px-4 text-gray-400 font-semibold">Stock 1</th>
                      <th className="text-left py-3 px-4 text-gray-400 font-semibold">Stock 2</th>
                      <th className="text-right py-3 px-4 text-gray-400 font-semibold">Correlation</th>
                    </tr>
                  </thead>
                  <tbody>
                    {getCorrelationData().map((corr, index) => (
                      <tr key={index} className="border-b border-white/5 hover:bg-white/5">
                        <td className="py-3 px-4 text-white font-semibold">{corr.stock1}</td>
                        <td className="py-3 px-4 text-white font-semibold">{corr.stock2}</td>
                        <td className="py-3 px-4 text-right">
                          <span className={`font-semibold ${
                            corr.correlation > 70 ? 'text-green-400' :
                            corr.correlation > 30 ? 'text-yellow-400' :
                            'text-red-400'
                          }`}>
                            {corr.correlation.toFixed(2)}%
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Diversification Analysis */}
          <div className="glass p-6 mb-6">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
              <Grid3x3 className="w-5 h-5" />
              Diversification Analysis
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white/5 p-4 rounded-lg">
                <div className="text-sm text-gray-400 mb-2">Portfolio Concentration</div>
                <div className="text-3xl font-bold text-white mb-2">{portfolioAnalytics.concentrationRisk}%</div>
                <div className="text-xs text-gray-400">
                  {parseFloat(portfolioAnalytics.concentrationRisk) < 25 
                    ? 'Well diversified' 
                    : parseFloat(portfolioAnalytics.concentrationRisk) < 50
                    ? 'Moderately concentrated'
                    : 'Highly concentrated'}
                </div>
                <div className="mt-3 w-full bg-white/5 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full transition-all ${
                      parseFloat(portfolioAnalytics.concentrationRisk) < 25
                        ? 'bg-green-500'
                        : parseFloat(portfolioAnalytics.concentrationRisk) < 50
                        ? 'bg-yellow-500'
                        : 'bg-red-500'
                    }`}
                    style={{ width: `${Math.min(parseFloat(portfolioAnalytics.concentrationRisk), 100)}%` }}
                  />
                </div>
              </div>
              <div className="bg-white/5 p-4 rounded-lg">
                <div className="text-sm text-gray-400 mb-2">Number of Holdings</div>
                <div className="text-3xl font-bold text-white mb-2">{portfolio.length}</div>
                <div className="text-xs text-gray-400">
                  {portfolio.length < 5 
                    ? 'Consider adding more positions' 
                    : portfolio.length < 10
                    ? 'Moderate diversification'
                    : 'Well diversified portfolio'}
                </div>
              </div>
              <div className="bg-white/5 p-4 rounded-lg">
                <div className="text-sm text-gray-400 mb-2">Largest Position</div>
                <div className="text-2xl font-bold text-white mb-2">
                  {pieData.length > 0 ? pieData.sort((a, b) => b.value - a.value)[0].name : 'N/A'}
                </div>
                <div className="text-xs text-gray-400">
                  {pieData.length > 0 
                    ? `${pieData.sort((a, b) => b.value - a.value)[0].percentage.toFixed(1)}% of portfolio`
                    : ''}
                </div>
              </div>
            </div>
          </div>

          {/* Portfolio Risk Metrics */}
          <div className="glass p-6 mb-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <AlertTriangle className="w-5 h-5" />
                Portfolio Risk Metrics
              </h2>
              <div className="text-sm text-gray-400">
                {riskMetrics.filter(m => m.volatility !== '0.00').length} of {portfolio.length} stocks analyzed
              </div>
            </div>
            {riskMetrics.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-white/10">
                      <th className="text-left py-3 px-4 text-gray-400 font-semibold">Symbol</th>
                      <th className="text-right py-3 px-4 text-gray-400 font-semibold">Volatility (%)</th>
                      <th className="text-right py-3 px-4 text-gray-400 font-semibold">Sharpe Ratio</th>
                      <th className="text-right py-3 px-4 text-gray-400 font-semibold">Beta</th>
                      <th className="text-right py-3 px-4 text-gray-400 font-semibold">Max Drawdown (%)</th>
                      <th className="text-right py-3 px-4 text-gray-400 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {riskMetrics.map((metric) => {
                      const hasData = metric.volatility !== '0.00' && parseFloat(metric.volatility) > 0;
                      const volatility = parseFloat(metric.volatility);
                      const sharpe = parseFloat(metric.sharpeRatio);
                      const beta = parseFloat(metric.beta);
                      
                      return (
                        <tr key={metric.symbol} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                          <td className="py-3 px-4 text-white font-semibold">{metric.symbol}</td>
                          <td className="py-3 px-4 text-right">
                            <span className={volatility > 30 ? 'text-red-400' : volatility > 15 ? 'text-yellow-400' : 'text-green-400'}>
                              {metric.volatility}%
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <span className={sharpe > 1 ? 'text-green-400' : sharpe > 0 ? 'text-yellow-400' : 'text-red-400'}>
                              {metric.sharpeRatio}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <span className={beta > 1.5 ? 'text-red-400' : beta > 1 ? 'text-yellow-400' : 'text-green-400'}>
                              {metric.beta}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right text-red-400">{metric.maxDrawdown}%</td>
                          <td className="py-3 px-4 text-right">
                            {hasData ? (
                              <span className="text-xs bg-green-500/20 text-green-300 px-2 py-1 rounded">Active</span>
                            ) : (
                              <span className="text-xs bg-yellow-500/20 text-yellow-300 px-2 py-1 rounded">Loading...</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-8 text-gray-400">
                No risk metrics available. Select stocks and wait for data to load.
              </div>
            )}
          </div>

          {/* Drawdown Chart */}
          {selectedStock && currentData.length > 0 && (() => {
            const prices = currentData.map(d => d.close);
            const drawdowns = prices.map((price, index) => {
              const runningPeak = Math.max(...prices.slice(0, index + 1));
              return ((price - runningPeak) / runningPeak) * 100;
            });
            
            const drawdownData = currentData.map((d, index) => ({
              date: format(new Date(d.date), 'MMM dd'),
              drawdown: drawdowns[index],
              price: d.close,
            }));

            return (
              <div className="glass p-6 mb-6">
                <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                  <TrendingDown className="w-5 h-5" />
                  Drawdown Analysis - {selectedStock}
                </h2>
                <p className="text-sm text-gray-400 mb-4">Shows peak-to-trough declines. Lower values indicate better capital protection.</p>
                <ResponsiveContainer width="100%" height={350}>
                  <AreaChart data={drawdownData}>
                    <defs>
                      <linearGradient id="drawdownGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#ef4444" stopOpacity={0.8} />
                        <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis dataKey="date" stroke="#9ca3af" />
                    <YAxis stroke="#9ca3af" label={{ value: 'Drawdown (%)', angle: -90, position: 'insideLeft', stroke: '#9ca3af' }} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                      formatter={(value: number) => `${value.toFixed(2)}%`}
                    />
                    <Area
                      type="monotone"
                      dataKey="drawdown"
                      stroke="#ef4444"
                      fillOpacity={1}
                      fill="url(#drawdownGradient)"
                      name="Drawdown %"
                    />
                  </AreaChart>
                </ResponsiveContainer>
                <div className="mt-4 grid grid-cols-3 gap-4">
                  <div className="bg-white/5 p-3 rounded-lg">
                    <div className="text-sm text-gray-400 mb-1">Max Drawdown</div>
                    <div className="text-xl font-bold text-red-400">{Math.min(...drawdowns).toFixed(2)}%</div>
                  </div>
                  <div className="bg-white/5 p-3 rounded-lg">
                    <div className="text-sm text-gray-400 mb-1">Current Drawdown</div>
                    <div className="text-xl font-bold text-white">{drawdowns[drawdowns.length - 1].toFixed(2)}%</div>
                  </div>
                  <div className="bg-white/5 p-3 rounded-lg">
                    <div className="text-sm text-gray-400 mb-1">Peak Price</div>
                    <div className="text-xl font-bold text-white">${Math.max(...prices).toFixed(2)}</div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Volatility Over Time */}
          {selectedStock && currentData.length > 0 && (() => {
            const prices = currentData.map(d => d.close);
            const windowSize = 10;
            const volatilityData: { date: string; volatility: number }[] = [];
            
            for (let i = windowSize; i < prices.length; i++) {
              const window = prices.slice(i - windowSize, i);
              const returns = [];
              for (let j = 1; j < window.length; j++) {
                returns.push((window[j] - window[j - 1]) / window[j - 1]);
              }
              const meanReturn = returns.reduce((a, b) => a + b, 0) / returns.length;
              const variance = returns.reduce((sum, r) => sum + Math.pow(r - meanReturn, 2), 0) / returns.length;
              const volatility = Math.sqrt(variance) * 100 * Math.sqrt(252);
              
              volatilityData.push({
                date: format(new Date(currentData[i].date), 'MMM dd'),
                volatility: volatility,
              });
            }

            return volatilityData.length > 0 ? (
              <div className="glass p-6 mb-6">
                <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                  <Activity className="w-5 h-5" />
                  Volatility Over Time - {selectedStock}
                </h2>
                <p className="text-sm text-gray-400 mb-4">Rolling 10-day volatility (annualized). Shows stability of returns.</p>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={volatilityData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis dataKey="date" stroke="#9ca3af" />
                    <YAxis stroke="#9ca3af" label={{ value: 'Volatility (%)', angle: -90, position: 'insideLeft', stroke: '#9ca3af' }} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                      formatter={(value: number) => `${value.toFixed(2)}%`}
                    />
                    <Line
                      type="monotone"
                      dataKey="volatility"
                      stroke="#f59e0b"
                      strokeWidth={2}
                      name="Volatility %"
                      dot={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="volatility"
                      stroke="#6366f1"
                      strokeWidth={1}
                      strokeDasharray="5 5"
                      name="Average"
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : null;
          })()}

          {/* Entry vs Current Price Chart */}
          <div className="glass p-6 mb-6">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
              <Target className="w-5 h-5" />
              Entry Price vs Current Price
            </h2>
            <p className="text-sm text-gray-400 mb-4">Compare your purchase prices with current market prices</p>
            <ResponsiveContainer width="100%" height={400}>
              <BarChart data={portfolio.map(s => ({
                symbol: s.symbol,
                purchasePrice: s.purchasePrice,
                currentPrice: s.price,
                difference: s.price - s.purchasePrice,
              }))}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="symbol" stroke="#9ca3af" />
                <YAxis stroke="#9ca3af" />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                  formatter={(value: number) => `$${value.toFixed(2)}`}
                />
                <Legend />
                <Bar dataKey="purchasePrice" fill="#6366f1" name="Purchase Price" />
                <Bar dataKey="currentPrice" fill="#0ea5e9" name="Current Price" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Position Size Distribution */}
          <div className="glass p-6 mb-6">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
              <BarChart3 className="w-5 h-5" />
              Position Size Distribution
            </h2>
            <p className="text-sm text-gray-400 mb-4">Visualize concentration risk by position size</p>
            <ResponsiveContainer width="100%" height={350}>
              <BarChart data={[...pieData].sort((a, b) => b.value - a.value)} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis type="number" stroke="#9ca3af" />
                <YAxis dataKey="name" type="category" stroke="#9ca3af" width={80} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                  formatter={(value: number, _name: string, props: any) => [
                    `${formatCurrency(value)} (${props.payload.percentage.toFixed(1)}%)`,
                    'Value',
                  ]}
                />
                <Bar dataKey="value" fill="#0ea5e9" name="Portfolio Value">
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Correlation Matrix Heatmap */}
          {portfolio.length >= 2 && (() => {
            const allSymbols = portfolio.map(s => s.symbol);
            const correlationMatrix: { [key: string]: { [key: string]: number } } = {};
            
            allSymbols.forEach(symbol1 => {
              correlationMatrix[symbol1] = {};
              allSymbols.forEach(symbol2 => {
                if (symbol1 === symbol2) {
                  correlationMatrix[symbol1][symbol2] = 100;
                } else {
                  const data1 = timeSeriesData[symbol1] || [];
                  const data2 = timeSeriesData[symbol2] || [];
                  
                  if (data1.length > 0 && data2.length > 0) {
                    const returns1 = [];
                    const returns2 = [];
                    
                    for (let k = 1; k < Math.min(data1.length, data2.length); k++) {
                      returns1.push((data1[k].close - data1[k - 1].close) / data1[k - 1].close);
                      returns2.push((data2[k].close - data2[k - 1].close) / data2[k - 1].close);
                    }
                    
                    if (returns1.length > 0) {
                      const mean1 = returns1.reduce((a, b) => a + b, 0) / returns1.length;
                      const mean2 = returns2.reduce((a, b) => a + b, 0) / returns2.length;
                      
                      let covariance = 0;
                      let variance1 = 0;
                      let variance2 = 0;
                      
                      for (let k = 0; k < returns1.length; k++) {
                        covariance += (returns1[k] - mean1) * (returns2[k] - mean2);
                        variance1 += Math.pow(returns1[k] - mean1, 2);
                        variance2 += Math.pow(returns2[k] - mean2, 2);
                      }
                      
                      const correlation = variance1 > 0 && variance2 > 0 
                        ? (covariance / Math.sqrt(variance1 * variance2)) * 100
                        : 0;
                      
                      correlationMatrix[symbol1][symbol2] = correlation;
                    } else {
                      correlationMatrix[symbol1][symbol2] = 0;
                    }
                  } else {
                    correlationMatrix[symbol1][symbol2] = 0;
                  }
                }
              });
            });

            return (
              <div className="glass p-6 mb-6">
                <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                  <Grid3x3 className="w-5 h-5" />
                  Correlation Matrix Heatmap
                </h2>
                <p className="text-sm text-gray-400 mb-4">Shows how stocks move together. Lower correlation = better diversification.</p>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse">
                    <thead>
                      <tr>
                        <th className="p-2 text-gray-400 font-semibold text-sm"></th>
                        {allSymbols.map(symbol => (
                          <th key={symbol} className="p-2 text-gray-400 font-semibold text-sm min-w-[60px]">
                            {symbol}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {allSymbols.map(symbol1 => (
                        <tr key={symbol1}>
                          <td className="p-2 text-white font-semibold text-sm">{symbol1}</td>
                          {allSymbols.map(symbol2 => {
                            const correlation = correlationMatrix[symbol1][symbol2];
                            const intensity = Math.abs(correlation) / 100;
                            const isPositive = correlation > 0;
                            
                            return (
                              <td
                                key={symbol2}
                                className="p-2 text-center"
                                style={{
                                  backgroundColor: symbol1 === symbol2
                                    ? 'rgba(14, 165, 233, 0.3)'
                                    : isPositive
                                    ? `rgba(16, 185, 129, ${intensity * 0.4})`
                                    : `rgba(239, 68, 68, ${intensity * 0.4})`,
                                }}
                              >
                                <span className="text-xs font-semibold">
                                  {correlation.toFixed(0)}
                                </span>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="mt-4 flex items-center gap-4 text-xs text-gray-400">
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 bg-green-500/40 rounded"></div>
                    <span>Positive Correlation</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 bg-red-500/40 rounded"></div>
                    <span>Negative Correlation</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 bg-primary-500/30 rounded"></div>
                    <span>Self (100%)</span>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Rolling Returns */}
          {selectedStock && currentData.length > 0 && (() => {
            const prices = currentData.map(d => d.close);
            const rollingReturns: { period: string; return: number }[] = [];
            
            const periods = [
              { days: 7, label: '1W' },
              { days: 14, label: '2W' },
              { days: 30, label: '1M' },
              { days: 60, label: '2M' },
              { days: 90, label: '3M' },
            ];
            
            periods.forEach(period => {
              if (prices.length >= period.days) {
                const startPrice = prices[prices.length - period.days];
                const endPrice = prices[prices.length - 1];
                const returnPercent = ((endPrice - startPrice) / startPrice) * 100;
                rollingReturns.push({
                  period: period.label,
                  return: returnPercent,
                });
              }
            });

            return rollingReturns.length > 0 ? (
              <div className="glass p-6 mb-6">
                <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                  <TrendingUp className="w-5 h-5" />
                  Rolling Returns - {selectedStock}
                </h2>
                <p className="text-sm text-gray-400 mb-4">Returns over different time periods</p>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={rollingReturns}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis dataKey="period" stroke="#9ca3af" />
                    <YAxis stroke="#9ca3af" label={{ value: 'Return (%)', angle: -90, position: 'insideLeft', stroke: '#9ca3af' }} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                      formatter={(value: number) => `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`}
                    />
                    <Bar dataKey="return" fill="#0ea5e9" name="Return %">
                      {rollingReturns.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.return >= 0 ? '#10b981' : '#ef4444'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : null;
          })()}

          {/* Efficient Frontier */}
          {riskReturnData.length >= 3 && (
            <div className="glass p-6 mb-6">
              <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                <Target className="w-5 h-5" />
                Efficient Frontier Analysis
              </h2>
              <p className="text-sm text-gray-400 mb-4">Optimal risk-return combinations. Points closer to top-left are more efficient.</p>
              <ResponsiveContainer width="100%" height={400}>
                <ScatterChart>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                  <XAxis 
                    type="number" 
                    dataKey="risk" 
                    name="Risk (Volatility %)" 
                    stroke="#9ca3af"
                    label={{ value: 'Risk (Volatility %)', position: 'insideBottom', offset: -5, stroke: '#9ca3af' }}
                  />
                  <YAxis 
                    type="number" 
                    dataKey="return" 
                    name="Return (%)" 
                    stroke="#9ca3af"
                    label={{ value: 'Return (%)', angle: -90, position: 'insideLeft', stroke: '#9ca3af' }}
                  />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                    cursor={{ strokeDasharray: '3 3' }}
                    formatter={(value: any, _name: string, props: any) => [
                      `${props.payload.symbol}: ${value.toFixed(2)}%`,
                      'Return',
                    ]}
                  />
                  <Scatter name="Stocks" data={riskReturnData} fill="#0ea5e9">
                    {riskReturnData.map((_entry, index) => (
                      <Cell key={`cell-${index}`} fill={riskReturnData[index].return > 0 ? '#10b981' : '#ef4444'} />
                    ))}
                  </Scatter>
                  <Legend />
                </ScatterChart>
              </ResponsiveContainer>
              <div className="mt-4 text-sm text-gray-400">
                <p>💡 <strong>Efficient Frontier:</strong> The optimal risk-return curve. Stocks above the frontier offer better risk-adjusted returns.</p>
              </div>
            </div>
          )}

          {/* Daily Returns Heatmap */}
          {selectedStocks.length > 0 && (
            <div className="glass p-6 mb-6">
              <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                <Grid3x3 className="w-5 h-5" />
                Daily Returns Heatmap (Last 30 Days)
                {dailyReturnsData.length > 0 && (
                  <span className="text-xs text-green-400 ml-2">({dailyReturnsData.length} days of data)</span>
                )}
              </h2>
              {dailyReturnsData.length === 0 ? (
                <div className="text-center py-8 text-gray-400">
                  <p>Loading historical data...</p>
                  <p className="text-xs mt-2">This may take a moment while we fetch real-time market data</p>
                </div>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <div className="inline-block min-w-full">
                      <table className="w-full text-sm">
                        <thead>
                          <tr>
                            <th className="text-left py-2 px-2 text-gray-400 font-semibold">Date</th>
                            {selectedStocks.map(symbol => (
                              <th key={symbol} className="text-center py-2 px-2 text-gray-400 font-semibold min-w-[80px]">
                                {symbol}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {dailyReturnsData.slice().reverse().map((row, idx) => (
                            <tr key={idx} className="border-b border-white/5">
                              <td className="py-2 px-2 text-gray-300 text-xs">{row.date}</td>
                              {selectedStocks.map(symbol => {
                                const returnValue = (row as any)[symbol] as number | undefined;
                                const returnPercent = returnValue !== undefined ? returnValue : null;
                                const colorIntensity = returnPercent !== null 
                                  ? Math.min(Math.abs(returnPercent) / 5, 1) 
                                  : 0;
                                const isPositive = returnPercent !== null && returnPercent > 0;
                                
                                return (
                                  <td key={symbol} className="py-2 px-2 text-center">
                                    {returnPercent !== null ? (
                                      <div
                                        className={`inline-block px-2 py-1 rounded text-xs font-semibold ${
                                          isPositive
                                            ? 'text-green-300'
                                            : 'text-red-300'
                                        }`}
                                        style={{
                                          backgroundColor: isPositive
                                            ? `rgba(16, 185, 129, ${colorIntensity * 0.3})`
                                            : `rgba(239, 68, 68, ${colorIntensity * 0.3})`,
                                        }}
                                      >
                                        {returnPercent >= 0 ? '+' : ''}{returnPercent.toFixed(2)}%
                                      </div>
                                    ) : (
                                      <span className="text-gray-600">-</span>
                                    )}
                                  </td>
                                );
                              })}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                  <div className="mt-4 flex items-center gap-4 text-xs text-gray-400">
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 bg-green-500/30 rounded"></div>
                      <span>Positive Returns</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 bg-red-500/30 rounded"></div>
                      <span>Negative Returns</span>
                    </div>
                    <div className="text-gray-500">Intensity indicates magnitude</div>
                    {dailyReturnsData.length > 0 && (
                      <div className="ml-auto text-green-400 text-xs">
                        ✓ Real-time data from Alpha Vantage API
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {/* Sector Analysis */}
          {Object.keys(sectorData).length > 0 && (
            <div className="glass p-6 mb-6">
              <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                <Building2 className="w-5 h-5" />
                Sector Allocation
              </h2>
              {loadingSectors ? (
                <div className="text-center py-8 text-gray-400">Loading sector data...</div>
              ) : (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                    <div>
                      <ResponsiveContainer width="100%" height={300}>
                        <PieChart>
                          <Pie
                            data={Object.entries(sectorData).map(([sector, data]) => ({
                              name: sector,
                              value: data.value,
                              stocks: data.stocks.length,
                            }))}
                            cx="50%"
                            cy="50%"
                            labelLine={false}
                            label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                            outerRadius={80}
                            fill="#8884d8"
                            dataKey="value"
                          >
                            {Object.keys(sectorData).map((_, index) => (
                              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip
                            contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                            formatter={(value: number) => formatCurrency(value)}
                          />
                          <Legend />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="space-y-3">
                      {Object.entries(sectorData)
                        .sort(([, a], [, b]) => b.value - a.value)
                        .map(([sector, data]) => {
                          const percentage = (data.value / totalValue) * 100;
                          return (
                            <div key={sector}>
                              <div className="flex items-center justify-between mb-2">
                                <div>
                                  <div className="font-semibold text-white">{sector}</div>
                                  <div className="text-sm text-gray-400">{data.stocks.length} stock{data.stocks.length !== 1 ? 's' : ''}: {data.stocks.join(', ')}</div>
                                </div>
                                <div className="text-right">
                                  <div className="font-semibold text-white">{percentage.toFixed(1)}%</div>
                                  <div className="text-sm text-gray-400">{formatCurrency(data.value)}</div>
                                </div>
                              </div>
                              <div className="w-full bg-white/5 rounded-full h-2">
                                <div
                                  className="bg-gradient-to-r from-primary-500 to-primary-600 h-2 rounded-full transition-all"
                                  style={{ width: `${percentage}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Benchmark Comparison */}
          {benchmarkData.length > 0 && portfolio.length > 0 && (
            <div className="glass p-6 mb-6">
              <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                <TrendingUpIcon className="w-5 h-5" />
                Portfolio vs S&P 500 Benchmark
              </h2>
              <ResponsiveContainer width="100%" height={400}>
                <ComposedChart data={(() => {
                  // Calculate portfolio value over time
                  const portfolioValues: { date: string; portfolio: number; benchmark: number }[] = [];
                  
                  // Get all unique dates
                  const allDates = new Set<string>();
                  portfolio.forEach(stock => {
                    const data = timeSeriesData[stock.symbol] || [];
                    data.forEach(d => allDates.add(d.date));
                  });
                  benchmarkData.forEach(d => allDates.add(d.date));
                  
                  const sortedDates = Array.from(allDates).sort().slice(-timeframe);
                  
                  sortedDates.forEach(date => {
                    let portfolioValue = 0;
                    portfolio.forEach(stock => {
                      const stockData = timeSeriesData[stock.symbol] || [];
                      const dayData = stockData.find(d => d.date === date);
                      if (dayData) {
                        portfolioValue += stock.shares * dayData.close;
                      }
                    });
                    
                    const benchmarkDay = benchmarkData.find(d => d.date === date);
                    if (benchmarkDay && portfolioValue > 0) {
                      // Normalize to percentage change from start
                      const startPortfolio = portfolio.reduce((sum, s) => sum + (s.shares * s.purchasePrice), 0);
                      const startBenchmark = benchmarkData[0]?.close || benchmarkDay.close;
                      
                      portfolioValues.push({
                        date: format(new Date(date), 'MMM dd'),
                        portfolio: ((portfolioValue / startPortfolio - 1) * 100),
                        benchmark: ((benchmarkDay.close / startBenchmark - 1) * 100),
                      });
                    }
                  });
                  
                  return portfolioValues;
                })()}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="date" stroke="#9ca3af" />
                  <YAxis stroke="#9ca3af" label={{ value: 'Return %', angle: -90, position: 'insideLeft' }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                    formatter={(value: number) => `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`}
                  />
                  <Legend />
                  <Area
                    type="monotone"
                    dataKey="portfolio"
                    fill="#0ea5e9"
                    fillOpacity={0.3}
                    stroke="#0ea5e9"
                    strokeWidth={2}
                    name="Your Portfolio"
                  />
                  <Area
                    type="monotone"
                    dataKey="benchmark"
                    fill="#10b981"
                    fillOpacity={0.3}
                    stroke="#10b981"
                    strokeWidth={2}
                    name="S&P 500 (SPY)"
                  />
                </ComposedChart>
              </ResponsiveContainer>
              <div className="mt-4 text-sm text-gray-400">
                <p>💡 Compare your portfolio performance against the S&P 500 index. Values are normalized to show percentage returns from the start of the period.</p>
              </div>
            </div>
          )}

          {/* Technical Indicators */}
          {selectedStock && currentData.length > 20 && (
            <div className="glass p-6 mb-6">
              <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                <LineChartIcon className="w-5 h-5" />
                Technical Indicators - {selectedStock}
              </h2>
              
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* RSI */}
                {(() => {
                  const rsiData = calculateRSI(currentData, 14);
                  return rsiData.length > 0 ? (
                    <div>
                      <h3 className="text-lg font-semibold mb-2">RSI (14)</h3>
                      <ResponsiveContainer width="100%" height={250}>
                        <LineChart data={rsiData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                          <XAxis dataKey="date" stroke="#9ca3af" tickFormatter={(val) => format(new Date(val), 'MMM dd')} />
                          <YAxis stroke="#9ca3af" domain={[0, 100]} />
                          <Tooltip
                            contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                            formatter={(value: number) => [`${value.toFixed(2)}`, 'RSI']}
                          />
                          <Line type="monotone" dataKey="value" stroke="#0ea5e9" strokeWidth={2} />
                          <Line type="monotone" dataKey={() => 70} stroke="#ef4444" strokeDasharray="5 5" strokeWidth={1} name="Overbought (70)" />
                          <Line type="monotone" dataKey={() => 30} stroke="#10b981" strokeDasharray="5 5" strokeWidth={1} name="Oversold (30)" />
                          <Legend />
                        </LineChart>
                      </ResponsiveContainer>
                      <p className="text-xs text-gray-400 mt-2">
                        RSI &gt; 70: Overbought | RSI &lt; 30: Oversold
                      </p>
                    </div>
                  ) : null;
                })()}

                {/* MACD */}
                {(() => {
                  const macdData = calculateMACD(currentData);
                  return macdData.length > 0 ? (
                    <div>
                      <h3 className="text-lg font-semibold mb-2">MACD (12, 26, 9)</h3>
                      <ResponsiveContainer width="100%" height={250}>
                        <ComposedChart data={macdData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                          <XAxis dataKey="date" stroke="#9ca3af" tickFormatter={(val) => format(new Date(val), 'MMM dd')} />
                          <YAxis stroke="#9ca3af" />
                          <Tooltip
                            contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                          />
                          <Bar dataKey="histogram" fill="#6366f1" name="Histogram" />
                          <Line type="monotone" dataKey="macd" stroke="#0ea5e9" strokeWidth={2} name="MACD" />
                          <Line type="monotone" dataKey="signal" stroke="#f59e0b" strokeWidth={2} name="Signal" />
                          <Legend />
                        </ComposedChart>
                      </ResponsiveContainer>
                      <p className="text-xs text-gray-400 mt-2">
                        MACD above Signal: Bullish | Below: Bearish
                      </p>
                    </div>
                  ) : null;
                })()}

                {/* Bollinger Bands */}
                {(() => {
                  const bbData = calculateBollingerBands(currentData, 20, 2);
                  const priceData = currentData.slice(19).map((d, i) => ({
                    date: d.date,
                    price: d.close,
                    upper: bbData[i]?.upper || 0,
                    middle: bbData[i]?.middle || 0,
                    lower: bbData[i]?.lower || 0,
                  }));
                  return priceData.length > 0 ? (
                    <div>
                      <h3 className="text-lg font-semibold mb-2">Bollinger Bands (20, 2)</h3>
                      <ResponsiveContainer width="100%" height={250}>
                        <ComposedChart data={priceData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                          <XAxis dataKey="date" stroke="#9ca3af" tickFormatter={(val) => format(new Date(val), 'MMM dd')} />
                          <YAxis stroke="#9ca3af" />
                          <Tooltip
                            contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                            formatter={(value: number, name: string) => [`$${value.toFixed(2)}`, name]}
                          />
                          <Area type="monotone" dataKey="upper" stroke="#ef4444" fill="#ef4444" fillOpacity={0.1} name="Upper Band" />
                          <Line type="monotone" dataKey="middle" stroke="#6366f1" strokeWidth={2} name="SMA (20)" />
                          <Area type="monotone" dataKey="lower" stroke="#10b981" fill="#10b981" fillOpacity={0.1} name="Lower Band" />
                          <Line type="monotone" dataKey="price" stroke="#0ea5e9" strokeWidth={2} name="Price" />
                          <Legend />
                        </ComposedChart>
                      </ResponsiveContainer>
                      <p className="text-xs text-gray-400 mt-2">
                        Price near upper band: Overbought | Near lower: Oversold
                      </p>
                    </div>
                  ) : null;
                })()}

                {/* Moving Averages */}
                {(() => {
                  const sma20 = calculateSMA(currentData, 20);
                  const sma50 = currentData.length >= 50 ? calculateSMA(currentData, 50) : [];
                  const ema12 = calculateEMAIndicator(currentData, 12);
                  const priceData = currentData.slice(19).map((d, i) => ({
                    date: d.date,
                    price: d.close,
                    sma20: sma20[i]?.value || 0,
                    sma50: sma50[i]?.value || 0,
                    ema12: ema12[i]?.value || 0,
                  }));
                  return priceData.length > 0 ? (
                    <div>
                      <h3 className="text-lg font-semibold mb-2">Moving Averages</h3>
                      <ResponsiveContainer width="100%" height={250}>
                        <ComposedChart data={priceData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                          <XAxis dataKey="date" stroke="#9ca3af" tickFormatter={(val) => format(new Date(val), 'MMM dd')} />
                          <YAxis stroke="#9ca3af" />
                          <Tooltip
                            contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                            formatter={(value: number) => `$${value.toFixed(2)}`}
                          />
                          <Line type="monotone" dataKey="price" stroke="#0ea5e9" strokeWidth={2} name="Price" />
                          <Line type="monotone" dataKey="ema12" stroke="#f59e0b" strokeWidth={1.5} strokeDasharray="3 3" name="EMA (12)" />
                          <Line type="monotone" dataKey="sma20" stroke="#10b981" strokeWidth={1.5} name="SMA (20)" />
                          {sma50.length > 0 && (
                            <Line type="monotone" dataKey="sma50" stroke="#8b5cf6" strokeWidth={1.5} name="SMA (50)" />
                          )}
                          <Legend />
                        </ComposedChart>
                      </ResponsiveContainer>
                      <p className="text-xs text-gray-400 mt-2">
                        Price above MA: Uptrend | Below: Downtrend
                      </p>
                    </div>
                  ) : null;
                })()}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Analytics;
