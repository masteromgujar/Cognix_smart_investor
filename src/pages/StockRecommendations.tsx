import { useState, useEffect } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { useCurrency } from '../context/CurrencyContext';
import { getCompanyOverview, getStockQuote, getXAIReasoning, searchStocks } from '../services/api';
import { Sparkles, TrendingUp, TrendingDown, Star, AlertCircle, Search, Plus } from 'lucide-react';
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

interface StockRecommendation {
  symbol: string;
  name: string;
  price: number;
  changePercent: number;
  score: number;
  reasons: string[];
  sector: string;
  industry: string;
  marketCap: string;
  peRatio: string;
  dividendYield: string;
  recommendation: 'strong_buy' | 'buy' | 'hold';
  xaiScore?: number;
}

const StockRecommendations = () => {
  const { portfolio, addStock } = usePortfolio();
  const { formatCurrency } = useCurrency();
  const [recommendations, setRecommendations] = useState<StockRecommendation[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<'diversification' | 'growth' | 'value' | 'dividend'>('diversification');

  useEffect(() => {
    const generateRecommendations = async () => {
      if (portfolio.length === 0) {
        setRecommendations([]);
        return;
      }

      setLoading(true);
      try {
        // Analyze current portfolio
        const portfolioSectors = new Set<string>();
        const portfolioSymbols = new Set(portfolio.map(s => s.symbol));
        
        // Get sectors from portfolio
        for (const stock of portfolio) {
          try {
            const overview = await getCompanyOverview(stock.symbol);
            if (overview?.Sector) {
              portfolioSectors.add(overview.Sector);
            }
          } catch (error) {
            console.error(`Error fetching sector for ${stock.symbol}:`, error);
          }
        }

        // Popular stocks for diversification (these would ideally come from an API or be configurable)
        const popularStocks = [
          'AAPL', 'MSFT', 'GOOGL', 'AMZN', 'TSLA', 'META', 'NVDA', 'JPM', 'V', 'JNJ',
          'WMT', 'PG', 'UNH', 'MA', 'HD', 'DIS', 'NFLX', 'BAC', 'XOM', 'CVX'
        ];

        // Filter out stocks already in portfolio
        const candidateSymbols = popularStocks.filter(s => !portfolioSymbols.has(s));
        
        const recs: StockRecommendation[] = [];

        // Analyze candidates based on category
        for (const symbol of candidateSymbols.slice(0, 10)) {
          try {
            const [quote, overview, xaiReasoning] = await Promise.all([
              getStockQuote(symbol),
              getCompanyOverview(symbol),
              getXAIReasoning(symbol).catch(() => null),
            ]);

            if (!quote || !overview) continue;

            const reasons: string[] = [];
            let score = 50; // Base score

            // Diversification scoring
            if (selectedCategory === 'diversification') {
              const stockSector = overview.Sector || 'Unknown';
              if (!portfolioSectors.has(stockSector)) {
                score += 20;
                reasons.push(`Adds diversification - ${stockSector} sector not in portfolio`);
              }
              if (portfolioSectors.size < 3) {
                score += 15;
                reasons.push('Increases sector diversification');
              }
            }

            // Growth scoring
            if (selectedCategory === 'growth') {
              const peRatio = overview.PERatio ? parseFloat(overview.PERatio) : 0;
              const epsGrowth = overview.EPSGrowth ? parseFloat(overview.EPSGrowth) : 0;
              if (epsGrowth > 10) {
                score += 15;
                reasons.push(`Strong EPS growth: ${epsGrowth.toFixed(1)}%`);
              }
              if (peRatio > 0 && peRatio < 30) {
                score += 10;
                reasons.push('Reasonable valuation');
              }
            }

            // Value scoring
            if (selectedCategory === 'value') {
              const peRatio = overview.PERatio ? parseFloat(overview.PERatio) : 0;
              const dividendYield = overview.DividendYield ? parseFloat(overview.DividendYield) : 0;
              if (peRatio > 0 && peRatio < 20) {
                score += 15;
                reasons.push('Low P/E ratio - good value');
              }
              if (dividendYield > 2) {
                score += 10;
                reasons.push(`Attractive dividend yield: ${dividendYield.toFixed(2)}%`);
              }
            }

            // Dividend scoring
            if (selectedCategory === 'dividend') {
              const dividendYield = overview.DividendYield ? parseFloat(overview.DividendYield) : 0;
              if (dividendYield > 3) {
                score += 20;
                reasons.push(`High dividend yield: ${dividendYield.toFixed(2)}%`);
              }
              if (dividendYield > 0) {
                score += 10;
                reasons.push('Pays regular dividends');
              }
            }

            // XAI score boost
            if (xaiReasoning) {
              score += (xaiReasoning.overallScore - 50) * 0.3;
              reasons.push(`XAI Score: ${xaiReasoning.overallScore.toFixed(0)}/100`);
            }

            // Market cap consideration
            const marketCap = overview.MarketCapitalization ? parseFloat(overview.MarketCapitalization) : 0;
            if (marketCap > 10000000000) { // > $10B
              score += 5;
              reasons.push('Large cap - stable company');
            }

            // Price momentum
            if (quote.changePercent > 0) {
              score += 5;
            }

            // Determine recommendation
            let recommendation: 'strong_buy' | 'buy' | 'hold' = 'hold';
            if (score >= 75) recommendation = 'strong_buy';
            else if (score >= 60) recommendation = 'buy';

            recs.push({
              symbol,
              name: overview.Name || symbol,
              price: quote.price,
              changePercent: quote.changePercent,
              score: Math.min(100, Math.max(0, score)),
              reasons: reasons.length > 0 ? reasons : ['Good addition to portfolio'],
              sector: overview.Sector || 'Unknown',
              industry: overview.Industry || 'Unknown',
              marketCap: marketCap > 0 ? formatCurrency(marketCap) : 'N/A',
              peRatio: overview.PERatio || 'N/A',
              dividendYield: overview.DividendYield ? `${parseFloat(overview.DividendYield).toFixed(2)}%` : 'N/A',
              recommendation,
              xaiScore: xaiReasoning?.overallScore,
            });
          } catch (error) {
            console.error(`Error analyzing ${symbol}:`, error);
          }
        }

        // Sort by score
        recs.sort((a, b) => b.score - a.score);
        setRecommendations(recs);
      } catch (error) {
        console.error('Error generating recommendations:', error);
      } finally {
        setLoading(false);
      }
    };

    generateRecommendations();
  }, [portfolio, selectedCategory]);

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;

    setLoading(true);
    try {
      const results = await searchStocks(searchQuery);
      setSearchResults(results.slice(0, 5));
    } catch (error) {
      console.error('Error searching stocks:', error);
      setSearchResults([]);
    } finally {
      setLoading(false);
    }
  };

  const handleAddRecommendation = async (symbol: string, name: string) => {
    try {
      const quote = await getStockQuote(symbol);
      if (!quote) {
        alert('Unable to fetch stock price');
        return;
      }

      const shares = prompt(`Enter number of shares for ${symbol}:`);
      if (!shares) return;

      const sharesNum = parseFloat(shares);
      if (isNaN(sharesNum) || sharesNum <= 0) {
        alert('Please enter a valid number of shares');
        return;
      }

      const purchasePrice = prompt(`Enter purchase price (current: ${formatCurrency(quote.price)}):`);
      if (!purchasePrice) return;

      const priceNum = parseFloat(purchasePrice);
      if (isNaN(priceNum) || priceNum <= 0) {
        alert('Please enter a valid purchase price');
        return;
      }

      const purchaseDate = prompt('Enter purchase date (YYYY-MM-DD) or leave empty for today:') || new Date().toISOString().split('T')[0];

      const totalValue = sharesNum * quote.price;
      const profitLoss = totalValue - (sharesNum * priceNum);
      const profitLossPercent = ((quote.price - priceNum) / priceNum) * 100;

      const purchaseDateObj = new Date(purchaseDate);
      const today = new Date();
      const daysHeld = Math.floor((today.getTime() - purchaseDateObj.getTime()) / (1000 * 60 * 60 * 24));
      const yearsHeld = daysHeld / 365;
      const annualizedReturn = yearsHeld > 0 
        ? (Math.pow(1 + profitLossPercent / 100, 1 / yearsHeld) - 1) * 100 
        : profitLossPercent;

      addStock({
        symbol,
        name,
        price: quote.price,
        change: quote.change,
        changePercent: quote.changePercent,
        volume: quote.volume,
        shares: sharesNum,
        purchasePrice: priceNum,
        purchaseDate,
        totalValue,
        profitLoss,
        profitLossPercent,
        daysHeld,
        annualizedReturn,
      });

      alert(`${symbol} added to portfolio successfully!`);
    } catch (error) {
      console.error('Error adding stock:', error);
      alert('Error adding stock. Please try again.');
    }
  };

  const getRecommendationColor = (rec: 'strong_buy' | 'buy' | 'hold') => {
    switch (rec) {
      case 'strong_buy':
        return 'bg-green-500/20 text-green-300 border-green-500/30';
      case 'buy':
        return 'bg-blue-500/20 text-blue-300 border-blue-500/30';
      default:
        return 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30';
    }
  };

  if (portfolio.length === 0) {
    return (
      <div className="text-center py-12">
        <Sparkles className="w-16 h-16 text-gray-400 mx-auto mb-4" />
        <p className="text-gray-400 mb-4">No portfolio data available</p>
        <p className="text-sm text-gray-500">Add stocks to your portfolio to get personalized recommendations</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-primary-400 to-primary-600 bg-clip-text text-transparent">
          Stock Recommendations
        </h1>
        <p className="text-gray-400">AI-powered stock suggestions based on your portfolio analysis</p>
      </div>

      {/* Category Selector */}
      <div className="glass p-6 mb-6 rounded-lg">
        <h2 className="text-xl font-bold mb-4">Recommendation Category</h2>
        <div className="flex flex-wrap gap-2">
          {([
            { key: 'diversification', label: 'Diversification' },
            { key: 'growth', label: 'Growth' },
            { key: 'value', label: 'Value' },
            { key: 'dividend', label: 'Dividend' },
          ] as const).map((cat) => (
            <button
              key={cat.key}
              onClick={() => setSelectedCategory(cat.key)}
              className={`px-4 py-2 rounded-lg transition-all ${
                selectedCategory === cat.key
                  ? 'bg-primary-500/20 text-primary-300 border border-primary-500/30'
                  : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Search for Specific Stock */}
      <div className="glass p-6 mb-6 rounded-lg">
        <h2 className="text-xl font-bold mb-4">Search for Stock Recommendation</h2>
        <div className="flex gap-2">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
            placeholder="Search by symbol or company name..."
            className="flex-1 px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-primary-500"
          />
          <button
            onClick={handleSearch}
            disabled={loading}
            className="flex items-center gap-2 px-6 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition-all disabled:opacity-50"
          >
            <Search className="w-5 h-5" />
            Search
          </button>
        </div>
        {searchResults.length > 0 && (
          <div className="mt-4 space-y-2">
            {searchResults.map((stock) => (
              <div
                key={stock.symbol}
                className="flex items-center justify-between p-3 bg-white/5 rounded-lg hover:bg-white/10 cursor-pointer"
                onClick={() => handleAddRecommendation(stock.symbol, stock.name)}
              >
                <div>
                  <div className="font-semibold text-white">{stock.symbol}</div>
                  <div className="text-sm text-gray-400">{stock.name}</div>
                </div>
                <button className="px-3 py-1 bg-primary-500/20 hover:bg-primary-500/30 text-primary-300 rounded-lg text-sm">
                  Add to Portfolio
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {loading && recommendations.length === 0 ? (
        <div className="flex items-center justify-center h-64">
          <div className="text-gray-400">Analyzing portfolio and generating recommendations...</div>
        </div>
      ) : (
        <>
          {/* Recommendations List */}
          <div className="space-y-4 mb-6">
            {recommendations.length === 0 ? (
              <div className="glass p-12 text-center rounded-lg">
                <AlertCircle className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-400">No recommendations found</p>
              </div>
            ) : (
              recommendations.map((rec) => (
                <div
                  key={rec.symbol}
                  className="glass p-6 rounded-lg border border-white/10 hover:border-primary-500/30 transition-all"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-2xl font-bold text-white">{rec.symbol}</h3>
                        <span className={`px-3 py-1 rounded-lg text-xs font-semibold border ${getRecommendationColor(rec.recommendation)}`}>
                          {rec.recommendation === 'strong_buy' ? 'Strong Buy' : rec.recommendation === 'buy' ? 'Buy' : 'Hold'}
                        </span>
                        <div className="flex items-center gap-1">
                          <Star className="w-5 h-5 text-yellow-400 fill-yellow-400" />
                          <span className="text-lg font-bold text-yellow-400">{rec.score.toFixed(0)}</span>
                        </div>
                      </div>
                      <div className="text-lg text-gray-300 mb-2">{rec.name}</div>
                      <div className="flex items-center gap-4 text-sm text-gray-400">
                        <span>{rec.sector}</span>
                        <span>•</span>
                        <span>{rec.industry}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-bold text-white mb-1">{formatCurrency(rec.price)}</div>
                      <div className={`text-sm font-semibold ${rec.changePercent >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                        {rec.changePercent >= 0 ? '+' : ''}{rec.changePercent.toFixed(2)}%
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                    <div className="p-3 bg-white/5 rounded-lg">
                      <div className="text-xs text-gray-400 mb-1">Market Cap</div>
                      <div className="text-sm font-semibold text-white">{rec.marketCap}</div>
                    </div>
                    <div className="p-3 bg-white/5 rounded-lg">
                      <div className="text-xs text-gray-400 mb-1">P/E Ratio</div>
                      <div className="text-sm font-semibold text-white">{rec.peRatio}</div>
                    </div>
                    <div className="p-3 bg-white/5 rounded-lg">
                      <div className="text-xs text-gray-400 mb-1">Dividend Yield</div>
                      <div className="text-sm font-semibold text-green-400">{rec.dividendYield}</div>
                    </div>
                    <div className="p-3 bg-white/5 rounded-lg">
                      <div className="text-xs text-gray-400 mb-1">XAI Score</div>
                      <div className="text-sm font-semibold text-white">
                        {rec.xaiScore !== undefined ? `${rec.xaiScore.toFixed(0)}/100` : 'N/A'}
                      </div>
                    </div>
                  </div>

                  <div className="mb-4">
                    <div className="text-sm font-semibold text-gray-400 mb-2">Why this stock:</div>
                    <ul className="space-y-1">
                      {rec.reasons.map((reason, index) => (
                        <li key={index} className="text-sm text-gray-300 flex items-start gap-2">
                          <span className="text-primary-400 mt-1">•</span>
                          <span>{reason}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    onClick={() => handleAddRecommendation(rec.symbol, rec.name)}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition-all"
                  >
                    <Plus className="w-5 h-5" />
                    Add to Portfolio
                  </button>
                </div>
              ))
            )}
          </div>

          {/* Score Distribution Chart */}
          {recommendations.length > 0 && (
            <div className="glass p-6 rounded-lg">
              <h2 className="text-2xl font-bold mb-4">Recommendation Scores</h2>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={recommendations.slice(0, 10)}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                  <XAxis dataKey="symbol" stroke="#9ca3af" />
                  <YAxis stroke="#9ca3af" domain={[0, 100]} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                    formatter={(value: number) => `${value.toFixed(0)}/100`}
                  />
                  <Legend />
                  <Bar dataKey="score" fill="#3b82f6" name="Recommendation Score" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default StockRecommendations;

