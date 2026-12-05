import { Chess, type PieceSymbol, type Square } from 'chess.js';

const PIECE_NAMES: Record<PieceSymbol, string> = {
  k: 'King',
  q: 'Queen',
  r: 'Rook',
  b: 'Bishop',
  n: 'Knight',
  p: 'Pawn',
};

function sqCoords(sq: string): { fileIdx: number; rankIdx: number } {
  return {
    fileIdx: sq.charCodeAt(0) - 97,
    rankIdx: Number(sq[1]) - 1,
  };
}

export function explainIllegalMove(fen: string, fromSq: string, toSq: string): string {
  const chess = new Chess(fen);
  const piece = chess.get(fromSq as Square);
  if (!piece) return 'There is no piece on the selected square.';

  const target = chess.get(toSq as Square);
  if (target && target.color === piece.color) {
    return `You cannot capture your own ${PIECE_NAMES[target.type]} on ${toSq}.`;
  }

  const name = PIECE_NAMES[piece.type];
  const f = sqCoords(fromSq);
  const t = sqCoords(toSq);
  const df = t.fileIdx - f.fileIdx;
  const dr = t.rankIdx - f.rankIdx;
  const adf = Math.abs(df);
  const adr = Math.abs(dr);

  // Check if geometric pattern itself is valid, so if yes, it must be blocked or leaves King in check
  let geometricValid = false;
  let patternReason = '';

  switch (piece.type) {
    case 'k': {
      if (adf <= 1 && adr <= 1 && (adf > 0 || adr > 0)) {
        geometricValid = true;
      } else if (adr === 0 && adf === 2) {
        return `Castling from ${fromSq} to ${toSq} is only legal if neither your King nor that Rook has moved, no pieces sit between them, your King is not in check, and the King does not cross an attacked square.`;
      } else {
        patternReason = `The King moves only 1 square at a time in any direction (or 2 squares when castling). Moving ${fromSq} to ${toSq} is too far.`;
      }
      break;
    }
    case 'q': {
      if (df === 0 || dr === 0 || adf === adr) {
        geometricValid = true;
      } else {
        patternReason = `The Queen travels in straight lines (ranks/files) or diagonals. ${fromSq} to ${toSq} is neither straight nor diagonal.`;
      }
      break;
    }
    case 'r': {
      if (df === 0 || dr === 0) {
        geometricValid = true;
      } else {
        patternReason = `Rooks only move horizontally or vertically along ranks and files—they cannot move diagonally to ${toSq}.`;
      }
      break;
    }
    case 'b': {
      if (adf === adr && adf > 0) {
        geometricValid = true;
      } else {
        patternReason = `Bishops only glide along diagonals of the same square color. ${fromSq} to ${toSq} is not on the same diagonal.`;
      }
      break;
    }
    case 'n': {
      if ((adf === 2 && adr === 1) || (adf === 1 && adr === 2)) {
        geometricValid = true;
      } else {
        patternReason = `Knights always jump in an L-shape: 2 squares in one direction plus 1 square sideways. ${fromSq} to ${toSq} is not an L-shape.`;
      }
      break;
    }
    case 'p': {
      const forward = piece.color === 'w' ? 1 : -1;
      const startRank = piece.color === 'w' ? 1 : 6;
      if (dr * forward < 0) {
        patternReason = 'Pawns can never move backward—they only advance forward toward the enemy side.';
      } else if (df === 0 && dr === forward && target) {
        patternReason = `Pawns cannot capture straight ahead! ${toSq} is blocked—pawns capture one square diagonally forward.`;
      } else if (df === 0 && dr === forward * 2) {
        if (f.rankIdx !== startRank) {
          patternReason = 'A Pawn can only advance 2 squares on its very first move from its starting rank.';
        } else {
          return `Your Pawn cannot sprint 2 squares to ${toSq} because a piece is blocking the path or ${toSq} is occupied.`;
        }
      } else if (adf === 1 && dr === forward && !target) {
        patternReason = `Pawns only move diagonally to ${toSq} when capturing an enemy piece (or via immediate En Passant).`;
      } else if (adf > 1 || adr > 2 || (df !== 0 && dr === 0)) {
        patternReason = `Pawns advance 1 square forward (2 on their first move) and capture 1 square diagonally forward.`;
      } else {
        geometricValid = true;
      }
      break;
    }
  }

  if (patternReason) return patternReason;

  if (geometricValid) {
    // Check if another piece blocks the path (for sliding pieces)
    if (piece.type === 'q' || piece.type === 'r' || piece.type === 'b') {
      const stepF = df === 0 ? 0 : df > 0 ? 1 : -1;
      const stepR = dr === 0 ? 0 : dr > 0 ? 1 : -1;
      let cf = f.fileIdx + stepF;
      let cr = f.rankIdx + stepR;
      while (cf !== t.fileIdx || cr !== t.rankIdx) {
        const midSq = `${String.fromCharCode(97 + cf)}${cr + 1}` as Square;
        const blocker = chess.get(midSq);
        if (blocker) {
          return `Your ${name} cannot jump over the ${PIECE_NAMES[blocker.type]} sitting on ${midSq}! Only Knights can jump over other pieces.`;
        }
        cf += stepF;
        cr += stepR;
      }
    }

    // Must be King safety / check restriction
    if (chess.inCheck()) {
      return `Your King is currently in check! Moving ${name} to ${toSq} leaves your King under attack—you must move your King, block the check, or capture the attacker.`;
    }
    return `Illegal move: moving your ${name} from ${fromSq} to ${toSq} would expose or leave your own King in check.`;
  }

  return `${name} cannot legally move from ${fromSq} to ${toSq}.`;
}
