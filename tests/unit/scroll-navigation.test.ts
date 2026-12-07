import { describe, expect, it } from 'vitest';
import { parseHash, transitionKind } from '../../src/scroll';

describe('navigation rules', () => {
  it('parses chapter hashes and sub-paths, rejects unknown', () => {
    expect(parseHash('#projects')).toEqual({ slug: 'projects' });
    expect(parseHash('#projects/buildmypc')).toEqual({ slug: 'projects', sub: 'buildmypc' });
    expect(parseHash('#nope')).toBeNull();
    expect(parseHash('')).toBeNull();
  });
  it('travels up to 2 chapters, cuts with a fade beyond, always plain-cuts under reduced motion', () => {
    expect(transitionKind(0, 2, false)).toBe('travel');
    expect(transitionKind(5, 3, false)).toBe('travel');
    expect(transitionKind(0, 3, false)).toBe('fade-cut');
    expect(transitionKind(0, 1, true)).toBe('cut');
  });
});
