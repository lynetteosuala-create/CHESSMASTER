import { Bot, Dices, RotateCcw, Users } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { playButtonClickSound, playMoveSound } from '../../utils/sound';

const LADDERS: Record<number, number> = {
  4: 14,
  9: 31,
  21: 42,
  28: 84,
  51: 67,
  71: 91,
  80: 99,
};

const SNAKES: Record<number, number> = {
  17: 7,
  54: 34,
  62: 19,
  64: 60,
  87: 24,
  93: 73,
  95: 75,
  98: 79,
};

function tileToPercent(tile: number): { x: number; y: number } {
  const zero = Math.max(0, Math.min(99, tile - 1));
  const rowFromBottom = Math.floor(zero / 10);
  const colInRow = zero % 10;
  const col = rowFromBottom % 2 === 0 ? colInRow : 9 - colInRow;
  const rowFromTop = 9 - rowFromBottom;
  return {
    x: col * 10 + 5,
    y: rowFromTop * 10 + 5,
  };
}

const PLAYER_COLORS = [
  { name: 'Amber', bg: 'bg-amber-400', border: 'border-amber-100', text: 'text-amber-300' },
  { name: 'Violet', bg: 'bg-purple-400', border: 'border-purple-100', text: 'text-purple-300' },
  { name: 'Emerald', bg: 'bg-emerald-400', border: 'border-emerald-100', text: 'text-emerald-300' },
  { name: 'Sky', bg: 'bg-sky-400', border: 'border-sky-100', text: 'text-sky-300' },
];

interface SnakesLaddersGameProps {
  playerName?: string;
  onGameComplete?: (won: boolean) => void;
}

export const SnakesLaddersGame: React.FC<SnakesLaddersGameProps> = ({
  playerName = 'You',
  onGameComplete,
}) => {
  const [mode, setMode] = useState<'ai' | 'local2' | 'local3' | 'local4'>('ai');
  const [positions, setPositions] = useState<number[]>([1, 1]);
  const [turn, setTurn] = useState(0);
  const [dice, setDice] = useState<number | null>(null);
  const [rolling, setRolling] = useState(false);
  const [winnerIdx, setWinnerIdx] = useState<number | null>(null);
  const [log, setLog] = useState<string[]>(['Roll the dice to begin climbing from square 1 to 100!']);

  const playerCount = mode === 'local4' ? 4 : mode === 'local3' ? 3 : 2;
  const labels = Array.from({ length: playerCount }, (_, idx) =>
    idx === 0 ? playerName : mode === 'ai' ? 'ChessMaster AI' : `Player ${idx + 1}`
  );

  const resetGame = (newMode = mode) => {
    playButtonClickSound();
    const count = newMode === 'local4' ? 4 : newMode === 'local3' ? 3 : 2;
    setPositions(Array(count).fill(1));
    setTurn(0);
    setDice(null);
    setRolling(false);
    setWinnerIdx(null);
    setLog(['New race started! Roll a 6 for an extra turn. Exact 100 wins!']);
  };

  const executeRoll = (actorIdx: number) => {
    if (rolling || winnerIdx !== null) return;
    setRolling(true);
    playButtonClickSound();

    window.setTimeout(() => {
      const roll = Math.floor(Math.random() * 6) + 1;
      setDice(roll);

      setPositions((prev) => {
        const next = [...prev];
        const cur = next[actorIdx];
        const candidate = cur + roll;
        let finalPos = cur;
        let eventNote = `${labels[actorIdx]} rolled ${roll}`;

        if (candidate > 100) {
          eventNote += ` — overshoots 100, stays on ${cur}.`;
          playMoveSound('error');
        } else {
          finalPos = candidate;
          if (LADDERS[finalPos]) {
            const top = LADDERS[finalPos];
            eventNote += ` → climbed Ladder ${finalPos} → ${top}!`;
            finalPos = top;
            playMoveSound('win');
          } else if (SNAKES[finalPos]) {
            const tail = SNAKES[finalPos];
            eventNote += ` → bitten by Snake ${finalPos} → ${tail}!`;
            finalPos = tail;
            playMoveSound('check');
          } else {
            eventNote += ` → moved to ${finalPos}.`;
            playMoveSound('move');
          }
          next[actorIdx] = finalPos;
        }

        if (finalPos === 100) {
          setWinnerIdx(actorIdx);
          playMoveSound('checkmate');
          onGameComplete?.(actorIdx === 0);
          setLog((l) => [`${labels[actorIdx]} reached 100 and WON!`, eventNote, ...l].slice(0, 8));
        } else {
          const bonus = roll === 6;
          if (bonus) eventNote += ' (Bonus Roll!)';
          setLog((l) => [eventNote, ...l].slice(0, 8));
          if (!bonus) setTurn((actorIdx + 1) % next.length);
        }
        return next;
      });

      setRolling(false);
    }, 360);
  };

  // AI auto-roll
  useEffect(() => {
    if (mode !== 'ai' || winnerIdx !== null || turn !== 1 || rolling) return;
    const t = window.setTimeout(() => {
      executeRoll(1);
    }, 650);
    return () => window.clearTimeout(t);
  }, [mode, winnerIdx, turn, rolling]);

  // Render 100 tiles top-left (100) to bottom-left (1)
  const gridTiles: number[] = [];
  for (let rowFromTop = 0; rowFromTop < 10; rowFromTop++) {
    const rowFromBottom = 9 - rowFromTop;
    for (let col = 0; col < 10; col++) {
      const num =
        rowFromBottom % 2 === 0
          ? rowFromBottom * 10 + col + 1
          : rowFromBottom * 10 + (10 - col);
      gridTiles.push(num);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-7 glass-panel rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'ai', label: 'vs AI', icon: <Bot className="w-3.5 h-3.5" /> },
              { id: 'local2', label: '2P Local', icon: <Users className="w-3.5 h-3.5" /> },
              { id: 'local3', label: '3P Local', icon: <Users className="w-3.5 h-3.5" /> },
              { id: 'local4', label: '4P Local', icon: <Users className="w-3.5 h-3.5" /> },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  const nm = m.id as typeof mode;
                  setMode(nm);
                  resetGame(nm);
                }}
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
            onClick={() => resetGame()}
            className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-purple-300/20 text-xs font-semibold text-slate-200 inline-flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5 text-amber-300" />
            Reset
          </button>
        </div>

        {/* 10x10 Board + SVG Snakes & Ladders Overlay */}
        <div className="relative w-full max-w-[490px] mx-auto aspect-square rounded-2xl overflow-hidden border-2 border-amber-300/35 shadow-2xl">
          <div className="grid grid-cols-10 grid-rows-10 w-full h-full">
            {gridTiles.map((num) => {
              const isLadderStart = Boolean(LADDERS[num]);
              const isSnakeHead = Boolean(SNAKES[num]);
              const even = (Math.floor((num - 1) / 10) + num) % 2 === 0;
              const playersHere = positions
                .map((p, idx) => (p === num ? idx : -1))
                .filter((idx) => idx >= 0);

              return (
                <div
                  key={num}
                  className={`relative border border-purple-300/10 flex flex-col items-start justify-between p-0.5 text-[10px] sm:text-xs font-mono-tabular ${
                    num === 100
                      ? 'bg-amber-400/35 text-amber-100 font-bold'
                      : isLadderStart
                      ? 'bg-emerald-500/20 text-emerald-200'
                      : isSnakeHead
                      ? 'bg-rose-500/20 text-rose-200'
                      : even
                      ? 'bg-[#1a1338] text-slate-300'
                      : 'bg-[#110c26] text-slate-400'
                  }`}
                >
                  <span>{num}</span>
                  {playersHere.length > 0 && (
                    <div className="self-center flex flex-wrap gap-0.5 justify-center z-10">
                      {playersHere.map((pIdx) => (
                        <span
                          key={pIdx}
                          className={`w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full border-2 shadow ${PLAYER_COLORS[pIdx].bg} ${PLAYER_COLORS[pIdx].border}`}
                        />
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* SVG Ladders & Snakes */}
          <svg
            viewBox="0 0 100 100"
            className="absolute inset-0 w-full h-full pointer-events-none opacity-75"
          >
            {Object.entries(LADDERS).map(([from, to]) => {
              const a = tileToPercent(Number(from));
              const b = tileToPercent(Number(to));
              return (
                <g key={`l-${from}`}>
                  <line
                    x1={a.x - 1.2}
                    y1={a.y}
                    x2={b.x - 1.2}
                    y2={b.y}
                    stroke="#fbbf24"
                    strokeWidth="0.9"
                    strokeLinecap="round"
                  />
                  <line
                    x1={a.x + 1.2}
                    y1={a.y}
                    x2={b.x + 1.2}
                    y2={b.y}
                    stroke="#fbbf24"
                    strokeWidth="0.9"
                    strokeLinecap="round"
                  />
                </g>
              );
            })}
            {Object.entries(SNAKES).map(([from, to]) => {
              const a = tileToPercent(Number(from));
              const b = tileToPercent(Number(to));
              const mx = (a.x + b.x) / 2 + 6;
              const my = (a.y + b.y) / 2;
              return (
                <g key={`s-${from}`}>
                  <path
                    d={`M ${a.x} ${a.y} Q ${mx} ${my} ${b.x} ${b.y}`}
                    fill="none"
                    stroke="#fb7185"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                  <circle cx={a.x} cy={a.y} r="1.7" fill="#f43f5e" />
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      <div className="lg:col-span-5 space-y-4">
        <div className="glass-panel rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-amber-300">Active Turn</p>
              <h3 className="font-display text-xl font-bold text-white">
                {winnerIdx !== null ? `${labels[winnerIdx]} Wins!` : `${labels[turn]}'s Turn`}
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
            disabled={rolling || winnerIdx !== null || (mode === 'ai' && turn === 1)}
            onClick={() => executeRoll(turn)}
            className="w-full py-3.5 rounded-xl gold-glow-btn text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Dices className="w-5 h-5" />
            {rolling ? 'Rolling...' : winnerIdx !== null ? 'Match Complete' : `Roll Dice (${labels[turn]})`}
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            {positions.map((pos, idx) => (
              <div
                key={idx}
                className={`rounded-xl p-3 border text-xs flex items-center justify-between ${
                  turn === idx && winnerIdx === null
                    ? 'bg-amber-400/15 border-amber-300/40'
                    : 'bg-[#090717] border-purple-300/15'
                }`}
              >
                <span className={`font-semibold ${PLAYER_COLORS[idx].text}`}>{labels[idx]}</span>
                <span className="font-mono-tabular text-white font-bold">Tile {pos}</span>
              </div>
            ))}
          </div>

          <div className="space-y-1.5 pt-2 border-t border-purple-300/15">
            <p className="text-xs font-semibold text-slate-300">Adventure Log</p>
            <div className="space-y-1 max-h-40 overflow-y-auto text-xs text-slate-300">
              {log.map((entry, idx) => (
                <p key={idx} className="bg-[#090717]/75 rounded-lg px-2.5 py-1.5">
                  {entry}
                </p>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
