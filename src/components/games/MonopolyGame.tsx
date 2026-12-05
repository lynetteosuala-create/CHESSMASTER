import { Bot, Building2, Dices, RotateCcw, ShoppingBag, Users } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { playButtonClickSound, playMoveSound } from '../../utils/sound';

interface BoardTile {
  id: number;
  name: string;
  kind: 'go' | 'prop' | 'station' | 'chance' | 'chest' | 'tax' | 'jail' | 'parking' | 'gotojail';
  group?: string;
  colorClass?: string;
  price?: number;
  baseRent?: number;
  houseCost?: number;
}

const TILES: BoardTile[] = [
  { id: 0, name: 'GO (+$200)', kind: 'go' },
  { id: 1, name: 'Maple Ave', kind: 'prop', group: 'brown', colorClass: 'bg-amber-800', price: 60, baseRent: 10, houseCost: 50 },
  { id: 2, name: 'Community Chest', kind: 'chest' },
  { id: 3, name: 'Baltic Blvd', kind: 'prop', group: 'brown', colorClass: 'bg-amber-800', price: 80, baseRent: 14, houseCost: 50 },
  { id: 4, name: 'City Tax (-$100)', kind: 'tax' },
  { id: 5, name: 'King Station', kind: 'station', group: 'rail', colorClass: 'bg-slate-600', price: 200, baseRent: 50 },
  { id: 6, name: 'Jail / Visit', kind: 'jail' },
  { id: 7, name: 'St. James', kind: 'prop', group: 'orange', colorClass: 'bg-orange-500', price: 180, baseRent: 28, houseCost: 100 },
  { id: 8, name: 'Chance', kind: 'chance' },
  { id: 9, name: 'Vine Street', kind: 'prop', group: 'orange', colorClass: 'bg-orange-500', price: 200, baseRent: 32, houseCost: 100 },
  { id: 10, name: 'Strand Plaza', kind: 'prop', group: 'red', colorClass: 'bg-rose-500', price: 220, baseRent: 36, houseCost: 120 },
  { id: 11, name: 'Queen Station', kind: 'station', group: 'rail', colorClass: 'bg-slate-600', price: 200, baseRent: 50 },
  { id: 12, name: 'Free Parking', kind: 'parking' },
  { id: 13, name: 'Fleet Street', kind: 'prop', group: 'red', colorClass: 'bg-rose-500', price: 240, baseRent: 40, houseCost: 120 },
  { id: 14, name: 'Chance', kind: 'chance' },
  { id: 15, name: 'Piccadilly', kind: 'prop', group: 'yellow', colorClass: 'bg-amber-400', price: 260, baseRent: 44, houseCost: 150 },
  { id: 16, name: 'Regent Row', kind: 'prop', group: 'yellow', colorClass: 'bg-amber-400', price: 280, baseRent: 48, houseCost: 150 },
  { id: 17, name: 'Rook Station', kind: 'station', group: 'rail', colorClass: 'bg-slate-600', price: 200, baseRent: 50 },
  { id: 18, name: 'Go To Jail', kind: 'gotojail' },
  { id: 19, name: 'Bond Street', kind: 'prop', group: 'green', colorClass: 'bg-emerald-500', price: 300, baseRent: 54, houseCost: 180 },
  { id: 20, name: 'Community Chest', kind: 'chest' },
  { id: 21, name: 'Oxford Way', kind: 'prop', group: 'green', colorClass: 'bg-emerald-500', price: 320, baseRent: 60, houseCost: 180 },
  { id: 22, name: 'Park Lane', kind: 'prop', group: 'blue', colorClass: 'bg-sky-500', price: 350, baseRent: 70, houseCost: 200 },
  { id: 23, name: 'Mayfair Crown', kind: 'prop', group: 'blue', colorClass: 'bg-sky-500', price: 400, baseRent: 90, houseCost: 200 },
];

// Map 24 tiles around a 7x7 perimeter grid
function tileGridPos(idx: number): { row: number; col: number } {
  if (idx <= 6) return { row: 6, col: 6 - idx }; // bottom right -> bottom left
  if (idx <= 12) return { row: 12 - idx, col: 0 }; // bottom left -> top left
  if (idx <= 18) return { row: 0, col: idx - 12 }; // top left -> top right
  return { row: idx - 18, col: 6 }; // top right -> bottom right
}

interface PlayerState {
  name: string;
  isAi: boolean;
  color: string;
  cash: number;
  pos: number;
  inJail: number;
  bankrupt: boolean;
}

const TOKEN_COLORS = ['bg-amber-400', 'bg-rose-500', 'bg-sky-400', 'bg-emerald-400'];

interface MonopolyGameProps {
  playerName?: string;
  onGameComplete?: (won: boolean) => void;
}

export const MonopolyGame: React.FC<MonopolyGameProps> = ({
  playerName = 'You',
  onGameComplete,
}) => {
  const [mode, setMode] = useState<'ai2' | 'ai3' | 'local2' | 'local3'>('ai3');
  const [players, setPlayers] = useState<PlayerState[]>(() => [
    { name: playerName, isAi: false, color: TOKEN_COLORS[0], cash: 1500, pos: 0, inJail: 0, bankrupt: false },
    { name: 'AI Tycoon', isAi: true, color: TOKEN_COLORS[1], cash: 1500, pos: 0, inJail: 0, bankrupt: false },
    { name: 'AI Baron', isAi: true, color: TOKEN_COLORS[2], cash: 1500, pos: 0, inJail: 0, bankrupt: false },
  ]);
  const [owners, setOwners] = useState<Record<number, number>>({});
  const [houses, setHouses] = useState<Record<number, number>>({});
  const [turn, setTurn] = useState(0);
  const [dice, setDice] = useState<[number, number] | null>(null);
  const [awaitingDecision, setAwaitingDecision] = useState<boolean>(false);
  const [winnerIdx, setWinnerIdx] = useState<number | null>(null);
  const [log, setLog] = useState<string[]>(['Welcome to Monopoly Estate! Roll dice to acquire properties.']);

  const resetGame = (newMode = mode) => {
    playButtonClickSound();
    setMode(newMode);
    const list: PlayerState[] =
      newMode === 'ai2'
        ? [
            { name: playerName, isAi: false, color: TOKEN_COLORS[0], cash: 1500, pos: 0, inJail: 0, bankrupt: false },
            { name: 'AI Tycoon', isAi: true, color: TOKEN_COLORS[1], cash: 1500, pos: 0, inJail: 0, bankrupt: false },
          ]
        : newMode === 'ai3'
        ? [
            { name: playerName, isAi: false, color: TOKEN_COLORS[0], cash: 1500, pos: 0, inJail: 0, bankrupt: false },
            { name: 'AI Tycoon', isAi: true, color: TOKEN_COLORS[1], cash: 1500, pos: 0, inJail: 0, bankrupt: false },
            { name: 'AI Baron', isAi: true, color: TOKEN_COLORS[2], cash: 1500, pos: 0, inJail: 0, bankrupt: false },
          ]
        : newMode === 'local2'
        ? [
            { name: playerName, isAi: false, color: TOKEN_COLORS[0], cash: 1500, pos: 0, inJail: 0, bankrupt: false },
            { name: 'Player 2', isAi: false, color: TOKEN_COLORS[1], cash: 1500, pos: 0, inJail: 0, bankrupt: false },
          ]
        : [
            { name: playerName, isAi: false, color: TOKEN_COLORS[0], cash: 1500, pos: 0, inJail: 0, bankrupt: false },
            { name: 'Player 2', isAi: false, color: TOKEN_COLORS[1], cash: 1500, pos: 0, inJail: 0, bankrupt: false },
            { name: 'Player 3', isAi: false, color: TOKEN_COLORS[2], cash: 1500, pos: 0, inJail: 0, bankrupt: false },
          ];
    setPlayers(list);
    setOwners({});
    setHouses({});
    setTurn(0);
    setDice(null);
    setAwaitingDecision(false);
    setWinnerIdx(null);
    setLog(['New Monopoly Estate session started ($1,500 starting cash).']);
  };

  const ownsFullGroup = (pIdx: number, group?: string, ownerMap = owners) => {
    if (!group || group === 'rail') return false;
    const groupTiles = TILES.filter((t) => t.group === group);
    return groupTiles.every((t) => ownerMap[t.id] === pIdx);
  };

  const calcRent = (tile: BoardTile, ownerIdx: number, ownerMap = owners, houseMap = houses) => {
    if (!tile.baseRent) return 0;
    if (tile.kind === 'station') {
      const count = TILES.filter((t) => t.kind === 'station' && ownerMap[t.id] === ownerIdx).length;
      return tile.baseRent * Math.pow(2, Math.max(0, count - 1));
    }
    const h = houseMap[tile.id] || 0;
    if (h > 0) return tile.baseRent * (1 + h * 2);
    return ownsFullGroup(ownerIdx, tile.group, ownerMap) ? tile.baseRent * 2 : tile.baseRent;
  };

  const nextActiveTurn = (list: PlayerState[], cur: number) => {
    const alive = list.map((p, idx) => (!p.bankrupt ? idx : -1)).filter((i) => i >= 0);
    if (alive.length === 1) {
      setWinnerIdx(alive[0]);
      playMoveSound('checkmate');
      onGameComplete?.(alive[0] === 0);
      return;
    }
    let next = (cur + 1) % list.length;
    while (list[next].bankrupt) {
      next = (next + 1) % list.length;
    }
    setTurn(next);
  };

  const finishTurn = (list = players, cur = turn) => {
    setAwaitingDecision(false);
    nextActiveTurn(list, cur);
  };

  const handleRoll = () => {
    if (awaitingDecision || winnerIdx !== null) return;
    playButtonClickSound();

    const d1 = Math.floor(Math.random() * 6) + 1;
    const d2 = Math.floor(Math.random() * 6) + 1;
    setDice([d1, d2]);

    const nextPlayers = players.map((p) => ({ ...p }));
    const actor = nextPlayers[turn];
    let msg = `${actor.name} rolled ${d1}+${d2}=${d1 + d2}. `;

    if (actor.inJail > 0) {
      if (d1 === d2 || actor.inJail >= 3) {
        actor.inJail = 0;
        msg += d1 === d2 ? 'Rolled doubles and escaped Jail! ' : 'Served 3 turns and released. ';
      } else {
        actor.inJail += 1;
        msg += 'Still in Jail.';
        setPlayers(nextPlayers);
        setLog((l) => [msg, ...l].slice(0, 8));
        finishTurn(nextPlayers, turn);
        return;
      }
    }

    const oldPos = actor.pos;
    const newPos = (oldPos + d1 + d2) % TILES.length;
    if (newPos < oldPos) {
      actor.cash += 200;
      msg += 'Passed GO (+$200). ';
    }
    actor.pos = newPos;
    const tile = TILES[newPos];
    msg += `Landed on ${tile.name}. `;

    if (tile.kind === 'tax') {
      actor.cash -= 100;
      msg += 'Paid $100 City Tax.';
      playMoveSound('check');
    } else if (tile.kind === 'gotojail') {
      actor.pos = 6;
      actor.inJail = 1;
      msg += 'Sent directly to Jail!';
      playMoveSound('error');
    } else if (tile.kind === 'chance' || tile.kind === 'chest') {
      const cards = [
        { text: 'Bank dividend pays you +$120!', delta: 120 },
        { text: 'Chess tournament prize +$150!', delta: 150 },
        { text: 'Estate repair fee -$80.', delta: -80 },
        { text: 'Street celebration bonus +$75!', delta: 75 },
      ];
      const pick = cards[Math.floor(Math.random() * cards.length)];
      actor.cash += pick.delta;
      msg += pick.text;
      playMoveSound(pick.delta > 0 ? 'win' : 'check');
    } else if ((tile.kind === 'prop' || tile.kind === 'station') && owners[tile.id] !== undefined && owners[tile.id] !== turn) {
      const ownerIdx = owners[tile.id];
      const rent = calcRent(tile, ownerIdx);
      actor.cash -= rent;
      nextPlayers[ownerIdx].cash += rent;
      msg += `Paid $${rent} rent to ${nextPlayers[ownerIdx].name}.`;
      playMoveSound('check');
    } else {
      playMoveSound('move');
    }

    if (actor.cash < 0) {
      actor.bankrupt = true;
      msg += ` ${actor.name} went BANKRUPT!`;
      playMoveSound('error');
    }

    setPlayers(nextPlayers);
    setLog((l) => [msg, ...l].slice(0, 8));

    const canBuyThis =
      !actor.bankrupt &&
      (tile.kind === 'prop' || tile.kind === 'station') &&
      owners[tile.id] === undefined &&
      actor.cash >= (tile.price || 0);

    if (canBuyThis) {
      if (actor.isAi) {
        // AI buys if keeping at least $120 buffer
        window.setTimeout(() => {
          if (actor.cash - (tile.price || 0) >= 120) {
            const updated = nextPlayers.map((p, idx) =>
              idx === turn ? { ...p, cash: p.cash - (tile.price || 0) } : p
            );
            setPlayers(updated);
            setOwners((o) => ({ ...o, [tile.id]: turn }));
            setLog((l) => [`${actor.name} bought ${tile.name} for $${tile.price}!`, ...l].slice(0, 8));
            finishTurn(updated, turn);
          } else {
            finishTurn(nextPlayers, turn);
          }
        }, 420);
      } else {
        setAwaitingDecision(true);
      }
    } else {
      if (actor.isAi) {
        window.setTimeout(() => finishTurn(nextPlayers, turn), 450);
      } else {
        // Check if human owns any full set they can build on, otherwise still let them roll/end
        finishTurn(nextPlayers, turn);
      }
    }
  };

  // AI turn trigger
  useEffect(() => {
    if (winnerIdx !== null || awaitingDecision) return;
    if (players[turn]?.isAi) {
      const t = window.setTimeout(handleRoll, 650);
      return () => window.clearTimeout(t);
    }
  }, [turn, awaitingDecision, winnerIdx]);

  const currentTile = TILES[players[turn]?.pos ?? 0];
  const buyCurrentProperty = () => {
    if (!awaitingDecision || !currentTile.price) return;
    playButtonClickSound();
    const updated = players.map((p, idx) =>
      idx === turn ? { ...p, cash: p.cash - (currentTile.price || 0) } : p
    );
    setPlayers(updated);
    setOwners((o) => ({ ...o, [currentTile.id]: turn }));
    setLog((l) => [`${players[turn].name} purchased ${currentTile.name} for $${currentTile.price}!`, ...l].slice(0, 8));
    playMoveSound('win');
    finishTurn(updated, turn);
  };

  const buildableProps = TILES.filter(
    (t) =>
      t.kind === 'prop' &&
      owners[t.id] === turn &&
      ownsFullGroup(turn, t.group) &&
      (houses[t.id] || 0) < 4 &&
      players[turn].cash >= (t.houseCost || 100)
  );

  const buildHouseOn = (tile: BoardTile) => {
    if (!tile.houseCost || players[turn].cash < tile.houseCost) return;
    playButtonClickSound();
    setPlayers((prev) =>
      prev.map((p, idx) => (idx === turn ? { ...p, cash: p.cash - (tile.houseCost || 0) } : p))
    );
    setHouses((prev) => ({ ...prev, [tile.id]: (prev[tile.id] || 0) + 1 }));
    setLog((l) => [`${players[turn].name} built a House on ${tile.name}!`, ...l].slice(0, 8));
    playMoveSound('win');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-7 glass-panel rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'ai3', label: '3P vs AI', icon: <Bot className="w-3.5 h-3.5" /> },
              { id: 'ai2', label: '1v1 vs AI', icon: <Bot className="w-3.5 h-3.5" /> },
              { id: 'local2', label: '2P Local', icon: <Users className="w-3.5 h-3.5" /> },
              { id: 'local3', label: '3P Local', icon: <Users className="w-3.5 h-3.5" /> },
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
            Reset
          </button>
        </div>

        {/* 7x7 Perimeter Monopoly Board */}
        <div
          className="relative w-full max-w-[540px] mx-auto aspect-square rounded-2xl overflow-hidden border-2 border-amber-300/35 bg-[#0a071a] grid gap-0.5 p-1"
          style={{ gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gridTemplateRows: 'repeat(7, minmax(0, 1fr))' }}
        >
          {TILES.map((tile) => {
            const { row, col } = tileGridPos(tile.id);
            const ownerIdx = owners[tile.id];
            const houseCount = houses[tile.id] || 0;
            const playersHere = players
              .map((p, idx) => (!p.bankrupt && p.pos === tile.id ? { p, idx } : null))
              .filter(Boolean) as Array<{ p: PlayerState; idx: number }>;

            return (
              <div
                key={tile.id}
                style={{ gridRowStart: row + 1, gridColumnStart: col + 1 }}
                className="relative rounded-lg border border-purple-300/20 bg-[#151032] p-1 flex flex-col justify-between overflow-hidden"
              >
                {tile.colorClass && (
                  <div className={`h-1.5 w-full rounded-sm ${tile.colorClass}`} />
                )}
                <p className="text-[9px] sm:text-[10px] font-semibold text-slate-100 leading-tight truncate">
                  {tile.name}
                </p>
                <div className="flex items-center justify-between gap-0.5">
                  {tile.price && (
                    <span className="text-[9px] font-mono-tabular text-amber-300">
                      ${tile.price}
                    </span>
                  )}
                  {houseCount > 0 && (
                    <span className="text-[9px] font-mono-tabular text-emerald-300">
                      🏠{houseCount}
                    </span>
                  )}
                  {ownerIdx !== undefined && (
                    <span className={`w-2.5 h-2.5 rounded-full ${players[ownerIdx]?.color}`} title={`Owned by ${players[ownerIdx]?.name}`} />
                  )}
                </div>

                {playersHere.length > 0 && (
                  <div className="flex flex-wrap gap-0.5 pt-0.5">
                    {playersHere.map(({ p, idx }) => (
                      <span
                        key={idx}
                        className={`w-3 h-3 rounded-full border border-white shadow ${p.color}`}
                        title={p.name}
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {/* Center Board Brand & Action Hub */}
          <div
            style={{ gridRowStart: 2, gridRowEnd: 7, gridColumnStart: 2, gridColumnEnd: 7 }}
            className="rounded-xl bg-[#0e0a24]/95 border border-purple-300/15 p-4 flex flex-col items-center justify-center text-center space-y-3"
          >
            <Building2 className="w-8 h-8 text-amber-300" />
            <div>
              <p className="font-display text-lg font-bold text-white">MONOPOLY ESTATE</p>
              <p className="text-xs text-slate-400">
                {winnerIdx !== null
                  ? `${players[winnerIdx].name} Wins the Board!`
                  : `${players[turn]?.name}'s Turn`}
              </p>
            </div>
            {dice && (
              <div className="flex gap-2">
                <span className="w-9 h-9 rounded-lg bg-amber-400/20 border border-amber-300/40 flex items-center justify-center font-mono-tabular font-bold text-amber-200">
                  {dice[0]}
                </span>
                <span className="w-9 h-9 rounded-lg bg-amber-400/20 border border-amber-300/40 flex items-center justify-center font-mono-tabular font-bold text-amber-200">
                  {dice[1]}
                </span>
              </div>
            )}

            {awaitingDecision && !players[turn]?.isAi ? (
              <div className="space-y-2 w-full max-w-[230px]">
                <p className="text-xs text-emerald-200 font-medium">
                  Buy {currentTile.name} for ${currentTile.price}?
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={buyCurrentProperty}
                    className="flex-1 py-2 rounded-xl gold-glow-btn text-xs font-semibold inline-flex items-center justify-center gap-1"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    Buy
                  </button>
                  <button
                    type="button"
                    onClick={() => finishTurn()}
                    className="flex-1 py-2 rounded-xl bg-white/5 border border-purple-300/25 text-xs font-medium text-slate-200"
                  >
                    Pass
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={winnerIdx !== null || players[turn]?.isAi}
                onClick={handleRoll}
                className="px-5 py-2.5 rounded-xl gold-glow-btn text-xs sm:text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-50"
              >
                <Dices className="w-4 h-4" />
                {winnerIdx !== null
                  ? 'Game Over'
                  : players[turn]?.isAi
                  ? 'AI Thinking...'
                  : 'Roll 2 Dice'}
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="lg:col-span-5 space-y-4">
        <div className="glass-panel rounded-2xl p-5 space-y-3">
          <h3 className="font-display text-lg font-bold text-white">Tycoon Ledger</h3>
          <div className="space-y-2">
            {players.map((p, idx) => {
              const ownedCount = Object.values(owners).filter((o) => o === idx).length;
              return (
                <div
                  key={idx}
                  className={`rounded-xl p-3 border flex items-center justify-between text-xs sm:text-sm ${
                    turn === idx && winnerIdx === null
                      ? 'bg-amber-400/15 border-amber-300/40'
                      : 'bg-[#090717] border-purple-300/15'
                  } ${p.bankrupt ? 'opacity-45 line-through' : ''}`}
                >
                  <div className="flex items-center gap-2">
                    <span className={`w-3 h-3 rounded-full ${p.color}`} />
                    <span className="font-semibold text-white">{p.name}</span>
                    {p.inJail > 0 && <span className="text-[11px] text-rose-300">(Jail)</span>}
                  </div>
                  <div className="text-right font-mono-tabular">
                    <span className="text-emerald-300 font-bold">${p.cash}</span>
                    <span className="text-slate-400 text-xs ml-2">({ownedCount} deeds)</span>
                  </div>
                </div>
              );
            })}
          </div>

          {!players[turn]?.isAi && buildableProps.length > 0 && winnerIdx === null && (
            <div className="pt-2 border-t border-purple-300/15 space-y-2">
              <p className="text-xs font-semibold text-amber-300">Build Houses (Full Color Set Owned!)</p>
              <div className="flex flex-wrap gap-1.5">
                {buildableProps.map((bp) => (
                  <button
                    key={bp.id}
                    type="button"
                    onClick={() => buildHouseOn(bp)}
                    className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/35 text-xs text-emerald-200"
                  >
                    +House {bp.name} (${bp.houseCost})
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="pt-2 border-t border-purple-300/15 space-y-1.5">
            <p className="text-xs font-semibold text-slate-300">Board Events</p>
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
