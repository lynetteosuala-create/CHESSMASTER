import type { ChessPuzzle } from '../types/chess';

export const INITIAL_PUZZLES: ChessPuzzle[] = [
  // Daily Puzzles
  {
    id: 'daily-back-rank-mate',
    kind: 'daily',
    difficulty: 'beginner',
    title: 'Daily Puzzle · Back-Rank Strike',
    prompt: 'White to move. Deliver checkmate in 1 move on the weakened 8th rank.',
    fen: '6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1',
    solutionMoves: ['Re8#'],
    hint: 'Look at the open e-file and notice Black’s King has no escape squares behind f7, g7, and h7.',
    explanation:
      'Re8# is checkmate! Because Black’s pawns on f7, g7, and h7 block the King’s escape, the Rook finishes the game along the back rank.',
  },
  {
    id: 'daily-knight-fork-royal',
    kind: 'daily',
    difficulty: 'intermediate',
    title: 'Daily Puzzle · Royal Knight Fork',
    prompt: 'White to move. Leap your Knight to attack both the Black King and Queen at the same time.',
    fen: '6k1/8/8/3q4/4N3/8/8/4K3 w - - 0 1',
    solutionMoves: ['Nf6+'],
    hint: 'Check which Knight jump gives check to the King on g8 while simultaneously aiming at the Queen on d5.',
    explanation:
      'Nf6+ is a devastating Royal Fork! Black must move the King out of check, allowing White to win the Queen on d5 next turn.',
  },
  {
    id: 'daily-queen-battery-f7',
    kind: 'daily',
    difficulty: 'beginner',
    title: 'Daily Puzzle · Scholar’s Finish',
    prompt: 'White to move. Combine your Queen and Bishop to deliver immediate checkmate.',
    fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4',
    solutionMoves: ['Qxf7#'],
    hint: 'The pawn on f7 is only defended by the Black King, while both your Queen and c4 Bishop target it.',
    explanation:
      'Qxf7# is checkmate! The Bishop on c4 protects the Queen on f7, leaving the Black King with zero legal moves.',
  },

  // Checkmate Puzzles
  {
    id: 'mate-queen-ladder',
    kind: 'checkmate',
    difficulty: 'beginner',
    title: 'Queen Edge Checkmate',
    prompt: 'White to move. Trap the Black King on the edge of the board in 1 move.',
    fen: '5k2/8/5K2/8/8/8/4Q3/8 w - - 0 1',
    solutionMoves: ['Qe8#'],
    hint: 'Your King on f6 covers e7, f7, and g7. Send your Queen all the way to e8!',
    explanation:
      'Qe8# delivers edge-rank checkmate! Your King on f6 seals every 7th-rank escape square while the Queen guards the entire 8th rank.',
  },
  {
    id: 'mate-rook-lawnmower',
    kind: 'checkmate',
    difficulty: 'beginner',
    title: 'Two-Rook Lawnmower Mate',
    prompt: 'White to move. Use your second Rook to finish the classic two-rook checkmate.',
    fen: '3k4/R7/8/8/8/8/1R6/4K3 w - - 0 1',
    solutionMoves: ['Rb8#'],
    hint: 'Your a7 Rook already seals the 7th rank. Slide the b2 Rook straight up to the 8th rank!',
    explanation:
      'Rb8# is checkmate! The a7 Rook cuts off every square on the 7th rank while the b8 Rook delivers the final blow.',
  },
  {
    id: 'mate-smothered-knight',
    kind: 'checkmate',
    difficulty: 'advanced',
    title: 'Smothered Mate Finish',
    prompt: 'White to move. The Black King is completely boxed in by its own pieces—deliver mate in 1!',
    fen: '6rk/6pp/7N/8/8/8/8/6K1 w - - 0 1',
    solutionMoves: ['Nf7#'],
    hint: 'Only a Knight can jump into a smothered corner. Check from f7!',
    explanation:
      'Nf7# is a classic Smothered Mate! Black’s Rook on g8 and pawns on g7/h7 block every square around the King.',
  },
  {
    id: 'mate-arabian-finish',
    kind: 'checkmate',
    difficulty: 'intermediate',
    title: 'Arabian Corner Mate',
    prompt: 'White to move. Coordinate Rook and Knight to checkmate the King in the corner.',
    fen: '7k/8/5N2/8/8/8/6R1/6K1 w - - 0 1',
    solutionMoves: ['Rg8#'],
    hint: 'Your Knight on f6 guards g8 and h7. Slide your Rook to g8!',
    explanation:
      'Rg8# is the famous Arabian Mate! The f6 Knight both protects g8 and steals the h7 escape square.',
  },

  // Tactical Puzzles
  {
    id: 'tactic-royal-fork',
    kind: 'tactical',
    difficulty: 'beginner',
    title: 'Royal Fork on c7',
    prompt: 'White to move. Jump your Knight to c7 to attack the Black King, Queen, and Rook simultaneously!',
    fen: 'r2qk3/8/8/1N6/8/8/8/4K3 w - - 0 1',
    solutionMoves: ['Nc7+'],
    hint: 'Check where your b5 Knight can jump to give check while also attacking d8 and a8.',
    explanation:
      'Nc7+ is a triple family fork! Black must save the King, allowing White to win the Queen on d8.',
  },
  {
    id: 'tactic-absolute-pin',
    kind: 'tactical',
    difficulty: 'intermediate',
    title: 'Pinning the Rook to the King',
    prompt: 'White to move. Use your Bishop to pin the Black Rook directly against the Black King.',
    fen: '4k3/3r4/8/8/8/1B6/8/4K3 w - - 0 1',
    solutionMoves: ['Ba4'],
    hint: 'Step your Bishop onto a4 to align the Black Rook and Black King along the a4–e8 diagonal.',
    explanation:
      'Ba4 creates an absolute pin! Because moving the d7 Rook would expose the e8 King to check, the Rook is frozen in place and will be captured next.',
  },
  {
    id: 'tactic-skewer-rook',
    kind: 'tactical',
    difficulty: 'intermediate',
    title: 'Diagonal Royal Skewer',
    prompt: 'White to move. Skewer the Black King along the diagonal to win the Rook sitting behind it.',
    fen: '6r1/8/4k3/8/8/8/8/4KB2 w - - 0 1',
    solutionMoves: ['Bc4+'],
    hint: 'Swing your Bishop to c4 to check the Black King along the a2–g8 diagonal.',
    explanation:
      'Bc4+ forces the Black King off the diagonal, winning the undefended Rook on g8 behind it!',
  },

  // Special Move Puzzles
  {
    id: 'special-en-passant',
    kind: 'special',
    difficulty: 'beginner',
    title: 'En Passant Capture',
    prompt: 'Black just pushed d7–d5 past your e5 pawn. Capture En Passant immediately!',
    fen: '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1',
    solutionMoves: ['exd6'],
    hint: 'Slide your e5 pawn diagonally forward onto d6—right behind the d5 pawn.',
    explanation:
      'exd6 is En Passant! When an enemy pawn jumps two squares beside your pawn on the 5th rank, you may capture it on the passed-over square on the very next turn.',
  },
  {
    id: 'special-castle-escape',
    kind: 'special',
    difficulty: 'beginner',
    title: 'Kingside Castling & Activation',
    prompt: 'White to move. Castle Kingside (O-O) to tuck your King away and activate your h1 Rook.',
    fen: 'r2qk2r/ppp2ppp/2n1bn2/3pp3/2B1P3/2NP1N2/PPP2PPP/R1BQK2R w KQkq - 0 6',
    solutionMoves: ['O-O'],
    hint: 'Move your White King two squares from e1 to g1 to castle Kingside.',
    explanation:
      'O-O (Kingside Castling) moves your King to safety behind three pawns and brings your Rook toward the central files.',
  },
  {
    id: 'special-underpromotion-knight',
    kind: 'special',
    difficulty: 'advanced',
    title: 'Pawn Promotion Strike',
    prompt: 'White to move. Push your c7 pawn to the 8th rank and promote to a Queen with checkmate!',
    fen: '4k3/2P5/4K3/8/8/8/8/8 w - - 0 1',
    solutionMoves: ['c8=Q#'],
    hint: 'Advance your c7 pawn onto c8 and choose Queen promotion.',
    explanation:
      'c8=Q# promotes your pawn to a Queen and delivers checkmate along the 8th rank because your King on e6 covers d7, e7, and f7!',
  },

  // Knowledge Quizzes
  {
    id: 'quiz-stalemate-rule',
    kind: 'quiz',
    difficulty: 'beginner',
    title: 'Rule Quiz · Stalemate vs Checkmate',
    prompt:
      'A player’s turn arrives. Their King is NOT in check, yet they have zero legal moves anywhere on the board. What is the official result?',
    fen: '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1',
    solutionMoves: [],
    hint: 'Checkmate requires the King to be under direct attack. Here Black is not in check!',
    explanation:
      'It is Stalemate, which is an immediate draw (0.5–0.5). Always avoid trapping an opponent’s lone King without putting it in check!',
    options: [
      'Win for the attacking side (Checkmate)',
      'Draw by Stalemate',
      'The player loses their turn and skips',
      'Loss on time penalty',
    ],
    correctOptionIndex: 1,
  },
  {
    id: 'quiz-castling-rights',
    kind: 'quiz',
    difficulty: 'intermediate',
    title: 'Rule Quiz · When Is Castling Legal?',
    prompt: 'Which condition still ALLOWS you to castle legally on your turn?',
    fen: 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1',
    solutionMoves: [],
    hint: 'Only squares the King lands on or passes through cannot be attacked—check what happens to the Rook!',
    explanation:
      'Castling IS allowed even if your Rook is currently under attack (or passes through an attacked square during queenside castling), as long as the King itself is not in check and does not pass through or land on an attacked square.',
    options: [
      'Your King is currently in check',
      'Your King must cross over an enemy-attacked square',
      'Your castling Rook is currently under attack, but your King’s squares are safe',
      'You already moved your King earlier in the game',
    ],
    correctOptionIndex: 2,
  },
  {
    id: 'quiz-piece-values',
    kind: 'quiz',
    difficulty: 'beginner',
    title: 'Strategy Quiz · Relative Piece Values',
    prompt: 'Which group of pieces is generally worth slightly more material than a single Queen (9 points)?',
    fen: '4k3/8/8/8/8/8/8/4K3 w - - 0 1',
    solutionMoves: [],
    hint: 'Add up standard chess point values: Rook = 5, Bishop = 3, Knight = 3, Pawn = 1.',
    explanation:
      'Two Rooks equal 5 + 5 = 10 points, slightly outweighing a single Queen (9 points) in most open positions!',
    options: [
      'One Rook and one Knight (8 points)',
      'Two Bishops (6 points)',
      'Two Rooks (10 points)',
      'One Rook and three Pawns (8 points)',
    ],
    correctOptionIndex: 2,
  },
];
