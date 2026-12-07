// Run with `npm run validate:content` (Node strips the types). Fails the build on schema or rule errors.
import { readFileSync } from 'node:fs';
import { validateContent } from '../src/content/schema.ts';

const read = (f: string): unknown => JSON.parse(readFileSync(new URL(`../src/content/data/${f}.json`, import.meta.url), 'utf8'));
const content = {
  profile: read('profile'),
  education: read('education'),
  skillGroups: read('skills'),
  projects: read('projects'),
  interests: read('interests'),
  links: read('links'),
};
const errors = validateContent(content, new Date().toISOString().slice(0, 10));
if (errors.length) {
  console.error(`validate-content: ${errors.length} problem(s)\n- ${errors.join('\n- ')}`);
  process.exit(1);
}
console.log('validate-content: ok');
