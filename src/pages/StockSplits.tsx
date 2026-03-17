import { useState, useEffect } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { useCurrency } from '../context/CurrencyContext';
import { Scissors, TrendingUp, Calendar, AlertCircle } from 'lucide-react';
import { format } from 'date-fns';

interface StockSplit {
  symbol: string;
  name: string;
  splitDate: string;
  splitRatio: string; // e.g., "2:1", "3:2"
  ratioFrom: number;
  ratioTo: number;
  adjustedPrice: number;
  originalPrice: number;
  impact: 'upcoming' | 'historical';
}

const StockSplits = () => {
  const { portfolio } = usePortfolio();
  const { formatCurrency } = useCurrency();
  const [splits, setSplits] = useState<StockSplit[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'upcoming' | 'historical'>('all');

  useEffect(() => {
    const fetchSplits = async () => {
      if (portfolio.length === 0) {
        setSplits([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        // Generate mock split data - In production, fetch from API
        const mockSplits: StockSplit[] = portfolio.map((stock, index) => {
          // Some stocks have upcoming splits, some have historical
          const hasUpcoming = index % 3 === 0;
          const daysOffset = hasUpcoming ? index * 10 : -(index * 30);
          const splitDate = new Date();
          splitDate.setDate(splitDate.getDate() + daysOffset);
          
          // Common split ratios
          const ratios = [
            { from: 2, to: 1, display: '2:1' },
            { from: 3, to: 2, display: '3:2' },
            { from: 4, to: 1, display: '4:1' },
            { from: 3, to: 1, display: '3:1' },
          ];
          const ratio = ratios[index % ratios.length];
          
          const originalPrice = stock.price;
          const adjustedPrice = (originalPrice * ratio.to) / ratio.from;
          
          return {
            symbol: stock.symbol,
            name: stock.name,
            splitDate: splitDate.toISOString(),
            splitRatio: ratio.display,
            ratioFrom: ratio.from,
            ratioTo: ratio.to,
            adjustedPrice,
            originalPrice,
            impact: hasUpcoming ? 'upcoming' : 'historical',
          };
        });

        // Sort by date (upcoming first, then historical)
        mockSplits.sort((a, b) => {
          const dateA = new Date(a.splitDate).getTime();
          const dateB = new Date(b.splitDate).getTime();
          const now = Date.now();
          
          // Upcoming splits first
          if (dateA > now && dateB <= now) return -1;
          if (dateA <= now && dateB > now) return 1;
          
          // Then sort by date
          return dateB - dateA;
        });

        setSplits(mockSplits);
      } catch (error) {
        console.error('Error fetching stock splits:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchSplits();
  }, [portfolio]);

  const filteredSplits = splits.filter(split => {
    if (filter === 'upcoming') return split.impact === 'upcoming';
    if (filter === 'historical') return split.impact === 'historical';
    return true;
  });

  const upcomingSplits = splits.filter(s => s.impact === 'upcoming');
  const historicalSplits = splits.filter(s => s.impact === 'historical');

  const calculatePortfolioImpact = (split: StockSplit) => {
    const stock = portfolio.find(s => s.symbol === split.symbol);
    if (!stock) return null;

    // Calculate new share count after split
    const newShares = stock.shares * (split.ratioFrom / split.ratioTo);
    const shareIncrease = newShares - stock.shares;
    const valueChange = (newShares * split.adjustedPrice) - (stock.shares * stock.price);

    return {
      currentShares: stock.shares,
      newShares,
      shareIncrease,
      currentValue: stock.shares * stock.price,
      newValue: newShares * split.adjustedPrice,
      valueChange,
    };
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-400">Loading stock splits...</div>
      </div>
    );
  }

  if (portfolio.length === 0) {
    return (
      <div className="text-center py-12">
        <Scissors className="w-16 h-16 text-gray-400 mx-auto mb-4" />
        <p className="text-gray-400">No portfolio data available</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-primary-400 to-primary-600 bg-clip-text text-transparent">
          Stock Splits
        </h1>
        <p className="text-gray-400">Track upcoming and historical stock splits in your portfolio</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <div className="glass p-6 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Upcoming Splits</span>
            <Calendar className="w-5 h-5 text-primary-400" />
          </div>
          <div className="text-3xl font-bold text-white">{upcomingSplits.length}</div>
          <div className="text-sm text-gray-400 mt-1">In next 90 days</div>
        </div>
        <div className="glass p-6 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Historical Splits</span>
            <TrendingUp className="w-5 h-5 text-primary-400" />
          </div>
          <div className="text-3xl font-bold text-white">{historicalSplits.length}</div>
          <div className="text-sm text-gray-400 mt-1">Past splits</div>
        </div>
        <div className="glass p-6 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Total Splits</span>
            <Scissors className="w-5 h-5 text-primary-400" />
          </div>
          <div className="text-3xl font-bold text-white">{splits.length}</div>
          <div className="text-sm text-gray-400 mt-1">All time</div>
        </div>
      </div>

      {/* Filter Buttons */}
      <div className="glass p-4 mb-6 rounded-lg flex gap-2">
        {(['all', 'upcoming', 'historical'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-lg transition-all capitalize ${
              filter === f
                ? 'bg-primary-500/20 text-primary-300 border border-primary-500/30'
                : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Splits Table */}
      <div className="glass rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-white/5">
              <tr>
                <th className="text-left py-3 px-4 text-gray-400 font-semibold">Symbol</th>
                <th className="text-left py-3 px-4 text-gray-400 font-semibold">Split Date</th>
                <th className="text-center py-3 px-4 text-gray-400 font-semibold">Split Ratio</th>
                <th className="text-right py-3 px-4 text-gray-400 font-semibold">Original Price</th>
                <th className="text-right py-3 px-4 text-gray-400 font-semibold">Adjusted Price</th>
                <th className="text-right py-3 px-4 text-gray-400 font-semibold">Current Shares</th>
                <th className="text-right py-3 px-4 text-gray-400 font-semibold">New Shares</th>
                <th className="text-right py-3 px-4 text-gray-400 font-semibold">Impact</th>
                <th className="text-center py-3 px-4 text-gray-400 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredSplits.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-8 text-gray-400">
                    No splits found
                  </td>
                </tr>
              ) : (
                filteredSplits.map((split) => {
                  const impact = calculatePortfolioImpact(split);
                  const isUpcoming = split.impact === 'upcoming';
                  const splitDate = new Date(split.splitDate);
                  const isToday = format(splitDate, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd');

                  return (
                    <tr key={`${split.symbol}-${split.splitDate}`} className="border-t border-white/5 hover:bg-white/5">
                      <td className="py-4 px-4">
                        <div>
                          <div className="font-semibold text-white">{split.symbol}</div>
                          <div className="text-xs text-gray-400">{split.name}</div>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-gray-400" />
                          <span className={isToday ? 'text-primary-400 font-semibold' : 'text-white'}>
                            {format(splitDate, 'MMM dd, yyyy')}
                          </span>
                        </div>
                      </td>
                      <td className="py-4 px-4 text-center">
                        <span className="px-3 py-1 bg-primary-500/20 text-primary-300 rounded-lg font-semibold">
                          {split.splitRatio}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-right text-white">
                        {formatCurrency(split.originalPrice)}
                      </td>
                      <td className="py-4 px-4 text-right text-white">
                        {formatCurrency(split.adjustedPrice)}
                      </td>
                      <td className="py-4 px-4 text-right text-gray-300">
                        {impact ? impact.currentShares.toFixed(2) : 'N/A'}
                      </td>
                      <td className="py-4 px-4 text-right">
                        {impact ? (
                          <span className="text-green-400 font-semibold">
                            {impact.newShares.toFixed(2)}
                          </span>
                        ) : (
                          'N/A'
                        )}
                      </td>
                      <td className="py-4 px-4 text-right">
                        {impact ? (
                          <div>
                            <div className={`font-semibold ${impact.valueChange >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                              {formatCurrency(impact.valueChange)}
                            </div>
                            <div className="text-xs text-gray-400">
                              {impact.shareIncrease > 0 ? '+' : ''}{impact.shareIncrease.toFixed(2)} shares
                            </div>
                          </div>
                        ) : (
                          <span className="text-gray-400">N/A</span>
                        )}
                      </td>
                      <td className="py-4 px-4 text-center">
                        {isUpcoming ? (
                          <span className="px-3 py-1 bg-yellow-500/20 text-yellow-300 rounded-lg text-xs font-semibold">
                            Upcoming
                          </span>
                        ) : (
                          <span className="px-3 py-1 bg-gray-500/20 text-gray-300 rounded-lg text-xs font-semibold">
                            Historical
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Info Box */}
      {upcomingSplits.length > 0 && (
        <div className="glass p-6 mt-6 rounded-lg border border-yellow-500/30 bg-yellow-500/10">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-yellow-400 mt-0.5" />
            <div>
              <div className="font-semibold text-yellow-400 mb-1">Upcoming Stock Splits</div>
              <div className="text-sm text-gray-300">
                Stock splits increase the number of shares you own while proportionally reducing the price per share.
                Your total portfolio value remains the same, but you'll own more shares at a lower price per share.
                This can make stocks more accessible to smaller investors and potentially increase liquidity.
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StockSplits;

