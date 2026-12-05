import { Chess } from 'chess.js';
import type { Server as HttpServer } from 'http';
import crypto from 'crypto';
import { WebSocket, WebSocketServer } from 'ws';
import type {
  MultiplayerRoomState,
  MultiplayerRoomSummary,
  RoomChatMessage,
} from '../src/types/chess';
import { recordCompletedMatch } from './db';

interface SeatPlayer {
  id: string;
  userId: number | null;
  name: string;
  rating: number;
  connected: boolean;
}

interface InternalRoom {
  code: string;
  name: string;
  timeControlMinutes: number;
  chess: Chess;
  status: 'waiting' | 'active' | 'finished';
  whitePlayer: SeatPlayer | null;
  blackPlayer: SeatPlayer | null;
  spectators: Set<string>;
  result: string | null;
  winner: 'white' | 'black' | 'draw' | null;
  drawOfferFrom: 'w' | 'b' | null;
  lastMove: { from: string; to: string; san: string } | null;
  chat: RoomChatMessage[];
  createdAt: string;
  savedMatch: boolean;
}

interface ClientMeta {
  clientId: string;
  userId: number | null;
  name: string;
  rating: number;
  roomCode: string | null;
  ws: WebSocket;
}

const rooms = new Map<string, InternalRoom>();
const clients = new Map<string, ClientMeta>();

function makeRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[crypto.randomInt(0, chars.length)];
  }
  return rooms.has(code) ? makeRoomCode() : code;
}

function serializeRoom(room: InternalRoom): MultiplayerRoomState {
  return {
    code: room.code,
    name: room.name,
    fen: room.chess.fen(),
    pgn: room.chess.pgn(),
    turn: room.chess.turn(),
    status: room.status,
    timeControlMinutes: room.timeControlMinutes,
    whitePlayer: room.whitePlayer ? { ...room.whitePlayer } : null,
    blackPlayer: room.blackPlayer ? { ...room.blackPlayer } : null,
    spectatorsCount: room.spectators.size,
    result: room.result,
    winner: room.winner,
    drawOfferFrom: room.drawOfferFrom,
    lastMove: room.lastMove,
    chat: room.chat.slice(-50),
  };
}

export function listPublicRooms(): MultiplayerRoomSummary[] {
  const list: MultiplayerRoomSummary[] = [];
  for (const room of rooms.values()) {
    const playersCount = (room.whitePlayer ? 1 : 0) + (room.blackPlayer ? 1 : 0);
    const host = room.whitePlayer || room.blackPlayer;
    if (!host && room.status === 'finished') continue;
    list.push({
      code: room.code,
      name: room.name,
      hostName: host?.name ?? 'Open Table',
      hostRating: host?.rating ?? 1200,
      timeControlMinutes: room.timeControlMinutes,
      status: room.status,
      playersCount,
      createdAt: room.createdAt,
    });
  }
  return list.sort((a, b) => (a.status === 'waiting' ? -1 : 1) - (b.status === 'waiting' ? -1 : 1));
}

function broadcastRoom(room: InternalRoom) {
  const payload = JSON.stringify({ type: 'room:state', room: serializeRoom(room) });
  for (const c of clients.values()) {
    if (c.roomCode === room.code && c.ws.readyState === WebSocket.OPEN) {
      c.ws.send(payload);
    }
  }
}

function broadcastLobby() {
  const payload = JSON.stringify({ type: 'lobby:rooms', rooms: listPublicRooms() });
  for (const c of clients.values()) {
    if (c.ws.readyState === WebSocket.OPEN) {
      c.ws.send(payload);
    }
  }
}

function persistMatchIfFinished(room: InternalRoom) {
  if (room.status !== 'finished' || room.savedMatch || !room.winner || !room.result) return;
  room.savedMatch = true;
  recordCompletedMatch({
    whiteUserId: room.whitePlayer?.userId ?? null,
    blackUserId: room.blackPlayer?.userId ?? null,
    whiteName: room.whitePlayer?.name ?? 'White',
    blackName: room.blackPlayer?.name ?? 'Black',
    mode: 'multiplayer',
    result: room.result,
    winner: room.winner,
    pgn: room.chess.pgn(),
    movesCount: room.chess.history().length,
  });
}

function evaluateGameOver(room: InternalRoom): boolean {
  if (room.chess.isCheckmate()) {
    const loser = room.chess.turn();
    room.winner = loser === 'w' ? 'black' : 'white';
    room.result = room.winner === 'white' ? 'White wins by checkmate' : 'Black wins by checkmate';
    room.status = 'finished';
    persistMatchIfFinished(room);
    return true;
  } else if (room.chess.isStalemate()) {
    room.winner = 'draw';
    room.result = 'Draw by stalemate';
    room.status = 'finished';
    persistMatchIfFinished(room);
    return true;
  } else if (room.chess.isThreefoldRepetition()) {
    room.winner = 'draw';
    room.result = 'Draw by threefold repetition';
    room.status = 'finished';
    persistMatchIfFinished(room);
    return true;
  } else if (room.chess.isInsufficientMaterial()) {
    room.winner = 'draw';
    room.result = 'Draw by insufficient material';
    room.status = 'finished';
    persistMatchIfFinished(room);
    return true;
  } else if (room.chess.isDraw()) {
    room.winner = 'draw';
    room.result = 'Draw by 50-move rule';
    room.status = 'finished';
    persistMatchIfFinished(room);
    return true;
  }
  return false;
}

export function attachMultiplayerServer(httpServer: HttpServer) {
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  wss.on('connection', (ws) => {
    const clientId = crypto.randomUUID();
    const meta: ClientMeta = {
      clientId,
      userId: null,
      name: `Guest-${clientId.slice(0, 4).toUpperCase()}`,
      rating: 1200,
      roomCode: null,
      ws,
    };
    clients.set(clientId, meta);

    ws.send(JSON.stringify({ type: 'connected', clientId, rooms: listPublicRooms() }));

    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        return;
      }

      const type = String(msg.type || '');

      if (type === 'identity') {
        meta.userId = typeof msg.userId === 'number' ? msg.userId : null;
        meta.name = typeof msg.name === 'string' && msg.name.trim() ? msg.name.trim().slice(0, 32) : meta.name;
        meta.rating = typeof msg.rating === 'number' ? msg.rating : 1200;
        if (meta.roomCode && rooms.has(meta.roomCode)) {
          const room = rooms.get(meta.roomCode)!;
          if (room.whitePlayer?.id === clientId) {
            room.whitePlayer.name = meta.name;
            room.whitePlayer.rating = meta.rating;
            room.whitePlayer.userId = meta.userId;
          } else if (room.blackPlayer?.id === clientId) {
            room.blackPlayer.name = meta.name;
            room.blackPlayer.rating = meta.rating;
            room.blackPlayer.userId = meta.userId;
          }
          broadcastRoom(room);
        }
        return;
      }

      if (type === 'room:create') {
        const roomName =
          typeof msg.name === 'string' && msg.name.trim()
            ? msg.name.trim().slice(0, 48)
            : `${meta.name}'s Royal Table`;
        const timeControlMinutes = Math.min(60, Math.max(1, Number(msg.timeControlMinutes) || 10));
        const pref = msg.color === 'black' ? 'black' : msg.color === 'random' ? (Math.random() < 0.5 ? 'white' : 'black') : 'white';

        const code = makeRoomCode();
        const seat: SeatPlayer = {
          id: clientId,
          userId: meta.userId,
          name: meta.name,
          rating: meta.rating,
          connected: true,
        };

        const room: InternalRoom = {
          code,
          name: roomName,
          timeControlMinutes,
          chess: new Chess(),
          status: 'waiting',
          whitePlayer: pref === 'white' ? seat : null,
          blackPlayer: pref === 'black' ? seat : null,
          spectators: new Set(),
          result: null,
          winner: null,
          drawOfferFrom: null,
          lastMove: null,
          chat: [
            {
              id: crypto.randomUUID(),
              sender: 'ChessMaster Arbiter',
              text: `Room ${code} created. Share the room code or invite link with your opponent.`,
              timestamp: new Date().toISOString(),
            },
          ],
          createdAt: new Date().toISOString(),
          savedMatch: false,
        };

        rooms.set(code, room);
        meta.roomCode = code;
        ws.send(JSON.stringify({ type: 'room:joined', room: serializeRoom(room), seat: pref }));
        broadcastLobby();
        return;
      }

      if (type === 'room:join') {
        const code = String(msg.code || '').trim().toUpperCase();
        const room = rooms.get(code);
        if (!room) {
          ws.send(JSON.stringify({ type: 'room:error', message: `Room "${code}" was not found.` }));
          return;
        }

        // Leave previous room if any
        if (meta.roomCode && meta.roomCode !== code) {
          const prev = rooms.get(meta.roomCode);
          if (prev) prev.spectators.delete(clientId);
        }

        meta.roomCode = code;
        let assignedSeat: 'white' | 'black' | 'spectator' = 'spectator';

        if (room.whitePlayer?.id === clientId || (meta.userId && room.whitePlayer?.userId === meta.userId)) {
          room.whitePlayer.id = clientId;
          room.whitePlayer.connected = true;
          assignedSeat = 'white';
        } else if (room.blackPlayer?.id === clientId || (meta.userId && room.blackPlayer?.userId === meta.userId)) {
          room.blackPlayer.id = clientId;
          room.blackPlayer.connected = true;
          assignedSeat = 'black';
        } else if (!room.whitePlayer) {
          room.whitePlayer = {
            id: clientId,
            userId: meta.userId,
            name: meta.name,
            rating: meta.rating,
            connected: true,
          };
          assignedSeat = 'white';
        } else if (!room.blackPlayer) {
          room.blackPlayer = {
            id: clientId,
            userId: meta.userId,
            name: meta.name,
            rating: meta.rating,
            connected: true,
          };
          assignedSeat = 'black';
        } else {
          room.spectators.add(clientId);
          assignedSeat = 'spectator';
        }

        if (room.whitePlayer && room.blackPlayer && room.status === 'waiting') {
          room.status = 'active';
          room.chat.push({
            id: crypto.randomUUID(),
            sender: 'ChessMaster Arbiter',
            text: `${room.whitePlayer.name} (White) vs ${room.blackPlayer.name} (Black) — match started.`,
            timestamp: new Date().toISOString(),
          });
        }

        ws.send(JSON.stringify({ type: 'room:joined', room: serializeRoom(room), seat: assignedSeat }));
        broadcastRoom(room);
        broadcastLobby();
        return;
      }

      if (type === 'room:leave') {
        if (meta.roomCode && rooms.has(meta.roomCode)) {
          const room = rooms.get(meta.roomCode)!;
          room.spectators.delete(clientId);
          if (room.whitePlayer?.id === clientId) room.whitePlayer.connected = false;
          if (room.blackPlayer?.id === clientId) room.blackPlayer.connected = false;
          broadcastRoom(room);
        }
        meta.roomCode = null;
        return;
      }

      if (type === 'game:move') {
        if (!meta.roomCode || !rooms.has(meta.roomCode)) return;
        const room = rooms.get(meta.roomCode)!;
        if (room.status !== 'active') return;

        const turn = room.chess.turn();
        const isWhiteSeat = room.whitePlayer?.id === clientId;
        const isBlackSeat = room.blackPlayer?.id === clientId;
        if ((turn === 'w' && !isWhiteSeat) || (turn === 'b' && !isBlackSeat)) {
          ws.send(JSON.stringify({ type: 'room:error', message: 'Wait for your turn to move.' }));
          return;
        }

        const from = String(msg.from || '');
        const to = String(msg.to || '');
        const promotion = typeof msg.promotion === 'string' ? msg.promotion : undefined;

        try {
          const move = room.chess.move({ from, to, promotion: promotion as 'q' | 'r' | 'b' | 'n' | undefined });
          if (!move) {
            ws.send(JSON.stringify({ type: 'room:error', message: 'Illegal move rejected by server.' }));
            return;
          }
          room.lastMove = { from: move.from, to: move.to, san: move.san };
          room.drawOfferFrom = null;
          const finished = evaluateGameOver(room);
          broadcastRoom(room);
          if (finished) broadcastLobby();
        } catch {
          ws.send(JSON.stringify({ type: 'room:error', message: 'Illegal move rejected by server.' }));
        }
        return;
      }

      if (type === 'game:resign') {
        if (!meta.roomCode || !rooms.has(meta.roomCode)) return;
        const room = rooms.get(meta.roomCode)!;
        if (room.status !== 'active') return;
        const isWhite = room.whitePlayer?.id === clientId;
        const isBlack = room.blackPlayer?.id === clientId;
        if (!isWhite && !isBlack) return;
        room.winner = isWhite ? 'black' : 'white';
        room.result = isWhite ? 'Black wins by resignation' : 'White wins by resignation';
        room.status = 'finished';
        persistMatchIfFinished(room);
        broadcastRoom(room);
        broadcastLobby();
        return;
      }

      if (type === 'game:draw_offer') {
        if (!meta.roomCode || !rooms.has(meta.roomCode)) return;
        const room = rooms.get(meta.roomCode)!;
        if (room.status !== 'active') return;
        const isWhite = room.whitePlayer?.id === clientId;
        const isBlack = room.blackPlayer?.id === clientId;
        if (!isWhite && !isBlack) return;
        room.drawOfferFrom = isWhite ? 'w' : 'b';
        broadcastRoom(room);
        return;
      }

      if (type === 'game:draw_respond') {
        if (!meta.roomCode || !rooms.has(meta.roomCode)) return;
        const room = rooms.get(meta.roomCode)!;
        if (room.status !== 'active' || !room.drawOfferFrom) return;
        const accept = Boolean(msg.accept);
        const isWhite = room.whitePlayer?.id === clientId;
        const isBlack = room.blackPlayer?.id === clientId;
        if ((room.drawOfferFrom === 'w' && isBlack) || (room.drawOfferFrom === 'b' && isWhite)) {
          if (accept) {
            room.winner = 'draw';
            room.result = 'Draw by mutual agreement';
            room.status = 'finished';
            room.drawOfferFrom = null;
            persistMatchIfFinished(room);
            broadcastLobby();
          } else {
            room.drawOfferFrom = null;
          }
          broadcastRoom(room);
        }
        return;
      }

      if (type === 'game:rematch') {
        if (!meta.roomCode || !rooms.has(meta.roomCode)) return;
        const room = rooms.get(meta.roomCode)!;
        if (room.status !== 'finished') return;
        const isPlayer = room.whitePlayer?.id === clientId || room.blackPlayer?.id === clientId;
        if (!isPlayer) return;
        const prevWhite = room.whitePlayer;
        const prevBlack = room.blackPlayer;
        room.whitePlayer = prevBlack;
        room.blackPlayer = prevWhite;
        room.chess = new Chess();
        room.status = room.whitePlayer && room.blackPlayer ? 'active' : 'waiting';
        room.result = null;
        room.winner = null;
        room.drawOfferFrom = null;
        room.lastMove = null;
        room.savedMatch = false;
        room.chat.push({
          id: crypto.randomUUID(),
          sender: 'ChessMaster Arbiter',
          text: 'Rematch started with swapped colors.',
          timestamp: new Date().toISOString(),
        });
        broadcastRoom(room);
        broadcastLobby();
        return;
      }

      if (type === 'room:chat') {
        if (!meta.roomCode || !rooms.has(meta.roomCode)) return;
        const room = rooms.get(meta.roomCode)!;
        const text = typeof msg.text === 'string' ? msg.text.trim().slice(0, 240) : '';
        if (!text) return;
        room.chat.push({
          id: crypto.randomUUID(),
          sender: meta.name,
          text,
          timestamp: new Date().toISOString(),
        });
        broadcastRoom(room);
      }
    });

    ws.on('close', () => {
      if (meta.roomCode && rooms.has(meta.roomCode)) {
        const room = rooms.get(meta.roomCode)!;
        room.spectators.delete(clientId);
        if (room.whitePlayer?.id === clientId) room.whitePlayer.connected = false;
        if (room.blackPlayer?.id === clientId) room.blackPlayer.connected = false;
        broadcastRoom(room);
      }
      clients.delete(clientId);
    });
  });
}
