/**
 * zod schema + cross-checks for the content model (BLUEPRINT 6).
 * Dev, test and scripts only. Browser code must `import type` from ./types;
 * tests/unit/content-bundle.test.ts fails if zod or this file reach src/ runtime imports.
 */
import { z } from 'zod';
import type { Content } from './types';

/** The four public gateway projects (captain decision 2026-12-07). */
export const GATEWAY_SLUGS = ['the-lamjung-drop', 'buildmypc', 'shopit-nepal', 'ird-coupon-checker'] as const;
export const LIVE_CHECK_MAX_AGE_DAYS = 60;

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const source = z
  .object({
    key: z.enum(['old-site', 'github-profile', 'github-repo', 'linkedin', 'captain', 'live-check']),
    url: z.url().optional(),
    path: z.string().min(1).optional(),
    note: z.string().min(1).optional(),
    checkedAt: isoDate.optional(),
  })
  .strict()
  .refine((s) => s.url || s.path || s.note, 'source needs a url, path or note that points at the evidence');
const sourced = { source, verified: z.boolean() };
const claim = z.object({ text: z.string().min(1), ...sourced }).strict();

const profile = z
  .object({
    name: claim,
    origin: claim,
    location: claim,
    status: claim,
    tagline: claim,
    workflow: claim,
    bio: z.array(claim),
    philosophy: z.array(claim),
    traits: z.array(claim),
  })
  .strict();

const education = z
  .object({
    id: z.string().min(1),
    stage: z.enum(['primary', 'secondary', 'higher-secondary', 'bachelor']),
    label: z.string().min(1),
    institution: z.string().min(1),
    place: z.string().min(1),
    period: z.object({ from: z.string().optional(), to: z.string().optional() }).strict().optional(),
    ...sourced,
  })
  .strict();

const skill = z.object({ name: z.string().min(1), evidence: z.array(z.string()), ...sourced }).strict();
const skillGroup = z
  .object({ id: z.string().min(1), label: z.string().min(1), summary: claim.optional(), skills: z.array(skill) })
  .strict();

const project = z
  .object({
    slug: z.string().min(1),
    name: z.string().min(1),
    tier: z.enum(['flagship', 'smaller']),
    order: z.number().int(),
    year: z.number().int(),
    maturity: z
      .object({ text: z.string().min(1), level: z.enum(['complete', 'mvp', 'partial', 'prototype', 'experiment']), ...sourced })
      .strict(),
    problem: claim,
    concept: claim,
    contribution: claim,
    aiAssistance: claim,
    stack: z.array(z.object({ name: z.string().min(1), version: z.string().optional() }).strict()),
    implementation: z.array(claim),
    architecture: z
      .object({
        summary: claim,
        components: z.array(
          z.object({ name: z.string().min(1), role: z.string().min(1), path: z.string().optional() }).strict(),
        ),
      })
      .strict()
      .optional(),
    features: z.array(claim),
    challenges: z.array(claim),
    metrics: z.array(
      z
        .object({
          text: z.string().min(1),
          value: z.string().min(1),
          split: z.enum(['test', 'validation', 'train', 'n/a']),
          ...sourced,
        })
        .strict(),
    ),
    media: z.array(
      z
        .object({
          kind: z.enum(['image', 'video']),
          src: z.string().min(1),
          alt: z.string().min(1),
          width: z.number().int().positive(),
          height: z.number().int().positive(),
          source,
        })
        .strict(),
    ),
    liveUrl: z
      .object({ url: z.url(), status: z.number().int(), title: z.string().optional(), ...sourced })
      .strict()
      .optional(),
    repo: z.object({ visibility: z.enum(['public', 'private']), url: z.url().optional() }).strict(),
    place: z.object({ gatewayAnchor: z.string().min(1) }).strict(),
    captainChecks: z.array(z.string()),
    ...sourced,
  })
  .strict();

const interest = z.object({ id: z.string().min(1), label: z.string().min(1), note: z.string().optional(), ...sourced }).strict();
const link = z
  .object({
    id: z.string().min(1),
    label: z.string().min(1),
    href: z.string().regex(/^(mailto:|https:\/\/)/),
    primary: z.boolean(),
    ...sourced,
  })
  .strict();

// `.strict()` also rejects `experience` and `certifications` keys (BLUEPRINT 6.1).
export const contentSchema = z
  .object({
    profile,
    education: z.array(education),
    skillGroups: z.array(skillGroup),
    projects: z.array(project),
    interests: z.array(interest),
    links: z.array(link),
  })
  .strict();

const FORBIDDEN = /movie|attendance|momo\b|assistant|anthropic/i;
const dayMs = 86_400_000;

/**
 * Schema plus the cross-file rules. Returns a list of problems; empty means valid.
 * `today` is an ISO date (injected so tests are deterministic).
 */
export function validateContent(raw: unknown, today: string): string[] {
  const parsed = contentSchema.safeParse(raw);
  if (!parsed.success) return parsed.error.issues.map((i) => `schema: ${i.path.join('.')}: ${i.message}`);
  const c: Content = parsed.data;
  const errs: string[] = [];

  const slugs = new Set(c.projects.map((p) => p.slug));
  for (const s of slugs) if (!(GATEWAY_SLUGS as readonly string[]).includes(s)) errs.push(`project "${s}" is not one of the 4 gateways`);
  if (slugs.size !== c.projects.length) errs.push('duplicate project slug');

  for (const g of c.skillGroups)
    for (const s of g.skills)
      for (const e of s.evidence)
        if (!slugs.has(e)) errs.push(`skill "${s.name}": evidence slug "${e}" is not a project`);

  for (const p of c.projects) {
    if (p.liveUrl) {
      const at = p.liveUrl.source.checkedAt;
      if (!at) errs.push(`${p.slug}: liveUrl needs source.checkedAt`);
      else if ((Date.parse(today) - Date.parse(at)) / dayMs > LIVE_CHECK_MAX_AGE_DAYS)
        errs.push(`${p.slug}: liveUrl checked ${at}, older than ${LIVE_CHECK_MAX_AGE_DAYS} days: re-check`);
    }
    if (p.repo.visibility === 'private' && p.repo.url) errs.push(`${p.slug}: private repo must not carry a url`);
  }

  const pr = c.profile;
  for (const k of ['name', 'origin', 'location', 'status', 'tagline', 'workflow'] as const)
    if (!pr[k].verified) errs.push(`profile.${k} must be verified (it is not optional)`);

  if (FORBIDDEN.test(JSON.stringify(c))) errs.push(`content mentions a forbidden term (${FORBIDDEN})`);
  return errs;
}
