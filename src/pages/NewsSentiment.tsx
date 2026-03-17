import { useState, useEffect } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { getNews } from '../services/api';
import { Newspaper, TrendingUp, TrendingDown, Minus, ExternalLink } from 'lucide-react';
import { NewsArticle } from '../types';
import { format } from 'date-fns';

const NewsSentiment = () => {
  const { portfolio } = usePortfolio();
  const [selectedStock, setSelectedStock] = useState<string | null>(portfolio[0]?.symbol || null);
  const [news, setNews] = useState<NewsArticle[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (selectedStock) {
      setLoading(true);
      getNews(selectedStock).then((data) => {
        setNews(data);
        setLoading(false);
      });
    }
  }, [selectedStock]);

  useEffect(() => {
    if (portfolio.length > 0 && !selectedStock) {
      setSelectedStock(portfolio[0].symbol);
    }
  }, [portfolio, selectedStock]);

  if (portfolio.length === 0) {
    return (
      <div className="max-w-4xl mx-auto text-center py-20">
        <Newspaper className="w-16 h-16 text-gray-600 mx-auto mb-4" />
        <h2 className="text-2xl font-bold mb-2">No Portfolio Data</h2>
        <p className="text-gray-400">Add stocks to view news sentiment</p>
      </div>
    );
  }

  const sentimentStats = news.reduce(
    (acc, article) => {
      if (article.sentiment === 'positive') acc.positive++;
      else if (article.sentiment === 'negative') acc.negative++;
      else acc.neutral++;
      return acc;
    },
    { positive: 0, negative: 0, neutral: 0 }
  );

  const averageSentiment =
    news.length > 0
      ? news.reduce((sum, article) => sum + (article.sentimentScore || 0.5), 0) / news.length
      : 0.5;

  const getSentimentIcon = (sentiment?: string) => {
    switch (sentiment) {
      case 'positive':
        return <TrendingUp className="w-5 h-5 text-green-400" />;
      case 'negative':
        return <TrendingDown className="w-5 h-5 text-red-400" />;
      default:
        return <Minus className="w-5 h-5 text-yellow-400" />;
    }
  };

  const getSentimentColor = (sentiment?: string) => {
    switch (sentiment) {
      case 'positive':
        return 'bg-green-500/20 text-green-300 border-green-500/50';
      case 'negative':
        return 'bg-red-500/20 text-red-300 border-red-500/50';
      default:
        return 'bg-yellow-500/20 text-yellow-300 border-yellow-500/50';
    }
  };

  return (
    <div className="max-w-6xl mx-auto">
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-primary-400 to-primary-600 bg-clip-text text-transparent flex items-center gap-3">
          <Newspaper className="w-10 h-10 text-primary-400" />
          News Sentiment Analysis
        </h1>
        <p className="text-gray-400">Stay informed with AI-powered sentiment analysis</p>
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
          <div className="text-gray-400">Loading news...</div>
        </div>
      ) : (
        <>
          {/* Sentiment Overview */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
            <div className="glass p-6 card-hover">
              <div className="flex items-center justify-between mb-2">
                <span className="text-gray-400 text-sm">Overall Sentiment</span>
                {averageSentiment > 0.6 ? (
                  <TrendingUp className="w-5 h-5 text-green-400" />
                ) : averageSentiment < 0.4 ? (
                  <TrendingDown className="w-5 h-5 text-red-400" />
                ) : (
                  <Minus className="w-5 h-5 text-yellow-400" />
                )}
              </div>
              <div
                className={`text-3xl font-bold ${
                  averageSentiment > 0.6
                    ? 'text-green-400'
                    : averageSentiment < 0.4
                    ? 'text-red-400'
                    : 'text-yellow-400'
                }`}
              >
                {(averageSentiment * 100).toFixed(1)}%
              </div>
            </div>

            <div className="glass p-6 card-hover">
              <div className="flex items-center justify-between mb-2">
                <span className="text-gray-400 text-sm">Positive</span>
                <TrendingUp className="w-5 h-5 text-green-400" />
              </div>
              <div className="text-3xl font-bold text-green-400">{sentimentStats.positive}</div>
            </div>

            <div className="glass p-6 card-hover">
              <div className="flex items-center justify-between mb-2">
                <span className="text-gray-400 text-sm">Neutral</span>
                <Minus className="w-5 h-5 text-yellow-400" />
              </div>
              <div className="text-3xl font-bold text-yellow-400">{sentimentStats.neutral}</div>
            </div>

            <div className="glass p-6 card-hover">
              <div className="flex items-center justify-between mb-2">
                <span className="text-gray-400 text-sm">Negative</span>
                <TrendingDown className="w-5 h-5 text-red-400" />
              </div>
              <div className="text-3xl font-bold text-red-400">{sentimentStats.negative}</div>
            </div>
          </div>

          {/* News Articles */}
          <div className="glass p-6">
            <h2 className="text-2xl font-bold mb-6">Latest News - {selectedStock}</h2>
            {news.length === 0 ? (
              <div className="text-center py-10 text-gray-400">No news articles found</div>
            ) : (
              <div className="space-y-4">
                {news.map((article, index) => (
                  <div
                    key={index}
                    className="bg-white/5 p-6 rounded-lg hover:bg-white/10 transition-all card-hover"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          {getSentimentIcon(article.sentiment)}
                          <h3 className="text-lg font-semibold text-white">{article.title}</h3>
                        </div>
                        <p className="text-gray-300 mb-3 leading-relaxed">{article.description}</p>
                        <div className="flex items-center gap-4 text-sm text-gray-400">
                          <span>{article.source}</span>
                          <span>•</span>
                          <span>
                            {format(new Date(article.publishedAt), 'MMM dd, yyyy HH:mm')}
                          </span>
                          {article.sentimentScore !== undefined && (
                            <>
                              <span>•</span>
                              <span>
                                Sentiment: {(article.sentimentScore * 100).toFixed(0)}%
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                      <div className="ml-4">
                        <div
                          className={`px-3 py-1 rounded-full border text-xs font-semibold ${getSentimentColor(
                            article.sentiment
                          )}`}
                        >
                          {article.sentiment?.toUpperCase() || 'NEUTRAL'}
                        </div>
                      </div>
                    </div>
                    {article.url && article.url !== '#' && (
                      <a
                        href={article.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 text-primary-400 hover:text-primary-300 text-sm mt-3"
                      >
                        Read more <ExternalLink className="w-4 h-4" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Sentiment Distribution */}
          <div className="glass p-6 mt-6">
            <h3 className="text-xl font-bold mb-4">Sentiment Distribution</h3>
            <div className="space-y-3">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-gray-400">Positive</span>
                  <span className="text-sm font-semibold text-white">
                    {news.length > 0 ? ((sentimentStats.positive / news.length) * 100).toFixed(1) : 0}%
                  </span>
                </div>
                <div className="w-full bg-white/5 rounded-full h-2">
                  <div
                    className="bg-gradient-to-r from-green-500 to-green-400 h-2 rounded-full"
                    style={{
                      width: `${news.length > 0 ? (sentimentStats.positive / news.length) * 100 : 0}%`,
                    }}
                  />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-gray-400">Neutral</span>
                  <span className="text-sm font-semibold text-white">
                    {news.length > 0 ? ((sentimentStats.neutral / news.length) * 100).toFixed(1) : 0}%
                  </span>
                </div>
                <div className="w-full bg-white/5 rounded-full h-2">
                  <div
                    className="bg-gradient-to-r from-yellow-500 to-yellow-400 h-2 rounded-full"
                    style={{
                      width: `${news.length > 0 ? (sentimentStats.neutral / news.length) * 100 : 0}%`,
                    }}
                  />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-gray-400">Negative</span>
                  <span className="text-sm font-semibold text-white">
                    {news.length > 0 ? ((sentimentStats.negative / news.length) * 100).toFixed(1) : 0}%
                  </span>
                </div>
                <div className="w-full bg-white/5 rounded-full h-2">
                  <div
                    className="bg-gradient-to-r from-red-500 to-red-400 h-2 rounded-full"
                    style={{
                      width: `${news.length > 0 ? (sentimentStats.negative / news.length) * 100 : 0}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default NewsSentiment;

