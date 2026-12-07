import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { BoxGeometry, BufferAttribute, Color, CylinderGeometry, Object3D } from 'three';
import type { InstancedMesh } from 'three';
import { causewaySlabs } from './layout';
import { PALETTE, worldMaterials } from './materials';
import { DECK_Y } from './placement';

const THICK = 0.9;

/** Unit slab, top at y = 0, with baked colour: lighter top face, midnight sides, void underside (fake AO). */
function slabGeometry() {
  const g = new BoxGeometry(1, 1, 1);
  g.translate(0, -0.5, 0);
  const n = g.getAttribute('normal');
  const p = g.getAttribute('position');
  const colors = new Float32Array(p.count * 3);
  const top = PALETTE.midnight400.clone().lerp(PALETTE.midnight, 0.35);
  const side = PALETTE.midnight;
  const under = PALETTE.void;
  const c = new Color();
  for (let i = 0; i < p.count; i++) {
    const ny = n.getY(i);
    if (ny > 0.5) c.copy(top);
    else if (ny < -0.5) c.copy(under);
    else c.copy(side).lerp(under, p.getY(i) < -0.5 ? 0.7 : 0); // sides darken toward the bottom
    c.toArray(colors, i * 3);
  }
  g.setAttribute('color', new BufferAttribute(colors, 3));
  return g;
}

/** Inverted four-sided keel hanging under each slab, so the path reads as stone suspended over the void. */
function keelGeometry() {
  const g = new CylinderGeometry(0.5, 0.05, 1, 4, 1);
  g.rotateY(Math.PI / 4);
  g.translate(0, -0.5, 0);
  return g;
}

/** The stone path: one continuous run of instanced slabs (one draw call) plus their keels (one more). */
export function Causeway({ chapters }: { chapters: number }) {
  const slabs = useMemo(() => causewaySlabs(chapters), [chapters]);
  const geo = useMemo(() => ({ slab: slabGeometry(), keel: keelGeometry() }), []);
  useEffect(() => () => {
    geo.slab.dispose();
    geo.keel.dispose();
  }, [geo]);
  const slabRef = useRef<InstancedMesh>(null);
  const keelRef = useRef<InstancedMesh>(null);
  const m = worldMaterials().materials;

  useLayoutEffect(() => {
    const o = new Object3D();
    slabs.forEach((s, i) => {
      o.position.set(s.x, DECK_Y + s.y, s.z);
      o.rotation.set(0, s.yaw, 0);
      o.scale.set(s.length, THICK, s.width);
      o.updateMatrix();
      slabRef.current?.setMatrixAt(i, o.matrix);
      o.position.y = DECK_Y + s.y - THICK + 0.02;
      o.scale.set(s.length * 0.9, 1.2 + (i % 5) * 0.35, s.width * 0.8);
      o.updateMatrix();
      keelRef.current?.setMatrixAt(i, o.matrix);
    });
    for (const r of [slabRef, keelRef]) {
      if (!r.current) continue;
      r.current.instanceMatrix.needsUpdate = true;
      r.current.computeBoundingSphere();
    }
  }, [slabs]);

  return (
    <>
      <instancedMesh ref={slabRef} args={[geo.slab, m.causeway, slabs.length]} dispose={null} />
      <instancedMesh ref={keelRef} args={[geo.keel, m.stone, slabs.length]} dispose={null} />
    </>
  );
}
