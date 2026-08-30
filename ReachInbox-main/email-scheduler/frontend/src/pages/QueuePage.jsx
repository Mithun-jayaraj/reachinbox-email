import { useState, useEffect, useCallback } from 'react';
import { Database, RefreshCw, Clock, Zap, CheckCircle, AlertCircle, Hourglass, Activity } from 'lucide-react';
import { queueService } from '../services/index.js';
import { CardSkeleton } from '../components/ui/Skeleton.jsx';
import { ErrorState } from '../components/ui/EmptyState.jsx';
import { motion } from 'framer-motion';

const CONCURRENCY = parseInt(import.meta.env.VITE_WORKER_CONCURRENCY || '5');

function QueueStatCard({ icon: Icon, label, value, color, loading, index }) {
  const colorMap = {
    gray:   { text: 'text-slate-500',   bg: 'bg-slate-500/10',   border: 'border-slate-500/20' },
    blue:   { text: 'text-blue-600',   bg: 'bg-blue-500/10',   border: 'border-blue-500/20' },
    violet: { text: 'text-brand-600',  bg: 'bg-brand-500/10',  border: 'border-brand-500/20' },
    green:  { text: 'text-emerald-600', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' },
    red:    { text: 'text-red-600',    bg: 'bg-red-500/10',    border: 'border-red-500/20' },
    amber:  { text: 'text-amber-600',  bg: 'bg-amber-500/10',  border: 'border-amber-500/20' },
  };
  const c = colorMap[color] || colorMap.gray;

  if (loading) return <div className="card p-5 space-y-3"><div className="skeleton w-9 h-9 rounded-xl" /><div className="skeleton w-16 h-7 rounded" /><div className="skeleton w-20 h-3 rounded" /></div>;

  return (
    <motion.div
      className="card p-5 group hover:border-black/10 transition-all duration-200"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.05 }}
    >
      <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${c.bg} border ${c.border}`}>
        <Icon size={16} className={c.text} />
      </div>
      <div className="text-2xl font-bold text-slate-800 mb-1 tracking-tight">{typeof value === 'number' ? value.toLocaleString() : '—'}</div>
      <p className="text-xs text-slate-500 font-medium">{label}</p>
    </motion.div>
  );
}

// Pipeline visualization
function PipelineFlow({ stats }) {
  const stages = [
    { label: 'WAITING',    count: stats?.waiting,   color: '#64748b', active: stats?.waiting > 0 },
    { label: 'DELAYED',    count: stats?.delayed,   color: '#7c3aed', active: stats?.delayed > 0 },
    { label: 'ACTIVE',     count: stats?.active,    color: '#3b82f6', active: stats?.active > 0 },
    { label: 'SMTP',       count: null,             color: '#8b5cf6', active: stats?.active > 0 },
    { label: 'COMPLETED',  count: stats?.completed, color: '#10b981', active: true },
  ];

  return (
    <div className="card p-5">
      <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-5">Processing Pipeline</h2>
      <div className="flex items-center justify-between gap-2 overflow-x-auto pb-2">
        {stages.map((stage, i) => (
          <div key={stage.label} className="flex items-center gap-2 flex-shrink-0">
            {/* Stage box */}
            <div className="flex flex-col items-center gap-1.5">
              <div
                className="w-20 h-12 rounded-xl flex flex-col items-center justify-center gap-0.5 transition-all vision-glass"
                style={{
                  background: stage.active ? `${stage.color}15` : 'rgba(0,0,0,0.02)',
                  border: `1px solid ${stage.active ? `${stage.color}40` : 'rgba(0,0,0,0.08)'}`,
                }}
              >
                {stage.active && (
                  <div className="w-1.5 h-1.5 rounded-full" style={{ background: stage.color, boxShadow: `0 0 6px ${stage.color}80` }} />
                )}
                {stage.count !== null && stage.count !== undefined && (
                  <span className="text-sm font-bold" style={{ color: stage.active ? stage.color : '#94a3b8' }}>
                    {stage.count.toLocaleString()}
                  </span>
                )}
              </div>
              <span className="text-2xs font-semibold" style={{ color: stage.active ? stage.color : '#94a3b8' }}>
                {stage.label}
              </span>
            </div>
            {/* Arrow */}
            {i < stages.length - 1 && (
              <div className="text-slate-300 flex-shrink-0">
                <svg width="16" height="8" viewBox="0 0 16 8">
                  <path d="M0 4 L12 4 M9 1 L12 4 L9 7" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" />
                </svg>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// Worker status
function WorkerPanel({ active }) {
  const workers = Array.from({ length: CONCURRENCY }, (_, i) => ({
    id: i + 1,
    active: i < active,
  }));

  return (
    <div className="card p-5">
      <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-4">
        Workers · {active}/{CONCURRENCY} active
      </h2>
      <div className="space-y-2">
        {workers.map((w) => (
          <div key={w.id} className="flex items-center justify-between py-2"
            style={{ borderBottom: '1px solid rgba(0,0,0,0.05)' }}>
            <span className="text-xs text-slate-500 font-medium">Worker #{w.id}</span>
            <div className="flex items-center gap-2">
              <span className={`status-dot ${w.active ? 'status-dot-green animate-pulse-dot' : 'status-dot-gray'}`} />
              <span className={`text-2xs font-semibold ${w.active ? 'text-emerald-600' : 'text-slate-400'}`}>
                {w.active ? 'Active' : 'Idle'}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function QueuePage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchStats = useCallback(async () => {
    try {
      const res = await queueService.getStats();
      setStats(res.data);
      setLastUpdated(new Date());
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
    // Poll every 30 seconds
    const interval = setInterval(fetchStats, 30000);
    return () => clearInterval(interval);
  }, [fetchStats]);

  const handlePause = async () => {
    try {
      await queueService.pause();
      fetchStats();
    } catch (err) {
      console.error(err);
    }
  };

  const handleResume = async () => {
    try {
      await queueService.resume();
      fetchStats();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-5 max-w-5xl animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="page-header-title flex items-center gap-2.5">
            <Database size={20} className="text-emerald-600" />
            Queue Intelligence
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Real-time visibility into your email processing pipeline
            {lastUpdated && (
              <span className="ml-2 text-slate-400">· Updated {lastUpdated.toLocaleTimeString()}</span>
            )}
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={handlePause} className="btn-secondary text-xs text-amber-600 border-amber-500/20 hover:bg-amber-500/10 hover:border-amber-500/40">
            Pause Queue
          </button>
          <button onClick={handleResume} className="btn-secondary text-xs text-emerald-600 border-emerald-500/20 hover:bg-emerald-500/10 hover:border-emerald-500/40">
            Resume Queue
          </button>
          <button onClick={fetchStats} disabled={loading} className="btn-secondary text-xs">
            <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={fetchStats} />
      ) : (
        <>
          {/* Stats grid */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
            <QueueStatCard icon={Hourglass}    label="Waiting"   value={stats?.waiting}   color="gray"   loading={loading} index={0} />
            <QueueStatCard icon={Zap}          label="Active"    value={stats?.active}    color="blue"   loading={loading} index={1} />
            <QueueStatCard icon={Clock}        label="Delayed"   value={stats?.delayed}   color="violet" loading={loading} index={2} />
            <QueueStatCard icon={CheckCircle}  label="Completed" value={stats?.completed} color="green"  loading={loading} index={3} />
            <QueueStatCard icon={AlertCircle}  label="Failed"    value={stats?.failed}    color="red"    loading={loading} index={4} />
          </div>

          {/* Pipeline + Workers */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2">
              {loading ? <CardSkeleton lines={4} /> : <PipelineFlow stats={stats} />}
            </div>
            <div>
              {loading ? <CardSkeleton lines={6} /> : <WorkerPanel active={Math.min(stats?.active || 0, CONCURRENCY)} />}
            </div>
          </div>

          {/* Architecture info */}
          <div className="card p-5">
            <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-4">Architecture</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                {
                  icon: Database,
                  title: 'BullMQ + Redis',
                  desc: 'Each email is an independent delayed job. Jobs survive server restarts and are idempotent by email ID.',
                  color: 'text-brand-600',
                },
                {
                  icon: Activity,
                  title: 'Rate Limiting',
                  desc: 'Redis sliding window tracks sends per sender per hour. Over-limit emails are rescheduled automatically.',
                  color: 'text-blue-600',
                },
                {
                  icon: Zap,
                  title: 'Retry Logic',
                  desc: 'Failed jobs retry 3x with exponential backoff (5s → 10s → 20s). Failed jobs retained for 7 days.',
                  color: 'text-emerald-600',
                },
              ].map(({ icon: Icon, title, desc, color }) => (
                <div key={title} className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Icon size={14} className={color} />
                    <p className="text-xs font-semibold text-slate-700">{title}</p>
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
