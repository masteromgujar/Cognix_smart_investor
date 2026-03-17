import { useState, useEffect } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { useCurrency } from '../context/CurrencyContext';
import { PieChart as PieChartIcon, Layers, Building2, TrendingUp, DollarSign } from 'lucide-react';
import {
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';

const PortfolioAllocation = () => {
  const { portfolio } = usePortfolio();
  const { formatCurrency } = useCurrency();
  const [viewMode, setViewMode] = useState<'byStock' | 'bySector' | 'byMarketCap'>('byStock');

  const totalValue = portfolio.length > 0 ? portfolio.reduce((sum, stock) => sum + stock.totalValue, 0) : 0;

  // Stock allocation data
  const stockAllocationData = totalValue > 0 ? portfolio
    .map(stock => ({
      name: stock.symbol,
      value: stock.totalValue,
      percentage: (stock.totalValue / totalValue) * 100,
      fullName: stock.name,
    }))
    .sort((a, b) => b.value - a.value) : [];

  // Sector allocation (mock data - in production, fetch from API)
  const sectorAllocationData = totalValue > 0 ? portfolio.reduce((acc, stock) => {
    // Mock sector assignment
    const sectors = ['Technology', 'Healthcare', 'Finance', 'Consumer', 'Energy', 'Industrial'];
    const sector = sectors[Math.floor(Math.random() * sectors.length)];
    
    if (!acc[sector]) {
      acc[sector] = { name: sector, value: 0, stocks: [] };
    }
    acc[sector].value += stock.totalValue;
    acc[sector].stocks.push(stock.symbol);
    
    return acc;
  }, {} as { [key: string]: { name: string; value: number; stocks: string[] } }) : {};

  const sectorData = totalValue > 0 ? Object.values(sectorAllocationData)
    .map(sector => ({
      name: sector.name,
      value: sector.value,
      percentage: (sector.value / totalValue) * 100,
      stocks: sector.stocks.length,
    }))
    .sort((a, b) => b.value - a.value) : [];

  // Market cap allocation (mock data)
  const marketCapData = totalValue > 0 ? portfolio.map(stock => {
    const marketCap = stock.marketCap || stock.totalValue * 10; // Estimate if not available
    let category = 'Large Cap';
    if (marketCap < 2e9) category = 'Small Cap';
    else if (marketCap < 10e9) category = 'Mid Cap';
    
    return {
      symbol: stock.symbol,
      marketCap,
      category,
      value: stock.totalValue,
    };
  }) : [];

  const marketCapAllocation = totalValue > 0 ? marketCapData.reduce((acc, stock) => {
    if (!acc[stock.category]) {
      acc[stock.category] = { name: stock.category, value: 0, count: 0 };
    }
    acc[stock.category].value += stock.value;
    acc[stock.category].count += 1;
    return acc;
  }, {} as { [key: string]: { name: string; value: number; count: number } }) : {};

  const marketCapDataArray = totalValue > 0 ? Object.values(marketCapAllocation)
    .map(cat => ({
      name: cat.name,
      value: cat.value,
      percentage: (cat.value / totalValue) * 100,
      count: cat.count,
    }))
    .sort((a, b) => b.value - a.value) : [];

  const COLORS = [
    '#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#ef4444',
    '#06b6d4', '#84cc16', '#f97316', '#6366f1', '#14b8a6', '#a855f7',
  ];

  const currentData = viewMode === 'byStock' 
    ? (stockAllocationData || [])
    : viewMode === 'bySector' 
    ? (sectorData || [])
    : (marketCapDataArray || []);

  // Calculate concentration metrics
  const herfindahlIndex = totalValue > 0 && stockAllocationData.length > 0 ? stockAllocationData.reduce((sum, stock) => {
    const weight = stock.value / totalValue;
    return sum + (weight * weight);
  }, 0) : 0;

  const top5Concentration = stockAllocationData.length > 0 ? stockAllocationData
    .slice(0, 5)
    .reduce((sum, stock) => sum + stock.percentage, 0) : 0;

  const maxAllocation = stockAllocationData[0]?.percentage || 0;

  if (portfolio.length === 0) {
    return (
      <div className="text-center py-12">
        <PieChartIcon className="w-16 h-16 text-gray-400 mx-auto mb-4" />
        <p className="text-gray-400">No portfolio data available</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-primary-400 to-primary-600 bg-clip-text text-transparent">
          Portfolio Allocation
        </h1>
        <p className="text-gray-400">Visualize your portfolio allocation by stock, sector, and market cap</p>
      </div>

      {/* View Mode Selector */}
      <div className="glass p-4 mb-6 rounded-lg flex gap-2">
        <button
          onClick={() => setViewMode('byStock')}
          className={`px-4 py-2 rounded-lg transition-all flex items-center gap-2 ${
            viewMode === 'byStock'
              ? 'bg-primary-500/20 text-primary-300 border border-primary-500/30'
              : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10'
          }`}
        >
          <Layers className="w-4 h-4" />
          By Stock
        </button>
        <button
          onClick={() => setViewMode('bySector')}
          className={`px-4 py-2 rounded-lg transition-all flex items-center gap-2 ${
            viewMode === 'bySector'
              ? 'bg-primary-500/20 text-primary-300 border border-primary-500/30'
              : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10'
          }`}
        >
          <Building2 className="w-4 h-4" />
          By Sector
        </button>
        <button
          onClick={() => setViewMode('byMarketCap')}
          className={`px-4 py-2 rounded-lg transition-all flex items-center gap-2 ${
            viewMode === 'byMarketCap'
              ? 'bg-primary-500/20 text-primary-300 border border-primary-500/30'
              : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10'
          }`}
        >
          <TrendingUp className="w-4 h-4" />
          By Market Cap
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
        <div className="glass p-6 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Total Value</span>
            <DollarSign className="w-5 h-5 text-primary-400" />
          </div>
          <div className="text-3xl font-bold text-white">{formatCurrency(totalValue)}</div>
        </div>
        <div className="glass p-6 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Concentration (HHI)</span>
            <PieChartIcon className="w-5 h-5 text-primary-400" />
          </div>
          <div className="text-3xl font-bold text-white">{(herfindahlIndex * 100).toFixed(1)}</div>
          <div className="text-sm text-gray-400 mt-1">
            {herfindahlIndex > 0.25 ? 'High' : herfindahlIndex > 0.15 ? 'Medium' : 'Low'}
          </div>
        </div>
        <div className="glass p-6 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Top 5 Concentration</span>
            <TrendingUp className="w-5 h-5 text-primary-400" />
          </div>
          <div className="text-3xl font-bold text-white">{top5Concentration.toFixed(1)}%</div>
          <div className="text-sm text-gray-400 mt-1">Of portfolio</div>
        </div>
        <div className="glass p-6 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Largest Position</span>
            <Layers className="w-5 h-5 text-primary-400" />
          </div>
          <div className="text-3xl font-bold text-white">{maxAllocation.toFixed(1)}%</div>
          <div className="text-sm text-gray-400 mt-1">{stockAllocationData[0]?.name || 'N/A'}</div>
        </div>
      </div>

      {/* Pie Chart */}
      {currentData.length > 0 ? (
        <div className="glass p-6 mb-6 rounded-lg">
          <h2 className="text-2xl font-bold mb-4">
            {viewMode === 'byStock' ? 'Stock Allocation' : 
             viewMode === 'bySector' ? 'Sector Allocation' : 
             'Market Cap Allocation'}
          </h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ResponsiveContainer width="100%" height={400}>
              <RechartsPieChart>
                <Pie
                  data={currentData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percentage }) => `${name}: ${percentage.toFixed(1)}%`}
                  outerRadius={120}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {currentData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value: number) => formatCurrency(value)} />
                <Legend />
              </RechartsPieChart>
            </ResponsiveContainer>
            <div className="space-y-3">
              {currentData.map((item, index) => (
              <div key={item.name} className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                <div className="flex items-center gap-3">
                  <div
                    className="w-4 h-4 rounded"
                    style={{ backgroundColor: COLORS[index % COLORS.length] }}
                  />
                  <div>
                    <div className="font-semibold text-white">{item.name}</div>
                    {viewMode === 'bySector' && 'stocks' in item && (
                      <div className="text-xs text-gray-400">{item.stocks} stocks</div>
                    )}
                    {viewMode === 'byMarketCap' && 'count' in item && (
                      <div className="text-xs text-gray-400">{item.count} positions</div>
                    )}
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-semibold text-white">{item.percentage.toFixed(1)}%</div>
                  <div className="text-xs text-gray-400">{formatCurrency(item.value)}</div>
                </div>
              </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      {/* Bar Chart Comparison */}
      {currentData.length > 0 ? (
        <div className="glass p-6 mb-6 rounded-lg">
          <h2 className="text-2xl font-bold mb-4">Allocation Comparison</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={currentData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
            <XAxis dataKey="name" stroke="#9ca3af" />
            <YAxis stroke="#9ca3af" />
            <Tooltip
              contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
              formatter={(value: number) => formatCurrency(value)}
            />
            <Bar dataKey="value" fill="#3b82f6" />
          </BarChart>
        </ResponsiveContainer>
        </div>
      ) : null}

      {/* Detailed Stock List (when viewing by stock) */}
      {viewMode === 'byStock' && stockAllocationData.length > 0 && (
        <div className="glass rounded-lg overflow-hidden">
          <div className="p-6 border-b border-white/5">
            <h2 className="text-2xl font-bold">Detailed Allocation</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-white/5">
                <tr>
                  <th className="text-left py-3 px-4 text-gray-400 font-semibold">Rank</th>
                  <th className="text-left py-3 px-4 text-gray-400 font-semibold">Symbol</th>
                  <th className="text-left py-3 px-4 text-gray-400 font-semibold">Name</th>
                  <th className="text-right py-3 px-4 text-gray-400 font-semibold">Value</th>
                  <th className="text-right py-3 px-4 text-gray-400 font-semibold">Allocation</th>
                  <th className="text-right py-3 px-4 text-gray-400 font-semibold">Shares</th>
                </tr>
              </thead>
              <tbody>
                {stockAllocationData.map((stock, index) => (
                  <tr key={stock.name} className="border-t border-white/5 hover:bg-white/5">
                    <td className="py-4 px-4 text-gray-400">#{index + 1}</td>
                    <td className="py-4 px-4">
                      <div className="font-semibold text-white">{stock.name}</div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="text-gray-300">{stock.fullName}</div>
                    </td>
                    <td className="py-4 px-4 text-right text-white">
                      {formatCurrency(stock.value)}
                    </td>
                    <td className="py-4 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <div className="w-24 bg-white/5 rounded-full h-2">
                          <div
                            className="bg-gradient-to-r from-primary-500 to-primary-600 h-2 rounded-full"
                            style={{ width: `${stock.percentage}%` }}
                          />
                        </div>
                        <span className="text-white font-semibold w-16 text-right">
                          {stock.percentage.toFixed(2)}%
                        </span>
                      </div>
                    </td>
                    <td className="py-4 px-4 text-right text-gray-300">
                      {portfolio.find(s => s.symbol === stock.name)?.shares.toFixed(2) || 'N/A'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default PortfolioAllocation;

