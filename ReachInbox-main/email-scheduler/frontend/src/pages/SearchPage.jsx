import { useState, useEffect, useCallback, useRef } from 'react';
import { Search, Filter, X, ExternalLink } from 'lucide-react';
import { emailService } from '../services/index.js';
import { StatusBadge } from '../components/ui/StatusBadge.jsx';
import { TableSkeleton } from '../components/ui/Skeleton.jsx';
import { EmptyState, ErrorState } from '../components/ui/EmptyState.jsx';
import { Pagination } from '../components/ui/Pagination.jsx';
import { motion } from 'framer-motion';

const STATUS_OPTIONS = ['scheduled', 'processing', 'sent', 'failed', 'rate_limited'];

export default function SearchPage() {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [results, setResults] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searched, setSearched] = useState(false);
  const debounceRef = useRef(null);
  const inputRef = useRef(null);

  const doSearch = useCallback(async (q, status, pg) => {
    if (!q.trim() && !status) {
      setResults([]);
      setTotal(0);
      setSearched(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await emailService.search({
        q: q.trim() || undefined,
        status: status || undefined,
        page: pg,
        limit: 20,
      });
      setResults(res.data?.hits || []);
      setTotal(res.data?.total || 0);
      setSearched(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setPage(1);
      doSearch(query, statusFilter, 1);
    }, 400);
    return () => clearTimeout(debounceRef.current);
  }, [query, statusFilter, doSearch]);

  useEffect(() => {
    if (searched) doSearch(query, statusFilter, page);
  }, [page]); // eslint-disable-line

  // Keyboard shortcut: / to focus
  useEffect(() => {
    const h = (e) => { if (e.key === '/' && document.activeElement !== inputRef.current) { e.preventDefault(); inputRef.current?.focus(); } };
    document.addEventListener('keydown', h);
    return () => document.removeEventListener('keydown', h);
  }, []);

  return (
    <div className="space-y-5 max-w-5xl animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="page-header-title flex items-center gap-2.5">
          <Search size={20} className="text-brand-400" />
          Search
        </h1>
        <p className="text-xs text-zinc-500 mt-1">
          Full-text search powered by Elasticsearch
        </p>
      </div>

      {/* Search bar */}
      <div className="card p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-600 pointer-events-none" />
          <input
            ref={inputRef}
            id="email-search-input"
            type="text"
            className="input !pl-10 !pr-10"
            placeholder="Search by recipient, subject, body, sender…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-600 hover:text-zinc-400 transition-colors"
            >
              <X size={14} />
            </button>
          )}
          <kbd className="absolute right-3 top-1/2 -translate-y-1/2 text-2xs text-zinc-700 font-mono hidden sm:block">
            {!query && '/'}
          </kbd>
        </div>
        <div className="relative flex-shrink-0">
          <Filter size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-600 pointer-events-none" />
          <select
            className="input !w-auto text-xs !pl-7 !py-2.5"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All statuses</option>
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>{s.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Results count */}
      {searched && !loading && (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-xs text-zinc-600"
        >
          Found <strong className="text-zinc-300">{total.toLocaleString()}</strong> result{total !== 1 ? 's' : ''}
          {query && <> for <span className="text-brand-400">"{query}"</span></>}
        </motion.p>
      )}

      {/* Results */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                {['Recipient', 'Subject', 'Sender', 'Status', 'Scheduled', 'Preview'].map((col) => (
                  <th key={col} className="text-left px-5 py-3 text-2xs font-semibold text-zinc-600 uppercase tracking-wider">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="px-5 py-4"><TableSkeleton rows={6} cols={6} /></td></tr>
              ) : error ? (
                <tr><td colSpan={6}><ErrorState message={error} /></td></tr>
              ) : !searched ? (
                <tr>
                  <td colSpan={6}>
                    <EmptyState
                      title="Start searching"
                      description="Type a query above to search across all emails using Elasticsearch full-text search."
                      icon={Search}
                    />
                  </td>
                </tr>
              ) : results.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <EmptyState
                      title="No results found"
                      description="Try different keywords or adjust your status filter."
                    />
                  </td>
                </tr>
              ) : (
                results.map((email) => (
                  <tr key={email.id} className="table-row-hover" style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                    <td className="px-5 py-3 text-xs font-medium text-zinc-200">{email.recipient}</td>
                    <td className="px-5 py-3 text-xs text-zinc-400 max-w-[180px]">
                      <span className="truncate block">{email.subject}</span>
                    </td>
                    <td className="px-5 py-3 text-xs text-zinc-500">{email.sender}</td>
                    <td className="px-5 py-3"><StatusBadge status={email.status} /></td>
                    <td className="px-5 py-3 text-xs text-zinc-600 tabular-nums">
                      {email.scheduledAt ? new Date(email.scheduledAt).toLocaleDateString() : '—'}
                    </td>
                    <td className="px-5 py-3">
                      {email.previewUrl ? (
                        <a href={email.previewUrl} target="_blank" rel="noopener noreferrer"
                          className="flex items-center gap-1 text-2xs text-brand-400 hover:text-brand-300">
                          <ExternalLink size={11} />
                          Preview
                        </a>
                      ) : <span className="text-2xs text-zinc-700">—</span>}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {searched && <Pagination page={page} total={total} limit={20} onPageChange={setPage} />}
    </div>
  );
}
