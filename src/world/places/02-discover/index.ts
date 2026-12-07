import { lazy } from 'react';
import { DEFAULT_VIEW_POSE, originForIndex } from '../../environment/placement';
import type { PlaceDefinition } from '../../types';

/** The Listening Arch. Grey box; final art is T7. */
export const place: PlaceDefinition = {
  chapterId: '02',
  origin: originForIndex(1),
  viewPose: DEFAULT_VIEW_POSE,
  anchors: { 'discover.main': [-3.5, 2.2, 0] },
  Component: lazy(() => import('./Place')),
};
