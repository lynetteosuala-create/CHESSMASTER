import { Chess, type PieceSymbol } from 'chess.js';
import {
  Bot,
  Flag,
  FlipVertical2,
  Globe,
  Handshake,
  Lightbulb,
  Plus,
  RotateCcw,
  Swords,
  Undo2,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import type { BoardTheme, PlatformSettings, UserProfile } from '../types/chess';
import {
  AI_DIFFICULTY_LABELS,
  AI_PERSONALITY_LABELS,
  evaluateBoard,
  pickAiMove,
  type AiDifficulty,
  type AiPersonality,
} from '../utils/aiEngine';
import { apiFetch } from '../utils/api';
import {
  getSoundPreferences,
  playButtonClickSound,
  playMoveSound,
  subscribeSoundPreferences,
  updateSoundPreferences,
} from '../utils/sound';
import { ChessBoard3D } from './ChessBoard3D';
import { ChessPiece3D } from './ChessPiece3D';

const MultiplayerView = lazy(() =>
  import('./MultiplayerView').then((m) => ({ default: m.MultiplayerView }))
);
const TutorPanel = lazy(() =>
  import('./TutorPanel').then((m) => ({ default: m.TutorPanel }))
);

interface PlayViewProps {
  user: UserProfile | null;
  settings: PlatformSettings;
  initialMode?: 'ai' | 'local' | 'online';
  onUserUpdated: (user: UserProfile | null) => void;
}

const PIECE_ORDER: Record<PieceSymbol, number> = { q: 9, r: 5, b: 3, n: 3, p: 1, k: 0 };

function computeCaptured(fen: string) {
  const chess = new Chess(fen);
  const startCounts: Record<'w' | 'b', Record<PieceSymbol, number>> = {
    w: { p: 8, n: 2, b: 2, r: 2, q: 1, k: 1 },
    b: { p: 8, n: 2, b: 2, r: 2, q: 1, k: 1 },
  };
  for (const row of chess.board()) {
    for (const sq of row) {
      if (sq) {
        startCounts[sq.color][sq.type] = Math.max(0, startCounts[sq.color][sq.type] - 1);
      }
    }
  }
  const capturedByWhite: PieceSymbol[] = [];
  const capturedByBlack: PieceSymbol[] = [];
  let whiteMat = 0;
  let blackMat = 0;

  (['q', 'r', 'b', 'n', 'p'] as PieceSymbol[]).forEach((t) => {
    for (let i = 0; i < startCounts.b[t]; i++) {
      capturedByWhite.push(t);
      whiteMat += PIECE_ORDER[t];
    }
    for (let i = 0; i < startCounts.w[t]; i++) {
      capturedByBlack.push(t);
      blackMat += PIECE_ORDER[t];
    }
  });

  return {
    capturedByWhite,
    capturedByBlack,
    advantage: whiteMat - blackMat,
  };
}

export const PlayView: React.FC<PlayViewProps> = ({
  user,
  settings,
  initialMode = 'ai',
  onUserUpdated,
}) => {
  const [mode, setMode] = useState<'ai' | 'local' | 'online'>(initialMode);
  const [difficulty, setDifficulty] = useState<AiDifficulty>(settings.defaultAiLevel || 'easy');
  const [personality, setPersonality] = useState<AiPersonality>('balanced');
  const [playerColor, setPlayerColor] = useState<'w' | 'b'>('w');
  const [orientation, setOrientation] = useState<'w' | 'b'>('w');
  const [prefs, setPrefs] = useState(getSoundPreferences);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => subscribeSoundPreferences(setPrefs), []);

  const gameRef = useRef(new Chess());
  const [fen, setFen] = useState(gameRef.current.fen());
  const [history, setHistory] = useState<string[]>([]);
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
  const [hintMove, setHintMove] = useState<{ from: string; to: string } | null>(null);
  const [tutorHighlights, setTutorHighlights] = useState<string[]>([]);
  const [aiThinking, setAiThinking] = useState(false);
  const [showTutor, setShowTutor] = useState(false);
  const [demoNotice, setDemoNotice] = useState<string | null>(null);

  // Manual Game Resolution (Resign / Draw Offer)
  const [manualResult, setManualResult] = useState<{
    over: boolean;
    winner: 'white' | 'black' | 'draw';
    label: string;
  } | null>(null);
  const [drawOfferPending, setDrawOfferPending] = useState<'w' | 'b' | null>(null);
  const savedResultRef = useRef(false);

  const chessView = useMemo(() => new Chess(fen), [fen]);
  const turn = chessView.turn();
  const captured = useMemo(() => computeCaptured(fen), [fen]);

  const gameStatus = useMemo(() => {
    if (manualResult) return manualResult;
    if (chessView.isCheckmate()) {
      const winner = turn === 'w' ? ('black' as const) : ('white' as const);
      return {
        over: true,
        winner,
        label: winner === 'white' ? 'Checkmate · White Wins' : 'Checkmate · Black Wins',
      };
    }
    if (chessView.isStalemate()) {
      return { over: true, winner: 'draw' as const, label: 'Draw · Stalemate' };
    }
    if (chessView.isThreefoldRepetition()) {
      return { over: true, winner: 'draw' as const, label: 'Draw · Threefold Repetition' };
    }
    if (chessView.isInsufficientMaterial()) {
      return { over: true, winner: 'draw' as const, label: 'Draw · Insufficient Material' };
    }
    if (chessView.isDraw()) {
      return { over: true, winner: 'draw' as const, label: 'Draw · 50-Move Rule' };
    }
    if (chessView.inCheck()) {
      return {
        over: false,
        winner: null,
        label: `${turn === 'w' ? 'White' : 'Black'} is in Check`,
      };
    }
    return {
      over: false,
      winner: null,
      label: `${turn === 'w' ? 'White' : 'Black'} to move`,
    };
  }, [chessView, turn, manualResult]);

  // Persist completed AI/Local game once
  useEffect(() => {
    if (mode === 'online' || !gameStatus.over || !gameStatus.winner || savedResultRef.current) return;
    savedResultRef.current = true;
    playMoveSound(gameStatus.label.includes('Checkmate') ? 'checkmate' : 'win');

    const aiLabel = `ChessMaster AI (${AI_DIFFICULTY_LABELS[difficulty]})`;
    const whiteName =
      mode === 'ai'
        ? playerColor === 'w'
          ? user?.username || 'You'
          : aiLabel
        : user?.username || 'Player 1 (White)';
    const blackName =
      mode === 'ai'
        ? playerColor === 'b'
          ? user?.username || 'You'
          : aiLabel
        : 'Player 2 (Black)';

    apiFetch<{ user: UserProfile | null }>('/api/matches', {
      method: 'POST',
      body: JSON.stringify({
        mode,
        whiteName,
        blackName,
        result: gameStatus.label,
        winner: gameStatus.winner,
        pgn: gameRef.current.pgn(),
        movesCount: gameRef.current.history().length,
        playerColor,
      }),
    })
      .then((res) => {
        if (res.user) onUserUpdated(res.user);
      })
      .catch(() => {});
  }, [gameStatus, mode, playerColor, difficulty, user, onUserUpdated]);

  // Trigger AI turn automatically
  useEffect(() => {
    if (mode !== 'ai' || gameStatus.over) return;
    if (turn === playerColor) return;

    setAiThinking(true);
    const timer = window.setTimeout(() => {
      const move = pickAiMove(gameRef.current.fen(), difficulty, personality);
      if (move) {
        const played = gameRef.current.move(move);
        if (played) {
          setFen(gameRef.current.fen());
          setHistory(gameRef.current.history());
          setLastMove({ from: played.from, to: played.to });
          setHintMove(null);
          if (gameRef.current.isCheckmate()) playMoveSound('checkmate');
          else if (gameRef.current.inCheck()) playMoveSound('check');
          else if (played.captured) playMoveSound('capture');
          else playMoveSound('move');
        }
      }
      setAiThinking(false);
    }, 440);

    return () => window.clearTimeout(timer);
  }, [fen, mode, turn, playerColor, difficulty, personality, gameStatus.over]);

  const handleUserMove = ({
    from,
    to,
    promotion,
  }: {
    from: string;
    to: string;
    promotion?: 'q' | 'r' | 'b' | 'n';
  }) => {
    if (aiThinking || gameStatus.over) return false;
    if (mode === 'ai' && gameRef.current.turn() !== playerColor) return false;

    try {
      const played = gameRef.current.move({ from, to, promotion });
      if (!played) {
        playMoveSound('error');
        return false;
      }
      setFen(gameRef.current.fen());
      setHistory(gameRef.current.history());
      setLastMove({ from: played.from, to: played.to });
      setHintMove(null);
      setTutorHighlights([]);
      setDemoNotice(null);
      setDrawOfferPending(null);

      if (gameRef.current.isCheckmate()) playMoveSound('checkmate');
      else if (gameRef.current.inCheck()) playMoveSound('check');
      else if (played.captured) playMoveSound('capture');
      else playMoveSound('move');
      return true;
    } catch {
      playMoveSound('error');
      return false;
    }
  };

  const restartGame = (newMode: 'ai' | 'local' = mode === 'online' ? 'ai' : mode, newColor = playerColor) => {
    playButtonClickSound();
    gameRef.current = new Chess();
    savedResultRef.current = false;
    setManualResult(null);
    setDrawOfferPending(null);
    setFen(gameRef.current.fen());
    setHistory([]);
    setLastMove(null);
    setHintMove(null);
    setTutorHighlights([]);
    setDemoNotice(null);
    setAiThinking(false);
    setOrientation(newMode === 'ai' ? newColor : 'w');
  };

  const handleUndo = () => {
    if (aiThinking || history.length === 0 || manualResult) return;
    playButtonClickSound();
    if (mode === 'ai') {
      if (gameRef.current.turn() === playerColor && history.length >= 2) {
        gameRef.current.undo();
        gameRef.current.undo();
      } else {
        gameRef.current.undo();
      }
    } else {
      gameRef.current.undo();
    }
    savedResultRef.current = false;
    const h = gameRef.current.history({ verbose: true });
    const prevLast = h[h.length - 1];
    setFen(gameRef.current.fen());
    setHistory(gameRef.current.history());
    setLastMove(prevLast ? { from: prevLast.from, to: prevLast.to } : null);
    setHintMove(null);
    setDrawOfferPending(null);
  };

  const handleResign = () => {
    if (gameStatus.over || aiThinking) return;
    playButtonClickSound();
    const resigningSide = mode === 'ai' ? playerColor : turn;
    const winner = resigningSide === 'w' ? 'black' : 'white';
    setManualResult({
      over: true,
      winner,
      label: `${resigningSide === 'w' ? 'White' : 'Black'} Resigned · ${winner === 'white' ? 'White' : 'Black'} Wins`,
    });
  };

  const handleOfferDraw = () => {
    if (gameStatus.over || aiThinking) return;
    playButtonClickSound();
    if (mode === 'ai') {
      const score = evaluateBoard(gameRef.current); // + is good for White
      const aiScore = playerColor === 'w' ? -score : score;
      if (aiScore <= 50 && history.length >= 12) {
        setManualResult({
          over: true,
          winner: 'draw',
          label: 'Draw Agreed · ChessMaster AI Accepted',
        });
      } else {
        setDemoNotice('ChessMaster AI declined the draw offer and wants to play on!');
      }
    } else {
      setDrawOfferPending(turn);
    }
  };

  const handleShowHint = () => {
    if (gameStatus.over || aiThinking) return;
    playButtonClickSound();
    const best = pickAiMove(gameRef.current.fen(), 'intermediate');
    if (best) {
      setHintMove({ from: best.from, to: best.to });
    }
  };

  const handleTutorDemo = (moves: string[]) => {
    const temp = new Chess(fen);
    const squares: string[] = [];
    const applied: string[] = [];
    for (const san of moves) {
      try {
        const m = temp.move(san);
        if (!m) break;
        applied.push(m.san);
        squares.push(m.from, m.to);
      } catch {
        break;
      }
    }
    if (applied.length > 0) {
      setTutorHighlights(squares);
      setDemoNotice(`Tutor line previewed: ${applied.join(' → ')} (highlighted on 3D board)`);
    }
  };

  const movePairs: Array<{ num: number; white: string; black?: string }> = [];
  for (let i = 0; i < history.length; i += 2) {
    movePairs.push({
      num: Math.floor(i / 2) + 1,
      white: history[i],
      black: history[i + 1],
    });
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 sm:py-4 space-y-3">
      {/* Header & Mode Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-amber-300">Official FIDE Chess Rules · Interactive 3D Board</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Play Chess Arena
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* 3-Mode Switch */}
          <div className="flex items-center p-1 rounded-xl bg-[#0e0a22] border border-purple-300/20">
            <button
              type="button"
              onClick={() => {
                setMode('ai');
                restartGame('ai', playerColor);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors ${
                mode === 'ai' ? 'gold-glow-btn' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Bot className="w-4 h-4" />
              vs AI
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('local');
                restartGame('local', 'w');
              }}
              className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors ${
                mode === 'local' ? 'gold-glow-btn' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Users className="w-4 h-4" />
              2-Player Local
            </button>
            <button
              type="button"
              onClick={() => {
                playButtonClickSound();
                setMode('online');
              }}
              className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors ${
                mode === 'online' ? 'gold-glow-btn' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Globe className="w-4 h-4" />
              Online Multiplayer
            </button>
          </div>

          {mode === 'ai' && (
            <>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as AiDifficulty)}
                aria-label="AI Difficulty"
                className="px-3 py-2 rounded-xl bg-[#0e0a22] border border-purple-300/20 text-xs sm:text-sm text-amber-100 focus:outline-none focus:border-amber-400"
              >
                <option value="beginner">AI: Beginner</option>
                <option value="easy">AI: Easy</option>
                <option value="intermediate">AI: Intermediate</option>
                <option value="advanced">AI: Advanced</option>
                <option value="expert">AI: Expert</option>
              </select>

              <select
                value={personality}
                onChange={(e) => setPersonality(e.target.value as AiPersonality)}
                aria-label="AI Style"
                className="px-3 py-2 rounded-xl bg-[#0e0a22] border border-purple-300/20 text-xs sm:text-sm text-amber-100 focus:outline-none focus:border-amber-400"
              >
                {(Object.keys(AI_PERSONALITY_LABELS) as AiPersonality[]).map((pKey) => (
                  <option key={pKey} value={pKey}>
                    Style: {AI_PERSONALITY_LABELS[pKey]}
                  </option>
                ))}
              </select>

              <select
                value={playerColor}
                onChange={(e) => {
                  const col = e.target.value === 'b' ? 'b' : 'w';
                  setPlayerColor(col);
                  restartGame('ai', col);
                }}
                aria-label="Play As Color"
                className="px-3 py-2 rounded-xl bg-[#0e0a22] border border-purple-300/20 text-xs sm:text-sm text-amber-100 focus:outline-none focus:border-amber-400"
              >
                <option value="w">Play White</option>
                <option value="b">Play Black</option>
              </select>
            </>
          )}

          {mode !== 'online' && (
            <select
              value={prefs.boardTheme}
              onChange={(e) => updateSoundPreferences({ boardTheme: e.target.value as BoardTheme })}
              aria-label="Board Theme"
              className="px-3 py-2 rounded-xl bg-[#0e0a22] border border-purple-300/20 text-xs sm:text-sm text-slate-200 focus:outline-none focus:border-amber-400"
            >
              <option value="royal">Royal Gold 3D</option>
              <option value="midnight">Midnight Indigo 3D</option>
              <option value="obsidian">Obsidian Violet 3D</option>
            </select>
          )}
        </div>
      </div>

      {mode === 'online' ? (
        <Suspense
          fallback={
            <div className="glass-panel rounded-2xl p-8 text-center text-sm text-amber-200 animate-pulse">
              Connecting to Multiplayer Lobby...
            </div>
          }
        >
          <MultiplayerView user={user} embedded={true} />
        </Suspense>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Compact 3D Chessboard Column ensuring full 64-square visibility without scrolling */}
          <div className="lg:col-span-7 space-y-2.5">
            {/* Top Opponent Strip */}
            <div className="glass-panel rounded-xl px-4 py-2 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span
                  className={`w-3 h-3 rounded-full ${
                    orientation === 'w' ? 'bg-slate-800 border border-amber-300/60' : 'bg-amber-300'
                  }`}
                />
                <span className="text-xs sm:text-sm font-semibold text-white">
                  {orientation === 'w'
                    ? mode === 'ai' && playerColor === 'w'
                      ? `ChessMaster AI (${AI_DIFFICULTY_LABELS[difficulty]})`
                      : mode === 'ai'
                      ? user?.username || 'You (Black)'
                      : 'Player 2 (Black)'
                    : mode === 'ai' && playerColor === 'b'
                    ? `ChessMaster AI (${AI_DIFFICULTY_LABELS[difficulty]})`
                    : mode === 'ai'
                    ? user?.username || 'You (White)'
                    : 'Player 1 (White)'}
                </span>
                {aiThinking && <span className="text-xs text-amber-300">Thinking...</span>}
              </div>
              <div className="flex items-center gap-1">
                {(orientation === 'w' ? captured.capturedByBlack : captured.capturedByWhite).map((p, i) => (
                  <span key={i} className="w-4 h-4 inline-block">
                    <ChessPiece3D type={p} color={orientation === 'w' ? 'w' : 'b'} />
                  </span>
                ))}
              </div>
            </div>

            <ChessBoard3D
              fen={fen}
              orientation={orientation}
              interactive={!gameStatus.over && !aiThinking}
              allowedColor={mode === 'ai' ? playerColor : 'both'}
              lastMove={lastMove}
              hintMove={hintMove}
              highlightSquares={tutorHighlights}
              theme={prefs.boardTheme}
              compact={true}
              onMove={handleUserMove}
              onFlipBoard={() => setOrientation((o) => (o === 'w' ? 'b' : 'w'))}
            />

            {/* Bottom Player Strip */}
            <div className="glass-panel rounded-xl px-4 py-2 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span
                  className={`w-3 h-3 rounded-full ${
                    orientation === 'w' ? 'bg-amber-300' : 'bg-slate-800 border border-amber-300/60'
                  }`}
                />
                <span className="text-xs sm:text-sm font-semibold text-white">
                  {orientation === 'w'
                    ? mode === 'ai' && playerColor === 'w'
                      ? user?.username || 'You (White)'
                      : mode === 'ai'
                      ? `ChessMaster AI (${AI_DIFFICULTY_LABELS[difficulty]})`
                      : 'Player 1 (White)'
                    : mode === 'ai' && playerColor === 'b'
                    ? user?.username || 'You (Black)'
                    : mode === 'ai'
                    ? `ChessMaster AI (${AI_DIFFICULTY_LABELS[difficulty]})`
                    : 'Player 2 (Black)'}
                </span>
                {captured.advantage !== 0 && (
                  <span className="text-xs font-mono-tabular text-amber-300">
                    {captured.advantage > 0 ? `+${captured.advantage} White` : `+${Math.abs(captured.advantage)} Black`}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1">
                {(orientation === 'w' ? captured.capturedByWhite : captured.capturedByBlack).map((p, i) => (
                  <span key={i} className="w-4 h-4 inline-block">
                    <ChessPiece3D type={p} color={orientation === 'w' ? 'b' : 'w'} />
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Right Controls, Draw Offer, Status, History & Tutor */}
          <div className="lg:col-span-5 space-y-3.5">
            {/* Live Status Banner */}
            <div
              className={`glass-panel rounded-2xl p-4 border ${
                gameStatus.over
                  ? 'border-amber-400/50 bg-amber-500/10'
                  : chessView.inCheck()
                  ? 'border-rose-400/50 bg-rose-500/10'
                  : 'border-purple-300/20'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-slate-400">Match Status</p>
                  <p className="font-display text-lg font-bold text-white">{gameStatus.label}</p>
                </div>
                <Swords className="w-6 h-6 text-amber-300 shrink-0" />
              </div>
              {demoNotice && <p className="text-xs text-purple-200 mt-2">{demoNotice}</p>}
            </div>

            {/* Incoming Draw Offer (2-Player Local) */}
            {drawOfferPending && !gameStatus.over && (
              <div className="glass-panel rounded-2xl p-4 border-amber-400/50 space-y-2.5">
                <p className="text-xs sm:text-sm font-semibold text-amber-200">
                  {drawOfferPending === 'w' ? 'White' : 'Black'} offered a Draw. Accept?
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setManualResult({ over: true, winner: 'draw', label: 'Draw · Mutual Agreement' });
                      setDrawOfferPending(null);
                    }}
                    className="px-4 py-1.5 rounded-xl gold-glow-btn text-xs font-semibold"
                  >
                    Accept Draw
                  </button>
                  <button
                    type="button"
                    onClick={() => setDrawOfferPending(null)}
                    className="px-4 py-1.5 rounded-xl bg-white/5 border border-purple-300/20 text-xs font-medium text-slate-200"
                  >
                    Decline
                  </button>
                </div>
              </div>
            )}

            {/* Complete Game Action Toolbar */}
            <div className="glass-panel rounded-2xl p-3.5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => restartGame()}
                className="px-3 py-2 rounded-xl gold-glow-btn text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                New Game
              </button>

              <button
                type="button"
                onClick={handleUndo}
                disabled={history.length === 0 || aiThinking || Boolean(manualResult)}
                className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-purple-300/20 text-xs font-medium text-slate-100 inline-flex items-center gap-1.5 disabled:opacity-40"
              >
                <Undo2 className="w-3.5 h-3.5 text-amber-300" />
                Undo
              </button>

              <button
                type="button"
                onClick={() => restartGame()}
                className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-purple-300/20 text-xs font-medium text-slate-100 inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5 text-amber-300" />
                Restart
              </button>

              <button
                type="button"
                onClick={() => setOrientation((o) => (o === 'w' ? 'b' : 'w'))}
                className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-purple-300/20 text-xs font-medium text-slate-100 inline-flex items-center gap-1.5"
              >
                <FlipVertical2 className="w-3.5 h-3.5 text-purple-300" />
                Flip
              </button>

              <button
                type="button"
                onClick={handleOfferDraw}
                disabled={gameStatus.over || aiThinking || history.length < 2}
                className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-purple-300/20 text-xs font-medium text-slate-100 inline-flex items-center gap-1.5 disabled:opacity-40"
              >
                <Handshake className="w-3.5 h-3.5 text-amber-300" />
                Offer Draw
              </button>

              <button
                type="button"
                onClick={handleResign}
                disabled={gameStatus.over || aiThinking}
                className="px-3 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/30 text-xs font-medium text-rose-100 inline-flex items-center gap-1.5 disabled:opacity-40"
              >
                <Flag className="w-3.5 h-3.5" />
                Resign
              </button>

              <button
                type="button"
                onClick={handleShowHint}
                disabled={gameStatus.over || aiThinking}
                className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-purple-300/20 text-xs font-medium text-slate-100 inline-flex items-center gap-1.5 disabled:opacity-40"
              >
                <Lightbulb className="w-3.5 h-3.5 text-emerald-300" />
                Hint
              </button>

              <button
                type="button"
                onClick={() => updateSoundPreferences({ muted: !prefs.muted })}
                aria-label={prefs.muted ? 'Unmute sounds' : 'Mute sounds'}
                className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-purple-300/20 text-xs font-medium text-slate-100 inline-flex items-center gap-1.5"
              >
                {prefs.muted ? (
                  <VolumeX className="w-3.5 h-3.5 text-slate-400" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5 text-amber-300" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setShowTutor((s) => !s)}
                className="ml-auto px-3 py-2 rounded-xl purple-glow-btn text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Bot className="w-3.5 h-3.5 text-amber-300" />
                {showTutor ? 'Hide AI Tutor' : 'AI Tutor'}
              </button>
            </div>

            {/* Move History Table */}
            <div className="glass-panel rounded-2xl p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-white">Move History</h2>
                <span className="text-xs font-mono-tabular text-slate-400">{history.length} ply</span>
              </div>

              {movePairs.length === 0 ? (
                <p className="text-xs text-slate-400 py-3 text-center">
                  No moves played yet. Click a piece on the 3D board to start the match.
                </p>
              ) : (
                <div className="max-h-48 overflow-y-auto divide-y divide-purple-300/10 font-mono-tabular text-xs sm:text-sm">
                  {movePairs.map((pair) => (
                    <div key={pair.num} className="grid grid-cols-12 py-1.5 px-2 hover:bg-white/5 rounded">
                      <span className="col-span-2 text-slate-500">{pair.num}.</span>
                      <span className="col-span-5 text-amber-100 font-medium">{pair.white}</span>
                      <span className="col-span-5 text-purple-200">{pair.black || '—'}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {showTutor && (
              <Suspense
                fallback={
                  <div className="glass-panel rounded-2xl p-4 text-xs text-amber-200 animate-pulse">
                    Loading AI Chess Tutor...
                  </div>
                }
              >
                <TutorPanel
                  fen={fen}
                  pgn={gameRef.current.pgn()}
                  onHighlightSquares={setTutorHighlights}
                  onDemonstrateMoves={handleTutorDemo}
                />
              </Suspense>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
