import type { Vec3 } from '../types';

/** Distance between neighbouring places along +x. Grey-box value; T7 may retune it. */
export const PLACE_SPACING = 40;
/** Height of the causeway's walking surface. */
export const DECK_Y = 0;

/** Default origin of a chapter's place: one causeway, places in chapter order along +x. */
export function originForIndex(index: number): Vec3 {
  return [index * PLACE_SPACING, DECK_Y, 0];
}

/** Default dwell framing: a little behind and to the left, looking slightly down the causeway at the place. */
export const DEFAULT_VIEW_POSE: { eye: Vec3; target: Vec3 } = {
  eye: [-4, 3, 16],
  target: [1, 1.6, 0],
};
