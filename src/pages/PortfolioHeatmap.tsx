import { useState, useEffect } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { useCurrency } from '../context/CurrencyContext';
import { getTimeSeriesData } from '../services/api';
import { Calendar, TrendingUp, TrendingDown } from 'lucide-react';
import { format, subDays, startOfWeek, endOfWeek, eachDayOfInterval } from 'date-fns';

interface HeatmapData {
  symbol: string;
  name: string;
  dailyReturns: { date: string; return: number; value: number }[];
}

const PortfolioHeatmap = () => {
  const { portfolio } = usePortfolio();
  const { formatCurrency } = useCurrency();
  const [heatmapData, setHeatmapData] = useState<HeatmapData[]>([]);
  const [loading, setLoading] = useState(false);
  const [timeframe, setTimeframe] = useState<'1W' | '1M' | '3M' | '6M' | '1Y'>('1M');
  const [viewMode, setViewMode] = useState<'daily' | 'weekly'>('daily');

  useEffect(() => {
    const fetchHeatmapData = async () => {
      if (portfolio.length === 0) {
        setHeatmapData([]);
        return;
      }

      setLoading(true);
      try {
        const days = timeframe === '1W' ? 7 : timeframe === '1M' ? 30 : timeframe === '3M' ? 90 : timeframe === '6M' ? 180 : 365;
        const data: HeatmapData[] = [];

        for (const stock of portfolio) {
          try {
            const timeSeries = await getTimeSeriesData(stock.symbol, days);
            if (timeSeries.length === 0) continue;

            const dailyReturns: { date: string; return: number; value: number }[] = [];
            
            for (let i = 1; i < timeSeries.length; i++) {
              const prevClose = timeSeries[i - 1].close;
              const currentClose = timeSeries[i].close;
              const dailyReturn = ((currentClose - prevClose) / prevClose) * 100;
              
              dailyReturns.push({
                date: timeSeries[i].date,
                return: dailyReturn,
                value: currentClose * stock.shares,
              });
            }

            data.push({
              symbol: stock.symbol,
              name: stock.name,
              dailyReturns,
            });
          } catch (error) {
            console.error(`Error fetching data for ${stock.symbol}:`, error);
          }
        }

        setHeatmapData(data);
      } catch (error) {
        console.error('Error fetching heatmap data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchHeatmapData();
  }, [portfolio, timeframe]);

  const getReturnColor = (returnValue: number) => {
    if (returnValue > 2) return 'bg-green-600';
    if (returnValue > 0.5) return 'bg-green-500';
    if (returnValue > 0) return 'bg-green-400';
    if (returnValue === 0) return 'bg-gray-500';
    if (returnValue > -0.5) return 'bg-red-400';
    if (returnValue > -2) return 'bg-red-500';
    return 'bg-red-600';
  };

  const getReturnIntensity = (returnValue: number) => {
    const absReturn = Math.abs(returnValue);
    if (absReturn > 2) return 'opacity-100';
    if (absReturn > 0.5) return 'opacity-90';
    return 'opacity-70';
  };

  // Group data by week if weekly view
  const processedData = viewMode === 'weekly' 
    ? heatmapData.map(stock => {
        const weeklyData: { [week: string]: { return: number; value: number; count: number } } = {};
        
        stock.dailyReturns.forEach(day => {
          const date = new Date(day.date);
          const weekStart = startOfWeek(date, { weekStartsOn: 1 });
          const weekKey = format(weekStart, 'yyyy-MM-dd');
          
          if (!weeklyData[weekKey]) {
            weeklyData[weekKey] = { return: 0, value: 0, count: 0 };
          }
          
          weeklyData[weekKey].return += day.return;
          weeklyData[weekKey].value = day.value;
          weeklyData[weekKey].count += 1;
        });

        const weeklyReturns = Object.entries(weeklyData).map(([date, data]) => ({
          date,
          return: data.return / data.count,
          value: data.value,
        }));

        return {
          ...stock,
          dailyReturns: weeklyReturns.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()),
        };
      })
    : heatmapData;

  // Get all unique dates
  const allDates = new Set<string>();
  processedData.forEach(stock => {
    if (stock.dailyReturns && stock.dailyReturns.length > 0) {
      stock.dailyReturns.forEach(day => allDates.add(day.date));
    }
  });
  const sortedDates = Array.from(allDates).sort((a, b) => new Date(a).getTime() - new Date(b).getTime());

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-400">Loading heatmap data...</div>
      </div>
    );
  }

  if (portfolio.length === 0) {
    return (
      <div className="text-center py-12">
        <Calendar className="w-16 h-16 text-gray-400 mx-auto mb-4" />
        <p className="text-gray-400">No portfolio data available</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-primary-400 to-primary-600 bg-clip-text text-transparent">
          Portfolio Heatmap
        </h1>
        <p className="text-gray-400">Visual performance heatmap showing daily/weekly returns</p>
      </div>

      {/* Controls */}
      <div className="glass p-6 mb-6 rounded-lg">
        <div className="flex flex-wrap gap-4 items-center">
          <div>
            <label className="block text-sm text-gray-400 mb-2">Timeframe</label>
            <div className="flex gap-2">
              {(['1W', '1M', '3M', '6M', '1Y'] as const).map((tf) => (
                <button
                  key={tf}
                  onClick={() => setTimeframe(tf)}
                  className={`px-4 py-2 rounded-lg transition-all ${
                    timeframe === tf
                      ? 'bg-primary-500/20 text-primary-300 border border-primary-500/30'
                      : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {tf}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-2">View Mode</label>
            <div className="flex gap-2">
              {(['daily', 'weekly'] as const).map((mode) => (
                <button
                  key={mode}
                  onClick={() => setViewMode(mode)}
                  className={`px-4 py-2 rounded-lg transition-all capitalize ${
                    viewMode === mode
                      ? 'bg-primary-500/20 text-primary-300 border border-primary-500/30'
                      : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="glass p-6 mb-6 rounded-lg">
        <h2 className="text-xl font-bold mb-4">Color Legend</h2>
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-red-600 rounded"></div>
            <span className="text-sm text-gray-300">&lt; -2%</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-red-500 rounded"></div>
            <span className="text-sm text-gray-300">-2% to -0.5%</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-red-400 rounded"></div>
            <span className="text-sm text-gray-300">-0.5% to 0%</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-gray-500 rounded"></div>
            <span className="text-sm text-gray-300">0%</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-green-400 rounded"></div>
            <span className="text-sm text-gray-300">0% to 0.5%</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-green-500 rounded"></div>
            <span className="text-sm text-gray-300">0.5% to 2%</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-green-600 rounded"></div>
            <span className="text-sm text-gray-300">&gt; 2%</span>
          </div>
        </div>
      </div>

      {/* Heatmap Table */}
      {processedData.length > 0 && sortedDates.length > 0 ? (
        <div className="glass rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-white/5">
                <tr>
                  <th className="text-left py-3 px-4 text-gray-400 font-semibold sticky left-0 bg-slate-800 z-10">
                    Symbol
                  </th>
                  {sortedDates.slice(-30).map((date) => (
                    <th
                      key={date}
                      className="text-center py-3 px-2 text-gray-400 font-semibold text-xs"
                      title={format(new Date(date), 'MMM dd, yyyy')}
                    >
                      {format(new Date(date), 'MMM dd')}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {processedData.map((stock) => {
                  const stockReturns = new Map(
                    (stock.dailyReturns || []).map(d => [d.date, d.return])
                  );

                  return (
                    <tr key={stock.symbol} className="border-t border-white/5 hover:bg-white/5">
                      <td className="py-3 px-4 sticky left-0 bg-slate-800 z-10">
                        <div>
                          <div className="font-semibold text-white">{stock.symbol}</div>
                          <div className="text-xs text-gray-400">{stock.name.substring(0, 20)}</div>
                        </div>
                      </td>
                      {sortedDates.slice(-30).map((date) => {
                        const returnValue = stockReturns.get(date) || 0;
                        return (
                          <td
                            key={date}
                            className={`text-center py-2 px-1 ${getReturnColor(returnValue)} ${getReturnIntensity(returnValue)} cursor-pointer`}
                            title={`${stock.symbol} - ${format(new Date(date), 'MMM dd, yyyy')}: ${returnValue >= 0 ? '+' : ''}${returnValue.toFixed(2)}%`}
                          >
                            <div className="text-xs text-white font-semibold">
                              {returnValue !== 0 ? `${returnValue >= 0 ? '+' : ''}${returnValue.toFixed(1)}%` : '0%'}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="glass p-12 text-center rounded-lg">
          <Calendar className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-400 mb-2">No heatmap data available</p>
          <p className="text-sm text-gray-500">
            {portfolio.length === 0 
              ? 'Add stocks to your portfolio to see the heatmap'
              : 'Loading data or no historical data available for your stocks'}
          </p>
        </div>
      )}

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
        <div className="glass p-6 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Best Day</span>
            <TrendingUp className="w-5 h-5 text-green-400" />
          </div>
          {(() => {
            let bestDay = { date: '', return: -Infinity, symbol: '' };
            processedData.forEach(stock => {
              if (stock.dailyReturns && stock.dailyReturns.length > 0) {
                stock.dailyReturns.forEach(day => {
                  if (day.return > bestDay.return) {
                    bestDay = { date: day.date, return: day.return, symbol: stock.symbol };
                  }
                });
              }
            });
            return bestDay.return !== -Infinity ? (
              <>
                <div className="text-2xl font-bold text-green-400">
                  {bestDay.return >= 0 ? '+' : ''}{bestDay.return.toFixed(2)}%
                </div>
                <div className="text-sm text-gray-400 mt-1">
                  {bestDay.symbol} - {format(new Date(bestDay.date), 'MMM dd, yyyy')}
                </div>
              </>
            ) : (
              <div className="text-gray-400">No data</div>
            );
          })()}
        </div>
        <div className="glass p-6 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Worst Day</span>
            <TrendingDown className="w-5 h-5 text-red-400" />
          </div>
          {(() => {
            let worstDay = { date: '', return: Infinity, symbol: '' };
            processedData.forEach(stock => {
              if (stock.dailyReturns && stock.dailyReturns.length > 0) {
                stock.dailyReturns.forEach(day => {
                  if (day.return < worstDay.return) {
                    worstDay = { date: day.date, return: day.return, symbol: stock.symbol };
                  }
                });
              }
            });
            return worstDay.return !== Infinity ? (
              <>
                <div className="text-2xl font-bold text-red-400">
                  {worstDay.return >= 0 ? '+' : ''}{worstDay.return.toFixed(2)}%
                </div>
                <div className="text-sm text-gray-400 mt-1">
                  {worstDay.symbol} - {format(new Date(worstDay.date), 'MMM dd, yyyy')}
                </div>
              </>
            ) : (
              <div className="text-gray-400">No data</div>
            );
          })()}
        </div>
        <div className="glass p-6 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Avg Daily Return</span>
            <Calendar className="w-5 h-5 text-primary-400" />
          </div>
          {(() => {
            let totalReturn = 0;
            let count = 0;
            processedData.forEach(stock => {
              if (stock.dailyReturns && stock.dailyReturns.length > 0) {
                stock.dailyReturns.forEach(day => {
                  totalReturn += day.return;
                  count += 1;
                });
              }
            });
            const avgReturn = count > 0 ? totalReturn / count : 0;
            return (
              <div className={`text-2xl font-bold ${avgReturn >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                {avgReturn >= 0 ? '+' : ''}{avgReturn.toFixed(2)}%
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
};

export default PortfolioHeatmap;

