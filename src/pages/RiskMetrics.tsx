import { useState, useEffect } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { useCurrency } from '../context/CurrencyContext';
import { AlertTriangle, TrendingDown, Shield, Activity, BarChart3, Target } from 'lucide-react';
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

interface RiskMetrics {
  volatility: number;
  sharpeRatio: number;
  beta: number;
  maxDrawdown: number;
  valueAtRisk: number;
  concentrationRisk: number;
  correlationRisk: number;
  liquidityRisk: number;
}

const RiskMetrics = () => {
  const { portfolio } = usePortfolio();
  const { formatCurrency } = useCurrency();
  const [riskMetrics, setRiskMetrics] = useState<RiskMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedTimeframe, setSelectedTimeframe] = useState<'1M' | '3M' | '6M' | '1Y'>('1Y');

  useEffect(() => {
    const calculateRiskMetrics = async () => {
      if (portfolio.length === 0) {
        setRiskMetrics(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        // Calculate portfolio-level risk metrics
        const totalValue = portfolio.reduce((sum, stock) => sum + stock.totalValue, 0);
        
        // Volatility (standard deviation of returns)
        const returns = portfolio.map(stock => stock.profitLossPercent / 100);
        const avgReturn = returns.reduce((sum, r) => sum + r, 0) / returns.length;
        const variance = returns.reduce((sum, r) => sum + Math.pow(r - avgReturn, 2), 0) / returns.length;
        const volatility = Math.sqrt(variance) * 100;

        // Sharpe Ratio (simplified - assumes risk-free rate of 2%)
        const riskFreeRate = 2;
        const portfolioReturn = portfolio.reduce((sum, stock) => {
          const weight = stock.totalValue / totalValue;
          return sum + (stock.profitLossPercent * weight);
        }, 0);
        const sharpeRatio = volatility > 0 ? (portfolioReturn - riskFreeRate) / volatility : 0;

        // Beta (simplified - average of individual betas, weighted by portfolio value)
        const beta = portfolio.reduce((sum, stock) => {
          const weight = stock.totalValue / totalValue;
          // Mock beta calculation - in production, fetch from API
          const stockBeta = 0.8 + Math.random() * 0.4; // Random between 0.8-1.2
          return sum + (stockBeta * weight);
        }, 0);

        // Max Drawdown (simplified)
        const maxDrawdown = Math.min(...portfolio.map(s => s.profitLossPercent));

        // Value at Risk (VaR) - 95% confidence, simplified
        const sortedReturns = [...returns].sort((a, b) => a - b);
        const varIndex = Math.floor(sortedReturns.length * 0.05);
        const valueAtRisk = Math.abs(sortedReturns[varIndex] || 0) * totalValue;

        // Concentration Risk (Herfindahl Index)
        const weights = portfolio.map(stock => stock.totalValue / totalValue);
        const concentrationRisk = weights.reduce((sum, w) => sum + w * w, 0) * 100;

        // Correlation Risk (simplified - assumes average correlation)
        const correlationRisk = 0.6 * 100; // Mock value

        // Liquidity Risk (based on portfolio size and diversification)
        const liquidityRisk = portfolio.length < 5 ? 70 : portfolio.length < 10 ? 40 : 20;

        setRiskMetrics({
          volatility,
          sharpeRatio,
          beta,
          maxDrawdown: Math.abs(maxDrawdown),
          valueAtRisk,
          concentrationRisk,
          correlationRisk,
          liquidityRisk,
        });
      } catch (error) {
        console.error('Error calculating risk metrics:', error);
      } finally {
        setLoading(false);
      }
    };

    calculateRiskMetrics();
  }, [portfolio, selectedTimeframe]);

  const getRiskLevel = (value: number, thresholds: { low: number; medium: number }) => {
    if (value <= thresholds.low) return { level: 'Low', color: 'text-green-400', bg: 'bg-green-500/20' };
    if (value <= thresholds.medium) return { level: 'Medium', color: 'text-yellow-400', bg: 'bg-yellow-500/20' };
    return { level: 'High', color: 'text-red-400', bg: 'bg-red-500/20' };
  };

  const riskRadarData = riskMetrics ? [
    { metric: 'Volatility', value: Math.min(riskMetrics.volatility, 50), fullMark: 50 },
    { metric: 'Beta', value: Math.min(riskMetrics.beta * 20, 50), fullMark: 50 },
    { metric: 'Drawdown', value: Math.min(riskMetrics.maxDrawdown, 50), fullMark: 50 },
    { metric: 'Concentration', value: Math.min(riskMetrics.concentrationRisk, 50), fullMark: 50 },
    { metric: 'Correlation', value: Math.min(riskMetrics.correlationRisk, 50), fullMark: 50 },
    { metric: 'Liquidity', value: Math.min(riskMetrics.liquidityRisk, 50), fullMark: 50 },
  ] : [];

  const stockRiskData = portfolio.map(stock => ({
    symbol: stock.symbol,
    volatility: Math.abs(stock.profitLossPercent) / 2 + 10, // Simplified
    beta: 0.8 + Math.random() * 0.4,
    concentration: (stock.totalValue / portfolio.reduce((sum, s) => sum + s.totalValue, 0)) * 100,
  }));

  const allocationData = portfolio.map(stock => ({
    name: stock.symbol,
    value: stock.totalValue,
  }));

  const COLORS = ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#ef4444', '#06b6d4', '#84cc16'];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-400">Calculating risk metrics...</div>
      </div>
    );
  }

  if (!riskMetrics || portfolio.length === 0) {
    return (
      <div className="text-center py-12">
        <AlertTriangle className="w-16 h-16 text-gray-400 mx-auto mb-4" />
        <p className="text-gray-400">No portfolio data available for risk analysis</p>
      </div>
    );
  }

  const volatilityRisk = getRiskLevel(riskMetrics.volatility, { low: 15, medium: 30 });
  const sharpeRisk = getRiskLevel(riskMetrics.sharpeRatio, { low: 1, medium: 2 });
  const betaRisk = getRiskLevel(riskMetrics.beta, { low: 0.8, medium: 1.2 });
  const concentrationRisk = getRiskLevel(riskMetrics.concentrationRisk, { low: 20, medium: 40 });

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-primary-400 to-primary-600 bg-clip-text text-transparent">
          Risk Metrics Dashboard
        </h1>
        <p className="text-gray-400">Comprehensive risk analysis for your portfolio</p>
      </div>

      {/* Timeframe Selector */}
      <div className="glass p-4 mb-6 rounded-lg flex gap-2">
        {(['1M', '3M', '6M', '1Y'] as const).map((tf) => (
          <button
            key={tf}
            onClick={() => setSelectedTimeframe(tf)}
            className={`px-4 py-2 rounded-lg transition-all ${
              selectedTimeframe === tf
                ? 'bg-primary-500/20 text-primary-300 border border-primary-500/30'
                : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10'
            }`}
          >
            {tf}
          </button>
        ))}
      </div>

      {/* Key Risk Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
        <div className="glass p-6 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Volatility</span>
            <Activity className="w-5 h-5 text-primary-400" />
          </div>
          <div className="text-3xl font-bold text-white mb-2">{riskMetrics.volatility.toFixed(2)}%</div>
          <div className={`text-sm px-2 py-1 rounded ${volatilityRisk.bg} ${volatilityRisk.color} inline-block`}>
            {volatilityRisk.level} Risk
          </div>
        </div>

        <div className="glass p-6 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Sharpe Ratio</span>
            <TrendingDown className="w-5 h-5 text-primary-400" />
          </div>
          <div className="text-3xl font-bold text-white mb-2">{riskMetrics.sharpeRatio.toFixed(2)}</div>
          <div className={`text-sm px-2 py-1 rounded ${sharpeRisk.bg} ${sharpeRisk.color} inline-block`}>
            {sharpeRisk.level === 'Low' ? 'Poor' : sharpeRisk.level === 'Medium' ? 'Good' : 'Excellent'}
          </div>
        </div>

        <div className="glass p-6 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Beta</span>
            <BarChart3 className="w-5 h-5 text-primary-400" />
          </div>
          <div className="text-3xl font-bold text-white mb-2">{riskMetrics.beta.toFixed(2)}</div>
          <div className={`text-sm px-2 py-1 rounded ${betaRisk.bg} ${betaRisk.color} inline-block`}>
            {riskMetrics.beta < 1 ? 'Defensive' : riskMetrics.beta === 1 ? 'Market' : 'Aggressive'}
          </div>
        </div>

        <div className="glass p-6 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Value at Risk (95%)</span>
            <Shield className="w-5 h-5 text-primary-400" />
          </div>
          <div className="text-3xl font-bold text-white mb-2">{formatCurrency(riskMetrics.valueAtRisk)}</div>
          <div className="text-sm text-gray-400 mt-1">Potential loss</div>
        </div>
      </div>

      {/* Risk Radar Chart */}
      <div className="glass p-6 mb-6 rounded-lg">
        <h2 className="text-2xl font-bold mb-4">Risk Profile</h2>
        <ResponsiveContainer width="100%" height={400}>
          <RadarChart data={riskRadarData}>
            <PolarGrid />
            <PolarAngleAxis dataKey="metric" stroke="#9ca3af" />
            <PolarRadiusAxis angle={90} domain={[0, 50]} stroke="#9ca3af" />
            <Radar
              name="Risk Level"
              dataKey="value"
              stroke="#3b82f6"
              fill="#3b82f6"
              fillOpacity={0.6}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>

      {/* Portfolio Allocation */}
      <div className="glass p-6 mb-6 rounded-lg">
        <h2 className="text-2xl font-bold mb-4">Portfolio Allocation</h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={allocationData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
              >
                {allocationData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(value: number) => formatCurrency(value)} />
            </PieChart>
          </ResponsiveContainer>
          <div className="space-y-3">
            {portfolio
              .sort((a, b) => b.totalValue - a.totalValue)
              .map((stock, index) => {
                const allocation = (stock.totalValue / portfolio.reduce((sum, s) => sum + s.totalValue, 0)) * 100;
                return (
                  <div key={stock.symbol} className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-4 h-4 rounded"
                        style={{ backgroundColor: COLORS[index % COLORS.length] }}
                      />
                      <div>
                        <div className="font-semibold text-white">{stock.symbol}</div>
                        <div className="text-xs text-gray-400">{stock.name}</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold text-white">{allocation.toFixed(1)}%</div>
                      <div className="text-xs text-gray-400">{formatCurrency(stock.totalValue)}</div>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      </div>

      {/* Individual Stock Risk Analysis */}
      <div className="glass p-6 mb-6 rounded-lg">
        <h2 className="text-2xl font-bold mb-4">Individual Stock Risk</h2>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={stockRiskData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
            <XAxis dataKey="symbol" stroke="#9ca3af" />
            <YAxis stroke="#9ca3af" />
            <Tooltip
              contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
            />
            <Legend />
            <Bar dataKey="volatility" fill="#ef4444" name="Volatility %" />
            <Bar dataKey="beta" fill="#f59e0b" name="Beta" />
            <Bar dataKey="concentration" fill="#3b82f6" name="Allocation %" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Risk Recommendations */}
      <div className="glass p-6 rounded-lg">
        <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
          <Target className="w-6 h-6 text-primary-400" />
          Risk Recommendations
        </h2>
        <div className="space-y-4">
          {riskMetrics.concentrationRisk > 40 && (
            <div className="p-4 bg-yellow-500/20 border border-yellow-500/30 rounded-lg">
              <div className="font-semibold text-yellow-400 mb-1">High Concentration Risk</div>
              <div className="text-sm text-gray-300">
                Your portfolio is highly concentrated. Consider diversifying across more stocks to reduce risk.
              </div>
            </div>
          )}
          {riskMetrics.volatility > 30 && (
            <div className="p-4 bg-red-500/20 border border-red-500/30 rounded-lg">
              <div className="font-semibold text-red-400 mb-1">High Volatility</div>
              <div className="text-sm text-gray-300">
                Your portfolio shows high volatility. Consider adding more stable, defensive stocks to balance risk.
              </div>
            </div>
          )}
          {riskMetrics.sharpeRatio < 1 && (
            <div className="p-4 bg-yellow-500/20 border border-yellow-500/30 rounded-lg">
              <div className="font-semibold text-yellow-400 mb-1">Low Risk-Adjusted Returns</div>
              <div className="text-sm text-gray-300">
                Your Sharpe ratio is below 1. Consider rebalancing to improve risk-adjusted returns.
              </div>
            </div>
          )}
          {portfolio.length < 5 && (
            <div className="p-4 bg-blue-500/20 border border-blue-500/30 rounded-lg">
              <div className="font-semibold text-blue-400 mb-1">Low Diversification</div>
              <div className="text-sm text-gray-300">
                You have fewer than 5 stocks. Consider adding more positions to improve diversification.
              </div>
            </div>
          )}
          {riskMetrics.concentrationRisk <= 20 && riskMetrics.volatility <= 20 && portfolio.length >= 10 && (
            <div className="p-4 bg-green-500/20 border border-green-500/30 rounded-lg">
              <div className="font-semibold text-green-400 mb-1">Well-Diversified Portfolio</div>
              <div className="text-sm text-gray-300">
                Your portfolio shows good diversification and risk management. Keep up the good work!
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default RiskMetrics;

