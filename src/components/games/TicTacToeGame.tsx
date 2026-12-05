import { Bot, RotateCcw, Trophy, Users } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { playButtonClickSound, playMoveSound } from '../../utils/sound';

type Cell = 'X' | 'O' | null;

function checkWin(board: Cell[], size: number, winLen: number): { winner: 'X' | 'O'; line: number[] } | null {
  const dirs = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const start = board[r * size + c];
      if (!start) continue;
      for (const [dr, dc] of dirs) {
        const line = [r * size + c];
        let ok = true;
        for (let k = 1; k < winLen; k++) {
          const nr = r + dr * k;
          const nc = c + dc * k;
          if (nr < 0 || nr >= size || nc < 0 || nc >= size || board[nr * size + nc] !== start) {
            ok = false;
            break;
          }
          line.push(nr * size + nc);
        }
        if (ok) return { winner: start, line };
      }
    }
  }
  return null;
}

function minimax3x3(board: Cell[], isMax: boolean, depth: number): number {
  const res = checkWin(board, 3, 3);
  if (res?.winner === 'O') return 10 - depth;
  if (res?.winner === 'X') return depth - 10;
  if (board.every(Boolean)) return 0;

  let best = isMax ? -Infinity : Infinity;
  for (let i = 0; i < 9; i++) {
    if (!board[i]) {
      board[i] = isMax ? 'O' : 'X';
      const val = minimax3x3(board, !isMax, depth + 1);
      board[i] = null;
      best = isMax ? Math.max(best, val) : Math.min(best, val);
    }
  }
  return best;
}

function pickTttAiMove(board: Cell[], size: number, winLen: number, level: 'casual' | 'expert'): number {
  const empty = board.map((v, i) => (v === null ? i : -1)).filter((i) => i >= 0);
  if (empty.length === 0) return -1;

  if (level === 'casual' && Math.random() < 0.45) {
    return empty[Math.floor(Math.random() * empty.length)];
  }

  if (size === 3 && level === 'expert') {
    let bestScore = -Infinity;
    let bestIdx = empty[0];
    const copy = [...board];
    for (const idx of empty) {
      copy[idx] = 'O';
      const score = minimax3x3(copy, false, 0);
      copy[idx] = null;
      if (score > bestScore) {
        bestScore = score;
        bestIdx = idx;
      }
    }
    return bestIdx;
  }

  // Heuristic for 4x4 or casual: win -> block -> center -> random
  for (const sym of ['O', 'X'] as const) {
    for (const idx of empty) {
      const next = [...board];
      next[idx] = sym;
      if (checkWin(next, size, winLen)?.winner === sym) return idx;
    }
  }
  const center = size === 3 ? [4] : [5, 6, 9, 10];
  const openCenters = center.filter((i) => board[i] === null);
  if (openCenters.length) return openCenters[Math.floor(Math.random() * openCenters.length)];
  return empty[Math.floor(Math.random() * empty.length)];
}

interface TicTacToeGameProps {
  playerName?: string;
  onGameComplete?: (won: boolean) => void;
}

export const TicTacToeGame: React.FC<TicTacToeGameProps> = ({
  playerName = 'You',
  onGameComplete,
}) => {
  const [mode, setMode] = useState<'ai-expert' | 'ai-casual' | 'local'>('ai-expert');
  const [boardSize, setBoardSize] = useState<3 | 4>(3);
  const [board, setBoard] = useState<Cell[]>(Array(9).fill(null));
  const [turn, setTurn] = useState<'X' | 'O'>('X');
  const [scores, setScores] = useState({ x: 0, o: 0, draws: 0 });
  const [countedRound, setCountedRound] = useState(false);

  const winLen = boardSize;
  const winInfo = checkWin(board, boardSize, winLen);
  const isDraw = !winInfo && board.every(Boolean);
  const gameOver = Boolean(winInfo) || isDraw;

  const resetBoard = (newSize = boardSize) => {
    playButtonClickSound();
    setBoard(Array(newSize * newSize).fill(null));
    setTurn('X');
    setCountedRound(false);
  };

  useEffect(() => {
    if (!gameOver || countedRound) return;
    setCountedRound(true);
    if (winInfo?.winner === 'X') {
      setScores((s) => ({ ...s, x: s.x + 1 }));
      playMoveSound('win');
      onGameComplete?.(true);
    } else if (winInfo?.winner === 'O') {
      setScores((s) => ({ ...s, o: s.o + 1 }));
      playMoveSound('check');
      onGameComplete?.(false);
    } else {
      setScores((s) => ({ ...s, draws: s.draws + 1 }));
      onGameComplete?.(false);
    }
  }, [gameOver, countedRound, winInfo, onGameComplete]);

  useEffect(() => {
    if (mode === 'local' || gameOver || turn !== 'O') return;
    const t = window.setTimeout(() => {
      const idx = pickTttAiMove(board, boardSize, winLen, mode === 'ai-expert' ? 'expert' : 'casual');
      if (idx >= 0) {
        setBoard((prev) => {
          const next = [...prev];
          next[idx] = 'O';
          return next;
        });
        setTurn('X');
        playMoveSound('move');
      }
    }, 320);
    return () => window.clearTimeout(t);
  }, [mode, gameOver, turn, board, boardSize, winLen]);

  const handleCellClick = (idx: number) => {
    if (gameOver || board[idx] !== null) return;
    if (mode !== 'local' && turn !== 'X') return;
    setBoard((prev) => {
      const next = [...prev];
      next[idx] = turn;
      return next;
    });
    setTurn(turn === 'X' ? 'O' : 'X');
    playMoveSound('move');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-7 glass-panel rounded-2xl p-6 flex flex-col items-center space-y-5">
        <div className="w-full flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'ai-expert', label: 'Expert AI', icon: <Bot className="w-3.5 h-3.5" /> },
              { id: 'ai-casual', label: 'Casual AI', icon: <Bot className="w-3.5 h-3.5" /> },
              { id: 'local', label: '2-Player Local', icon: <Users className="w-3.5 h-3.5" /> },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setMode(m.id as typeof mode);
                  resetBoard(boardSize);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 ${
                  mode === m.id
                    ? 'gold-glow-btn'
                    : 'bg-[#090717] border border-purple-300/20 text-slate-300 hover:text-white'
                }`}
              >
                {m.icon}
                {m.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            {([3, 4] as const).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => {
                  setBoardSize(sz);
                  resetBoard(sz);
                }}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-mono-tabular font-semibold ${
                  boardSize === sz
                    ? 'bg-purple-500/30 border border-purple-300/50 text-white'
                    : 'bg-[#090717] border border-purple-300/15 text-slate-400'
                }`}
              >
                {sz}×{sz}
              </button>
            ))}
          </div>
        </div>

        <div
          className={`grid gap-3 w-full max-w-sm ${
            boardSize === 3 ? 'grid-cols-3' : 'grid-cols-4'
          }`}
        >
          {board.map((cell, idx) => {
            const isWinCell = winInfo?.line.includes(idx);
            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleCellClick(idx)}
                className={`aspect-square rounded-2xl border text-3xl sm:text-4xl font-display font-bold flex items-center justify-center transition-all ${
                  isWinCell
                    ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200 shadow-[0_0_24px_rgba(16,185,129,0.4)] scale-105'
                    : cell
                    ? 'bg-[#120d2d] border-purple-300/30'
                    : 'bg-[#090717] border-purple-300/20 hover:border-amber-300/50 hover:bg-[#130e2c]'
                } ${cell === 'X' ? 'text-amber-300' : 'text-sky-300'}`}
              >
                {cell}
              </button>
            );
          })}
        </div>

        <div className="w-full flex items-center justify-between pt-2">
          <p className="text-sm font-semibold text-white">
            {winInfo
              ? `Winner: ${winInfo.winner === 'X' ? `${playerName} (X)` : mode === 'local' ? 'Player 2 (O)' : 'ChessMaster AI (O)'}!`
              : isDraw
              ? 'Match Drawn!'
              : `Turn: ${turn === 'X' ? `${playerName} (X)` : mode === 'local' ? 'Player 2 (O)' : 'AI (O) Thinking...'}`}
          </p>
          <button
            type="button"
            onClick={() => resetBoard()}
            className="px-4 py-2 rounded-xl gold-glow-btn text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            New Round
          </button>
        </div>
      </div>

      <div className="lg:col-span-5 space-y-4">
        <div className="glass-panel rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-300" />
            <h3 className="font-display text-lg font-bold text-white">Session Scoreboard</h3>
          </div>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl bg-[#090717] border border-amber-300/25 p-3">
              <p className="text-xs text-slate-400">{playerName} (X)</p>
              <p className="font-mono-tabular text-2xl font-bold text-amber-300 mt-1">{scores.x}</p>
            </div>
            <div className="rounded-xl bg-[#090717] border border-purple-300/15 p-3">
              <p className="text-xs text-slate-400">Draws</p>
              <p className="font-mono-tabular text-2xl font-bold text-slate-200 mt-1">{scores.draws}</p>
            </div>
            <div className="rounded-xl bg-[#090717] border border-sky-300/25 p-3">
              <p className="text-xs text-slate-400">{mode === 'local' ? 'Player 2' : 'AI'} (O)</p>
              <p className="font-mono-tabular text-2xl font-bold text-sky-300 mt-1">{scores.o}</p>
            </div>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Switch between the unbeatable Minimax 3×3 engine, Casual AI, 2-Player Local, or try the expanded 4×4 tactical grid.
          </p>
        </div>
      </div>
    </div>
  );
};
