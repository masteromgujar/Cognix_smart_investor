import { useState, useEffect } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { useCurrency } from '../context/CurrencyContext';
import { getCompanyOverview, getTimeSeriesData } from '../services/api';
import { Building2, TrendingUp, TrendingDown, BarChart3 } from 'lucide-react';
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

interface SectorData {
  sector: string;
  value: number;
  percentage: number;
  stocks: string[];
  totalReturn: number;
  totalReturnPercent: number;
  avgReturn: number;
}

const SectorAnalysis = () => {
  const { portfolio } = usePortfolio();
  const { formatCurrency } = useCurrency();
  const [sectorData, setSectorData] = useState<SectorData[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const analyzeSectors = async () => {
      if (portfolio.length === 0) {
        setSectorData([]);
        return;
      }

      setLoading(true);
      try {
        const sectorMap: { [sector: string]: { value: number; stocks: string[]; returns: number[] } } = {};

        // Fetch sector information and calculate returns
        for (const stock of portfolio) {
          try {
            const overview = await getCompanyOverview(stock.symbol);
            const sector = overview?.Sector || 'Unknown';
            const industry = overview?.Industry || 'Unknown';

            if (!sectorMap[sector]) {
              sectorMap[sector] = { value: 0, stocks: [], returns: [] };
            }

            sectorMap[sector].value += stock.totalValue;
            sectorMap[sector].stocks.push(stock.symbol);

            // Calculate return for this stock
            const returnPercent = stock.profitLossPercent;
            sectorMap[sector].returns.push(returnPercent);
          } catch (error) {
            console.error(`Error fetching data for ${stock.symbol}:`, error);
            // Use default sector if API fails
            const defaultSector = 'Unknown';
            if (!sectorMap[defaultSector]) {
              sectorMap[defaultSector] = { value: 0, stocks: [], returns: [] };
            }
            sectorMap[defaultSector].value += stock.totalValue;
            sectorMap[defaultSector].stocks.push(stock.symbol);
            sectorMap[defaultSector].returns.push(stock.profitLossPercent);
          }
        }

        const totalValue = portfolio.reduce((sum, s) => sum + s.totalValue, 0);

        // Convert to array and calculate metrics
        const sectors: SectorData[] = Object.entries(sectorMap).map(([sector, data]) => {
          const totalReturn = data.returns.reduce((sum, r) => sum + (r * data.value / totalValue), 0);
          const avgReturn = data.returns.length > 0
            ? data.returns.reduce((sum, r) => sum + r, 0) / data.returns.length
            : 0;

          return {
            sector,
            value: data.value,
            percentage: totalValue > 0 ? (data.value / totalValue) * 100 : 0,
            stocks: data.stocks,
            totalReturn,
            totalReturnPercent: avgReturn,
            avgReturn,
          };
        });

        sectors.sort((a, b) => b.value - a.value);
        setSectorData(sectors);
      } catch (error) {
        console.error('Error analyzing sectors:', error);
      } finally {
        setLoading(false);
      }
    };

    analyzeSectors();
  }, [portfolio]);

  const COLORS = ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#ef4444', '#06b6d4', '#84cc16'];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-400">Analyzing sector performance...</div>
      </div>
    );
  }

  if (portfolio.length === 0) {
    return (
      <div className="text-center py-12">
        <Building2 className="w-16 h-16 text-gray-400 mx-auto mb-4" />
        <p className="text-gray-400">No portfolio data available</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-primary-400 to-primary-600 bg-clip-text text-transparent">
          Sector Performance Analysis
        </h1>
        <p className="text-gray-400">Analyze your portfolio by sector allocation and performance</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <div className="glass p-6 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Total Sectors</span>
            <Building2 className="w-5 h-5 text-primary-400" />
          </div>
          <div className="text-3xl font-bold text-white">{sectorData.length}</div>
        </div>
        <div className="glass p-6 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Largest Sector</span>
            <BarChart3 className="w-5 h-5 text-primary-400" />
          </div>
          <div className="text-3xl font-bold text-white">
            {sectorData[0]?.sector || 'N/A'}
          </div>
          <div className="text-sm text-gray-400 mt-1">
            {sectorData[0]?.percentage.toFixed(1)}% of portfolio
          </div>
        </div>
        <div className="glass p-6 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Best Performing</span>
            <TrendingUp className="w-5 h-5 text-primary-400" />
          </div>
          {(() => {
            const best = sectorData.reduce((best, current) =>
              current.avgReturn > best.avgReturn ? current : best,
              sectorData[0] || { sector: 'N/A', avgReturn: 0 }
            );
            return (
              <>
                <div className="text-3xl font-bold text-green-400">{best.sector}</div>
                <div className="text-sm text-green-400 mt-1">
                  {best.avgReturn >= 0 ? '+' : ''}{best.avgReturn.toFixed(2)}%
                </div>
              </>
            );
          })()}
        </div>
      </div>

      {/* Sector Allocation Chart */}
      <div className="glass p-6 mb-6 rounded-lg">
        <h2 className="text-2xl font-bold mb-4">Sector Allocation</h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ResponsiveContainer width="100%" height={400}>
            <PieChart>
              <Pie
                data={sectorData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ sector, percentage }) => `${sector}: ${percentage.toFixed(1)}%`}
                outerRadius={120}
                fill="#8884d8"
                dataKey="value"
              >
                {sectorData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(value: number) => formatCurrency(value)} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
          <div className="space-y-3">
            {sectorData.map((sector, index) => (
              <div key={sector.sector} className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                <div className="flex items-center gap-3">
                  <div
                    className="w-4 h-4 rounded"
                    style={{ backgroundColor: COLORS[index % COLORS.length] }}
                  />
                  <div>
                    <div className="font-semibold text-white">{sector.sector}</div>
                    <div className="text-xs text-gray-400">{sector.stocks.length} stocks</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-semibold text-white">{sector.percentage.toFixed(1)}%</div>
                  <div className="text-xs text-gray-400">{formatCurrency(sector.value)}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Sector Performance Chart */}
      <div className="glass p-6 mb-6 rounded-lg">
        <h2 className="text-2xl font-bold mb-4">Sector Performance</h2>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={sectorData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
            <XAxis dataKey="sector" stroke="#9ca3af" angle={-45} textAnchor="end" height={100} />
            <YAxis stroke="#9ca3af" />
            <Tooltip
              contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
              formatter={(value: number) => `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`}
            />
            <Legend />
            <Bar dataKey="avgReturn" fill="#3b82f6" name="Average Return %" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Detailed Sector Table */}
      <div className="glass rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-white/5">
              <tr>
                <th className="text-left py-3 px-4 text-gray-400 font-semibold">Sector</th>
                <th className="text-right py-3 px-4 text-gray-400 font-semibold">Value</th>
                <th className="text-right py-3 px-4 text-gray-400 font-semibold">Allocation</th>
                <th className="text-right py-3 px-4 text-gray-400 font-semibold">Stocks</th>
                <th className="text-right py-3 px-4 text-gray-400 font-semibold">Avg Return</th>
                <th className="text-right py-3 px-4 text-gray-400 font-semibold">Total Return</th>
              </tr>
            </thead>
            <tbody>
              {sectorData.map((sector) => (
                <tr key={sector.sector} className="border-t border-white/5 hover:bg-white/5">
                  <td className="py-4 px-4">
                    <div className="font-semibold text-white">{sector.sector}</div>
                  </td>
                  <td className="py-4 px-4 text-right text-white">
                    {formatCurrency(sector.value)}
                  </td>
                  <td className="py-4 px-4 text-right text-white">
                    {sector.percentage.toFixed(2)}%
                  </td>
                  <td className="py-4 px-4 text-right text-gray-300">
                    {sector.stocks.join(', ')}
                  </td>
                  <td className={`py-4 px-4 text-right font-semibold ${sector.avgReturn >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {sector.avgReturn >= 0 ? '+' : ''}{sector.avgReturn.toFixed(2)}%
                  </td>
                  <td className={`py-4 px-4 text-right font-semibold ${sector.totalReturn >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {formatCurrency(sector.totalReturn)}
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

export default SectorAnalysis;

