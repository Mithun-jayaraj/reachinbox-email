const STATUS_CONFIG = {
  scheduled:    { label: 'Scheduled',    cls: 'badge-scheduled' },
  processing:   { label: 'Processing',   cls: 'badge-processing' },
  sent:         { label: 'Sent',         cls: 'badge-sent' },
  failed:       { label: 'Failed',       cls: 'badge-failed' },
  rate_limited: { label: 'Rate Limited', cls: 'badge-rate_limited' },
  completed:    { label: 'Completed',    cls: 'badge-completed' },
  running:      { label: 'Running',      cls: 'badge-running' },
  healthy:      { label: 'Healthy',      cls: 'badge-healthy' },
};

export function StatusBadge({ status }) {
  const cfg = STATUS_CONFIG[status] || { label: status, cls: 'badge-scheduled' };
  return <span className={cfg.cls}>{cfg.label}</span>;
}
