import { describe, expect, it } from 'vitest';
import { BLADES_FULL, DUST_CAP, bladeCount, dustCount } from '../../src/world/environment/counts';
import { causewaySlabs, causewayWidth, causewayZ } from '../../src/world/environment/layout';
import { PLACE_SPACING } from '../../src/world/environment/placement';
import { TIER_BUDGETS } from '../../src/world/scene/tiers';
import { seedStateFor, touchEnvelope, TOUCH_SECONDS } from '../../src/world/seed/states';
import { GATEWAYS } from '../../src/world/places/06-projects/gateways';
import { place as place06 } from '../../src/world/places/06-projects';

describe('environment tier scaling (BLUEPRINT 4.2)', () => {
  it('tier 1 draws 40% of the blades; tiers 2 and 3 draw them all', () => {
    expect(bladeCount(TIER_BUDGETS[1])).toBe(Math.round(BLADES_FULL * 0.4));
    expect(bladeCount(TIER_BUDGETS[2])).toBe(BLADES_FULL);
    expect(bladeCount(TIER_BUDGETS[3])).toBe(BLADES_FULL);
  });

  it('dust is off at tier 1 and under 300 points on every tier', () => {
    expect(dustCount(TIER_BUDGETS[1])).toBe(0);
    expect(dustCount(TIER_BUDGETS[2])).toBeGreaterThan(0);
    for (const t of [1, 2, 3] as const) expect(dustCount(TIER_BUDGETS[t])).toBeLessThan(300);
    expect(DUST_CAP).toBeLessThan(300);
  });
});

describe('causeway', () => {
  it('is continuous from the start to past the last place, wide at places and narrow between', () => {
    const slabs = causewaySlabs(9);
    for (let i = 1; i < slabs.length; i++) expect(slabs[i]!.x - slabs[i - 1]!.x).toBeLessThan(3.5);
    expect(slabs.at(-1)!.x).toBeGreaterThan(8 * PLACE_SPACING);
    expect(causewayWidth(PLACE_SPACING)).toBeGreaterThan(causewayWidth(PLACE_SPACING * 1.5));
    for (let k = 0; k < 9; k++) expect(causewayZ(k * PLACE_SPACING)).toBeCloseTo(0, 6);
  });
});

describe('seed states (CREATIVE-DIRECTION 5)', () => {
  it('01, 02 and 06 have their own sizes, behaviours and one touch each', () => {
    expect(seedStateFor('01')).toMatchObject({ behaviour: 'breathe', touch: { kind: 'line' } });
    expect(seedStateFor('01').size).toBeLessThanOrEqual(0.01);
    expect(seedStateFor('02')).toMatchObject({ size: 0.01, behaviour: 'follow', touch: { kind: 'arc' } });
    expect(seedStateFor('06')).toMatchObject({ size: 0.01, behaviour: 'key', touch: { kind: 'line' } });
  });

  it('at 06 the seed rests on the keystone of the gate in focus (first gate by default)', () => {
    const [first, second] = GATEWAYS;
    expect(seedStateFor('06').position[0]).toBeCloseTo(first!.keystone[0]);
    expect(seedStateFor('06', second!.slug).position[0]).toBeCloseTo(second!.keystone[0]);
  });

  it('keystones are anchors keyed projects.keystone.<slug>', () => {
    for (const g of GATEWAYS) expect(place06.anchors[`projects.keystone.${g.slug}`]).toEqual(g.keystone);
  });

  it('a touch rim rises, holds and is gone after TOUCH_SECONDS', () => {
    expect(touchEnvelope(-0.1)).toBe(0);
    expect(touchEnvelope(1)).toBe(1);
    expect(touchEnvelope(TOUCH_SECONDS)).toBe(0);
  });
});
