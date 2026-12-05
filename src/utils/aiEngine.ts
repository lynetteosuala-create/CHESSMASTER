import { Chess, type Move, type PieceSymbol } from 'chess.js';
import type { AiDifficulty } from '../types/chess';

export type { AiDifficulty };

export const AI_DIFFICULTY_LABELS: Record<AiDifficulty, string> = {
  beginner: 'Beginner',
  easy: 'Easy',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
  expert: 'Expert',
};

const PIECE_VALUES: Record<PieceSymbol, number> = {
  p: 100,
  n: 320,
  b: 335,
  r: 500,
  q: 900,
  k: 20000,
};

const PAWN_PST = [
  0, 0, 0, 0, 0, 0, 0, 0,
  50, 50, 50, 50, 50, 50, 50, 50,
  12, 14, 22, 32, 32, 22, 14, 12,
  5, 6, 12, 28, 28, 12, 6, 5,
  0, 0, 4, 26, 26, 4, 0, 0,
  5, -5, -10, 0, 0, -10, -5, 5,
  5, 10, 10, -22, -22, 10, 10, 5,
  0, 0, 0, 0, 0, 0, 0, 0,
];

const KNIGHT_PST = [
  -50, -40, -30, -30, -30, -30, -40, -50,
  -40, -20, 0, 0, 0, 0, -20, -40,
  -30, 0, 12, 16, 16, 12, 0, -30,
  -30, 5, 16, 22, 22, 16, 5, -30,
  -30, 0, 16, 22, 22, 16, 0, -30,
  -30, 5, 12, 16, 16, 12, 5, -30,
  -40, -20, 0, 5, 5, 0, -20, -40,
  -50, -40, -30, -30, -30, -30, -40, -50,
];

const BISHOP_PST = [
  -20, -10, -10, -10, -10, -10, -10, -20,
  -10, 0, 0, 0, 0, 0, 0, -10,
  -10, 0, 8, 12, 12, 8, 0, -10,
  -10, 5, 8, 12, 12, 8, 5, -10,
  -10, 0, 12, 12, 12, 12, 0, -10,
  -10, 10, 10, 10, 10, 10, 10, -10,
  -10, 6, 0, 0, 0, 0, 6, -10,
  -20, -10, -10, -10, -10, -10, -10, -20,
];

const ROOK_PST = [
  0, 0, 0, 4, 4, 0, 0, 0,
  10, 16, 16, 16, 16, 16, 16, 10,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  0, 0, 4, 8, 8, 4, 0, 0,
];

const KING_MID_PST = [
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -20, -30, -30, -40, -40, -30, -30, -20,
  -10, -20, -20, -20, -20, -20, -20, -10,
  16, 18, 0, 0, 0, 0, 18, 16,
  20, 30, 10, 0, 0, 10, 30, 20,
];

const KING_END_PST = [
  -40, -30, -20, -10, -10, -20, -30, -40,
  -25, -10, 0, 10, 10, 0, -10, -25,
  -20, 0, 18, 24, 24, 18, 0, -20,
  -15, 5, 22, 30, 30, 22, 5, -15,
  -15, 5, 22, 30, 30, 22, 5, -15,
  -20, 0, 16, 22, 22, 16, 0, -20,
  -25, -10, 0, 8, 8, 0, -10, -25,
  -40, -30, -20, -10, -10, -20, -30, -40,
];

export function evaluateBoard(chess: Chess): number {
  if (chess.isCheckmate()) {
    return chess.turn() === 'w' ? -99999 : 99999;
  }
  if (chess.isDraw()) return 0;

  const board = chess.board();
  let score = 0;
  let nonKingMaterial = 0;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece || piece.type === 'k') continue;
      nonKingMaterial += PIECE_VALUES[piece.type];
    }
  }
  const isEndgame = nonKingMaterial <= 2600;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece) continue;
      const base = PIECE_VALUES[piece.type];
      const idx = piece.color === 'w' ? r * 8 + c : (7 - r) * 8 + c;
      let bonus = 0;
      if (piece.type === 'p') bonus = PAWN_PST[idx];
      else if (piece.type === 'n') bonus = KNIGHT_PST[idx];
      else if (piece.type === 'b') bonus = BISHOP_PST[idx];
      else if (piece.type === 'r') bonus = ROOK_PST[idx];
      else if (piece.type === 'k') bonus = isEndgame ? KING_END_PST[idx] : KING_MID_PST[idx];

      const val = base + bonus;
      score += piece.color === 'w' ? val : -val;
    }
  }
  return score;
}

function orderMoves(moves: Move[]): Move[] {
  return moves.sort((a, b) => {
    const scoreA =
      (a.captured ? PIECE_VALUES[a.captured] * 10 - PIECE_VALUES[a.piece] : 0) +
      (a.promotion ? 850 : 0) +
      (a.san.includes('#') ? 5000 : a.san.includes('+') ? 50 : 0) +
      (a.flags.includes('k') || a.flags.includes('q') ? 35 : 0);
    const scoreB =
      (b.captured ? PIECE_VALUES[b.captured] * 10 - PIECE_VALUES[b.piece] : 0) +
      (b.promotion ? 850 : 0) +
      (b.san.includes('#') ? 5000 : b.san.includes('+') ? 50 : 0) +
      (b.flags.includes('k') || b.flags.includes('q') ? 35 : 0);
    return scoreB - scoreA;
  });
}

function quiescence(
  chess: Chess,
  alpha: number,
  beta: number,
  maximizingWhite: boolean,
  qDepth: number
): number {
  const standPat = evaluateBoard(chess);
  if (qDepth <= 0 || chess.isGameOver()) return standPat;

  if (maximizingWhite) {
    if (standPat >= beta) return beta;
    if (standPat > alpha) alpha = standPat;
    const captures = orderMoves(chess.moves({ verbose: true }).filter((m) => m.captured || m.promotion));
    for (const move of captures) {
      chess.move(move);
      const score = quiescence(chess, alpha, beta, false, qDepth - 1);
      chess.undo();
      if (score >= beta) return beta;
      if (score > alpha) alpha = score;
    }
    return alpha;
  } else {
    if (standPat <= alpha) return alpha;
    if (standPat < beta) beta = standPat;
    const captures = orderMoves(chess.moves({ verbose: true }).filter((m) => m.captured || m.promotion));
    for (const move of captures) {
      chess.move(move);
      const score = quiescence(chess, alpha, beta, true, qDepth - 1);
      chess.undo();
      if (score <= alpha) return alpha;
      if (score < beta) beta = score;
    }
    return beta;
  }
}

function minimax(
  chess: Chess,
  depth: number,
  alpha: number,
  beta: number,
  maximizingWhite: boolean,
  useQuiescence: boolean
): number {
  if (chess.isGameOver()) {
    const raw = evaluateBoard(chess);
    return raw + (chess.isCheckmate() ? (chess.turn() === 'w' ? -depth * 10 : depth * 10) : 0);
  }
  if (depth === 0) {
    return useQuiescence
      ? quiescence(chess, alpha, beta, maximizingWhite, 2)
      : evaluateBoard(chess);
  }

  const moves = orderMoves(chess.moves({ verbose: true }));

  if (maximizingWhite) {
    let maxEval = -Infinity;
    for (const move of moves) {
      chess.move(move);
      const ev = minimax(chess, depth - 1, alpha, beta, false, useQuiescence);
      chess.undo();
      if (ev > maxEval) maxEval = ev;
      if (ev > alpha) alpha = ev;
      if (beta <= alpha) break;
    }
    return maxEval;
  } else {
    let minEval = Infinity;
    for (const move of moves) {
      chess.move(move);
      const ev = minimax(chess, depth - 1, alpha, beta, true, useQuiescence);
      chess.undo();
      if (ev < minEval) minEval = ev;
      if (ev < beta) beta = ev;
      if (beta <= alpha) break;
    }
    return minEval;
  }
}

export type AiPersonality = 'balanced' | 'aggressive' | 'defensive';

export const AI_PERSONALITY_LABELS: Record<AiPersonality, string> = {
  balanced: 'Balanced Strategist',
  aggressive: 'Aggressive Tactician',
  defensive: 'Solid Defender',
};

export function pickAiMove(
  fen: string,
  difficulty: AiDifficulty,
  personality: AiPersonality = 'balanced'
): Move | null {
  const chess = new Chess(fen);
  const moves = orderMoves(chess.moves({ verbose: true }));
  if (moves.length === 0) return null;

  // Check for immediate checkmate in 1 for Intermediate+
  if (difficulty !== 'beginner') {
    const mateInOne = moves.find((m) => m.san.includes('#'));
    if (mateInOne) return mateInOne;
  }

  if (difficulty === 'beginner') {
    const captures = moves.filter((m) => m.captured);
    if (captures.length > 0 && Math.random() < 0.45) {
      return captures[Math.floor(Math.random() * Math.min(3, captures.length))];
    }
    return moves[Math.floor(Math.random() * moves.length)];
  }

  const depth =
    difficulty === 'easy'
      ? 1
      : difficulty === 'intermediate'
      ? 2
      : difficulty === 'advanced'
      ? 3
      : 3;
  const useQuiescence = difficulty === 'expert';
  const maximizingWhite = chess.turn() === 'w';
  let bestMoves: Move[] = [];
  let bestVal = maximizingWhite ? -Infinity : Infinity;

  const scoredMoves: Array<{ move: Move; val: number }> = [];

  for (const move of moves) {
    chess.move(move);
    let val = minimax(chess, depth - 1, -Infinity, Infinity, !maximizingWhite, useQuiescence);
    chess.undo();

    if (personality === 'aggressive') {
      const bonus = (move.captured ? 12 : 0) + (move.san.includes('+') ? 14 : 0);
      val += maximizingWhite ? bonus : -bonus;
    } else if (personality === 'defensive') {
      const bonus = (move.san.startsWith('O-O') ? 22 : 0) + (!move.captured ? 5 : 0);
      val += maximizingWhite ? bonus : -bonus;
    }

    scoredMoves.push({ move, val });

    if (maximizingWhite) {
      if (val > bestVal) {
        bestVal = val;
        bestMoves = [move];
      } else if (val === bestVal) {
        bestMoves.push(move);
      }
    } else {
      if (val < bestVal) {
        bestVal = val;
        bestMoves = [move];
      } else if (val === bestVal) {
        bestMoves.push(move);
      }
    }
  }

  if (difficulty === 'easy' && scoredMoves.length > 2 && Math.random() < 0.3) {
    scoredMoves.sort((a, b) => (maximizingWhite ? b.val - a.val : a.val - b.val));
    const pool = scoredMoves.slice(0, Math.min(4, scoredMoves.length));
    return pool[Math.floor(Math.random() * pool.length)].move;
  }

  return bestMoves[Math.floor(Math.random() * bestMoves.length)] || moves[0];
}
