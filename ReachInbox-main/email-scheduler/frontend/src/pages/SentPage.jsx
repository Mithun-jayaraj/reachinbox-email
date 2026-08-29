import { useState, useEffect, useCallback } from 'react';
import { CheckCircle, ExternalLink, RefreshCw, Filter } from 'lucide-react';
import { emailService } from '../services/index.js';
import { StatusBadge } from '../components/ui/StatusBadge.jsx';
import { TableSkeleton } from '../components/ui/Skeleton.jsx';
import { EmptyState, ErrorState } from '../components/ui/EmptyState.jsx';
import { Pagination } from '../components/ui/Pagination.jsx';

export default function SentPage() {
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
      const all = res.data?.emails || [];
      const filtered = statusFilter
        ? all
        : all.filter((e) => ['sent', 'failed'].includes(e.status));
      setEmails(filtered);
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
            <CheckCircle size={20} className="text-emerald-400" />
            Sent Emails
          </h1>
          <p className="text-xs text-zinc-500 mt-1">Successfully delivered and processed emails</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Filter size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-600 pointer-events-none" />
            <select
              className="input !w-auto text-xs !pl-7 !py-1.5"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">Sent & Failed</option>
              <option value="sent">Sent only</option>
              <option value="failed">Failed only</option>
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
                {['Recipient', 'Subject', 'Sender', 'Sent Time', 'Status', 'Preview'].map((col) => (
                  <th key={col} className="text-left px-5 py-3 text-2xs font-semibold text-zinc-600 uppercase tracking-wider">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="px-5 py-4"><TableSkeleton rows={8} cols={6} /></td></tr>
              ) : error ? (
                <tr><td colSpan={6}><ErrorState message={error} onRetry={fetchEmails} /></td></tr>
              ) : emails.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <EmptyState
                      title="No sent emails yet"
                      description="Emails will appear here after the BullMQ worker processes them."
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
                      <span className="text-xs text-zinc-400 truncate max-w-[180px] block">{email.subject}</span>
                    </td>
                    <td className="px-5 py-3">
                      <span className="text-xs text-zinc-500">
                        {email.sender?.displayName || email.sender?.email || '—'}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <span className="text-xs text-zinc-500 tabular-nums">
                        {email.sentAt ? new Date(email.sentAt).toLocaleString() : '—'}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <StatusBadge status={email.status} />
                    </td>
                    <td className="px-5 py-3">
                      {email.previewUrl ? (
                        <a
                          href={email.previewUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 text-2xs font-semibold text-brand-400 hover:text-brand-300 transition-colors"
                        >
                          <ExternalLink size={11} />
                          View Preview
                        </a>
                      ) : (
                        <span className="text-2xs text-zinc-700">—</span>
                      )}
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
