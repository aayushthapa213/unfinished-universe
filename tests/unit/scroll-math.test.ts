import { describe, expect, it } from 'vitest';
import {
  WORLD_LAYOUT as L,
  locate,
  pathUFromProgress,
  progressFromScroll,
  scrollFromProgress,
  scrollRange,
  scrollYForChapter,
  shouldRecompute,
} from '../../src/scroll';

const n = L.chapters.length;
const u = (k: number) => k / (n - 1);

describe('progress <-> scroll', () => {
  it('maps and clamps', () => {
    expect(progressFromScroll(500, 1000)).toBe(0.5);
    expect(progressFromScroll(-10, 1000)).toBe(0);
    expect(progressFromScroll(5000, 1000)).toBe(1);
    expect(progressFromScroll(10, 0)).toBe(0);
    expect(scrollFromProgress(0.25, 2000)).toBe(500);
  });
  it('range is document height minus viewport', () => {
    expect(scrollRange(1260, 800)).toBe(12.6 * 800 - 800);
  });
});

describe('locate', () => {
  it('is dwell at every chapter centre and at both window edges', () => {
    L.chapters.forEach((c, i) => {
      for (const p of [c.progress, c.dwellStart, c.dwellEnd]) {
        const loc = locate(p, L);
        expect(loc.phase).toBe('dwell');
        expect(loc.chapterIndex).toBe(i);
      }
    });
  });
  it('is travel in a gap, with local rising 0..1 and the nearer chapter reported', () => {
    const a = L.chapters[0]!;
    const b = L.chapters[1]!;
    const mid = (a.dwellEnd + b.dwellStart) / 2;
    expect(locate(mid - 0.001, L)).toMatchObject({ phase: 'travel', chapterIndex: 0 });
    expect(locate(mid + 0.001, L)).toMatchObject({ phase: 'travel', chapterIndex: 1 });
    expect(locate(mid, L).local).toBeCloseTo(0.5);
    expect(locate(a.dwellEnd + 1e-6, L).local).toBeCloseTo(0, 3);
  });
  it('clamps out-of-range progress', () => {
    expect(locate(-1, L).chapterIndex).toBe(0);
    expect(locate(2, L).chapterIndex).toBe(n - 1);
  });
});

describe('pathU', () => {
  it('holds flat through every dwell window', () => {
    L.chapters.forEach((c, k) => {
      for (let t = 0; t <= 1; t += 0.1) {
        expect(pathUFromProgress(c.dwellStart + t * (c.dwellEnd - c.dwellStart), L)).toBeCloseTo(u(k), 10);
      }
    });
  });
  it('is monotonic non-decreasing across the whole document and spans 0..1', () => {
    let prev = -1;
    for (let p = 0; p <= 1; p += 0.001) {
      const v = pathUFromProgress(p, L);
      expect(v).toBeGreaterThanOrEqual(prev - 1e-12);
      prev = v;
    }
    expect(pathUFromProgress(0, L)).toBe(0);
    expect(pathUFromProgress(1, L)).toBeCloseTo(1);
  });
  it('is continuous at window edges and strictly between ends in travel', () => {
    const a = L.chapters[1]!;
    const b = L.chapters[2]!;
    expect(pathUFromProgress(a.dwellEnd + 1e-9, L)).toBeCloseTo(u(1), 6);
    expect(pathUFromProgress(b.dwellStart - 1e-9, L)).toBeCloseTo(u(2), 6);
    const mid = pathUFromProgress((a.dwellEnd + b.dwellStart) / 2, L);
    expect(mid).toBeGreaterThan(u(1));
    expect(mid).toBeLessThan(u(2));
  });
  it('honours custom chapterU (via points)', () => {
    const cu = L.chapters.map((_, k) => k * 0.1);
    expect(pathUFromProgress(L.chapters[3]!.progress, L, { chapterU: cu })).toBeCloseTo(0.3);
  });
  it('cut mode (reduced motion) only ever returns a chapter pose', () => {
    for (let p = 0; p <= 1; p += 0.003) {
      const v = pathUFromProgress(p, L, { cut: true });
      expect(Math.abs(v * (n - 1) - Math.round(v * (n - 1)))).toBeLessThan(1e-9);
    }
  });
});

describe('scrollYForChapter and resize', () => {
  it('targets the dwell centre and throws on an unknown slug', () => {
    expect(scrollYForChapter('discover', L, 10000)).toBeCloseTo(L.chapters[1]!.progress * 10000);
    expect(() => scrollYForChapter('nope', L, 1)).toThrow();
  });
  it('resize keeps progress: the same progress maps to the same chapter at any range', () => {
    const p = progressFromScroll(scrollYForChapter('projects', L, 9000), 9000);
    for (const range of [4000, 9000, 15000]) {
      const y = scrollFromProgress(p, range);
      expect(progressFromScroll(y, range)).toBeCloseTo(p, 10);
      expect(locate(progressFromScroll(y, range), L).chapterIndex).toBe(5);
    }
  });
  it('recompute rule: width change or height change over 120 px only', () => {
    const base = { w: 390, h: 700 };
    expect(shouldRecompute(base, { w: 390, h: 760 })).toBe(false); // iOS address bar
    expect(shouldRecompute(base, { w: 390, h: 821 })).toBe(true);
    expect(shouldRecompute(base, { w: 844, h: 700 })).toBe(true); // rotation
  });
});
