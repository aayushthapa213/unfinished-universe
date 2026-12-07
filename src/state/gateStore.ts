import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';

export interface GateState {
  /** Slug of the gate under the pointer or holding keyboard focus (T9). The 3D gate lifts and its rim brightens. */
  hot: string | null;
  /** Slug of the open project panel, mirrored from the URL by the shell. The camera eases into that gate. */
  opened: string | null;
  setHot(slug: string | null): void;
  setOpened(slug: string | null): void;
}

/** Gate interaction handle: written by ui (GatePlates, App), read by world (camera rig, 06 place) with getState(). */
export const gateStore = createStore<GateState>((set) => ({
  hot: null,
  opened: null,
  setHot: (hot) => set((s) => (s.hot === hot ? s : { hot })),
  setOpened: (opened) => set((s) => (s.opened === opened ? s : { opened })),
}));

export function useGate<T>(selector: (s: GateState) => T): T {
  return useStore(gateStore, selector);
}

/**
 * anchorStore keys of a gate's screen bounds (bottom-left and top-right of the opening). The 06 place
 * writes them, GatePlates sizes the hotspot proxy from them. One naming rule, shared through state.
 */
export const gateBoundsKeys = (slug: string): [min: string, max: string] => [`projects.bounds.${slug}.min`, `projects.bounds.${slug}.max`];
