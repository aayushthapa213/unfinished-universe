import { lazy } from 'react';
import { DEFAULT_VIEW_POSE, originForIndex } from '../../environment/placement';
import type { PlaceDefinition } from '../../types';

/** The Works. Grey box; final art is T7. */
export const place: PlaceDefinition = {
  chapterId: '05',
  origin: originForIndex(4),
  viewPose: DEFAULT_VIEW_POSE,
  anchors: { 'build.main': [-3.5, 2.4, 0] },
  Component: lazy(() => import('./Place')),
};
