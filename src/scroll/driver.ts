import { progressStore } from '../state';
import type { WorldLayout } from './layout';
import { locate, pathUFromProgress, progressFromScroll, scrollFromProgress, shouldRecompute } from './math';
import { prefersReducedMotion } from './motion';

const SETTLE_MS = 150;
const RESIZE_DEBOUNCE_MS = 150;
const VELOCITY_SMOOTHING = 0.25;

export interface DriverMetrics {
  layout: WorldLayout;
  /** Cached viewport height: only changes on a real resize, not on iOS address-bar animation. */
  viewportH: number;
  range: number;
}

export interface DriverOptions {
  /** Called with the new cached viewport height before range is re-read, so the owner of the spacer can resize it. */
  onViewport?: (viewportH: number) => void;
  /** Optional curve parameters per chapter (see pathUFromProgress). */
  chapterU?: readonly number[];
}

let current: DriverMetrics | null = null;
/** Metrics of the running driver, for navigation and the spacer owner. Null when stopped. */
export const getDriverMetrics = (): DriverMetrics | null => current;

/** The only writer of progressStore. Passive scroll listener, coalesced into one rAF per frame. */
export function startScrollDriver(layout: WorldLayout, opts: DriverOptions = {}): () => void {
  const root = document.documentElement;
  let size = { w: window.innerWidth, h: window.innerHeight };
  const metrics: DriverMetrics = { layout, viewportH: size.h, range: 0 };
  current = metrics;

  const readRange = () => {
    metrics.range = Math.max(0, root.scrollHeight - metrics.viewportH);
  };
  readRange();

  let raf = 0;
  let settleTimer = 0;
  let resizeTimer = 0;
  let lastP = progressFromScroll(window.scrollY, metrics.range);
  let lastT = performance.now();
  let velocity = 0;

  const update = (now: number) => {
    raf = 0;
    const progress = progressFromScroll(window.scrollY, metrics.range);
    const dt = (now - lastT) / 1000;
    if (dt > 0) velocity += ((progress - lastP) / dt - velocity) * VELOCITY_SMOOTHING;
    lastP = progress;
    lastT = now;
    const loc = locate(progress, layout);
    progressStore.setState({
      progress,
      velocity,
      chapterIndex: loc.chapterIndex,
      phase: loc.phase,
      pathU: pathUFromProgress(progress, layout, { chapterU: opts.chapterU, cut: prefersReducedMotion() }),
      settled: false,
    });
  };

  const settle = () => {
    settleTimer = 0;
    velocity = 0;
    progressStore.setState({ velocity: 0, settled: true });
  };

  const onScroll = () => {
    if (!raf) raf = requestAnimationFrame(update);
    clearTimeout(settleTimer);
    settleTimer = window.setTimeout(settle, SETTLE_MS);
  };

  const recompute = () => {
    resizeTimer = 0;
    const keep = progressStore.getState().progress;
    size = { w: window.innerWidth, h: window.innerHeight };
    metrics.viewportH = size.h;
    opts.onViewport?.(size.h);
    readRange();
    window.scrollTo({ top: scrollFromProgress(keep, metrics.range), behavior: 'instant' });
    onScroll();
  };

  const onResize = () => {
    const next = { w: window.innerWidth, h: window.innerHeight };
    if (!shouldRecompute(size, next)) return;
    clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(recompute, RESIZE_DEBOUNCE_MS);
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize, { passive: true });
  window.addEventListener('orientationchange', onResize, { passive: true });
  raf = requestAnimationFrame(update);
  settleTimer = window.setTimeout(settle, SETTLE_MS);

  return () => {
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', onResize);
    window.removeEventListener('orientationchange', onResize);
    cancelAnimationFrame(raf);
    clearTimeout(settleTimer);
    clearTimeout(resizeTimer);
    if (current === metrics) current = null;
  };
}
