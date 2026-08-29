import { useState, useEffect } from 'react';
import { Settings, Slack, CheckCircle2, XCircle, ExternalLink, Bell, Zap } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { slackService } from '../services/index.js';
import { LoadingSpinner } from '../components/ui/LoadingSpinner.jsx';
import { useSearchParams } from 'react-router-dom';

export default function SettingsPage() {
  const [slackStatus, setSlackStatus] = useState(null);
  const [loadingSlack, setLoadingSlack] = useState(true);
  const [connectingSlack, setConnectingSlack] = useState(false);
  const [disconnectingSlack, setDisconnectingSlack] = useState(false);
  const [params] = useSearchParams();

  useEffect(() => {
    if (params.get('slack_connected')) toast.success('Slack connected successfully!');
    if (params.get('slack_error')) toast.error(`Slack error: ${params.get('slack_error')}`);
  }, [params]);

  const loadSlack = async () => {
    try {
      const res = await slackService.getStatus();
      setSlackStatus(res.data);
    } catch {
      setSlackStatus({ connected: false });
    } finally {
      setLoadingSlack(false);
    }
  };

  useEffect(() => { loadSlack(); }, []);

  const handleConnectSlack = async () => {
    setConnectingSlack(true);
    try {
      const res = await slackService.connect();
      window.location.href = res.data.url;
    } catch (err) {
      toast.error(err.message || 'Slack not configured on this server');
      setConnectingSlack(false);
    }
  };

  const handleDisconnectSlack = async () => {
    setDisconnectingSlack(true);
    try {
      await slackService.disconnect();
      setSlackStatus({ connected: false });
      toast.success('Slack disconnected');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDisconnectingSlack(false);
    }
  };

  return (
    <div className="space-y-5 max-w-2xl animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="page-header-title flex items-center gap-2.5">
          <Settings size={20} className="text-zinc-500" />
          Settings
        </h1>
        <p className="text-xs text-zinc-500 mt-1">
          Manage your integrations and account preferences
        </p>
      </div>

      {/* Slack Integration */}
      <section className="card p-5">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
              style={{ background: 'rgba(175,103,246,0.1)', border: '1px solid rgba(175,103,246,0.2)' }}>
              <Slack size={16} className="text-purple-400" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-zinc-200">Slack Integration</h2>
              <p className="text-xs text-zinc-600 mt-0.5">
                Receive real-time alerts when rate limits are hit
              </p>
            </div>
          </div>
          {loadingSlack ? (
            <LoadingSpinner size="sm" />
          ) : slackStatus?.connected ? (
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 text-2xs font-semibold text-emerald-400 px-2.5 py-1 rounded-full bg-emerald-500/8 border border-emerald-500/15">
                <CheckCircle2 size={11} />
                Connected
              </div>
              <button
                onClick={handleDisconnectSlack}
                disabled={disconnectingSlack}
                className="btn-danger text-xs"
              >
                {disconnectingSlack ? <LoadingSpinner size="sm" /> : <XCircle size={13} />}
                Disconnect
              </button>
            </div>
          ) : (
            <button
              id="connect-slack-btn"
              onClick={handleConnectSlack}
              disabled={connectingSlack}
              className="btn-secondary text-xs"
            >
              {connectingSlack ? <LoadingSpinner size="sm" /> : <Slack size={13} />}
              Connect Slack
            </button>
          )}
        </div>

        {slackStatus?.connected && (
          <div className="rounded-xl px-4 py-3 space-y-1.5"
            style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)' }}>
            <div className="flex items-center gap-2">
              <Bell size={12} className="text-zinc-600" />
              <p className="text-xs text-zinc-500">
                Workspace: <strong className="text-zinc-300">{slackStatus.teamName}</strong>
              </p>
            </div>
            <p className="text-xs text-zinc-700">
              Rate-limit alerts sent to #general when a sender hits its hourly limit. Deduplicated per sender per hour.
            </p>
          </div>
        )}
      </section>

      {/* Queue Monitor */}
      <section className="card p-5">
        <div className="flex items-start gap-3 mb-4">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: 'rgba(52,211,153,0.08)', border: '1px solid rgba(52,211,153,0.15)' }}>
            <Zap size={16} className="text-emerald-400" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-zinc-200">Bull Board</h2>
            <p className="text-xs text-zinc-600 mt-0.5">
              Live BullMQ queue state — waiting, active, delayed, failed jobs
            </p>
          </div>
        </div>
        <a
          href={`${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/admin/queues`}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-secondary text-xs inline-flex"
        >
          <ExternalLink size={13} />
          Open Bull Board
        </a>
        <p className="text-2xs text-zinc-700 mt-2">
          Authenticates using URL <code className="text-zinc-600">?secret</code> parameter.
        </p>
      </section>

      {/* Appearance (informational) */}
      <section className="card p-5">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: 'rgba(113,113,122,0.1)', border: '1px solid rgba(113,113,122,0.15)' }}>
            <Settings size={16} className="text-zinc-500" />
          </div>
          <div className="flex-1">
            <h2 className="text-sm font-semibold text-zinc-200">Appearance</h2>
            <p className="text-xs text-zinc-600 mt-0.5">Interface theme</p>
            <div className="mt-3 flex items-center gap-2">
              <div className="px-3 py-1.5 rounded-lg text-xs font-medium text-brand-400 bg-brand-500/10 border border-brand-500/20">
                ◐ Dark Mode
              </div>
              <span className="text-2xs text-zinc-700">Always on — built for dark environments</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
