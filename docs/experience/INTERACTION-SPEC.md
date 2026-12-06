# Interaction specification

Tokens referenced here are in `docs/design/tokens.json`. [TECH] = `.firstmate/reports/scout-tech.md`, [PR] = `scout-projects.md`.

## 1. Principles

1. **Obvious, not hidden.** If something can be clicked it shows it at rest (a label, an underline, a button shape, or a visible marker on the 3D object). No mystery-meat hotspots, no puzzles.
2. **Every 3D interactive object has a DOM twin.** The object in the world is the visual. A real `<a>` or `<button>` positioned over it (transparent, at least 44 x 44px) is what receives pointer, focus and screen-reader events. The canvas is `aria-hidden`.
3. **Hover is a bonus.** Every hover effect also happens on `:focus-visible`, and nothing requires hover (touch has none).
4. **Feedback within 120ms.** Every press changes something visible within `fast`.
5. **One red thing.** Interaction feedback is warm white and cobalt. Red is reserved for the seed. The seed may *respond* to interaction (move, brighten) but no UI element turns red.

## 2. Element types and states

Cursor: `pointer` on links, buttons and 3D proxies; `text` in inputs; default elsewhere. No custom cursor graphic (the seed following the pointer in ch.02 is in the world, not a cursor replacement).

| Element | Rest | Hover | Focus-visible | Active (pressed) | Disabled | Hit area |
|---|---|---|---|---|---|---|
| **Primary button** (e.g. "Open project", "New seed") | warmWhite fill, void text, `label` type, radius `sm`, 12px 20px padding | fill stays warmWhite; 2px lift and a 1px cobalt line appears under it | focus ring (2px cobalt300, 3px offset) | lift removed, fill dims to warmWhiteMuted | fill midnight400, text warmWhiteSubtle, `aria-disabled`, no pointer cursor | min 44px tall |
| **Secondary button** ("Copy email", "Menu") | transparent, 1px warmWhiteSubtle border, warmWhite text | background `warmWhite08`, border warmWhite | focus ring | background `warmWhite16` | border midnight400, text warmWhiteSubtle | min 44px |
| **Text link** | cobalt200, underline 1px at 0.2em offset | warmWhite, underline 2px | focus ring | warmWhiteMuted | n/a | inline; in lists padded to 44px rows |
| **External link** | as text link + "↗" glyph and visually hidden "(opens in new tab)" | same | same | same | n/a | same |
| **Rail tick** | 8px midnight400 dot (decorative) inside a 44px target; label hidden | dot warmWhite; label tooltip appears (meta type) | focus ring around the 44px target + label shown | dot scales 0.9 | n/a | 44 x 44px |
| **Rail current** | 6 x 20px warmWhite pill (`radius.pill`) | same | same | n/a | n/a | 44 x 44px |
| **3D hotspot proxy** (gate, marker, pillar group) | object shows a resting cue: a thin warm-white label plate or a cobalt outline on its edge | object lifts 2 to 4px (or 1 to 2 degrees), cobalt rim brightens, seed moves toward it | same as hover + DOM focus ring drawn around the proxy box | object settles down 1px | n/a (not rendered if unavailable) | proxy box at least 44 x 44px, sized to the object's screen bounds |
| **Chip** (capability filter, Logbook stage) | 1px warmWhiteSubtle border, radius `xs`, warmWhite text | `warmWhite08` fill | focus ring | cobalt200 fill, void text (selected: 9.81:1) | as secondary | 44px tall |
| **Text input / textarea** | bg.input, 1px warmWhiteSubtle border, warmWhite text, placeholder warmWhiteSubtle | border warmWhiteMuted | focus ring + border warmWhite | n/a | bg void, border midnight400, `disabled` | 48px tall input |
| **Range slider** (Growth bench parameter) | native `<input type="range">` with a visible `<label>` and the current value in mono beside it; track midnight400, filled part cobalt200, 20px warmWhite thumb | thumb gets a `warmWhite08` ring | focus ring around the thumb | n/a | as text input | 44px tall row |
| **Panel close** | secondary icon button "×" with accessible name "Close" | as secondary | focus ring | as secondary | n/a | 44 x 44px |
| **Copy-to-clipboard** | secondary button "Copy email" | as secondary | focus ring | label changes to "Copied" for 2s, announced via `aria-live="polite"` | if Clipboard API missing, button hidden and email shown as selectable text | 44px |

Transitions: `fast` (120ms) `standard` for colour/border; `base` (200ms) `settle` for lifts. Reduced motion: colour only.

## 3. Projects: from gateway to detail

### 3.1 At the gate (in the world)

Each gate shows a plate: meta line (stack, year), `h3` name, one-line problem, and a primary button "Open project". The whole gate is a hotspot proxy too (same action). The seed sits in the focused gate's keystone.

### 3.2 Opening

1. Visitor activates the gate or button (or arrives at `/projects/<slug>`).
2. Camera eases into the gate opening (600ms `settle`, cut with 120ms fade in reduced motion) while the seed slides into the gate.
3. The panel opens from the gate side: a side sheet (lg+, max 46rem, `midnight700`, opaque) or full screen (phone). `pushState('/projects/<slug>')`. Focus moves to the panel's `h2`. Background content is `inert`.
4. Close: Esc, close button, Back, or clicking the dimmed world (desktop). Focus returns to the gate's button. Camera eases back.

### 3.3 Panel structure (one scrolling document, in this order)

| Block | Content | Rules |
|---|---|---|
| Header | Name (`heading`), meta (year, role, status: Live / Prototype / Private code), primary links: **Live site ↗** and **Code ↗** or "Private repository" text | Live link only if it returned 200 in the last check ([PR]). No dead links |
| Problem | 2 to 3 sentences | Sourced from the repo docs/README ([PR] dossier) |
| Concept | What it does, 2 to 4 sentences | |
| Contribution | What Aayush did: sole committer, commits and dates, and how AI agents were used | AI assistance uses the captain's wording: "I design and spec the product, direct AI agent crews to build it, and review and own every decision." (captain decision Q2, `.firstmate/HANDOFF.md`, 2026-12-07). Never imply a team or a client unless confirmed |
| Implementation | Stack as a short grouped list (mono meta) | From package manifests ([PR]) |
| Architecture | A small diagram (inline SVG, palette colours, text alternative) + 3 to 5 bullet lines | |
| Interesting functionality | 3 to 5 items, each one line | |
| Challenges | 2 to 4 items, what was hard and what was done | From commits/docs; no invented struggles |
| Screenshots | 2 to 4 images, `md` radius, captions, lazy loaded, click to enlarge (dialog with focus trap) | Only from public live pages; never admin data, personal data or crawled third-party photos ([PR] 3.3) |
| Next / previous | "Next project: <name>" button | Moves camera to the next gate and swaps the panel |

Smaller works: one panel with a list of short entries (name, one line, honest label, link), no screenshots required.

## 4. The Lab: two working experiments

The Lab holds two experiments. Both are static and free to run: no API, no AI model, no backend (captain decision Q6, 2026-12-07; the assistant is deferred, BLUEPRINT section 7). Both are real DOM inside `section#lab`, so they work in every mode. Voice is out of v1 ([TECH] 3.7).

Considered and rejected: a keyword-search "ask the site" box (it would look like the deferred assistant without being one), and a third small toy (no room to do it properly). Either can come back later as its own task.

### 4.1 The Logbook: how this site is being built

**What it does:** follows one real task from this portfolio's build through five stages: **brief → review → dispatch → verify → land**. Each stage is a frame in the Scaffold and a step in the DOM list. Opening a stage shows the stage name and date, a verbatim excerpt of the real artefact (at most 600 characters, cuts marked "[…]"), one line on what happened at that stage, and, where one exists, a link to the public commit or merge on GitHub ↗.

**Why it earns its place:** it is the evidence behind the agentic-development line in chapters 04 and 05: the actual record, not a demo. It costs nothing to run and cannot fail at runtime.

**Data:** `src/content/data/lab-logbook.json`, a curated, sanitised excerpt that **the first mate exports**. Never raw `.firstmate/` files, never private emails. Shape: `{ task: { title, summary }, stages: [{ id: 'brief'|'review'|'dispatch'|'verify'|'land', date, excerpt, note, commit?: { sha, url } }], source, verified }`. It follows the content model's honesty rules: `verified: false` until the captain approves the exact text (**⚑ captain**, NARRATIVE 07), and `selectPublic()` drops it until then. The check before approval: no email addresses, keys or tokens, local paths, private repo names, or named people other than Aayush. Commit links point only at the public site repo and are checked at build time.

**UI:** a stage list (five buttons, `aria-current="step"` on the open one) and one detail area; Previous / Next buttons. Excerpts render as quoted text (`blockquote` with a mono meta line: stage and date) and appear whole. Nothing is revealed letter by letter.

| State | What the visitor sees | Seed |
|---|---|---|
| Loading | Nothing loads separately: the data ships with the content and is in the server-rendered document. In the world the frames appear as scaffolding first (section 5) | Core, slow pulse |
| Ready | Stage list, first stage open | Steps to the open stage's frame |
| Empty (no approved excerpt) | The Logbook is not rendered; the Lab shows the Growth bench only and its intro drops the Logbook sentence. No placeholder, no "coming soon" | Core |
| Error (a commit link failed the build check) | That stage's link is left out; the excerpt stays | n/a |
| Reduced motion | The seed cuts between frames; the detail area swaps with opacity only | Static |
| Lite / no WebGL | Ordered list of the five stages, each excerpt in a `<details>`, the first one open | Static dot in the side index |
| No JS | Ordered list with every excerpt open | n/a |

**Cost:** about 4 KB gzip of UI (DOM only, in the lazy `lab` chunk) plus about 4 KB gzip of data. Tasks: one export-and-sanitise step by the first mate with captain approval, then one build task (STAGE4-SLICE section 6, L1 and L2).

### 4.2 The Growth bench: grow a causeway

**What it does:** a creative-coding playground in the Scaffold's core. The visitor sets four parameters and a scaffold structure grows out of the red seed. It is drawn by the site's own canvas and scaffold material, with no second WebGL context.

| Parameter | Control | Range (default) |
|---|---|---|
| Seed | number field + "New seed" button | 1 to 9999 (2026) |
| Branching | range slider | 0 to 1 (0.35) |
| Reach | range slider | 8 to 64 segments (24) |
| Unfinished | range slider: share of blocks left hovering, unset | 0 to 0.6 (0.2) |

The generator is deterministic: the same four values always give the same structure. "Copy link" puts them in the URL (`/?grow=2026-0.35-24-0.2#lab`), and opening that link rebuilds exactly that structure. "Reset" returns to the defaults. Each change regrows from the seed over at most 1.2 s (`settle`), debounced by 150 ms while a slider moves.

**Why it earns its place:** creative coding the visitor can touch, and honest about the site itself: the generator is the rule that builds the Causeway's scaffolding (the copy claims this only once it is true, NARRATIVE 07). It shows the "unfinished" motif as a working system rather than a texture.

**Data:** none. One pure function, `generate(params, cap) → segments` (position, direction, length, set or unset).

**Performance:** one `InstancedMesh` (one draw call) with the unlit cobalt scaffold material shared with the environment. Segment cap by tier: tier 1 at most 400, tiers 2 and 3 at most 1,500; reach is clamped to the cap and the slider shows the clamp. Generation takes under 2 ms at the cap on the main thread. Growth animates by raising the instance count, not by rebuilding. Nothing renders while the Lab is outside the chapter window (demand frameloop).

| State | What the visitor sees | Seed |
|---|---|---|
| Loading | Controls render with the DOM; the structure appears when the place loads (scaffold first, section 5) | Core, slow pulse |
| Ready / growing | The structure grows from the seed; controls are live; each slider shows its value | One brief brighten as each growth starts |
| Empty | Cannot happen: every parameter set yields at least the first segment from the seed | n/a |
| Error (invalid `?grow=` value) | Defaults are used, with a one-line note: "That link's settings weren't valid; showing the default." | n/a |
| Reduced motion | No growth animation: the finished structure appears at once (opacity cut) | Static |
| Lite / no WebGL | The same controls drive a flat SVG elevation drawn by the same generator: cobalt lines on midnight, plus one text line stating the rule and the current values. Never a blank box | Static dot |
| No JS | A still image of the default structure (pre-rendered, `alt` describes it), the rule in words, and "Needs JavaScript to grow" | n/a |

**Cost:** about 11 KB gzip (generator about 3 KB, 3D view about 3 KB, controls about 3 KB, SVG lite view about 2 KB) plus one still image (WebP, about 30 KB, lite and no-JS only). With the Logbook, the Lab is about 19 KB gzip of JS against the ~137 KB headroom in BLUEPRINT section 1.2. Tasks: L3 (generator, controls, SVG view) and L4 (Lab place, 3D view, seed state), STAGE4-SLICE section 6.

### 4.3 Shared rules

- Both experiments are reached by keyboard in DOM order (Logbook first), each under its own `h3`.
- No fake activity: nothing pulses, types or "thinks" unless the visitor has just done something.
- On phones the two sit one after the other in the plate sheet; the Growth bench's controls stack under the structure.

## 5. Loading, error and empty states

| Situation | Behaviour |
|---|---|
| First load | The DOM document renders immediately (text readable, top bar with Projects/Contact live). A minimal loader over the canvas area: void, the seed as a static dot, a mono progress line "Forming the world · 64%" based on real asset progress. Skip intro / Skip the journey available during loading |
| Slow load (> 8s) | Offer "Read as a page while it loads" (reading mode); the world takes over when ready only if the visitor chooses |
| Chapter assets lazy loading | Place appears as scaffolding lines first, then settles into stone when its assets arrive (the "unfinished" motif doing real work). Text is never waiting on assets |
| WebGL context lost | Try to restore once; if it fails, switch to reading mode with notice (IA section 6) |
| Image fails | Caption remains; image box shows a midnight panel with "Image unavailable" in meta type |
| Live project URL down | Link stays but a meta note "Live site may be asleep" appears only if a build-time check failed; never silently link to a dead page |
| Unknown route / slug | 404 rendered as a place: the Causeway with a gap in it, "Nothing has been built here yet", buttons to Projects and Contact |
| JS disabled | Server-rendered document with all content, links and contact; the Logbook is a plain ordered list with every excerpt open; the Growth bench shows its still image, its rule in words and "Needs JavaScript to grow" |

## 6. Connect

- Layout in the world: the Beacon platform with one plate: a two-line invitation (draft: "Have a problem worth solving, or something you want built? Write to me."), then the contact list as large rows (44px+): **Email** (address shown as text + "Copy" + mailto), **GitHub ↗**, and **LinkedIn ↗** only when `verified: true` in content data.
- Each row: mono label left ("EMAIL", "GITHUB"), value in `lead` type, actions right.
- Hover/focus on a row brightens the seed in its cradle (the seed responds; the row itself uses warm white and cobalt only).
- No contact form in v1: email is simpler, needs no backend, and cannot fail. (The old site had a `/api/contact` endpoint [SP]; reviving one is a post-v1 option.)
- The same contact block appears in reading mode, in the menu (email + copy), and in the 404 place.
- After copying: "Copied" for 2s, announced politely.
