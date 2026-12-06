# Design system: The Unfinished Universe

Machine-readable values live in `docs/design/tokens.json`. This file explains the rules behind them. If the two disagree, tokens.json wins for values and this file wins for usage rules.

## 1. Colour

### 1.1 Base palette (fixed by the captain, not to be changed)

| Token | Name | Hex | Role |
|---|---|---|---|
| `void` | Void Black | `#080B12` | Primary background, the empty space the world sits in |
| `midnight` | Midnight Blue | `#17243B` | Secondary background, stone in shadow, raised panels |
| `cobalt` | Cobalt Blue | `#315CFF` | Atmosphere: rim light, scaffolding lines, depth fog tint. Not body text |
| `signal` | Signal Red | `#E5483B` | The seed. Nothing else |
| `warmWhite` | Warm White | `#F1F0EA` | Type, fog highlights, the primary button |

### 1.2 Derived tints

All derived values are straight channel mixes of base colours, so they stay inside the palette family.

| Token | Hex | Derivation | Use |
|---|---|---|---|
| `midnight700` | `#101827` | void + midnight 50/50 | Panel and input surfaces |
| `midnight400` | `#313C50` | midnight + 12% warmWhite | Hover surfaces, inactive rail ticks (decorative only) |
| `fog` | `#1C2E5E` | midnight + 18% cobalt | 3D fog colour and the far sky gradient |
| `warmWhiteMuted` | `#B4B4B2` | void + 74% warmWhite | Secondary text |
| `warmWhiteSubtle` | `#8A8B8B` | void + 56% warmWhite | Meta labels, control borders |
| `cobalt300` | `#879FF6` | cobalt + 45% warmWhite | Focus ring |
| `cobalt200` | `#A4B5F2` | cobalt + 60% warmWhite | Link text |

Alpha values (`voidScrim80`, `voidScrim60`, `warmWhite08`, `warmWhite16`, `cobalt24`, `signal40`) are listed in tokens.json with their single allowed use.

### 1.3 Contrast (WCAG 2.x, computed with the relative-luminance formula)

Computed in this session by a script over the hex values. AA thresholds: 4.5:1 for normal text, 3:1 for large text (24px+, or 18.66px+ bold) and for UI component boundaries and focus indicators.

**Allowed text/background pairs**

| Text | Background | Ratio | Allowed for |
|---|---|---|---|
| warmWhite | void | 17.24 | All text |
| warmWhite | midnight700 | 15.56 | All text |
| warmWhite | midnight | 13.60 | All text |
| warmWhite | fog | 11.48 | All text (world-anchored plates over fog) |
| warmWhite | midnight400 | 9.72 | All text (hover states) |
| warmWhiteMuted | void | 9.48 | Body and secondary text |
| warmWhiteMuted | midnight700 | 8.56 | Body and secondary text |
| warmWhiteMuted | midnight | 7.48 | Body and secondary text |
| warmWhiteMuted | fog | 6.31 | Body and secondary text |
| warmWhiteMuted | midnight400 | 5.34 | Body and secondary text |
| warmWhiteSubtle | void | 5.76 | Meta, captions (passes AA but kept to meta by choice) |
| warmWhiteSubtle | midnight700 | 5.20 | Meta, captions |
| warmWhiteSubtle | midnight | 4.55 | Meta only (just above 4.5, no long text) |
| cobalt200 | void | 9.81 | Links, all sizes |
| cobalt200 | midnight700 | 8.86 | Links, all sizes |
| cobalt200 | midnight | 7.74 | Links, all sizes |
| cobalt200 | fog | 6.54 | Links, all sizes |
| cobalt200 | midnight400 | 5.53 | Links, all sizes |
| cobalt300 | void | 7.80 | Links/labels if needed, all sizes |
| cobalt300 | midnight | 6.15 | Links/labels if needed, all sizes |
| void | warmWhite | 17.24 | Primary button label |
| void | cobalt200 | 9.81 | Selected chip label |

**Restricted pairs**

| Text | Background | Ratio | Rule |
|---|---|---|---|
| cobalt | void | 3.85 | Large text (24px+) or non-text only. Never body, links or labels |
| cobalt | midnight | 3.04 | Large display text at most; prefer non-text use |
| cobalt | midnight400 | 2.17 | Not allowed for anything informational |
| warmWhite | cobalt | 4.48 | Below 4.5: no cobalt-filled buttons with small labels. Large text only |
| void | cobalt | 3.85 | Same: large text only |
| warmWhiteSubtle | fog | 3.84 | Large text only |
| warmWhiteSubtle | midnight400 | 3.25 | Not for text |
| signal | any | 4.99 on void, 3.94 on midnight | **Never text.** Signal Red is the seed and only the seed |

**Non-text (UI components, WCAG 1.4.11, needs 3:1)**

| Element | Against | Ratio | Result |
|---|---|---|---|
| Control border warmWhiteSubtle | void | 5.76 | Pass |
| Control border warmWhiteSubtle | midnight700 | 5.20 | Pass |
| Focus ring cobalt300 (3px offset, so it sits on the page background) | void | 7.80 | Pass |
| Focus ring cobalt300 | midnight | 6.15 | Pass |
| Focus ring cobalt300 | warmWhite (if drawn touching a primary button) | 2.21 | Fail, which is why the ring always has a 3px offset |
| Cobalt scaffold lines | void | 3.85 | Pass, but scaffolding is decorative anyway |
| Divider warmWhite16 | void | 1.48 | Decorative only, must never be the only cue |

### 1.4 Colour rules

1. Black and midnight cover about 85% of any frame. Cobalt is atmosphere (fog tint, rim light, scaffold lines), about 10%. Warm white is type and highlights. Signal Red is one point.
2. **Signal Red is never text, never a surface, never a button fill, never an error colour.** At most 1 to 2 red elements in view at once, no red bloom.
3. Errors and warnings use warm-white text, a plain icon and a cobalt300 border. Meaning never depends on colour alone.
4. No gradients between hues beyond the fog ramp (void to fog to midnight). No purple/cyan "AI gradient".
5. The primary action is warm white with void text (17.24:1). Secondary actions are outlined (warmWhiteSubtle border, warmWhite text).

## 2. Typography

### 2.1 Families

| Role | Family | Why |
|---|---|---|
| Display / identity | Space Grotesk (500, occasionally 400) | Fixed by the captain. Its slightly odd geometry reads as "built by a person", and at 500 it stays calm |
| Body / UI | **Inter** (400, 500, 600) | Chosen over Manrope. Inter was drawn for screens: tall x-height and careful hinting keep 14 to 16px text clear on low-DPI laptops and cheap Android screens (our low-end target). It has tabular figures for dates and a neutral shape that does not compete with Space Grotesk. Manrope is also geometric and too close to Space Grotesk, so the display/body hierarchy would blur |
| Meta | IBM Plex Mono (400) | Fixed by the captain. Chapter numbers, coordinates, dates, tags. The "survey marker" voice of the world |

All three are OFL. Self-host as subsetted woff2 (Latin + Latin Extended), `font-display: swap`. Preload only Space Grotesk 500 and Inter 400.

### 2.2 Scale

Root is 16px. Sizes use `clamp()` so they grow with the viewport but are capped. The captain asked for "not oversized": the largest size (the name reveal) tops out at 72px.

| Token | Family | Size | Line height | Tracking | Use |
|---|---|---|---|---|---|
| `display` | Space Grotesk 500 | clamp(2.5rem, 1.75rem + 3vw, 4.5rem) | 1.02 | -0.03em | The name reveal in ch.01 only |
| `title` | Space Grotesk 500 | clamp(2rem, 1.55rem + 1.8vw, 3.25rem) | 1.08 | -0.02em | Chapter titles |
| `heading` | Space Grotesk 500 | clamp(1.5rem, 1.3rem + 0.8vw, 2rem) | 1.2 | -0.01em | Project names, panel titles |
| `subhead` | Space Grotesk 500 | clamp(1.1875rem, 1.12rem + 0.3vw, 1.375rem) | 1.3 | -0.005em | Section heads inside panels |
| `lead` | Inter 400 | clamp(1.0625rem, 1rem + 0.25vw, 1.25rem) | 1.55 | 0 | Chapter intro paragraph |
| `body` | Inter 400 | 1rem | 1.6 | 0 | All reading text |
| `small` | Inter 400 | 0.875rem | 1.5 | 0.005em | Captions, helper text |
| `label` | Inter 500 | 0.9375rem | 1.2 | 0.01em | Buttons, menu items |
| `meta` | IBM Plex Mono 400, uppercase | 0.75rem | 1.4 | 0.08em | Chapter numbers ("03 / 09"), coordinates, tags |
| `metaLarge` | IBM Plex Mono 400 | 0.875rem | 1.4 | 0.04em | Dates, stack lists |

Rules: reading measure max 68ch; world-anchored text plates max 48ch. Never set body below 1rem. Never all-caps outside `meta`. One display-size element per screen at most.

## 3. Space, radius, borders

- Spacing: 4px steps (`space.1` 0.25rem up to `space.10` 8rem). Page gutter `clamp(1rem, 0.5rem + 2.5vw, 3rem)`.
- Radius: mostly square, which suits monumental stone. `xs` 2px for chips and inputs, `sm` 4px for buttons and panels, `md` 8px for project media, `pill` only for the chapter-rail position marker. No rounded "card soup".
- Borders: 1px hairlines. No glass blur panels. Panels are opaque `midnight700` or `voidScrim80`.

## 4. Focus

`outline: 2px solid #879FF6; outline-offset: 3px` on `:focus-visible`, for every focusable element including 3D hotspots (which have DOM proxies, see INTERACTION-SPEC). Never remove the outline without a replacement. In the world, the focused object also gets the cobalt rim light, but the DOM ring is the one that counts for accessibility.

## 5. Motion

| Token | Value | Use |
|---|---|---|
| `fast` | 120ms | Hover, press |
| `base` | 200ms | Toggle, chip, small state changes |
| `slow` | 320ms | Menu open, panel close |
| `deliberate` | 600ms | Project panel open, chapter title arrival |
| `cinematic` | 1200ms | Chapter-to-chapter camera jumps from the menu (capped at this) |

Easing families:
- `standard` cubic-bezier(0.2, 0, 0, 1) for UI.
- `enter` (0, 0, 0.2, 1) and `exit` (0.4, 0, 1, 1) for things appearing and leaving.
- `settle` (0.16, 1, 0.3, 1), expo-out, for world objects arriving: fast start, long quiet landing. This is the signature curve of the world: things "find their place".
- `drift` (0.37, 0, 0.63, 1), sine in-out, for ambient loops (fog, the seed's breathing), never shorter than 6s.

Camera: exponential damping with lambda 4 (about 0.25s to cover most of the gap) in normal mode, 12 (near-instant) when reduced motion is on. Full rules are in CREATIVE-DIRECTION section 7.

`prefers-reduced-motion: reduce` turns `fast` to `deliberate` into 0 to 120ms opacity-only fades, stops ambient loops and replaces camera travel with cuts.

## 6. Layers (z-index)

| Layer | z | Contents |
|---|---|---|
| canvas | 0 | WebGL world |
| worldText | 10 | DOM text anchored to 3D positions |
| chrome / rail | 20 | Top bar, chapter rail |
| menu | 30 | Quick menu / chapter overview |
| panel | 40 | Project detail panel |
| lab | 45 | Lab experiment detail when opened as a full-screen sheet (phones) |
| toast | 50 | Transient status |
| skipLink | 60 | "Skip the journey" link at first focus |

## 7. Breakpoints

| Token | Width | Layout change |
|---|---|---|
| base | < 30rem (480px) | Phone portrait: rail becomes bottom bar, panels are full screen |
| `sm` | 30rem | Large phone |
| `md` | 48rem (768px) | Tablet portrait: text plates widen, rail still bottom |
| `lg` | 64rem (1024px) | Tablet landscape / small laptop: side rail appears, panels become side sheets |
| `xl` | 90rem (1440px) | Wide: world text plates may sit beside their anchor instead of under it |

Minimum hit target 44 x 44px everywhere, including rail ticks and 3D hotspot proxies.
