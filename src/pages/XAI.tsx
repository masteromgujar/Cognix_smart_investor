import { useState, useEffect } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { useCurrency } from '../context/CurrencyContext';
import { getXAIReasoning, getTimeSeriesData } from '../services/api';
import { Brain, TrendingUp, TrendingDown, AlertCircle, CheckCircle, XCircle, Clock, Target, BarChart3, Activity, DollarSign, TrendingUp as TrendingUpIcon } from 'lucide-react';
import { XAIReasoning } from '../types';
import { calculateRSI, calculateMACD, calculateBollingerBands } from '../utils/technicalIndicators';
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ComposedChart,
  Bar,
} from 'recharts';

const XAI = () => {
  const { portfolio } = usePortfolio();
  const { formatCurrency } = useCurrency();
  const [selectedStock, setSelectedStock] = useState<string | null>(portfolio[0]?.symbol || null);
  const [reasoning, setReasoning] = useState<XAIReasoning | null>(null);
  const [loading, setLoading] = useState(false);
  const [technicalChartData, setTechnicalChartData] = useState<any[]>([]);

  useEffect(() => {
    if (selectedStock) {
      setLoading(true);
      const portfolioStock = portfolio.find(s => s.symbol === selectedStock);
      getXAIReasoning(selectedStock, portfolioStock).then((data) => {
        setReasoning(data);
        setLoading(false);
      });

      // Load technical chart data
      getTimeSeriesData(selectedStock, 90).then((timeSeries) => {
        if (timeSeries.length > 0) {
          const rsiData = calculateRSI(timeSeries, 14);
          const macdData = calculateMACD(timeSeries);
          const bollingerData = calculateBollingerBands(timeSeries, 20, 2);

          const chartData = timeSeries.slice(-30).map((day, index) => {
            const rsi = rsiData.find(r => r.date === day.date);
            const macd = macdData.find(m => m.date === day.date);
            const bb = bollingerData.find(b => b.date === day.date);

            return {
              date: new Date(day.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
              price: day.close,
              rsi: rsi?.value,
              macd: macd?.macd,
              signal: macd?.signal,
              histogram: macd?.histogram,
              upper: bb?.upper,
              middle: bb?.middle,
              lower: bb?.lower,
            };
          });

          setTechnicalChartData(chartData);
        }
      });
    }
  }, [selectedStock, portfolio]);

  useEffect(() => {
    if (portfolio.length > 0 && !selectedStock) {
      setSelectedStock(portfolio[0].symbol);
    }
  }, [portfolio, selectedStock]);

  if (portfolio.length === 0) {
    return (
      <div className="max-w-4xl mx-auto text-center py-20">
        <Brain className="w-16 h-16 text-gray-600 mx-auto mb-4" />
        <h2 className="text-2xl font-bold mb-2">No Portfolio Data</h2>
        <p className="text-gray-400">Add stocks to view AI reasoning</p>
      </div>
    );
  }

  const getRecommendationIcon = (recommendation: string) => {
    switch (recommendation) {
      case 'buy':
        return <CheckCircle className="w-6 h-6 text-green-400" />;
      case 'hold':
        return <AlertCircle className="w-6 h-6 text-yellow-400" />;
      case 'sell':
        return <XCircle className="w-6 h-6 text-red-400" />;
      default:
        return null;
    }
  };

  const getRecommendationColor = (recommendation: string) => {
    switch (recommendation) {
      case 'buy':
        return 'bg-green-500/20 text-green-300 border-green-500/50';
      case 'hold':
        return 'bg-yellow-500/20 text-yellow-300 border-yellow-500/50';
      case 'sell':
        return 'bg-red-500/20 text-red-300 border-red-500/50';
      default:
        return '';
    }
  };

  const getImpactIcon = (impact: string) => {
    switch (impact) {
      case 'positive':
        return <TrendingUp className="w-4 h-4 text-green-400" />;
      case 'negative':
        return <TrendingDown className="w-4 h-4 text-red-400" />;
      default:
        return <AlertCircle className="w-4 h-4 text-yellow-400" />;
    }
  };

  const getTimeHorizonColor = (horizon?: string) => {
    switch (horizon) {
      case 'short':
        return 'text-blue-400';
      case 'medium':
        return 'text-yellow-400';
      case 'long':
        return 'text-green-400';
      default:
        return 'text-gray-400';
    }
  };

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-primary-400 to-primary-600 bg-clip-text text-transparent flex items-center gap-3">
          <Brain className="w-10 h-10 text-primary-400" />
          Explainable AI Reasoning
        </h1>
        <p className="text-gray-400">Advanced AI-powered insights with comprehensive technical and fundamental analysis</p>
      </div>

      {/* Stock Selector */}
      <div className="glass p-4 mb-6">
        <div className="flex flex-wrap gap-2">
          {portfolio.map((stock) => (
            <button
              key={stock.symbol}
              onClick={() => setSelectedStock(stock.symbol)}
              className={`px-4 py-2 rounded-lg transition-all ${
                selectedStock === stock.symbol
                  ? 'bg-primary-500 text-white'
                  : 'bg-white/5 text-gray-300 hover:bg-white/10'
              }`}
            >
              {stock.symbol}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="text-center py-20">
          <div className="text-gray-400">Analyzing stock data with advanced AI models...</div>
        </div>
      ) : reasoning ? (
        <>
          {/* Overall Score Card with Enhanced Metrics */}
          <div className="glass p-6 mb-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-2xl font-bold text-white mb-2">{reasoning.symbol}</h2>
                <p className="text-gray-400">Comprehensive AI Analysis</p>
              </div>
              <div className="text-right">
                <div className="text-sm text-gray-400 mb-1">Overall Score</div>
                <div className="text-4xl font-bold text-primary-400">
                  {(reasoning.overallScore * 100).toFixed(1)}%
                </div>
              </div>
            </div>

            <div className={`mt-6 p-4 rounded-lg border ${getRecommendationColor(reasoning.recommendation)}`}>
              <div className="flex items-center gap-3">
                {getRecommendationIcon(reasoning.recommendation)}
                <div className="flex-1">
                  <div className="font-semibold text-lg capitalize">{reasoning.recommendation.toUpperCase()} Recommendation</div>
                  <div className="text-sm opacity-90 mt-1">{reasoning.reasoning}</div>
                </div>
              </div>
            </div>

            {/* Enhanced Metrics Row */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-6">
              {reasoning.confidence !== undefined && (
                <div className="bg-white/5 p-4 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <Target className="w-5 h-5 text-primary-400" />
                    <span className="text-sm text-gray-400">Confidence</span>
                  </div>
                  <div className="text-2xl font-bold text-white">
                    {(reasoning.confidence * 100).toFixed(0)}%
                  </div>
                  <div className="text-xs text-gray-400 mt-1">Analysis confidence</div>
                </div>
              )}
              {reasoning.timeHorizon && (
                <div className="bg-white/5 p-4 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <Clock className="w-5 h-5 text-primary-400" />
                    <span className="text-sm text-gray-400">Time Horizon</span>
                  </div>
                  <div className={`text-2xl font-bold capitalize ${getTimeHorizonColor(reasoning.timeHorizon)}`}>
                    {reasoning.timeHorizon}
                  </div>
                  <div className="text-xs text-gray-400 mt-1">Recommended holding</div>
                </div>
              )}
              {reasoning.riskRewardRatio !== undefined && reasoning.riskRewardRatio > 0 && (
                <div className="bg-white/5 p-4 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <BarChart3 className="w-5 h-5 text-primary-400" />
                    <span className="text-sm text-gray-400">Risk/Reward</span>
                  </div>
                  <div className="text-2xl font-bold text-white">
                    {reasoning.riskRewardRatio.toFixed(2)}:1
                  </div>
                  <div className="text-xs text-gray-400 mt-1">Reward per unit risk</div>
                </div>
              )}
              {reasoning.valuation && (
                <div className="bg-white/5 p-4 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <DollarSign className="w-5 h-5 text-primary-400" />
                    <span className="text-sm text-gray-400">P/E Ratio</span>
                  </div>
                  <div className="text-2xl font-bold text-white">
                    {reasoning.valuation.peRatio ? reasoning.valuation.peRatio.toFixed(1) : 'N/A'}
                  </div>
                  <div className="text-xs text-gray-400 mt-1">Valuation metric</div>
                </div>
              )}
            </div>
          </div>

          {/* Technical Indicators Chart */}
          {technicalChartData.length > 0 && reasoning.technicalIndicators && (
            <div className="glass p-6 mb-6 rounded-lg">
              <h3 className="text-xl font-bold mb-4">Technical Indicators</h3>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                {/* RSI Chart */}
                {reasoning.technicalIndicators.rsi !== undefined && (
                  <div>
                    <h4 className="text-sm font-semibold text-gray-400 mb-2">RSI (14)</h4>
                    <ResponsiveContainer width="100%" height={200}>
                      <AreaChart data={technicalChartData.filter(d => d.rsi !== undefined)}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                        <XAxis dataKey="date" stroke="#9ca3af" fontSize={10} />
                        <YAxis domain={[0, 100]} stroke="#9ca3af" fontSize={10} />
                        <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }} />
                        <Area type="monotone" dataKey="rsi" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.3} />
                        <Line type="monotone" dataKey={() => 70} stroke="#ef4444" strokeDasharray="5 5" />
                        <Line type="monotone" dataKey={() => 30} stroke="#10b981" strokeDasharray="5 5" />
                      </AreaChart>
                    </ResponsiveContainer>
                    <div className="mt-2 text-sm text-gray-400">
                      Current RSI: <span className={`font-bold ${reasoning.technicalIndicators.rsi < 30 ? 'text-green-400' : reasoning.technicalIndicators.rsi > 70 ? 'text-red-400' : 'text-white'}`}>
                        {reasoning.technicalIndicators.rsi.toFixed(1)}
                      </span>
                    </div>
                  </div>
                )}

                {/* MACD Chart */}
                {reasoning.technicalIndicators.macd !== undefined && (
                  <div>
                    <h4 className="text-sm font-semibold text-gray-400 mb-2">MACD</h4>
                    <ResponsiveContainer width="100%" height={200}>
                      <ComposedChart data={technicalChartData.filter(d => d.macd !== undefined)}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                        <XAxis dataKey="date" stroke="#9ca3af" fontSize={10} />
                        <YAxis stroke="#9ca3af" fontSize={10} />
                        <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }} />
                        <Bar dataKey="histogram" fill="#8b5cf6" />
                        <Line type="monotone" dataKey="macd" stroke="#3b82f6" strokeWidth={2} />
                        <Line type="monotone" dataKey="signal" stroke="#f59e0b" strokeWidth={2} />
                      </ComposedChart>
                    </ResponsiveContainer>
                    <div className="mt-2 text-sm text-gray-400">
                      MACD: <span className="font-bold text-white">{reasoning.technicalIndicators.macd?.toFixed(3) || 'N/A'}</span> | 
                      Signal: <span className="font-bold text-white">{reasoning.technicalIndicators.macdSignal?.toFixed(3) || 'N/A'}</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Bollinger Bands Chart */}
              {reasoning.technicalIndicators.bollingerUpper !== undefined && (
                <div>
                  <h4 className="text-sm font-semibold text-gray-400 mb-2">Price with Bollinger Bands</h4>
                  <ResponsiveContainer width="100%" height={300}>
                    <ComposedChart data={technicalChartData.filter(d => d.upper !== undefined)}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                      <XAxis dataKey="date" stroke="#9ca3af" fontSize={10} />
                      <YAxis stroke="#9ca3af" fontSize={10} />
                      <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }} />
                      <Area type="monotone" dataKey="upper" stroke="#ef4444" fill="#ef4444" fillOpacity={0.1} />
                      <Area type="monotone" dataKey="lower" stroke="#10b981" fill="#10b981" fillOpacity={0.1} />
                      <Line type="monotone" dataKey="price" stroke="#3b82f6" strokeWidth={2} />
                      <Line type="monotone" dataKey="middle" stroke="#f59e0b" strokeDasharray="5 5" />
                    </ComposedChart>
                  </ResponsiveContainer>
                  <div className="mt-2 text-sm text-gray-400">
                    Support: <span className="font-bold text-green-400">{reasoning.technicalIndicators.supportLevel?.toFixed(2) || 'N/A'}</span> | 
                    Resistance: <span className="font-bold text-red-400">{reasoning.technicalIndicators.resistanceLevel?.toFixed(2) || 'N/A'}</span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Valuation & Volume Metrics */}
          {(reasoning.valuation || reasoning.volumeAnalysis) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              {/* Valuation Metrics */}
              {reasoning.valuation && (
                <div className="glass p-6 rounded-lg">
                  <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                    <DollarSign className="w-6 h-6 text-primary-400" />
                    Valuation Metrics
                  </h3>
                  <div className="space-y-3">
                    {reasoning.valuation.peRatio !== undefined && reasoning.valuation.peRatio !== null && (
                      <div className="flex justify-between items-center">
                        <span className="text-gray-400">P/E Ratio</span>
                        <span className="font-semibold text-white">{reasoning.valuation.peRatio.toFixed(2)}</span>
                      </div>
                    )}
                    {reasoning.valuation.pbRatio !== undefined && reasoning.valuation.pbRatio !== null && (
                      <div className="flex justify-between items-center">
                        <span className="text-gray-400">P/B Ratio</span>
                        <span className="font-semibold text-white">{reasoning.valuation.pbRatio.toFixed(2)}</span>
                      </div>
                    )}
                    {reasoning.valuation.pegRatio !== undefined && reasoning.valuation.pegRatio !== null && (
                      <div className="flex justify-between items-center">
                        <span className="text-gray-400">PEG Ratio</span>
                        <span className="font-semibold text-white">{reasoning.valuation.pegRatio.toFixed(2)}</span>
                      </div>
                    )}
                    {reasoning.valuation.dividendYield !== undefined && reasoning.valuation.dividendYield !== null && (
                      <div className="flex justify-between items-center">
                        <span className="text-gray-400">Dividend Yield</span>
                        <span className="font-semibold text-white">{reasoning.valuation.dividendYield.toFixed(2)}%</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Volume Analysis */}
              {reasoning.volumeAnalysis && (
                <div className="glass p-6 rounded-lg">
                  <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                    <Activity className="w-6 h-6 text-primary-400" />
                    Volume Analysis
                  </h3>
                  <div className="space-y-3">
                    {reasoning.volumeAnalysis.volumeRatio !== undefined && (
                      <div className="flex justify-between items-center">
                        <span className="text-gray-400">Volume Ratio</span>
                        <span className={`font-semibold ${reasoning.volumeAnalysis.volumeRatio > 1.5 ? 'text-green-400' : reasoning.volumeAnalysis.volumeRatio < 0.5 ? 'text-red-400' : 'text-white'}`}>
                          {reasoning.volumeAnalysis.volumeRatio.toFixed(2)}x
                        </span>
                      </div>
                    )}
                    {reasoning.volumeAnalysis.trend && (
                      <div className="flex justify-between items-center">
                        <span className="text-gray-400">Volume Trend</span>
                        <span className={`font-semibold capitalize ${
                          reasoning.volumeAnalysis.trend === 'increasing' ? 'text-green-400' :
                          reasoning.volumeAnalysis.trend === 'decreasing' ? 'text-red-400' : 'text-yellow-400'
                        }`}>
                          {reasoning.volumeAnalysis.trend}
                        </span>
                      </div>
                    )}
                    {reasoning.volumeAnalysis.avgVolume !== undefined && (
                      <div className="flex justify-between items-center">
                        <span className="text-gray-400">Avg Volume</span>
                        <span className="font-semibold text-white">
                          {(reasoning.volumeAnalysis.avgVolume / 1000000).toFixed(2)}M
                        </span>
                      </div>
                    )}
                    {reasoning.volumeAnalysis.currentVolume !== undefined && (
                      <div className="flex justify-between items-center">
                        <span className="text-gray-400">Current Volume</span>
                        <span className="font-semibold text-white">
                          {(reasoning.volumeAnalysis.currentVolume / 1000000).toFixed(2)}M
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Factors Analysis */}
          <div className="glass p-6 mb-6">
            <h3 className="text-xl font-bold mb-6">Factor Analysis</h3>
            <div className="space-y-4">
              {reasoning.factors.map((factor, index) => (
                <div key={index} className="bg-white/5 p-5 rounded-lg">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      {getImpactIcon(factor.impact)}
                      <h4 className="font-semibold text-lg text-white">{factor.name}</h4>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="text-right">
                        <div className="text-sm text-gray-400">Score</div>
                        <div className="text-xl font-bold text-primary-400">
                          {(factor.score * 100).toFixed(1)}%
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="mb-3">
                    <div className="w-full bg-white/5 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full transition-all ${
                          factor.impact === 'positive'
                            ? 'bg-gradient-to-r from-green-500 to-green-400'
                            : factor.impact === 'negative'
                            ? 'bg-gradient-to-r from-red-500 to-red-400'
                            : 'bg-gradient-to-r from-yellow-500 to-yellow-400'
                        }`}
                        style={{ width: `${factor.score * 100}%` }}
                      />
                    </div>
                  </div>

                  <p className="text-gray-300 leading-relaxed">{factor.explanation}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Detailed Reasoning */}
          <div className="glass p-6">
            <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
              <Brain className="w-6 h-6 text-primary-400" />
              Detailed Reasoning
            </h3>
            <div className="bg-white/5 p-6 rounded-lg">
              <p className="text-gray-300 leading-relaxed text-lg">{reasoning.reasoning}</p>
            </div>
          </div>

          {/* Methodology */}
          <div className="glass p-6 mt-6">
            <h3 className="text-xl font-bold mb-4">Analysis Methodology</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-400">
              <div>
                <h4 className="font-semibold text-white mb-2">Advanced Technical Analysis</h4>
                <p>Evaluates RSI, MACD, Bollinger Bands, moving averages, support/resistance levels, and price momentum to assess entry/exit points.</p>
              </div>
              <div>
                <h4 className="font-semibold text-white mb-2">Financial Health</h4>
                <p>Analyzes balance sheets, cash flow, debt levels, profitability metrics, and earnings quality to gauge company stability.</p>
              </div>
              <div>
                <h4 className="font-semibold text-white mb-2">Market Sentiment</h4>
                <p>Considers news sentiment, institutional interest, analyst ratings, and overall market perception of the stock.</p>
              </div>
              <div>
                <h4 className="font-semibold text-white mb-2">Valuation Analysis</h4>
                <p>Assesses P/E, P/B, PEG ratios, dividend yield, and compares against sector averages to identify value opportunities.</p>
              </div>
              <div>
                <h4 className="font-semibold text-white mb-2">Volume Analysis</h4>
                <p>Examines trading volume patterns, volume trends, and volume-price relationships to confirm price movements.</p>
              </div>
              <div>
                <h4 className="font-semibold text-white mb-2">Risk Assessment</h4>
                <p>Calculates volatility, risk/reward ratios, liquidity metrics, and portfolio fit to determine appropriate position sizing.</p>
              </div>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
};

export default XAI;
