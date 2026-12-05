import { ArrowRight, Crown, Sparkles, Swords } from 'lucide-react';
import React, { useState } from 'react';
import type { UserProfile } from '../types/chess';
import { apiFetch } from '../utils/api';
import { playButtonClickSound } from '../utils/sound';

interface PlayerEntryViewProps {
  initialUsername?: string;
  onComplete: (user: UserProfile | null) => void;
}

export const PlayerEntryView: React.FC<PlayerEntryViewProps> = ({
  initialUsername = '',
  onComplete,
}) => {
  const [username, setUsername] = useState(
    initialUsername && initialUsername !== 'ChessMaster Player' ? initialUsername : ''
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const finishEntry = async (chosenName: string) => {
    setSubmitting(true);
    setError(null);
    playButtonClickSound();

    try {
      const res = await apiFetch<{ user: UserProfile }>('/api/profile', {
        method: 'PATCH',
        body: JSON.stringify({ username: chosenName }),
      });
      try {
        window.localStorage.setItem('chessmaster_entered_v1', '1');
      } catch {
        // Ignore storage errors
      }
      onComplete(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save username.');
      setSubmitting(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = username.trim();
    if (!trimmed) {
      finishEntry('ChessMaster Player');
      return;
    }
    if (trimmed.length < 2 || trimmed.length > 28) {
      setError('Please enter a username between 2 and 28 characters.');
      return;
    }
    finishEntry(trimmed);
  };

  const handleGuestContinue = () => {
    finishEntry('ChessMaster Player');
  };

  return (
    <div className="min-h-screen royal-canvas flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md glass-panel rounded-3xl p-7 sm:p-9 space-y-6 border border-purple-300/25 shadow-[0_24px_80px_rgba(10,6,28,0.85)]">
        <div className="text-center space-y-3">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-amber-300 via-amber-500 to-amber-700 flex items-center justify-center text-[#120a24] shadow-[0_0_28px_rgba(245,184,65,0.45)]">
            <Crown className="w-7 h-7" />
          </div>

          <div className="space-y-1">
            <p className="text-xs font-semibold tracking-wider text-amber-300">
              LEARN. PRACTISE. THINK. MASTER CHESS.
            </p>
            <h1 className="font-display text-3xl font-bold text-white tracking-wide">
              CHESSMASTER
            </h1>
            <p className="text-sm text-slate-300">
              Enter your player username to jump straight into the 3D chessboard, academy lessons, and unlimited piece practice.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="player-username-input" className="text-xs font-semibold text-amber-200">
              Username
            </label>
            <input
              id="player-username-input"
              type="text"
              autoFocus
              maxLength={28}
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                if (error) setError(null);
              }}
              placeholder="e.g. KnightMaster, Alex, GrandRook"
              className="w-full bg-[#090717] border border-purple-300/25 rounded-xl px-4 py-3 text-base text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
            />
          </div>

          {error && (
            <p className="text-xs text-rose-300 bg-rose-500/15 border border-rose-400/35 rounded-xl px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 px-5 rounded-xl gold-glow-btn text-sm sm:text-base font-semibold inline-flex items-center justify-center gap-2 transition-transform active:scale-95 disabled:opacity-60"
          >
            <Swords className="w-4 h-4" />
            {submitting ? 'Entering Arena...' : 'Continue'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="pt-2 border-t border-purple-300/15 flex flex-col items-center gap-2 text-center">
          <button
            type="button"
            disabled={submitting}
            onClick={handleGuestContinue}
            className="text-xs font-medium text-purple-200 hover:text-amber-300 transition-colors"
          >
            Continue without entering a name
          </button>
          <p className="text-[11px] text-slate-400 inline-flex items-center gap-1.5">
            <Sparkles className="w-3 h-3 text-amber-300" />
            Instant access · No email, password, or verification required
          </p>
        </div>
      </div>
    </div>
  );
};
