import { greyMaterials } from '../../environment/materials';
import type { PlaceProps } from '../../types';
import { GATEWAYS } from './gateways';

import { GATE_HEIGHT as H } from './gate';

/** Placeholder gate: two posts and a lintel, one per public project. */
export default function Projects({ origin }: PlaceProps) {
  const m = greyMaterials();
  return (
    <group position={origin}>
      {GATEWAYS.map((g) => (
        <group key={g.slug} position={g.position} name={`gateway-${g.slug}`}>
          <mesh position={[-1, H / 2, 0]} material={m.stoneLight} dispose={null}>
            <boxGeometry args={[0.3, H, 0.3]} />
          </mesh>
          <mesh position={[1, H / 2, 0]} material={m.stoneLight} dispose={null}>
            <boxGeometry args={[0.3, H, 0.3]} />
          </mesh>
          <mesh position={[0, H, 0]} material={m.cobalt} dispose={null}>
            <boxGeometry args={[2.3, 0.25, 0.3]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
