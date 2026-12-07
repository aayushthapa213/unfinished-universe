import { useMode } from '../../state';
import type { Tier } from '../../state';

/** BLUEPRINT 4.2 caps for one tier. Tier 0 is never rendered (document layout). */
export interface TierBudget {
  dpr: [number, number];
  drawCalls: number;
  triangles: number;
  /** Fraction of full instance counts. */
  instances: number;
  dust: number;
  fogSheets: number;
  parallax: boolean;
  occlusion: boolean;
  directionalLight: boolean;
  antialias: boolean;
  /** Camera damping lambda (BLUEPRINT 3.3): tier 1 catches up faster at its lower frame rate. */
  damping: number;
  /** PerformanceMonitor fps bounds [lower, upper]. */
  bounds: (refreshRate: number) => [number, number];
}

const DESKTOP_BOUNDS = (hz: number): [number, number] => (hz > 90 ? [50, 80] : [40, 55]);

const T1: TierBudget = {
  dpr: [0.75, 1],
  drawCalls: 60,
  triangles: 150_000,
  instances: 0.4,
  dust: 0,
  fogSheets: 2,
  parallax: false,
  occlusion: false,
  directionalLight: false,
  antialias: false,
  damping: 8,
  bounds: () => [24, 28],
};
const T2: TierBudget = { ...T1, dpr: [1, 1.5], drawCalls: 120, triangles: 400_000, instances: 1, dust: 400, fogSheets: 4,
  parallax: true, occlusion: true, directionalLight: true, antialias: true, damping: 6, bounds: DESKTOP_BOUNDS };
const T3: TierBudget = { ...T2, dpr: [1, 2], drawCalls: 200, triangles: 800_000, dust: 1000, fogSheets: 6 };

/** Dev only: the dev hook pins the tier (stats screenshots), and runtime stepping then leaves it alone. */
export const tierPin = { pinned: false };

export const TIER_BUDGETS: Readonly<Record<Tier, TierBudget>> = { 0: T1, 1: T1, 2: T2, 3: T3 };

export function tierBudget(tier: Tier): TierBudget {
  return TIER_BUDGETS[tier];
}

export function useTierBudget(): TierBudget {
  return tierBudget(useMode((s) => s.tier));
}

/** Runtime tier steps from PerformanceMonitor (BLUEPRINT 4.1): never below 1 (that is a notice, not a forced switch), never above 3. */
export function stepTier(tier: Tier, dir: -1 | 1): Tier {
  return Math.min(3, Math.max(1, tier + dir)) as Tier;
}
