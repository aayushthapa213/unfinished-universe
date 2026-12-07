import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { BoxGeometry, MathUtils, PerspectiveCamera, TorusGeometry, Vector3 } from 'three';
import type { BufferGeometry, Group, Mesh, PointLight, Sprite } from 'three';
import { WORLD_LAYOUT } from '../../scroll';
import { introStore, modeStore, progressStore, seedStore } from '../../state';
import { PALETTE, worldMaterials } from '../environment/materials';
import { PLACES } from '../places';
import type { Vec3 } from '../types';
import { PULSE_SECONDS, seedStateFor, touchEnvelope } from './states';
import type { SeedChapterState, Touch } from './states';

/** Seed movement damping: `settle`, a quick start and a long quiet landing (CREATIVE-DIRECTION 8.2). */
const SETTLE = 3;
/** Pointer follow at 02: how far the seed may stray from the opening centre (world units). */
const FOLLOW: Vec3 = [0.55, 0.35, 0];
const HALO = 7;
const EPS = 1e-3;
/** A goal farther than this (a menu jump or fade-cut) is a cut for the seed too: it does not fly the gap. */
const CUT = 30;

function touchGeometry(t: Touch): { geometry: BufferGeometry; position: Vec3; rotationZ: number } {
  if (t.kind === 'arc') {
    return { geometry: new TorusGeometry(t.radius, 0.022, 4, 16, t.arc), position: t.centre, rotationZ: t.start };
  }
  const dx = t.to[0] - t.from[0];
  const dy = t.to[1] - t.from[1];
  const len = Math.hypot(dx, dy);
  const g = new BoxGeometry(0.028, 1, 0.028);
  g.translate(0, 0.5, 0); // grows from its start point
  g.scale(1, len, 1);
  return { geometry: g, position: t.from, rotationZ: -Math.atan2(dx, dy) };
}

const originOf = (chapterId: string): Vec3 => PLACES.find((p) => p.chapterId === chapterId)?.origin ?? [0, 0, 0];

/**
 * The red seed (CREATIVE-DIRECTION 5): an emissive point, one small signal40 halo sprite, one warm point
 * light (the world's only warm light) and, for a moment on arrival, a thin rim on what it touches. Red
 * objects carry `userData.signal` so the dev hook can count red elements in view. No bloom.
 */
export function Seed() {
  const camera = useThree((s) => s.camera);
  const invalidate = useThree((s) => s.invalidate);
  const r = worldMaterials();
  const group = useRef<Group>(null);
  const core = useRef<Mesh>(null);
  const halo = useRef<Sprite>(null);
  const light = useRef<PointLight>(null);
  const touch = useRef<Mesh>(null);
  const st = useMemo(
    () => ({
      pos: new Vector3(),
      goal: new Vector3(),
      init: false,
      key: '',
      state: null as SeedChapterState | null,
      origin: [0, 0, 0] as Vec3,
      arrived: -1,
      wasIntro: false,
      touchGeo: null as BufferGeometry | null,
      pointer: { x: 0, y: 0 },
    }),
    [],
  );

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      st.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      st.pointer.y = 1 - (e.clientY / window.innerHeight) * 2;
      const { reducedMotion, tier } = modeStore.getState();
      if (st.state?.behaviour === 'follow' && !reducedMotion && tier >= 2) invalidate();
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    const unsubSeed = seedStore.subscribe(() => invalidate());
    const unsubIntro = introStore.subscribe(() => invalidate());
    return () => {
      window.removeEventListener('pointermove', onMove);
      unsubSeed();
      unsubIntro();
      st.touchGeo?.dispose();
      st.touchGeo = null;
    };
  }, [st, invalidate]);

  useFrame(({ clock }, delta) => {
    const { chapterIndex, phase } = progressStore.getState();
    const { reducedMotion, tier } = modeStore.getState();
    const seed = seedStore.getState();
    const intro = introStore.getState().frame;
    const now = clock.elapsedTime;
    const chapterId = WORLD_LAYOUT.chapters[chapterIndex]?.id ?? '01';

    // Chapter (or focused gate) changed: new state, new touch rim.
    const key = `${chapterId}:${chapterId === '06' ? seed.focus ?? '' : ''}`;
    if (key !== st.key) {
      st.key = key;
      st.state = seedStateFor(chapterId, seed.focus);
      st.origin = originOf(chapterId);
      st.arrived = -1;
      st.touchGeo?.dispose();
      st.touchGeo = null;
      const t = touch.current;
      if (t && st.state.touch) {
        const g = touchGeometry(st.state.touch);
        st.touchGeo = g.geometry;
        t.geometry = g.geometry;
        t.position.set(st.origin[0] + g.position[0], st.origin[1] + g.position[1], st.origin[2] + g.position[2]);
        t.rotation.set(0, 0, g.rotationZ);
      }
    }
    const s = st.state!;

    // Goal: the seed handle's target, else the chapter state (02 lags after the pointer).
    if (seed.target !== 'auto') st.goal.set(seed.target.x, seed.target.y, seed.target.z);
    else {
      st.goal.set(st.origin[0] + s.position[0], st.origin[1] + s.position[1], st.origin[2] + s.position[2]);
      if (s.behaviour === 'follow' && !reducedMotion && tier >= 2) {
        st.goal.x += st.pointer.x * FOLLOW[0];
        st.goal.y += st.pointer.y * FOLLOW[1];
      }
    }
    // T8: the intro moves the seed exactly (offsets from its 01 rest) and cuts to rest when it ends.
    if (intro && seed.target === 'auto') {
      st.goal.x += intro.seed.offset[0];
      st.goal.y += intro.seed.offset[1];
      st.goal.z += intro.seed.offset[2];
    }
    const cutIntro = !!intro || st.wasIntro;
    st.wasIntro = !!intro;
    let moving = false;
    if (!st.init || reducedMotion || cutIntro || st.pos.distanceTo(st.goal) > CUT) {
      st.pos.copy(st.goal);
      st.init = true;
    } else {
      const dt = Math.min(delta, 0.1);
      st.pos.x = MathUtils.damp(st.pos.x, st.goal.x, SETTLE, dt);
      st.pos.y = MathUtils.damp(st.pos.y, st.goal.y, SETTLE, dt);
      st.pos.z = MathUtils.damp(st.pos.z, st.goal.z, SETTLE, dt);
      moving = st.pos.distanceToSquared(st.goal) > EPS * EPS;
      if (!moving) st.pos.copy(st.goal);
    }
    group.current?.position.copy(st.pos);

    // Size is a fraction of the viewport height, so it reads the same at every distance.
    const fov = camera instanceof PerspectiveCamera ? camera.fov : 40;
    const viewH = 2 * camera.position.distanceTo(st.pos) * Math.tan(MathUtils.degToRad(fov) / 2);
    const breathe = s.behaviour === 'breathe' || s.behaviour === 'hover';
    const pulse = reducedMotion || !breathe ? 1 : 1 + 0.12 * Math.sin((now / PULSE_SECONDS) * Math.PI * 2);
    const size = (intro?.seed.size ?? seed.override?.size ?? s.size) * viewH * pulse;
    const opacity = (intro?.seed.opacity ?? seed.override?.opacity ?? 1);
    core.current?.scale.setScalar(size / 2);
    halo.current?.scale.setScalar(size * HALO);
    r.materials.seed.opacity = opacity;
    r.materials.seedHalo.opacity = 0.4 * opacity;
    if (light.current) light.current.intensity = 1.6 * opacity * pulse;

    // Touch: once settled in the dwell, a thin rim rises on what the seed touches, then fades.
    let touching = false;
    const t = touch.current;
    if (t) {
      if (st.arrived < 0 && phase === 'dwell' && !moving && s.touch && !reducedMotion && opacity > 0 && (!intro || intro.seed.touch)) st.arrived = now;
      const k = st.arrived < 0 ? 0 : touchEnvelope(now - st.arrived);
      touching = k > 0;
      t.visible = touching;
      r.materials.seedTouch.opacity = 0.9 * k;
      if (s.touch?.kind === 'line') t.scale.set(1, Math.min(1, (now - st.arrived) / 0.8), 1);
    }
    if (moving || touching) invalidate();
  });

  return (
    <>
      <group ref={group}>
        <mesh ref={core} geometry={r.geometries.seed} material={r.materials.seed} userData={{ signal: 'seed' }} renderOrder={3} dispose={null} />
        <sprite ref={halo} material={r.materials.seedHalo} userData={{ signal: 'seed' }} renderOrder={3} dispose={null} />
        <pointLight ref={light} color={PALETTE.signal} distance={6} decay={2} />
      </group>
      <mesh ref={touch} material={r.materials.seedTouch} visible={false} userData={{ signal: 'touch' }} renderOrder={3} dispose={null} />
    </>
  );
}
