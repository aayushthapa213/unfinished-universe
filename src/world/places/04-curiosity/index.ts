import { lazy } from 'react';
import { DEFAULT_VIEW_POSE, originForIndex } from '../../environment/placement';
import type { PlaceDefinition } from '../../types';

/** The Lookout: a platform under a thin ring. Grey box; final art is T7. */
export const place: PlaceDefinition = {
  chapterId: '04',
  origin: originForIndex(3),
  viewPose: DEFAULT_VIEW_POSE,
  anchors: { 'curiosity.main': [-3.5, 2.4, 0] },
  Component: lazy(() => import('./Place')),
};
