import { Outlet } from 'react-router-dom';
import { useState } from 'react';
import { PenSquare, Zap } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import ComposeModal from '../components/compose/ComposeModal.jsx';
import { UserMenu } from '../components/ui/UserMenu.jsx';
import FloatingDock from '../components/layout/FloatingDock.jsx';

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const [composeOpen, setComposeOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const initials = user?.name
    ? user.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()
    : '?';

  return (
    <div className="flex flex-col min-h-screen relative" style={{ background: '#060810' }}>

      {/* Background ambient glow */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(99,179,237,0.04) 0%, transparent 70%)', filter: 'blur(60px)' }} />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(167,139,250,0.04) 0%, transparent 70%)', filter: 'blur(60px)' }} />
      </div>

      {/* ── Top Bar ──────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-30 h-14 flex items-center justify-between px-6 flex-shrink-0"
        style={{
          background: 'rgba(6,8,16,0.85)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          borderBottom: '1px solid rgba(255,255,255,0.05)',
          boxShadow: '0 1px 0 rgba(99,179,237,0.06)',
        }}>

        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-lg flex items-center justify-center"
            style={{
              background: 'linear-gradient(135deg, rgba(99,179,237,0.2), rgba(167,139,250,0.2))',
              border: '1px solid rgba(99,179,237,0.3)',
              boxShadow: '0 0 12px rgba(99,179,237,0.15)',
            }}>
            <Zap size={13} style={{ color: '#63b3ed' }} />
          </div>
          <span className="text-sm font-bold tracking-widest uppercase" style={{ color: '#475569' }}>
            Reach<span style={{ color: '#63b3ed', textShadow: '0 0 10px rgba(99,179,237,0.5)' }}>Inbox</span>
          </span>
        </div>

        {/* Right actions */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setComposeOpen(true)}
            className="btn-primary !text-xs !py-1.5 !px-3"
          >
            <PenSquare size={12} />
            Compose
          </button>

          <div className="relative">
            <button
              onClick={() => setUserMenuOpen((v) => !v)}
              className="w-8 h-8 rounded-full flex items-center justify-center overflow-hidden transition-all duration-200"
              style={{
                border: '2px solid rgba(99,179,237,0.2)',
                boxShadow: userMenuOpen ? '0 0 12px rgba(99,179,237,0.3)' : 'none',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'rgba(99,179,237,0.4)'; e.currentTarget.style.boxShadow = '0 0 12px rgba(99,179,237,0.2)'; }}
              onMouseLeave={(e) => { if (!userMenuOpen) { e.currentTarget.style.borderColor = 'rgba(99,179,237,0.2)'; e.currentTarget.style.boxShadow = 'none'; } }}
            >
              {user?.avatar ? (
                <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
              ) : (
                <span className="text-xs font-bold" style={{ color: '#63b3ed' }}>{initials}</span>
              )}
            </button>
            {userMenuOpen && (
              <UserMenu user={user} logout={logout} onClose={() => setUserMenuOpen(false)} />
            )}
          </div>
        </div>
      </header>

      {/* ── Main content ─────────────────────────────────────────────────── */}
      <main className="flex-1 w-full max-w-7xl mx-auto p-6 md:p-8 pb-32 animate-fade-in relative z-10">
        <Outlet />
      </main>

      <FloatingDock />
      {composeOpen && <ComposeModal onClose={() => setComposeOpen(false)} />}
    </div>
  );
}
