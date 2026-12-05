import { Chess } from 'chess.js';
import { Bot, Lightbulb, Play, Send, Sparkles } from 'lucide-react';
import React, { useState } from 'react';
import type { TutorLevel, TutorResponse } from '../types/chess';
import { apiFetch } from '../utils/api';

interface TutorPanelProps {
  fen: string;
  pgn: string;
  onHighlightSquares?: (squares: string[]) => void;
  onDemonstrateMoves?: (moves: string[]) => void;
}

interface ChatEntry {
  id: string;
  role: 'user' | 'tutor';
  text: string;
  reply?: TutorResponse;
}

export const TutorPanel: React.FC<TutorPanelProps> = ({
  fen,
  pgn,
  onHighlightSquares,
  onDemonstrateMoves,
}) => {
  const [level, setLevel] = useState<TutorLevel>('beginner');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [entries, setEntries] = useState<ChatEntry[]>([
    {
      id: 'welcome',
      role: 'tutor',
      text: 'Ask me any chess rule, request a hint on this board, or ask why a move is strong or weak. I can also highlight squares and demonstrate variations right on the board.',
    },
  ]);

  const sendQuestion = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || loading) return;

    setError(null);
    const userMsg: ChatEntry = { id: `u-${Date.now()}`, role: 'user', text: trimmed };
    setEntries((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const chess = new Chess(fen);
      const legalMoves = chess.moves();
      const historyPayload = entries.slice(-6).map((e) => ({ role: e.role, text: e.text }));

      const res = await apiFetch<{ reply: TutorResponse }>('/api/tutor', {
        method: 'POST',
        body: JSON.stringify({
          message: trimmed,
          fen,
          pgn,
          turn: chess.turn(),
          legalMoves,
          level,
          history: historyPayload,
        }),
      });

      const tutorMsg: ChatEntry = {
        id: `t-${Date.now()}`,
        role: 'tutor',
        text: res.reply.explanation,
        reply: res.reply,
      };
      setEntries((prev) => [...prev, tutorMsg]);

      if (res.reply.highlightSquares?.length && onHighlightSquares) {
        onHighlightSquares(res.reply.highlightSquares);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach AI Chess Tutor.');
    } finally {
      setLoading(false);
    }
  };

  const quickPrompts = [
    'Give me a hint for the best move here',
    'Explain what threatens my King right now',
    'Why is controlling the center important here?',
  ];

  return (
    <div className="glass-panel rounded-2xl p-4 sm:p-5 flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-purple-300/15 pb-3">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-lg bg-purple-500/20 border border-purple-300/30 flex items-center justify-center text-amber-300">
            <Bot className="w-4 h-4" />
          </span>
          <div>
            <h3 className="font-display text-sm sm:text-base font-bold text-white">
              Interactive AI Chess Tutor
            </h3>
            <p className="text-xs text-slate-400">Board-aware coaching & live demonstrations</p>
          </div>
        </div>

        {/* Learner level selector */}
        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#090717] border border-purple-300/15">
          {(['beginner', 'intermediate', 'advanced'] as TutorLevel[]).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setLevel(lvl)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium capitalize transition-colors ${
                level === lvl
                  ? 'bg-amber-400/20 text-amber-200 border border-amber-300/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {lvl}
            </button>
          ))}
        </div>
      </div>

      {/* Quick Prompts */}
      <div className="flex flex-wrap gap-2">
        {quickPrompts.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => sendQuestion(q)}
            disabled={loading}
            className="text-xs px-3 py-1.5 rounded-lg bg-white/5 hover:bg-purple-500/20 border border-purple-300/15 text-purple-100 inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
          >
            <Lightbulb className="w-3 h-3 text-amber-300" />
            {q}
          </button>
        ))}
      </div>

      {/* Conversation feed */}
      <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
        {entries.map((entry) => (
          <div
            key={entry.id}
            className={`rounded-xl p-3 text-sm leading-relaxed ${
              entry.role === 'user'
                ? 'bg-amber-400/10 border border-amber-300/20 text-amber-50 ml-6'
                : 'bg-[#0c091e] border border-purple-300/15 text-slate-200 mr-2'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="text-[11px] font-semibold text-amber-300">
                {entry.role === 'user' ? 'You' : `Coach · ${entry.reply?.conceptTag || 'ChessMaster'}`}
              </span>
              {entry.reply?.recommendedMove && (
                <span className="text-[11px] font-mono-tabular text-emerald-300">
                  Best move: {entry.reply.recommendedMove}
                </span>
              )}
            </div>
            <p className="whitespace-pre-line">{entry.text}</p>

            {entry.reply && (entry.reply.demoMoves?.length > 0 || entry.reply.highlightSquares?.length > 0) && (
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                {entry.reply.demoMoves?.length > 0 && onDemonstrateMoves && (
                  <button
                    type="button"
                    onClick={() => onDemonstrateMoves(entry.reply!.demoMoves)}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold gold-glow-btn inline-flex items-center gap-1.5"
                  >
                    <Play className="w-3 h-3" />
                    Demonstrate Moves ({entry.reply.demoMoves.join(' ')})
                  </button>
                )}
                {entry.reply.highlightSquares?.length > 0 && onHighlightSquares && (
                  <button
                    type="button"
                    onClick={() => onHighlightSquares(entry.reply!.highlightSquares)}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium purple-glow-btn inline-flex items-center gap-1.5"
                  >
                    <Sparkles className="w-3 h-3 text-amber-300" />
                    Highlight Key Squares ({entry.reply.highlightSquares.join(', ')})
                  </button>
                )}
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="rounded-xl p-3 bg-[#0c091e] border border-purple-300/15 text-xs text-purple-200">
            Analyzing board position and preparing explanation...
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-xl px-3 py-2 bg-rose-500/15 border border-rose-400/30 text-xs text-rose-200">
          {error}
        </div>
      )}

      {/* Ask Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendQuestion(input);
        }}
        className="flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about a move, rule, tactic, or mistake..."
          className="flex-1 bg-[#090717] border border-purple-300/20 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="px-4 py-2.5 rounded-xl gold-glow-btn text-sm font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
        >
          <Send className="w-4 h-4" />
          Ask
        </button>
      </form>
    </div>
  );
};
