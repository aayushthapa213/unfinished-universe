import { useLayoutEffect, useRef } from 'react';
import { Object3D } from 'three';
import type { InstancedMesh } from 'three';
import { worldMaterials } from '../../environment/materials';
import type { PlaceProps } from '../../types';
import { ARCH } from './shape';

const RIBS = 5;
const ARC = Math.PI + ARCH.sink * 2;

/** The Listening Arch: one ribbed arch of grown stone framing a warm-white haze down the Causeway. */
export default function Discover({ origin }: PlaceProps) {
  const m = worldMaterials().materials;
  const ribs = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ribs.current;
    if (!mesh) return;
    const o = new Object3D();
    for (let i = 0; i < RIBS; i++) {
      o.position.set(0, 0, (i / (RIBS - 1) - 0.5) * ARCH.tube * 1.5);
      o.scale.setScalar(1.035 + (i % 2) * 0.02);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, []);
  const [cx, cy, cz] = ARCH.centre;
  return (
    <group position={origin}>
      <group position={[cx, cy, cz]} rotation={[0, 0, -ARCH.sink]}>
        <mesh material={m.stone}>
          <torusGeometry args={[ARCH.radius, ARCH.tube, 6, 22, ARC]} />
        </mesh>
        <instancedMesh ref={ribs} args={[undefined, m.stoneLight, RIBS]}>
          <torusGeometry args={[ARCH.radius, 0.07, 4, 22, ARC]} />
        </instancedMesh>
      </group>
      {/* Warm-white opening behind the arch (CREATIVE-DIRECTION 6.5). */}
      <mesh position={[cx, 2.2, cz - 3]} scale={[6.5, 6.5, 1]} material={m.haze} renderOrder={2}>
        <planeGeometry />
      </mesh>
    </group>
  );
}
