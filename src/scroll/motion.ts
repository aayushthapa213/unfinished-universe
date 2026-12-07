/** scroll may not import animation (BLUEPRINT 2.1), so it reads the media query directly. */
const QUERY = '(prefers-reduced-motion: reduce)';

export function prefersReducedMotion(): boolean {
  return typeof matchMedia === 'function' && matchMedia(QUERY).matches;
}
