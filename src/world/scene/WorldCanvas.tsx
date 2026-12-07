import { PerformanceMonitor } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { WORLD_LAYOUT } from '../../scroll';
import { modeStore, useMode } from '../../state';
import { AnchorProjector } from '../camera/AnchorProjector';
import { CameraRig, createRigState } from '../camera/CameraRig';
import { createGateCamera } from '../camera/gateCam';
import { buildCameraPath, missingPlaceAnchors } from '../camera/path';
import { Atmosphere } from '../environment/Atmosphere';
import { Blades } from '../environment/Blades';
import { Causeway } from '../environment/Causeway';
import { Dust } from '../environment/Dust';
import { disposeWorldMaterials } from '../environment/materials';
import { PLACES } from '../places';
import { Seed } from '../seed/Seed';
import { onContextLost } from './contextLoss';
import { DevHook } from './DevHook';
import { PlaceWindow } from './PlaceWindow';
import { StatsOverlay } from './StatsOverlay';
import { stepTier, tierBudget, tierPin } from './tiers';

/** Marks the world ready after its first rendered frame; the shell then switches `data-layout` to world. */
function WorldReady() {
  const done = useRef(false);
  useFrame(() => {
    if (done.current) return;
    done.current = true;
    modeStore.getState().setWorldReady(true);
  });
  useEffect(() => () => modeStore.getState().setWorldReady(false), []);
  return null;
}

function ContextLossGuard() {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    const el = gl.domElement;
    el.addEventListener('webglcontextlost', onContextLost);
    return () => el.removeEventListener('webglcontextlost', onContextLost);
  }, [gl]);
  return null;
}

/**
 * Runtime tier stepping (BLUEPRINT 4.1). With frameloop="demand" an idle dwell renders no frames, and
 * PerformanceMonitor would read the gaps as low fps. So it is mounted only while the camera moves (frames
 * are continuous then): tier stepping happens during travel only. Incline happens at most once.
 */
function TierMonitor() {
  const inclined = useRef(false);
  const flips = useRef(0);
  const tier = useMode((s) => s.tier);
  const step = (dir: -1 | 1) => {
    if (flips.current > 3 || tierPin.pinned) return; // flip-flopping: settle where we are
    if (dir === 1 && inclined.current) return;
    const s = modeStore.getState();
    const next = stepTier(s.tier, dir);
    if (dir === 1 && next !== 3) return; // tier 3 is reached only by incline from 2
    if (next === s.tier) return;
    if (dir === 1) inclined.current = true;
    flips.current++;
    s.setTier(next);
  };
  return <PerformanceMonitor iterations={6} bounds={tierBudget(tier).bounds} onDecline={() => step(-1)} onIncline={() => step(1)} />;
}

/** Lazy world chunk: one canvas, the Fogbound Causeway, places mounted around the current chapter, the seed (BLUEPRINT 2.2). */
export default function WorldCanvas() {
  const tier = useMode((s) => s.tier);
  const budget = tierBudget(tier);
  const path = useMemo(() => buildCameraPath(WORLD_LAYOUT, PLACES), []);
  const rig = useMemo(createRigState, []);
  const gate = useMemo(() => createGateCamera(WORLD_LAYOUT, PLACES), []);
  const [moving, setMoving] = useState(false);
  const onMoving = useCallback((m: boolean) => setMoving(m), []);

  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const missing = missingPlaceAnchors(WORLD_LAYOUT, PLACES);
    if (missing.length) console.warn('world-layout: places lack their main anchor:', missing.join(', '));
  }, []);
  // Shared materials, textures and geometries live as long as the world (BLUEPRINT 5.3).
  useEffect(() => () => disposeWorldMaterials(), []);
  const chapters = WORLD_LAYOUT.chapters.length;

  return (
    <div className="world-stage" aria-hidden="true">
      <Canvas
        frameloop="demand"
        dpr={budget.dpr}
        gl={{ antialias: budget.antialias, powerPreference: 'high-performance' }}
        camera={{ fov: 40, near: 0.1, far: 300 }}
      >
        <Atmosphere chapters={chapters} />
        {moving && <TierMonitor />}
        <CameraRig path={path} rig={rig} gate={gate} onMoving={onMoving} />
        <Causeway chapters={chapters} />
        <Blades chapters={chapters} />
        <Dust />
        <PlaceWindow layout={WORLD_LAYOUT} places={PLACES} />
        <Seed />
        <AnchorProjector layout={WORLD_LAYOUT} places={PLACES} dwell={path.dwell} />
        <ContextLossGuard />
        <WorldReady />
        {import.meta.env.DEV && <DevHook path={path} rig={rig} />}
        {import.meta.env.DEV && <StatsOverlay />}
      </Canvas>
    </div>
  );
}
