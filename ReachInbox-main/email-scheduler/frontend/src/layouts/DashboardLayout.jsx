import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import {
  LayoutDashboard, Clock, CheckCircle, Search, Settings,
  Mail, Menu, X, Zap, Users, Layers, Database,
  ChevronLeft, ChevronRight, Bell, PenSquare,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import ComposeModal from '../components/compose/ComposeModal.jsx';
import { UserMenu } from '../components/ui/UserMenu.jsx';
import { motion, AnimatePresence } from 'framer-motion';

const NAV_PRIMARY = [
  { to: '/dashboard',           label: 'Overview',    icon: LayoutDashboard, end: true },
  { to: '/dashboard/scheduled', label: 'Emails',      icon: Mail },
  { to: '/dashboard/sent',      label: 'Sent',        icon: CheckCircle },
  { to: '/dashboard/campaigns', label: 'Campaigns',   icon: Layers },
  { to: '/dashboard/senders',   label: 'Senders',     icon: Users },
  { to: '/dashboard/queue',     label: 'Queue',       icon: Database },
  { to: '/dashboard/search',    label: 'Search',      icon: Search },
];

const NAV_SECONDARY = [
  { to: '/dashboard/settings',  label: 'Settings',   icon: Settings },
];

function SidebarLink({ to, label, icon: Icon, end, collapsed }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
      title={collapsed ? label : undefined}
    >
      <Icon size={16} className="flex-shrink-0" />
      <AnimatePresence>
        {!collapsed && (
          <motion.span
            initial={{ opacity: 0, width: 0 }}
            animate={{ opacity: 1, width: 'auto' }}
            exit={{ opacity: 0, width: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden whitespace-nowrap"
          >
            {label}
          </motion.span>
        )}
      </AnimatePresence>
    </NavLink>
  );
}

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [composeOpen, setComposeOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const initials = user?.name
    ? user.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()
    : '?';

  const sidebarWidth = collapsed ? 'w-16' : 'w-56';

  return (
    <div className="flex min-h-screen" style={{ background: '#050507' }}>

      {/* ── Sidebar ───────────────────────────────────────────────────────── */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col transition-all duration-300
                    lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
                    ${sidebarWidth}`}
        style={{
          background: '#09090C',
          borderRight: '1px solid rgba(255,255,255,0.06)',
        }}
      >
        {/* Logo */}
        <div className={`flex items-center border-b h-14 flex-shrink-0 transition-all duration-300 ${collapsed ? 'px-3 justify-center' : 'px-4 gap-2.5'}`}
          style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
          <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
            style={{ background: 'linear-gradient(135deg, #7c3aed, #6d28d9)', boxShadow: '0 0 12px rgba(124,58,237,0.4)' }}>
            <Zap size={14} className="text-white" />
          </div>
          <AnimatePresence>
            {!collapsed && (
              <motion.div
                initial={{ opacity: 0, width: 0 }}
                animate={{ opacity: 1, width: 'auto' }}
                exit={{ opacity: 0, width: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <span className="text-sm font-bold text-white tracking-tight whitespace-nowrap">
                  REACH<span className="text-brand-400">INBOX</span>
                </span>
              </motion.div>
            )}
          </AnimatePresence>
          {/* Mobile close */}
          <button className="ml-auto lg:hidden text-zinc-500 hover:text-white" onClick={() => setSidebarOpen(false)}>
            <X size={16} />
          </button>
        </div>

        {/* Compose button */}
        <div className={`px-2.5 pt-3 pb-2 flex-shrink-0`}>
          <button
            id="compose-email-btn"
            onClick={() => { setComposeOpen(true); setSidebarOpen(false); }}
            className={`btn-primary w-full !rounded-xl justify-center transition-all duration-300 ${collapsed ? '!px-0 !py-2.5' : ''}`}
            title={collapsed ? 'Compose' : undefined}
          >
            <PenSquare size={14} className="flex-shrink-0" />
            <AnimatePresence>
              {!collapsed && (
                <motion.span
                  initial={{ opacity: 0, width: 0 }}
                  animate={{ opacity: 1, width: 'auto' }}
                  exit={{ opacity: 0, width: 0 }}
                  className="overflow-hidden whitespace-nowrap text-xs"
                >
                  Compose
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-2 py-2 space-y-0.5 overflow-y-auto overflow-x-hidden">
          {NAV_PRIMARY.map((item) => (
            <SidebarLink key={item.to} {...item} collapsed={collapsed} onClick={() => setSidebarOpen(false)} />
          ))}

          <div className="section-divider my-2" />

          {NAV_SECONDARY.map((item) => (
            <SidebarLink key={item.to} {...item} collapsed={collapsed} onClick={() => setSidebarOpen(false)} />
          ))}
        </nav>

        {/* User info at bottom */}
        <div className={`border-t px-2.5 py-3 flex-shrink-0`} style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
          <div className={`flex items-center gap-2.5 ${collapsed ? 'justify-center' : ''}`}>
            {user?.avatar ? (
              <img src={user.avatar} alt={user.name} className="w-7 h-7 rounded-full object-cover flex-shrink-0 ring-1 ring-white/10" />
            ) : (
              <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-brand-300 bg-brand-500/15 border border-brand-500/20 flex-shrink-0">
                {initials}
              </div>
            )}
            <AnimatePresence>
              {!collapsed && (
                <motion.div
                  initial={{ opacity: 0, width: 0 }}
                  animate={{ opacity: 1, width: 'auto' }}
                  exit={{ opacity: 0, width: 0 }}
                  className="overflow-hidden flex-1 min-w-0"
                >
                  <p className="text-xs font-semibold text-zinc-200 truncate">{user?.name}</p>
                  <p className="text-2xs text-zinc-600 truncate">{user?.email}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Collapse toggle (desktop only) */}
        <button
          onClick={() => setCollapsed((c) => !c)}
          className="hidden lg:flex absolute -right-3 top-16 w-6 h-6 rounded-full items-center justify-center
                     border border-white/10 bg-surface-100 text-zinc-500 hover:text-zinc-200
                     hover:border-white/20 transition-all z-10"
        >
          {collapsed ? <ChevronRight size={12} /> : <ChevronLeft size={12} />}
        </button>
      </aside>

      {/* Mobile overlay */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            className="fixed inset-0 z-40 lg:hidden"
            style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSidebarOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* ── Main Content ─────────────────────────────────────────────────── */}
      <div className={`flex-1 flex flex-col min-h-screen transition-all duration-300 ${collapsed ? 'lg:ml-16' : 'lg:ml-56'}`}>

        {/* Top bar */}
        <header
          className="sticky top-0 z-30 h-14 flex items-center px-5 gap-3 flex-shrink-0"
          style={{
            background: 'rgba(5,5,7,0.85)',
            backdropFilter: 'blur(16px)',
            borderBottom: '1px solid rgba(255,255,255,0.06)',
          }}
        >
          {/* Mobile hamburger */}
          <button className="lg:hidden text-zinc-500 hover:text-white transition-colors" onClick={() => setSidebarOpen(true)}>
            <Menu size={18} />
          </button>

          <div className="flex-1" />

          {/* Right actions */}
          <div className="flex items-center gap-2">
            {/* Compose (topbar, desktop) */}
            <button
              onClick={() => setComposeOpen(true)}
              className="hidden sm:flex btn-primary !text-xs !py-1.5 !px-3"
            >
              <PenSquare size={13} />
              Compose
            </button>

            {/* Notification bell (decorative) */}
            <button className="btn-ghost !p-2 relative">
              <Bell size={15} />
            </button>

            {/* User avatar */}
            <div className="relative">
              <button
                onClick={() => setUserMenuOpen((v) => !v)}
                className="flex items-center gap-2 hover:bg-white/5 rounded-xl px-2 py-1.5 transition-all"
                aria-label="User menu"
              >
                {user?.avatar ? (
                  <img src={user.avatar} alt={user.name} className="w-7 h-7 rounded-full object-cover ring-1 ring-white/10" />
                ) : (
                  <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-brand-300 bg-brand-500/15 border border-brand-500/20">
                    {initials}
                  </div>
                )}
                <span className="hidden md:block text-xs font-medium text-zinc-400 max-w-[100px] truncate">
                  {user?.name?.split(' ')[0]}
                </span>
              </button>

              {userMenuOpen && (
                <UserMenu user={user} logout={logout} onClose={() => setUserMenuOpen(false)} />
              )}
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 p-5 md:p-6 animate-fade-in">
          <Outlet />
        </main>
      </div>

      {/* Compose modal */}
      {composeOpen && <ComposeModal onClose={() => setComposeOpen(false)} />}
    </div>
  );
}
