import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Mail, Clock, Zap, CheckCircle, AlertCircle, AlertTriangle,
  RefreshCw, Send, Layers, ArrowRight,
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
    setLoading(true); setError(null);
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
  const firstName = user?.name?.split(' ')[0] ?? '';

  const successRate = stats?.sent && stats?.total
    ? ((stats.sent / (stats.sent + (stats.failed || 0))) * 100).toFixed(1)
    : null;

  const quickLinks = [
    {
      title: 'Scheduled',
      desc: 'View queued & pending outreach',
      to: '/dashboard/scheduled',
      icon: Clock,
      color: '99,179,237',
    },
    {
      title: 'Campaigns',
      desc: 'Track campaign progress and stats',
      to: '/dashboard/campaigns',
      icon: Layers,
      color: '167,139,250',
    },
    {
      title: 'Queue Intelligence',
      desc: 'Real-time BullMQ pipeline view',
      to: '/dashboard/queue',
      icon: Zap,
      color: '34,211,238',
    },
    {
      title: 'Sent Emails',
      desc: 'Browse all delivered messages',
      to: '/dashboard/sent',
      icon: Send,
      color: '52,211,153',
    },
  ];

  return (
    <div className="space-y-6 max-w-7xl animate-fade-in">

      {/* ── Page header ─────────────────────────────────────────────────── */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className="w-1.5 h-1.5 rounded-full animate-pulse-dot" style={{ background: '#34d399', boxShadow: '0 0 6px rgba(52,211,153,0.8)' }} />
            <span className="text-xs font-medium uppercase tracking-widest" style={{ color: '#334155' }}>Live dashboard</span>
          </div>
          <h1 className="text-2xl font-bold" style={{ color: '#f1f5f9', letterSpacing: '-0.03em', fontFamily: "'Space Grotesk', sans-serif" }}>
            {greeting}{firstName ? `, ${firstName}` : ''} 👋
          </h1>
          <p className="text-sm mt-1" style={{ color: '#334155' }}>
            Here's what's happening with your email infrastructure
          </p>
        </div>
        <button
          onClick={fetchStats}
          disabled={loading}
          className="btn-secondary text-xs"
        >
          <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {/* ── Rate limit alert ─────────────────────────────────────────────── */}
      {!loading && stats?.rate_limited > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-3 px-4 py-3 rounded-xl"
          style={{
            background: 'rgba(251,191,36,0.06)',
            border: '1px solid rgba(251,191,36,0.18)',
            boxShadow: '0 0 20px rgba(251,191,36,0.05)',
          }}
        >
          <div className="w-1.5 h-1.5 rounded-full animate-pulse-dot flex-shrink-0"
            style={{ background: '#fbbf24', boxShadow: '0 0 8px rgba(251,191,36,0.8)' }} />
          <p className="text-xs" style={{ color: '#92400e' }}>
            <strong style={{ color: '#fbbf24' }}>{stats.rate_limited}</strong>{' '}
            email{stats.rate_limited !== 1 ? 's are' : ' is'} rate-limited and will be automatically rescheduled.
          </p>
        </motion.div>
      )}

      {/* ── KPI metrics ─────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        <MetricCard icon={Mail}          label="Total Emails"  value={stats?.total}        color="violet" loading={loading} index={0} />
        <MetricCard icon={Clock}         label="Scheduled"     value={stats?.scheduled}    color="gray"   loading={loading} index={1} />
        <MetricCard icon={Zap}           label="Processing"    value={stats?.processing}   color="blue"   loading={loading} index={2} />
        <MetricCard icon={CheckCircle}   label="Sent"          value={stats?.sent}         color="green"  loading={loading} index={3} />
        <MetricCard icon={AlertCircle}   label="Failed"        value={stats?.failed}       color="red"    loading={loading} index={4} />
        <MetricCard icon={AlertTriangle} label="Rate Limited"  value={stats?.rate_limited} color="amber"  loading={loading} index={5}
          trendLabel={successRate ? `${successRate}% SR` : undefined}
        />
      </div>

      {/* ── Charts & Health ──────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="xl:col-span-2">
          <ActivityChart stats={stats} />
        </div>
        <div>
          <SystemHealth />
        </div>
      </div>

      {/* ── Quick links ──────────────────────────────────────────────────── */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <div className="h-px flex-1" style={{ background: 'linear-gradient(to right, transparent, rgba(255,255,255,0.06))' }} />
          <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: '#334155' }}>Quick Access</p>
          <div className="h-px flex-1" style={{ background: 'linear-gradient(to left, transparent, rgba(255,255,255,0.06))' }} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {quickLinks.map(({ title, desc, to, icon: Icon, color }, i) => (
            <motion.div
              key={to}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 + i * 0.06, duration: 0.3 }}
            >
              <Link
                to={to}
                className="block p-4 rounded-2xl group relative overflow-hidden transition-all duration-250"
                style={{
                  background: 'rgba(255,255,255,0.02)',
                  border: '1px solid rgba(255,255,255,0.06)',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = `rgba(${color},0.06)`;
                  e.currentTarget.style.borderColor = `rgba(${color},0.25)`;
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = `0 8px 24px rgba(0,0,0,0.3), 0 0 20px rgba(${color},0.08)`;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'rgba(255,255,255,0.02)';
                  e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)';
                  e.currentTarget.style.transform = 'none';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                {/* Top accent line */}
                <div className="absolute top-0 left-0 right-0 h-px opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                  style={{ background: `linear-gradient(90deg, transparent, rgba(${color},0.6), transparent)` }} />

                <div className="flex items-start justify-between mb-3">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center"
                    style={{ background: `rgba(${color},0.1)`, border: `1px solid rgba(${color},0.2)` }}>
                    <Icon size={15} style={{ color: `rgb(${color})`, filter: `drop-shadow(0 0 4px rgba(${color},0.5))` }} />
                  </div>
                  <ArrowRight size={14} className="opacity-0 group-hover:opacity-60 transition-opacity duration-200 mt-1"
                    style={{ color: `rgb(${color})` }} />
                </div>
                <p className="text-sm font-semibold mb-1" style={{ color: '#cbd5e1' }}>{title}</p>
                <p className="text-xs" style={{ color: '#334155' }}>{desc}</p>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
