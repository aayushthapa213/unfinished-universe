import { lazy } from 'react';
import { originForIndex } from '../../environment/placement';
import type { PlaceDefinition, Vec3 } from '../../types';
import { GATE_HEIGHT } from './gate';
import { GATEWAYS } from './gateways';

/** The Gateways: one placeholder gate per public project (T9 makes them interactive). Grey box; final art is T7. */
export const place: PlaceDefinition = {
  chapterId: '06',
  origin: originForIndex(5),
  viewPose: { eye: [-2, 4, 22], target: [0, 1.8, 0] },
  anchors: {
    'projects.main': [-10, 4.5, 0],
    ...Object.fromEntries(
      GATEWAYS.map((g): [string, Vec3] => [g.anchor, [g.position[0], GATE_HEIGHT + 0.6, g.position[2]]]),
    ),
  },
  Component: lazy(() => import('./Place')),
};

