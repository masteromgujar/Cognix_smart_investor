import { useState, useEffect } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { useCurrency } from '../context/CurrencyContext';
import { useTransactions } from '../context/TransactionsContext';
import { DollarSign, TrendingDown, AlertCircle, CheckCircle, Info, Calculator } from 'lucide-react';
import { subDays, isAfter } from 'date-fns';

interface TaxLossOpportunity {
  symbol: string;
  name: string;
  currentPrice: number;
  purchasePrice: number;
  shares: number;
  currentValue: number;
  costBasis: number;
  unrealizedLoss: number;
  unrealizedLossPercent: number;
  daysHeld: number;
  washSaleRisk: 'low' | 'medium' | 'high';
  recommendation: 'harvest' | 'hold' | 'review';
  suggestedAction: string;
  taxSavings: number;
}

const TaxLossHarvesting = () => {
  const { portfolio } = usePortfolio();
  const { formatCurrency } = useCurrency();
  const { transactions } = useTransactions();
  const [opportunities, setOpportunities] = useState<TaxLossOpportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [taxRate, setTaxRate] = useState(30); // Default 30% tax rate
  const [minLossThreshold, setMinLossThreshold] = useState(100); // Minimum loss to consider

  useEffect(() => {
    const calculateOpportunities = () => {
      if (portfolio.length === 0) {
        setOpportunities([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const today = new Date();
        const thirtyDaysAgo = subDays(today, 30);
        const sixtyDaysAgo = subDays(today, 60);

        // Get recent transactions to check for wash sale risk
        const recentTransactions = transactions.filter(t => {
          const txDate = new Date(t.date);
          return isAfter(txDate, sixtyDaysAgo);
        });

        const opps: TaxLossOpportunity[] = portfolio
          .filter(stock => stock.profitLoss < 0) // Only stocks with losses
          .map(stock => {
            const unrealizedLoss = Math.abs(stock.profitLoss);
            const unrealizedLossPercent = Math.abs(stock.profitLossPercent);
            const purchaseDate = new Date(stock.purchaseDate);
            const daysHeld = Math.floor((today.getTime() - purchaseDate.getTime()) / (1000 * 60 * 60 * 24));

            // Check for wash sale risk
            const recentBuys = recentTransactions.filter(
              t => t.symbol === stock.symbol && t.type === 'buy' && isAfter(new Date(t.date), thirtyDaysAgo)
            );
            const recentSells = recentTransactions.filter(
              t => t.symbol === stock.symbol && t.type === 'sell' && isAfter(new Date(t.date), thirtyDaysAgo)
            );

            let washSaleRisk: 'low' | 'medium' | 'high' = 'low';
            if (recentBuys.length > 0 || recentSells.length > 0) {
              washSaleRisk = 'high';
            } else if (daysHeld < 31) {
              washSaleRisk = 'medium';
            }

            // Calculate tax savings (assuming long-term capital gains rate)
            const isLongTerm = daysHeld >= 365;
            const effectiveTaxRate = isLongTerm ? taxRate * 0.85 : taxRate; // Long-term is typically lower
            const taxSavings = unrealizedLoss * (effectiveTaxRate / 100);

            // Determine recommendation
            let recommendation: 'harvest' | 'hold' | 'review' = 'review';
            let suggestedAction = '';

            if (unrealizedLoss >= minLossThreshold && washSaleRisk === 'low' && daysHeld >= 31) {
              recommendation = 'harvest';
              suggestedAction = `Sell ${stock.symbol} to realize ${formatCurrency(unrealizedLoss)} in tax losses. You can save ${formatCurrency(taxSavings)} in taxes. Consider buying a similar stock to maintain market exposure.`;
            } else if (washSaleRisk === 'high') {
              recommendation = 'hold';
              suggestedAction = `High wash sale risk. Wait 30+ days after recent transactions before harvesting.`;
            } else if (daysHeld < 31) {
              recommendation = 'hold';
              suggestedAction = `Hold for at least 31 days to qualify for long-term capital loss treatment.`;
            } else if (unrealizedLoss < minLossThreshold) {
              recommendation = 'review';
              suggestedAction = `Loss is below your threshold. Consider harvesting if you have other tax needs.`;
            } else {
              recommendation = 'review';
              suggestedAction = `Review this position. Loss harvesting could save ${formatCurrency(taxSavings)} in taxes.`;
            }

            return {
              symbol: stock.symbol,
              name: stock.name,
              currentPrice: stock.price,
              purchasePrice: stock.purchasePrice,
              shares: stock.shares,
              currentValue: stock.totalValue,
              costBasis: stock.shares * stock.purchasePrice,
              unrealizedLoss,
              unrealizedLossPercent,
              daysHeld,
              washSaleRisk,
              recommendation,
              suggestedAction,
              taxSavings,
            };
          })
          .filter(opp => opp.unrealizedLoss >= minLossThreshold / 2) // Filter by threshold
          .sort((a, b) => b.taxSavings - a.taxSavings); // Sort by potential tax savings

        setOpportunities(opps);
      } catch (error) {
        console.error('Error calculating tax loss opportunities:', error);
      } finally {
        setLoading(false);
      }
    };

    calculateOpportunities();
  }, [portfolio, transactions, taxRate, minLossThreshold]);

  const totalTaxSavings = opportunities
    .filter(opp => opp.recommendation === 'harvest')
    .reduce((sum, opp) => sum + opp.taxSavings, 0);

  const harvestableOpportunities = opportunities.filter(opp => opp.recommendation === 'harvest').length;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-400">Analyzing tax loss harvesting opportunities...</div>
      </div>
    );
  }

  if (portfolio.length === 0) {
    return (
      <div className="text-center py-12">
        <Calculator className="w-16 h-16 text-gray-400 mx-auto mb-4" />
        <p className="text-gray-400">No portfolio data available</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-primary-400 to-primary-600 bg-clip-text text-transparent">
          Tax Loss Harvesting
        </h1>
        <p className="text-gray-400">Identify opportunities to offset capital gains with tax losses</p>
      </div>

      {/* Settings */}
      <div className="glass p-6 mb-6 rounded-lg">
        <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
          <Calculator className="w-5 h-5 text-primary-400" />
          Tax Settings
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm text-gray-400 mb-2">Tax Rate (%)</label>
            <input
              type="number"
              min="0"
              max="50"
              value={taxRate}
              onChange={(e) => setTaxRate(Number(e.target.value))}
              className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-primary-500"
            />
            <p className="text-xs text-gray-500 mt-1">Your marginal tax rate for capital gains</p>
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-2">Minimum Loss Threshold</label>
            <input
              type="number"
              min="0"
              value={minLossThreshold}
              onChange={(e) => setMinLossThreshold(Number(e.target.value))}
              className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-primary-500"
            />
            <p className="text-xs text-gray-500 mt-1">Minimum unrealized loss to consider (in currency)</p>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <div className="glass p-6 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Total Tax Savings</span>
            <DollarSign className="w-5 h-5 text-primary-400" />
          </div>
          <div className="text-3xl font-bold text-green-400">{formatCurrency(totalTaxSavings)}</div>
          <div className="text-sm text-gray-400 mt-1">Potential savings from harvesting</div>
        </div>
        <div className="glass p-6 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Harvestable Opportunities</span>
            <CheckCircle className="w-5 h-5 text-primary-400" />
          </div>
          <div className="text-3xl font-bold text-white">{harvestableOpportunities}</div>
          <div className="text-sm text-gray-400 mt-1">Ready to harvest</div>
        </div>
        <div className="glass p-6 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Total Opportunities</span>
            <TrendingDown className="w-5 h-5 text-primary-400" />
          </div>
          <div className="text-3xl font-bold text-white">{opportunities.length}</div>
          <div className="text-sm text-gray-400 mt-1">Stocks with unrealized losses</div>
        </div>
      </div>

      {/* Info Box */}
      <div className="glass p-6 mb-6 rounded-lg border border-blue-500/30 bg-blue-500/10">
        <div className="flex items-start gap-3">
          <Info className="w-5 h-5 text-blue-400 mt-0.5" />
          <div>
            <div className="font-semibold text-blue-400 mb-1">About Tax Loss Harvesting</div>
            <div className="text-sm text-gray-300 space-y-1">
              <p>
                Tax loss harvesting allows you to sell investments at a loss to offset capital gains taxes.
                You can deduct up to $3,000 in net capital losses per year against ordinary income.
              </p>
              <p className="mt-2">
                <strong>Wash Sale Rule:</strong> You cannot claim a loss if you buy the same or substantially identical
                security within 30 days before or after the sale. Consider buying a similar but different security to maintain market exposure.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Opportunities Table */}
      <div className="glass rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-white/5">
              <tr>
                <th className="text-left py-3 px-4 text-gray-400 font-semibold">Symbol</th>
                <th className="text-right py-3 px-4 text-gray-400 font-semibold">Unrealized Loss</th>
                <th className="text-right py-3 px-4 text-gray-400 font-semibold">Loss %</th>
                <th className="text-right py-3 px-4 text-gray-400 font-semibold">Days Held</th>
                <th className="text-center py-3 px-4 text-gray-400 font-semibold">Wash Sale Risk</th>
                <th className="text-right py-3 px-4 text-gray-400 font-semibold">Tax Savings</th>
                <th className="text-center py-3 px-4 text-gray-400 font-semibold">Recommendation</th>
                <th className="text-left py-3 px-4 text-gray-400 font-semibold">Action</th>
              </tr>
            </thead>
            <tbody>
              {opportunities.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-8 text-gray-400">
                    No tax loss harvesting opportunities found. All positions are profitable or below threshold.
                  </td>
                </tr>
              ) : (
                opportunities.map((opp) => (
                  <tr key={opp.symbol} className="border-t border-white/5 hover:bg-white/5">
                    <td className="py-4 px-4">
                      <div>
                        <div className="font-semibold text-white">{opp.symbol}</div>
                        <div className="text-xs text-gray-400">{opp.name}</div>
                      </div>
                    </td>
                    <td className="py-4 px-4 text-right">
                      <div className="font-semibold text-red-400">{formatCurrency(opp.unrealizedLoss)}</div>
                    </td>
                    <td className="py-4 px-4 text-right text-red-400">
                      {opp.unrealizedLossPercent.toFixed(2)}%
                    </td>
                    <td className="py-4 px-4 text-right text-gray-300">
                      {opp.daysHeld} days
                    </td>
                    <td className="py-4 px-4 text-center">
                      {opp.washSaleRisk === 'low' ? (
                        <span className="px-3 py-1 bg-green-500/20 text-green-300 rounded-lg text-xs font-semibold">
                          Low
                        </span>
                      ) : opp.washSaleRisk === 'medium' ? (
                        <span className="px-3 py-1 bg-yellow-500/20 text-yellow-300 rounded-lg text-xs font-semibold">
                          Medium
                        </span>
                      ) : (
                        <span className="px-3 py-1 bg-red-500/20 text-red-300 rounded-lg text-xs font-semibold">
                          High
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-4 text-right">
                      <div className="font-semibold text-green-400">{formatCurrency(opp.taxSavings)}</div>
                    </td>
                    <td className="py-4 px-4 text-center">
                      {opp.recommendation === 'harvest' ? (
                        <span className="px-3 py-1 bg-green-500/20 text-green-300 rounded-lg text-xs font-semibold">
                          Harvest
                        </span>
                      ) : opp.recommendation === 'hold' ? (
                        <span className="px-3 py-1 bg-yellow-500/20 text-yellow-300 rounded-lg text-xs font-semibold">
                          Hold
                        </span>
                      ) : (
                        <span className="px-3 py-1 bg-blue-500/20 text-blue-300 rounded-lg text-xs font-semibold">
                          Review
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-4">
                      <div className="text-sm text-gray-300 max-w-xs">{opp.suggestedAction}</div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Wash Sale Warning */}
      {opportunities.some(opp => opp.washSaleRisk === 'high') && (
        <div className="glass p-6 mt-6 rounded-lg border border-red-500/30 bg-red-500/10">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-400 mt-0.5" />
            <div>
              <div className="font-semibold text-red-400 mb-1">Wash Sale Warning</div>
              <div className="text-sm text-gray-300">
                Some positions have high wash sale risk due to recent transactions. Wait 30+ days after your last
                purchase or sale before harvesting losses to avoid violating the wash sale rule.
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TaxLossHarvesting;

