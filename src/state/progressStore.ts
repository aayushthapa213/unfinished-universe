import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';

export type Phase = 'dwell' | 'travel';

export interface ProgressState {
  /** 0..1, document scroll position. */
  progress: number;
  /** Progress per second, smoothed. */
  velocity: number;
  /** Nearest chapter, 0-based. */
  chapterIndex: number;
  phase: Phase;
  /** Camera path parameter 0..1 after the dwell remap (BLUEPRINT 3.3). */
  pathU: number;
  /** No scroll input for 150 ms. */
  settled: boolean;
}

export const INITIAL_PROGRESS: ProgressState = {
  progress: 0,
  velocity: 0,
  chapterIndex: 0,
  phase: 'dwell',
  pathU: 0,
  settled: true,
};

/** Written only by scroll/driver. World reads it with getState() inside useFrame. */
export const progressStore = createStore<ProgressState>(() => INITIAL_PROGRESS);

export function useProgress<T>(selector: (s: ProgressState) => T): T {
  return useStore(progressStore, selector);
}
