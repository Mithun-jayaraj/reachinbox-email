import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { motion } from 'framer-motion';

export function MetricCard({ icon: Icon, label, value, color = 'violet', trend, trendLabel, loading, index = 0 }) {
  const colorMap = {
    violet: { icon: 'text-brand-400', bg: 'bg-brand-500/10', border: 'border-brand-500/15', glow: 'shadow-glow-violet' },
    blue:   { icon: 'text-blue-400',  bg: 'bg-blue-500/10',  border: 'border-blue-500/15',  glow: 'shadow-glow-blue' },
    green:  { icon: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/15', glow: 'shadow-glow-emerald' },
    amber:  { icon: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/15', glow: '' },
    red:    { icon: 'text-red-400',   bg: 'bg-red-500/10',   border: 'border-red-500/15',   glow: '' },
    gray:   { icon: 'text-zinc-400',  bg: 'bg-zinc-500/10',  border: 'border-zinc-500/15',  glow: '' },
  };
  const c = colorMap[color] || colorMap.violet;

  if (loading) {
    return (
      <div className="card p-5 space-y-4">
        <div className="flex items-start justify-between">
          <div className="skeleton w-9 h-9 rounded-xl" />
          <div className="skeleton w-12 h-3 rounded" />
        </div>
        <div className="skeleton w-20 h-7 rounded" />
        <div className="skeleton w-28 h-3 rounded" />
      </div>
    );
  }

  return (
    <motion.div
      className="card p-5 group hover:border-white/10 transition-all duration-200 cursor-default"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.05 }}
    >
      <div className="flex items-start justify-between mb-3">
        <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${c.bg} border ${c.border}`}>
          <Icon size={16} className={c.icon} />
        </div>
        {trend !== undefined && (
          <div className={`flex items-center gap-1 text-2xs font-medium ${
            trend > 0 ? 'text-emerald-400' : trend < 0 ? 'text-red-400' : 'text-zinc-500'
          }`}>
            {trend > 0 ? <TrendingUp size={11} /> : trend < 0 ? <TrendingDown size={11} /> : <Minus size={11} />}
            {trendLabel || (trend > 0 ? `+${trend}%` : `${trend}%`)}
          </div>
        )}
      </div>
      <div className="metric-number mb-1">
        {typeof value === 'number' ? value.toLocaleString() : (value ?? '—')}
      </div>
      <p className="text-xs text-zinc-500 font-medium">{label}</p>
    </motion.div>
  );
}
