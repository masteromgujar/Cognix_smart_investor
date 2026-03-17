import React, { createContext, useContext, useState, useEffect } from 'react';

export interface StockNote {
  id: string;
  symbol: string;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  tags?: string[];
}

interface NotesContextType {
  notes: StockNote[];
  getNotesForSymbol: (symbol: string) => StockNote[];
  addNote: (symbol: string, title: string, content: string, tags?: string[]) => void;
  updateNote: (id: string, title: string, content: string, tags?: string[]) => void;
  deleteNote: (id: string) => void;
  searchNotes: (query: string) => StockNote[];
}

const NotesContext = createContext<NotesContextType | undefined>(undefined);

export const NotesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [notes, setNotes] = useState<StockNote[]>(() => {
    const saved = localStorage.getItem('cognix-notes');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem('cognix-notes', JSON.stringify(notes));
  }, [notes]);

  const getNotesForSymbol = (symbol: string): StockNote[] => {
    return notes.filter(note => note.symbol.toUpperCase() === symbol.toUpperCase());
  };

  const addNote = (symbol: string, title: string, content: string, tags?: string[]) => {
    const newNote: StockNote = {
      id: `note-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      symbol: symbol.toUpperCase(),
      title,
      content,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      tags: tags || [],
    };
    setNotes(prev => [...prev, newNote]);
  };

  const updateNote = (id: string, title: string, content: string, tags?: string[]) => {
    setNotes(prev =>
      prev.map(note =>
        note.id === id
          ? { ...note, title, content, tags: tags || [], updatedAt: new Date().toISOString() }
          : note
      )
    );
  };

  const deleteNote = (id: string) => {
    setNotes(prev => prev.filter(note => note.id !== id));
  };

  const searchNotes = (query: string): StockNote[] => {
    if (!query.trim()) return notes;
    const lowerQuery = query.toLowerCase();
    return notes.filter(
      note =>
        note.title.toLowerCase().includes(lowerQuery) ||
        note.content.toLowerCase().includes(lowerQuery) ||
        note.symbol.toLowerCase().includes(lowerQuery) ||
        note.tags?.some(tag => tag.toLowerCase().includes(lowerQuery))
    );
  };

  return (
    <NotesContext.Provider
      value={{
        notes,
        getNotesForSymbol,
        addNote,
        updateNote,
        deleteNote,
        searchNotes,
      }}
    >
      {children}
    </NotesContext.Provider>
  );
};

export const useNotes = () => {
  const context = useContext(NotesContext);
  if (!context) {
    throw new Error('useNotes must be used within NotesProvider');
  }
  return context;
};

