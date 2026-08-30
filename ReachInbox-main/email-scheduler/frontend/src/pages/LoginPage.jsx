import { useState, useEffect, useRef } from 'react';
import { authService } from '../services/index.js';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { Mail, Shield, Search, Zap, ArrowRight } from 'lucide-react';
import { LoadingSpinner } from '../components/ui/LoadingSpinner.jsx';

/* ── Animated particle grid ─────────────────────────────────────────── */
function ParticleGrid() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animFrame;

    const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
    resize();
    window.addEventListener('resize', resize);

    const nodes = Array.from({ length: 60 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 0.3,
      vy: (Math.random() - 0.5) * 0.3,
      r: Math.random() * 1.5 + 0.5,
      opacity: Math.random() * 0.5 + 0.1,
      color: Math.random() > 0.5 ? '99,179,237' : '167,139,250',
    }));

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      nodes.forEach((n) => {
        n.x += n.vx; n.y += n.vy;
        if (n.x < 0 || n.x > canvas.width) n.vx *= -1;
        if (n.y < 0 || n.y > canvas.height) n.vy *= -1;
      });
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const dx = nodes[i].x - nodes[j].x, dy = nodes[i].y - nodes[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 140) {
            const alpha = (1 - dist / 140) * 0.12;
            ctx.beginPath();
            ctx.strokeStyle = `rgba(99,179,237,${alpha})`;
            ctx.lineWidth = 0.5;
            ctx.moveTo(nodes[i].x, nodes[i].y);
            ctx.lineTo(nodes[j].x, nodes[j].y);
            ctx.stroke();
          }
        }
      }
      nodes.forEach((n) => {
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${n.color},${n.opacity})`;
        ctx.fill();
      });
      animFrame = requestAnimationFrame(draw);
    };
    draw();
    return () => { window.removeEventListener('resize', resize); cancelAnimationFrame(animFrame); };
  }, []);

  return <canvas ref={canvasRef} className="absolute inset-0 pointer-events-none" />;
}

/* ── Scan line effect ────────────────────────────────────────────────── */
function ScanLine() {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      <div
        className="absolute left-0 right-0 h-px animate-scan"
        style={{ background: 'linear-gradient(90deg, transparent, rgba(99,179,237,0.15), transparent)' }}
      />
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
    </svg>
  );
}

const FEATURES = [
  { icon: Mail,   title: 'BullMQ Delivery',   desc: 'Durable, retryable email queues at scale', color: '99,179,237' },
  { icon: Shield, title: 'Idempotent Sends',   desc: 'No duplicate emails on retry or restart', color: '167,139,250' },
  { icon: Search, title: 'Elasticsearch',      desc: 'Instant full-text search across all emails', color: '34,211,238' },
];

export default function LoginPage() {
  const [params] = useSearchParams();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (params.get('error')) toast.error('Authentication failed. Please try again.');
  }, [params]);

  const handleGoogleLogin = () => {
    setLoading(true);
    window.location.href = authService.getGoogleLoginUrl();
  };

  return (
    <div className="min-h-screen flex relative overflow-hidden" style={{ background: '#060810' }}>
      <ParticleGrid />
      <ScanLine />

      {/* Deep glow orbs */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(99,179,237,0.08) 0%, transparent 70%)', filter: 'blur(40px)' }} />
        <div className="absolute bottom-[-20%] right-[-10%] w-[600px] h-[600px] rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(167,139,250,0.08) 0%, transparent 70%)', filter: 'blur(40px)' }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(34,211,238,0.03) 0%, transparent 70%)', filter: 'blur(60px)' }} />
      </div>

      {/* ── Left panel ─────────────────────────────────────────────────── */}
      <div className="hidden lg:flex flex-col justify-between flex-1 px-16 py-12 relative z-10">
        {/* Logo */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, rgba(99,179,237,0.2), rgba(167,139,250,0.2))', border: '1px solid rgba(99,179,237,0.3)', boxShadow: '0 0 20px rgba(99,179,237,0.15)' }}>
            <Zap size={16} style={{ color: '#63b3ed' }} />
          </div>
          <span className="text-sm font-bold tracking-widest uppercase" style={{ color: '#94a3b8' }}>
            Reach<span style={{ color: '#63b3ed', textShadow: '0 0 12px rgba(99,179,237,0.5)' }}>Inbox</span>
          </span>
        </div>

        {/* Hero copy */}
        <div className="space-y-8 max-w-lg animate-fade-up">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full mb-6"
              style={{ background: 'rgba(99,179,237,0.08)', border: '1px solid rgba(99,179,237,0.2)' }}>
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse-dot" />
              <span className="text-xs font-medium" style={{ color: '#63b3ed' }}>Email Infrastructure v2.0</span>
            </div>
            <h1 className="text-5xl font-bold leading-tight" style={{ letterSpacing: '-0.04em', fontFamily: "'Space Grotesk', sans-serif" }}>
              <span style={{ color: '#f1f5f9' }}>Your intelligent</span>
              <br />
              <span style={{
                background: 'linear-gradient(135deg, #63b3ed 0%, #a78bfa 50%, #22d3ee 100%)',
                WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
              }}>
                email infrastructure.
              </span>
            </h1>
          </div>

          <p className="text-lg leading-relaxed" style={{ color: '#64748b' }}>
            Schedule, automate, and monitor outbound email at scale —
            with real-time queue visibility and intelligent rate limiting.
          </p>

          {/* Feature pills */}
          <div className="space-y-3">
            {FEATURES.map(({ icon: Icon, title, desc, color }) => (
              <div key={title} className="flex items-start gap-3 group">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5 transition-all duration-300 group-hover:scale-110"
                  style={{ background: `rgba(${color},0.08)`, border: `1px solid rgba(${color},0.2)`, boxShadow: `0 0 12px rgba(${color},0.06)` }}>
                  <Icon size={14} style={{ color: `rgb(${color})` }} />
                </div>
                <div>
                  <p className="text-sm font-semibold" style={{ color: '#cbd5e1' }}>{title}</p>
                  <p className="text-xs mt-0.5" style={{ color: '#475569' }}>{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="text-xs" style={{ color: '#334155' }}>
          © 2026 ReachInbox · Email Infrastructure Platform
        </p>
      </div>

      {/* Vertical divider */}
      <div className="hidden lg:block w-px self-stretch"
        style={{ background: 'linear-gradient(to bottom, transparent, rgba(99,179,237,0.15), transparent)' }} />

      {/* ── Right panel — login card ─────────────────────────────────────── */}
      <div className="flex flex-col items-center justify-center w-full lg:w-[480px] px-8 py-12 relative z-10 flex-shrink-0">

        {/* Mobile logo */}
        <div className="flex items-center gap-2 mb-10 lg:hidden">
          <div className="w-8 h-8 rounded-xl flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, rgba(99,179,237,0.2), rgba(167,139,250,0.2))', border: '1px solid rgba(99,179,237,0.3)' }}>
            <Zap size={15} style={{ color: '#63b3ed' }} />
          </div>
          <span className="text-sm font-bold tracking-widest uppercase" style={{ color: '#94a3b8' }}>
            Reach<span style={{ color: '#63b3ed' }}>Inbox</span>
          </span>
        </div>

        <div className="w-full max-w-sm animate-fade-up" style={{ animationDelay: '0.1s' }}>
          {/* Card */}
          <div className="rounded-2xl p-8 space-y-6 relative overflow-hidden"
            style={{
              background: 'rgba(255,255,255,0.03)',
              border: '1px solid rgba(255,255,255,0.08)',
              boxShadow: '0 32px 64px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.05)',
            }}>

            {/* Card glow */}
            <div className="absolute top-0 left-0 right-0 h-px"
              style={{ background: 'linear-gradient(90deg, transparent, rgba(99,179,237,0.4), rgba(167,139,250,0.4), transparent)' }} />

            <div>
              <h2 className="text-2xl font-bold mb-1" style={{ color: '#f1f5f9', letterSpacing: '-0.03em', fontFamily: "'Space Grotesk', sans-serif" }}>
                Welcome back
              </h2>
              <p className="text-sm" style={{ color: '#475569' }}>
                Sign in to access your command center
              </p>
            </div>

            {/* Google button */}
            <button
              id="google-login-btn"
              onClick={handleGoogleLogin}
              disabled={loading}
              className="w-full flex items-center justify-center gap-3 py-3.5 px-5 rounded-xl font-semibold text-sm transition-all duration-200 group"
              style={{
                background: 'rgba(255,255,255,0.06)',
                color: '#e2e8f0',
                border: '1px solid rgba(255,255,255,0.1)',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(255,255,255,0.09)';
                e.currentTarget.style.borderColor = 'rgba(99,179,237,0.3)';
                e.currentTarget.style.boxShadow = '0 0 20px rgba(99,179,237,0.1)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(255,255,255,0.06)';
                e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)';
                e.currentTarget.style.boxShadow = 'none';
              }}
            >
              {loading ? <LoadingSpinner size="sm" /> : <GoogleIcon />}
              {loading ? 'Authenticating...' : 'Continue with Google'}
              {!loading && <ArrowRight size={14} className="ml-auto opacity-40 group-hover:opacity-70 transition-opacity" />}
            </button>

            {/* Divider */}
            <div className="flex items-center gap-3">
              <div className="flex-1 h-px" style={{ background: 'rgba(255,255,255,0.06)' }} />
              <span className="text-xs font-medium" style={{ color: '#334155' }}>or</span>
              <div className="flex-1 h-px" style={{ background: 'rgba(255,255,255,0.06)' }} />
            </div>

            {/* Dev bypass */}
            <button
              onClick={() => { window.location.href = `${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/auth/dev-login`; }}
              className="w-full py-2.5 text-xs font-medium rounded-xl transition-all duration-200"
              style={{ color: '#334155', border: '1px solid rgba(255,255,255,0.05)' }}
              onMouseEnter={(e) => { e.currentTarget.style.color = '#475569'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)'; e.currentTarget.style.background = 'rgba(255,255,255,0.02)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.color = '#334155'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.05)'; e.currentTarget.style.background = 'transparent'; }}
            >
              Dev bypass (demo mode)
            </button>

            {/* Terms */}
            <p className="text-xs text-center leading-relaxed" style={{ color: '#1e293b' }}>
              By signing in you agree to our Terms of Service.
              <br />Your data is protected with industry-standard encryption.
            </p>
          </div>

          {/* Stats row below card */}
          <div className="grid grid-cols-3 gap-3 mt-4">
            {[
              { value: '99.9%', label: 'Uptime' },
              { value: '<50ms', label: 'Latency' },
              { value: '∞', label: 'Scale' },
            ].map(({ value, label }) => (
              <div key={label} className="text-center py-3 rounded-xl"
                style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)' }}>
                <div className="text-sm font-bold" style={{ color: '#63b3ed' }}>{value}</div>
                <div className="text-xs mt-0.5" style={{ color: '#334155' }}>{label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
