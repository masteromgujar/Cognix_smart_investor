import React, { createContext, useContext, useState, useEffect } from 'react';

export type Currency = 'USD' | 'INR' | 'EUR' | 'GBP' | 'JPY' | 'CAD' | 'AUD' | 'CHF' | 'CNY' | 'SGD' | 'HKD' | 'NZD';

export const CURRENCIES: { code: Currency; name: string; symbol: string }[] = [
  { code: 'USD', name: 'US Dollar', symbol: '$' },
  { code: 'INR', name: 'Indian Rupee', symbol: '₹' },
  { code: 'EUR', name: 'Euro', symbol: '€' },
  { code: 'GBP', name: 'British Pound', symbol: '£' },
  { code: 'JPY', name: 'Japanese Yen', symbol: '¥' },
  { code: 'CAD', name: 'Canadian Dollar', symbol: 'C$' },
  { code: 'AUD', name: 'Australian Dollar', symbol: 'A$' },
  { code: 'CHF', name: 'Swiss Franc', symbol: 'CHF' },
  { code: 'CNY', name: 'Chinese Yuan', symbol: '¥' },
  { code: 'SGD', name: 'Singapore Dollar', symbol: 'S$' },
  { code: 'HKD', name: 'Hong Kong Dollar', symbol: 'HK$' },
  { code: 'NZD', name: 'New Zealand Dollar', symbol: 'NZ$' },
];

interface CurrencyContextType {
  currency: Currency;
  setCurrency: (currency: Currency) => void;
  convertPrice: (usdPrice: number) => number;
  formatCurrency: (price: number) => string;
  exchangeRate: number;
  loading: boolean;
  availableCurrencies: typeof CURRENCIES;
}

const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined);

export const CurrencyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currency, setCurrencyState] = useState<Currency>(() => {
    const saved = localStorage.getItem('cognix-currency') as Currency;
    // Validate saved currency is in our list
    if (saved && CURRENCIES.find(c => c.code === saved)) {
      return saved;
    }
    return 'USD';
  });
  
  const [exchangeRate, setExchangeRate] = useState<number>(1);
  const [exchangeRates, setExchangeRates] = useState<{ [key: string]: number }>({});
  const [loading, setLoading] = useState(false);

  // Default fallback rates (approximate)
  const defaultRates: { [key: string]: number } = {
    USD: 1,
    INR: 83.0,
    EUR: 0.92,
    GBP: 0.79,
    JPY: 149.0,
    CAD: 1.35,
    AUD: 1.52,
    CHF: 0.88,
    CNY: 7.24,
    SGD: 1.34,
    HKD: 7.82,
    NZD: 1.64,
  };

  // Fetch exchange rates from a free API
  useEffect(() => {
    const fetchExchangeRates = async () => {
      if (currency === 'USD') {
        setExchangeRate(1);
        return;
      }

      setLoading(true);
      try {
        // Using exchangerate-api.com (free, no API key required)
        const response = await fetch('https://api.exchangerate-api.com/v4/latest/USD');
        const data = await response.json();
        if (data.rates) {
          const rates = data.rates;
          setExchangeRates(rates);
          // Set current currency rate
          if (rates[currency]) {
            setExchangeRate(rates[currency]);
          } else {
            setExchangeRate(defaultRates[currency] || 1);
          }
          // Cache all rates
          localStorage.setItem('cognix-exchange-rates', JSON.stringify(rates));
          localStorage.setItem('cognix-exchange-rates-date', new Date().toISOString());
        }
      } catch (error) {
        console.error('Error fetching exchange rates:', error);
        // Try to use cached rates if available
        const cachedRatesStr = localStorage.getItem('cognix-exchange-rates');
        const cachedDate = localStorage.getItem('cognix-exchange-rates-date');
        if (cachedRatesStr && cachedDate) {
          const daysSinceUpdate = (new Date().getTime() - new Date(cachedDate).getTime()) / (1000 * 60 * 60 * 24);
          // Use cached rates if less than 24 hours old
          if (daysSinceUpdate < 1) {
            const cachedRates = JSON.parse(cachedRatesStr);
            setExchangeRates(cachedRates);
            if (cachedRates[currency]) {
              setExchangeRate(cachedRates[currency]);
            } else {
              setExchangeRate(defaultRates[currency] || 1);
            }
          } else {
            // Use default rate if cache expired
            setExchangeRate(defaultRates[currency] || 1);
          }
        } else {
          // Use default rate if no cache
          setExchangeRate(defaultRates[currency] || 1);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchExchangeRates();
    // Refresh exchange rates every hour
    const interval = setInterval(fetchExchangeRates, 60 * 60 * 1000);
    return () => clearInterval(interval);
  }, [currency]);

  const setCurrency = (newCurrency: Currency) => {
    setCurrencyState(newCurrency);
    localStorage.setItem('cognix-currency', newCurrency);
  };

  const convertPrice = (usdPrice: number): number => {
    if (currency === 'USD') return usdPrice;
    return usdPrice * exchangeRate;
  };

  const formatCurrency = (price: number): string => {
    const convertedPrice = convertPrice(price);
    const currencyInfo = CURRENCIES.find(c => c.code === currency) || CURRENCIES[0];
    
    // Special formatting for different currencies
    if (currency === 'JPY' || currency === 'CNY') {
      // No decimal places for JPY and CNY
      return `${currencyInfo.symbol}${convertedPrice.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
    } else if (currency === 'INR') {
      // Indian number formatting
      return `${currencyInfo.symbol}${convertedPrice.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    } else {
      // Standard formatting for others
      return `${currencyInfo.symbol}${convertedPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    }
  };

  return (
    <CurrencyContext.Provider
      value={{
        currency,
        setCurrency,
        convertPrice,
        formatCurrency,
        exchangeRate,
        loading,
        availableCurrencies: CURRENCIES,
      }}
    >
      {children}
    </CurrencyContext.Provider>
  );
};

export const useCurrency = () => {
  const context = useContext(CurrencyContext);
  if (!context) {
    throw new Error('useCurrency must be used within CurrencyProvider');
  }
  return context;
};

