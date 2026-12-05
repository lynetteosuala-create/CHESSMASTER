import {
  Award,
  BookOpen,
  Crown,
  Flag,
  Flame,
  Link2,
  Save,
  TrendingUp,
  User as UserIcon,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { PIECE_PRACTICE_META, type PiecePracticeKey } from '../data/piecePractice';
import type { MatchRecord, UserProfile } from '../types/chess';
import { AI_DIFFICULTY_LABELS } from '../utils/aiEngine';
import { apiFetch } from '../utils/api';
import { playButtonClickSound } from '../utils/sound';
import { extractFirstUrl, InlineLinkPreviewCard } from './InlineLinkPreviewCard';

interface ProfileAuthViewProps {
  user: UserProfile | null;
  totalLessons: number;
  totalPuzzles: number;
  onUserUpdated: (user: UserProfile | null) => void;
  onOpenAdmin: () => void;
}

const PIECE_KEYS: PiecePracticeKey[] = [
  'piece-king',
  'piece-queen',
  'piece-rook',
  'piece-bishop',
  'piece-knight',
  'piece-pawn',
];

export const ProfileAuthView: React.FC<ProfileAuthViewProps> = ({
  user,
  totalLessons,
  totalPuzzles,
  onUserUpdated,
  onOpenAdmin,
}) => {
  const [editUsername, setEditUsername] = useState(user?.username || 'ChessMaster Player');
  const [editBio, setEditBio] = useState(user?.bio || '');
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [matches, setMatches] = useState<MatchRecord[]>([]);

  // Report / Feedback & Shared Link form
  const [reportCategory, setReportCategory] = useState('feedback');
  const [reportSubject, setReportSubject] = useState('');
  const [reportDetails, setReportDetails] = useState('');
  const [reportMsg, setReportMsg] = useState<string | null>(null);
  const [sharedLinkInput, setSharedLinkInput] = useState('');

  useEffect(() => {
    if (user) {
      setEditUsername(user.username);
      setEditBio(user.bio);
    }
    apiFetch<{ matches: MatchRecord[] }>(user ? '/api/matches?mine=true' : '/api/matches')
      .then((res) => setMatches(res.matches || []))
      .catch(() => {});
  }, [user]);

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    playButtonClickSound();
    try {
      const res = await apiFetch<{ user: UserProfile }>('/api/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          username: editUsername,
          bio: editBio,
        }),
      });
      onUserUpdated(res.user);
      setProfileMsg('Player profile saved.');
    } catch (err) {
      setProfileMsg(err instanceof Error ? err.message : 'Update failed.');
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReportMsg(null);
    playButtonClickSound();
    try {
      await apiFetch('/api/reports', {
        method: 'POST',
        body: JSON.stringify({
          category: reportCategory,
          subject: reportSubject,
          details: reportDetails,
        }),
      });
      setReportSubject('');
      setReportDetails('');
      setReportMsg('Feedback submitted to ChessMaster.');
    } catch (err) {
      setReportMsg(err instanceof Error ? err.message : 'Failed to submit feedback.');
    }
  };

  const completedLessons = user?.completedLessons ?? [];
  const solvedPuzzles = user?.solvedPuzzles ?? [];
  const achievements = user?.achievements ?? [];
  const lessonPct = totalLessons > 0 ? Math.round((completedLessons.length / totalLessons) * 100) : 0;
  const puzzlePct = totalPuzzles > 0 ? Math.round((solvedPuzzles.length / totalPuzzles) * 100) : 0;
  const learningLevel =
    completedLessons.length >= 16
      ? 'Grand Academy Fellow'
      : completedLessons.length >= 7
      ? 'Club Tactician'
      : 'Rising Strategist';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Top Profile Banner — Zero Sign In Required */}
      <div className="glass-panel rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-300 via-amber-500 to-purple-700 flex items-center justify-center text-[#120a24] shrink-0">
            <UserIcon className="w-8 h-8" />
          </div>
          <div className="space-y-1">
            <p className="text-xs font-medium text-amber-300">Player Profile & Progress Hub</p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
              {user?.username || 'ChessMaster Player'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300">
              Rank: {learningLevel} · Rating {user?.rating ?? 1200} Elo
            </p>
            {user?.bio && <p className="text-xs text-slate-400">{user.bio}</p>}
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenAdmin}
          className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-purple-300/20 text-xs font-semibold text-purple-200 self-start md:self-auto"
        >
          Admin Console
        </button>
      </div>

      {/* Match Statistics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
        {[
          { label: 'Elo Rating', val: user?.rating ?? 1200 },
          { label: 'Matches Played', val: user?.gamesPlayed ?? 0 },
          { label: 'Wins', val: user?.gamesWon ?? 0 },
          { label: 'Draws', val: user?.gamesDrawn ?? 0 },
          { label: 'Losses', val: user?.gamesLost ?? 0 },
        ].map((stat) => (
          <div key={stat.label} className="glass-panel rounded-2xl p-4">
            <p className="text-xs text-slate-400">{stat.label}</p>
            <p className="font-mono-tabular text-2xl font-bold text-amber-200 mt-1">{stat.val}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Progress, Piece Practice Mastery, Knowledge Challenge, Achievements & Matches */}
        <div className="lg:col-span-7 space-y-6">
          {/* Academy & Puzzle Progress */}
          <div className="glass-panel rounded-2xl p-6 space-y-5">
            <div className="flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-amber-300" />
              <h2 className="font-display text-xl font-bold text-white">Learning Progress</h2>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs sm:text-sm">
                <span className="text-slate-200 font-medium">Academy Lessons Completed</span>
                <span className="font-mono-tabular text-amber-300">
                  {completedLessons.length} / {totalLessons} ({lessonPct}%)
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-[#090717] overflow-hidden border border-purple-300/15">
                <div
                  className="h-full bg-gradient-to-r from-purple-500 to-amber-400 transition-all duration-300"
                  style={{ width: `${lessonPct}%` }}
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs sm:text-sm">
                <span className="text-slate-200 font-medium">Chess Challenges & Puzzles Solved</span>
                <span className="font-mono-tabular text-amber-300">
                  {solvedPuzzles.length} / {totalPuzzles} ({puzzlePct}%)
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-[#090717] overflow-hidden border border-purple-300/15">
                <div
                  className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-300"
                  style={{ width: `${puzzlePct}%` }}
                />
              </div>
            </div>

            {/* Unlimited Piece Practice Breakdown */}
            <div className="pt-3 border-t border-purple-300/15 space-y-3">
              <p className="text-xs font-semibold text-amber-200">Piece Mastery (Unlimited Practice)</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {PIECE_KEYS.map((key) => {
                  const meta = PIECE_PRACTICE_META[key];
                  const st = user?.practiceStats?.[key] ?? { attempts: 0, solved: 0, streak: 0, bestStreak: 0 };
                  const mastered = st.solved >= 3 || completedLessons.includes(key);
                  return (
                    <div
                      key={key}
                      className={`rounded-xl p-3 border text-xs ${
                        mastered
                          ? 'bg-emerald-500/10 border-emerald-400/35'
                          : 'bg-[#090717]/80 border-purple-300/15'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-semibold text-white">{meta.name}</span>
                        {mastered && <span className="text-emerald-300 font-semibold">Mastered</span>}
                      </div>
                      <p className="font-mono-tabular text-slate-300">
                        Solved: {st.solved} · <Flame className="w-3 h-3 inline text-amber-400" /> Best {st.bestStreak}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Latest Chess Knowledge Challenge Result */}
          <div className="glass-panel rounded-2xl p-6 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Crown className="w-5 h-5 text-amber-300" />
                <h2 className="font-display text-xl font-bold text-white">
                  Chess Knowledge Challenge Report
                </h2>
              </div>
              {user?.knowledgeChallenge && (
                <span className="font-mono-tabular text-lg font-bold text-amber-300">
                  {user.knowledgeChallenge.score}%
                </span>
              )}
            </div>

            {user?.knowledgeChallenge ? (
              <div className="space-y-2 text-xs sm:text-sm text-slate-300">
                <p className="font-medium text-white">{user.knowledgeChallenge.result}</p>
                <p>
                  Correct decisions: <span className="text-emerald-300 font-semibold">{user.knowledgeChallenge.correctDecisions}</span> ·
                  Mistakes: <span className="text-rose-300 font-semibold">{user.knowledgeChallenge.incorrectDecisions}</span> ·
                  Peak AI Level: <span className="text-amber-200 font-semibold inline-flex items-center gap-1"><TrendingUp className="w-3.5 h-3.5" />{AI_DIFFICULTY_LABELS[user.knowledgeChallenge.highestAiLevel]}</span>
                </p>
                <p className="text-xs text-emerald-200">
                  Skills shown: {user.knowledgeChallenge.skillsDemonstrated.join(' · ')}
                </p>
              </div>
            ) : (
              <p className="text-xs sm:text-sm text-slate-400">
                Complete the adaptive Chess Knowledge Challenge in Learn Chess → Knowledge Challenge to earn your graduation score and report!
              </p>
            )}
          </div>

          {/* Achievements */}
          <div className="glass-panel rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-white">Achievements & Badges</h2>
              <span className="text-xs font-mono-tabular text-amber-300">
                {achievements.filter((a) => a.unlocked).length} / {achievements.length} Unlocked
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {achievements.map((ach) => (
                <div
                  key={ach.id}
                  className={`rounded-xl p-3.5 border transition-colors ${
                    ach.unlocked
                      ? 'bg-amber-400/10 border-amber-300/40'
                      : 'bg-[#090717]/70 border-purple-300/10 opacity-60'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <Award
                      className={`w-4 h-4 shrink-0 ${
                        ach.unlocked ? 'text-amber-300' : 'text-slate-500'
                      }`}
                    />
                    <span className="text-sm font-semibold text-white">{ach.title}</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{ach.description}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Match History */}
          <div className="glass-panel rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-xl font-bold text-white">Match History</h2>
            {matches.length === 0 ? (
              <p className="text-sm text-slate-400">
                No completed games recorded yet. Play against AI or enter Multiplayer to build your archive!
              </p>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {matches.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-xl bg-[#090717] border border-purple-300/15 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs sm:text-sm"
                  >
                    <div>
                      <p className="font-semibold text-white">
                        {m.whiteName} vs {m.blackName}
                      </p>
                      <p className="text-xs text-slate-400 capitalize">
                        {m.mode} · {m.result}
                      </p>
                    </div>
                    <span className="font-mono-tabular text-xs text-amber-300">
                      {m.movesCount} ply
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Customize Player Profile + Feedback/Report */}
        <div className="lg:col-span-5 space-y-6">
          <form onSubmit={handleProfileSave} className="glass-panel rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-2">
              <UserIcon className="w-4 h-4 text-amber-300" />
              <h2 className="font-display text-lg font-bold text-white">Customize Player Profile</h2>
            </div>

            <div className="space-y-1">
              <label className="text-xs text-slate-300">Display Name</label>
              <input
                type="text"
                minLength={2}
                maxLength={28}
                required
                value={editUsername}
                onChange={(e) => setEditUsername(e.target.value)}
                className="w-full bg-[#090717] border border-purple-300/20 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs text-slate-300">Player Bio</label>
              <textarea
                rows={3}
                value={editBio}
                onChange={(e) => setEditBio(e.target.value)}
                placeholder="Favorite opening, chess goals..."
                className="w-full bg-[#090717] border border-purple-300/20 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
              />
            </div>

            {profileMsg && <p className="text-xs text-emerald-300">{profileMsg}</p>}

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl gold-glow-btn text-xs font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              Save Profile
            </button>
          </form>

          {/* Submit Feedback / Report */}
          <form onSubmit={handleReportSubmit} className="glass-panel rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Flag className="w-4 h-4 text-amber-300" />
              <h2 className="font-display text-lg font-bold text-white">Submit Feedback or Report</h2>
            </div>
            <select
              value={reportCategory}
              onChange={(e) => setReportCategory(e.target.value)}
              className="w-full bg-[#090717] border border-purple-300/20 rounded-xl px-3 py-2 text-sm text-white"
            >
              <option value="feedback">General Feedback</option>
              <option value="lesson">Lesson / Puzzle Suggestion</option>
              <option value="player">Fair Play / Player Report</option>
              <option value="bug">Technical Issue</option>
            </select>
            <input
              type="text"
              required
              value={reportSubject}
              onChange={(e) => setReportSubject(e.target.value)}
              placeholder="Short subject"
              className="w-full bg-[#090717] border border-purple-300/20 rounded-xl px-3 py-2 text-sm text-white"
            />
            <textarea
              rows={2}
              required
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value)}
              placeholder="Describe details (paste any URL to attach a live preview)..."
              className="w-full bg-[#090717] border border-purple-300/20 rounded-xl px-3 py-2 text-sm text-white"
            />
            {extractFirstUrl(reportDetails) && (
              <InlineLinkPreviewCard url={extractFirstUrl(reportDetails)!} compact={true} />
            )}
            {reportMsg && <p className="text-xs text-emerald-300">{reportMsg}</p>}
            <button
              type="submit"
              className="w-full py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-purple-300/20 text-xs font-semibold text-slate-100"
            >
              Send Feedback
            </button>
          </form>

          {/* Integrated Share Study / Game Link */}
          <div className="glass-panel rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Link2 className="w-4 h-4 text-amber-300" />
              <h2 className="font-display text-lg font-bold text-white">Share Chess Study or Link</h2>
            </div>
            <input
              type="text"
              value={sharedLinkInput}
              onChange={(e) => setSharedLinkInput(e.target.value)}
              placeholder="Paste any URL (e.g. https://www.fide.com) to preview & share"
              className="w-full bg-[#090717] border border-purple-300/20 rounded-xl px-3 py-2 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
            />
            {extractFirstUrl(sharedLinkInput) && (
              <InlineLinkPreviewCard
                url={extractFirstUrl(sharedLinkInput)!}
                showSocialShare={true}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
