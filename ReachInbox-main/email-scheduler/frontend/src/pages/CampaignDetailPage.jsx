import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Mail, Users, CheckCircle, AlertCircle, Clock, Zap, Send } from 'lucide-react';
import { campaignService } from '../services/index.js';
import { StatusBadge } from '../components/ui/StatusBadge.jsx';
import { CardSkeleton, TableSkeleton } from '../components/ui/Skeleton.jsx';
import { ErrorState } from '../components/ui/EmptyState.jsx';

function StatBox({ icon: Icon, label, value, color }) {
  return (
    <div className="card p-4 text-center">
      <Icon size={16} className={`${color} mx-auto mb-2`} />
      <div className="text-xl font-bold text-zinc-100" style={{ letterSpacing: '-0.03em' }}>
        {typeof value === 'number' ? value.toLocaleString() : (value ?? '—')}
      </div>
      <p className="text-2xs text-zinc-600 mt-0.5 font-medium">{label}</p>
    </div>
  );
}

export default function CampaignDetailPage() {
  const { id } = useParams();
  const [campaign, setCampaign] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    campaignService.getById(id)
      .then((res) => setCampaign(res.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-4xl space-y-4">
        <div className="skeleton w-32 h-4 rounded" />
        <CardSkeleton lines={5} />
        <CardSkeleton lines={4} />
      </div>
    );
  }

  if (error) return <ErrorState message={error} />;
  if (!campaign) return null;

  const emails = campaign.emails || [];
  const sent = emails.filter((e) => e.status === 'sent').length;
  const failed = emails.filter((e) => e.status === 'failed').length;
  const scheduled = emails.filter((e) => e.status === 'scheduled').length;
  const processing = emails.filter((e) => e.status === 'processing').length;
  const total = campaign.totalRecipients || emails.length;
  const progress = total > 0 ? Math.round((sent / total) * 100) : 0;

  return (
    <div className="max-w-4xl space-y-5 animate-fade-in">
      {/* Back link */}
      <Link to="/dashboard/campaigns" className="flex items-center gap-2 text-xs text-zinc-600 hover:text-zinc-400 transition-colors w-fit">
        <ArrowLeft size={14} />
        Back to Campaigns
      </Link>

      {/* Campaign header */}
      <div className="card p-6">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h1 className="text-xl font-bold text-zinc-100 mb-1" style={{ letterSpacing: '-0.02em' }}>
              {campaign.subject}
            </h1>
            <p className="text-sm text-zinc-500">
              {campaign.sender?.displayName} · {campaign.sender?.email}
            </p>
          </div>
          <StatusBadge status={sent === total && total > 0 ? 'completed' : sent > 0 ? 'running' : 'scheduled'} />
        </div>

        {/* Progress */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs text-zinc-500">{sent.toLocaleString()} of {total.toLocaleString()} sent</span>
            <span className="text-xs font-bold text-zinc-300">{progress}%</span>
          </div>
          <div className="progress-bar">
            <div className="progress-fill-violet" style={{ width: `${progress}%` }} />
          </div>
        </div>

        {/* Meta */}
        <div className="flex flex-wrap gap-4 text-xs text-zinc-600">
          <span>Delay: {(campaign.delayBetweenEmails / 1000).toFixed(1)}s</span>
          <span>Hourly limit: {campaign.hourlyLimit}/hr</span>
          <span>Start: {new Date(campaign.startTime).toLocaleString()}</span>
          <span>Created: {new Date(campaign.createdAt).toLocaleString()}</span>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <StatBox icon={Users}       label="Total"      value={total}      color="text-zinc-400" />
        <StatBox icon={CheckCircle} label="Sent"       value={sent}       color="text-emerald-400" />
        <StatBox icon={AlertCircle} label="Failed"     value={failed}     color="text-red-400" />
        <StatBox icon={Clock}       label="Scheduled"  value={scheduled}  color="text-zinc-500" />
        <StatBox icon={Zap}         label="Processing" value={processing}  color="text-blue-400" />
      </div>

      {/* Message preview */}
      <div className="card p-5">
        <h2 className="text-xs font-semibold text-zinc-500 uppercase tracking-widest mb-3">Message Preview</h2>
        <div
          className="text-sm text-zinc-400 leading-relaxed max-h-40 overflow-auto rounded-lg p-4"
          style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)' }}
        >
          {campaign.body?.split('\n').map((line, i) => (
            <p key={i} className="mb-1">{line || '\u00A0'}</p>
          ))}
        </div>
      </div>

      {/* Email sample */}
      {emails.length > 0 && (
        <div className="card overflow-hidden">
          <div className="px-5 py-3.5" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
            <h2 className="text-xs font-semibold text-zinc-500 uppercase tracking-widest">
              Recipients ({emails.length > 100 ? 'first 100 shown' : `${emails.length} total`})
            </h2>
          </div>
          <div className="overflow-x-auto max-h-72 overflow-y-auto">
            <table className="w-full">
              <thead className="sticky top-0" style={{ background: '#0F1014' }}>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  {['Recipient', 'Scheduled', 'Status'].map((col) => (
                    <th key={col} className="text-left px-5 py-2.5 text-2xs font-semibold text-zinc-600 uppercase tracking-wider">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {emails.slice(0, 100).map((email) => (
                  <tr key={email.id} className="table-row-hover" style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                    <td className="px-5 py-2.5 text-xs text-zinc-300">{email.recipient}</td>
                    <td className="px-5 py-2.5 text-xs text-zinc-600 tabular-nums">
                      {new Date(email.scheduledAt).toLocaleString()}
                    </td>
                    <td className="px-5 py-2.5"><StatusBadge status={email.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
