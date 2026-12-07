import { describe, expect, it } from 'vitest';
import { decideMode, isSoftwareRenderer, tierFromSignals } from '../../src/app/boot';
import { createAnchorStore, modeStore, readSavedChoice, saveChoice } from '../../src/state';

const base = { webgl2: true, renderer: 'NVIDIA GeForce', coarsePointer: false, screenWidth: 1920 };

describe('tierFromSignals', () => {
  it('is 0 without WebGL2 or on a software renderer', () => {
    expect(tierFromSignals({ ...base, webgl2: false })).toBe(0);
    expect(tierFromSignals({ ...base, renderer: 'ANGLE (Google, Vulkan, SwiftShader)' })).toBe(0);
    expect(isSoftwareRenderer('llvmpipe (LLVM 15)')).toBe(true);
  });
  it('is 1 on low-spec signals and 2 otherwise; never 3', () => {
    expect(tierFromSignals({ ...base, deviceMemory: 4 })).toBe(1);
    expect(tierFromSignals({ ...base, hardwareConcurrency: 4 })).toBe(1);
    expect(tierFromSignals({ ...base, coarsePointer: true, screenWidth: 400 })).toBe(1);
    expect(tierFromSignals({ ...base, renderer: 'Intel(R) UHD Graphics 620' })).toBe(1);
    expect(tierFromSignals({ ...base, deviceMemory: 8, hardwareConcurrency: 12 })).toBe(2);
  });
});

describe('decideMode', () => {
  const ok = { tier: 2 as const, webgl2: true, liteParam: false, saved: null };
  it('defaults to the world on a capable device', () => expect(decideMode(ok)).toBe('world'));
  it('?lite=1 beats a saved world choice', () => expect(decideMode({ ...ok, liteParam: true, saved: 'world' })).toBe('document'));
  it('a saved lite choice wins', () => expect(decideMode({ ...ok, saved: 'lite' })).toBe('document'));
  it('no WebGL is always document, even with a saved world choice', () =>
    expect(decideMode({ tier: 0, webgl2: false, liteParam: false, saved: 'world' })).toBe('document'));
  it('a software renderer is document unless the visitor chose 3D', () => {
    expect(decideMode({ tier: 0, webgl2: true, liteParam: false, saved: null })).toBe('document');
    expect(decideMode({ tier: 0, webgl2: true, liteParam: false, saved: 'world' })).toBe('world');
  });
});

describe('saved choice', () => {
  it('round-trips and ignores junk', () => {
    const mem = new Map<string, string>();
    const storage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v) };
    expect(readSavedChoice(storage)).toBeNull();
    saveChoice('lite', storage);
    expect(readSavedChoice(storage)).toBe('lite');
    mem.set('uu:mode', 'banana');
    expect(readSavedChoice(storage)).toBeNull();
  });
  it('survives storage that throws (Safari private mode)', () => {
    const bad = {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => {
        throw new Error('denied');
      },
    };
    expect(readSavedChoice(bad)).toBeNull();
    expect(() => saveChoice('world', bad)).not.toThrow();
  });
  it('setUserLite updates mode and lifts tier 0 for "try 3D anyway"', () => {
    modeStore.setState({ tier: 0, mode: 'document', userLite: false });
    modeStore.getState().setUserLite(false);
    expect(modeStore.getState()).toMatchObject({ mode: 'world', tier: 1, userLite: false });
    modeStore.getState().setUserLite(true);
    expect(modeStore.getState()).toMatchObject({ mode: 'document', userLite: true });
  });
});

describe('anchorStore', () => {
  it('stores mutably and notifies once per notify()', () => {
    const s = createAnchorStore();
    let calls = 0;
    const off = s.subscribe(() => calls++);
    s.set('a', { x: 1, y: 2, scale: 1, visible: true });
    s.set('b', { x: 3, y: 4, scale: 1, visible: false });
    expect(calls).toBe(0);
    s.notify();
    expect(calls).toBe(1);
    expect(s.get('a')?.x).toBe(1);
    expect(s.get('zzz')).toBeUndefined();
    off();
    s.notify();
    expect(calls).toBe(1);
  });
});
