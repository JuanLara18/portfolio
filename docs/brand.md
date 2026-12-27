# Juan Lara — Brand Book

Canonical source of truth for the verbal layer of the personal brand. Every external surface (portfolio, LinkedIn, GitHub, talks, podcasts, email signatures, slide decks) draws from this document. When in doubt, this file wins.

> Locked: 2026-05-01. Maintenance rules in §9.

---

## 1. Positioning

**Identity.** Applied AI Engineer who builds governed agentic systems: agents connected to enterprise platforms, with controlled access to knowledge, data and tools. Say "agentic systems" for the work as a whole; "taking an agent to production" is one milestone, not the specialty. The title is the one the market hires for (reviewed December 2026). Seniority is shown through scope, not claimed through adjectives.

**Hierarchy of what the brand projects.** A 70 / 25 / 5 split, in this order:

| Weight | Layer | Where it shows |
|---|---|---|
| ~70% | **Engineering** | Hero, About, LinkedIn headline, talk topics, every public surface |
| ~25% | **Applied Research** | Pillar 3, blog research category, "Why Work With Me" framing |
| ~5%  | **Foundations / Curiosities** | Personal corner of the blog. Never in bio, hero, pillars, or speaker tagline |

**Voice.** Formal B2B. Deeply technical. Engineer-to-engineer. **Apple-style cadence:** sentences as headlines, periods as rhythm, every word earns its place. Less, said well, says more. No hype. No corporate filler. No intensifier padding.

**North Star.** Be a recognized voice in production AI — speaking at conferences, cited as the reference for taking SOTA to production at enterprise scale.

---

## 2. Tagline

**Primary (headline form)** — for hero rendering, slide titles, business cards. Two sentences, period cadence, zero hyphens:

> **Frontier AI. Engineered for production.**

**Primary (prose form)** — when the tagline appears inside a paragraph (bios, descriptions). Same idea, comma form so it flows:

> Frontier AI, engineered for production.

**Sub-tagline** — when there's room for a second line (About hero, talk submissions, long-form bio header). Different vocabulary so it adds claim instead of repeating "frontier" and "production":

> From research to enterprise scale.

**Strap-line** — three-slot identity line, replaces all `Computer Scientist · Mathematician · AI Researcher` style strings:

> Applied AI Engineer · Agentic Systems · Knowledge Platforms

**Usage rules.**

| Surface | Use |
|---|---|
| Home hero (large) | Primary tagline |
| About hero | Strap-line above name, primary tagline below |
| LinkedIn headline | `Applied AI Engineer at Davivienda · Governed agentic systems for the enterprise` (or current employer) |
| Email signature, slide footer | `Juan Lara — State-of-the-art AI, engineered for production.` |
| Speaker tagline (1 line on a slide) | Primary tagline |
| Talk-submission speaker bio | Sub-tagline + 100-word bio |

---

## 2b. One story, one job per surface

**Fixed everywhere:** the role (Applied AI Engineer), employers, job titles, dates, figures, and what is in production. If one changes, change it in all of them.

**Different on purpose:** the angle. A reader who goes from one to the next should learn something new, not read the same paragraph again.

| Surface | Reader | What it says |
|---|---|---|
| Home | Anyone, five seconds | One line: what I do and where |
| About | Someone curious about the person | Where I come from and the question I work on. Achievements stay in the job cards |
| CV | Recruiter or hiring manager | The case: what I do, what sets me apart, results per job |
| LinkedIn | Recruiter, peer | The problem I solve, what I am building, when to write to me |
| GitHub | Engineer | What I build and what they can use or read |

No time words such as "this year", "now" or "today": say what was done. No tool names in headlines or bios. Only figures a stranger understands, and none that expose how an employer operates.

---

## 3. Bios

Three lengths. Pick the one whose word budget matches the surface.

### 3.1. Bio — short (~30 words)

For: Twitter/X bio, GitHub profile header line, talk speaker tagline, podcast intro.

```
Applied AI Engineer. I build governed agentic systems at Davivienda, one of
Colombia's largest banks. Previously: Falabella, GenomAI, Harvard.
```

### 3.2. Bio — medium (~75 words)

For: conference speaker bio, podcast intro, guest-post author block.

```
I build governed agentic systems at Davivienda, one of Colombia's largest
banks: agents connected to the platforms the business runs on, with controlled
access to its knowledge, data and tools. My work covers what surrounds the
model, from context and retrieval to identity, evaluation and observability.

I lead the knowledge engineering cell. Previously: logistics at Falabella,
clinical decision support at GenomAI, business research at Harvard.
```

### 3.3. Bio — long (~165 words)

For: full conference / panel bio.

```
I build governed agentic systems at Davivienda, one of Colombia's largest
banks: agents connected to the platforms the business runs on, with controlled
access to its knowledge, data and tools. My work covers what surrounds the
model, from context and retrieval to identity, evaluation and observability.

At Davivienda I lead the knowledge engineering cell. I built the governed
platform that connects agents to the bank's knowledge and data, and a
conversational BI platform that lets people query that data in plain language.
I also took an agentic system for fraud claims to production, the first on the
bank's shared agent framework.

Before that I built forecasting and workforce planning models for a Falabella
distribution center with about 4.6 million products, a clinical decision
support system at GenomAI, and machine learning pipelines for business
research at Harvard.

Degrees in Mathematics and Computer Science, 4.7/5.0 each. M.Sc. in Artificial
Intelligence in progress at Universidad de los Andes. Open to talks, technical
engagements, and collaborations on production AI systems.
```

> **Where it is used.** Conference and panel bios. `/about` and LinkedIn tell the same facts in their own words (section 2b).

---

## 4. Content pillars

Three pillars. The ordering enforces the 70/25/5 hierarchy: two engineering-flavored pillars first, research third.

| # | Pillar | One-line description | Color | Lucide icon |
|---|---|---|---|---|
| 1 | **Production AI Systems** | The systems themselves: RAG and GraphRAG platforms, agentic architectures, knowledge applications, LLM ops at scale. | primary (cyan) | `Server` |
| 2 | **Engineering Practice** | How they ship: architecture decisions, MLOps, evaluation, governance, the engineering moves between prototype and production. | primary (cyan) | `Cpu` |
| 3 | **Applied Research** | Reading the research: paper-to-product translation, what survives contact with production. | primary (cyan) | `BrainCircuit` |

Replaces the previous home pillars `Applied Research / Scalable Engineering / Business Impact`.

These pillar names are reused verbatim across the home "Why Work With Me" section, the About page introduction, blog filtering UI labels, and any deck where you summarize what you do.

---

## 5. Anchor topics

The six things the brand wants Juan to be known for. Each maps to (a) a potential talk topic, (b) a potential blog series, (c) a specialization claim usable in bios.

| # | Topic | Specialization claim | Example talk title | Example blog series title |
|---|---|---|---|---|
| 1 | **Production RAG at scale** | Chunking, retrieval evaluation, hybrid search, latency under regulated constraints | *"Production RAG: what the papers leave out"* | *Production RAG Field Manual* |
| 2 | **Agentic architectures in production** | Agent patterns that ship vs. demos, tool design, failure modes, evaluation | *"Agents that survive production: patterns and anti-patterns"* | *Agent Architectures in Practice* |
| 3 | **Knowledge systems for LLM applications** | Knowledge graphs, ontologies, retrieval-grounded knowledge platforms | *"From documents to knowledge: building the substrate for LLM agents"* | *Knowledge Systems for LLMs* |
| 4 | **LLM ops in regulated industries** | Compliance, governance, audit trails, evaluation under banking / healthcare constraints | *"Shipping LLM features in a regulated bank"* | *LLM Ops in Regulated Industries* |
| 5 | **Evaluation in production** | Beyond static benchmarks; live evaluation harnesses, drift detection for LLM systems | *"Evaluation that survives production"* | *Evals in the Wild* |
| 6 | **Data foundations for AI** | Lakehouse-to-agent pipelines; the data layer agents actually need | *"The data layer your agents actually need"* | *Data Foundations for AI* |

When picking the next blog series or the next talk to submit, choose from this list. Don't introduce a 7th anchor without retiring one — six is the cap.

---

## 6. Tone of voice

Distilled from the actual writing voice of the high-performing posts already in the blog (RL in Practice, RAG fieldnotes, Manifold Hypothesis). The portfolio surface should sound like the blog.

### 6.1. Five DOs

1. **Lead with the engineer's problem, not the technology.** *"Your documents are not uniform Wikipedia paragraphs"* beats *"RAG systems require document preprocessing."*
2. **Direct second-person address.** *"You" / "your stack" / "your eval set."* The reader is an engineer like you, not an audience.
3. **Short declaratives anchor long explanations.** *"This is the gap."* Then explain it for two paragraphs.
4. **Concrete numbers, named tools, real constraints.** Cite specific values, libraries, versions, latencies. "p99 < 200 ms on a t4 GPU" beats "fast and scalable."
5. **Always bridge research → production.** Never describe a paper without stating what it means for shipping.

### 6.2. Five DON'Ts

1. **No hype words.** Drop: *revolutionary, cutting-edge, game-changing, leverage, paradigm shift, unleash, supercharge.*
2. **No corporate filler.** Drop: *driving measurable business impact, end-to-end solutions, robust enterprise-grade, scalable ML engineering, holistic.*
3. **No intensifier filler.** Drop: *really, super, truly, very, extremely, highly, deeply* (as adverbs). Drop adjectives that are claims without proof: *innovative, powerful*. *"Highly scalable"* and *"powerful platform"* are not claims.
4. **No three-identity strap-lines.** Never lead with *"Computer Scientist · Mathematician · AI Researcher."* One role at the top.
5. **No marketing-deck pillars.** Drop *"Innovation / Excellence / Impact"* abstractions — name the thing.

### 6.3. Length & cadence (the Apple discipline)

Less, said well, says more. Apply at every length scale:

- **Headlines and hero copy.** Sentence fragments are fine. Periods do the work of conjunctions. *"Production RAG. Agentic architectures. Knowledge systems."* beats *"production RAG, agentic architectures, and knowledge systems."*
- **Lists of three.** Three nouns + a punchline beats four+. Drop the fourth item if you can.
- **Two-beat hero structure.** List of three, then context. *"RAG. Agents. Knowledge. Built for regulated industries."*
- **Cut every word that doesn't carry weight.** If removing a word doesn't change the meaning, the word loses.
- **One idea per sentence.** Two ideas → two sentences. Apple writes lots of sentences. They're just short.
- **Long form is allowed when needed.** The 200-word bio doesn't shrink to 50 just because Apple-style. Long form gets *cadenced*, not chopped.

### 6.4. Em-dash discipline

Em-dashes (`—`) are the signature of AI-generated text in the 2024–2026 era. They also weaken cadence: a period commits to a stop, a comma keeps the rhythm, an em-dash hedges. Apple writes thousands of words across apple.com without one.

**Rules:**

- **Default to a period.** *"Built for regulated industries. Currently at Davivienda."* beats *"Built for regulated industries — currently at Davivienda."*
- **Default to a comma when you need flow.** *"Three things meet in my work, starting with…"* beats *"Three things meet in my work — starting with…"*
- **Allow at most one em-dash per major surface** (a hero block, a paragraph, a chip). Two em-dashes in the same paragraph is one too many.
- **Never use em-dashes in lists or to introduce subordinate clauses.** That's where they multiply fastest.
- **Audit before shipping.** `grep -n "—" front/src/data/brand.js` should return zero or one match per surface, not five.

### 6.5. Tab title discipline

Browser tab titles get truncated to ~30 characters at typical widths. Two competing separators (`|` and `—`) create visual noise and cause the truncated form to read as ambiguous fragments.

**Rules:**

- **One separator only.** Prefer `·` (middle dot) for editorial tone. Apple uses it across apple.com nav.
- **Front-load the identity.** Brand name first, role second. The truncated form should still identify the page.
- **Keep under 32 characters when possible.** SEO weight lives in the meta description, not the title. *"Juan Lara · Applied AI Engineer"* (31 chars) beats *"Juan Lara | AI Engineer — Production AI at Enterprise Scale"* (60 chars, truncates to nonsense).

### 6.6. Before / after table

Real strings from the current repo, with their replacement:

| Surface | Before | After |
|---|---|---|
| Home hero strap (two-line) | "Bridging the gap from research to scalable production" | "Frontier AI." / "Engineered for production." |
| Home hero body | "I transform complex mathematical models and AI research into robust, enterprise-grade applications. Specializing in autonomous agents, distributed systems, and driving measurable business impact through scalable ML engineering." | "I build governed agentic systems at Davivienda, one of Colombia's largest banks: agents connected to its platforms, knowledge and data." |
| Tab title | "Juan Lara \| AI Engineer — Research to Production" (66 chars, truncates ambiguously) | "Juan Lara · Applied AI Engineer" (31 chars, single separator) |
| Home hero chips | Autonomous Agents · Distributed Systems · Enterprise MLOps · Scalable Architecture | RAG & GraphRAG · Agentic Architectures · Knowledge Systems · LLM Ops |
| Home pillar — Production AI Systems | (was "Applied Research" copy) "Translating SOTA mathematical models and papers into practical algorithms that solve complex problems." | "Production AI, shipped. RAG, agents, and knowledge applications in users' hands." |
| Home pillar — Engineering Practice | (was "Scalable Engineering" copy) "Building robust data pipelines, optimizing inference latency, and deploying ML systems on the cloud." | "From notebook to running system. Architecture, evaluation, and ops at scale." |
| Home pillar — Applied Research | (was "Business Impact" copy) "Creating AI solutions that automate workflows, reduce operational costs, and deliver measurable ROI." | "The frontier, translated. What survives contact with production." |
| Home value-card subtitle | "Value Delivered" | "What I build" |
| Home value-card item 1 ("Intelligent Systems") | "Automating complex enterprise workflows." | "Production RAG and agentic architectures inside regulated industries." |
| Home value-card item 2 ("Scalable Architecture") | "Low-latency models deployed at scale." | "Platforms that survive production: evaluation, governance, scale." |
| Home value-card item 3 ("Applied Research") | "Bridging theory and business solutions." | "Translating frontier ML research into systems that ship." |
| About hero strap | "Computer Scientist · Mathematician · AI Researcher" | "Applied AI Engineer · Agentic Systems · Knowledge Platforms" |
| About bio (collapsed) | "AI Engineer with 3+ years building production AI systems across research, healthcare, banking, and enterprise domains. Focused on LLM systems, NLP, and taking ML from concept to deployment — with experience spanning Davivienda, Harvard University, GenomAI, and Falabella." | Use Bio 100. |
| About bio (expanded) | "Specializing in LLM fine-tuning, RAG architectures, NLP pipelines, and production ML systems on cloud infrastructure. Currently pursuing an M.S. in Artificial Intelligence at Universidad de los Andes, combining a dual foundation in Computer Science and Mathematics (4.7/5.0) with a drive to push AI research into real-world applications." | Use Bio 200 (last 2 paragraphs as the expanded section). |
| Footer connect blurb | "Open to research collaborations, technical challenges, and building enterprise-grade AI systems." | "Open to talks, technical engagements, and collaborations on production AI systems." |
| Mobile menu bio line | "Computer Scientist & Mathematician" | "Applied AI Engineer · Production AI" |
| Projects page subtitle | "Production systems, research tools, and open-source contributions." | (keep — already on-brand) |
| SEO description | "Research-minded AI Engineer specializing in LLM systems, NLP, and taking ML from concept to production. CS + Mathematics foundation, experience spanning Harvard research to enterprise-scale AI." | "Applied AI Engineer. I build governed agentic systems, connected to the platforms, knowledge and data a business runs on." |
| RSS description | "Technical writing on machine learning, AI agents, NLP, and data engineering — research notes, field notes, and curiosities." | "Engineering notes on production AI — RAG systems, agentic architectures, LLM ops, and the patterns that survive contact with production." |

---

## 7. Forbidden phrases

Hard blocklist. Run the equivalent of `grep -rn` on the codebase before shipping any copy update — none of these may appear on a brand-facing surface.

**Hype words:**
- `cutting-edge` / `cutting edge`
- `revolutionary`
- `game-changing`
- `leverage` (verb)
- `paradigm shift`
- `unleash`
- `supercharge`
- `holistic`
- `synergy`

**Corporate filler:**
- `end-to-end solutions`
- `robust enterprise-grade`
- `driving measurable business impact`
- `scalable ML engineering` (as a noun phrase)
- `state of the art` as filler. Acceptable only as `state-of-the-art` (hyphenated, used precisely)

**Intensifier filler (Apple-style strict):**
- `really`, `super`, `truly`, `very`, `extremely`, `highly`, `deeply` (as adverbs)
- `innovative`, `powerful` (claims without proof)

**Retired strap-line:**
- `Computer Scientist · Mathematician · AI Researcher` — never reappear

OK to use sparingly: `production-grade`, `enterprise-scale`, `frontier`. These earn their place; the blocklist words don't.

---

## 8. Where this is applied

Application checklist. Each item gets ticked in Epic 3 of the brand backlog (kept outside the repo):

- [ ] `front/src/pages/LandingPage.jsx` — hero, chips, value card, three pillars
- [ ] `front/src/pages/AboutPage.jsx` — strap-line, collapsed bio, expanded bio
- [ ] `front/src/components/layout/Footer.jsx` — connect blurb
- [ ] `front/src/components/layout/MobileMenu.jsx` — mobile bio line
- [ ] `front/src/components/common/SEO.jsx` — `defaultSEO.description`, `keywords`
- [ ] `front/src/pages/ProjectsPage.jsx` — SEO meta only (page copy already on-brand)
- [ ] `front/src/utils/blogUtils.js` — verify `BLOG_CONFIG.categories` (low priority; current copy is fine)
- [ ] `front/public/index.html` — `<title>`, `<meta description>`, `<og:*>`, `<twitter:*>`
- [ ] `front/public/manifest.json` — `name`, `short_name`
- [ ] `front/public/rss.xml` — `<description>` (regenerated by `npm run build-rss`, so update the generator)
- [ ] `README.md` — repo-root summary
- [ ] LinkedIn headline + About + featured (out-of-repo, Epic 5)
- [ ] GitHub profile README (out-of-repo, Epic 5)
- [ ] Twitter/X bio + pinned (out-of-repo, Epic 5)

When applying, prefer importing from `front/src/data/brand.js` over hardcoding — that file is the React-side mirror of this doc.

---

## 9. Maintenance

This file is not free to drift. Update it only on the following triggers:

- **Role change.** New employer / new role → bios + LinkedIn headline get rewritten. Keep the tagline; it's role-independent.
- **A new anchor topic emerges from the work.** If you wrote three substantive posts on a topic not on the list and they're getting traction, swap it in — but retire one of the existing six. The cap is hard.
- **A surface in §8 publishes copy that contradicts this file.** Either the copy is wrong (fix the copy), or this file is wrong (fix this file, then propagate). Never let two truths coexist.
- **Annual review.** Re-read the whole file once a year. Phrases that felt fresh become tired; replace.

The corresponding programmatic source is `front/src/data/brand.js`. Keep them in sync. If a constant changes here, change it there in the same commit.

The corresponding memory record is `project_brand_positioning.md` in the Claude memory store. Future sessions read it to bootstrap. Update it on the same triggers as this file.

---

## 10. Visual identity

Approved 2026-11-15. This section is the visual counterpart of the verbal layer above. Every value lives in `brand/tokens.json`, the single source. `npm run brand` (in `front/`) regenerates the logo masters, `front/src/styles/brand-tokens.css`, the React tokens, every export (icons, share cards, LinkedIn banner, GitHub preview) and the brand book (`brand/guidelines/brand-book.pdf`). How the system works: `brand/README.md`. Never hard-code a hex value in a component.

### 10.1. The signature

The symbol is a **J drawn as a graph**: one edge, two ink nodes at its ends, and an amber node where the full stop would be. The full stop is the brand's recurring device. It closes the tagline, closes every page and post title, and is the single amber node in the hero graph.

| Asset | Use |
|---|---|
| `lockup-night.svg`, `lockup-day.svg` | Symbol + name. Navigation, footer, share cards, slides. |
| `wordmark-night.svg`, `wordmark-day.svg` | Name alone, with the amber period. CV header, email signature. |
| `symbol-night.svg`, `symbol-day.svg` | Symbol alone, 48 px and up. |
| `favicon.svg` | Small cut of the symbol (heavier stroke, larger nodes) on the night tile. 16 to 32 px. |
| `symbol-mono-black.svg`, `symbol-mono-white.svg` | One-ink printing, embossing, single-colour contexts. |

Rules:

- **One period per signature.** Next to the symbol, the name carries no period. Alone, it carries the amber one.
- **The name is never italic.** IBM Plex Serif Medium, upright, tracking −1.2%. Italic belongs to the tagline and titles.
- **Minimum size.** Lockup from 18 px tall. Below that, use the small cut of the symbol alone.
- **Clear space.** At least the diameter of the amber node on every side.
- **The node is always the contrast colour** (`#F5B544` at night, `#B45309` by day). Never recolour it to match a background.
- Do not stretch, rotate, outline, add shadows, place the symbol on a photo without the night tile, or re-typeset the name in another face.

### 10.2. Colour

Three hues with fixed jobs, plus neutrals. Cyan and cobalt are neighbours on the colour wheel (188° and 225°); amber sits opposite (38°). That spread is what keeps the palette from reading flat.

| Role | Share | Where |
|---|---|---|
| Base (`bg`, `surface`, `border`, `text`, `muted`) | 60% | Everything else. |
| Primary, cyan | 25% | Links, active state, labels, the first line of the hero, Field Notes. |
| Harmonic, cobalt | 10% | Graph edges, chips, Research Notes, names in code. |
| Contrast, amber | ≤ 5% | The logo node and the period that closes a title. Nothing else. |

Night mode is near-black so long reads stay comfortable in low light. Text is a dimmed white rather than pure white to avoid halation on black (still 16.6:1). Day mode is pure white. Layers are separated by small lightness steps and hairline borders, not shadows. Semantic colours (error, warning, success) exist only for states and never decorate. No per-company, per-pillar or per-stack colours.

Blog categories map to roles: Field Notes → primary, Research Notes → harmonic, Curiosities → muted.

| Token | Role | Night | Ratio | Day | Ratio |
|---|---|---|---|---|---|
| `bg` | Page background (60%). | `#05070A` | — | `#FFFFFF` | — |
| `surface` | Cards, code blocks, raised areas. | `#0C1017` | — | `#F5F7FA` | — |
| `border` | Hairlines and dividers. | `#1A2130` | — | `#E1E5EC` | — |
| `text` | Body and headings. | `#E9E9E4` | 16.6:1 | `#0B1120` | 18.8:1 |
| `muted` | Secondary text, metadata, Curiosities category. | `#9AA2B1` | 7.9:1 | `#4B5568` | 7.5:1 |
| `primary` | Links, active state, labels, first line of the hero, Field Notes (25%). | `#22D3EE` | 11.2:1 | `#0E7490` | 5.4:1 |
| `harmonic` | Graph edges, chips, Research Notes, names in code (10%). | `#7C9CFF` | 7.7:1 | `#3557D0` | 6.1:1 |
| `contrast` | Logo node and the period that closes a headline. Nothing else (5% max). | `#F5B544` | 11.1:1 | `#B45309` | 5.0:1 |

### 10.3. Typography: IBM Plex

One superfamily in three roles. Serif, Sans and Mono share the same skeleton and x-height (measured 0.520 / 0.520 / 0.515 of the em), so they sit together on one line without adjustments. Plex has no optical-size axis; large titles are tuned with weight and negative tracking instead.

| Role | Face | Size / leading | Tracking |
|---|---|---|---|
| Display (hero tagline) | Serif italic 600 | 56 / 1.05 | −2% |
| Page and post title | Serif italic 600 | 40 / 1.1 | −1.5% |
| Section heading | Serif 600 | 28 / 1.2 | −1% |
| Name | Serif 500 | — | −1.2% |
| Reading | Sans 400 | 18 / 1.7, 60–72 characters per line | 0 |
| Interface | Sans 500 | 14 / 1.4 | 0 |
| Label | Mono 500, uppercase | 12 / 1.4 | +12% |
| Code | Mono 400 | 14 / 1.6 | 0 |

Every style the site renders is declared in `index.html` (browsers only download what a page uses), so the browser never synthesizes bold or italic. Headings use the classes `type-title` (serif italic), `type-section` (serif upright) and `type-name` (the name). Use tabular figures in tables, metrics and reading times. Mono never sets paragraphs.

### 10.4. Imagery

- **Post photos** keep their natural colour everywhere (index, series, keep reading, post header): no filter, and the source files are not modified. A photo is content, so its colours do not count against the palette; the interface around it keeps the fixed roles.
- **Text over a photo** needs a veil. `.post-hero-veil` belongs to the text block: it starts above the first line and reaches down with the text, black by day and the night background at night, so the rest of the photo stays clear. Contrast holds on a pure white photo (4.5:1 for the cyan kicker).
- **The index opens with the newest post** at full width, photo beside the text on wide screens. Search results have no lead.
- **Share cards** are typographic: `og-default.png` for every page that is not a post. Per-post cards (category, title in serif italic with the amber period, lockup) are the next step; until then posts keep their header photo as share image.
- **The motif** is a graph with a story, drawn and animated by `brand/motifs/motifs.mjs`. Active: **Hamilton's Icosian game**, a depth-first search for a Hamiltonian cycle on the dodecahedron (finding is a search, checking is one lap: P vs NP). The family also holds the Heawood graph, the Fano plane and the Paley graph of order 13; `motif.active` in `brand/tokens.json` switches between them everywhere. In every frame: harmonic edges, primary nodes, exactly one amber node. The story is told in the brand book only; on the site the motif is decorative (`aria-hidden`), pauses off screen, and shows its still frame (the solved tour) under reduced motion.

### 10.5. Icons and metadata

`favicon.svg` (modern browsers), `favicon.ico` with real 16/32/48 bitmaps, `apple-touch-icon.png` 180 px opaque, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png` (artwork inside the 80% safe zone). `theme-color` is declared per colour scheme; the manifest uses the night background.

### 10.6. Diagrams and charts

Blog diagrams are graphs, so they follow the graph motif without its contrast node. The theme lives in `MarkdownRenderer/mermaidTheme.js` and reads `BRAND_COLORS` and `BRAND_FONTS`; authoring rules are in `docs/authoring.md`.

- **Structure.** Nodes are base colours (`bg` by day, `surface` at night) with a hairline outline. Edges and arrowheads are harmonic. The node the paragraph is about takes primary (`:::accent`); context is dashed and muted (`:::muted`). Group labels use the Label role (Mono 500, uppercase, +12%).
- **Fills.** Regions that need colour (timeline periods, mindmap branches, quadrants) use tints of primary and harmonic, so text on top keeps full contrast.
- **No amber.** Contrast stays reserved for the logo node and the closing period, even inside diagrams.
- **Data series are the one exception.** Cyan and cobalt sit too close to tell two series apart, so charts (pie, xychart, radar, git branches) use their own set, checked for colour-vision deficiency on each surface. Use at most four series; more data than that belongs in a table.

| Series | Day | Night |
|---|---|---|
| 1 | `#0E7FA0` | `#0E9DBB` |
| 2 | `#E11D48` | `#E8506A` |
| 3 | `#3557D0` | `#5B7CF0` |
| 4 | `#0E9A6E` | `#16A37A` |

### 10.7. Tables and code

Both live in `MarkdownRenderer/ReadingSurfaces.jsx`, with styles under "Reading surfaces" in `index.css`. They are designed for a phone first (iPhone, Safari) and must also read well on a laptop.

- **Wide content scrolls inside its own box, never the page.** The edge that hides content fades out, so the reader sees there is more to the left or right. On phones, tables and code run edge to edge to win back the gutter.
- **Tables wrap their text.** Each column keeps a minimum width (9em on phones, 7.5em on wide screens); below that the table scrolls instead of stacking words one per line. When a scrolling table has a narrow first column, that column stays pinned so every row keeps its name. Figures are tabular.
- **Code is IBM Plex Mono on a faint tint**, not a dark slab. The syntax theme (`codeTheme.js`) is restrained: comments muted and italic, strings primary, numbers and constants harmonic, keywords by weight, punctuation muted, never amber.
- **Long code opens compact.** Blocks over 30 lines that contain functions or classes open as an outline: function bodies fold, with a control in the gutter and a "⋯ N lines" marker, as in an editor. Blocks that are still long after that show a preview and "Show all N lines". Fold rules are in `codeFolding.js`; copy always copies the whole block.
- **Long lines are the reader's choice.** "Wrap" appears when lines overflow; wrapped lines keep a hanging indent, and the choice is remembered for later blocks.
- **Display equations scroll like tables.** A wide equation scrolls sideways with the same edge fade; an equation number keeps its own room at the right instead of covering the formula (`rehypeMathScroll.js`).

### 10.8. Reading

- **Line length.** About 75 characters per line. On wide screens the sidebar takes a fixed width, the post body is at most 48rem, and text grows to 19px, so text, tables, code and equations share one edge with no gap beside the paragraphs. Reading mode sets its column in em of the text size, so the measure holds at any size.
- **Reading mode** (`components/features/blog/ReadingMode.jsx`) uses the brand: day and night are the site's palette, sepia is the one reading-only palette, the title is `type-title` with the amber period. One base size drives every size inside, so headings (1.45em), tables (0.875em) and code (0.8em) keep their proportion. Its bar slides away while reading and returns on scroll up or a tap on the text; text settings live in one "Aa" panel; it lists the sections, remembers the place per post and shows the time left. Every control is at least 44px.
- **Phones.** `.container` has no 320px step (see `tailwind.config.js`), so phone pages use the full width minus a 16px gutter.
- **Logos** (About) sit centred in slots of one size. Height falls off gently with the aspect ratio (height = base / aspect^0.35) and a width cap stops long wordmarks, so crests and wordmarks carry a similar weight. Logo files carry no transparent margin. At night a logo gets a white ground that hugs it.
- **Sidebar travels with the reader** (`ReadingCompanion.jsx`, wide screens). Contents shows read sections, the current one (its rail fills as you go) and what is left, with percent and time left; category and tags sit at the bottom. It never grows past the window. Do not put `overflow: hidden` on an ancestor of a sticky element: use `overflow: clip`, which crops without breaking `position: sticky`.
- **Keep reading** (`RelatedPosts.jsx`) closes every post: the neighbours in its reading series first, then what to read before it and what builds on it (knowledge graph), then the closest posts by shared tags, rare tags counting more (inverse document frequency) plus a small same-category bonus.
- **No horizontal scrollbars** on tables, code, equations or tag rows: the edge fade already says there is more. Vertical scrollbars follow the theme (`color-scheme`), and reading mode colours its own for day, sepia and night.
- **Series covers** (`SeriesCover.jsx`) are drawn, not photographed: a series is a path through posts, so its cover is a path through one of the brand graphs (dodecahedron, Heawood, Paley 13), one node per part, from an open ring (part 1) to a filled node (the last). Motif, start and angle come from the series id, so each cover is unique and stable; colours are brand variables. In Keep reading the series links to `/blog/series#<id>`, which opens that series with the current post marked; the series neighbours carry thumbnails, the related list stays text only.
