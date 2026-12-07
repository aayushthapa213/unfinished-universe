import { introStore, modeStore } from '../state';
import type { IntroFrame, Xyz } from '../state';
import { clamp01, lerp, seg, settle, smooth } from './ease';

/** NARRATIVE "01 The Beginning" shot list: six shots, 11.5 s. */
export const INTRO_SECONDS = 11.5;
export const INTRO_SESSION_KEY = 'uu:intro';
const READY_TIMEOUT_MS = 10_000;

/** Shot 6's end frame: the 01 dwell pose (progress 0.02), the seed at rest, everything shown. */
export const END_FRAME: IntroFrame = {
  eye: [0, 0, 0],
  target: [0, 0, 0],
  seed: { offset: [0, 0, 0], size: null, opacity: 1, touch: true },
  bladeRise: 1,
  bars: 1,
  name: 1,
  meta: 1,
  hint: 1,
};

type Key<V> = readonly [t: number, v: V];
const v3 = (a: Xyz, b: Xyz, k: number): Xyz => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

/** Piecewise ease-in-out between keys. Holds the first value before the first key and the last after the last. */
function track<V extends number | Xyz>(keys: readonly Key<V>[], t: number): V {
  const first = keys[0]!;
  if (t <= first[0]) return first[1];
  for (let i = 1; i < keys.length; i++) {
    const [t1, v1] = keys[i]!;
    const [t0, v0] = keys[i - 1]!;
    if (t <= t1) {
      const k = smooth((t - t0) / (t1 - t0));
      return (typeof v0 === 'number' ? lerp(v0, v1 as number, k) : v3(v0 as Xyz, v1 as Xyz, k)) as V;
    }
  }
  return keys[keys.length - 1]![1];
}

// Camera and seed offsets from the 01 dwell pose / seed rest (world units).
const EYE: Key<Xyz>[] = [
  [0, [3, -1, 8]], // 1 locked, wide
  [1.5, [3, -1, 8]],
  [3.5, [3, -0.9, 7.4]], // 2 slow push-in, 3%
  [6.0, [3, 0.2, 7.4]], // 3 tilt up following the blade
  [8.5, [5, 6, 14]], // 4 dolly out + crane up
  [10.5, [5.6, 6.4, 14.6]], // 5 hold, very slow drift
  [11.5, [0, 0, 0]], // 6 damped move to the dwell pose
];
const TARGET: Key<Xyz>[] = [
  [0, [0, 0.4, 0]],
  [1.5, [0, 0.4, 0]],
  [3.5, [0, 0.4, 0]],
  [6.0, [1, 3.6, 0]],
  [8.5, [3, 0.6, 0]],
  [10.5, [3.1, 0.7, 0]],
  [11.5, [0, 0, 0]],
];
const SEED: Key<Xyz>[] = [
  [0, [-3.5, -1.2, 0]], // 1 left of centre
  [1.5, [-3.5, -1.2, 0]],
  [2.5, [-2.4, -1.05, 0]], // 2 drifts right,
  [2.9, [-2.4, -1.05, 0]], // hesitates once,
  [3.5, [-1.5, -0.9, 0]],
  [6.0, [1.0, 1.5, 0]], // 3 with intent, past the blade edge
  [8.5, [0.3, 0.9, 0]], // 4 a tiny point in a large frame
  [10.5, [0, 0.25, 0]], // 5 rests just above the name
  [11.5, [0, 0, 0]], // 6 hovers on the path
];
/** The 01 seed size (seed/states.ts), so the last interpolated size meets the end frame's own. */
const REST_SIZE = 0.006;
const SIZE: Key<number>[] = [
  [0, 0.003],
  [3.5, 0.005],
  [6.0, 0.006],
  [8.5, 0.0035],
  [10.5, 0.005],
  [11.5, REST_SIZE],
];

/** The intro at `t` seconds. Pure; t at or past INTRO_SECONDS is exactly END_FRAME. */
export function introFrame(t: number): IntroFrame {
  if (t >= INTRO_SECONDS) return END_FRAME;
  const time = Math.max(0, t);
  return {
    eye: track(EYE, time),
    target: track(TARGET, time),
    seed: {
      offset: track(SEED, time),
      size: track(SIZE, time),
      opacity: smooth(seg(time, 0.2, 1.4)),
      touch: time >= 5.2,
    },
    bladeRise: settle(seg(time, 3.5, 5.1)),
    bars: smooth(seg(time, 8.5, 9.5)),
    name: clamp01(seg(time, 8.5, 9.1)),
    meta: clamp01(seg(time, 9.2, 9.8)),
    hint: smooth(seg(time, 10.5, 11.5)),
  };
}

export interface IntroSkipInputs {
  reducedMotion: boolean;
  /** `location.hash`. */
  hash: string;
  /** Slug a hash names, or null (scroll/parseHash). */
  hashSlug: string | null;
  mode: 'world' | 'document';
  /** The visitor has already seen the intro in this session. */
  seen: boolean;
  /** Browser restored a scrolled page. */
  scrollY: number;
}

/** True when the intro plays: world mode, motion allowed, at the top or `#beginning`, and not seen this session. */
export function shouldPlayIntro(i: IntroSkipInputs): boolean {
  if (i.mode !== 'world' || i.reducedMotion || i.seen || i.scrollY > 0) return false;
  return i.hashSlug === null ? i.hash.replace(/^#/, '') === '' : i.hashSlug === 'beginning';
}

/** "Final-semester BCA student · Kathmandu, Nepal": the profile's own two fields, nothing added. */
export const metaLine = (status: string, location: string): string => `${status} · ${location}`;

function sessionSeen(): boolean {
  try {
    return sessionStorage.getItem(INTRO_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}
function markSeen(): void {
  try {
    sessionStorage.setItem(INTRO_SESSION_KEY, '1');
  } catch {
    /* the intro may replay after a reload */
  }
}

/** Seen-this-session flag, read for the decision in the shell. */
export const introSeen = sessionSeen;

interface Run {
  stop(): void;
}
let run: Run | null = null;
export const introRunning = (): boolean => run !== null;

/** Writes the DOM-side values (letterbox, name, meta, hint) as CSS variables on <html>. */
function writeCss(f: IntroFrame | null): void {
  const el = document.documentElement;
  if (!f) {
    for (const k of ['bars', 'name', 'meta', 'hint']) el.style.removeProperty(`--intro-${k}`);
    delete el.dataset.intro;
    return;
  }
  el.dataset.intro = 'on';
  el.style.setProperty('--intro-bars', f.bars.toFixed(3));
  el.style.setProperty('--intro-name', f.name.toFixed(3));
  el.style.setProperty('--intro-meta', f.meta.toFixed(3));
  el.style.setProperty('--intro-hint', f.hint.toFixed(3));
}

function scrollKeys(e: KeyboardEvent): boolean {
  // Tab and modifiers are how keyboard visitors reach "Skip intro"; browser shortcuts are not input.
  return !(e.key === 'Tab' || e.key === 'Shift' || e.key === 'Control' || e.key === 'Alt' || e.key === 'Meta' || e.key === 'CapsLock' || e.ctrlKey || e.metaKey || e.altKey);
}

/**
 * Starts the intro. Frame 0 is shown at once; the clock starts when `ready()` first returns true (the world's
 * first frame), so loading never eats the 11.5 s. Locks scrolling (overflow hidden plus passive wheel/touch
 * listeners that end the intro), and any click or key (not Tab or modifiers) ends it at the end frame.
 * Sets modeStore.introDone and the session flag when it starts. Returns stop() (skips to the end frame).
 */
export function playIntro(ready: () => boolean = () => modeStore.getState().worldReady): () => void {
  skipIntro();
  markSeen();
  const doc = document.documentElement;
  const set = (f: IntroFrame | null) => {
    introStore.getState().setFrame(f);
    writeCss(f);
  };
  set(introFrame(0));
  doc.style.overflow = 'hidden';
  doc.style.overscrollBehavior = 'none';

  let raf = 0;
  let t0 = -1;
  const end = () => {
    cancelAnimationFrame(raf);
    off();
    run = null;
    doc.style.removeProperty('overflow');
    doc.style.removeProperty('overscroll-behavior');
    set(null);
    modeStore.getState().setIntroDone(true);
  };
  const onKey = (e: KeyboardEvent) => {
    if (scrollKeys(e)) end();
  };
  const onInput = () => end();
  const opts = { passive: true } as const;
  const off = () => {
    window.removeEventListener('wheel', onInput);
    window.removeEventListener('touchmove', onInput);
    window.removeEventListener('pointerdown', onInput);
    window.removeEventListener('keydown', onKey);
  };
  window.addEventListener('wheel', onInput, opts);
  window.addEventListener('touchmove', onInput, opts);
  window.addEventListener('pointerdown', onInput, opts);
  window.addEventListener('keydown', onKey, opts);

  let first = -1;
  const tick = (now: number) => {
    if (first < 0) first = now;
    // The world never became ready (chunk failed, no frames): hand the page back rather than stay locked.
    if (t0 < 0 && now - first > READY_TIMEOUT_MS) return end();
    if (ready()) {
      if (t0 < 0) t0 = now;
      const t = (now - t0) / 1000;
      if (t >= INTRO_SECONDS) return end();
      set(introFrame(t));
    }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  run = { stop: end };
  modeStore.getState().setIntroDone(false);
  return end;
}

/** Ends a running intro at its end frame. No-op when none runs. */
export function skipIntro(): void {
  run?.stop();
}
