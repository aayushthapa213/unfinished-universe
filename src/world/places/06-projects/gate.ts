import type { Vec3 } from '../../types';

/** Top of a gate opening (crown of its arch), shared by the definition and the component. */
export const GATE_HEIGHT = 3.6;
/** Half the width of an opening. */
export const GATE_HALF = 1.05;
/** Front face of the colonnade (z, local); the mass is WALL_DEPTH thick behind it. */
export const WALL_FRONT = -1.9;
export const WALL_DEPTH = 1;
/** Keystone block size [w, h, d] and centre height. */
export const KEYSTONE: Vec3 = [0.5, 0.55, 0.3];
export const KEYSTONE_Y = GATE_HEIGHT + 0.22;

/** Keystone centre of the gate at local x `gx`, on the front face. */
export function keystoneAt(gx: number): Vec3 {
  return [gx, KEYSTONE_Y, WALL_FRONT + KEYSTONE[2] / 2];
}
