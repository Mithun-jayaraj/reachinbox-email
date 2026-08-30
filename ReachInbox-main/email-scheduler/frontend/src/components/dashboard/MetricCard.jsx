import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { motion } from 'framer-motion';

const COLOR_CONFIG = {
  violet: { rgb: '167,139,250', icon: '#a78bfa', bg: 'rgba(167,139,250,0.08)', border: 'rgba(167,139,250,0.2)' },
  blue:   { rgb: '99,179,237',  icon: '#63b3ed', bg: 'rgba(99,179,237,0.08)',   border: 'rgba(99,179,237,0.2)' },
  green:  { rgb: '52,211,153',  icon: '#34d399', bg: 'rgba(52,211,153,0.08)',   border: 'rgba(52,211,153,0.2)' },
  amber:  { rgb: '251,191,36',  icon: '#fbbf24', bg: 'rgba(251,191,36,0.08)',   border: 'rgba(251,191,36,0.2)' },
  red:    { rgb: '248,113,113', icon: '#f87171', bg: 'rgba(248,113,113,0.08)',  border: 'rgba(248,113,113,0.2)' },
  gray:   { rgb: '100,116,139', icon: '#64748b', bg: 'rgba(100,116,139,0.08)', border: 'rgba(100,116,139,0.2)' },
  cyan:   { rgb: '34,211,238',  icon: '#22d3ee', bg: 'rgba(34,211,238,0.08)',  border: 'rgba(34,211,238,0.2)' },
};

export function MetricCard({ icon: Icon, label, value, color = 'violet', trend, trendLabel, loading, index = 0 }) {
  const c = COLOR_CONFIG[color] || COLOR_CONFIG.violet;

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
      className="relative overflow-hidden rounded-2xl p-5 group cursor-default"
      style={{
        background: 'rgba(255,255,255,0.03)',
        border: '1px solid rgba(255,255,255,0.07)',
        transition: 'all 0.25s ease',
      }}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: index * 0.06 }}
      whileHover={{ y: -2 }}
      onMouseEnter={(e) => {
        e.currentTarget.style.borderColor = c.border;
        e.currentTarget.style.background = c.bg;
        e.currentTarget.style.boxShadow = `0 0 24px rgba(${c.rgb},0.1)`;
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.borderColor = 'rgba(255,255,255,0.07)';
        e.currentTarget.style.background = 'rgba(255,255,255,0.03)';
        e.currentTarget.style.boxShadow = 'none';
      }}
    >
      {/* Top border glow on hover */}
      <div className="absolute top-0 left-0 right-0 h-px opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        style={{ background: `linear-gradient(90deg, transparent, rgba(${c.rgb},0.6), transparent)` }} />

      <div className="flex items-start justify-between mb-4">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center"
          style={{ background: c.bg, border: `1px solid ${c.border}`, boxShadow: `0 0 12px rgba(${c.rgb},0.1)` }}>
          <Icon size={17} style={{ color: c.icon }} />
        </div>
        {trend !== undefined && (
          <div className={`flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${
            trend > 0 ? 'text-emerald-400' : trend < 0 ? 'text-red-400' : 'text-slate-500'
          }`}
            style={{ background: trend > 0 ? 'rgba(52,211,153,0.08)' : trend < 0 ? 'rgba(248,113,113,0.08)' : 'rgba(255,255,255,0.04)' }}>
            {trend > 0 ? <TrendingUp size={10} /> : trend < 0 ? <TrendingDown size={10} /> : <Minus size={10} />}
            {trendLabel || (trend > 0 ? `+${trend}%` : `${trend}%`)}
          </div>
        )}
        {trendLabel && trend === undefined && (
          <div className="text-xs font-semibold px-2 py-0.5 rounded-full"
            style={{ color: c.icon, background: c.bg, border: `1px solid ${c.border}` }}>
            {trendLabel}
          </div>
        )}
      </div>

      <div className="text-2xl font-bold mb-1 tracking-tight" style={{ color: '#f1f5f9' }}>
        {typeof value === 'number' ? value.toLocaleString() : (value ?? '—')}
      </div>
      <p className="text-xs font-medium" style={{ color: '#475569' }}>{label}</p>
    </motion.div>
  );
}
