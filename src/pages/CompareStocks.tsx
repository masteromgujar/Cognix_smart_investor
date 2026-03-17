import { useState, useEffect } from 'react';
import { searchStocks, getStockQuote, getCompanyOverview } from '../services/api';
import { Stock } from '../types';
import { useCurrency } from '../context/CurrencyContext';
import { useTheme } from '../context/ThemeContext';
import { Search, Plus, X, TrendingUp, TrendingDown, DollarSign, BarChart3, Building2, Target } from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
} from 'recharts';

const CompareStocks = () => {
  const { formatCurrency } = useCurrency();
  const { theme } = useTheme();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Stock[]>([]);
  const [selectedStocks, setSelectedStocks] = useState<Stock[]>([]);
  const [stockData, setStockData] = useState<{ [symbol: string]: any }>({});
  const [loading, setLoading] = useState(false);
  const [loadingQuotes, setLoadingQuotes] = useState(false);

  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      if (searchQuery.trim().length >= 2) {
        handleSearch();
      } else {
        setSearchResults([]);
      }
    }, 300);

    return () => clearTimeout(debounceTimer);
  }, [searchQuery]);

  const handleSearch = async () => {
    try {
      const results = await searchStocks(searchQuery);
      setSearchResults(results.slice(0, 10));
    } catch (error) {
      console.error('Search error:', error);
    }
  };

  const handleAddStock = (stock: Stock) => {
    if (selectedStocks.length >= 5) {
      alert('You can compare up to 5 stocks at a time');
      return;
    }
    if (!selectedStocks.find(s => s.symbol === stock.symbol)) {
      setSelectedStocks([...selectedStocks, stock]);
      setSearchQuery('');
      setSearchResults([]);
    }
  };

  const handleRemoveStock = (symbol: string) => {
    setSelectedStocks(selectedStocks.filter(s => s.symbol !== symbol));
    const newData = { ...stockData };
    delete newData[symbol];
    setStockData(newData);
  };

  const fetchStockData = async () => {
    if (selectedStocks.length === 0) return;

    setLoadingQuotes(true);
    try {
      const quotes = await Promise.all(
        selectedStocks.map(stock => getStockQuote(stock.symbol))
      );

      const overviews = await Promise.all(
        selectedStocks.map(async stock => {
          try {
            return await getCompanyOverview(stock.symbol);
          } catch {
            return null;
          }
        })
      );

      const newData: { [symbol: string]: any } = {};
      selectedStocks.forEach((stock, idx) => {
        const quote = quotes[idx];
        const overview = overviews[idx];
        if (quote) {
          newData[stock.symbol] = {
            ...quote,
            overview: overview || {},
          };
        }
      });

      setStockData(newData);
    } catch (error) {
      console.error('Error fetching stock data:', error);
    } finally {
      setLoadingQuotes(false);
    }
  };

  useEffect(() => {
    if (selectedStocks.length > 0) {
      fetchStockData();
    }
  }, [selectedStocks.length]);

  const comparisonData = selectedStocks.map(stock => {
    const data = stockData[stock.symbol];
    return {
      symbol: stock.symbol,
      price: data?.price || 0,
      change: data?.change || 0,
      changePercent: data?.changePercent || 0,
      volume: data?.volume || 0,
      marketCap: data?.overview?.MarketCapitalization
        ? parseFloat(data.overview.MarketCapitalization)
        : 0,
      peRatio: data?.overview?.PERatio ? parseFloat(data.overview.PERatio) : 0,
      dividendYield: data?.overview?.DividendYield ? parseFloat(data.overview.DividendYield) : 0,
      eps: data?.overview?.EPS ? parseFloat(data.overview.EPS) : 0,
    };
  });

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-primary-400 to-primary-600 bg-clip-text text-transparent">
          Compare Stocks
        </h1>
        <p className="text-gray-400">Compare up to 5 stocks side by side</p>
      </div>

      {/* Search and Add Stocks */}
      <div className="glass p-6 mb-6 rounded-lg relative z-10">
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 z-10" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search for stocks to compare..."
            className="w-full pl-10 pr-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-primary-500 relative z-10"
          />
          {searchResults.length > 0 && (
            <div className={`absolute z-[9999] w-full mt-2 border shadow-2xl rounded-lg max-h-60 overflow-y-auto ${
              theme === 'dark' 
                ? 'bg-slate-800 border-slate-700' 
                : 'bg-white border-gray-300'
            }`}>
              {searchResults.map((stock) => (
                <button
                  key={stock.symbol}
                  onClick={() => handleAddStock(stock)}
                  disabled={selectedStocks.length >= 5 || !!selectedStocks.find(s => s.symbol === stock.symbol)}
                  className={`w-full text-left px-4 py-3 transition-all flex items-center justify-between disabled:opacity-50 disabled:cursor-not-allowed border-b last:border-b-0 ${
                    theme === 'dark'
                      ? 'hover:bg-slate-700 border-slate-700/50 text-white'
                      : 'hover:bg-gray-100 border-gray-200 text-gray-900'
                  }`}
                >
                  <div>
                    <div className={`font-semibold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{stock.symbol}</div>
                    <div className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>{stock.name}</div>
                  </div>
                  {selectedStocks.find(s => s.symbol === stock.symbol) ? (
                    <span className="text-xs text-green-400">Added</span>
                  ) : (
                    <Plus className="w-4 h-4 text-primary-400" />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Selected Stocks */}
        {selectedStocks.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {selectedStocks.map((stock) => (
              <div
                key={stock.symbol}
                className="flex items-center gap-2 px-3 py-2 bg-primary-500/20 border border-primary-500/30 rounded-lg"
              >
                <span className="font-semibold text-primary-300">{stock.symbol}</span>
                <button
                  onClick={() => handleRemoveStock(stock.symbol)}
                  className="text-primary-400 hover:text-primary-300"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {selectedStocks.length === 0 ? (
        <div className="glass p-12 text-center rounded-lg relative z-0">
          <BarChart3 className="w-16 h-16 text-gray-500 mx-auto mb-4" />
          <p className="text-gray-400 text-lg">Add stocks to start comparing</p>
        </div>
      ) : (
        <div className="relative z-0">
          {loadingQuotes && (
            <div className="glass p-6 mb-6 rounded-lg text-center">
              <p className="text-gray-400">Loading stock data...</p>
            </div>
          )}

          {/* Price Comparison Chart */}
          <div className="glass p-6 mb-6 rounded-lg">
            <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
              <DollarSign className="w-6 h-6 text-primary-400" />
              Price Comparison
            </h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={comparisonData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="symbol" stroke="#9ca3af" />
                <YAxis stroke="#9ca3af" />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                  formatter={(value: number) => formatCurrency(value)}
                />
                <Legend />
                <Bar dataKey="price" fill="#3b82f6" name="Current Price" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Change Comparison */}
          <div className="glass p-6 mb-6 rounded-lg">
            <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
              <TrendingUp className="w-6 h-6 text-primary-400" />
              Price Change Comparison
            </h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={comparisonData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="symbol" stroke="#9ca3af" />
                <YAxis stroke="#9ca3af" />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                  formatter={(value: number) => `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`}
                />
                <Legend />
                <Bar dataKey="changePercent" name="Change %">
                  {comparisonData.map((entry, index) => (
                    <Cell key={index} fill={entry.changePercent >= 0 ? '#10b981' : '#ef4444'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Detailed Comparison Table */}
          <div className="glass p-6 rounded-lg overflow-x-auto">
            <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
              <Building2 className="w-6 h-6 text-primary-400" />
              Detailed Comparison
            </h2>
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/10">
                  <th className="text-left py-3 px-4 text-gray-400 font-semibold">Metric</th>
                  {selectedStocks.map((stock) => (
                    <th key={stock.symbol} className="text-center py-3 px-4 text-gray-400 font-semibold">
                      {stock.symbol}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-white/5">
                  <td className="py-3 px-4 text-gray-300 font-semibold">Current Price</td>
                  {comparisonData.map((data) => (
                    <td key={data.symbol} className="py-3 px-4 text-center text-white">
                      {formatCurrency(data.price)}
                    </td>
                  ))}
                </tr>
                <tr className="border-b border-white/5">
                  <td className="py-3 px-4 text-gray-300 font-semibold">Change</td>
                  {comparisonData.map((data) => (
                    <td
                      key={data.symbol}
                      className={`py-3 px-4 text-center font-semibold ${
                        data.change >= 0 ? 'text-green-400' : 'text-red-400'
                      }`}
                    >
                      {data.change >= 0 ? '+' : ''}
                      {formatCurrency(data.change)} ({data.changePercent >= 0 ? '+' : ''}
                      {data.changePercent.toFixed(2)}%)
                    </td>
                  ))}
                </tr>
                <tr className="border-b border-white/5">
                  <td className="py-3 px-4 text-gray-300 font-semibold">Volume</td>
                  {comparisonData.map((data) => (
                    <td key={data.symbol} className="py-3 px-4 text-center text-white">
                      {data.volume > 0 ? data.volume.toLocaleString() : 'N/A'}
                    </td>
                  ))}
                </tr>
                <tr className="border-b border-white/5">
                  <td className="py-3 px-4 text-gray-300 font-semibold">Market Cap</td>
                  {comparisonData.map((data) => (
                    <td key={data.symbol} className="py-3 px-4 text-center text-white">
                      {data.marketCap > 0
                        ? `$${(data.marketCap / 1e9).toFixed(2)}B`
                        : 'N/A'}
                    </td>
                  ))}
                </tr>
                <tr className="border-b border-white/5">
                  <td className="py-3 px-4 text-gray-300 font-semibold">P/E Ratio</td>
                  {comparisonData.map((data) => (
                    <td key={data.symbol} className="py-3 px-4 text-center text-white">
                      {data.peRatio > 0 ? data.peRatio.toFixed(2) : 'N/A'}
                    </td>
                  ))}
                </tr>
                <tr className="border-b border-white/5">
                  <td className="py-3 px-4 text-gray-300 font-semibold">EPS</td>
                  {comparisonData.map((data) => (
                    <td key={data.symbol} className="py-3 px-4 text-center text-white">
                      {data.eps > 0 ? formatCurrency(data.eps) : 'N/A'}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 px-4 text-gray-300 font-semibold">Dividend Yield</td>
                  {comparisonData.map((data) => (
                    <td key={data.symbol} className="py-3 px-4 text-center text-white">
                      {data.dividendYield > 0 ? `${data.dividendYield.toFixed(2)}%` : 'N/A'}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default CompareStocks;

