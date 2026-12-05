import { BookOpen, ChevronRight, Gamepad2, Infinity as InfinityIcon, Trophy } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { GAMES_HUB_CATALOG } from '../data/gamesAcademy';
import type { GameId, UserProfile } from '../types/chess';
import { playButtonClickSound } from '../utils/sound';
import { GameShell } from './games/GameShell';

interface GamesHubViewProps {
  user: UserProfile | null;
  initialGameId?: GameId | null;
  onUserUpdated: (user: UserProfile | null) => void;
}

export const GamesHubView: React.FC<GamesHubViewProps> = ({
  user,
  initialGameId = null,
  onUserUpdated,
}) => {
  const [selectedGameId, setSelectedGameId] = useState<GameId | null>(initialGameId);
  const [initialSubTab, setInitialSubTab] = useState<'overview' | 'play' | 'academy' | 'practice'>('overview');

  useEffect(() => {
    if (initialGameId) setSelectedGameId(initialGameId);
  }, [initialGameId]);

  const activeGame = selectedGameId
    ? GAMES_HUB_CATALOG.find((g) => g.id === selectedGameId) || null
    : null;

  if (activeGame) {
    return (
      <GameShell
        game={activeGame}
        user={user}
        initialSubTab={initialSubTab}
        onUserUpdated={onUserUpdated}
        onBackToHub={() => {
          setSelectedGameId(null);
          setInitialSubTab('overview');
        }}
      />
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-amber-300">
            5 Complete In-App Board Games · Separate Academies & Unlimited Practice
          </p>
          <h1 className="font-display text-2xl sm:text-4xl font-bold text-white">
            CHESSMASTER Games Hub
          </h1>
          <p className="text-sm text-slate-300 max-w-2xl">
            Every title opens inside CHESSMASTER with its own playable board, AI or local multiplayer modes, beginner instructions, Learning Academy, interactive practice drills, and saved progress.
          </p>
        </div>

        <div className="glass-panel rounded-2xl px-4 py-3 flex items-center gap-3 self-start">
          <Trophy className="w-5 h-5 text-amber-300" />
          <div className="text-xs">
            <p className="text-slate-400">Player</p>
            <p className="font-semibold text-white">{user?.username || 'ChessMaster Player'}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {GAMES_HUB_CATALOG.map((game) => {
          const doneLessons = game.lessons.filter((l) => user?.completedLessons.includes(l.id)).length;
          const donePractice = game.practices.filter((p) => user?.solvedPuzzles.includes(p.id)).length;
          const total = game.lessons.length + game.practices.length;
          const done = doneLessons + donePractice;
          const pct = total > 0 ? Math.round((done / total) * 100) : 0;

          return (
            <article
              key={game.id}
              className="glass-panel rounded-3xl p-6 flex flex-col justify-between space-y-5 transition-transform duration-200 hover:-translate-y-1"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div
                    className="h-2 w-16 rounded-full"
                    style={{ background: `linear-gradient(90deg, ${game.accentFrom}, ${game.accentTo})` }}
                  />
                  <span className="text-xs font-mono-tabular text-amber-300">
                    {pct}% Mastered
                  </span>
                </div>

                <div>
                  <p className="text-xs font-medium text-amber-200/80">{game.subtitle}</p>
                  <h2 className="font-display text-2xl font-bold text-white mt-0.5">{game.title}</h2>
                  <p className="text-sm text-slate-300 leading-relaxed mt-2">{game.tagline}</p>
                </div>

                <div className="space-y-1.5 text-xs text-slate-400">
                  <p>{game.playersBadge} · {game.modesBadge}</p>
                  <div className="h-1.5 rounded-full bg-[#090717] overflow-hidden border border-purple-300/15">
                    <div
                      className="h-full transition-all duration-300"
                      style={{
                        width: `${pct}%`,
                        background: `linear-gradient(90deg, ${game.accentFrom}, ${game.accentTo})`,
                      }}
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    playButtonClickSound();
                    setInitialSubTab('overview');
                    setSelectedGameId(game.id);
                  }}
                  className="w-full py-2.5 px-4 rounded-xl gold-glow-btn text-sm font-semibold inline-flex items-center justify-center gap-2"
                >
                  <Gamepad2 className="w-4 h-4" />
                  Open {game.title}
                  <ChevronRight className="w-4 h-4" />
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      playButtonClickSound();
                      setInitialSubTab('academy');
                      setSelectedGameId(game.id);
                    }}
                    className="py-2 px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-purple-300/20 text-xs font-medium text-slate-200 inline-flex items-center justify-center gap-1.5"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-amber-300" />
                    Academy
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playButtonClickSound();
                      setInitialSubTab('practice');
                      setSelectedGameId(game.id);
                    }}
                    className="py-2 px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-purple-300/20 text-xs font-medium text-slate-200 inline-flex items-center justify-center gap-1.5"
                  >
                    <InfinityIcon className="w-3.5 h-3.5 text-emerald-300" />
                    Practice
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
