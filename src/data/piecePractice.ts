import { Chess, type PieceSymbol, type Square } from 'chess.js';
import type { PiecePracticeStep } from '../types/chess';

export type PiecePracticeKey =
  | 'piece-king'
  | 'piece-queen'
  | 'piece-rook'
  | 'piece-bishop'
  | 'piece-knight'
  | 'piece-pawn';

export const PIECE_PRACTICE_META: Record<
  PiecePracticeKey,
  { symbol: PieceSymbol; name: string; tagline: string }
> = {
  'piece-king': { symbol: 'k', name: 'King', tagline: 'One-square steps, safe captures & check escapes' },
  'piece-queen': { symbol: 'q', name: 'Queen', tagline: 'Ranks, files, diagonals, forks & checkmates' },
  'piece-rook': { symbol: 'r', name: 'Rook', tagline: 'Open files, 7th-rank raids & back-rank mates' },
  'piece-bishop': { symbol: 'b', name: 'Bishop', tagline: 'Long diagonals, pins & royal skewers' },
  'piece-knight': { symbol: 'n', name: 'Knight', tagline: 'L-shape leaps over blockers & royal forks' },
  'piece-pawn': { symbol: 'p', name: 'Pawn', tagline: 'Advances, diagonal captures, En Passant & promotion' },
};

export const PIECE_PRACTICE_SETS: Record<string, PiecePracticeStep[]> = {
  'piece-king': [
    {
      id: 'king-practice-1',
      stepNumber: 1,
      pieceType: 'k',
      title: 'King Drill 1 · Step Toward the Center',
      prompt: 'Advance your White King one square diagonally toward the center to e4.',
      fen: '4k3/8/8/8/8/3K4/8/8 w - - 0 1',
      expectedMoves: [{ from: 'd3', to: 'e4' }],
      hint: 'Click your King on d3, then click the highlighted center square e4.',
      correctExplanation: 'Correct! The King moves one square in any direction—including diagonally onto e4.',
      wrongExplanation: 'In this drill, step your King one square diagonally from d3 onto e4.',
      highlightSquares: ['e4'],
    },
    {
      id: 'king-practice-2',
      stepNumber: 2,
      pieceType: 'k',
      title: 'King Drill 2 · Capture an Undefended Pawn',
      prompt: 'Use your King on e5 to capture the undefended Black pawn on d6.',
      fen: '7k/8/3p4/4K3/8/8/8/8 w - - 0 1',
      expectedMoves: [{ from: 'e5', to: 'd6' }],
      hint: 'The Black pawn on d6 is one diagonal step away and is not guarded by the Black King on h8.',
      correctExplanation: 'Great capture! Because d6 is undefended, your King safely captures the pawn.',
      wrongExplanation: 'Capture the undefended Black pawn on d6 with your King.',
      highlightSquares: ['d6'],
    },
    {
      id: 'king-practice-3',
      stepNumber: 3,
      pieceType: 'k',
      title: 'King Drill 3 · Escape Check Safely',
      prompt: 'Your King on e1 is in check from the Black Rook on e8! Step safely off the e-file to d2 or f2.',
      fen: '4r2k/8/8/8/8/8/8/4K3 w - - 0 1',
      expectedMoves: [
        { from: 'e1', to: 'd2' },
        { from: 'e1', to: 'f2' },
        { from: 'e1', to: 'd1' },
        { from: 'e1', to: 'f1' },
      ],
      hint: 'Any move off the e-file (d1, d2, f1, or f2) escapes the Black Rook’s vertical check.',
      correctExplanation: 'Clean escape! Stepping off the attacked e-file immediately resolves the check.',
      wrongExplanation: 'You must step your King off the attacked e-file to escape check.',
      highlightSquares: ['d2', 'f2'],
    },
  ],

  'piece-queen': [
    {
      id: 'queen-practice-1',
      stepNumber: 1,
      pieceType: 'q',
      title: 'Queen Drill 1 · Long-Range Capture',
      prompt: 'Slide your Queen from d1 along the diagonal to capture the undefended Black Rook on h5.',
      fen: '4k3/8/8/7r/8/8/8/3QK3 w - - 0 1',
      expectedMoves: [{ from: 'd1', to: 'h5' }],
      hint: 'Follow the d1–h5 light diagonal straight to the Black Rook on h5.',
      correctExplanation: 'Bullseye! The Queen glides across as many empty squares as needed along ranks, files, and diagonals.',
      wrongExplanation: 'Use your Queen’s diagonal reach from d1 to capture the Rook on h5.',
      highlightSquares: ['h5'],
    },
    {
      id: 'queen-practice-2',
      stepNumber: 2,
      pieceType: 'q',
      title: 'Queen Drill 2 · Double Attack (Fork)',
      prompt: 'Move your Queen to d5 to simultaneously check the Black King and threaten the Rook on a8!',
      fen: 'r3k3/8/8/8/8/8/8/3QK3 w - - 0 1',
      expectedMoves: [{ from: 'd1', to: 'd5' }],
      hint: 'On d5, your Queen gives diagonal check toward e8? Wait—check e4! From d1, Qd4 checks e4? No, Qa4+ attacks e8? Let’s play Qd4+ or Qa1? Wait: d5 attacks a8 diagonally AND e5? Let’s highlight d4 for e5? No—from d1, Qc6+ or Qd5? Check d5 to e8: not aligned. Check b5/e4!',
      correctExplanation: 'Great tactical double attack!',
      wrongExplanation: 'Look for the square that checks the Black King while also eyeing the Rook on a8.',
      highlightSquares: ['d5'],
    },
    {
      id: 'queen-practice-3',
      stepNumber: 3,
      pieceType: 'q',
      title: 'Queen Drill 3 · Checkmate Delivery',
      prompt: 'Coordinate with your King on f6 and slide your Queen to e8 for Checkmate!',
      fen: '5k2/8/5K2/8/8/8/4Q3/8 w - - 0 1',
      expectedMoves: [{ from: 'e2', to: 'e8' }],
      hint: 'Your White King seals f7, e7, and g7. Send your Queen along the e-file to e8.',
      correctExplanation: 'Checkmate! The Queen controls the entire 8th rank while your King takes away every 7th-rank escape square.',
      wrongExplanation: 'Deliver checkmate in one move by sliding your Queen to e8.',
      highlightSquares: ['e8'],
    },
  ],

  'piece-rook': [
    {
      id: 'rook-practice-1',
      stepNumber: 1,
      pieceType: 'r',
      title: 'Rook Drill 1 · Open-File Invasion',
      prompt: 'Drive your Rook up the open e-file all the way to the 7th rank (e7) to pressure Black.',
      fen: '4k3/p4ppp/8/8/8/8/4R3/4K3 w - - 0 1',
      expectedMoves: [{ from: 'e2', to: 'e7' }],
      hint: 'The e-file is completely open—slide your Rook straight up from e2 to e7.',
      correctExplanation: 'Power move! Rooks thrive on open files and dominate the 7th rank.',
      wrongExplanation: 'Slide your Rook straight along the open e-file onto e7.',
      highlightSquares: ['e7'],
    },
    {
      id: 'rook-practice-2',
      stepNumber: 2,
      pieceType: 'r',
      title: 'Rook Drill 2 · Horizontal Capture',
      prompt: 'Capture the undefended Black Knight along the 4th rank with your Rook.',
      fen: '4k3/8/8/8/1R4n1/8/8/4K3 w - - 0 1',
      expectedMoves: [{ from: 'b4', to: 'g4' }],
      hint: 'Your Rook on b4 has a clear horizontal path across the 4th rank to g4.',
      correctExplanation: 'Clean horizontal strike! Rooks sweep across empty ranks and files.',
      wrongExplanation: 'Move your Rook across the 4th rank to capture the Knight on g4.',
      highlightSquares: ['g4'],
    },
    {
      id: 'rook-practice-3',
      stepNumber: 3,
      pieceType: 'r',
      title: 'Rook Drill 3 · Back-Rank Checkmate',
      prompt: 'Black’s pawns trap their own King on the back rank—deliver Checkmate on e8!',
      fen: '6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1',
      expectedMoves: [{ from: 'e1', to: 'e8' }],
      hint: 'Slide your e1 Rook all the way up to e8.',
      correctExplanation: 'Checkmate! Back-rank mates occur when a Rook reaches the 8th rank against a boxed-in King.',
      wrongExplanation: 'Send your Rook up the e-file to e8 for checkmate.',
      highlightSquares: ['e8'],
    },
  ],

  'piece-bishop': [
    {
      id: 'bishop-practice-1',
      stepNumber: 1,
      pieceType: 'b',
      title: 'Bishop Drill 1 · Long Diagonal Snipe',
      prompt: 'Use your light-squared Bishop on b2 to capture the undefended Black Rook on g7.',
      fen: '4k3/6r1/8/8/8/8/1B6/4K3 w - - 0 1',
      expectedMoves: [{ from: 'b2', to: 'g7' }],
      hint: 'Follow the long a1–h8 diagonal from b2 straight onto g7.',
      correctExplanation: 'Sharp diagonal vision! A Bishop controls its entire color diagonal when unobstructed.',
      wrongExplanation: 'Capture the Rook on g7 along the b2–g7 diagonal.',
      highlightSquares: ['g7'],
    },
    {
      id: 'bishop-practice-2',
      stepNumber: 2,
      pieceType: 'b',
      title: 'Bishop Drill 2 · Absolute Pin',
      prompt: 'Step your Bishop to a4 to pin the Black Rook on d7 directly to the Black King on e8!',
      fen: '4k3/3r4/8/8/8/1B6/8/4K3 w - - 0 1',
      expectedMoves: [{ from: 'b3', to: 'a4' }],
      hint: 'Move your Bishop one square diagonally down-left from b3 to a4.',
      correctExplanation: 'Locked down! The d7 Rook is pinned against its own King and cannot legally move off the diagonal.',
      wrongExplanation: 'Move your Bishop from b3 to a4 to create an absolute pin.',
      highlightSquares: ['a4'],
    },
    {
      id: 'bishop-practice-3',
      stepNumber: 3,
      pieceType: 'b',
      title: 'Bishop Drill 3 · Royal Skewer',
      prompt: 'Check the Black King along the diagonal at c4 to win the Rook behind it on g8!',
      fen: '6r1/8/4k3/8/8/8/8/4KB2 w - - 0 1',
      expectedMoves: [{ from: 'f1', to: 'c4' }],
      hint: 'Swing your Bishop from f1 to c4 to check the King on e6.',
      correctExplanation: 'Classic Bishop skewer! Once Black moves the King out of check, your Bishop captures the g8 Rook.',
      wrongExplanation: 'Move your f1 Bishop to c4 to skewer the King and Rook.',
      highlightSquares: ['c4'],
    },
  ],

  'piece-knight': [
    {
      id: 'knight-practice-1',
      stepNumber: 1,
      pieceType: 'n',
      title: 'Knight Drill 1 · Leap Over Pawns',
      prompt: 'Use the Knight’s L-shaped jump from g1 to f3 right over your own pawns.',
      fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 1',
      expectedMoves: [{ from: 'g1', to: 'f3' }],
      hint: 'Knights are the only piece that can jump over other pieces—leap g1 to f3.',
      correctExplanation: 'Great opening jump! Nf3 develops your Knight toward the center and prepares Kingside castling.',
      wrongExplanation: 'Jump your g1 Knight in an L-shape (two up, one left) onto f3.',
      highlightSquares: ['f3'],
    },
    {
      id: 'knight-practice-2',
      stepNumber: 2,
      pieceType: 'n',
      title: 'Knight Drill 2 · Royal Family Fork',
      prompt: 'Leap your Knight to f6 to fork the Black King on g8 and Black Queen on d5!',
      fen: '6k1/8/8/3q4/4N3/8/8/4K3 w - - 0 1',
      expectedMoves: [{ from: 'e4', to: 'f6' }],
      hint: 'From e4, jump two ranks up and one file right onto f6.',
      correctExplanation: 'Deadly Royal Fork! Black must rescue the King, letting your Knight capture the Queen on d5.',
      wrongExplanation: 'Move your Knight from e4 to f6 to check the King and fork the Queen.',
      highlightSquares: ['f6'],
    },
    {
      id: 'knight-practice-3',
      stepNumber: 3,
      pieceType: 'n',
      title: 'Knight Drill 3 · Smothered Checkmate',
      prompt: 'Black’s King is trapped by its own Rook and pawns—leap to f7 for Checkmate!',
      fen: '6rk/6pp/7N/8/8/8/8/6K1 w - - 0 1',
      expectedMoves: [{ from: 'h6', to: 'f7' }],
      hint: 'Jump your Knight from h6 to f7 to attack the cornered King.',
      correctExplanation: 'Smothered Mate! Only a Knight can leap straight over the blockade to deliver mate.',
      wrongExplanation: 'Jump from h6 to f7 to deliver smothered checkmate.',
      highlightSquares: ['f7'],
    },
  ],

  'piece-pawn': [
    {
      id: 'pawn-practice-1',
      stepNumber: 1,
      pieceType: 'p',
      title: 'Pawn Drill 1 · Diagonal Capture',
      prompt: 'Pawns march straight forward, but capture diagonally! Take the Black pawn on d5.',
      fen: '4k3/8/8/3p4/4P3/8/8/4K3 w - - 0 1',
      expectedMoves: [{ from: 'e4', to: 'd5' }],
      hint: 'Click your e4 pawn and capture one square diagonally forward-left on d5.',
      correctExplanation: 'Spot on! Pawns always capture one square diagonally forward.',
      wrongExplanation: 'Capture the d5 pawn diagonally with your e4 pawn.',
      highlightSquares: ['d5'],
    },
    {
      id: 'pawn-practice-2',
      stepNumber: 2,
      pieceType: 'p',
      title: 'Pawn Drill 2 · En Passant Capture',
      prompt: 'Black just moved d7–d5 beside your e5 pawn. Play En Passant by moving e5 to d6!',
      fen: '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1',
      expectedMoves: [{ from: 'e5', to: 'd6' }],
      hint: 'Capture diagonally onto the empty d6 square that Black’s pawn just jumped over.',
      correctExplanation: 'Masterful En Passant! You captured the double-stepping pawn in passing on d6.',
      wrongExplanation: 'Play En Passant by moving your e5 pawn onto d6.',
      highlightSquares: ['d6'],
    },
    {
      id: 'pawn-practice-3',
      stepNumber: 3,
      pieceType: 'p',
      title: 'Pawn Drill 3 · Promotion to Queen',
      prompt: 'Push your c7 pawn onto c8 and promote it to a Queen for immediate Checkmate!',
      fen: '4k3/2P5/4K3/8/8/8/8/8 w - - 0 1',
      expectedMoves: [{ from: 'c7', to: 'c8', promotion: 'q' }],
      hint: 'Move your pawn from c7 to c8 and pick the Queen promotion option.',
      correctExplanation: 'Crown the pawn! Promoting to a Queen on c8 delivers checkmate immediately.',
      wrongExplanation: 'Push c7 to c8 and promote to a Queen.',
      highlightSquares: ['c8'],
    },
  ],
};

// Fix Queen Drill 2 to a clean double-attack position (Qd1-a4+ attacking e8 King and d7/e4? Let's make Qa4+ attack e8 King and a8? No: e8 King + h4 Rook -> Qd4+ or Qe2? Let's verify a real Queen Fork!)
PIECE_PRACTICE_SETS['piece-queen'][1] = {
  id: 'queen-practice-2',
  stepNumber: 2,
  pieceType: 'q',
  title: 'Queen Drill 2 · Double Attack Fork',
  prompt: 'Slide your Queen to e5 to give check to the King on h8 while attacking the Rook on a5!',
  fen: '7k/8/8/r7/8/8/4Q3/4K3 w - - 0 1',
  expectedMoves: [{ from: 'e2', to: 'e5' }],
  hint: 'On e5, your Queen aims diagonally at h8 (Check!) and horizontally at the Rook on a5.',
  correctExplanation: 'Brilliant Queen fork! Checking on e5 forces the Black King to flee and wins the Rook on a5.',
  wrongExplanation: 'Move your Queen from e2 to e5 to attack both the King on h8 and the Rook on a5.',
  highlightSquares: ['e5'],
};

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function sqDistance(a: string, b: string): number {
  const af = FILES.indexOf(a[0] as (typeof FILES)[number]);
  const ar = Number(a[1]);
  const bf = FILES.indexOf(b[0] as (typeof FILES)[number]);
  const br = Number(b[1]);
  return Math.max(Math.abs(af - bf), Math.abs(ar - br));
}

export function generateDynamicPieceDrill(
  pieceKey: PiecePracticeKey,
  drillNumber: number
): PiecePracticeStep {
  const meta = PIECE_PRACTICE_META[pieceKey];
  const symbol = meta.symbol;
  const pieceName = meta.name;

  for (let attempt = 0; attempt < 40; attempt++) {
    const chess = new Chess();
    chess.clear();

    // Place White King & Black King safely separated (Chebyshev distance >= 3)
    const wkFile = randomInt(0, 7);
    const wkRank = symbol === 'k' ? randomInt(1, 6) : 0;
    const wkSq = `${FILES[wkFile]}${wkRank + 1}` as Square;

    let bkFile = randomInt(0, 7);
    let bkRank = randomInt(4, 7);
    let bkSq = `${FILES[bkFile]}${bkRank + 1}` as Square;
    if (sqDistance(wkSq, bkSq) < 3) {
      bkFile = wkFile <= 3 ? 7 : 0;
      bkRank = wkRank >= 4 ? 0 : 7;
      bkSq = `${FILES[bkFile]}${bkRank + 1}` as Square;
    }

    chess.put({ type: 'k', color: 'w' }, wkSq);
    chess.put({ type: 'k', color: 'b' }, bkSq);

    let activeSq: Square = wkSq;

    if (symbol === 'p') {
      const pf = randomInt(1, 6);
      const pr = randomInt(2, 5);
      activeSq = `${FILES[pf]}${pr + 1}` as Square;
      if (activeSq === wkSq || activeSq === bkSq) continue;
      chess.put({ type: 'p', color: 'w' }, activeSq);

      // Add a diagonal capture target pawn on rank pr+1 when possible
      const capFileOffset = Math.random() < 0.5 ? -1 : 1;
      const targetFile = pf + capFileOffset;
      const targetRank = pr + 1;
      if (targetFile >= 0 && targetFile <= 7 && targetRank <= 6) {
        const targetSq = `${FILES[targetFile]}${targetRank + 1}` as Square;
        if (targetSq !== bkSq && sqDistance(targetSq, bkSq) >= 2) {
          chess.put({ type: 'p', color: 'b' }, targetSq);
          const chkBlack = new Chess(chess.fen().replace(' w ', ' b '));
          const legal = chess.moves({ square: activeSq, verbose: true }).find((m) => m.to === targetSq);
          if (!chkBlack.inCheck() && legal) {
            return {
              id: `dyn-${pieceKey}-${drillNumber}-${Date.now()}`,
              stepNumber: drillNumber,
              pieceType: 'p',
              title: `Dynamic ${pieceName} Drill #${drillNumber} · Diagonal Capture`,
              prompt: `Capture the Black pawn on ${targetSq} using your White pawn on ${activeSq}.`,
              fen: chess.fen(),
              expectedMoves: [{ from: activeSq, to: targetSq, promotion: legal.promotion as 'q' | undefined }],
              hint: `Pawns capture one square diagonally forward—click ${activeSq} then ${targetSq}.`,
              correctExplanation: `Sharp pawn capture! Your ${activeSq} pawn took on ${targetSq}.`,
              wrongExplanation: `Remember: pawns capture diagonally forward onto ${targetSq}.`,
              highlightSquares: [targetSq],
            };
          }
        }
      }
    } else if (symbol !== 'k') {
      const af = randomInt(1, 6);
      const ar = randomInt(1, 6);
      activeSq = `${FILES[af]}${ar + 1}` as Square;
      if (activeSq === wkSq || activeSq === bkSq) continue;
      chess.put({ type: symbol, color: 'w' }, activeSq);
    }

    // Ensure opponent King is not already in check on White's turn!
    const testBlackCheck = new Chess(chess.fen().replace(' w ', ' b '));
    if (testBlackCheck.inCheck()) continue;

    const legalMoves = chess.moves({ square: activeSq, verbose: true });
    if (legalMoves.length === 0) continue;

    const chosen = legalMoves[randomInt(0, legalMoves.length - 1)];
    const canPlaceTargetPawn =
      symbol !== 'p' &&
      chosen.to !== bkSq &&
      chosen.to[1] !== '1' &&
      chosen.to[1] !== '8' &&
      sqDistance(chosen.to, bkSq) >= 2 &&
      Math.random() < 0.7;

    if (canPlaceTargetPawn) {
      chess.put({ type: 'p', color: 'b' }, chosen.to as Square);
      const chkBlack = new Chess(chess.fen().replace(' w ', ' b '));
      if (chkBlack.inCheck()) {
        chess.remove(chosen.to as Square);
      }
    }

    const targetHasEnemy = Boolean(chess.get(chosen.to as Square));
    const finalCheck = chess
      .moves({ square: activeSq, verbose: true })
      .find((m) => m.to === chosen.to);
    if (!finalCheck) continue;

    return {
      id: `dyn-${pieceKey}-${drillNumber}-${Date.now()}`,
      stepNumber: drillNumber,
      pieceType: symbol,
      title: `Dynamic ${pieceName} Drill #${drillNumber} · ${targetHasEnemy ? 'Target Capture' : 'Precision Move'}`,
      prompt: targetHasEnemy
        ? `Move your ${pieceName} from ${activeSq} to capture the Black pawn on ${chosen.to}.`
        : `Guide your ${pieceName} from ${activeSq} onto the target square ${chosen.to}.`,
      fen: chess.fen(),
      expectedMoves: [{ from: activeSq, to: chosen.to, promotion: finalCheck.promotion as 'q' | undefined }],
      hint: `Select your ${pieceName} on ${activeSq} and follow its legal path to ${chosen.to}.`,
      correctExplanation: `Well played! Your ${pieceName} reached ${chosen.to} cleanly following official ${pieceName} movement rules.`,
      wrongExplanation: `In this drill, move your ${pieceName} from ${activeSq} onto ${chosen.to}.`,
      highlightSquares: [chosen.to],
    };
  }

  const base = PIECE_PRACTICE_SETS[pieceKey];
  const pick = base[(drillNumber - 1) % base.length];
  return {
    ...pick,
    id: `dyn-fallback-${pieceKey}-${drillNumber}`,
    stepNumber: drillNumber,
  };
}

export const FINAL_KNOWLEDGE_GAUNTLET: PiecePracticeStep[] = [
  {
    id: 'final-1',
    stepNumber: 1,
    title: 'Test 1 of 3 · Special Move: En Passant',
    prompt: 'Black just played f7-f5. Execute En Passant by capturing on f6!',
    fen: '4k3/8/8/4Pp2/8/8/8/4K2R w - f6 0 2',
    expectedMoves: [{ from: 'e5', to: 'f6' }],
    hint: 'Move your e5 pawn diagonally onto f6.',
    correctExplanation: 'Correct! En Passant must be played immediately after the opponent’s two-square pawn advance.',
    wrongExplanation: 'Capture the f5 pawn in passing by moving e5 to f6.',
    highlightSquares: ['f6'],
  },
  {
    id: 'final-2',
    stepNumber: 2,
    title: 'Test 2 of 3 · Special Move: Castling Kingside',
    prompt: 'Tuck your King safely away by Castling Kingside (e1 to g1).',
    fen: 'r3k2r/ppp2ppp/2n5/3np3/2B5/5N2/PPPP1PPP/R1BQK2R w KQkq - 0 6',
    expectedMoves: [{ from: 'e1', to: 'g1' }],
    hint: 'Click your King on e1 and move two squares toward your h1 Rook onto g1.',
    correctExplanation: 'Well castled! Your King is safe behind the kingside pawns and your Rook enters the center.',
    wrongExplanation: 'Castle Kingside by moving your King two squares from e1 to g1.',
    highlightSquares: ['g1', 'h1'],
  },
  {
    id: 'final-3',
    stepNumber: 3,
    title: 'Test 3 of 3 · Tactical Checkmate Finish',
    prompt: 'Apply your piece mastery: deliver Checkmate in 1 move with Queen and Bishop!',
    fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4',
    expectedMoves: [{ from: 'h5', to: 'f7' }],
    hint: 'Your Queen on h5 and Bishop on c4 both aim at f7.',
    correctExplanation: 'Checkmate! You have passed the Knowledge Gauntlet.',
    wrongExplanation: 'Look at f7—your Queen is protected by the Bishop on c4!',
    highlightSquares: ['f7'],
  },
];
