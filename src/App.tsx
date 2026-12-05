import React, { useCallback, useEffect, useState } from 'react';
import { AcademyView } from './components/AcademyView';
import { AdminDashboardView } from './components/AdminDashboardView';
import { ChallengesView } from './components/ChallengesView';
import { GamesHubView } from './components/GamesHubView';
import { HomePage } from './components/HomePage';
import { MultiplayerView } from './components/MultiplayerView';
import { Navbar } from './components/Navbar';
import { PlayerEntryView } from './components/PlayerEntryView';
import { PlayView } from './components/PlayView';
import { PracticeView } from './components/PracticeView';
import { ProfileAuthView } from './components/ProfileAuthView';
import { SettingsView } from './components/SettingsView';
import { INITIAL_PUZZLES } from './data/challenges';
import { INITIAL_LESSONS } from './data/curriculum';
import type {
  AcademyLesson,
  AppTab,
  ChessPuzzle,
  GameId,
  PlatformSettings,
  UserProfile,
} from './types/chess';
import { apiFetch } from './utils/api';

const ENTRY_FLAG_KEY = 'chessmaster_entered_v1';

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [user, setUser] = useState<UserProfile | null>(null);
  const [lessons, setLessons] = useState<AcademyLesson[]>(INITIAL_LESSONS);
  const [puzzles, setPuzzles] = useState<ChessPuzzle[]>(INITIAL_PUZZLES);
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
        if (res.lessons?.length) setLessons(res.lessons);
      })
      .catch(() => {});

    apiFetch<{ puzzles: ChessPuzzle[] }>('/api/challenges')
      .then((res) => {
        if (res.puzzles?.length) setPuzzles(res.puzzles);
      })
      .catch(() => {});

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
    );
  }

  return (
    <div className="min-h-screen royal-canvas flex flex-col">
      <Navbar activeTab={activeTab} user={user} onNavigate={(t) => handleNavigate(t)} />

      <main className="flex-1">
        {activeTab === 'home' && (
          <HomePage user={user} settings={settings} onNavigate={handleNavigate} />
        )}

        {activeTab === 'play' && (
          <PlayView
            user={user}
            settings={settings}
            initialMode={playInitialMode}
            onUserUpdated={setUser}
          />
        )}

        {activeTab === 'academy' && (
          <AcademyView lessons={lessons} user={user} onUserUpdated={setUser} />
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
          <ChallengesView
            puzzles={puzzles}
            user={user}
            initialFilter={challengeFilter}
            onUserUpdated={setUser}
          />
        )}

        {activeTab === 'multiplayer' && (
          <MultiplayerView user={user} initialRoomCode={roomDeepLink} />
        )}

        {activeTab === 'profile' && (
          <ProfileAuthView
            user={user}
            totalLessons={lessons.length}
            totalPuzzles={puzzles.length}
            onUserUpdated={setUser}
            onOpenAdmin={() => handleNavigate('admin')}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView onOpenAdmin={() => handleNavigate('admin')} />
        )}

        {activeTab === 'admin' && <AdminDashboardView onContentUpdated={loadContent} />}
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
