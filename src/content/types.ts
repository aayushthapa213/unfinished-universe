/** BLUEPRINT 6.2. Types only: safe for browser code to import (no zod). */
export type SourceKey = 'old-site' | 'github-profile' | 'github-repo' | 'linkedin' | 'captain' | 'live-check';
export interface SourceRef {
  key: SourceKey;
  url?: string;
  path?: string;
  /** Where in the scout report or file the fact sits. */
  note?: string;
  /** ISO date (YYYY-MM-DD). */
  checkedAt?: string;
}
export interface Sourced {
  source: SourceRef;
  verified: boolean;
}
export interface Claim extends Sourced {
  text: string;
}

export interface Profile {
  name: Claim;
  origin: Claim;
  location: Claim;
  status: Claim;
  /** Captain wording: "Agents write the first draft. I make the calls." */
  tagline: Claim;
  /** Captain wording: how AI agents are used. */
  workflow: Claim;
  bio: Claim[];
  philosophy: Claim[];
  traits: Claim[];
}

export interface EducationEntry extends Sourced {
  id: string;
  stage: 'primary' | 'secondary' | 'higher-secondary' | 'bachelor';
  label: string;
  institution: string;
  place: string;
  period?: { from?: string; to?: string };
}

export interface Skill extends Sourced {
  name: string;
  /** Project slugs that prove it (only the public gateway projects). */
  evidence: string[];
}
export interface SkillGroup {
  id: string;
  label: string;
  summary?: Claim;
  skills: Skill[];
}

export type ProjectTier = 'flagship' | 'smaller';
export type Maturity = 'complete' | 'mvp' | 'partial' | 'prototype' | 'experiment';
export interface Project extends Sourced {
  slug: string;
  name: string;
  tier: ProjectTier;
  order: number;
  year: number;
  maturity: Claim & { level: Maturity };
  problem: Claim;
  concept: Claim;
  contribution: Claim;
  aiAssistance: Claim;
  stack: Array<{ name: string; version?: string }>;
  implementation: Claim[];
  /** Absent on stubs. */
  architecture?: { summary: Claim; components: Array<{ name: string; role: string; path?: string }> };
  features: Claim[];
  challenges: Claim[];
  metrics: Array<Claim & { value: string; split: 'test' | 'validation' | 'train' | 'n/a' }>;
  media: Array<{ kind: 'image' | 'video'; src: string; alt: string; width: number; height: number; source: SourceRef }>;
  liveUrl?: Sourced & { url: string; status: number; title?: string };
  repo: { visibility: 'public' | 'private'; url?: string };
  place: { gatewayAnchor: string };
  captainChecks: string[];
}

export interface Interest extends Sourced {
  id: string;
  label: string;
  note?: string;
}
export interface Link extends Sourced {
  id: string;
  label: string;
  href: string;
  primary: boolean;
}

/** Deliberately absent: experience, certifications (BLUEPRINT 6.1). */
export interface Content {
  profile: Profile;
  education: EducationEntry[];
  skillGroups: SkillGroup[];
  projects: Project[];
  interests: Interest[];
  links: Link[];
}
export type PublicContent = Content;
