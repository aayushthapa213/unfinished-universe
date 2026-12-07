import { progressStore } from '../state';
import { getDriverMetrics } from './driver';
import { WORLD_LAYOUT } from './layout';
import type { WorldLayout } from './layout';
import { chapterIndexBySlug, scrollYForChapter } from './math';
import { prefersReducedMotion } from './motion';

const CUT_FADE_MS = 250;
const HISTORY_DEBOUNCE_MS = 300;
/** BLUEPRINT 3.4: farther than this many chapters away is a cut, not a travel. */
const MAX_TRAVEL_CHAPTERS = 2;

export interface GoOptions {
  /** pushState (explicit navigation) vs replaceState. Default false. */
  push?: boolean;
  /** Jump without travel or fade. */
  instant?: boolean;
}

export interface ParsedHash {
  slug: string;
  /** Text after the first '/', e.g. 'buildmypc' for '#projects/buildmypc'. */
  sub?: string;
}

export function parseHash(hash: string, layout: WorldLayout = WORLD_LAYOUT): ParsedHash | null {
  const [slug, ...rest] = hash.replace(/^#/, '').split('/');
  if (!slug || chapterIndexBySlug(slug, layout) < 0) return null;
  const sub = rest.join('/');
  return sub ? { slug, sub } : { slug };
}

/** The cut-vs-travel rule (BLUEPRINT 3.4). */
export function transitionKind(from: number, to: number, reduced: boolean): 'cut' | 'fade-cut' | 'travel' {
  if (reduced) return 'cut';
  return Math.abs(to - from) > MAX_TRAVEL_CHAPTERS ? 'fade-cut' : 'travel';
}

let veil: ((visible: boolean) => void) | null = null;
/** The UI registers its veil here; navigation calls it around a fade-cut. */
export function setCutVeil(fn: ((visible: boolean) => void) | null): void {
  veil = fn;
}

function record(slug: string, push: boolean, sub?: string): void {
  const url = `#${slug}${sub ? `/${sub}` : ''}`;
  if (location.hash === url) return;
  if (push) history.pushState(null, '', url);
  else history.replaceState(null, '', url);
}

export function goToChapter(slug: string, opts: GoOptions = {}): void {
  const m = getDriverMetrics();
  if (!m) return;
  const to = chapterIndexBySlug(slug, m.layout);
  if (to < 0) return;
  const top = scrollYForChapter(slug, m.layout, m.range);
  const kind = opts.instant ? 'cut' : transitionKind(progressStore.getState().chapterIndex, to, prefersReducedMotion());
  record(slug, opts.push ?? false);
  if (kind === 'travel') {
    window.scrollTo({ top, behavior: 'smooth' });
  } else if (kind === 'cut' || !veil) {
    window.scrollTo({ top, behavior: 'instant' });
  } else {
    veil(true);
    window.setTimeout(() => {
      window.scrollTo({ top, behavior: 'instant' });
      veil?.(false);
    }, CUT_FADE_MS);
  }
}

/** '#projects', '#projects/buildmypc'. Instant scroll, no history entry. Returns the parse so the UI can open a panel for `sub`. */
export function openDeepLink(hash: string): ParsedHash | null {
  const parsed = parseHash(hash, getDriverMetrics()?.layout);
  if (parsed) goToChapter(parsed.slug, { instant: true });
  return parsed;
}

/**
 * Wires history and focus-follows-content. Keyboard scrolling stays native: no key handlers, no
 * wheel or touch listeners (BLUEPRINT 3.4, WCAG 2.1.4). Returns stop().
 */
export function startNavigation(): () => void {
  const onPop = () => {
    const parsed = parseHash(location.hash, getDriverMetrics()?.layout);
    if (parsed) goToChapter(parsed.slug, { push: false });
  };

  const onFocusIn = (e: FocusEvent) => {
    const m = getDriverMetrics();
    const section = e.target instanceof Element ? e.target.closest('section[id$="-section"]') : null;
    if (!m || !section) return;
    const slug = section.id.slice(0, -'-section'.length);
    const i = chapterIndexBySlug(slug, m.layout);
    if (i >= 0 && i !== progressStore.getState().chapterIndex) goToChapter(slug, { push: false });
  };

  // URL tracks the reading position: replaceState once settled inside a dwell, debounced.
  let timer = 0;
  const unsub = progressStore.subscribe((s, prev) => {
    if (s.settled === prev.settled && s.chapterIndex === prev.chapterIndex) return;
    clearTimeout(timer);
    if (!s.settled || s.phase !== 'dwell') return;
    timer = window.setTimeout(() => {
      const m = getDriverMetrics();
      const c = m?.layout.chapters[progressStore.getState().chapterIndex];
      if (!c) return;
      if (location.hash === c.anchor || location.hash.startsWith(`${c.anchor}/`)) return; // keep '#projects/buildmypc'
      history.replaceState(null, '', c.anchor);
    }, HISTORY_DEBOUNCE_MS);
  });

  window.addEventListener('popstate', onPop);
  document.addEventListener('focusin', onFocusIn);
  return () => {
    window.removeEventListener('popstate', onPop);
    document.removeEventListener('focusin', onFocusIn);
    unsub();
    clearTimeout(timer);
  };
}
