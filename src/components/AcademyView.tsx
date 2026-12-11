import { Chess } from 'chess.js';
import {
  AlertTriangle,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Infinity as InfinityIcon,
  Play,
  RotateCcw,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { ACADEMY_CATEGORIES } from '../data/curriculum';
import { PIECE_PRACTICE_SETS, type PiecePracticeKey } from '../data/piecePractice';
import type { AcademyLesson, UserProfile } from '../types/chess';
import { apiFetch } from '../utils/api';
import { playButtonClickSound, playMoveSound } from '../utils/sound';
import { ChessBoard3D } from './ChessBoard3D';
import { ChessPiece3D } from './ChessPiece3D';

const FinalKnowledgeMatch = lazy(() =>
  import('./FinalKnowledgeMatch').then((m) => ({ default: m.FinalKnowledgeMatch }))
);
const UnlimitedPiecePractice = lazy(() =>
  import('./PracticeView').then((m) => ({ default: m.UnlimitedPiecePractice }))
);
const TutorPanel = lazy(() =>
  import('./TutorPanel').then((m) => ({ default: m.TutorPanel }))
);

interface AcademyViewProps {
  lessons: AcademyLesson[];
  user: UserProfile | null;
  onUserUpdated: (user: UserProfile | null) => void;
}

export const AcademyView: React.FC<AcademyViewProps> = ({ lessons, user, onUserUpdated }) => {
  const [selectedCategory, setSelectedCategory] = useState<AcademyLesson['category']>('A');
  const categoryLessons = useMemo(
    () => lessons.filter((l) => l.category === selectedCategory),
    [lessons, selectedCategory]
  );

  const [selectedLessonId, setSelectedLessonId] = useState<string>(
    () => lessons.find((l) => l.category === 'A')?.id || lessons[0]?.id || ''
  );

  const activeLesson = useMemo(
    () => lessons.find((l) => l.id === selectedLessonId) || categoryLessons[0] || lessons[0],
    [lessons, selectedLessonId, categoryLessons]
  );

  const isPieceWithPractice = Boolean(activeLesson && PIECE_PRACTICE_SETS[activeLesson.id]);
  const [pieceMode, setPieceMode] = useState<'lesson' | 'practice'>('lesson');

  // Lesson Board State
  const [boardFen, setBoardFen] = useState(activeLesson?.fen || new Chess().fen());
  const [highlights, setHighlights] = useState<string[]>(activeLesson?.highlightSquares || []);
  const [goalStatus, setGoalStatus] = useState<'idle' | 'success' | 'retry'>('idle');
  const [goalFeedback, setGoalFeedback] = useState<string>('');
  const [demoStep, setDemoStep] = useState(0);
  const [isPlayingDemo, setIsPlayingDemo] = useState(false);
  const demoTimerRef = useRef<number | null>(null);

  const markCompleted = async (lessonId: string) => {
    try {
      const res = await apiFetch<{ user: UserProfile }>('/api/progress', {
        method: 'POST',
        body: JSON.stringify({ itemType: 'lesson', itemId: lessonId, score: 100 }),
      });
      if (res.user) onUserUpdated(res.user);
    } catch {
      // Ignore if offline
    }
  };

  useEffect(() => {
    if (!activeLesson) return;
    if (demoTimerRef.current) window.clearInterval(demoTimerRef.current);
    setIsPlayingDemo(false);
    setDemoStep(0);
    setBoardFen(activeLesson.fen);
    setHighlights(activeLesson.highlightSquares || []);
    setGoalStatus('idle');
    setGoalFeedback('');
    setPieceMode('lesson');
  }, [activeLesson?.id]);

  useEffect(() => {
    return () => {
      if (demoTimerRef.current) window.clearInterval(demoTimerRef.current);
    };
  }, []);

  const resetLessonBoard = () => {
    if (!activeLesson) return;
    if (demoTimerRef.current) window.clearInterval(demoTimerRef.current);
    setIsPlayingDemo(false);
    setDemoStep(0);
    setBoardFen(activeLesson.fen);
    setHighlights(activeLesson.highlightSquares || []);
    setGoalStatus('idle');
    setGoalFeedback('');
  };

  const stepDemoTo = (targetStep: number, movesList: string[]) => {
    if (!activeLesson) return;
    const chess = new Chess(activeLesson.fen);
    const maxStep = Math.max(0, Math.min(targetStep, movesList.length));
    let lastSq: string[] = [];
    for (let i = 0; i < maxStep; i++) {
      try {
        const m = chess.move(movesList[i]);
        if (m) lastSq = [m.from, m.to];
      } catch {
        break;
      }
    }
    setBoardFen(chess.fen());
    setDemoStep(maxStep);
    setHighlights(lastSq.length ? lastSq : activeLesson.highlightSquares || []);
  };

  const playDemoAnimation = (movesList: string[]) => {
    if (!activeLesson || movesList.length === 0) return;
    if (demoTimerRef.current) window.clearInterval(demoTimerRef.current);
    stepDemoTo(0, movesList);
    setIsPlayingDemo(true);
    let step = 0;
    demoTimerRef.current = window.setInterval(() => {
      step += 1;
      if (step > movesList.length) {
        if (demoTimerRef.current) window.clearInterval(demoTimerRef.current);
        setIsPlayingDemo(false);
        return;
      }
      stepDemoTo(step, movesList);
      playMoveSound('move');
    }, 850);
  };

  const handleLessonMove = ({
    from,
    to,
    promotion,
  }: {
    from: string;
    to: string;
    promotion?: 'q' | 'r' | 'b' | 'n';
  }) => {
    if (!activeLesson) return false;
    const chess = new Chess(boardFen);
    try {
      const move = chess.move({ from, to, promotion });
      if (!move) {
        playMoveSound('error');
        return false;
      }

      setBoardFen(chess.fen());
      setHighlights([move.from, move.to]);
      playMoveSound(move.captured ? 'capture' : 'move');

      const goal = activeLesson.interactiveGoal;
      if (goal && goal.mode !== 'square_click') {
        if (
          (goal.expectedFrom && goal.expectedTo && move.from === goal.expectedFrom && move.to === goal.expectedTo) ||
          (goal.expectedSan && move.san === goal.expectedSan)
        ) {
          setGoalStatus('success');
          setGoalFeedback(goal.successMessage);
          playMoveSound('win');
          markCompleted(activeLesson.id);
        } else {
          setGoalStatus('retry');
          setGoalFeedback(
            `Legal move (${move.san}), but try the lesson goal: ${goal.prompt} Click Reset to try again.`
          );
        }
      }
      return true;
    } catch {
      playMoveSound('error');
      return false;
    }
  };

  const handleSquareClick = (sq: string) => {
    const goal = activeLesson?.interactiveGoal;
    if (!goal || goal.mode !== 'square_click') return;
    if (sq === goal.targetSquare) {
      setGoalStatus('success');
      setGoalFeedback(goal.successMessage);
      setHighlights([sq]);
      playMoveSound('win');
      markCompleted(activeLesson.id);
    } else {
      setGoalStatus('retry');
      setGoalFeedback(`You clicked ${sq}. Keep looking for ${goal.targetSquare}!`);
      playMoveSound('error');
    }
  };

  const handleIllegalAttempt = (info: { from: string; to: string; reason: string }) => {
    setGoalStatus('retry');
    setGoalFeedback(`Illegal move (${info.from} → ${info.to}): ${info.reason}`);
    playMoveSound('error');
  };

  const isCompleted = activeLesson ? user?.completedLessons.includes(activeLesson.id) : false;
  const demoMoves = activeLesson?.demoMoves || [];

  const pieceSymbolForLesson =
    activeLesson?.id === 'piece-king'
      ? 'k'
      : activeLesson?.id === 'piece-queen'
      ? 'q'
      : activeLesson?.id === 'piece-rook'
      ? 'r'
      : activeLesson?.id === 'piece-bishop'
      ? 'b'
      : activeLesson?.id === 'piece-knight'
      ? 'n'
      : activeLesson?.id === 'piece-pawn'
      ? 'p'
      : null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-amber-300">
            ChessMaster Academy · {user ? `${user.completedLessons.length}/${lessons.length} Lessons Completed` : `${lessons.length} Interactive 3D Lessons`}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Learn Chess Step by Step
          </h1>
        </div>

        <button
          type="button"
          onClick={() => {
            playButtonClickSound();
            setSelectedCategory('H');
          }}
          className="px-4 py-2 rounded-xl purple-glow-btn text-xs sm:text-sm font-semibold inline-flex items-center gap-2 self-start md:self-auto"
        >
          <Award className="w-4 h-4 text-amber-300" />
          Chess Knowledge Challenge
        </button>
      </div>

      {/* Category Tabs A - H */}
      <div className="flex flex-wrap gap-2">
        {ACADEMY_CATEGORIES.map((cat) => {
          const active = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                playButtonClickSound();
                setSelectedCategory(cat.id);
                if (cat.id !== 'H') {
                  const first = lessons.find((l) => l.category === cat.id);
                  if (first) setSelectedLessonId(first.id);
                }
              }}
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap ${
                active
                  ? 'gold-glow-btn'
                  : 'bg-[#100b26] border border-purple-300/20 text-slate-200 hover:border-amber-300/40'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {selectedCategory === 'H' ? (
        <Suspense
          fallback={
            <div className="glass-panel rounded-2xl p-8 text-center text-sm text-amber-200 animate-pulse">
              Loading Final Knowledge Challenge...
            </div>
          }
        >
          <FinalKnowledgeMatch user={user} onUserUpdated={onUserUpdated} />
        </Suspense>
      ) : activeLesson ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Sidebar: Lessons in Category */}
          <div className="lg:col-span-3 glass-panel rounded-2xl p-4 space-y-2">
            <p className="text-xs font-semibold text-amber-300 px-2 pb-1">
              {ACADEMY_CATEGORIES.find((c) => c.id === selectedCategory)?.subtitle}
            </p>
            {categoryLessons.map((lesson) => {
              const active = lesson.id === activeLesson.id;
              const hasPractice = Boolean(PIECE_PRACTICE_SETS[lesson.id]);
              const practiceSolved = user?.practiceStats?.[lesson.id]?.solved ?? 0;
              const done = user?.completedLessons.includes(lesson.id);
              return (
                <button
                  key={lesson.id}
                  type="button"
                  onClick={() => {
                    playButtonClickSound();
                    setSelectedLessonId(lesson.id);
                  }}
                  className={`w-full text-left px-3 py-2.5 rounded-xl text-xs sm:text-sm transition-colors flex items-start justify-between gap-2 ${
                    active
                      ? 'bg-amber-400/15 border border-amber-300/40 text-amber-100 font-semibold'
                      : 'hover:bg-white/5 text-slate-300 border border-transparent'
                  }`}
                >
                  <div className="space-y-0.5 min-w-0">
                    <span className="leading-snug block">{lesson.title}</span>
                    {hasPractice && (
                      <span className="text-[11px] text-purple-300/80 block">
                        Unlimited Practice · {practiceSolved} solved
                      </span>
                    )}
                  </div>
                  {done && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />}
                </button>
              );
            })}
          </div>

          {/* Right Area: Either Unlimited Piece Practice OR Lesson Demo + Notes */}
          <div className="lg:col-span-9 space-y-4">
            {isPieceWithPractice && (
              <div className="flex items-center p-1 rounded-xl bg-[#0e0a22] border border-purple-300/20 max-w-md">
                <button
                  type="button"
                  onClick={() => setPieceMode('lesson')}
                  className={`flex-1 py-2 px-3 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                    pieceMode === 'lesson' ? 'gold-glow-btn' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  1. Learn Piece
                </button>
                <button
                  type="button"
                  onClick={() => setPieceMode('practice')}
                  className={`flex-1 py-2 px-3 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                    pieceMode === 'practice' ? 'gold-glow-btn' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <InfinityIcon className="w-3.5 h-3.5" />
                  2. Unlimited Practice
                </button>
              </div>
            )}

            {pieceMode === 'practice' && isPieceWithPractice ? (
              <Suspense
                fallback={
                  <div className="glass-panel rounded-2xl p-8 text-center text-sm text-amber-200 animate-pulse">
                    Loading Piece Practice Drills...
                  </div>
                }
              >
                <UnlimitedPiecePractice
                  pieceKey={activeLesson.id as PiecePracticeKey}
                  user={user}
                  onUserUpdated={onUserUpdated}
                  onReviewLesson={() => setPieceMode('lesson')}
                />
              </Suspense>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* 3D Lesson Board + Playback */}
                <div className="lg:col-span-7 space-y-3">
                  <ChessBoard3D
                    fen={boardFen}
                    interactive={true}
                    squareClickMode={activeLesson.interactiveGoal?.mode === 'square_click'}
                    highlightSquares={highlights}
                    onMove={handleLessonMove}
                    onSquareClick={handleSquareClick}
                    onIllegalMoveAttempt={handleIllegalAttempt}
                  />

                  <div className="glass-panel rounded-xl p-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={resetLessonBoard}
                        className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-medium text-slate-200 inline-flex items-center gap-1"
                      >
                        <RotateCcw className="w-3.5 h-3.5 text-amber-300" />
                        Reset
                      </button>

                      {demoMoves.length > 0 && (
                        <>
                          <button
                            type="button"
                            onClick={() => stepDemoTo(demoStep - 1, demoMoves)}
                            disabled={demoStep <= 0 || isPlayingDemo}
                            aria-label="Step back"
                            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-200 disabled:opacity-40"
                          >
                            <ChevronLeft className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => playDemoAnimation(demoMoves)}
                            disabled={isPlayingDemo}
                            className="px-3 py-1.5 rounded-lg gold-glow-btn text-xs font-semibold inline-flex items-center gap-1"
                          >
                            <Play className="w-3.5 h-3.5" />
                            Watch 3D Demo
                          </button>
                          <button
                            type="button"
                            onClick={() => stepDemoTo(demoStep + 1, demoMoves)}
                            disabled={demoStep >= demoMoves.length || isPlayingDemo}
                            aria-label="Step forward"
                            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-200 disabled:opacity-40"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>

                    {demoMoves.length > 0 && (
                      <span className="text-xs font-mono-tabular text-purple-200">
                        {demoMoves.join(' ')}
                      </span>
                    )}
                  </div>
                </div>

                {/* Lesson Details, Mistakes, Examples & AI Tutor */}
                <div className="lg:col-span-5 space-y-4">
                  <div className="glass-panel rounded-2xl p-5 space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <p className="text-xs font-medium text-amber-300">{activeLesson.categoryLabel}</p>
                        <h2 className="font-display text-xl font-bold text-white leading-snug">
                          {activeLesson.title}
                        </h2>
                      </div>

                      {pieceSymbolForLesson && (
                        <div className="w-12 h-12 rounded-xl bg-white/5 border border-amber-300/25 p-1.5 shrink-0">
                          <ChessPiece3D type={pieceSymbolForLesson} color="w" />
                        </div>
                      )}
                    </div>

                    <p className="text-sm font-medium text-purple-100">{activeLesson.summary}</p>
                    <p className="text-sm text-slate-300 leading-relaxed">{activeLesson.explanation}</p>

                    {activeLesson.beginnerMistakes && activeLesson.beginnerMistakes.length > 0 && (
                      <div className="rounded-xl p-3.5 bg-amber-500/10 border border-amber-300/25 space-y-1.5">
                        <p className="text-xs font-semibold text-amber-200 inline-flex items-center gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Common Beginner Mistakes
                        </p>
                        <ul className="space-y-1 text-xs text-slate-200 list-disc pl-4">
                          {activeLesson.beginnerMistakes.map((m, i) => (
                            <li key={i}>{m}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {(activeLesson.goodExample || activeLesson.badExample) && (
                      <div className="grid grid-cols-1 gap-2 text-xs">
                        {activeLesson.goodExample && (
                          <div className="rounded-xl p-2.5 bg-emerald-500/10 border border-emerald-400/30 text-emerald-100 flex items-start gap-2">
                            <ThumbsUp className="w-3.5 h-3.5 text-emerald-300 shrink-0 mt-0.5" />
                            <span>{activeLesson.goodExample}</span>
                          </div>
                        )}
                        {activeLesson.badExample && (
                          <div className="rounded-xl p-2.5 bg-rose-500/10 border border-rose-400/30 text-rose-100 flex items-start gap-2">
                            <ThumbsDown className="w-3.5 h-3.5 text-rose-300 shrink-0 mt-0.5" />
                            <span>{activeLesson.badExample}</span>
                          </div>
                        )}
                      </div>
                    )}

                    {activeLesson.interactiveGoal && (
                      <div
                        className={`rounded-xl p-3.5 border space-y-2 ${
                          goalStatus === 'success'
                            ? 'bg-emerald-500/15 border-emerald-400/40'
                            : goalStatus === 'retry'
                            ? 'bg-amber-500/15 border-amber-400/40'
                            : 'bg-purple-500/10 border-purple-300/25'
                        }`}
                      >
                        <div className="flex items-center gap-2 text-xs font-semibold text-amber-200">
                          <Sparkles className="w-4 h-4 text-amber-300" />
                          Try It on the 3D Board
                        </div>
                        <p className="text-xs sm:text-sm text-white leading-relaxed">
                          {activeLesson.interactiveGoal.prompt}
                        </p>
                        {goalFeedback && (
                          <p
                            className={`text-xs font-medium ${
                              goalStatus === 'success' ? 'text-emerald-300' : 'text-amber-200'
                            }`}
                          >
                            {goalFeedback}
                          </p>
                        )}
                      </div>
                    )}

                    {isPieceWithPractice ? (
                      <button
                        type="button"
                        onClick={() => {
                          playButtonClickSound();
                          setPieceMode('practice');
                        }}
                        className="w-full py-3 px-4 rounded-xl gold-glow-btn text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2"
                      >
                        <InfinityIcon className="w-4 h-4" />
                        Open Unlimited {activeLesson.title.split('·')[1]?.split('—')[0]?.trim() || 'Piece'} Practice
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => markCompleted(activeLesson.id)}
                        disabled={isCompleted}
                        className={`px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                          isCompleted
                            ? 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-200'
                            : 'purple-glow-btn'
                        }`}
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        {isCompleted ? 'Lesson Completed ✓' : 'Mark Lesson Complete'}
                      </button>
                    )}
                  </div>

                  <Suspense
                    fallback={
                      <div className="glass-panel rounded-2xl p-4 text-xs text-amber-200 animate-pulse">
                        Loading AI Tutor...
                      </div>
                    }
                  >
                    <TutorPanel
                      fen={boardFen}
                      pgn=""
                      onHighlightSquares={(sqs) => setHighlights(sqs)}
                      onDemonstrateMoves={(moves) => playDemoAnimation(moves)}
                    />
                  </Suspense>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
};
