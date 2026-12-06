import js from '@eslint/js';
import tseslint from 'typescript-eslint';

const THREE = ['three', 'three/*', '@react-three/*'];

/**
 * BLUEPRINT 2.1 dependency matrix. Relative paths are matched by gitignore-style
 * patterns, so a folder is forbidden with `**\/<folder>` and `**\/<folder>/**`.
 */
const dir = (name) => [`**/${name}`, `**/${name}/**`];
const rule = (patterns, message) => ({
  'no-restricted-imports': ['error', { patterns: [{ group: patterns, message }] }],
});
const FOLDERS = ['app', 'state', 'content', 'scroll', 'animation', 'ui', 'world'];
const except = (...allowed) => FOLDERS.filter((f) => !allowed.includes(f)).flatMap(dir);

export default tseslint.config(
  { ignores: ['dist', 'node_modules', 'playwright-report', 'test-results', 'coverage'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    rules: { '@typescript-eslint/consistent-type-imports': 'error' },
  },
  {
    files: ['scripts/**/*.mjs', 'eslint.config.js'],
    languageOptions: { globals: { process: 'readonly', console: 'readonly' } },
  },
  // content -> nothing
  {
    files: ['src/content/**'],
    rules: rule(
      [...THREE, 'react', 'react-dom', 'zustand', ...except('content')],
      'content imports nothing (BLUEPRINT 2.1)',
    ),
  },
  // state -> zustand only
  {
    files: ['src/state/**'],
    rules: rule([...THREE, 'react', 'react-dom', ...except('state')], 'state imports zustand only (BLUEPRINT 2.1)'),
  },
  // scroll -> state, content (types)
  {
    files: ['src/scroll/**'],
    rules: rule(
      [...THREE, 'react', 'react-dom', ...except('scroll', 'state', 'content')],
      'scroll imports state and content types only; never three/R3F (BLUEPRINT 2.1)',
    ),
  },
  // animation -> state
  {
    files: ['src/animation/**'],
    rules: rule(
      [...THREE, 'react', 'react-dom', ...except('animation', 'state')],
      'animation imports state only; no three (BLUEPRINT 2.1)',
    ),
  },
  // ui -> state, content, scroll, animation; never world, never three/R3F
  {
    files: ['src/ui/**'],
    rules: rule([...THREE, ...dir('world'), ...dir('app')], 'ui never imports three/R3F or src/world (BLUEPRINT 2.1)'),
  },
  // world -> state, content, scroll, animation (not ui, not app)
  {
    files: ['src/world/**'],
    rules: rule([...dir('ui'), ...dir('app')], 'world never imports ui or app (BLUEPRINT 2.1)'),
  },
);
