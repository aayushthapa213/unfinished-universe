import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';

export type Xyz = readonly [number, number, number];

/**
 * One frame of the chapter 01 intro (T8). Camera and seed values are offsets from the 01 dwell pose and
 * the 01 seed rest position, so the end frame is all zeros and the world never needs to know the shot list.
 */
export interface IntroFrame {
  /** Added to the camera eye / target the path gives for the current scroll position. */
  eye: Xyz;
  target: Xyz;
  seed: {
    /** Added to the seed's 01 rest position. */
    offset: Xyz;
    /** Fraction of the viewport height; null = the chapter's own size. */
    size: number | null;
    opacity: number;
    /** The seed is at the blade: the red rim may run (T7 touch). */
    touch: boolean;
  };
  /** 0 = the first blade is still below the fog, 1 = risen. */
  bladeRise: number;
  /** 0 = letterbox closed (2.39:1), 1 = full frame. */
  bars: number;
  /** 0..1 fade of the name (h1), the meta line, and the rail / hint. */
  name: number;
  meta: number;
  hint: number;
}

export interface IntroState {
  /** Non-null while the intro plays (and on its first frame before the world is ready). */
  frame: IntroFrame | null;
  setFrame(f: IntroFrame | null): void;
}

/** Written by animation/intro. Read by world (camera rig, seed, 01 blade) with getState() inside useFrame. */
export const introStore = createStore<IntroState>((set) => ({
  frame: null,
  setFrame: (frame) => set({ frame }),
}));

export function useIntro<T>(selector: (s: IntroState) => T): T {
  return useStore(introStore, selector);
}
