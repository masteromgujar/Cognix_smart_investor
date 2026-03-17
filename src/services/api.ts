import axios from 'axios';
import { Stock, StockQuote, TimeSeriesData, NewsArticle, XAIReasoning } from '../types';
import { calculateRSI, calculateMACD, calculateBollingerBands } from '../utils/technicalIndicators';

// API Keys - Load from environment variables
// Create a .env file in the root directory with your API keys (see .env.example)
const FINNHUB_API_KEY = import.meta.env.VITE_FINNHUB_API_KEY || '';
const NEWS_API_KEY = import.meta.env.VITE_NEWS_API_KEY || '';
const ALPHA_VANTAGE_DAILY_KEY = import.meta.env.VITE_ALPHA_VANTAGE_DAILY_KEY || '';
const ALPHA_VANTAGE_INCOME_KEY = import.meta.env.VITE_ALPHA_VANTAGE_INCOME_KEY || '';
const ALPHA_VANTAGE_BALANCE_KEY = import.meta.env.VITE_ALPHA_VANTAGE_BALANCE_KEY || '';
const ALPHA_VANTAGE_OVERVIEW_KEY = import.meta.env.VITE_ALPHA_VANTAGE_OVERVIEW_KEY || '';
const ALPHA_VANTAGE_CASHFLOW_KEY = import.meta.env.VITE_ALPHA_VANTAGE_CASHFLOW_KEY || '';
const ALPHA_VANTAGE_NEWS_SENTIMENT_KEY = import.meta.env.VITE_ALPHA_VANTAGE_NEWS_SENTIMENT_KEY || '';
const FMP_API_KEY = import.meta.env.VITE_FMP_API_KEY || '';
const GNEWS_API_KEY = import.meta.env.VITE_GNEWS_API_KEY || '';
const HUGGING_FACE_API_KEY = import.meta.env.VITE_HUGGING_FACE_API_KEY || '';

// Check if API keys are loaded (only log in development)
if (import.meta.env.DEV) {
  if (!FINNHUB_API_KEY) {
    console.warn('⚠️ FINNHUB_API_KEY is missing. Please create a .env file with your API keys.');
  }
  if (!ALPHA_VANTAGE_DAILY_KEY) {
    console.warn('⚠️ ALPHA_VANTAGE_DAILY_KEY is missing. Please create a .env file with your API keys.');
  }
}

// Use real APIs
const USE_MOCK_DATA = false;

// Cache for stock quotes to avoid rate limits
const quoteCache = new Map<string, { data: StockQuote; timestamp: number }>();
const CACHE_DURATION = 60000; // 1 minute

export const searchStocks = async (query: string): Promise<Stock[]> => {
  if (!query || query.length < 1) {
    return [];
  }

  try {
    // Use Finnhub for stock search
    const response = await axios.get(
      `https://finnhub.io/api/v1/search?q=${encodeURIComponent(query)}&token=${FINNHUB_API_KEY}`,
      { timeout: 10000 }
    );
    
    if (response.data && response.data.result && response.data.result.length > 0) {
      const results = response.data.result.slice(0, 10);
      
      // Fetch quotes for the results (with timeout to avoid blocking)
      const stocksWithQuotes = await Promise.allSettled(
        results.map(async (result: any) => {
          try {
            const quote = await getStockQuote(result.symbol);
            if (quote && quote.price > 0) {
              return {
                symbol: result.symbol,
                name: result.description || result.symbol,
                price: quote.price,
                change: quote.change,
                changePercent: quote.changePercent,
                volume: quote.volume,
                marketCap: 0,
              };
            }
            // Return stock without quote if quote fetch fails
            return {
              symbol: result.symbol,
              name: result.description || result.symbol,
              price: 0,
              change: 0,
              changePercent: 0,
              volume: 0,
              marketCap: 0,
            };
          } catch {
            return {
              symbol: result.symbol,
              name: result.description || result.symbol,
              price: 0,
              change: 0,
              changePercent: 0,
              volume: 0,
              marketCap: 0,
            };
          }
        })
      );
      
      return stocksWithQuotes
        .filter((result): result is PromiseFulfilledResult<Stock> => 
          result.status === 'fulfilled' && result.value !== null
        )
        .map(result => result.value);
    }
    return [];
  } catch (error: any) {
    console.error('Error searching stocks:', error);
    if (error.response) {
      console.error('API Error:', error.response.status, error.response.data);
    }
    return [];
  }
};

export const getStockQuote = async (symbol: string): Promise<StockQuote | null> => {
  // Check cache first
  const cached = quoteCache.get(symbol);
  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    return cached.data;
  }

  try {
    // Use Finnhub for real-time quotes
    const response = await axios.get(
      `https://finnhub.io/api/v1/quote?symbol=${symbol}&token=${FINNHUB_API_KEY}`,
      { timeout: 10000 }
    );
    
    if (response.data && response.data.c !== null && response.data.c !== undefined && response.data.c > 0) {
      const quote: StockQuote = {
        symbol: symbol,
        price: response.data.c, // current price
        change: response.data.pc ? (response.data.c - response.data.pc) : 0, // current - previous close
        changePercent: response.data.pc && response.data.pc !== 0 
          ? ((response.data.c - response.data.pc) / response.data.pc) * 100 
          : 0,
        volume: response.data.v || 0,
        high: response.data.h || response.data.c,
        low: response.data.l || response.data.c,
        open: response.data.o || response.data.c,
        previousClose: response.data.pc || response.data.c,
      };
      
      // Cache the quote
      quoteCache.set(symbol, { data: quote, timestamp: Date.now() });
      return quote;
    }
    console.warn(`No valid quote data for ${symbol}:`, response.data);
    return null;
  } catch (error: any) {
    console.error(`Error fetching stock quote for ${symbol}:`, error);
    if (error.response) {
      console.error('API Error:', error.response.status, error.response.data);
    }
    return null;
  }
};

export const getTimeSeriesData = async (symbol: string, days: number = 30): Promise<TimeSeriesData[]> => {
  try {
    // Use Alpha Vantage Daily Adjusted endpoint
    const response = await axios.get(
      `https://www.alphavantage.co/query?function=TIME_SERIES_DAILY_ADJUSTED&symbol=${symbol}&apikey=${ALPHA_VANTAGE_DAILY_KEY}&outputsize=compact`
    );
    
    if (response.data['Time Series (Daily)']) {
      const timeSeries = response.data['Time Series (Daily)'];
      const data: TimeSeriesData[] = [];
      
      const dates = Object.keys(timeSeries).sort().slice(-days);
      
      dates.forEach(date => {
        const day = timeSeries[date];
        data.push({
          date,
          open: parseFloat(day['1. open']),
          high: parseFloat(day['2. high']),
          low: parseFloat(day['3. low']),
          close: parseFloat(day['4. close']),
          volume: parseInt(day['6. volume']),
        });
      });
      
      return data;
    }
    
    // Fallback to FMP if Alpha Vantage fails
    try {
      const fmpResponse = await axios.get(
        `https://financialmodelingprep.com/api/v3/historical-price-full/${symbol}?apikey=${FMP_API_KEY}&timeseries=${days}`
      );
      
      if (fmpResponse.data && fmpResponse.data.historical) {
        return fmpResponse.data.historical
          .reverse()
          .map((day: any) => ({
            date: day.date,
            open: day.open,
            high: day.high,
            low: day.low,
            close: day.close,
            volume: day.volume,
          }));
      }
    } catch (fmpError) {
      console.error('FMP fallback error:', fmpError);
    }
    
    return [];
  } catch (error) {
    console.error('Error fetching time series data:', error);
    return [];
  }
};

export const getNews = async (symbol: string): Promise<NewsArticle[]> => {
  try {
    // Try GNews.io first
    try {
      const gnewsResponse = await axios.get(
        `https://gnews.io/api/v4/search?q=${encodeURIComponent(symbol)}&token=${GNEWS_API_KEY}&lang=en&max=10`
      );
      
      if (gnewsResponse.data && gnewsResponse.data.articles) {
        const articles = await Promise.all(
          gnewsResponse.data.articles.map(async (article: any) => {
            const sentiment = await analyzeSentimentWithAPI(article.title + ' ' + article.description);
            return {
              title: article.title,
              description: article.description,
              url: article.url,
              publishedAt: article.publishedAt,
              source: article.source?.name || 'GNews',
              sentiment: sentiment.sentiment,
              sentimentScore: sentiment.score,
            };
          })
        );
        return articles;
      }
    } catch (gnewsError) {
      console.log('GNews.io failed, trying NewsAPI...', gnewsError);
    }

    // Fallback to NewsAPI
    try {
      const newsResponse = await axios.get(
        `https://newsapi.org/v2/everything?q=${encodeURIComponent(symbol)}&apiKey=${NEWS_API_KEY}&sortBy=publishedAt&pageSize=10&language=en`
      );
      
      if (newsResponse.data && newsResponse.data.articles) {
        const articles = await Promise.all(
          newsResponse.data.articles.map(async (article: any) => {
            const sentiment = await analyzeSentimentWithAPI(article.title + ' ' + (article.description || ''));
            return {
              title: article.title,
              description: article.description || '',
              url: article.url,
              publishedAt: article.publishedAt,
              source: article.source?.name || 'NewsAPI',
              sentiment: sentiment.sentiment,
              sentimentScore: sentiment.score,
            };
          })
        );
        return articles;
      }
    } catch (newsError) {
      console.error('NewsAPI error:', newsError);
    }

    return [];
  } catch (error) {
    console.error('Error fetching news:', error);
    return [];
  }
};

// Enhanced sentiment analysis using Hugging Face API
const analyzeSentimentWithAPI = async (text: string): Promise<{ sentiment: 'positive' | 'negative' | 'neutral'; score: number }> => {
  try {
    // Use Hugging Face sentiment analysis model
    const response = await axios.post(
      'https://api-inference.huggingface.co/models/cardiffnlp/twitter-roberta-base-sentiment-latest',
      { inputs: text },
      {
        headers: {
          'Authorization': `Bearer ${HUGGING_FACE_API_KEY}`,
          'Content-Type': 'application/json',
        },
      }
    );

    if (response.data && response.data[0]) {
      const results = response.data[0];
      const positive = results.find((r: any) => r.label === 'POSITIVE')?.score || 0;
      const negative = results.find((r: any) => r.label === 'NEGATIVE')?.score || 0;
      const neutral = results.find((r: any) => r.label === 'NEUTRAL')?.score || 0;

      if (positive > negative && positive > neutral) {
        return { sentiment: 'positive', score: positive };
      } else if (negative > positive && negative > neutral) {
        return { sentiment: 'negative', score: negative };
      } else {
        return { sentiment: 'neutral', score: neutral };
      }
    }
  } catch (error) {
    console.log('Hugging Face API error, using fallback:', error);
  }

  // Fallback to local sentiment analysis
  return analyzeSentimentLocal(text);
};

const analyzeSentimentLocal = (text: string): { sentiment: 'positive' | 'negative' | 'neutral'; score: number } => {
  const positiveWords = ['growth', 'profit', 'gain', 'rise', 'increase', 'strong', 'exceed', 'beat', 'upgrade', 'bullish', 'surge', 'rally', 'soar', 'climb'];
  const negativeWords = ['loss', 'decline', 'fall', 'drop', 'weak', 'miss', 'downgrade', 'bearish', 'concern', 'risk', 'plunge', 'crash', 'tumble', 'slump'];
  
  const lowerText = text.toLowerCase();
  const positiveCount = positiveWords.filter(word => lowerText.includes(word)).length;
  const negativeCount = negativeWords.filter(word => lowerText.includes(word)).length;
  
  if (positiveCount > negativeCount) {
    return { sentiment: 'positive', score: Math.min(0.5 + (positiveCount / 10), 1) };
  }
  if (negativeCount > positiveCount) {
    return { sentiment: 'negative', score: Math.min(0.5 + (negativeCount / 10), 1) };
  }
  return { sentiment: 'neutral', score: 0.5 };
};

export const getXAIReasoning = async (symbol: string, portfolioStock?: any): Promise<XAIReasoning> => {
  try {
    // Fetch comprehensive data for analysis
    const [quote, overview, income, balance, cashflow, timeSeries] = await Promise.all([
      getStockQuote(symbol),
      getCompanyOverview(symbol),
      getIncomeStatement(symbol),
      getBalanceSheet(symbol),
      getCashFlow(symbol),
      getTimeSeriesData(symbol, 90), // Increased to 90 days for better technical analysis
    ]);

    // Calculate advanced technical indicators
    const technicalAnalysis = calculateAdvancedTechnicalScore(timeSeries, quote);
    
    // Calculate financial health
    const financialScore = calculateFinancialHealth(income, balance, cashflow);
    
    // Calculate market sentiment
    const sentimentScore = await calculateMarketSentiment(symbol);
    
    // Calculate growth potential
    const growthScore = calculateGrowthPotential(income, overview);
    
    // Calculate risk assessment
    const riskScore = calculateRiskAssessment(quote, timeSeries, balance);

    // Calculate portfolio performance factor if portfolio stock data is available
    const portfolioPerformance = portfolioStock ? calculatePortfolioPerformance(portfolioStock, quote) : null;

    // Calculate valuation metrics
    const valuationAnalysis = calculateValuationMetrics(overview, quote);

    // Calculate volume analysis
    const volumeAnalysis = calculateVolumeAnalysis(timeSeries, quote);

    // Calculate earnings quality
    const earningsQuality = calculateEarningsQuality(income, cashflow);

    // Calculate sector comparison
    const sectorComparison = await calculateSectorComparison(symbol, overview, quote);

    const factors = [
      {
        name: 'Portfolio Performance',
        score: portfolioPerformance?.score || 0.5,
        explanation: portfolioPerformance?.explanation || 'No portfolio data available for this stock.',
        impact: portfolioPerformance?.impact || 'neutral' as const,
      },
      {
        name: 'Technical Analysis',
        score: technicalAnalysis.score,
        explanation: technicalAnalysis.explanation,
        impact: technicalAnalysis.impact,
      },
      {
        name: 'Financial Health',
        score: financialScore.score,
        explanation: financialScore.explanation,
        impact: financialScore.impact,
      },
      {
        name: 'Market Sentiment',
        score: sentimentScore.score,
        explanation: sentimentScore.explanation,
        impact: sentimentScore.impact,
      },
      {
        name: 'Growth Potential',
        score: growthScore.score,
        explanation: growthScore.explanation,
        impact: growthScore.impact,
      },
      {
        name: 'Risk Assessment',
        score: riskScore.score,
        explanation: riskScore.explanation,
        impact: riskScore.impact,
      },
      {
        name: 'Valuation',
        score: valuationAnalysis.score,
        explanation: valuationAnalysis.explanation,
        impact: valuationAnalysis.impact,
      },
      {
        name: 'Volume Analysis',
        score: volumeAnalysis.score,
        explanation: volumeAnalysis.explanation,
        impact: volumeAnalysis.impact,
      },
      {
        name: 'Earnings Quality',
        score: earningsQuality.score,
        explanation: earningsQuality.explanation,
        impact: earningsQuality.impact,
      },
      {
        name: 'Sector Comparison',
        score: sectorComparison.score,
        explanation: sectorComparison.explanation,
        impact: sectorComparison.impact,
      },
    ];

    const overallScore = factors.reduce((sum, f) => sum + f.score, 0) / factors.length;
    
    // Calculate confidence based on data completeness and factor agreement
    const confidence = calculateConfidence(factors, timeSeries, overview);
    
    // Determine time horizon recommendation
    const timeHorizon = determineTimeHorizon(overallScore, growthScore.score, riskScore.score);
    
    // Calculate risk/reward ratio
    const riskRewardRatio = calculateRiskRewardRatio(quote, timeSeries, technicalAnalysis.indicators?.supportLevel, technicalAnalysis.indicators?.resistanceLevel);
    
    let recommendation: 'buy' | 'hold' | 'sell';
    if (overallScore > 0.65) recommendation = 'buy';
    else if (overallScore > 0.45) recommendation = 'hold';
    else recommendation = 'sell';
    
    const reasoning = generateReasoning(symbol, factors, overallScore, recommendation, quote, overview, portfolioStock);
    
    return {
      symbol,
      overallScore,
      factors,
      recommendation,
      reasoning,
      confidence,
      timeHorizon,
      riskRewardRatio,
      technicalIndicators: technicalAnalysis.indicators,
      valuation: valuationAnalysis.metrics,
      volumeAnalysis: volumeAnalysis.metrics,
    };
  } catch (error) {
    console.error('Error generating XAI reasoning:', error);
    // Return basic reasoning if API calls fail
    return getBasicXAIReasoning(symbol);
  }
};

// Enhanced technical analysis with advanced indicators
const calculateAdvancedTechnicalScore = (timeSeries: TimeSeriesData[], quote: StockQuote | null): { 
  score: number; 
  explanation: string; 
  impact: 'positive' | 'negative' | 'neutral';
  indicators?: {
    rsi?: number;
    macd?: number;
    macdSignal?: number;
    macdHistogram?: number;
    bollingerUpper?: number;
    bollingerMiddle?: number;
    bollingerLower?: number;
    supportLevel?: number;
    resistanceLevel?: number;
  };
} => {
  if (!timeSeries || timeSeries.length < 20 || !quote) {
    return {
      score: 0.5,
      explanation: 'Insufficient data for advanced technical analysis.',
      impact: 'neutral',
    };
  }

  const prices = timeSeries.map(d => d.close);
  const currentPrice = quote.price;
  
  // Calculate RSI
  const rsiData = calculateRSI(timeSeries, 14);
  const currentRSI = rsiData.length > 0 ? rsiData[rsiData.length - 1].value : 50;
  
  // Calculate MACD
  const macdData = calculateMACD(timeSeries);
  const currentMACD = macdData.length > 0 ? macdData[macdData.length - 1] : null;
  
  // Calculate Bollinger Bands
  const bollingerData = calculateBollingerBands(timeSeries, 20, 2);
  const currentBollinger = bollingerData.length > 0 ? bollingerData[bollingerData.length - 1] : null;
  
  // Calculate Support and Resistance
  const supportLevel = Math.min(...prices.slice(-20));
  const resistanceLevel = Math.max(...prices.slice(-20));
  
  // Calculate moving averages
  const sma20 = prices.slice(-20).reduce((a, b) => a + b, 0) / 20;
  const sma50 = prices.length >= 50 ? prices.slice(-50).reduce((a, b) => a + b, 0) / 50 : sma20;
  
  const priceChange = quote.changePercent;
  const volatility = calculateVolatility(prices);

  let score = 0.5;
  let explanation = '';
  let impact: 'positive' | 'negative' | 'neutral' = 'neutral';

  // RSI Analysis
  if (currentRSI < 30) {
    score += 0.15;
    explanation += `RSI at ${currentRSI.toFixed(1)} indicates oversold conditions - potential buying opportunity. `;
    impact = 'positive';
  } else if (currentRSI > 70) {
    score -= 0.15;
    explanation += `RSI at ${currentRSI.toFixed(1)} indicates overbought conditions - potential selling pressure. `;
    impact = 'negative';
  } else if (currentRSI > 50) {
    score += 0.05;
    explanation += `RSI at ${currentRSI.toFixed(1)} shows bullish momentum. `;
  }

  // MACD Analysis
  if (currentMACD) {
    if (currentMACD.macd > currentMACD.signal && currentMACD.histogram > 0) {
      score += 0.1;
      explanation += 'MACD shows bullish crossover with positive histogram. ';
      if (impact === 'neutral') impact = 'positive';
    } else if (currentMACD.macd < currentMACD.signal && currentMACD.histogram < 0) {
      score -= 0.1;
      explanation += 'MACD shows bearish crossover with negative histogram. ';
      if (impact === 'neutral') impact = 'negative';
    }
  }

  // Bollinger Bands Analysis
  if (currentBollinger) {
    if (currentPrice < currentBollinger.lower) {
      score += 0.1;
      explanation += `Price below lower Bollinger Band - potential oversold bounce. `;
      if (impact === 'neutral') impact = 'positive';
    } else if (currentPrice > currentBollinger.upper) {
      score -= 0.05;
      explanation += `Price above upper Bollinger Band - potential overbought condition. `;
    } else if (currentPrice > currentBollinger.middle) {
      score += 0.05;
      explanation += 'Price above middle Bollinger Band - bullish momentum. ';
    }
  }

  // Moving Average Analysis
  if (currentPrice > sma20 && sma20 > sma50) {
    score += 0.1;
    explanation += 'Price above both 20-day and 50-day moving averages - strong uptrend. ';
    if (impact === 'neutral') impact = 'positive';
  } else if (currentPrice < sma20 && sma20 < sma50) {
    score -= 0.1;
    explanation += 'Price below both moving averages - downtrend confirmed. ';
    if (impact === 'neutral') impact = 'negative';
  }

  // Price Change Analysis
  if (priceChange > 3) {
    score += 0.1;
    explanation += `Strong positive price movement of ${priceChange.toFixed(2)}%. `;
    if (impact === 'neutral') impact = 'positive';
  } else if (priceChange < -3) {
    score -= 0.1;
    explanation += `Significant negative price movement of ${priceChange.toFixed(2)}%. `;
    if (impact === 'neutral') impact = 'negative';
  }

  // Volatility Analysis
  if (volatility < 0.02) {
    score += 0.05;
    explanation += 'Low volatility suggests stable price action. ';
  } else if (volatility > 0.05) {
    score -= 0.05;
    explanation += 'High volatility indicates increased risk. ';
  }

  score = Math.max(0, Math.min(1, score));
  if (score > 0.6) impact = 'positive';
  else if (score < 0.4) impact = 'negative';

  return {
    score,
    explanation: explanation.trim() || 'Technical indicators show mixed signals.',
    impact,
    indicators: {
      rsi: currentRSI,
      macd: currentMACD?.macd,
      macdSignal: currentMACD?.signal,
      macdHistogram: currentMACD?.histogram,
      bollingerUpper: currentBollinger?.upper,
      bollingerMiddle: currentBollinger?.middle,
      bollingerLower: currentBollinger?.lower,
      supportLevel,
      resistanceLevel,
    },
  };
};

// Legacy function for backward compatibility
const calculateTechnicalScore = (timeSeries: TimeSeriesData[], quote: StockQuote | null): { score: number; explanation: string; impact: 'positive' | 'negative' | 'neutral' } => {
  if (!timeSeries || timeSeries.length < 10 || !quote) {
    return {
      score: 0.5,
      explanation: 'Insufficient data for technical analysis.',
      impact: 'neutral',
    };
  }

  const prices = timeSeries.map(d => d.close);
  const sma20 = prices.slice(-20).reduce((a, b) => a + b, 0) / Math.min(20, prices.length);
  const currentPrice = quote.price;
  const priceChange = quote.changePercent;
  const volatility = calculateVolatility(prices);

  let score = 0.5;
  let explanation = '';
  let impact: 'positive' | 'negative' | 'neutral' = 'neutral';

  if (currentPrice > sma20) {
    score += 0.15;
    explanation += 'Price is above 20-day moving average, indicating bullish momentum. ';
  } else {
    score -= 0.1;
    explanation += 'Price is below 20-day moving average, suggesting bearish pressure. ';
  }

  if (priceChange > 2) {
    score += 0.15;
    explanation += 'Strong positive price movement detected. ';
    impact = 'positive';
  } else if (priceChange < -2) {
    score -= 0.15;
    explanation += 'Significant negative price movement observed. ';
    impact = 'negative';
  }

  if (volatility < 0.02) {
    score += 0.1;
    explanation += 'Low volatility suggests stable price action. ';
  } else if (volatility > 0.05) {
    score -= 0.1;
    explanation += 'High volatility indicates increased risk. ';
  }

  score = Math.max(0, Math.min(1, score));
  if (score > 0.6) impact = 'positive';
  else if (score < 0.4) impact = 'negative';

  return { score, explanation: explanation.trim() || 'Technical indicators show mixed signals.', impact };
};

const calculateFinancialHealth = (income: any, balance: any, cashflow: any): { score: number; explanation: string; impact: 'positive' | 'negative' | 'neutral' } => {
  let score = 0.5;
  let explanation = '';
  let impact: 'positive' | 'negative' | 'neutral' = 'neutral';

  if (income && income.annualReports && income.annualReports.length > 0) {
    const latest = income.annualReports[0];
    const revenue = parseFloat(latest.totalRevenue || 0);
    const netIncome = parseFloat(latest.netIncome || 0);
    
    if (netIncome > 0 && revenue > 0) {
      const profitMargin = (netIncome / revenue) * 100;
      if (profitMargin > 15) {
        score += 0.2;
        explanation += 'Strong profit margins indicate healthy financial performance. ';
        impact = 'positive';
      } else if (profitMargin > 5) {
        score += 0.1;
        explanation += 'Moderate profit margins show reasonable financial health. ';
      } else {
        score -= 0.1;
        explanation += 'Low profit margins may indicate financial stress. ';
        impact = 'negative';
      }
    }
  }

  if (balance && balance.annualReports && balance.annualReports.length > 0) {
    const latest = balance.annualReports[0];
    const totalAssets = parseFloat(latest.totalAssets || 0);
    const totalLiabilities = parseFloat(latest.totalLiabilities || 0);
    
    if (totalAssets > 0) {
      const debtRatio = totalLiabilities / totalAssets;
      if (debtRatio < 0.5) {
        score += 0.15;
        explanation += 'Low debt-to-asset ratio suggests strong balance sheet. ';
        if (impact === 'neutral') impact = 'positive';
      } else if (debtRatio > 0.8) {
        score -= 0.15;
        explanation += 'High debt levels may pose financial risk. ';
        impact = 'negative';
      }
    }
  }

  if (cashflow && cashflow.annualReports && cashflow.annualReports.length > 0) {
    const latest = cashflow.annualReports[0];
    const operatingCashflow = parseFloat(latest.operatingCashflow || 0);
    if (operatingCashflow > 0) {
      score += 0.1;
      explanation += 'Positive operating cash flow indicates good liquidity. ';
      if (impact === 'neutral') impact = 'positive';
    } else {
      score -= 0.1;
      explanation += 'Negative operating cash flow raises liquidity concerns. ';
      impact = 'negative';
    }
  }

  score = Math.max(0, Math.min(1, score));
  if (score > 0.6) impact = 'positive';
  else if (score < 0.4) impact = 'negative';

  return { score, explanation: explanation.trim() || 'Financial data analysis shows moderate health.', impact };
};

const calculateMarketSentiment = async (symbol: string): Promise<{ score: number; explanation: string; impact: 'positive' | 'negative' | 'neutral' }> => {
  try {
    const news = await getNews(symbol);
    if (news.length === 0) {
      return {
        score: 0.5,
        explanation: 'Limited news data available for sentiment analysis.',
        impact: 'neutral',
      };
    }

    const avgSentiment = news.reduce((sum, article) => sum + (article.sentimentScore || 0.5), 0) / news.length;
    const positiveCount = news.filter(a => a.sentiment === 'positive').length;
    const negativeCount = news.filter(a => a.sentiment === 'negative').length;

    let explanation = '';
    if (positiveCount > negativeCount * 1.5) {
      explanation = `Strong positive sentiment with ${positiveCount} positive articles vs ${negativeCount} negative. `;
    } else if (negativeCount > positiveCount * 1.5) {
      explanation = `Negative sentiment dominates with ${negativeCount} negative articles vs ${positiveCount} positive. `;
    } else {
      explanation = `Mixed sentiment with balanced positive and negative coverage. `;
    }

    const impact = avgSentiment > 0.6 ? 'positive' : avgSentiment < 0.4 ? 'negative' : 'neutral';
    return { score: avgSentiment, explanation: explanation.trim(), impact };
  } catch {
    return {
      score: 0.5,
      explanation: 'Unable to analyze market sentiment from news sources.',
      impact: 'neutral',
    };
  }
};

const calculateGrowthPotential = (income: any, overview: any): { score: number; explanation: string; impact: 'positive' | 'negative' | 'neutral' } => {
  let score = 0.5;
  let explanation = '';
  let impact: 'positive' | 'negative' | 'neutral' = 'neutral';

  if (income && income.annualReports && income.annualReports.length >= 2) {
    const latest = parseFloat(income.annualReports[0].totalRevenue || 0);
    const previous = parseFloat(income.annualReports[1].totalRevenue || 0);
    
    if (previous > 0) {
      const growthRate = ((latest - previous) / previous) * 100;
      if (growthRate > 10) {
        score += 0.2;
        explanation += `Strong revenue growth of ${growthRate.toFixed(1)}% indicates expanding business. `;
        impact = 'positive';
      } else if (growthRate > 0) {
        score += 0.1;
        explanation += `Moderate revenue growth of ${growthRate.toFixed(1)}% shows steady expansion. `;
      } else {
        score -= 0.15;
        explanation += `Declining revenue growth of ${growthRate.toFixed(1)}% raises concerns. `;
        impact = 'negative';
      }
    }
  }

  if (overview && overview.Sector) {
    const growthSectors = ['Technology', 'Healthcare', 'Consumer Cyclical'];
    if (growthSectors.includes(overview.Sector)) {
      score += 0.1;
      explanation += `Operating in high-growth ${overview.Sector} sector. `;
      if (impact === 'neutral') impact = 'positive';
    }
  }

  score = Math.max(0, Math.min(1, score));
  if (score > 0.6) impact = 'positive';
  else if (score < 0.4) impact = 'negative';

  return { score, explanation: explanation.trim() || 'Growth potential analysis shows moderate prospects.', impact };
};

const calculateRiskAssessment = (quote: StockQuote | null, timeSeries: TimeSeriesData[], balance: any): { score: number; explanation: string; impact: 'positive' | 'negative' | 'neutral' } => {
  let score = 0.5;
  let explanation = '';
  let impact: 'positive' | 'negative' | 'neutral' = 'neutral';

  if (timeSeries && timeSeries.length > 0) {
    const prices = timeSeries.map(d => d.close);
    const volatility = calculateVolatility(prices);
    
    if (volatility < 0.02) {
      score += 0.15;
      explanation += 'Low price volatility indicates stable investment. ';
      impact = 'positive';
    } else if (volatility > 0.05) {
      score -= 0.15;
      explanation += 'High volatility suggests increased investment risk. ';
      impact = 'negative';
    }
  }

  if (balance && balance.annualReports && balance.annualReports.length > 0) {
    const latest = balance.annualReports[0];
    const currentAssets = parseFloat(latest.totalCurrentAssets || 0);
    const currentLiabilities = parseFloat(latest.totalCurrentLiabilities || 0);
    
    if (currentLiabilities > 0) {
      const currentRatio = currentAssets / currentLiabilities;
      if (currentRatio > 2) {
        score += 0.1;
        explanation += 'Strong current ratio indicates good short-term liquidity. ';
        if (impact === 'neutral') impact = 'positive';
      } else if (currentRatio < 1) {
        score -= 0.15;
        explanation += 'Low current ratio may indicate liquidity risk. ';
        impact = 'negative';
      }
    }
  }

  score = Math.max(0, Math.min(1, score));
  // Risk score is inverted - higher risk = lower score
  if (score > 0.6) impact = 'positive';
  else if (score < 0.4) impact = 'negative';

  return { score, explanation: explanation.trim() || 'Risk assessment shows moderate levels.', impact };
};

const calculateVolatility = (prices: number[]): number => {
  if (prices.length < 2) return 0;
  const returns = [];
  for (let i = 1; i < prices.length; i++) {
    returns.push((prices[i] - prices[i - 1]) / prices[i - 1]);
  }
  const mean = returns.reduce((a, b) => a + b, 0) / returns.length;
  const variance = returns.reduce((sum, r) => sum + Math.pow(r - mean, 2), 0) / returns.length;
  return Math.sqrt(variance);
};

const calculatePortfolioPerformance = (portfolioStock: any, quote: StockQuote | null): { score: number; explanation: string; impact: 'positive' | 'negative' | 'neutral' } => {
  if (!portfolioStock || !quote) {
    return {
      score: 0.5,
      explanation: 'No portfolio performance data available.',
      impact: 'neutral',
    };
  }

  const profitLossPercent = portfolioStock.profitLossPercent || 0;
  const daysHeld = portfolioStock.daysHeld || 0;
  const annualizedReturn = portfolioStock.annualizedReturn || 0;
  const profitLoss = portfolioStock.profitLoss || 0;

  let score = 0.5;
  let explanation = '';
  let impact: 'positive' | 'negative' | 'neutral' = 'neutral';

  if (profitLossPercent > 10) {
    score = 0.85;
    explanation = `Excellent performance! You're up ${profitLossPercent.toFixed(2)}% ($${Math.abs(profitLoss).toFixed(2)}) over ${daysHeld} days. `;
    if (annualizedReturn > 20) {
      explanation += `Annualized return of ${annualizedReturn.toFixed(2)}% is outstanding. `;
    }
    impact = 'positive';
  } else if (profitLossPercent > 5) {
    score = 0.7;
    explanation = `Good performance with ${profitLossPercent.toFixed(2)}% gain ($${Math.abs(profitLoss).toFixed(2)}) over ${daysHeld} days. `;
    impact = 'positive';
  } else if (profitLossPercent > 0) {
    score = 0.6;
    explanation = `Modest gain of ${profitLossPercent.toFixed(2)}% ($${Math.abs(profitLoss).toFixed(2)}) over ${daysHeld} days. `;
    impact = 'positive';
  } else if (profitLossPercent > -5) {
    score = 0.4;
    explanation = `Slight loss of ${Math.abs(profitLossPercent).toFixed(2)}% ($${Math.abs(profitLoss).toFixed(2)}) over ${daysHeld} days. Consider monitoring closely. `;
    impact = 'negative';
  } else if (profitLossPercent > -15) {
    score = 0.3;
    explanation = `Significant loss of ${Math.abs(profitLossPercent).toFixed(2)}% ($${Math.abs(profitLoss).toFixed(2)}) over ${daysHeld} days. Review your position. `;
    impact = 'negative';
  } else {
    score = 0.2;
    explanation = `Severe loss of ${Math.abs(profitLossPercent).toFixed(2)}% ($${Math.abs(profitLoss).toFixed(2)}) over ${daysHeld} days. Consider risk management strategies. `;
    impact = 'negative';
  }

  if (daysHeld > 365 && profitLossPercent < 0) {
    explanation += `After holding for over a year, the negative performance suggests reconsidering this position. `;
    score -= 0.1;
  } else if (daysHeld < 30 && profitLossPercent > 0) {
    explanation += `Early gains are promising, but monitor for sustainability. `;
  }

  return { score: Math.max(0, Math.min(1, score)), explanation: explanation.trim(), impact };
};

// New enhanced analysis functions
const calculateValuationMetrics = (overview: any, quote: StockQuote | null): {
  score: number;
  explanation: string;
  impact: 'positive' | 'negative' | 'neutral';
  metrics?: {
    peRatio?: number;
    pbRatio?: number;
    pegRatio?: number;
    dividendYield?: number;
  };
} => {
  let score = 0.5;
  let explanation = '';
  let impact: 'positive' | 'negative' | 'neutral' = 'neutral';

  if (!overview || !quote) {
    return { score, explanation: 'Insufficient data for valuation analysis.', impact };
  }

  const peRatio = overview.PERatio ? parseFloat(overview.PERatio) : null;
  const pbRatio = overview.PriceToBookRatio ? parseFloat(overview.PriceToBookRatio) : null;
  const pegRatio = overview.PEGRatio ? parseFloat(overview.PEGRatio) : null;
  const dividendYield = overview.DividendYield ? parseFloat(overview.DividendYield) : null;

  // P/E Ratio Analysis
  if (peRatio !== null) {
    if (peRatio > 0 && peRatio < 15) {
      score += 0.15;
      explanation += `Attractive P/E ratio of ${peRatio.toFixed(2)} suggests undervaluation. `;
      impact = 'positive';
    } else if (peRatio > 0 && peRatio < 25) {
      score += 0.05;
      explanation += `Reasonable P/E ratio of ${peRatio.toFixed(2)}. `;
    } else if (peRatio > 40) {
      score -= 0.1;
      explanation += `High P/E ratio of ${peRatio.toFixed(2)} may indicate overvaluation. `;
      impact = 'negative';
    }
  }

  // P/B Ratio Analysis
  if (pbRatio !== null) {
    if (pbRatio > 0 && pbRatio < 2) {
      score += 0.1;
      explanation += `Low P/B ratio of ${pbRatio.toFixed(2)} suggests good value. `;
      if (impact === 'neutral') impact = 'positive';
    } else if (pbRatio > 5) {
      score -= 0.05;
      explanation += `High P/B ratio of ${pbRatio.toFixed(2)} may indicate premium pricing. `;
    }
  }

  // PEG Ratio Analysis (Price/Earnings to Growth)
  if (pegRatio !== null) {
    if (pegRatio > 0 && pegRatio < 1) {
      score += 0.15;
      explanation += `Excellent PEG ratio of ${pegRatio.toFixed(2)} indicates strong growth relative to valuation. `;
      if (impact === 'neutral') impact = 'positive';
    } else if (pegRatio > 0 && pegRatio < 1.5) {
      score += 0.05;
      explanation += `Good PEG ratio of ${pegRatio.toFixed(2)}. `;
    } else if (pegRatio > 2) {
      score -= 0.1;
      explanation += `High PEG ratio of ${pegRatio.toFixed(2)} suggests overvaluation relative to growth. `;
      if (impact === 'neutral') impact = 'negative';
    }
  }

  // Dividend Yield Analysis
  if (dividendYield !== null && dividendYield > 0) {
    if (dividendYield > 3) {
      score += 0.1;
      explanation += `Attractive dividend yield of ${dividendYield.toFixed(2)}% provides income. `;
      if (impact === 'neutral') impact = 'positive';
    } else if (dividendYield > 1) {
      score += 0.05;
      explanation += `Moderate dividend yield of ${dividendYield.toFixed(2)}%. `;
    }
  }

  score = Math.max(0, Math.min(1, score));
  if (score > 0.6) impact = 'positive';
  else if (score < 0.4) impact = 'negative';

  return {
    score,
    explanation: explanation.trim() || 'Valuation metrics show moderate levels.',
    impact,
    metrics: { 
      peRatio: peRatio ?? undefined, 
      pbRatio: pbRatio ?? undefined, 
      pegRatio: pegRatio ?? undefined, 
      dividendYield: dividendYield ?? undefined 
    },
  };
};

const calculateVolumeAnalysis = (timeSeries: TimeSeriesData[], quote: StockQuote | null): {
  score: number;
  explanation: string;
  impact: 'positive' | 'negative' | 'neutral';
  metrics?: {
    avgVolume?: number;
    currentVolume?: number;
    volumeRatio?: number;
    trend?: 'increasing' | 'decreasing' | 'stable';
  };
} => {
  if (!timeSeries || timeSeries.length < 10 || !quote) {
    return {
      score: 0.5,
      explanation: 'Insufficient data for volume analysis.',
      impact: 'neutral',
    };
  }

  const volumes = timeSeries.map(d => d.volume);
  const avgVolume = volumes.reduce((a, b) => a + b, 0) / volumes.length;
  const currentVolume = quote.volume;
  const volumeRatio = avgVolume > 0 ? currentVolume / avgVolume : 1;

  // Calculate volume trend
  const recentVolumes = volumes.slice(-5);
  const earlierVolumes = volumes.slice(-10, -5);
  const recentAvg = recentVolumes.reduce((a, b) => a + b, 0) / recentVolumes.length;
  const earlierAvg = earlierVolumes.length > 0 ? earlierVolumes.reduce((a, b) => a + b, 0) / earlierVolumes.length : recentAvg;
  const trend = recentAvg > earlierAvg * 1.1 ? 'increasing' : recentAvg < earlierAvg * 0.9 ? 'decreasing' : 'stable';

  let score = 0.5;
  let explanation = '';
  let impact: 'positive' | 'negative' | 'neutral' = 'neutral';

  // High volume with price increase is bullish
  if (volumeRatio > 1.5 && quote.changePercent > 0) {
    score += 0.15;
    explanation += `Strong volume (${volumeRatio.toFixed(2)}x average) with price increase indicates strong buying interest. `;
    impact = 'positive';
  } else if (volumeRatio > 1.5 && quote.changePercent < 0) {
    score -= 0.1;
    explanation += `High volume (${volumeRatio.toFixed(2)}x average) with price decline suggests selling pressure. `;
    impact = 'negative';
  } else if (volumeRatio < 0.5) {
    score -= 0.05;
    explanation += `Low volume (${volumeRatio.toFixed(2)}x average) may indicate lack of conviction. `;
  } else if (volumeRatio > 1.2) {
    score += 0.05;
    explanation += `Above-average volume (${volumeRatio.toFixed(2)}x) shows increased interest. `;
  }

  if (trend === 'increasing') {
    score += 0.05;
    explanation += 'Volume trend is increasing - growing market interest. ';
    if (impact === 'neutral') impact = 'positive';
  } else if (trend === 'decreasing') {
    score -= 0.05;
    explanation += 'Volume trend is decreasing - waning interest. ';
  }

  score = Math.max(0, Math.min(1, score));
  if (score > 0.6) impact = 'positive';
  else if (score < 0.4) impact = 'negative';

  return {
    score,
    explanation: explanation.trim() || 'Volume analysis shows normal trading activity.',
    impact,
    metrics: {
      avgVolume,
      currentVolume,
      volumeRatio,
      trend,
    },
  };
};

const calculateEarningsQuality = (income: any, cashflow: any): {
  score: number;
  explanation: string;
  impact: 'positive' | 'negative' | 'neutral';
} => {
  let score = 0.5;
  let explanation = '';
  let impact: 'positive' | 'negative' | 'neutral' = 'neutral';

  if (!income || !income.annualReports || income.annualReports.length === 0) {
    return { score, explanation: 'Insufficient earnings data for quality analysis.', impact };
  }

  const latest = income.annualReports[0];
  const netIncome = parseFloat(latest.netIncome || 0);
  const operatingCashflow = cashflow && cashflow.annualReports && cashflow.annualReports.length > 0
    ? parseFloat(cashflow.annualReports[0].operatingCashflow || 0)
    : null;

  // Earnings Quality: Operating Cash Flow vs Net Income
  if (operatingCashflow !== null && netIncome !== 0) {
    const qualityRatio = operatingCashflow / Math.abs(netIncome);
    if (qualityRatio > 1.2) {
      score += 0.2;
      explanation += `Strong earnings quality - operating cash flow significantly exceeds net income (${qualityRatio.toFixed(2)}x). `;
      impact = 'positive';
    } else if (qualityRatio > 0.8) {
      score += 0.1;
      explanation += `Good earnings quality - operating cash flow aligns with net income. `;
      if (impact === 'neutral') impact = 'positive';
    } else if (qualityRatio < 0.5) {
      score -= 0.15;
      explanation += `Weak earnings quality - operating cash flow is low relative to net income. `;
      impact = 'negative';
    }
  }

  // Consistent profitability
  if (income.annualReports.length >= 3) {
    const profits = income.annualReports.slice(0, 3).map((r: any) => parseFloat(r.netIncome || 0));
    const allProfitable = profits.every((p: number) => p > 0);
    if (allProfitable) {
      score += 0.1;
      explanation += 'Consistent profitability over the last 3 years. ';
      if (impact === 'neutral') impact = 'positive';
    } else if (profits.filter((p: number) => p > 0).length === 0) {
      score -= 0.15;
      explanation += 'No profitability in recent years - concerning trend. ';
      impact = 'negative';
    }
  }

  score = Math.max(0, Math.min(1, score));
  if (score > 0.6) impact = 'positive';
  else if (score < 0.4) impact = 'negative';

  return {
    score,
    explanation: explanation.trim() || 'Earnings quality analysis shows moderate characteristics.',
    impact,
  };
};

const calculateSectorComparison = async (symbol: string, overview: any, quote: StockQuote | null): Promise<{
  score: number;
  explanation: string;
  impact: 'positive' | 'negative' | 'neutral';
}> => {
  if (!overview || !overview.Sector || !quote) {
    return {
      score: 0.5,
      explanation: 'Insufficient data for sector comparison.',
      impact: 'neutral',
    };
  }

  // This is a simplified sector comparison
  // In a real implementation, you would compare against sector averages
  let score = 0.5;
  let explanation = `Operating in ${overview.Sector} sector. `;
  let impact: 'positive' | 'negative' | 'neutral' = 'neutral';

  // Sector-specific analysis
  const growthSectors = ['Technology', 'Healthcare', 'Consumer Cyclical'];
  const defensiveSectors = ['Utilities', 'Consumer Defensive', 'Real Estate'];
  const cyclicalSectors = ['Financial Services', 'Energy', 'Industrials'];

  if (growthSectors.includes(overview.Sector)) {
    score += 0.05;
    explanation += 'High-growth sector with potential for expansion. ';
    if (impact === 'neutral') impact = 'positive';
  } else if (defensiveSectors.includes(overview.Sector)) {
    score += 0.05;
    explanation += 'Defensive sector providing stability. ';
  }

  return { score, explanation: explanation.trim(), impact };
};

const calculateConfidence = (factors: any[], timeSeries: TimeSeriesData[], overview: any): number => {
  // Calculate confidence based on:
  // 1. Data completeness
  // 2. Factor agreement (variance)
  // 3. Data quality

  let dataCompleteness = 0;
  if (timeSeries && timeSeries.length > 20) dataCompleteness += 0.3;
  if (overview) dataCompleteness += 0.3;
  if (factors.length >= 8) dataCompleteness += 0.2;
  if (factors.every(f => f.explanation && f.explanation.length > 10)) dataCompleteness += 0.2;

  // Factor agreement (lower variance = higher confidence)
  const scores = factors.map(f => f.score);
  const mean = scores.reduce((a, b) => a + b, 0) / scores.length;
  const variance = scores.reduce((sum, s) => sum + Math.pow(s - mean, 2), 0) / scores.length;
  const agreement = Math.max(0, 1 - variance * 2); // Lower variance = higher agreement

  return Math.min(1, (dataCompleteness * 0.6 + agreement * 0.4));
};

const determineTimeHorizon = (overallScore: number, growthScore: number, riskScore: number): 'short' | 'medium' | 'long' => {
  // Long-term: High growth, low risk, good overall score
  if (overallScore > 0.65 && growthScore > 0.6 && riskScore > 0.5) {
    return 'long';
  }
  // Short-term: High volatility, technical momentum
  if (overallScore > 0.55 && riskScore < 0.4) {
    return 'short';
  }
  // Default to medium
  return 'medium';
};

const calculateRiskRewardRatio = (
  quote: StockQuote | null,
  timeSeries: TimeSeriesData[],
  supportLevel?: number,
  resistanceLevel?: number
): number => {
  if (!quote || !supportLevel || !resistanceLevel) return 0;

  const currentPrice = quote.price;
  const potentialReward = resistanceLevel - currentPrice;
  const potentialRisk = currentPrice - supportLevel;

  if (potentialRisk <= 0) return 0;
  return potentialReward / potentialRisk;
};

const generateReasoning = (
  symbol: string,
  factors: any[],
  overallScore: number,
  recommendation: 'buy' | 'hold' | 'sell',
  quote: StockQuote | null,
  overview: any,
  portfolioStock?: any
): string => {
  const positiveFactors = factors.filter(f => f.impact === 'positive').length;
  const negativeFactors = factors.filter(f => f.impact === 'negative').length;
  
  let reasoning = `Based on comprehensive analysis of ${symbol}, `;
  
  // Include portfolio performance if available
  if (portfolioStock) {
    const profitLossPercent = portfolioStock.profitLossPercent || 0;
    const profitLoss = portfolioStock.profitLoss || 0;
    const daysHeld = portfolioStock.daysHeld || 0;
    
    if (profitLossPercent > 0) {
      reasoning += `your current position shows a ${profitLossPercent.toFixed(2)}% gain ($${Math.abs(profitLoss).toFixed(2)}) over ${daysHeld} days, which is ${profitLossPercent > 10 ? 'excellent' : profitLossPercent > 5 ? 'strong' : 'positive'}. `;
    } else {
      reasoning += `your current position shows a ${Math.abs(profitLossPercent).toFixed(2)}% loss ($${Math.abs(profitLoss).toFixed(2)}) over ${daysHeld} days, which requires attention. `;
    }
  }
  
  if (overallScore > 0.7) {
    reasoning += `The stock presents a strong investment opportunity with an overall score of ${(overallScore * 100).toFixed(1)}%. `;
  } else if (overallScore > 0.5) {
    reasoning += `The stock shows moderate investment potential with an overall score of ${(overallScore * 100).toFixed(1)}%. `;
  } else {
    reasoning += `The stock presents significant risks with an overall score of ${(overallScore * 100).toFixed(1)}%. `;
  }
  
  reasoning += `${positiveFactors} factors are positive, ${factors.length - positiveFactors - negativeFactors} are neutral, and ${negativeFactors} are negative. `;
  
  if (quote) {
    reasoning += `Current price is $${quote.price.toFixed(2)} with a ${quote.changePercent >= 0 ? 'gain' : 'loss'} of ${Math.abs(quote.changePercent).toFixed(2)}%. `;
  }
  
  if (overview && overview.Description) {
    reasoning += `The company operates in ${overview.Sector || 'various'} sector. `;
  }
  
  // Adjust recommendation based on portfolio performance
  if (portfolioStock && portfolioStock.profitLossPercent < -15) {
    reasoning += `Given your significant loss, our ${recommendation.toUpperCase()} recommendation considers both current market conditions and your portfolio performance. `;
  } else if (portfolioStock && portfolioStock.profitLossPercent > 10) {
    reasoning += `Given your strong gains, our ${recommendation.toUpperCase()} recommendation considers profit-taking opportunities while maintaining exposure. `;
  } else {
    reasoning += `Our ${recommendation.toUpperCase()} recommendation is based on the weighted analysis of technical indicators, financial health, market sentiment, growth potential, and risk factors. `;
  }
  
  reasoning += `Investors should consider their risk tolerance, investment horizon, and portfolio diversification when making decisions.`;
  
  return reasoning;
};

const getBasicXAIReasoning = (symbol: string): XAIReasoning => {
  return {
    symbol,
    overallScore: 0.5,
    factors: [
      {
        name: 'Technical Analysis',
        score: 0.5,
        explanation: 'Unable to fetch technical data at this time.',
        impact: 'neutral',
      },
      {
        name: 'Financial Health',
        score: 0.5,
        explanation: 'Financial data unavailable for analysis.',
        impact: 'neutral',
      },
      {
        name: 'Market Sentiment',
        score: 0.5,
        explanation: 'Sentiment data not available.',
        impact: 'neutral',
      },
      {
        name: 'Growth Potential',
        score: 0.5,
        explanation: 'Growth analysis data unavailable.',
        impact: 'neutral',
      },
      {
        name: 'Risk Assessment',
        score: 0.5,
        explanation: 'Risk assessment data not available.',
        impact: 'neutral',
      },
    ],
    recommendation: 'hold',
    reasoning: `Limited data available for ${symbol}. Please try again later or check your API connections.`,
  };
};

// Additional API functions for comprehensive analysis
export const getCompanyOverview = async (symbol: string): Promise<any> => {
  try {
    const response = await axios.get(
      `https://www.alphavantage.co/query?function=OVERVIEW&symbol=${symbol}&apikey=${ALPHA_VANTAGE_OVERVIEW_KEY}`
    );
    return response.data;
  } catch (error) {
    console.error('Error fetching company overview:', error);
    return null;
  }
};

const getIncomeStatement = async (symbol: string): Promise<any> => {
  try {
    const response = await axios.get(
      `https://www.alphavantage.co/query?function=INCOME_STATEMENT&symbol=${symbol}&apikey=${ALPHA_VANTAGE_INCOME_KEY}`
    );
    return response.data;
  } catch (error) {
    console.error('Error fetching income statement:', error);
    return null;
  }
};

const getBalanceSheet = async (symbol: string): Promise<any> => {
  try {
    const response = await axios.get(
      `https://www.alphavantage.co/query?function=BALANCE_SHEET&symbol=${symbol}&apikey=${ALPHA_VANTAGE_BALANCE_KEY}`
    );
    return response.data;
  } catch (error) {
    console.error('Error fetching balance sheet:', error);
    return null;
  }
};

const getCashFlow = async (symbol: string): Promise<any> => {
  try {
    const response = await axios.get(
      `https://www.alphavantage.co/query?function=CASH_FLOW&symbol=${symbol}&apikey=${ALPHA_VANTAGE_CASHFLOW_KEY}`
    );
    return response.data;
  } catch (error) {
    console.error('Error fetching cash flow:', error);
    return null;
  }
};
