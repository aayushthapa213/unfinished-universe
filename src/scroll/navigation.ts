import { progressStore } from '../state';
import { getDriverMetrics } from './driver';
import { WORLD_LAYOUT } from './layout';
import type { WorldLayout } from './layout';
import { chapterIndexBySlug, scrollFromProgress, scrollYForChapter } from './math';
import { prefersReducedMotion } from './motion';
import { gateSlugs, gateStops } from './substops';

const CUT_FADE_MS = 250;
const HISTORY_DEBOUNCE_MS = 300;
/** BLUEPRINT 3.4: farther than this many chapters away is a cut, not a travel. */
const MAX_TRAVEL_CHAPTERS = 2;

export interface GoOptions {
  /** pushState (explicit navigation) vs replaceState. Default false. */
  push?: boolean;
  /** Jump without travel or fade. */
  instant?: boolean;
  /** Text after the first '/', kept in the URL ('#projects/buildmypc'). */
  sub?: string;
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
  record(slug, opts.push ?? false, opts.sub);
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

/**
 * Scrolls to the camera sub-stop of a project's gate in 06 (T9). Does not touch the URL. No-op when the slug
 * is not a gate or the page is already at the stop.
 */
export function goToGate(slug: string, opts: { instant?: boolean } = {}): void {
  const m = getDriverMetrics();
  const slugs = gateSlugs();
  const i = slugs.indexOf(slug);
  if (!m || i < 0) return;
  const top = scrollFromProgress(gateStops(slugs.length)[i]!, m.range);
  if (Math.abs(window.scrollY - top) < 2) return;
  window.scrollTo({ top, behavior: opts.instant || prefersReducedMotion() ? 'instant' : 'smooth' });
}

/** '#projects', '#projects/buildmypc'. Instant scroll, no history entry; a project hash lands at its gate. Returns the parse so the UI can open a panel for `sub`. */
export function openDeepLink(hash: string): ParsedHash | null {
  const parsed = parseHash(hash, getDriverMetrics()?.layout);
  if (!parsed) return null;
  goToChapter(parsed.slug, { instant: true, sub: parsed.sub });
  if (parsed.slug === 'projects' && parsed.sub) goToGate(parsed.sub, { instant: true });
  return parsed;
}

/**
 * Wires history and focus-follows-content. Keyboard scrolling stays native: no key handlers, no
 * wheel or touch listeners (BLUEPRINT 3.4, WCAG 2.1.4). Returns stop().
 */
export function startNavigation(): () => void {
  const onPop = () => {
    const m = getDriverMetrics();
    const parsed = parseHash(location.hash, m?.layout);
    if (!parsed) return;
    // Back from a project panel to '#projects' (or between projects) stays where the camera is.
    if (m && m.layout.chapters[progressStore.getState().chapterIndex]?.slug === parsed.slug) {
      if (parsed.slug === 'projects' && parsed.sub) goToGate(parsed.sub);
      return;
    }
    goToChapter(parsed.slug, { push: false, sub: parsed.sub });
    if (parsed.slug === 'projects' && parsed.sub) goToGate(parsed.sub, { instant: true });
  };

  const onFocusIn = (e: FocusEvent) => {
    const m = getDriverMetrics();
    const section = e.target instanceof Element ? e.target.closest('section[id$="-section"]') : null;
    if (!m || !section) return;
    // A gate plate (T9): the world comes to that gate's sub-stop.
    const gate = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-gate]')?.dataset.gate : undefined;
    if (gate) {
      goToGate(gate);
      return;
    }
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

  // The world owns its scroll position: Back from a project panel must not jump to the scroll the entry
  // was stored with (after Next / Previous that is another gate).
  const restoration = history.scrollRestoration;
  history.scrollRestoration = 'manual';
  window.addEventListener('popstate', onPop);
  document.addEventListener('focusin', onFocusIn);
  return () => {
    history.scrollRestoration = restoration;
    window.removeEventListener('popstate', onPop);
    document.removeEventListener('focusin', onFocusIn);
    unsub();
    clearTimeout(timer);
  };
}
