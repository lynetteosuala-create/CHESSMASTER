import type { GameId } from '../types/chess';

export interface GameSpotlightMeta {
  id: GameId;
  title: string;
  subtitle: string;
  tagline: string;
  playersBadge: string;
  modesBadge: string;
  accentFrom: string;
  accentTo: string;
}

export const GAMES_HUB_SPOTLIGHT: GameSpotlightMeta[] = [
  {
    id: 'ludo',
    title: 'Ludo Royale',
    subtitle: 'Classic 4-Color Race & Capture',
    tagline:
      'Roll a 6 to enter the track, shelter on Star squares, send rivals home, and guide all 4 tokens safely into the Home Triangle.',
    playersBadge: '2–4 Players',
    modesBadge: 'vs AI · 1v1 AI · 2–4P Local Pass & Play',
    accentFrom: '#f59e0b',
    accentTo: '#ef4444',
  },
  {
    id: 'monopoly',
    title: 'Monopoly Estate',
    subtitle: 'Property Auctions, Color Sets & Rent Empires',
    tagline:
      'Roll around a 24-tile estate loop, collect $200 passing GO, complete full color monopolies, build Houses, and bankrupt AI tycoons.',
    playersBadge: '2–3 Players',
    modesBadge: 'vs AI Tycoons · Local Pass & Play',
    accentFrom: '#10b981',
    accentTo: '#0ea5e9',
  },
  {
    id: 'checkers',
    title: 'Grand Checkers',
    subtitle: 'Diagonal Jumps, Multi-Captures & Kings',
    tagline:
      'Play 8×8 tournament Checkers with mandatory captures, multi-jump chains, forward/backward King crowning, and tactical AI.',
    playersBadge: '2 Players',
    modesBadge: 'vs AI · 2-Player Local',
    accentFrom: '#f43f5e',
    accentTo: '#fbbf24',
  },
  {
    id: 'tictactoe',
    title: 'Tic-Tac-Toe Arena',
    subtitle: 'Classic 3×3 & Extended 4×4 Strategy',
    tagline:
      'Challenge an unbeatable Minimax AI or play 2-Player Local on classic 3×3 and tactical 4×4 grids with live scoreboard tracking.',
    playersBadge: '2 Players',
    modesBadge: 'Expert Minimax AI · Casual AI · 2P Local',
    accentFrom: '#38bdf8',
    accentTo: '#818cf8',
  },
  {
    id: 'snakes-ladders',
    title: 'Snakes & Ladders',
    subtitle: '100-Square Ascent with Animated Board Links',
    tagline:
      'Race across a vivid 10×10 zigzagging board with climbing Ladders, sliding Snakes, bonus rolls on 6, and exact-100 finish.',
    playersBadge: '2–4 Players',
    modesBadge: 'vs AI · 2–4P Local Pass & Play',
    accentFrom: '#a855f7',
    accentTo: '#ec4899',
  },
];
