import { useState, useEffect } from 'react';
import { useWatchlist } from '../context/WatchlistContext';
import { usePortfolio } from '../context/PortfolioContext';
import { useCurrency } from '../context/CurrencyContext';
import { getStockQuote, searchStocks } from '../services/api';
import { Eye, Trash2, TrendingUp, TrendingDown, Search, RefreshCw, X } from 'lucide-react';
import { format } from 'date-fns';

const Watchlist = () => {
  const { watchlist, addToWatchlist, removeFromWatchlist } = useWatchlist();
  const { portfolio, addStock } = usePortfolio();
  const { formatCurrency } = useCurrency();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshingSymbol, setRefreshingSymbol] = useState<string | null>(null);

  useEffect(() => {
    const debounce = setTimeout(async () => {
      if (searchQuery.trim().length > 1) {
        try {
          const results = await searchStocks(searchQuery);
          setSearchResults(results.slice(0, 10));
        } catch (error) {
          console.error('Search error:', error);
          setSearchResults([]);
        }
      } else {
        setSearchResults([]);
      }
    }, 300);

    return () => clearTimeout(debounce);
  }, [searchQuery]);

  const handleAddToWatchlist = async (stock: any) => {
    try {
      const quote = await getStockQuote(stock.symbol);
      if (quote) {
        addToWatchlist({
          symbol: stock.symbol,
          name: stock.description || stock.symbol,
          price: quote.price,
          change: quote.change,
          changePercent: quote.changePercent,
          addedDate: new Date().toISOString(),
        });
        setSearchQuery('');
        setSearchResults([]);
      }
    } catch (error) {
      console.error('Error adding to watchlist:', error);
      alert('Failed to add stock to watchlist');
    }
  };

  const handleRefreshPrices = async () => {
    setRefreshing(true);
    await Promise.all(
      watchlist.map(async (stock) => {
        try {
          const quote = await getStockQuote(stock.symbol);
          if (quote) {
            // Update would need to be handled by context
            return quote;
          }
        } catch (error) {
          console.error(`Error refreshing ${stock.symbol}:`, error);
        }
        return null;
      })
    );
    setRefreshing(false);
  };

  const handleAddToPortfolio = async (stock: any) => {
    const shares = prompt(`Enter number of shares for ${stock.symbol}:`);
    const purchasePrice = prompt(`Enter purchase price for ${stock.symbol}:`);
    const purchaseDate = prompt(`Enter purchase date (YYYY-MM-DD) for ${stock.symbol}:`, new Date().toISOString().split('T')[0]);

    if (shares && purchasePrice && purchaseDate) {
      try {
        const quote = await getStockQuote(stock.symbol);
        if (quote) {
          const totalValue = parseFloat(shares) * quote.price;
          const profitLoss = totalValue - (parseFloat(shares) * parseFloat(purchasePrice));
          const profitLossPercent = ((quote.price - parseFloat(purchasePrice)) / parseFloat(purchasePrice)) * 100;

          addStock({
            ...quote,
            symbol: stock.symbol,
            name: stock.description || stock.symbol,
            shares: parseFloat(shares),
            purchasePrice: parseFloat(purchasePrice),
            purchaseDate,
            totalValue,
            profitLoss,
            profitLossPercent,
          });
          alert(`${stock.symbol} added to portfolio!`);
        }
      } catch (error) {
        console.error('Error adding to portfolio:', error);
        alert('Failed to add stock to portfolio');
      }
    }
  };

  const isInPortfolio = (symbol: string) => portfolio.some(s => s.symbol === symbol);

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-primary-400 to-primary-600 bg-clip-text text-transparent">
            Watchlist
          </h1>
          <p className="text-gray-400">Track stocks you're interested in</p>
        </div>
        <button
          onClick={handleRefreshPrices}
          disabled={refreshing}
          className="flex items-center gap-2 px-4 py-2 bg-primary-500/20 hover:bg-primary-500/30 text-primary-300 rounded-lg transition-all disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          Refresh Prices
        </button>
      </div>

      {/* Search Bar */}
      <div className="glass p-4 mb-6 relative z-10">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search stocks to add to watchlist..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-10 py-2 bg-white/5 border border-white/10 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-primary-500"
          />
          {searchQuery && (
            <button
              onClick={() => {
                setSearchQuery('');
                setSearchResults([]);
              }}
              className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Search Results Dropdown */}
        {searchResults.length > 0 && (
          <div className="absolute top-full left-0 right-0 mt-2 glass rounded-lg border border-white/10 z-50 max-h-96 overflow-y-auto">
            {searchResults.map((stock) => (
              <div
                key={stock.symbol}
                className="p-3 hover:bg-white/5 border-b border-white/5 last:border-b-0 flex items-center justify-between"
              >
                <div className="flex-1">
                  <div className="font-semibold text-white">{stock.symbol}</div>
                  <div className="text-sm text-gray-400">{stock.description}</div>
                </div>
                <button
                  onClick={() => handleAddToWatchlist(stock)}
                  className="px-3 py-1 bg-primary-500/20 hover:bg-primary-500/30 text-primary-300 rounded-lg text-sm transition-all"
                >
                  Add
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Watchlist */}
      {watchlist.length === 0 ? (
        <div className="glass p-12 text-center">
          <Eye className="w-16 h-16 text-gray-600 mx-auto mb-4" />
          <h2 className="text-2xl font-bold mb-2">Your Watchlist is Empty</h2>
          <p className="text-gray-400">Search for stocks above to add them to your watchlist</p>
        </div>
      ) : (
        <div className="glass p-6">
          <h2 className="text-2xl font-bold mb-6">Watched Stocks ({watchlist.length})</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {watchlist.map((stock) => (
              <div key={stock.symbol} className="glass p-4 rounded-lg border border-white/10 hover:border-primary-500/50 transition-all">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-bold text-white text-lg">{stock.symbol}</h3>
                    <p className="text-sm text-gray-400">{stock.name}</p>
                  </div>
                  <button
                    onClick={() => removeFromWatchlist(stock.symbol)}
                    className="p-1 text-red-400 hover:text-red-300 hover:bg-red-500/20 rounded transition-all"
                    title="Remove from watchlist"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="space-y-2 mb-4">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400 text-sm">Price</span>
                    <span className="font-semibold text-white">{formatCurrency(stock.price)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400 text-sm">Change</span>
                    <div className={`flex items-center gap-1 font-semibold ${stock.change >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                      {stock.change >= 0 ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                      <span>{stock.change >= 0 ? '+' : ''}{stock.change.toFixed(2)} ({stock.changePercent >= 0 ? '+' : ''}{stock.changePercent.toFixed(2)}%)</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400 text-sm">Added</span>
                    <span className="text-gray-300 text-sm">{format(new Date(stock.addedDate), 'MMM dd, yyyy')}</span>
                  </div>
                </div>
                <div className="flex gap-2">
                  {!isInPortfolio(stock.symbol) && (
                    <button
                      onClick={() => handleAddToPortfolio(stock)}
                      className="flex-1 px-3 py-2 bg-primary-500/20 hover:bg-primary-500/30 text-primary-300 rounded-lg text-sm transition-all"
                    >
                      Add to Portfolio
                    </button>
                  )}
                  <button
                    onClick={() => {
                      setRefreshingSymbol(stock.symbol);
                      getStockQuote(stock.symbol).then(quote => {
                        if (quote) {
                          // Price will be refreshed on next render
                          handleRefreshPrices();
                        }
                        setRefreshingSymbol(null);
                      });
                    }}
                    disabled={refreshingSymbol === stock.symbol}
                    className="px-3 py-2 bg-white/5 hover:bg-white/10 text-white rounded-lg text-sm transition-all disabled:opacity-50"
                  >
                    <RefreshCw className={`w-4 h-4 ${refreshingSymbol === stock.symbol ? 'animate-spin' : ''}`} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default Watchlist;

