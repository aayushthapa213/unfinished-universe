import { useFrame, useThree } from '@react-three/fiber';
import { useMemo } from 'react';
import { Matrix4, PerspectiveCamera, Vector3 } from 'three';
import type { WorldLayout } from '../../scroll';
import { anchorStore, progressStore } from '../../state';
import type { AnchorScreen } from '../../state';
import { inPlaceWindow } from '../scene/window';
import type { PlaceDefinition } from '../types';
import type { Pose } from './path';

/** Anchors farther than this outside the viewport (fraction of its size) count as not visible (BLUEPRINT 3.5). */
const MARGIN = 0.1;
/** Distance at which headings render at scale 1. */
const REF_DISTANCE = 18;
const clamp = (x: number, lo: number, hi: number) => (x < lo ? lo : x > hi ? hi : x);

interface Entry {
  id: string;
  chapterIndex: number;
  world: Vector3;
  screen: AnchorScreen;
}

/**
 * Projects the anchors of mounted places to CSS px and writes anchorStore, once per rendered frame and
 * only when the camera, the viewport or the place window changed. No React state, no per-frame allocation.
 */
export function AnchorProjector({
  layout,
  places,
  dwell,
}: {
  layout: WorldLayout;
  places: readonly PlaceDefinition[];
  /** Absolute dwell pose per chapter, for the dwell-lock position (BLUEPRINT 3.5). */
  dwell: readonly Pose[];
}) {
  const camera = useThree((s) => s.camera);
  const entries = useMemo<Entry[]>(
    () =>
      places.flatMap((p) => {
        const chapterIndex = layout.chapters.findIndex((c) => c.id === p.chapterId);
        if (chapterIndex < 0) return [];
        return Object.entries(p.anchors).map(([id, a]) => ({
          id,
          chapterIndex,
          world: new Vector3(p.origin[0] + a[0], p.origin[1] + a[1], p.origin[2] + a[2]),
          screen: { x: 0, y: 0, scale: 1, visible: false },
        }));
      }),
    [layout, places],
  );
  const last = useMemo(
    () => ({ matrix: new Matrix4(), w: -1, h: -1, chapter: -1, v: new Vector3(), entries: null as Entry[] | null, probe: new PerspectiveCamera() }),
    [],
  );

  useFrame(({ size }) => {
    camera.updateMatrixWorld();
    const chapter = progressStore.getState().chapterIndex;
    const resized = last.w !== size.width || last.h !== size.height || last.entries !== entries;
    if (!resized && last.matrix.equals(camera.matrixWorld) && last.chapter === chapter) return;
    if (resized) {
      // Dwell-lock positions depend only on the dwell pose and the viewport: computed once per size.
      last.entries = entries;
      const probe = last.probe;
      if (camera instanceof PerspectiveCamera) probe.copy(camera, false);
      probe.aspect = size.width / Math.max(1, size.height);
      probe.updateProjectionMatrix();
      for (const e of entries) {
        const pose = dwell[e.chapterIndex];
        if (!pose) continue;
        probe.position.copy(pose.eye);
        probe.lookAt(pose.target);
        probe.updateMatrixWorld();
        last.v.copy(e.world).project(probe);
        e.screen.dwellX = ((last.v.x + 1) / 2) * size.width;
        e.screen.dwellY = ((1 - last.v.y) / 2) * size.height;
      }
    }
    last.matrix.copy(camera.matrixWorld);
    last.w = size.width;
    last.h = size.height;
    last.chapter = chapter;
    const v = last.v;
    for (const e of entries) {
      const s = e.screen;
      if (!inPlaceWindow(e.chapterIndex, chapter)) {
        if (s.visible) {
          s.visible = false;
          anchorStore.set(e.id, s);
        }
        continue;
      }
      v.copy(e.world).project(camera);
      s.x = ((v.x + 1) / 2) * size.width;
      s.y = ((1 - v.y) / 2) * size.height;
      s.scale = clamp(REF_DISTANCE / Math.max(1e-3, camera.position.distanceTo(e.world)), 0.85, 1.15);
      const lim = 1 + 2 * MARGIN;
      s.visible = v.z > -1 && v.z < 1 && Math.abs(v.x) <= lim && Math.abs(v.y) <= lim;
      anchorStore.set(e.id, s);
    }
    anchorStore.notify();
  });

  return null;
}
