import { PLACE_SPACING } from './placement';
import { rng } from './counts';

export interface Slab {
  x: number;
  z: number;
  width: number;
  length: number;
  y: number;
  yaw: number;
}

const SLAB = 3;
const GAP = 0.14;
const WIDE = 6;
const NARROW = 2.6;
const BEND = 1.3;
/** Where the path starts: just behind the Still Point (the visitor arrives at its far end). */
export const CAUSEWAY_START = -7;

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Path centre-line offset in z at x: zero at every place, a gentle bend between them, alternating sides. */
export function causewayZ(x: number): number {
  if (x <= 0) return 0;
  const gap = Math.floor(x / PLACE_SPACING);
  const f = (x - gap * PLACE_SPACING) / PLACE_SPACING;
  return (gap % 2 === 0 ? -1 : 1) * BEND * Math.sin(Math.PI * f) ** 2;
}

/** Path width at x: wide at places, narrowing between them. */
export function causewayWidth(x: number): number {
  const d = Math.abs(x - Math.round(x / PLACE_SPACING) * PLACE_SPACING);
  return NARROW + (WIDE - NARROW) * (1 - smooth(7, 16, d));
}

/** One continuous run of stone slabs from the start to past the last place (BLUEPRINT 5.1: instanced). */
export function causewaySlabs(chapters: number): Slab[] {
  const end = (chapters - 1) * PLACE_SPACING + 30;
  const r = rng(11);
  const out: Slab[] = [];
  for (let x = CAUSEWAY_START; x < end; x += SLAB + GAP) {
    const cx = x + SLAB / 2;
    // The first slabs at the start are shorter and narrower: the path is still being laid.
    const start = smooth(CAUSEWAY_START, CAUSEWAY_START + 8, cx);
    out.push({
      x: cx,
      z: causewayZ(cx) + (r() - 0.5) * 0.15,
      width: causewayWidth(cx) * (0.55 + 0.45 * start) * (0.94 + r() * 0.08),
      length: SLAB * (0.7 + 0.3 * start),
      y: (r() - 0.5) * 0.06,
      yaw: (r() - 0.5) * 0.05,
    });
  }
  return out;
}

export interface Blade {
  x: number;
  y: number;
  z: number;
  width: number;
  height: number;
  depth: number;
  yaw: number;
  lean: number;
}

/**
 * Monoliths standing in the fog behind the path, ordered nearest first: a tier that draws fewer keeps the
 * ones that frame the path and drops the far ones. Mid-distance blades stand only in the gaps between
 * places, so they never cover a place or its text.
 */
export function bladeLayout(chapters: number, count: number): Blade[] {
  const r = rng(29);
  const end = (chapters - 1) * PLACE_SPACING + 40;
  const out: Blade[] = [];
  let guard = 0;
  while (out.length < count && guard++ < count * 20) {
    const x = CAUSEWAY_START - 30 + r() * (end - CAUSEWAY_START + 30);
    const near = r() < 0.18;
    const z = near ? -7 - r() * 6 : -22 - r() * 70;
    const toPlace = Math.abs(x - Math.round(x / PLACE_SPACING) * PLACE_SPACING);
    if (near && toPlace < 13) continue;
    if (x < 30 && z > -82) continue; // the Still Point stays an empty void: its own blade only, the rest far off
    const height = near ? 9 + r() * 8 : 16 + r() * 30;
    out.push({
      x,
      y: -18 - r() * 6,
      z,
      width: 0.8 + r() * 2.2,
      height: height + 18,
      depth: 0.6 + r() * 0.8,
      yaw: (r() - 0.5) * 1.2,
      lean: (r() - 0.5) * 0.12,
    });
  }
  return out.sort((a, b) => b.z - a.z);
}
