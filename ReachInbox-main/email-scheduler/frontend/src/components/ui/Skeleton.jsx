export function Skeleton({ className = '' }) {
  return <div className={`skeleton ${className}`} />;
}

export function StatCardSkeleton() {
  return (
    <div className="card p-5 space-y-3">
      <div className="flex items-start justify-between">
        <div className="skeleton w-9 h-9 rounded-xl" />
        <div className="skeleton w-16 h-3 rounded" />
      </div>
      <div className="skeleton w-20 h-7 rounded" />
      <div className="skeleton w-24 h-3 rounded" />
    </div>
  );
}

export function TableSkeleton({ rows = 6, cols = 5 }) {
  return (
    <div className="space-y-px">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex gap-6 px-5 py-3.5">
          {Array.from({ length: cols }).map((_, j) => (
            <div
              key={j}
              className="skeleton h-3 rounded flex-1"
              style={{ maxWidth: j === 0 ? '180px' : j === cols - 1 ? '80px' : '140px' }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export function CardSkeleton({ lines = 3 }) {
  return (
    <div className="card p-5 space-y-3">
      {Array.from({ length: lines }).map((_, i) => (
        <div key={i} className={`skeleton h-3 rounded ${i === 0 ? 'w-3/4' : i === lines - 1 ? 'w-1/2' : 'w-full'}`} />
      ))}
    </div>
  );
}
