import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import http from 'http';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  db,
  getAllReports,
  getLessonsFromDb,
  getMatchesForUser,
  getPlatformSettings,
  getPuzzlesFromDb,
  getUserProfileById,
  hashPassword,
  hashToken,
  recordCompletedMatch,
  resolveOrCreatePlayerByKey,
  verifyPassword,
} from './server/db';
import { fetchLinkPreview, LinkPreviewError } from './server/linkPreview';
import { attachMultiplayerServer, listPublicRooms } from './server/multiplayer';
import { askChessTutor } from './server/tutor';

const PORT = Number(process.env.PORT) || 3000;
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

interface AuthedRequest extends express.Request {
  userId?: number;
  userRole?: 'player' | 'admin';
  adminPassVerified?: boolean;
}

function getBearerToken(req: express.Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token || null;
}

const adminSessionTokens = new Set<string>();

function attachAuth(req: AuthedRequest, _res: express.Response, next: express.NextFunction) {
  const token = getBearerToken(req);
  if (token) {
    if (adminSessionTokens.has(hashToken(token))) {
      req.adminPassVerified = true;
    }
    const row = db
      .prepare(
        `SELECT s.user_id, u.role FROM sessions s
         JOIN users u ON u.id = s.user_id
         WHERE s.token_hash = ? AND s.expires_at > ?`
      )
      .get(hashToken(token), Date.now()) as { user_id: number; role: 'player' | 'admin' } | undefined;
    if (row) {
      req.userId = row.user_id;
      req.userRole = row.role;
    }
  }

  // Seamless persistent player profile via X-Player-Key (no Sign In wall required)
  if (!req.userId) {
    const playerKey = typeof req.headers['x-player-key'] === 'string' ? req.headers['x-player-key'] : '';
    if (playerKey) {
      req.userId = resolveOrCreatePlayerByKey(playerKey);
      req.userRole = 'player';
    }
  }

  next();
}

function ensurePlayerProfile(req: AuthedRequest): number {
  if (req.userId) return req.userId;
  const key = typeof req.headers['x-player-key'] === 'string' ? req.headers['x-player-key'] : 'default-player';
  const id = resolveOrCreatePlayerByKey(key);
  req.userId = id;
  return id;
}

function requireAdmin(req: AuthedRequest, res: express.Response, next: express.NextFunction) {
  if (req.userRole === 'admin' || req.adminPassVerified) {
    next();
    return;
  }
  res.status(403).json({ error: 'Administrator authorization required.' });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));
  app.use(attachAuth);

  // Health & public config
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'chessmaster' });
  });

  app.get('/api/settings', (_req, res) => {
    res.json({ settings: getPlatformSettings() });
  });

  // Active Player Profile (auto-resolved without Sign In)
  app.get('/api/me', (req: AuthedRequest, res) => {
    const userId = ensurePlayerProfile(req);
    res.json({ user: getUserProfileById(userId) });
  });

  app.patch('/api/profile', (req: AuthedRequest, res) => {
    const userId = ensurePlayerProfile(req);
    const username = typeof req.body?.username === 'string' ? req.body.username.trim() : undefined;
    const bio = typeof req.body?.bio === 'string' ? req.body.bio.trim().slice(0, 240) : undefined;

    if (username !== undefined) {
      if (username.length < 2 || username.length > 28) {
        res.status(400).json({ error: 'Display name must be between 2 and 28 characters.' });
        return;
      }
      db.prepare('UPDATE users SET username = ? WHERE id = ?').run(username, userId);
    }

    if (bio !== undefined) {
      db.prepare('UPDATE users SET bio = ? WHERE id = ?').run(bio, userId);
    }

    res.json({ user: getUserProfileById(userId) });
  });

  // Optional session logout route kept harmlessly
  app.post('/api/auth/logout', (req, res) => {
    const token = getBearerToken(req);
    if (token) {
      const h = hashToken(token);
      db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(h);
      adminSessionTokens.delete(h);
    }
    res.json({ ok: true });
  });

  // Matches & Progress
  app.get('/api/matches', (req: AuthedRequest, res) => {
    const mine = req.query.mine === 'true' && req.userId;
    res.json({ matches: getMatchesForUser(mine ? req.userId : undefined) });
  });

  app.post('/api/matches', (req: AuthedRequest, res) => {
    const userId = ensurePlayerProfile(req);
    const mode = req.body?.mode === 'ai' || req.body?.mode === 'local' ? req.body.mode : 'ai';
    const whiteName = typeof req.body?.whiteName === 'string' ? req.body.whiteName.slice(0, 32) : 'White';
    const blackName = typeof req.body?.blackName === 'string' ? req.body.blackName.slice(0, 32) : 'Black';
    const result = typeof req.body?.result === 'string' ? req.body.result.slice(0, 80) : 'Game finished';
    const winner =
      req.body?.winner === 'white' || req.body?.winner === 'black' || req.body?.winner === 'draw'
        ? req.body.winner
        : 'draw';
    const pgn = typeof req.body?.pgn === 'string' ? req.body.pgn.slice(0, 10000) : '';
    const movesCount = Math.max(0, Number(req.body?.movesCount) || 0);
    const playerColor = req.body?.playerColor === 'b' ? 'b' : 'w';

    const saved = recordCompletedMatch({
      whiteUserId: mode === 'local' || playerColor === 'w' ? userId : null,
      blackUserId: mode === 'ai' && playerColor === 'b' ? userId : null,
      whiteName,
      blackName,
      mode,
      result,
      winner,
      pgn,
      movesCount,
    });

    res.status(201).json({
      match: saved,
      user: getUserProfileById(userId),
    });
  });

  app.post('/api/progress', (req: AuthedRequest, res) => {
    const userId = ensurePlayerProfile(req);
    const itemType = req.body?.itemType === 'lesson' || req.body?.itemType === 'puzzle' ? req.body.itemType : null;
    const itemId = typeof req.body?.itemId === 'string' ? req.body.itemId.trim().slice(0, 80) : '';
    const score = Math.min(100, Math.max(0, Number(req.body?.score) || 100));

    if (!itemType || !itemId) {
      res.status(400).json({ error: 'Valid itemType and itemId are required.' });
      return;
    }

    db.prepare(
      `INSERT INTO progress (user_id, item_type, item_id, score)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(user_id, item_type, item_id) DO UPDATE SET score = MAX(score, excluded.score), completed_at = datetime('now')`
    ).run(userId, itemType, itemId, score);

    res.json({ user: getUserProfileById(userId) });
  });

  // Unlimited Piece Practice persistence
  app.post('/api/practice-progress', (req: AuthedRequest, res) => {
    const userId = ensurePlayerProfile(req);
    const pieceId = typeof req.body?.pieceId === 'string' ? req.body.pieceId.trim().slice(0, 40) : '';
    const correct = Boolean(req.body?.correct);

    if (!pieceId) {
      res.status(400).json({ error: 'pieceId is required.' });
      return;
    }

    const prev = db
      .prepare('SELECT attempts, solved, streak, best_streak FROM practice_stats WHERE user_id = ? AND piece_id = ?')
      .get(userId, pieceId) as
      | { attempts: number; solved: number; streak: number; best_streak: number }
      | undefined;

    const attempts = (prev?.attempts ?? 0) + 1;
    const solved = (prev?.solved ?? 0) + (correct ? 1 : 0);
    const streak = correct ? (prev?.streak ?? 0) + 1 : 0;
    const bestStreak = Math.max(prev?.best_streak ?? 0, streak);

    db.prepare(
      `INSERT INTO practice_stats (user_id, piece_id, attempts, solved, streak, best_streak)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(user_id, piece_id) DO UPDATE SET
         attempts = excluded.attempts,
         solved = excluded.solved,
         streak = excluded.streak,
         best_streak = excluded.best_streak`
    ).run(userId, pieceId, attempts, solved, streak, bestStreak);

    // Mark the corresponding piece lesson mastered once 3+ drills solved
    if (solved >= 3) {
      db.prepare(
        `INSERT INTO progress (user_id, item_type, item_id, score)
         VALUES (?, 'lesson', ?, 100)
         ON CONFLICT(user_id, item_type, item_id) DO NOTHING`
      ).run(userId, pieceId);
    }

    res.json({ user: getUserProfileById(userId) });
  });

  // Chess Knowledge Challenge results persistence
  app.post('/api/knowledge-challenge', (req: AuthedRequest, res) => {
    const userId = ensurePlayerProfile(req);
    const score = Math.min(100, Math.max(0, Math.round(Number(req.body?.score) || 0)));
    const result = typeof req.body?.result === 'string' ? req.body.result.slice(0, 120) : 'Completed';
    const correctDecisions = Math.max(0, Math.round(Number(req.body?.correctDecisions) || 0));
    const incorrectDecisions = Math.max(0, Math.round(Number(req.body?.incorrectDecisions) || 0));
    const highestAiLevel = (
      ['beginner', 'easy', 'intermediate', 'advanced', 'expert'] as const
    ).includes(req.body?.highestAiLevel)
      ? req.body.highestAiLevel
      : 'beginner';
    const skills = Array.isArray(req.body?.skillsDemonstrated)
      ? req.body.skillsDemonstrated.filter((s: unknown) => typeof s === 'string').slice(0, 16)
      : [];
    const areas = Array.isArray(req.body?.areasToImprove)
      ? req.body.areasToImprove.filter((s: unknown) => typeof s === 'string').slice(0, 16)
      : [];

    db.prepare(
      `INSERT INTO knowledge_results (user_id, score, result, correct_decisions, incorrect_decisions, highest_ai_level, skills_json, areas_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      userId,
      score,
      result,
      correctDecisions,
      incorrectDecisions,
      highestAiLevel,
      JSON.stringify(skills),
      JSON.stringify(areas)
    );

    if (score >= 60) {
      db.prepare(
        `INSERT INTO progress (user_id, item_type, item_id, score)
         VALUES (?, 'lesson', 'final-knowledge-match', ?)
         ON CONFLICT(user_id, item_type, item_id) DO UPDATE SET score = MAX(score, excluded.score)`
      ).run(userId, score);
    }

    res.status(201).json({ user: getUserProfileById(userId) });
  });

  // Academy & Challenges public reads
  app.get('/api/academy', (_req, res) => {
    res.json({ lessons: getLessonsFromDb() });
  });

  app.get('/api/challenges', (_req, res) => {
    res.json({ puzzles: getPuzzlesFromDb() });
  });

  // Multiplayer public room snapshot
  app.get('/api/multiplayer/rooms', (_req, res) => {
    res.json({ rooms: listPublicRooms() });
  });

  // Compulsory Link Preview endpoint
  app.post('/api/link-preview', async (req, res) => {
    const url = typeof req.body?.url === 'string' ? req.body.url : '';
    try {
      const preview = await fetchLinkPreview(url);
      res.json({ preview });
    } catch (err) {
      if (err instanceof LinkPreviewError) {
        const status = err.code === 'INVALID_URL' || err.code === 'BLOCKED_HOST' ? 400 : 502;
        res.status(status).json({ error: err.message, code: err.code });
        return;
      }
      res.status(502).json({ error: 'Unable to retrieve link metadata right now.', code: 'UNKNOWN' });
    }
  });

  // Interactive AI Chess Tutor
  app.post('/api/tutor', async (req, res) => {
    const message = typeof req.body?.message === 'string' ? req.body.message.trim().slice(0, 800) : '';
    const fen = typeof req.body?.fen === 'string' ? req.body.fen.trim() : '';
    const pgn = typeof req.body?.pgn === 'string' ? req.body.pgn.trim().slice(0, 4000) : '';
    const turn = req.body?.turn === 'b' ? 'b' : 'w';
    const legalMoves = Array.isArray(req.body?.legalMoves)
      ? req.body.legalMoves.filter((m: unknown) => typeof m === 'string').slice(0, 120)
      : [];
    const level =
      req.body?.level === 'beginner' || req.body?.level === 'intermediate' || req.body?.level === 'advanced'
        ? req.body.level
        : 'beginner';
    const history = Array.isArray(req.body?.history)
      ? req.body.history
          .filter(
            (h: unknown) =>
              typeof h === 'object' &&
              h !== null &&
              ((h as { role?: string }).role === 'user' || (h as { role?: string }).role === 'tutor') &&
              typeof (h as { text?: unknown }).text === 'string'
          )
          .slice(-8)
      : [];

    if (!message || !fen) {
      res.status(400).json({ error: 'Question message and board FEN are required.' });
      return;
    }

    try {
      const reply = await askChessTutor({ message, fen, pgn, turn, legalMoves, level, history });
      res.json({ reply });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'AI Tutor unavailable.';
      res.status(502).json({
        error: msg.includes('GEMINI_API_KEY')
          ? 'Gemini AI Tutor requires GEMINI_API_KEY in Settings > Secrets.'
          : 'The AI Chess Tutor encountered an error analyzing this position. Please try again.',
      });
    }
  });

  // User Reports submission
  app.post('/api/reports', (req: AuthedRequest, res) => {
    const userId = ensurePlayerProfile(req);
    const category = typeof req.body?.category === 'string' ? req.body.category.slice(0, 40) : 'general';
    const subject = typeof req.body?.subject === 'string' ? req.body.subject.trim().slice(0, 120) : '';
    const details = typeof req.body?.details === 'string' ? req.body.details.trim().slice(0, 1000) : '';
    if (!subject || !details) {
      res.status(400).json({ error: 'Please include both a subject and details.' });
      return;
    }

    const profile = getUserProfileById(userId);
    const reporterName = profile?.username || 'ChessMaster Player';

    db.prepare(
      'INSERT INTO reports (user_id, reporter_name, category, subject, details, status) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(userId, reporterName, category, subject, details, 'open');

    res.status(201).json({ ok: true });
  });

  // Admin Passcode / Claim Status & Login
  app.get('/api/admin/status', (req: AuthedRequest, res) => {
    const envPassSet = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim());
    const row = db.prepare('SELECT passcode_hash FROM admin_config WHERE id = 1').get() as {
      passcode_hash: string | null;
    };
    const claimed = Boolean(row?.passcode_hash);
    res.json({
      authorized: req.userRole === 'admin' || Boolean(req.adminPassVerified),
      needsFirstRunClaim: !envPassSet && !claimed,
      envConfigured: envPassSet,
    });
  });

  app.post('/api/admin/claim', (req, res) => {
    if (process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim()) {
      res.status(403).json({ error: 'Admin passcode is managed via server environment.' });
      return;
    }
    const existing = db.prepare('SELECT passcode_hash FROM admin_config WHERE id = 1').get() as {
      passcode_hash: string | null;
    };
    if (existing?.passcode_hash) {
      res.status(409).json({ error: 'Admin access has already been claimed. Enter your admin passcode.' });
      return;
    }
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode : '';
    if (passcode.length < 8) {
      res.status(400).json({ error: 'Admin passcode must be at least 8 characters.' });
      return;
    }
    const hash = hashPassword(passcode);
    db.prepare('UPDATE admin_config SET passcode_hash = ? WHERE id = 1').run(hash);
    const adminToken = crypto.randomBytes(32).toString('hex');
    adminSessionTokens.add(hashToken(adminToken));
    res.json({ ok: true, adminToken });
  });

  app.post('/api/admin/verify-passcode', (req, res) => {
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode : '';
    const envPass = process.env.ADMIN_PASSCODE?.trim();
    if (envPass) {
      const a = Buffer.from(passcode);
      const b = Buffer.from(envPass);
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        res.status(401).json({ error: 'Incorrect administrator passcode.' });
        return;
      }
      const adminToken = crypto.randomBytes(32).toString('hex');
      adminSessionTokens.add(hashToken(adminToken));
      res.json({ ok: true, adminToken });
      return;
    }

    const row = db.prepare('SELECT passcode_hash FROM admin_config WHERE id = 1').get() as {
      passcode_hash: string | null;
    };
    if (!row?.passcode_hash || !verifyPassword(passcode, row.passcode_hash)) {
      res.status(401).json({ error: 'Incorrect administrator passcode.' });
      return;
    }
    const adminToken = crypto.randomBytes(32).toString('hex');
    adminSessionTokens.add(hashToken(adminToken));
    res.json({ ok: true, adminToken });
  });

  // Protected Admin Routes
  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    const users = db
      .prepare(
        'SELECT id, email, username, role, verified, rating, games_played, games_won, games_lost, games_drawn, created_at FROM users ORDER BY id DESC'
      )
      .all();
    res.json({
      users,
      lessons: getLessonsFromDb(),
      puzzles: getPuzzlesFromDb(),
      reports: getAllReports(),
      settings: getPlatformSettings(),
      matchesCount: (db.prepare('SELECT COUNT(*) as c FROM matches').get() as { c: number }).c,
    });
  });

  app.patch('/api/admin/users/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid user ID.' });
      return;
    }
    const role = req.body?.role === 'admin' ? 'admin' : req.body?.role === 'player' ? 'player' : undefined;
    const verified = typeof req.body?.verified === 'boolean' ? (req.body.verified ? 1 : 0) : undefined;
    const rating =
      typeof req.body?.rating === 'number' ? Math.max(400, Math.min(3000, Math.round(req.body.rating))) : undefined;

    if (role !== undefined) db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, id);
    if (verified !== undefined) db.prepare('UPDATE users SET verified = ? WHERE id = ?').run(verified, id);
    if (rating !== undefined) db.prepare('UPDATE users SET rating = ? WHERE id = ?').run(rating, id);

    res.json({ ok: true });
  });

  app.post('/api/admin/lessons', requireAdmin, (req, res) => {
    const id =
      typeof req.body?.id === 'string' && req.body.id.trim()
        ? req.body.id.trim().toLowerCase().replace(/[^a-z0-9-]/g, '-')
        : `lesson-${Date.now()}`;
    const category = ['A', 'B', 'C', 'D', 'E', 'F', 'G'].includes(req.body?.category) ? req.body.category : 'F';
    const categoryLabel = typeof req.body?.categoryLabel === 'string' ? req.body.categoryLabel : 'Custom Lesson';
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const summary = typeof req.body?.summary === 'string' ? req.body.summary.trim() : '';
    const explanation = typeof req.body?.explanation === 'string' ? req.body.explanation.trim() : '';
    const fen =
      typeof req.body?.fen === 'string' && req.body.fen.trim()
        ? req.body.fen.trim()
        : 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    const demoMoves = Array.isArray(req.body?.demoMoves) ? req.body.demoMoves : [];

    if (!title || !explanation) {
      res.status(400).json({ error: 'Lesson title and explanation are required.' });
      return;
    }

    db.prepare(
      `INSERT INTO lessons (id, category, category_label, title, summary, explanation, fen, highlight_squares, demo_moves, order_index)
       VALUES (?, ?, ?, ?, ?, ?, ?, '[]', ?, 99)
       ON CONFLICT(id) DO UPDATE SET category = excluded.category, category_label = excluded.category_label, title = excluded.title, summary = excluded.summary, explanation = excluded.explanation, fen = excluded.fen, demo_moves = excluded.demo_moves`
    ).run(id, category, categoryLabel, title, summary, explanation, fen, JSON.stringify(demoMoves));

    res.json({ ok: true, lessons: getLessonsFromDb() });
  });

  app.delete('/api/admin/lessons/:id', requireAdmin, (req, res) => {
    db.prepare('DELETE FROM lessons WHERE id = ?').run(req.params.id);
    res.json({ ok: true, lessons: getLessonsFromDb() });
  });

  app.post('/api/admin/puzzles', requireAdmin, (req, res) => {
    const id =
      typeof req.body?.id === 'string' && req.body.id.trim()
        ? req.body.id.trim().toLowerCase().replace(/[^a-z0-9-]/g, '-')
        : `puzzle-${Date.now()}`;
    const kind = ['daily', 'checkmate', 'tactical', 'special', 'quiz'].includes(req.body?.kind)
      ? req.body.kind
      : 'tactical';
    const difficulty = ['beginner', 'intermediate', 'advanced'].includes(req.body?.difficulty)
      ? req.body.difficulty
      : 'intermediate';
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
    const fen =
      typeof req.body?.fen === 'string' && req.body.fen.trim()
        ? req.body.fen.trim()
        : 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    const solutionMoves = Array.isArray(req.body?.solutionMoves) ? req.body.solutionMoves : [];
    const hint = typeof req.body?.hint === 'string' ? req.body.hint.trim() : '';
    const explanation = typeof req.body?.explanation === 'string' ? req.body.explanation.trim() : '';

    if (!title || !prompt) {
      res.status(400).json({ error: 'Challenge title and prompt are required.' });
      return;
    }

    db.prepare(
      `INSERT INTO puzzles (id, kind, difficulty, title, prompt, fen, solution_moves, hint, explanation)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET kind = excluded.kind, difficulty = excluded.difficulty, title = excluded.title, prompt = excluded.prompt, fen = excluded.fen, solution_moves = excluded.solution_moves, hint = excluded.hint, explanation = excluded.explanation`
    ).run(id, kind, difficulty, title, prompt, fen, JSON.stringify(solutionMoves), hint, explanation);

    res.json({ ok: true, puzzles: getPuzzlesFromDb() });
  });

  app.delete('/api/admin/puzzles/:id', requireAdmin, (req, res) => {
    db.prepare('DELETE FROM puzzles WHERE id = ?').run(req.params.id);
    res.json({ ok: true, puzzles: getPuzzlesFromDb() });
  });

  app.patch('/api/admin/reports/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const status =
      req.body?.status === 'reviewing' || req.body?.status === 'resolved' || req.body?.status === 'open'
        ? req.body.status
        : 'resolved';
    db.prepare('UPDATE reports SET status = ? WHERE id = ?').run(status, id);
    res.json({ ok: true, reports: getAllReports() });
  });

  app.put('/api/admin/settings', requireAdmin, (req, res) => {
    const upsert = db.prepare(
      'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
    );
    if (typeof req.body?.siteTagline === 'string') upsert.run('siteTagline', req.body.siteTagline.slice(0, 140));
    if (typeof req.body?.motd === 'string') upsert.run('motd', req.body.motd.slice(0, 240));
    if (typeof req.body?.registrationOpen === 'boolean') {
      upsert.run('registrationOpen', String(req.body.registrationOpen));
    }
    if (['beginner', 'easy', 'intermediate', 'advanced', 'expert'].includes(req.body?.defaultAiLevel)) {
      upsert.run('defaultAiLevel', req.body.defaultAiLevel);
    }
    res.json({ ok: true, settings: getPlatformSettings() });
  });

  const server = http.createServer(app);
  attachMultiplayerServer(server);

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`CHESSMASTER server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
