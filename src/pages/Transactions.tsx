import { useTransactions } from '../context/TransactionsContext';
import { useCurrency } from '../context/CurrencyContext';
import { History, Trash2, TrendingUp, TrendingDown, Download } from 'lucide-react';
import { format } from 'date-fns';

const Transactions = () => {
  const { transactions, removeTransaction } = useTransactions();
  const { formatCurrency } = useCurrency();

  const handleExport = () => {
    const dataStr = JSON.stringify(transactions, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `cognix-transactions-${format(new Date(), 'yyyy-MM-dd')}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const totalBuyValue = transactions
    .filter(t => t.type === 'buy')
    .reduce((sum, t) => sum + t.totalValue, 0);
  
  const totalSellValue = transactions
    .filter(t => t.type === 'sell')
    .reduce((sum, t) => sum + t.totalValue, 0);

  const netCashFlow = totalSellValue - totalBuyValue;

  if (transactions.length === 0) {
    return (
      <div className="max-w-4xl mx-auto text-center py-20">
        <History className="w-16 h-16 text-gray-600 mx-auto mb-4" />
        <h2 className="text-2xl font-bold mb-2">No Transactions</h2>
        <p className="text-gray-400">Your transaction history will appear here</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-primary-400 to-primary-600 bg-clip-text text-transparent">
            Transaction History
          </h1>
          <p className="text-gray-400">View all your buy and sell transactions</p>
        </div>
        <button
          onClick={handleExport}
          className="flex items-center gap-2 px-4 py-2 bg-primary-500/20 hover:bg-primary-500/30 text-primary-300 rounded-lg transition-all"
        >
          <Download className="w-4 h-4" />
          Export
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="glass p-6 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Total Buys</span>
            <TrendingUp className="w-5 h-5 text-green-400" />
          </div>
          <div className="text-2xl font-bold text-white">
            {formatCurrency(totalBuyValue)}
          </div>
          <div className="text-sm text-gray-400 mt-1">
            {transactions.filter(t => t.type === 'buy').length} transactions
          </div>
        </div>

        <div className="glass p-6 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Total Sells</span>
            <TrendingDown className="w-5 h-5 text-red-400" />
          </div>
          <div className="text-2xl font-bold text-white">
            {formatCurrency(totalSellValue)}
          </div>
          <div className="text-sm text-gray-400 mt-1">
            {transactions.filter(t => t.type === 'sell').length} transactions
          </div>
        </div>

        <div className="glass p-6 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Net Cash Flow</span>
            {netCashFlow >= 0 ? (
              <TrendingUp className="w-5 h-5 text-green-400" />
            ) : (
              <TrendingDown className="w-5 h-5 text-red-400" />
            )}
          </div>
          <div className={`text-2xl font-bold ${netCashFlow >= 0 ? 'text-green-400' : 'text-red-400'}`}>
            {formatCurrency(netCashFlow)}
          </div>
          <div className="text-sm text-gray-400 mt-1">
            {netCashFlow >= 0 ? 'Profit' : 'Loss'}
          </div>
        </div>
      </div>

      {/* Transactions Table */}
      <div className="glass p-6">
        <h2 className="text-2xl font-bold mb-6">All Transactions ({transactions.length})</h2>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/10">
                <th className="text-left py-3 px-4 text-gray-400 font-semibold">Date</th>
                <th className="text-left py-3 px-4 text-gray-400 font-semibold">Type</th>
                <th className="text-left py-3 px-4 text-gray-400 font-semibold">Symbol</th>
                <th className="text-right py-3 px-4 text-gray-400 font-semibold">Shares</th>
                <th className="text-right py-3 px-4 text-gray-400 font-semibold">Price</th>
                <th className="text-right py-3 px-4 text-gray-400 font-semibold">Total Value</th>
                <th className="text-center py-3 px-4 text-gray-400 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((transaction) => (
                <tr key={transaction.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                  <td className="py-4 px-4 text-gray-300">
                    {format(new Date(transaction.date), 'MMM dd, yyyy HH:mm')}
                  </td>
                  <td className="py-4 px-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      transaction.type === 'buy'
                        ? 'bg-green-500/20 text-green-400'
                        : 'bg-red-500/20 text-red-400'
                    }`}>
                      {transaction.type === 'buy' ? (
                        <>
                          <TrendingUp className="w-3 h-3 inline mr-1" />
                          BUY
                        </>
                      ) : (
                        <>
                          <TrendingDown className="w-3 h-3 inline mr-1" />
                          SELL
                        </>
                      )}
                    </span>
                  </td>
                  <td className="py-4 px-4">
                    <span className="font-bold text-white">{transaction.symbol}</span>
                  </td>
                  <td className="py-4 px-4 text-right text-white">{transaction.shares}</td>
                  <td className="py-4 px-4 text-right text-white">{formatCurrency(transaction.price)}</td>
                  <td className="py-4 px-4 text-right font-semibold text-white">
                    {formatCurrency(transaction.totalValue)}
                  </td>
                  <td className="py-4 px-4 text-center">
                    <button
                      onClick={() => {
                        if (window.confirm('Are you sure you want to delete this transaction?')) {
                          removeTransaction(transaction.id);
                        }
                      }}
                      className="p-2 text-red-400 hover:text-red-300 hover:bg-red-500/20 rounded-lg transition-all"
                      title="Delete transaction"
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
    </div>
  );
};

export default Transactions;

