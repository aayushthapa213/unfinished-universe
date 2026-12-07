// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { END_FRAME, INTRO_SECONDS, introFrame, introRunning, metaLine, playIntro, shouldPlayIntro, skipIntro } from '../../src/animation';
import { introStore, modeStore } from '../../src/state';

const base = { reducedMotion: false, hash: '', hashSlug: null, mode: 'world', seen: false, scrollY: 0 } as const;

describe('intro timeline', () => {
  it('lasts at most 12 s (the shot list is 11.5 s)', () => {
    expect(INTRO_SECONDS).toBeLessThanOrEqual(12);
  });

  it('is the end pose at and after the end, with zero offsets from the 01 dwell', () => {
    for (const t of [INTRO_SECONDS, INTRO_SECONDS + 5, 1e6]) expect(introFrame(t)).toEqual(END_FRAME);
    expect(END_FRAME.eye).toEqual([0, 0, 0]);
    expect(END_FRAME.target).toEqual([0, 0, 0]);
    expect(END_FRAME.seed.offset).toEqual([0, 0, 0]);
    expect(END_FRAME.seed.size).toBeNull();
  });

  it('is continuous into the end frame (no jump at the last tick)', () => {
    const f = introFrame(INTRO_SECONDS - 0.01);
    for (const k of [0, 1, 2]) {
      expect(Math.abs(f.eye[k]!)).toBeLessThan(0.1);
      expect(Math.abs(f.target[k]!)).toBeLessThan(0.1);
      expect(Math.abs(f.seed.offset[k]!)).toBeLessThan(0.1);
    }
    expect(f.seed.size!).toBeCloseTo(0.006, 3);
  });

  it('starts dark and closed: bars shut, name hidden, seed invisible, blade below the fog', () => {
    const f = introFrame(0);
    expect(f.bars).toBe(0);
    expect(f.name).toBe(0);
    expect(f.meta).toBe(0);
    expect(f.seed.opacity).toBe(0);
    expect(f.bladeRise).toBe(0);
  });

  it('opens the bars and fades the name in over 600 ms at shot 5 (8.5 s)', () => {
    expect(introFrame(8.4).name).toBe(0);
    expect(introFrame(8.8).name).toBeGreaterThan(0);
    expect(introFrame(9.1).name).toBe(1);
    expect(introFrame(8.5).bars).toBe(0);
    expect(introFrame(9.5).bars).toBe(1);
  });
});

describe('intro skip rules', () => {
  it('plays on a first visit to / or #beginning in world mode', () => {
    expect(shouldPlayIntro(base)).toBe(true);
    expect(shouldPlayIntro({ ...base, hash: '#beginning', hashSlug: 'beginning' })).toBe(true);
  });
  it.each([
    ['reduced motion', { reducedMotion: true }],
    ['a deep link to another chapter', { hash: '#projects', hashSlug: 'projects' }],
    ['a project deep link', { hash: '#projects/buildmypc', hashSlug: 'projects' }],
    ['an unknown hash', { hash: '#nope' }],
    ['document mode', { mode: 'document' }],
    ['a return visit in the same session', { seen: true }],
    ['a restored scroll position', { scrollY: 900 }],
  ] as const)('skips for %s', (_, patch) => {
    expect(shouldPlayIntro({ ...base, ...patch })).toBe(false);
  });
  it('composes the meta line from the two profile fields only', () => {
    expect(metaLine('Final-semester BCA student', 'Kathmandu, Nepal')).toBe('Final-semester BCA student · Kathmandu, Nepal');
  });
});

describe('intro runner', () => {
  let now = 0;
  const callbacks: FrameRequestCallback[] = [];
  const step = (ms: number) => {
    now += ms;
    const cb = callbacks.splice(0);
    for (const c of cb) c(now);
  };
  beforeEach(() => {
    now = 0;
    callbacks.length = 0;
    sessionStorage.clear();
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => callbacks.push(cb));
    vi.stubGlobal('cancelAnimationFrame', () => callbacks.splice(0));
    modeStore.setState({ introDone: true, worldReady: true });
    introStore.getState().setFrame(null);
  });
  afterEach(() => {
    skipIntro();
    vi.unstubAllGlobals();
  });

  it('shows frame 0 at once, locks scroll and sets the session flag', () => {
    playIntro();
    expect(introStore.getState().frame).toEqual(introFrame(0));
    expect(modeStore.getState().introDone).toBe(false);
    expect(document.documentElement.style.overflow).toBe('hidden');
    expect(sessionStorage.getItem('uu:intro')).toBe('1');
  });

  it('skip at any time gives the end state and unlocks scroll', () => {
    for (const ms of [0, 16, 3000, 11000]) {
      playIntro();
      step(16);
      step(ms);
      skipIntro();
      expect(introStore.getState().frame).toBeNull(); // the world then rests on the dwell pose: offsets are zero
      expect(modeStore.getState().introDone).toBe(true);
      expect(document.documentElement.style.overflow).toBe('');
      expect(document.documentElement.dataset.intro).toBeUndefined();
      expect(introRunning()).toBe(false);
    }
  });

  it('ends by itself at 11.5 s of world time', () => {
    playIntro();
    step(16);
    step(11_400);
    expect(introRunning()).toBe(true);
    step(200);
    expect(introRunning()).toBe(false);
    expect(modeStore.getState().introDone).toBe(true);
  });

  it('waits for the world: the clock does not run while it is not ready', () => {
    modeStore.setState({ worldReady: false });
    playIntro();
    step(16);
    step(5000);
    expect(introFrame(0)).toEqual(introStore.getState().frame);
    modeStore.setState({ worldReady: true });
    step(16);
    step(16);
    expect(introRunning()).toBe(true);
  });

  it('hands the page back if the world never becomes ready', () => {
    modeStore.setState({ worldReady: false });
    playIntro();
    step(16);
    step(10_500);
    expect(introRunning()).toBe(false);
    expect(document.documentElement.style.overflow).toBe('');
  });

  it('ends on wheel, touch, click and keys, but not Tab or modifiers', () => {
    const press = (init: KeyboardEventInit) => window.dispatchEvent(new KeyboardEvent('keydown', init));
    playIntro();
    press({ key: 'Tab' });
    press({ key: 'Shift' });
    press({ key: 'r', ctrlKey: true });
    expect(introRunning()).toBe(true);
    press({ key: 'ArrowDown' });
    expect(introRunning()).toBe(false);
    for (const type of ['wheel', 'touchmove', 'pointerdown']) {
      playIntro();
      window.dispatchEvent(new Event(type));
      expect(introRunning()).toBe(false);
    }
  });
});
