import type { TierBudget } from '../scene/tiers';

/** Monoliths at full count (tiers 2 and 3). */
export const BLADES_FULL = 90;
/**
 * Dust cap. The tier table allows 400 / 1000 points; CREATIVE-DIRECTION 6.6 and the T7 brief cap dust at
 * under 300, near the Still Point only. The lower cap wins.
 */
export const DUST_CAP = 240;

/** Instance count for a kind at a tier: tier 1 draws 40% (BLUEPRINT 4.2). */
export function scaledCount(full: number, budget: Pick<TierBudget, 'instances'>): number {
  return Math.round(full * budget.instances);
}

export function bladeCount(budget: Pick<TierBudget, 'instances'>): number {
  return scaledCount(BLADES_FULL, budget);
}

/** Dust is off where the tier allows none (tier 1). */
export function dustCount(budget: Pick<TierBudget, 'dust'>): number {
  return budget.dust > 0 ? Math.min(DUST_CAP, budget.dust) : 0;
}

/** Deterministic 0..1 generator, so the world looks the same on every visit and in tests. */
export function rng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
