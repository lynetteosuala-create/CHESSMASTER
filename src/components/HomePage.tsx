import { Chess } from 'chess.js';
import {
  Award,
  BookOpen,
  Bot,
  ChevronRight,
  Crown,
  Flame,
  Gamepad2,
  Infinity as InfinityIcon,
  RotateCcw,
  Swords,
  Trophy,
  Users,
} from 'lucide-react';
import React, { Suspense, lazy, useRef, useState } from 'react';
import { GAMES_HUB_SPOTLIGHT } from '../data/gamesMeta';
import type { AppTab, GameId, PlatformSettings, UserProfile } from '../types/chess';
import { playButtonClickSound, playMoveSound } from '../utils/sound';

const ChessBoard3D = lazy(() =>
  import('./ChessBoard3D').then((m) => ({ default: m.ChessBoard3D }))
);

interface HomePageProps {
  user: UserProfile | null;
  settings: PlatformSettings;
  onNavigate: (
    tab: AppTab,
    extra?: { challengeFilter?: string; playMode?: 'ai' | 'local' | 'online'; gameId?: GameId }
  ) => void;
}

const PIECES_IMG = '/src/assets/images/academy_chess_pieces_1795526390447.jpg';
const SPECIAL_IMG = '/src/assets/images/academy_special_moves_1795526391213.jpg';
const PUZZLE_IMG = '/src/assets/images/challenges_arena_1795526390884.jpg';
const CLUB_IMG = '/src/assets/images/multiplayer_club_1795526392166.jpg';

const SafeImg: React.FC<{
  src: string;
  alt: string;
  className?: string;
  fallbackTitle: string;
}> = ({ src, alt, className = '', fallbackTitle }) => {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#1f1646] via-[#130e2e] to-[#0a071a] text-amber-200/80 ${className}`}
      >
        <Crown className="w-10 h-10 mb-2 text-amber-400/70" />
        <span className="text-xs font-medium tracking-wide">{fallbackTitle}</span>
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};

export const HomePage: React.FC<HomePageProps> = ({ user, settings, onNavigate }) => {
  const heroChessRef = useRef(new Chess());
  const [heroFen, setHeroFen] = useState(heroChessRef.current.fen());
  const [heroLastMove, setHeroLastMove] = useState<{ from: string; to: string } | null>(null);

  const handleHeroMove = ({
    from,
    to,
    promotion,
  }: {
    from: string;
    to: string;
    promotion?: 'q' | 'r' | 'b' | 'n';
  }) => {
    try {
      const m = heroChessRef.current.move({ from, to, promotion });
      if (!m) return false;
      setHeroFen(heroChessRef.current.fen());
      setHeroLastMove({ from: m.from, to: m.to });
      playMoveSound(m.captured ? 'capture' : 'move');
      return true;
    } catch {
      return false;
    }
  };

  const resetHeroBoard = () => {
    playButtonClickSound();
    heroChessRef.current = new Chess();
    setHeroFen(heroChessRef.current.fen());
    setHeroLastMove(null);
  };

  const featureCards: Array<{
    title: string;
    subtitle: string;
    meta: string;
    image?: string;
    icon: React.ReactNode;
    actionLabel: string;
    onClick: () => void;
  }> = [
    {
      title: 'Chess Learning Academy',
      subtitle:
        'Start at Lesson 1, master all six Piece Academies (Pawn, Rook, Knight, Bishop, Queen, King), special moves, openings, and strategy.',
      meta: '32 Interactive 3D Lessons · AI Tutor Included',
      image: PIECES_IMG,
      icon: <BookOpen className="w-5 h-5 text-amber-300" />,
      actionLabel: 'Open Academy',
      onClick: () => onNavigate('academy'),
    },
    {
      title: 'Unlimited Piece Practice',
      subtitle:
        'Practise every single piece—King, Queen, Rook, Bishop, Knight, Pawn—with endless dynamic 3D drills, sandbox mode, and plain-English mistake feedback.',
      meta: 'Endless Practice · Zero Attempt Limits',
      image: SPECIAL_IMG,
      icon: <InfinityIcon className="w-5 h-5 text-amber-300" />,
      actionLabel: 'Start Practice',
      onClick: () => onNavigate('practice'),
    },
    {
      title: 'AI Chess & Online Multiplayer',
      subtitle:
        'Challenge 5 AI levels with distinct personalities on our 3D chessboard, play 2-Player Local, or battle real opponents via WebSocket rooms with inline Link Previews.',
      meta: 'Full FIDE Rules · Chess Clocks · 3D Orbit & Zoom',
      image: CLUB_IMG,
      icon: <Swords className="w-5 h-5 text-amber-300" />,
      actionLabel: 'Play Now',
      onClick: () => onNavigate('play'),
    },
    {
      title: '5-Game Board Gaming Hub',
      subtitle:
        'Jump into Ludo, Monopoly Estate, Grand Checkers, Tic-Tac-Toe, and Snakes & Ladders—each with its own game board, Learning Academy, and interactive practice.',
      meta: '5 Full Games · Separate Academies & Progress',
      image: PUZZLE_IMG,
      icon: <Gamepad2 className="w-5 h-5 text-amber-300" />,
      actionLabel: 'Explore Games Hub',
      onClick: () => onNavigate('games'),
    },
    {
      title: 'Final Chess Knowledge Challenge',
      subtitle:
        'Put all 6 pieces, special rules, and tactical vision to the test in an adaptive AI assessment with a complete skill report and score.',
      meta: 'Adaptive AI Difficulty · Full Score Report',
      icon: <Trophy className="w-5 h-5 text-amber-300" />,
      actionLabel: 'Take Challenge',
      onClick: () => onNavigate('academy'),
    },
    {
      title: 'Daily Tactical Puzzles & Profile',
      subtitle:
        'Track your rating, piece practice streaks, Games Hub mastery, badges, and match archive—using just your player username.',
      meta: user ? `${user.username} · ${user.rating} Elo` : 'Username-Only Player Profile',
      icon: <Award className="w-5 h-5 text-amber-300" />,
      actionLabel: 'View Profile',
      onClick: () => onNavigate('profile'),
    },
  ];

  return (
    <div className="space-y-14 pb-16">
      {/* Hero Section with Interactive 3D Chessboard */}
      <section className="relative overflow-hidden pt-6 sm:pt-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="glass-panel rounded-3xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-center gap-6 p-6 sm:p-8 lg:p-10">
            {/* Left Copy & Primary Action Hub */}
            <div className="lg:col-span-6 flex flex-col justify-between gap-7 animate-fade-up">
              <div className="space-y-4">
                <p className="text-xs sm:text-sm font-semibold tracking-wider text-amber-300">
                  {settings.siteTagline || 'LEARN. PRACTISE. THINK. MASTER CHESS.'}
                </p>

                <h1 className="font-display text-3xl sm:text-5xl font-bold leading-tight text-white [text-wrap:balance]">
                  Welcome to CHESSMASTER
                </h1>

                <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
                  The ultimate 3D chess and board-gaming platform. Spin and zoom a realistic Staunton 3D board, master every chess piece with unlimited practice, battle intelligent AI or real multiplayer rivals, and explore 5 complete classic board games.
                </p>
              </div>

              {/* Prominent Primary CTA Buttons */}
              <div className="space-y-3.5">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      playButtonClickSound();
                      onNavigate('play', { playMode: 'ai' });
                    }}
                    className="gold-glow-btn px-7 py-3.5 rounded-xl font-semibold text-sm sm:text-base inline-flex items-center gap-2 transition-transform active:scale-95 whitespace-nowrap shrink-0"
                  >
                    <Swords className="w-4 h-4" />
                    PLAY NOW
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      playButtonClickSound();
                      onNavigate('academy');
                    }}
                    className="purple-glow-btn px-6 py-3.5 rounded-xl font-semibold text-sm sm:text-base inline-flex items-center gap-2 transition-all active:scale-95 whitespace-nowrap shrink-0"
                  >
                    <BookOpen className="w-4 h-4 text-amber-300" />
                    LEARN CHESS
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      playButtonClickSound();
                      onNavigate('games');
                    }}
                    className="px-5 py-3.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/35 text-emerald-100 font-semibold text-sm sm:text-base inline-flex items-center gap-2 transition-all active:scale-95 whitespace-nowrap shrink-0"
                  >
                    <Gamepad2 className="w-4 h-4 text-emerald-300" />
                    GAMES HUB
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onNavigate('play', { playMode: 'ai' })}
                    className="px-3.5 py-2 rounded-lg text-xs font-medium bg-white/5 hover:bg-white/10 border border-purple-300/20 text-slate-200 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Bot className="w-3.5 h-3.5 text-amber-300" />
                    AI CHESS
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate('multiplayer')}
                    className="px-3.5 py-2 rounded-lg text-xs font-medium bg-white/5 hover:bg-white/10 border border-purple-300/20 text-slate-200 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Users className="w-3.5 h-3.5 text-purple-300" />
                    MULTIPLAYER
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate('practice')}
                    className="px-3.5 py-2 rounded-lg text-xs font-medium bg-white/5 hover:bg-white/10 border border-purple-300/20 text-slate-200 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                  >
                    <InfinityIcon className="w-3.5 h-3.5 text-amber-300" />
                    PRACTICE PIECES
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate('challenges')}
                    className="px-3.5 py-2 rounded-lg text-xs font-medium bg-white/5 hover:bg-white/10 border border-purple-300/20 text-slate-200 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Flame className="w-3.5 h-3.5 text-amber-300" />
                    PUZZLES
                  </button>
                </div>
              </div>
            </div>

            {/* Right Interactive 3D Chessboard Hero */}
            <div className="lg:col-span-6 space-y-2.5">
              <div className="flex items-center justify-between text-xs text-slate-300 px-1">
                <span className="font-medium text-amber-200">
                  Interactive 3D Preview — Try Moving a Piece or Drag to Orbit
                </span>
                <button
                  type="button"
                  onClick={resetHeroBoard}
                  className="inline-flex items-center gap-1 text-slate-300 hover:text-amber-300"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset Board
                </button>
              </div>

              <Suspense
                fallback={
                  <div className="rounded-2xl border border-amber-300/25 bg-[#0c081d] h-[min(50dvh,350px)] sm:h-[min(56dvh,430px)] lg:h-[clamp(340px,calc(100dvh-250px),520px)] flex flex-col items-center justify-center gap-3 text-slate-300">
                    <Crown className="w-10 h-10 text-amber-300 animate-pulse" />
                    <span className="text-xs font-medium tracking-wide text-amber-200/80">
                      Loading Interactive 3D Chessboard...
                    </span>
                  </div>
                }
              >
                <ChessBoard3D
                  fen={heroFen}
                  lastMove={heroLastMove}
                  compact={true}
                  demoOrbit={true}
                  onMove={handleHeroMove}
                />
              </Suspense>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Cards Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="space-y-2">
          <p className="text-xs font-medium text-amber-300 tracking-wide">
            Complete 3D Chess & Board-Gaming Studio
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Play Chess, Master Pieces & Explore Games Hub
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {featureCards.map((card) => (
            <article
              key={card.title}
              className="glass-panel rounded-2xl overflow-hidden flex flex-col justify-between transition-transform duration-200 hover:-translate-y-1"
            >
              <div>
                {card.image && (
                  <div className="h-44 w-full overflow-hidden border-b border-purple-300/15">
                    <SafeImg
                      src={card.image}
                      alt={card.title}
                      fallbackTitle={card.title}
                      className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
                    />
                  </div>
                )}
                <div className="p-6 space-y-3">
                  <div className="flex items-center gap-3">
                    <span className="w-9 h-9 rounded-xl bg-amber-400/10 border border-amber-300/25 flex items-center justify-center shrink-0">
                      {card.icon}
                    </span>
                    <h3 className="font-display text-lg font-bold text-white leading-snug">
                      {card.title}
                    </h3>
                  </div>

                  <p className="text-xs text-amber-200/80 font-medium">{card.meta}</p>
                  <p className="text-sm text-slate-300 leading-relaxed">{card.subtitle}</p>
                </div>
              </div>

              <div className="px-6 pb-6 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    playButtonClickSound();
                    card.onClick();
                  }}
                  className="w-full py-2.5 px-4 rounded-xl text-sm font-semibold purple-glow-btn inline-flex items-center justify-center gap-2 transition-colors"
                >
                  {card.actionLabel}
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Games Hub Quick-Launch Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-emerald-300">5 Playable Board Games Inside CHESSMASTER</p>
            <h2 className="font-display text-2xl font-bold text-white">Games Hub Spotlight</h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('games')}
            className="text-xs sm:text-sm font-semibold text-amber-300 hover:text-amber-200 inline-flex items-center gap-1 self-start sm:self-auto"
          >
            Open Full Games Hub
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {GAMES_HUB_SPOTLIGHT.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => {
                playButtonClickSound();
                onNavigate('games', { gameId: g.id });
              }}
              className="glass-panel rounded-2xl p-4 text-left space-y-2 hover:border-amber-300/45 transition-all hover:-translate-y-0.5"
            >
              <div
                className="h-1.5 w-12 rounded-full"
                style={{ background: `linear-gradient(90deg, ${g.accentFrom}, ${g.accentTo})` }}
              />
              <h3 className="font-display text-base font-bold text-white">{g.title}</h3>
              <p className="text-xs text-slate-400 line-clamp-2">{g.tagline}</p>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-300 pt-1">
                Play & Learn
                <ChevronRight className="w-3.5 h-3.5" />
              </span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
