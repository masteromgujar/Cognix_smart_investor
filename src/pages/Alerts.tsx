import { useState, useEffect } from 'react';
import { useAlerts } from '../context/AlertsContext';
import { getStockQuote, searchStocks } from '../services/api';
import { Bell, Plus, Trash2, Search, X, AlertCircle } from 'lucide-react';
import { format } from 'date-fns';

const Alerts = () => {
  const { alerts, addAlert, removeAlert, checkAlerts } = useAlerts();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedStock, setSelectedStock] = useState<any>(null);
  const [targetPrice, setTargetPrice] = useState('');
  const [condition, setCondition] = useState<'above' | 'below'>('above');

  useEffect(() => {
    // Request notification permission
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }

    // Check alerts every 5 minutes
    const interval = setInterval(() => {
      checkAlerts(getStockQuote);
    }, 5 * 60 * 1000);

    // Initial check
    checkAlerts(getStockQuote);

    return () => clearInterval(interval);
  }, [checkAlerts]);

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

  const handleAddAlert = async () => {
    if (!selectedStock || !targetPrice) {
      alert('Please select a stock and enter a target price');
      return;
    }

    try {
      const price = parseFloat(targetPrice);
      if (isNaN(price) || price <= 0) {
        alert('Please enter a valid target price');
        return;
      }

      addAlert({
        symbol: selectedStock.symbol,
        name: selectedStock.description || selectedStock.symbol,
        targetPrice: price,
        condition,
      });

      setShowAddModal(false);
      setSelectedStock(null);
      setTargetPrice('');
      setSearchQuery('');
      setSearchResults([]);
    } catch (error) {
      console.error('Error adding alert:', error);
      alert('Failed to add alert');
    }
  };

  const activeAlerts = alerts.filter(a => a.isActive);
  const triggeredAlerts = alerts.filter(a => !a.isActive && a.triggeredAt);

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-primary-400 to-primary-600 bg-clip-text text-transparent">
            Price Alerts
          </h1>
          <p className="text-gray-400">Get notified when stocks reach your target prices</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-primary-500/20 hover:bg-primary-500/30 text-primary-300 rounded-lg transition-all"
        >
          <Plus className="w-4 h-4" />
          Add Alert
        </button>
      </div>

      {/* Active Alerts */}
      {activeAlerts.length > 0 && (
        <div className="glass p-6 mb-6">
          <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
            <Bell className="w-5 h-5 text-primary-400" />
            Active Alerts ({activeAlerts.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {activeAlerts.map((alert) => (
              <div key={alert.symbol} className="glass p-4 rounded-lg border border-primary-500/30">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-bold text-white text-lg">{alert.symbol}</h3>
                    <p className="text-sm text-gray-400">{alert.name}</p>
                  </div>
                  <button
                    onClick={() => removeAlert(alert.symbol)}
                    className="p-1 text-red-400 hover:text-red-300 hover:bg-red-500/20 rounded transition-all"
                    title="Remove alert"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400 text-sm">Target Price</span>
                    <span className="font-semibold text-white">${alert.targetPrice.toFixed(2)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400 text-sm">Condition</span>
                    <span className={`px-2 py-1 rounded text-xs font-semibold ${
                      alert.condition === 'above' ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'
                    }`}>
                      {alert.condition === 'above' ? 'Above' : 'Below'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400 text-sm">Created</span>
                    <span className="text-gray-300 text-sm">{format(new Date(alert.createdAt), 'MMM dd, yyyy')}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Triggered Alerts */}
      {triggeredAlerts.length > 0 && (
        <div className="glass p-6 mb-6">
          <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-yellow-400" />
            Triggered Alerts ({triggeredAlerts.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {triggeredAlerts.map((alert) => (
              <div key={alert.symbol} className="glass p-4 rounded-lg border border-yellow-500/30 opacity-75">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-bold text-white text-lg">{alert.symbol}</h3>
                    <p className="text-sm text-gray-400">{alert.name}</p>
                  </div>
                  <button
                    onClick={() => removeAlert(alert.symbol)}
                    className="p-1 text-red-400 hover:text-red-300 hover:bg-red-500/20 rounded transition-all"
                    title="Remove alert"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400 text-sm">Target Price</span>
                    <span className="font-semibold text-white">${alert.targetPrice.toFixed(2)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400 text-sm">Triggered</span>
                    <span className="text-yellow-400 text-sm">{alert.triggeredAt ? format(new Date(alert.triggeredAt), 'MMM dd, yyyy HH:mm') : 'N/A'}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Empty State */}
      {alerts.length === 0 && (
        <div className="glass p-12 text-center">
          <Bell className="w-16 h-16 text-gray-600 mx-auto mb-4" />
          <h2 className="text-2xl font-bold mb-2">No Price Alerts</h2>
          <p className="text-gray-400 mb-6">Create alerts to get notified when stocks reach your target prices</p>
          <button
            onClick={() => setShowAddModal(true)}
            className="px-6 py-3 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition-all"
          >
            Create Your First Alert
          </button>
        </div>
      )}

      {/* Add Alert Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="glass p-6 rounded-lg max-w-md w-full mx-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold">Create Price Alert</h3>
              <button
                onClick={() => {
                  setShowAddModal(false);
                  setSelectedStock(null);
                  setTargetPrice('');
                  setSearchQuery('');
                  setSearchResults([]);
                }}
                className="text-gray-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Search */}
            <div className="mb-4 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search for stock..."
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

              {/* Search Results */}
              {searchResults.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-2 glass rounded-lg border border-white/10 z-50 max-h-48 overflow-y-auto">
                  {searchResults.map((stock) => (
                    <div
                      key={stock.symbol}
                      onClick={() => {
                        setSelectedStock(stock);
                        setSearchQuery(stock.symbol);
                        setSearchResults([]);
                      }}
                      className="p-3 hover:bg-white/5 border-b border-white/5 last:border-b-0 cursor-pointer"
                    >
                      <div className="font-semibold text-white">{stock.symbol}</div>
                      <div className="text-sm text-gray-400">{stock.description}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {selectedStock && (
              <>
                <div className="mb-4 p-3 bg-white/5 rounded-lg">
                  <div className="font-semibold text-white">{selectedStock.symbol}</div>
                  <div className="text-sm text-gray-400">{selectedStock.description}</div>
                </div>

                <div className="mb-4">
                  <label className="block text-sm text-gray-400 mb-2">Target Price</label>
                  <input
                    type="number"
                    step="0.01"
                    value={targetPrice}
                    onChange={(e) => setTargetPrice(e.target.value)}
                    placeholder="Enter target price"
                    className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-primary-500"
                  />
                </div>

                <div className="mb-4">
                  <label className="block text-sm text-gray-400 mb-2">Alert When Price</label>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setCondition('above')}
                      className={`flex-1 px-4 py-2 rounded-lg transition-all ${
                        condition === 'above'
                          ? 'bg-green-500/20 text-green-400 border border-green-500/50'
                          : 'bg-white/5 text-gray-300 border border-white/10'
                      }`}
                    >
                      Above Target
                    </button>
                    <button
                      onClick={() => setCondition('below')}
                      className={`flex-1 px-4 py-2 rounded-lg transition-all ${
                        condition === 'below'
                          ? 'bg-red-500/20 text-red-400 border border-red-500/50'
                          : 'bg-white/5 text-gray-300 border border-white/10'
                      }`}
                    >
                      Below Target
                    </button>
                  </div>
                </div>
              </>
            )}

            <div className="flex gap-2 mt-6">
              <button
                onClick={handleAddAlert}
                disabled={!selectedStock || !targetPrice}
                className="flex-1 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Create Alert
              </button>
              <button
                onClick={() => {
                  setShowAddModal(false);
                  setSelectedStock(null);
                  setTargetPrice('');
                  setSearchQuery('');
                  setSearchResults([]);
                }}
                className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-all"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Alerts;

