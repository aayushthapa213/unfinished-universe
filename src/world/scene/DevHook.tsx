import { useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import { Box3, Frustum, Matrix4, Sphere, Vector3 } from 'three';
import type { Camera, Object3D, Scene } from 'three';
import { anchorStore, modeStore } from '../../state';
import type { Tier } from '../../state';
import { SIGNAL_HEX } from '../environment/materials';
import { tierPin } from './tiers';
import type { RigState } from '../camera/CameraRig';
import type { CameraPath } from '../camera/path';

type Xyz = [number, number, number];
export interface WorldDevHook {
  camera(): Xyz;
  first(): Xyz | null;
  dwell(index: number): Xyz | null;
  anchor(id: string): ReturnType<typeof anchorStore.get>;
  loseContext(): boolean;
  /** Draw calls and triangles of the last rendered frame, and the tier. */
  stats(): { calls: number; triangles: number; tier: Tier };
  /** Distinct red elements in view: the seed (point + halo count as one), what it touches, and any other signal-coloured mesh or sprite. */
  red(): number;
  /** Sets the tier and pins it (runtime stepping stops). */
  setTier(t: Tier): void;
}

declare global {
  interface Window {
    __uuWorld?: WorldDevHook;
  }
}

/** Dev only (mounted behind import.meta.env.DEV, so production drops it): camera and anchors for e2e. */
export function DevHook({ path, rig }: { path: CameraPath; rig: RigState }) {
  const camera = useThree((s) => s.camera);
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    window.__uuWorld = {
      camera: () => camera.position.toArray() as Xyz,
      first: () => (rig.first ? (rig.first.toArray() as Xyz) : null),
      dwell: (i) => (path.dwell[i] ? (path.dwell[i]!.eye.toArray() as Xyz) : null),
      anchor: (id) => {
        const a = anchorStore.get(id);
        return a && { ...a };
      },
      stats: () => ({ calls: gl.info.render.calls, triangles: gl.info.render.triangles, tier: modeStore.getState().tier }),
      red: () => countRed(scene, camera),
      setTier: (t) => {
        tierPin.pinned = true;
        modeStore.getState().setTier(t);
      },
      loseContext: () => {
        const ext = gl.getContext().getExtension('WEBGL_lose_context');
        ext?.loseContext();
        return !!ext;
      },
    };
    return () => {
      delete window.__uuWorld;
    };
  }, [camera, gl, scene, path, rig]);
  return null;
}

function shown(o: Object3D): boolean {
  for (let p: Object3D | null = o; p; p = p.parent) if (!p.visible) return false;
  return true;
}

/** Red element = a visible, non-transparent-to-nothing mesh or sprite in the signal colour, inside the frustum. */
function countRed(scene: Scene, camera: Camera): number {
  camera.updateMatrixWorld();
  const frustum = new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  const groups = new Set<string>();
  const box = new Box3();
  const sphere = new Sphere();
  scene.traverse((o) => {
    const m = (o as { material?: { color?: { getHex(): number }; opacity?: number } }).material;
    if (!m?.color || m.color.getHex() !== SIGNAL_HEX || (m.opacity ?? 1) <= 0.01) return;
    if (!('isMesh' in o) && !('isSprite' in o)) return;
    if (!shown(o)) return;
    const inView = 'isSprite' in o ? frustum.containsPoint(o.getWorldPosition(new Vector3())) : frustum.intersectsSphere(box.setFromObject(o).getBoundingSphere(sphere));
    if (inView) groups.add((o.userData.signal as string | undefined) ?? o.uuid);
  });
  return groups.size;
}
