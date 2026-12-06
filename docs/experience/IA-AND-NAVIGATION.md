# Information architecture and navigation

Scroll system and rendering are owned by the Stage 3 architecture ([TECH] = `.firstmate/reports/scout-tech.md`: native document scroll, sticky canvas, one progress value 0 to 1, chapter anchors as real element ids). This document owns the places, their progress values, and how people move between them.

## 1. Information architecture

### 1.1 Routes and anchors

The site is one document. Every chapter is a real `<section id>` in reading order, so the same structure serves the world, the lite mode, screen readers and search engines.

| Route | Content | Notes |
|---|---|---|
| `/` | Whole experience, starting at ch.01 | Intro plays on first visit in a session |
| `/#beginning` | 01 The Still Point | |
| `/#discover` | 02 The Listening Arch | |
| `/#journey` | 03 The Stepstones | |
| `/#curiosity` | 04 The Lookout | |
| `/#build` | 05 The Works | |
| `/#projects` | 06 The Gateways | Lands at the first gate |
| `/projects/<slug>` | Project detail panel opened over the Gateways, camera at that project's gate | Real URL (pushState). Server/Worker serves the same app shell; panel content is also server-rendered in the document for no-JS reading |
| `/#lab` | 07 The Scaffold | |
| `/?grow=<seed>-<branching>-<reach>-<unfinished>#lab` | 07 with the Growth bench set to those values | Made by the bench's "Copy link". Invalid values fall back to the defaults with a one-line note |
| `/#beyond` | 08 The Far Edge | |
| `/#connect` | 09 The Beacon | |
| `/?mode=lite` | Reading mode (lite) | Also toggled in the menu; choice stored in localStorage |

Project slugs (from [PR]): `lamjung-drop`, `buildmypc`, `shopit-nepal`, `ird-coupon-checker`, and `smaller-works` for the alcove group. The slug list is data, not code.

Loading `/#projects` or `/projects/<slug>` directly skips the intro and places the camera at that place with no fly-through ([TECH] 3.1 test plan).

### 1.2 Content hierarchy per chapter

`section#slug` > `p.meta` (chapter number "06 / 09" and place name) > `h2` (chapter title) > lead paragraph > content blocks (plates). The `h1` is the name in ch.01. Projects inside 06 are `article` elements with `h3` names. This is the order in the DOM regardless of where plates appear on screen.

There is no Certifications section and no Experience section anywhere (none found, [SP]).

## 2. Spatial map

The Causeway runs left to right. Progress (0 to 1) is the camera's position along it and equals the page's scroll progress. Stage 3 consumes these values from `docs/experience/world-layout.json` (schema `{chapters:[{id,slug,anchor,progress,dwellStart,dwellEnd}]}`); between dwell ranges the camera travels, inside them it holds still so text can be read.

```
 progress 0.0       0.1        0.2        0.3        0.4        0.5        0.6        0.7        0.8        0.9       1.0
          |----------|----------|----------|----------|----------|----------|----------|----------|----------|---------|
 dwell    [=]       [==]      [===]       [==]      [===]      [=====================]   [==]       [==]      [====]
 place    01         02         03         04         05                   06              07         08        09
          *          ∩         ▁▃▅▇        ◯ —       ‖‖ ‖‖     ⌂ ⌂ ⌂ ⌂ · · ·              #◊#        ._____    ▣ *
          Still     Listening  Step-     Lookout    The Works  The Gateways (4 gates          The       Far Edge   Beacon
          Point     Arch       stones                          + smaller-works alcoves)       Scaffold
 biome    A          A+B        A          A          A         A+B                          A+B        A          A
 seed     born      settled    guide      thread     spark      key                           core       far        arrived
```

| ID | Slug | Place | progress | dwellStart | dwellEnd |
|---|---|---|---|---|---|
| 01 | beginning | The Still Point | 0.02 | 0.00 | 0.04 |
| 02 | discover | The Listening Arch | 0.12 | 0.10 | 0.14 |
| 03 | journey | The Stepstones | 0.22 | 0.19 | 0.25 |
| 04 | curiosity | The Lookout | 0.32 | 0.30 | 0.34 |
| 05 | build | The Works | 0.42 | 0.39 | 0.45 |
| 06 | projects | The Gateways | 0.60 | 0.50 | 0.70 |
| 07 | lab | The Scaffold | 0.77 | 0.75 | 0.79 |
| 08 | beyond | The Far Edge | 0.87 | 0.85 | 0.89 |
| 09 | connect | The Beacon | 0.97 | 0.94 | 1.00 |

Gate sub-stops inside 06: 0.53, 0.57, 0.61, 0.65, alcoves 0.68. Lab sub-stops inside 07: Logbook 0.76, Growth bench 0.78. Both sets live in their place definitions, not in world-layout.json.

Why these numbers: about 10% of scroll per place, with 06 given 20% because it holds the most content. Travel gaps of 0.04 to 0.06 between places feel like a short walk at normal scroll speed, not a long wait. Stage 3 may scale the total page height but must not change the ratios without updating world-layout.json.

**Vertical shape.** The Causeway is mostly level, rises at the Stepstones (03), cantilevers out at the Lookout (04), runs level through the Works and Gateways, and ends at a cliff (08) with a short bridge to the Beacon (09). The camera stays slightly above and to the side of the path, looking along the direction of travel with a gentle yaw toward each place's landmark during its dwell.

## 3. Navigation model

1. **Scroll = travel.** Native vertical scroll moves the camera along the Causeway. Wheel, trackpad, touch, scrollbar drag, PageUp/PageDown, Space, Home/End all work because it is the browser's own scroll ([TECH] 3.1). No snapping that fights the user. No smoothing library.
2. **Chapter rail.** A thin vertical rail on the left (lg and up) or a bottom bar (below lg). Nine ticks, positioned by progress values, plus a position marker. Each tick is a link to its anchor with a 44 x 44px hit area, a tooltip label ("04 Curiosity") and `aria-current="location"` on the active one.
3. **Quick menu.** A "Menu" button in the top bar opens an overview: the nine chapters as a list with place names, plus two always-first direct actions: **Projects** and **Contact**. Also: "Reading mode" toggle, "Replay intro", "Reduce motion" toggle (overrides the OS setting for this site).
4. **Top bar (always visible):** name (links to `/#beginning`), **Projects**, **Contact**, **Menu**. Contact and Projects are in the top bar itself, so they are one action away at every moment.
5. **Jumps.** Selecting a chapter from the rail or menu: if the target is within 2 places, the camera flies (max 1.2s, `settle`). If farther, the view fades through fog (300ms out, cut, 300ms in) instead of flying past everything. Scroll position is set with `scrollTo`, so the scrollbar stays truthful.
6. **History and deep links.** Passing through places updates the hash with `replaceState` (no history spam). Explicit navigation (rail, menu, project open) uses `pushState`, so Back returns to where the visitor came from. Opening a project pushes `/projects/<slug>`; Back closes the panel and returns to the gate. Unknown slug: show the Gateways with a short "That project isn't here" note.
7. **Return.** "Back to the beginning" at the Beacon, and the name in the top bar.

### 3.1 Contact: hard requirement

Contact is reachable in **one action** from every chapter and in every mode: the top-bar **Contact** button exists in full, lite, reduced-motion, no-WebGL, mobile and tablet layouts, and during the intro. It moves to `#connect` (camera jump in the world; plain anchor scroll in lite). The email is also in the menu panel with a copy button. A Stage 4 test must check this in each mode.

### 3.2 Keyboard map

| Key | Action |
|---|---|
| Tab / Shift+Tab | Move through skip link, top bar, rail, then the current chapter's content in DOM order |
| Enter / Space on a focused item | Activate it |
| Arrow Down/Up, PageDown/PageUp, Space, Home/End | Native scroll (travel) |
| `]` / `[` | Next / previous chapter (jump) |
| `1` to `9` | Jump to chapter n (ignored while typing in an input) |
| `P` | Projects; `C` Contact; `M` Menu (ignored while typing) |
| Esc | Close panel or menu; during the intro, skip it |
| `?` | Show the keyboard map |

Single-letter shortcuts can be turned off in the menu (WCAG 2.1.4).

### 3.3 Skip the journey: reading mode (lite)

A first-focus skip link "Skip the journey: read as a page" and a toggle in the menu switch to reading mode: the same semantic sections laid out as a well-designed long document. It is the fallback, not the main experience.

- Layout: single column (68ch), generous space, the chapter number and place name in mono above each title, a still illustration per chapter (a pre-rendered frame of that place, lazy loaded, `alt` describing the place) instead of the canvas.
- The seed appears as a small static red dot next to the current chapter in the side index. Still one per view.
- Projects show their full detail inline (no panels).
- The Lab works inline: the Logbook as an ordered list of stages, each excerpt in a `<details>`; the Growth bench as the same controls driving a flat SVG drawing of the structure (no WebGL).
- A persistent "Return to the world" button (hidden when WebGL is unavailable).
- No WebGL is loaded in reading mode, which also serves as the low-power path.

## 4. Mobile and tablet

| Aspect | Phone (< 48rem) | Tablet (48 to 64rem) | Desktop (>= 64rem) |
|---|---|---|---|
| Scroll | Native vertical; camera path is the same | Same | Same |
| Rail | Bottom bar: 9 dots + current chapter name; tap opens menu | Bottom bar | Left rail |
| Top bar | Name, Projects, Contact, Menu (icons + labels, 44px) | Same | Same |
| World text | Plates dock to the lower half of the screen as a sheet over a `voidScrim80`, anchored loosely (no per-frame projection jitter) | Plates beside anchors | Plates beside anchors |
| Camera | Wider FOV, closer to the path, so portrait frames hold the landmark | Default | Default |
| Projects | Panel is full screen, swipe down or Back to close | Side sheet 70% | Side sheet up to 46rem |
| 3D | Tier from detection ([TECH] 4); low tier by default on coarse pointer + low memory | Mid | Mid/high |
| Hover-only effects | Never needed. Every hover effect has a focus/tap equivalent | Same | Same |

iOS Safari: use `svh` for the stage; address-bar resize must not recreate the canvas ([TECH] 3.1).

## 5. Reduced motion (`prefers-reduced-motion: reduce`, or the menu toggle)

- Intro skipped; end frame shown.
- Camera does not travel continuously: as the visitor scrolls, the camera cuts between places at dwell boundaries with a 120ms fade (damping lambda 12).
- No ambient loops (fog still, seed static, forming points frozen), no pointer parallax, no hover lifts (colour/outline changes only).
- Panels appear with opacity only.
- The world is still there. Reduced motion does not force reading mode, but the menu suggests it.

## 6. No WebGL

When WebGL is missing, the context fails to create, or the context is lost and cannot be restored ([TECH] 4): switch to reading mode automatically, with a one-line notice ("Showing the reading version; your browser couldn't start the 3D world.") and no "Return to the world" button. All content, projects, both Lab experiments (the Growth bench as SVG) and contact work. Nothing is behind the canvas.
