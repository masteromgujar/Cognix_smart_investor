import { useState } from 'react';
import { useDividends } from '../context/DividendsContext';
import { usePortfolio } from '../context/PortfolioContext';
import { useCurrency } from '../context/CurrencyContext';
import { Calendar, Plus, Trash2, DollarSign, TrendingUp, X } from 'lucide-react';
import { format } from 'date-fns';

const Dividends = () => {
  const { dividends, addDividend, removeDividend, getUpcomingDividends } = useDividends();
  const { portfolio } = usePortfolio();
  const { formatCurrency } = useCurrency();
  const [showAddModal, setShowAddModal] = useState(false);
  const [formData, setFormData] = useState({
    symbol: '',
    amount: '',
    exDate: '',
    paymentDate: '',
    shares: '',
  });

  const upcomingDividends = getUpcomingDividends();
  const paidDividends = dividends.filter(d => d.status === 'paid');
  const totalDividends = paidDividends.reduce((sum, d) => sum + d.totalAmount, 0);

  const handleAdd = () => {
    if (!formData.symbol || !formData.amount || !formData.exDate || !formData.paymentDate) {
      alert('Please fill in all required fields');
      return;
    }

    const stock = portfolio.find(s => s.symbol === formData.symbol.toUpperCase());
    const shares = stock ? stock.shares : parseFloat(formData.shares) || 0;

    if (shares === 0) {
      alert('Please enter number of shares');
      return;
    }

    const exDate = new Date(formData.exDate);
    const today = new Date();
    const status: 'upcoming' | 'paid' = exDate > today ? 'upcoming' : 'paid';

    addDividend({
      symbol: formData.symbol.toUpperCase(),
      amount: parseFloat(formData.amount),
      exDate: formData.exDate,
      paymentDate: formData.paymentDate,
      shares,
      totalAmount: parseFloat(formData.amount) * shares,
      status,
    });

    setShowAddModal(false);
    setFormData({ symbol: '', amount: '', exDate: '', paymentDate: '', shares: '' });
  };

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-primary-400 to-primary-600 bg-clip-text text-transparent">
            Dividend Tracker
          </h1>
          <p className="text-gray-400">Track dividend payments and upcoming dividends</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-primary-500/20 hover:bg-primary-500/30 text-primary-300 rounded-lg transition-all"
        >
          <Plus className="w-4 h-4" />
          Add Dividend
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="glass p-6 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Total Dividends</span>
            <DollarSign className="w-5 h-5 text-green-400" />
          </div>
          <div className="text-3xl font-bold text-white">
            {formatCurrency(totalDividends)}
          </div>
          <div className="text-sm text-gray-400 mt-1">{paidDividends.length} payments</div>
        </div>

        <div className="glass p-6 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Upcoming Dividends</span>
            <Calendar className="w-5 h-5 text-primary-400" />
          </div>
          <div className="text-3xl font-bold text-white">{upcomingDividends.length}</div>
          <div className="text-sm text-gray-400 mt-1">
            {upcomingDividends.length > 0 && (
              <span>Next: {format(new Date(upcomingDividends[0].exDate), 'MMM dd, yyyy')}</span>
            )}
          </div>
        </div>

        <div className="glass p-6 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Average per Payment</span>
            <TrendingUp className="w-5 h-5 text-blue-400" />
          </div>
          <div className="text-3xl font-bold text-white">
            {paidDividends.length > 0 
              ? formatCurrency(totalDividends / paidDividends.length)
              : formatCurrency(0)}
          </div>
        </div>
      </div>

      {/* Upcoming Dividends */}
      {upcomingDividends.length > 0 && (
        <div className="glass p-6 mb-6">
          <h2 className="text-2xl font-bold mb-4">Upcoming Dividends</h2>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/10">
                  <th className="text-left py-3 px-4 text-gray-400 font-semibold">Symbol</th>
                  <th className="text-right py-3 px-4 text-gray-400 font-semibold">Shares</th>
                  <th className="text-right py-3 px-4 text-gray-400 font-semibold">Amount/Share</th>
                  <th className="text-right py-3 px-4 text-gray-400 font-semibold">Total Amount</th>
                  <th className="text-left py-3 px-4 text-gray-400 font-semibold">Ex-Date</th>
                  <th className="text-left py-3 px-4 text-gray-400 font-semibold">Payment Date</th>
                  <th className="text-center py-3 px-4 text-gray-400 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {upcomingDividends.map((dividend) => (
                  <tr key={dividend.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                    <td className="py-4 px-4 font-bold text-white">{dividend.symbol}</td>
                    <td className="py-4 px-4 text-right text-white">{dividend.shares}</td>
                    <td className="py-4 px-4 text-right text-white">{formatCurrency(dividend.amount)}</td>
                    <td className="py-4 px-4 text-right font-semibold text-green-400">
                      {formatCurrency(dividend.totalAmount)}
                    </td>
                    <td className="py-4 px-4 text-gray-300">
                      {format(new Date(dividend.exDate), 'MMM dd, yyyy')}
                    </td>
                    <td className="py-4 px-4 text-gray-300">
                      {format(new Date(dividend.paymentDate), 'MMM dd, yyyy')}
                    </td>
                    <td className="py-4 px-4 text-center">
                      <button
                        onClick={() => removeDividend(dividend.id)}
                        className="p-2 text-red-400 hover:text-red-300 hover:bg-red-500/20 rounded-lg transition-all"
                        title="Remove dividend"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Paid Dividends */}
      {paidDividends.length > 0 && (
        <div className="glass p-6">
          <h2 className="text-2xl font-bold mb-4">Dividend History</h2>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/10">
                  <th className="text-left py-3 px-4 text-gray-400 font-semibold">Symbol</th>
                  <th className="text-right py-3 px-4 text-gray-400 font-semibold">Shares</th>
                  <th className="text-right py-3 px-4 text-gray-400 font-semibold">Amount/Share</th>
                  <th className="text-right py-3 px-4 text-gray-400 font-semibold">Total Amount</th>
                  <th className="text-left py-3 px-4 text-gray-400 font-semibold">Ex-Date</th>
                  <th className="text-left py-3 px-4 text-gray-400 font-semibold">Payment Date</th>
                </tr>
              </thead>
              <tbody>
                {paidDividends.map((dividend) => (
                  <tr key={dividend.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                    <td className="py-4 px-4 font-bold text-white">{dividend.symbol}</td>
                    <td className="py-4 px-4 text-right text-white">{dividend.shares}</td>
                    <td className="py-4 px-4 text-right text-white">{formatCurrency(dividend.amount)}</td>
                    <td className="py-4 px-4 text-right font-semibold text-green-400">
                      {formatCurrency(dividend.totalAmount)}
                    </td>
                    <td className="py-4 px-4 text-gray-300">
                      {format(new Date(dividend.exDate), 'MMM dd, yyyy')}
                    </td>
                    <td className="py-4 px-4 text-gray-300">
                      {format(new Date(dividend.paymentDate), 'MMM dd, yyyy')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {dividends.length === 0 && (
        <div className="glass p-12 text-center">
          <Calendar className="w-16 h-16 text-gray-600 mx-auto mb-4" />
          <h2 className="text-2xl font-bold mb-2">No Dividends Tracked</h2>
          <p className="text-gray-400 mb-6">Start tracking your dividend payments</p>
          <button
            onClick={() => setShowAddModal(true)}
            className="px-6 py-3 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition-all"
          >
            Add Your First Dividend
          </button>
        </div>
      )}

      {/* Add Dividend Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="glass p-6 rounded-lg max-w-md w-full mx-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold">Add Dividend</h3>
              <button
                onClick={() => {
                  setShowAddModal(false);
                  setFormData({ symbol: '', amount: '', exDate: '', paymentDate: '', shares: '' });
                }}
                className="text-gray-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm text-gray-400 mb-2">Symbol</label>
                <select
                  value={formData.symbol}
                  onChange={(e) => {
                    const symbol = e.target.value;
                    const stock = portfolio.find(s => s.symbol === symbol);
                    setFormData({
                      ...formData,
                      symbol,
                      shares: stock ? stock.shares.toString() : formData.shares,
                    });
                  }}
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-primary-500"
                >
                  <option value="">Select stock from portfolio</option>
                  {portfolio.map(stock => (
                    <option key={stock.symbol} value={stock.symbol}>{stock.symbol} - {stock.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm text-gray-400 mb-2">Dividend per Share ($)</label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-primary-500"
                  placeholder="0.50"
                />
              </div>

              <div>
                <label className="block text-sm text-gray-400 mb-2">Number of Shares</label>
                <input
                  type="number"
                  value={formData.shares}
                  onChange={(e) => setFormData({ ...formData, shares: e.target.value })}
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-primary-500"
                  placeholder="100"
                />
              </div>

              <div>
                <label className="block text-sm text-gray-400 mb-2">Ex-Dividend Date</label>
                <input
                  type="date"
                  value={formData.exDate}
                  onChange={(e) => setFormData({ ...formData, exDate: e.target.value })}
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-primary-500"
                />
              </div>

              <div>
                <label className="block text-sm text-gray-400 mb-2">Payment Date</label>
                <input
                  type="date"
                  value={formData.paymentDate}
                  onChange={(e) => setFormData({ ...formData, paymentDate: e.target.value })}
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-primary-500"
                />
              </div>
            </div>

            <div className="flex gap-2 mt-6">
              <button
                onClick={handleAdd}
                className="flex-1 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition-all"
              >
                Add Dividend
              </button>
              <button
                onClick={() => {
                  setShowAddModal(false);
                  setFormData({ symbol: '', amount: '', exDate: '', paymentDate: '', shares: '' });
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

export default Dividends;

