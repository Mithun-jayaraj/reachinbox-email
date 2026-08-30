import { motion, AnimatePresence } from 'framer-motion';
import { NavLink } from 'react-router-dom';
import { Home, Users, Send, Clock, Search, Settings, Zap } from 'lucide-react';

const navItems = [
  { icon: Home,     label: 'Dashboard', path: '/dashboard',            exact: true,  color: '99,179,237' },
  { icon: Send,     label: 'Campaigns', path: '/dashboard/campaigns',  exact: false, color: '167,139,250' },
  { icon: Users,    label: 'Senders',   path: '/dashboard/senders',    exact: false, color: '34,211,238' },
  { icon: Zap,      label: 'Queue',     path: '/dashboard/queue',      exact: false, color: '251,191,36' },
  { icon: Search,   label: 'Search',    path: '/dashboard/search',     exact: false, color: '52,211,153' },
  { icon: Settings, label: 'Settings',  path: '/dashboard/settings',   exact: false, color: '100,116,139' },
];

export default function FloatingDock() {
  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 pointer-events-none">
      <motion.div
        initial={{ y: 60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', damping: 28, stiffness: 280, delay: 0.15 }}
        className="pointer-events-auto flex items-center gap-1 p-2 rounded-2xl relative"
        style={{
          background: 'rgba(255,255,255,0.04)',
          backdropFilter: 'blur(32px)',
          WebkitBackdropFilter: 'blur(32px)',
          border: '1px solid rgba(255,255,255,0.08)',
          boxShadow: '0 8px 32px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.04), inset 0 1px 0 rgba(255,255,255,0.06)',
        }}
      >
        {/* Top shimmer line */}
        <div className="absolute top-0 left-4 right-4 h-px rounded-full"
          style={{ background: 'linear-gradient(90deg, transparent, rgba(99,179,237,0.3), rgba(167,139,250,0.3), transparent)' }} />

        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.exact}
            className={({ isActive }) => `
              group relative flex flex-col items-center justify-center w-12 h-12 rounded-xl transition-all duration-200
              ${isActive ? '' : ''}
            `}
            style={({ isActive }) => isActive ? {
              background: `rgba(${item.color},0.12)`,
              border: `1px solid rgba(${item.color},0.25)`,
              boxShadow: `0 0 16px rgba(${item.color},0.15)`,
            } : {
              background: 'transparent',
              border: '1px solid transparent',
            }}
          >
            {({ isActive }) => (
              <>
                <motion.div
                  whileHover={{ scale: 1.15, y: -2 }}
                  whileTap={{ scale: 0.9 }}
                  style={{ color: isActive ? `rgb(${item.color})` : '#475569' }}
                  className="transition-colors duration-200 group-hover:text-slate-300"
                >
                  <item.icon
                    size={18}
                    strokeWidth={isActive ? 2.5 : 2}
                    style={{ filter: isActive ? `drop-shadow(0 0 6px rgba(${item.color},0.7))` : 'none' }}
                  />
                </motion.div>

                {/* Tooltip */}
                <div className="absolute -top-11 scale-0 opacity-0 group-hover:scale-100 group-hover:opacity-100 transition-all duration-200 pointer-events-none">
                  <div className="px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap"
                    style={{
                      background: 'rgba(255,255,255,0.06)',
                      border: '1px solid rgba(255,255,255,0.1)',
                      color: '#cbd5e1',
                      backdropFilter: 'blur(16px)',
                      boxShadow: '0 4px 16px rgba(0,0,0,0.4)',
                    }}>
                    {item.label}
                  </div>
                  {/* Arrow */}
                  <div className="absolute left-1/2 -bottom-1 -translate-x-1/2 w-2 h-2 rotate-45"
                    style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', borderTop: 'none', borderLeft: 'none' }} />
                </div>

                {/* Active indicator */}
                <AnimatePresence>
                  {isActive && (
                    <motion.div
                      layoutId="dock-indicator"
                      className="absolute -bottom-1 w-1 h-1 rounded-full"
                      style={{ background: `rgb(${item.color})`, boxShadow: `0 0 8px rgba(${item.color},0.8)` }}
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      exit={{ scale: 0 }}
                      transition={{ type: 'spring', stiffness: 400, damping: 25 }}
                    />
                  )}
                </AnimatePresence>
              </>
            )}
          </NavLink>
        ))}
      </motion.div>
    </div>
  );
}
