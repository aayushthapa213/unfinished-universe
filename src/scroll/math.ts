import type { Phase } from '../state';
import type { WorldLayout } from './layout';

export interface Location {
  /** Dwell chapter, or the nearer end of the travel segment. */
  chapterIndex: number;
  phase: Phase;
  /** dwell: 0..1 through the flat window. travel: 0..1 along the gap to the next chapter. */
  local: number;
}

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const smoothstep = (t: number) => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};

/** Scrollable distance: document height minus viewport height. */
export function scrollRange(totalLength: number, viewportH: number): number {
  return Math.max(0, (totalLength / 100) * viewportH - viewportH);
}

/** Spacer height in px from the cached viewport height (BLUEPRINT 3.4: px, not vh). */
export function spacerHeight(layout: WorldLayout, viewportH: number): number {
  return (layout.totalLength / 100) * viewportH;
}

export function progressFromScroll(scrollY: number, range: number): number {
  return range > 0 ? clamp01(scrollY / range) : 0;
}

export function scrollFromProgress(progress: number, range: number): number {
  return clamp01(progress) * range;
}

export function chapterIndexBySlug(slug: string, layout: WorldLayout): number {
  return layout.chapters.findIndex((c) => c.slug === slug);
}

export function locate(progress: number, layout: WorldLayout): Location {
  const p = clamp01(progress);
  const cs = layout.chapters;
  const last = cs.length - 1;
  for (let i = 0; i <= last; i++) {
    const c = cs[i]!;
    if (p < c.dwellStart) {
      // Travel from i-1 to i (before the first dwell: hold at the first chapter).
      if (i === 0) return { chapterIndex: 0, phase: 'travel', local: 0 };
      const prev = cs[i - 1]!;
      const local = (p - prev.dwellEnd) / (c.dwellStart - prev.dwellEnd);
      return { chapterIndex: local < 0.5 ? i - 1 : i, phase: 'travel', local };
    }
    if (p <= c.dwellEnd) {
      const span = c.dwellEnd - c.dwellStart;
      return { chapterIndex: i, phase: 'dwell', local: span > 0 ? (p - c.dwellStart) / span : 0 };
    }
  }
  return { chapterIndex: last, phase: 'travel', local: 1 };
}

export interface PathOptions {
  /** Curve parameter of each chapter's pose (differs from k/(n-1) when `via` points exist). */
  chapterU?: readonly number[];
  /** Reduced motion: snap to the nearest chapter's pose, no travel interpolation. */
  cut?: boolean;
}

export function pathUFromProgress(progress: number, layout: WorldLayout, opts: PathOptions = {}): number {
  const n = layout.chapters.length;
  const u = (k: number) => opts.chapterU?.[k] ?? (n > 1 ? k / (n - 1) : 0);
  const loc = locate(progress, layout);
  if (loc.phase === 'dwell' || opts.cut) return u(loc.chapterIndex);
  const last = n - 1;
  const p = clamp01(progress);
  // locate() put us in a gap; find its ends again (chapterIndex may be either end).
  let k = 0;
  while (k < last && p > layout.chapters[k]!.dwellEnd) k++;
  if (k === 0) return u(0); // before the first dwell
  if (p > layout.chapters[last]!.dwellEnd) return u(last); // after the last
  return u(k - 1) + (u(k) - u(k - 1)) * smoothstep(loc.local);
}

/** Share of a travel gap over which a chapter's text fades, at each end (BLUEPRINT 3.5). */
export const TEXT_FADE = 0.3;

/**
 * Opacity of chapter `i`'s world text at `progress` (BLUEPRINT 3.5): 1 inside its dwell, fading out over
 * the first 30% of the following travel and in over the last 30% of the preceding one, 0 elsewhere.
 * `cut` (reduced motion): no fades, the nearest chapter's text is shown and the rest is hidden.
 */
export function chapterOpacity(progress: number, layout: WorldLayout, i: number, cut = false): number {
  const cs = layout.chapters;
  const c = cs[i];
  if (!c) return 0;
  const p = clamp01(progress);
  if (cut) return locate(p, layout).chapterIndex === i ? 1 : 0;
  if (p >= c.dwellStart && p <= c.dwellEnd) return 1;
  if (p < c.dwellStart) {
    const prev = cs[i - 1];
    if (!prev) return 1; // before the first dwell
    return clamp01(((p - prev.dwellEnd) / (c.dwellStart - prev.dwellEnd) - (1 - TEXT_FADE)) / TEXT_FADE);
  }
  const next = cs[i + 1];
  if (!next) return 1; // after the last dwell
  return clamp01(1 - (p - c.dwellEnd) / (next.dwellStart - c.dwellEnd) / TEXT_FADE);
}

/** Scroll target for a chapter: its dwell centre. Throws on an unknown slug. */
export function scrollYForChapter(slug: string, layout: WorldLayout, range: number): number {
  const i = chapterIndexBySlug(slug, layout);
  if (i < 0) throw new Error(`unknown chapter slug: ${slug}`);
  return scrollFromProgress(layout.chapters[i]!.progress, range);
}

/**
 * Resize / iOS address bar (BLUEPRINT 3.4): recompute only on width change or a height change over
 * `threshold` px. Everything else keeps the cached viewport height.
 */
export function shouldRecompute(
  prev: { w: number; h: number },
  next: { w: number; h: number },
  threshold = 120,
): boolean {
  return prev.w !== next.w || Math.abs(prev.h - next.h) > threshold;
}
