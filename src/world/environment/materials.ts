import { Color, MeshLambertMaterial } from 'three';

/** Grey-box palette only: Void / Midnight / Cobalt (CREATIVE-DIRECTION). No Signal Red outside the seed. */
export const PALETTE = {
  void: new Color('#080B12'),
  midnight: new Color('#17243B'),
  midnight700: new Color('#101827'),
  midnight400: new Color('#313C50'),
  cobalt: new Color('#315CFF'),
  fog: new Color('#1C2E5E'),
} as const;

let shared: { stone: MeshLambertMaterial; stoneLight: MeshLambertMaterial; cobalt: MeshLambertMaterial } | null = null;

/** Shared grey-box materials, created once. Pass them with `dispose={null}` so unmounting a place keeps them. */
export function greyMaterials() {
  shared ??= {
    stone: new MeshLambertMaterial({ color: PALETTE.midnight }),
    stoneLight: new MeshLambertMaterial({ color: PALETTE.midnight400 }),
    cobalt: new MeshLambertMaterial({ color: PALETTE.cobalt, emissive: PALETTE.cobalt, emissiveIntensity: 0.25 }),
  };
  return shared;
}
