import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Mail, Clock, Zap, CheckCircle, AlertCircle, AlertTriangle,
  RefreshCw, PenSquare, Layers,
} from 'lucide-react';
import { emailService } from '../services/index.js';
import { MetricCard } from '../components/dashboard/MetricCard.jsx';
import { SystemHealth } from '../components/dashboard/SystemHealth.jsx';
import { ActivityChart } from '../components/dashboard/ActivityChart.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { motion } from 'framer-motion';

export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchStats = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await emailService.getStats();
      setStats(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchStats(); }, []);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const successRate = stats?.sent && stats?.total
    ? ((stats.sent / (stats.sent + (stats.failed || 0))) * 100).toFixed(1)
    : null;

  return (
    <div className="space-y-6 max-w-7xl animate-fade-in">

      {/* ── Page header ───────────────────────────────────────────────── */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="page-header-title">
            {greeting}, {user?.name?.split(' ')[0]}
          </h1>
          <p className="text-sm text-zinc-500 mt-1">
            Here's what's happening with your email infrastructure
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchStats}
            disabled={loading}
            className="btn-secondary text-xs"
          >
            <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>
      </div>

      {/* ── Rate limit alert ──────────────────────────────────────────── */}
      {!loading && stats?.rate_limited > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-3 px-4 py-3 rounded-xl"
          style={{
            background: 'rgba(251,191,36,0.06)',
            border: '1px solid rgba(251,191,36,0.15)',
          }}
        >
          <div className="w-1.5 h-1.5 bg-amber-400 rounded-full animate-pulse-dot flex-shrink-0" />
          <p className="text-xs text-amber-300">
            <strong>{stats.rate_limited}</strong> email{stats.rate_limited !== 1 ? 's are' : ' is'} rate-limited and will be automatically rescheduled to the next available window.
          </p>
        </motion.div>
      )}

      {/* ── KPI metrics ───────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        <MetricCard icon={Mail}         label="Total Emails"  value={stats?.total}       color="violet" loading={loading} index={0} />
        <MetricCard icon={Clock}        label="Scheduled"     value={stats?.scheduled}   color="gray"   loading={loading} index={1} />
        <MetricCard icon={Zap}          label="Processing"    value={stats?.processing}  color="blue"   loading={loading} index={2} />
        <MetricCard icon={CheckCircle}  label="Sent"          value={stats?.sent}        color="green"  loading={loading} index={3} />
        <MetricCard icon={AlertCircle}  label="Failed"        value={stats?.failed}      color="red"    loading={loading} index={4} />
        <MetricCard icon={AlertTriangle} label="Rate Limited" value={stats?.rate_limited} color="amber" loading={loading} index={5}
          trendLabel={successRate ? `${successRate}% SR` : undefined}
        />
      </div>

      {/* ── Charts & Health ───────────────────────────────────────────── */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="xl:col-span-2">
          <ActivityChart stats={stats} />
        </div>
        <div>
          <SystemHealth />
        </div>
      </div>

      {/* ── Quick links ───────────────────────────────────────────────── */}
      <div>
        <p className="text-xs font-semibold text-zinc-600 uppercase tracking-widest mb-3">Quick Access</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            {
              title: 'Scheduled Emails',
              desc: 'View queued and pending outreach',
              to: '/dashboard/scheduled',
              icon: Clock,
              color: 'rgba(124,58,237,0.08)',
              border: 'rgba(124,58,237,0.15)',
              iconColor: 'text-brand-400',
            },
            {
              title: 'Campaigns',
              desc: 'Track campaign progress and stats',
              to: '/dashboard/campaigns',
              icon: Layers,
              color: 'rgba(59,130,246,0.06)',
              border: 'rgba(59,130,246,0.12)',
              iconColor: 'text-blue-400',
            },
            {
              title: 'Queue Intelligence',
              desc: 'Real-time BullMQ pipeline view',
              to: '/dashboard/queue',
              icon: Zap,
              color: 'rgba(52,211,153,0.06)',
              border: 'rgba(52,211,153,0.12)',
              iconColor: 'text-emerald-400',
            },
          ].map(({ title, desc, to, icon: Icon, color, border, iconColor }) => (
            <Link
              key={to}
              to={to}
              className="card-hover p-4 group"
              style={{ background: color, borderColor: border }}
            >
              <Icon size={18} className={`${iconColor} mb-3 group-hover:scale-110 transition-transform duration-200`} />
              <p className="text-sm font-semibold text-zinc-200 mb-1">{title}</p>
              <p className="text-xs text-zinc-600">{desc}</p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
