import { publicContent } from '../../../content/content';
import type { Vec3 } from '../../types';

const GAP = 4;

export interface Gateway {
  slug: string;
  /** Key in the place's anchors, from the content model (`place.gatewayAnchor`). */
  anchor: string;
  /** Relative to the place origin. */
  position: Vec3;
}

/** One gateway per public project, in content order, centred on the place origin. */
export function gatewaysFor(projects: ReadonlyArray<{ slug: string; order: number; place: { gatewayAnchor: string } }>): Gateway[] {
  const sorted = [...projects].sort((a, b) => a.order - b.order);
  const mid = (sorted.length - 1) / 2;
  return sorted.map((p, i) => ({ slug: p.slug, anchor: p.place.gatewayAnchor, position: [(i - mid) * GAP, 0, 0] }));
}

export const GATEWAYS: readonly Gateway[] = gatewaysFor(publicContent.projects);
