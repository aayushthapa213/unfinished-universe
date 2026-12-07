/** CSS px position of a world anchor on screen. */
export interface AnchorScreen {
  x: number;
  y: number;
  scale: number;
  visible: boolean;
  /** Where the anchor sits on screen with the camera at its chapter's dwell pose (BLUEPRINT 3.5 dwell lock). */
  dwellX?: number;
  dwellY?: number;
}

export interface AnchorStore {
  get(id: string): AnchorScreen | undefined;
  set(id: string, a: AnchorScreen): void;
  /** Called by the writer once per rendered frame, after all `set` calls. Not per anchor. */
  notify(): void;
  subscribe(fn: () => void): () => void;
}

/** Mutable and non-reactive: world/camera writes (T5), ui/DomStage reads imperatively (T6). */
export function createAnchorStore(): AnchorStore {
  const anchors = new Map<string, AnchorScreen>();
  const listeners = new Set<() => void>();
  return {
    get: (id) => anchors.get(id),
    set: (id, a) => void anchors.set(id, a),
    notify: () => listeners.forEach((fn) => fn()),
    subscribe: (fn) => {
      listeners.add(fn);
      return () => void listeners.delete(fn);
    },
  };
}

export const anchorStore: AnchorStore = createAnchorStore();
