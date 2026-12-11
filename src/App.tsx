import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { HomePage } from './components/HomePage';
import { Navbar } from './components/Navbar';
import type {
  AcademyLesson,
  AppTab,
  ChessPuzzle,
  GameId,
  PlatformSettings,
  UserProfile,
} from './types/chess';
import { apiFetch } from './utils/api';

const PlayView = lazy(() =>
  import('./components/PlayView').then((m) => ({ default: m.PlayView }))
);
const AcademyView = lazy(() =>
  import('./components/AcademyView').then((m) => ({ default: m.AcademyView }))
);
const PracticeView = lazy(() =>
  import('./components/PracticeView').then((m) => ({ default: m.PracticeView }))
);
const GamesHubView = lazy(() =>
  import('./components/GamesHubView').then((m) => ({ default: m.GamesHubView }))
);
const ChallengesView = lazy(() =>
  import('./components/ChallengesView').then((m) => ({ default: m.ChallengesView }))
);
const MultiplayerView = lazy(() =>
  import('./components/MultiplayerView').then((m) => ({ default: m.MultiplayerView }))
);
const ProfileAuthView = lazy(() =>
  import('./components/ProfileAuthView').then((m) => ({ default: m.ProfileAuthView }))
);
const SettingsView = lazy(() =>
  import('./components/SettingsView').then((m) => ({ default: m.SettingsView }))
);
const AdminDashboardView = lazy(() =>
  import('./components/AdminDashboardView').then((m) => ({ default: m.AdminDashboardView }))
);
const PlayerEntryView = lazy(() =>
  import('./components/PlayerEntryView').then((m) => ({ default: m.PlayerEntryView }))
);

const ENTRY_FLAG_KEY = 'chessmaster_entered_v1';

const RouteFallback: React.FC = () => (
  <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 flex items-center justify-center">
    <div className="glass-panel rounded-2xl px-6 py-4 text-sm text-amber-200 animate-pulse">
      Loading CHESSMASTER Arena...
    </div>
  </div>
);

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [user, setUser] = useState<UserProfile | null>(null);
  const [lessons, setLessons] = useState<AcademyLesson[]>([]);
  const [puzzles, setPuzzles] = useState<ChessPuzzle[]>([]);
  const [settings, setSettings] = useState<PlatformSettings>({
    siteTagline: 'LEARN. PRACTISE. THINK. MASTER CHESS.',
    motd: 'Daily puzzle unlocked: test your tactical vision in the Challenges Arena.',
    registrationOpen: true,
    defaultAiLevel: 'easy',
  });

  const [hasEnteredUsername, setHasEnteredUsername] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return Boolean(window.localStorage.getItem(ENTRY_FLAG_KEY));
    } catch {
      return false;
    }
  });
  const [pendingEntryTarget, setPendingEntryTarget] = useState<{
    tab: AppTab;
    playMode?: 'ai' | 'local' | 'online';
    gameId?: GameId;
  } | null>(null);

  const [playInitialMode, setPlayInitialMode] = useState<'ai' | 'local' | 'online'>('ai');
  const [selectedGameId, setSelectedGameId] = useState<GameId | null>(null);
  const [challengeFilter, setChallengeFilter] = useState<string>('all');
  const [roomDeepLink, setRoomDeepLink] = useState<string | null>(null);

  const loadContent = useCallback(() => {
    apiFetch<{ user: UserProfile }>('/api/me')
      .then((res) => {
        if (res.user) setUser(res.user);
      })
      .catch(() => {});

    apiFetch<{ lessons: AcademyLesson[] }>('/api/academy')
      .then((res) => {
        if (res.lessons?.length) {
          setLessons(res.lessons);
        } else {
          import('./data/curriculum').then((m) => setLessons(m.INITIAL_LESSONS));
        }
      })
      .catch(() => {
        import('./data/curriculum').then((m) => setLessons(m.INITIAL_LESSONS));
      });

    apiFetch<{ puzzles: ChessPuzzle[] }>('/api/challenges')
      .then((res) => {
        if (res.puzzles?.length) {
          setPuzzles(res.puzzles);
        } else {
          import('./data/challenges').then((m) => setPuzzles(m.INITIAL_PUZZLES));
        }
      })
      .catch(() => {
        import('./data/challenges').then((m) => setPuzzles(m.INITIAL_PUZZLES));
      });

    apiFetch<{ settings: PlatformSettings }>('/api/settings')
      .then((res) => {
        if (res.settings) setSettings(res.settings);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadContent();
    const params = new URLSearchParams(window.location.search);
    const roomParam = params.get('room');
    if (roomParam) {
      setRoomDeepLink(roomParam.toUpperCase());
      setActiveTab('multiplayer');
    }
  }, [loadContent]);

  const handleNavigate = (
    tab: AppTab,
    extra?: { challengeFilter?: string; playMode?: 'ai' | 'local' | 'online'; gameId?: GameId }
  ) => {
    // Player entry flow: OPEN CHESSMASTER (Homepage first) -> Click PLAY NOW / game -> Enter Username -> Continue -> Play!
    const requiresPlayEntry = tab === 'play' || tab === 'multiplayer' || tab === 'games';
    if (requiresPlayEntry && !hasEnteredUsername) {
      setPendingEntryTarget({
        tab,
        playMode: extra?.playMode,
        gameId: extra?.gameId,
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (extra?.playMode) {
      setPlayInitialMode(extra.playMode);
    }
    if (extra?.gameId !== undefined) {
      setSelectedGameId(extra.gameId);
    } else if (tab === 'games') {
      setSelectedGameId(null);
    }

    if (extra?.challengeFilter) {
      setChallengeFilter(extra.challengeFilter);
    } else if (tab === 'challenges') {
      setChallengeFilter('all');
    }

    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (pendingEntryTarget) {
    return (
      <Suspense fallback={<RouteFallback />}>
        <PlayerEntryView
          initialUsername={user?.username}
          onComplete={(updatedUser) => {
            if (updatedUser) setUser(updatedUser);
            setHasEnteredUsername(true);
            const target = pendingEntryTarget;
            setPendingEntryTarget(null);
            if (target.playMode) setPlayInitialMode(target.playMode);
            if (target.gameId !== undefined) setSelectedGameId(target.gameId);
            setActiveTab(target.tab);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      </Suspense>
    );
  }

  return (
    <div className="min-h-screen royal-canvas flex flex-col">
      <Navbar activeTab={activeTab} user={user} onNavigate={(t) => handleNavigate(t)} />

      <main className="flex-1">
        {activeTab === 'home' && (
          <HomePage user={user} settings={settings} onNavigate={handleNavigate} />
        )}

        <Suspense fallback={<RouteFallback />}>
          {activeTab === 'play' && (
            <PlayView
              user={user}
              settings={settings}
              initialMode={playInitialMode}
              onUserUpdated={setUser}
            />
          )}

          {activeTab === 'academy' && (
            lessons.length > 0 ? (
              <AcademyView lessons={lessons} user={user} onUserUpdated={setUser} />
            ) : (
              <RouteFallback />
            )
          )}

          {activeTab === 'practice' && (
            <PracticeView user={user} onUserUpdated={setUser} />
          )}

          {activeTab === 'games' && (
            <GamesHubView
              user={user}
              initialGameId={selectedGameId}
              onUserUpdated={setUser}
            />
          )}

          {activeTab === 'challenges' && (
            puzzles.length > 0 ? (
              <ChallengesView
                puzzles={puzzles}
                user={user}
                initialFilter={challengeFilter}
                onUserUpdated={setUser}
              />
            ) : (
              <RouteFallback />
            )
          )}

          {activeTab === 'multiplayer' && (
            <MultiplayerView user={user} initialRoomCode={roomDeepLink} />
          )}

          {activeTab === 'profile' && (
            <ProfileAuthView
              user={user}
              totalLessons={lessons.length || 32}
              totalPuzzles={puzzles.length || 16}
              onUserUpdated={setUser}
              onOpenAdmin={() => handleNavigate('admin')}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView onOpenAdmin={() => handleNavigate('admin')} />
          )}

          {activeTab === 'admin' && <AdminDashboardView onContentUpdated={loadContent} />}
        </Suspense>
      </main>

      <footer className="border-t border-purple-300/15 bg-[#060411]/90 py-8 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <span className="font-display font-bold text-amber-200 tracking-wider">CHESSMASTER</span>
            <span aria-hidden="true">·</span>
            <span>LEARN. PRACTISE. THINK. MASTER CHESS.</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <button type="button" onClick={() => handleNavigate('play')} className="hover:text-amber-300">
              Play Now
            </button>
            <button type="button" onClick={() => handleNavigate('academy')} className="hover:text-amber-300">
              Academy
            </button>
            <button type="button" onClick={() => handleNavigate('practice')} className="hover:text-amber-300">
              Practice
            </button>
            <button type="button" onClick={() => handleNavigate('games')} className="hover:text-amber-300">
              Games Hub
            </button>
            <button type="button" onClick={() => handleNavigate('challenges')} className="hover:text-amber-300">
              Challenges
            </button>
            <button type="button" onClick={() => handleNavigate('multiplayer')} className="hover:text-amber-300">
              Multiplayer
            </button>
            <button type="button" onClick={() => handleNavigate('profile')} className="hover:text-amber-300">
              Profile
            </button>
            <button type="button" onClick={() => handleNavigate('settings')} className="hover:text-amber-300">
              Settings
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
