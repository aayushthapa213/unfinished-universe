import type { Vec3 } from '../../types';

/** The Listening Arch, local to the place origin. The opening faces the camera and frames a haze card. */
export const ARCH = {
  centre: [1.5, -0.3, -1.6] as Vec3,
  radius: 3,
  tube: 0.42,
  /** The arc runs a little past a half circle so its feet sink into the deck. */
  sink: 0.12,
};

/** Where the seed hovers: the middle of the opening. */
export const ARCH_OPENING: Vec3 = [ARCH.centre[0], 2.3, ARCH.centre[2]];

/** The inner rib segment the seed lights when the visitor first arrives: [radius, start angle, arc]. */
export const ARCH_INNER_RIB: [number, number, number] = [ARCH.radius - ARCH.tube + 0.02, Math.PI * 0.56, Math.PI * 0.3];
