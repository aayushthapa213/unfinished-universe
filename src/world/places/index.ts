import type { PlaceDefinition } from '../types';
import { place as beginning } from './01-beginning';
import { place as discover } from './02-discover';
import { place as journey } from './03-journey';
import { place as curiosity } from './04-curiosity';
import { place as build } from './05-build';
import { place as projects } from './06-projects';

/** Places built so far, in chapter order. Chapters without one get a default pose (camera/path.ts). */
export const PLACES: readonly PlaceDefinition[] = [beginning, discover, journey, curiosity, build, projects];
