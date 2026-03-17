import { useState } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { useCurrency } from '../context/CurrencyContext';
import { useTransactions } from '../context/TransactionsContext';
import { FileText, Download, Calendar, TrendingUp, DollarSign, BarChart3 } from 'lucide-react';
import { format, subDays, subMonths, subYears, startOfMonth, endOfMonth } from 'date-fns';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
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

const PerformanceReports = () => {
  const { portfolio } = usePortfolio();
  const { formatCurrency } = useCurrency();
  const { transactions } = useTransactions();
  const [reportType, setReportType] = useState<'monthly' | 'yearly' | 'custom'>('monthly');
  const [startDate, setStartDate] = useState(format(subMonths(new Date(), 1), 'yyyy-MM-dd'));
  const [endDate, setEndDate] = useState(format(new Date(), 'yyyy-MM-dd'));

  const totalValue = portfolio.reduce((sum, stock) => sum + stock.totalValue, 0);
  const totalCost = portfolio.reduce((sum, stock) => sum + stock.shares * stock.purchasePrice, 0);
  const totalProfitLoss = totalValue - totalCost;
  const totalProfitLossPercent = totalCost > 0 ? (totalProfitLoss / totalCost) * 100 : 0;

  // Calculate performance metrics
  const winningStocks = portfolio.filter(s => s.profitLoss > 0).length;
  const losingStocks = portfolio.filter(s => s.profitLoss < 0).length;
  const winRate = portfolio.length > 0 ? (winningStocks / portfolio.length) * 100 : 0;

  // Filter transactions by date range
  const filteredTransactions = transactions.filter(t => {
    const txDate = new Date(t.date);
    const start = new Date(startDate);
    const end = new Date(endDate);
    return txDate >= start && txDate <= end;
  });

  const buyTransactions = filteredTransactions.filter(t => t.type === 'buy');
  const sellTransactions = filteredTransactions.filter(t => t.type === 'sell');
  const totalBuyValue = buyTransactions.reduce((sum, t) => sum + t.totalValue, 0);
  const totalSellValue = sellTransactions.reduce((sum, t) => sum + t.totalValue, 0);

  // Generate performance data for charts
  const performanceData = portfolio.map(stock => ({
    symbol: stock.symbol,
    value: stock.totalValue,
    cost: stock.shares * stock.purchasePrice,
    profitLoss: stock.profitLoss,
    profitLossPercent: stock.profitLossPercent,
  }));

  const topPerformers = [...portfolio]
    .sort((a, b) => b.profitLossPercent - a.profitLossPercent)
    .slice(0, 5);

  const worstPerformers = [...portfolio]
    .sort((a, b) => a.profitLossPercent - b.profitLossPercent)
    .slice(0, 5);

  const handleExportPDF = () => {
    const doc = new jsPDF();
    
    // Title
    doc.setFontSize(18);
    doc.text('Portfolio Performance Report', 14, 22);
    doc.setFontSize(11);
    doc.text(`Generated on ${format(new Date(), 'MMMM dd, yyyy')}`, 14, 30);
    doc.text(`Report Period: ${format(new Date(startDate), 'MMM dd, yyyy')} - ${format(new Date(endDate), 'MMM dd, yyyy')}`, 14, 37);
    
    let yPos = 47;
    
    // Summary Section
    doc.setFontSize(12);
    doc.text('Portfolio Summary', 14, yPos);
    doc.setFontSize(10);
    yPos += 7;
    doc.text(`Total Portfolio Value: ${formatCurrency(totalValue)}`, 14, yPos);
    yPos += 7;
    doc.text(`Total Cost Basis: ${formatCurrency(totalCost)}`, 14, yPos);
    yPos += 7;
    doc.text(`Total Profit/Loss: ${formatCurrency(totalProfitLoss)} (${totalProfitLossPercent >= 0 ? '+' : ''}${totalProfitLossPercent.toFixed(2)}%)`, 14, yPos);
    yPos += 7;
    doc.text(`Win Rate: ${winRate.toFixed(1)}% (${winningStocks} winning, ${losingStocks} losing)`, 14, yPos);
    yPos += 10;
    
    // Holdings Table
    doc.setFontSize(12);
    doc.text('Holdings', 14, yPos);
    yPos += 7;
    
    const tableData = portfolio.map(stock => [
      stock.symbol,
      stock.name.substring(0, 20),
      stock.shares.toString(),
      formatCurrency(stock.price),
      formatCurrency(stock.purchasePrice),
      formatCurrency(stock.totalValue),
      formatCurrency(stock.profitLoss),
      `${stock.profitLossPercent >= 0 ? '+' : ''}${stock.profitLossPercent.toFixed(2)}%`,
    ]);
    
    autoTable(doc, {
      startY: yPos,
      head: [['Symbol', 'Name', 'Shares', 'Price', 'Cost', 'Value', 'P/L', 'P/L %']],
      body: tableData,
      theme: 'striped',
      headStyles: { fillColor: [59, 130, 246] },
      styles: { fontSize: 8 },
    });
    
    doc.save(`portfolio-report-${format(new Date(), 'yyyy-MM-dd')}.pdf`);
  };

  const handleExportExcel = () => {
    const workbook = XLSX.utils.book_new();
    
    // Summary Sheet
    const summaryData = [
      ['Portfolio Performance Report'],
      ['Generated on', format(new Date(), 'MMMM dd, yyyy')],
      ['Report Period', `${format(new Date(startDate), 'MMM dd, yyyy')} - ${format(new Date(endDate), 'MMM dd, yyyy')}`],
      [],
      ['Portfolio Summary'],
      ['Total Portfolio Value', totalValue],
      ['Total Cost Basis', totalCost],
      ['Total Profit/Loss', totalProfitLoss],
      ['Total Profit/Loss %', totalProfitLossPercent],
      ['Win Rate', winRate],
      ['Winning Stocks', winningStocks],
      ['Losing Stocks', losingStocks],
    ];
    
    const summarySheet = XLSX.utils.aoa_to_sheet(summaryData);
    XLSX.utils.book_append_sheet(workbook, summarySheet, 'Summary');
    
    // Holdings Sheet
    const holdingsData = portfolio.map(stock => ({
      'Symbol': stock.symbol,
      'Name': stock.name,
      'Shares': stock.shares,
      'Current Price': stock.price,
      'Purchase Price': stock.purchasePrice,
      'Total Value': stock.totalValue,
      'Cost Basis': stock.shares * stock.purchasePrice,
      'Profit/Loss': stock.profitLoss,
      'Profit/Loss %': stock.profitLossPercent,
      'Days Held': stock.daysHeld || 0,
      'Annualized Return %': stock.annualizedReturn || 0,
    }));
    
    const holdingsSheet = XLSX.utils.json_to_sheet(holdingsData);
    XLSX.utils.book_append_sheet(workbook, holdingsSheet, 'Holdings');
    
    // Transactions Sheet
    if (filteredTransactions.length > 0) {
      const transactionsData = filteredTransactions.map(t => ({
        'Date': format(new Date(t.date), 'yyyy-MM-dd'),
        'Type': t.type.toUpperCase(),
        'Symbol': t.symbol,
        'Shares': t.shares,
        'Price': t.price,
        'Total Value': t.totalValue,
      }));
      
      const transactionsSheet = XLSX.utils.json_to_sheet(transactionsData);
      XLSX.utils.book_append_sheet(workbook, transactionsSheet, 'Transactions');
    }
    
    XLSX.writeFile(workbook, `portfolio-report-${format(new Date(), 'yyyy-MM-dd')}.xlsx`);
  };

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-primary-400 to-primary-600 bg-clip-text text-transparent">
            Performance Reports
          </h1>
          <p className="text-gray-400">Generate detailed portfolio performance reports</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleExportPDF}
            className="flex items-center gap-2 px-4 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-300 rounded-lg transition-all"
          >
            <FileText className="w-5 h-5" />
            Export PDF
          </button>
          <button
            onClick={handleExportExcel}
            className="flex items-center gap-2 px-4 py-2 bg-green-500/20 hover:bg-green-500/30 text-green-300 rounded-lg transition-all"
          >
            <Download className="w-5 h-5" />
            Export Excel
          </button>
        </div>
      </div>

      {/* Report Period Selector */}
      <div className="glass p-6 mb-6 rounded-lg">
        <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
          <Calendar className="w-5 h-5 text-primary-400" />
          Report Period
        </h2>
        <div className="flex flex-wrap gap-4 items-end">
          <div className="flex gap-2">
            <button
              onClick={() => {
                setReportType('monthly');
                setStartDate(format(startOfMonth(subMonths(new Date(), 1)), 'yyyy-MM-dd'));
                setEndDate(format(endOfMonth(subMonths(new Date(), 1)), 'yyyy-MM-dd'));
              }}
              className={`px-4 py-2 rounded-lg transition-all ${
                reportType === 'monthly'
                  ? 'bg-primary-500/20 text-primary-300 border border-primary-500/30'
                  : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10'
              }`}
            >
              Last Month
            </button>
            <button
              onClick={() => {
                setReportType('yearly');
                setStartDate(format(subYears(new Date(), 1), 'yyyy-MM-dd'));
                setEndDate(format(new Date(), 'yyyy-MM-dd'));
              }}
              className={`px-4 py-2 rounded-lg transition-all ${
                reportType === 'yearly'
                  ? 'bg-primary-500/20 text-primary-300 border border-primary-500/30'
                  : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10'
              }`}
            >
              Last Year
            </button>
            <button
              onClick={() => setReportType('custom')}
              className={`px-4 py-2 rounded-lg transition-all ${
                reportType === 'custom'
                  ? 'bg-primary-500/20 text-primary-300 border border-primary-500/30'
                  : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10'
              }`}
            >
              Custom
            </button>
          </div>
          {reportType === 'custom' && (
            <div className="flex gap-2">
              <div>
                <label className="block text-xs text-gray-400 mb-1">Start Date</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-primary-500"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">End Date</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-primary-500"
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
        <div className="glass p-6 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Portfolio Value</span>
            <DollarSign className="w-5 h-5 text-primary-400" />
          </div>
          <div className="text-3xl font-bold text-white">{formatCurrency(totalValue)}</div>
        </div>
        <div className="glass p-6 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Total P/L</span>
            <TrendingUp className="w-5 h-5 text-primary-400" />
          </div>
          <div className={`text-3xl font-bold ${totalProfitLoss >= 0 ? 'text-green-400' : 'text-red-400'}`}>
            {formatCurrency(totalProfitLoss)}
          </div>
          <div className={`text-sm mt-1 ${totalProfitLossPercent >= 0 ? 'text-green-400' : 'text-red-400'}`}>
            {totalProfitLossPercent >= 0 ? '+' : ''}{totalProfitLossPercent.toFixed(2)}%
          </div>
        </div>
        <div className="glass p-6 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Win Rate</span>
            <BarChart3 className="w-5 h-5 text-primary-400" />
          </div>
          <div className="text-3xl font-bold text-white">{winRate.toFixed(1)}%</div>
          <div className="text-sm text-gray-400 mt-1">
            {winningStocks}W / {losingStocks}L
          </div>
        </div>
        <div className="glass p-6 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Transactions</span>
            <Calendar className="w-5 h-5 text-primary-400" />
          </div>
          <div className="text-3xl font-bold text-white">{filteredTransactions.length}</div>
          <div className="text-sm text-gray-400 mt-1">
            {buyTransactions.length} buys, {sellTransactions.length} sells
          </div>
        </div>
      </div>

      {/* Performance Chart */}
      <div className="glass p-6 mb-6 rounded-lg">
        <h2 className="text-2xl font-bold mb-4">Portfolio Performance</h2>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={performanceData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
            <XAxis dataKey="symbol" stroke="#9ca3af" />
            <YAxis stroke="#9ca3af" />
            <Tooltip
              contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
              formatter={(value: number) => formatCurrency(value)}
            />
            <Legend />
            <Bar dataKey="cost" fill="#6b7280" name="Cost Basis" />
            <Bar dataKey="value" fill="#3b82f6" name="Current Value" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Top & Worst Performers */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <div className="glass p-6 rounded-lg">
          <h2 className="text-xl font-bold mb-4 text-green-400">Top Performers</h2>
          <div className="space-y-3">
            {topPerformers.map((stock, index) => (
              <div key={stock.symbol} className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                <div className="flex items-center gap-3">
                  <span className="text-gray-400 w-6">#{index + 1}</span>
                  <div>
                    <div className="font-semibold text-white">{stock.symbol}</div>
                    <div className="text-xs text-gray-400">{stock.name}</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-semibold text-green-400">{formatCurrency(stock.profitLoss)}</div>
                  <div className="text-xs text-green-400">
                    {stock.profitLossPercent >= 0 ? '+' : ''}{stock.profitLossPercent.toFixed(2)}%
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="glass p-6 rounded-lg">
          <h2 className="text-xl font-bold mb-4 text-red-400">Worst Performers</h2>
          <div className="space-y-3">
            {worstPerformers.map((stock, index) => (
              <div key={stock.symbol} className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                <div className="flex items-center gap-3">
                  <span className="text-gray-400 w-6">#{index + 1}</span>
                  <div>
                    <div className="font-semibold text-white">{stock.symbol}</div>
                    <div className="text-xs text-gray-400">{stock.name}</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-semibold text-red-400">{formatCurrency(stock.profitLoss)}</div>
                  <div className="text-xs text-red-400">
                    {stock.profitLossPercent >= 0 ? '+' : ''}{stock.profitLossPercent.toFixed(2)}%
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Transaction Summary */}
      {filteredTransactions.length > 0 && (
        <div className="glass p-6 rounded-lg">
          <h2 className="text-2xl font-bold mb-4">Transaction Summary</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div className="p-4 bg-white/5 rounded-lg">
              <div className="text-sm text-gray-400 mb-1">Total Buys</div>
              <div className="text-2xl font-bold text-green-400">{buyTransactions.length}</div>
              <div className="text-sm text-gray-400 mt-1">{formatCurrency(totalBuyValue)}</div>
            </div>
            <div className="p-4 bg-white/5 rounded-lg">
              <div className="text-sm text-gray-400 mb-1">Total Sells</div>
              <div className="text-2xl font-bold text-red-400">{sellTransactions.length}</div>
              <div className="text-sm text-gray-400 mt-1">{formatCurrency(totalSellValue)}</div>
            </div>
            <div className="p-4 bg-white/5 rounded-lg">
              <div className="text-sm text-gray-400 mb-1">Net Cash Flow</div>
              <div className={`text-2xl font-bold ${totalSellValue - totalBuyValue >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                {formatCurrency(totalSellValue - totalBuyValue)}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PerformanceReports;

