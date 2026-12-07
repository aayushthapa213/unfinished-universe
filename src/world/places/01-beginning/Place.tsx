import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import type { Group } from 'three';
import { introStore } from '../../../state';
import { worldMaterials } from '../../environment/materials';
import type { PlaceProps } from '../../types';
import { FIRST_BLADE, firstBladeEdge } from './shape';

const [rimFrom, rimTo] = firstBladeEdge(-1, 7.4);
const rimLen = Math.hypot(rimTo[0] - rimFrom[0], rimTo[1] - rimFrom[1]);
const rimAngle = Math.atan2(rimTo[0] - rimFrom[0], rimTo[1] - rimFrom[1]);

/** The Still Point: empty void, the end of the path, and the first blade rising out of the fog. */
/** How far below its place the first blade waits, in the fog, before the intro raises it (T8). */
const RISE = 16;

export default function Beginning({ origin }: PlaceProps) {
  const r = worldMaterials();
  const riser = useRef<Group>(null);
  useFrame(() => {
    const rise = introStore.getState().frame?.bladeRise ?? 1;
    if (riser.current) riser.current.position.y = -(1 - rise) * RISE;
  });
  const { base, width, height, depth } = FIRST_BLADE;
  return (
    <group position={origin}>
      <group ref={riser}>
      <mesh
        position={base}
        scale={[width, height, depth]}
        geometry={r.geometries.blade}
        material={r.materials.blade}
        dispose={null}
      />
      {/* Cobalt rim on the edge facing away from the key light (CREATIVE-DIRECTION 6.2). */}
      <mesh
        position={[2 * base[0] - (rimFrom[0] + rimTo[0]) / 2, (rimFrom[1] + rimTo[1]) / 2, rimFrom[2]]}
        rotation={[0, 0, rimAngle]}
        material={r.materials.cobalt}
      >
        <boxGeometry args={[0.025, rimLen, 0.025]} />
      </mesh>
      </group>
    </group>
  );
}
