import { useState, useEffect } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { useCurrency } from '../context/CurrencyContext';
import { Target, Plus, TrendingUp, Calendar, DollarSign, CheckCircle, X } from 'lucide-react';
import { format, addDays, isAfter, differenceInDays } from 'date-fns';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

interface PortfolioGoal {
  id: string;
  name: string;
  targetValue: number;
  targetDate: string;
  currentValue: number;
  progress: number;
  status: 'active' | 'completed' | 'overdue';
}

const PortfolioGoals = () => {
  const { portfolio } = usePortfolio();
  const { formatCurrency } = useCurrency();
  const [goals, setGoals] = useState<PortfolioGoal[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newGoal, setNewGoal] = useState({ name: '', targetValue: '', targetDate: '' });

  const totalValue = portfolio.reduce((sum, stock) => sum + stock.totalValue, 0);

  useEffect(() => {
    // Load goals from localStorage
    const savedGoals = localStorage.getItem('cognix-portfolio-goals');
    if (savedGoals) {
      const parsed = JSON.parse(savedGoals) as PortfolioGoal[];
      setGoals(parsed);
    }
  }, []);

  useEffect(() => {
    // Update goals with current portfolio value
    const updatedGoals = goals.map(goal => {
      const progress = goal.targetValue > 0 ? (totalValue / goal.targetValue) * 100 : 0;
      const targetDate = new Date(goal.targetDate);
      const today = new Date();
      let status: 'active' | 'completed' | 'overdue' = 'active';
      
      if (progress >= 100) {
        status = 'completed';
      } else if (isAfter(today, targetDate)) {
        status = 'overdue';
      }

      return {
        ...goal,
        currentValue: totalValue,
        progress: Math.min(progress, 100),
        status,
      };
    });

    if (JSON.stringify(updatedGoals) !== JSON.stringify(goals)) {
      setGoals(updatedGoals);
      localStorage.setItem('cognix-portfolio-goals', JSON.stringify(updatedGoals));
    }
  }, [totalValue, goals.length]);

  const handleAddGoal = () => {
    if (!newGoal.name || !newGoal.targetValue || !newGoal.targetDate) {
      alert('Please fill in all fields');
      return;
    }

    const targetValue = parseFloat(newGoal.targetValue);
    if (isNaN(targetValue) || targetValue <= 0) {
      alert('Please enter a valid target value');
      return;
    }

    const goal: PortfolioGoal = {
      id: Date.now().toString(),
      name: newGoal.name,
      targetValue,
      targetDate: newGoal.targetDate,
      currentValue: totalValue,
      progress: (totalValue / targetValue) * 100,
      status: totalValue >= targetValue ? 'completed' : 'active',
    };

    const updatedGoals = [...goals, goal];
    setGoals(updatedGoals);
    localStorage.setItem('cognix-portfolio-goals', JSON.stringify(updatedGoals));
    setNewGoal({ name: '', targetValue: '', targetDate: '' });
    setShowAddModal(false);
  };

  const handleDeleteGoal = (id: string) => {
    if (window.confirm('Are you sure you want to delete this goal?')) {
      const updatedGoals = goals.filter(g => g.id !== id);
      setGoals(updatedGoals);
      localStorage.setItem('cognix-portfolio-goals', JSON.stringify(updatedGoals));
    }
  };

  // Prepare chart data
  const chartData = goals
    .filter(g => g.status === 'active')
    .map(goal => {
      const daysRemaining = differenceInDays(new Date(goal.targetDate), new Date());
      const dailyRequired = daysRemaining > 0
        ? (goal.targetValue - totalValue) / daysRemaining
        : 0;

      return {
        name: goal.name,
        current: totalValue,
        target: goal.targetValue,
        daysRemaining: Math.max(0, daysRemaining),
        dailyRequired,
      };
    });

  const activeGoals = goals.filter(g => g.status === 'active');
  const completedGoals = goals.filter(g => g.status === 'completed');
  const overdueGoals = goals.filter(g => g.status === 'overdue');

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-primary-400 to-primary-600 bg-clip-text text-transparent">
            Portfolio Goals
          </h1>
          <p className="text-gray-400">Set and track your portfolio value targets</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition-all"
        >
          <Plus className="w-5 h-5" />
          Add Goal
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
        <div className="glass p-6 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Current Value</span>
            <DollarSign className="w-5 h-5 text-primary-400" />
          </div>
          <div className="text-3xl font-bold text-white">{formatCurrency(totalValue)}</div>
        </div>
        <div className="glass p-6 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Active Goals</span>
            <Target className="w-5 h-5 text-primary-400" />
          </div>
          <div className="text-3xl font-bold text-white">{activeGoals.length}</div>
        </div>
        <div className="glass p-6 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Completed</span>
            <CheckCircle className="w-5 h-5 text-green-400" />
          </div>
          <div className="text-3xl font-bold text-green-400">{completedGoals.length}</div>
        </div>
        <div className="glass p-6 card-hover">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Overdue</span>
            <Calendar className="w-5 h-5 text-red-400" />
          </div>
          <div className="text-3xl font-bold text-red-400">{overdueGoals.length}</div>
        </div>
      </div>

      {/* Goals List */}
      <div className="space-y-4 mb-6">
        {goals.length === 0 ? (
          <div className="glass p-12 text-center rounded-lg">
            <Target className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-400 mb-4">No goals set yet</p>
            <button
              onClick={() => setShowAddModal(true)}
              className="px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition-all"
            >
              Create Your First Goal
            </button>
          </div>
        ) : (
          goals.map((goal) => {
            const daysRemaining = differenceInDays(new Date(goal.targetDate), new Date());
            const amountNeeded = Math.max(0, goal.targetValue - totalValue);
            const dailyRequired = daysRemaining > 0 ? amountNeeded / daysRemaining : 0;

            return (
              <div
                key={goal.id}
                className={`glass p-6 rounded-lg ${
                  goal.status === 'completed' ? 'border-2 border-green-500/50' :
                  goal.status === 'overdue' ? 'border-2 border-red-500/50' :
                  'border border-white/10'
                }`}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-xl font-bold text-white">{goal.name}</h3>
                      {goal.status === 'completed' && (
                        <span className="px-3 py-1 bg-green-500/20 text-green-300 rounded-lg text-xs font-semibold">
                          Completed
                        </span>
                      )}
                      {goal.status === 'overdue' && (
                        <span className="px-3 py-1 bg-red-500/20 text-red-300 rounded-lg text-xs font-semibold">
                          Overdue
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-4 text-sm text-gray-400">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        {format(new Date(goal.targetDate), 'MMM dd, yyyy')}
                      </div>
                      <div className="flex items-center gap-1">
                        <Target className="w-4 h-4" />
                        {formatCurrency(goal.targetValue)}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => handleDeleteGoal(goal.id)}
                    className="p-2 hover:bg-red-500/20 rounded-lg transition-colors"
                  >
                    <X className="w-5 h-5 text-red-400" />
                  </button>
                </div>

                <div className="mb-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-gray-400">Progress</span>
                    <span className="text-sm font-semibold text-white">
                      {goal.progress.toFixed(1)}%
                    </span>
                  </div>
                  <div className="w-full bg-white/5 rounded-full h-3">
                    <div
                      className={`h-3 rounded-full transition-all ${
                        goal.status === 'completed' ? 'bg-green-500' :
                        goal.status === 'overdue' ? 'bg-red-500' :
                        'bg-primary-500'
                      }`}
                      style={{ width: `${Math.min(goal.progress, 100)}%` }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-3 bg-white/5 rounded-lg">
                    <div className="text-xs text-gray-400 mb-1">Current Value</div>
                    <div className="text-lg font-semibold text-white">{formatCurrency(totalValue)}</div>
                  </div>
                  <div className="p-3 bg-white/5 rounded-lg">
                    <div className="text-xs text-gray-400 mb-1">Amount Needed</div>
                    <div className={`text-lg font-semibold ${amountNeeded > 0 ? 'text-yellow-400' : 'text-green-400'}`}>
                      {formatCurrency(amountNeeded)}
                    </div>
                  </div>
                  <div className="p-3 bg-white/5 rounded-lg">
                    <div className="text-xs text-gray-400 mb-1">
                      {daysRemaining > 0 ? 'Days Remaining' : 'Days Overdue'}
                    </div>
                    <div className={`text-lg font-semibold ${daysRemaining > 0 ? 'text-white' : 'text-red-400'}`}>
                      {Math.abs(daysRemaining)}
                    </div>
                    {daysRemaining > 0 && dailyRequired > 0 && (
                      <div className="text-xs text-gray-400 mt-1">
                        {formatCurrency(dailyRequired)}/day needed
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Progress Chart */}
      {chartData.length > 0 && (
        <div className="glass p-6 rounded-lg">
          <h2 className="text-2xl font-bold mb-4">Goal Progress</h2>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis dataKey="name" stroke="#9ca3af" />
              <YAxis stroke="#9ca3af" />
              <Tooltip
                contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                formatter={(value: number) => formatCurrency(value)}
              />
              <Legend />
              <Line type="monotone" dataKey="current" stroke="#3b82f6" name="Current Value" />
              <Line type="monotone" dataKey="target" stroke="#10b981" name="Target Value" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Add Goal Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="glass p-6 rounded-lg max-w-md w-full">
            <h2 className="text-2xl font-bold mb-4">Add New Goal</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-gray-400 mb-2">Goal Name</label>
                <input
                  type="text"
                  value={newGoal.name}
                  onChange={(e) => setNewGoal({ ...newGoal, name: e.target.value })}
                  placeholder="e.g., Retirement Fund"
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-primary-500"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-2">Target Value</label>
                <input
                  type="number"
                  value={newGoal.targetValue}
                  onChange={(e) => setNewGoal({ ...newGoal, targetValue: e.target.value })}
                  placeholder="100000"
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-primary-500"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-2">Target Date</label>
                <input
                  type="date"
                  value={newGoal.targetDate}
                  onChange={(e) => setNewGoal({ ...newGoal, targetDate: e.target.value })}
                  min={format(new Date(), 'yyyy-MM-dd')}
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-primary-500"
                />
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleAddGoal}
                  className="flex-1 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition-all"
                >
                  Add Goal
                </button>
                <button
                  onClick={() => {
                    setShowAddModal(false);
                    setNewGoal({ name: '', targetValue: '', targetDate: '' });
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

export default PortfolioGoals;

