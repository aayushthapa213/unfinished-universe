import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PLACEHOLDER_LAYOUT, LayoutError, loadWorldLayout, validateLayout } from '../../src/scroll';

const committed = JSON.parse(readFileSync('docs/experience/world-layout.json', 'utf8')) as {
  chapters: Record<string, unknown>[];
};
const clone = () => structuredClone(committed);
const bad = (mutate: (l: ReturnType<typeof clone>) => void) => {
  const l = clone();
  mutate(l);
  return () => validateLayout(l);
};

describe('layout validation', () => {
  it('accepts the committed world-layout.json', () => {
    const l = validateLayout(committed);
    expect(l.chapters).toHaveLength(9);
    expect(l.totalLength).toBe(1260);
  });
  it('accepts the placeholder (as plain JSON)', () => {
    expect(() => validateLayout(JSON.parse(JSON.stringify(PLACEHOLDER_LAYOUT)))).not.toThrow();
  });
  it('rejects a non-object and a missing chapters array', () => {
    expect(() => validateLayout(null)).toThrow(LayoutError);
    expect(() => validateLayout({})).toThrow(/chapters/);
  });
  it('rejects the wrong chapter count', () => {
    expect(bad((l) => l.chapters.pop())).toThrow(/expected 9 chapters/);
  });
  it('rejects overlapping dwell windows', () => {
    expect(bad((l) => (l.chapters[1]!.dwellStart = 0.03))).toThrow(/overlap/);
  });
  it('rejects a dwell window that excludes its centre', () => {
    expect(bad((l) => (l.chapters[2]!.progress = 0.5))).toThrow(/dwellStart <= progress/);
  });
  it('rejects an unknown slug', () => {
    expect(bad((l) => (l.chapters[3]!.slug = 'nope'))).toThrow(/unknown slug/);
  });
  it('rejects anchor !== "#" + slug', () => {
    expect(bad((l) => (l.chapters[0]!.anchor = 'beginning'))).toThrow(/anchor must be "#beginning"/);
    expect(bad((l) => (l.chapters[0]!.anchor = '#discover'))).toThrow(/anchor/);
  });
  it('rejects ids that are not ordered 01..09', () => {
    expect(
      bad((l) => {
        const [a, b] = [l.chapters[0]!, l.chapters[1]!];
        l.chapters[0] = b;
        l.chapters[1] = a;
      }),
    ).toThrow(/ids ordered/);
  });
  it('rejects non-numeric positions and a bad totalLength', () => {
    expect(bad((l) => (l.chapters[0]!.progress = '0.1'))).toThrow(/numbers/);
    expect(bad((l) => Object.assign(l, { totalLength: 5 }))).toThrow(/totalLength/);
  });
  it('loadWorldLayout throws outside production and passes good input', () => {
    expect(() => loadWorldLayout({ chapters: [] })).toThrow(LayoutError);
    expect(loadWorldLayout(committed).chapters).toHaveLength(9);
  });
});
