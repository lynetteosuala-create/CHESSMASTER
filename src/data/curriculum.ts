import type { AcademyLesson } from '../types/chess';

export const ACADEMY_CATEGORIES: Array<{
  id: AcademyLesson['category'];
  label: string;
  subtitle: string;
}> = [
  { id: 'A', label: 'A. Intro & Pieces', subtitle: 'Lesson 1 (Intro) + Lessons 2–7 (All 6 Chess Pieces & Unlimited Practice)' },
  { id: 'B', label: 'B. Chessboard', subtitle: '64 squares, ranks, files, coordinates, and setup' },
  { id: 'C', label: 'C. Chess Rules', subtitle: 'Turns, capturing, check, stalemate, winning, and draws' },
  { id: 'D', label: 'D. Special Moves', subtitle: 'Castling, En Passant, and Pawn Promotion' },
  { id: 'E', label: 'E. Key Tactics', subtitle: 'Checkmate patterns, Pins, Forks, Skewers, Threats & Opposition' },
  { id: 'F', label: 'F. Strategies', subtitle: 'Protecting pieces, Centre control, Development, Defence & Endgames' },
  { id: 'G', label: 'G. Openings', subtitle: 'Move-by-move classic opening principles & lines' },
  { id: 'H', label: 'H. Knowledge Challenge', subtitle: 'Adaptive AI Knowledge Challenge & Skills Report' },
];

export const INITIAL_LESSONS: AcademyLesson[] = [
  {
    "id": "intro-chess",
    "category": "A",
    "categoryLabel": "Introduction to Chess",
    "title": "Lesson 1 · Introduction to Chess",
    "summary": "Objective, the 64-square board, starting setup, turns, and how the game works.",
    "explanation": "Chess is a two-player strategy duel played on an 8×8 grid of 64 alternating light and dark squares. White moves first, then players alternate one move per turn. Your main objective is to trap the opponent’s King in Checkmate while protecting your own King and building an advantage with your pieces.",
    "fen": "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
    "highlightSquares": [
      "e4",
      "d4",
      "e5",
      "d5",
      "e1",
      "e8"
    ],
    "demoMoves": [
      "e4",
      "e5",
      "Nf3",
      "Nc6"
    ],
    "beginnerMistakes": [
      "Moving the same pawn or piece repeatedly instead of bringing out Knights and Bishops.",
      "Forgetting that White always moves first and turns strictly alternate."
    ],
    "goodExample": "1.e4 opens lines for your Queen and Bishop while claiming the center.",
    "badExample": "1.a3 or 1.h3 ignores the center and leaves your pieces stuck at home.",
    "interactiveGoal": {
      "prompt": "Play White’s classic first move: push the e2 pawn two squares to e4!",
      "expectedFrom": "e2",
      "expectedTo": "e4",
      "successMessage": "Great start! White opens with 1.e4 to claim the center and invite development."
    },
    "orderIndex": 1
  },
  {
    "id": "piece-king",
    "category": "A",
    "categoryLabel": "Chess Pieces · Lesson 2",
    "title": "Lesson 2 · The King — Heart of the Army",
    "summary": "Moves 1 square in any direction. Never step into check.",
    "explanation": "The King is the most vital piece on the board. It steps one square horizontally, vertically, or diagonally—and captures enemy pieces standing one square away—as long as that square is not attacked by an enemy piece. Kings can never stand next to each other!",
    "fen": "4k3/8/8/8/4K3/8/8/8 w - - 0 1",
    "highlightSquares": [
      "d5",
      "e5",
      "f5",
      "d4",
      "f4",
      "d3",
      "e3",
      "f3"
    ],
    "demoMoves": [
      "Ke5"
    ],
    "beginnerMistakes": [
      "Trying to move the King two squares normally (2 squares is only allowed when Castling!).",
      "Walking your King onto a square guarded by an enemy Rook, Bishop, Queen, or pawn."
    ],
    "goodExample": "Keep your King sheltered behind pawns in the opening, then centralize it in the endgame.",
    "badExample": "Marching the King into the middle while Queens and Rooks are still attacking.",
    "interactiveGoal": {
      "prompt": "Move the White King one square forward to e5.",
      "expectedFrom": "e4",
      "expectedTo": "e5",
      "successMessage": "Well done! The King advances calmly one square at a time."
    },
    "orderIndex": 2
  },
  {
    "id": "piece-queen",
    "category": "A",
    "categoryLabel": "Chess Pieces · Lesson 3",
    "title": "Lesson 3 · The Queen — Sovereign Powerhouse",
    "summary": "Worth 9 points. Combines Rook + Bishop: glides straight or diagonally.",
    "explanation": "The Queen is the most powerful piece on the board. She travels any number of empty squares horizontally, vertically, or diagonally, capturing the first enemy piece in her path. She cannot jump over other pieces.",
    "fen": "4k3/8/8/4p3/3Q4/8/8/4K3 w - - 0 1",
    "highlightSquares": [
      "d1",
      "d2",
      "d3",
      "d5",
      "d6",
      "d7",
      "d8",
      "a4",
      "h4",
      "a1",
      "h8"
    ],
    "demoMoves": [
      "Qxe5+"
    ],
    "beginnerMistakes": [
      "Bringing the Queen out on move 2 or 3, where enemy Knights and Bishops chase her around.",
      "Moving the Queen into a square defended by a lowly pawn—never trade 9 points for 1!"
    ],
    "goodExample": "Develop minor pieces first, then use your Queen to fork weak targets or support attacks.",
    "badExample": "Trying to move the Queen in an L-shape like a Knight—only Knights jump in L-shapes.",
    "interactiveGoal": {
      "prompt": "Capture the undefended Black pawn on e5 with your Queen.",
      "expectedFrom": "d4",
      "expectedTo": "e5",
      "successMessage": "Captured with check! The Queen dominates both diagonals and files."
    },
    "orderIndex": 3
  },
  {
    "id": "piece-rook",
    "category": "A",
    "categoryLabel": "Chess Pieces · Lesson 4",
    "title": "Lesson 4 · The Rook — Castle Fortress",
    "summary": "Worth 5 points. Travels straight along ranks and files.",
    "explanation": "Rooks slide any number of unobstructed squares horizontally (ranks) or vertically (files). They thrive on open files with no pawns blocking them and team up powerfully on the 7th rank or during Castling.",
    "fen": "4k3/8/8/8/8/8/8/3RK3 w - - 0 1",
    "highlightSquares": [
      "d2",
      "d3",
      "d4",
      "d5",
      "d6",
      "d7",
      "d8",
      "a1",
      "b1",
      "c1"
    ],
    "demoMoves": [
      "Rd8+"
    ],
    "beginnerMistakes": [
      "Forgetting that Rooks cannot move diagonally or jump over blocking pawns.",
      "Leaving Rooks trapped in the corners all game instead of castling and connecting them."
    ],
    "goodExample": "Place Rooks on open files without pawns so their laser beam reaches deep into enemy territory.",
    "badExample": "Pushing flank pawns just to let a Rook out early—castle first to connect your Rooks naturally.",
    "interactiveGoal": {
      "prompt": "Drive the White Rook all the way up the d-file to d8 to deliver check!",
      "expectedFrom": "d1",
      "expectedTo": "d8",
      "successMessage": "Check on the back rank! Rooks love open files."
    },
    "orderIndex": 4
  },
  {
    "id": "piece-bishop",
    "category": "A",
    "categoryLabel": "Chess Pieces · Lesson 5",
    "title": "Lesson 5 · The Bishop — Diagonal Sniper",
    "summary": "Worth 3 points. Glides diagonally on one square color forever.",
    "explanation": "Each Bishop glides any number of empty squares diagonally. Because diagonals never change color, a light-squared Bishop stays on light squares for the entire game, and a dark-squared Bishop stays on dark squares.",
    "fen": "4k3/6p1/8/8/3B4/8/8/4K3 w - - 0 1",
    "highlightSquares": [
      "c5",
      "b6",
      "a7",
      "e5",
      "f6",
      "g7",
      "c3",
      "e3"
    ],
    "demoMoves": [
      "Bxg7"
    ],
    "beginnerMistakes": [
      "Blocking your own Bishops behind unmoved pawns (a \"bad Bishop\").",
      "Trying to move a Bishop straight forward one square—Bishops only move diagonally."
    ],
    "goodExample": "Aim Bishops along open diagonals toward the center or enemy King (like Bc4 eyeing f7).",
    "badExample": "Locking all your pawns onto the same square color as your remaining Bishop.",
    "interactiveGoal": {
      "prompt": "Slice along the long diagonal to capture the Black pawn on g7.",
      "expectedFrom": "d4",
      "expectedTo": "g7",
      "successMessage": "Precision diagonal strike! Bishops control long sightlines."
    },
    "orderIndex": 5
  },
  {
    "id": "piece-knight",
    "category": "A",
    "categoryLabel": "Chess Pieces · Lesson 6",
    "title": "Lesson 6 · The Knight — Tactical Leaper",
    "summary": "Worth 3 points. Jumps in an L-shape (2 + 1) over other pieces.",
    "explanation": "The Knight moves two squares in one straight direction and one square sideways—forming an L-shape. It is the ONLY piece in chess allowed to jump over friendly and enemy pieces, landing on the opposite square color every turn.",
    "fen": "4k3/8/3p4/2p5/4N3/8/8/4K3 w - - 0 1",
    "highlightSquares": [
      "d6",
      "f6",
      "g5",
      "g3",
      "f2",
      "d2",
      "c3",
      "c5"
    ],
    "demoMoves": [
      "Nxd6+"
    ],
    "beginnerMistakes": [
      "Placing Knights on the edge (\"A Knight on the rim is dim\") where they control only 2–4 squares instead of 8.",
      "Forgetting that Knights only capture the piece they LAND on, never pieces they jump over."
    ],
    "goodExample": "Develop Knights toward c3/f3 or central outposts where they threaten forks.",
    "badExample": "Moving a Knight to a3 or h3 when c3 or f3 is safely open.",
    "interactiveGoal": {
      "prompt": "Jump over the pawns with your Knight to capture on d6 with check!",
      "expectedFrom": "e4",
      "expectedTo": "d6",
      "successMessage": "Bullseye! Knights leap straight over traffic to strike key outposts."
    },
    "orderIndex": 6
  },
  {
    "id": "piece-pawn",
    "category": "A",
    "categoryLabel": "Chess Pieces · Lesson 7",
    "title": "Lesson 7 · The Pawn — Soul of Chess",
    "summary": "Worth 1 point. Advances forward, captures diagonally, and promotes on rank 8.",
    "explanation": "Pawns march strictly forward—never backward. From its starting square a pawn may advance 1 or 2 squares; afterward only 1 square forward. Pawns capture one square diagonally forward, can perform En Passant, and promote into a Queen, Rook, Bishop, or Knight on the final rank!",
    "fen": "4k3/8/8/3p4/8/8/4P3/4K3 w - - 0 1",
    "highlightSquares": [
      "e3",
      "e4"
    ],
    "demoMoves": [
      "e4"
    ],
    "beginnerMistakes": [
      "Trying to capture an enemy piece directly in front of your pawn—pawns are blocked straight ahead and only capture diagonally.",
      "Pushing too many pawns in front of your castled King, leaving gaping holes."
    ],
    "goodExample": "Advance central pawns to gain space and support your pieces.",
    "badExample": "Trying to move a pawn backward after pushing it too far.",
    "interactiveGoal": {
      "prompt": "Use the pawn’s initial two-square advance to move from e2 to e4.",
      "expectedFrom": "e2",
      "expectedTo": "e4",
      "successMessage": "Strong central claim! Notice how e4 now attacks d5 diagonally."
    },
    "orderIndex": 7
  },
  {
    "id": "board-coordinates",
    "category": "B",
    "categoryLabel": "Chessboard",
    "title": "The 64 Squares, Ranks & Files",
    "summary": "Files run a–h vertically; ranks run 1–8 horizontally.",
    "explanation": "A chessboard is an 8×8 grid of 64 alternating light and dark squares. Vertical columns are called files (a through h from White’s left to right). Horizontal rows are called ranks (1 through 8 from White’s side upward). Every square has a unique coordinate like e4 or d5.",
    "fen": "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
    "highlightSquares": [
      "e4",
      "d4",
      "e5",
      "d5"
    ],
    "demoMoves": [
      "e4",
      "e5"
    ],
    "interactiveGoal": {
      "prompt": "Coordinate Drill: Click the central square e4 (e-file, 4th rank).",
      "mode": "square_click",
      "targetSquare": "e4",
      "successMessage": "Spot on! Square e4 sits at the heart of the chessboard."
    },
    "orderIndex": 8
  },
  {
    "id": "board-setup",
    "category": "B",
    "categoryLabel": "Chessboard",
    "title": "Arranging the Starting Position",
    "summary": "White on right corner (h1), Queen on her own color.",
    "explanation": "Before starting a game, verify two golden rules: (1) \"White on the right\"—the bottom-right square (h1 for White, a8 for Black) must be a light square. (2) \"Queen on her color\"—the White Queen starts on light square d1, and the Black Queen starts on dark square d8.",
    "fen": "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
    "highlightSquares": [
      "h1",
      "d1",
      "d8",
      "a8"
    ],
    "demoMoves": [
      "d4",
      "d5",
      "c4"
    ],
    "interactiveGoal": {
      "prompt": "Setup Check: Click the White Queen’s starting square (light square d1).",
      "mode": "square_click",
      "targetSquare": "d1",
      "successMessage": "Correct! White’s Queen always begins on the light square d1."
    },
    "orderIndex": 9
  },
  {
    "id": "rules-turns-captures",
    "category": "C",
    "categoryLabel": "Chess Rules",
    "title": "Capturing Pieces & Legal Moves",
    "summary": "White moves first; capturing replaces the enemy piece on its square.",
    "explanation": "Players alternate one move per turn starting with White. You cannot skip a turn. When you capture an opponent’s piece, your piece lands on its square and removes it from play. Always verify whether an enemy target is defended before capturing! A move is illegal if it leaves your own King in check.",
    "fen": "4k3/8/8/3p4/4P3/8/8/4K3 w - - 0 1",
    "highlightSquares": [
      "e4",
      "d5"
    ],
    "demoMoves": [
      "exd5"
    ],
    "interactiveGoal": {
      "prompt": "Capture the Black pawn on d5 using your White pawn on e4.",
      "expectedFrom": "e4",
      "expectedTo": "d5",
      "successMessage": "Clean capture! Pawns capture diagonally onto the target square."
    },
    "orderIndex": 10
  },
  {
    "id": "rules-win-draw",
    "category": "C",
    "categoryLabel": "Chess Rules",
    "title": "How to Win: Check & Checkmate",
    "summary": "Escape check by Moving, Blocking, or Capturing—when none work, it is Checkmate.",
    "explanation": "When your King is directly attacked, you are in Check. You MUST respond immediately using one of three defenses (ABC): Avoid (move the King), Block (interpose a piece), or Capture (remove the attacker). If none of those exist, it is Checkmate and the game ends immediately.",
    "fen": "6k1/5Q2/6K1/8/8/8/8/8 w - - 0 1",
    "highlightSquares": [
      "f7",
      "g8",
      "g6"
    ],
    "demoMoves": [
      "Qg7#"
    ],
    "interactiveGoal": {
      "prompt": "Move the Queen from f7 to g7—protected by your King—to deliver Checkmate!",
      "expectedFrom": "f7",
      "expectedTo": "g7",
      "successMessage": "Checkmate! The Black King cannot capture the protected Queen and has no escape."
    },
    "orderIndex": 11
  },
  {
    "id": "concept-stalemate",
    "category": "C",
    "categoryLabel": "Chess Rules",
    "title": "Stalemate & Draw Conditions",
    "summary": "No legal moves while NOT in check = Stalemate (Draw)!",
    "explanation": "Stalemate occurs when the player to move is NOT in check, yet has zero legal moves—resulting in an instant Draw! Other draws happen by Threefold Repetition, Insufficient Material (like King vs King), Mutual Agreement, or the 50-Move Rule. When winning with an extra Queen, always give check or leave the enemy King a square!",
    "fen": "7k/5Q2/6K1/8/8/8/8/8 w - - 0 1",
    "highlightSquares": [
      "f6",
      "g7",
      "h8"
    ],
    "demoMoves": [
      "Qg7#"
    ],
    "interactiveGoal": {
      "prompt": "Playing Qf6 would cause Stalemate (Draw!). Instead deliver Checkmate with Qg7#.",
      "expectedFrom": "f7",
      "expectedTo": "g7",
      "successMessage": "Smart accuracy! You avoided Stalemate and sealed Checkmate."
    },
    "orderIndex": 12
  },
  {
    "id": "special-castling",
    "category": "D",
    "categoryLabel": "Special Moves",
    "title": "Castling (Kingside & Queenside)",
    "summary": "Move your King 2 squares toward a Rook, and the Rook hops over the King.",
    "explanation": "Castling is the only move where two pieces move at once: your King shifts 2 squares toward a Rook, and that Rook jumps onto the square the King crossed. Rules: (1) Neither the King nor that Rook has moved yet, (2) no pieces stand between them, and (3) your King is not currently in check, nor does it pass through or land on an attacked square.",
    "fen": "r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1",
    "highlightSquares": [
      "e1",
      "g1",
      "h1",
      "c1",
      "a1"
    ],
    "demoMoves": [
      "O-O"
    ],
    "interactiveGoal": {
      "prompt": "Castle Kingside! Move the White King from e1 to g1 (the Rook automatically jumps to f1).",
      "expectedFrom": "e1",
      "expectedTo": "g1",
      "successMessage": "Kingside castling complete! Your King is tucked safely behind f1 and g1."
    },
    "orderIndex": 13
  },
  {
    "id": "special-en-passant",
    "category": "D",
    "categoryLabel": "Special Moves",
    "title": "En Passant (In Passing)",
    "summary": "Capture an enemy pawn that just sprinted two squares past yours.",
    "explanation": "When your pawn stands on the 5th rank (for White) or 4th rank (for Black) and an adjacent enemy pawn leaps two squares forward on its first move—landing side-by-side with yours—you may capture it diagonally as if it had only moved one square! You must play En Passant immediately on the very next turn, or you lose the right.",
    "fen": "4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 2",
    "highlightSquares": [
      "d5",
      "e5",
      "d6"
    ],
    "demoMoves": [
      "exd6"
    ],
    "interactiveGoal": {
      "prompt": "Black just played d7-d5! Capture the pawn En Passant by moving e5 to d6.",
      "expectedFrom": "e5",
      "expectedTo": "d6",
      "successMessage": "En Passant executed! Your pawn lands on d6 and removes the Black pawn from d5."
    },
    "orderIndex": 14
  },
  {
    "id": "special-promotion",
    "category": "D",
    "categoryLabel": "Special Moves",
    "title": "Pawn Promotion",
    "summary": "Any pawn reaching the opposite end transforms into a Queen, Rook, Bishop, or Knight.",
    "explanation": "When a pawn reaches the 8th rank (for White) or 1st rank (for Black), it cannot stay a pawn—it immediately transforms into your choice of Queen, Rook, Bishop, or Knight! You can promote into a second Queen, or underpromote to a Knight if a Knight delivers an instant fork or checkmate.",
    "fen": "4k3/1P6/8/8/8/8/8/4K3 w - - 0 1",
    "highlightSquares": [
      "b7",
      "b8"
    ],
    "demoMoves": [
      "b8=Q+"
    ],
    "interactiveGoal": {
      "prompt": "Advance the pawn from b7 to b8 and promote it to a Queen!",
      "expectedFrom": "b7",
      "expectedTo": "b8",
      "successMessage": "Promoted to a Queen! Pawn promotion turns a modest foot soldier into a match-winner."
    },
    "orderIndex": 15
  },
  {
    "id": "concept-pin",
    "category": "E",
    "categoryLabel": "Key Tactics",
    "title": "The Pin",
    "summary": "Immobilize an enemy piece because moving it exposes a more valuable piece behind it.",
    "explanation": "A Pin happens when a Rook, Bishop, or Queen attacks an enemy piece that shields an even more valuable piece behind it. An Absolute Pin shields the King (making it illegal to move the pinned piece). A Relative Pin shields the Queen or Rook.",
    "fen": "4k3/4q3/8/8/8/8/4R3/4K3 w - - 0 1",
    "highlightSquares": [
      "e2",
      "e7",
      "e8"
    ],
    "demoMoves": [
      "Rxe7+"
    ],
    "interactiveGoal": {
      "prompt": "The Black Queen on e7 is pinned to the King on e8! Capture the pinned Queen with your Rook.",
      "expectedFrom": "e2",
      "expectedTo": "e7",
      "successMessage": "Pin exploited! Because the Queen was pinned on the e-file, it could not escape."
    },
    "orderIndex": 16
  },
  {
    "id": "concept-fork",
    "category": "E",
    "categoryLabel": "Key Tactics",
    "title": "The Fork (Double Attack)",
    "summary": "Attack two or more enemy pieces simultaneously with a single move.",
    "explanation": "A Fork forces your opponent to choose which piece to save while losing the other. Knights are famous for royal forks (attacking King and Queen together), though Pawns, Bishops, Rooks, and Queens also deliver deadly forks.",
    "fen": "4k1q1/8/8/8/4N3/8/8/4K3 w - - 0 1",
    "highlightSquares": [
      "f6",
      "e8",
      "g8"
    ],
    "demoMoves": [
      "Nf6+"
    ],
    "interactiveGoal": {
      "prompt": "Move your Knight to f6 to fork both the Black King (e8) and Queen (g8)!",
      "expectedFrom": "e4",
      "expectedTo": "f6",
      "successMessage": "Royal Fork! Black must move the King out of check, leaving the Queen behind."
    },
    "orderIndex": 17
  },
  {
    "id": "concept-skewer",
    "category": "E",
    "categoryLabel": "Key Tactics",
    "title": "The Skewer",
    "summary": "Attack a high-value piece in front to win a piece standing behind it.",
    "explanation": "A Skewer is the reverse of a pin: you attack a more valuable piece (like the King or Queen) so it is forced to move out of the way, exposing a second valuable piece directly behind it on the same rank, file, or diagonal.",
    "fen": "6r1/8/4k3/8/8/8/8/1B2K3 w - - 0 1",
    "highlightSquares": [
      "a2",
      "e6",
      "g8"
    ],
    "demoMoves": [
      "Ba2+"
    ],
    "interactiveGoal": {
      "prompt": "Slide your Bishop from b1 to a2 to skewer the Black King (e6) and Rook (g8)!",
      "expectedFrom": "b1",
      "expectedTo": "a2",
      "successMessage": "Royal Skewer! Once the Black King steps out of check, your Bishop wins the Rook on g8."
    },
    "orderIndex": 18
  },
  {
    "id": "concept-discovered-double",
    "category": "E",
    "categoryLabel": "Key Tactics",
    "title": "Discovered Attack & Double Check",
    "summary": "Move a front piece to unleash a hidden attack—or two checks at once!",
    "explanation": "A Discovered Attack occurs when moving one piece uncovers an attack from a Rook, Bishop, or Queen sitting behind it. When BOTH the moving piece and the uncovered piece give check simultaneously, it is a Double Check—the deadliest tactic in chess because the enemy King MUST move.",
    "fen": "4k3/8/8/4N3/8/8/4R3/4K3 w - - 0 1",
    "highlightSquares": [
      "e2",
      "e5",
      "e8",
      "c6"
    ],
    "demoMoves": [
      "Nc6+"
    ],
    "interactiveGoal": {
      "prompt": "Unleash a Discovered Check! Move your Knight from e5 to c6 so the Rook on e2 attacks the King.",
      "expectedFrom": "e5",
      "expectedTo": "c6",
      "successMessage": "Discovered check unleashed! Moving the Knight cleared the e-file battery."
    },
    "orderIndex": 19
  },
  {
    "id": "strategy-threats",
    "category": "E",
    "categoryLabel": "Key Tactics",
    "title": "Recognising Opponent Threats",
    "summary": "Before every move, ask: \"What did my opponent’s last move threaten?\"",
    "explanation": "Great chess players check three things every turn: Checks, Captures, and Threats! Before playing your own plan, look at the piece your opponent just moved and see what it now attacks. Spot Scholar’s Mate threats (Q+B aiming at f7) and Knight forks before they land.",
    "fen": "r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3",
    "highlightSquares": [
      "f7",
      "h5",
      "c4",
      "g6"
    ],
    "demoMoves": [
      "g6"
    ],
    "interactiveGoal": {
      "prompt": "White threatens Qxf7# Checkmate! As Black, push g7-g6 to block the Queen’s attack and chase her away.",
      "expectedFrom": "g7",
      "expectedTo": "g6",
      "successMessage": "Threat neutralized! Always look for Checkmate threats on f7/f2 early in the game."
    },
    "orderIndex": 20
  },
  {
    "id": "concept-opposition",
    "category": "E",
    "categoryLabel": "Key Tactics",
    "title": "King Opposition (Endgames)",
    "summary": "Face the enemy King with one square between you to seize control of key squares.",
    "explanation": "In King-and-pawn endgames, Opposition occurs when the two Kings stand on the same file or rank separated by one square. The player NOT having to move holds the opposition, forcing the rival King to step aside and yield entry.",
    "fen": "4k3/8/4K3/4P3/8/8/8/8 w - - 0 1",
    "highlightSquares": [
      "e6",
      "e8",
      "d7",
      "f7"
    ],
    "demoMoves": [
      "Kf6"
    ],
    "interactiveGoal": {
      "prompt": "Step your King to f6 to outflank the Black King and escort the e5 pawn forward.",
      "expectedFrom": "e6",
      "expectedTo": "f6",
      "successMessage": "Outflanked! Your King guards e7 and clears the path for your pawn."
    },
    "orderIndex": 21
  },
  {
    "id": "strategy-opening-center",
    "category": "F",
    "categoryLabel": "Strategies",
    "title": "Controlling the Centre & Opening Principles",
    "summary": "Occupy e4/d4/e5/d5, develop Knights & Bishops, and castle early.",
    "explanation": "The four middle squares (e4, d4, e5, d5) are the high ground of chess. Pieces near the center reach twice as many squares as pieces on the rim! Follow the golden opening checklist: (1) Control the center with pawns, (2) Develop Knights and Bishops toward the center, and (3) Castle early.",
    "fen": "r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3",
    "highlightSquares": [
      "e4",
      "d4",
      "e5",
      "d5",
      "c4"
    ],
    "demoMoves": [
      "Bc4"
    ],
    "interactiveGoal": {
      "prompt": "Develop your light-squared Bishop toward the center and target f7 by playing Bc4.",
      "expectedFrom": "f1",
      "expectedTo": "c4",
      "successMessage": "Classical development! Bc4 controls the center and eyes the vulnerable f7 square."
    },
    "orderIndex": 22
  },
  {
    "id": "strategy-developing-pieces",
    "category": "F",
    "categoryLabel": "Strategies",
    "title": "Developing Pieces Rapidly",
    "summary": "Bring out Knights and Bishops before moving the same piece twice.",
    "explanation": "Development means moving your Knights and Bishops off the back rank into active squares. Avoid moving the same piece twice in the opening or bringing your Queen out too early—activate your entire team first so your Rooks can connect after Castling!",
    "fen": "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2",
    "highlightSquares": [
      "g1",
      "f3",
      "e5"
    ],
    "demoMoves": [
      "Nf3"
    ],
    "interactiveGoal": {
      "prompt": "Develop your Kingside Knight from g1 to f3, attacking Black’s e5 pawn!",
      "expectedFrom": "g1",
      "expectedTo": "f3",
      "successMessage": "Active development! Nf3 develops with tempo by attacking e5 and preparing O-O."
    },
    "orderIndex": 23
  },
  {
    "id": "strategy-protecting-pieces",
    "category": "F",
    "categoryLabel": "Strategies",
    "title": "Protecting Pieces & Avoiding Blunders",
    "summary": "Never leave valuable pieces undefended (\"hanging\").",
    "explanation": "Most beginner games are decided when a piece is left undefended. Before moving, perform a quick safety scan: is any of your pieces attacked more times than it is defended? Defend threatened pieces with a pawn, move them to safety, or counterattack an even bigger target.",
    "fen": "4k3/8/8/3q4/8/2N5/2P5/4K3 w - - 0 1",
    "highlightSquares": [
      "c3",
      "d5",
      "e4"
    ],
    "demoMoves": [
      "Nxd5"
    ],
    "interactiveGoal": {
      "prompt": "Black left the Queen undefended on d5! Capture the hanging Queen with your Knight on c3.",
      "expectedFrom": "c3",
      "expectedTo": "d5",
      "successMessage": "Always punish undefended pieces—and always keep your own pieces protected!"
    },
    "orderIndex": 24
  },
  {
    "id": "strategy-defensive",
    "category": "F",
    "categoryLabel": "Strategies",
    "title": "Basic Defensive Strategies & King Safety",
    "summary": "Castle early, keep shield pawns intact, and trade attackers when cramped.",
    "explanation": "Good defense keeps you in every game: (1) Tuck your King safely via Castling and avoid pushing the pawns in front of your King unnecessarily, (2) Use pieces to guard weak points like f2/f7, and (3) When under pressure, exchange your opponent’s strongest attacking pieces.",
    "fen": "r1bq1rk1/ppp2ppp/2np1n2/2b1p3/2B1P3/2NP1N2/PPP2PPP/R1BQK2R w KQ - 4 7",
    "highlightSquares": [
      "e1",
      "g1",
      "h1"
    ],
    "demoMoves": [
      "O-O"
    ],
    "interactiveGoal": {
      "prompt": "Protect your King before attacking: Castle Kingside (e1 to g1).",
      "expectedFrom": "e1",
      "expectedTo": "g1",
      "successMessage": "Solid defense! Your King is safe behind f2-g2-h2 and your Rook enters play."
    },
    "orderIndex": 25
  },
  {
    "id": "strategy-endgame",
    "category": "F",
    "categoryLabel": "Strategies",
    "title": "Endgame Mastery & Passed Pawns",
    "summary": "Activate your King as a fighting piece and push passed pawns.",
    "explanation": "Once Queens leave the board, the King transforms from a target into a fearless attacker! Centralize your King, place Rooks behind passed pawns (yours or your opponent’s), and create outside passed pawns to stretch the enemy defense.",
    "fen": "8/5pk1/6p1/8/3P4/8/5PKP/8 w - - 0 1",
    "highlightSquares": [
      "d4",
      "d5",
      "g2",
      "f3"
    ],
    "demoMoves": [
      "Kf3",
      "Kf6",
      "Ke4"
    ],
    "interactiveGoal": {
      "prompt": "March your King toward the center by moving from g2 to f3.",
      "expectedFrom": "g2",
      "expectedTo": "f3",
      "successMessage": "Active King! In the endgame, whoever reaches the center first usually wins."
    },
    "orderIndex": 26
  },
  {
    "id": "opening-italian",
    "category": "G",
    "categoryLabel": "Openings",
    "title": "The Italian Game (1.e4 e5 2.Nf3 Nc6 3.Bc4)",
    "summary": "One of the oldest, clearest classical openings targeting f7.",
    "explanation": "The Italian Game follows every classical principle: central pawn control (1.e4), fast Knight development (2.Nf3), and rapid Bishop deployment to c4 aiming straight at Black’s weakest square f7. White prepares c3 + d4 to build a broad pawn center or castles quietly.",
    "fen": "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
    "highlightSquares": [
      "e4",
      "f3",
      "c4",
      "f7"
    ],
    "demoMoves": [
      "e4",
      "e5",
      "Nf3",
      "Nc6",
      "Bc4",
      "Bc5"
    ],
    "orderIndex": 27
  },
  {
    "id": "opening-spanish",
    "category": "G",
    "categoryLabel": "Openings",
    "title": "The Spanish Opening / Ruy Lopez (3.Bb5)",
    "summary": "Grandmaster favorite pressuring Black’s e5 defender on c6.",
    "explanation": "Named after 16th-century bishop Ruy López, White plays 3.Bb5 to challenge the Knight on c6 that defends e5. White builds long-term pressure across the center while keeping tactical options open on the kingside.",
    "fen": "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
    "highlightSquares": [
      "b5",
      "c6",
      "e5"
    ],
    "demoMoves": [
      "e4",
      "e5",
      "Nf3",
      "Nc6",
      "Bb5",
      "a6",
      "Ba4",
      "Nf6"
    ],
    "orderIndex": 28
  },
  {
    "id": "opening-sicilian",
    "category": "G",
    "categoryLabel": "Openings",
    "title": "The Sicilian Defence (1.e4 c5)",
    "summary": "Black’s sharpest, highest-scoring counterattack against 1.e4.",
    "explanation": "Instead of mirroring 1...e5, Black plays 1...c5 to create an asymmetrical fight for d4. Black gains an extra central pawn after ...cxd4 and opens the c-file for Queen and Rook counterplay.",
    "fen": "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
    "highlightSquares": [
      "c5",
      "d4",
      "c8"
    ],
    "demoMoves": [
      "e4",
      "c5",
      "Nf3",
      "d6",
      "d4",
      "cxd4",
      "Nxd4",
      "Nf6"
    ],
    "orderIndex": 29
  },
  {
    "id": "opening-french",
    "category": "G",
    "categoryLabel": "Openings",
    "title": "The French Defence (1.e4 e6 2.d4 d5)",
    "summary": "Solid pawn chain counterstrike challenging White’s e4 center.",
    "explanation": "Black prepares 2...d5 with 1...e6, creating a resilient light-square pawn structure. After White advances or exchanges in the center, Black counterattacks the base of White’s pawn chain with ...c5.",
    "fen": "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
    "highlightSquares": [
      "e6",
      "d5",
      "c5"
    ],
    "demoMoves": [
      "e4",
      "e6",
      "d4",
      "d5",
      "Nc3",
      "Bb4",
      "e5",
      "c5"
    ],
    "orderIndex": 30
  },
  {
    "id": "opening-queens-gambit",
    "category": "G",
    "categoryLabel": "Openings",
    "title": "The Queen's Gambit (1.d4 d5 2.c4)",
    "summary": "White offers a wing pawn to seize full central dominance.",
    "explanation": "With 2.c4, White challenges Black’s d5 stronghold. It is not a true sacrifice because Black cannot safely hold onto the c4 pawn without falling behind in development. Solid responses include 2...e6 (Declined) or 2...c6 (Slav).",
    "fen": "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
    "highlightSquares": [
      "d4",
      "c4",
      "d5"
    ],
    "demoMoves": [
      "d4",
      "d5",
      "c4",
      "e6",
      "Nc3",
      "Nf6",
      "Bg5"
    ],
    "orderIndex": 31
  },
  {
    "id": "opening-kings-indian",
    "category": "G",
    "categoryLabel": "Openings",
    "title": "The King's Indian Defence (1.d4 Nf6 2.c4 g6)",
    "summary": "Dynamic hypermodern defence allowing White a center before striking back.",
    "explanation": "Black fianchettoes the dark-squared Bishop to g7, castles swiftly, and then blasts open the center with ...e5 or ...c5—launching sharp kingside pawn storms in the middlegame.",
    "fen": "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
    "highlightSquares": [
      "g6",
      "g7",
      "e5"
    ],
    "demoMoves": [
      "d4",
      "Nf6",
      "c4",
      "g6",
      "Nc3",
      "Bg7",
      "e4",
      "d6",
      "Nf3",
      "O-O"
    ],
    "orderIndex": 32
  }
];
