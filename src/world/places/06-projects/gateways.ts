import { publicContent } from '../../../content/content';
import type { Vec3 } from '../../types';
import { keystoneAt } from './gate';

const GAP = 4;

export interface Gateway {
  slug: string;
  /** Key in the place's anchors, from the content model (`place.gatewayAnchor`). */
  anchor: string;
  /** Relative to the place origin. */
  position: Vec3;
  /** anchorStore key of the gate's keystone (`projects.keystone.<slug>`): where the seed rests (T9 reads it). */
  keystoneAnchor: string;
  /** Keystone centre, relative to the place origin. */
  keystone: Vec3;
}

/** One gateway per public project, in content order, centred on the place origin. */
export function gatewaysFor(projects: ReadonlyArray<{ slug: string; order: number; place: { gatewayAnchor: string } }>): Gateway[] {
  const sorted = [...projects].sort((a, b) => a.order - b.order);
  const mid = (sorted.length - 1) / 2;
  return sorted.map((p, i) => {
    const x = (i - mid) * GAP;
    return { slug: p.slug, anchor: p.place.gatewayAnchor, position: [x, 0, 0], keystoneAnchor: `projects.keystone.${p.slug}`, keystone: keystoneAt(x) };
  });
}

export const GATEWAYS: readonly Gateway[] = gatewaysFor(publicContent.projects);
