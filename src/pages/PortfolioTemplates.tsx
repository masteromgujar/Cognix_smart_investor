import { useState, useEffect } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { useCurrency } from '../context/CurrencyContext';
import { Save, FolderOpen, Trash2, Plus, FileText, Copy, Check } from 'lucide-react';
import { format } from 'date-fns';

interface PortfolioTemplate {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  portfolio: any[];
  totalValue: number;
  stockCount: number;
}

const PortfolioTemplates = () => {
  const { portfolio, addStock } = usePortfolio();
  const { formatCurrency } = useCurrency();
  const [templates, setTemplates] = useState<PortfolioTemplate[]>([]);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [templateName, setTemplateName] = useState('');
  const [templateDescription, setTemplateDescription] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    // Load templates from localStorage
    const savedTemplates = localStorage.getItem('cognix-portfolio-templates');
    if (savedTemplates) {
      try {
        const parsed = JSON.parse(savedTemplates) as PortfolioTemplate[];
        setTemplates(parsed);
      } catch (error) {
        console.error('Error loading templates:', error);
      }
    }
  }, []);

  const handleSaveTemplate = () => {
    if (!templateName.trim()) {
      alert('Please enter a template name');
      return;
    }

    if (portfolio.length === 0) {
      alert('Cannot save empty portfolio as template');
      return;
    }

    const newTemplate: PortfolioTemplate = {
      id: Date.now().toString(),
      name: templateName.trim(),
      description: templateDescription.trim() || 'No description',
      createdAt: new Date().toISOString(),
      portfolio: portfolio.map(stock => ({
        symbol: stock.symbol,
        name: stock.name,
        shares: stock.shares,
        purchasePrice: stock.purchasePrice,
        purchaseDate: stock.purchaseDate,
      })),
      totalValue: portfolio.reduce((sum, stock) => sum + stock.totalValue, 0),
      stockCount: portfolio.length,
    };

    const updatedTemplates = [...templates, newTemplate];
    setTemplates(updatedTemplates);
    localStorage.setItem('cognix-portfolio-templates', JSON.stringify(updatedTemplates));
    
    setTemplateName('');
    setTemplateDescription('');
    setShowSaveModal(false);
  };

  const handleLoadTemplate = async (template: PortfolioTemplate) => {
    if (!window.confirm(`Load template "${template.name}"? This will add ${template.stockCount} stocks to your current portfolio.`)) {
      return;
    }

    try {
      const { getStockQuote } = await import('../services/api');
      
      for (const stock of template.portfolio) {
        // Check if stock already exists
        const exists = portfolio.find(s => s.symbol === stock.symbol);
        if (!exists) {
          // Fetch current quote to get latest price
          const quote = await getStockQuote(stock.symbol);
          if (quote) {
            const totalValue = stock.shares * quote.price;
            const profitLoss = totalValue - (stock.shares * stock.purchasePrice);
            const profitLossPercent = ((quote.price - stock.purchasePrice) / stock.purchasePrice) * 100;
            
            const purchaseDateObj = new Date(stock.purchaseDate);
            const today = new Date();
            const daysHeld = Math.floor((today.getTime() - purchaseDateObj.getTime()) / (1000 * 60 * 60 * 24));
            const yearsHeld = daysHeld / 365;
            const annualizedReturn = yearsHeld > 0 
              ? (Math.pow(1 + profitLossPercent / 100, 1 / yearsHeld) - 1) * 100 
              : profitLossPercent;

            addStock({
              symbol: stock.symbol,
              name: stock.name,
              price: quote.price,
              change: quote.change,
              changePercent: quote.changePercent,
              volume: quote.volume,
              shares: stock.shares,
              purchasePrice: stock.purchasePrice,
              purchaseDate: stock.purchaseDate,
              totalValue,
              profitLoss,
              profitLossPercent,
              daysHeld,
              annualizedReturn,
            });
          }
        }
      }
      alert(`Template "${template.name}" loaded successfully!`);
    } catch (error) {
      console.error('Error loading template:', error);
      alert('Error loading template. Please try again.');
    }
  };

  const handleDeleteTemplate = (id: string) => {
    const template = templates.find(t => t.id === id);
    if (!template) return;

    if (!window.confirm(`Delete template "${template.name}"? This action cannot be undone.`)) {
      return;
    }

    const updatedTemplates = templates.filter(t => t.id !== id);
    setTemplates(updatedTemplates);
    localStorage.setItem('cognix-portfolio-templates', JSON.stringify(updatedTemplates));
  };

  const handleDuplicateTemplate = (template: PortfolioTemplate) => {
    const newTemplate: PortfolioTemplate = {
      ...template,
      id: Date.now().toString(),
      name: `${template.name} (Copy)`,
      createdAt: new Date().toISOString(),
    };

    const updatedTemplates = [...templates, newTemplate];
    setTemplates(updatedTemplates);
    localStorage.setItem('cognix-portfolio-templates', JSON.stringify(updatedTemplates));
    setCopiedId(newTemplate.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const currentPortfolioValue = portfolio.reduce((sum, stock) => sum + stock.totalValue, 0);

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-primary-400 to-primary-600 bg-clip-text text-transparent">
            Portfolio Templates
          </h1>
          <p className="text-gray-400">Save and load portfolio configurations</p>
        </div>
        <button
          onClick={() => setShowSaveModal(true)}
          disabled={portfolio.length === 0}
          className="flex items-center gap-2 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Save className="w-5 h-5" />
          Save Current Portfolio
        </button>
      </div>

      {/* Current Portfolio Summary */}
      <div className="glass p-6 mb-6 rounded-lg">
        <h2 className="text-xl font-bold mb-4">Current Portfolio</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <div className="text-sm text-gray-400 mb-1">Stocks</div>
            <div className="text-2xl font-bold text-white">{portfolio.length}</div>
          </div>
          <div>
            <div className="text-sm text-gray-400 mb-1">Total Value</div>
            <div className="text-2xl font-bold text-white">{formatCurrency(currentPortfolioValue)}</div>
          </div>
          <div>
            <div className="text-sm text-gray-400 mb-1">Status</div>
            <div className="text-2xl font-bold text-green-400">
              {portfolio.length > 0 ? 'Ready to Save' : 'Empty'}
            </div>
          </div>
        </div>
      </div>

      {/* Templates Grid */}
      {templates.length === 0 ? (
        <div className="glass p-12 text-center rounded-lg">
          <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-400 mb-4">No templates saved yet</p>
          <p className="text-sm text-gray-500 mb-6">
            Save your current portfolio as a template to quickly load it later
          </p>
          <button
            onClick={() => setShowSaveModal(true)}
            disabled={portfolio.length === 0}
            className="px-6 py-3 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Create Your First Template
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {templates.map((template) => (
            <div key={template.id} className="glass p-6 rounded-lg card-hover">
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <h3 className="text-xl font-bold text-white mb-1">{template.name}</h3>
                  <p className="text-sm text-gray-400 mb-2">{template.description}</p>
                  <div className="text-xs text-gray-500">
                    Created {format(new Date(template.createdAt), 'MMM dd, yyyy')}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleDuplicateTemplate(template)}
                    className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                    title="Duplicate"
                  >
                    {copiedId === template.id ? (
                      <Check className="w-4 h-4 text-green-400" />
                    ) : (
                      <Copy className="w-4 h-4 text-gray-400" />
                    )}
                  </button>
                  <button
                    onClick={() => handleDeleteTemplate(template.id)}
                    className="p-2 hover:bg-red-500/20 rounded-lg transition-colors"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4 text-red-400" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <div className="text-xs text-gray-400 mb-1">Stocks</div>
                  <div className="text-lg font-semibold text-white">{template.stockCount}</div>
                </div>
                <div>
                  <div className="text-xs text-gray-400 mb-1">Value</div>
                  <div className="text-lg font-semibold text-white">
                    {formatCurrency(template.totalValue)}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <button
                  onClick={() => handleLoadTemplate(template)}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-primary-500/20 hover:bg-primary-500/30 text-primary-300 rounded-lg transition-all"
                >
                  <FolderOpen className="w-4 h-4" />
                  Load Template
                </button>
              </div>

              {/* Stock List Preview */}
              <div className="mt-4 pt-4 border-t border-white/10">
                <div className="text-xs text-gray-400 mb-2">Stocks:</div>
                <div className="flex flex-wrap gap-1">
                  {template.portfolio.slice(0, 6).map((stock) => (
                    <span
                      key={stock.symbol}
                      className="px-2 py-1 bg-white/5 rounded text-xs text-gray-300"
                    >
                      {stock.symbol}
                    </span>
                  ))}
                  {template.portfolio.length > 6 && (
                    <span className="px-2 py-1 bg-white/5 rounded text-xs text-gray-400">
                      +{template.portfolio.length - 6} more
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Save Modal */}
      {showSaveModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="glass p-6 rounded-lg max-w-md w-full">
            <h2 className="text-2xl font-bold mb-4">Save Portfolio Template</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-gray-400 mb-2">Template Name *</label>
                <input
                  type="text"
                  value={templateName}
                  onChange={(e) => setTemplateName(e.target.value)}
                  placeholder="e.g., Conservative Portfolio"
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-primary-500"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-2">Description</label>
                <textarea
                  value={templateDescription}
                  onChange={(e) => setTemplateDescription(e.target.value)}
                  placeholder="Optional description..."
                  rows={3}
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-primary-500 resize-none"
                />
              </div>
              <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-3">
                <div className="text-sm text-blue-300">
                  <strong>Portfolio Summary:</strong>
                  <ul className="mt-2 space-y-1 text-blue-200">
                    <li>• {portfolio.length} stocks</li>
                    <li>• Total Value: {formatCurrency(currentPortfolioValue)}</li>
                  </ul>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleSaveTemplate}
                  className="flex-1 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition-all"
                >
                  Save Template
                </button>
                <button
                  onClick={() => {
                    setShowSaveModal(false);
                    setTemplateName('');
                    setTemplateDescription('');
                  }}
                  className="flex-1 px-4 py-2 bg-white/5 hover:bg-white/10 text-white rounded-lg transition-all"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PortfolioTemplates;

