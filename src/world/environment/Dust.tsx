import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import type { Points } from 'three';
import { modeStore, useProgress } from '../../state';
import { useTierBudget } from '../scene/tiers';
import { dustCount, rng } from './counts';
import { PALETTE } from './materials';

/** Sparse, slow, near-invisible motes at the Still Point only (CREATIVE-DIRECTION 6.6). Off on tier 1. */
export function Dust() {
  const count = dustCount(useTierBudget());
  const near = useProgress((s) => s.chapterIndex <= 1);
  const positions = useMemo(() => {
    const r = rng(5);
    const a = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      a[i * 3] = -14 + r() * 30;
      a[i * 3 + 1] = -3 + r() * 11;
      a[i * 3 + 2] = -12 + r() * 22;
    }
    return a;
  }, [count]);
  const ref = useRef<Points>(null);
  useFrame(({ clock }) => {
    if (ref.current && !modeStore.getState().reducedMotion) ref.current.rotation.y = clock.elapsedTime * 0.006;
  });
  if (!count || !near) return null;
  return (
    <points ref={ref} position={[1, 0, -1]}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color={PALETTE.warmWhiteMuted} size={0.045} sizeAttenuation transparent opacity={0.35} depthWrite={false} />
    </points>
  );
}
