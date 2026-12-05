import { Chess } from 'chess.js';
import {
  CheckCircle2,
  Flame,
  HelpCircle,
  Lightbulb,
  RotateCcw,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import type { ChessPuzzle, UserProfile } from '../types/chess';
import { apiFetch } from '../utils/api';
import { getSoundPreferences, playButtonClickSound, playMoveSound, subscribeSoundPreferences } from '../utils/sound';
import { ChessBoard3D } from './ChessBoard3D';

interface ChallengesViewProps {
  puzzles: ChessPuzzle[];
  user: UserProfile | null;
  initialFilter?: string;
  onUserUpdated: (user: UserProfile | null) => void;
}

const FILTERS: Array<{ id: string; label: string }> = [
  { id: 'all', label: 'All Challenges' },
  { id: 'daily', label: 'Daily Puzzles' },
  { id: 'checkmate', label: 'Checkmate' },
  { id: 'tactical', label: 'Tactics' },
  { id: 'special', label: 'Special Moves' },
  { id: 'quiz', label: 'Quizzes & Tests' },
];

export const ChallengesView: React.FC<ChallengesViewProps> = ({
  puzzles,
  user,
  initialFilter = 'all',
  onUserUpdated,
}) => {
  const [filter, setFilter] = useState(initialFilter);
  const [difficultyFilter, setDifficultyFilter] = useState<'all' | 'beginner' | 'intermediate' | 'advanced'>('all');
  const [prefs, setPrefs] = useState(getSoundPreferences);

  useEffect(() => subscribeSoundPreferences(setPrefs), []);

  const filteredPuzzles = useMemo(() => {
    return puzzles.filter((p) => {
      if (filter !== 'all' && p.kind !== filter) return false;
      if (difficultyFilter !== 'all' && p.difficulty !== difficultyFilter) return false;
      return true;
    });
  }, [puzzles, filter, difficultyFilter]);

  const [selectedId, setSelectedId] = useState<string>(filteredPuzzles[0]?.id || puzzles[0]?.id || '');

  useEffect(() => {
    setFilter(initialFilter);
  }, [initialFilter]);

  useEffect(() => {
    if (filteredPuzzles.length > 0 && !filteredPuzzles.some((p) => p.id === selectedId)) {
      setSelectedId(filteredPuzzles[0].id);
    }
  }, [filteredPuzzles, selectedId]);

  const activePuzzle = useMemo(
    () => filteredPuzzles.find((p) => p.id === selectedId) || filteredPuzzles[0] || puzzles[0],
    [filteredPuzzles, selectedId, puzzles]
  );

  const [boardFen, setBoardFen] = useState(activePuzzle?.fen || new Chess().fen());
  const [status, setStatus] = useState<'idle' | 'solved' | 'wrong'>('idle');
  const [feedback, setFeedback] = useState('');
  const [illegalReason, setIllegalReason] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);

  useEffect(() => {
    if (!activePuzzle) return;
    setBoardFen(activePuzzle.fen);
    setStatus('idle');
    setFeedback('');
    setIllegalReason(null);
    setShowHint(false);
    setSelectedOption(null);
  }, [activePuzzle?.id]);

  const markSolved = async (puzzleId: string) => {
    try {
      const res = await apiFetch<{ user: UserProfile }>('/api/progress', {
        method: 'POST',
        body: JSON.stringify({ itemType: 'puzzle', itemId: puzzleId, score: 100 }),
      });
      onUserUpdated(res.user);
    } catch {
      // Offline fallback: puzzle still shows solved state locally
    }
  };

  const handlePuzzleMove = ({
    from,
    to,
    promotion,
  }: {
    from: string;
    to: string;
    promotion?: 'q' | 'r' | 'b' | 'n';
  }) => {
    if (!activePuzzle || activePuzzle.kind === 'quiz' || status === 'solved') return false;
    setIllegalReason(null);
    const chess = new Chess(boardFen);
    try {
      const move = chess.move({ from, to, promotion });
      if (!move) {
        playMoveSound('error');
        return false;
      }

      const expected = activePuzzle.solutionMoves[0];
      const normalizedPlayed = move.san.replace(/[+#]/g, '');
      const normalizedExpected = (expected || '').replace(/[+#]/g, '');

      if (move.san === expected || normalizedPlayed === normalizedExpected) {
        setBoardFen(chess.fen());
        setStatus('solved');
        setFeedback(activePuzzle.explanation);
        playMoveSound('win');
        markSolved(activePuzzle.id);
      } else {
        setStatus('wrong');
        setFeedback(`"${move.san}" is legal, but not the strongest solution here. Try again!`);
        playMoveSound('error');
        window.setTimeout(() => {
          setBoardFen(activePuzzle.fen);
        }, 550);
      }
      return true;
    } catch {
      playMoveSound('error');
      return false;
    }
  };

  const handleQuizAnswer = (idx: number) => {
    if (!activePuzzle || activePuzzle.correctOptionIndex === undefined) return;
    playButtonClickSound();
    setSelectedOption(idx);
    if (idx === activePuzzle.correctOptionIndex) {
      setStatus('solved');
      setFeedback(activePuzzle.explanation);
      playMoveSound('win');
      markSolved(activePuzzle.id);
    } else {
      setStatus('wrong');
      setFeedback(`Not quite. ${activePuzzle.explanation}`);
      playMoveSound('error');
    }
  };

  if (!activePuzzle) return null;

  const alreadySolved = user?.solvedPuzzles.includes(activePuzzle.id);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-amber-300">
            3D Tactics & Knowledge · {user ? `${user.solvedPuzzles.length}/${puzzles.length} Solved` : `${puzzles.length} Interactive Challenges`}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Chess Challenges & Quizzes
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'beginner', 'intermediate', 'advanced'] as const).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => {
                playButtonClickSound();
                setDifficultyFilter(lvl);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors ${
                difficultyFilter === lvl
                  ? 'bg-amber-400/20 text-amber-200 border border-amber-300/40'
                  : 'bg-[#100b26] border border-purple-300/15 text-slate-300 hover:text-white'
              }`}
            >
              {lvl === 'all' ? 'All Levels' : lvl}
            </button>
          ))}
        </div>
      </div>

      {/* Category Filter Bar */}
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => {
              playButtonClickSound();
              setFilter(f.id);
            }}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
              filter === f.id
                ? 'gold-glow-btn'
                : 'bg-[#100b26] border border-purple-300/20 text-slate-200 hover:border-amber-300/40'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Challenge Selector List */}
        <div className="lg:col-span-4 glass-panel rounded-2xl p-4 space-y-2 max-h-[600px] overflow-y-auto">
          {filteredPuzzles.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">
              No challenges match the selected filters.
            </p>
          ) : (
            filteredPuzzles.map((p) => {
              const active = p.id === activePuzzle.id;
              const solved = user?.solvedPuzzles.includes(p.id);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    playButtonClickSound();
                    setSelectedId(p.id);
                  }}
                  className={`w-full text-left p-3 rounded-xl border transition-colors flex items-start justify-between gap-2 ${
                    active
                      ? 'bg-amber-400/15 border-amber-300/40 text-white'
                      : 'bg-white/[0.02] border-purple-300/10 text-slate-300 hover:bg-white/5'
                  }`}
                >
                  <div className="space-y-1 min-w-0">
                    <p className="text-xs font-medium text-amber-300 capitalize">
                      {p.kind} · {p.difficulty}
                    </p>
                    <p className="text-sm font-semibold leading-snug">{p.title}</p>
                  </div>
                  {solved && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-1" />}
                </button>
              );
            })
          )}
        </div>

        {/* Interactive 3D Board Stage */}
        <div className="lg:col-span-5 space-y-3">
          <ChessBoard3D
            fen={boardFen}
            interactive={activePuzzle.kind !== 'quiz' && status !== 'solved'}
            theme={prefs.boardTheme}
            compact={true}
            onMove={handlePuzzleMove}
            onIllegalMoveAttempt={({ reason }) => {
              setIllegalReason(reason);
              playMoveSound('error');
            }}
          />

          {illegalReason && (
            <div className="rounded-xl p-3 bg-rose-500/15 border border-rose-400/35 text-xs text-rose-100 leading-relaxed">
              <strong className="text-rose-200">Illegal Move: </strong>
              {illegalReason}
            </div>
          )}
        </div>

        {/* Prompt, Quiz Options & Instant Explanation */}
        <div className="lg:col-span-3 glass-panel rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-amber-300 capitalize inline-flex items-center gap-1.5">
              {activePuzzle.kind === 'daily' ? (
                <Flame className="w-3.5 h-3.5" />
              ) : activePuzzle.kind === 'quiz' ? (
                <HelpCircle className="w-3.5 h-3.5" />
              ) : (
                <Trophy className="w-3.5 h-3.5" />
              )}
              {activePuzzle.kind} · {activePuzzle.difficulty}
            </span>
            {alreadySolved && (
              <span className="text-xs font-semibold text-emerald-300 inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Solved
              </span>
            )}
          </div>

          <h2 className="font-display text-xl font-bold text-white leading-snug">
            {activePuzzle.title}
          </h2>

          <p className="text-sm text-purple-100 leading-relaxed">{activePuzzle.prompt}</p>

          {/* Multiple Choice Options for Quizzes */}
          {activePuzzle.kind === 'quiz' && activePuzzle.options && (
            <div className="space-y-2 pt-1">
              {activePuzzle.options.map((opt, idx) => {
                const isPicked = selectedOption === idx;
                const isCorrect = idx === activePuzzle.correctOptionIndex;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleQuizAnswer(idx)}
                    className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs sm:text-sm border transition-colors ${
                      selectedOption !== null
                        ? isCorrect
                          ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-100'
                          : isPicked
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

          {/* Controls */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                playButtonClickSound();
                setShowHint((h) => !h);
              }}
              className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-purple-300/20 text-xs font-medium text-amber-200 inline-flex items-center gap-1.5"
            >
              <Lightbulb className="w-3.5 h-3.5" />
              {showHint ? 'Hide Hint' : 'Show Hint'}
            </button>

            <button
              type="button"
              onClick={() => {
                playButtonClickSound();
                setBoardFen(activePuzzle.fen);
                setStatus('idle');
                setFeedback('');
                setIllegalReason(null);
                setSelectedOption(null);
              }}
              className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-purple-300/20 text-xs font-medium text-slate-200 inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>

          {showHint && (
            <div className="rounded-xl p-3 bg-amber-500/10 border border-amber-300/25 text-xs text-amber-100 leading-relaxed">
              <span className="font-semibold inline-flex items-center gap-1 mr-1">
                <Sparkles className="w-3 h-3" /> Hint:
              </span>
              {activePuzzle.hint}
            </div>
          )}

          {feedback && (
            <div
              className={`rounded-xl p-3.5 border text-xs sm:text-sm leading-relaxed space-y-1 ${
                status === 'solved'
                  ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-100'
                  : 'bg-rose-500/15 border-rose-400/40 text-rose-100'
              }`}
            >
              <p className="font-semibold inline-flex items-center gap-1.5">
                {status === 'solved' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                ) : (
                  <XCircle className="w-4 h-4 text-rose-300" />
                )}
                {status === 'solved' ? 'Correct!' : 'Try Again'}
              </p>
              <p>{feedback}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
