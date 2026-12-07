import education from './data/education.json';
import interests from './data/interests.json';
import links from './data/links.json';
import profile from './data/profile.json';
import projects from './data/projects.json';
import skillGroups from './data/skills.json';
import { selectPublic } from './select';
import type { Content } from './types';

/** Everything, including unverified items. Crew and tests only; pages use `publicContent`. */
export const allContent = { profile, education, skillGroups, projects, interests, links } as Content;

/** What the DOM and the 3D places may render. */
export const publicContent: Content = selectPublic(allContent);
