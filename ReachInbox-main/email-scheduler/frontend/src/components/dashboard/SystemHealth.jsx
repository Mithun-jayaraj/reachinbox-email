import { useState, useEffect } from 'react';
import { healthService } from '../../services/index.js';
import { Skeleton } from '../ui/Skeleton.jsx';
import { Activity } from 'lucide-react';

const SERVICE_LABELS = {
  redis:         { label: 'Redis',         desc: 'Rate limiting & queues', color: '251,191,36' },
  postgres:      { label: 'PostgreSQL',    desc: 'Primary database',       color: '99,179,237' },
  elasticsearch: { label: 'Elasticsearch', desc: 'Full-text search',       color: '167,139,250' },
  bullmq:        { label: 'BullMQ',        desc: 'Job processing engine',  color: '34,211,238' },
};

const STATUS_CONFIG = {
  connected:    { dot: '#34d399', glow: 'rgba(52,211,153,0.6)',   text: 'Operational', color: '#34d399' },
  degraded:     { dot: '#fbbf24', glow: 'rgba(251,191,36,0.6)',   text: 'Degraded',    color: '#fbbf24' },
  disconnected: { dot: '#f87171', glow: 'rgba(248,113,113,0.6)', text: 'Offline',     color: '#f87171' },
};

function ServiceRow({ name, status }) {
  const cfg = SERVICE_LABELS[name] || { label: name, desc: '', color: '100,116,139' };
  const st  = STATUS_CONFIG[status] || { dot: '#475569', glow: 'transparent', text: 'Unknown', color: '#475569' };
  const isOnline = status === 'connected';

  return (
    <div className="flex items-center justify-between py-3 group">
      <div className="flex items-center gap-3">
        <div className="w-1.5 h-6 rounded-full flex-shrink-0"
          style={{ background: `rgba(${cfg.color},0.3)`, boxShadow: `0 0 8px rgba(${cfg.color},0.2)` }} />
        <div>
          <p className="text-xs font-semibold" style={{ color: '#cbd5e1' }}>{cfg.label}</p>
          <p className="text-xs mt-0.5" style={{ color: '#334155' }}>{cfg.desc}</p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full rounded-full opacity-75"
            style={{ background: st.dot, boxShadow: `0 0 6px ${st.glow}`, animation: isOnline ? 'pulse-glow 2s ease-in-out infinite' : 'none' }} />
          <span className="relative inline-flex rounded-full h-2 w-2" style={{ background: st.dot }} />
        </span>
        <span className="text-xs font-semibold" style={{ color: st.color }}>{st.text}</span>
      </div>
    </div>
  );
}

export function SystemHealth() {
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    healthService.check()
      .then((res) => setHealth(res.data))
      .catch(() => setHealth(null))
      .finally(() => setLoading(false));
  }, []);

  const bullmqStatus = health?.services?.redis === 'connected' ? 'connected' : 'disconnected';
  const isHealthy = health?.status === 'healthy';

  return (
    <div className="relative overflow-hidden rounded-2xl p-5 h-full"
      style={{
        background: 'rgba(255,255,255,0.03)',
        border: '1px solid rgba(255,255,255,0.07)',
        boxShadow: '0 4px 24px rgba(0,0,0,0.3)',
      }}>

      {/* Top accent */}
      <div className="absolute top-0 left-0 right-0 h-px"
        style={{ background: isHealthy
          ? 'linear-gradient(90deg, transparent, rgba(52,211,153,0.5), transparent)'
          : 'linear-gradient(90deg, transparent, rgba(251,191,36,0.5), transparent)'
        }} />

      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <Activity size={14} style={{ color: '#475569' }} />
          <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: '#475569' }}>System Health</p>
        </div>
        {!loading && (
          <span className="text-xs font-bold px-2.5 py-1 rounded-full"
            style={isHealthy
              ? { color: '#34d399', background: 'rgba(52,211,153,0.08)', border: '1px solid rgba(52,211,153,0.2)' }
              : { color: '#fbbf24', background: 'rgba(251,191,36,0.08)', border: '1px solid rgba(251,191,36,0.2)' }
            }>
            {isHealthy ? '● All Systems Go' : '⚠ Degraded'}
          </span>
        )}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="flex items-center justify-between py-2">
              <div className="space-y-1.5">
                <Skeleton className="w-24 h-3" />
                <Skeleton className="w-36 h-2.5" />
              </div>
              <Skeleton className="w-16 h-3" />
            </div>
          ))}
        </div>
      ) : (
        <div className="divide-y" style={{ borderColor: 'rgba(255,255,255,0.05)' }}>
          {Object.entries(health?.services || {}).map(([name, status]) => (
            <ServiceRow key={name} name={name} status={status} />
          ))}
          <ServiceRow name="bullmq" status={bullmqStatus} />
        </div>
      )}

      {!loading && health?.uptime && (
        <div className="mt-4 pt-4 flex items-center justify-between"
          style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
          <p className="text-xs" style={{ color: '#334155' }}>Uptime</p>
          <p className="text-xs font-semibold" style={{ color: '#475569' }}>
            {Math.floor(health.uptime / 3600)}h {Math.floor((health.uptime % 3600) / 60)}m
          </p>
        </div>
      )}
    </div>
  );
}
