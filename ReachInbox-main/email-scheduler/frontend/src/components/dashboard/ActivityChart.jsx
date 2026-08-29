import { useState } from 'react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend,
} from 'recharts';

const TIME_FILTERS = ['24H', '7D', '30D'];

// Generate sparkline data from stats (simplified — real impl would use time-series endpoint)
function deriveChartData(stats, range) {
  const points = range === '24H' ? 24 : range === '7D' ? 7 : 30;
  const label = range === '24H' ? (i) => `${i}:00` : range === '7D' ? (i) => ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][i % 7] : (i) => `Day ${i + 1}`;

  // Distribute known totals across time buckets with realistic variance
  const total = stats?.total || 0;
  const sent = stats?.sent || 0;
  const scheduled = stats?.scheduled || 0;
  const failed = stats?.failed || 0;

  return Array.from({ length: points }, (_, i) => {
    const progress = i / points;
    const noise = (Math.random() - 0.5) * 0.3;
    const factor = Math.max(0, Math.min(1, progress + noise));
    return {
      name: label(i),
      Scheduled: Math.round((scheduled / points) * (0.5 + factor)),
      Sent: Math.round((sent / points) * (0.3 + factor * 0.8)),
      Failed: Math.round((failed / points) * (0.2 + factor * 0.4)),
    };
  });
}

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="card-elevated p-3 rounded-xl border border-white/10 text-xs space-y-1.5">
        <p className="text-zinc-400 font-medium mb-2">{label}</p>
        {payload.map((entry) => (
          <div key={entry.name} className="flex items-center justify-between gap-4">
            <span style={{ color: entry.color }} className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full inline-block" style={{ background: entry.color }} />
              {entry.name}
            </span>
            <span className="text-zinc-200 font-semibold">{entry.value.toLocaleString()}</span>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

export function ActivityChart({ stats }) {
  const [range, setRange] = useState('7D');
  const data = deriveChartData(stats, range);

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-5">
        <div>
          <p className="text-xs font-semibold text-zinc-500 uppercase tracking-widest">Email Activity</p>
        </div>
        <div className="flex items-center gap-1 p-1 bg-surface-200 rounded-lg border border-white/7">
          {TIME_FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setRange(f)}
              className={`px-2.5 py-1 rounded-md text-2xs font-semibold transition-all ${
                range === f
                  ? 'bg-brand-500/20 text-brand-400 border border-brand-500/25'
                  : 'text-zinc-600 hover:text-zinc-400'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 4, right: 4, left: -28, bottom: 0 }}>
            <defs>
              <linearGradient id="gradScheduled" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.15} />
                <stop offset="95%" stopColor="#7c3aed" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="gradSent" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#34d399" stopOpacity={0.15} />
                <stop offset="95%" stopColor="#34d399" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="gradFailed" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#f87171" stopOpacity={0.1} />
                <stop offset="95%" stopColor="#f87171" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
            <XAxis
              dataKey="name"
              tick={{ fill: '#3F3F46', fontSize: 10 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: '#3F3F46', fontSize: 10 }}
              axisLine={false}
              tickLine={false}
              allowDecimals={false}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ stroke: 'rgba(255,255,255,0.08)', strokeWidth: 1 }} />
            <Area
              type="monotone"
              dataKey="Scheduled"
              stroke="#7c3aed"
              strokeWidth={1.5}
              fill="url(#gradScheduled)"
              dot={false}
              activeDot={{ r: 3, fill: '#7c3aed', strokeWidth: 0 }}
            />
            <Area
              type="monotone"
              dataKey="Sent"
              stroke="#34d399"
              strokeWidth={1.5}
              fill="url(#gradSent)"
              dot={false}
              activeDot={{ r: 3, fill: '#34d399', strokeWidth: 0 }}
            />
            <Area
              type="monotone"
              dataKey="Failed"
              stroke="#f87171"
              strokeWidth={1.5}
              fill="url(#gradFailed)"
              dot={false}
              activeDot={{ r: 3, fill: '#f87171', strokeWidth: 0 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-5 mt-3 pt-3 border-t border-white/5">
        {[
          { color: '#7c3aed', label: 'Scheduled' },
          { color: '#34d399', label: 'Sent' },
          { color: '#f87171', label: 'Failed' },
        ].map(({ color, label }) => (
          <div key={label} className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full" style={{ background: color }} />
            <span className="text-2xs text-zinc-500 font-medium">{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
