import { useState, useEffect, useRef } from 'react';
import { Search, Plus, X, Trash2 } from 'lucide-react';
import { searchStocks, getStockQuote } from '../services/api';
import { usePortfolio } from '../context/PortfolioContext';
import { useTransactions } from '../context/TransactionsContext';
import { useCurrency } from '../context/CurrencyContext';
import { Stock } from '../types';

const AddStocks = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Stock[]>([]);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [selectedStock, setSelectedStock] = useState<Stock | null>(null);
  const [shares, setShares] = useState('');
  const [purchasePrice, setPurchasePrice] = useState('');
  const [purchaseDate, setPurchaseDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectingStock, setSelectingStock] = useState(false);
  const [addingStock, setAddingStock] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { addStock, portfolio, removeStock } = usePortfolio();
  const { addTransaction } = useTransactions();
  const { formatCurrency } = useCurrency();
  const [deletingStock, setDeletingStock] = useState<string | null>(null);

  const handleDeleteStock = (symbol: string, name: string) => {
    if (window.confirm(`Are you sure you want to remove ${symbol} (${name}) from your portfolio? This action cannot be undone.`)) {
      setDeletingStock(symbol);
      removeStock(symbol, addTransaction);
      setTimeout(() => setDeletingStock(null), 500);
    }
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (searchQuery.length > 0) {
      const debounce = setTimeout(async () => {
        setLoading(true);
        const results = await searchStocks(searchQuery);
        setSearchResults(results);
        setIsDropdownOpen(true);
        setLoading(false);
      }, 300);

      return () => clearTimeout(debounce);
    } else {
      setSearchResults([]);
      setIsDropdownOpen(false);
    }
  }, [searchQuery]);

  const handleSelectStock = async (stock: Stock) => {
    setSelectingStock(true);
    try {
      const quote = await getStockQuote(stock.symbol);
      if (quote && quote.price > 0) {
        setSelectedStock({ ...stock, ...quote });
        setPurchasePrice(quote.price.toFixed(2));
        // Set default purchase date to today
        setPurchaseDate(new Date().toISOString().split('T')[0]);
        setIsDropdownOpen(false);
        setSearchQuery(stock.symbol);
      } else {
        // If quote fails but stock has price, use that
        if (stock.price > 0) {
          setSelectedStock(stock);
          setPurchasePrice(stock.price.toFixed(2));
          setPurchaseDate(new Date().toISOString().split('T')[0]);
          setIsDropdownOpen(false);
          setSearchQuery(stock.symbol);
        } else {
          alert('Unable to fetch stock price. Please try again.');
        }
      }
    } catch (error) {
      console.error('Error selecting stock:', error);
      // Fallback to stock data if available
      if (stock.price > 0) {
        setSelectedStock(stock);
        setPurchasePrice(stock.price.toFixed(2));
        setIsDropdownOpen(false);
        setSearchQuery(stock.symbol);
      } else {
        alert('Error loading stock data. Please try again.');
      }
    } finally {
      setSelectingStock(false);
    }
  };

  const handleAddToPortfolio = async () => {
    if (!selectedStock) {
      alert('Please select a stock first.');
      return;
    }

    if (!shares || !purchasePrice || !purchaseDate) {
      alert('Please enter number of shares, purchase price, and purchase date.');
      return;
    }

    const sharesNum = parseFloat(shares);
    const priceNum = parseFloat(purchasePrice);

    if (isNaN(sharesNum) || sharesNum <= 0) {
      alert('Please enter a valid number of shares (greater than 0).');
      return;
    }

    if (isNaN(priceNum) || priceNum <= 0) {
      alert('Please enter a valid purchase price (greater than 0).');
      return;
    }

    // Refresh quote if price is not available
    let stockToAdd = selectedStock;
    if (!selectedStock.price || selectedStock.price <= 0) {
      setAddingStock(true);
      try {
        const quote = await getStockQuote(selectedStock.symbol);
        if (quote && quote.price > 0) {
          stockToAdd = { ...selectedStock, ...quote };
          setSelectedStock(stockToAdd);
        } else {
          alert('Stock price is not available. Please try selecting the stock again.');
          setAddingStock(false);
          return;
        }
      } catch (error) {
        console.error('Error refreshing quote:', error);
        alert('Unable to fetch current stock price. Please try again.');
        setAddingStock(false);
        return;
      }
    }

    if (!stockToAdd.price || stockToAdd.price <= 0) {
      alert('Stock price is not available. Please try selecting the stock again.');
      setAddingStock(false);
      return;
    }

    setAddingStock(true);
    try {
      const totalValue = sharesNum * stockToAdd.price;
      const profitLoss = totalValue - sharesNum * priceNum;
      const profitLossPercent = ((stockToAdd.price - priceNum) / priceNum) * 100;
      
      // Calculate days held
      const purchaseDateObj = new Date(purchaseDate);
      const today = new Date();
      const daysHeld = Math.floor((today.getTime() - purchaseDateObj.getTime()) / (1000 * 60 * 60 * 24));
      
      // Calculate annualized return
      const yearsHeld = daysHeld / 365;
      const annualizedReturn = yearsHeld > 0 
        ? (Math.pow(1 + profitLossPercent / 100, 1 / yearsHeld) - 1) * 100 
        : profitLossPercent;

      addStock({
        ...stockToAdd,
        shares: sharesNum,
        purchasePrice: priceNum,
        purchaseDate: purchaseDate,
        totalValue,
        profitLoss,
        profitLossPercent,
        daysHeld,
        annualizedReturn,
      }, addTransaction);

      // Reset form
      setSelectedStock(null);
      setSearchQuery('');
      setShares('');
      setPurchasePrice('');
      setPurchaseDate('');
      
      // Show success message with profit/loss
      const profitLossText = profitLoss >= 0 
        ? `Profit: ${formatCurrency(profitLoss)} (${profitLossPercent.toFixed(2)}%)`
        : `Loss: ${formatCurrency(Math.abs(profitLoss))} (${Math.abs(profitLossPercent).toFixed(2)}%)`;
      alert(`${stockToAdd.symbol} added to portfolio successfully!\n${profitLossText}`);
    } catch (error) {
      console.error('Error adding stock to portfolio:', error);
      alert('Error adding stock to portfolio. Please try again.');
    } finally {
      setAddingStock(false);
    }
  };

  const isInPortfolio = (symbol: string) => portfolio.some(s => s.symbol === symbol);

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-primary-400 to-primary-600 bg-clip-text text-transparent">
          Add Stocks to Portfolio
        </h1>
        <p className="text-gray-400">Search and add stocks to build your portfolio</p>
      </div>

      <div className="glass p-6 mb-6 relative z-10">
        <div className="relative mb-4 z-50" ref={dropdownRef}>
          <div className="relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search stocks by symbol or name..."
              className="w-full pl-12 pr-4 py-3 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 text-white placeholder-gray-400"
            />
          </div>

          {isDropdownOpen && (
            <div className="absolute z-[9999] w-full mt-2 bg-slate-800 border border-white/20 rounded-lg shadow-2xl max-h-96 overflow-y-auto">
              {loading ? (
                <div className="p-4 text-center text-gray-400">Searching...</div>
              ) : searchResults.length > 0 ? (
                <ul className="py-2">
                  {searchResults.map((stock) => (
                    <li
                      key={stock.symbol}
                      onClick={() => handleSelectStock(stock)}
                      className="px-4 py-3 hover:bg-white/5 cursor-pointer transition-colors flex items-center justify-between"
                    >
                      <div>
                        <div className="font-semibold text-white">{stock.symbol}</div>
                        <div className="text-sm text-gray-400">{stock.name}</div>
                      </div>
                      {isInPortfolio(stock.symbol) && (
                        <span className="text-xs bg-primary-500/20 text-primary-300 px-2 py-1 rounded">
                          In Portfolio
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="p-4 text-center text-gray-400">No results found</div>
              )}
            </div>
          )}
        </div>

        {selectedStock && (
          <div className="glass p-4 rounded-lg mb-4">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-xl font-bold text-white">{selectedStock.symbol}</h3>
                <p className="text-gray-400">{selectedStock.name}</p>
              </div>
              <button
                onClick={() => {
                  setSelectedStock(null);
                  setSearchQuery('');
                  setShares('');
                  setPurchasePrice('');
                  setPurchaseDate('');
                }}
                className="text-gray-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm text-gray-400 mb-2">Current Price</label>
                {selectedStock.price > 0 ? (
                  <>
                    <div className="text-2xl font-bold text-white">{formatCurrency(selectedStock.price)}</div>
                    <div className={`text-sm ${selectedStock.change >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                      {selectedStock.change >= 0 ? '+' : ''}{selectedStock.change.toFixed(2)} ({selectedStock.changePercent >= 0 ? '+' : ''}{selectedStock.changePercent.toFixed(2)}%)
                    </div>
                  </>
                ) : (
                  <div className="text-sm text-yellow-400">Price loading...</div>
                )}
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-2">Volume</label>
                <div className="text-lg font-semibold text-white">
                  {selectedStock.volume > 0 ? selectedStock.volume.toLocaleString() : 'N/A'}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 mb-4">
              <div>
                <label className="block text-sm text-gray-400 mb-2">Number of Shares</label>
                <input
                  type="number"
                  value={shares}
                  onChange={(e) => setShares(e.target.value)}
                  placeholder="0"
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 text-white"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-2">Purchase Price</label>
                <input
                  type="number"
                  value={purchasePrice}
                  onChange={(e) => setPurchasePrice(e.target.value)}
                  placeholder="0.00"
                  step="0.01"
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 text-white"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-2">Purchase Date</label>
                <input
                  type="date"
                  value={purchaseDate}
                  onChange={(e) => setPurchaseDate(e.target.value)}
                  max={new Date().toISOString().split('T')[0]}
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 text-white"
                />
              </div>
            </div>

            {/* Profit/Loss Preview */}
            {selectedStock && shares && purchasePrice && purchaseDate && (
              <div className="mb-4 p-4 bg-white/5 rounded-lg border border-white/10">
                <h4 className="text-sm font-semibold text-gray-400 mb-2">Profit/Loss Preview</h4>
                {(() => {
                  const sharesNum = parseFloat(shares);
                  const priceNum = parseFloat(purchasePrice);
                  if (isNaN(sharesNum) || isNaN(priceNum) || sharesNum <= 0 || priceNum <= 0) return null;
                  
                  const totalCost = sharesNum * priceNum;
                  const currentValue = sharesNum * selectedStock.price;
                  const profitLoss = currentValue - totalCost;
                  const profitLossPercent = ((selectedStock.price - priceNum) / priceNum) * 100;
                  const purchaseDateObj = new Date(purchaseDate);
                  const today = new Date();
                  const daysHeld = Math.floor((today.getTime() - purchaseDateObj.getTime()) / (1000 * 60 * 60 * 24));
                  
                  return (
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div>
                        <div className="text-xs text-gray-400">Total Cost</div>
                        <div className="text-lg font-bold text-white">{formatCurrency(totalCost)}</div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-400">Current Value</div>
                        <div className="text-lg font-bold text-white">{formatCurrency(currentValue)}</div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-400">Profit/Loss</div>
                        <div className={`text-lg font-bold ${profitLoss >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                          {profitLoss >= 0 ? '+' : ''}{formatCurrency(profitLoss)} ({profitLossPercent >= 0 ? '+' : ''}{profitLossPercent.toFixed(2)}%)
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-400">Days Held</div>
                        <div className="text-lg font-bold text-white">{daysHeld} days</div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}

            <button
              onClick={handleAddToPortfolio}
              disabled={addingStock || !shares || !purchasePrice || !purchaseDate || !selectedStock || selectingStock}
              className="w-full bg-gradient-to-r from-primary-500 to-primary-600 hover:from-primary-600 hover:to-primary-700 text-white font-semibold py-3 rounded-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {addingStock ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Adding...
                </>
              ) : (
                <>
                  <Plus className="w-5 h-5" />
                  Add to Portfolio
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {portfolio.length > 0 && (
        <div className="glass p-6 relative z-0">
          <h2 className="text-xl font-bold mb-4">Current Portfolio ({portfolio.length} stocks)</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {portfolio.map((stock) => (
              <div 
                key={stock.symbol} 
                className={`bg-white/5 p-3 rounded-lg relative group hover:bg-white/10 transition-all ${deletingStock === stock.symbol ? 'opacity-50' : ''}`}
              >
                <button
                  onClick={() => handleDeleteStock(stock.symbol, stock.name)}
                  disabled={deletingStock === stock.symbol}
                  className="absolute top-2 right-2 p-1 text-red-400 hover:text-red-300 opacity-0 group-hover:opacity-100 transition-opacity disabled:opacity-50"
                  title="Remove from portfolio"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <div className="font-semibold text-white">{stock.symbol}</div>
                <div className="text-sm text-gray-400">{stock.shares} shares</div>
                <div className={`text-xs mt-1 ${stock.profitLoss >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                  {stock.profitLoss >= 0 ? '+' : ''}{formatCurrency(stock.profitLoss)} ({stock.profitLossPercent >= 0 ? '+' : ''}{stock.profitLossPercent.toFixed(2)}%)
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default AddStocks;

