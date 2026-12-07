import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { pathUFromProgress, WORLD_LAYOUT } from '../../src/scroll';
import type { WorldLayout } from '../../src/scroll';
import { buildCameraPath, eyeParam, missingPlaceAnchors, samplePose } from '../../src/world/camera/path';
import type { Pose } from '../../src/world/camera/path';
import { PLACES } from '../../src/world/places';
import { GATEWAYS } from '../../src/world/places/06-projects/gateways';
import type { PlaceDefinition } from '../../src/world/types';
import { publicContent } from '../../src/content/content';

const layout: WorldLayout = WORLD_LAYOUT;
const path = buildCameraPath(layout, PLACES);
const pose = (): Pose => ({ eye: new Vector3(), target: new Vector3() });
const at = (progress: number) => samplePose(path, pathUFromProgress(progress, layout), pose());
const close = (a: Vector3, b: Vector3, eps = 1e-9) => a.distanceTo(b) < eps;

describe('buildCameraPath', () => {
  it('has one dwell pose per layout chapter, places in order along +x', () => {
    expect(path.dwell).toHaveLength(layout.chapters.length);
    for (let i = 1; i < path.dwell.length; i++) expect(path.dwell[i]!.eye.x).toBeGreaterThan(path.dwell[i - 1]!.eye.x);
  });

  it('holds the camera flat through every dwell window', () => {
    layout.chapters.forEach((c, k) => {
      const span = c.dwellEnd - c.dwellStart;
      for (const f of [0, 0.25, 0.5, 0.75, 1]) {
        const p = at(c.dwellStart + span * f);
        expect(close(p.eye, path.dwell[k]!.eye), `${c.id} eye at ${f}`).toBe(true);
        expect(close(p.target, path.dwell[k]!.target), `${c.id} target at ${f}`).toBe(true);
      }
    });
  });

  it('travels monotonically along +x between dwells', () => {
    let prev = -Infinity;
    for (let i = 0; i <= 2000; i++) {
      const x = at(i / 2000).eye.x;
      expect(x).toBeGreaterThanOrEqual(prev - 1e-9);
      prev = x;
    }
    // And it really moves during travel.
    const a = layout.chapters[1]!;
    const b = layout.chapters[2]!;
    const mid = at((a.dwellEnd + b.dwellStart) / 2).eye.x;
    expect(mid).toBeGreaterThan(path.dwell[1]!.eye.x);
    expect(mid).toBeLessThan(path.dwell[2]!.eye.x);
  });

  it('deep link: the pose at a chapter anchor progress is exactly its dwell pose (no fly-through)', () => {
    layout.chapters.forEach((c, k) => {
      const p = at(c.progress);
      expect(close(p.eye, path.dwell[k]!.eye), c.slug).toBe(true);
      expect(close(p.target, path.dwell[k]!.target), c.slug).toBe(true);
    });
    const projects = layout.chapters.findIndex((c) => c.slug === 'projects');
    const place06 = PLACES.find((p) => p.chapterId === '06')!;
    const expected = new Vector3(...place06.origin).add(new Vector3(...place06.viewPose.eye));
    expect(close(at(layout.chapters[projects]!.progress).eye, expected)).toBe(true);
  });

  it('maps pathU onto the eye curve when places add via points', () => {
    const Comp = PLACES[0]!.Component;
    const places: PlaceDefinition[] = layout.chapters.map((c, i) => ({
      chapterId: c.id,
      origin: [i * 10, 0, 0],
      viewPose: { eye: [0, 2, 10], target: [0, 1, 0] },
      via: i === 0 ? [[3, 4, 10], [6, 4, 10]] : undefined,
      anchors: {},
      Component: Comp,
    }));
    const p = buildCameraPath(layout, places);
    expect(p.chapterU[0]).toBe(0);
    expect(p.chapterU[1]).toBeCloseTo(3 / 10);
    expect(eyeParam(p, 1 / 8)).toBeCloseTo(3 / 10);
    for (let k = 0; k < layout.chapters.length; k++) {
      const s = samplePose(p, k / (layout.chapters.length - 1), pose());
      expect(close(s.eye, p.dwell[k]!.eye, 1e-6)).toBe(true);
    }
  });
});

describe('places', () => {
  it('every built place carries its chapter main anchor', () => {
    expect(missingPlaceAnchors(layout, PLACES)).toEqual([]);
  });

  it('projects place has one gateway anchor per public project, keyed by content', () => {
    const place06 = PLACES.find((p) => p.chapterId === '06')!;
    expect(GATEWAYS).toHaveLength(publicContent.projects.length);
    for (const p of publicContent.projects) expect(place06.anchors).toHaveProperty([p.place.gatewayAnchor]);
    for (const g of GATEWAYS) expect(g.anchor).toBe(`projects.gateway.${g.slug}`);
  });
});
