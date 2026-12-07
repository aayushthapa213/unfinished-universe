import { MathUtils } from 'three';
import { subStopAt } from '../../scroll';
import type { WorldLayout } from '../../scroll';
import type { Pose } from './path';
import type { PlaceDefinition } from '../types';
import { GATEWAYS } from '../places/06-projects/gateways';

/** Gate framing: the eye in front of the gate, a little above the causeway, looking at the opening. */
const GATE_EYE = { y: 3.2, z: 16 };
const GATE_TARGET_Y = 1.3;
/** Opened gate: the camera eases in toward the opening. */
const OPEN_EYE = { y: 2.7, z: 9 };
const OPEN_TARGET_Y = 2.0;

export interface GateCamera {
  /**
   * Moves a sampled chapter pose toward the gate in focus: the sub-stop for `progress` inside the 06 dwell,
   * or the open project's gate. Writes into `goal`; returns true when it changed it.
   */
  apply(goal: Pose, progress: number, opened: string | null, cut: boolean): boolean;
  /** Layout index of the projects chapter (-1 when absent). */
  chapterIndex: number;
}

/** The 06 sub-stop camera (NARRATIVE 06, T9). Pure data from the layout and the place definition. */
export function createGateCamera(layout: WorldLayout, places: readonly PlaceDefinition[]): GateCamera {
  const chapterIndex = layout.chapters.findIndex((c) => c.slug === 'projects');
  const chapter = layout.chapters[chapterIndex];
  const origin = places.find((p) => p.chapterId === chapter?.id)?.origin ?? [0, 0, 0];
  const n = GATEWAYS.length;
  const gx = (i: number) => origin[0] + (GATEWAYS[i]?.position[0] ?? 0);
  return {
    chapterIndex,
    apply(goal, progress, opened, cut) {
      if (!chapter || n === 0) return false;
      const dwell = [chapter.dwellStart, chapter.dwellEnd] as const;
      const open = GATEWAYS.findIndex((g) => g.slug === opened);
      if (open >= 0 && progress >= dwell[0] && progress <= dwell[1]) {
        goal.eye.set(gx(open), origin[1] + OPEN_EYE.y, origin[2] + OPEN_EYE.z);
        goal.target.set(gx(open), origin[1] + OPEN_TARGET_Y, origin[2]);
        return true;
      }
      const s = subStopAt(progress, n, dwell, cut);
      if (s.weight <= 0) return false;
      const lo = Math.min(n - 1, Math.floor(s.pos));
      const x = MathUtils.lerp(gx(lo), gx(Math.min(n - 1, lo + 1)), s.pos - lo);
      const w = s.weight;
      goal.eye.set(MathUtils.lerp(goal.eye.x, x, w), MathUtils.lerp(goal.eye.y, origin[1] + GATE_EYE.y, w), MathUtils.lerp(goal.eye.z, origin[2] + GATE_EYE.z, w));
      goal.target.set(MathUtils.lerp(goal.target.x, x, w), MathUtils.lerp(goal.target.y, origin[1] + GATE_TARGET_Y, w), MathUtils.lerp(goal.target.z, origin[2], w));
      return true;
    },
  };
}
