import { Bell, Eye, Palette, Shield, Sliders, Volume2, VolumeX } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import type { BoardTheme, SoundPreferences } from '../types/chess';
import {
  getSoundPreferences,
  playButtonClickSound,
  playMoveSound,
  subscribeSoundPreferences,
  updateSoundPreferences,
} from '../utils/sound';

interface SettingsViewProps {
  onOpenAdmin: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ onOpenAdmin }) => {
  const [prefs, setPrefs] = useState<SoundPreferences>(getSoundPreferences);

  useEffect(() => subscribeSoundPreferences(setPrefs), []);

  const themes: Array<{ id: BoardTheme; name: string; desc: string }> = [
    { id: 'royal', name: 'Royal Gold & Plum', desc: 'Warm maple squares paired with deep imperial violet wood' },
    { id: 'midnight', name: 'Midnight Indigo', desc: 'Cool slate-silver squares with deep midnight navy trim' },
    { id: 'obsidian', name: 'Obsidian Violet', desc: 'Smoky amethyst squares with luminous neon-violet edging' },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="space-y-1">
        <p className="text-xs font-medium text-amber-300">Audio, Visuals & 3D Board Preferences</p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">Settings</h1>
      </div>

      {/* Sound & Volume Settings */}
      <section className="glass-panel rounded-2xl p-6 space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {prefs.muted ? (
              <VolumeX className="w-5 h-5 text-slate-400" />
            ) : (
              <Volume2 className="w-5 h-5 text-amber-300" />
            )}
            <h2 className="font-display text-xl font-bold text-white">Sound & Audio Feedback</h2>
          </div>

          <button
            type="button"
            onClick={() => {
              const next = !prefs.muted;
              updateSoundPreferences({ muted: next });
              if (!next) playMoveSound('move');
            }}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${
              prefs.muted
                ? 'bg-rose-500/20 border border-rose-400/35 text-rose-200'
                : 'gold-glow-btn'
            }`}
          >
            {prefs.muted ? 'Sound Muted' : 'Sound Enabled'}
          </button>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-xs sm:text-sm">
            <label htmlFor="volume-slider" className="text-slate-200 font-medium">
              Master Volume
            </label>
            <span className="font-mono-tabular text-amber-300">{Math.round(prefs.volume * 100)}%</span>
          </div>
          <input
            id="volume-slider"
            type="range"
            min={0}
            max={100}
            value={Math.round(prefs.volume * 100)}
            onChange={(e) => updateSoundPreferences({ volume: Number(e.target.value) / 100, muted: false })}
            className="w-full accent-amber-400 cursor-pointer"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-purple-300/15">
          <div>
            <p className="text-sm font-medium text-white">Button & UI Interaction Sounds</p>
            <p className="text-xs text-slate-400">Play subtle audio cues when clicking navigation or drill buttons.</p>
          </div>
          <input
            type="checkbox"
            checked={prefs.buttonFx}
            onChange={(e) => {
              updateSoundPreferences({ buttonFx: e.target.checked });
              if (e.target.checked) playButtonClickSound();
            }}
            className="w-4 h-4 accent-amber-400 cursor-pointer"
          />
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          <span className="text-xs text-slate-400 self-center mr-1">Test Audio:</span>
          {(['move', 'capture', 'check', 'checkmate'] as const).map((kind) => (
            <button
              key={kind}
              type="button"
              onClick={() => playMoveSound(kind)}
              className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-purple-300/20 text-xs capitalize text-slate-200 inline-flex items-center gap-1"
            >
              <Bell className="w-3 h-3 text-amber-300" />
              {kind}
            </button>
          ))}
        </div>
      </section>

      {/* 3D Board Finish & Motion */}
      <section className="glass-panel rounded-2xl p-6 space-y-5">
        <div className="flex items-center gap-2.5">
          <Palette className="w-5 h-5 text-amber-300" />
          <h2 className="font-display text-xl font-bold text-white">3D Chessboard Finish</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {themes.map((t) => {
            const active = prefs.boardTheme === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  playButtonClickSound();
                  updateSoundPreferences({ boardTheme: t.id });
                }}
                className={`p-4 rounded-xl border text-left transition-colors ${
                  active
                    ? 'bg-amber-400/15 border-amber-300/50 text-white'
                    : 'bg-[#090717] border-purple-300/15 text-slate-300 hover:border-amber-300/35'
                }`}
              >
                <p className="font-semibold text-sm text-amber-200">{t.name}</p>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">{t.desc}</p>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-purple-300/15">
          <div className="flex items-start gap-2.5">
            <Eye className="w-4 h-4 text-purple-300 mt-0.5 shrink-0" />
            <div>
              <p className="text-sm font-medium text-white">Reduced 3D Motion</p>
              <p className="text-xs text-slate-400">
                Snap 3D piece moves and camera presets instantly without motion sweep.
              </p>
            </div>
          </div>
          <input
            type="checkbox"
            checked={prefs.reducedMotion}
            onChange={(e) => updateSoundPreferences({ reducedMotion: e.target.checked })}
            className="w-4 h-4 accent-amber-400 cursor-pointer"
          />
        </div>
      </section>

      {/* Platform Administration Access */}
      <section className="glass-panel rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <Sliders className="w-5 h-5 text-amber-300 mt-0.5 shrink-0" />
          <div>
            <h2 className="font-display text-lg font-bold text-white">Content & Platform Management</h2>
            <p className="text-xs text-slate-400">
              Manage Academy lessons, tactical puzzles, user feedback reports, and platform settings.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenAdmin}
          className="px-4 py-2.5 rounded-xl purple-glow-btn text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <Shield className="w-4 h-4 text-amber-300" />
          Open Admin Console
        </button>
      </section>
    </div>
  );
};
