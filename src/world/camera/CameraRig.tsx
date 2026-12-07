import { useFrame, useThree } from '@react-three/fiber';
import { useLayoutEffect, useMemo } from 'react';
import { MathUtils, Vector3 } from 'three';
import type { Camera } from 'three';
import { modeStore, progressStore } from '../../state';
import { tierBudget } from '../scene/tiers';
import type { CameraPath, Pose } from './path';
import { samplePose } from './path';
import { startPathU } from './startPathU';

/** Below this the rig counts as settled and stops asking for frames. */
const EPS = 1e-3;
/** A frame-to-frame pathU jump wider than this many chapters is a cut (fade-cut navigation): no fly-through. */
const CUT_CHAPTERS = 1.5;
/** Longest dt the damping integrates over (a tab coming back from the background). */
const MAX_DT = 0.1;

export interface RigState {
  current: Pose;
  goal: Pose;
  lastU: number;
  /** Pose on the first rendered frame (dev hook, deep-link check). */
  first: Vector3 | null;
}

export function createRigState(): RigState {
  return { current: { eye: new Vector3(), target: new Vector3() }, goal: { eye: new Vector3(), target: new Vector3() }, lastU: 0, first: null };
}

const apply = (camera: Camera, pose: Pose) => {
  camera.position.copy(pose.eye);
  camera.lookAt(pose.target);
  camera.updateMatrixWorld();
};

/**
 * BLUEPRINT 3.3. Reads progressStore.pathU in useFrame, samples the path, damps toward it, and asks for
 * frames only while it moves. The pose is set before the first render, so a deep link never flies in.
 */
export function CameraRig({ path, rig, onMoving }: { path: CameraPath; rig: RigState; onMoving?: (moving: boolean) => void }) {
  const camera = useThree((s) => s.camera);
  const invalidate = useThree((s) => s.invalidate);
  const moving = useMemo(() => ({ value: false }), []);

  useLayoutEffect(() => {
    rig.lastU = startPathU();
    samplePose(path, rig.lastU, rig.goal);
    rig.current.eye.copy(rig.goal.eye);
    rig.current.target.copy(rig.goal.target);
    apply(camera, rig.current);
    invalidate();
    return progressStore.subscribe((s, prev) => {
      if (s.pathU !== prev.pathU) invalidate();
    });
  }, [camera, path, rig, invalidate]);

  useFrame((_, delta) => {
    const { pathU } = progressStore.getState();
    const { reducedMotion, tier } = modeStore.getState();
    samplePose(path, pathU, rig.goal);
    const cut = reducedMotion || Math.abs(pathU - rig.lastU) * (path.dwell.length - 1) > CUT_CHAPTERS;
    rig.lastU = pathU;
    const { current, goal } = rig;
    if (cut) {
      current.eye.copy(goal.eye);
      current.target.copy(goal.target);
    } else {
      const lambda = tierBudget(tier).damping;
      const dt = Math.min(delta, MAX_DT);
      for (const k of ['x', 'y', 'z'] as const) {
        current.eye[k] = MathUtils.damp(current.eye[k], goal.eye[k], lambda, dt);
        current.target[k] = MathUtils.damp(current.target[k], goal.target[k], lambda, dt);
      }
    }
    const settled = current.eye.distanceToSquared(goal.eye) < EPS * EPS && current.target.distanceToSquared(goal.target) < EPS * EPS;
    if (settled) {
      current.eye.copy(goal.eye);
      current.target.copy(goal.target);
    }
    apply(camera, current);
    rig.first ??= camera.position.clone();
    if (!settled) invalidate();
    if (moving.value === settled) {
      moving.value = !settled;
      onMoving?.(moving.value);
    }
  });

  return null;
}
