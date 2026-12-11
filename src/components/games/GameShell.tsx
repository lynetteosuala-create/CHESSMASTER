import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Crown,
  Gamepad2,
  HelpCircle,
  Infinity as InfinityIcon,
  Lightbulb,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import React, { Suspense, lazy, useEffect, useState } from 'react';
import type { GameHubMeta, GamePracticeItem } from '../../data/gamesAcademy';
import type { UserProfile } from '../../types/chess';
import { apiFetch } from '../../utils/api';
import { playButtonClickSound, playMoveSound } from '../../utils/sound';

const CheckersGame = lazy(() =>
  import('./CheckersGame').then((m) => ({ default: m.CheckersGame }))
);
const LudoGame = lazy(() =>
  import('./LudoGame').then((m) => ({ default: m.LudoGame }))
);
const MonopolyGame = lazy(() =>
  import('./MonopolyGame').then((m) => ({ default: m.MonopolyGame }))
);
const SnakesLaddersGame = lazy(() =>
  import('./SnakesLaddersGame').then((m) => ({ default: m.SnakesLaddersGame }))
);
const TicTacToeGame = lazy(() =>
  import('./TicTacToeGame').then((m) => ({ default: m.TicTacToeGame }))
);

interface GameShellProps {
  game: GameHubMeta;
  user: UserProfile | null;
  initialSubTab?: 'overview' | 'play' | 'academy' | 'practice';
  onUserUpdated: (user: UserProfile | null) => void;
  onBackToHub: () => void;
}

export const GameShell: React.FC<GameShellProps> = ({
  game,
  user,
  initialSubTab = 'overview',
  onUserUpdated,
  onBackToHub,
}) => {
  const [subTab, setSubTab] = useState<'overview' | 'play' | 'academy' | 'practice'>(initialSubTab);
  const [lessonIdx, setLessonIdx] = useState(0);
  const [practiceIdx, setPracticeIdx] = useState(0);

  // Interactive practice state
  const [practiceStatus, setPracticeStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [practiceMsg, setPracticeMsg] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [checkersSelected, setCheckersSelected] = useState<[number, number] | null>(null);
  const [checkersPieces, setCheckersPieces] = useState<
    Array<{ r: number; c: number; color: 'r' | 'b'; king?: boolean }>
  >([]);
  const [tttCells, setTttCells] = useState<Array<'X' | 'O' | null>>([]);

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [game.id, initialSubTab]);

  const currentLesson = game.lessons[lessonIdx] || game.lessons[0];
  const currentPractice: GamePracticeItem = game.practices[practiceIdx] || game.practices[0];

  useEffect(() => {
    setPracticeStatus('idle');
    setPracticeMsg('');
    setShowHint(false);
    setSelectedChoice(null);
    setCheckersSelected(null);
    setCheckersPieces(currentPractice.checkersPieces ? [...currentPractice.checkersPieces] : []);
    setTttCells(currentPractice.tttBoard ? [...currentPractice.tttBoard] : []);
  }, [game.id, practiceIdx, currentPractice.id]);

  const saveProgress = async (itemType: 'lesson' | 'puzzle', itemId: string) => {
    try {
      const res = await apiFetch<{ user: UserProfile }>('/api/progress', {
        method: 'POST',
        body: JSON.stringify({ itemType, itemId, score: 100 }),
      });
      onUserUpdated(res.user);
    } catch {
      // Offline fallback
    }
  };

  const completedLessonsCount = game.lessons.filter((l) => user?.completedLessons.includes(l.id)).length;
  const solvedPracticesCount = game.practices.filter((p) => user?.solvedPuzzles.includes(p.id)).length;
  const totalMilestones = game.lessons.length + game.practices.length;
  const doneMilestones = completedLessonsCount + solvedPracticesCount;
  const pct = totalMilestones > 0 ? Math.round((doneMilestones / totalMilestones) * 100) : 0;

  const handleChoicePractice = (idx: number) => {
    playButtonClickSound();
    setSelectedChoice(idx);
    if (idx === currentPractice.correctIndex) {
      setPracticeStatus('correct');
      setPracticeMsg(currentPractice.explanation);
      playMoveSound('win');
      saveProgress('puzzle', currentPractice.id);
    } else {
      setPracticeStatus('wrong');
      setPracticeMsg(`Not quite! Hint: ${currentPractice.hint}`);
      playMoveSound('error');
    }
  };

  const handleTttPracticeClick = (idx: number) => {
    if (practiceStatus === 'correct' || tttCells[idx] !== null) return;
    const next = [...tttCells];
    next[idx] = 'X';
    setTttCells(next);
    if (idx === currentPractice.tttExpectedIndex) {
      setPracticeStatus('correct');
      setPracticeMsg(currentPractice.explanation);
      playMoveSound('win');
      saveProgress('puzzle', currentPractice.id);
    } else {
      setPracticeStatus('wrong');
      setPracticeMsg(`Try another square! ${currentPractice.hint}`);
      playMoveSound('error');
      window.setTimeout(() => {
        setTttCells(currentPractice.tttBoard ? [...currentPractice.tttBoard] : []);
      }, 650);
    }
  };

  const handleCheckersPracticeClick = (r: number, c: number) => {
    if (practiceStatus === 'correct') return;
    const clickedPiece = checkersPieces.find((p) => p.r === r && p.c === c);
    if (checkersSelected) {
      const [expFr, expFc] = currentPractice.checkersExpectedFrom || [0, 0];
      const [expTr, expTc] = currentPractice.checkersExpectedTo || [0, 0];
      if (checkersSelected[0] === expFr && checkersSelected[1] === expFc && r === expTr && c === expTc) {
        setCheckersPieces((prev) =>
          prev
            .filter((p) => !(Math.abs(p.r - r) === 1 && Math.abs(p.c - c) === 1 && p.color === 'b'))
            .map((p) => (p.r === expFr && p.c === expFc ? { ...p, r, c, king: r === 0 || p.king } : p))
        );
        setCheckersSelected(null);
        setPracticeStatus('correct');
        setPracticeMsg(currentPractice.explanation);
        playMoveSound('win');
        saveProgress('puzzle', currentPractice.id);
        return;
      }
      if (!clickedPiece) {
        setPracticeStatus('wrong');
        setPracticeMsg(`Not the target move here. ${currentPractice.hint}`);
        playMoveSound('error');
        setCheckersSelected(null);
        return;
      }
    }
    if (clickedPiece?.color === 'r') {
      setCheckersSelected([r, c]);
    }
  };

  const playerName = user?.username || 'ChessMaster Player';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Top Game Navigation Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              playButtonClickSound();
              onBackToHub();
            }}
            className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-purple-300/20 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" />
            All Games
          </button>
          <div>
            <p className="text-xs font-medium text-amber-300">
              Games Hub · {game.playersBadge} · {doneMilestones}/{totalMilestones} Mastery ({pct}%)
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">{game.title}</h1>
          </div>
        </div>

        {/* Dedicated Sub-Tabs for this Game */}
        <div className="flex flex-wrap gap-1.5 p-1 rounded-xl bg-[#0e0a22] border border-purple-300/20">
          {[
            { id: 'overview', label: 'Game Home', icon: <Crown className="w-3.5 h-3.5" /> },
            { id: 'play', label: 'Play Game', icon: <Gamepad2 className="w-3.5 h-3.5" /> },
            { id: 'academy', label: 'Academy', icon: <BookOpen className="w-3.5 h-3.5" /> },
            { id: 'practice', label: 'Practice', icon: <InfinityIcon className="w-3.5 h-3.5" /> },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                playButtonClickSound();
                setSubTab(t.id as typeof subTab);
              }}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                subTab === t.id ? 'gold-glow-btn' : 'text-slate-300 hover:text-white'
              }`}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* 1. DEDICATED GAME HOMEPAGE */}
      {subTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 glass-panel rounded-3xl p-6 sm:p-8 space-y-5">
            <div
              className="h-2 w-24 rounded-full"
              style={{ background: `linear-gradient(90deg, ${game.accentFrom}, ${game.accentTo})` }}
            />
            <div className="space-y-2">
              <p className="text-xs font-semibold text-amber-300">{game.subtitle}</p>
              <h2 className="font-display text-2xl sm:text-4xl font-bold text-white">{game.title}</h2>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">{game.tagline}</p>
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={() => setSubTab('play')}
                className="gold-glow-btn px-6 py-3 rounded-xl text-sm font-semibold inline-flex items-center gap-2"
              >
                <Gamepad2 className="w-4 h-4" />
                Play {game.title}
              </button>
              <button
                type="button"
                onClick={() => setSubTab('academy')}
                className="purple-glow-btn px-5 py-3 rounded-xl text-sm font-semibold inline-flex items-center gap-2"
              >
                <BookOpen className="w-4 h-4 text-amber-300" />
                Learning Academy
              </button>
              <button
                type="button"
                onClick={() => setSubTab('practice')}
                className="px-5 py-3 rounded-xl bg-white/5 hover:bg-white/10 border border-purple-300/20 text-sm font-semibold text-slate-100 inline-flex items-center gap-2"
              >
                <InfinityIcon className="w-4 h-4 text-emerald-300" />
                Unlimited Practice
              </button>
            </div>

            <div className="pt-4 border-t border-purple-300/15 space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300 font-medium">{game.title} Progress</span>
                <span className="font-mono-tabular text-amber-300">
                  {doneMilestones} / {totalMilestones} Completed ({pct}%)
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-[#090717] overflow-hidden border border-purple-300/15">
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

          <div className="lg:col-span-5 glass-panel rounded-3xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <HelpCircle className="w-5 h-5 text-amber-300" />
              <h3 className="font-display text-xl font-bold text-white">Beginner Instructions</h3>
            </div>
            <p className="text-xs text-amber-200/90 font-medium">{game.modesBadge}</p>
            <ul className="space-y-2.5 text-xs sm:text-sm text-slate-300">
              {game.beginnerOverview.map((rule, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-amber-400/20 text-amber-300 font-mono-tabular text-xs flex items-center justify-center shrink-0 mt-0.5">
                    {i + 1}
                  </span>
                  <span>{rule}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* 2. PLAYABLE GAME BOARD */}
      {subTab === 'play' && (
        <Suspense
          fallback={
            <div className="glass-panel rounded-2xl p-8 text-center text-sm text-amber-200 animate-pulse">
              Loading {game.title} Board...
            </div>
          }
        >
          {game.id === 'ludo' && (
            <LudoGame
              playerName={playerName}
              onGameComplete={(won) => {
                if (won) saveProgress('puzzle', `game-${game.id}-win`);
              }}
            />
          )}
          {game.id === 'monopoly' && (
            <MonopolyGame
              playerName={playerName}
              onGameComplete={(won) => {
                if (won) saveProgress('puzzle', `game-${game.id}-win`);
              }}
            />
          )}
          {game.id === 'checkers' && (
            <CheckersGame
              playerName={playerName}
              onGameComplete={(won) => {
                if (won) saveProgress('puzzle', `game-${game.id}-win`);
              }}
            />
          )}
          {game.id === 'tictactoe' && (
            <TicTacToeGame
              playerName={playerName}
              onGameComplete={(won) => {
                if (won) saveProgress('puzzle', `game-${game.id}-win`);
              }}
            />
          )}
          {game.id === 'snakes-ladders' && (
            <SnakesLaddersGame
              playerName={playerName}
              onGameComplete={(won) => {
                if (won) saveProgress('puzzle', `game-${game.id}-win`);
              }}
            />
          )}
        </Suspense>
      )}

      {/* 3. DEDICATED GAME LEARNING ACADEMY */}
      {subTab === 'academy' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 glass-panel rounded-2xl p-4 space-y-2">
            <h2 className="font-display text-lg font-bold text-white px-2 pb-1">
              {game.title} Academy
            </h2>
            {game.lessons.map((l, idx) => {
              const done = user?.completedLessons.includes(l.id);
              const active = idx === lessonIdx;
              return (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => {
                    playButtonClickSound();
                    setLessonIdx(idx);
                  }}
                  className={`w-full text-left p-3 rounded-xl border transition-colors flex items-start justify-between gap-2 ${
                    active
                      ? 'bg-amber-400/15 border-amber-300/40 text-white'
                      : 'bg-white/[0.02] border-purple-300/10 text-slate-300 hover:bg-white/5'
                  }`}
                >
                  <div className="space-y-0.5">
                    <p className="text-[11px] font-mono-tabular text-amber-300">Lesson {idx + 1}</p>
                    <p className="text-sm font-semibold">{l.title}</p>
                  </div>
                  {done && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-1" />}
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-8 glass-panel rounded-2xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-amber-300">
                  {game.title} · Lesson {lessonIdx + 1} of {game.lessons.length}
                </p>
                <h3 className="font-display text-2xl font-bold text-white">{currentLesson.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  playMoveSound('win');
                  saveProgress('lesson', currentLesson.id);
                }}
                className="px-4 py-2 rounded-xl gold-glow-btn text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                {user?.completedLessons.includes(currentLesson.id) ? 'Lesson Completed' : 'Complete Lesson'}
              </button>
            </div>

            <p className="text-sm text-purple-100 leading-relaxed">{currentLesson.explanation}</p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-xl p-4 bg-emerald-500/10 border border-emerald-400/30 space-y-1">
                <p className="text-xs font-semibold text-emerald-300">Winning Strategy Tip</p>
                <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">{currentLesson.keyTip}</p>
              </div>
              <div className="rounded-xl p-4 bg-rose-500/10 border border-rose-400/30 space-y-1">
                <p className="text-xs font-semibold text-rose-300">Common Beginner Mistake</p>
                <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">{currentLesson.commonMistake}</p>
              </div>
            </div>

            <div className="flex flex-wrap justify-between gap-2 pt-2 border-t border-purple-300/15">
              <button
                type="button"
                onClick={() => setSubTab('practice')}
                className="px-4 py-2 rounded-xl purple-glow-btn text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <InfinityIcon className="w-4 h-4 text-amber-300" />
                Try Interactive Practice
              </button>

              {lessonIdx < game.lessons.length - 1 && (
                <button
                  type="button"
                  onClick={() => setLessonIdx((i) => i + 1)}
                  className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-purple-300/20 text-xs font-semibold text-white"
                >
                  Next Lesson →
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 4. UNLIMITED INTERACTIVE GAME PRACTICE */}
      {subTab === 'practice' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 glass-panel rounded-2xl p-4 space-y-2">
            <h2 className="font-display text-lg font-bold text-white px-2 pb-1">
              {game.title} Practice Drills
            </h2>
            {game.practices.map((pr, idx) => {
              const solved = user?.solvedPuzzles.includes(pr.id);
              const active = idx === practiceIdx;
              return (
                <button
                  key={pr.id}
                  type="button"
                  onClick={() => {
                    playButtonClickSound();
                    setPracticeIdx(idx);
                  }}
                  className={`w-full text-left p-3 rounded-xl border transition-colors flex items-start justify-between gap-2 ${
                    active
                      ? 'bg-amber-400/15 border-amber-300/40 text-white'
                      : 'bg-white/[0.02] border-purple-300/10 text-slate-300 hover:bg-white/5'
                  }`}
                >
                  <div>
                    <p className="text-[11px] font-mono-tabular text-amber-300">Drill #{idx + 1}</p>
                    <p className="text-sm font-semibold">{pr.title}</p>
                  </div>
                  {solved && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-1" />}
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-8 glass-panel rounded-2xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-amber-300">Unlimited Interactive Practice</p>
                <h3 className="font-display text-2xl font-bold text-white">{currentPractice.title}</h3>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowHint((h) => !h)}
                  className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-purple-300/20 text-xs font-medium text-amber-200 inline-flex items-center gap-1"
                >
                  <Lightbulb className="w-3.5 h-3.5" />
                  {showHint ? 'Hide Hint' : 'Hint'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playButtonClickSound();
                    setPracticeStatus('idle');
                    setPracticeMsg('');
                    setSelectedChoice(null);
                    setCheckersSelected(null);
                    setCheckersPieces(currentPractice.checkersPieces ? [...currentPractice.checkersPieces] : []);
                    setTttCells(currentPractice.tttBoard ? [...currentPractice.tttBoard] : []);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-purple-300/20 text-xs font-medium text-slate-200 inline-flex items-center gap-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Restart Drill
                </button>
              </div>
            </div>

            <p className="text-sm text-purple-100 leading-relaxed">{currentPractice.prompt}</p>

            {/* Interactive TicTacToe Board Practice */}
            {currentPractice.kind === 'board-ttt' && (
              <div className="grid grid-cols-3 gap-2.5 max-w-[260px]">
                {tttCells.map((cell, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleTttPracticeClick(idx)}
                    className={`aspect-square rounded-xl border text-2xl font-display font-bold flex items-center justify-center transition-colors ${
                      cell === 'X'
                        ? 'bg-amber-400/15 border-amber-300/40 text-amber-300'
                        : cell === 'O'
                        ? 'bg-sky-500/15 border-sky-300/40 text-sky-300'
                        : 'bg-[#090717] border-purple-300/25 hover:border-amber-300/50'
                    }`}
                  >
                    {cell}
                  </button>
                ))}
              </div>
            )}

            {/* Interactive Checkers Board Practice */}
            {currentPractice.kind === 'board-checkers' && (
              <div className="w-full max-w-[340px] aspect-square rounded-xl overflow-hidden border border-amber-300/35 grid grid-cols-8 grid-rows-8">
                {Array.from({ length: 64 }, (_, idx) => {
                  const r = Math.floor(idx / 8);
                  const c = idx % 8;
                  const dark = (r + c) % 2 === 1;
                  const piece = checkersPieces.find((p) => p.r === r && p.c === c);
                  const sel = checkersSelected?.[0] === r && checkersSelected?.[1] === c;
                  const isExpectedTarget =
                    checkersSelected?.[0] === currentPractice.checkersExpectedFrom?.[0] &&
                    checkersSelected?.[1] === currentPractice.checkersExpectedFrom?.[1] &&
                    r === currentPractice.checkersExpectedTo?.[0] &&
                    c === currentPractice.checkersExpectedTo?.[1];

                  return (
                    <button
                      key={`${r}-${c}`}
                      type="button"
                      onClick={() => handleCheckersPracticeClick(r, c)}
                      className={`flex items-center justify-center ${
                        dark ? 'bg-[#211647]' : 'bg-[#e6d5b8]'
                      } ${sel ? 'ring-2 ring-inset ring-amber-300' : ''}`}
                    >
                      {isExpectedTarget && (
                        <span className="w-3 h-3 rounded-full bg-emerald-400" />
                      )}
                      {piece && (
                        <span
                          className={`w-[74%] h-[74%] rounded-full border-2 flex items-center justify-center ${
                            piece.color === 'r'
                              ? 'bg-rose-600 border-rose-200'
                              : 'bg-slate-900 border-amber-300/60'
                          }`}
                        >
                          {piece.king && <Crown className="w-3 h-3 text-amber-300" />}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Scenario Choice Practice */}
            {currentPractice.kind === 'choice' && currentPractice.options && (
              <div className="space-y-2.5">
                {currentPractice.options.map((opt, idx) => {
                  const picked = selectedChoice === idx;
                  const correct = idx === currentPractice.correctIndex;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleChoicePractice(idx)}
                      className={`w-full text-left px-4 py-3 rounded-xl text-xs sm:text-sm border transition-colors ${
                        selectedChoice !== null
                          ? correct
                            ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-100'
                            : picked
                            ? 'bg-rose-500/20 border-rose-400/50 text-rose-100'
                            : 'bg-white/5 border-purple-300/15 text-slate-300'
                          : 'bg-white/5 hover:bg-purple-500/20 border-purple-300/20 text-slate-100'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            )}

            {showHint && (
              <div className="rounded-xl p-3 bg-amber-500/10 border border-amber-300/25 text-xs text-amber-100">
                <span className="font-semibold inline-flex items-center gap-1 mr-1">
                  <Sparkles className="w-3.5 h-3.5" /> Hint:
                </span>
                {currentPractice.hint}
              </div>
            )}

            {practiceMsg && (
              <div
                className={`rounded-xl p-3.5 border text-xs sm:text-sm space-y-1 ${
                  practiceStatus === 'correct'
                    ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-100'
                    : 'bg-rose-500/15 border-rose-400/40 text-rose-100'
                }`}
              >
                <p className="font-semibold inline-flex items-center gap-1.5">
                  {practiceStatus === 'correct' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                  ) : (
                    <XCircle className="w-4 h-4 text-rose-300" />
                  )}
                  {practiceStatus === 'correct' ? 'Well Played!' : 'Keep Trying'}
                </p>
                <p>{practiceMsg}</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
