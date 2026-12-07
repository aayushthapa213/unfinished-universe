import { greyMaterials } from '../../environment/materials';
import type { PlaceProps } from '../../types';

export default function Curiosity({ origin }: PlaceProps) {
  const m = greyMaterials();
  return (
    <group position={origin}>
      <mesh position={[2, 0.2, -1.5]} material={m.stoneLight} dispose={null}>
        <boxGeometry args={[5, 0.3, 3]} />
      </mesh>
      <mesh position={[4, 6, -10]} material={m.cobalt} dispose={null}>
        <torusGeometry args={[5, 0.08, 6, 48]} />
      </mesh>
    </group>
  );
}
