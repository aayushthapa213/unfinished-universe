import { ARCH, ARCH_INNER_RIB, ARCH_OPENING } from '../places/02-discover/shape';
import { firstBladeEdge } from '../places/01-beginning/shape';
import { GATEWAYS } from '../places/06-projects/gateways';
import { KEYSTONE } from '../places/06-projects/gate';
import type { Vec3 } from '../types';

/** The red rim the seed leaves on what it touches: a straight edge, or an arc of a rib. Local to the place. */
export type Touch =
  | { kind: 'line'; from: Vec3; to: Vec3 }
  | { kind: 'arc'; centre: Vec3; radius: number; start: number; arc: number };

export interface SeedChapterState {
  /** Local to the chapter's place origin. */
  position: Vec3;
  /** Fraction of the viewport height (CREATIVE-DIRECTION 5). */
  size: number;
  /** breathe: 4.8 s pulse. follow: lags after the pointer. key: rests still in a keystone. hover: still. */
  behaviour: 'breathe' | 'follow' | 'key' | 'hover';
  /** What it touches on arrival, briefly (cleared after TOUCH_SECONDS). */
  touch: Touch | null;
}

/** A touch rim rises, holds and fades within this time. */
export const TOUCH_SECONDS = 3.2;
/** Breathing pulse period (CREATIVE-DIRECTION 5, `drift`). */
export const PULSE_SECONDS = 4.8;

function keyState(focus: string | null): SeedChapterState {
  const g = GATEWAYS.find((x) => x.slug === focus) ?? GATEWAYS[0];
  const [x, y, z] = g ? g.keystone : [0, 4, -1.6];
  const top = y + KEYSTONE[1] / 2 + 0.01;
  const front = z + KEYSTONE[2] / 2 + 0.01;
  return {
    position: [x, y + 0.02, front + 0.28],
    size: 0.01,
    behaviour: 'key',
    touch: { kind: 'line', from: [x - KEYSTONE[0] / 2, top, front], to: [x + KEYSTONE[0] / 2, top, front] },
  };
}

/**
 * CREATIVE-DIRECTION 5 seed states for the places built in the slice (01, 02, 06). Other chapters get a
 * quiet guide state above their place until their own states land.
 */
export function seedStateFor(chapterId: string, focus: string | null = null): SeedChapterState {
  switch (chapterId) {
    case '01': {
      const [from, to] = firstBladeEdge(-1, 7.4);
      return { position: [1.2, 2.3, 0.6], size: 0.006, behaviour: 'breathe', touch: { kind: 'line', from, to } };
    }
    case '02': {
      const [radius, start, arc] = ARCH_INNER_RIB;
      return {
        position: ARCH_OPENING,
        size: 0.01,
        behaviour: 'follow',
        touch: { kind: 'arc', centre: [ARCH_OPENING[0], ARCH.centre[1], ARCH.centre[2] + 0.18], radius, start, arc },
      };
    }
    case '06':
      return keyState(focus);
    default:
      return { position: [1, 2.6, 0.5], size: 0.008, behaviour: 'hover', touch: null };
  }
}

/** Touch rim opacity at `t` seconds after arrival: rises, holds, fades to nothing (0 outside the window). */
export function touchEnvelope(t: number): number {
  if (t < 0 || t >= TOUCH_SECONDS) return 0;
  if (t < 0.6) return t / 0.6;
  if (t < 1.8) return 1;
  return 1 - (t - 1.8) / (TOUCH_SECONDS - 1.8);
}
