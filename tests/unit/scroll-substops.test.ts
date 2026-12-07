import { describe, expect, it } from 'vitest';
import { gateSlugs, gateStops, GATE_STOP_RANGE, subStopAt, WORLD_LAYOUT } from '../../src/scroll';
import { publicContent } from '../../src/content/content';

const chapter = WORLD_LAYOUT.chapters.find((c) => c.slug === 'projects')!;
const dwell = [chapter.dwellStart, chapter.dwellEnd] as const;

describe('gate sub-stops (NARRATIVE 06)', () => {
  it('four gates sit at 0.53 / 0.57 / 0.61 / 0.65 and the count comes from the stop count, not a constant', () => {
    expect(gateStops(4).map((x) => +x.toFixed(4))).toEqual([0.53, 0.57, 0.61, 0.65]);
    expect(gateStops(3)).toEqual([0.53, 0.59, 0.65].map((x) => expect.closeTo(x, 6)));
    expect(gateStops(1)).toEqual([expect.closeTo(0.59, 6)]);
    expect(gateStops(0)).toEqual([]);
  });

  it('gate slugs are the public projects in content order', () => {
    expect(gateSlugs()).toEqual([...publicContent.projects].sort((a, b) => a.order - b.order).map((p) => p.slug));
  });

  it('every stop is inside the 06 dwell', () => {
    for (const s of gateStops(gateSlugs().length)) expect(s >= dwell[0] && s <= dwell[1]).toBe(true);
    expect(GATE_STOP_RANGE[0]).toBeGreaterThan(dwell[0]);
    expect(GATE_STOP_RANGE[1]).toBeLessThan(dwell[1]);
  });

  it('holds still at each stop, moves between stops, and fades the plate at the midpoint', () => {
    const n = 4;
    const stops = gateStops(n);
    stops.forEach((s, i) => {
      for (const d of [-0.006, 0, 0.006]) {
        const st = subStopAt(s + d, n, dwell);
        expect(st.pos).toBeCloseTo(i, 6);
        expect(st.hold).toBe(1);
        expect(st.index).toBe(i);
      }
    });
    const mid = subStopAt((stops[0]! + stops[1]!) / 2, n, dwell);
    expect(mid.pos).toBeGreaterThan(0.4);
    expect(mid.pos).toBeLessThan(0.6);
    expect(mid.hold).toBeCloseTo(0, 6);
    const between = subStopAt(stops[0]! + 0.02, n, dwell);
    expect(between.pos).toBeGreaterThan(0);
    expect(between.pos).toBeLessThan(1);
  });

  it('follows the gates only inside the dwell, and eases in and out', () => {
    expect(subStopAt(dwell[0] - 0.01, 4, dwell).weight).toBe(0);
    expect(subStopAt(dwell[1] + 0.01, 4, dwell).weight).toBe(0);
    expect(subStopAt(0.57, 4, dwell).weight).toBe(1);
    const w = subStopAt(0.515, 4, dwell).weight;
    expect(w).toBeGreaterThan(0);
    expect(w).toBeLessThan(1);
  });

  it('reduced motion cuts to the nearest gate with no easing', () => {
    for (let p = dwell[0]; p <= dwell[1]; p += 0.003) {
      const st = subStopAt(p, 4, dwell, true);
      expect(Number.isInteger(st.pos)).toBe(true);
      expect([0, 1]).toContain(st.weight);
      expect([0, 1]).toContain(st.hold);
    }
  });
});
