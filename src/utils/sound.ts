import type { SoundPreferences } from '../types/chess';

const STORAGE_KEY = 'chessmaster_sound_prefs_v1';

const DEFAULT_PREFS: SoundPreferences = {
  muted: false,
  volume: 0.7,
  buttonFx: true,
  reducedMotion: false,
  boardTheme: 'royal',
};

function loadInitialPrefs(): SoundPreferences {
  if (typeof window === 'undefined') return { ...DEFAULT_PREFS };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    const parsed = JSON.parse(raw) as Partial<SoundPreferences>;
    return {
      muted: typeof parsed.muted === 'boolean' ? parsed.muted : DEFAULT_PREFS.muted,
      volume: typeof parsed.volume === 'number' ? Math.max(0, Math.min(1, parsed.volume)) : DEFAULT_PREFS.volume,
      buttonFx: typeof parsed.buttonFx === 'boolean' ? parsed.buttonFx : DEFAULT_PREFS.buttonFx,
      reducedMotion:
        typeof parsed.reducedMotion === 'boolean' ? parsed.reducedMotion : DEFAULT_PREFS.reducedMotion,
      boardTheme:
        parsed.boardTheme === 'midnight' || parsed.boardTheme === 'obsidian' || parsed.boardTheme === 'royal'
          ? parsed.boardTheme
          : DEFAULT_PREFS.boardTheme,
    };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

let prefs: SoundPreferences = loadInitialPrefs();
let audioCtx: AudioContext | null = null;
const listeners = new Set<(next: SoundPreferences) => void>();

function savePrefs() {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage quota errors
    }
  }
  listeners.forEach((cb) => cb({ ...prefs }));
}

export function subscribeSoundPreferences(cb: (next: SoundPreferences) => void): () => void {
  listeners.add(cb);
  cb({ ...prefs });
  return () => {
    listeners.delete(cb);
  };
}

export function getSoundPreferences(): SoundPreferences {
  return { ...prefs };
}

export function updateSoundPreferences(patch: Partial<SoundPreferences>) {
  prefs = {
    ...prefs,
    ...patch,
    volume: patch.volume !== undefined ? Math.max(0, Math.min(1, patch.volume)) : prefs.volume,
  };
  savePrefs();
}

function getCtx(): AudioContext | null {
  if (prefs.muted || prefs.volume <= 0.01 || typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function setSoundMuted(value: boolean) {
  updateSoundPreferences({ muted: value });
}

export function isSoundMuted(): boolean {
  return prefs.muted;
}

export function playButtonClickSound() {
  if (!prefs.buttonFx) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const vol = prefs.volume * 0.07;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(520, now);
  osc.frequency.exponentialRampToValueAtTime(340, now + 0.032);
  gain.gain.setValueAtTime(vol, now);
  gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.036);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.04);
}

export function playMoveSound(kind: 'move' | 'capture' | 'check' | 'checkmate' | 'win' | 'error' = 'move') {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const v = prefs.volume;

  if (kind === 'move') {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.065);
    gain.gain.setValueAtTime(0.18 * v, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  } else if (kind === 'capture') {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(195, now);
    osc.frequency.exponentialRampToValueAtTime(70, now + 0.11);
    gain.gain.setValueAtTime(0.2 * v, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.125);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  } else if (kind === 'check') {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, now);
    osc.frequency.setValueAtTime(880, now + 0.075);
    gain.gain.setValueAtTime(0.18 * v, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.27);
  } else if (kind === 'checkmate' || kind === 'win') {
    const notes = kind === 'checkmate' ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      o.connect(g);
      g.connect(ctx.destination);
      const t = now + idx * 0.085;
      o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.16 * v, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      o.start(t);
      o.stop(t + 0.32);
    });
  } else {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(170, now);
    osc.frequency.linearRampToValueAtTime(125, now + 0.14);
    gain.gain.setValueAtTime(0.15 * v, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }
}
