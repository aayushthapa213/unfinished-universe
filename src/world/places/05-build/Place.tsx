import { greyMaterials } from '../../environment/materials';
import type { PlaceProps } from '../../types';

const BLOCKS: Array<[number, number, number, number]> = [
  [0, 0.75, -1, 1.5],
  [2, 1.25, -1.5, 2.5],
  [4, 0.5, -0.5, 1],
];

export default function Build({ origin }: PlaceProps) {
  const m = greyMaterials();
  return (
    <group position={origin}>
      {BLOCKS.map(([x, y, z, h]) => (
        <mesh key={x} position={[x, y, z]} material={m.stoneLight} dispose={null}>
          <boxGeometry args={[1.6, h, 1.6]} />
        </mesh>
      ))}
    </group>
  );
}
