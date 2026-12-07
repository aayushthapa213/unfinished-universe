import { greyMaterials } from './materials';
import { DECK_Y, PLACE_SPACING } from './placement';

/** Grey-box causeway: one continuous deck under every place. T7 replaces it with the real stone path. */
export function Causeway({ chapters }: { chapters: number }) {
  const length = (chapters - 1) * PLACE_SPACING + 60;
  const m = greyMaterials();
  return (
    <mesh position={[length / 2 - 30, DECK_Y - 0.5, 0]} material={m.stone} dispose={null}>
      <boxGeometry args={[length, 1, 6]} />
    </mesh>
  );
}
