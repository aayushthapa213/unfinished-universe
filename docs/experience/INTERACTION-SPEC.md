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
| **Primary button** (e.g. "Open project", "Send") | warmWhite fill, void text, `label` type, radius `sm`, 12px 20px padding | fill stays warmWhite; 2px lift and a 1px cobalt line appears under it | focus ring (2px cobalt300, 3px offset) | lift removed, fill dims to warmWhiteMuted | fill midnight400, text warmWhiteSubtle, `aria-disabled`, no pointer cursor | min 44px tall |
| **Secondary button** ("Copy email", "Menu") | transparent, 1px warmWhiteSubtle border, warmWhite text | background `warmWhite08`, border warmWhite | focus ring | background `warmWhite16` | border midnight400, text warmWhiteSubtle | min 44px |
| **Text link** | cobalt200, underline 1px at 0.2em offset | warmWhite, underline 2px | focus ring | warmWhiteMuted | n/a | inline; in lists padded to 44px rows |
| **External link** | as text link + "↗" glyph and visually hidden "(opens in new tab)" | same | same | same | n/a | same |
| **Rail tick** | 8px midnight400 dot (decorative) inside a 44px target; label hidden | dot warmWhite; label tooltip appears (meta type) | focus ring around the 44px target + label shown | dot scales 0.9 | n/a | 44 x 44px |
| **Rail current** | 6 x 20px warmWhite pill (`radius.pill`) | same | same | n/a | n/a | 44 x 44px |
| **3D hotspot proxy** (gate, marker, pillar group) | object shows a resting cue: a thin warm-white label plate or a cobalt outline on its edge | object lifts 2 to 4px (or 1 to 2 degrees), cobalt rim brightens, seed moves toward it | same as hover + DOM focus ring drawn around the proxy box | object settles down 1px | n/a (not rendered if unavailable) | proxy box at least 44 x 44px, sized to the object's screen bounds |
| **Chip** (suggested question, capability filter) | 1px warmWhiteSubtle border, radius `xs`, warmWhite text | `warmWhite08` fill | focus ring | cobalt200 fill, void text (selected: 9.81:1) | as secondary | 44px tall |
| **Text input / textarea** | bg.input, 1px warmWhiteSubtle border, warmWhite text, placeholder warmWhiteSubtle | border warmWhiteMuted | focus ring + border warmWhite | n/a | bg void, border midnight400, `disabled` | 48px tall input |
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
| Contribution | What Aayush did: sole committer, commits and dates, and how AI agents were used | Wording for AI assistance is a captain decision ([PR] 5.4). Never imply a team or a client unless confirmed |
| Implementation | Stack as a short grouped list (mono meta) | From package manifests ([PR]) |
| Architecture | A small diagram (inline SVG, palette colours, text alternative) + 3 to 5 bullet lines | |
| Interesting functionality | 3 to 5 items, each one line | |
| Challenges | 2 to 4 items, what was hard and what was done | From commits/docs; no invented struggles |
| Screenshots | 2 to 4 images, `md` radius, captions, lazy loaded, click to enlarge (dialog with focus trap) | Only from public live pages; never admin data, personal data, face images or crawled third-party photos ([PR] 3.3, 3.5) |
| Next / previous | "Next project: <name>" button | Moves camera to the next gate and swaps the panel |

Smaller works: one panel with a list of short entries (name, one line, honest label, link), no screenshots required.

## 4. The Lab: portfolio assistant

**What it is:** a working question-and-answer assistant about Aayush: projects, skills, education and contact, grounded only in the site's own content. It is the only thing in the Lab in v1. Voice input is deferred to post-v1 ([TECH] 3.7).

**Backend (contract owned by Stage 3, requirements set here):** a Cloudflare Worker endpoint calls a Claude model server-side; the API key lives in Worker secrets and never reaches the browser; the knowledge is a build-time JSON generated from the same content files the site renders; the system prompt restricts answers to that knowledge; streaming responses; rate limits per visitor and a global daily cap; input max ~500 characters ([TECH] 3.6).

### 4.1 UI

- Intro plate (2 lines): what it can answer, and that it only knows what is on this site.
- 3 suggested-question chips (draft): "What has Aayush built that's live?", "What is Aayush studying?", "How can I contact Aayush?"
- Input (textarea, Enter sends, Shift+Enter newline), Send button, character counter at 400+.
- Transcript: visitor messages right-aligned in `midnight`, answers left in `midnight700`, warmWhite text. Answers may include links into the site (e.g. a project) which navigate the world.
- Each answer that uses site content shows "From: <section name>" links underneath, so the grounding is visible.
- "How this works" disclosure (details/summary).
- Transcript lives only in memory for the visit. Nothing stored server-side beyond rate-limit counters. A one-line privacy note says so.
- `aria-live="polite"` on the transcript region; streaming text is announced once per completed answer, not per token.

### 4.2 States

| State | Trigger | What the visitor sees | Seed |
|---|---|---|---|
| Checking | Page load, `/api/assistant/health` pending | Input disabled, "Connecting…" | Dim, still |
| Ready | Health OK | Chips + input enabled | Slow pulse |
| Sending / streaming | Request in flight | Answer bubble streams text; Send becomes "Stop" | Faster pulse (2.4s) |
| Answered | Stream complete | Answer + source links | Slow pulse |
| Don't know | Model says the content doesn't cover it | Plain "That isn't on this site" + link to Contact | Slow pulse |
| Rate limited | 429 | "You've asked a lot in a short time. Try again in a minute." Input disabled with countdown | Still |
| Daily budget used | Global cap reached | "The assistant is resting for today." + links to Projects and Contact | Still, dim |
| Unavailable | Health fails, key missing, 5xx, network error | "The assistant isn't available right now." + the same links. Retry button for network errors | Still, dim |
| Refusal | `stop_reason: refusal` ([TECH] 3.6) | "I can't help with that one." | Slow pulse |
| Input too long | > 500 chars | Inline error under the input, Send disabled | n/a |

No fake answers in any state, no canned responses pretending to be the model, no typing animation while nothing is happening. If the assistant cannot work at launch, the Lab shows the intro plate with the Unavailable state rather than a mock.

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
| JS disabled | Server-rendered document with all content, links and contact; the assistant shows "Needs JavaScript" |

## 6. Connect

- Layout in the world: the Beacon platform with one plate: a two-line invitation (draft: "Have a problem worth solving, or something you want built? Write to me."), then the contact list as large rows (44px+): **Email** (address shown as text + "Copy" + mailto), **GitHub ↗**, and **LinkedIn ↗** only when `verified: true` in content data.
- Each row: mono label left ("EMAIL", "GITHUB"), value in `lead` type, actions right.
- Hover/focus on a row brightens the seed in its cradle (the seed responds; the row itself uses warm white and cobalt only).
- No contact form in v1: email is simpler, needs no backend, and cannot fail. (The old site had a `/api/contact` endpoint [SP]; reviving one is a post-v1 option.)
- The same contact block appears in reading mode, in the menu (email + copy), and in the 404 place.
- After copying: "Copied" for 2s, announced politely.
