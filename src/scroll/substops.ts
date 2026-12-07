import { publicContent } from '../content/content';

/** NARRATIVE 06: the first and last gate sub-stops on the progress axis (four gates: 0.53, 0.57, 0.61, 0.65). */
export const GATE_STOP_RANGE: readonly [number, number] = [0.53, 0.65];
/** Share of the spacing between two stops over which the camera is held still at each stop (each side). */
const HOLD = 0.2;

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (t: number) => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};

/** Gate (project) slugs in gate order: the content order, same as the 06 colonnade. */
export function gateSlugs(): string[] {
  return [...publicContent.projects].sort((a, b) => a.order - b.order).map((p) => p.slug);
}

/** Evenly spaced stop progress for `n` gates between the NARRATIVE range ends (one gate: the middle). */
export function gateStops(n: number, range: readonly [number, number] = GATE_STOP_RANGE): number[] {
  if (n <= 0) return [];
  if (n === 1) return [(range[0] + range[1]) / 2];
  return Array.from({ length: n }, (_, i) => range[0] + ((range[1] - range[0]) * i) / (n - 1));
}

export interface SubStop {
  /** Gate position as a fraction of the gate index: the camera focus. Whole numbers at stops, eased between. */
  pos: number;
  /** Nearest gate. */
  index: number;
  /** 0..1: how much the camera follows the gates rather than the chapter's overview pose. */
  weight: number;
  /** 1 while held at a stop, fading to 0 at the midpoint between two stops: the focused gate's plate opacity. */
  hold: number;
}

/**
 * Where the 06 camera is on the sub-stop axis for `progress`. Inside the dwell [dwellStart, dwellEnd] the
 * camera follows the gates; it holds still at each stop (text stays still, the T6 dwell lock) and moves between.
 * `cut` (reduced motion): the nearest gate, no easing, weight 0 or 1.
 */
export function subStopAt(progress: number, n: number, dwell: readonly [number, number], cut = false, range = GATE_STOP_RANGE): SubStop {
  const stops = gateStops(n, range);
  if (stops.length === 0) return { pos: 0, index: 0, weight: 0, hold: 0 };
  const spacing = n > 1 ? stops[1]! - stops[0]! : range[1] - range[0] || 0.1;
  const h = spacing * HOLD;
  const first = stops[0]!;
  const last = stops[n - 1]!;

  let pos = 0;
  if (progress >= last) pos = n - 1;
  else if (progress > first) {
    const i = Math.min(n - 2, Math.floor((progress - first) / spacing));
    pos = i + smooth((progress - (stops[i]! + h)) / (spacing - 2 * h));
  }
  const index = Math.round(pos);
  const inside = progress >= dwell[0] && progress <= dwell[1];
  let weight = 0;
  if (cut) weight = inside ? 1 : 0;
  else if (progress >= dwell[0] && progress <= dwell[1]) {
    weight = Math.min(smooth((progress - dwell[0]) / Math.max(1e-6, first - h - dwell[0])), smooth((dwell[1] - progress) / Math.max(1e-6, dwell[1] - last - h)));
  }
  const d = Math.abs(progress - stops[index]!);
  const hold = cut ? (inside ? 1 : 0) : clamp01(1 - (d - h) / Math.max(1e-6, spacing / 2 - h));
  return { pos: cut ? index : pos, index, weight, hold };
}
