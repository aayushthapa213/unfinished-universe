import { greyMaterials } from '../../environment/materials';
import type { PlaceProps } from '../../types';

const STEPS = [0, 1, 2, 3];

export default function Journey({ origin }: PlaceProps) {
  const m = greyMaterials();
  return (
    <group position={origin}>
      {STEPS.map((i) => (
        <mesh key={i} position={[i * 2 - 3, 0.3 + i * 0.4, 0]} material={i === 3 ? m.stone : m.stoneLight} dispose={null}>
          <boxGeometry args={[1.6, 0.6 + i * 0.8, 2]} />
        </mesh>
      ))}
    </group>
  );
}
