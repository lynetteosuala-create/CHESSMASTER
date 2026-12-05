import { Chess } from 'chess.js';
import {
  CheckCircle2,
  Compass,
  Flame,
  Infinity as InfinityIcon,
  Lightbulb,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Target,
  XCircle,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import {
  generateDynamicPieceDrill,
  PIECE_PRACTICE_META,
  PIECE_PRACTICE_SETS,
  type PiecePracticeKey,
} from '../data/piecePractice';
import type { PiecePracticeStep, UserProfile } from '../types/chess';
import { apiFetch } from '../utils/api';
import { playButtonClickSound, playMoveSound } from '../utils/sound';
import { ChessBoard3D } from './ChessBoard3D';
import { ChessPiece3D } from './ChessPiece3D';

const PIECE_KEYS: PiecePracticeKey[] = [
  'piece-king',
  'piece-queen',
  'piece-rook',
  'piece-bishop',
  'piece-knight',
  'piece-pawn',
];

interface UnlimitedPiecePracticeProps {
  pieceKey: PiecePracticeKey;
  user: UserProfile | null;
  onUserUpdated: (user: UserProfile | null) => void;
  onSelectPieceKey?: (key: PiecePracticeKey) => void;
  showPieceTabs?: boolean;
  onReviewLesson?: () => void;
}

export const UnlimitedPiecePractice: React.FC<UnlimitedPiecePracticeProps> = ({
  pieceKey,
  user,
  onUserUpdated,
  onSelectPieceKey,
  showPieceTabs = false,
  onReviewLesson,
}) => {
  const [practiceMode, setPracticeMode] = useState<'drills' | 'sandbox'>('drills');
  const [drillNumber, setDrillNumber] = useState(1);
  const [currentDrill, setCurrentDrill] = useState<PiecePracticeStep>(() => PIECE_PRACTICE_SETS[pieceKey][0]);
  const [fen, setFen] = useState<string>(() => PIECE_PRACTICE_SETS[pieceKey][0].fen);
  const [status, setStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [feedback, setFeedback] = useState<string>('');
  const [showHint, setShowHint] = useState(false);
  const [sandboxMovesCount, setSandboxMovesCount] = useState(0);
  const autoTimerRef = useRef<number | null>(null);

  const meta = PIECE_PRACTICE_META[pieceKey];
  const stats = user?.practiceStats?.[pieceKey] ?? { attempts: 0, solved: 0, streak: 0, bestStreak: 0 };

  const loadDrill = (targetPieceKey: PiecePracticeKey, num: number) => {
    if (autoTimerRef.current) window.clearTimeout(autoTimerRef.current);
    const curated = PIECE_PRACTICE_SETS[targetPieceKey] || [];
    const drill =
      num <= curated.length
        ? curated[num - 1]
        : generateDynamicPieceDrill(targetPieceKey, num);
    setDrillNumber(num);
    setCurrentDrill(drill);
    setFen(drill.fen);
    setStatus('idle');
    setFeedback('');
    setShowHint(false);
  };

  const loadSandbox = (targetPieceKey: PiecePracticeKey) => {
    if (autoTimerRef.current) window.clearTimeout(autoTimerRef.current);
    const base = PIECE_PRACTICE_SETS[targetPieceKey]?.[0];
    setFen(base?.fen || '4k3/8/8/8/3Q4/8/8/4K3 w - - 0 1');
    setStatus('idle');
    setFeedback(`Free Sandbox active! Select your ${PIECE_PRACTICE_META[targetPieceKey].name} to test legal moves—or click an invalid square to see why it's illegal.`);
    setShowHint(false);
    setSandboxMovesCount(0);
  };

  useEffect(() => {
    if (practiceMode === 'drills') {
      loadDrill(pieceKey, 1);
    } else {
      loadSandbox(pieceKey);
    }
    return () => {
      if (autoTimerRef.current) window.clearTimeout(autoTimerRef.current);
    };
  }, [pieceKey, practiceMode]);

  const recordAttempt = async (correct: boolean) => {
    try {
      const res = await apiFetch<{ user: UserProfile }>('/api/practice-progress', {
        method: 'POST',
        body: JSON.stringify({ pieceId: pieceKey, correct }),
      });
      if (res.user) onUserUpdated(res.user);
    } catch {
      // Ignore network hiccup; UI stays responsive
    }
  };

  const handleMove = ({
    from,
    to,
    promotion,
  }: {
    from: string;
    to: string;
    promotion?: 'q' | 'r' | 'b' | 'n';
  }) => {
    if (practiceMode === 'sandbox') {
      const chess = new Chess(fen);
      try {
        const move = chess.move({ from, to, promotion });
        if (!move) {
          playMoveSound('error');
          return false;
        }
        // Keep White's turn in sandbox so the learner can keep moving pieces freely!
        const parts = chess.fen().split(' ');
        parts[1] = 'w';
        parts[3] = '-';
        const freeFen = parts.join(' ');
        setFen(freeFen);
        setSandboxMovesCount((c) => c + 1);
        setStatus('correct');
        setFeedback(
          `Legal ${meta.name} move played (${move.san})! Keep experimenting or switch back to Unlimited Drills anytime.`
        );
        playMoveSound(move.captured ? 'capture' : 'move');
        return true;
      } catch {
        playMoveSound('error');
        return false;
      }
    }

    if (status === 'correct') return false;
    const chess = new Chess(fen);
    try {
      const move = chess.move({ from, to, promotion });
      if (!move) {
        playMoveSound('error');
        return false;
      }

      const matched = currentDrill.expectedMoves.some(
        (m) => m.from === move.from && m.to === move.to && (!m.promotion || m.promotion === move.promotion)
      );

      if (matched) {
        setFen(chess.fen());
        setStatus('correct');
        setFeedback(currentDrill.correctExplanation);
        playMoveSound(chess.isCheckmate() ? 'checkmate' : 'win');
        recordAttempt(true);

        if (autoTimerRef.current) window.clearTimeout(autoTimerRef.current);
        autoTimerRef.current = window.setTimeout(() => {
          loadDrill(pieceKey, drillNumber + 1);
        }, 1600);
      } else {
        setStatus('wrong');
        setFeedback(
          `You played ${move.san}, which is legal, but doesn't complete this target. ${currentDrill.wrongExplanation}`
        );
        setShowHint(true);
        playMoveSound('error');
        recordAttempt(false);
        window.setTimeout(() => {
          setFen(currentDrill.fen);
        }, 550);
      }
      return true;
    } catch {
      playMoveSound('error');
      return false;
    }
  };

  const handleIllegalAttempt = (info: { from: string; to: string; reason: string }) => {
    setStatus('wrong');
    setFeedback(`Illegal move (${info.from} → ${info.to}): ${info.reason}`);
    playMoveSound('error');
    if (practiceMode === 'drills') {
      recordAttempt(false);
    }
  };

  return (
    <div className="space-y-5">
      {showPieceTabs && onSelectPieceKey && (
        <div className="flex flex-wrap gap-2">
          {PIECE_KEYS.map((key) => {
            const m = PIECE_PRACTICE_META[key];
            const active = key === pieceKey;
            const pSolved = user?.practiceStats?.[key]?.solved ?? 0;
            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  playButtonClickSound();
                  onSelectPieceKey(key);
                }}
                className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors ${
                  active
                    ? 'gold-glow-btn'
                    : 'bg-[#100b26] border border-purple-300/20 text-slate-200 hover:border-amber-300/40'
                }`}
              >
                <span className="w-5 h-5 inline-block">
                  <ChessPiece3D type={m.symbol} color="w" />
                </span>
                <span>{m.name}</span>
                {pSolved > 0 && (
                  <span className="text-[11px] opacity-80 font-mono-tabular">({pSolved})</span>
                )}
              </button>
            );
          })}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: 3D Chessboard */}
        <div className="lg:col-span-7 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 p-1 rounded-xl bg-[#0e0a22] border border-purple-300/20">
            <div className="flex items-center gap-1 flex-1">
              <button
                type="button"
                onClick={() => {
                  playButtonClickSound();
                  setPracticeMode('drills');
                }}
                className={`flex-1 py-2 px-3 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                  practiceMode === 'drills' ? 'gold-glow-btn' : 'text-slate-300 hover:text-white'
                }`}
              >
                <InfinityIcon className="w-4 h-4" />
                Unlimited Drills
              </button>
              <button
                type="button"
                onClick={() => {
                  playButtonClickSound();
                  setPracticeMode('sandbox');
                }}
                className={`flex-1 py-2 px-3 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                  practiceMode === 'sandbox' ? 'gold-glow-btn' : 'text-slate-300 hover:text-white'
                }`}
              >
                <Compass className="w-4 h-4" />
                Free Move Sandbox
              </button>
            </div>
          </div>

          <ChessBoard3D
            fen={fen}
            interactive={practiceMode === 'sandbox' || status !== 'correct'}
            highlightSquares={practiceMode === 'drills' ? currentDrill.highlightSquares || [] : []}
            onMove={handleMove}
            onIllegalMoveAttempt={handleIllegalAttempt}
          />
        </div>

        {/* Right: Coaching, Endless Controls & Live Mastery Stats */}
        <div className="lg:col-span-5 space-y-4">
          {/* Stats Strip */}
          <div className="grid grid-cols-3 gap-3">
            <div className="glass-panel rounded-xl p-3 text-center">
              <p className="text-[11px] text-slate-400">Drills Solved</p>
              <p className="font-mono-tabular text-xl font-bold text-amber-200">{stats.solved}</p>
            </div>
            <div className="glass-panel rounded-xl p-3 text-center">
              <p className="text-[11px] text-slate-400">Current Streak</p>
              <p className="font-mono-tabular text-xl font-bold text-emerald-300 inline-flex items-center gap-1 justify-center">
                <Flame className="w-4 h-4 text-amber-400" />
                {stats.streak}
              </p>
            </div>
            <div className="glass-panel rounded-xl p-3 text-center">
              <p className="text-[11px] text-slate-400">Best Streak</p>
              <p className="font-mono-tabular text-xl font-bold text-purple-200">{stats.bestStreak}</p>
            </div>
          </div>

          <div className="glass-panel rounded-2xl p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-amber-300 inline-flex items-center gap-1.5">
                  <Target className="w-3.5 h-3.5" />
                  {practiceMode === 'drills'
                    ? `Unlimited ${meta.name} Practice · Drill #${drillNumber}`
                    : `${meta.name} Free Sandbox (${sandboxMovesCount} moves)`}
                </p>
                <h2 className="font-display text-xl font-bold text-white leading-snug mt-0.5">
                  {practiceMode === 'drills' ? currentDrill.title : `Experiment Freely with the ${meta.name}`}
                </h2>
              </div>
              <div className="w-11 h-11 rounded-xl bg-white/5 border border-amber-300/25 p-1.5 shrink-0">
                <ChessPiece3D type={meta.symbol} color="w" />
              </div>
            </div>

            <p className="text-sm text-purple-100 leading-relaxed">
              {practiceMode === 'drills'
                ? currentDrill.prompt
                : `Click your ${meta.name} to see all legal squares in 3D, make unlimited moves, or test clicking an illegal square to read a plain-English rule explanation.`}
            </p>

            {/* Controls */}
            <div className="flex flex-wrap gap-2">
              {practiceMode === 'drills' && (
                <>
                  <button
                    type="button"
                    onClick={() => setShowHint((h) => !h)}
                    className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-purple-300/20 text-xs font-medium text-amber-200 inline-flex items-center gap-1.5"
                  >
                    <Lightbulb className="w-3.5 h-3.5" />
                    {showHint ? 'Hide Hint' : 'Hint'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playButtonClickSound();
                      loadDrill(pieceKey, drillNumber);
                    }}
                    className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-purple-300/20 text-xs font-medium text-slate-200 inline-flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-amber-300" />
                    Retry Drill
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playButtonClickSound();
                      loadDrill(pieceKey, drillNumber + 1);
                    }}
                    className="px-3 py-2 rounded-xl purple-glow-btn text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-amber-300" />
                    New Drill
                  </button>
                </>
              )}

              {practiceMode === 'sandbox' && (
                <button
                  type="button"
                  onClick={() => {
                    playButtonClickSound();
                    loadSandbox(pieceKey);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-purple-300/20 text-xs font-medium text-slate-200 inline-flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-amber-300" />
                  Reset Sandbox
                </button>
              )}

              {onReviewLesson && (
                <button
                  type="button"
                  onClick={onReviewLesson}
                  className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-purple-300/20 text-xs font-medium text-slate-200"
                >
                  Review Lesson
                </button>
              )}
            </div>

            {showHint && practiceMode === 'drills' && (
              <div className="rounded-xl p-3 bg-amber-500/10 border border-amber-300/25 text-xs text-amber-100 leading-relaxed">
                <span className="font-semibold inline-flex items-center gap-1 mr-1">
                  <Sparkles className="w-3 h-3" /> Hint:
                </span>
                {currentDrill.hint}
              </div>
            )}

            {feedback && (
              <div
                className={`rounded-xl p-3.5 border text-xs sm:text-sm leading-relaxed space-y-2 ${
                  status === 'wrong'
                    ? 'bg-rose-500/15 border-rose-400/40 text-rose-100'
                    : 'bg-emerald-500/15 border-emerald-400/40 text-emerald-100'
                }`}
              >
                <p className="font-semibold inline-flex items-center gap-1.5">
                  {status === 'wrong' ? (
                    <XCircle className="w-4 h-4 text-rose-300" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                  )}
                  {status === 'wrong'
                    ? 'Let’s Fix That Move'
                    : practiceMode === 'drills'
                    ? 'Correct! Generating next endless drill...'
                    : 'Great Practice Move'}
                </p>
                <p>{feedback}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

interface PracticeViewProps {
  user: UserProfile | null;
  onUserUpdated: (user: UserProfile | null) => void;
}

export const PracticeView: React.FC<PracticeViewProps> = ({ user, onUserUpdated }) => {
  const [selectedPiece, setSelectedPiece] = useState<PiecePracticeKey>('piece-king');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="space-y-1">
        <p className="text-xs font-medium text-amber-300">
          Unlimited Interactive Piece Training · Zero Attempt Limits
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
          Unlimited Chess Piece Practice
        </h1>
        <p className="text-sm text-slate-300 max-w-2xl">
          Choose any of the 6 chess pieces to practise endlessly in 3D—complete dynamic captures, tactical drills, and explore legal vs. illegal moves with instant coaching.
        </p>
      </div>

      <UnlimitedPiecePractice
        pieceKey={selectedPiece}
        user={user}
        onUserUpdated={onUserUpdated}
        onSelectPieceKey={setSelectedPiece}
        showPieceTabs={true}
      />
    </div>
  );
};
