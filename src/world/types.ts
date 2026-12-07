import type { FC, LazyExoticComponent } from 'react';

export type Vec3 = readonly [number, number, number];

export interface PlaceProps {
  /** World position of the place; components draw relative to it. */
  origin: Vec3;
}

/** BLUEPRINT 2.2. Anchors and viewPose are relative to `origin`. */
export interface PlaceDefinition {
  /** '01'..'09', matches world-layout. */
  chapterId: string;
  /** x grows left -> right along the causeway. */
  origin: Vec3;
  /** Camera pose during this chapter's dwell. */
  viewPose: { eye: Vec3; target: Vec3 };
  /** Optional extra eye points on the way to the next place. */
  via?: Vec3[];
  /** DOM block anchors: key = section block id (e.g. 'discover.main'). */
  anchors: Record<string, Vec3>;
  Component: LazyExoticComponent<FC<PlaceProps>>;
  /** GLB/KTX2 URLs to preload. */
  assets?: string[];
}
