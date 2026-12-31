import { create } from 'zustand';
import type { AccentKey, BgPreset, DensityMode, ThemeMode, UserSettings } from '../types/entities';

const STORAGE_KEY = 'selfstudy_appearance_v1';

interface ThemeState {
  theme: ThemeMode;
  accent: AccentKey;
  bgPreset: BgPreset;
  density: DensityMode;
  locale: 'vi' | 'en';
  audioAutoplay: boolean;
  audioSpeed: number;
  setAppearance: (partial: Partial<Pick<ThemeState, 'theme' | 'accent' | 'bgPreset' | 'density' | 'locale'>>) => void;
  setAudioPrefs: (partial: Partial<Pick<ThemeState, 'audioAutoplay' | 'audioSpeed'>>) => void;
  hydrateFromUserSettings: (settings: UserSettings | null | undefined) => void;
  resetToDefault: () => void;
}

function loadInitial(): Pick<ThemeState, 'theme' | 'accent' | 'bgPreset' | 'density' | 'locale'> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ThemeState>;
      return {
        theme: parsed.theme ?? 'light',
        accent: parsed.accent ?? 'teal',
        bgPreset: parsed.bgPreset ?? 'warm',
        density: parsed.density ?? 'comfortable',
        locale: parsed.locale ?? 'vi',
      };
    }
  } catch {
    // ignore storage errors
  }
  return { theme: 'light', accent: 'teal', bgPreset: 'warm', density: 'comfortable', locale: 'vi' };
}

export function applyThemeToDom(state: Pick<ThemeState, 'theme' | 'accent' | 'bgPreset' | 'density'>) {
  const root = document.documentElement;
  const prefersDark =
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches;
  const resolved = state.theme === 'system' ? (prefersDark ? 'dark' : 'light') : state.theme;
  root.setAttribute('data-theme', resolved);
  root.classList.toggle('dark', resolved === 'dark');
  root.setAttribute('data-accent', state.accent);
  root.setAttribute('data-bg', state.bgPreset);
  root.setAttribute('data-density', state.density);
}

function persist(state: Pick<ThemeState, 'theme' | 'accent' | 'bgPreset' | 'density' | 'locale'>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

const init = typeof window !== 'undefined'
  ? loadInitial()
  : { theme: 'light' as const, accent: 'teal' as const, bgPreset: 'warm' as const, density: 'comfortable' as const, locale: 'vi' as const };

export const useThemeStore = create<ThemeState>((set, get) => ({
  ...init,
  audioAutoplay: true,
  audioSpeed: 1.0,
  setAppearance: (partial) => {
    const next = {
      theme: partial.theme ?? get().theme,
      accent: partial.accent ?? get().accent,
      bgPreset: partial.bgPreset ?? get().bgPreset,
      density: partial.density ?? get().density,
      locale: partial.locale ?? get().locale,
    };
    set(next);
    persist(next);
    applyThemeToDom(next);
  },
  setAudioPrefs: (partial) => set(partial),
  hydrateFromUserSettings: (s) => {
    if (!s) return;
    const next = {
      theme: (s.theme as ThemeMode) || 'system',
      accent: (s.accent as AccentKey) || 'teal',
      bgPreset: (s.bgPreset as BgPreset) || 'warm',
      density: (s.density as DensityMode) || 'comfortable',
      locale: (s.locale as 'vi' | 'en') || 'vi',
    };
    set({
      ...next,
      audioAutoplay: s.audioAutoplay ?? true,
      audioSpeed: s.audioSpeed ?? 1.0,
    });
    persist(next);
    applyThemeToDom(next);
  },
  resetToDefault: () => {
    const defaults = {
      theme: 'light' as const,
      accent: 'teal' as const,
      bgPreset: 'warm' as const,
      density: 'comfortable' as const,
      locale: 'vi' as const,
    };
    set(defaults);
    persist(defaults);
    applyThemeToDom(defaults);
  },
}));
