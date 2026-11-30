# Portfolio Repository

Personal portfolio + technical blog (190+ posts on RAG, agents, knowledge graphs, data engineering, ML internals, math curiosities). React app under `front/`, blog content under `front/public/blog/posts/`.

## Knowledge base for blog content

When the user asks about blog topics — what they have written about, what to read on a topic, where to cite their own work, what concepts a post covers, prerequisites between posts — use the knowledge base in `knowledge-base/`.

**Always start with `knowledge-base/KNOWLEDGE_BASE.md`.** It contains the manifest, reading paths, cross-cutting views (by stack / audience / depth / format), author context, and the full post catalog (slug + 1-line + concepts for every post).

**For structured queries, use `knowledge-base/posts.json` via `jq`.** Examples:

```bash
# What does the blog cover about a concept?
jq '.concept_index["rag"]' knowledge-base/posts.json

# Posts that use a specific tech?
jq '.tech_index["neo4j"]' knowledge-base/posts.json

# Full metadata for one post (concepts, prereqs, teaches, depth, audio):
jq '.posts["query-routing-agent-decisions"]' knowledge-base/posts.json

# What posts depend on this one?
jq '.prereq_graph.edges[] | select(.from=="model-context-protocol")' knowledge-base/posts.json

# What should I read before this post?
jq '.posts["ontology-to-agent-toolbox"].prereqs' knowledge-base/posts.json
```

`posts.json` is ~250K — never `cat` it whole, always `jq` to extract the section you need.

**To read the full text of a post**, open the file at `front/public/blog/posts/<category>/<slug>.md`. Slugs are stable canonical IDs.

When citing a post to the user, link as `https://juanlara18.github.io/portfolio/blog/<category>/<slug>/` (the `url` field in `posts.json`).

**Links between posts** are written `[text](/blog/<slug>)` — slug only, site-relative. The app resolves the category at render time; `/blog/<slug>` is also a real route that redirects. Never use the absolute URL, the old `#/blog/...` form, or `./<slug>`. `npm run validate-links` runs in `prebuild` and fails the build on any other form or an unknown slug.

## Build pipeline

Blog content flows through `npm run prebuild` (in `front/`):

1. `build-blog-data` — scans `posts/*.md`, parses frontmatter, writes `front/src/data/blogData.json` (metadata only — post bodies are not in it; the app fetches each `.md` when a post opens, and scripts that need bodies read the files). Then `validate-links` checks every link between posts.
2. `build-knowledge-base` — reads `blogData.json` + the YAML augmentation block in `KNOWLEDGE_BASE.md`, regenerates `knowledge-base/posts.json` and re-injects the auto-catalog into `KNOWLEDGE_BASE.md` (between `<!-- AUTO-CATALOG:* -->` markers).
3. `build-sitemap`, `build-rss` — site metadata.

To enrich a post's metadata (concepts, prereqs, teaches, tech, depth), edit the YAML block under `## Augmentation` in `KNOWLEDGE_BASE.md` and re-run `npm run build-knowledge-base`. Posts without an augmentation entry get sensible defaults (concepts ← tags, depth ← word count).

## Git workflow

`main` only accepts pull requests (squash merge, CI must pass); every merge deploys. Work on a branch named by change type (`post/`, `feat/`, `fix/`, `perf/`, `docs/`, `ci/`, `chore/`), use a Conventional Commit as the PR title, and never push to `main` directly. Versions are annotated `vX.Y.Z` tags with a GitHub Release; new posts alone do not need one. Details: `docs/workflow.md`.

## Visual identity

The brand system is fixed: read `docs/brand.md` §10 before touching UI. IBM Plex only (`font-display`/`type-title` serif italic for titles, `type-section` for sections, `type-name` for the name, never italic). Colour roles: primary cyan (`text-cyan-700 dark:text-brand-accent`), harmonic cobalt (`brand-harmonic`), contrast amber (`brand-contrast`) only for the logo node and the period that closes a title. Post photos keep their natural colour (no filters). No per-company, per-pillar or decorative colours, and no hex values in components. Night is near-black `#05070A`, day is pure white. Every value comes from `brand/tokens.json`: change it there and run `npm run brand` (see `brand/README.md`); logos, icons, share cards, the LinkedIn banner and the brand book are generated from it.

## Authoring posts

Use the `new-blog-post` skill for the full workflow (frontmatter, header image, audio generation). The post becomes available to the knowledge base on the next build.

Diagrams go through the `blog-diagrams` skill (`.claude/skills/blog-diagrams/`): plan the visual moments, pick the most specific Mermaid type, then `npm run diagrams:lint -- <slug>` and `npm run diagrams:render -- <slug>`, and look at the PNGs before finishing. Every post about a production system has an `architecture-beta` diagram. CI applies the diagram grammar strictly to posts a PR changes.

## Print PDFs

`front/scripts/pdf/` compiles one series — or any reading path — into a print-ready PDF via pandoc and XeLaTeX. The compilable set is parsed from the `## Reading Paths` section of `KNOWLEDGE_BASE.md`, so adding a series there is all that is needed to make it buildable.

```bash
npm run pdf:series:list                                   # what can be built
npm run pdf:series -- the-shape-of-a-problem --layout=all # every page geometry
```

Read `front/scripts/pdf/README.md` before changing anything in there: the layout rules, the Mermaid sizing decisions, and the LaTeX pitfalls that are easy to reintroduce are written down. Requires pandoc, MiKTeX, and `@mermaid-js/mermaid-cli`.

The older `npm run generate-pdf` still produces the single all-posts compilation on PDFKit. It is unrelated and much heavier.
