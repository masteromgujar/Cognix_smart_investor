import { useState, useEffect } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { useCurrency } from '../context/CurrencyContext';
import { EarningsEvent } from '../types';
import { Calendar, TrendingUp, TrendingDown, AlertCircle, CheckCircle2, Clock } from 'lucide-react';
import { format, isAfter, isBefore, addDays, startOfWeek, endOfWeek, eachDayOfInterval } from 'date-fns';

const EarningsCalendar = () => {
  const { portfolio } = usePortfolio();
  const { formatCurrency } = useCurrency();
  const [earnings, setEarnings] = useState<EarningsEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [viewMode, setViewMode] = useState<'upcoming' | 'all' | 'reported'>('upcoming');
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());

  // Mock earnings data - In production, this would come from an API
  useEffect(() => {
    const fetchEarnings = async () => {
      setLoading(true);
      try {
        // Generate mock earnings data for portfolio stocks
        const mockEarnings: EarningsEvent[] = portfolio.map((stock, index) => {
          // Mix of past and future dates for variety
          const daysOffset = (index % 3 === 0) ? -(index * 5) : (index * 7); // Some past, some future
          const reportDate = addDays(new Date(), daysOffset);
          const fiscalDateEnding = addDays(reportDate, -30);
          const today = new Date();
          today.setHours(0, 0, 0, 0); // Reset time to start of day for accurate comparison
          const reportDateOnly = new Date(reportDate);
          reportDateOnly.setHours(0, 0, 0, 0);
          const isReported = reportDateOnly < today;
          
          return {
            symbol: stock.symbol,
            name: stock.name,
            reportDate: reportDate.toISOString(),
            fiscalDateEnding: fiscalDateEnding.toISOString(),
            estimatedEPS: Math.random() * 5 + 0.5,
            reportedEPS: isReported ? Math.random() * 5 + 0.5 : undefined,
            surprise: isReported ? (Math.random() - 0.5) * 0.5 : undefined,
            surprisePercent: isReported ? (Math.random() - 0.5) * 20 : undefined,
            status: isReported ? 'reported' : 'upcoming',
          };
        });

        // Sort by date
        mockEarnings.sort((a, b) => 
          new Date(a.reportDate).getTime() - new Date(b.reportDate).getTime()
        );

        setEarnings(mockEarnings);
      } catch (error) {
        console.error('Error fetching earnings:', error);
      } finally {
        setLoading(false);
      }
    };

    if (portfolio.length > 0) {
      fetchEarnings();
    } else {
      setEarnings([]);
    }
  }, [portfolio]);

  const filteredEarnings = earnings.filter(earning => {
    if (viewMode === 'upcoming') {
      return earning.status === 'upcoming';
    } else if (viewMode === 'reported') {
      return earning.status === 'reported';
    }
    return true;
  });

  const upcomingEarnings = earnings.filter(e => e.status === 'upcoming');
  const reportedEarnings = earnings.filter(e => e.status === 'reported');
  const nextEarnings = upcomingEarnings.length > 0 ? upcomingEarnings[0] : null;

  // Group earnings by week
  const earningsByWeek: { [key: string]: EarningsEvent[] } = {};
  filteredEarnings.forEach(earning => {
    const date = new Date(earning.reportDate);
    const weekStart = startOfWeek(date, { weekStartsOn: 1 });
    const weekKey = format(weekStart, 'yyyy-MM-dd');
    if (!earningsByWeek[weekKey]) {
      earningsByWeek[weekKey] = [];
    }
    earningsByWeek[weekKey].push(earning);
  });

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-primary-400 to-primary-600 bg-clip-text text-transparent">
          Earnings Calendar
        </h1>
        <p className="text-gray-400">Track upcoming and historical earnings for your portfolio</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <div className="glass p-6 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Upcoming Earnings</span>
            <Clock className="w-5 h-5 text-primary-400" />
          </div>
          <div className="text-3xl font-bold text-white">{upcomingEarnings.length}</div>
          <p className="text-xs text-gray-400 mt-2">Next 30 days</p>
        </div>
        <div className="glass p-6 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Reported Earnings</span>
            <CheckCircle2 className="w-5 h-5 text-green-400" />
          </div>
          <div className="text-3xl font-bold text-white">{reportedEarnings.length}</div>
          <p className="text-xs text-gray-400 mt-2">Past 30 days</p>
        </div>
        <div className="glass p-6 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Next Earnings</span>
            <Calendar className="w-5 h-5 text-primary-400" />
          </div>
          <div className="text-2xl font-bold text-white">
            {nextEarnings ? format(new Date(nextEarnings.reportDate), 'MMM dd') : 'N/A'}
          </div>
          <p className="text-xs text-gray-400 mt-2">
            {nextEarnings ? nextEarnings.symbol : 'No upcoming earnings'}
          </p>
        </div>
      </div>

      {/* View Mode Tabs */}
      <div className="glass p-4 mb-6 rounded-lg">
        <div className="flex gap-2">
          <button
            onClick={() => setViewMode('upcoming')}
            className={`px-4 py-2 rounded-lg transition-all ${
              viewMode === 'upcoming'
                ? 'bg-primary-500/20 text-primary-300 border border-primary-500/30'
                : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
          >
            Upcoming ({upcomingEarnings.length})
          </button>
          <button
            onClick={() => setViewMode('reported')}
            className={`px-4 py-2 rounded-lg transition-all ${
              viewMode === 'reported'
                ? 'bg-primary-500/20 text-primary-300 border border-primary-500/30'
                : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
          >
            Reported ({reportedEarnings.length})
          </button>
          <button
            onClick={() => setViewMode('all')}
            className={`px-4 py-2 rounded-lg transition-all ${
              viewMode === 'all'
                ? 'bg-primary-500/20 text-primary-300 border border-primary-500/30'
                : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
          >
            All ({earnings.length})
          </button>
        </div>
      </div>

      {/* Earnings List */}
      {loading ? (
        <div className="glass p-12 text-center rounded-lg">
          <p className="text-gray-400">Loading earnings data...</p>
        </div>
      ) : filteredEarnings.length === 0 ? (
        <div className="glass p-12 text-center rounded-lg">
          <Calendar className="w-16 h-16 text-gray-500 mx-auto mb-4" />
          <p className="text-gray-400 text-lg">No earnings data available</p>
        </div>
      ) : (
        <div className="glass p-6 rounded-lg">
          <h2 className="text-2xl font-bold mb-4">Earnings Schedule</h2>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/10">
                  <th className="text-left py-3 px-4 text-gray-400 font-semibold">Symbol</th>
                  <th className="text-left py-3 px-4 text-gray-400 font-semibold">Company</th>
                  <th className="text-right py-3 px-4 text-gray-400 font-semibold">Report Date</th>
                  <th className="text-right py-3 px-4 text-gray-400 font-semibold">Fiscal Period</th>
                  <th className="text-right py-3 px-4 text-gray-400 font-semibold">Estimated EPS</th>
                  <th className="text-right py-3 px-4 text-gray-400 font-semibold">Reported EPS</th>
                  <th className="text-right py-3 px-4 text-gray-400 font-semibold">Surprise</th>
                  <th className="text-center py-3 px-4 text-gray-400 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredEarnings.map((earning) => (
                  <tr key={`${earning.symbol}-${earning.reportDate}`} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                    <td className="py-4 px-4">
                      <span className="font-bold text-white">{earning.symbol}</span>
                    </td>
                    <td className="py-4 px-4 text-gray-300">{earning.name}</td>
                    <td className="py-4 px-4 text-right text-white">
                      {format(new Date(earning.reportDate), 'MMM dd, yyyy')}
                    </td>
                    <td className="py-4 px-4 text-right text-gray-300">
                      {format(new Date(earning.fiscalDateEnding), 'MMM dd, yyyy')}
                    </td>
                    <td className="py-4 px-4 text-right text-white">
                      {earning.estimatedEPS ? earning.estimatedEPS.toFixed(2) : 'N/A'}
                    </td>
                    <td className="py-4 px-4 text-right text-white">
                      {earning.reportedEPS ? earning.reportedEPS.toFixed(2) : '-'}
                    </td>
                    <td className="py-4 px-4 text-right">
                      {earning.surprise !== undefined && earning.surprisePercent !== undefined ? (
                        <div className="flex flex-col items-end">
                          <span className={`font-semibold ${
                            earning.surprise >= 0 ? 'text-green-400' : 'text-red-400'
                          }`}>
                            {earning.surprise >= 0 ? '+' : ''}{earning.surprise.toFixed(2)}
                          </span>
                          <span className={`text-xs ${
                            earning.surprisePercent >= 0 ? 'text-green-400' : 'text-red-400'
                          }`}>
                            {earning.surprisePercent >= 0 ? '+' : ''}{earning.surprisePercent.toFixed(1)}%
                          </span>
                        </div>
                      ) : (
                        <span className="text-gray-500">-</span>
                      )}
                    </td>
                    <td className="py-4 px-4 text-center">
                      {earning.status === 'upcoming' ? (
                        <span className="px-3 py-1 bg-yellow-500/20 text-yellow-300 rounded-full text-xs font-semibold flex items-center justify-center gap-1">
                          <Clock className="w-3 h-3" />
                          UPCOMING
                        </span>
                      ) : (
                        <span className="px-3 py-1 bg-green-500/20 text-green-300 rounded-full text-xs font-semibold flex items-center justify-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          REPORTED
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Next Earnings Highlight */}
      {nextEarnings && (
        <div className="glass p-6 mt-6 rounded-lg border-l-4 border-primary-500">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xl font-bold text-white mb-2">Next Earnings Report</h3>
              <div className="flex items-center gap-4">
                <div>
                  <span className="text-gray-400 text-sm">Company</span>
                  <div className="font-semibold text-white">{nextEarnings.symbol} - {nextEarnings.name}</div>
                </div>
                <div>
                  <span className="text-gray-400 text-sm">Date</span>
                  <div className="font-semibold text-white">
                    {format(new Date(nextEarnings.reportDate), 'EEEE, MMMM dd, yyyy')}
                  </div>
                </div>
                {nextEarnings.estimatedEPS && (
                  <div>
                    <span className="text-gray-400 text-sm">Estimated EPS</span>
                    <div className="font-semibold text-white">{nextEarnings.estimatedEPS.toFixed(2)}</div>
                  </div>
                )}
              </div>
            </div>
            <AlertCircle className="w-12 h-12 text-primary-400" />
          </div>
        </div>
      )}
    </div>
  );
};

export default EarningsCalendar;

