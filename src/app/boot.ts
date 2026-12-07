import { readSavedChoice, modeStore } from '../state';
import type { RenderMode, SavedChoice, Tier } from '../state';

export interface GpuSignals {
  webgl2: boolean;
  renderer: string;
  deviceMemory?: number;
  hardwareConcurrency?: number;
  coarsePointer: boolean;
  screenWidth: number;
}

const SOFTWARE = /swiftshader|llvmpipe|microsoft basic render|software/i;
const WEAK_GPU = /intel|mali-g5|adreno \(?tm\)? ?5/i;

export const isSoftwareRenderer = (renderer: string): boolean => SOFTWARE.test(renderer);

/** BLUEPRINT 4.1 start tier. Tier 3 is never a start tier. */
export function tierFromSignals(s: GpuSignals): Tier {
  if (!s.webgl2 || isSoftwareRenderer(s.renderer)) return 0;
  const lowSpec =
    (s.deviceMemory !== undefined && s.deviceMemory <= 4) ||
    (s.hardwareConcurrency !== undefined && s.hardwareConcurrency <= 4) ||
    (s.coarsePointer && s.screenWidth < 768);
  return lowSpec || WEAK_GPU.test(s.renderer) ? 1 : 2;
}

export interface ModeInputs {
  tier: Tier;
  /** Software renderer or no WebGL: tier 0 either way, but "3D" is a valid saved choice only for the former. */
  webgl2: boolean;
  /** `?lite=1` for this load only. */
  liteParam: boolean;
  saved: SavedChoice | null;
}

/** `?lite=1` > saved choice > no WebGL > software renderer. */
export function decideMode({ tier, webgl2, liteParam, saved }: ModeInputs): RenderMode {
  if (liteParam || !webgl2) return 'document';
  if (saved === 'lite') return 'document';
  if (saved === 'world') return 'world';
  return tier === 0 ? 'document' : 'world';
}

/** WebGL2 probe; releases its context. Also used to re-check before "Restore 3D". */
export function probeGpu(): { webgl2: boolean; renderer: string } {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return { webgl2: false, renderer: '' };
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return { webgl2: true, renderer };
  } catch {
    return { webgl2: false, renderer: '' };
  }
}

const REDUCED = '(prefers-reduced-motion: reduce)';

/** Runs once before first render: probes, decides the mode, and keeps reduced motion live. Returns stop(). */
export function boot(): () => void {
  const { webgl2, renderer } = probeGpu();
  const nav = navigator as Navigator & { deviceMemory?: number };
  const tier = tierFromSignals({
    webgl2,
    renderer,
    deviceMemory: nav.deviceMemory,
    hardwareConcurrency: navigator.hardwareConcurrency,
    coarsePointer: matchMedia('(pointer: coarse)').matches,
    screenWidth: screen.width,
  });
  const saved = readSavedChoice();
  const liteParam = new URLSearchParams(location.search).get('lite') === '1';
  const mode = decideMode({ tier, webgl2, liteParam, saved });
  const s = modeStore.getState();
  s.setTier(mode === 'world' && tier === 0 ? 1 : tier);
  s.setMode(mode);
  modeStore.setState({ userLite: saved === 'lite' });
  s.setNotice(mode === 'document' && webgl2 && tier === 0 && !liteParam && saved === null ? 'software' : null);

  const mq = matchMedia(REDUCED);
  s.setReducedMotion(mq.matches);
  const onChange = (e: MediaQueryListEvent) => modeStore.getState().setReducedMotion(e.matches);
  mq.addEventListener('change', onChange);
  return () => mq.removeEventListener('change', onChange);
}
