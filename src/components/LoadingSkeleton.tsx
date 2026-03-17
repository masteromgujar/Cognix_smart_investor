
export const CardSkeleton = () => (
  <div className="glass p-6 rounded-lg animate-fade-in">
    <div className="skeleton h-6 w-1/3 rounded mb-4"></div>
    <div className="skeleton h-4 w-full rounded mb-2"></div>
    <div className="skeleton h-4 w-2/3 rounded"></div>
  </div>
);

export const TableSkeleton = ({ rows = 5 }: { rows?: number }) => (
  <div className="glass rounded-lg overflow-hidden animate-fade-in">
    <div className="p-4 border-b border-white/10">
      <div className="skeleton h-6 w-1/4 rounded"></div>
    </div>
    <div className="p-4 space-y-3">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex gap-4">
          <div className="skeleton h-4 w-1/6 rounded"></div>
          <div className="skeleton h-4 w-1/4 rounded"></div>
          <div className="skeleton h-4 w-1/5 rounded"></div>
          <div className="skeleton h-4 w-1/5 rounded"></div>
        </div>
      ))}
    </div>
  </div>
);

export const ChartSkeleton = () => (
  <div className="glass p-6 rounded-lg animate-fade-in">
    <div className="skeleton h-6 w-1/3 rounded mb-6"></div>
    <div className="skeleton h-64 w-full rounded"></div>
  </div>
);

export const MetricCardSkeleton = () => (
  <div className="glass p-6 rounded-lg card-hover animate-scale-in">
    <div className="skeleton h-4 w-1/2 rounded mb-3"></div>
    <div className="skeleton h-8 w-1/3 rounded mb-2"></div>
    <div className="skeleton h-3 w-2/3 rounded"></div>
  </div>
);

export const ButtonSkeleton = () => (
  <div className="skeleton h-10 w-24 rounded-lg"></div>
);

export const StockCardSkeleton = () => (
  <div className="glass p-4 rounded-lg card-hover animate-fade-in">
    <div className="flex items-center justify-between mb-3">
      <div className="skeleton h-5 w-20 rounded"></div>
      <div className="skeleton h-4 w-16 rounded"></div>
    </div>
    <div className="skeleton h-6 w-1/2 rounded mb-2"></div>
    <div className="skeleton h-4 w-full rounded"></div>
  </div>
);

