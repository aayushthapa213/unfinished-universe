import { useLayoutEffect, useMemo, useRef } from 'react';
import { Object3D, Path, Shape } from 'three';
import type { InstancedMesh } from 'three';
import { worldMaterials } from '../../environment/materials';
import type { PlaceProps } from '../../types';
import { GATE_HALF as R, GATE_HEIGHT as H, KEYSTONE, WALL_DEPTH, WALL_FRONT } from './gate';
import { GATEWAYS } from './gateways';

const SPRING = H - R;
const BASE = -1.6;

/**
 * The colonnade as one continuous mass: a single extruded profile whose top rises over each pier and
 * dips between gates, with one arched opening per gate cut through it (one draw call, CREATIVE-DIRECTION 4).
 */
function colonnadeShape(xs: readonly number[]): Shape {
  const pad = 2.2;
  const left = xs[0]! - pad;
  const right = xs[xs.length - 1]! + pad;
  const s = new Shape();
  s.moveTo(left, BASE);
  s.lineTo(right, BASE);
  s.lineTo(right, H + 0.6);
  // Top contour from right to left: high over piers, a soft dip above each opening.
  const piers = [right, ...[...xs].reverse().flatMap((x, i, a) => (i < a.length - 1 ? [x, (x + a[i + 1]!) / 2] : [x])), left];
  for (let i = 1; i < piers.length; i++) {
    const x = piers[i]!;
    const isGate = xs.includes(x);
    const y = isGate ? H + 1.05 : H + 1.55;
    s.quadraticCurveTo((piers[i - 1]! + x) / 2, y + (isGate ? 0.15 : 0.35), x, y);
  }
  s.lineTo(left, H + 0.6);
  s.lineTo(left, BASE);
  for (const x of xs) {
    const hole = new Path();
    hole.moveTo(x - R, 0);
    hole.lineTo(x - R, SPRING);
    hole.absarc(x, SPRING, R, Math.PI, 0, true);
    hole.lineTo(x + R, 0);
    hole.lineTo(x - R, 0);
    s.holes.push(hole);
  }
  return s;
}

const EXTRUDE = { depth: WALL_DEPTH, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 1, curveSegments: 8 };

/** The Gateways: one gate per public project, keyed by the content model's gateway anchor. */
export default function Projects({ origin }: PlaceProps) {
  const m = worldMaterials().materials;
  const xs = useMemo(() => GATEWAYS.map((g) => g.position[0]), []);
  const shape = useMemo(() => colonnadeShape(xs), [xs]);
  const keys = useRef<InstancedMesh>(null);
  const haze = useRef<InstancedMesh>(null);

  useLayoutEffect(() => {
    const o = new Object3D();
    GATEWAYS.forEach((g, i) => {
      o.position.set(...g.keystone);
      o.scale.set(1, 1, 1);
      o.updateMatrix();
      keys.current?.setMatrixAt(i, o.matrix);
      o.position.set(g.position[0], SPRING / 2 + R / 2, WALL_FRONT - WALL_DEPTH - 0.35);
      o.scale.set(R * 2.6, H * 1.25, 1);
      o.updateMatrix();
      haze.current?.setMatrixAt(i, o.matrix);
    });
    for (const r of [keys, haze]) {
      if (!r.current) continue;
      r.current.instanceMatrix.needsUpdate = true;
      r.current.computeBoundingSphere();
    }
  }, []);

  return (
    <group position={origin}>
      <mesh position={[0, 0, WALL_FRONT - WALL_DEPTH]} material={m.stone}>
        <extrudeGeometry args={[shape, EXTRUDE]} />
      </mesh>
      {/* Set keystones, one per gate. The seed rests on the one in focus. */}
      <instancedMesh ref={keys} args={[undefined, m.stoneLight, GATEWAYS.length]}>
        <boxGeometry args={KEYSTONE as [number, number, number]} />
      </instancedMesh>
      {/* Warm-white haze inside each opening (CREATIVE-DIRECTION 6.5). */}
      <instancedMesh ref={haze} args={[undefined, m.haze, GATEWAYS.length]} renderOrder={2}>
        <planeGeometry />
      </instancedMesh>
      {GATEWAYS.map((g) => (
        <group key={g.slug} position={g.position} name={`gateway-${g.slug}`} />
      ))}
    </group>
  );
}
