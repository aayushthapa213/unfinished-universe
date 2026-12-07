import { lazy } from 'react';
import { DEFAULT_VIEW_POSE, originForIndex } from '../../environment/placement';
import type { PlaceDefinition } from '../../types';

/** The Still Point: one blade rising out of the fog. Grey box; final art is T7. */
export const place: PlaceDefinition = {
  chapterId: '01',
  origin: originForIndex(0),
  viewPose: DEFAULT_VIEW_POSE,
  anchors: { 'beginning.main': [-3, 2.4, 0] },
  Component: lazy(() => import('./Place')),
};
