# Quick Start Guide

## Installation

1. **Install dependencies:**
```bash
npm install
```

This will install all required packages including:
- React 18 with TypeScript
- React Router for navigation
- Recharts for charts
- Tailwind CSS for styling
- Axios for API calls
- Lucide React for icons

## Running the Application

```bash
npm run dev
```

The application will start at `http://localhost:5173`

## API Integration Status

✅ **All APIs are configured and ready to use!**

The following APIs are integrated:
- **Finnhub**: Stock search and real-time quotes
- **Alpha Vantage**: Time series, company overview, financial statements
- **GNews.io & NewsAPI**: News articles with sentiment analysis
- **Hugging Face**: AI-powered sentiment analysis
- **FMP**: Historical market data fallback

## Features Available

1. **Add Stocks** - Search and add stocks using real-time data
2. **Portfolio Overview** - View your portfolio with live prices
3. **Analytics** - Detailed charts with real historical data
4. **XAI Reasoning** - AI-powered analysis using financial data
5. **News Sentiment** - Real news with AI sentiment analysis

## Troubleshooting

If you see TypeScript errors before running `npm install`, that's normal. They will be resolved after installation.

If API calls fail:
- Check your internet connection
- Some APIs have rate limits on free tiers
- The application includes fallback mechanisms for better reliability

## Building for Production

```bash
npm run build
```

The built files will be in the `dist` directory.

