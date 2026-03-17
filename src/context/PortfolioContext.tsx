import React, { createContext, useContext, useState, useEffect } from 'react';
import { PortfolioStock, Transaction } from '../types';

interface PortfolioContextType {
  portfolio: PortfolioStock[];
  addStock: (stock: PortfolioStock, addTransaction?: (transaction: Omit<Transaction, 'id'>) => void) => void;
  removeStock: (symbol: string, addTransaction?: (transaction: Omit<Transaction, 'id'>) => void) => void;
  updateStock: (symbol: string, shares: number, purchasePrice: number, purchaseDate?: string) => void;
  refreshPortfolioPrices: (getStockQuote: (symbol: string) => Promise<any>) => Promise<void>;
}

const PortfolioContext = createContext<PortfolioContextType | undefined>(undefined);

export const PortfolioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [portfolio, setPortfolio] = useState<PortfolioStock[]>(() => {
    const saved = localStorage.getItem('cognix-portfolio');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem('cognix-portfolio', JSON.stringify(portfolio));
  }, [portfolio]);

  const addStock = (stock: PortfolioStock, addTransaction?: (transaction: Omit<Transaction, 'id'>) => void) => {
    // Record transaction if callback provided
    if (addTransaction) {
      addTransaction({
        symbol: stock.symbol,
        type: 'buy',
        shares: stock.shares,
        price: stock.purchasePrice,
        date: stock.purchaseDate || new Date().toISOString(),
        totalValue: stock.shares * stock.purchasePrice,
      });
    }
    setPortfolio(prev => {
      const existing = prev.find(s => s.symbol === stock.symbol);
      if (existing) {
        // If same stock, combine shares but keep original purchase date
        const totalShares = existing.shares + stock.shares;
        const avgPurchasePrice = ((existing.shares * existing.purchasePrice) + (stock.shares * stock.purchasePrice)) / totalShares;
        const totalValue = totalShares * stock.price;
        const profitLoss = totalValue - (totalShares * avgPurchasePrice);
        const profitLossPercent = ((stock.price - avgPurchasePrice) / avgPurchasePrice) * 100;
        
        // Calculate days held from earliest purchase date
        const earliestDate = new Date(existing.purchaseDate) < new Date(stock.purchaseDate) 
          ? existing.purchaseDate 
          : stock.purchaseDate;
        const today = new Date();
        const daysHeld = Math.floor((today.getTime() - new Date(earliestDate).getTime()) / (1000 * 60 * 60 * 24));
        const yearsHeld = daysHeld / 365;
        const annualizedReturn = yearsHeld > 0 
          ? (Math.pow(1 + profitLossPercent / 100, 1 / yearsHeld) - 1) * 100 
          : profitLossPercent;
        
        return prev.map(s =>
          s.symbol === stock.symbol
            ? { 
                ...s, 
                ...stock,
                shares: totalShares,
                purchasePrice: avgPurchasePrice,
                purchaseDate: earliestDate,
                totalValue,
                profitLoss,
                profitLossPercent,
                daysHeld,
                annualizedReturn,
              }
            : s
        );
      }
      return [...prev, stock];
    });
  };

  const removeStock = (symbol: string, addTransaction?: (transaction: Omit<Transaction, 'id'>) => void) => {
    setPortfolio(prev => {
      const stockToRemove = prev.find(s => s.symbol === symbol);
      if (stockToRemove && addTransaction) {
        // Record sell transaction
        addTransaction({
          symbol: stockToRemove.symbol,
          type: 'sell',
          shares: stockToRemove.shares,
          price: stockToRemove.price,
          date: new Date().toISOString(),
          totalValue: stockToRemove.totalValue,
        });
      }
      return prev.filter(s => s.symbol !== symbol);
    });
  };

  const updateStock = (symbol: string, shares: number, purchasePrice: number, purchaseDate?: string) => {
    setPortfolio(prev =>
      prev.map(stock => {
        if (stock.symbol === symbol) {
          const totalValue = shares * stock.price;
          const profitLoss = totalValue - shares * purchasePrice;
          const profitLossPercent = ((stock.price - purchasePrice) / purchasePrice) * 100;
          
          const purchaseDateObj = purchaseDate ? new Date(purchaseDate) : new Date(stock.purchaseDate);
          const today = new Date();
          const daysHeld = Math.floor((today.getTime() - purchaseDateObj.getTime()) / (1000 * 60 * 60 * 24));
          const yearsHeld = daysHeld / 365;
          const annualizedReturn = yearsHeld > 0 
            ? (Math.pow(1 + profitLossPercent / 100, 1 / yearsHeld) - 1) * 100 
            : profitLossPercent;
          
          return {
            ...stock,
            shares,
            purchasePrice,
            purchaseDate: purchaseDate || stock.purchaseDate,
            totalValue,
            profitLoss,
            profitLossPercent,
            daysHeld,
            annualizedReturn,
          };
        }
        return stock;
      })
    );
  };

  // Function to refresh all stock prices and recalculate profit/loss
  const refreshPortfolioPrices = async (getStockQuote: (symbol: string) => Promise<any>) => {
    const updatedPortfolio = await Promise.all(
      portfolio.map(async (stock) => {
        try {
          const quote = await getStockQuote(stock.symbol);
          if (quote && quote.price > 0) {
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
            
            return {
              ...stock,
              price: quote.price,
              change: quote.change,
              changePercent: quote.changePercent,
              volume: quote.volume,
              totalValue,
              profitLoss,
              profitLossPercent,
              daysHeld,
              annualizedReturn,
            };
          }
        } catch (error) {
          console.error(`Error refreshing price for ${stock.symbol}:`, error);
        }
        return stock;
      })
    );
    
    setPortfolio(updatedPortfolio.filter(Boolean));
  };

  return (
    <PortfolioContext.Provider value={{ portfolio, addStock, removeStock, updateStock, refreshPortfolioPrices }}>
      {children}
    </PortfolioContext.Provider>
  );
};

export const usePortfolio = () => {
  const context = useContext(PortfolioContext);
  if (!context) {
    throw new Error('usePortfolio must be used within PortfolioProvider');
  }
  return context;
};

