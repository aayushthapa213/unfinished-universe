# Creative direction: The Unfinished Universe

> Engineering that solves problems. Creativity that makes people wonder.

Sources: VISION.md, `.firstmate/MISSION.md` (the captain's brief), `.firstmate/reports/scout-visual-refs.md` (cited as [VR]), `scout-tech.md` ([TECH]), `scout-profile.md` ([SP]). Facts about Aayush appear only in NARRATIVE.md, where each one is cited.

## 1. Concept

The site is one place: **the Causeway**. It is a long stone path suspended across a dark, fog-filled void, and it is still being built. The visitor arrives at the far end, where there is nothing yet except one small red point of light, the seed. Scrolling moves the visitor along the Causeway from left to right. Each of the nine chapters is a place on it. Every place is a structure that tells you what it is for by its shape (a workshop, a gallery of gates, a lookout), the way buildings in a well-made animated town explain their owners without dialogue ([VR] external refs, Radiator Springs principle).

The world existed before the visitor came. Fog moves, distant blades stand in the dark, scaffolding hangs half-finished. The visitor is walking through somebody's work in progress, and that somebody is Aayush.

**The chosen world.** Biome A, "The Fogbound Causeway" ([VR] images 12, 1, 15), is the spine: a linear left-to-right path with platforms as rooms, monolith blades, layered fog. It fits the palette best and is the cheapest to render and to read. Biome B's organic, impossible forms ([VR] images 5, 3, 6) are used only as accents at three landmarks: Discover, Projects and the Lab. This keeps the world original and alive without making the whole build depend on expensive organic geometry.

## 2. Tone

- **Quiet, not loud.** A cinematic hush: a big dark space, slow fog, one light. Restraint is the brand.
- **Curious, not mystical.** Things react when you come near. Nothing is a puzzle. Every interactive thing looks touchable.
- **Honest, not grand.** The text is plain and specific. The world can be monumental, but the claims are modest and true.
- **Warm inside the cold.** The palette is cool and dark, so warmth comes from warm-white type, the seed and small human-scale details. It does not come from orange light.

Words the copy uses: build, shape, try, learn, ship, notice, wonder. Words the copy avoids: passionate, rockstar, ninja, revolutionary, cutting-edge, seamless, "years of experience".

## 3. "Unfinished", made concrete

Every structure in the world is in one of three visible states. The state carries meaning, which keeps the motif honest: **only things that are true and done are drawn as complete.**

| State | What it looks like | What it means in content | Where |
|---|---|---|---|
| **Complete** | Solid matte stone (midnight to void), clean edges, a faint warm-white edge light on top surfaces. Still. | Verified facts and finished, shipped work: education completed, projects that exist and run, skills used in a real project | Journey steps already climbed, project gateways, the Connect platform |
| **Scaffolding** | Thin cobalt line frames, square sections, construction lines continuing past where the stone stops, a few blocks hovering in place waiting to be set | Things in progress: the BCA (final semester), skills still being learned, the Lab, the site itself | Final Journey step (BCA), parts of the Build workshop, the Lab |
| **Forming** | Points and short line fragments drifting slowly toward a shape that is not there yet. Low opacity, never solid | Aspirations and future direction. These are explicitly not achievements | Beyond the Code (the far horizon), the empty space past Connect |

Rule: a future goal is never rendered as complete stone, and a finished thing is never left as scaffolding for effect.

## 4. The places

Progress values are the camera's position along the Causeway (0 to 1). The values are in `docs/experience/world-layout.json`, and IA-AND-NAVIGATION.md has the map.

| # | Chapter | Place | Biome | One-line image |
|---|---|---|---|---|
| 01 | The Beginning | **The Still Point** | A | Empty void; the seed; the first blade rising out of fog |
| 02 | Discover Aayush | **The Listening Arch** | A + B accent | A single organic arch, ribbed like grown stone, framing a view down the Causeway |
| 03 | The Journey | **The Stepstones** | A | Four stepped platforms rising left to right, the last one in scaffolding |
| 04 | Curiosity | **The Lookout** | A | A cantilevered platform under a vast thin ring standing far out in the fog |
| 05 | What I Can Build | **The Works** | A | A workshop platform with grouped stone pillars (one group per skill area) and a half-set lintel |
| 06 | Things I've Created | **The Gateways** | A + B accent | A long colonnade of gates grown from one continuous sculpted mass, each opening holding one project |
| 07 | The Experimental Lab | **The Scaffold** | A + B accent | An open, half-built chamber of cobalt frames around an organic core that is still forming |
| 08 | Beyond the Code | **The Far Edge** | A | The Causeway stops at a cliff edge; fog parts; a cobalt dawn line on the horizon; forming points in the distance |
| 09 | Connect | **The Beacon** | A | The last platform. The seed rests in a low stone cradle and becomes the contact beacon |

The Causeway is continuous: between places the path narrows, bends gently, or passes under a blade. Places are never separate scenes. From each place the next landmark is already visible in the fog ([VR] Kung Fu Panda principle: a visible destination gives orientation).

## 5. The red seed

The seed is a small red point of light (`signal` #E5483B). It stands for the start of curiosity: the moment an idea appears. It travels the whole Causeway with the visitor, and its job changes in every chapter. It is never decoration.

**Hard rules (from [VR] "seed motif")**
- At most 1 to 2 red elements in view at any time, counting the seed and anything it has touched.
- No red surfaces, no red text, no red UI fills. Red is light, not paint.
- No bloom everywhere. One small, soft halo (`signal40`) around the seed only. High tier may add a tight halo sprite; there is no full-screen bloom on any tier.
- Same hue every time. No orange, no pink, no gradient on it.

**Evolution**

| Ch. | State | Size (relative to viewport height) | Behaviour | What it touches |
|---|---|---|---|---|
| 01 Still Point | Born. A single point in empty void | about 0.4% (a few px), growing to 1% | Slow breathing pulse (4.8s, `drift`). Drifts, hesitates, then moves with intent. Where it passes, the first blade rises out of the fog | The first blade: a thin red rim light runs up its edge for a moment and fades |
| 02 Listening Arch | Settled. Hovers in the arch's opening | 1% | Follows the pointer gently (lag, `settle`). On keyboard focus it moves to the focused item | The arch's inner rib gets a brief red rim when the visitor first arrives |
| 03 Stepstones | Guide. Moves step to step ahead of the camera | 0.8% | Rests on each step as its text comes into view. Stops at the scaffolded last step (BCA, in progress) | The current step's edge, one at a time. Only one step is lit |
| 04 Lookout | Thread. Leaves a thin, short-lived line behind it | 0.8% plus a fading line no longer than 15% of the screen width | Traces a slow arc up toward the distant ring and back. The line fades within 2s | The ring: one red tick appears on it only after the line has faded, so the count stays at 2 (seed + tick) |
| 05 Works | Spark. Sits in the half-set lintel above the workshop | 1% | When a skill group is hovered or focused, the seed steps over that pillar group | The selected pillar group's top edge (one group at a time) |
| 06 Gateways | Key. Rests in the keystone of the gate in focus | 1% | Moves from gate to gate as the visitor passes or focuses a project. When a project opens, it goes into the gate and the panel opens from there | The focused gate's keystone only. Other gates stay unlit |
| 07 Scaffold | Core. Inside the forming organic core of the Lab | 1.2% | Slow breathing pulse (4.8s) at rest. On the Growth bench it is the origin: every regrow starts from it, with one brief brighten as growth begins, never a loop. When a Logbook stage is opened it steps to that stage's frame, and returns to the core when the Logbook closes. Nothing else animates it; it never imitates activity when nothing is happening | Nothing. The grown structure and the Lab's light are cobalt, so only the seed is red |
| 08 Far Edge | Far signal. Hangs out over the void beyond the cliff, small again | 0.5% | Almost still. Sits low above the cobalt dawn line like a first star | Nothing. It is distant, and it marks the forming future |
| 09 Beacon | Arrived. Rests in a stone cradle on the last platform | 1.5%, the largest it gets | Steady glow, slow pulse. Hover or focus on any contact link brightens it slightly | The cradle's rim. This is also the target the "Contact" quick action flies to |

Across the journey the seed grows a little, gains purpose and finally rests. The arc is the brief's own: a small signal, then intent, then something real.

## 6. Lighting and atmosphere

1. **One key light per place**, cool and low: a moon-like directional from upper left, tinted toward warm white. No realtime shadows below the high tier ([TECH] 3.3, 4). Baked AO on hero pieces.
2. **Cobalt is rim and depth.** Edges facing away from the key get a cobalt rim. Fog uses the `fog` colour (#1C2E5E) and fades to void near the horizon.
3. **Fog does the work.** Layered exponential fog plus 2 to 4 stacked fog sheets per place (fewer on low tier) ([VR] feasibility: cheap to medium). Fog separates foreground, path and far landmarks into three readable planes.
4. **The only warm light is the seed.** Embers, torches and lanterns from the references are rejected.
5. **Openings are warm-white.** When a place frames a view (Listening Arch, Gateways), the opening behind is a soft warm-white haze card, which gives the threshold composition of [VR] 15 cheaply.
6. **No neon, no bloom field, no sparkle particles.** Dust is allowed only as sparse, slow, near-invisible motes at the Still Point and the Far Edge, under 300 instances, and off on low tier.
7. **Letterbox only in ch.01.** The intro uses 2.39:1 bars that open to full frame when the name appears. After that, never.

## 7. Materials

| Material | Look | Built as |
|---|---|---|
| Causeway stone | Matte, faceted, dark midnight; a faint lighter top face | Low-poly, vertex colour or a gradient map, unlit or simple lambert |
| Monolith blades | Near-void, very large, few faces | Single meshes, instanced where repeated |
| Grown stone (Biome B accents) | Smooth continuous sculpted form with voids and ribs, one material | Hero glTF from Blender, baked AO, meshopt ([TECH] 3.4) |
| Scaffolding | Thin cobalt lines (1 to 2 px look), square frames | Line segments or thin instanced boxes, unlit |
| Forming | Points and fragments | Instanced points, additive, capped count |
| Fog sheets | Soft alpha planes | Low-res noise texture, scrolling slowly |

No chrome, no glass, no glossy reflective floors on mid and low tiers. The high tier may get a dark gradient "wet" floor sheen at the Beacon only.

## 8. Motion principles

1. **The visitor moves the world. The world breathes on its own, slowly.** Camera travel comes only from the visitor's scroll or navigation, never by itself (the ch.01 intro is the one exception, and it is skippable). Ambient motion (fog, seed pulse, forming points) loops at 6s or slower.
2. **Things settle.** Arrivals use `settle` (expo-out): quick start, long quiet landing. Nothing bounces or overshoots.
3. **Dwell to read.** At each place the camera holds still over a dwell range (world-layout.json), so text never moves while it is being read ([TECH] 3.2 mitigation).
4. **Speeds.** Camera damping lambda 4. Hover feedback 120ms. Panels 320 to 600ms. Menu jumps across the Causeway are capped at 1.2s however far they go. Long jumps cut through a fog fade instead of flying past every place.
5. **What moves:** camera, seed, fog, forming points, scaffold blocks settling once when first seen, hover lifts (2 to 4px or 1 to 2 degrees on 3D objects).
   **What does not move:** body text while readable, the chapter rail, buttons (apart from colour and outline), the horizon.
6. **Reduced motion:** no camera flight (cuts with a 120ms fade), no ambient loops, the seed is static, the intro is skipped and the end frame is shown.

## 9. Sound

None in v1.

## 10. What we will not do

Glowing spheres (the seed is a point with a tight halo, not an orb), neon edges everywhere, generic AI gradients, glassmorphism panels, floating code, holographic UI, a desk-and-laptop scene, a logo wall of technologies, fantasy waterfalls and temples, characters, any recognisable form from the reference images. See REFERENCE-BOARD.md.
