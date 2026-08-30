import { useState, useEffect, useCallback } from 'react';
import { Layers, RefreshCw, ChevronRight, Mail, Users, CheckCircle, AlertCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { campaignService } from '../services/index.js';
import { StatusBadge } from '../components/ui/StatusBadge.jsx';
import { CardSkeleton } from '../components/ui/Skeleton.jsx';
import { EmptyState, ErrorState } from '../components/ui/EmptyState.jsx';
import { Pagination } from '../components/ui/Pagination.jsx';
import { RescheduleModal } from '../components/compose/RescheduleModal.jsx';

function CampaignCard({ campaign, onReschedule }) {
  const total = campaign.totalRecipients || campaign._count?.emails || 0;
  const sent = campaign.emailStats?.sent || 0;
  const failed = campaign.emailStats?.failed || 0;
  const progress = total > 0 ? Math.round((sent / total) * 100) : 0;

  // Determine campaign status from email data
  const status = campaign.status || (sent === total && total > 0 ? 'completed' : sent > 0 ? 'running' : 'scheduled');

  return (
    <div className="card p-5 hover:border-black/5 transition-all duration-200 group flex flex-col relative vision-glass">
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1 min-w-0 mr-3">
          <p className="text-sm font-semibold text-slate-800 truncate group-hover:text-slate-900 transition-colors">
            {campaign.subject}
          </p>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            {campaign.sender?.displayName || campaign.sender?.email || 'Unknown sender'}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <StatusBadge status={status} />
          {status === 'scheduled' && (
            <button
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); onReschedule(campaign); }}
              className="text-xs text-blue-400 bg-blue-400/10 hover:bg-blue-400/20 px-2 py-1 rounded"
            >
              Edit
            </button>
          )}
          <Link to={`/dashboard/campaigns/${campaign.id}`} className="text-slate-400 hover:text-slate-600 transition-colors ml-1">
            <ChevronRight size={14} />
          </Link>
        </div>
      </div>

      {/* Progress bar */}
      <Link to={`/dashboard/campaigns/${campaign.id}`} className="block flex-1 flex flex-col justify-end">
        {total > 0 && (
          <div className="mb-3">
            <div className="progress-bar">
              <div
                className={`progress-fill-${status === 'completed' ? 'emerald' : status === 'running' ? 'violet' : 'violet'}`}
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="flex items-center justify-between mt-1.5">
              <span className="text-2xs text-slate-500 font-medium">{sent.toLocaleString()} / {total.toLocaleString()} sent</span>
              <span className="text-2xs font-semibold text-slate-700">{progress}%</span>
            </div>
          </div>
        )}

        {/* Stats row */}
        <div className="flex items-center gap-4 pt-3" style={{ borderTop: '1px solid rgba(0,0,0,0.05)' }}>
          <div className="flex items-center gap-1.5">
            <Users size={11} className="text-slate-400" />
            <span className="text-2xs text-slate-500 font-medium">{total.toLocaleString()} recipients</span>
          </div>
          {sent > 0 && (
            <div className="flex items-center gap-1.5">
              <CheckCircle size={11} className="text-emerald-500" />
              <span className="text-2xs text-slate-500 font-medium">{sent.toLocaleString()} sent</span>
            </div>
          )}
          {failed > 0 && (
            <div className="flex items-center gap-1.5">
              <AlertCircle size={11} className="text-red-500" />
              <span className="text-2xs text-slate-500 font-medium">{failed} failed</span>
            </div>
          )}
          <span className="ml-auto text-2xs text-slate-400 font-medium">
            {new Date(campaign.createdAt).toLocaleDateString()}
          </span>
        </div>
      </Link>
    </div>
  );
}

export default function CampaignsPage() {
  const [campaigns, setCampaigns] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [rescheduleCampaign, setRescheduleCampaign] = useState(null);

  const fetchCampaigns = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await campaignService.list({ page, limit: 12 });
      setCampaigns(res.data?.campaigns || []);
      setTotal(res.data?.total || 0);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => { fetchCampaigns(); }, [fetchCampaigns]);

  return (
    <div className="space-y-5 max-w-7xl animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="page-header-title flex items-center gap-2.5">
            <Layers size={20} className="text-blue-500" />
            Campaigns
          </h1>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            {loading ? 'Loading…' : `${total.toLocaleString()} campaign${total !== 1 ? 's' : ''}`}
          </p>
        </div>
        <button onClick={fetchCampaigns} disabled={loading} className="btn-secondary text-xs">
          <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {/* Campaigns grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {[...Array(6)].map((_, i) => <CardSkeleton key={i} lines={4} />)}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={fetchCampaigns} />
      ) : campaigns.length === 0 ? (
        <EmptyState
          title="No campaigns yet"
          description="Compose your first email campaign to reach your audience at scale."
          icon={Mail}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {campaigns.map((c) => (
            <CampaignCard key={c.id} campaign={c} onReschedule={setRescheduleCampaign} />
          ))}
        </div>
      )}

      <Pagination page={page} total={total} limit={12} onPageChange={setPage} />

      {rescheduleCampaign && (
        <RescheduleModal
          campaign={rescheduleCampaign}
          onClose={() => setRescheduleCampaign(null)}
          onSuccess={() => {
            setRescheduleCampaign(null);
            fetchCampaigns();
          }}
        />
      )}
    </div>
  );
}
