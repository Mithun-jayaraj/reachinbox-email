import { useState, useEffect, useRef } from 'react';
import { authService } from '../services/index.js';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { Zap, Mail, Shield, Search } from 'lucide-react';
import { LoadingSpinner } from '../components/ui/LoadingSpinner.jsx';

// Animated background nodes
function NetworkBackground() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animFrame;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    // Nodes
    const nodes = Array.from({ length: 28 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 0.25,
      vy: (Math.random() - 0.5) * 0.25,
      r: Math.random() * 2 + 1,
      opacity: Math.random() * 0.4 + 0.1,
    }));

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Move nodes
      nodes.forEach((n) => {
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < 0 || n.x > canvas.width) n.vx *= -1;
        if (n.y < 0 || n.y > canvas.height) n.vy *= -1;
      });

      // Draw edges
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const dx = nodes[i].x - nodes[j].x;
          const dy = nodes[i].y - nodes[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 160) {
            const alpha = (1 - dist / 160) * 0.08;
            ctx.beginPath();
            ctx.strokeStyle = `rgba(124, 58, 237, ${alpha})`;
            ctx.lineWidth = 0.75;
            ctx.moveTo(nodes[i].x, nodes[i].y);
            ctx.lineTo(nodes[j].x, nodes[j].y);
            ctx.stroke();
          }
        }
      }

      // Draw nodes
      nodes.forEach((n) => {
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(139, 92, 246, ${n.opacity})`;
        ctx.fill();
      });

      animFrame = requestAnimationFrame(draw);
    };
    draw();

    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(animFrame);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 pointer-events-none"
      style={{ opacity: 0.6 }}
    />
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
  { icon: Mail,   title: 'BullMQ Queues',     desc: 'Durable, retryable email delivery at scale' },
  { icon: Shield, title: 'Idempotent sends',  desc: 'No duplicate emails on retry or restart' },
  { icon: Search, title: 'Elasticsearch',     desc: 'Instant full-text search across all emails' },
];

export default function LoginPage() {
  const [params] = useSearchParams();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (params.get('error')) {
      toast.error('Authentication failed. Please try again.');
    }
  }, [params]);

  const handleGoogleLogin = () => {
    setLoading(true);
    window.location.href = authService.getGoogleLoginUrl();
  };

  return (
    <div
      className="min-h-screen flex relative overflow-hidden"
      style={{ background: '#050507' }}
    >
      {/* Animated background */}
      <NetworkBackground />

      {/* Subtle radial glows */}
      <div className="absolute top-0 left-1/3 w-96 h-96 rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(124,58,237,0.06) 0%, transparent 70%)' }} />
      <div className="absolute bottom-0 right-1/4 w-80 h-80 rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(59,130,246,0.05) 0%, transparent 70%)' }} />

      {/* Left panel — branding */}
      <div className="hidden lg:flex flex-col justify-between flex-1 px-16 py-12 relative z-10">
        {/* Logo */}
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: 'linear-gradient(135deg, #7c3aed, #6d28d9)', boxShadow: '0 0 16px rgba(124,58,237,0.4)' }}>
            <Zap size={15} className="text-white" />
          </div>
          <span className="text-base font-bold text-white tracking-tight">
            REACH<span style={{ color: '#c4b5fd' }}>INBOX</span>
          </span>
        </div>

        {/* Main copy */}
        <div className="space-y-6 max-w-lg animate-fade-up">
          <h1 className="text-5xl font-bold text-white leading-tight" style={{ letterSpacing: '-0.04em' }}>
            Your intelligent<br />
            <span style={{ background: 'linear-gradient(135deg, #c4b5fd, #7c3aed)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              email infrastructure.
            </span>
          </h1>
          <p className="text-lg text-zinc-500 leading-relaxed">
            Schedule, automate, and monitor outbound email at scale —
            with real-time queue visibility and intelligent rate limiting.
          </p>

          {/* Feature list */}
          <div className="space-y-3 pt-2">
            {FEATURES.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="flex items-start gap-3">
                <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5"
                  style={{ background: 'rgba(124,58,237,0.12)', border: '1px solid rgba(124,58,237,0.2)' }}>
                  <Icon size={13} className="text-brand-400" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-zinc-300">{title}</p>
                  <p className="text-xs text-zinc-600 mt-0.5">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom disclaimer */}
        <p className="text-xs text-zinc-700">
          © 2026 ReachInbox · Email Infrastructure Platform
        </p>
      </div>

      {/* Right panel — login */}
      <div className="flex flex-col items-center justify-center w-full lg:w-[480px] px-8 py-12 relative z-10 flex-shrink-0"
        style={{ borderLeft: '1px solid rgba(255,255,255,0.05)' }}>

        {/* Mobile logo */}
        <div className="flex items-center gap-2 mb-10 lg:hidden">
          <div className="w-8 h-8 rounded-xl flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, #7c3aed, #6d28d9)' }}>
            <Zap size={15} className="text-white" />
          </div>
          <span className="text-base font-bold text-white">REACH<span style={{ color: '#c4b5fd' }}>INBOX</span></span>
        </div>

        <div className="w-full max-w-sm animate-fade-up">
          {/* Card */}
          <div
            className="rounded-2xl p-8 space-y-5"
            style={{
              background: '#0F1014',
              border: '1px solid rgba(255,255,255,0.08)',
              boxShadow: '0 25px 60px rgba(0,0,0,0.6)',
            }}
          >
            <div>
              <h2 className="text-xl font-bold text-white mb-1" style={{ letterSpacing: '-0.02em' }}>
                Welcome back
              </h2>
              <p className="text-sm text-zinc-500">
                Sign in to access your command center
              </p>
            </div>

            {/* Google button */}
            <button
              id="google-login-btn"
              onClick={handleGoogleLogin}
              disabled={loading}
              className="w-full flex items-center justify-center gap-3 py-3 px-5 rounded-xl font-semibold text-sm
                         transition-all duration-200 hover:shadow-lg active:scale-98"
              style={{
                background: '#fff',
                color: '#1a1a1a',
                border: '1px solid rgba(0,0,0,0.08)',
              }}
              onMouseEnter={(e) => e.currentTarget.style.background = '#f9f9f9'}
              onMouseLeave={(e) => e.currentTarget.style.background = '#fff'}
            >
              {loading ? <LoadingSpinner size="sm" /> : <GoogleIcon />}
              {loading ? 'Authenticating...' : 'Continue with Google'}
            </button>

            {/* Divider */}
            <div className="flex items-center gap-3">
              <div className="flex-1 h-px" style={{ background: 'rgba(255,255,255,0.06)' }} />
              <span className="text-xs text-zinc-700">or</span>
              <div className="flex-1 h-px" style={{ background: 'rgba(255,255,255,0.06)' }} />
            </div>

            {/* Dev bypass */}
            <button
              onClick={() => { window.location.href = `${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/auth/dev-login`; }}
              className="w-full py-2.5 text-xs text-zinc-600 hover:text-zinc-400 transition-colors
                         rounded-xl border border-white/5 hover:border-white/10 hover:bg-white/3"
            >
              Dev bypass (demo mode)
            </button>

            {/* Terms */}
            <p className="text-xs text-zinc-700 text-center leading-relaxed">
              By signing in you agree to our Terms of Service.
              <br />Your data is protected with industry-standard encryption.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
