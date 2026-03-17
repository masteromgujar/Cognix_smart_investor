import React, { createContext, useContext, useState, useEffect } from 'react';
import { Dividend } from '../types';

interface DividendsContextType {
  dividends: Dividend[];
  addDividend: (dividend: Omit<Dividend, 'id'>) => void;
  removeDividend: (id: string) => void;
  updateDividend: (id: string, dividend: Partial<Dividend>) => void;
  getUpcomingDividends: () => Dividend[];
  getDividendsBySymbol: (symbol: string) => Dividend[];
}

const DividendsContext = createContext<DividendsContextType | undefined>(undefined);

export const DividendsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [dividends, setDividends] = useState<Dividend[]>(() => {
    const saved = localStorage.getItem('cognix-dividends');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem('cognix-dividends', JSON.stringify(dividends));
  }, [dividends]);

  const addDividend = (dividendData: Omit<Dividend, 'id'>) => {
    const newDividend: Dividend = {
      ...dividendData,
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    };
    setDividends(prev => [...prev, newDividend]);
  };

  const removeDividend = (id: string) => {
    setDividends(prev => prev.filter(d => d.id !== id));
  };

  const updateDividend = (id: string, updates: Partial<Dividend>) => {
    setDividends(prev =>
      prev.map(d => (d.id === id ? { ...d, ...updates } : d))
    );
  };

  const getUpcomingDividends = () => {
    const today = new Date();
    return dividends
      .filter(d => {
        const exDate = new Date(d.exDate);
        return exDate >= today && d.status === 'upcoming';
      })
      .sort((a, b) => new Date(a.exDate).getTime() - new Date(b.exDate).getTime());
  };

  const getDividendsBySymbol = (symbol: string) => {
    return dividends
      .filter(d => d.symbol === symbol)
      .sort((a, b) => new Date(b.exDate).getTime() - new Date(a.exDate).getTime());
  };

  return (
    <DividendsContext.Provider
      value={{
        dividends,
        addDividend,
        removeDividend,
        updateDividend,
        getUpcomingDividends,
        getDividendsBySymbol,
      }}
    >
      {children}
    </DividendsContext.Provider>
  );
};

export const useDividends = () => {
  const context = useContext(DividendsContext);
  if (!context) {
    throw new Error('useDividends must be used within DividendsProvider');
  }
  return context;
};

