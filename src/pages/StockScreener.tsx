import { useState, useEffect } from 'react';
import { searchStocks, getStockQuote, getCompanyOverview } from '../services/api';
import { Stock } from '../types';
import { useCurrency } from '../context/CurrencyContext';
import { Search, Filter, X, TrendingUp, TrendingDown, DollarSign } from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

interface ScreenerFilters {
  minPrice: string;
  maxPrice: string;
  minMarketCap: string;
  maxMarketCap: string;
  minPE: string;
  maxPE: string;
  minDividendYield: string;
  maxDividendYield: string;
  sector: string;
}

const StockScreener = () => {
  const { formatCurrency } = useCurrency();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Stock[]>([]);
  const [filteredResults, setFilteredResults] = useState<Stock[]>([]);
  const [loading, setLoading] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<ScreenerFilters>({
    minPrice: '',
    maxPrice: '',
    minMarketCap: '',
    maxMarketCap: '',
    minPE: '',
    maxPE: '',
    minDividendYield: '',
    maxDividendYield: '',
    sector: '',
  });
  const [stockDetails, setStockDetails] = useState<{ [symbol: string]: any }>({});
  const [loadingDetails, setLoadingDetails] = useState<{ [symbol: string]: boolean }>({});

  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      if (searchQuery.trim().length >= 2) {
        handleSearch();
      } else {
        setSearchResults([]);
        setFilteredResults([]);
      }
    }, 300);

    return () => clearTimeout(debounceTimer);
  }, [searchQuery]);

  useEffect(() => {
    applyFilters();
  }, [filters, searchResults]);

  const handleSearch = async () => {
    setLoading(true);
    try {
      const results = await searchStocks(searchQuery);
      setSearchResults(results);
    } catch (error) {
      console.error('Search error:', error);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...searchResults];

    if (filters.minPrice) {
      filtered = filtered.filter(s => s.price >= parseFloat(filters.minPrice));
    }
    if (filters.maxPrice) {
      filtered = filtered.filter(s => s.price <= parseFloat(filters.maxPrice));
    }
    if (filters.minMarketCap && filters.minMarketCap !== '') {
      const minCap = parseFloat(filters.minMarketCap) * 1e9; // Convert billions to actual
      filtered = filtered.filter(s => (s.marketCap || 0) >= minCap);
    }
    if (filters.maxMarketCap && filters.maxMarketCap !== '') {
      const maxCap = parseFloat(filters.maxMarketCap) * 1e9;
      filtered = filtered.filter(s => (s.marketCap || 0) <= maxCap);
    }

    setFilteredResults(filtered);
  };

  const fetchStockDetails = async (symbol: string) => {
    if (stockDetails[symbol]) return; // Already loaded

    setLoadingDetails(prev => ({ ...prev, [symbol]: true }));
    try {
      const overview = await getCompanyOverview(symbol);
      if (overview) {
        setStockDetails(prev => ({ ...prev, [symbol]: overview }));
      }
    } catch (error) {
      console.error(`Error fetching details for ${symbol}:`, error);
    } finally {
      setLoadingDetails(prev => ({ ...prev, [symbol]: false }));
    }
  };

  const handleFilterChange = (key: keyof ScreenerFilters, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const clearFilters = () => {
    setFilters({
      minPrice: '',
      maxPrice: '',
      minMarketCap: '',
      maxMarketCap: '',
      minPE: '',
      maxPE: '',
      minDividendYield: '',
      maxDividendYield: '',
      sector: '',
    });
  };

  const hasActiveFilters = Object.values(filters).some(v => v !== '');

  // Prepare chart data
  const chartData = filteredResults.slice(0, 10).map(stock => ({
    symbol: stock.symbol,
    price: stock.price,
    change: stock.changePercent,
  }));

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-primary-400 to-primary-600 bg-clip-text text-transparent">
          Stock Screener
        </h1>
        <p className="text-gray-400">Search and filter stocks by multiple criteria</p>
      </div>

      {/* Search Bar */}
      <div className="glass p-6 mb-6 rounded-lg">
        <div className="flex gap-4 mb-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search for stocks (e.g., AAPL, Apple, Technology)..."
              className="w-full pl-10 pr-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-primary-500"
            />
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`px-4 py-3 rounded-lg transition-all flex items-center gap-2 ${
              showFilters || hasActiveFilters
                ? 'bg-primary-500/20 text-primary-300 border border-primary-500/30'
                : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10'
            }`}
          >
            <Filter className="w-5 h-5" />
            Filters
            {hasActiveFilters && (
              <span className="px-2 py-0.5 bg-primary-500 rounded-full text-xs">
                {Object.values(filters).filter(v => v !== '').length}
              </span>
            )}
          </button>
        </div>

        {/* Filters Panel */}
        {showFilters && (
          <div className="mt-4 p-4 bg-white/5 rounded-lg border border-white/10">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-white">Filter Criteria</h3>
              <button
                onClick={clearFilters}
                className="text-xs text-primary-400 hover:text-primary-300 underline"
              >
                Clear All
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm text-gray-400 mb-2">Min Price</label>
                <input
                  type="number"
                  value={filters.minPrice}
                  onChange={(e) => handleFilterChange('minPrice', e.target.value)}
                  placeholder="0"
                  className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-primary-500"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-2">Max Price</label>
                <input
                  type="number"
                  value={filters.maxPrice}
                  onChange={(e) => handleFilterChange('maxPrice', e.target.value)}
                  placeholder="1000"
                  className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-primary-500"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-2">Min Market Cap (B)</label>
                <input
                  type="number"
                  value={filters.minMarketCap}
                  onChange={(e) => handleFilterChange('minMarketCap', e.target.value)}
                  placeholder="0"
                  className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-primary-500"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-2">Max Market Cap (B)</label>
                <input
                  type="number"
                  value={filters.maxMarketCap}
                  onChange={(e) => handleFilterChange('maxMarketCap', e.target.value)}
                  placeholder="1000"
                  className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-primary-500"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-2">Min P/E Ratio</label>
                <input
                  type="number"
                  value={filters.minPE}
                  onChange={(e) => handleFilterChange('minPE', e.target.value)}
                  placeholder="0"
                  className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-primary-500"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-2">Max P/E Ratio</label>
                <input
                  type="number"
                  value={filters.maxPE}
                  onChange={(e) => handleFilterChange('maxPE', e.target.value)}
                  placeholder="100"
                  className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-primary-500"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-2">Min Dividend Yield (%)</label>
                <input
                  type="number"
                  value={filters.minDividendYield}
                  onChange={(e) => handleFilterChange('minDividendYield', e.target.value)}
                  placeholder="0"
                  className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-primary-500"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-2">Max Dividend Yield (%)</label>
                <input
                  type="number"
                  value={filters.maxDividendYield}
                  onChange={(e) => handleFilterChange('maxDividendYield', e.target.value)}
                  placeholder="10"
                  className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-primary-500"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Results Summary */}
      {filteredResults.length > 0 && (
        <div className="glass p-4 mb-6 rounded-lg">
          <div className="flex items-center justify-between">
            <span className="text-gray-400">
              Found <span className="font-semibold text-white">{filteredResults.length}</span> stocks
            </span>
            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="text-sm text-primary-400 hover:text-primary-300 flex items-center gap-1"
              >
                <X className="w-4 h-4" />
                Clear Filters
              </button>
            )}
          </div>
        </div>
      )}

      {/* Chart */}
      {chartData.length > 0 && (
        <div className="glass p-6 mb-6 rounded-lg">
          <h2 className="text-2xl font-bold mb-4">Top Results Overview</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis dataKey="symbol" stroke="#9ca3af" />
              <YAxis stroke="#9ca3af" />
              <Tooltip
                contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                formatter={(value: number) => formatCurrency(value)}
              />
              <Legend />
              <Bar dataKey="price" fill="#3b82f6" name="Price" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Results Table */}
      {loading ? (
        <div className="glass p-12 text-center rounded-lg">
          <p className="text-gray-400">Searching stocks...</p>
        </div>
      ) : filteredResults.length === 0 ? (
        <div className="glass p-12 text-center rounded-lg">
          <Search className="w-16 h-16 text-gray-500 mx-auto mb-4" />
          <p className="text-gray-400 text-lg">
            {searchQuery ? 'No stocks found matching your criteria' : 'Start by searching for stocks'}
          </p>
        </div>
      ) : (
        <div className="glass p-6 rounded-lg overflow-x-auto">
          <h2 className="text-2xl font-bold mb-4">Search Results</h2>
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/10">
                <th className="text-left py-3 px-4 text-gray-400 font-semibold">Symbol</th>
                <th className="text-left py-3 px-4 text-gray-400 font-semibold">Name</th>
                <th className="text-right py-3 px-4 text-gray-400 font-semibold">Price</th>
                <th className="text-right py-3 px-4 text-gray-400 font-semibold">Change</th>
                <th className="text-right py-3 px-4 text-gray-400 font-semibold">Volume</th>
                <th className="text-right py-3 px-4 text-gray-400 font-semibold">Market Cap</th>
                <th className="text-right py-3 px-4 text-gray-400 font-semibold">P/E Ratio</th>
                <th className="text-right py-3 px-4 text-gray-400 font-semibold">Dividend Yield</th>
              </tr>
            </thead>
            <tbody>
              {filteredResults.map((stock) => {
                const details = stockDetails[stock.symbol];
                const needsDetails = !details && !loadingDetails[stock.symbol];
                
                return (
                  <tr
                    key={stock.symbol}
                    className="border-b border-white/5 hover:bg-white/5 transition-colors"
                    onMouseEnter={() => needsDetails && fetchStockDetails(stock.symbol)}
                  >
                    <td className="py-4 px-4">
                      <span className="font-bold text-white">{stock.symbol}</span>
                    </td>
                    <td className="py-4 px-4 text-gray-300">{stock.name}</td>
                    <td className="py-4 px-4 text-right text-white">{formatCurrency(stock.price)}</td>
                    <td className={`py-4 px-4 text-right font-semibold ${
                      stock.changePercent >= 0 ? 'text-green-400' : 'text-red-400'
                    }`}>
                      {stock.changePercent >= 0 ? '+' : ''}{stock.changePercent.toFixed(2)}%
                    </td>
                    <td className="py-4 px-4 text-right text-white">
                      {stock.volume > 0 ? stock.volume.toLocaleString() : 'N/A'}
                    </td>
                    <td className="py-4 px-4 text-right text-white">
                      {details?.MarketCapitalization
                        ? `$${(parseFloat(details.MarketCapitalization) / 1e9).toFixed(2)}B`
                        : stock.marketCap
                        ? `$${(stock.marketCap / 1e9).toFixed(2)}B`
                        : loadingDetails[stock.symbol]
                        ? 'Loading...'
                        : 'N/A'}
                    </td>
                    <td className="py-4 px-4 text-right text-white">
                      {details?.PERatio ? parseFloat(details.PERatio).toFixed(2) : 'N/A'}
                    </td>
                    <td className="py-4 px-4 text-right text-white">
                      {details?.DividendYield
                        ? `${(parseFloat(details.DividendYield) * 100).toFixed(2)}%`
                        : 'N/A'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default StockScreener;

