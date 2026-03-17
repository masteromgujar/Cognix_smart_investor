import React, { createContext, useContext, useState, useEffect } from 'react';
import { PriceAlert } from '../types';

interface AlertsContextType {
  alerts: PriceAlert[];
  addAlert: (alert: Omit<PriceAlert, 'createdAt' | 'isActive' | 'triggeredAt'>) => void;
  removeAlert: (symbol: string) => void;
  checkAlerts: (getStockQuote: (symbol: string) => Promise<any>) => Promise<void>;
}

const AlertsContext = createContext<AlertsContextType | undefined>(undefined);

export const AlertsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [alerts, setAlerts] = useState<PriceAlert[]>(() => {
    const saved = localStorage.getItem('cognix-alerts');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem('cognix-alerts', JSON.stringify(alerts));
  }, [alerts]);

  const addAlert = (alertData: Omit<PriceAlert, 'createdAt' | 'isActive' | 'triggeredAt'>) => {
    const newAlert: PriceAlert = {
      ...alertData,
      createdAt: new Date().toISOString(),
      isActive: true,
    };
    setAlerts(prev => [...prev, newAlert]);
  };

  const removeAlert = (symbol: string) => {
    setAlerts(prev => prev.filter(a => a.symbol !== symbol));
  };

  const checkAlerts = async (getStockQuote: (symbol: string) => Promise<any>) => {
    const activeAlerts = alerts.filter(a => a.isActive);
    if (activeAlerts.length === 0) return;

    for (const alert of activeAlerts) {
      try {
        const quote = await getStockQuote(alert.symbol);
        if (quote && quote.price) {
          const shouldTrigger = alert.condition === 'above' 
            ? quote.price >= alert.targetPrice 
            : quote.price <= alert.targetPrice;

          if (shouldTrigger) {
            setAlerts(prev =>
              prev.map(a =>
                a.symbol === alert.symbol
                  ? { ...a, isActive: false, triggeredAt: new Date().toISOString() }
                  : a
              )
            );
            // Show browser notification if permission granted
            if ('Notification' in window && Notification.permission === 'granted') {
              new Notification(`Price Alert: ${alert.symbol}`, {
                body: `${alert.symbol} is now ${alert.condition === 'above' ? 'above' : 'below'} $${alert.targetPrice.toFixed(2)}`,
                icon: '/favicon.ico',
              });
            }
          }
        }
      } catch (error) {
        console.error(`Error checking alert for ${alert.symbol}:`, error);
      }
    }
  };

  return (
    <AlertsContext.Provider value={{ alerts, addAlert, removeAlert, checkAlerts }}>
      {children}
    </AlertsContext.Provider>
  );
};

export const useAlerts = () => {
  const context = useContext(AlertsContext);
  if (!context) {
    throw new Error('useAlerts must be used within AlertsProvider');
  }
  return context;
};

