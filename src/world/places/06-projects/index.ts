import { lazy } from 'react';
import { originForIndex } from '../../environment/placement';
import type { PlaceDefinition, Vec3 } from '../../types';
import { gateBoundsKeys } from '../../../state';
import { GATE_HALF, GATE_HEIGHT } from './gate';
import { GATEWAYS } from './gateways';

/** The Gateways: a colonnade with one gate per public project (T9 makes them interactive). Procedural, T7. */
export const place: PlaceDefinition = {
  chapterId: '06',
  origin: originForIndex(5),
  viewPose: { eye: [-2, 4, 22], target: [0, 1.8, 0] },
  anchors: {
    'projects.main': [-10, 4.5, 0],
    ...Object.fromEntries(
      GATEWAYS.map((g): [string, Vec3] => [g.anchor, [g.position[0], GATE_HEIGHT + 0.6, g.position[2]]]),
    ),
    ...Object.fromEntries(GATEWAYS.map((g): [string, Vec3] => [g.keystoneAnchor, g.keystone])),
    // Screen bounds of each opening: the hotspot proxy is sized from these (T9).
    ...Object.fromEntries(
      GATEWAYS.flatMap((g): [string, Vec3][] => {
        const [min, max] = gateBoundsKeys(g.slug);
        return [
          [min, [g.position[0] - GATE_HALF, 0, g.position[2]]],
          [max, [g.position[0] + GATE_HALF, GATE_HEIGHT, g.position[2]]],
        ];
      }),
    ),
  },
  Component: lazy(() => import('./Place')),
};

