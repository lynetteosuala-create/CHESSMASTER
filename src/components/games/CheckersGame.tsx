import { Bot, Crown, RotateCcw, Users } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { playButtonClickSound, playMoveSound } from '../../utils/sound';

type CheckerPiece = { color: 'r' | 'b'; king: boolean } | null;

interface CheckersMove {
  from: [number, number];
  to: [number, number];
  captured?: [number, number];
}

function createInitialCheckersBoard(): CheckerPiece[][] {
  const b: CheckerPiece[][] = Array.from({ length: 8 }, () => Array(8).fill(null));
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if ((r + c) % 2 === 1) {
        if (r < 3) b[r][c] = { color: 'b', king: false };
        else if (r > 4) b[r][c] = { color: 'r', king: false };
      }
    }
  }
  return b;
}

function getPieceJumps(board: CheckerPiece[][], r: number, c: number): CheckersMove[] {
  const piece = board[r][c];
  if (!piece) return [];
  const dirs = piece.king
    ? [
        [-1, -1],
        [-1, 1],
        [1, -1],
        [1, 1],
      ]
    : piece.color === 'r'
    ? [
        [-1, -1],
        [-1, 1],
      ]
    : [
        [1, -1],
        [1, 1],
      ];

  const jumps: CheckersMove[] = [];
  for (const [dr, dc] of dirs) {
    const mr = r + dr;
    const mc = c + dc;
    const tr = r + dr * 2;
    const tc = c + dc * 2;
    if (tr >= 0 && tr < 8 && tc >= 0 && tc < 8) {
      const mid = board[mr][mc];
      if (mid && mid.color !== piece.color && !board[tr][tc]) {
        jumps.push({ from: [r, c], to: [tr, tc], captured: [mr, mc] });
      }
    }
  }
  return jumps;
}

function getAllLegalMoves(board: CheckerPiece[][], color: 'r' | 'b', lockedSquare: [number, number] | null): CheckersMove[] {
  if (lockedSquare) {
    return getPieceJumps(board, lockedSquare[0], lockedSquare[1]);
  }
  const jumps: CheckersMove[] = [];
  const steps: CheckersMove[] = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece || piece.color !== color) continue;
      jumps.push(...getPieceJumps(board, r, c));
      const dirs = piece.king
        ? [
            [-1, -1],
            [-1, 1],
            [1, -1],
            [1, 1],
          ]
        : color === 'r'
        ? [
            [-1, -1],
            [-1, 1],
          ]
        : [
            [1, -1],
            [1, 1],
          ];
      for (const [dr, dc] of dirs) {
        const tr = r + dr;
        const tc = c + dc;
        if (tr >= 0 && tr < 8 && tc >= 0 && tc < 8 && !board[tr][tc]) {
          steps.push({ from: [r, c], to: [tr, tc] });
        }
      }
    }
  }
  return jumps.length > 0 ? jumps : steps;
}

function applyCheckersMove(
  board: CheckerPiece[][],
  move: CheckersMove
): { nextBoard: CheckerPiece[][]; crowned: boolean; moreJumps: boolean } {
  const next = board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
  const piece = next[move.from[0]][move.from[1]]!;
  next[move.from[0]][move.from[1]] = null;
  if (move.captured) {
    next[move.captured[0]][move.captured[1]] = null;
  }
  let crowned = false;
  if (!piece.king && ((piece.color === 'r' && move.to[0] === 0) || (piece.color === 'b' && move.to[0] === 7))) {
    piece.king = true;
    crowned = true;
  }
  next[move.to[0]][move.to[1]] = piece;
  const moreJumps = Boolean(move.captured) && !crowned && getPieceJumps(next, move.to[0], move.to[1]).length > 0;
  return { nextBoard: next, crowned, moreJumps };
}

interface CheckersGameProps {
  playerName?: string;
  onGameComplete?: (won: boolean) => void;
}

export const CheckersGame: React.FC<CheckersGameProps> = ({
  playerName = 'You',
  onGameComplete,
}) => {
  const [mode, setMode] = useState<'ai' | 'local'>('ai');
  const [board, setBoard] = useState<CheckerPiece[][]>(createInitialCheckersBoard);
  const [turn, setTurn] = useState<'r' | 'b'>('r'); // Red moves first (bottom -> up)
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const [lockedJump, setLockedJump] = useState<[number, number] | null>(null);
  const [lastNote, setLastNote] = useState<string>('Red moves first. Captures are mandatory!');
  const [reportedWin, setReportedWin] = useState(false);

  const legalMoves = useMemo(() => getAllLegalMoves(board, turn, lockedJump), [board, turn, lockedJump]);

  const counts = useMemo(() => {
    let r = 0;
    let b = 0;
    board.forEach((row) =>
      row.forEach((cell) => {
        if (cell?.color === 'r') r++;
        if (cell?.color === 'b') b++;
      })
    );
    return { r, b };
  }, [board]);

  const winner: 'r' | 'b' | null = useMemo(() => {
    if (counts.b === 0) return 'r';
    if (counts.r === 0) return 'b';
    if (legalMoves.length === 0) return turn === 'r' ? 'b' : 'r';
    return null;
  }, [counts, legalMoves.length, turn]);

  useEffect(() => {
    if (winner && !reportedWin) {
      setReportedWin(true);
      playMoveSound(winner === 'r' ? 'win' : 'check');
      onGameComplete?.(winner === 'r');
    }
  }, [winner, reportedWin, onGameComplete]);

  // AI Turn (Black)
  useEffect(() => {
    if (mode !== 'ai' || winner || turn !== 'b') return;
    const timer = window.setTimeout(() => {
      const moves = getAllLegalMoves(board, 'b', lockedJump);
      if (moves.length === 0) return;
      // Score each AI move heuristically (jumps, crowning, center)
      let bestMove = moves[0];
      let bestScore = -999;
      for (const m of moves) {
        let s = m.captured ? 30 : 0;
        if (m.to[0] === 7) s += 20;
        s += 4 - Math.abs(m.to[1] - 3.5);
        s += Math.random() * 2;
        if (s > bestScore) {
          bestScore = s;
          bestMove = m;
        }
      }
      const { nextBoard, crowned, moreJumps } = applyCheckersMove(board, bestMove);
      setBoard(nextBoard);
      setSelected(null);
      if (moreJumps) {
        setLockedJump(bestMove.to);
        setLastNote('AI executed a capture and continues its multi-jump!');
        playMoveSound('capture');
      } else {
        setLockedJump(null);
        setTurn('r');
        setLastNote(
          crowned
            ? 'AI crowned a Black King!'
            : bestMove.captured
            ? 'AI captured your checker!'
            : 'Your turn (Red).'
        );
        playMoveSound(bestMove.captured ? 'capture' : 'move');
      }
    }, 380);
    return () => window.clearTimeout(timer);
  }, [mode, winner, turn, board, lockedJump]);

  const handleSquareClick = (r: number, c: number) => {
    if (winner || (mode === 'ai' && turn === 'b')) return;

    if (selected) {
      const match = legalMoves.find(
        (m) => m.from[0] === selected[0] && m.from[1] === selected[1] && m.to[0] === r && m.to[1] === c
      );
      if (match) {
        const { nextBoard, crowned, moreJumps } = applyCheckersMove(board, match);
        setBoard(nextBoard);
        if (moreJumps) {
          setLockedJump(match.to);
          setSelected(match.to);
          setLastNote('Multi-jump available! Continue jumping with that piece.');
          playMoveSound('capture');
        } else {
          setLockedJump(null);
          setSelected(null);
          const nextTurn = turn === 'r' ? 'b' : 'r';
          setTurn(nextTurn);
          setLastNote(
            crowned
              ? `${turn === 'r' ? 'Red' : 'Black'} crowned a King!`
              : match.captured
              ? 'Nice capture!'
              : `${nextTurn === 'r' ? 'Red' : mode === 'ai' ? 'AI (Black)' : 'Black'} to move.`
          );
          playMoveSound(match.captured ? 'capture' : 'move');
        }
        return;
      }
    }

    const piece = board[r][c];
    if (piece && piece.color === turn) {
      const hasMove = legalMoves.some((m) => m.from[0] === r && m.from[1] === c);
      if (hasMove) {
        setSelected([r, c]);
      } else if (legalMoves.some((m) => m.captured)) {
        setLastNote('A capture is mandatory—pick a highlighted piece with an available jump!');
        playMoveSound('error');
      }
    } else {
      if (!lockedJump) setSelected(null);
    }
  };

  const resetGame = () => {
    playButtonClickSound();
    setBoard(createInitialCheckersBoard());
    setTurn('r');
    setSelected(null);
    setLockedJump(null);
    setReportedWin(false);
    setLastNote('Red moves first. Captures are mandatory!');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-7 glass-panel rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => {
                setMode('ai');
                resetGame();
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 ${
                mode === 'ai' ? 'gold-glow-btn' : 'bg-[#090717] border border-purple-300/20 text-slate-300'
              }`}
            >
              <Bot className="w-3.5 h-3.5" />
              vs AI
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('local');
                resetGame();
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 ${
                mode === 'local' ? 'gold-glow-btn' : 'bg-[#090717] border border-purple-300/20 text-slate-300'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              2-Player Local
            </button>
          </div>

          <button
            type="button"
            onClick={resetGame}
            className="px-3.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-purple-300/20 text-xs font-semibold text-slate-100 inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5 text-amber-300" />
            Restart
          </button>
        </div>

        {/* 8x8 Checkers Board */}
        <div className="w-full max-w-[460px] mx-auto aspect-square rounded-2xl overflow-hidden border-2 border-amber-300/35 grid grid-cols-8 grid-rows-8 shadow-[0_18px_50px_rgba(0,0,0,0.65)]">
          {board.map((row, r) =>
            row.map((cell, c) => {
              const dark = (r + c) % 2 === 1;
              const isSelected = selected?.[0] === r && selected?.[1] === c;
              const isTarget = selected
                ? legalMoves.some(
                    (m) => m.from[0] === selected[0] && m.from[1] === selected[1] && m.to[0] === r && m.to[1] === c
                  )
                : false;
              const canJumpHere = !selected && legalMoves.some((m) => m.captured && m.from[0] === r && m.from[1] === c);

              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  onClick={() => handleSquareClick(r, c)}
                  className={`relative flex items-center justify-center transition-colors ${
                    dark ? 'bg-[#211647]' : 'bg-[#e6d5b8]'
                  } ${isSelected ? 'ring-2 ring-inset ring-amber-300 bg-amber-400/25' : ''}`}
                >
                  {isTarget && (
                    <span className="w-3.5 h-3.5 rounded-full bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.9)]" />
                  )}
                  {cell && (
                    <span
                      className={`w-[74%] h-[74%] rounded-full border-2 flex items-center justify-center shadow-lg transition-transform ${
                        cell.color === 'r'
                          ? 'bg-gradient-to-br from-rose-500 to-rose-800 border-rose-200/80'
                          : 'bg-gradient-to-br from-slate-700 to-slate-950 border-amber-300/60'
                      } ${canJumpHere ? 'ring-2 ring-amber-300 scale-105' : ''}`}
                    >
                      {cell.king && <Crown className="w-4 h-4 text-amber-300" />}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>

      <div className="lg:col-span-5 space-y-4">
        <div className="glass-panel rounded-2xl p-5 space-y-4">
          <p className="text-xs font-medium text-amber-300">Match Telemetry</p>
          <h3 className="font-display text-xl font-bold text-white">
            {winner
              ? `${winner === 'r' ? `${playerName} (Red)` : mode === 'ai' ? 'ChessMaster AI (Black)' : 'Player 2 (Black)'} Wins!`
              : turn === 'r'
              ? `${playerName} (Red) to Move`
              : mode === 'ai'
              ? 'AI (Black) Thinking...'
              : 'Player 2 (Black) to Move'}
          </h3>
          <p className="text-xs sm:text-sm text-purple-100">{lastNote}</p>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <div className="rounded-xl bg-[#090717] border border-rose-400/25 p-3">
              <p className="text-xs text-slate-400">Red Checkers Left</p>
              <p className="font-mono-tabular text-2xl font-bold text-rose-300 mt-1">{counts.r}</p>
            </div>
            <div className="rounded-xl bg-[#090717] border border-purple-300/20 p-3">
              <p className="text-xs text-slate-400">Black Checkers Left</p>
              <p className="font-mono-tabular text-2xl font-bold text-amber-200 mt-1">{counts.b}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
