import { useState, useEffect } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { useDividends } from '../context/DividendsContext';
import { Calendar, TrendingUp, DollarSign, Scissors, AlertCircle } from 'lucide-react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, addMonths, subMonths } from 'date-fns';

interface CalendarEvent {
  id: string;
  type: 'earnings' | 'dividend' | 'split' | 'ipo';
  symbol: string;
  name: string;
  date: string;
  description: string;
  status: 'upcoming' | 'today' | 'past';
}

const MarketCalendar = () => {
  const { portfolio } = usePortfolio();
  const { dividends } = useDividends();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [filter, setFilter] = useState<'all' | 'earnings' | 'dividend' | 'split'>('all');

  useEffect(() => {
    const loadEvents = () => {
      const allEvents: CalendarEvent[] = [];
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      // Earnings events (mock - in production, fetch from API)
      portfolio.forEach((stock, index) => {
        const daysOffset = index % 3 === 0 ? index * 7 : -(index * 10);
        const earningsDate = new Date();
        earningsDate.setDate(earningsDate.getDate() + daysOffset);
        earningsDate.setHours(0, 0, 0, 0);

        let status: 'upcoming' | 'today' | 'past' = 'upcoming';
        if (isSameDay(earningsDate, today)) {
          status = 'today';
        } else if (earningsDate < today) {
          status = 'past';
        }

        allEvents.push({
          id: `earnings-${stock.symbol}-${earningsDate.toISOString()}`,
          type: 'earnings',
          symbol: stock.symbol,
          name: stock.name,
          date: earningsDate.toISOString(),
          description: `Earnings report for ${stock.symbol}`,
          status,
        });
      });

      // Dividend events
      dividends.forEach((dividend) => {
        const divDate = new Date(dividend.paymentDate);
        divDate.setHours(0, 0, 0, 0);

        let status: 'upcoming' | 'today' | 'past' = 'upcoming';
        if (isSameDay(divDate, today)) {
          status = 'today';
        } else if (divDate < today) {
          status = 'past';
        }

        allEvents.push({
          id: `dividend-${dividend.symbol}-${divDate.toISOString()}`,
          type: 'dividend',
          symbol: dividend.symbol,
          name: portfolio.find(s => s.symbol === dividend.symbol)?.name || dividend.symbol,
          date: divDate.toISOString(),
          description: `Dividend payment: ${dividend.amount.toFixed(2)} per share`,
          status,
        });
      });

      // Stock splits (mock - in production, fetch from API)
      portfolio.forEach((stock, index) => {
        if (index % 4 === 0) {
          const splitDate = new Date();
          splitDate.setDate(splitDate.getDate() + (index * 15));
          splitDate.setHours(0, 0, 0, 0);

          let status: 'upcoming' | 'today' | 'past' = 'upcoming';
          if (isSameDay(splitDate, today)) {
            status = 'today';
          } else if (splitDate < today) {
            status = 'past';
          }

          allEvents.push({
            id: `split-${stock.symbol}-${splitDate.toISOString()}`,
            type: 'split',
            symbol: stock.symbol,
            name: stock.name,
            date: splitDate.toISOString(),
            description: `Stock split for ${stock.symbol}`,
            status,
          });
        }
      });

      // Sort by date
      allEvents.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
      setEvents(allEvents);
    };

    loadEvents();
  }, [portfolio, dividends]);

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });

  // Get events for a specific date
  const getEventsForDate = (date: Date) => {
    return events.filter(event => {
      const eventDate = new Date(event.date);
      return isSameDay(eventDate, date) && (filter === 'all' || event.type === filter);
    });
  };

  const getEventIcon = (type: string) => {
    switch (type) {
      case 'earnings':
        return <TrendingUp className="w-4 h-4" />;
      case 'dividend':
        return <DollarSign className="w-4 h-4" />;
      case 'split':
        return <Scissors className="w-4 h-4" />;
      default:
        return <AlertCircle className="w-4 h-4" />;
    }
  };

  const getEventColor = (type: string) => {
    switch (type) {
      case 'earnings':
        return 'bg-blue-500/20 text-blue-300 border-blue-500/30';
      case 'dividend':
        return 'bg-green-500/20 text-green-300 border-green-500/30';
      case 'split':
        return 'bg-purple-500/20 text-purple-300 border-purple-500/30';
      default:
        return 'bg-gray-500/20 text-gray-300 border-gray-500/30';
    }
  };

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-primary-400 to-primary-600 bg-clip-text text-transparent">
          Market Calendar
        </h1>
        <p className="text-gray-400">View all market events: earnings, dividends, splits, and more</p>
      </div>

      {/* Filters */}
      <div className="glass p-6 mb-6 rounded-lg">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold">Calendar</h2>
          <div className="flex gap-2">
            <button
              onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
              className="px-4 py-2 bg-white/5 hover:bg-white/10 text-white rounded-lg transition-all"
            >
              ← Previous
            </button>
            <button
              onClick={() => setCurrentMonth(new Date())}
              className="px-4 py-2 bg-white/5 hover:bg-white/10 text-white rounded-lg transition-all"
            >
              Today
            </button>
            <button
              onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
              className="px-4 py-2 bg-white/5 hover:bg-white/10 text-white rounded-lg transition-all"
            >
              Next →
            </button>
          </div>
        </div>
        <div className="flex gap-2 mb-4">
          {(['all', 'earnings', 'dividend', 'split'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-lg transition-all capitalize ${
                filter === f
                  ? 'bg-primary-500/20 text-primary-300 border border-primary-500/30'
                  : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10'
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        {/* Calendar Grid */}
        <div className="grid grid-cols-7 gap-2">
          {/* Day headers */}
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
            <div key={day} className="text-center text-gray-400 font-semibold py-2">
              {day}
            </div>
          ))}

          {/* Empty cells for days before month start */}
          {Array.from({ length: monthStart.getDay() }).map((_, i) => (
            <div key={`empty-${i}`} className="aspect-square" />
          ))}

          {/* Days in month */}
          {daysInMonth.map((day) => {
            const dayEvents = getEventsForDate(day);
            const isToday = isSameDay(day, today);
            const isSelected = selectedDate && isSameDay(day, selectedDate);

            return (
              <div
                key={day.toISOString()}
                onClick={() => setSelectedDate(day)}
                className={`aspect-square p-1 border rounded-lg cursor-pointer transition-all ${
                  isToday
                    ? 'border-primary-500 bg-primary-500/10'
                    : isSelected
                    ? 'border-primary-300 bg-primary-500/5'
                    : 'border-white/10 hover:border-white/20 hover:bg-white/5'
                }`}
              >
                <div className={`text-sm font-semibold mb-1 ${isToday ? 'text-primary-300' : 'text-white'}`}>
                  {format(day, 'd')}
                </div>
                <div className="space-y-1">
                  {dayEvents.slice(0, 2).map((event) => (
                    <div
                      key={event.id}
                      className={`text-xs px-1 py-0.5 rounded border ${getEventColor(event.type)} truncate`}
                      title={event.description}
                    >
                      {event.symbol}
                    </div>
                  ))}
                  {dayEvents.length > 2 && (
                    <div className="text-xs text-gray-400">+{dayEvents.length - 2}</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected Date Events */}
      {selectedDate && (
        <div className="glass p-6 rounded-lg mb-6">
          <h2 className="text-xl font-bold mb-4">
            Events on {format(selectedDate, 'MMMM dd, yyyy')}
          </h2>
          <div className="space-y-3">
            {getEventsForDate(selectedDate).length === 0 ? (
              <p className="text-gray-400">No events on this date</p>
            ) : (
              getEventsForDate(selectedDate).map((event) => (
                <div
                  key={event.id}
                  className={`p-4 rounded-lg border ${getEventColor(event.type)}`}
                >
                  <div className="flex items-start gap-3">
                    <div className="mt-1">{getEventIcon(event.type)}</div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-semibold text-white">{event.symbol}</span>
                        <span className="text-xs px-2 py-1 bg-white/10 rounded capitalize">
                          {event.type}
                        </span>
                        {event.status === 'today' && (
                          <span className="text-xs px-2 py-1 bg-yellow-500/20 text-yellow-300 rounded">
                            Today
                          </span>
                        )}
                      </div>
                      <div className="text-sm text-gray-300">{event.name}</div>
                      <div className="text-sm text-gray-400 mt-1">{event.description}</div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Upcoming Events List */}
      <div className="glass p-6 rounded-lg">
        <h2 className="text-xl font-bold mb-4">Upcoming Events</h2>
        <div className="space-y-3">
          {events
            .filter(e => e.status === 'upcoming' && (filter === 'all' || e.type === filter))
            .slice(0, 10)
            .map((event) => (
              <div
                key={event.id}
                className={`p-4 rounded-lg border ${getEventColor(event.type)}`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {getEventIcon(event.type)}
                    <div>
                      <div className="font-semibold text-white">{event.symbol}</div>
                      <div className="text-sm text-gray-300">{event.description}</div>
                    </div>
                  </div>
                  <div className="text-sm text-gray-400">
                    {format(new Date(event.date), 'MMM dd, yyyy')}
                  </div>
                </div>
              </div>
            ))}
          {events.filter(e => e.status === 'upcoming' && (filter === 'all' || e.type === filter)).length === 0 && (
            <p className="text-gray-400 text-center py-4">No upcoming events</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default MarketCalendar;

