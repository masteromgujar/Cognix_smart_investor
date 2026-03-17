# Cognix - Stock Portfolio Dashboard

A modern, comprehensive stock market portfolio dashboard with AI-powered insights, detailed analytics, and sentiment analysis.

## Features

### 📊 Multiple Pages
1. **Add Stocks** - Search and add stocks to your portfolio with dropdown search functionality
2. **Portfolio Overview** - View your complete portfolio with performance metrics
3. **Analytics** - Detailed analysis with multiple chart types:
   - Portfolio allocation pie chart
   - Performance comparison bar charts
   - Price trend area charts
   - Volume analysis
   - Price range visualization
   - Performance metrics
4. **XAI Reasoning** - Explainable AI providing comprehensive reasoning for each stock:
   - Overall score and recommendation
   - Factor analysis (Technical, Financial Health, Market Sentiment, Growth Potential, Risk Assessment)
   - Detailed explanations for each factor
   - Buy/Hold/Sell recommendations
5. **News Sentiment** - AI-powered sentiment analysis of news articles:
   - Overall sentiment score
   - Positive/Neutral/Negative breakdown
   - Latest news articles with sentiment tags
   - Sentiment distribution visualization

## Tech Stack

- **React 18** with TypeScript
- **Vite** for fast development and building
- **React Router** for navigation
- **Recharts** for beautiful, interactive charts
- **Tailwind CSS** for modern, responsive styling
- **Lucide React** for icons
- **Axios** for API calls

## Getting Started

### Installation

1. Clone the repository:
```bash
git clone https://github.com/Belainkem/Cognix-1111.git
cd Cognix-1111
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
   - Create a `.env` file in the root directory
   - Copy the API keys from your account or use the provided keys
   - The `.env` file is gitignored and won't be committed

   Example `.env` file:
   ```env
   VITE_FINNHUB_API_KEY=your_finnhub_api_key
   VITE_NEWS_API_KEY=your_news_api_key
   VITE_ALPHA_VANTAGE_DAILY_KEY=your_alpha_vantage_key
   VITE_ALPHA_VANTAGE_INCOME_KEY=your_alpha_vantage_key
   VITE_ALPHA_VANTAGE_BALANCE_KEY=your_alpha_vantage_key
   VITE_ALPHA_VANTAGE_OVERVIEW_KEY=your_alpha_vantage_key
   VITE_ALPHA_VANTAGE_CASHFLOW_KEY=your_alpha_vantage_key
   VITE_ALPHA_VANTAGE_NEWS_SENTIMENT_KEY=your_alpha_vantage_key
   VITE_FMP_API_KEY=your_fmp_api_key
   VITE_GNEWS_API_KEY=your_gnews_api_key
   VITE_HUGGING_FACE_API_KEY=your_hugging_face_api_key
   ```

### Running the Development Server

```bash
npm run dev
```

The application will be available at `http://localhost:5173`

### Building for Production

```bash
npm run build
```

## API Configuration

The application is now configured with real APIs:

### Integrated APIs:
1. **Finnhub** - Stock search and real-time quotes
2. **Alpha Vantage** - Time series data, company overview, financial statements (income, balance sheet, cash flow)
3. **GNews.io & NewsAPI** - News articles with fallback support
4. **Hugging Face** - AI-powered sentiment analysis
5. **Financial Modeling Prep (FMP)** - Historical market data fallback

All API keys are configured in `src/services/api.ts`. The application automatically uses real data from these APIs.

### API Features:
- **Stock Search**: Real-time search using Finnhub
- **Quotes**: Live stock prices with caching to optimize API calls
- **Time Series**: Historical price data from Alpha Vantage with FMP fallback
- **News**: Aggregated news from GNews.io and NewsAPI
- **Sentiment Analysis**: AI-powered sentiment using Hugging Face models
- **XAI Reasoning**: Comprehensive analysis using multiple financial data sources

## Features in Detail

### Stock Search
- Real-time search with dropdown suggestions
- Search by symbol or company name
- Shows if stock is already in portfolio
- Easy stock addition with shares and purchase price

### Portfolio Overview
- Total portfolio value and cost
- Profit/Loss calculations
- Detailed holdings table
- Portfolio allocation visualization

### Analytics
- Multiple chart types for comprehensive analysis
- Time series data visualization
- Volume and price range analysis
- Performance metrics (max, min, average, volatility)

### XAI Reasoning
- AI-powered analysis with detailed explanations
- Multiple factor evaluation
- Visual score indicators
- Clear buy/hold/sell recommendations

### News Sentiment
- Real-time news aggregation
- AI sentiment analysis
- Sentiment distribution charts
- Latest news articles with sentiment tags

## Project Structure

```
src/
├── components/       # Reusable components (Layout, etc.)
├── context/          # React context (PortfolioContext)
├── pages/           # Page components
│   ├── AddStocks.tsx
│   ├── PortfolioOverview.tsx
│   ├── Analytics.tsx
│   ├── XAI.tsx
│   └── NewsSentiment.tsx
├── services/        # API services
│   └── api.ts
├── types/           # TypeScript type definitions
│   └── index.ts
├── App.tsx          # Main app component with routing
└── main.tsx         # Entry point
```

## Design Features

- **Modern Glass Morphism UI** - Beautiful glassmorphic design with backdrop blur
- **Gradient Accents** - Eye-catching gradient colors
- **Smooth Animations** - Hover effects and transitions
- **Responsive Design** - Works on all screen sizes
- **Dark Theme** - Easy on the eyes with a professional look

## License

MIT

