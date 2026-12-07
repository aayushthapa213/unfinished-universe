# Stage 4: vertical slice plan

Goal: prove the architecture end to end on a thin slice before building nine chapters. If the slice passes its checks, the remaining chapters are mostly content and places on a proven frame. If it fails, the failure costs little.
Reference: `docs/architecture/BLUEPRINT.md` (section numbers below point there). Creative inputs: stage2's `docs/creative/`, `docs/design/tokens.json`, `docs/experience/world-layout.json` (placeholder layout from BLUEPRINT §3.2 until it lands).

## 1. Scope

In the slice:
- **01 The Beginning**: the seed in the void, the first blade rising, a short intro (≤ 12 s per stage2's shot list, skippable from frame 1), ending in the camera at the Discover approach.
- **02 Discover Aayush**: first platform, one anchored text block set (identity, philosophy) with real verified content.
- **06 project gateway: BuildMyPC.** One gateway in the projects gallery, opening `ProjectPanel` with the full project structure (problem, concept, contribution, implementation, architecture, features, challenges, links). Picked over The Lamjung Drop because it has fewer open factual questions (scout-projects: the Lamjung Drop's placeholder phone numbers are unresolved; its relationship is now settled by captain decision Q4) and it already uses the same 3D stack. Its `aiAssistance` wording is still unverified, so the slice shows it behind the dev-only "unverified" badge (BLUEPRINT §6.4).
- The travel between them. Chapters 03–05 exist as **grey-box placeholder places and minimal sections** (heading + one line), so the scroll length, rail and deep links are real.
- **Chapter rail, Quick menu (with Contact), Skip intro, Lite/3D toggle**, document (lite) layout for all of the above, reduced-motion path, tier detection and adaptation.
- A minimal **Connect** content block reachable from the Quick menu (email + GitHub, verified links only). The 09 place itself is not in the slice.

Not in the slice: chapters 03–05 and 07–09 art and content, the Lab experiments (post-slice, section 6; the AI assistant is deferred, captain decision Q6), Blender hero assets (procedural only), deploy beyond a preview `workers.dev` URL, final copy.

## 2. Components needed

| Module | Components / files in the slice |
|---|---|
| `src/app` | `main.tsx`, `App.tsx`, `boot.ts` (tier probe, mode decision, hash on load), `ErrorBoundary` |
| `src/state` | `progressStore`, `modeStore`, `anchorStore` |
| `src/content` | `schema.ts` (zod, dev only), `types.ts`, `data/{profile,links,projects,education,skills,interests}.json` (slice subset), `index.ts` (`getContent`, `selectPublic`, `projectBySlug`, `CHAPTERS`) |
| `src/scroll` | `layout.ts` + placeholder, `math.ts`, `driver.ts`, `navigation.ts` |
| `src/animation` | `damp.ts`, `ease.ts`, `reducedMotion.ts`, `intro.ts` (intro timeline for 01) |
| `src/ui` | `DocumentFlow`, `ChapterSection`, `ChapterMarker`, `DomStage`, `ChapterRail`, `QuickMenu` (+ Contact), `SkipIntro`, `LiteToggle`, `ProjectPanel`, `LoadingVeil`, `WorldNotice` |
| `src/world/scene` | `WorldCanvas`, `PlaceWindow`, `tiers.ts` (`useTierBudget`), context-loss handler |
| `src/world/camera` | `buildCameraPath`, `CameraRig`, `AnchorProjector` |
| `src/world/environment` | `Atmosphere` (fog + gradient dome), `Causeway` (instanced platforms), `Blades` (instanced), `materials.ts` |
| `src/world/places` | `01-beginning`, `02-discover`, `03..05` grey boxes, `06-projects` (gallery stub + BuildMyPC gateway) |
| `src/world/seed` | `Seed` with states for 01, 02, 06 |
| tooling | `package.json`, lockfile, `vite.config.ts`, `tsconfig*.json`, `eslint.config.js` (with import-boundary rules), `vitest.config.ts`, `playwright.config.ts`, `scripts/check-bundle-size.ts`, `scripts/validate-content.ts`, `.github/workflows/ci.yml` |

## 3. Acceptance checks (the slice is done when all pass)

Functional
1. `/` plays the intro. "Skip intro" works from frame 1 and lands at the end-of-intro pose. Scrolling travels 01 → 02 → (03–05 grey) → 06 with the camera moving horizontally along the causeway while the page scrolls vertically.
2. Inside each dwell window, anchored text does not move on screen (pixel position stable within 1 px across 30 frames while scrolling inside the dwell).
3. `/#discover`, `/#projects` and `/#projects/buildmypc` load at the right chapter with **no fly-through** (first rendered camera pose equals the dwell pose). The last one opens the project panel.
4. Back button after rail navigation returns to the previous chapter. Reading position survives a resize and a rotation (progress within 0.005).
5. PageDown / Space / Home / End and the scrollbar work. No wheel interception (no `preventDefault` on wheel or touch in the stage; asserted by a test).
6. Keyboard: first three tab stops are Skip to content → Quick menu → Contact. Tabbing into a faded chapter's link moves the world to that chapter. Esc closes the panel and the menu.
7. **Contact in one action** from every chapter, in world mode, lite mode, reduced motion and at 360 px width.
8. Lite: `?lite=1`, the toggle, and a browser with WebGL disabled all show the same sections in the designed document layout, and the choice persists across reloads.
9. Reduced motion: intro skipped, chapters cut instead of travel, no parallax.
10. Context loss (forced with `WEBGL_lose_context` in a test) falls back to document layout at the same chapter, with a working "Restore 3D".

Quality gates
11. `tsc`, `eslint` (incl. import boundaries: `content`/`scroll` import nothing from three; `ui` imports nothing from `world`), `vitest` all green.
12. Bundle: initial JS ≤ 250 KB gzip (target ≤ 120 KB), total after world + 06 ≤ 450 KB gzip, enforced in CI.
13. axe: zero serious/critical violations on `/` in world and document layouts and with the panel open.
14. Lighthouse mobile on the document layout: performance ≥ 90, accessibility ≥ 95.
15. Performance: tier 1 holds ≥ 30 fps through 01 → 06 on the dev box with Chrome 4× CPU throttle, and on one real low-end phone if available. Draw calls and triangles within BLUEPRINT §4.2 for the current tier (dev overlay screenshot in the report).
16. Memory: a full scroll 01 → 06 → 01 twice does not grow `renderer.info.memory.geometries` / `textures` after the second pass.
17. Content: every rendered fact traces to `source`. Nothing unverified renders in a production build. No experience or certification section exists.
18. iOS Safari (real device, manual): URL-bar collapse does not re-create the canvas or jump the reading position.

## 4. Ordered tasks for Stage 4 crewmates

Each task is sized for one crewmate in one session. "Deps" must be merged first. Every task ships its own tests and updates nothing outside its folders, except T1.

| # | Task | Owner model | Deps | Delivers | Done when |
|---|---|---|---|---|---|
| T1 | **Tooling scaffold** (creates protected files, so it needs the first mate's approval of the diff) | sonnet | — | Exact pins (BLUEPRINT §1), TS 6.0.3 strict config, ESLint with boundary rules, vitest, Playwright + axe, `check-bundle-size`, CI workflow, empty module folders with `index.ts` stubs, `.gitignore` for `.env*`/`.dev.vars` | `npm ci && npm run typecheck lint test build` green in CI; size script reports the stub chunks |
| T2 | **Content module** | sonnet | T1 | zod schema + types (BLUEPRINT §6.2), slice data JSON from scout reports (profile, education, links, skills subset, BuildMyPC), `selectPublic`, `validate-content` script | Schema and rules tests (§6.3) pass; every claim has a source; unverified items excluded from public selection |
| T3 | **Scroll module** | sonnet | T1 | `layout.ts` (validator + placeholder; reads `docs/experience/world-layout.json` if present), `math.ts`, `driver.ts`, `navigation.ts` (hash/history/cut rule) | Unit tests for math and validation green; driver demo page shows progress, chapter, phase |
| T4 | **App shell + document layout** | sonnet | T2, T3 | `state/` stores, `app/boot` (tier probe, mode), `DocumentFlow`, `ChapterSection`, `ChapterMarker`, `ChapterRail`, `QuickMenu` + Contact, `SkipIntro` (stub), `LiteToggle`, `ProjectPanel`, styles from `tokens.json` | Whole slice readable and navigable with **no WebGL at all**; acceptance checks 3–8 pass in document mode; axe clean |
| T5 | **World frame: scene + camera** | opus | T3, T4 | `WorldCanvas` (lazy, tiers, PerformanceMonitor, demand frameloop, context loss), `PlaceWindow`, `buildCameraPath`, `CameraRig`, `AnchorProjector`, grey-box places 01–06 with anchors | Camera follows the layout with dwell holds; deep links land without fly-through; anchorStore receives positions; bundle split holds |
| T6 | **DomStage: anchored text + dwell lock** | opus | T4, T5 | `DomStage` (imperative transforms, snap-to-dwell, opacity by phase, faded blocks stay focusable), focus-follows-content | Acceptance checks 2 and 6 pass; no React re-render per frame (profiler check) |
| T7 | **Environment + places 01, 02, 06 gateway + seed** | opus | T5 (stage2 creative docs merged) | `Atmosphere`, `Causeway`, `Blades`, shared materials, procedural places for 01/02/06-gateway, `Seed` states | Matches CREATIVE-DIRECTION rules (max 1–2 red elements in view, no red surfaces, no bloom); tier budgets met (check 15) |
| T8 | **Chapter 01 intro** | sonnet | T5, T7 | `animation/intro.ts` timeline driving seed/blade/camera, skip control, reduced-motion end frame, deep-link bypass | Check 1 and 9 pass; intro ≤ 12 s; skip from frame 1 |
| T9 | **Project gateway → panel** | sonnet | T6, T7 | Gateway interaction in 06 (hover/focus states, ≥ 44 px hit area via a DOM button anchored to the gateway), `#projects/buildmypc` deep link, panel content from the content model | Panel opens from 3D gateway, keyboard and deep link; focus is trapped and restored; axe clean with panel open |
| T10 | **QA pass + perf** | sonnet | T1–T9 | Full Playwright smoke (BLUEPRINT §10), axe, lite route, contact-in-one-action test, Lighthouse, throttled fps + memory checks, iOS manual notes | All 18 acceptance checks reported pass/fail with evidence; failures filed as fix tasks |

Order and parallelism: T1 → (T2 ∥ T3) → T4 → T5 → (T6 ∥ T7) → (T8 ∥ T9) → T10.

## 5. Inputs the slice needs from others

- Stage 2: `docs/experience/world-layout.json` (values), `docs/design/tokens.json`, chapter slugs from `IA-AND-NAVIGATION.md`, the seed states and lighting rules from `CREATIVE-DIRECTION.md`, Chapter 01 shot list from `NARRATIVE.md`. If any is missing, T3/T4/T7/T8 use the placeholders here and flag it.
- Captain (via first mate), not blocking the slice: BuildMyPC AI-assistance wording; headline choice. Until then the dev badge stays on those claims and production hides them.

## 6. After the slice: Lab experiments (Chapter 07)

Spec: INTERACTION-SPEC §4. The AI assistant and its worker task (the old T11) are deferred by captain decision Q6, 2026-12-07. These run with the post-slice chapter work, after T10.

| # | Task | Owner | Deps | Done when |
|---|---|---|---|---|
| L1 | **Logbook export** (not crew code): the first mate picks one landed task with public commits, exports and sanitises its five excerpts into `src/content/data/lab-logbook.json` with `verified: false`; the captain approves the exact text | first mate + captain | a landed task | Approval recorded; a grep of the file finds no email address, key, local path or private repo name |
| L2 | **Logbook UI** | sonnet | T2, T4, L1 | Renders in world, lite and no-JS per the state table; hidden while unverified; commit links checked at build |
| L3 | **Growth bench core**: `generate`, `parseGrowParam`, `labStore`, controls, SVG lite view | sonnet | T4 | Determinism and cap tests pass; works with no WebGL; `?grow=` round-trips |
| L4 | **Lab place, GrowView, seed state 07**, and environment scaffolding switched to `generate` | opus | T7, L3 | Structure is one draw call; tier caps hold; reduced motion shows the finished structure; `lab` chunk ≤ 20 KB gzip in the size report |
