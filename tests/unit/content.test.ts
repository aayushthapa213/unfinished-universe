import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { allContent, publicContent } from '../../src/content/content';
import { GATEWAY_SLUGS, validateContent } from '../../src/content/schema';
import { selectPublic } from '../../src/content/select';
import type { Content } from '../../src/content/types';

const TODAY = '2026-12-07';
const clone = (): Content => structuredClone(allContent);
const bmpc = (c: Content) => c.projects.find((p) => p.slug === 'buildmypc')!;

describe('content validation (BLUEPRINT 6.3)', () => {
  it('slice data is valid', () => {
    expect(validateContent(allContent, TODAY)).toEqual([]);
  });
  it('rejects experience and certifications fields', () => {
    expect(validateContent({ ...allContent, experience: [] }, TODAY)).not.toEqual([]);
    expect(validateContent({ ...allContent, certifications: [] }, TODAY)).not.toEqual([]);
  });
  it('rejects media without alt, width or height', () => {
    const c = clone();
    bmpc(c).media = [{ kind: 'image', src: '/a.webp', alt: '', width: 0, height: 10, source: { key: 'captain', note: 'x' } }];
    expect(validateContent(c, TODAY)).not.toEqual([]);
  });
  it('rejects a liveUrl checked more than 60 days ago, accepts 60', () => {
    expect(validateContent(allContent, '2027-02-05')).toEqual([]);
    expect(validateContent(allContent, '2027-02-06').join()).toMatch(/older than 60 days/);
  });
  it('rejects a skill whose evidence slug is not a project', () => {
    const c = clone();
    c.skillGroups[0]!.skills[0]!.evidence = ['movie-recommendation-system'];
    expect(validateContent(c, TODAY).join()).toMatch(/evidence slug/);
  });
  it('rejects a project outside the 4 gateways', () => {
    const c = clone();
    c.projects.push({ ...bmpc(c), slug: 'attendance' });
    expect(validateContent(c, TODAY).join()).toMatch(/not one of the 4 gateways/);
  });
  it('rejects a private repo with a url and a source with no evidence pointer', () => {
    const c = clone();
    bmpc(c).repo = { visibility: 'private', url: 'https://github.com/x/y' };
    expect(validateContent(c, TODAY).join()).toMatch(/private repo/);
    const d = clone();
    d.profile.name.source = { key: 'captain' };
    expect(validateContent(d, TODAY)).not.toEqual([]);
  });
  it('has no Movie, attendance or assistant entries', () => {
    expect(JSON.stringify(allContent)).not.toMatch(/movie|attendance|assistant|anthropic/i);
    expect(GATEWAY_SLUGS).toHaveLength(4);
  });
});

describe('captain wording (binding)', () => {
  it('is present verbatim and verified', () => {
    expect(allContent.profile.tagline.text).toBe('Agents write the first draft. I make the calls.');
    expect(allContent.profile.workflow.text).toBe(
      'I design and spec the product, direct AI agent crews to build it, and review and own every decision.',
    );
    expect(bmpc(allContent).aiAssistance).toMatchObject({ text: allContent.profile.workflow.text, verified: true });
    expect(bmpc(allContent).aiAssistance.source.key).toBe('captain');
  });
  it('every project carries the captain AI wording, verified', () => {
    for (const p of allContent.projects) {
      expect(p.aiAssistance.text).toBe(allContent.profile.workflow.text);
      expect(p.aiAssistance.verified).toBe(true);
      expect(p.aiAssistance.source.key).toBe('captain');
    }
  });
  it('holds no contact details, image paths or live-API claims in the 3 new entries', () => {
    const text = JSON.stringify(allContent.projects.filter((p) => p.slug !== 'buildmypc'));
    expect(text).not.toMatch(/\+977|@[a-z0-9-]+\.(com|np)|\.(jpe?g|png|webp)(?![a-z])/i);
  });
  it('frames The Lamjung Drop as a real business built as practice', () => {
    const lamjung = allContent.projects.find((p) => p.slug === 'the-lamjung-drop')!;
    expect(lamjung.concept.text).toBe(
      'The Lamjung Drop is a real local business. Aayush built this site as practice, not as a commissioned client job.',
    );
  });
  it('education has the 4 steps in order', () => {
    expect(allContent.education.map((e) => e.stage)).toEqual(['primary', 'secondary', 'higher-secondary', 'bachelor']);
  });
});

describe('selectPublic', () => {
  it('keeps all 4 gateways, ordered by the order field', () => {
    expect(publicContent.projects.map((p) => p.slug)).toEqual([
      'the-lamjung-drop',
      'buildmypc',
      'shopit-nepal',
      'ird-coupon-checker',
    ]);
  });
  it('drops a project whose aiAssistance is not verified', () => {
    const c = clone();
    c.projects.find((p) => p.slug === 'shopit-nepal')!.aiAssistance.verified = false;
    expect(selectPublic(c).projects.map((p) => p.slug)).not.toContain('shopit-nepal');
    expect(selectPublic(c).projects).toHaveLength(3);
  });
  it('drops an unverified project claim, item and project', () => {
    const c = clone();
    bmpc(c).problem.verified = false;
    expect(selectPublic(c).projects.map((p) => p.slug)).toEqual(['the-lamjung-drop', 'shopit-nepal', 'ird-coupon-checker']);
    const d = clone();
    d.education[0]!.verified = false;
    d.skillGroups[0]!.skills[0]!.verified = false;
    d.links[2]!.verified = false;
    const out = selectPublic(d);
    expect(out.education).toHaveLength(3);
    expect(out.skillGroups[0]!.skills).toHaveLength(4);
    expect(out.links.map((l) => l.id)).toEqual(['email', 'github']);
  });
  it('drops a group with no verified skills and an unverified liveUrl', () => {
    const c = clone();
    c.skillGroups[2]!.skills.forEach((s) => (s.verified = false));
    bmpc(c).liveUrl!.verified = false;
    const out = selectPublic(c);
    expect(out.skillGroups.map((g) => g.id)).toEqual(['frontend', 'backend']);
    expect(out.projects.find((p) => p.slug === 'buildmypc')!.liveUrl).toBeUndefined();
  });
  it('never exposes a private repo url', () => {
    const c = clone();
    bmpc(c).repo = { visibility: 'private', url: 'https://github.com/x/y' };
    expect(selectPublic(c).projects.find((p) => p.slug === 'buildmypc')!.repo.url).toBeUndefined();
  });
  it('public content has no unverified item anywhere', () => {
    const walk = (x: unknown): void => {
      if (Array.isArray(x)) x.forEach(walk);
      else if (x && typeof x === 'object') {
        if ('verified' in x) expect((x as { verified: boolean }).verified).toBe(true);
        Object.values(x).forEach(walk);
      }
    };
    walk(publicContent);
  });
  it('lists LinkedIn as a verified link only', () => {
    expect(publicContent.links.map((l) => l.id)).toContain('linkedin');
  });
});

describe('browser bundle stays zod-free', () => {
  const files = (dir: string): string[] =>
    readdirSync(dir).flatMap((f) => {
      const p = join(dir, f);
      return statSync(p).isDirectory() ? files(p) : /\.(ts|tsx)$/.test(p) ? [p] : [];
    });
  it('no src file value-imports zod or content/schema (type imports only)', () => {
    const bad = /(?:^|\n)\s*(?:import|export)\s+(?!type\b)[^;]*?from\s+['"](?:zod|[^'"]*\/schema(?:\.ts)?)['"]|import\(\s*['"](?:zod|[^'"]*schema)['"]/;
    const offenders = files('src').filter((f) => !f.endsWith('schema.ts') && bad.test(readFileSync(f, 'utf8')));
    expect(offenders).toEqual([]);
  });
});
