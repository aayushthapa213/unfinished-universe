import { useFrame, useThree } from '@react-three/fiber';
import { useLayoutEffect, useMemo } from 'react';
import { MathUtils, Vector3 } from 'three';
import type { Camera } from 'three';
import { gateStore, introStore, modeStore, progressStore } from '../../state';
import { tierBudget } from '../scene/tiers';
import type { GateCamera } from './gateCam';
import type { CameraPath, Pose } from './path';
import { samplePose } from './path';
import { startPathU, startProgress } from './startPathU';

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
  /** The intro drove the last frame, so its end is a cut to the dwell pose, not a glide. */
  wasIntro: boolean;
  /** Pose on the first rendered frame (dev hook, deep-link check). */
  first: Vector3 | null;
}

export function createRigState(): RigState {
  return { current: { eye: new Vector3(), target: new Vector3() }, goal: { eye: new Vector3(), target: new Vector3() }, lastU: 0, wasIntro: false, first: null };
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
export function CameraRig({ path, rig, gate, onMoving }: { path: CameraPath; rig: RigState; gate: GateCamera; onMoving?: (moving: boolean) => void }) {
  const camera = useThree((s) => s.camera);
  const invalidate = useThree((s) => s.invalidate);
  const moving = useMemo(() => ({ value: false }), []);

  useLayoutEffect(() => {
    rig.lastU = startPathU();
    samplePose(path, rig.lastU, rig.goal);
    gate.apply(rig.goal, startProgress(), gateStore.getState().opened, modeStore.getState().reducedMotion);
    const intro0 = introStore.getState().frame;
    if (intro0) {
      rig.goal.eye.x += intro0.eye[0];
      rig.goal.eye.y += intro0.eye[1];
      rig.goal.eye.z += intro0.eye[2];
      rig.goal.target.x += intro0.target[0];
      rig.goal.target.y += intro0.target[1];
      rig.goal.target.z += intro0.target[2];
    }
    rig.current.eye.copy(rig.goal.eye);
    rig.current.target.copy(rig.goal.target);
    apply(camera, rig.current);
    invalidate();
    const offProgress = progressStore.subscribe((s, prev) => {
      // Inside 06 the path is flat, but the gate sub-stops move the camera with the scroll position.
      if (s.pathU !== prev.pathU || (s.progress !== prev.progress && s.chapterIndex === gate.chapterIndex)) invalidate();
    });
    const offIntro = introStore.subscribe(() => invalidate());
    const offGate = gateStore.subscribe((s, prev) => s.opened !== prev.opened && invalidate());
    return () => {
      offProgress();
      offIntro();
      offGate();
    };
  }, [camera, path, rig, gate, invalidate]);

  useFrame((_, delta) => {
    const { pathU } = progressStore.getState();
    const { reducedMotion, tier } = modeStore.getState();
    samplePose(path, pathU, rig.goal);
    gate.apply(rig.goal, progressStore.getState().progress, gateStore.getState().opened, reducedMotion);
    // T8: the intro adds its offsets to the dwell pose and moves the camera itself (no damping); its end is a cut.
    const intro = introStore.getState().frame;
    if (intro) {
      rig.goal.eye.x += intro.eye[0];
      rig.goal.eye.y += intro.eye[1];
      rig.goal.eye.z += intro.eye[2];
      rig.goal.target.x += intro.target[0];
      rig.goal.target.y += intro.target[1];
      rig.goal.target.z += intro.target[2];
    }
    const cut = reducedMotion || !!intro || rig.wasIntro || Math.abs(pathU - rig.lastU) * (path.dwell.length - 1) > CUT_CHAPTERS;
    rig.lastU = pathU;
    rig.wasIntro = !!intro;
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
