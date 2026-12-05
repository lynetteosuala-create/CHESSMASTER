import { Chess } from 'chess.js';
import {
  Award,
  CheckCircle2,
  Crown,
  Flag,
  Lightbulb,
  RotateCcw,
  Sparkles,
  Swords,
  TrendingUp,
  Undo2,
  XCircle,
} from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { AiDifficulty, KnowledgeChallengeSummary, UserProfile } from '../types/chess';
import { AI_DIFFICULTY_LABELS, evaluateBoard, pickAiMove } from '../utils/aiEngine';
import { apiFetch } from '../utils/api';
import { playButtonClickSound, playMoveSound } from '../utils/sound';
import { ChessBoard3D } from './ChessBoard3D';

interface FinalKnowledgeMatchProps {
  user: UserProfile | null;
  onUserUpdated: (user: UserProfile | null) => void;
}

const AI_TIERS: AiDifficulty[] = ['beginner', 'easy', 'intermediate', 'advanced', 'expert'];

export const FinalKnowledgeMatch: React.FC<FinalKnowledgeMatchProps> = ({ onUserUpdated }) => {
  const gameRef = useRef(new Chess());
  const [fen, setFen] = useState(gameRef.current.fen());
  const [history, setHistory] = useState<string[]>([]);
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
  const [hintMove, setHintMove] = useState<{ from: string; to: string } | null>(null);
  const [aiThinking, setAiThinking] = useState(false);

  // Adaptive Challenge Metrics
  const [tierIndex, setTierIndex] = useState<number>(0); // starts at Beginner, climbs up to Expert
  const [highestTierIdx, setHighestTierIdx] = useState<number>(0);
  const [correctDecisions, setCorrectDecisions] = useState(0);
  const [incorrectDecisions, setIncorrectDecisions] = useState(0);
  const [skillsSet, setSkillsSet] = useState<string[]>([]);
  const [areasSet, setAreasSet] = useState<string[]>([]);
  const [coachNote, setCoachNote] = useState(
    'Welcome to the Chess Knowledge Challenge! Play White against our adaptive examiner AI. Control the centre, develop your Knights and Bishops, protect pieces, castle early, and watch for checks!'
  );
  const [lastMoveQuality, setLastMoveQuality] = useState<'good' | 'warn' | 'info'>('info');
  const [report, setReport] = useState<KnowledgeChallengeSummary | null>(null);
  const savedReportRef = useRef(false);

  const currentAiTier = AI_TIERS[tierIndex] || 'beginner';
  const chessView = useMemo(() => new Chess(fen), [fen]);

  const addSkill = (label: string) => {
    setSkillsSet((prev) => (prev.includes(label) ? prev : [...prev, label]));
  };

  const addArea = (label: string) => {
    setAreasSet((prev) => (prev.includes(label) ? prev : [...prev, label]));
  };

  const finalizeReport = async (resultText: string, bonusPoints = 0) => {
    if (savedReportRef.current) return;
    savedReportRef.current = true;

    const total = Math.max(1, correctDecisions + incorrectDecisions);
    const accuracyPct = Math.round((correctDecisions / total) * 100);
    const rawScore = Math.min(100, Math.max(15, Math.round(accuracyPct * 0.7 + skillsSet.length * 6 + bonusPoints)));

    const summary: KnowledgeChallengeSummary = {
      score: rawScore,
      result: resultText,
      correctDecisions,
      incorrectDecisions,
      highestAiLevel: AI_TIERS[highestTierIdx] || 'beginner',
      skillsDemonstrated:
        skillsSet.length > 0 ? skillsSet : ['Legal Piece Movement & Turn Discipline'],
      areasToImprove:
        areasSet.length > 0
          ? areasSet
          : ['Keep scanning for opponent threats and undefended pieces every turn'],
      completedAt: new Date().toISOString(),
    };
    setReport(summary);

    try {
      const res = await apiFetch<{ user: UserProfile }>('/api/knowledge-challenge', {
        method: 'POST',
        body: JSON.stringify(summary),
      });
      if (res.user) onUserUpdated(res.user);
    } catch {
      // Offline fallback still shows full report UI
    }
  };

  // Trigger Adaptive AI Examiner Move on Black's Turn
  useEffect(() => {
    if (report || chessView.isGameOver()) return;
    if (chessView.turn() !== 'b') return;

    setAiThinking(true);
    const timer = window.setTimeout(() => {
      const move = pickAiMove(gameRef.current.fen(), currentAiTier);
      if (move) {
        const played = gameRef.current.move(move);
        if (played) {
          setFen(gameRef.current.fen());
          setHistory(gameRef.current.history());
          setLastMove({ from: played.from, to: played.to });
          setHintMove(null);

          if (gameRef.current.isCheckmate()) {
            playMoveSound('error');
            finalizeReport('Checkmated by Adaptive Examiner AI', 0);
          } else if (gameRef.current.isDraw()) {
            playMoveSound('win');
            finalizeReport('Hard-Fought Draw vs Examiner AI', 15);
          } else if (gameRef.current.inCheck()) {
            playMoveSound('check');
          } else if (played.captured) {
            playMoveSound('capture');
          } else {
            playMoveSound('move');
          }
        }
      }
      setAiThinking(false);
    }, 480);

    return () => window.clearTimeout(timer);
  }, [fen, report, chessView, currentAiTier]);

  const handlePlayerMove = ({
    from,
    to,
    promotion,
  }: {
    from: string;
    to: string;
    promotion?: 'q' | 'r' | 'b' | 'n';
  }) => {
    if (aiThinking || report || gameRef.current.turn() !== 'w') return false;

    const evalBefore = evaluateBoard(gameRef.current);
    try {
      const played = gameRef.current.move({ from, to, promotion });
      if (!played) {
        playMoveSound('error');
        return false;
      }

      const evalAfter = evaluateBoard(gameRef.current);
      const evalSwing = evalAfter - evalBefore; // from White's perspective

      // Detect demonstrated chess concepts
      if (played.flags.includes('k') || played.flags.includes('q')) addSkill('Castling & King Safety');
      if (played.flags.includes('e')) addSkill('En Passant Special Capture');
      if (played.flags.includes('p')) addSkill('Pawn Promotion');
      if (gameRef.current.inCheck()) addSkill('Delivering Checks');
      if (played.captured) addSkill('Tactical Captures');
      if (['e4', 'd4', 'c4', 'e5', 'd5'].includes(played.to)) addSkill('Centre Control');
      if (played.piece === 'n' || played.piece === 'b') addSkill('Piece Development');
      if (played.piece === 'r' || played.piece === 'q') addSkill('Major Piece Coordination');

      // Evaluate move decision quality & adapt AI difficulty
      const blunder = evalSwing <= -180 && !gameRef.current.isCheckmate();
      if (blunder) {
        setIncorrectDecisions((c) => c + 1);
        setLastMoveQuality('warn');
        addArea('Protecting Pieces & Avoiding Blunders');
        setTierIndex((idx) => Math.max(0, idx - 1));
        setCoachNote(
          `Caution on ${played.san}: that move may expose material or weaken defense. Before moving, scan whether your pieces are protected! Adaptive AI eased slightly to help you recover.`
        );
      } else {
        setCorrectDecisions((c) => c + 1);
        setLastMoveQuality('good');

        if ((correctDecisions + 1) % 3 === 0 && tierIndex < AI_TIERS.length - 1) {
          const nextIdx = Math.min(AI_TIERS.length - 1, tierIndex + 1);
          setTierIndex(nextIdx);
          setHighestTierIdx((h) => Math.max(h, nextIdx));
          setCoachNote(
            `Strong move (${played.san})! Because of your accurate play, the Challenge Examiner has adapted up to ${AI_DIFFICULTY_LABELS[AI_TIERS[nextIdx]]} difficulty.`
          );
        } else {
          let praise = `Solid decision (${played.san}).`;
          if (gameRef.current.isCheckmate()) praise = `Checkmate with ${played.san}! Outstanding mastery!`;
          else if (played.flags.includes('k') || played.flags.includes('q')) {
            praise = `Great castling (${played.san})! Your King is sheltered behind your pawns.`;
          } else if (played.flags.includes('e')) {
            praise = `Brilliant En Passant (${played.san})!`;
          } else if (played.flags.includes('p')) {
            praise = `Pawn promoted (${played.san})!`;
          } else if (gameRef.current.inCheck()) {
            praise = `Sharp check (${played.san})! Keep coordinating your pieces.`;
          } else if (played.captured) {
            praise = `Clean capture (${played.san})!`;
          }
          setCoachNote(praise);
        }
      }

      setFen(gameRef.current.fen());
      setHistory(gameRef.current.history());
      setLastMove({ from: played.from, to: played.to });
      setHintMove(null);

      if (gameRef.current.isCheckmate()) {
        playMoveSound('checkmate');
        finalizeReport('Victory by Checkmate!', 25);
      } else if (gameRef.current.isDraw()) {
        playMoveSound('win');
        finalizeReport('Draw Achieved vs Examiner AI', 15);
      } else if (gameRef.current.inCheck()) {
        playMoveSound('check');
      } else if (played.captured) {
        playMoveSound('capture');
      } else {
        playMoveSound('move');
      }

      return true;
    } catch {
      playMoveSound('error');
      return false;
    }
  };

  const handleIllegalAttempt = (info: { from: string; to: string; reason: string }) => {
    setIncorrectDecisions((c) => c + 1);
    setLastMoveQuality('warn');
    addArea('Legal Piece Movement & Check Awareness');
    setCoachNote(`Illegal move (${info.from} → ${info.to}): ${info.reason}`);
    playMoveSound('error');
  };

  const handleUndo = () => {
    if (aiThinking || report || history.length === 0) return;
    if (gameRef.current.turn() === 'w' && history.length >= 2) {
      gameRef.current.undo();
      gameRef.current.undo();
    } else {
      gameRef.current.undo();
    }
    const h = gameRef.current.history({ verbose: true });
    const prev = h[h.length - 1];
    setFen(gameRef.current.fen());
    setHistory(gameRef.current.history());
    setLastMove(prev ? { from: prev.from, to: prev.to } : null);
    setHintMove(null);
  };

  const resetChallenge = () => {
    playButtonClickSound();
    gameRef.current = new Chess();
    savedReportRef.current = false;
    setFen(gameRef.current.fen());
    setHistory([]);
    setLastMove(null);
    setHintMove(null);
    setTierIndex(0);
    setHighestTierIdx(0);
    setCorrectDecisions(0);
    setIncorrectDecisions(0);
    setSkillsSet([]);
    setAreasSet([]);
    setLastMoveQuality('info');
    setReport(null);
    setCoachNote(
      'Fresh Knowledge Challenge started! Play White, control the centre, develop your minor pieces, and guard your King.'
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="glass-panel rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-amber-300 inline-flex items-center gap-1.5">
            <Crown className="w-4 h-4" />
            Adaptive AI Assessment Match
          </p>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
            Chess Knowledge Challenge
          </h2>
          <p className="text-xs sm:text-sm text-slate-300">
            Put every Academy rule, tactic, and strategy into practice against an adaptive AI that scales dynamically with your decisions.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="px-3.5 py-2 rounded-xl bg-[#0a0719] border border-amber-300/30 text-xs">
            <span className="text-slate-400 block">Adaptive Examiner Tier</span>
            <span className="font-display font-bold text-amber-300 inline-flex items-center gap-1 text-sm">
              <TrendingUp className="w-3.5 h-3.5" />
              {AI_DIFFICULTY_LABELS[currentAiTier]}
            </span>
          </div>
        </div>
      </div>

      {/* Results & Progress Report Screen when finished */}
      {report ? (
        <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6 border-amber-300/40">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-amber-300">Assessment Complete</p>
              <h3 className="font-display text-2xl sm:text-3xl font-bold text-white">
                {report.result}
              </h3>
            </div>
            <div className="px-5 py-3 rounded-2xl bg-gradient-to-br from-amber-400/20 to-purple-600/20 border border-amber-300/40 text-center">
              <p className="text-xs text-amber-200">Overall Knowledge Score</p>
              <p className="font-mono-tabular text-3xl font-bold text-amber-300">{report.score}%</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-2xl bg-[#090717] border border-purple-300/15 p-4">
              <p className="text-xs text-slate-400">Correct Decisions</p>
              <p className="font-mono-tabular text-2xl font-bold text-emerald-300 mt-1">
                {report.correctDecisions}
              </p>
            </div>
            <div className="rounded-2xl bg-[#090717] border border-purple-300/15 p-4">
              <p className="text-xs text-slate-400">Mistakes / Illegal Attempts</p>
              <p className="font-mono-tabular text-2xl font-bold text-rose-300 mt-1">
                {report.incorrectDecisions}
              </p>
            </div>
            <div className="rounded-2xl bg-[#090717] border border-purple-300/15 p-4">
              <p className="text-xs text-slate-400">Peak AI Level Faced</p>
              <p className="font-display text-xl font-bold text-amber-200 mt-1">
                {AI_DIFFICULTY_LABELS[report.highestAiLevel]}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-2xl bg-emerald-500/10 border border-emerald-400/30 p-5 space-y-2.5">
              <p className="text-sm font-semibold text-emerald-200 inline-flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                Skills Demonstrated
              </p>
              <ul className="space-y-1.5 text-xs sm:text-sm text-emerald-100 list-disc pl-5">
                {report.skillsDemonstrated.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl bg-amber-500/10 border border-amber-300/30 p-5 space-y-2.5">
              <p className="text-sm font-semibold text-amber-200 inline-flex items-center gap-2">
                <Sparkles className="w-4 h-4" />
                Areas Needing Practice
              </p>
              <ul className="space-y-1.5 text-xs sm:text-sm text-amber-100 list-disc pl-5">
                {report.areasToImprove.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-purple-300/15">
            <div className="inline-flex items-center gap-2 text-xs sm:text-sm text-amber-200">
              <Award className="w-5 h-5 text-amber-300" />
              {report.score >= 60
                ? 'Knowledge Challenge Champion badge saved to your Profile!'
                : 'Score saved to your Profile — replay anytime to climb above 60%!'}
            </div>
            <button
              type="button"
              onClick={resetChallenge}
              className="px-5 py-2.5 rounded-xl gold-glow-btn text-sm font-semibold inline-flex items-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              Play Challenge Again
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7">
            <ChessBoard3D
              fen={fen}
              allowedColor="w"
              interactive={!aiThinking}
              lastMove={lastMove}
              hintMove={hintMove}
              onMove={handlePlayerMove}
              onIllegalMoveAttempt={handleIllegalAttempt}
            />
          </div>

          <div className="lg:col-span-5 space-y-4">
            {/* Live Decision Counters */}
            <div className="grid grid-cols-3 gap-2.5">
              <div className="glass-panel rounded-xl p-3 text-center">
                <p className="text-[11px] text-slate-400">Good Moves</p>
                <p className="font-mono-tabular text-lg font-bold text-emerald-300">{correctDecisions}</p>
              </div>
              <div className="glass-panel rounded-xl p-3 text-center">
                <p className="text-[11px] text-slate-400">Mistakes</p>
                <p className="font-mono-tabular text-lg font-bold text-rose-300">{incorrectDecisions}</p>
              </div>
              <div className="glass-panel rounded-xl p-3 text-center">
                <p className="text-[11px] text-slate-400">Skills Shown</p>
                <p className="font-mono-tabular text-lg font-bold text-amber-300">{skillsSet.length}</p>
              </div>
            </div>

            <div className="glass-panel rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-lg font-bold text-white inline-flex items-center gap-2">
                  <Swords className="w-5 h-5 text-amber-300" />
                  Live Examiner Coaching
                </h3>
                {aiThinking && <span className="text-xs text-amber-300">Examiner thinking...</span>}
              </div>

              <div
                className={`rounded-xl p-3.5 border text-xs sm:text-sm leading-relaxed ${
                  lastMoveQuality === 'warn'
                    ? 'bg-rose-500/15 border-rose-400/35 text-rose-100'
                    : lastMoveQuality === 'good'
                    ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-100'
                    : 'bg-[#090717] border-purple-300/20 text-purple-100'
                }`}
              >
                <span className="font-semibold inline-flex items-center gap-1.5 mr-1">
                  {lastMoveQuality === 'warn' ? (
                    <XCircle className="w-4 h-4 text-rose-300" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-amber-300" />
                  )}
                  Feedback:
                </span>
                {coachNote}
              </div>

              {skillsSet.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-slate-400">Skills Detected So Far:</p>
                  <p className="text-xs text-emerald-200 leading-relaxed">{skillsSet.join(' · ')}</p>
                </div>
              )}

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={history.length === 0 || aiThinking}
                  className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-purple-300/20 text-xs font-medium text-slate-200 inline-flex items-center gap-1.5 disabled:opacity-40"
                >
                  <Undo2 className="w-3.5 h-3.5 text-amber-300" />
                  Undo
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const best = pickAiMove(gameRef.current.fen(), 'intermediate');
                    if (best) setHintMove({ from: best.from, to: best.to });
                  }}
                  disabled={aiThinking}
                  className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-purple-300/20 text-xs font-medium text-emerald-200 inline-flex items-center gap-1.5 disabled:opacity-40"
                >
                  <Lightbulb className="w-3.5 h-3.5" />
                  Hint
                </button>
                <button
                  type="button"
                  onClick={resetChallenge}
                  className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-purple-300/20 text-xs font-medium text-slate-200 inline-flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Restart
                </button>
                <button
                  type="button"
                  onClick={() => finalizeReport('Challenge Completed & Evaluated', history.length >= 10 ? 15 : 0)}
                  disabled={history.length < 4}
                  className="ml-auto px-4 py-2 rounded-xl gold-glow-btn text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-40"
                >
                  <Flag className="w-3.5 h-3.5" />
                  Finish & View Report
                </button>
              </div>
              {history.length < 4 && (
                <p className="text-[11px] text-slate-400">
                  Play at least 2 moves to generate your Knowledge Challenge Results Report anytime, or play through Checkmate!
                </p>
              )}
            </div>

            <div className="glass-panel rounded-2xl p-4 space-y-2">
              <p className="text-xs font-semibold text-slate-300">Challenge Move History</p>
              <p className="text-xs font-mono-tabular text-purple-100 max-h-28 overflow-y-auto">
                {history.length === 0
                  ? 'Make your opening move with White.'
                  : history
                      .map((m, idx) => (idx % 2 === 0 ? `${idx / 2 + 1}. ${m} ` : `${m} `))
                      .join('')}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
