import { Crown, Menu, X } from 'lucide-react';
import React, { useState } from 'react';
import type { AppTab, UserProfile } from '../types/chess';
import { playButtonClickSound } from '../utils/sound';

interface NavbarProps {
  activeTab: AppTab;
  user: UserProfile | null;
  onNavigate: (tab: AppTab) => void;
}

const NAV_ITEMS: Array<{ id: AppTab; label: string }> = [
  { id: 'play', label: 'Play Now' },
  { id: 'academy', label: 'Learn Chess' },
  { id: 'practice', label: 'Practice' },
  { id: 'games', label: 'Games Hub' },
  { id: 'challenges', label: 'Challenges' },
  { id: 'settings', label: 'Settings' },
];

export const Navbar: React.FC<NavbarProps> = ({ activeTab, user, onNavigate }) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (tab: AppTab) => {
    playButtonClickSound();
    onNavigate(tab);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-purple-300/15 bg-[#080616]/95">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-lg px-1 py-1"
        >
          <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-300 via-amber-500 to-amber-700 flex items-center justify-center text-[#120a24] shadow-[0_0_18px_rgba(245,184,65,0.45)]">
            <Crown className="w-4 h-4" />
          </span>
          <span className="font-display text-lg sm:text-xl font-bold tracking-wider text-amber-100 whitespace-nowrap shrink-0">
            CHESSMASTER
          </span>
        </button>

        {/* Zone 2: Concise single-line text nav links */}
        <nav className="hidden lg:flex items-center gap-6 text-sm font-medium">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`relative py-1.5 whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded ${
                  active ? 'text-amber-300' : 'text-slate-300 hover:text-amber-200'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute left-0 right-0 -bottom-0.5 h-0.5 bg-gradient-to-r from-amber-400 to-purple-400 rounded-full" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Player Profile Button (Zero Sign-In) */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleNav('profile')}
            className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold gold-glow-btn transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
          >
            {user ? `${user.username} (${user.rating})` : 'Profile'}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label="Toggle navigation menu"
            className="lg:hidden p-2 rounded-lg border border-purple-300/20 text-slate-200 hover:bg-white/5"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-purple-300/15 bg-[#0b081d] px-4 py-4 space-y-2">
          <button
            type="button"
            onClick={() => handleNav('home')}
            className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium ${
              activeTab === 'home' ? 'bg-amber-400/15 text-amber-200' : 'text-slate-200 hover:bg-white/5'
            }`}
          >
            Homepage
          </button>
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium ${
                activeTab === item.id ? 'bg-amber-400/15 text-amber-200' : 'text-slate-200 hover:bg-white/5'
              }`}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => handleNav('multiplayer')}
            className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium ${
              activeTab === 'multiplayer' ? 'bg-amber-400/15 text-amber-200' : 'text-slate-200 hover:bg-white/5'
            }`}
          >
            Multiplayer Rooms
          </button>
          <button
            type="button"
            onClick={() => handleNav('profile')}
            className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold text-amber-300 bg-amber-400/10"
          >
            {user ? `Profile · ${user.username}` : 'Player Profile'}
          </button>
          <button
            type="button"
            onClick={() => handleNav('admin')}
            className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-purple-200 hover:bg-white/5"
          >
            Admin Console
          </button>
        </div>
      )}
    </header>
  );
};
