import type { Claim, Content, Project, Sourced } from './types';

const ok = (x: Sourced) => x.verified;
const keep = <T extends Sourced>(xs: readonly T[]): T[] => xs.filter(ok);

/** BLUEPRINT 6.3: a project needs these claims verified or it is removed whole. */
const REQUIRED: ReadonlyArray<'problem' | 'concept' | 'contribution' | 'aiAssistance' | 'maturity'> = [
  'problem',
  'concept',
  'contribution',
  'aiAssistance',
  'maturity',
];

function selectProject(p: Project): Project | null {
  if (!p.verified || REQUIRED.some((k) => !p[k].verified)) return null;
  const arch = p.architecture && p.architecture.summary.verified ? p.architecture : undefined;
  const { architecture: _drop, liveUrl, ...rest } = p;
  void _drop;
  return {
    ...rest,
    ...(arch ? { architecture: arch } : {}),
    ...(liveUrl && liveUrl.verified ? { liveUrl } : {}),
    implementation: keep<Claim>(p.implementation),
    features: keep<Claim>(p.features),
    challenges: keep<Claim>(p.challenges),
    metrics: keep(p.metrics),
    // repo.url renders only for public repos.
    repo: p.repo.visibility === 'public' ? p.repo : { visibility: 'private' },
  };
}

/** Drops every verified:false item. Unverified items stay in the data for the crew, never in the page. */
export function selectPublic(c: Content): Content {
  const { profile: p } = c;
  return {
    profile: {
      name: p.name,
      origin: p.origin,
      location: p.location,
      status: p.status,
      tagline: p.tagline,
      workflow: p.workflow,
      bio: keep(p.bio),
      philosophy: keep(p.philosophy),
      traits: keep(p.traits),
    },
    education: keep(c.education),
    skillGroups: c.skillGroups
      .map((g) => ({
        ...g,
        ...(g.summary && !g.summary.verified ? { summary: undefined } : {}),
        skills: keep(g.skills),
      }))
      .filter((g) => g.skills.length > 0),
    projects: c.projects.flatMap((p2) => selectProject(p2) ?? []).sort((a, b) => a.order - b.order),
    interests: keep(c.interests),
    links: keep(c.links),
  };
}
