import { useState, useEffect } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { useCurrency } from '../context/CurrencyContext';
import { RebalancingSuggestion } from '../types';
import { Target, TrendingUp, TrendingDown, Minus, Plus, AlertCircle, CheckCircle2 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const Rebalancing = () => {
  const { portfolio } = usePortfolio();
  const { formatCurrency } = useCurrency();
  const [targetAllocations, setTargetAllocations] = useState<{ [symbol: string]: number }>({});
  const [suggestions, setSuggestions] = useState<RebalancingSuggestion[]>([]);
  const [totalTarget, setTotalTarget] = useState(100);

  useEffect(() => {
    // Load saved target allocations
    const saved = localStorage.getItem('cognix-target-allocations');
    if (saved) {
      setTargetAllocations(JSON.parse(saved));
    } else {
      // Initialize with equal allocation
      const equalAllocation = portfolio.length > 0 ? 100 / portfolio.length : 0;
      const initial: { [symbol: string]: number } = {};
      portfolio.forEach(stock => {
        initial[stock.symbol] = equalAllocation;
      });
      setTargetAllocations(initial);
    }
  }, [portfolio.length]);

  useEffect(() => {
    localStorage.setItem('cognix-target-allocations', JSON.stringify(targetAllocations));
    calculateRebalancing();
  }, [targetAllocations, portfolio]);

  const calculateRebalancing = () => {
    if (portfolio.length === 0) {
      setSuggestions([]);
      return;
    }

    const totalValue = portfolio.reduce((sum, stock) => sum + stock.totalValue, 0);
    if (totalValue === 0) {
      setSuggestions([]);
      return;
    }

    const newSuggestions: RebalancingSuggestion[] = portfolio.map(stock => {
      const currentAllocation = (stock.totalValue / totalValue) * 100;
      const targetAllocation = targetAllocations[stock.symbol] || 0;
      const difference = targetAllocation - currentAllocation;
      
      let action: 'buy' | 'sell' | 'hold' = 'hold';
      if (Math.abs(difference) < 1) {
        action = 'hold';
      } else if (difference > 0) {
        action = 'buy';
      } else {
        action = 'sell';
      }

      const targetValue = (targetAllocation / 100) * totalValue;
      const currentValue = stock.totalValue;
      const valueDifference = targetValue - currentValue;
      const suggestedShares = stock.price > 0 ? Math.abs(valueDifference) / stock.price : 0;

      return {
        symbol: stock.symbol,
        currentAllocation,
        targetAllocation,
        difference,
        action,
        suggestedShares: Math.round(suggestedShares),
        suggestedValue: Math.abs(valueDifference),
      };
    });

    setSuggestions(newSuggestions);
  };

  const handleTargetChange = (symbol: string, value: number) => {
    const newAllocations = { ...targetAllocations };
    newAllocations[symbol] = Math.max(0, Math.min(100, value));
    
    const currentTotal = Object.values(newAllocations).reduce((sum, val) => sum + val, 0);
    setTotalTarget(currentTotal);
    setTargetAllocations(newAllocations);
  };

  const handleEqualAllocation = () => {
    if (portfolio.length === 0) return;
    const equalAllocation = 100 / portfolio.length;
    const newAllocations: { [symbol: string]: number } = {};
    portfolio.forEach(stock => {
      newAllocations[stock.symbol] = equalAllocation;
    });
    setTargetAllocations(newAllocations);
    setTotalTarget(100);
  };

  const currentAllocationData = portfolio.map(stock => {
    const totalValue = portfolio.reduce((sum, s) => sum + s.totalValue, 0);
    return {
      symbol: stock.symbol,
      current: totalValue > 0 ? (stock.totalValue / totalValue) * 100 : 0,
      target: targetAllocations[stock.symbol] || 0,
    };
  });

  const needsRebalancing = suggestions.filter(s => s.action !== 'hold').length;
  const totalDifference = suggestions.reduce((sum, s) => sum + Math.abs(s.suggestedValue), 0);

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-primary-400 to-primary-600 bg-clip-text text-transparent">
          Portfolio Rebalancing
        </h1>
        <p className="text-gray-400">Set target allocations and get rebalancing suggestions</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <div className="glass p-6 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Total Target</span>
            <Target className="w-5 h-5 text-primary-400" />
          </div>
          <div className={`text-3xl font-bold ${totalTarget === 100 ? 'text-green-400' : 'text-yellow-400'}`}>
            {totalTarget.toFixed(1)}%
          </div>
          {totalTarget !== 100 && (
            <p className="text-xs text-yellow-400 mt-2">Target should equal 100%</p>
          )}
        </div>
        <div className="glass p-6 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Stocks Needing Rebalancing</span>
            <AlertCircle className="w-5 h-5 text-primary-400" />
          </div>
          <div className="text-3xl font-bold text-white">{needsRebalancing}</div>
          <p className="text-xs text-gray-400 mt-2">out of {portfolio.length} stocks</p>
        </div>
        <div className="glass p-6 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Total Rebalancing Value</span>
            <TrendingUp className="w-5 h-5 text-primary-400" />
          </div>
          <div className="text-3xl font-bold text-white">{formatCurrency(totalDifference)}</div>
          <p className="text-xs text-gray-400 mt-2">Total adjustment needed</p>
        </div>
      </div>

      {/* Target Allocation Setup */}
      <div className="glass p-6 mb-6 rounded-lg">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Target className="w-6 h-6 text-primary-400" />
            Target Allocations
          </h2>
          <button
            onClick={handleEqualAllocation}
            className="px-4 py-2 bg-primary-500/20 hover:bg-primary-500/30 text-primary-300 rounded-lg transition-all text-sm"
          >
            Equal Allocation
          </button>
        </div>
        <div className="space-y-3">
          {portfolio.map(stock => {
            const target = targetAllocations[stock.symbol] || 0;
            return (
              <div key={stock.symbol} className="flex items-center gap-4">
                <div className="w-32">
                  <span className="font-semibold text-white">{stock.symbol}</span>
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.1"
                      value={target}
                      onChange={(e) => handleTargetChange(stock.symbol, parseFloat(e.target.value) || 0)}
                      className="flex-1 px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-primary-500"
                    />
                    <span className="text-gray-400 w-8">%</span>
                  </div>
                </div>
                <div className="w-24 text-right text-gray-400 text-sm">
                  Current: {(() => {
                    const totalValue = portfolio.reduce((sum, s) => sum + s.totalValue, 0);
                    return totalValue > 0 ? ((stock.totalValue / totalValue) * 100).toFixed(1) : '0.0';
                  })()}%
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Allocation Comparison Chart */}
      <div className="glass p-6 mb-6 rounded-lg">
        <h2 className="text-2xl font-bold mb-4">Current vs Target Allocation</h2>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={currentAllocationData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
            <XAxis dataKey="symbol" stroke="#9ca3af" />
            <YAxis stroke="#9ca3af" />
            <Tooltip
              contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
              formatter={(value: number) => `${value.toFixed(1)}%`}
            />
            <Legend />
            <Bar dataKey="current" fill="#3b82f6" name="Current %" />
            <Bar dataKey="target" fill="#10b981" name="Target %" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Rebalancing Suggestions */}
      <div className="glass p-6 rounded-lg">
        <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
          <TrendingUp className="w-6 h-6 text-primary-400" />
          Rebalancing Suggestions
        </h2>
        {suggestions.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-gray-400">Add stocks to your portfolio to see rebalancing suggestions</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/10">
                  <th className="text-left py-3 px-4 text-gray-400 font-semibold">Symbol</th>
                  <th className="text-right py-3 px-4 text-gray-400 font-semibold">Current %</th>
                  <th className="text-right py-3 px-4 text-gray-400 font-semibold">Target %</th>
                  <th className="text-right py-3 px-4 text-gray-400 font-semibold">Difference</th>
                  <th className="text-center py-3 px-4 text-gray-400 font-semibold">Action</th>
                  <th className="text-right py-3 px-4 text-gray-400 font-semibold">Shares</th>
                  <th className="text-right py-3 px-4 text-gray-400 font-semibold">Value</th>
                </tr>
              </thead>
              <tbody>
                {suggestions.map((suggestion) => {
                  return (
                    <tr key={suggestion.symbol} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                      <td className="py-4 px-4">
                        <span className="font-bold text-white">{suggestion.symbol}</span>
                      </td>
                      <td className="py-4 px-4 text-right text-white">
                        {suggestion.currentAllocation.toFixed(2)}%
                      </td>
                      <td className="py-4 px-4 text-right text-white">
                        {suggestion.targetAllocation.toFixed(2)}%
                      </td>
                      <td className={`py-4 px-4 text-right font-semibold ${
                        Math.abs(suggestion.difference) < 1
                          ? 'text-gray-400'
                          : suggestion.difference > 0
                          ? 'text-green-400'
                          : 'text-red-400'
                      }`}>
                        {suggestion.difference >= 0 ? '+' : ''}{suggestion.difference.toFixed(2)}%
                      </td>
                      <td className="py-4 px-4 text-center">
                        {suggestion.action === 'hold' ? (
                          <span className="px-3 py-1 bg-gray-500/20 text-gray-300 rounded-full text-xs font-semibold flex items-center justify-center gap-1">
                            <CheckCircle2 className="w-3 h-3" />
                            HOLD
                          </span>
                        ) : suggestion.action === 'buy' ? (
                          <span className="px-3 py-1 bg-green-500/20 text-green-300 rounded-full text-xs font-semibold flex items-center justify-center gap-1">
                            <Plus className="w-3 h-3" />
                            BUY
                          </span>
                        ) : (
                          <span className="px-3 py-1 bg-red-500/20 text-red-300 rounded-full text-xs font-semibold flex items-center justify-center gap-1">
                            <Minus className="w-3 h-3" />
                            SELL
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-4 text-right text-white">
                        {suggestion.action !== 'hold' ? suggestion.suggestedShares : '-'}
                      </td>
                      <td className="py-4 px-4 text-right text-white">
                        {suggestion.action !== 'hold' ? formatCurrency(suggestion.suggestedValue) : '-'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default Rebalancing;

