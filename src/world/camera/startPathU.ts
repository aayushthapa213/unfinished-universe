import { getDriverMetrics, pathUFromProgress, progressFromScroll } from '../../scroll';
import { modeStore, progressStore } from '../../state';

/**
 * Path parameter for the very first frame. Reads the live scroll position when the driver runs, so a
 * deep link (`/#projects`) lands on its dwell pose even if the driver has not written progressStore yet.
 */
export function startPathU(): number {
  const m = getDriverMetrics();
  if (!m || typeof window === 'undefined') return progressStore.getState().pathU;
  const progress = progressFromScroll(window.scrollY, m.range);
  return pathUFromProgress(progress, m.layout, { cut: modeStore.getState().reducedMotion });
}

/** Scroll progress for the very first frame (deep link into a 06 gate lands on its sub-stop pose). */
export function startProgress(): number {
  const m = getDriverMetrics();
  if (!m || typeof window === 'undefined') return progressStore.getState().progress;
  return progressFromScroll(window.scrollY, m.range);
}
