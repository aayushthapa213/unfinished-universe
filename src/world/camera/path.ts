import { CatmullRomCurve3, Vector3 } from 'three';
import type { WorldLayout } from '../../scroll';
import { DEFAULT_VIEW_POSE, originForIndex } from '../environment/placement';
import type { PlaceDefinition, Vec3 } from '../types';

export interface Pose {
  eye: Vector3;
  target: Vector3;
}

export interface CameraPath {
  /** Eye control points: each chapter's dwell eye, then its `via` points. */
  eye: CatmullRomCurve3;
  /** Target control points: one per chapter. */
  target: CatmullRomCurve3;
  /** Eye-curve parameter of each chapter's dwell pose (BLUEPRINT 3.3: index / (n - 1)). */
  chapterU: readonly number[];
  /** Absolute dwell pose per chapter. */
  dwell: readonly Pose[];
}

const add = (a: Vec3, b: Vec3) => new Vector3(a[0] + b[0], a[1] + b[1], a[2] + b[2]);
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

/** Place for each layout chapter, by id. Chapters without a place yet (07-09 until built) get undefined. */
export function placesByChapter(layout: WorldLayout, places: readonly PlaceDefinition[]): (PlaceDefinition | undefined)[] {
  return layout.chapters.map((c) => places.find((p) => p.chapterId === c.id));
}

/**
 * BLUEPRINT 3.3: per chapter in order, `origin + viewPose.eye` (then `via`) into the eye curve and
 * `origin + viewPose.target` into the target curve. A chapter with no place yet uses the default pose
 * at its default causeway origin, so the path always has one pose per chapter.
 */
export function buildCameraPath(layout: WorldLayout, places: readonly PlaceDefinition[]): CameraPath {
  const byChapter = placesByChapter(layout, places);
  const eyes: Vector3[] = [];
  const targets: Vector3[] = [];
  const eyeIndex: number[] = [];
  const dwell: Pose[] = [];
  const last = byChapter.length - 1;
  byChapter.forEach((place, i) => {
    const origin = place?.origin ?? originForIndex(i);
    const pose = place?.viewPose ?? DEFAULT_VIEW_POSE;
    const eye = add(origin, pose.eye);
    const target = add(origin, pose.target);
    eyeIndex.push(eyes.length);
    eyes.push(eye);
    targets.push(target);
    dwell.push({ eye: eye.clone(), target: target.clone() });
    if (i < last) for (const v of place?.via ?? []) eyes.push(add(origin, v));
  });
  const denom = Math.max(1, eyes.length - 1);
  return {
    eye: new CatmullRomCurve3(eyes, false, 'centripetal'),
    target: new CatmullRomCurve3(targets, false, 'centripetal'),
    chapterU: eyeIndex.map((k) => k / denom),
    dwell,
  };
}

/**
 * The scroll driver's `pathU` puts chapter k at k / (n - 1). Map it to the eye curve, whose chapter
 * parameters differ when `via` points exist. The target curve has one point per chapter and uses pathU as is.
 */
export function eyeParam(path: CameraPath, pathU: number): number {
  const u = path.chapterU;
  const n = u.length;
  if (n < 2) return 0;
  const s = clamp01(pathU) * (n - 1);
  const k = Math.min(n - 2, Math.floor(s));
  return u[k]! + (u[k + 1]! - u[k]!) * (s - k);
}

/** Sampled pose for a path parameter. Writes into `out` (no allocation) and returns it. */
export function samplePose(path: CameraPath, pathU: number, out: Pose): Pose {
  // getPoint, not getPointAt: control point k sits exactly at k / (n - 1) (BLUEPRINT 3.3).
  path.eye.getPoint(eyeParam(path, pathU), out.eye);
  path.target.getPoint(clamp01(pathU), out.target);
  return out;
}

/** Layout chapters whose place lacks the anchor their main text block hangs on (BLUEPRINT 3.2 rule 3, warn only). */
export function missingPlaceAnchors(layout: WorldLayout, places: readonly PlaceDefinition[]): string[] {
  const byChapter = placesByChapter(layout, places);
  return layout.chapters.flatMap((c, i) => {
    const place = byChapter[i];
    const key = c.placeAnchor ?? `${c.slug}.main`;
    return place && !(key in place.anchors) ? [`${c.id}: ${key}`] : [];
  });
}
