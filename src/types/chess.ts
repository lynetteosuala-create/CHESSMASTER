import type { PieceSymbol } from 'chess.js';

export type AppTab =
  | 'home'
  | 'play'
  | 'academy'
  | 'practice'
  | 'games'
  | 'challenges'
  | 'multiplayer'
  | 'profile'
  | 'settings'
  | 'admin';

export type GameId = 'ludo' | 'monopoly' | 'checkers' | 'tictactoe' | 'snakes-ladders';
export type AiDifficulty = 'beginner' | 'easy' | 'intermediate' | 'advanced' | 'expert';
export type TutorLevel = 'beginner' | 'intermediate' | 'advanced';
export type BoardTheme = 'royal' | 'midnight' | 'obsidian';

export interface PracticePieceStat {
  attempts: number;
  solved: number;
  streak: number;
  bestStreak: number;
}

export interface KnowledgeChallengeSummary {
  score: number;
  result: string;
  correctDecisions: number;
  incorrectDecisions: number;
  highestAiLevel: AiDifficulty;
  skillsDemonstrated: string[];
  areasToImprove: string[];
  completedAt: string;
}

export interface UserProfile {
  id: number;
  email: string;
  username: string;
  role: 'player' | 'admin';
  verified: boolean;
  rating: number;
  gamesPlayed: number;
  gamesWon: number;
  gamesLost: number;
  gamesDrawn: number;
  bio: string;
  createdAt: string;
  completedLessons: string[];
  solvedPuzzles: string[];
  practiceStats: Record<string, PracticePieceStat>;
  knowledgeChallenge: KnowledgeChallengeSummary | null;
  achievements: AchievementItem[];
}

export interface AchievementItem {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  category: 'play' | 'academy' | 'tactics' | 'community';
}

export interface MatchRecord {
  id: number;
  whiteUserId: number | null;
  blackUserId: number | null;
  whiteName: string;
  blackName: string;
  mode: 'ai' | 'local' | 'multiplayer';
  result: string;
  winner: 'white' | 'black' | 'draw';
  pgn: string;
  movesCount: number;
  createdAt: string;
}

export interface PiecePracticeStep {
  id: string;
  stepNumber: number;
  pieceType?: PieceSymbol;
  title: string;
  prompt: string;
  fen: string;
  expectedMoves: Array<{ from: string; to: string; promotion?: 'q' | 'r' | 'b' | 'n' }>;
  hint: string;
  correctExplanation: string;
  wrongExplanation: string;
  highlightSquares?: string[];
}

export interface AcademyLesson {
  id: string;
  category: 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H';
  categoryLabel: string;
  title: string;
  summary: string;
  explanation: string;
  fen: string;
  highlightSquares?: string[];
  demoMoves?: string[];
  beginnerMistakes?: string[];
  goodExample?: string;
  badExample?: string;
  interactiveGoal?: {
    prompt: string;
    expectedFrom?: string;
    expectedTo?: string;
    expectedSan?: string;
    successMessage: string;
    mode?: 'move' | 'square_click';
    targetSquare?: string;
  };
  orderIndex: number;
}

export interface ChessPuzzle {
  id: string;
  kind: 'daily' | 'checkmate' | 'tactical' | 'special' | 'quiz';
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  title: string;
  prompt: string;
  fen: string;
  solutionMoves: string[];
  hint: string;
  explanation: string;
  options?: string[];
  correctOptionIndex?: number;
}

export interface LinkPreviewData {
  url: string;
  finalUrl: string;
  domain: string;
  title: string;
  description: string;
  image: string | null;
  favicon: string | null;
  siteName: string;
  fetchedAt: string;
}

export interface MultiplayerRoomSummary {
  code: string;
  name: string;
  hostName: string;
  hostRating: number;
  timeControlMinutes: number;
  status: 'waiting' | 'active' | 'finished';
  playersCount: number;
  createdAt: string;
}

export interface RoomChatMessage {
  id: string;
  sender: string;
  text: string;
  timestamp: string;
}

export interface MultiplayerRoomState {
  code: string;
  name: string;
  fen: string;
  pgn: string;
  turn: 'w' | 'b';
  status: 'waiting' | 'active' | 'finished';
  timeControlMinutes: number;
  whitePlayer: { id: string; userId: number | null; name: string; rating: number; connected: boolean } | null;
  blackPlayer: { id: string; userId: number | null; name: string; rating: number; connected: boolean } | null;
  spectatorsCount: number;
  result: string | null;
  winner: 'white' | 'black' | 'draw' | null;
  drawOfferFrom: 'w' | 'b' | null;
  lastMove: { from: string; to: string; san: string } | null;
  chat: RoomChatMessage[];
}

export interface UserReport {
  id: number;
  userId: number | null;
  reporterName: string;
  category: string;
  subject: string;
  details: string;
  status: 'open' | 'reviewing' | 'resolved';
  createdAt: string;
}

export interface PlatformSettings {
  siteTagline: string;
  motd: string;
  registrationOpen: boolean;
  defaultAiLevel: AiDifficulty;
}

export interface TutorResponse {
  explanation: string;
  recommendedMove: string | null;
  highlightSquares: string[];
  demoMoves: string[];
  conceptTag: string;
}

export interface SoundPreferences {
  muted: boolean;
  volume: number; // 0 to 1
  buttonFx: boolean;
  reducedMotion: boolean;
  boardTheme: BoardTheme;
}
