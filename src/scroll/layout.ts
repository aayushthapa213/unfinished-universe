import { CHAPTERS } from '../content';
import type { ChapterMeta } from '../content';
import layoutJson from '../../docs/experience/world-layout.json';

/** BLUEPRINT 3.2. Values are owned by docs/experience/world-layout.json; nothing here hard-codes them. */
export interface ChapterLayout {
  id: string;
  slug: string;
  /** Always '#' + slug. */
  anchor: string;
  /** Dwell centre on 0..1. */
  progress: number;
  dwellStart: number;
  dwellEnd: number;
  /** Key in the place's anchors for the main text block. Defaults to `<slug>.main`. */
  placeAnchor?: string;
  introSeconds?: number;
}

export interface WorldLayout {
  chapters: readonly ChapterLayout[];
  /** Document height in viewport heights x 100 (default 1260 = 9 x 140vh). */
  totalLength: number;
}

export const DEFAULT_TOTAL_LENGTH = 1260;

const row = (id: string, slug: string, progress: number, dwellStart: number, dwellEnd: number): ChapterLayout => ({
  id,
  slug,
  anchor: `#${slug}`,
  progress,
  dwellStart,
  dwellEnd,
});

/** BLUEPRINT 3.2 placeholder table: used when the layout file is bad in production. */
export const PLACEHOLDER_LAYOUT: WorldLayout = {
  totalLength: DEFAULT_TOTAL_LENGTH,
  chapters: [
    row('01', 'beginning', 0.03, 0.0, 0.06),
    row('02', 'discover', 0.145, 0.115, 0.175),
    row('03', 'journey', 0.26, 0.23, 0.29),
    row('04', 'curiosity', 0.375, 0.345, 0.405),
    row('05', 'build', 0.49, 0.46, 0.52),
    row('06', 'projects', 0.615, 0.575, 0.655),
    row('07', 'lab', 0.74, 0.71, 0.77),
    row('08', 'beyond', 0.855, 0.825, 0.885),
    row('09', 'connect', 0.97, 0.94, 1.0),
  ],
};

export class LayoutError extends Error {
  constructor(message: string) {
    super(`world-layout: ${message}`);
    this.name = 'LayoutError';
  }
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** Hand-written validator (zod stays out of the browser bundle). Throws LayoutError. */
export function validateLayout(raw: unknown, expected: readonly Pick<ChapterMeta, 'id' | 'slug'>[] = CHAPTERS): WorldLayout {
  if (!isRecord(raw) || !Array.isArray(raw.chapters)) throw new LayoutError('expected { chapters: [...] }');
  const list: unknown[] = raw.chapters;
  if (list.length !== expected.length) throw new LayoutError(`expected ${expected.length} chapters, got ${list.length}`);

  const totalLength = raw.totalLength === undefined ? DEFAULT_TOTAL_LENGTH : raw.totalLength;
  if (!isNum(totalLength) || totalLength < 100) throw new LayoutError('totalLength must be a number >= 100');

  const chapters: ChapterLayout[] = list.map((c, i) => {
    const want = expected[i];
    if (!want || !isRecord(c)) throw new LayoutError(`chapter ${i + 1} is not an object`);
    const { id, slug, anchor, progress, dwellStart, dwellEnd, placeAnchor, introSeconds } = c;
    if (id !== want.id) throw new LayoutError(`chapter ${i + 1}: id must be "${want.id}" (ids ordered 01..09), got ${String(id)}`);
    if (typeof slug !== 'string') throw new LayoutError(`chapter ${want.id}: slug must be a string`);
    if (slug !== want.slug) throw new LayoutError(`chapter ${want.id}: unknown slug "${slug}", content says "${want.slug}"`);
    if (anchor !== `#${slug}`) throw new LayoutError(`chapter ${want.id}: anchor must be "#${slug}", got ${String(anchor)}`);
    if (!isNum(progress) || !isNum(dwellStart) || !isNum(dwellEnd)) {
      throw new LayoutError(`chapter ${want.id}: progress, dwellStart, dwellEnd must be numbers`);
    }
    if (!(0 <= dwellStart && dwellStart <= progress && progress <= dwellEnd && dwellEnd <= 1)) {
      throw new LayoutError(`chapter ${want.id}: need 0 <= dwellStart <= progress <= dwellEnd <= 1`);
    }
    if (placeAnchor !== undefined && typeof placeAnchor !== 'string') throw new LayoutError(`chapter ${want.id}: placeAnchor must be a string`);
    if (introSeconds !== undefined && !(isNum(introSeconds) && introSeconds >= 0)) {
      throw new LayoutError(`chapter ${want.id}: introSeconds must be a number >= 0`);
    }
    return {
      id,
      slug,
      anchor,
      progress,
      dwellStart,
      dwellEnd,
      ...(placeAnchor !== undefined && { placeAnchor }),
      ...(introSeconds !== undefined && { introSeconds }),
    };
  });

  for (let i = 1; i < chapters.length; i++) {
    const prev = chapters[i - 1]!;
    const cur = chapters[i]!;
    if (!(prev.dwellEnd < cur.dwellStart)) {
      throw new LayoutError(`dwell windows ${prev.id} and ${cur.id} overlap or are out of order`);
    }
  }
  return { chapters, totalLength };
}

let warned = false;
/** Dev and CI throw; production logs once and uses PLACEHOLDER_LAYOUT so a bad edit never blanks the site. */
export function loadWorldLayout(raw: unknown): WorldLayout {
  try {
    return validateLayout(raw);
  } catch (e) {
    if (!import.meta.env.PROD) throw e;
    if (!warned) {
      warned = true;
      console.error(e);
    }
    return PLACEHOLDER_LAYOUT;
  }
}

/** The committed layout, validated once at module load. */
export const WORLD_LAYOUT: WorldLayout = loadWorldLayout(layoutJson);
