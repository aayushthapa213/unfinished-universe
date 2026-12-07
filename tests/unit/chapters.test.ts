import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CHAPTERS } from '../../src/content';

describe('CHAPTERS', () => {
  it('has 9 chapters whose ids and slugs match docs/experience/world-layout.json', () => {
    const layout = JSON.parse(readFileSync('docs/experience/world-layout.json', 'utf8')) as {
      chapters: { id: string; slug: string }[];
    };
    expect(CHAPTERS.map((c) => [c.id, c.slug])).toEqual(layout.chapters.map((c) => [c.id, c.slug]));
  });
});
