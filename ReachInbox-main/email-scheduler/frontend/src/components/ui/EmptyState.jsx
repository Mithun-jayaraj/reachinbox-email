import { CircleSlash, RefreshCw } from 'lucide-react';

export function EmptyState({ title, description, action, icon: Icon }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-8 text-center">
      <div className="w-14 h-14 rounded-2xl bg-surface-200 border border-white/7 flex items-center justify-center mb-4">
        {Icon ? (
          <Icon size={22} className="text-zinc-600" />
        ) : (
          <CircleSlash size={22} className="text-zinc-600" />
        )}
      </div>
      <p className="text-sm font-semibold text-zinc-300 mb-1">{title}</p>
      {description && (
        <p className="text-xs text-zinc-600 max-w-xs leading-relaxed">{description}</p>
      )}
      {action && (
        <div className="mt-5">
          {action}
        </div>
      )}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-8 text-center">
      <div className="w-14 h-14 rounded-2xl bg-red-500/8 border border-red-500/15 flex items-center justify-center mb-4">
        <span className="text-red-400 text-xl">!</span>
      </div>
      <p className="text-sm font-semibold text-zinc-300 mb-1">Something went wrong</p>
      <p className="text-xs text-zinc-600 max-w-xs mb-5">
        {message || 'An unexpected error occurred. Please try again.'}
      </p>
      {onRetry && (
        <button onClick={onRetry} className="btn-secondary text-xs flex items-center gap-2">
          <RefreshCw size={12} />
          Try Again
        </button>
      )}
    </div>
  );
}
