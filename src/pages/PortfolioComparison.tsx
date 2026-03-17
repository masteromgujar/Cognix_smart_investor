import { useState, useEffect } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { useCurrency } from '../context/CurrencyContext';
import { getTimeSeriesData } from '../services/api';
import { TrendingUp, BarChart3, Target, Award } from 'lucide-react';
import { format, subDays, subMonths, subYears } from 'date-fns';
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
  ComposedChart,
} from 'recharts';

interface Benchmark {
  symbol: string;
  name: string;
  data: { date: string; value: number; return: number }[];
  totalReturn: number;
  annualizedReturn: number;
  volatility: number;
  sharpeRatio: number;
}

const PortfolioComparison = () => {
  const { portfolio } = usePortfolio();
  const { formatCurrency } = useCurrency();
  const [benchmarks, setBenchmarks] = useState<Benchmark[]>([]);
  const [portfolioData, setPortfolioData] = useState<{ date: string; value: number; return: number }[]>([]);
  const [loading, setLoading] = useState(false);
  const [timeframe, setTimeframe] = useState<'1M' | '3M' | '6M' | '1Y' | '2Y' | '5Y'>('1Y');
  const [selectedBenchmarks, setSelectedBenchmarks] = useState<string[]>(['SPY', 'QQQ']);

  const benchmarksList = [
    { symbol: 'SPY', name: 'S&P 500' },
    { symbol: 'QQQ', name: 'NASDAQ 100' },
    { symbol: 'DIA', name: 'Dow Jones' },
    { symbol: 'IWM', name: 'Russell 2000' },
    { symbol: 'VTI', name: 'Total Stock Market' },
  ];

  useEffect(() => {
    const loadComparisonData = async () => {
      if (portfolio.length === 0) {
        setBenchmarks([]);
        setPortfolioData([]);
        return;
      }

      setLoading(true);
      try {
        const days = timeframe === '1M' ? 30 : timeframe === '3M' ? 90 : timeframe === '6M' ? 180 : timeframe === '1Y' ? 365 : timeframe === '2Y' ? 730 : 1825;

        // Load benchmark data
        const benchmarkPromises = benchmarksList
          .filter(b => selectedBenchmarks.includes(b.symbol))
          .map(async (benchmark) => {
            try {
              const timeSeries = await getTimeSeriesData(benchmark.symbol, days);
              if (timeSeries.length === 0) return null;

              const initialValue = timeSeries[0].close;
              const data = timeSeries.map((day, index) => {
                const returnValue = index > 0
                  ? ((day.close - timeSeries[index - 1].close) / timeSeries[index - 1].close) * 100
                  : 0;
                return {
                  date: day.date,
                  value: day.close,
                  return: returnValue,
                };
              });

              const finalValue = timeSeries[timeSeries.length - 1].close;
              const totalReturn = ((finalValue - initialValue) / initialValue) * 100;
              const years = days / 365;
              const annualizedReturn = years > 0 ? (Math.pow(finalValue / initialValue, 1 / years) - 1) * 100 : 0;

              // Calculate volatility
              const returns = data.filter(d => d.return !== 0).map(d => d.return);
              const avgReturn = returns.reduce((sum, r) => sum + r, 0) / returns.length;
              const variance = returns.reduce((sum, r) => sum + Math.pow(r - avgReturn, 2), 0) / returns.length;
              const volatility = Math.sqrt(variance);

              // Sharpe Ratio (simplified - assumes 2% risk-free rate)
              const riskFreeRate = 2;
              const sharpeRatio = volatility > 0 ? (annualizedReturn - riskFreeRate) / volatility : 0;

              return {
                symbol: benchmark.symbol,
                name: benchmark.name,
                data,
                totalReturn,
                annualizedReturn,
                volatility,
                sharpeRatio,
              };
            } catch (error) {
              console.error(`Error loading benchmark ${benchmark.symbol}:`, error);
              return null;
            }
          });

        const loadedBenchmarks = (await Promise.all(benchmarkPromises)).filter(Boolean) as Benchmark[];

        // Calculate portfolio performance
        const portfolioTimeSeries: { [date: string]: number } = {};
        const portfolioDates = new Set<string>();

        for (const stock of portfolio) {
          try {
            const timeSeries = await getTimeSeriesData(stock.symbol, days);
            timeSeries.forEach((day) => {
              portfolioDates.add(day.date);
              if (!portfolioTimeSeries[day.date]) {
                portfolioTimeSeries[day.date] = 0;
              }
              portfolioTimeSeries[day.date] += day.close * stock.shares;
            });
          } catch (error) {
            console.error(`Error loading data for ${stock.symbol}:`, error);
          }
        }

        const sortedDates = Array.from(portfolioDates).sort((a, b) => new Date(a).getTime() - new Date(b).getTime());
        const initialPortfolioValue = portfolioTimeSeries[sortedDates[0]] || portfolio.reduce((sum, s) => sum + s.totalValue, 0);

        const portfolioPerformance = sortedDates.map((date, index) => {
          const value = portfolioTimeSeries[date] || initialPortfolioValue;
          const returnValue = index > 0 && sortedDates[index - 1]
            ? ((value - (portfolioTimeSeries[sortedDates[index - 1]] || initialPortfolioValue)) / (portfolioTimeSeries[sortedDates[index - 1]] || initialPortfolioValue)) * 100
            : 0;
          return {
            date,
            value,
            return: returnValue,
          };
        });

        // Calculate portfolio metrics
        const finalPortfolioValue = portfolioPerformance[portfolioPerformance.length - 1]?.value || initialPortfolioValue;
        const portfolioTotalReturn = ((finalPortfolioValue - initialPortfolioValue) / initialPortfolioValue) * 100;
        const portfolioYears = days / 365;
        const portfolioAnnualizedReturn = portfolioYears > 0 ? (Math.pow(finalPortfolioValue / initialPortfolioValue, 1 / portfolioYears) - 1) * 100 : 0;

        const portfolioReturns = portfolioPerformance.filter(d => d.return !== 0).map(d => d.return);
        const portfolioAvgReturn = portfolioReturns.length > 0 ? portfolioReturns.reduce((sum, r) => sum + r, 0) / portfolioReturns.length : 0;
        const portfolioVariance = portfolioReturns.length > 0
          ? portfolioReturns.reduce((sum, r) => sum + Math.pow(r - portfolioAvgReturn, 2), 0) / portfolioReturns.length
          : 0;
        const portfolioVolatility = Math.sqrt(portfolioVariance);
        const portfolioSharpeRatio = portfolioVolatility > 0 ? (portfolioAnnualizedReturn - 2) / portfolioVolatility : 0;

        // Add portfolio as a benchmark for comparison
        const portfolioBenchmark: Benchmark = {
          symbol: 'PORTFOLIO',
          name: 'Your Portfolio',
          data: portfolioPerformance,
          totalReturn: portfolioTotalReturn,
          annualizedReturn: portfolioAnnualizedReturn,
          volatility: portfolioVolatility,
          sharpeRatio: portfolioSharpeRatio,
        };

        setBenchmarks([portfolioBenchmark, ...loadedBenchmarks]);
        setPortfolioData(portfolioPerformance);
      } catch (error) {
        console.error('Error loading comparison data:', error);
      } finally {
        setLoading(false);
      }
    };

    loadComparisonData();
  }, [portfolio, timeframe, selectedBenchmarks]);

  // Prepare chart data (normalize to start at 100)
  const chartData = (() => {
    if (benchmarks.length === 0) return [];

    const allDates = new Set<string>();
    benchmarks.forEach(b => b.data.forEach(d => allDates.add(d.date)));
    const sortedDates = Array.from(allDates).sort((a, b) => new Date(a).getTime() - new Date(b).getTime());

    return sortedDates.map((date) => {
      const entry: any = { date: format(new Date(date), 'MMM dd') };
      
      benchmarks.forEach((benchmark) => {
        const dayData = benchmark.data.find(d => d.date === date);
        if (dayData) {
          const firstValue = benchmark.data[0]?.value || 1;
          entry[benchmark.symbol] = (dayData.value / firstValue) * 100;
        }
      });

      return entry;
    });
  })();

  if (loading && benchmarks.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-400">Loading comparison data...</div>
      </div>
    );
  }

  if (portfolio.length === 0) {
    return (
      <div className="text-center py-12">
        <Target className="w-16 h-16 text-gray-400 mx-auto mb-4" />
        <p className="text-gray-400">No portfolio data available</p>
      </div>
    );
  }

  const portfolioBenchmark = benchmarks.find(b => b.symbol === 'PORTFOLIO');
  const bestPerformer = benchmarks.reduce((best, current) =>
    current.totalReturn > best.totalReturn ? current : best,
    benchmarks[0] || { symbol: '', name: '', totalReturn: -Infinity, data: [], annualizedReturn: 0, volatility: 0, sharpeRatio: 0 }
  );

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-primary-400 to-primary-600 bg-clip-text text-transparent">
          Portfolio vs Benchmarks
        </h1>
        <p className="text-gray-400">Compare your portfolio performance against market benchmarks</p>
      </div>

      {/* Timeframe Selector */}
      <div className="glass p-6 mb-6 rounded-lg">
        <h2 className="text-xl font-bold mb-4">Timeframe</h2>
        <div className="flex flex-wrap gap-2">
          {(['1M', '3M', '6M', '1Y', '2Y', '5Y'] as const).map((tf) => (
            <button
              key={tf}
              onClick={() => setTimeframe(tf)}
              className={`px-4 py-2 rounded-lg transition-all ${
                timeframe === tf
                  ? 'bg-primary-500/20 text-primary-300 border border-primary-500/30'
                  : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10'
              }`}
            >
              {tf}
            </button>
          ))}
        </div>
      </div>

      {/* Benchmark Selector */}
      <div className="glass p-6 mb-6 rounded-lg">
        <h2 className="text-xl font-bold mb-4">Select Benchmarks</h2>
        <div className="flex flex-wrap gap-2">
          {benchmarksList.map((benchmark) => (
            <button
              key={benchmark.symbol}
              onClick={() => {
                setSelectedBenchmarks(prev =>
                  prev.includes(benchmark.symbol)
                    ? prev.filter(s => s !== benchmark.symbol)
                    : [...prev, benchmark.symbol]
                );
              }}
              className={`px-4 py-2 rounded-lg transition-all ${
                selectedBenchmarks.includes(benchmark.symbol)
                  ? 'bg-primary-500/20 text-primary-300 border border-primary-500/30'
                  : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10'
              }`}
            >
              {benchmark.name} ({benchmark.symbol})
            </button>
          ))}
        </div>
      </div>

      {/* Performance Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
        <div className="glass p-6 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Portfolio Return</span>
            <TrendingUp className="w-5 h-5 text-primary-400" />
          </div>
          <div className={`text-3xl font-bold ${portfolioBenchmark && portfolioBenchmark.totalReturn >= 0 ? 'text-green-400' : 'text-red-400'}`}>
            {portfolioBenchmark ? `${portfolioBenchmark.totalReturn >= 0 ? '+' : ''}${portfolioBenchmark.totalReturn.toFixed(2)}%` : 'N/A'}
          </div>
          <div className="text-sm text-gray-400 mt-1">
            {portfolioBenchmark ? `${portfolioBenchmark.annualizedReturn >= 0 ? '+' : ''}${portfolioBenchmark.annualizedReturn.toFixed(2)}% annualized` : ''}
          </div>
        </div>
        <div className="glass p-6 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Best Performer</span>
            <Award className="w-5 h-5 text-primary-400" />
          </div>
          <div className="text-2xl font-bold text-white mb-1">{bestPerformer.name || 'N/A'}</div>
          <div className={`text-sm ${bestPerformer.totalReturn >= 0 ? 'text-green-400' : 'text-red-400'}`}>
            {bestPerformer.totalReturn !== -Infinity ? `${bestPerformer.totalReturn >= 0 ? '+' : ''}${bestPerformer.totalReturn.toFixed(2)}%` : 'N/A'}
          </div>
        </div>
        <div className="glass p-6 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Portfolio Sharpe</span>
            <BarChart3 className="w-5 h-5 text-primary-400" />
          </div>
          <div className="text-3xl font-bold text-white">
            {portfolioBenchmark ? portfolioBenchmark.sharpeRatio.toFixed(2) : 'N/A'}
          </div>
          <div className="text-sm text-gray-400 mt-1">Risk-adjusted</div>
        </div>
        <div className="glass p-6 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Portfolio Volatility</span>
            <Target className="w-5 h-5 text-primary-400" />
          </div>
          <div className="text-3xl font-bold text-white">
            {portfolioBenchmark ? portfolioBenchmark.volatility.toFixed(2) : 'N/A'}%
          </div>
          <div className="text-sm text-gray-400 mt-1">Standard deviation</div>
        </div>
      </div>

      {/* Performance Comparison Chart */}
      {chartData.length > 0 && (
        <div className="glass p-6 mb-6 rounded-lg">
          <h2 className="text-2xl font-bold mb-4">Performance Comparison (Normalized to 100)</h2>
          <ResponsiveContainer width="100%" height={400}>
            <ComposedChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis dataKey="date" stroke="#9ca3af" angle={-45} textAnchor="end" height={80} />
              <YAxis stroke="#9ca3af" />
              <Tooltip
                contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                formatter={(value: number) => `${value.toFixed(2)}%`}
              />
              <Legend />
              {benchmarks.map((benchmark, index) => {
                const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];
                return (
                  <Line
                    key={benchmark.symbol}
                    type="monotone"
                    dataKey={benchmark.symbol}
                    stroke={colors[index % colors.length]}
                    strokeWidth={benchmark.symbol === 'PORTFOLIO' ? 3 : 2}
                    name={benchmark.name}
                    dot={false}
                  />
                );
              })}
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Returns Comparison Chart */}
      {benchmarks.length > 0 && (
        <div className="glass p-6 mb-6 rounded-lg">
          <h2 className="text-2xl font-bold mb-4">Total Returns Comparison</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={benchmarks}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis dataKey="name" stroke="#9ca3af" />
              <YAxis stroke="#9ca3af" />
              <Tooltip
                contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                formatter={(value: number) => `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`}
              />
              <Bar dataKey="totalReturn" fill="#3b82f6" name="Total Return %" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Detailed Comparison Table */}
      <div className="glass rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-white/5">
              <tr>
                <th className="text-left py-3 px-4 text-gray-400 font-semibold">Benchmark</th>
                <th className="text-right py-3 px-4 text-gray-400 font-semibold">Total Return</th>
                <th className="text-right py-3 px-4 text-gray-400 font-semibold">Annualized Return</th>
                <th className="text-right py-3 px-4 text-gray-400 font-semibold">Volatility</th>
                <th className="text-right py-3 px-4 text-gray-400 font-semibold">Sharpe Ratio</th>
                <th className="text-right py-3 px-4 text-gray-400 font-semibold">vs Portfolio</th>
              </tr>
            </thead>
            <tbody>
              {benchmarks.map((benchmark) => {
                const vsPortfolio = portfolioBenchmark
                  ? benchmark.totalReturn - portfolioBenchmark.totalReturn
                  : 0;

                return (
                  <tr
                    key={benchmark.symbol}
                    className={`border-t border-white/5 hover:bg-white/5 ${
                      benchmark.symbol === 'PORTFOLIO' ? 'bg-primary-500/10' : ''
                    }`}
                  >
                    <td className="py-4 px-4">
                      <div className="font-semibold text-white">{benchmark.name}</div>
                      <div className="text-xs text-gray-400">{benchmark.symbol}</div>
                    </td>
                    <td className={`py-4 px-4 text-right font-semibold ${benchmark.totalReturn >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                      {benchmark.totalReturn >= 0 ? '+' : ''}{benchmark.totalReturn.toFixed(2)}%
                    </td>
                    <td className={`py-4 px-4 text-right font-semibold ${benchmark.annualizedReturn >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                      {benchmark.annualizedReturn >= 0 ? '+' : ''}{benchmark.annualizedReturn.toFixed(2)}%
                    </td>
                    <td className="py-4 px-4 text-right text-white">
                      {benchmark.volatility.toFixed(2)}%
                    </td>
                    <td className="py-4 px-4 text-right text-white">
                      {benchmark.sharpeRatio.toFixed(2)}
                    </td>
                    <td className={`py-4 px-4 text-right font-semibold ${vsPortfolio >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                      {benchmark.symbol !== 'PORTFOLIO' ? (
                        <>
                          {vsPortfolio >= 0 ? '+' : ''}{vsPortfolio.toFixed(2)}%
                          <div className="text-xs text-gray-400">
                            {vsPortfolio > 0 ? 'Outperforms' : vsPortfolio < 0 ? 'Underperforms' : 'Equal'}
                          </div>
                        </>
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default PortfolioComparison;

