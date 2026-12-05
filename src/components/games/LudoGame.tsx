import { Bot, Dices, RotateCcw, Trophy, Users } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { playButtonClickSound, playMoveSound } from '../../utils/sound';

// 52-cell clockwise main loop mapped on a 15x15 grid (0..14, 0..14)
const MAIN_LOOP: Array<[number, number]> = [
  [6, 1], [6, 2], [6, 3], [6, 4], [6, 5],
  [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6],
  [0, 7], [0, 8],
  [1, 8], [2, 8], [3, 8], [4, 8], [5, 8],
  [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14],
  [7, 14], [8, 14],
  [8, 13], [8, 12], [8, 11], [8, 10], [8, 9],
  [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8],
  [14, 7], [14, 6],
  [13, 6], [12, 6], [11, 6], [10, 6], [9, 6],
  [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0],
  [7, 0], [6, 0],
];

const HOME_COLUMNS: Array<Array<[number, number]>> = [
  // Red (left -> center)
  [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]],
  // Green (top -> center)
  [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]],
  // Yellow (right -> center)
  [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]],
  // Blue (bottom -> center)
  [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]],
];

const START_OFFSET = [0, 13, 26, 39];
const SAFE_GLOBAL_INDICES = new Set([0, 8, 13, 21, 26, 34, 39, 47]);

const COLOR_META = [
  { name: 'Red', bg: 'bg-rose-500', ring: 'border-rose-200', cell: 'bg-rose-500/25', text: 'text-rose-300' },
  { name: 'Green', bg: 'bg-emerald-500', ring: 'border-emerald-200', cell: 'bg-emerald-500/25', text: 'text-emerald-300' },
  { name: 'Yellow', bg: 'bg-amber-400', ring: 'border-amber-100', cell: 'bg-amber-400/25', text: 'text-amber-300' },
  { name: 'Blue', bg: 'bg-sky-500', ring: 'border-sky-200', cell: 'bg-sky-500/25', text: 'text-sky-300' },
];

// Token progress: -1 = in yard, 0..50 = main track relative to player start, 51..55 = home col, 56 = finished
function getTokenCoord(playerIdx: number, progress: number, tokenIdx: number): [number, number] {
  if (progress < 0) {
    const bases: Array<Array<[number, number]>> = [
      [[2, 2], [2, 3], [3, 2], [3, 3]],
      [[2, 11], [2, 12], [3, 11], [3, 12]],
      [[11, 11], [11, 12], [12, 11], [12, 12]],
      [[11, 2], [11, 3], [12, 2], [12, 3]],
    ];
    return bases[playerIdx][tokenIdx];
  }
  if (progress <= 50) {
    const globalIdx = (START_OFFSET[playerIdx] + progress) % 52;
    return MAIN_LOOP[globalIdx];
  }
  if (progress <= 55) {
    return HOME_COLUMNS[playerIdx][progress - 51];
  }
  return [7, 7];
}

function canTokenMove(progress: number, roll: number): boolean {
  if (progress === 56) return false;
  if (progress === -1) return roll === 6;
  return progress + roll <= 56;
}

interface LudoGameProps {
  playerName?: string;
  onGameComplete?: (won: boolean) => void;
}

export const LudoGame: React.FC<LudoGameProps> = ({
  playerName = 'You',
  onGameComplete,
}) => {
  const [mode, setMode] = useState<'ai2' | 'ai4' | 'local2' | 'local4'>('ai4');
  const [tokens, setTokens] = useState<number[][]>([
    [-1, -1, -1, -1],
    [-1, -1, -1, -1],
    [-1, -1, -1, -1],
    [-1, -1, -1, -1],
  ]);
  const [turn, setTurn] = useState(0);
  const [dice, setDice] = useState<number | null>(null);
  const [phase, setPhase] = useState<'roll' | 'move'>('roll');
  const [winnerIdx, setWinnerIdx] = useState<number | null>(null);
  const [statusLog, setStatusLog] = useState('Roll the dice! You need a 6 to bring a token out of the yard.');

  const activePlayers = useMemo(() => {
    if (mode === 'ai2' || mode === 'local2') return [0, 2]; // Red vs Yellow opposite corners
    return [0, 1, 2, 3];
  }, [mode]);

  const isBot = (idx: number) => (mode === 'ai2' || mode === 'ai4') && idx !== 0;
  const playerLabel = (idx: number) =>
    idx === 0 ? `${playerName} (${COLOR_META[idx].name})` : isBot(idx) ? `AI ${COLOR_META[idx].name}` : `Player ${idx + 1} (${COLOR_META[idx].name})`;

  const resetGame = (nextMode = mode) => {
    playButtonClickSound();
    setMode(nextMode);
    setTokens([
      [-1, -1, -1, -1],
      [-1, -1, -1, -1],
      [-1, -1, -1, -1],
      [-1, -1, -1, -1],
    ]);
    setTurn(0);
    setDice(null);
    setPhase('roll');
    setWinnerIdx(null);
    setStatusLog('New Ludo match! Roll the dice to start.');
  };

  const advanceTurn = (curTurn: number) => {
    const pos = activePlayers.indexOf(curTurn);
    const next = activePlayers[(pos + 1) % activePlayers.length];
    setTurn(next);
    setPhase('roll');
    setDice(null);
  };

  const applyTokenMove = (actorIdx: number, tokenIdx: number, rollVal: number) => {
    const nextTokens = tokens.map((arr) => [...arr]);
    const oldProg = nextTokens[actorIdx][tokenIdx];
    const newProg = oldProg === -1 ? 0 : oldProg + rollVal;
    nextTokens[actorIdx][tokenIdx] = newProg;

    let capturedSomething = false;
    let note = `${playerLabel(actorIdx)} moved a token`;

    if (newProg === 56) {
      note = `${playerLabel(actorIdx)} reached the Center Crown!`;
      playMoveSound('win');
    } else if (newProg <= 50) {
      const globalIdx = (START_OFFSET[actorIdx] + newProg) % 52;
      if (!SAFE_GLOBAL_INDICES.has(globalIdx)) {
        for (const otherIdx of activePlayers) {
          if (otherIdx === actorIdx) continue;
          nextTokens[otherIdx] = nextTokens[otherIdx].map((oppProg) => {
            if (oppProg >= 0 && oppProg <= 50) {
              const oppGlobal = (START_OFFSET[otherIdx] + oppProg) % 52;
              if (oppGlobal === globalIdx) {
                capturedSomething = true;
                return -1;
              }
            }
            return oppProg;
          });
        }
      }
      if (capturedSomething) {
        note = `${playerLabel(actorIdx)} captured a rival token & earned a bonus roll!`;
        playMoveSound('capture');
      } else {
        playMoveSound('move');
      }
    } else {
      playMoveSound('move');
    }

    setTokens(nextTokens);

    if (nextTokens[actorIdx].every((p) => p === 56)) {
      setWinnerIdx(actorIdx);
      setStatusLog(`${playerLabel(actorIdx)} brought all 4 tokens home and WINS!`);
      playMoveSound('checkmate');
      onGameComplete?.(actorIdx === 0);
      return;
    }

    if (rollVal === 6 || capturedSomething) {
      setStatusLog(`${note} Bonus roll!`);
      setPhase('roll');
      setDice(null);
    } else {
      setStatusLog(note);
      advanceTurn(actorIdx);
    }
  };

  const handleRoll = () => {
    if (phase !== 'roll' || winnerIdx !== null) return;
    playButtonClickSound();
    const roll = Math.floor(Math.random() * 6) + 1;
    setDice(roll);

    const movable = tokens[turn]
      .map((p, idx) => (canTokenMove(p, roll) ? idx : -1))
      .filter((i) => i >= 0);

    if (movable.length === 0) {
      setStatusLog(`${playerLabel(turn)} rolled ${roll} — no legal moves available.`);
      playMoveSound('error');
      window.setTimeout(() => advanceTurn(turn), 650);
    } else if (movable.length === 1 && !isBot(turn)) {
      setPhase('move');
      setStatusLog(`${playerLabel(turn)} rolled ${roll} — moving only legal token...`);
      window.setTimeout(() => applyTokenMove(turn, movable[0], roll), 350);
    } else {
      setPhase('move');
      setStatusLog(`${playerLabel(turn)} rolled ${roll}! Choose a highlighted token.`);
    }
  };

  // Bot automation
  useEffect(() => {
    if (winnerIdx !== null || !isBot(turn)) return;
    if (phase === 'roll') {
      const t = window.setTimeout(handleRoll, 550);
      return () => window.clearTimeout(t);
    }
    if (phase === 'move' && dice !== null) {
      const movable = tokens[turn]
        .map((p, idx) => (canTokenMove(p, dice) ? idx : -1))
        .filter((i) => i >= 0);
      if (movable.length === 0) return;

      const t = window.setTimeout(() => {
        // Prefer finishing -> capturing -> leaving yard -> furthest token
        let chosen = movable[0];
        let bestScore = -999;
        for (const tIdx of movable) {
          const curP = tokens[turn][tIdx];
          const nextP = curP === -1 ? 0 : curP + dice;
          let score = nextP;
          if (nextP === 56) score += 500;
          if (curP === -1 && dice === 6) score += 120;
          if (nextP <= 50) {
            const g = (START_OFFSET[turn] + nextP) % 52;
            if (SAFE_GLOBAL_INDICES.has(g)) score += 60;
            for (const opp of activePlayers) {
              if (opp === turn) continue;
              if (tokens[opp].some((op) => op >= 0 && op <= 50 && (START_OFFSET[opp] + op) % 52 === g && !SAFE_GLOBAL_INDICES.has(g))) {
                score += 250;
              }
            }
          }
          if (score > bestScore) {
            bestScore = score;
            chosen = tIdx;
          }
        }
        applyTokenMove(turn, chosen, dice);
      }, 450);
      return () => window.clearTimeout(t);
    }
  }, [turn, phase, dice, winnerIdx]);

  // Build map of cell coordinates -> tokens
  const cellTokens = useMemo(() => {
    const map = new Map<string, Array<{ playerIdx: number; tokenIdx: number; selectable: boolean }>>();
    for (const pIdx of activePlayers) {
      tokens[pIdx].forEach((prog, tIdx) => {
        const [r, c] = getTokenCoord(pIdx, prog, tIdx);
        const key = `${r}-${c}`;
        const list = map.get(key) || [];
        const selectable =
          phase === 'move' &&
          pIdx === turn &&
          !isBot(turn) &&
          dice !== null &&
          canTokenMove(prog, dice);
        list.push({ playerIdx: pIdx, tokenIdx: tIdx, selectable });
        map.set(key, list);
      });
    }
    return map;
  }, [tokens, activePlayers, phase, turn, dice]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-7 glass-panel rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'ai4', label: '4P vs AI', icon: <Bot className="w-3.5 h-3.5" /> },
              { id: 'ai2', label: '1v1 vs AI', icon: <Bot className="w-3.5 h-3.5" /> },
              { id: 'local2', label: '2P Local', icon: <Users className="w-3.5 h-3.5" /> },
              { id: 'local4', label: '4P Local', icon: <Users className="w-3.5 h-3.5" /> },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => resetGame(m.id as typeof mode)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1 ${
                  mode === m.id ? 'gold-glow-btn' : 'bg-[#090717] border border-purple-300/20 text-slate-300'
                }`}
              >
                {m.icon}
                {m.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => resetGame(mode)}
            className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-purple-300/20 text-xs font-semibold text-slate-200 inline-flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5 text-amber-300" />
            Restart
          </button>
        </div>

        {/* 15x15 Ludo Board */}
        <div className="w-full max-w-[490px] mx-auto aspect-square rounded-2xl overflow-hidden border-2 border-amber-300/35 grid grid-cols-15 grid-rows-15 bg-[#0e0b22]" style={{ gridTemplateColumns: 'repeat(15, minmax(0, 1fr))', gridTemplateRows: 'repeat(15, minmax(0, 1fr))' }}>
          {Array.from({ length: 225 }, (_, idx) => {
            const r = Math.floor(idx / 15);
            const c = idx % 15;
            const inRedYard = r < 6 && c < 6;
            const inGreenYard = r < 6 && c > 8;
            const inYellowYard = r > 8 && c > 8;
            const inBlueYard = r > 8 && c < 6;
            const isCenter = r >= 6 && r <= 8 && c >= 6 && c <= 8;

            let bgClass = 'bg-[#171235] border border-purple-300/15';
            let star = false;

            if (inRedYard) bgClass = 'bg-rose-950/80 border border-rose-400/20';
            else if (inGreenYard) bgClass = 'bg-emerald-950/80 border border-emerald-400/20';
            else if (inYellowYard) bgClass = 'bg-amber-950/75 border border-amber-400/20';
            else if (inBlueYard) bgClass = 'bg-sky-950/80 border border-sky-400/20';
            else if (isCenter) bgClass = 'bg-gradient-to-br from-amber-400/35 via-purple-600/35 to-rose-500/35 border border-amber-300/40';
            else if (r === 7 && c >= 1 && c <= 5) bgClass = 'bg-rose-500/35 border border-rose-300/25';
            else if (c === 7 && r >= 1 && r <= 5) bgClass = 'bg-emerald-500/35 border border-emerald-300/25';
            else if (r === 7 && c >= 9 && c <= 13) bgClass = 'bg-amber-400/35 border border-amber-300/25';
            else if (c === 7 && r >= 9 && r <= 13) bgClass = 'bg-sky-500/35 border border-sky-300/25';

            const loopIdx = MAIN_LOOP.findIndex(([lr, lc]) => lr === r && lc === c);
            if (loopIdx >= 0 && SAFE_GLOBAL_INDICES.has(loopIdx)) {
              star = true;
              if (loopIdx === 0) bgClass = 'bg-rose-500/50 border border-rose-200/40';
              if (loopIdx === 13) bgClass = 'bg-emerald-500/50 border border-emerald-200/40';
              if (loopIdx === 26) bgClass = 'bg-amber-400/50 border border-amber-200/40';
              if (loopIdx === 39) bgClass = 'bg-sky-500/50 border border-sky-200/40';
            }

            const here = cellTokens.get(`${r}-${c}`) || [];

            return (
              <div
                key={`${r}-${c}`}
                className={`relative flex items-center justify-center ${bgClass}`}
              >
                {star && here.length === 0 && (
                  <span className="text-[10px] text-amber-200/80 select-none">★</span>
                )}
                {here.length > 0 && (
                  <div className="flex flex-wrap items-center justify-center gap-0.5 z-10">
                    {here.map((item) => (
                      <button
                        key={`${item.playerIdx}-${item.tokenIdx}`}
                        type="button"
                        disabled={!item.selectable}
                        onClick={() => {
                          if (item.selectable && dice !== null) {
                            applyTokenMove(item.playerIdx, item.tokenIdx, dice);
                          }
                        }}
                        aria-label={`${COLOR_META[item.playerIdx].name} token ${item.tokenIdx + 1}`}
                        className={`w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full border-2 shadow transition-transform ${
                          COLOR_META[item.playerIdx].bg
                        } ${COLOR_META[item.playerIdx].ring} ${
                          item.selectable ? 'ring-2 ring-white scale-125 animate-pulse cursor-pointer' : 'cursor-default'
                        }`}
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="lg:col-span-5 space-y-4">
        <div className="glass-panel rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-amber-300">Royal Ludo Turn</p>
              <h3 className={`font-display text-xl font-bold ${COLOR_META[winnerIdx ?? turn].text}`}>
                {winnerIdx !== null ? `${playerLabel(winnerIdx)} Wins!` : playerLabel(turn)}
              </h3>
            </div>
            {dice !== null && (
              <div className="w-12 h-12 rounded-2xl bg-amber-400/20 border border-amber-300/40 flex items-center justify-center font-mono-tabular text-2xl font-bold text-amber-200">
                {dice}
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={winnerIdx !== null || phase !== 'roll' || isBot(turn)}
            onClick={handleRoll}
            className="w-full py-3.5 rounded-xl gold-glow-btn text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Dices className="w-5 h-5" />
            {winnerIdx !== null
              ? 'Match Finished'
              : phase === 'move' && !isBot(turn)
              ? 'Click a Highlighted Token'
              : isBot(turn)
              ? `${COLOR_META[turn].name} AI Playing...`
              : `Roll Dice (${playerLabel(turn)})`}
          </button>

          <p className="text-xs sm:text-sm text-purple-100 bg-[#090717]/80 border border-purple-300/15 rounded-xl p-3">
            {statusLog}
          </p>

          <div className="space-y-2 pt-1">
            {activePlayers.map((pIdx) => {
              const finishedCount = tokens[pIdx].filter((p) => p === 56).length;
              return (
                <div
                  key={pIdx}
                  className={`rounded-xl px-3.5 py-2.5 border flex items-center justify-between text-xs ${
                    turn === pIdx && winnerIdx === null
                      ? 'bg-amber-400/15 border-amber-300/40'
                      : 'bg-[#090717] border-purple-300/15'
                  }`}
                >
                  <span className={`font-semibold ${COLOR_META[pIdx].text}`}>{playerLabel(pIdx)}</span>
                  <span className="font-mono-tabular text-white inline-flex items-center gap-1">
                    <Trophy className="w-3.5 h-3.5 text-amber-300" />
                    {finishedCount} / 4 Home
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
