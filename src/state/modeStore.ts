import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';

/** `document` is the lite / fallback layout. */
export type RenderMode = 'world' | 'document';
/** 0 = no WebGL, or a software renderer. */
export type Tier = 0 | 1 | 2 | 3;
/** Why the shell is in document mode or lost the world, for WorldNotice. `context-lost`: WebGL context lost (T5). */
export type Notice = 'software' | 'world-failed' | 'context-lost' | null;
export type SavedChoice = 'lite' | 'world';

export interface ModeState {
  mode: RenderMode;
  tier: Tier;
  reducedMotion: boolean;
  /** The visitor picked Lite (saved choice). */
  userLite: boolean;
  introDone: boolean;
  /** Set by the world once it has rendered; the layout switches to `world` only then (T5/T6). */
  worldReady: boolean;
  notice: Notice;
  setMode(mode: RenderMode): void;
  setTier(t: Tier): void;
  setUserLite(v: boolean): void;
  setReducedMotion(v: boolean): void;
  setIntroDone(v: boolean): void;
  setWorldReady(v: boolean): void;
  setNotice(n: Notice): void;
}

const KEY = 'uu:mode';

/** Safari private mode and blocked storage throw; a missing saved choice is not an error. */
export function readSavedChoice(storage: Pick<Storage, 'getItem'> | undefined = safeStorage()): SavedChoice | null {
  try {
    const v = storage?.getItem(KEY);
    return v === 'lite' || v === 'world' ? v : null;
  } catch {
    return null;
  }
}

export function saveChoice(choice: SavedChoice, storage: Pick<Storage, 'setItem'> | undefined = safeStorage()): void {
  try {
    storage?.setItem(KEY, choice);
  } catch {
    /* choice lives for this page only */
  }
}

function safeStorage(): Storage | undefined {
  try {
    return typeof localStorage === 'undefined' ? undefined : localStorage;
  } catch {
    return undefined;
  }
}

export const modeStore = createStore<ModeState>((set, get) => ({
  mode: 'document',
  tier: 0,
  reducedMotion: false,
  userLite: false,
  introDone: false,
  worldReady: false,
  notice: null,
  setMode: (mode) => set({ mode }),
  setTier: (tier) => set({ tier }),
  /** Persists the choice. "3D" with tier 0 means "try 3D anyway": the tier is lifted to 1. */
  setUserLite: (userLite) => {
    saveChoice(userLite ? 'lite' : 'world');
    const tier = userLite ? get().tier : get().tier === 0 ? 1 : get().tier;
    set({ userLite, tier, mode: userLite ? 'document' : 'world', notice: null });
  },
  setReducedMotion: (reducedMotion) => set({ reducedMotion }),
  setIntroDone: (introDone) => set({ introDone }),
  setWorldReady: (worldReady) => set({ worldReady }),
  setNotice: (notice) => set({ notice }),
}));

export function useMode<T>(selector: (s: ModeState) => T): T {
  return useStore(modeStore, selector);
}
