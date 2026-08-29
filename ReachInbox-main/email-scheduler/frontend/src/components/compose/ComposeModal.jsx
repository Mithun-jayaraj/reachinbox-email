import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { Send, Users, Settings2, Clock, Mail, Check, ChevronRight } from 'lucide-react';
import { Modal } from '../ui/Modal.jsx';
import { FileUploader } from '../ui/FileUploader.jsx';
import { LoadingSpinner } from '../ui/LoadingSpinner.jsx';
import { campaignService, senderService } from '../../services/index.js';
import { motion, AnimatePresence } from 'framer-motion';

function formatDuration(recipients, delayMs) {
  if (!recipients || recipients === 0) return '0 seconds';
  const totalMs = (recipients - 1) * delayMs;
  const totalSec = Math.floor(totalMs / 1000);
  if (totalSec < 60) return `${totalSec} seconds`;
  const mins = Math.floor(totalSec / 60);
  if (mins < 60) return `${mins} minute${mins !== 1 ? 's' : ''}`;
  const hours = Math.floor(mins / 60);
  const remMins = mins % 60;
  return `${hours}h ${remMins}m`;
}

const DEFAULT_FORM = {
  subject: '',
  body: '',
  senderId: '',
  startTime: '',
  delayBetweenEmails: 2,
  hourlyLimit: 100,
};

const STEPS = [
  { id: 1, label: 'Message',   icon: Mail },
  { id: 2, label: 'Recipients', icon: Users },
  { id: 3, label: 'Schedule',  icon: Clock },
  { id: 4, label: 'Review',    icon: Check },
];

function StepIndicator({ currentStep }) {
  return (
    <div className="flex items-center justify-center gap-0 px-6 py-4" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
      {STEPS.map((step, i) => (
        <div key={step.id} className="flex items-center">
          <div className="step-item">
            <div className={`step-circle ${currentStep === step.id ? 'active' : currentStep > step.id ? 'completed' : ''}`}>
              {currentStep > step.id ? <Check size={12} /> : step.id}
            </div>
            <span className={`text-2xs font-semibold ${
              currentStep === step.id ? 'text-brand-400' : currentStep > step.id ? 'text-emerald-400' : 'text-zinc-700'
            }`}>
              {step.label}
            </span>
          </div>
          {i < STEPS.length - 1 && (
            <div className="w-8 h-px mx-2 mb-4 flex-shrink-0"
              style={{ background: currentStep > step.id ? 'rgba(52,211,153,0.3)' : 'rgba(255,255,255,0.07)' }}
            />
          )}
        </div>
      ))}
    </div>
  );
}

function SummaryRow({ label, value, highlight }) {
  return (
    <div className="flex items-start justify-between py-2.5" style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
      <span className="text-xs text-zinc-600">{label}</span>
      <span className={`text-xs font-semibold text-right max-w-[200px] ${highlight ? 'text-brand-400' : 'text-zinc-300'}`}>
        {value}
      </span>
    </div>
  );
}

export default function ComposeModal({ onClose }) {
  const [form, setForm] = useState(DEFAULT_FORM);
  const [recipients, setRecipients] = useState([]);
  const [senders, setSenders] = useState([]);
  const [loadingSenders, setLoadingSenders] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [step, setStep] = useState(1);
  const [success, setSuccess] = useState(null);

  // Load senders
  useEffect(() => {
    senderService.list()
      .then((res) => setSenders(res.data || []))
      .catch(() => toast.error('Failed to load senders'))
      .finally(() => setLoadingSenders(false));
  }, []);

  // Default start time
  useEffect(() => {
    const dt = new Date(Date.now() + 60000);
    const local = new Date(dt.getTime() - dt.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    setForm((f) => ({ ...f, startTime: local }));
  }, []);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const step1Valid = form.subject.trim() && form.body.trim() && form.senderId;
  const step2Valid = recipients.length > 0;
  const step3Valid = form.startTime;

  const canAdvance = [null, step1Valid, step2Valid, step3Valid][step];

  const handleNext = () => {
    if (!canAdvance) {
      toast.error('Please complete all required fields');
      return;
    }
    setStep((s) => s + 1);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const startTime = new Date(form.startTime).toISOString();
      const res = await campaignService.create({
        subject: form.subject,
        body: form.body,
        senderId: form.senderId,
        startTime,
        delayBetweenEmails: Number(form.delayBetweenEmails) * 1000,
        hourlyLimit: Number(form.hourlyLimit),
        recipients,
      });
      setSuccess(res.data?.emailsScheduled || recipients.length);
    } catch (err) {
      toast.error(err.message || 'Failed to schedule campaign');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedSender = senders.find((s) => s.id === form.senderId);
  const estDuration = formatDuration(recipients.length, Number(form.delayBetweenEmails) * 1000);
  const hoursNeeded = Math.ceil(recipients.length / Number(form.hourlyLimit));

  // Success screen
  if (success !== null) {
    return (
      <Modal title="" onClose={onClose} size="sm" showClose={false}>
        <div className="flex flex-col items-center justify-center text-center px-6 py-12 space-y-4">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center"
            style={{ background: 'rgba(52,211,153,0.12)', border: '1px solid rgba(52,211,153,0.25)', boxShadow: '0 0 32px rgba(52,211,153,0.15)' }}>
            <Check size={28} className="text-emerald-400" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-zinc-100 mb-1" style={{ letterSpacing: '-0.02em' }}>
              Campaign scheduled!
            </h2>
            <p className="text-sm text-zinc-500">
              <strong className="text-emerald-400">{success.toLocaleString()}</strong> emails have been added to the BullMQ queue.
            </p>
          </div>
          <div className="flex gap-2 mt-4">
            <button onClick={onClose} className="btn-secondary text-xs">Close</button>
            <button onClick={() => { window.location.href = '/dashboard/campaigns'; }} className="btn-primary text-xs">
              View Campaigns
            </button>
          </div>
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      title="Create Campaign"
      subtitle="Build and schedule your next outreach campaign"
      onClose={onClose}
      size="lg"
    >
      {/* Step indicator */}
      <StepIndicator currentStep={step} />

      {/* Step content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -16 }}
          transition={{ duration: 0.2 }}
          className="p-5"
        >
          {/* ─── Step 1: Message ─── */}
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <label className="label">Subject *</label>
                <input
                  id="campaign-subject"
                  className="input"
                  placeholder="Your email subject line…"
                  value={form.subject}
                  onChange={set('subject')}
                  maxLength={200}
                />
                <div className="flex items-center justify-between mt-1">
                  <span className="text-2xs text-zinc-700">Supports {`{{firstName}}`} {`{{company}}`} tokens</span>
                  <span className="text-2xs text-zinc-700">{form.subject.length}/200</span>
                </div>
              </div>

              <div>
                <label className="label">Message Body *</label>
                <textarea
                  id="campaign-body"
                  className="input resize-none font-mono text-xs"
                  placeholder="Write your email content here. HTML is supported."
                  value={form.body}
                  onChange={set('body')}
                  rows={8}
                />
                <div className="flex justify-end mt-1">
                  <span className="text-2xs text-zinc-700">{form.body.length} chars</span>
                </div>
              </div>

              <div>
                <label className="label">Sender *</label>
                {loadingSenders ? (
                  <div className="h-10 flex items-center"><LoadingSpinner size="sm" /></div>
                ) : senders.length === 0 ? (
                  <div className="text-xs text-amber-400 rounded-xl px-4 py-2.5 border border-amber-500/20 bg-amber-500/8">
                    No senders configured. Go to Senders to add one.
                  </div>
                ) : (
                  <select id="campaign-sender" className="input" value={form.senderId} onChange={set('senderId')}>
                    <option value="">Select a sender…</option>
                    {senders.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.displayName} &lt;{s.email}&gt; — {s.hourlyLimit}/hr
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>
          )}

          {/* ─── Step 2: Recipients ─── */}
          {step === 2 && (
            <div className="space-y-4">
              <div>
                <label className="label">Upload Recipients *</label>
                <p className="text-xs text-zinc-600 mb-3">
                  Upload a CSV or TXT file with email addresses — one per line, comma-separated, or mixed.
                </p>
                <FileUploader onEmailsDetected={setRecipients} />
              </div>

              {recipients.length > 0 && (
                <div className="rounded-xl px-4 py-3"
                  style={{ background: 'rgba(124,58,237,0.06)', border: '1px solid rgba(124,58,237,0.15)' }}>
                  <p className="text-xs text-zinc-400">
                    <strong className="text-brand-400">{recipients.length.toLocaleString()}</strong> unique recipients ready to receive this campaign.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* ─── Step 3: Schedule ─── */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label">Start Time *</label>
                  <input
                    id="campaign-start-time"
                    type="datetime-local"
                    className="input"
                    value={form.startTime}
                    onChange={set('startTime')}
                    min={new Date(Date.now() - 60000).toISOString().slice(0, 16)}
                  />
                  <p className="text-2xs text-zinc-700 mt-1">When the first email is sent</p>
                </div>
                <div>
                  <label className="label">Delay Between Emails (seconds)</label>
                  <input
                    id="campaign-delay"
                    type="number"
                    className="input"
                    value={form.delayBetweenEmails}
                    onChange={set('delayBetweenEmails')}
                    min={0}
                    max={3600}
                  />
                  <p className="text-2xs text-zinc-700 mt-1">Time between each individual send</p>
                </div>
              </div>
              <div>
                <label className="label">Hourly Send Limit</label>
                <input
                  id="campaign-hourly-limit"
                  type="number"
                  className="input"
                  value={form.hourlyLimit}
                  onChange={set('hourlyLimit')}
                  min={1}
                  max={10000}
                />
                <p className="text-2xs text-zinc-700 mt-1">
                  Max emails per hour. Over-limit emails are automatically rescheduled via Redis.
                </p>
              </div>

              {recipients.length > 0 && (
                <div className="rounded-xl px-4 py-3 space-y-1"
                  style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)' }}>
                  <p className="text-xs text-zinc-500">
                    Emails will be distributed automatically according to your sending limits.
                  </p>
                  <p className="text-xs text-zinc-600">
                    Estimated completion: <strong className="text-zinc-400">{estDuration}</strong> ·
                    ~{hoursNeeded} hour{hoursNeeded !== 1 ? 's' : ''} at limit
                  </p>
                </div>
              )}
            </div>
          )}

          {/* ─── Step 4: Review ─── */}
          {step === 4 && (
            <div className="space-y-4">
              <div className="card-elevated rounded-xl p-4 space-y-0">
                <p className="text-2xs font-semibold text-zinc-600 uppercase tracking-widest mb-3">Campaign Summary</p>
                <SummaryRow label="Subject"           value={form.subject} />
                <SummaryRow label="Sender"            value={`${selectedSender?.displayName} <${selectedSender?.email}>`} />
                <SummaryRow label="Recipients"        value={`${recipients.length.toLocaleString()} emails`} highlight />
                <SummaryRow label="Start time"        value={new Date(form.startTime).toLocaleString()} />
                <SummaryRow label="Delay"             value={`${form.delayBetweenEmails}s between sends`} />
                <SummaryRow label="Hourly limit"      value={`${form.hourlyLimit} emails/hr`} />
                <SummaryRow label="Est. duration"     value={estDuration} highlight />
                <SummaryRow label="Hours at limit"    value={`~${hoursNeeded} hour${hoursNeeded !== 1 ? 's' : ''}`} />
              </div>

              <div className="rounded-xl px-4 py-3"
                style={{ background: 'rgba(124,58,237,0.06)', border: '1px solid rgba(124,58,237,0.15)' }}>
                <p className="text-xs text-zinc-400">
                  <strong className="text-brand-400">{recipients.length.toLocaleString()} independent BullMQ jobs</strong> will be created.
                  Each job survives server restarts and is idempotent. Rate-limited emails are auto-rescheduled.
                </p>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Footer */}
      <div className="flex items-center justify-between px-5 py-4 border-t flex-shrink-0"
        style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
        <button
          onClick={step === 1 ? onClose : () => setStep((s) => s - 1)}
          className="btn-secondary text-xs"
        >
          {step === 1 ? 'Cancel' : '← Back'}
        </button>
        {step < 4 ? (
          <button
            onClick={handleNext}
            disabled={!canAdvance}
            className="btn-primary text-xs"
          >
            Continue
            <ChevronRight size={13} />
          </button>
        ) : (
          <button
            id="confirm-schedule-btn"
            onClick={handleSubmit}
            disabled={submitting}
            className="btn-primary text-xs"
          >
            {submitting ? (
              <><LoadingSpinner size="sm" />Scheduling…</>
            ) : (
              <><Send size={13} />Schedule {recipients.length.toLocaleString()} Emails</>
            )}
          </button>
        )}
      </div>
    </Modal>
  );
}
