import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';

/** A world position (x grows along the causeway). */
export interface SeedPoint {
  x: number;
  y: number;
  z: number;
}

/** T8 (intro) drives the seed through this. Fields left out keep the chapter's own value. */
export interface SeedOverride {
  /** Seed size as a fraction of the viewport height (CREATIVE-DIRECTION 5: 0.004..0.015). */
  size?: number;
  /** 0..1, seed and halo. */
  opacity?: number;
}

export interface SeedState {
  /** 'auto': the seed sits where its chapter state puts it. A point: it moves there (settle). */
  target: 'auto' | SeedPoint;
  override: SeedOverride | null;
  /** Project slug of the gate in focus at 06 (T9). null: the first gate. */
  focus: string | null;
  setTarget(t: 'auto' | SeedPoint): void;
  setOverride(o: SeedOverride | null): void;
  setFocus(slug: string | null): void;
}

/**
 * The seed handle (T7). Written by animation (T8 intro) and ui (T9 gateway focus), read by world/seed
 * with getState() inside useFrame. Keystone screen positions are anchorStore keys `projects.keystone.<slug>`.
 */
export const seedStore = createStore<SeedState>((set) => ({
  target: 'auto',
  override: null,
  focus: null,
  setTarget: (target) => set({ target }),
  setOverride: (override) => set({ override }),
  setFocus: (focus) => set({ focus }),
}));

export function useSeed<T>(selector: (s: SeedState) => T): T {
  return useStore(seedStore, selector);
}
