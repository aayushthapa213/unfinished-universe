import { greyMaterials } from '../../environment/materials';
import type { PlaceProps } from '../../types';

export default function Discover({ origin }: PlaceProps) {
  const m = greyMaterials();
  return (
    <group position={origin}>
      <mesh position={[0, 2.5, -2.5]} material={m.stoneLight} dispose={null}>
        <boxGeometry args={[0.6, 5, 0.6]} />
      </mesh>
      <mesh position={[0, 2.5, 2.5]} material={m.stoneLight} dispose={null}>
        <boxGeometry args={[0.6, 5, 0.6]} />
      </mesh>
      <mesh position={[0, 5.2, 0]} material={m.stoneLight} dispose={null}>
        <boxGeometry args={[0.6, 0.5, 5.6]} />
      </mesh>
    </group>
  );
}
