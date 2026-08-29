import { useState, useEffect, useCallback } from 'react';
import { Mail, Filter, RefreshCw } from 'lucide-react';
import { emailService } from '../services/index.js';
import { StatusBadge } from '../components/ui/StatusBadge.jsx';
import { TableSkeleton } from '../components/ui/Skeleton.jsx';
import { EmptyState, ErrorState } from '../components/ui/EmptyState.jsx';
import { Pagination } from '../components/ui/Pagination.jsx';

const STATUSES = ['scheduled', 'processing', 'rate_limited', 'failed'];

export default function ScheduledPage() {
  const [emails, setEmails] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchEmails = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await emailService.list({
        status: statusFilter || undefined,
        page,
        limit: 20,
      });
      setEmails(res.data?.emails || []);
      setTotal(res.data?.total || 0);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => { fetchEmails(); }, [fetchEmails]);
  useEffect(() => { setPage(1); }, [statusFilter]);

  return (
    <div className="space-y-5 max-w-7xl animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="page-header-title flex items-center gap-2.5">
            <Mail size={20} className="text-brand-400" />
            Scheduled Emails
          </h1>
          <p className="text-xs text-zinc-500 mt-1">
            {loading ? 'Loading…' : total > 0 ? `${total.toLocaleString()} emails in queue` : 'No emails scheduled'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Filter size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-600 pointer-events-none" />
            <select
              className="input !w-auto text-xs !pl-7 !py-1.5"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All statuses</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>{s.replace('_', ' ')}</option>
              ))}
            </select>
          </div>
          <button onClick={fetchEmails} disabled={loading} className="btn-secondary text-xs">
            <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                {['Recipient', 'Subject', 'Sender', 'Scheduled', 'Status'].map((col) => (
                  <th key={col} className="text-left px-5 py-3 text-2xs font-semibold text-zinc-600 uppercase tracking-wider">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} className="px-5 py-4"><TableSkeleton rows={8} cols={5} /></td></tr>
              ) : error ? (
                <tr><td colSpan={5}><ErrorState message={error} onRetry={fetchEmails} /></td></tr>
              ) : emails.length === 0 ? (
                <tr>
                  <td colSpan={5}>
                    <EmptyState
                      title="No scheduled emails"
                      description="Compose a campaign to start scheduling emails."
                    />
                  </td>
                </tr>
              ) : (
                emails.map((email) => (
                  <tr key={email.id} className="table-row-hover" style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                    <td className="px-5 py-3">
                      <span className="text-xs font-medium text-zinc-200">{email.recipient}</span>
                    </td>
                    <td className="px-5 py-3">
                      <span className="text-xs text-zinc-400 truncate max-w-[200px] block">{email.subject}</span>
                    </td>
                    <td className="px-5 py-3">
                      <span className="text-xs text-zinc-500">
                        {email.sender?.displayName || email.sender?.email || '—'}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <span className="text-xs text-zinc-500 tabular-nums">
                        {new Date(email.scheduledAt).toLocaleString()}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <StatusBadge status={email.status} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Pagination page={page} total={total} limit={20} onPageChange={setPage} />
    </div>
  );
}
