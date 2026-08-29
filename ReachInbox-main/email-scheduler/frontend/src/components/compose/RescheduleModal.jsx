import { useState } from 'react';
import { toast } from 'react-hot-toast';
import { Clock } from 'lucide-react';
import { Modal } from '../ui/Modal.jsx';
import { LoadingSpinner } from '../ui/LoadingSpinner.jsx';
import { campaignService } from '../../services/index.js';

export function RescheduleModal({ campaign, onClose, onSuccess }) {
  // Initialize with current campaign start time or default
  const getInitialTime = () => {
    if (campaign?.startTime) {
      const dt = new Date(campaign.startTime);
      return new Date(dt.getTime() - dt.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    }
    const dt = new Date(Date.now() + 60000);
    return new Date(dt.getTime() - dt.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  };

  const [startTime, setStartTime] = useState(getInitialTime());
  const [delayBetweenEmails, setDelayBetweenEmails] = useState(
    campaign?.delayBetweenEmails ? campaign.delayBetweenEmails / 1000 : 2
  );
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!startTime) return;
    
    setSubmitting(true);
    try {
      const res = await campaignService.reschedule(campaign.id, {
        startTime: new Date(startTime).toISOString(),
        delayBetweenEmails: Number(delayBetweenEmails) * 1000,
      });
      toast.success(res?.data?.message || 'Campaign rescheduled');
      if (onSuccess) onSuccess();
    } catch (err) {
      toast.error(err.message || 'Failed to reschedule campaign');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal title="Edit Schedule" subtitle={`Change start time for "${campaign.subject}"`} onClose={onClose} size="sm">
      <form onSubmit={handleSubmit} className="p-5 space-y-4">
        <div>
          <label className="label">New Start Time *</label>
          <input
            type="datetime-local"
            className="input"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            min={new Date(Date.now() - 60000).toISOString().slice(0, 16)}
            required
          />
          <p className="text-2xs text-zinc-700 mt-1">When the first email should be sent</p>
        </div>

        <div>
          <label className="label">Delay Between Emails (seconds)</label>
          <input
            type="number"
            className="input"
            value={delayBetweenEmails}
            onChange={(e) => setDelayBetweenEmails(e.target.value)}
            min={0}
            max={3600}
            required
          />
          <p className="text-2xs text-zinc-700 mt-1">Time between each individual send</p>
        </div>

        <div className="rounded-xl px-4 py-3" style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)' }}>
          <p className="text-xs text-zinc-400">
            Note: This will only affect emails that have <strong>not yet been sent</strong>. Old queued jobs will be removed and recreated.
          </p>
        </div>

        <div className="flex items-center justify-end gap-2 pt-4 border-t" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
          <button type="button" onClick={onClose} className="btn-secondary text-xs">Cancel</button>
          <button type="submit" disabled={submitting} className="btn-primary text-xs">
            {submitting ? (
              <><LoadingSpinner size="sm" />Saving...</>
            ) : (
              <><Clock size={13} />Reschedule</>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
}
