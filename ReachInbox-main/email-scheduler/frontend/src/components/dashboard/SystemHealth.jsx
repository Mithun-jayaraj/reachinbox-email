import { useState, useEffect } from 'react';
import { healthService } from '../../services/index.js';
import { Skeleton } from '../ui/Skeleton.jsx';

const SERVICE_LABELS = {
  redis: { label: 'Redis', desc: 'Rate limiting & queues' },
  postgres: { label: 'PostgreSQL', desc: 'Primary database' },
  elasticsearch: { label: 'Elasticsearch', desc: 'Full-text search' },
};

const STATUS_DOT = {
  connected: 'status-dot-green',
  degraded:  'status-dot-yellow',
  disconnected: 'status-dot-red',
};

const STATUS_TEXT = {
  connected:    { text: 'Operational', color: 'text-emerald-400' },
  degraded:     { text: 'Degraded',    color: 'text-amber-400' },
  disconnected: { text: 'Offline',     color: 'text-red-400' },
};

function ServiceRow({ name, status }) {
  const dot = STATUS_DOT[status] || 'status-dot-gray';
  const txt = STATUS_TEXT[status] || { text: 'Unknown', color: 'text-zinc-500' };
  const cfg = SERVICE_LABELS[name] || { label: name, desc: '' };
  return (
    <div className="flex items-center justify-between py-2.5">
      <div>
        <p className="text-xs font-medium text-zinc-300">{cfg.label}</p>
        <p className="text-2xs text-zinc-600">{cfg.desc}</p>
      </div>
      <div className="flex items-center gap-2">
        <span className={`${dot} ${status === 'connected' ? 'animate-pulse-dot' : ''}`} />
        <span className={`text-2xs font-semibold ${txt.color}`}>{txt.text}</span>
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

  // Infer BullMQ status from Redis (BullMQ depends on Redis)
  const bullmqStatus = health?.services?.redis === 'connected' ? 'connected' : 'disconnected';

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <p className="text-xs font-semibold text-zinc-500 uppercase tracking-widest">System Health</p>
        </div>
        {!loading && (
          <span className={`text-2xs font-bold px-2 py-0.5 rounded-full ${
            health?.status === 'healthy'
              ? 'text-emerald-400 bg-emerald-500/10 border border-emerald-500/20'
              : 'text-amber-400 bg-amber-500/10 border border-amber-500/20'
          }`}>
            {health?.status === 'healthy' ? '● All Systems Go' : '⚠ Degraded'}
          </span>
        )}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="flex items-center justify-between py-2">
              <div className="space-y-1.5">
                <Skeleton className="w-20 h-2.5" />
                <Skeleton className="w-32 h-2" />
              </div>
              <Skeleton className="w-16 h-2.5" />
            </div>
          ))}
        </div>
      ) : (
        <div className="divide-y divide-white/5">
          {Object.entries(health?.services || {}).map(([name, status]) => (
            <ServiceRow key={name} name={name} status={status} />
          ))}
          <ServiceRow name="bullmq" status={bullmqStatus} />
        </div>
      )}

      {!loading && health?.uptime && (
        <p className="text-2xs text-zinc-600 mt-3 pt-3 border-t border-white/5">
          Uptime: {Math.floor(health.uptime / 3600)}h {Math.floor((health.uptime % 3600) / 60)}m
        </p>
      )}
    </div>
  );
}
