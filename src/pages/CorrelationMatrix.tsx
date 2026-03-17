import { useState, useEffect } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { getTimeSeriesData } from '../services/api';
import { Network, TrendingUp, Info } from 'lucide-react';

interface CorrelationData {
  stock1: string;
  stock2: string;
  correlation: number;
}

const CorrelationMatrix = () => {
  const { portfolio } = usePortfolio();
  const [correlations, setCorrelations] = useState<CorrelationData[]>([]);
  const [loading, setLoading] = useState(false);
  const [timeframe, setTimeframe] = useState<number>(90);

  useEffect(() => {
    const calculateCorrelations = async () => {
      if (portfolio.length < 2) {
        setCorrelations([]);
        return;
      }

      setLoading(true);
      try {
        const timeSeriesData: { [symbol: string]: { date: string; close: number }[] } = {};

        // Fetch time series data for all stocks
        for (const stock of portfolio) {
          try {
            const data = await getTimeSeriesData(stock.symbol, timeframe);
            timeSeriesData[stock.symbol] = data.map(d => ({ date: d.date, close: d.close }));
          } catch (error) {
            console.error(`Error fetching data for ${stock.symbol}:`, error);
          }
        }

        // Calculate correlations
        const correlationData: CorrelationData[] = [];
        const symbols = Object.keys(timeSeriesData);

        for (let i = 0; i < symbols.length; i++) {
          for (let j = i + 1; j < symbols.length; j++) {
            const symbol1 = symbols[i];
            const symbol2 = symbols[j];
            const data1 = timeSeriesData[symbol1];
            const data2 = timeSeriesData[symbol2];

            if (!data1 || !data2 || data1.length === 0 || data2.length === 0) continue;

            // Align dates
            const alignedData: { date: string; close1: number; close2: number }[] = [];
            const dateMap1 = new Map(data1.map(d => [d.date, d.close]));
            const dateMap2 = new Map(data2.map(d => [d.date, d.close]));

            dateMap1.forEach((close1, date) => {
              const close2 = dateMap2.get(date);
              if (close2 !== undefined) {
                alignedData.push({ date, close1, close2 });
              }
            });

            if (alignedData.length < 10) continue; // Need at least 10 data points

            // Calculate returns
            const returns1: number[] = [];
            const returns2: number[] = [];

            for (let k = 1; k < alignedData.length; k++) {
              const prev1 = alignedData[k - 1].close1;
              const curr1 = alignedData[k].close1;
              const prev2 = alignedData[k - 1].close2;
              const curr2 = alignedData[k].close2;

              returns1.push((curr1 - prev1) / prev1);
              returns2.push((curr2 - prev2) / prev2);
            }

            // Calculate correlation
            const mean1 = returns1.reduce((a, b) => a + b, 0) / returns1.length;
            const mean2 = returns2.reduce((a, b) => a + b, 0) / returns2.length;

            let covariance = 0;
            let variance1 = 0;
            let variance2 = 0;

            for (let k = 0; k < returns1.length; k++) {
              const diff1 = returns1[k] - mean1;
              const diff2 = returns2[k] - mean2;
              covariance += diff1 * diff2;
              variance1 += diff1 * diff1;
              variance2 += diff2 * diff2;
            }

            const correlation = variance1 > 0 && variance2 > 0
              ? covariance / Math.sqrt(variance1 * variance2)
              : 0;

            correlationData.push({
              stock1: symbol1,
              stock2: symbol2,
              correlation: correlation,
            });
          }
        }

        // Sort by absolute correlation
        correlationData.sort((a, b) => Math.abs(b.correlation) - Math.abs(a.correlation));
        setCorrelations(correlationData);
      } catch (error) {
        console.error('Error calculating correlations:', error);
      } finally {
        setLoading(false);
      }
    };

    calculateCorrelations();
  }, [portfolio, timeframe]);

  const getCorrelationColor = (correlation: number) => {
    const absCorr = Math.abs(correlation);
    if (absCorr > 0.7) return correlation > 0 ? 'bg-red-500' : 'bg-blue-500';
    if (absCorr > 0.4) return correlation > 0 ? 'bg-orange-500' : 'bg-cyan-500';
    if (absCorr > 0.2) return correlation > 0 ? 'bg-yellow-500' : 'bg-teal-500';
    return 'bg-gray-500';
  };

  const getCorrelationIntensity = (correlation: number) => {
    const absCorr = Math.abs(correlation);
    if (absCorr > 0.7) return 'opacity-100';
    if (absCorr > 0.4) return 'opacity-80';
    if (absCorr > 0.2) return 'opacity-60';
    return 'opacity-40';
  };

  // Create matrix data
  const symbols = portfolio.map(s => s.symbol);
  const matrixData: { [key: string]: { [key: string]: number } } = {};

  symbols.forEach(s1 => {
    matrixData[s1] = {};
    symbols.forEach(s2 => {
      if (s1 === s2) {
        matrixData[s1][s2] = 1;
      } else {
        const corr = correlations.find(
          c => (c.stock1 === s1 && c.stock2 === s2) || (c.stock1 === s2 && c.stock2 === s1)
        );
        matrixData[s1][s2] = corr ? corr.correlation : 0;
      }
    });
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-400">Calculating correlations...</div>
      </div>
    );
  }

  if (portfolio.length < 2) {
    return (
      <div className="text-center py-12">
        <Network className="w-16 h-16 text-gray-400 mx-auto mb-4" />
        <p className="text-gray-400">Need at least 2 stocks in portfolio to calculate correlations</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-primary-400 to-primary-600 bg-clip-text text-transparent">
          Correlation Matrix
        </h1>
        <p className="text-gray-400">Visualize correlation between portfolio stocks</p>
      </div>

      {/* Timeframe Selector */}
      <div className="glass p-6 mb-6 rounded-lg">
        <div className="flex items-center gap-4">
          <label className="text-sm text-gray-400">Timeframe (days):</label>
          <div className="flex gap-2">
            {[30, 60, 90, 180, 365].map((days) => (
              <button
                key={days}
                onClick={() => setTimeframe(days)}
                className={`px-4 py-2 rounded-lg transition-all ${
                  timeframe === days
                    ? 'bg-primary-500/20 text-primary-300 border border-primary-500/30'
                    : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10'
                }`}
              >
                {days}d
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Info Box */}
      <div className="glass p-6 mb-6 rounded-lg border border-blue-500/30 bg-blue-500/10">
        <div className="flex items-start gap-3">
          <Info className="w-5 h-5 text-blue-400 mt-0.5" />
          <div>
            <div className="font-semibold text-blue-400 mb-1">About Correlation</div>
            <div className="text-sm text-gray-300">
              Correlation measures how stocks move together. Values range from -1 (perfect negative correlation) to +1 (perfect positive correlation).
              High positive correlation means stocks move together; high negative correlation means they move in opposite directions.
              Diversification is improved when correlations are lower.
            </div>
          </div>
        </div>
      </div>

      {/* Correlation Matrix Table */}
      <div className="glass rounded-lg overflow-hidden mb-6">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-white/5">
              <tr>
                <th className="text-left py-3 px-4 text-gray-400 font-semibold sticky left-0 bg-slate-800 z-10">
                  Stock
                </th>
                {symbols.map((symbol) => (
                  <th
                    key={symbol}
                    className="text-center py-3 px-3 text-gray-400 font-semibold text-sm min-w-[80px]"
                  >
                    {symbol}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {symbols.map((symbol1) => (
                <tr key={symbol1} className="border-t border-white/5 hover:bg-white/5">
                  <td className="py-3 px-4 sticky left-0 bg-slate-800 z-10">
                    <div className="font-semibold text-white">{symbol1}</div>
                  </td>
                  {symbols.map((symbol2) => {
                    const correlation = matrixData[symbol1]?.[symbol2] || 0;
                    return (
                      <td
                        key={symbol2}
                        className={`text-center py-2 px-2 ${getCorrelationColor(correlation)} ${getCorrelationIntensity(correlation)}`}
                        title={`${symbol1} vs ${symbol2}: ${correlation.toFixed(3)}`}
                      >
                        <div className="text-xs text-white font-semibold">
                          {correlation.toFixed(2)}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Top Correlations */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="glass p-6 rounded-lg">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2 text-red-400">
            <TrendingUp className="w-5 h-5" />
            Highest Positive Correlations
          </h2>
          <div className="space-y-2">
            {correlations
              .filter(c => c.correlation > 0)
              .slice(0, 5)
              .map((corr, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                  <div className="flex items-center gap-3">
                    <span className="text-gray-400 w-6">#{index + 1}</span>
                    <div>
                      <div className="font-semibold text-white">
                        {corr.stock1} ↔ {corr.stock2}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold text-red-400">{corr.correlation.toFixed(3)}</div>
                  </div>
                </div>
              ))}
            {correlations.filter(c => c.correlation > 0).length === 0 && (
              <div className="text-gray-400 text-center py-4">No positive correlations found</div>
            )}
          </div>
        </div>
        <div className="glass p-6 rounded-lg">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2 text-blue-400">
            <TrendingUp className="w-5 h-5" />
            Highest Negative Correlations
          </h2>
          <div className="space-y-2">
            {correlations
              .filter(c => c.correlation < 0)
              .slice(0, 5)
              .map((corr, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                  <div className="flex items-center gap-3">
                    <span className="text-gray-400 w-6">#{index + 1}</span>
                    <div>
                      <div className="font-semibold text-white">
                        {corr.stock1} ↔ {corr.stock2}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold text-blue-400">{corr.correlation.toFixed(3)}</div>
                  </div>
                </div>
              ))}
            {correlations.filter(c => c.correlation < 0).length === 0 && (
              <div className="text-gray-400 text-center py-4">No negative correlations found</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CorrelationMatrix;

