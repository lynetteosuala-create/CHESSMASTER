import {
  BookOpen,
  Flag,
  Lock,
  Plus,
  Settings,
  Shield,
  Trash2,
  Trophy,
  Users,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import type {
  AcademyLesson,
  ChessPuzzle,
  PlatformSettings,
  UserReport,
} from '../types/chess';
import { apiFetch, setAdminToken } from '../utils/api';

interface AdminUserRow {
  id: number;
  email: string;
  username: string;
  role: 'player' | 'admin';
  verified: number;
  rating: number;
  games_played: number;
  created_at: string;
}

interface AdminDashboardViewProps {
  onContentUpdated: () => void;
}

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({ onContentUpdated }) => {
  const [authorized, setAuthorized] = useState(false);
  const [needsFirstRunClaim, setNeedsFirstRunClaim] = useState(false);
  const [checking, setChecking] = useState(true);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);

  const [section, setSection] = useState<'users' | 'lessons' | 'challenges' | 'reports' | 'settings'>('users');
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [lessons, setLessons] = useState<AcademyLesson[]>([]);
  const [puzzles, setPuzzles] = useState<ChessPuzzle[]>([]);
  const [reports, setReports] = useState<UserReport[]>([]);
  const [settings, setSettings] = useState<PlatformSettings>({
    siteTagline: '',
    motd: '',
    registrationOpen: true,
    defaultAiLevel: 'easy',
  });
  const [matchesCount, setMatchesCount] = useState(0);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  // New Lesson Form
  const [newLessonTitle, setNewLessonTitle] = useState('');
  const [newLessonCat, setNewLessonCat] = useState<AcademyLesson['category']>('F');
  const [newLessonSummary, setNewLessonSummary] = useState('');
  const [newLessonExplanation, setNewLessonExplanation] = useState('');
  const [newLessonFen, setNewLessonFen] = useState('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');

  // New Challenge Form
  const [newPuzzleTitle, setNewPuzzleTitle] = useState('');
  const [newPuzzleKind, setNewPuzzleKind] = useState<ChessPuzzle['kind']>('tactical');
  const [newPuzzleDiff, setNewPuzzleDiff] = useState<ChessPuzzle['difficulty']>('intermediate');
  const [newPuzzlePrompt, setNewPuzzlePrompt] = useState('');
  const [newPuzzleFen, setNewPuzzleFen] = useState('6k1/5ppp/8/8/8/8/8/3R2K1 w - - 0 1');
  const [newPuzzleSolution, setNewPuzzleSolution] = useState('Rd8#');
  const [newPuzzleHint, setNewPuzzleHint] = useState('');
  const [newPuzzleExp, setNewPuzzleExp] = useState('');

  const loadOverview = async () => {
    const data = await apiFetch<{
      users: AdminUserRow[];
      lessons: AcademyLesson[];
      puzzles: ChessPuzzle[];
      reports: UserReport[];
      settings: PlatformSettings;
      matchesCount: number;
    }>('/api/admin/overview', { useAdminToken: true });
    setUsers(data.users);
    setLessons(data.lessons);
    setPuzzles(data.puzzles);
    setReports(data.reports);
    setSettings(data.settings);
    setMatchesCount(data.matchesCount);
  };

  useEffect(() => {
    apiFetch<{ authorized: boolean; needsFirstRunClaim: boolean }>('/api/admin/status', {
      useAdminToken: true,
    })
      .then(async (st) => {
        setAuthorized(st.authorized);
        setNeedsFirstRunClaim(st.needsFirstRunClaim);
        if (st.authorized) {
          await loadOverview();
        }
      })
      .catch(() => {})
      .finally(() => setChecking(false));
  }, []);

  const handleAdminAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    try {
      const endpoint = needsFirstRunClaim ? '/api/admin/claim' : '/api/admin/verify-passcode';
      const res = await apiFetch<{ adminToken: string }>(endpoint, {
        method: 'POST',
        body: JSON.stringify({ passcode: passcodeInput }),
      });
      setAdminToken(res.adminToken);
      setPasscodeInput('');
      setAuthorized(true);
      setNeedsFirstRunClaim(false);
      await loadOverview();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authorization failed.');
    }
  };

  if (checking) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center text-sm text-slate-300">
        Verifying administrator clearance...
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className="max-w-md mx-auto px-4 py-16">
        <form onSubmit={handleAdminAuth} className="glass-panel rounded-3xl p-7 space-y-5">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-amber-400/15 border border-amber-300/35 flex items-center justify-center text-amber-300">
              <Lock className="w-5 h-5" />
            </span>
            <div>
              <h1 className="font-display text-xl font-bold text-white">
                {needsFirstRunClaim ? 'Claim Initial Admin Access' : 'Administrator Sign-In'}
              </h1>
              <p className="text-xs text-slate-400">
                {needsFirstRunClaim
                  ? 'Choose an administrator passcode (min 8 characters) to lock and manage this dashboard.'
                  : 'Enter your administrator passcode or sign in with an admin account.'}
              </p>
            </div>
          </div>

          <input
            type="password"
            required
            minLength={8}
            value={passcodeInput}
            onChange={(e) => setPasscodeInput(e.target.value)}
            placeholder="Administrator passcode"
            className="w-full bg-[#090717] border border-purple-300/20 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-amber-400"
          />

          {authError && (
            <p className="text-xs text-rose-300 bg-rose-500/15 border border-rose-400/30 rounded-xl px-3 py-2">
              {authError}
            </p>
          )}

          <button type="submit" className="w-full py-3 rounded-xl gold-glow-btn text-sm font-semibold">
            {needsFirstRunClaim ? 'Claim & Open Dashboard' : 'Unlock Admin Dashboard'}
          </button>
        </form>
      </div>
    );
  }

  const updateUser = async (id: number, patch: { role?: 'player' | 'admin'; verified?: boolean }) => {
    await apiFetch(`/api/admin/users/${id}`, {
      method: 'PATCH',
      useAdminToken: true,
      body: JSON.stringify(patch),
    });
    await loadOverview();
    setStatusNote('User record updated.');
  };

  const addLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/admin/lessons', {
      method: 'POST',
      useAdminToken: true,
      body: JSON.stringify({
        category: newLessonCat,
        categoryLabel: `Category ${newLessonCat}`,
        title: newLessonTitle,
        summary: newLessonSummary,
        explanation: newLessonExplanation,
        fen: newLessonFen,
      }),
    });
    setNewLessonTitle('');
    setNewLessonSummary('');
    setNewLessonExplanation('');
    await loadOverview();
    onContentUpdated();
    setStatusNote('Academy lesson saved.');
  };

  const deleteLesson = async (id: string) => {
    await apiFetch(`/api/admin/lessons/${id}`, { method: 'DELETE', useAdminToken: true });
    await loadOverview();
    onContentUpdated();
  };

  const addPuzzle = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/admin/puzzles', {
      method: 'POST',
      useAdminToken: true,
      body: JSON.stringify({
        kind: newPuzzleKind,
        difficulty: newPuzzleDiff,
        title: newPuzzleTitle,
        prompt: newPuzzlePrompt,
        fen: newPuzzleFen,
        solutionMoves: newPuzzleSolution.split(',').map((s) => s.trim()).filter(Boolean),
        hint: newPuzzleHint,
        explanation: newPuzzleExp,
      }),
    });
    setNewPuzzleTitle('');
    setNewPuzzlePrompt('');
    setNewPuzzleHint('');
    setNewPuzzleExp('');
    await loadOverview();
    onContentUpdated();
    setStatusNote('Challenge saved.');
  };

  const deletePuzzle = async (id: string) => {
    await apiFetch(`/api/admin/puzzles/${id}`, { method: 'DELETE', useAdminToken: true });
    await loadOverview();
    onContentUpdated();
  };

  const updateReportStatus = async (id: number, status: UserReport['status']) => {
    await apiFetch(`/api/admin/reports/${id}`, {
      method: 'PATCH',
      useAdminToken: true,
      body: JSON.stringify({ status }),
    });
    await loadOverview();
  };

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/admin/settings', {
      method: 'PUT',
      useAdminToken: true,
      body: JSON.stringify(settings),
    });
    onContentUpdated();
    setStatusNote('Platform settings updated.');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-amber-300 inline-flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5" />
            Protected Administrator Console
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            ChessMaster Management Dashboard
          </h1>
        </div>
        <p className="text-xs font-mono-tabular text-slate-300">
          {users.length} Users · {lessons.length} Lessons · {puzzles.length} Challenges · {matchesCount} Matches
        </p>
      </div>

      {statusNote && (
        <div className="rounded-xl px-4 py-2.5 bg-emerald-500/15 border border-emerald-400/35 text-xs sm:text-sm text-emerald-200">
          {statusNote}
        </div>
      )}

      {/* Section Switcher */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'users', label: 'Users', icon: <Users className="w-4 h-4" /> },
          { id: 'lessons', label: 'Chess Lessons', icon: <BookOpen className="w-4 h-4" /> },
          { id: 'challenges', label: 'Challenges & Puzzles', icon: <Trophy className="w-4 h-4" /> },
          { id: 'reports', label: `Reports (${reports.filter((r) => r.status === 'open').length})`, icon: <Flag className="w-4 h-4" /> },
          { id: 'settings', label: 'Platform Settings', icon: <Settings className="w-4 h-4" /> },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSection(tab.id as typeof section)}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 ${
              section === tab.id
                ? 'gold-glow-btn'
                : 'bg-[#100b26] border border-purple-300/20 text-slate-200 hover:border-amber-300/40'
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {/* Users Management */}
      {section === 'users' && (
        <div className="glass-panel rounded-2xl p-5 overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-purple-300/15 text-slate-400">
                <th className="py-2.5 pr-4">Player</th>
                <th className="py-2.5 pr-4">Email</th>
                <th className="py-2.5 pr-4">Role</th>
                <th className="py-2.5 pr-4">Verified</th>
                <th className="py-2.5 pr-4">Rating</th>
                <th className="py-2.5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-purple-300/10">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="py-3 pr-4 font-semibold text-white">{u.username}</td>
                  <td className="py-3 pr-4 text-slate-300">{u.email}</td>
                  <td className="py-3 pr-4 capitalize text-amber-200">{u.role}</td>
                  <td className="py-3 pr-4">{u.verified ? 'Yes' : 'Pending'}</td>
                  <td className="py-3 pr-4 font-mono-tabular">{u.rating}</td>
                  <td className="py-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => updateUser(u.id, { role: u.role === 'admin' ? 'player' : 'admin' })}
                      className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-purple-200"
                    >
                      Toggle Role
                    </button>
                    {!u.verified && (
                      <button
                        type="button"
                        onClick={() => updateUser(u.id, { verified: true })}
                        className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-xs text-emerald-200"
                      >
                        Mark Verified
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Lessons Management */}
      {section === 'lessons' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={addLesson} className="lg:col-span-5 glass-panel rounded-2xl p-5 space-y-3">
            <h2 className="font-display text-lg font-bold text-white inline-flex items-center gap-2">
              <Plus className="w-4 h-4 text-amber-300" />
              Add Academy Lesson
            </h2>
            <select
              value={newLessonCat}
              onChange={(e) => setNewLessonCat(e.target.value as AcademyLesson['category'])}
              className="w-full bg-[#090717] border border-purple-300/20 rounded-xl px-3 py-2 text-sm text-white"
            >
              {(['A', 'B', 'C', 'D', 'E', 'F', 'G'] as const).map((c) => (
                <option key={c} value={c}>
                  Category {c}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              value={newLessonTitle}
              onChange={(e) => setNewLessonTitle(e.target.value)}
              placeholder="Lesson Title"
              className="w-full bg-[#090717] border border-purple-300/20 rounded-xl px-3 py-2 text-sm text-white"
            />
            <input
              type="text"
              required
              value={newLessonSummary}
              onChange={(e) => setNewLessonSummary(e.target.value)}
              placeholder="Short 1-line summary"
              className="w-full bg-[#090717] border border-purple-300/20 rounded-xl px-3 py-2 text-sm text-white"
            />
            <textarea
              rows={3}
              required
              value={newLessonExplanation}
              onChange={(e) => setNewLessonExplanation(e.target.value)}
              placeholder="Detailed chess instruction"
              className="w-full bg-[#090717] border border-purple-300/20 rounded-xl px-3 py-2 text-sm text-white"
            />
            <input
              type="text"
              value={newLessonFen}
              onChange={(e) => setNewLessonFen(e.target.value)}
              placeholder="Starting FEN"
              className="w-full bg-[#090717] border border-purple-300/20 rounded-xl px-3 py-2 text-xs font-mono-tabular text-white"
            />
            <button type="submit" className="w-full py-2.5 rounded-xl gold-glow-btn text-xs font-semibold">
              Publish Lesson
            </button>
          </form>

          <div className="lg:col-span-7 glass-panel rounded-2xl p-5 space-y-2 max-h-[520px] overflow-y-auto">
            {lessons.map((l) => (
              <div
                key={l.id}
                className="rounded-xl bg-[#090717] border border-purple-300/15 p-3 flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-xs text-amber-300">Category {l.category} · {l.categoryLabel}</p>
                  <p className="text-sm font-semibold text-white">{l.title}</p>
                </div>
                <button
                  type="button"
                  onClick={() => deleteLesson(l.id)}
                  aria-label={`Delete ${l.title}`}
                  className="p-2 rounded-lg hover:bg-rose-500/20 text-rose-300"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Challenges Management */}
      {section === 'challenges' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={addPuzzle} className="lg:col-span-5 glass-panel rounded-2xl p-5 space-y-3">
            <h2 className="font-display text-lg font-bold text-white inline-flex items-center gap-2">
              <Plus className="w-4 h-4 text-amber-300" />
              Add Puzzle / Challenge
            </h2>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={newPuzzleKind}
                onChange={(e) => setNewPuzzleKind(e.target.value as ChessPuzzle['kind'])}
                className="bg-[#090717] border border-purple-300/20 rounded-xl px-3 py-2 text-sm text-white"
              >
                <option value="daily">Daily</option>
                <option value="checkmate">Checkmate</option>
                <option value="tactical">Tactical</option>
                <option value="special">Special Move</option>
              </select>
              <select
                value={newPuzzleDiff}
                onChange={(e) => setNewPuzzleDiff(e.target.value as ChessPuzzle['difficulty'])}
                className="bg-[#090717] border border-purple-300/20 rounded-xl px-3 py-2 text-sm text-white"
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>
            <input
              type="text"
              required
              value={newPuzzleTitle}
              onChange={(e) => setNewPuzzleTitle(e.target.value)}
              placeholder="Challenge Title"
              className="w-full bg-[#090717] border border-purple-300/20 rounded-xl px-3 py-2 text-sm text-white"
            />
            <input
              type="text"
              required
              value={newPuzzlePrompt}
              onChange={(e) => setNewPuzzlePrompt(e.target.value)}
              placeholder="Prompt (e.g. White to move and mate in 1)"
              className="w-full bg-[#090717] border border-purple-300/20 rounded-xl px-3 py-2 text-sm text-white"
            />
            <input
              type="text"
              required
              value={newPuzzleFen}
              onChange={(e) => setNewPuzzleFen(e.target.value)}
              placeholder="FEN Position"
              className="w-full bg-[#090717] border border-purple-300/20 rounded-xl px-3 py-2 text-xs font-mono-tabular text-white"
            />
            <input
              type="text"
              required
              value={newPuzzleSolution}
              onChange={(e) => setNewPuzzleSolution(e.target.value)}
              placeholder="Winning SAN move (e.g. Rd8#)"
              className="w-full bg-[#090717] border border-purple-300/20 rounded-xl px-3 py-2 text-sm font-mono-tabular text-white"
            />
            <input
              type="text"
              value={newPuzzleHint}
              onChange={(e) => setNewPuzzleHint(e.target.value)}
              placeholder="Hint"
              className="w-full bg-[#090717] border border-purple-300/20 rounded-xl px-3 py-2 text-sm text-white"
            />
            <input
              type="text"
              value={newPuzzleExp}
              onChange={(e) => setNewPuzzleExp(e.target.value)}
              placeholder="Solution Explanation"
              className="w-full bg-[#090717] border border-purple-300/20 rounded-xl px-3 py-2 text-sm text-white"
            />
            <button type="submit" className="w-full py-2.5 rounded-xl gold-glow-btn text-xs font-semibold">
              Publish Challenge
            </button>
          </form>

          <div className="lg:col-span-7 glass-panel rounded-2xl p-5 space-y-2 max-h-[520px] overflow-y-auto">
            {puzzles.map((p) => (
              <div
                key={p.id}
                className="rounded-xl bg-[#090717] border border-purple-300/15 p-3 flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-xs text-amber-300 capitalize">{p.kind} · {p.difficulty}</p>
                  <p className="text-sm font-semibold text-white">{p.title}</p>
                </div>
                <button
                  type="button"
                  onClick={() => deletePuzzle(p.id)}
                  aria-label={`Delete ${p.title}`}
                  className="p-2 rounded-lg hover:bg-rose-500/20 text-rose-300"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Reports Management */}
      {section === 'reports' && (
        <div className="glass-panel rounded-2xl p-5 space-y-3">
          {reports.length === 0 ? (
            <p className="text-sm text-slate-400">No user reports have been submitted.</p>
          ) : (
            reports.map((r) => (
              <div
                key={r.id}
                className="rounded-xl bg-[#090717] border border-purple-300/15 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <p className="text-xs text-amber-300 capitalize">
                    {r.category} · {r.reporterName} · {r.status}
                  </p>
                  <p className="text-sm font-semibold text-white">{r.subject}</p>
                  <p className="text-xs text-slate-300">{r.details}</p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => updateReportStatus(r.id, 'reviewing')}
                    className="px-3 py-1.5 rounded-lg bg-white/5 text-xs text-purple-200"
                  >
                    Mark Reviewing
                  </button>
                  <button
                    type="button"
                    onClick={() => updateReportStatus(r.id, 'resolved')}
                    className="px-3 py-1.5 rounded-lg bg-emerald-500/15 text-xs text-emerald-200"
                  >
                    Resolve
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Platform Settings */}
      {section === 'settings' && (
        <form onSubmit={saveSettings} className="glass-panel rounded-2xl p-6 max-w-2xl space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">Homepage Tagline</label>
            <input
              type="text"
              value={settings.siteTagline}
              onChange={(e) => setSettings({ ...settings, siteTagline: e.target.value })}
              className="w-full bg-[#090717] border border-purple-300/20 rounded-xl px-3.5 py-2.5 text-sm text-white"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">Daily Spotlight Banner Text</label>
            <input
              type="text"
              value={settings.motd}
              onChange={(e) => setSettings({ ...settings, motd: e.target.value })}
              className="w-full bg-[#090717] border border-purple-300/20 rounded-xl px-3.5 py-2.5 text-sm text-white"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">Default AI Difficulty</label>
            <select
              value={settings.defaultAiLevel}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  defaultAiLevel: e.target.value as PlatformSettings['defaultAiLevel'],
                })
              }
              className="w-full bg-[#090717] border border-purple-300/20 rounded-xl px-3.5 py-2.5 text-sm text-white"
            >
              <option value="beginner">Beginner</option>
              <option value="easy">Easy</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
              <option value="expert">Expert</option>
            </select>
          </div>

          <label className="flex items-center gap-2.5 text-sm text-slate-200">
            <input
              type="checkbox"
              checked={settings.registrationOpen}
              onChange={(e) => setSettings({ ...settings, registrationOpen: e.target.checked })}
              className="w-4 h-4 accent-amber-400"
            />
            Allow new player registrations
          </label>

          <button type="submit" className="px-6 py-2.5 rounded-xl gold-glow-btn text-sm font-semibold">
            Save Platform Settings
          </button>
        </form>
      )}
    </div>
  );
};
