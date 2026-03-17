import React, { createContext, useContext, useState, useEffect } from 'react';
import { WatchlistStock } from '../types';

interface WatchlistContextType {
  watchlist: WatchlistStock[];
  addToWatchlist: (stock: WatchlistStock) => void;
  removeFromWatchlist: (symbol: string) => void;
  isInWatchlist: (symbol: string) => boolean;
}

const WatchlistContext = createContext<WatchlistContextType | undefined>(undefined);

export const WatchlistProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [watchlist, setWatchlist] = useState<WatchlistStock[]>(() => {
    const saved = localStorage.getItem('cognix-watchlist');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem('cognix-watchlist', JSON.stringify(watchlist));
  }, [watchlist]);

  const addToWatchlist = (stock: WatchlistStock) => {
    setWatchlist(prev => {
      if (prev.find(s => s.symbol === stock.symbol)) {
        return prev; // Already in watchlist
      }
      return [...prev, { ...stock, addedDate: new Date().toISOString() }];
    });
  };

  const removeFromWatchlist = (symbol: string) => {
    setWatchlist(prev => prev.filter(s => s.symbol !== symbol));
  };

  const isInWatchlist = (symbol: string) => {
    return watchlist.some(s => s.symbol === symbol);
  };

  return (
    <WatchlistContext.Provider value={{ watchlist, addToWatchlist, removeFromWatchlist, isInWatchlist }}>
      {children}
    </WatchlistContext.Provider>
  );
};

export const useWatchlist = () => {
  const context = useContext(WatchlistContext);
  if (!context) {
    throw new Error('useWatchlist must be used within WatchlistProvider');
  }
  return context;
};

