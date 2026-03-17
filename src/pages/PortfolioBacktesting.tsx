import { useState, useEffect } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { useCurrency } from '../context/CurrencyContext';
import { History, TrendingUp, BarChart3, Calendar, DollarSign, Target } from 'lucide-react';
import { format, subMonths, subYears } from 'date-fns';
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

interface BacktestResult {
  period: string;
  startValue: number;
  endValue: number;
  totalReturn: number;
  totalReturnPercent: number;
  annualizedReturn: number;
  maxDrawdown: number;
  volatility: number;
  sharpeRatio: number;
  bestMonth: { month: string; return: number };
  worstMonth: { month: string; return: number };
  monthlyReturns: { month: string; return: number; value: number }[];
}

const PortfolioBacktesting = () => {
  const { portfolio } = usePortfolio();
  const { formatCurrency } = useCurrency();
  const [backtestPeriod, setBacktestPeriod] = useState<'3M' | '6M' | '1Y' | '2Y' | '3Y' | '5Y'>('1Y');
  const [results, setResults] = useState<BacktestResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [benchmarkReturn, setBenchmarkReturn] = useState(10); // S&P 500 average return

  useEffect(() => {
    const runBacktest = async () => {
      if (portfolio.length === 0) {
        setResults(null);
        return;
      }

      setLoading(true);
      try {
        // Calculate period dates
        const endDate = new Date();
        let startDate: Date;
        switch (backtestPeriod) {
          case '3M':
            startDate = subMonths(endDate, 3);
            break;
          case '6M':
            startDate = subMonths(endDate, 6);
            break;
          case '1Y':
            startDate = subYears(endDate, 1);
            break;
          case '2Y':
            startDate = subYears(endDate, 2);
            break;
          case '3Y':
            startDate = subYears(endDate, 3);
            break;
          case '5Y':
            startDate = subYears(endDate, 5);
            break;
          default:
            startDate = subYears(endDate, 1);
        }

        // Simulate portfolio performance
        // In production, this would use actual historical data
        const months = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24 * 30));
        const initialValue = portfolio.reduce((sum, stock) => {
          // Estimate initial value based on current price and shares
          const estimatedInitialPrice = stock.price * (0.8 + Math.random() * 0.4); // ±20% variation
          return sum + (stock.shares * estimatedInitialPrice);
        }, 0);

        // Generate monthly returns
        const monthlyReturns: { month: string; return: number; value: number }[] = [];
        let currentValue = initialValue;
        let maxValue = initialValue;
        let maxDrawdown = 0;

        for (let i = 0; i < months; i++) {
          const monthDate = new Date(startDate);
          monthDate.setMonth(monthDate.getMonth() + i);
          const monthStr = format(monthDate, 'MMM yyyy');

          // Simulate monthly return (-5% to +8% range, with slight positive bias)
          const monthlyReturn = -5 + Math.random() * 13;
          const monthlyReturnPercent = monthlyReturn / 100;
          currentValue = currentValue * (1 + monthlyReturnPercent);

          if (currentValue > maxValue) {
            maxValue = currentValue;
          }

          const drawdown = ((currentValue - maxValue) / maxValue) * 100;
          if (drawdown < maxDrawdown) {
            maxDrawdown = drawdown;
          }

          monthlyReturns.push({
            month: monthStr,
            return: monthlyReturn,
            value: currentValue,
          });
        }

        const finalValue = currentValue;
        const totalReturn = finalValue - initialValue;
        const totalReturnPercent = (totalReturn / initialValue) * 100;
        const years = months / 12;
        const annualizedReturn = years > 0 ? (Math.pow(finalValue / initialValue, 1 / years) - 1) * 100 : 0;

        // Calculate volatility (standard deviation of monthly returns)
        const avgReturn = monthlyReturns.reduce((sum, m) => sum + m.return, 0) / monthlyReturns.length;
        const variance = monthlyReturns.reduce((sum, m) => sum + Math.pow(m.return - avgReturn, 2), 0) / monthlyReturns.length;
        const volatility = Math.sqrt(variance);

        // Calculate Sharpe Ratio (simplified)
        const riskFreeRate = 2; // Assume 2% risk-free rate
        const sharpeRatio = volatility > 0 ? (annualizedReturn - riskFreeRate) / volatility : 0;

        // Find best and worst months
        const bestMonth = monthlyReturns.reduce((best, current) => 
          current.return > best.return ? current : best
        );
        const worstMonth = monthlyReturns.reduce((worst, current) => 
          current.return < worst.return ? current : worst
        );

        setResults({
          period: backtestPeriod,
          startValue: initialValue,
          endValue: finalValue,
          totalReturn,
          totalReturnPercent,
          annualizedReturn,
          maxDrawdown: Math.abs(maxDrawdown),
          volatility,
          sharpeRatio,
          bestMonth: { month: bestMonth.month, return: bestMonth.return },
          worstMonth: { month: worstMonth.month, return: worstMonth.return },
          monthlyReturns,
        });
      } catch (error) {
        console.error('Error running backtest:', error);
      } finally {
        setLoading(false);
      }
    };

    runBacktest();
  }, [portfolio, backtestPeriod]);

  if (portfolio.length === 0) {
    return (
      <div className="text-center py-12">
        <History className="w-16 h-16 text-gray-400 mx-auto mb-4" />
        <p className="text-gray-400">No portfolio data available for backtesting</p>
      </div>
    );
  }

  const benchmarkValue = results && results.monthlyReturns && results.monthlyReturns.length > 0 && results.startValue > 0
    ? results.startValue * Math.pow(1 + benchmarkReturn / 100, results.monthlyReturns.length / 12)
    : (results?.startValue || 0);
  const benchmarkReturnAmount = results && results.startValue > 0 ? (benchmarkValue - results.startValue) : 0;

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-primary-400 to-primary-600 bg-clip-text text-transparent">
          Portfolio Backtesting
        </h1>
        <p className="text-gray-400">Simulate historical portfolio performance</p>
      </div>

      {/* Period Selector */}
      <div className="glass p-6 mb-6 rounded-lg">
        <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
          <Calendar className="w-5 h-5 text-primary-400" />
          Backtest Period
        </h2>
        <div className="flex flex-wrap gap-2 mb-4">
          {(['3M', '6M', '1Y', '2Y', '3Y', '5Y'] as const).map((period) => (
            <button
              key={period}
              onClick={() => setBacktestPeriod(period)}
              className={`px-4 py-2 rounded-lg transition-all ${
                backtestPeriod === period
                  ? 'bg-primary-500/20 text-primary-300 border border-primary-500/30'
                  : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10'
              }`}
            >
              {period}
            </button>
          ))}
        </div>
        <div className="mt-4">
          <label className="block text-sm text-gray-400 mb-2">Benchmark Return (Annual %)</label>
          <input
            type="number"
            min="0"
            max="50"
            value={benchmarkReturn}
            onChange={(e) => setBenchmarkReturn(Number(e.target.value))}
            className="w-full max-w-xs px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-primary-500"
          />
          <p className="text-xs text-gray-500 mt-1">Compare against S&P 500 or other benchmark</p>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="text-gray-400">Running backtest simulation...</div>
        </div>
      ) : results ? (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
            <div className="glass p-6 card-hover">
              <div className="flex items-center justify-between mb-2">
                <span className="text-gray-400 text-sm">Total Return</span>
                <TrendingUp className="w-5 h-5 text-primary-400" />
              </div>
              <div className={`text-3xl font-bold ${results.totalReturn >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                {formatCurrency(results.totalReturn)}
              </div>
              <div className={`text-sm mt-1 ${results.totalReturnPercent >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                {results.totalReturnPercent >= 0 ? '+' : ''}{results.totalReturnPercent.toFixed(2)}%
              </div>
            </div>
            <div className="glass p-6 card-hover">
              <div className="flex items-center justify-between mb-2">
                <span className="text-gray-400 text-sm">Annualized Return</span>
                <BarChart3 className="w-5 h-5 text-primary-400" />
              </div>
              <div className={`text-3xl font-bold ${results.annualizedReturn >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                {results.annualizedReturn >= 0 ? '+' : ''}{results.annualizedReturn.toFixed(2)}%
              </div>
              <div className="text-sm text-gray-400 mt-1">Per year</div>
            </div>
            <div className="glass p-6 card-hover">
              <div className="flex items-center justify-between mb-2">
                <span className="text-gray-400 text-sm">Max Drawdown</span>
                <TrendingUp className="w-5 h-5 text-primary-400" />
              </div>
              <div className="text-3xl font-bold text-red-400">
                {results.maxDrawdown.toFixed(2)}%
              </div>
              <div className="text-sm text-gray-400 mt-1">Largest decline</div>
            </div>
            <div className="glass p-6 card-hover">
              <div className="flex items-center justify-between mb-2">
                <span className="text-gray-400 text-sm">Sharpe Ratio</span>
                <Target className="w-5 h-5 text-primary-400" />
              </div>
              <div className="text-3xl font-bold text-white">
                {results.sharpeRatio.toFixed(2)}
              </div>
              <div className="text-sm text-gray-400 mt-1">Risk-adjusted</div>
            </div>
          </div>

          {/* Performance Chart */}
          <div className="glass p-6 mb-6 rounded-lg">
            <h2 className="text-2xl font-bold mb-4">Portfolio Value Over Time</h2>
            <ResponsiveContainer width="100%" height={400}>
              <ComposedChart data={results.monthlyReturns || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="month" stroke="#9ca3af" angle={-45} textAnchor="end" height={80} />
                <YAxis stroke="#9ca3af" />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                  formatter={(value: number, name: string) => {
                    if (name === 'Portfolio Value') return formatCurrency(value);
                    return `${value.toFixed(2)}%`;
                  }}
                />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="value"
                  fill="#3b82f6"
                  fillOpacity={0.3}
                  stroke="#3b82f6"
                  name="Portfolio Value"
                />
                <Line
                  type="monotone"
                  dataKey="return"
                  stroke="#f59e0b"
                  strokeWidth={2}
                  name="Monthly Return %"
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          {/* Comparison with Benchmark */}
          <div className="glass p-6 mb-6 rounded-lg">
            <h2 className="text-2xl font-bold mb-4">Portfolio vs Benchmark</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div className="p-4 bg-white/5 rounded-lg">
                <div className="text-sm text-gray-400 mb-2">Portfolio Performance</div>
                <div className="text-2xl font-bold text-white mb-1">{formatCurrency(results?.endValue || 0)}</div>
                <div className={`text-sm ${(results?.totalReturnPercent || 0) >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                  {(results?.totalReturnPercent || 0) >= 0 ? '+' : ''}{(results?.totalReturnPercent || 0).toFixed(2)}%
                </div>
              </div>
              <div className="p-4 bg-white/5 rounded-lg">
                <div className="text-sm text-gray-400 mb-2">Benchmark Performance ({benchmarkReturn}% annual)</div>
                <div className="text-2xl font-bold text-white mb-1">{formatCurrency(benchmarkValue)}</div>
                <div className={`text-sm ${benchmarkReturnAmount >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                  {results && results.startValue > 0 
                    ? `${benchmarkReturnAmount >= 0 ? '+' : ''}${((benchmarkReturnAmount / results.startValue) * 100).toFixed(2)}%`
                    : '0%'}
                </div>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={[
                { name: 'Portfolio', value: results?.totalReturnPercent || 0 },
                { name: 'Benchmark', value: results && results.startValue > 0 ? (benchmarkReturnAmount / results.startValue) * 100 : 0 },
              ]}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="name" stroke="#9ca3af" />
                <YAxis stroke="#9ca3af" />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                  formatter={(value: number) => `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`}
                />
                <Bar dataKey="value" fill="#3b82f6" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Additional Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div className="glass p-6 rounded-lg">
              <h3 className="text-xl font-bold mb-4">Best & Worst Months</h3>
              <div className="space-y-4">
                <div className="p-4 bg-green-500/10 border border-green-500/30 rounded-lg">
                  <div className="text-sm text-gray-400 mb-1">Best Month</div>
                  <div className="text-lg font-semibold text-green-400">{results.bestMonth.month}</div>
                  <div className="text-2xl font-bold text-green-400">
                    {results.bestMonth.return >= 0 ? '+' : ''}{results.bestMonth.return.toFixed(2)}%
                  </div>
                </div>
                <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-lg">
                  <div className="text-sm text-gray-400 mb-1">Worst Month</div>
                  <div className="text-lg font-semibold text-red-400">{results.worstMonth.month}</div>
                  <div className="text-2xl font-bold text-red-400">
                    {results.worstMonth.return >= 0 ? '+' : ''}{results.worstMonth.return.toFixed(2)}%
                  </div>
                </div>
              </div>
            </div>
            <div className="glass p-6 rounded-lg">
              <h3 className="text-xl font-bold mb-4">Risk Metrics</h3>
              <div className="space-y-4">
                <div className="flex justify-between items-center p-3 bg-white/5 rounded-lg">
                  <span className="text-gray-400">Volatility</span>
                  <span className="text-white font-semibold">{results.volatility.toFixed(2)}%</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-white/5 rounded-lg">
                  <span className="text-gray-400">Sharpe Ratio</span>
                  <span className="text-white font-semibold">{results.sharpeRatio.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-white/5 rounded-lg">
                  <span className="text-gray-400">Max Drawdown</span>
                  <span className="text-red-400 font-semibold">{results.maxDrawdown.toFixed(2)}%</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-white/5 rounded-lg">
                  <span className="text-gray-400">Start Value</span>
                  <span className="text-white font-semibold">{formatCurrency(results.startValue)}</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-white/5 rounded-lg">
                  <span className="text-gray-400">End Value</span>
                  <span className="text-white font-semibold">{formatCurrency(results.endValue)}</span>
                </div>
              </div>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
};

export default PortfolioBacktesting;

