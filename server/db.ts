import Database from 'better-sqlite3';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type {
  AcademyLesson,
  AchievementItem,
  AiDifficulty,
  ChessPuzzle,
  KnowledgeChallengeSummary,
  MatchRecord,
  PlatformSettings,
  PracticePieceStat,
  UserProfile,
  UserReport,
} from '../src/types/chess';
import { INITIAL_LESSONS } from '../src/data/curriculum';
import { INITIAL_PUZZLES } from '../src/data/challenges';

const dataDir = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'chessmaster.db');
export const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL UNIQUE,
    username TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'player',
    verified INTEGER NOT NULL DEFAULT 0,
    verification_hash TEXT,
    verification_expires INTEGER,
    rating INTEGER NOT NULL DEFAULT 1200,
    games_played INTEGER NOT NULL DEFAULT 0,
    games_won INTEGER NOT NULL DEFAULT 0,
    games_lost INTEGER NOT NULL DEFAULT 0,
    games_drawn INTEGER NOT NULL DEFAULT 0,
    bio TEXT NOT NULL DEFAULT '',
    player_key TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL,
    expires_at INTEGER NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS progress (
    user_id INTEGER NOT NULL,
    item_type TEXT NOT NULL,
    item_id TEXT NOT NULL,
    score INTEGER NOT NULL DEFAULT 100,
    completed_at TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (user_id, item_type, item_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS practice_stats (
    user_id INTEGER NOT NULL,
    piece_id TEXT NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    solved INTEGER NOT NULL DEFAULT 0,
    streak INTEGER NOT NULL DEFAULT 0,
    best_streak INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (user_id, piece_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS knowledge_results (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    score INTEGER NOT NULL,
    result TEXT NOT NULL,
    correct_decisions INTEGER NOT NULL DEFAULT 0,
    incorrect_decisions INTEGER NOT NULL DEFAULT 0,
    highest_ai_level TEXT NOT NULL DEFAULT 'beginner',
    skills_json TEXT NOT NULL DEFAULT '[]',
    areas_json TEXT NOT NULL DEFAULT '[]',
    completed_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS matches (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    white_user_id INTEGER,
    black_user_id INTEGER,
    white_name TEXT NOT NULL,
    black_name TEXT NOT NULL,
    mode TEXT NOT NULL,
    result TEXT NOT NULL,
    winner TEXT NOT NULL,
    pgn TEXT NOT NULL,
    moves_count INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS lessons (
    id TEXT PRIMARY KEY,
    category TEXT NOT NULL,
    category_label TEXT NOT NULL,
    title TEXT NOT NULL,
    summary TEXT NOT NULL,
    explanation TEXT NOT NULL,
    fen TEXT NOT NULL,
    highlight_squares TEXT NOT NULL DEFAULT '[]',
    demo_moves TEXT NOT NULL DEFAULT '[]',
    interactive_goal TEXT,
    beginner_mistakes TEXT NOT NULL DEFAULT '[]',
    good_example TEXT,
    bad_example TEXT,
    order_index INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS puzzles (
    id TEXT PRIMARY KEY,
    kind TEXT NOT NULL,
    difficulty TEXT NOT NULL,
    title TEXT NOT NULL,
    prompt TEXT NOT NULL,
    fen TEXT NOT NULL,
    solution_moves TEXT NOT NULL DEFAULT '[]',
    hint TEXT NOT NULL,
    explanation TEXT NOT NULL,
    options TEXT,
    correct_option_index INTEGER
  );

  CREATE TABLE IF NOT EXISTS reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    reporter_name TEXT NOT NULL,
    category TEXT NOT NULL,
    subject TEXT NOT NULL,
    details TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'open',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS admin_config (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    passcode_hash TEXT
  );
`);

// Safe migrations for pre-existing local databases
const migrations = [
  'ALTER TABLE users ADD COLUMN player_key TEXT',
  'CREATE UNIQUE INDEX IF NOT EXISTS idx_users_player_key ON users(player_key)',
  "ALTER TABLE lessons ADD COLUMN beginner_mistakes TEXT NOT NULL DEFAULT '[]'",
  'ALTER TABLE lessons ADD COLUMN good_example TEXT',
  'ALTER TABLE lessons ADD COLUMN bad_example TEXT',
];
for (const sql of migrations) {
  try {
    db.exec(sql);
  } catch {
    // Column or index already exists
  }
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, keyHex] = stored.split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function hashToken(raw: string): string {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

function seedInitialData() {
  const upsertLesson = db.prepare(`
    INSERT INTO lessons (id, category, category_label, title, summary, explanation, fen, highlight_squares, demo_moves, interactive_goal, beginner_mistakes, good_example, bad_example, order_index)
    VALUES (@id, @category, @categoryLabel, @title, @summary, @explanation, @fen, @highlightSquares, @demoMoves, @interactiveGoal, @beginnerMistakes, @goodExample, @badExample, @orderIndex)
    ON CONFLICT(id) DO UPDATE SET
      category = excluded.category,
      category_label = excluded.category_label,
      title = excluded.title,
      summary = excluded.summary,
      explanation = excluded.explanation,
      fen = excluded.fen,
      highlight_squares = excluded.highlight_squares,
      demo_moves = excluded.demo_moves,
      interactive_goal = excluded.interactive_goal,
      beginner_mistakes = excluded.beginner_mistakes,
      good_example = excluded.good_example,
      bad_example = excluded.bad_example,
      order_index = excluded.order_index
  `);

  const txLessons = db.transaction((items: AcademyLesson[]) => {
    for (const l of items) {
      upsertLesson.run({
        id: l.id,
        category: l.category,
        categoryLabel: l.categoryLabel,
        title: l.title,
        summary: l.summary,
        explanation: l.explanation,
        fen: l.fen,
        highlightSquares: JSON.stringify(l.highlightSquares ?? []),
        demoMoves: JSON.stringify(l.demoMoves ?? []),
        interactiveGoal: l.interactiveGoal ? JSON.stringify(l.interactiveGoal) : null,
        beginnerMistakes: JSON.stringify(l.beginnerMistakes ?? []),
        goodExample: l.goodExample ?? null,
        badExample: l.badExample ?? null,
        orderIndex: l.orderIndex,
      });
    }
  });
  txLessons(INITIAL_LESSONS);

  const upsertPuzzle = db.prepare(`
    INSERT INTO puzzles (id, kind, difficulty, title, prompt, fen, solution_moves, hint, explanation, options, correct_option_index)
    VALUES (@id, @kind, @difficulty, @title, @prompt, @fen, @solutionMoves, @hint, @explanation, @options, @correctOptionIndex)
    ON CONFLICT(id) DO UPDATE SET
      kind = excluded.kind,
      difficulty = excluded.difficulty,
      title = excluded.title,
      prompt = excluded.prompt,
      fen = excluded.fen,
      solution_moves = excluded.solution_moves,
      hint = excluded.hint,
      explanation = excluded.explanation,
      options = excluded.options,
      correct_option_index = excluded.correct_option_index
  `);

  const txPuzzles = db.transaction((items: ChessPuzzle[]) => {
    for (const p of items) {
      upsertPuzzle.run({
        id: p.id,
        kind: p.kind,
        difficulty: p.difficulty,
        title: p.title,
        prompt: p.prompt,
        fen: p.fen,
        solutionMoves: JSON.stringify(p.solutionMoves ?? []),
        hint: p.hint,
        explanation: p.explanation,
        options: p.options ? JSON.stringify(p.options) : null,
        correctOptionIndex: p.correctOptionIndex ?? null,
      });
    }
  });
  txPuzzles(INITIAL_PUZZLES);

  const defaults: Record<string, string> = {
    siteTagline: 'LEARN. PRACTISE. THINK. MASTER CHESS.',
    motd: 'Explore our interactive 3D chessboard, unlimited piece practice, and adaptive Chess Knowledge Challenge.',
    registrationOpen: 'true',
    defaultAiLevel: 'easy',
  };
  const upsertSetting = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');
  for (const [k, v] of Object.entries(defaults)) {
    upsertSetting.run(k, v);
  }
  // Ensure new tagline and valid AI tier if previously seeded with old defaults
  db.prepare(
    "UPDATE settings SET value = 'LEARN. PRACTISE. THINK. MASTER CHESS.' WHERE key = 'siteTagline' AND value = 'Play Chess. Learn the Rules. Master the Game!'"
  ).run();

  db.prepare('INSERT OR IGNORE INTO admin_config (id, passcode_hash) VALUES (1, NULL)').run();
}

seedInitialData();

export function resolveOrCreatePlayerByKey(rawKey: string): number {
  const cleanKey = rawKey.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || 'default-player';
  const existing = db.prepare('SELECT id FROM users WHERE player_key = ?').get(cleanKey) as
    | { id: number }
    | undefined;
  if (existing) return existing.id;

  const totalUsers = (db.prepare('SELECT COUNT(*) as c FROM users').get() as { c: number }).c;
  const syntheticEmail = `${cleanKey}@local.chessmaster`;
  const defaultName = totalUsers === 0 ? 'ChessMaster Player' : `Player #${totalUsers + 1}`;
  const randomPass = hashPassword(crypto.randomBytes(16).toString('hex'));

  const info = db
    .prepare(
      `INSERT INTO users (email, username, password_hash, role, verified, player_key, bio)
       VALUES (?, ?, ?, 'player', 1, ?, 'Mastering 3D Chess on ChessMaster')`
    )
    .run(syntheticEmail, defaultName, randomPass, cleanKey);

  return Number(info.lastInsertRowid);
}

export function computeAchievements(
  row: {
    games_played: number;
    games_won: number;
    rating: number;
    verified: number;
  },
  completedLessons: string[],
  solvedPuzzles: string[],
  practiceStats: Record<string, PracticePieceStat>,
  knowledgeChallenge: KnowledgeChallengeSummary | null
): AchievementItem[] {
  const totalPracticeSolved = Object.values(practiceStats).reduce((sum, s) => sum + s.solved, 0);
  const allSixPracticed = [
    'piece-king',
    'piece-queen',
    'piece-rook',
    'piece-bishop',
    'piece-knight',
    'piece-pawn',
  ].every((id) => (practiceStats[id]?.solved ?? 0) >= 3 || completedLessons.includes(id));

  return [
    {
      id: 'first-step',
      title: 'First Scholar',
      description: 'Complete your first ChessMaster Academy lesson.',
      unlocked: completedLessons.length >= 1,
      category: 'academy',
    },
    {
      id: 'special-master',
      title: 'Rulebook Tactician',
      description: 'Complete 5 or more Academy lessons.',
      unlocked: completedLessons.length >= 5,
      category: 'academy',
    },
    {
      id: 'academy-graduate',
      title: 'Grand Academy Fellow',
      description: 'Complete 15 or more Academy lessons.',
      unlocked: completedLessons.length >= 15,
      category: 'academy',
    },
    {
      id: 'piece-practitioner',
      title: 'Piece Practitioner',
      description: 'Master all 6 chess pieces in Interactive Practice.',
      unlocked: allSixPracticed,
      category: 'academy',
    },
    {
      id: 'unlimited-driller',
      title: 'Relentless Trainer',
      description: 'Solve 15 or more drills in Unlimited Piece Practice.',
      unlocked: totalPracticeSolved >= 15,
      category: 'academy',
    },
    {
      id: 'academy-final-graduate',
      title: 'Knowledge Challenge Champion',
      description: 'Complete the adaptive Chess Knowledge Challenge with score 60%+.',
      unlocked:
        completedLessons.includes('final-knowledge-match') || (knowledgeChallenge?.score ?? 0) >= 60,
      category: 'academy',
    },
    {
      id: 'puzzle-spark',
      title: 'Tactical Spark',
      description: 'Solve your first puzzle or quiz challenge.',
      unlocked: solvedPuzzles.length >= 1,
      category: 'tactics',
    },
    {
      id: 'puzzle-hunter',
      title: 'Sharp Calculator',
      description: 'Solve 5 or more puzzles and challenges.',
      unlocked: solvedPuzzles.length >= 5,
      category: 'tactics',
    },
    {
      id: 'first-match',
      title: 'Opening Whistle',
      description: 'Play your first complete chess match.',
      unlocked: row.games_played >= 1,
      category: 'play',
    },
    {
      id: 'first-victory',
      title: 'First Checkmate',
      description: 'Win a chess game against AI or another player.',
      unlocked: row.games_won >= 1,
      category: 'play',
    },
    {
      id: 'rating-1300',
      title: 'Club Contender',
      description: 'Reach a ChessMaster rating of 1250+.',
      unlocked: row.rating >= 1250,
      category: 'play',
    },
  ];
}

export function getUserProfileById(userId: number): UserProfile | null {
  const row = db
    .prepare(
      'SELECT id, email, username, role, verified, rating, games_played, games_won, games_lost, games_drawn, bio, created_at FROM users WHERE id = ?'
    )
    .get(userId) as
    | {
        id: number;
        email: string;
        username: string;
        role: 'player' | 'admin';
        verified: number;
        rating: number;
        games_played: number;
        games_won: number;
        games_lost: number;
        games_drawn: number;
        bio: string;
        created_at: string;
      }
    | undefined;

  if (!row) return null;

  const progressRows = db
    .prepare('SELECT item_type, item_id FROM progress WHERE user_id = ?')
    .all(userId) as { item_type: string; item_id: string }[];

  const completedLessons = progressRows.filter((p) => p.item_type === 'lesson').map((p) => p.item_id);
  const solvedPuzzles = progressRows.filter((p) => p.item_type === 'puzzle').map((p) => p.item_id);

  const practiceRows = db
    .prepare('SELECT piece_id, attempts, solved, streak, best_streak FROM practice_stats WHERE user_id = ?')
    .all(userId) as Array<{
    piece_id: string;
    attempts: number;
    solved: number;
    streak: number;
    best_streak: number;
  }>;

  const practiceStats: Record<string, PracticePieceStat> = {};
  for (const r of practiceRows) {
    practiceStats[r.piece_id] = {
      attempts: r.attempts,
      solved: r.solved,
      streak: r.streak,
      bestStreak: r.best_streak,
    };
  }

  const kcRow = db
    .prepare('SELECT * FROM knowledge_results WHERE user_id = ? ORDER BY id DESC LIMIT 1')
    .get(userId) as
    | {
        score: number;
        result: string;
        correct_decisions: number;
        incorrect_decisions: number;
        highest_ai_level: AiDifficulty;
        skills_json: string;
        areas_json: string;
        completed_at: string;
      }
    | undefined;

  const knowledgeChallenge: KnowledgeChallengeSummary | null = kcRow
    ? {
        score: kcRow.score,
        result: kcRow.result,
        correctDecisions: kcRow.correct_decisions,
        incorrectDecisions: kcRow.incorrect_decisions,
        highestAiLevel: kcRow.highest_ai_level,
        skillsDemonstrated: JSON.parse(kcRow.skills_json || '[]'),
        areasToImprove: JSON.parse(kcRow.areas_json || '[]'),
        completedAt: kcRow.completed_at,
      }
    : null;

  return {
    id: row.id,
    email: row.email,
    username: row.username,
    role: row.role,
    verified: Boolean(row.verified),
    rating: row.rating,
    gamesPlayed: row.games_played,
    gamesWon: row.games_won,
    gamesLost: row.games_lost,
    gamesDrawn: row.games_drawn,
    bio: row.bio,
    createdAt: row.created_at,
    completedLessons,
    solvedPuzzles,
    practiceStats,
    knowledgeChallenge,
    achievements: computeAchievements(
      row,
      completedLessons,
      solvedPuzzles,
      practiceStats,
      knowledgeChallenge
    ),
  };
}

export function getLessonsFromDb(): AcademyLesson[] {
  const rows = db.prepare('SELECT * FROM lessons ORDER BY order_index ASC').all() as Array<{
    id: string;
    category: AcademyLesson['category'];
    category_label: string;
    title: string;
    summary: string;
    explanation: string;
    fen: string;
    highlight_squares: string;
    demo_moves: string;
    interactive_goal: string | null;
    beginner_mistakes?: string;
    good_example?: string | null;
    bad_example?: string | null;
    order_index: number;
  }>;
  return rows.map((r) => ({
    id: r.id,
    category: r.category,
    categoryLabel: r.category_label,
    title: r.title,
    summary: r.summary,
    explanation: r.explanation,
    fen: r.fen,
    highlightSquares: JSON.parse(r.highlight_squares || '[]'),
    demoMoves: JSON.parse(r.demo_moves || '[]'),
    interactiveGoal: r.interactive_goal ? JSON.parse(r.interactive_goal) : undefined,
    beginnerMistakes: r.beginner_mistakes ? JSON.parse(r.beginner_mistakes) : undefined,
    goodExample: r.good_example ?? undefined,
    badExample: r.bad_example ?? undefined,
    orderIndex: r.order_index,
  }));
}

export function getPuzzlesFromDb(): ChessPuzzle[] {
  const rows = db.prepare('SELECT * FROM puzzles').all() as Array<{
    id: string;
    kind: ChessPuzzle['kind'];
    difficulty: ChessPuzzle['difficulty'];
    title: string;
    prompt: string;
    fen: string;
    solution_moves: string;
    hint: string;
    explanation: string;
    options: string | null;
    correct_option_index: number | null;
  }>;
  return rows.map((r) => ({
    id: r.id,
    kind: r.kind,
    difficulty: r.difficulty,
    title: r.title,
    prompt: r.prompt,
    fen: r.fen,
    solutionMoves: JSON.parse(r.solution_moves || '[]'),
    hint: r.hint,
    explanation: r.explanation,
    options: r.options ? JSON.parse(r.options) : undefined,
    correctOptionIndex: r.correct_option_index ?? undefined,
  }));
}

export function getPlatformSettings(): PlatformSettings {
  const rows = db.prepare('SELECT key, value FROM settings').all() as { key: string; value: string }[];
  const map = new Map(rows.map((r) => [r.key, r.value]));
  const rawLevel = map.get('defaultAiLevel') ?? 'easy';
  const validLevel: AiDifficulty = (
    ['beginner', 'easy', 'intermediate', 'advanced', 'expert'] as const
  ).includes(rawLevel as AiDifficulty)
    ? (rawLevel as AiDifficulty)
    : 'easy';

  return {
    siteTagline: map.get('siteTagline') ?? 'LEARN. PRACTISE. THINK. MASTER CHESS.',
    motd: map.get('motd') ?? '',
    registrationOpen: (map.get('registrationOpen') ?? 'true') === 'true',
    defaultAiLevel: validLevel,
  };
}

export function getMatchesForUser(userId?: number): MatchRecord[] {
  const sql = userId
    ? 'SELECT * FROM matches WHERE white_user_id = ? OR black_user_id = ? ORDER BY id DESC LIMIT 40'
    : 'SELECT * FROM matches ORDER BY id DESC LIMIT 40';
  const rows = (userId ? db.prepare(sql).all(userId, userId) : db.prepare(sql).all()) as Array<{
    id: number;
    white_user_id: number | null;
    black_user_id: number | null;
    white_name: string;
    black_name: string;
    mode: MatchRecord['mode'];
    result: string;
    winner: MatchRecord['winner'];
    pgn: string;
    moves_count: number;
    created_at: string;
  }>;
  return rows.map((r) => ({
    id: r.id,
    whiteUserId: r.white_user_id,
    blackUserId: r.black_user_id,
    whiteName: r.white_name,
    blackName: r.black_name,
    mode: r.mode,
    result: r.result,
    winner: r.winner,
    pgn: r.pgn,
    movesCount: r.moves_count,
    createdAt: r.created_at,
  }));
}

export function recordCompletedMatch(params: {
  whiteUserId: number | null;
  blackUserId: number | null;
  whiteName: string;
  blackName: string;
  mode: 'ai' | 'local' | 'multiplayer';
  result: string;
  winner: 'white' | 'black' | 'draw';
  pgn: string;
  movesCount: number;
}): MatchRecord {
  const info = db
    .prepare(
      `INSERT INTO matches (white_user_id, black_user_id, white_name, black_name, mode, result, winner, pgn, moves_count)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      params.whiteUserId,
      params.blackUserId,
      params.whiteName,
      params.blackName,
      params.mode,
      params.result,
      params.winner,
      params.pgn,
      params.movesCount
    );

  if (params.whiteUserId) {
    const winInc = params.winner === 'white' ? 1 : 0;
    const lossInc = params.winner === 'black' ? 1 : 0;
    const drawInc = params.winner === 'draw' ? 1 : 0;
    const ratingDelta = params.winner === 'white' ? 18 : params.winner === 'black' ? -12 : 3;
    db.prepare(
      `UPDATE users SET
        games_played = games_played + 1,
        games_won = games_won + ?,
        games_lost = games_lost + ?,
        games_drawn = games_drawn + ?,
        rating = MAX(400, rating + ?)
      WHERE id = ?`
    ).run(winInc, lossInc, drawInc, ratingDelta, params.whiteUserId);
  }

  if (params.blackUserId && params.blackUserId !== params.whiteUserId) {
    const winInc = params.winner === 'black' ? 1 : 0;
    const lossInc = params.winner === 'white' ? 1 : 0;
    const drawInc = params.winner === 'draw' ? 1 : 0;
    const ratingDelta = params.winner === 'black' ? 18 : params.winner === 'white' ? -12 : 3;
    db.prepare(
      `UPDATE users SET
        games_played = games_played + 1,
        games_won = games_won + ?,
        games_lost = games_lost + ?,
        games_drawn = games_drawn + ?,
        rating = MAX(400, rating + ?)
      WHERE id = ?`
    ).run(winInc, lossInc, drawInc, ratingDelta, params.blackUserId);
  }

  const saved = db.prepare('SELECT * FROM matches WHERE id = ?').get(info.lastInsertRowid) as {
    id: number;
    white_user_id: number | null;
    black_user_id: number | null;
    white_name: string;
    black_name: string;
    mode: MatchRecord['mode'];
    result: string;
    winner: MatchRecord['winner'];
    pgn: string;
    moves_count: number;
    created_at: string;
  };
  return {
    id: saved.id,
    whiteUserId: saved.white_user_id,
    blackUserId: saved.black_user_id,
    whiteName: saved.white_name,
    blackName: saved.black_name,
    mode: saved.mode,
    result: saved.result,
    winner: saved.winner,
    pgn: saved.pgn,
    movesCount: saved.moves_count,
    createdAt: saved.created_at,
  };
}

export function getAllReports(): UserReport[] {
  const rows = db.prepare('SELECT * FROM reports ORDER BY id DESC LIMIT 100').all() as Array<{
    id: number;
    user_id: number | null;
    reporter_name: string;
    category: string;
    subject: string;
    details: string;
    status: UserReport['status'];
    created_at: string;
  }>;
  return rows.map((r) => ({
    id: r.id,
    userId: r.user_id,
    reporterName: r.reporter_name,
    category: r.category,
    subject: r.subject,
    details: r.details,
    status: r.status,
    createdAt: r.created_at,
  }));
}
