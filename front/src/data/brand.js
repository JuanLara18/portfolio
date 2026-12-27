import BRAND_TOKENS from './brandTokens.json';

// Canonical brand constants for the verbal layer of the personal brand.
// Mirror of docs/brand.md. Update both in the same commit.
//
// Locked: 2026-05-01. Hierarchy: Engineering 70% / Applied Research 25% / Foundations 5%.
// Voice: formal B2B, deeply technical, Apple-style cadence — sentences as headlines,
// periods as rhythm, every word earns its place.

// Two sentences, one per line in hero rendering. Period cadence,
// no hyphens. Apple-style ("Pro. Beyond." / "Think different.").
// In prose contexts (bios), use the comma form: "Frontier AI, engineered for production."
export const TAGLINE = "Frontier AI. Engineered for production.";

// Sub-tagline. Different vocabulary so it adds claim instead of repeating.
export const SUB_TAGLINE = "From research to enterprise scale.";

export const ROLE = "Applied AI Engineer";

export const STRAP_LINE = "Applied AI Engineer · Agentic Systems · Knowledge Platforms";

// Short bio. For Twitter/X, GitHub header, talk speaker tagline. ~30 words.
// "Frontier" lives in the tagline only — bios show facts, not adjectives.
export const BIO_50 =
  "Applied AI Engineer. I build governed agentic systems at Davivienda, one of " +
  "Colombia's largest banks. Previously: Falabella, GenomAI, Harvard.";

// Medium bio. For LinkedIn short form, conference speaker bio.
export const BIO_100 =
  "I build governed agentic systems at Davivienda, one of Colombia's largest banks: " +
  "agents connected to the platforms the business runs on, with controlled access to " +
  "its knowledge, data and tools. My work covers what surrounds the model, from " +
  "context and retrieval to identity, evaluation and observability.\n\n" +
  "I lead the knowledge engineering cell. Previously: logistics at Falabella, " +
  "clinical decision support at GenomAI, business research at Harvard.";

// Long bio. For conference and panel bios. /about and LinkedIn tell the same facts in their
// own words: see "One story, one job per surface" in docs/brand.md.
export const BIO_200 =
  "I build governed agentic systems at Davivienda, one of Colombia's largest banks: " +
  "agents connected to the platforms the business runs on, with controlled access to " +
  "its knowledge, data and tools. My work covers what surrounds the model, from " +
  "context and retrieval to identity, evaluation and observability.\n\n" +
  "At Davivienda I lead the knowledge engineering cell. I built the governed platform " +
  "that connects agents to the bank's knowledge and data, and a conversational BI " +
  "platform that lets people query that data in plain language. I also took an " +
  "agentic system for fraud claims to production, the first on the bank's shared " +
  "agent framework.\n\n" +
  "Before that I built forecasting and workforce planning models for a Falabella " +
  "distribution center with about 4.6 million products, a clinical decision support " +
  "system at GenomAI, and machine learning pipelines for business research at " +
  "Harvard.\n\n" +
  "Degrees in Mathematics and Computer Science, 4.7/5.0 each. M.Sc. in Artificial " +
  "Intelligence in progress at Universidad de los Andes. Open to talks, technical " +
  "engagements, and collaborations on production AI systems.";

// Hero body. What I do and for whom. Topics live in the chips below it.
export const HERO_BODY =
  "I build governed agentic systems at Davivienda, one of Colombia's largest banks: " +
  "agents connected to its platforms, knowledge and data.";

// Three content pillars. Order enforces the 70/25/5 hierarchy.
// `color` is the brand colour role. All pillars share the primary (cyan): one accent, no per-pillar colours.
// `icon` is the Lucide icon component name (consumer imports it from lucide-react).
export const PILLARS = [
  {
    id: "production-ai-systems",
    name: "Production AI Systems",
    oneLiner:
      "The systems themselves: RAG and GraphRAG platforms, agentic architectures, knowledge applications, LLM ops at scale.",
    homeCopy: "Production AI, shipped. Retrieval, agents, and knowledge applications in users' hands.",
    color: "primary",
    icon: "Server",
  },
  {
    id: "engineering-practice",
    name: "Engineering Practice",
    oneLiner:
      "How they ship: architecture decisions, MLOps, evaluation, governance, the engineering moves between prototype and production.",
    homeCopy: "From notebook to running system. Architecture, evaluation, and ops at scale.",
    color: "primary",
    icon: "Cpu",
  },
  {
    id: "applied-research",
    name: "Applied Research",
    oneLiner:
      "Reading the research: paper-to-product translation, what survives contact with production.",
    homeCopy: "Research, translated. From paper to running system.",
    color: "primary",
    icon: "BrainCircuit",
  },
];

// Hero chips replace the previous Autonomous Agents / Distributed Systems / Enterprise
// MLOps / Scalable Architecture set. These are short noun phrases for the four cards
// directly under the hero tagline.
export const HERO_CHIPS = [
  "Agentic Systems",
  "Context Engineering",
  "Knowledge Graphs",
  "Evaluation & Governance",
];

// Anchor topics — six things the brand is being built around.
// Each maps to a potential talk topic and a potential blog series.
// Cap is six. To add a 7th, retire one.
export const ANCHOR_TOPICS = [
  {
    id: "production-rag-at-scale",
    label: "Production RAG at scale",
    claim:
      "Chunking, retrieval evaluation, hybrid search, latency under regulated constraints.",
    talkTitle: "Production RAG: what the papers leave out",
    seriesTitle: "Production RAG Field Manual",
  },
  {
    id: "agentic-architectures-in-prod",
    label: "Agentic architectures in production",
    claim: "Agent patterns that ship vs. demos, tool design, failure modes, evaluation.",
    talkTitle: "Agents that survive production: patterns and anti-patterns",
    seriesTitle: "Agent Architectures in Practice",
  },
  {
    id: "knowledge-systems-for-llms",
    label: "Knowledge systems for LLM applications",
    claim:
      "Knowledge graphs, ontologies, retrieval-grounded knowledge platforms.",
    talkTitle: "From documents to knowledge: building the substrate for LLM agents",
    seriesTitle: "Knowledge Systems for LLMs",
  },
  {
    id: "llm-ops-regulated-industries",
    label: "LLM ops in regulated industries",
    claim:
      "Compliance, governance, audit trails, evaluation under banking / healthcare constraints.",
    talkTitle: "Shipping LLM features in a regulated bank",
    seriesTitle: "LLM Ops in Regulated Industries",
  },
  {
    id: "evaluation-in-production",
    label: "Evaluation in production",
    claim:
      "Beyond static benchmarks; live evaluation harnesses, drift detection for LLM systems.",
    talkTitle: "Evaluation that survives production",
    seriesTitle: "Evals in the Wild",
  },
  {
    id: "data-foundations-for-ai",
    label: "Data foundations for AI",
    claim: "Lakehouse-to-agent pipelines; the data layer agents actually need.",
    talkTitle: "The data layer your agents actually need",
    seriesTitle: "Data Foundations for AI",
  },
];

// Hard blocklist — none of these strings should appear on any brand-facing surface.
// Includes hype words, corporate filler, intensifier filler, and the retired
// three-identity strap-line. Use as the source for a CI-style copy check (future).
export const FORBIDDEN_PHRASES = [
  // Hype words
  "cutting-edge",
  "cutting edge",
  "revolutionary",
  "game-changing",
  "leverage",
  "paradigm shift",
  "unleash",
  "supercharge",
  "holistic",
  "synergy",
  // Corporate filler
  "end-to-end solutions",
  "robust enterprise-grade",
  "driving measurable business impact",
  "scalable ML engineering",
  // Intensifier filler (Apple-style strict)
  "really",
  "super",
  "truly",
  "innovative",
  "powerful",
  // Retired strap-line
  "Computer Scientist · Mathematician · AI Researcher",
];

// Footer / contact blurb.
export const FOOTER_CONNECT_BLURB =
  "Open to talks, technical engagements, and collaborations on production AI systems.";

// Default SEO description. No em-dashes; periods for cadence.
export const SEO_DEFAULT_DESCRIPTION =
  "Applied AI Engineer. I build governed agentic systems, connected to the platforms, " +
  "knowledge and data a business runs on.";

// Default SEO title. Single separator (middle dot). Tab-truncation safe.
// Stays readable when truncated to "Juan Lara · Applied AI Engineer".
export const SEO_DEFAULT_TITLE = "Juan Lara · Applied AI Engineer";

// Visual identity: generated from brand/tokens.json (the single source). Spec: docs/brand.md §10.

export const BRAND_COLORS = BRAND_TOKENS.color;
export const BRAND_FONTS = BRAND_TOKENS.font;
