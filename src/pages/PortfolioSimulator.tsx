import { useState, useEffect } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { useCurrency } from '../context/CurrencyContext';
import { getStockQuote, getCompanyOverview } from '../services/api';
import { Play, RotateCcw, TrendingUp, DollarSign, BarChart3, AlertCircle } from 'lucide-react';
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

interface SimulatedStock {
  symbol: string;
  name: string;
  currentShares: number;
  simulatedShares: number;
  currentPrice: number;
  simulatedPrice: number;
  currentValue: number;
  simulatedValue: number;
  change: number;
  changePercent: number;
}

const PortfolioSimulator = () => {
  const { portfolio } = usePortfolio();
  const { formatCurrency } = useCurrency();
  const [simulatedPortfolio, setSimulatedPortfolio] = useState<SimulatedStock[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedStock, setSelectedStock] = useState<string>('');
  const [priceChange, setPriceChange] = useState<string>('');
  const [shareChange, setShareChange] = useState<string>('');
  const [newStockSymbol, setNewStockSymbol] = useState<string>('');
  const [newStockShares, setNewStockShares] = useState<string>('');

  useEffect(() => {
    // Initialize simulated portfolio with current portfolio
    const initial = portfolio.map(stock => ({
      symbol: stock.symbol,
      name: stock.name,
      currentShares: stock.shares,
      simulatedShares: stock.shares,
      currentPrice: stock.price,
      simulatedPrice: stock.price,
      currentValue: stock.totalValue,
      simulatedValue: stock.totalValue,
      change: 0,
      changePercent: 0,
    }));
    setSimulatedPortfolio(initial);
  }, [portfolio]);

  const handlePriceChange = (symbol: string, changePercent: number) => {
    setSimulatedPortfolio(prev => prev.map(stock => {
      if (stock.symbol === symbol) {
        const newPrice = stock.currentPrice * (1 + changePercent / 100);
        const newValue = newPrice * stock.simulatedShares;
        return {
          ...stock,
          simulatedPrice: newPrice,
          simulatedValue: newValue,
          change: newValue - stock.currentValue,
          changePercent: ((newValue - stock.currentValue) / stock.currentValue) * 100,
        };
      }
      return stock;
    }));
  };

  const handleShareChange = (symbol: string, newShares: number) => {
    setSimulatedPortfolio(prev => prev.map(stock => {
      if (stock.symbol === symbol) {
        const newValue = stock.simulatedPrice * newShares;
        return {
          ...stock,
          simulatedShares: newShares,
          simulatedValue: newValue,
          change: newValue - stock.currentValue,
          changePercent: ((newValue - stock.currentValue) / stock.currentValue) * 100,
        };
      }
      return stock;
    }));
  };

  const handleAddStock = async () => {
    if (!newStockSymbol || !newStockShares) {
      alert('Please enter symbol and shares');
      return;
    }

    const shares = parseFloat(newStockShares);
    if (isNaN(shares) || shares <= 0) {
      alert('Please enter valid shares');
      return;
    }

    setLoading(true);
    try {
      const quote = await getStockQuote(newStockSymbol.toUpperCase());
      if (!quote) {
        alert('Stock not found. Please check the symbol.');
        setLoading(false);
        return;
      }

      const overview = await getCompanyOverview(newStockSymbol.toUpperCase());

      const newStock: SimulatedStock = {
        symbol: newStockSymbol.toUpperCase(),
        name: overview?.Name || newStockSymbol.toUpperCase(),
        currentShares: 0,
        simulatedShares: shares,
        currentPrice: quote.price,
        simulatedPrice: quote.price,
        currentValue: 0,
        simulatedValue: quote.price * shares,
        change: quote.price * shares,
        changePercent: 100,
      };

      setSimulatedPortfolio(prev => [...prev, newStock]);
      setNewStockSymbol('');
      setNewStockShares('');
    } catch (error) {
      alert('Error fetching stock data. Please check the symbol.');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveStock = (symbol: string) => {
    setSimulatedPortfolio(prev => prev.filter(s => s.symbol !== symbol));
  };

  const handleReset = () => {
    const reset = portfolio.map(stock => ({
      symbol: stock.symbol,
      name: stock.name,
      currentShares: stock.shares,
      simulatedShares: stock.shares,
      currentPrice: stock.price,
      simulatedPrice: stock.price,
      currentValue: stock.totalValue,
      simulatedValue: stock.totalValue,
      change: 0,
      changePercent: 0,
    }));
    setSimulatedPortfolio(reset);
  };

  const currentTotalValue = portfolio.reduce((sum, stock) => sum + stock.totalValue, 0);
  const simulatedTotalValue = simulatedPortfolio.reduce((sum, stock) => sum + stock.simulatedValue, 0);
  const totalChange = simulatedTotalValue - currentTotalValue;
  const totalChangePercent = currentTotalValue > 0 ? (totalChange / currentTotalValue) * 100 : 0;

  const COLORS = ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#ef4444'];

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-primary-400 to-primary-600 bg-clip-text text-transparent">
            Portfolio Simulator
          </h1>
          <p className="text-gray-400">Simulate "what-if" scenarios for your portfolio</p>
        </div>
        <button
          onClick={handleReset}
          className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 text-white rounded-lg transition-all"
        >
          <RotateCcw className="w-5 h-5" />
          Reset
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <div className="glass p-6 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Current Value</span>
            <DollarSign className="w-5 h-5 text-primary-400" />
          </div>
          <div className="text-3xl font-bold text-white">{formatCurrency(currentTotalValue)}</div>
        </div>
        <div className="glass p-6 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Simulated Value</span>
            <BarChart3 className="w-5 h-5 text-primary-400" />
          </div>
          <div className="text-3xl font-bold text-white">{formatCurrency(simulatedTotalValue)}</div>
        </div>
        <div className="glass p-6 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Change</span>
            <TrendingUp className="w-5 h-5 text-primary-400" />
          </div>
          <div className={`text-3xl font-bold ${totalChange >= 0 ? 'text-green-400' : 'text-red-400'}`}>
            {formatCurrency(totalChange)}
          </div>
          <div className={`text-sm mt-1 ${totalChangePercent >= 0 ? 'text-green-400' : 'text-red-400'}`}>
            {totalChangePercent >= 0 ? '+' : ''}{totalChangePercent.toFixed(2)}%
          </div>
        </div>
      </div>

      {/* Add New Stock */}
      <div className="glass p-6 mb-6 rounded-lg">
        <h2 className="text-xl font-bold mb-4">Add Stock to Simulation</h2>
        <div className="flex gap-4">
          <input
            type="text"
            placeholder="Stock Symbol (e.g., AAPL)"
            value={newStockSymbol}
            onChange={(e) => setNewStockSymbol(e.target.value.toUpperCase())}
            className="flex-1 px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-primary-500"
          />
          <input
            type="number"
            placeholder="Shares"
            value={newStockShares}
            onChange={(e) => setNewStockShares(e.target.value)}
            className="w-32 px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-primary-500"
          />
          <button
            onClick={handleAddStock}
            disabled={loading}
            className="flex items-center gap-2 px-6 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition-all disabled:opacity-50"
          >
            <Play className="w-5 h-5" />
            Add
          </button>
        </div>
      </div>

      {/* Simulated Portfolio */}
      <div className="glass rounded-lg overflow-hidden mb-6">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-white/5">
              <tr>
                <th className="text-left py-3 px-4 text-gray-400 font-semibold">Symbol</th>
                <th className="text-right py-3 px-4 text-gray-400 font-semibold">Current Price</th>
                <th className="text-right py-3 px-4 text-gray-400 font-semibold">Simulated Price</th>
                <th className="text-right py-3 px-4 text-gray-400 font-semibold">Shares</th>
                <th className="text-right py-3 px-4 text-gray-400 font-semibold">Current Value</th>
                <th className="text-right py-3 px-4 text-gray-400 font-semibold">Simulated Value</th>
                <th className="text-right py-3 px-4 text-gray-400 font-semibold">Change</th>
                <th className="text-center py-3 px-4 text-gray-400 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {simulatedPortfolio.map((stock) => (
                <tr key={stock.symbol} className="border-t border-white/5 hover:bg-white/5">
                  <td className="py-4 px-4">
                    <div>
                      <div className="font-semibold text-white">{stock.symbol}</div>
                      <div className="text-xs text-gray-400">{stock.name}</div>
                    </div>
                  </td>
                  <td className="py-4 px-4 text-right text-white">
                    {formatCurrency(stock.currentPrice)}
                  </td>
                  <td className="py-4 px-4 text-right">
                    <input
                      type="number"
                      value={stock.simulatedPrice.toFixed(2)}
                      onChange={(e) => {
                        const newPrice = parseFloat(e.target.value);
                        if (!isNaN(newPrice) && newPrice > 0) {
                          handlePriceChange(stock.symbol, ((newPrice - stock.currentPrice) / stock.currentPrice) * 100);
                        }
                      }}
                      className="w-24 px-2 py-1 bg-white/5 border border-white/10 rounded text-white text-right focus:outline-none focus:border-primary-500"
                    />
                  </td>
                  <td className="py-4 px-4 text-right">
                    <input
                      type="number"
                      value={stock.simulatedShares.toFixed(2)}
                      onChange={(e) => {
                        const newShares = parseFloat(e.target.value);
                        if (!isNaN(newShares) && newShares >= 0) {
                          handleShareChange(stock.symbol, newShares);
                        }
                      }}
                      className="w-24 px-2 py-1 bg-white/5 border border-white/10 rounded text-white text-right focus:outline-none focus:border-primary-500"
                    />
                  </td>
                  <td className="py-4 px-4 text-right text-gray-300">
                    {formatCurrency(stock.currentValue)}
                  </td>
                  <td className="py-4 px-4 text-right text-white">
                    {formatCurrency(stock.simulatedValue)}
                  </td>
                  <td className={`py-4 px-4 text-right font-semibold ${stock.change >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {formatCurrency(stock.change)}
                    <div className="text-xs">
                      {stock.changePercent >= 0 ? '+' : ''}{stock.changePercent.toFixed(2)}%
                    </div>
                  </td>
                  <td className="py-4 px-4 text-center">
                    <div className="flex gap-2 justify-center">
                      <button
                        onClick={() => handlePriceChange(stock.symbol, 10)}
                        className="px-2 py-1 bg-green-500/20 hover:bg-green-500/30 text-green-300 rounded text-xs"
                        title="+10%"
                      >
                        +10%
                      </button>
                      <button
                        onClick={() => handlePriceChange(stock.symbol, -10)}
                        className="px-2 py-1 bg-red-500/20 hover:bg-red-500/30 text-red-300 rounded text-xs"
                        title="-10%"
                      >
                        -10%
                      </button>
                      {stock.currentShares === 0 && (
                        <button
                          onClick={() => handleRemoveStock(stock.symbol)}
                          className="px-2 py-1 bg-red-500/20 hover:bg-red-500/30 text-red-300 rounded text-xs"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Comparison Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass p-6 rounded-lg">
          <h2 className="text-xl font-bold mb-4">Value Comparison</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={[
              { name: 'Current', value: currentTotalValue },
              { name: 'Simulated', value: simulatedTotalValue },
            ]}>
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

        <div className="glass p-6 rounded-lg">
          <h2 className="text-xl font-bold mb-4">Allocation Comparison</h2>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={simulatedPortfolio.map(stock => ({
                  name: stock.symbol,
                  value: stock.simulatedValue,
                }))}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
              >
                {simulatedPortfolio.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(value: number) => formatCurrency(value)} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default PortfolioSimulator;

