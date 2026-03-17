import { useState, useEffect } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { useDividends } from '../context/DividendsContext';
import { useCurrency } from '../context/CurrencyContext';
import { getCompanyOverview } from '../services/api';
import { TrendingUp, Calendar, DollarSign, BarChart3 } from 'lucide-react';
import { format, addMonths, addYears } from 'date-fns';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

interface DividendProjection {
  symbol: string;
  name: string;
  shares: number;
  currentDividend: number;
  annualDividend: number;
  projectedAnnualIncome: number;
  dividendYield: number;
  growthRate: number;
  projectedNextYear: number;
  projectedNext5Years: number;
}

const DividendProjections = () => {
  const { portfolio } = usePortfolio();
  const { dividends } = useDividends();
  const { formatCurrency } = useCurrency();
  const [projections, setProjections] = useState<DividendProjection[]>([]);
  const [loading, setLoading] = useState(false);
  const [growthRate, setGrowthRate] = useState(5); // Default 5% growth rate

  useEffect(() => {
    const calculateProjections = async () => {
      if (portfolio.length === 0) {
        setProjections([]);
        return;
      }

      setLoading(true);
      try {
        const projectionData: DividendProjection[] = [];

        for (const stock of portfolio) {
          try {
            const overview = await getCompanyOverview(stock.symbol);
            const stockDividends = dividends.filter(d => d.symbol === stock.symbol);
            
            // Calculate average dividend per share
            const avgDividend = stockDividends.length > 0
              ? stockDividends.reduce((sum, d) => sum + d.amount, 0) / stockDividends.length
              : (overview?.DividendYield || 0) * stock.price / 100; // Estimate from yield

            const annualDividend = avgDividend * 4; // Quarterly assumption
            const projectedAnnualIncome = annualDividend * stock.shares;
            const dividendYield = stock.price > 0 ? (annualDividend / stock.price) * 100 : 0;

            // Project future dividends with growth rate
            const projectedNextYear = projectedAnnualIncome * (1 + growthRate / 100);
            const projectedNext5Years = projectedAnnualIncome * Math.pow(1 + growthRate / 100, 5);

            projectionData.push({
              symbol: stock.symbol,
              name: stock.name,
              shares: stock.shares,
              currentDividend: avgDividend,
              annualDividend,
              projectedAnnualIncome,
              dividendYield,
              growthRate,
              projectedNextYear,
              projectedNext5Years,
            });
          } catch (error) {
            console.error(`Error calculating projection for ${stock.symbol}:`, error);
          }
        }

        setProjections(projectionData);
      } catch (error) {
        console.error('Error calculating projections:', error);
      } finally {
        setLoading(false);
      }
    };

    calculateProjections();
  }, [portfolio, dividends, growthRate]);

  const totalCurrentIncome = projections.reduce((sum, p) => sum + p.projectedAnnualIncome, 0);
  const totalNextYear = projections.reduce((sum, p) => sum + p.projectedNextYear, 0);
  const totalNext5Years = projections.reduce((sum, p) => sum + p.projectedNext5Years, 0);

  // Generate projection chart data
  const projectionChartData = Array.from({ length: 6 }, (_, i) => {
    const year = i;
    const yearIncome = projections.reduce((sum, p) => {
      return sum + (p.projectedAnnualIncome * Math.pow(1 + growthRate / 100, year));
    }, 0);
    return {
      year: year === 0 ? 'Current' : `Year ${year}`,
      income: yearIncome,
    };
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-400">Calculating dividend projections...</div>
      </div>
    );
  }

  if (portfolio.length === 0) {
    return (
      <div className="text-center py-12">
        <DollarSign className="w-16 h-16 text-gray-400 mx-auto mb-4" />
        <p className="text-gray-400">No portfolio data available</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-primary-400 to-primary-600 bg-clip-text text-transparent">
          Dividend Projections
        </h1>
        <p className="text-gray-400">Forecast future dividend income based on historical data</p>
      </div>

      {/* Growth Rate Control */}
      <div className="glass p-6 mb-6 rounded-lg">
        <div className="flex items-center gap-4">
          <label className="text-sm text-gray-400">Annual Dividend Growth Rate:</label>
          <input
            type="number"
            min="0"
            max="20"
            step="0.5"
            value={growthRate}
            onChange={(e) => setGrowthRate(Number(e.target.value))}
            className="w-32 px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-primary-500"
          />
          <span className="text-gray-400">%</span>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <div className="glass p-6 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Current Annual Income</span>
            <DollarSign className="w-5 h-5 text-primary-400" />
          </div>
          <div className="text-3xl font-bold text-white">{formatCurrency(totalCurrentIncome)}</div>
        </div>
        <div className="glass p-6 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Next Year Projection</span>
            <TrendingUp className="w-5 h-5 text-primary-400" />
          </div>
          <div className="text-3xl font-bold text-green-400">{formatCurrency(totalNextYear)}</div>
          <div className="text-sm text-green-400 mt-1">
            +{formatCurrency(totalNextYear - totalCurrentIncome)}
          </div>
        </div>
        <div className="glass p-6 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">5-Year Projection</span>
            <BarChart3 className="w-5 h-5 text-primary-400" />
          </div>
          <div className="text-3xl font-bold text-green-400">{formatCurrency(totalNext5Years)}</div>
          <div className="text-sm text-green-400 mt-1">
            +{formatCurrency(totalNext5Years - totalCurrentIncome)}
          </div>
        </div>
      </div>

      {/* Projection Chart */}
      <div className="glass p-6 mb-6 rounded-lg">
        <h2 className="text-2xl font-bold mb-4">5-Year Income Projection</h2>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={projectionChartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
            <XAxis dataKey="year" stroke="#9ca3af" />
            <YAxis stroke="#9ca3af" />
            <Tooltip
              contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
              formatter={(value: number) => formatCurrency(value)}
            />
            <Legend />
            <Line type="monotone" dataKey="income" stroke="#10b981" strokeWidth={2} name="Annual Income" />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Stock-by-Stock Projections */}
      <div className="glass rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-white/5">
              <tr>
                <th className="text-left py-3 px-4 text-gray-400 font-semibold">Symbol</th>
                <th className="text-right py-3 px-4 text-gray-400 font-semibold">Shares</th>
                <th className="text-right py-3 px-4 text-gray-400 font-semibold">Dividend/Share</th>
                <th className="text-right py-3 px-4 text-gray-400 font-semibold">Annual Income</th>
                <th className="text-right py-3 px-4 text-gray-400 font-semibold">Yield</th>
                <th className="text-right py-3 px-4 text-gray-400 font-semibold">Next Year</th>
                <th className="text-right py-3 px-4 text-gray-400 font-semibold">5-Year</th>
              </tr>
            </thead>
            <tbody>
              {projections.map((proj) => (
                <tr key={proj.symbol} className="border-t border-white/5 hover:bg-white/5">
                  <td className="py-4 px-4">
                    <div>
                      <div className="font-semibold text-white">{proj.symbol}</div>
                      <div className="text-xs text-gray-400">{proj.name}</div>
                    </div>
                  </td>
                  <td className="py-4 px-4 text-right text-white">
                    {proj.shares.toFixed(2)}
                  </td>
                  <td className="py-4 px-4 text-right text-white">
                    {formatCurrency(proj.currentDividend)}
                  </td>
                  <td className="py-4 px-4 text-right text-white">
                    {formatCurrency(proj.projectedAnnualIncome)}
                  </td>
                  <td className="py-4 px-4 text-right text-green-400">
                    {proj.dividendYield.toFixed(2)}%
                  </td>
                  <td className="py-4 px-4 text-right text-green-400">
                    {formatCurrency(proj.projectedNextYear)}
                  </td>
                  <td className="py-4 px-4 text-right text-green-400">
                    {formatCurrency(proj.projectedNext5Years)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default DividendProjections;

