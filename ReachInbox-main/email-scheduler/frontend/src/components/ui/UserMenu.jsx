import { useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Settings, LogOut, User, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export function UserMenu({ user, logout, onClose }) {
  const ref = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) onClose();
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [onClose]);

  const initials = user?.name
    ? user.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()
    : '?';

  return (
    <AnimatePresence>
      <motion.div
        ref={ref}
        className="absolute right-0 top-full mt-2 w-64 z-50"
        style={{
          background: '#0F1014',
          border: '1px solid rgba(255,255,255,0.1)',
          borderRadius: '16px',
          boxShadow: '0 20px 48px rgba(0,0,0,0.7), 0 0 0 1px rgba(255,255,255,0.06)',
        }}
        initial={{ opacity: 0, scale: 0.96, y: -8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: -8 }}
        transition={{ duration: 0.18, ease: [0.4, 0, 0.2, 1] }}
      >
        {/* User info header */}
        <div className="px-4 py-3.5 border-b border-white/7">
          <div className="flex items-center gap-3">
            {user?.avatar ? (
              <img src={user.avatar} alt={user.name} className="w-9 h-9 rounded-full object-cover ring-1 ring-white/10" />
            ) : (
              <div className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold text-brand-300 bg-brand-500/15 border border-brand-500/20 flex-shrink-0">
                {initials}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-sm font-semibold text-zinc-100 truncate">{user?.name}</p>
              <p className="text-xs text-zinc-500 truncate">{user?.email}</p>
            </div>
          </div>
        </div>

        {/* Menu items */}
        <div className="p-1.5">
          <MenuButton
            icon={Settings}
            label="Settings"
            onClick={() => { navigate('/dashboard/settings'); onClose(); }}
          />
          <div className="h-px bg-white/5 my-1" />
          <MenuButton
            icon={LogOut}
            label="Log out"
            onClick={logout}
            danger
          />
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

function MenuButton({ icon: Icon, label, onClick, danger }) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all group ${
        danger
          ? 'text-red-400 hover:bg-red-500/8 hover:text-red-300'
          : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-200'
      }`}
    >
      <Icon size={14} className="flex-shrink-0" />
      {label}
    </button>
  );
}
