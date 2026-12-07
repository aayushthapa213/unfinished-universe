import { lazy } from 'react';
import { DEFAULT_VIEW_POSE, originForIndex } from '../../environment/placement';
import type { PlaceDefinition } from '../../types';

/** The Stepstones. Grey box; final art is T7. */
export const place: PlaceDefinition = {
  chapterId: '03',
  origin: originForIndex(2),
  viewPose: DEFAULT_VIEW_POSE,
  anchors: { 'journey.main': [-3.5, 2.6, 0] },
  Component: lazy(() => import('./Place')),
};
