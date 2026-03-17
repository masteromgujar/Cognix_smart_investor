import { useState } from 'react';
import { useNotes } from '../context/NotesContext';
import { usePortfolio } from '../context/PortfolioContext';
import { FileText, Plus, Search, Edit2, Trash2, Tag, Calendar, X } from 'lucide-react';
import { format } from 'date-fns';

const StockNotes = () => {
  const { notes, getNotesForSymbol, addNote, updateNote, deleteNote, searchNotes } = useNotes();
  const { portfolio } = usePortfolio();
  const [selectedSymbol, setSelectedSymbol] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingNote, setEditingNote] = useState<string | null>(null);
  const [formData, setFormData] = useState({ title: '', content: '', tags: '' });

  const portfolioSymbols = Array.from(new Set(portfolio.map(s => s.symbol))).sort();
  const allSymbols = Array.from(new Set([...portfolioSymbols, ...notes.map(n => n.symbol)])).sort();

  const displayedNotes = searchQuery
    ? searchNotes(searchQuery)
    : selectedSymbol
    ? getNotesForSymbol(selectedSymbol)
    : notes;

  const handleAddNote = () => {
    if (!selectedSymbol || !formData.title.trim() || !formData.content.trim()) {
      alert('Please fill in all required fields');
      return;
    }

    const tags = formData.tags
      .split(',')
      .map(t => t.trim())
      .filter(t => t.length > 0);

    if (editingNote) {
      updateNote(editingNote, formData.title, formData.content, tags);
    } else {
      addNote(selectedSymbol, formData.title, formData.content, tags);
    }

    setShowAddModal(false);
    setEditingNote(null);
    setFormData({ title: '', content: '', tags: '' });
  };

  const handleEdit = (noteId: string) => {
    const note = notes.find(n => n.id === noteId);
    if (note) {
      setEditingNote(noteId);
      setSelectedSymbol(note.symbol);
      setFormData({
        title: note.title,
        content: note.content,
        tags: note.tags?.join(', ') || '',
      });
      setShowAddModal(true);
    }
  };

  const handleDelete = (noteId: string) => {
    if (window.confirm('Are you sure you want to delete this note?')) {
      deleteNote(noteId);
    }
  };

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-primary-400 to-primary-600 bg-clip-text text-transparent">
            Stock Notes & Journal
          </h1>
          <p className="text-gray-400">Track your research, thoughts, and investment decisions</p>
        </div>
        <button
          onClick={() => {
            setEditingNote(null);
            setFormData({ title: '', content: '', tags: '' });
            setShowAddModal(true);
          }}
          className="flex items-center gap-2 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition-all"
        >
          <Plus className="w-5 h-5" />
          Add Note
        </button>
      </div>

      {/* Filters */}
      <div className="glass p-4 mb-6 rounded-lg">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm text-gray-400 mb-2">Filter by Stock</label>
            <select
              value={selectedSymbol}
              onChange={(e) => {
                setSelectedSymbol(e.target.value);
                setSearchQuery('');
              }}
              className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-primary-500"
            >
              <option value="">All Stocks</option>
              {allSymbols.map(symbol => (
                <option key={symbol} value={symbol}>
                  {symbol}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-2">Search Notes</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSelectedSymbol('');
                }}
                placeholder="Search by title, content, or tags..."
                className="w-full pl-10 pr-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-primary-500"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Notes List */}
      {displayedNotes.length === 0 ? (
        <div className="glass p-12 text-center rounded-lg">
          <FileText className="w-16 h-16 text-gray-500 mx-auto mb-4" />
          <p className="text-gray-400 text-lg">
            {searchQuery || selectedSymbol
              ? 'No notes found matching your criteria'
              : 'No notes yet. Start by adding your first note!'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {displayedNotes.map(note => (
            <div key={note.id} className="glass p-6 rounded-lg card-hover">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-bold text-primary-400">{note.symbol}</span>
                    <span className="text-xs text-gray-400">
                      {format(new Date(note.updatedAt), 'MMM dd, yyyy')}
                    </span>
                  </div>
                  <h3 className="text-lg font-semibold text-white mb-2">{note.title}</h3>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleEdit(note.id)}
                    className="p-2 text-primary-400 hover:text-primary-300 hover:bg-primary-500/20 rounded-lg transition-all"
                    title="Edit note"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(note.id)}
                    className="p-2 text-red-400 hover:text-red-300 hover:bg-red-500/20 rounded-lg transition-all"
                    title="Delete note"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <p className="text-gray-300 text-sm mb-4 line-clamp-3">{note.content}</p>
              {note.tags && note.tags.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-2">
                  {note.tags.map((tag, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-1 bg-primary-500/20 text-primary-300 text-xs rounded-full flex items-center gap-1"
                    >
                      <Tag className="w-3 h-3" />
                      {tag}
                    </span>
                  ))}
                </div>
              )}
              <div className="text-xs text-gray-500 flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                Created: {format(new Date(note.createdAt), 'MMM dd, yyyy HH:mm')}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass p-6 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold text-white">
                {editingNote ? 'Edit Note' : 'Add New Note'}
              </h2>
              <button
                onClick={() => {
                  setShowAddModal(false);
                  setEditingNote(null);
                  setFormData({ title: '', content: '', tags: '' });
                }}
                className="p-2 text-gray-400 hover:text-white hover:bg-white/10 rounded-lg transition-all"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm text-gray-400 mb-2">Stock Symbol *</label>
                <select
                  value={selectedSymbol}
                  onChange={(e) => setSelectedSymbol(e.target.value)}
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-primary-500"
                  required
                >
                  <option value="">Select a stock</option>
                  {allSymbols.map(symbol => (
                    <option key={symbol} value={symbol}>
                      {symbol}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm text-gray-400 mb-2">Title *</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g., Q4 Earnings Analysis"
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-primary-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm text-gray-400 mb-2">Content *</label>
                <textarea
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  placeholder="Write your notes here..."
                  rows={8}
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-primary-500 resize-none"
                  required
                />
              </div>

              <div>
                <label className="block text-sm text-gray-400 mb-2">Tags (comma-separated)</label>
                <input
                  type="text"
                  value={formData.tags}
                  onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                  placeholder="e.g., earnings, analysis, bullish"
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-primary-500"
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  onClick={handleAddNote}
                  className="flex-1 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition-all"
                >
                  {editingNote ? 'Update Note' : 'Add Note'}
                </button>
                <button
                  onClick={() => {
                    setShowAddModal(false);
                    setEditingNote(null);
                    setFormData({ title: '', content: '', tags: '' });
                  }}
                  className="px-4 py-2 bg-white/5 hover:bg-white/10 text-white rounded-lg transition-all"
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

export default StockNotes;

