# Narrative: nine places on the Causeway

**Citation keys.** Every factual statement about Aayush carries one:
- **[SP]** `.firstmate/reports/scout-profile.md` (with its own source key: OLD = aayush04.com.np, GH = GitHub profile)
- **[PR]** `.firstmate/reports/scout-projects.md` (section number given, e.g. [PR 3.2])
- **[CAP]** `.firstmate/MISSION.md`, facts the captain supplied

Draft copy is in quotes and is a draft only; final wording comes later (humanizer pass). Anything marked **⚑ captain** is an open question from the scouts and must be settled before that line ships. Places and progress values: CREATIVE-DIRECTION.md section 4 and `world-layout.json`.

## Arc

- **Beginning (01):** a signal appears in emptiness and a world answers it. Who: a name.
- **Middle (02 to 07):** the visitor walks the Causeway: who Aayush is, where Aayush came from, what catches Aayush's attention, what Aayush can build and has built, and what is still being built.
- **End (08 to 09):** the path runs out at the edge of what exists. Beyond it are things forming, not yet real. Then the seed comes to rest, and the visitor can make contact.

The emotional line runs: curiosity, orientation, trust (facts), respect (real work), wonder (the Lab works), quiet (the edge), connection.

---

## 01 The Beginning: The Still Point

- **Progress:** 0.02 (dwell 0.00 to 0.04)
- **Purpose:** set the world and its rules in under 12 seconds, then hand control to the visitor.
- **What the visitor sees:** the shot list below.
- **What they learn:** the name, and one line of who. Draft: "Aayush Thapa", with a meta line "BCA student · Kathmandu, Nepal" [SP: OLD "final-semester BCA student in Kathmandu"].
- **Primary interaction:** none needed. "Skip intro" and "Skip the journey" are visible and focusable from the first frame. Any scroll, key or click also ends the intro at its end frame.
- **Seed:** born. See CREATIVE-DIRECTION section 5.
- **Transition:** the camera settles at the start of the Causeway. A quiet hint, "Scroll to travel", appears with the chapter rail. The Listening Arch stands visible in the fog to the right.
- **Takeaway:** *recruiter*: the name, and that the site is navigable (rail and menu visible right away). *Founder*: craft and restraint. *Developer*: a real-time world that loads fast and respects the skip.

### Shot list (total 11.5 s, skippable from frame 1)

| # | Time | Shot | Camera | Seed | Notes |
|---|---|---|---|---|---|
| 1 | 0.0 to 1.5 s | Black void with letterbox bars (2.39:1). Faint fog barely visible | Locked, wide | Fades in at left of centre, a few px | Skip controls already rendered (DOM, top right) |
| 2 | 1.5 to 3.5 s | The seed breathes and drifts right, hesitates once | Slow push-in, 3% | Pulse (4.8 s cycle) | Its light reveals the first fog layer around it |
| 3 | 3.5 to 6.0 s | The seed moves with intent. Out of the fog below, the first monolith blade rises and settles | Tilt up following the blade | Passes the blade edge; red rim light runs up it and fades | `settle` easing, 1.6 s rise |
| 4 | 6.0 to 8.5 s | Pull back and up. Scale appears: more blades in the dark, the Causeway a thin line, the far landmarks as silhouettes in fog | Dolly out + crane up | Now a tiny point in a large frame | The reveal of scale. No other light in frame |
| 5 | 8.5 to 10.5 s | The name appears in warm white, then the meta line. Letterbox opens to full frame | Hold, very slow drift | Moves to rest just above the name's baseline | Text is real DOM (`h1`), faded in over 600 ms |
| 6 | 10.5 to 11.5 s | Camera descends to the Causeway start (progress 0.02). Rail and hint fade in | Damped move | Hovers on the path, ahead of the camera | Control is returned. Scrolling now travels |

Reduced motion: shot 6's end frame shown directly, no intro. Return visits in the same session: the intro is skipped automatically (sessionStorage flag), with "Replay intro" in the menu.

---

## 02 Discover Aayush: The Listening Arch

- **Progress:** 0.12 (dwell 0.10 to 0.14)
- **Purpose:** who Aayush is, in a minute.
- **Place:** a single grown-stone arch (Biome B accent) framing a warm-white opening that looks down the Causeway. Text plates sit on the arch's two feet.
- **What the visitor sees:** the arch, the opening, and two short text plates: identity, and way of working.
- **What they learn (content outline):**
  - From Lamjung, Nepal: "born and raised in Lamjung, near the Taal Barahi pond" [SP: OLD]. Lives in Kathmandu for studies [CAP].
  - Final-semester BCA student in Kathmandu [SP: OLD].
  - Builds full-stack web apps with React, Next.js and Node, using AI agents to design, code and ship [SP: OLD bio].
  - Most satisfying: watching an idea become a working, shareable product [CAP].
  - Self-description: curious, an observer, a problem-solver, quiet but ambitious [CAP].
  - Philosophy line: "Learning, exploring every day and becoming a little better than who I was yesterday." [CAP]
  - Optional: the old site's line "Agents write the first draft. I make the calls." [SP: OLD] **⚑ captain** (carry it over or not, per [SP] "Unverifiable").
- **Primary interaction:** hovering or focusing the arch's opening brings the next place into sharper focus (fog clears a little toward it). Two small hotspots on the arch feet open nothing; they are the text plates themselves, readable without interaction.
- **Seed:** settled in the arch's opening; follows pointer or focus gently.
- **Transition:** the path dips under the arch and climbs; the first stepstone appears.
- **Takeaway:** *recruiter*: student, location, main stack, works with AI agents. *Founder*: someone who likes shipping things people use. *Developer*: a clear, honest self-description, no inflation.

---

## 03 The Journey: The Stepstones

- **Progress:** 0.22 (dwell 0.19 to 0.25)
- **Purpose:** a short, honest origin. Not a CV.
- **Place:** four stone platforms stepping up left to right. Three are complete stone; the fourth (BCA) is half scaffolding because it is in progress.
- **What the visitor sees:** each step carries a meta label (place, years) and one line.
- **What they learn:**
  1. Lamjung: Manakamana English Boarding School, up to grade 5, no dates given [SP: OLD]. "Grade 5 in Lamjung" [CAP].
  2. Kathmandu from grade 6 [CAP]: Little Angels' School, Hattiban, Lalitpur, up to grade 10 (SEE), 2016 to 2020 [SP: OLD; CAP confirms SEE there].
  3. +2 Science, Sainik Awasiya Mahavidyalaya, Bhaktapur, 2020 to 2022 [SP: OLD].
  4. BCA, Divya Gyan College, Putalisadak, Kathmandu, 2022 to present, final semester [SP: OLD; CAP]. *Scaffolding step.*
- There is no certifications step and no employment step. None were found [SP: Certifications, Experience], so none are shown or hinted at.
- **Primary interaction:** none required (scroll reveals each step). Each step is focusable; focus moves the seed to it.
- **Seed:** guide, step to step; stops at the scaffolded BCA step.
- **Transition:** from the top step the path levels out onto a cantilevered platform; a huge thin ring is visible far out in the fog.
- **Takeaway:** *recruiter*: education timeline in 10 seconds, current status (final semester), no padding. *Founder/developer*: a grounded person, honest about where things stand.

---

## 04 Curiosity: The Lookout

- **Progress:** 0.32 (dwell 0.30 to 0.34)
- **Purpose:** what catches Aayush's attention, so the projects and Lab make sense.
- **Place:** a lookout platform hanging over the void, facing a vast thin ring standing far out in the fog. Small stone markers on the railing each name one interest.
- **What the visitor sees:** the ring, the markers, one short paragraph.
- **What they learn (all [CAP]):** AI and machine learning; AI agents, Claude and Claude Code, harness engineering, agentic development workflows; full-stack development; creative coding; emerging technology; space, astronomy and science; animation, filmmaking and storytelling; nature and the mysteries of the universe.
  - Evidence hook, tying interests to work: recent repos use agent-crew workflows (AGENTS.md, CLAUDE.md, usage logs) [PR 0, 3.1, 3.2]. Wording **⚑ captain** ([PR 5] item 4).
- **Primary interaction:** markers are focusable. Focusing one draws a faint cobalt line from the marker to a point on the ring (decorative), and shows one sentence about that interest. One open at a time.
- **Seed:** thread; arcs up to the ring and leaves a single red tick.
- **Transition:** the path turns back toward solid ground; stone pillars of a workshop are ahead.
- **Takeaway:** *recruiter*: AI/agents focus, aligned with the roles Aayush wants. *Founder*: range beyond code. *Developer*: real interest in agentic tooling, with evidence later.

---

## 05 What I Can Build: The Works

- **Progress:** 0.42 (dwell 0.39 to 0.45)
- **Purpose:** technical identity as capabilities with proof, not a logo wall.
- **Place:** a workshop platform with four or five pillar groups, one per capability. A half-set lintel spans them (scaffolding: still learning).
- **What the visitor sees:** capability plates, each with a short list of tools and one or two "proof" links that jump to a project gateway in 06.
- **What they learn (capabilities, each with evidence):**
  1. **Full-stack web products.** Next.js, React, TypeScript, Tailwind; Node, Express, NestJS; Postgres via Supabase, Drizzle or Prisma; MongoDB [SP: OLD skills; PR 3.1, 3.3, 3.7]. Proof: The Lamjung Drop web, ShopIt Nepal redesign.
  2. **Data that has to be right.** Role-based access with row-level security, money stored in paisa, CSV import with preview, tests against a real Postgres engine (PGlite) in CI [PR 3.1]. Proof: The Lamjung Drop web.
  3. **3D and interactive on the web.** three.js, React Three Fiber, drei, glTF pipeline [PR 3.2]. Proof: BuildMyPC.
  4. **Edge deployment and small tools.** Cloudflare Workers, Vercel, Render; dependency-free tools [PR 3.1, 3.2, 3.3, 3.4]. Proof: IRD Coupon Checker.
  5. **ML experiments.** Python, pandas, scikit-learn, Keras CNN and LSTM, YOLO, Streamlit [SP: OLD skills; PR 3.8]. Labelled honestly as 2025 learning work.
  6. **Agentic development.** Directs AI agent crews with written specs (AGENTS.md, CLAUDE.md, skills) [PR 0, 3.2]. Wording **⚑ captain**.
  - Approach line (draft): "Start from the problem, write it down, build the smallest thing that works, test it, ship it." Reflects patterns seen in repos (docs/product, tests, CI) [PR 3.1, 3.2]; final wording **⚑ captain**.
  - README-only skills (NestJS is evidenced by [PR 3.3]; Chakra, C, Power BI, Canva are not) stay out unless confirmed [SP: Conflicts 2].
- **Primary interaction:** focusing or hovering a capability lifts its pillar group slightly and highlights its proof links. Proof links travel to the project gateway (camera move, then the panel can open).
- **Seed:** spark in the lintel; steps over the selected group.
- **Transition:** the Works opens onto a long colonnade of gates.
- **Takeaway:** *recruiter*: skills grouped and backed by projects. *Founder*: can take a product end to end. *Developer*: specifics (RLS, tests, rule engine) rather than buzzwords.

---

## 06 Things I've Created: The Gateways

- **Progress:** 0.60 (dwell 0.50 to 0.70, the longest stretch on the Causeway)
- **Purpose:** the main event. Real projects with substance.
- **Place:** a long colonnade grown from one sculpted mass (Biome B accent). Each flagship has a full gate. Smaller works sit in a row of low alcoves at the end.
- **Sub-stops inside the dwell (for the camera; evenly spaced):** gate 1 at 0.52, gate 2 at 0.56, gate 3 at 0.60, gate 4 at 0.64, gate 5 (optional) at 0.67, alcoves at 0.69. If there are only four flagships, spread them over 0.52 to 0.66.
- **What the visitor sees:** at each gate, a plate with name, one-line problem, stack meta and "Open project". The opened detail follows INTERACTION-SPEC section 3.
- **Projects (order from [PR 4]):**

| Gate | Project | One-line problem (draft) | Live link | Code link | Open flags |
|---|---|---|---|---|---|
| 1 | **The Lamjung Drop web** | A processed drinking-water factory in Lamjung had no web presence, and staff needed to record offline sales [PR 3.1] | lamjung-drop.aayushthapaa213.workers.dev (200) [PR 3.1] | Private repo: no public link [PR 3.1] | **⚑ captain**: client, family business or own concept? [PR 5.5]. [SP] notes the old site says "own concept, not a client job". Check live site for placeholder contact details [PR 5.5] |
| 2 | **BuildMyPC** | Generic PC builders assume US/EU stock and prices; in Nepal availability and prices vary by shop [PR 3.2] | buildmypc.aayushthapaa213.workers.dev (200) [PR 3.2] | Private [PR 3.2] | **⚑ captain**: how to describe the agent-crew build (2 days, 40 commits) [PR 5.4] |
| 3 | **ShopIt Nepal redesign** | A redesign concept of a Nepali grocery shop: storefront, API and admin [PR 3.3] | shopit-nepal-ach1.vercel.app (200); API timed out [PR 3.3] | Private [PR 3.3] | **⚑ captain**: present as self-initiated redesign; "Unofficial redesign concept · not affiliated" [SP; PR 5.6]. No crawled product photos on our site [PR 3.3] |
| 4 | **IRD Coupon Checker** | Tells a user whether their IRD bill coupon has won in the Taxpayer Incentive Gift Program [PR 3.4] | ird-coupon-checker.aayushthapaa213.workers.dev (200) [PR 3.4] | Private [PR 3.4] | **⚑ captain**: comfortable showing it publicly [PR 5.10] |
| 5 (optional) | **Face-recognition attendance** | Employees mark daily attendance by face; admins manage and export [PR 3.5] | None [PR 3.5] | Private [PR 3.5] | **⚑ captain**: no live demo or screenshots; never show the committed face images [PR 3.5]. Ship only with a clean recording, else drop to 4 gates |

- **Smaller works (alcoves), one line each, honest labels [PR 4, 3.6, 3.8]:** The Lamjung Drops 2025 MERN store (the "how it began" piece), real-time chat app (tutorial-based **⚑ captain**), Himal Budget (three.js, private), and one grouped card "ML experiments (2025)": sentiment analysis 0.91 accuracy on its test split; MNIST *digit* recognition 99.33% on a validation split (repo name says letters; site says digits **⚑ captain**); ARIMA and LSTM on a public pageviews dataset; a content-based movie recommender; a YOLO training draft without results. Left out: README-only repos, Resume_Automation, practice repos [PR 4].
- **Panel content per project** (fields; all values come from [PR] dossiers): problem, concept, Aayush's contribution (sole committer, commit count and dates, how AI agents were used, wording **⚑ captain**), implementation (stack), architecture (short diagram + text), interesting functionality, challenges, screenshots (none exist yet: Stage 4 must capture them from the live public pages, never admin data or face images [PR 5.7]), live link, code link or "Private repository" note.
- **Primary interaction:** open a project from its gate (click, Enter, or the Projects quick menu).
- **Seed:** key; rests in the keystone of the focused gate and enters it when a project opens.
- **Transition:** past the alcoves, the stone gives way to cobalt scaffolding.
- **Takeaway:** *recruiter*: live links that work, 4 to 5 real projects, clear "who did what". *Founder*: each one starts from a real local problem and ships. *Developer*: architecture, tests, trade-offs, and honest notes on AI assistance.

---

## 07 The Experimental Lab: The Scaffold

- **Progress:** 0.77 (dwell 0.75 to 0.79)
- **Purpose:** show, live, that Aayush builds working AI features. One feature, done properly.
- **Place:** an open half-built chamber of cobalt frames around an organic core that is still forming.
- **What the visitor sees:** a short intro plate and the portfolio assistant (INTERACTION-SPEC section 4). Nothing else: no mock demo tiles.
- **What they learn:** the assistant answers questions about Aayush's projects, skills and background, grounded only in this site's content, and says when it does not know. A small "How this works" disclosure: a Cloudflare Worker calls a Claude model server-side; the key never reaches the browser; answers come only from the site's content file [TECH 3.6] (`.firstmate/reports/scout-tech.md`). (Implementation facts become true when built; the copy ships only after they are.)
- **Primary interaction:** ask a question (typed), or tap one of 3 suggested questions.
- **Seed:** the core; its pulse reflects real assistant activity only.
- **Transition:** past the Scaffold the Causeway thins and the fog opens toward a horizon.
- **Takeaway:** *recruiter*: a working AI feature, not a claim. *Founder*: product sense (useful, bounded, safe). *Developer*: grounded retrieval, server-side keys, rate limits, real error states.

---

## 08 Beyond the Code: The Far Edge

- **Progress:** 0.87 (dwell 0.85 to 0.89)
- **Purpose:** the person beyond the work, and where Aayush is heading, drawn as *forming*.
- **Place:** the Causeway ends at a cliff. The fog parts. A thin cobalt dawn line sits on the horizon. Out over the void, faint points drift toward shapes that are not finished.
- **What they learn (all [CAP]; future items are labelled as aspirations, not achievements):**
  - Interests outside code: space and astronomy, nature, animation, film and storytelling.
  - How things have changed: more confident, perspective changed, ambitions grew.
  - Where Aayush is heading (forming): building meaningful products; working with positive, humble people; inspiring others to explore their interests; seeing the world; one day, a quiet life in nature back in the village.
  - Closing line: still learning, creating, evolving.
- **Primary interaction:** none required. Pointer movement gently parallaxes the forming points (off in reduced motion).
- **Seed:** far signal; small and still above the dawn line.
- **Transition:** a narrow bridge leads from the cliff to the last platform, which holds a low stone cradle.
- **Takeaway:** *recruiter*: motivation and culture fit. *Founder*: ambition with humility. *Developer*: someone you would like to build with.

---

## 09 Connect: The Beacon

- **Progress:** 0.97 (dwell 0.94 to 1.00)
- **Purpose:** contact, practical and memorable. Also reachable in one action from anywhere (IA section 4).
- **Place:** the final platform. The seed rests in its cradle and becomes the beacon.
- **What the visitor sees:** a short invitation and the contact list.
- **What they learn:**
  - Email: aayushthapaa213@gmail.com [SP: OLD, GH]. Copy button + mailto.
  - GitHub: github.com/aayushthapa213, verified reachable [SP].
  - LinkedIn: linkedin.com/in/aayushthapaa, **shown only behind a `verified` flag**, false until the captain confirms [SP: LinkedIn unverified].
  - No phone number [SP]. No resume PDF exists [SP]; no download button unless the captain supplies one.
  - Open to: draft "internships, junior roles and collaborations" **⚑ captain** (GH profile is flagged hireable [SP], but the role types are not sourced).
- **Primary interaction:** copy email; open links. Focus or hover on any link brightens the seed slightly.
- **Seed:** arrived; the brightest and steadiest it gets.
- **Transition:** end of the world. A small "Back to the beginning" link and "Replay intro". Beyond the Beacon the void continues with faint forming points: the universe is unfinished.
- **Takeaway:** *all three*: one tap to email, verified links, nothing to hunt for.
