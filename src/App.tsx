import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { PortfolioProvider } from './context/PortfolioContext';
import { WatchlistProvider } from './context/WatchlistContext';
import { AlertsProvider } from './context/AlertsContext';
import { TransactionsProvider } from './context/TransactionsContext';
import { ThemeProvider } from './context/ThemeContext';
import { DividendsProvider } from './context/DividendsContext';
import { CurrencyProvider } from './context/CurrencyContext';
import { NotesProvider } from './context/NotesContext';
import Layout from './components/Layout';
import AddStocks from './pages/AddStocks';
import PortfolioOverview from './pages/PortfolioOverview';
import Analytics from './pages/Analytics';
import XAI from './pages/XAI';
import NewsSentiment from './pages/NewsSentiment';
import Watchlist from './pages/Watchlist';
import Alerts from './pages/Alerts';
import Transactions from './pages/Transactions';
import Dividends from './pages/Dividends';
import StockNotes from './pages/StockNotes';
import CompareStocks from './pages/CompareStocks';
import Rebalancing from './pages/Rebalancing';
import EarningsCalendar from './pages/EarningsCalendar';
import StockScreener from './pages/StockScreener';
import PerformanceReports from './pages/PerformanceReports';
import RiskMetrics from './pages/RiskMetrics';
import StockSplits from './pages/StockSplits';
import PortfolioAllocation from './pages/PortfolioAllocation';
import TaxLossHarvesting from './pages/TaxLossHarvesting';
import PortfolioBacktesting from './pages/PortfolioBacktesting';
import PortfolioHeatmap from './pages/PortfolioHeatmap';
import CorrelationMatrix from './pages/CorrelationMatrix';
import PortfolioGoals from './pages/PortfolioGoals';
import MarketCalendar from './pages/MarketCalendar';
import PortfolioSimulator from './pages/PortfolioSimulator';
import DividendProjections from './pages/DividendProjections';
import SectorAnalysis from './pages/SectorAnalysis';
import PortfolioTemplates from './pages/PortfolioTemplates';
import StockRecommendations from './pages/StockRecommendations';
import PortfolioComparison from './pages/PortfolioComparison';

function App() {
  return (
    <ThemeProvider>
      <CurrencyProvider>
        <PortfolioProvider>
          <WatchlistProvider>
            <AlertsProvider>
              <TransactionsProvider>
                <DividendsProvider>
                  <NotesProvider>
                    <Router>
              <Layout>
                <Routes>
                  <Route path="/" element={<AddStocks />} />
                  <Route path="/portfolio" element={<PortfolioOverview />} />
                  <Route path="/analytics" element={<Analytics />} />
                  <Route path="/xai" element={<XAI />} />
                  <Route path="/news" element={<NewsSentiment />} />
                  <Route path="/watchlist" element={<Watchlist />} />
                  <Route path="/alerts" element={<Alerts />} />
                  <Route path="/transactions" element={<Transactions />} />
                  <Route path="/dividends" element={<Dividends />} />
                  <Route path="/notes" element={<StockNotes />} />
                  <Route path="/compare" element={<CompareStocks />} />
                  <Route path="/rebalancing" element={<Rebalancing />} />
                  <Route path="/earnings" element={<EarningsCalendar />} />
                  <Route path="/screener" element={<StockScreener />} />
                  <Route path="/reports" element={<PerformanceReports />} />
                  <Route path="/risk" element={<RiskMetrics />} />
                  <Route path="/splits" element={<StockSplits />} />
                  <Route path="/allocation" element={<PortfolioAllocation />} />
                  <Route path="/tax-loss" element={<TaxLossHarvesting />} />
                  <Route path="/backtesting" element={<PortfolioBacktesting />} />
                  <Route path="/heatmap" element={<PortfolioHeatmap />} />
                  <Route path="/correlation" element={<CorrelationMatrix />} />
                  <Route path="/goals" element={<PortfolioGoals />} />
                  <Route path="/market-calendar" element={<MarketCalendar />} />
                  <Route path="/simulator" element={<PortfolioSimulator />} />
                  <Route path="/dividend-projections" element={<DividendProjections />} />
                  <Route path="/sector-analysis" element={<SectorAnalysis />} />
                  <Route path="/templates" element={<PortfolioTemplates />} />
                  <Route path="/recommendations" element={<StockRecommendations />} />
                  <Route path="/comparison" element={<PortfolioComparison />} />
                </Routes>
              </Layout>
                    </Router>
                  </NotesProvider>
                </DividendsProvider>
              </TransactionsProvider>
            </AlertsProvider>
          </WatchlistProvider>
        </PortfolioProvider>
      </CurrencyProvider>
    </ThemeProvider>
  );
}

export default App;

