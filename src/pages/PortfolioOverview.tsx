import { usePortfolio } from '../context/PortfolioContext';
import { useTransactions } from '../context/TransactionsContext';
import { useCurrency } from '../context/CurrencyContext';
import { getStockQuote } from '../services/api';
import { TrendingUp, TrendingDown, DollarSign, PieChart, RefreshCw, Trash2, Download, Upload, Search, X, FileSpreadsheet, FileText } from 'lucide-react';
import { useState } from 'react';
import { format as formatDate } from 'date-fns';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const PortfolioOverview = () => {
  const { portfolio, refreshPortfolioPrices, removeStock, addStock, updateStock } = usePortfolio();
  const { addTransaction } = useTransactions();
  const { formatCurrency } = useCurrency();
  const [refreshing, setRefreshing] = useState(false);
  const [deletingStock, setDeletingStock] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showImportModal, setShowImportModal] = useState(false);
  const [importData, setImportData] = useState('');
  const [importFormat, setImportFormat] = useState<'json' | 'csv' | 'zerodha' | 'groww' | 'auto'>('auto');
  const [importFile, setImportFile] = useState<File | null>(null);

  const handleDeleteStock = (symbol: string, name: string) => {
    if (window.confirm(`Are you sure you want to remove ${symbol} (${name}) from your portfolio? This action cannot be undone.`)) {
      setDeletingStock(symbol);
      removeStock(symbol, addTransaction);
      setTimeout(() => setDeletingStock(null), 500);
    }
  };

  const totalValue = portfolio.reduce((sum, stock) => sum + stock.totalValue, 0);
  const totalCost = portfolio.reduce((sum, stock) => sum + stock.shares * stock.purchasePrice, 0);
  const totalProfitLoss = totalValue - totalCost;
  const totalProfitLossPercent = totalCost > 0 ? (totalProfitLoss / totalCost) * 100 : 0;

  // Export functions need access to these
  const portfolioForExport = portfolio;
  const totalValueForExport = totalValue;
  const totalCostForExport = totalCost;
  const totalProfitLossForExport = totalProfitLoss;
  const totalProfitLossPercentForExport = totalProfitLossPercent;

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshPortfolioPrices(getStockQuote);
    setRefreshing(false);
  };

  const handleExport = (exportFormat: 'json' | 'excel' | 'pdf' = 'json') => {
    const dateStr = formatDate(new Date(), 'yyyy-MM-dd');
    const { formatCurrency: formatCurrencyForExport } = useCurrency();
    
    if (exportFormat === 'json') {
      const dataStr = JSON.stringify(portfolioForExport, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `cognix-portfolio-${dateStr}.json`;
      link.click();
      URL.revokeObjectURL(url);
    } else if (exportFormat === 'excel') {
      // Prepare Excel data
      const excelData = portfolioForExport.map(stock => ({
        'Symbol': stock.symbol,
        'Name': stock.name,
        'Shares': stock.shares,
        'Current Price': stock.price,
        'Purchase Price': stock.purchasePrice,
        'Purchase Date': stock.purchaseDate ? formatDate(new Date(stock.purchaseDate), 'yyyy-MM-dd') : '',
        'Days Held': stock.daysHeld || 0,
        'Total Value': stock.totalValue,
        'P/L': stock.profitLoss,
        'P/L %': stock.profitLossPercent,
        'Annualized Return %': stock.annualizedReturn || 0,
      }));

      // Add summary row
      excelData.push({
        'Symbol': 'TOTAL',
        'Name': '',
        'Shares': 0,
        'Current Price': 0,
        'Purchase Price': 0,
        'Purchase Date': '',
        'Days Held': 0,
        'Total Value': totalValueForExport,
        'P/L': totalProfitLossForExport,
        'P/L %': totalProfitLossPercentForExport,
        'Annualized Return %': 0,
      });

      const ws = XLSX.utils.json_to_sheet(excelData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Portfolio');
      XLSX.writeFile(wb, `cognix-portfolio-${dateStr}.xlsx`);
    } else if (exportFormat === 'pdf') {
      const doc = new jsPDF();
      
      // Title
      doc.setFontSize(18);
      doc.text('Portfolio Overview', 14, 22);
      doc.setFontSize(11);
      doc.text(`Generated on ${formatDate(new Date(), 'MMMM dd, yyyy')}`, 14, 30);
      
      // Summary
      doc.setFontSize(12);
      doc.text('Summary', 14, 40);
      doc.setFontSize(10);
      let yPos = 47;
      doc.text(`Total Value: ${formatCurrencyForExport(totalValueForExport)}`, 14, yPos);
      yPos += 7;
      doc.text(`Total Cost: ${formatCurrencyForExport(totalCostForExport)}`, 14, yPos);
      yPos += 7;
      doc.text(`Total P/L: ${formatCurrencyForExport(totalProfitLossForExport)} (${totalProfitLossPercentForExport >= 0 ? '+' : ''}${totalProfitLossPercentForExport.toFixed(2)}%)`, 14, yPos);
      yPos += 10;
      
      // Table
      const tableData = portfolioForExport.map(stock => [
        stock.symbol,
        stock.name.substring(0, 20),
        stock.shares.toString(),
        formatCurrencyForExport(stock.price),
        formatCurrencyForExport(stock.purchasePrice),
        formatCurrencyForExport(stock.totalValue),
        formatCurrencyForExport(stock.profitLoss),
        `${stock.profitLossPercent >= 0 ? '+' : ''}${stock.profitLossPercent.toFixed(2)}%`,
      ]);

      autoTable(doc, {
        startY: yPos,
        head: [['Symbol', 'Name', 'Shares', 'Price', 'Purchase', 'Value', 'P/L', 'P/L %']],
        body: tableData,
        theme: 'striped',
        headStyles: { fillColor: [14, 165, 233] },
        styles: { fontSize: 8 },
        margin: { top: yPos },
      });

      doc.save(`cognix-portfolio-${dateStr}.pdf`);
    }
  };

  const parseCSV = (csvText: string, csvFormat: 'zerodha' | 'groww' | 'auto'): any[] => {
    const lines = csvText.split('\n').filter(line => line.trim());
    if (lines.length < 2) return [];

    const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
    const stocks: any[] = [];

    // Auto-detect format
    let detectedFormat: 'zerodha' | 'groww' | 'generic' = 'generic';
    if (csvFormat === 'auto' || csvFormat === 'zerodha') {
      const zerodhaHeaders = ['symbol', 'quantity', 'average price', 'ltp', 'pnl'];
      if (zerodhaHeaders.some(h => headers.some(header => header.includes(h)))) {
        detectedFormat = 'zerodha';
      }
    }
    if (csvFormat === 'auto' || csvFormat === 'groww') {
      const growwHeaders = ['stock', 'quantity', 'avg price', 'current price'];
      if (growwHeaders.some(h => headers.some(header => header.includes(h)))) {
        detectedFormat = 'groww';
      }
    }

    // Find column indices
    const getColumnIndex = (possibleNames: string[]): number => {
      return headers.findIndex(h => possibleNames.some(name => h.includes(name.toLowerCase())));
    };

    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map(v => v.trim().replace(/"/g, ''));
      
      let symbol = '';
      let shares = 0;
      let purchasePrice = 0;
      let purchaseDate = new Date().toISOString().split('T')[0];

      if (detectedFormat === 'zerodha') {
        const symbolIdx = getColumnIndex(['symbol', 'tradingsymbol', 'instrument']);
        const qtyIdx = getColumnIndex(['quantity', 'qty', 'qty.', 'net qty']);
        const avgPriceIdx = getColumnIndex(['average price', 'avg price', 'avg. price', 'average_price']);
        
        symbol = symbolIdx >= 0 ? values[symbolIdx] : '';
        shares = qtyIdx >= 0 ? parseFloat(values[qtyIdx]) || 0 : 0;
        purchasePrice = avgPriceIdx >= 0 ? parseFloat(values[avgPriceIdx]) || 0 : 0;
      } else if (detectedFormat === 'groww') {
        const symbolIdx = getColumnIndex(['stock', 'symbol', 'tradingsymbol']);
        const qtyIdx = getColumnIndex(['quantity', 'qty', 'qty.']);
        const avgPriceIdx = getColumnIndex(['avg price', 'average price', 'avg. price']);
        
        symbol = symbolIdx >= 0 ? values[symbolIdx] : '';
        shares = qtyIdx >= 0 ? parseFloat(values[qtyIdx]) || 0 : 0;
        purchasePrice = avgPriceIdx >= 0 ? parseFloat(values[avgPriceIdx]) || 0 : 0;
      } else {
        // Generic CSV - try common column names
        const symbolIdx = getColumnIndex(['symbol', 'ticker', 'stock', 'instrument', 'tradingsymbol']);
        const qtyIdx = getColumnIndex(['quantity', 'qty', 'shares', 'qty.', 'net qty']);
        const priceIdx = getColumnIndex(['price', 'purchase price', 'avg price', 'average price', 'cost price', 'buy price']);
        const dateIdx = getColumnIndex(['date', 'purchase date', 'buy date', 'transaction date']);
        
        symbol = symbolIdx >= 0 ? values[symbolIdx] : '';
        shares = qtyIdx >= 0 ? parseFloat(values[qtyIdx]) || 0 : 0;
        purchasePrice = priceIdx >= 0 ? parseFloat(values[priceIdx]) || 0 : 0;
        if (dateIdx >= 0 && values[dateIdx]) {
          // Try to parse date in various formats
          const dateStr = values[dateIdx];
          const dateMatch = dateStr.match(/(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})/);
          if (dateMatch) {
            purchaseDate = `${dateMatch[1]}-${dateMatch[2].padStart(2, '0')}-${dateMatch[3].padStart(2, '0')}`;
          }
        }
      }

      // Clean symbol (remove exchange suffix if present, e.g., "RELIANCE-BSE" -> "RELIANCE")
      symbol = symbol.split('-')[0].split(':')[0].trim().toUpperCase();

      if (symbol && shares > 0 && purchasePrice > 0) {
        stocks.push({
          symbol,
          shares,
          purchasePrice,
          purchaseDate,
        });
      }
    }

    return stocks;
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setImportFile(file);
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      setImportData(text);
      // Auto-detect format
      if (file.name.toLowerCase().includes('zerodha')) {
        setImportFormat('zerodha');
      } else if (file.name.toLowerCase().includes('groww')) {
        setImportFormat('groww');
      } else if (file.name.endsWith('.csv')) {
        setImportFormat('csv');
      } else {
        setImportFormat('auto');
      }
    };
    reader.readAsText(file);
  };

  const handleImport = async () => {
    try {
      let stocks: any[] = [];

      if (importFile?.name.endsWith('.csv') || importFormat === 'csv' || importFormat === 'zerodha' || importFormat === 'groww') {
        // CSV import
        stocks = parseCSV(importData, (importFormat === 'auto' || importFormat === 'csv' || importFormat === 'zerodha' || importFormat === 'groww') ? (importFormat === 'auto' ? 'auto' : importFormat === 'csv' ? 'auto' : importFormat) : 'auto');
        
        if (stocks.length === 0) {
          alert('No valid stocks found in CSV. Please check the format.\n\nExpected columns: Symbol, Quantity, Average Price (or similar)');
          return;
        }

        // Fetch current prices for all stocks
        const stocksWithPrices = await Promise.all(
          stocks.map(async (stock) => {
            try {
              const quote = await getStockQuote(stock.symbol);
              if (quote && quote.price > 0) {
                const totalValue = stock.shares * quote.price;
                const profitLoss = totalValue - (stock.shares * stock.purchasePrice);
                const profitLossPercent = ((quote.price - stock.purchasePrice) / stock.purchasePrice) * 100;
                
                const purchaseDateObj = new Date(stock.purchaseDate);
                const today = new Date();
                const daysHeld = Math.floor((today.getTime() - purchaseDateObj.getTime()) / (1000 * 60 * 60 * 24));
                const yearsHeld = daysHeld / 365;
                const annualizedReturn = yearsHeld > 0 
                  ? (Math.pow(1 + profitLossPercent / 100, 1 / yearsHeld) - 1) * 100 
                  : profitLossPercent;

                return {
                  symbol: stock.symbol,
                  name: stock.symbol, // Will be updated when price refreshes
                  price: quote.price,
                  change: quote.change,
                  changePercent: quote.changePercent,
                  volume: quote.volume,
                  shares: stock.shares,
                  purchasePrice: stock.purchasePrice,
                  purchaseDate: stock.purchaseDate,
                  totalValue,
                  profitLoss,
                  profitLossPercent,
                  daysHeld,
                  annualizedReturn,
                };
              }
            } catch (error) {
              console.error(`Error fetching price for ${stock.symbol}:`, error);
            }
            return null;
          })
        );

        const validStocks = stocksWithPrices.filter(Boolean);
        validStocks.forEach(stock => {
          if (stock) {
            addStock(stock, addTransaction);
          }
        });

        alert(`Successfully imported ${validStocks.length} stocks from CSV!`);
      } else {
        // JSON import
        const parsed = JSON.parse(importData);
        if (Array.isArray(parsed)) {
          parsed.forEach(stock => {
            if (stock.symbol && stock.shares && stock.purchasePrice) {
              addStock(stock, addTransaction);
            }
          });
          alert('Portfolio imported successfully!');
        } else {
          alert('Invalid portfolio format');
          return;
        }
      }

      setShowImportModal(false);
      setImportData('');
      setImportFile(null);
    } catch (error) {
      console.error('Import error:', error);
      alert('Error importing portfolio. Please check the file format.\n\nFor CSV: Ensure columns include Symbol, Quantity, and Average Price');
    }
  };

  const filteredPortfolio = portfolio.filter(stock =>
    stock.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
    stock.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (portfolio.length === 0) {
    return (
      <div className="max-w-4xl mx-auto text-center py-20">
        <PieChart className="w-16 h-16 text-gray-600 mx-auto mb-4" />
        <h2 className="text-2xl font-bold mb-2">No Stocks in Portfolio</h2>
        <p className="text-gray-400 mb-6">Start by adding stocks to your portfolio</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-8 flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-primary-400 to-primary-600 bg-clip-text text-transparent">
            Portfolio Overview
          </h1>
          <p className="text-gray-400">Monitor your investment performance</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative group">
            <button
              onClick={() => handleExport('json')}
              className="flex items-center gap-2 px-4 py-2 bg-green-500/20 hover:bg-green-500/30 text-green-300 rounded-lg transition-all"
              title="Export Portfolio"
            >
              <Download className="w-4 h-4" />
              Export
            </button>
            <div className="absolute right-0 top-full mt-2 glass p-2 rounded-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50 min-w-[150px]">
              <button
                onClick={() => handleExport('json')}
                className="w-full text-left px-3 py-2 hover:bg-white/10 rounded text-sm flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                JSON
              </button>
              <button
                onClick={() => handleExport('excel')}
                className="w-full text-left px-3 py-2 hover:bg-white/10 rounded text-sm flex items-center gap-2"
              >
                <FileSpreadsheet className="w-4 h-4" />
                Excel
              </button>
              <button
                onClick={() => handleExport('pdf')}
                className="w-full text-left px-3 py-2 hover:bg-white/10 rounded text-sm flex items-center gap-2"
              >
                <FileText className="w-4 h-4" />
                PDF
              </button>
            </div>
          </div>
          <button
            onClick={() => setShowImportModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 rounded-lg transition-all"
            title="Import Portfolio"
          >
            <Upload className="w-4 h-4" />
            Import
          </button>
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="flex items-center gap-2 px-4 py-2 bg-primary-500/20 hover:bg-primary-500/30 text-primary-300 rounded-lg transition-all disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="mb-6 glass p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search by symbol or name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-10 py-2 bg-white/5 border border-white/10 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-primary-500"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        {searchQuery && (
          <p className="mt-2 text-sm text-gray-400">
            Showing {filteredPortfolio.length} of {portfolio.length} stocks
          </p>
        )}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="glass p-6 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Total Value</span>
            <DollarSign className="w-5 h-5 text-primary-400" />
          </div>
          <div className="text-3xl font-bold text-white">{formatCurrency(totalValue)}</div>
        </div>

        <div className="glass p-6 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Total Cost</span>
            <DollarSign className="w-5 h-5 text-gray-400" />
          </div>
          <div className="text-3xl font-bold text-white">{formatCurrency(totalCost)}</div>
        </div>

        <div className="glass p-6 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Total P/L</span>
            {totalProfitLoss >= 0 ? (
              <TrendingUp className="w-5 h-5 text-green-400" />
            ) : (
              <TrendingDown className="w-5 h-5 text-red-400" />
            )}
          </div>
          <div className={`text-3xl font-bold ${totalProfitLoss >= 0 ? 'text-green-400' : 'text-red-400'}`}>
            {formatCurrency(totalProfitLoss)}
          </div>
        </div>

        <div className="glass p-6 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Total P/L %</span>
            {totalProfitLossPercent >= 0 ? (
              <TrendingUp className="w-5 h-5 text-green-400" />
            ) : (
              <TrendingDown className="w-5 h-5 text-red-400" />
            )}
          </div>
          <div className={`text-3xl font-bold ${totalProfitLossPercent >= 0 ? 'text-green-400' : 'text-red-400'}`}>
            {totalProfitLossPercent >= 0 ? '+' : ''}{totalProfitLossPercent.toFixed(2)}%
          </div>
        </div>
      </div>

      {/* Portfolio Table */}
      <div className="glass p-6">
        <h2 className="text-2xl font-bold mb-6">Holdings</h2>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/10">
                <th className="text-left py-3 px-4 text-gray-400 font-semibold">Symbol</th>
                <th className="text-left py-3 px-4 text-gray-400 font-semibold">Name</th>
                <th className="text-right py-3 px-4 text-gray-400 font-semibold">Shares</th>
                <th className="text-right py-3 px-4 text-gray-400 font-semibold">Current Price</th>
                <th className="text-right py-3 px-4 text-gray-400 font-semibold">Purchase Price</th>
                <th className="text-right py-3 px-4 text-gray-400 font-semibold">Purchase Date</th>
                <th className="text-right py-3 px-4 text-gray-400 font-semibold">Days Held</th>
                <th className="text-right py-3 px-4 text-gray-400 font-semibold">Total Value</th>
                <th className="text-right py-3 px-4 text-gray-400 font-semibold">P/L</th>
                <th className="text-right py-3 px-4 text-gray-400 font-semibold">P/L %</th>
                <th className="text-right py-3 px-4 text-gray-400 font-semibold">Annualized Return</th>
                <th className="text-right py-3 px-4 text-gray-400 font-semibold">Price Target</th>
                <th className="text-center py-3 px-4 text-gray-400 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredPortfolio.map((stock) => (
                <tr 
                  key={stock.symbol} 
                  className={`border-b border-white/5 hover:bg-white/5 transition-colors ${deletingStock === stock.symbol ? 'opacity-50' : ''}`}
                >
                  <td className="py-4 px-4">
                    <span className="font-bold text-white">{stock.symbol}</span>
                  </td>
                  <td className="py-4 px-4 text-gray-300">{stock.name}</td>
                  <td className="py-4 px-4 text-right text-white">{stock.shares}</td>
                  <td className="py-4 px-4 text-right text-white">{formatCurrency(stock.price)}</td>
                  <td className="py-4 px-4 text-right text-gray-300">{formatCurrency(stock.purchasePrice)}</td>
                  <td className="py-4 px-4 text-right text-gray-300">
                    {stock.purchaseDate ? formatDate(new Date(stock.purchaseDate), 'MMM dd, yyyy') : 'N/A'}
                  </td>
                  <td className="py-4 px-4 text-right text-gray-300">
                    {stock.daysHeld !== undefined ? `${stock.daysHeld} days` : 'N/A'}
                  </td>
                  <td className="py-4 px-4 text-right text-white font-semibold">
                    {formatCurrency(stock.totalValue)}
                  </td>
                  <td className={`py-4 px-4 text-right font-semibold ${stock.profitLoss >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {formatCurrency(stock.profitLoss)}
                  </td>
                  <td className={`py-4 px-4 text-right font-semibold ${stock.profitLossPercent >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {stock.profitLossPercent >= 0 ? '+' : ''}{stock.profitLossPercent.toFixed(2)}%
                  </td>
                  <td className={`py-4 px-4 text-right font-semibold ${stock.annualizedReturn && stock.annualizedReturn >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {stock.annualizedReturn !== undefined 
                      ? `${stock.annualizedReturn >= 0 ? '+' : ''}${stock.annualizedReturn.toFixed(2)}%`
                      : 'N/A'}
                  </td>
                  <td className="py-4 px-4 text-right">
                    {stock.priceTarget ? (
                      <div className="flex flex-col items-end">
                        <span className="text-white">{formatCurrency(stock.priceTarget)}</span>
                        {stock.price && (
                          <span className={`text-xs ${
                            stock.price >= stock.priceTarget ? 'text-green-400' : 'text-yellow-400'
                          }`}>
                            {stock.price >= stock.priceTarget ? '✓ Reached' : `${((stock.price / stock.priceTarget) * 100).toFixed(1)}%`}
                          </span>
                        )}
                        <button
                          onClick={() => {
                            const target = prompt(`Update price target for ${stock.symbol} (current: ${stock.priceTarget ? formatCurrency(stock.priceTarget) : 'N/A'}):`);
                            if (target !== null) {
                              if (target === '') {
                                const updatedPortfolio = portfolio.map(s =>
                                  s.symbol === stock.symbol
                                    ? { ...s, priceTarget: undefined, priceTargetDate: undefined }
                                    : s
                                );
                                localStorage.setItem('cognix-portfolio', JSON.stringify(updatedPortfolio));
                                window.location.reload();
                              } else if (!isNaN(parseFloat(target)) && parseFloat(target) > 0) {
                                const updatedPortfolio = portfolio.map(s =>
                                  s.symbol === stock.symbol
                                    ? { ...s, priceTarget: parseFloat(target), priceTargetDate: new Date().toISOString() }
                                    : s
                                );
                                localStorage.setItem('cognix-portfolio', JSON.stringify(updatedPortfolio));
                                window.location.reload();
                              }
                            }
                          }}
                          className="text-xs text-gray-400 hover:text-gray-300 underline mt-1"
                        >
                          Edit
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => {
                          const target = prompt(`Set price target for ${stock.symbol}:`);
                          if (target && !isNaN(parseFloat(target)) && parseFloat(target) > 0) {
                            const updatedPortfolio = portfolio.map(s =>
                              s.symbol === stock.symbol
                                ? { ...s, priceTarget: parseFloat(target), priceTargetDate: new Date().toISOString() }
                                : s
                            );
                            localStorage.setItem('cognix-portfolio', JSON.stringify(updatedPortfolio));
                            window.location.reload();
                          }
                        }}
                        className="text-xs text-primary-400 hover:text-primary-300 underline"
                      >
                        Set Target
                      </button>
                    )}
                  </td>
                  <td className="py-4 px-4 text-center">
                    <button
                      onClick={() => handleDeleteStock(stock.symbol, stock.name)}
                      disabled={deletingStock === stock.symbol}
                      className="p-2 text-red-400 hover:text-red-300 hover:bg-red-500/20 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                      title="Remove from portfolio"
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

      {/* Allocation Chart */}
      <div className="glass p-6 mt-6">
        <h2 className="text-2xl font-bold mb-6">Portfolio Allocation</h2>
        <div className="space-y-4">
          {portfolio.map((stock) => {
            const allocation = (stock.totalValue / totalValue) * 100;
            return (
              <div key={stock.symbol}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <span className="font-semibold text-white">{stock.symbol}</span>
                    <span className="text-sm text-gray-400">{stock.name}</span>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold text-white">{allocation.toFixed(2)}%</div>
                    <div className="text-sm text-gray-400">{formatCurrency(stock.totalValue)}</div>
                  </div>
                </div>
                <div className="w-full bg-white/5 rounded-full h-2">
                  <div
                    className="bg-gradient-to-r from-primary-500 to-primary-600 h-2 rounded-full transition-all"
                    style={{ width: `${allocation}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Import Modal */}
      {showImportModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="glass p-6 rounded-lg max-w-2xl w-full mx-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold">Import Portfolio</h3>
              <button
                onClick={() => {
                  setShowImportModal(false);
                  setImportData('');
                  setImportFile(null);
                  setImportFormat('auto');
                }}
                className="text-gray-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="mb-4">
              <label className="block text-sm text-gray-400 mb-2">Import Format</label>
              <div className="flex gap-2 flex-wrap">
                <button
                  onClick={() => setImportFormat('auto')}
                  className={`px-3 py-1 rounded-lg text-sm transition-all ${
                    importFormat === 'auto'
                      ? 'bg-primary-500 text-white'
                      : 'bg-white/5 text-gray-300 hover:bg-white/10'
                  }`}
                >
                  Auto-detect
                </button>
                <button
                  onClick={() => setImportFormat('zerodha')}
                  className={`px-3 py-1 rounded-lg text-sm transition-all ${
                    importFormat === 'zerodha'
                      ? 'bg-primary-500 text-white'
                      : 'bg-white/5 text-gray-300 hover:bg-white/10'
                  }`}
                >
                  Zerodha CSV
                </button>
                <button
                  onClick={() => setImportFormat('groww')}
                  className={`px-3 py-1 rounded-lg text-sm transition-all ${
                    importFormat === 'groww'
                      ? 'bg-primary-500 text-white'
                      : 'bg-white/5 text-gray-300 hover:bg-white/10'
                  }`}
                >
                  Groww CSV
                </button>
                <button
                  onClick={() => setImportFormat('csv')}
                  className={`px-3 py-1 rounded-lg text-sm transition-all ${
                    importFormat === 'csv'
                      ? 'bg-primary-500 text-white'
                      : 'bg-white/5 text-gray-300 hover:bg-white/10'
                  }`}
                >
                  Generic CSV
                </button>
                <button
                  onClick={() => setImportFormat('json')}
                  className={`px-3 py-1 rounded-lg text-sm transition-all ${
                    importFormat === 'json'
                      ? 'bg-primary-500 text-white'
                      : 'bg-white/5 text-gray-300 hover:bg-white/10'
                  }`}
                >
                  JSON
                </button>
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-sm text-gray-400 mb-2">Upload File</label>
              <input
                type="file"
                accept=".csv,.json"
                onChange={handleFileUpload}
                className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm focus:outline-none focus:border-primary-500"
              />
              {importFile && (
                <p className="text-xs text-gray-400 mt-1">Selected: {importFile.name}</p>
              )}
            </div>

            <p className="text-sm text-gray-400 mb-2">
              {importFormat === 'json' 
                ? 'Paste your portfolio JSON data below:'
                : 'Or paste your CSV data below (will auto-detect format):'}
            </p>
            <p className="text-xs text-gray-500 mb-2">
              {importFormat === 'zerodha' && 'Expected columns: Symbol, Quantity, Average Price'}
              {importFormat === 'groww' && 'Expected columns: Stock, Quantity, Avg Price'}
              {importFormat === 'csv' && 'Expected columns: Symbol, Quantity, Price (or similar)'}
              {importFormat === 'json' && 'Format: [{"symbol": "AAPL", "shares": 10, "purchasePrice": 150, ...}]'}
              {importFormat === 'auto' && 'Will auto-detect Zerodha, Groww, or generic CSV format'}
            </p>
            <textarea
              value={importData}
              onChange={(e) => setImportData(e.target.value)}
              className="w-full h-64 p-4 bg-white/5 border border-white/10 rounded-lg text-white font-mono text-sm focus:outline-none focus:border-primary-500"
              placeholder={
                importFormat === 'json'
                  ? '[{"symbol": "AAPL", "name": "Apple Inc.", "shares": 10, "purchasePrice": 150, "purchaseDate": "2024-01-01"}]'
                  : 'Symbol,Quantity,Average Price\nAAPL,10,150.00\nMSFT,5,300.00'
              }
            />
            <div className="flex gap-2 mt-4">
              <button
                onClick={handleImport}
                className="flex-1 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition-all"
              >
                Import
              </button>
              <button
                onClick={() => {
                  setShowImportModal(false);
                  setImportData('');
                  setImportFile(null);
                  setImportFormat('auto');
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

export default PortfolioOverview;

