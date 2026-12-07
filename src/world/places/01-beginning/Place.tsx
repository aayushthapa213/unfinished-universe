import { greyMaterials } from '../../environment/materials';
import type { PlaceProps } from '../../types';

export default function Beginning({ origin }: PlaceProps) {
  const m = greyMaterials();
  return (
    <group position={origin}>
      <mesh position={[3, 3, -1]} material={m.stoneLight} dispose={null}>
        <boxGeometry args={[0.4, 6, 0.4]} />
      </mesh>
      <mesh position={[0, 0.1, 0]} material={m.stone} dispose={null}>
        <boxGeometry args={[6, 0.2, 5]} />
      </mesh>
    </group>
  );
}
