import type { GameId } from '../types/chess';

export interface GameLessonItem {
  id: string;
  title: string;
  explanation: string;
  keyTip: string;
  commonMistake: string;
}

export interface GamePracticeItem {
  id: string;
  title: string;
  prompt: string;
  kind: 'choice' | 'board-ttt' | 'board-checkers';
  hint: string;
  explanation: string;
  options?: string[];
  correctIndex?: number;
  tttBoard?: Array<'X' | 'O' | null>;
  tttExpectedIndex?: number;
  checkersPieces?: Array<{ r: number; c: number; color: 'r' | 'b'; king?: boolean }>;
  checkersExpectedFrom?: [number, number];
  checkersExpectedTo?: [number, number];
}

export interface GameHubMeta {
  id: GameId;
  title: string;
  subtitle: string;
  tagline: string;
  playersBadge: string;
  modesBadge: string;
  accentFrom: string;
  accentTo: string;
  beginnerOverview: string[];
  lessons: GameLessonItem[];
  practices: GamePracticeItem[];
}

export const GAMES_HUB_CATALOG: GameHubMeta[] = [
  {
    id: 'ludo',
    title: 'Ludo Royale',
    subtitle: 'Classic 4-Color Race & Capture',
    tagline: 'Roll a 6 to enter the track, shelter on Star squares, send rivals home, and guide all 4 tokens safely into the Home Triangle.',
    playersBadge: '2–4 Players',
    modesBadge: 'vs AI · 1v1 AI · 2–4P Local Pass & Play',
    accentFrom: '#f59e0b',
    accentTo: '#ef4444',
    beginnerOverview: [
      'Each player controls 4 colored tokens starting inside their corner Home Yard.',
      'Roll a 6 on the die to deploy a waiting token onto your colored Start square—and earn a bonus roll!',
      'Landing on an opponent’s single token sends it back to its yard and awards another bonus roll, except on Star safe squares.',
      'Reach the colored Home Column and roll the exact number needed to bring all 4 tokens into the center Triangle first to win.',
    ],
    lessons: [
      {
        id: 'game-ludo-1',
        title: 'Lesson 1 · Deploying & Escaping the Yard',
        explanation:
          'You need a 6 to move a token out of your Home Yard onto your Start square. Rolling a 6 also grants an immediate bonus roll—making early 6s ideal for getting multiple tokens active on the track instead of rushing just one.',
        keyTip: 'Keep 2–3 tokens active on the board rather than putting all your hopes on a single runner.',
        commonMistake: 'Moving only one token halfway around the board while leaving three tokens trapped in the yard.',
      },
      {
        id: 'game-ludo-2',
        title: 'Lesson 2 · Safe Star Squares & Captures',
        explanation:
          'Star squares and colored Start squares are sanctuaries where no rival can capture your token. Whenever you calculate an advance, compare landing on a safe Star versus leaving a token exposed 1–6 steps ahead of an opponent.',
        keyTip: 'Park leading tokens on Star squares whenever an enemy sits within 6 spaces behind you.',
        commonMistake: 'Stepping just 1 square off a safe Star right in front of two chasing rival tokens.',
      },
      {
        id: 'game-ludo-3',
        title: 'Lesson 3 · Home Column & Exact Finishing',
        explanation:
          'Once a token completes its lap, it turns safely into your colored Home Column where opponents cannot follow. You must roll the exact remaining steps to enter the center Triangle—so keep another active token available in case a roll overshoots.',
        keyTip: 'Advance a trailing token up the outer track while waiting for an exact 1 or 2 finish.',
        commonMistake: 'Leaving your last outer token trapped in the yard while one token waits 1 step from home.',
      },
    ],
    practices: [
      {
        id: 'game-ludo-p1',
        title: 'Opening Roll Decision',
        prompt: 'You have 1 token already on square 14 and 3 tokens waiting in your Home Yard. You just rolled a 6! What is usually the strongest choice?',
        kind: 'choice',
        options: [
          'Deploy a fresh token from your Home Yard onto your safe Start square and enjoy your bonus roll',
          'Skip your turn to save the 6 for later',
          'Always push the same lone token 6 squares even if it lands right ahead of two enemies',
        ],
        correctIndex: 0,
        hint: 'Getting multiple tokens out early protects your Start square and gives you flexible move options.',
        explanation: 'Deploying a second token activates more runners and gives you safer tactical choices on future rolls!',
      },
      {
        id: 'game-ludo-p2',
        title: 'Capture vs Safe Star',
        prompt: 'You roll a 4. Token A can capture an exposed Yellow token and earn a bonus roll; Token B can step 1 square past a Star square into danger. Which should you pick?',
        kind: 'choice',
        options: [
          'Move Token B off the safe square into enemy range',
          'Move Token A to capture the Yellow token and take an immediate bonus roll',
          'Pass the turn without moving',
        ],
        correctIndex: 1,
        hint: 'Captures knock opponents back to their yard AND grant you an extra roll!',
        explanation: 'Capturing an exposed rival token sets them back massively and awards a bonus roll.',
      },
      {
        id: 'game-ludo-p3',
        title: 'Exact Home Finish Rule',
        prompt: 'Your Red token sits 2 steps away from the center Home Triangle inside the Home Column, and you roll a 5. What happens?',
        kind: 'choice',
        options: [
          'It bounces 3 steps backwards out of the column',
          'That token cannot overshoot the center, so you move another legal token if available',
          'You automatically win the match immediately',
        ],
        correctIndex: 1,
        hint: 'Entering the center Home Triangle requires an exact roll.',
        explanation: 'You must roll the exact number (here 2) to finish; otherwise another eligible token must move.',
      },
    ],
  },
  {
    id: 'monopoly',
    title: 'Monopoly Estate',
    subtitle: 'Property Auctions, Color Sets & Rent Empires',
    tagline: 'Roll around a 24-tile estate loop, collect $200 passing GO, complete full color monopolies, build Houses, and bankrupt AI tycoons.',
    playersBadge: '2–3 Players',
    modesBadge: 'vs AI Tycoons · Local Pass & Play',
    accentFrom: '#10b981',
    accentTo: '#0ea5e9',
    beginnerOverview: [
      'Every player starts with $1,500 cash on GO and collects $200 each time they pass GO.',
      'Landing on an unowned property or Railway Station lets you buy the deed to collect rent whenever rivals land there.',
      'Own EVERY property in the same color group to unlock House construction—multiplying your rent!',
      'Avoid bankruptcy! Watch out for Luxury Taxes, high-rent enemy monopolies, and Jail.',
    ],
    lessons: [
      {
        id: 'game-monopoly-1',
        title: 'Lesson 1 · Cash Flow & Early Acquisitions',
        explanation:
          'Early in the game, buying properties and Railway Stations rapidly builds passive income. However, spending down to $0 leaves you vulnerable to sudden Tax or Chance penalties.',
        keyTip: 'Buy aggressively in the first two laps while keeping at least $150–$200 emergency reserve.',
        commonMistake: 'Refusing to buy properties early just to hoard cash while rivals claim full color sets.',
      },
      {
        id: 'game-monopoly-2',
        title: 'Lesson 2 · Power of Color Monopolies & Houses',
        explanation:
          'Single deeds collect modest rent, whereas owning all deeds of a color group unlocks Houses. Each House dramatically spikes rent and turns landing on your block into a financial trap.',
        keyTip: 'Prioritize completing 2-tile or 3-tile color groups and build Houses immediately once you have a buffer.',
        commonMistake: 'Forgetting to build Houses after completing a full color group.',
      },
      {
        id: 'game-monopoly-3',
        title: 'Lesson 3 · Mid-Game Risk & Jail Strategy',
        explanation:
          'Early on, getting out of Jail quickly helps you keep buying unowned deeds. Later, when the board is covered in expensive enemy Houses, staying safely in Jail for a couple of turns actually saves rent!',
        keyTip: 'Adjust how urgently you leave Jail based on whether unowned deeds remain.',
        commonMistake: 'Paying bail late-game only to step straight onto an opponent’s 3-House avenue.',
      },
    ],
    practices: [
      {
        id: 'game-monopoly-p1',
        title: 'Opening Lap Purchase',
        prompt: 'It is Turn 2. You have $1,400 and land on an unowned $180 Station. Should you buy it?',
        kind: 'choice',
        options: [
          'Yes—Stations collect steady rent and scale up when you own more than one',
          'No—never spend cash until you pass GO twice',
          'Wait until another player lands on it first',
        ],
        correctIndex: 0,
        hint: 'With $1,400 cash, $180 leaves an enormous safety cushion while generating steady rent.',
        explanation: 'Buying Stations early builds reliable cross-board rent income with low risk.',
      },
      {
        id: 'game-monopoly-p2',
        title: 'Unlocking Houses',
        prompt: 'When does Monopoly Estate allow you to construct Houses on a property?',
        kind: 'choice',
        options: [
          'As soon as you buy a single deed',
          'Once you own all properties in that matching color group',
          'Only after passing GO five times',
        ],
        correctIndex: 1,
        hint: 'Building requires owning the full color monopoly.',
        explanation: 'Completing a full color group unlocks House upgrades and massive rent multipliers!',
      },
      {
        id: 'game-monopoly-p3',
        title: 'Managing Cash Reserves',
        prompt: 'You have $260 cash, and a rival owns an expensive color set with Houses just 6 steps ahead of your token. Should you spend $200 building one House right now?',
        kind: 'choice',
        options: [
          'Hold your cash reserve first—dropping to $60 right before an enemy monopoly risks bankruptcy',
          'Spend every dollar down to $0 immediately',
          'Forfeit your turn',
        ],
        correctIndex: 0,
        hint: 'Check what lies immediately ahead on the next dice roll before draining cash.',
        explanation: 'Keeping cash liquid before passing dangerous enemy properties prevents sudden bankruptcy.',
      },
    ],
  },
  {
    id: 'checkers',
    title: 'Grand Checkers',
    subtitle: 'Diagonal Jumps, Multi-Captures & Kings',
    tagline: 'Play 8×8 tournament Checkers with mandatory captures, multi-jump chains, forward/backward King crowning, and tactical AI.',
    playersBadge: '2 Players',
    modesBadge: 'vs AI · 2-Player Local',
    accentFrom: '#f43f5e',
    accentTo: '#fbbf24',
    beginnerOverview: [
      'Pieces sit and move exclusively along the 32 dark diagonal squares.',
      'Regular pieces move 1 square diagonally forward; jump diagonally over an adjacent enemy into an empty landing square to capture it!',
      'Captures are mandatory when available—and if a landing square creates another jump, you keep chaining multi-jumps!',
      'Reach the opponent’s back row to crown your checker a King, unlocking backward diagonal movement and captures.',
    ],
    lessons: [
      {
        id: 'game-checkers-1',
        title: 'Lesson 1 · Center Control & Back-Row Defense',
        explanation:
          'Just like chess, Checkers rewards controlling the central squares while keeping your back-row checkers anchored early so the opponent cannot slip in and crown a King effortlessly.',
        keyTip: 'Keep at least two back-row defenders intact during the opening.',
        commonMistake: 'Advancing all four back-row pieces right away, giving your opponent an easy King.',
      },
      {
        id: 'game-checkers-2',
        title: 'Lesson 2 · Mandatory Captures & Forcing Traps',
        explanation:
          'Because captures are mandatory, you can sacrifice one checker in order to force the opponent’s piece onto a square that opens a devastating double or triple jump for you next turn!',
        keyTip: 'Look one move deeper whenever your opponent only has a forced capture.',
        commonMistake: 'Pushing a piece forward without checking if it exposes a double-jump chain behind it.',
      },
      {
        id: 'game-checkers-3',
        title: 'Lesson 3 · Crowning Kings & Two-Direction Sweeps',
        explanation:
          'A King moves and captures diagonally both forward AND backward. In the endgame, race your advanced pieces to the back row and hunt isolated single checkers with your King.',
        keyTip: 'Centralize Kings so they cover both long diagonals simultaneously.',
        commonMistake: 'Leaving a freshly crowned King stuck passively on the rim.',
      },
    ],
    practices: [
      {
        id: 'game-checkers-p1',
        title: 'Interactive Jump Capture',
        prompt: 'Click your Red checker on row 6, col 3 and jump diagonally over the Black checker to capture it!',
        kind: 'board-checkers',
        hint: 'Select your Red piece below the enemy checker and click the empty dark square diagonally behind it.',
        explanation: 'Clean diagonal capture! Jumping over an adjacent rival removes it from the board immediately.',
        checkersPieces: [
          { r: 5, c: 2, color: 'r' },
          { r: 4, c: 3, color: 'b' },
          { r: 1, c: 6, color: 'b' },
        ],
        checkersExpectedFrom: [5, 2],
        checkersExpectedTo: [3, 4],
      },
      {
        id: 'game-checkers-p2',
        title: 'Crown a King on the Back Row',
        prompt: 'Advance your Red checker to the top back row to crown it a King!',
        kind: 'board-checkers',
        hint: 'Click your Red checker on row 2 and step onto the empty dark square on the very top row (row 1).',
        explanation: 'Crowned! Reaching the opponent’s back row promotes your checker to a King with two-way diagonal movement.',
        checkersPieces: [
          { r: 1, c: 2, color: 'r' },
          { r: 3, c: 6, color: 'b' },
        ],
        checkersExpectedFrom: [1, 2],
        checkersExpectedTo: [0, 3],
      },
      {
        id: 'game-checkers-p3',
        title: 'Mandatory Capture Rule',
        prompt: 'Your checker has a legal jump available, and you also see a quiet non-capturing move. What does tournament Checkers require?',
        kind: 'choice',
        options: [
          'You must play a legal capture move whenever one is available',
          'You may ignore captures whenever you feel like it',
          'Both players lose a piece',
        ],
        correctIndex: 0,
        hint: 'Mandatory capture is the heart of Checkers tactics!',
        explanation: 'Captures are compulsory whenever available—this rule powers Checkers forks and multi-jump combinations.',
      },
    ],
  },
  {
    id: 'tictactoe',
    title: 'Tic-Tac-Toe Arena',
    subtitle: 'Classic 3×3 & Extended 4×4 Strategy',
    tagline: 'Challenge an unbeatable Minimax AI or play 2-Player Local on classic 3×3 and tactical 4×4 grids with live scoreboard tracking.',
    playersBadge: '2 Players',
    modesBadge: 'Expert Minimax AI · Casual AI · 2P Local',
    accentFrom: '#38bdf8',
    accentTo: '#818cf8',
    beginnerOverview: [
      'Players alternate placing X and O marks inside empty cells.',
      'Be the first to complete an unbroken horizontal, vertical, or diagonal line (3-in-a-row on 3×3, or 4-in-a-row on 4×4).',
      'Always scan for immediate winning threats—and block your opponent if they have two marks lined up!',
      'Creating a "Fork" (two simultaneous winning threats on one turn) guarantees victory against any defense.',
    ],
    lessons: [
      {
        id: 'game-ttt-1',
        title: 'Lesson 1 · Power of the Center & Corners',
        explanation:
          'On a 3×3 grid, the Center square participates in 4 different winning lines (2 diagonals, 1 row, 1 column), and Corners participate in 3 lines—whereas Edge squares only participate in 2.',
        keyTip: 'Open on the Center or a Corner square whenever possible.',
        commonMistake: 'Opening on a side-edge square, giving the second player easy counterplay.',
      },
      {
        id: 'game-ttt-2',
        title: 'Lesson 2 · Building Double-Threat Forks',
        explanation:
          'Since your opponent can only place one mark per turn, creating two separate open lines of two marks at once guarantees a win on your very next turn!',
        keyTip: 'Look for Corner + Opposite Corner + Third Corner triangles to create unbeatable forks.',
        commonMistake: 'Playing single-line threats that are easily blocked while missing a fork square.',
      },
      {
        id: 'game-ttt-3',
        title: 'Lesson 3 · Forcing Draws as Second Player',
        explanation:
          'Against perfect play when going second (O), your goal is shutting down forks! If X opens in a Corner, O must take the Center immediately; if X takes the Center, O must take a Corner.',
        keyTip: 'If X holds opposite corners while you hold the center, play an Edge square—not another corner!',
        commonMistake: 'Taking a corner when X holds two opposite corners and threatens a diagonal trap.',
      },
    ],
    practices: [
      {
        id: 'game-ttt-p1',
        title: 'Interactive Win in 1 Move',
        prompt: 'You are X. Click the exact empty square that completes 3-in-a-row immediately!',
        kind: 'board-ttt',
        hint: 'Look along the main diagonal from top-left to bottom-right.',
        explanation: 'Spot on! Completing the diagonal seals an instant victory.',
        tttBoard: ['X', 'O', null, null, 'X', 'O', null, null, null],
        tttExpectedIndex: 8,
      },
      {
        id: 'game-ttt-p2',
        title: 'Interactive Must-Block Defense',
        prompt: 'You are X, and O is threatening to win next turn! Click the only square that blocks O’s threat.',
        kind: 'board-ttt',
        hint: 'Check the top row—O already holds two squares there!',
        explanation: 'Great defensive spot! Blocking the top row stops O cold.',
        tttBoard: ['O', 'O', null, null, 'X', null, 'X', null, null],
        tttExpectedIndex: 2,
      },
      {
        id: 'game-ttt-p3',
        title: 'Interactive Fork Setup',
        prompt: 'You are X and hold Top-Left and Bottom-Left! Click Top-Right to create two winning threats at once.',
        kind: 'board-ttt',
        hint: 'Click the top-right corner (index 3 in row 1) to threaten both the top row and the diagonal!',
        explanation: 'Masterful fork! O can only block one winning line, leaving the other wide open.',
        tttBoard: ['X', null, null, 'O', 'X', null, 'X', 'O', null],
        tttExpectedIndex: 2,
      },
    ],
  },
  {
    id: 'snakes-ladders',
    title: 'Snakes & Ladders',
    subtitle: '100-Square Ascent with Animated Board Links',
    tagline: 'Race across a vivid 10×10 zigzagging board with climbing Ladders, sliding Snakes, bonus rolls on 6, and exact-100 finish.',
    playersBadge: '2–4 Players',
    modesBadge: 'vs AI · 2–4P Local Pass & Play',
    accentFrom: '#a855f7',
    accentTo: '#ec4899',
    beginnerOverview: [
      'Roll the die each turn to advance from Square 1 toward Square 100 along the alternating zigzag path.',
      'Land at the foot of a Ladder to climb rapidly up to a higher row!',
      'Avoid Snake heads—landing on one slides your token straight down to its tail.',
      'Rolling a 6 earns an immediate bonus roll; landing on Square 100 wins the race (exact roll required near the top!).',
    ],
    lessons: [
      {
        id: 'game-snakes-1',
        title: 'Lesson 1 · Reading the Zigzag Boustrophedon Track',
        explanation:
          'Unlike a simple grid, Snakes & Ladders alternates direction every row: Row 1 moves left-to-right (1→10), Row 2 moves right-to-left (11→20), climbing all the way to Square 100 at top-left.',
        keyTip: 'Count carefully around row corners (10→11, 20→21) to spot upcoming ladders or snakes.',
        commonMistake: 'Misreading which direction a row runs when estimating how close an opponent is to Square 100.',
      },
      {
        id: 'game-snakes-2',
        title: 'Lesson 2 · Big Ladders & Danger Zones',
        explanation:
          'Major ladders near squares 28 or 51 can catapult a trailing player straight into the top quarter of the board, while late snakes (squares 87, 93, 98) make the final stretch thrilling until the very last roll.',
        keyTip: 'Never give up if you fall behind early—one big ladder brings anyone right back into contention!',
        commonMistake: 'Assuming a lead in the 80s is guaranteed before clearing the top-row snakes.',
      },
      {
        id: 'game-snakes-3',
        title: 'Lesson 3 · Exact-100 Finish & Bonus 6 Momentum',
        explanation:
          'When you stand on square 97, only a roll of 3 lands directly on 100; rolling 4–6 keeps you in place for the turn (or triggers a 6 bonus roll if you roll 6). Stay alert through every roll!',
        keyTip: 'Notice which target squares ahead of you trigger a ladder vs a snake before rolling.',
        commonMistake: 'Forgetting that overshooting 100 keeps your piece waiting at its current square.',
      },
    ],
    practices: [
      {
        id: 'game-snakes-p1',
        title: 'Boustrophedon Direction Check',
        prompt: 'Row 1 runs left-to-right (Square 1 to Square 10). If you stand on Square 10 and roll a 3, which direction do you move?',
        kind: 'choice',
        options: [
          'Up to Square 11 on the right side, then right-to-left to Square 13',
          'Jump all the way back to the left edge for Square 11',
          'Move diagonally straight up',
        ],
        correctIndex: 0,
        hint: 'Follow the winding snake-like path up from Square 10!',
        explanation: 'Every new row turns upward at the corner and reverses horizontal direction.',
      },
      {
        id: 'game-snakes-p2',
        title: 'Exact-100 Finish Rule',
        prompt: 'Your token sits on Square 96 and you roll a 5. What happens under classic exact-100 rules?',
        kind: 'choice',
        options: [
          'You stay on Square 96 because 96 + 5 exceeds 100',
          'You win immediately anyway',
          'You teleport back to Square 1',
        ],
        correctIndex: 0,
        hint: 'You need an exact roll of 4 from Square 96 to land on 100.',
        explanation: 'Overshooting 100 leaves you on 96 until you roll the exact remaining steps!',
      },
      {
        id: 'game-snakes-p3',
        title: 'Rolling a Six',
        prompt: 'You roll a 6 during your turn and move cleanly without hitting a snake or overshooting 100. What reward do you receive?',
        kind: 'choice',
        options: [
          'An immediate bonus roll!',
          'You lose your next turn',
          'All opponents move forward 6 squares',
        ],
        correctIndex: 0,
        hint: 'Rolling a 6 always brings exciting momentum!',
        explanation: 'Rolling a 6 awards an extra turn roll right away—letting you race rapidly up the board.',
      },
    ],
  },
];
