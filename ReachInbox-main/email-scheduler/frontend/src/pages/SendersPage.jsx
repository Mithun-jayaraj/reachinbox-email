import { useState, useEffect } from 'react';
import { Users, Plus, Zap, CheckCircle2, RefreshCw, Mail, Trash2 } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { senderService } from '../services/index.js';
import { CardSkeleton } from '../components/ui/Skeleton.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { LoadingSpinner } from '../components/ui/LoadingSpinner.jsx';

function AddSenderModal({ onClose, onAdded }) {
  const [form, setForm] = useState({ 
    email: '', 
    displayName: '', 
    hourlyLimit: 100,
    useCustomSmtp: false,
    smtpHost: 'smtp.gmail.com',
    smtpPort: 465,
    smtpUser: '',
    smtpPass: ''
  });
  const [saving, setSaving] = useState(false);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        email: form.email,
        displayName: form.displayName,
        hourlyLimit: Number(form.hourlyLimit),
      };
      
      if (form.useCustomSmtp) {
        payload.smtpHost = form.smtpHost;
        payload.smtpPort = Number(form.smtpPort);
        payload.smtpUser = form.smtpUser || form.email;
        payload.smtpPass = form.smtpPass;
      }

      await senderService.create(payload);
      toast.success(form.useCustomSmtp ? 'Sender added with custom SMTP!' : 'Sender added! Ethereal account auto-created.');
      onAdded();
      onClose();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="Add Sender" subtitle={form.useCustomSmtp ? "Configure your own SMTP server" : "An Ethereal SMTP account will be auto-created"} onClose={onClose} size="md">
      <form onSubmit={handleSubmit} className="p-5 space-y-4">
        <div>
          <label className="label">Display Name *</label>
          <input
            id="sender-display-name"
            className="input"
            placeholder="Acme Sales"
            value={form.displayName}
            onChange={set('displayName')}
            required
          />
        </div>
        <div>
          <label className="label">Email Address *</label>
          <input
            id="sender-email"
            type="email"
            className="input"
            placeholder="sales@acmecorp.com"
            value={form.email}
            onChange={set('email')}
            required
          />
        </div>
        <div>
          <label className="label">Hourly Send Limit</label>
          <input
            id="sender-hourly-limit"
            type="number"
            className="input"
            value={form.hourlyLimit}
            onChange={set('hourlyLimit')}
            min={1}
            max={10000}
          />
          <p className="text-2xs text-zinc-600 mt-1.5">Maximum emails per hour from this sender</p>
        </div>

        <div className="pt-2">
          <label className="flex items-center gap-2 cursor-pointer">
            <input 
              type="checkbox" 
              className="rounded border-zinc-700 bg-zinc-800/50 text-brand-500 focus:ring-brand-500/50"
              checked={form.useCustomSmtp}
              onChange={set('useCustomSmtp')}
            />
            <span className="text-sm font-medium text-zinc-300">Use Custom SMTP Credentials</span>
          </label>
        </div>

        {form.useCustomSmtp && (
          <div className="space-y-4 pt-2 border-t border-white/5">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">SMTP Host *</label>
                <input
                  className="input"
                  placeholder="smtp.gmail.com"
                  value={form.smtpHost}
                  onChange={set('smtpHost')}
                  required={form.useCustomSmtp}
                />
              </div>
              <div>
                <label className="label">SMTP Port *</label>
                <input
                  type="number"
                  className="input"
                  placeholder="465"
                  value={form.smtpPort}
                  onChange={set('smtpPort')}
                  required={form.useCustomSmtp}
                />
              </div>
            </div>
            <div>
              <label className="label">SMTP Username</label>
              <input
                className="input"
                placeholder="Leave blank to use Sender Email"
                value={form.smtpUser}
                onChange={set('smtpUser')}
              />
            </div>
            <div>
              <label className="label">App Password *</label>
              <input
                type="password"
                className="input"
                placeholder="16-digit app password"
                value={form.smtpPass}
                onChange={set('smtpPass')}
                required={form.useCustomSmtp}
              />
            </div>
          </div>
        )}

        {!form.useCustomSmtp && (
          <div className="text-xs text-zinc-600 rounded-xl px-3.5 py-3"
            style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)' }}>
            No real emails will be sent — preview links appear in the Sent table via Ethereal.
          </div>
        )}
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? <LoadingSpinner size="sm" /> : <Plus size={14} />}
            Add Sender
          </button>
        </div>
      </form>
    </Modal>
  );
}

function SenderCard({ sender, onDelete }) {
  const [deleting, setDeleting] = useState(false);
  const used = 0; // Would come from Redis rate limit stats in a real implementation
  const limit = sender.hourlyLimit;
  const pct = Math.min(100, Math.round((used / limit) * 100));
  const isHealthy = pct < 90;

  const handleDelete = async () => {
    if (!window.confirm(`Are you sure you want to delete ${sender.email}?`)) return;
    setDeleting(true);
    try {
      await senderService.delete(sender.id);
      toast.success('Sender deleted successfully');
      onDelete();
    } catch (err) {
      toast.error(err.message || 'Failed to delete sender');
      setDeleting(false);
    }
  };

  return (
    <div className="card p-5 group relative overflow-hidden transition-all duration-300">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: 'rgba(124,58,237,0.1)', border: '1px solid rgba(124,58,237,0.2)' }}>
            <Mail size={16} className="text-brand-400" />
          </div>
          <div>
            <p className="text-sm font-semibold text-zinc-200">{sender.displayName}</p>
            <p className="text-xs text-zinc-600">{sender.email}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 mr-2">
            <span className={`status-dot ${isHealthy ? 'status-dot-green' : 'status-dot-yellow'}`} />
            <span className={`text-2xs font-semibold ${isHealthy ? 'text-emerald-400' : 'text-amber-400'}`}>
              {isHealthy ? 'Healthy' : 'Near Limit'}
            </span>
          </div>
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-red-500/10 transition-all focus:opacity-100 disabled:opacity-50"
            title="Delete sender"
          >
            {deleting ? <LoadingSpinner size="sm" /> : <Trash2 size={14} />}
          </button>
        </div>
      </div>

      {/* Rate usage */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-2xs text-zinc-600">Sending capacity</span>
          <span className="text-2xs font-semibold text-zinc-400">{used} / {limit} per hour</span>
        </div>
        <div className="progress-bar">
          <div
            className={`progress-fill-${pct > 90 ? 'amber' : 'violet'}`}
            style={{ width: `${Math.max(pct, 2)}%` }}
          />
        </div>
      </div>

      {/* Badges */}
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-2xs px-2 py-0.5 rounded-full bg-surface-200 text-zinc-500 border border-white/7">
          {limit}/hr limit
        </span>
        {sender.smtpHost ? (
          <span className="flex items-center gap-1 text-2xs text-brand-500 px-2 py-0.5 rounded-full bg-brand-500/10 border border-brand-500/20">
            <CheckCircle2 size={10} />
            Custom SMTP
          </span>
        ) : sender.etherealUser ? (
          <span className="flex items-center gap-1 text-2xs text-emerald-500 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
            <CheckCircle2 size={10} />
            Ethereal SMTP
          </span>
        ) : null}
      </div>
    </div>
  );
}

export default function SendersPage() {
  const [senders, setSenders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);

  const loadSenders = async () => {
    setLoading(true);
    try {
      const res = await senderService.list();
      setSenders(res.data || []);
    } catch {
      toast.error('Failed to load senders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadSenders(); }, []);

  return (
    <div className="space-y-5 max-w-5xl animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="page-header-title flex items-center gap-2.5">
            <Users size={20} className="text-brand-400" />
            Senders
          </h1>
          <p className="text-xs text-zinc-500 mt-1">
            Manage your email sender identities and SMTP configuration
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={loadSenders} disabled={loading} className="btn-secondary text-xs">
            <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
          </button>
          <button
            id="add-sender-btn"
            onClick={() => setShowAdd(true)}
            className="btn-primary text-xs"
          >
            <Plus size={14} />
            Add Sender
          </button>
        </div>
      </div>

      {/* Info banner */}
      <div className="flex items-start gap-3 px-4 py-3 rounded-xl text-xs text-zinc-500"
        style={{ background: 'rgba(124,58,237,0.05)', border: '1px solid rgba(124,58,237,0.12)' }}>
        <Zap size={13} className="text-brand-500 flex-shrink-0 mt-0.5" />
        Each sender automatically provisions an Ethereal SMTP account. Rate limiting is enforced per-sender via Redis.
      </div>

      {/* Sender cards */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {[...Array(4)].map((_, i) => <CardSkeleton key={i} lines={4} />)}
        </div>
      ) : senders.length === 0 ? (
        <EmptyState
          title="No senders configured"
          description="Add a sender to start scheduling email campaigns."
          icon={Mail}
          action={
            <button onClick={() => setShowAdd(true)} className="btn-primary text-xs">
              <Plus size={14} />
              Add your first sender
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {senders.map((s) => <SenderCard key={s.id} sender={s} onDelete={loadSenders} />)}
        </div>
      )}

      {showAdd && <AddSenderModal onClose={() => setShowAdd(false)} onAdded={loadSenders} />}
    </div>
  );
}
