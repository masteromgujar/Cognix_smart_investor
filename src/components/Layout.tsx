import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Plus, BarChart3, Brain, Newspaper, TrendingUp, Eye, Bell, History, Sun, Moon, Calendar, DollarSign, ChevronDown, FileText, GitCompare, Target, Filter, Shield, Scissors, Calculator, History as HistoryIcon, PieChart, Grid3x3, Network, Play, Building2, FolderOpen, Sparkles, Award } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useCurrency } from '../context/CurrencyContext';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const location = useLocation();
  const { theme, toggleTheme } = useTheme();
  const { currency, setCurrency, exchangeRate, loading, availableCurrencies } = useCurrency();
  const [showCurrencyMenu, setShowCurrencyMenu] = useState(false);
  
  // Determine dropdown background based on theme
  const dropdownBgClass = theme === 'dark' 
    ? 'bg-slate-800 border-slate-700' 
    : 'bg-white border-gray-300';

  const navItems = [
    { path: '/', icon: Plus, label: 'Add Stocks' },
    { path: '/portfolio', icon: LayoutDashboard, label: 'Portfolio' },
    { path: '/watchlist', icon: Eye, label: 'Watchlist' },
    { path: '/alerts', icon: Bell, label: 'Price Alerts' },
    { path: '/transactions', icon: History, label: 'Transactions' },
    { path: '/dividends', icon: Calendar, label: 'Dividends' },
    { path: '/notes', icon: FileText, label: 'Stock Notes' },
    { path: '/compare', icon: GitCompare, label: 'Compare Stocks' },
    { path: '/rebalancing', icon: Target, label: 'Rebalancing' },
    { path: '/earnings', icon: Calendar, label: 'Earnings Calendar' },
    { path: '/screener', icon: Filter, label: 'Stock Screener' },
    { path: '/reports', icon: FileText, label: 'Performance Reports' },
    { path: '/risk', icon: Shield, label: 'Risk Metrics' },
    { path: '/splits', icon: Scissors, label: 'Stock Splits' },
    { path: '/allocation', icon: PieChart, label: 'Allocation' },
    { path: '/tax-loss', icon: Calculator, label: 'Tax Loss Harvesting' },
    { path: '/backtesting', icon: HistoryIcon, label: 'Backtesting' },
    { path: '/heatmap', icon: Grid3x3, label: 'Portfolio Heatmap' },
    { path: '/correlation', icon: Network, label: 'Correlation Matrix' },
    { path: '/goals', icon: Target, label: 'Portfolio Goals' },
    { path: '/market-calendar', icon: Calendar, label: 'Market Calendar' },
    { path: '/simulator', icon: Play, label: 'Portfolio Simulator' },
    { path: '/dividend-projections', icon: DollarSign, label: 'Dividend Projections' },
    { path: '/sector-analysis', icon: Building2, label: 'Sector Analysis' },
    { path: '/templates', icon: FolderOpen, label: 'Portfolio Templates' },
    { path: '/recommendations', icon: Sparkles, label: 'Stock Recommendations' },
    { path: '/comparison', icon: Award, label: 'Portfolio Comparison' },
    { path: '/analytics', icon: BarChart3, label: 'Analytics' },
    { path: '/xai', icon: Brain, label: 'XAI Reasoning' },
    { path: '/news', icon: Newspaper, label: 'News Sentiment' },
  ];

  // Close currency menu when clicking outside
  const handleClickOutside = (e: React.MouseEvent) => {
    if (showCurrencyMenu && !(e.target as HTMLElement).closest('.currency-menu-container')) {
      setShowCurrencyMenu(false);
    }
  };

  return (
    <div className="min-h-screen flex" onClick={handleClickOutside}>
      {/* Sidebar */}
      <aside className="w-64 glass p-6 flex flex-col animate-slide-in">
        <div className="mb-8 animate-fade-in">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp className="w-8 h-8 text-primary-400 animate-pulse-slow" />
            <h1 className="text-2xl font-bold gradient-text">
              Cognix
            </h1>
          </div>
          <p className="text-sm text-theme-muted">Stock Portfolio Dashboard</p>
        </div>

        <div className="mb-4 space-y-2">
          <button
            onClick={toggleTheme}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all text-theme-secondary bg-theme-hover"
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            <span className="font-medium">{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
          </button>
          
          <div className="relative currency-menu-container">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowCurrencyMenu(!showCurrencyMenu);
              }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all text-theme-secondary bg-theme-hover ${
                showCurrencyMenu ? 'bg-primary-500/20 border border-primary-500/30' : ''
              }`}
              title="Change Currency"
            >
              <DollarSign className="w-5 h-5" />
              <span className="font-medium flex-1 text-left text-white">
                {availableCurrencies.find(c => c.code === currency)?.code || currency}
              </span>
              <ChevronDown className={`w-4 h-4 transition-transform text-gray-400 ${showCurrencyMenu ? 'rotate-180' : ''}`} />
            </button>
            {showCurrencyMenu && (
              <div 
                className={`absolute right-0 top-full mt-2 ${dropdownBgClass} border shadow-2xl p-2 rounded-lg z-[9999] min-w-[280px] max-h-[400px] overflow-y-auto`}
                onClick={(e) => e.stopPropagation()}
              >
                <div className={`text-xs px-3 py-2 font-semibold mb-1 border-b ${
                  theme === 'dark' ? 'text-gray-300 border-white/10' : 'text-gray-700 border-gray-200'
                }`}>Select Currency</div>
                {availableCurrencies.map((curr) => (
                  <button
                    key={curr.code}
                    onClick={(e) => {
                      e.stopPropagation();
                      setCurrency(curr.code);
                      setShowCurrencyMenu(false);
                    }}
                    className={`w-full text-left px-3 py-2.5 rounded text-sm flex items-center justify-between transition-all mb-1 ${
                      currency === curr.code 
                        ? theme === 'dark'
                          ? 'bg-primary-500/30 text-primary-200 border-l-2 border-primary-400'
                          : 'bg-primary-100 text-primary-700 border-l-2 border-primary-500'
                        : theme === 'dark'
                          ? 'text-gray-200 hover:bg-primary-500/20 hover:text-white'
                          : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
                    }`}
                  >
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <span className={`font-semibold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{curr.code}</span>
                      <span className={`text-xs ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>({curr.symbol})</span>
                      <span className={`text-xs ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'} truncate`}>{curr.name}</span>
                    </div>
                    {currency === curr.code && (
                      <span className={`font-bold ml-2 flex-shrink-0 ${theme === 'dark' ? 'text-primary-300' : 'text-primary-600'}`}>✓</span>
                    )}
                  </button>
                ))}
                {currency !== 'USD' && !loading && (
                  <div className={`px-3 py-2 mt-2 border-t text-xs rounded ${
                    theme === 'dark' 
                      ? 'border-white/10 text-gray-300 bg-slate-700/50' 
                      : 'border-gray-200 text-gray-700 bg-gray-50'
                  }`}>
                    <span className={`font-semibold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>1 USD = </span>
                    <span className={theme === 'dark' ? 'text-primary-300' : 'text-primary-600'}>{exchangeRate.toFixed(4)} {currency}</span>
                  </div>
                )}
                {loading && (
                  <div className={`px-3 py-2 text-xs text-center rounded ${
                    theme === 'dark' 
                      ? 'text-gray-300 bg-slate-700/50' 
                      : 'text-gray-700 bg-gray-50'
                  }`}>
                    <span className={theme === 'dark' ? 'text-primary-300' : 'text-primary-600'}>Loading rates...</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto">
          <ul className="space-y-2">
            {navItems.map((item, index) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <li 
                  key={item.path}
                  className="animate-fade-in"
                  style={{ animationDelay: `${index * 0.03}s` }}
                >
                  <Link
                    to={item.path}
                    className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-300 group ${
                      isActive
                        ? 'bg-primary-500/20 text-primary-300 border-l-4 border-primary-500 shadow-lg shadow-primary-500/20'
                        : 'text-theme-secondary bg-theme-hover hover:bg-primary-500/10 hover:border-l-4 hover:border-primary-500/50'
                    }`}
                  >
                    <Icon className={`w-5 h-5 transition-transform group-hover:scale-110 ${isActive ? 'text-primary-400' : ''}`} />
                    <span className="font-medium">{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-8 overflow-auto animate-fade-in">
        <div className="page-enter-active">
          {children}
        </div>
      </main>
    </div>
  );
};

export default Layout;

