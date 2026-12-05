import { Chess } from 'chess.js';
import {
  Check,
  Copy,
  Flag,
  Handshake,
  Link2,
  LogOut,
  Plus,
  RefreshCw,
  Send,
  Users,
} from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import type {
  MultiplayerRoomState,
  MultiplayerRoomSummary,
  UserProfile,
} from '../types/chess';
import { getSoundPreferences, playMoveSound, subscribeSoundPreferences } from '../utils/sound';
import { ChessBoard3D } from './ChessBoard3D';
import { extractFirstUrl, InlineLinkPreviewCard } from './InlineLinkPreviewCard';

interface MultiplayerViewProps {
  user: UserProfile | null;
  initialRoomCode?: string | null;
  embedded?: boolean;
}

export const MultiplayerView: React.FC<MultiplayerViewProps> = ({
  user,
  initialRoomCode,
  embedded = false,
}) => {
  const wsRef = useRef<WebSocket | null>(null);
  const [prefs, setPrefs] = useState(getSoundPreferences);
  useEffect(() => subscribeSoundPreferences(setPrefs), []);
  const [connected, setConnected] = useState(false);
  const [rooms, setRooms] = useState<MultiplayerRoomSummary[]>([]);
  const [activeRoom, setActiveRoom] = useState<MultiplayerRoomState | null>(null);
  const [seat, setSeat] = useState<'white' | 'black' | 'spectator'>('spectator');
  const [error, setError] = useState<string | null>(null);

  // Create room form
  const [roomName, setRoomName] = useState('');
  const [timeControl, setTimeControl] = useState(10);
  const [colorPref, setColorPref] = useState<'white' | 'black' | 'random'>('white');
  const [joinCode, setJoinCode] = useState(initialRoomCode || '');
  const [chatInput, setChatInput] = useState('');
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [showInviteCard, setShowInviteCard] = useState(false);
  const [illegalReason, setIllegalReason] = useState<string | null>(null);

  const pendingAutoJoinRef = useRef<string | null>(initialRoomCode || null);

  useEffect(() => {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${proto}//${window.location.host}/ws`;
    let closed = false;
    let reconnectTimer: number | null = null;

    const connect = () => {
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        setConnected(true);
        setError(null);
        if (user) {
          ws.send(
            JSON.stringify({
              type: 'identity',
              userId: user.id,
              name: user.username,
              rating: user.rating,
            })
          );
        }
        if (pendingAutoJoinRef.current) {
          ws.send(JSON.stringify({ type: 'room:join', code: pendingAutoJoinRef.current }));
          pendingAutoJoinRef.current = null;
        }
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'connected') {
            setRooms(data.rooms || []);
          } else if (data.type === 'lobby:rooms') {
            setRooms(data.rooms || []);
          } else if (data.type === 'room:joined') {
            setActiveRoom(data.room);
            setSeat(data.seat || 'spectator');
            setError(null);
          } else if (data.type === 'room:state') {
            setActiveRoom((prev) => {
              if (prev && data.room?.lastMove?.san !== prev.lastMove?.san && data.room?.lastMove) {
                playMoveSound('move');
              }
              return data.room;
            });
          } else if (data.type === 'room:error') {
            setError(data.message || 'Multiplayer action failed.');
            playMoveSound('error');
          }
        } catch {
          // Ignore malformed message
        }
      };

      ws.onclose = () => {
        setConnected(false);
        if (!closed) {
          reconnectTimer = window.setTimeout(connect, 2000);
        }
      };
    };

    connect();
    return () => {
      closed = true;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      wsRef.current?.close();
    };
  }, []);

  // Update identity on socket when user logs in/out
  useEffect(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN && user) {
      wsRef.current.send(
        JSON.stringify({
          type: 'identity',
          userId: user.id,
          name: user.username,
          rating: user.rating,
        })
      );
    }
  }, [user]);

  const sendWs = (payload: Record<string, unknown>) => {
    if (wsRef.current?.readyState !== WebSocket.OPEN) {
      setError('Connecting to real-time server... please try again in a moment.');
      return;
    }
    wsRef.current.send(JSON.stringify(payload));
  };

  const handleCreateRoom = (e: React.FormEvent) => {
    e.preventDefault();
    sendWs({
      type: 'room:create',
      name: roomName,
      timeControlMinutes: timeControl,
      color: colorPref,
    });
  };

  const handleJoinRoom = (code: string) => {
    const clean = code.trim().toUpperCase();
    if (!clean) return;
    sendWs({ type: 'room:join', code: clean });
  };

  const inviteUrl = activeRoom
    ? `${window.location.origin}/?room=${activeRoom.code}`
    : '';

  const copyInvite = async () => {
    if (!inviteUrl) return;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopiedInvite(true);
      window.setTimeout(() => setCopiedInvite(false), 2000);
    } catch {
      setCopiedInvite(false);
    }
  };

  const moveList = useMemo(() => {
    if (!activeRoom?.pgn) return [];
    const c = new Chess();
    try {
      c.loadPgn(activeRoom.pgn);
      return c.history();
    } catch {
      return [];
    }
  }, [activeRoom?.pgn]);

  if (!activeRoom) {
    return (
      <div className={embedded ? 'py-2 space-y-6' : 'max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6'}>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-amber-300">
              Live WebSocket Arena · {connected ? 'Real-Time Server Connected' : 'Connecting...'}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
              Multiplayer Chess Rooms
            </h1>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleJoinRoom(joinCode);
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              placeholder="Enter Room Code"
              maxLength={8}
              className="w-40 bg-[#0c091e] border border-purple-300/25 rounded-xl px-3.5 py-2 text-sm font-mono-tabular uppercase text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl purple-glow-btn text-sm font-semibold whitespace-nowrap"
            >
              Join Room
            </button>
          </form>
        </div>

        {error && (
          <div className="rounded-xl px-4 py-3 bg-rose-500/15 border border-rose-400/35 text-sm text-rose-200">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Create Room Form */}
          <form onSubmit={handleCreateRoom} className="lg:col-span-5 glass-panel rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <Plus className="w-5 h-5 text-amber-300" />
              <h2 className="font-display text-xl font-bold text-white">Create Chess Room</h2>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">Room Name</label>
              <input
                type="text"
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
                placeholder="e.g. Friday Rapid Match"
                maxLength={48}
                className="w-full bg-[#090717] border border-purple-300/20 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">Time Control</label>
                <select
                  value={timeControl}
                  onChange={(e) => setTimeControl(Number(e.target.value))}
                  className="w-full bg-[#090717] border border-purple-300/20 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-amber-400"
                >
                  <option value={3}>3 min Blitz</option>
                  <option value={5}>5 min Blitz</option>
                  <option value={10}>10 min Rapid</option>
                  <option value={15}>15 min Rapid</option>
                  <option value={30}>30 min Classical</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">Your Side</label>
                <select
                  value={colorPref}
                  onChange={(e) => setColorPref(e.target.value as 'white' | 'black' | 'random')}
                  className="w-full bg-[#090717] border border-purple-300/20 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-amber-400"
                >
                  <option value="white">Play White</option>
                  <option value="black">Play Black</option>
                  <option value="random">Random Color</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl gold-glow-btn text-sm font-semibold inline-flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Create & Open Room
            </button>
          </form>

          {/* Active Public Lobby */}
          <div className="lg:col-span-7 glass-panel rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <Users className="w-5 h-5 text-amber-300" />
                <h2 className="font-display text-xl font-bold text-white">Open Rooms Lobby</h2>
              </div>
              <span className="text-xs font-mono-tabular text-slate-400">{rooms.length} active</span>
            </div>

            {rooms.length === 0 ? (
              <div className="rounded-xl border border-purple-300/15 bg-[#090717]/70 p-8 text-center space-y-2">
                <p className="text-sm font-medium text-slate-200">
                  No open rooms right now.
                </p>
                <p className="text-xs text-slate-400">
                  Create a room on the left and share the room code or invite link with a friend—or open a second browser tab to test real-time play!
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {rooms.map((r) => (
                  <div
                    key={r.code}
                    className="rounded-xl border border-purple-300/15 bg-[#090717]/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-white text-sm">{r.name}</span>
                        <span className="text-xs font-mono-tabular text-amber-300">#{r.code}</span>
                      </div>
                      <p className="text-xs text-slate-400">
                        Host: {r.hostName} ({r.hostRating}) · {r.timeControlMinutes} min · {r.playersCount}/2 seated · {r.status}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleJoinRoom(r.code)}
                      className="px-4 py-2 rounded-xl gold-glow-btn text-xs font-semibold whitespace-nowrap shrink-0"
                    >
                      {r.playersCount < 2 ? 'Join Match' : 'Spectate'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Active Multiplayer Match View
  const orientation = seat === 'black' ? 'b' : 'w';
  const myTurn =
    activeRoom.status === 'active' &&
    ((seat === 'white' && activeRoom.turn === 'w') || (seat === 'black' && activeRoom.turn === 'b'));
  const incomingDrawOffer =
    activeRoom.drawOfferFrom &&
    ((activeRoom.drawOfferFrom === 'w' && seat === 'black') ||
      (activeRoom.drawOfferFrom === 'b' && seat === 'white'));

  return (
    <div className={embedded ? 'py-2 space-y-5' : 'max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6'}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-amber-300">
            Room #{activeRoom.code} · {activeRoom.timeControlMinutes} min · You are{' '}
            <span className="capitalize">{seat}</span>
          </p>
          <h1 className="font-display text-2xl font-bold text-white">{activeRoom.name}</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={copyInvite}
            className="px-3.5 py-2 rounded-xl purple-glow-btn text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5"
          >
            {copiedInvite ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
            {copiedInvite ? 'Invite Copied' : 'Copy Invite Link'}
          </button>

          <button
            type="button"
            onClick={() => setShowInviteCard((s) => !s)}
            className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-purple-300/20 text-xs sm:text-sm font-medium text-amber-200 inline-flex items-center gap-1.5"
          >
            <Link2 className="w-4 h-4" />
            {showInviteCard ? 'Hide Share Card' : 'Share Match'}
          </button>

          <button
            type="button"
            onClick={() => {
              sendWs({ type: 'room:leave' });
              setActiveRoom(null);
            }}
            className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-rose-500/20 border border-purple-300/20 text-xs sm:text-sm font-medium text-slate-200 inline-flex items-center gap-1.5"
          >
            <LogOut className="w-4 h-4" />
            Leave Room
          </button>
        </div>
      </div>

      {showInviteCard && inviteUrl && (
        <div className="space-y-2">
          <InlineLinkPreviewCard url={inviteUrl} showSocialShare={true} />
        </div>
      )}

      {error && (
        <div className="rounded-xl px-4 py-2.5 bg-rose-500/15 border border-rose-400/35 text-xs text-rose-200">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-3">
          {/* Top Opponent Card */}
          <div className="glass-panel rounded-xl px-4 py-2.5 flex items-center justify-between">
            <div className="text-sm font-semibold text-white">
              {orientation === 'w'
                ? activeRoom.blackPlayer
                  ? `${activeRoom.blackPlayer.name} (${activeRoom.blackPlayer.rating}) · Black${activeRoom.blackPlayer.connected ? '' : ' (Reconnecting...)'}`
                  : 'Waiting for Black opponent...'
                : activeRoom.whitePlayer
                ? `${activeRoom.whitePlayer.name} (${activeRoom.whitePlayer.rating}) · White${activeRoom.whitePlayer.connected ? '' : ' (Reconnecting...)'}`
                : 'Waiting for White opponent...'}
            </div>
            <span className="text-xs text-slate-400">
              {activeRoom.spectatorsCount} watching
            </span>
          </div>

          <ChessBoard3D
            fen={activeRoom.fen}
            orientation={orientation}
            interactive={myTurn}
            allowedColor={seat === 'white' ? 'w' : seat === 'black' ? 'b' : 'both'}
            lastMove={activeRoom.lastMove}
            theme={prefs.boardTheme}
            compact={true}
            onIllegalMoveAttempt={({ reason }) => setIllegalReason(reason)}
            onMove={({ from, to, promotion }) => {
              setIllegalReason(null);
              sendWs({ type: 'game:move', from, to, promotion });
              return true;
            }}
          />

          {illegalReason && (
            <div className="rounded-xl px-3.5 py-2 bg-rose-500/15 border border-rose-400/35 text-xs text-rose-100">
              <strong className="text-rose-200">Illegal Move: </strong>
              {illegalReason}
            </div>
          )}

          {/* Bottom Player Card */}
          <div className="glass-panel rounded-xl px-4 py-2.5 flex items-center justify-between">
            <div className="text-sm font-semibold text-white">
              {orientation === 'w'
                ? activeRoom.whitePlayer
                  ? `${activeRoom.whitePlayer.name} (${activeRoom.whitePlayer.rating}) · White`
                  : 'Open White Seat'
                : activeRoom.blackPlayer
                ? `${activeRoom.blackPlayer.name} (${activeRoom.blackPlayer.rating}) · Black`
                : 'Open Black Seat'}
            </div>
            <span className="text-xs font-medium text-amber-300">
              {activeRoom.status === 'waiting'
                ? 'Waiting for opponent'
                : activeRoom.status === 'finished'
                ? activeRoom.result
                : activeRoom.turn === 'w'
                ? 'White to move'
                : 'Black to move'}
            </span>
          </div>
        </div>

        {/* Right Controls & Chat */}
        <div className="lg:col-span-5 space-y-4">
          {incomingDrawOffer && (
            <div className="glass-panel rounded-2xl p-4 border-amber-400/50 space-y-3">
              <p className="text-sm font-semibold text-amber-200">
                Your opponent offered a Draw.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => sendWs({ type: 'game:draw_respond', accept: true })}
                  className="px-4 py-2 rounded-xl gold-glow-btn text-xs font-semibold"
                >
                  Accept Draw
                </button>
                <button
                  type="button"
                  onClick={() => sendWs({ type: 'game:draw_respond', accept: false })}
                  className="px-4 py-2 rounded-xl bg-white/5 border border-purple-300/20 text-xs font-medium text-slate-200"
                >
                  Decline
                </button>
              </div>
            </div>
          )}

          <div className="glass-panel rounded-2xl p-4 flex flex-wrap gap-2">
            {activeRoom.status === 'active' && seat !== 'spectator' && (
              <>
                <button
                  type="button"
                  onClick={() => sendWs({ type: 'game:draw_offer' })}
                  className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-purple-300/20 text-xs font-medium text-slate-100 inline-flex items-center gap-1.5"
                >
                  <Handshake className="w-4 h-4 text-amber-300" />
                  Offer Draw
                </button>
                <button
                  type="button"
                  onClick={() => sendWs({ type: 'game:resign' })}
                  className="px-3.5 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/30 text-xs font-medium text-rose-100 inline-flex items-center gap-1.5"
                >
                  <Flag className="w-4 h-4" />
                  Resign
                </button>
              </>
            )}

            {activeRoom.status === 'finished' && seat !== 'spectator' && (
              <button
                type="button"
                onClick={() => sendWs({ type: 'game:rematch' })}
                className="px-4 py-2 rounded-xl gold-glow-btn text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <RefreshCw className="w-4 h-4" />
                Play Rematch (Swap Colors)
              </button>
            )}
          </div>

          {/* Moves */}
          <div className="glass-panel rounded-2xl p-4 space-y-2">
            <h2 className="font-display text-base font-bold text-white">Live Match Notation</h2>
            <p className="text-xs font-mono-tabular text-purple-100 leading-relaxed max-h-28 overflow-y-auto">
              {moveList.length === 0
                ? 'Game ready — waiting for White’s first move.'
                : moveList.map((m, idx) => (idx % 2 === 0 ? `${idx / 2 + 1}. ${m} ` : `${m} `)).join('')}
            </p>
          </div>

          {/* Room Chat with Automatic Integrated Link Preview */}
          <div className="glass-panel rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-white">Table Chat</h2>
              <span className="text-[11px] text-slate-400">Paste any URL for instant preview</span>
            </div>
            <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
              {activeRoom.chat.map((c) => {
                const msgUrl = extractFirstUrl(c.text);
                return (
                  <div key={c.id} className="text-xs bg-[#090717] border border-purple-300/10 rounded-xl px-3 py-2 space-y-2">
                    <div>
                      <span className="font-semibold text-amber-300 mr-2">{c.sender}:</span>
                      <span className="text-slate-200 break-words">{c.text}</span>
                    </div>
                    {msgUrl && <InlineLinkPreviewCard url={msgUrl} compact={true} showSocialShare={true} />}
                  </div>
                );
              })}
            </div>

            {extractFirstUrl(chatInput) && (
              <div className="space-y-1">
                <p className="text-[11px] text-amber-300 font-medium">Live Link Preview Detected:</p>
                <InlineLinkPreviewCard url={extractFirstUrl(chatInput)!} compact={true} />
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!chatInput.trim()) return;
                sendWs({ type: 'room:chat', text: chatInput });
                setChatInput('');
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Chat or paste a link (https://...) to preview"
                className="flex-1 bg-[#090717] border border-purple-300/20 rounded-xl px-3 py-2 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
              />
              <button
                type="submit"
                className="px-3.5 py-2 rounded-xl gold-glow-btn text-xs font-semibold inline-flex items-center gap-1"
              >
                <Send className="w-3.5 h-3.5" />
                Send
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
