import type { Vec3 } from '../../types';

/** The first blade, local to the place origin: base deep in the fog, tip high above the path. */
export const FIRST_BLADE = { base: [3, -6, -1] as Vec3, width: 0.55, height: 14, depth: 0.55 };

/**
 * The blade's left edge (facing the seed), from the deck up: where the seed's red rim runs for a moment.
 * The blade geometry tapers from `width` at the base to 8% at the tip (environment/materials bladeGeometry).
 */
export function firstBladeEdge(y0: number, y1: number): [Vec3, Vec3] {
  const { base, width, height } = FIRST_BLADE;
  const at = (y: number): Vec3 => {
    const t = (y - base[1]) / height;
    const half = width * (1 - t * 0.92);
    return [base[0] - half, y, base[2] + 0.02];
  };
  return [at(y0), at(y1)];
}
