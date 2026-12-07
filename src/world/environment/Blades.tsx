import { useLayoutEffect, useMemo, useRef } from 'react';
import { Object3D } from 'three';
import type { InstancedMesh } from 'three';
import { useTierBudget } from '../scene/tiers';
import { BLADES_FULL, bladeCount } from './counts';
import { bladeLayout } from './layout';
import { worldMaterials } from './materials';

/** Instanced monolith blades in the fog (one draw call). Tier 1 draws the nearest 40%. */
export function Blades({ chapters }: { chapters: number }) {
  const all = useMemo(() => bladeLayout(chapters, BLADES_FULL), [chapters]);
  const count = bladeCount(useTierBudget());
  const ref = useRef<InstancedMesh>(null);
  const r = worldMaterials();

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const o = new Object3D();
    for (let i = 0; i < count; i++) {
      const b = all[i]!;
      o.position.set(b.x, b.y, b.z);
      o.rotation.set(0, b.yaw, b.lean);
      o.scale.set(b.width, b.height, b.depth);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    }
    mesh.count = count;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [all, count]);

  return <instancedMesh ref={ref} args={[r.geometries.blade, r.materials.blade, BLADES_FULL]} dispose={null} />;
}
