import { useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import { anchorStore } from '../../state';
import type { RigState } from '../camera/CameraRig';
import type { CameraPath } from '../camera/path';

type Xyz = [number, number, number];
export interface WorldDevHook {
  camera(): Xyz;
  first(): Xyz | null;
  dwell(index: number): Xyz | null;
  anchor(id: string): ReturnType<typeof anchorStore.get>;
  loseContext(): boolean;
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
  useEffect(() => {
    window.__uuWorld = {
      camera: () => camera.position.toArray() as Xyz,
      first: () => (rig.first ? (rig.first.toArray() as Xyz) : null),
      dwell: (i) => (path.dwell[i] ? (path.dwell[i]!.eye.toArray() as Xyz) : null),
      anchor: (id) => {
        const a = anchorStore.get(id);
        return a && { ...a };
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
  }, [camera, gl, path, rig]);
  return null;
}
