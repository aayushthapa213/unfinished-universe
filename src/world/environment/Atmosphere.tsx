import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Object3D, PlaneGeometry } from 'three';
import type { DirectionalLight, InstancedMesh, Mesh } from 'three';
import { modeStore } from '../../state';
import { useTierBudget } from '../scene/tiers';
import { PALETTE, worldMaterials } from './materials';
import { originForIndex } from './placement';

/** Exponential fog density: places 20 units away stay clear, far blades fade to the fog colour. */
export const FOG_DENSITY = 0.014;
/** Ambient loops (fog drift, seed pulse) render at this rate on tiers 2+ (BLUEPRINT 4.2: ≤ 30 Hz). */
const AMBIENT_HZ = 20;

/**
 * Fog sheets per place, local to the place origin: [x, y, z, width, height]. A tier draws the first
 * `fogSheets` of them (2 / 4 / 6). Far sheets sit behind the place, low ones hide the void under the path.
 */
const SHEETS: Array<[number, number, number, number, number]> = [
  [4, -2.5, -18, 80, 10],
  [14, -5.5, 5, 46, 6],
  [-6, 0, -34, 90, 16],
  [0, -3, -9, 50, 6],
  [10, 4, -52, 110, 22],
  [-14, -7, 9, 40, 5],
];

function FogSheets({ chapters }: { chapters: number }) {
  const per = Math.min(SHEETS.length, useTierBudget().fogSheets);
  const count = per * chapters;
  const geo = useMemo(() => new PlaneGeometry(1, 1), []);
  useEffect(() => () => geo.dispose(), [geo]);
  const ref = useRef<InstancedMesh>(null);
  const r = worldMaterials();

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const o = new Object3D();
    let k = 0;
    for (let c = 0; c < chapters; c++) {
      const [ox, oy, oz] = originForIndex(c);
      for (let s = 0; s < per; s++) {
        const [x, y, z, w, h] = SHEETS[s]!;
        // Alternate the drift side per place so neighbouring sheets do not line up.
        o.position.set(ox + (c % 2 ? -x : x), oy + y, oz + z);
        o.scale.set(w, h, 1);
        o.updateMatrix();
        mesh.setMatrixAt(k++, o.matrix);
      }
    }
    mesh.count = k;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [chapters, per]);

  useFrame(({ clock }) => {
    if (!modeStore.getState().reducedMotion) r.textures.fog.offset.x = clock.elapsedTime * 0.003;
  });

  // Transparent, no depth write, drawn after the opaque world and before the haze cards and the seed.
  return <instancedMesh ref={ref} args={[geo, r.materials.fogSheet, count]} renderOrder={1} frustumCulled={false} dispose={null} />;
}

/** Gradient dome centred on the camera, so the horizon never comes closer. Drawn first, behind everything. */
function Sky() {
  const ref = useRef<Mesh>(null);
  const camera = useThree((s) => s.camera);
  const r = worldMaterials();
  useFrame(() => ref.current?.position.copy(camera.position));
  return <mesh ref={ref} args={[r.geometries.sky, r.materials.sky]} scale={250} renderOrder={-10} frustumCulled={false} dispose={null} />;
}

/**
 * CREATIVE-DIRECTION 6: one cool key from the upper left that travels with the camera (one per place in
 * effect), a cobalt hemisphere for rims and depth. No realtime shadows. The seed brings the only warm light.
 */
function Lights() {
  const budget = useTierBudget();
  const camera = useThree((s) => s.camera);
  const key = useRef<DirectionalLight>(null);
  useFrame(() => {
    const k = key.current;
    if (!k) return;
    k.target.position.set(camera.position.x + 4, 0, 0);
    k.position.set(camera.position.x - 16, 26, 18);
    k.target.updateMatrixWorld();
  });
  return (
    <>
      <hemisphereLight args={[PALETTE.cobalt300, PALETTE.void, budget.directionalLight ? 1 : 1.35]} />
      {budget.directionalLight && <directionalLight ref={key} intensity={1.1} color="#DADDE6" />}
    </>
  );
}

/** Asks for frames at AMBIENT_HZ while ambient motion may run: tier 2+, motion allowed, tab visible. */
function AmbientTicker() {
  const invalidate = useThree((s) => s.invalidate);
  const tier = useTierBudget();
  useEffect(() => {
    if (!tier.parallax) return; // tier 1: idle animation paused in dwell (BLUEPRINT 4.2)
    const id = window.setInterval(() => {
      if (!document.hidden && !modeStore.getState().reducedMotion) invalidate();
    }, 1000 / AMBIENT_HZ);
    return () => window.clearInterval(id);
  }, [tier, invalidate]);
  return null;
}

/** Fog, sky dome, fog sheets, lights and the ambient frame ticker. */
export function Atmosphere({ chapters }: { chapters: number }) {
  return (
    <>
      <color attach="background" args={[PALETTE.void]} />
      <fogExp2 attach="fog" args={[PALETTE.fog, FOG_DENSITY]} />
      <Sky />
      <FogSheets chapters={chapters} />
      <Lights />
      <AmbientTicker />
    </>
  );
}
