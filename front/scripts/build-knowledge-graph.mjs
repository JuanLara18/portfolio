#!/usr/bin/env node
/**
 * build-knowledge-graph.mjs: the graph of the blog, built from what the author
 * already states and checked before it ships.
 *
 * Inputs
 *   src/data/blogData.json          posts
 *   ../knowledge-base/posts.json    prerequisites, concepts, technologies
 *   src/data/series.js              reading series
 *   public/blog/posts/**.md         links between posts
 *   src/data/graphModel.json        areas, subject aliases, relation definitions
 *
 * Outputs
 *   src/data/graphData.json                 what /blog/graph draws (with its layout)
 *   src/data/graphPrereqs.json              prerequisites only, for the post page
 *   public/blog/data/knowledge-graph.jsonld the same graph as linked data
 *   public/blog/data/knowledge-graph.cypher the same graph for Neo4j
 *
 * The build fails on a broken graph (dangling edge, prerequisite cycle, post
 * without an area, stale model entry) and reports what only an author can fix.
 * Everything is deterministic: same posts in, same files out.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { forceSimulation, forceLink, forceManyBody, forceCollide, forceX, forceY } from 'd3-force';

const FRONT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => JSON.parse(fs.readFileSync(path.join(FRONT, p), 'utf8'));
const SITE = 'https://juanlara18.github.io/portfolio';

const posts = [...read('src/data/blogData.json').posts].sort((a, b) => (a.slug < b.slug ? -1 : 1));
const kb = read('../knowledge-base/posts.json').posts;
const model = read('src/data/graphModel.json');
const seriesSource = fs.readFileSync(path.join(FRONT, 'src/data/series.js'), 'utf8');
const { SERIES } = await import(`data:text/javascript,${encodeURIComponent(seriesSource)}`);

const errors = [];
const warnings = [];
const index = new Map(posts.map((p, i) => [p.slug, i]));
const round = (x, d = 1) => Math.round(x * 10 ** d) / 10 ** d;

// ── Relations ───────────────────────────────────────────────────────────────
// requires: [post, prerequisite]. follows: [later part, earlier part].
// cites: [citing, cited].
const LINK_RE = /\]\(\/blog\/([a-z0-9-]+)\/?(?:#[^)\s]*)?(?:\s+"[^"]*")?\)/g;
const edges = { requires: [], follows: [], cites: [], related: [] };
const linkedPairs = new Set();
const pair = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);
const addEdge = (type, from, to) => { edges[type].push([from, to]); linkedPairs.add(pair(from, to)); };

posts.forEach((p, i) => {
  for (const pre of kb[p.slug]?.prereqs || []) {
    if (!index.has(pre)) errors.push(`${p.slug} requires unknown post ${pre}`);
    else if (pre === p.slug) errors.push(`${p.slug} requires itself`);
    else addEdge('requires', i, index.get(pre));
  }
});

const series = SERIES.map((s) => ({
  id: s.id,
  title: s.title,
  posts: s.posts.filter((slug) => index.has(slug)).map((slug) => index.get(slug)),
})).filter((s) => s.posts.length > 1);
const followed = new Set();
series.forEach((s) => s.posts.slice(1).forEach((later, k) => {
  const key = `${later}|${s.posts[k]}`;
  if (!followed.has(key)) { followed.add(key); addEdge('follows', later, s.posts[k]); }
}));

posts.forEach((p, i) => {
  const body = fs.readFileSync(path.join(FRONT, 'public/blog/posts', p.category, `${p.slug}.md`), 'utf8');
  const targets = new Set([...body.matchAll(LINK_RE)].map((m) => m[1]));
  [...targets].sort().forEach((slug) => {
    if (index.has(slug) && slug !== p.slug) addEdge('cites', i, index.get(slug));
  });
});

// ── Constraints on prerequisites ────────────────────────────────────────────
const requires = posts.map(() => []);
edges.requires.forEach(([a, b]) => requires[a].push(b));
const state = new Array(posts.length).fill(0);
(function checkCycles() {
  const visit = (v, trail) => {
    if (state[v] === 2) return;
    if (state[v] === 1) { errors.push(`prerequisite cycle: ${[...trail, v].map((x) => posts[x].slug).join(' -> ')}`); return; }
    state[v] = 1;
    requires[v].forEach((u) => visit(u, [...trail, v]));
    state[v] = 2;
  };
  posts.forEach((_, v) => visit(v, []));
}());
const ancestors = (v, seen = new Set()) => {
  requires[v].forEach((u) => { if (!seen.has(u)) { seen.add(u); ancestors(u, seen); } });
  return seen;
};
let orderConflicts = 0;
series.forEach((s) => s.posts.forEach((earlier, k) => {
  const needs = ancestors(earlier);
  s.posts.slice(k + 1).forEach((later) => {
    if (needs.has(later)) {
      orderConflicts += 1;
      warnings.push(`series ${s.id}: ${posts[earlier].slug} comes before its prerequisite ${posts[later].slug}`);
    }
  });
}));

// ── Areas ───────────────────────────────────────────────────────────────────
const areaIndex = new Map(model.areas.map((a, i) => [a.id, i]));
const areaOfSeries = new Map(model.areas.flatMap((a, i) => a.series.map((id) => [id, i])));
const seriesIds = new Set(SERIES.map((s) => s.id));
[...areaOfSeries.keys()].forEach((id) => { if (!seriesIds.has(id)) errors.push(`graphModel: unknown series ${id}`); });
SERIES.forEach((s) => { if (!areaOfSeries.has(s.id)) errors.push(`series ${s.id} has no area in graphModel.json`); });
Object.entries(model.areaOverrides).forEach(([slug, id]) => {
  if (!index.has(slug)) errors.push(`graphModel: unknown post ${slug}`);
  if (!areaIndex.has(id)) errors.push(`graphModel: unknown area ${id}`);
});
const area = posts.map((p, i) => {
  if (model.areaOverrides[p.slug]) return areaIndex.get(model.areaOverrides[p.slug]);
  const home = series.find((s) => s.posts.includes(i));
  return home ? areaOfSeries.get(home.id) : null;
});
// A post with no series and no override joins the area most of its neighbours
// are in, so a new post never breaks the build. The report names it.
area.forEach((a, i) => {
  if (a !== null) return;
  const votes = new Map();
  const vote = (j) => { if (area[j] !== null) votes.set(area[j], (votes.get(area[j]) || 0) + 1); };
  Object.values(edges).flat().forEach(([x, y]) => { if (x === i) vote(y); if (y === i) vote(x); });
  const best = [...votes].sort((x, y) => y[1] - x[1] || x[0] - y[0])[0];
  if (!best) { errors.push(`${posts[i].slug}: no series, no relations. Give it an area in graphModel.json`); return; }
  [area[i]] = best;
  warnings.push(`${posts[i].slug}: area inferred as ${model.areas[best[0]].label}`);
});

// ── Subjects: one controlled list out of tags, concepts and technologies ────
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9+#]/g, '').replace(/([^s])s$/, '$1');
const canonical = new Map();
Object.entries(model.subjectAliases).forEach(([name, aliases]) => {
  [name, ...aliases].forEach((a) => canonical.set(norm(a), name));
});
const subjects = new Map();
const addSubject = (raw, i, kind) => {
  const label = String(raw).trim();
  const name = canonical.get(norm(label));
  const key = norm(name || label);
  if (!key) return;
  if (!subjects.has(key)) subjects.set(key, { label: name || label, kind, posts: new Set() });
  const s = subjects.get(key);
  // Tags are written the way the site shows them, so their spelling wins.
  if (!name && kind === 'tag' && s.kind !== 'tag') { s.label = label; s.kind = 'tag'; }
  s.posts.add(i);
};
const enriched = (p) => kb[p.slug]?.augmented;
posts.forEach((p, i) => (p.tags || []).forEach((t) => addSubject(t, i, 'tag')));
posts.forEach((p, i) => {
  if (!enriched(p)) return;
  (kb[p.slug].concepts || []).forEach((c) => addSubject(c, i, 'concept'));
  (kb[p.slug].tech || []).forEach((t) => addSubject(t, i, 'technology'));
});
const subjectList = [...subjects.values()]
  .map((s) => ({ ...s, posts: [...s.posts].sort((a, b) => a - b) }))
  .sort((a, b) => b.posts.length - a.posts.length || (a.label < b.label ? -1 : 1));

// ── Inferred relation: shared uncommon subjects ─────────────────────────────
const N = posts.length;
const vectors = posts.map(() => new Map());
subjectList.forEach((s, k) => {
  if (s.posts.length < 2 || s.posts.length > N / 5) return;
  const idf = Math.log(N / s.posts.length);
  s.posts.forEach((i) => vectors[i].set(k, idf));
});
const size = vectors.map((v) => Math.sqrt([...v.values()].reduce((t, x) => t + x * x, 0)) || 1);
const similarity = (a, b) => {
  let dot = 0;
  vectors[a].forEach((w, k) => { if (vectors[b].has(k)) dot += w * vectors[b].get(k); });
  return dot / (size[a] * size[b]);
};
const RELATED_MIN = 0.22;
const RELATED_MAX = 3;
const suggested = new Set();
posts.forEach((_, a) => {
  posts.map((__, b) => [b, similarity(a, b)])
    .filter(([b, s]) => b !== a && s >= RELATED_MIN && !linkedPairs.has(pair(a, b)))
    .sort((x, y) => y[1] - x[1] || x[0] - y[0])
    .slice(0, RELATED_MAX)
    .forEach(([b]) => {
      const key = pair(a, b);
      if (!suggested.has(key)) { suggested.add(key); edges.related.push([Math.min(a, b), Math.max(a, b)]); }
    });
});
edges.related.sort((x, y) => x[0] - y[0] || x[1] - y[1]);

// ── Measures ────────────────────────────────────────────────────────────────
// Foundations: PageRank that flows from a post to what it requires or cites.
const out = posts.map(() => new Map());
// Posts that list others by design would win every measure by construction.
const listing = new Set(model.indexPosts.map((slug) => {
  if (!index.has(slug)) errors.push(`graphModel: unknown post ${slug}`);
  return index.get(slug);
}));
const flow = (a, b, w) => out[a].set(b, (out[a].get(b) || 0) + w);
edges.requires.forEach(([a, b]) => flow(a, b, 3));
edges.cites.forEach(([a, b]) => { if (!listing.has(a)) flow(a, b, 1); });
let rank = new Array(N).fill(1 / N);
for (let it = 0; it < 80; it++) {
  const next = new Array(N).fill(0.15 / N);
  let dangling = 0;
  out.forEach((m, a) => {
    const total = [...m.values()].reduce((t, x) => t + x, 0);
    if (!total) { dangling += rank[a]; return; }
    m.forEach((w, b) => { next[b] += 0.85 * rank[a] * (w / total); });
  });
  rank = next.map((x) => x + (0.85 * dangling) / N);
}
const maxRank = Math.max(...rank);

// Bridges: betweenness (Brandes) over the stated relations, undirected.
const adj = posts.map(() => new Set());
const core = posts.map(() => new Set());
['requires', 'follows', 'cites'].forEach((t) => edges[t].forEach(([a, b]) => {
  adj[a].add(b); adj[b].add(a);
  if (!(t === 'cites' && listing.has(a))) { core[a].add(b); core[b].add(a); }
}));
const between = new Array(N).fill(0);
posts.forEach((_, s) => {
  const stack = []; const pred = posts.map(() => []);
  const sigma = new Array(N).fill(0); sigma[s] = 1;
  const dist = new Array(N).fill(-1); dist[s] = 0;
  const queue = [s];
  while (queue.length) {
    const v = queue.shift(); stack.push(v);
    core[v].forEach((w) => {
      if (dist[w] < 0) { dist[w] = dist[v] + 1; queue.push(w); }
      if (dist[w] === dist[v] + 1) { sigma[w] += sigma[v]; pred[w].push(v); }
    });
  }
  const delta = new Array(N).fill(0);
  while (stack.length) {
    const w = stack.pop();
    pred[w].forEach((v) => { delta[v] += (sigma[v] / sigma[w]) * (1 + delta[w]); });
    if (w !== s) between[w] += delta[w];
  }
});
const maxBetween = Math.max(...between) || 1;

const isolated = posts.filter((_, i) => adj[i].size === 0).map((p) => p.slug);
const withPrereq = requires.filter((r) => r.length).length;
const components = (() => {
  const seen = new Set(); const sizes = [];
  posts.forEach((_, s) => {
    if (seen.has(s)) return;
    const todo = [s]; seen.add(s); let n = 0;
    while (todo.length) { const v = todo.pop(); n += 1; adj[v].forEach((w) => { if (!seen.has(w)) { seen.add(w); todo.push(w); } }); }
    sizes.push(n);
  });
  return sizes.sort((a, b) => b - a);
})();
const depth = (() => {
  const memo = new Map();
  const d = (v) => { if (!memo.has(v)) memo.set(v, 1 + Math.max(0, ...requires[v].map(d))); return memo.get(v); };
  return errors.length ? 0 : Math.max(...posts.map((_, v) => d(v)));
})();

if (errors.length) {
  errors.forEach((e) => console.error(`[FAIL] ${e}`));
  process.exit(1);
}

// ── Layout: areas first, then posts inside their area ───────────────────────
const seeded = (seed) => { let s = seed; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; };
const random = seeded(20240612);
const counts = model.areas.map((_, a) => area.filter((x) => x === a).length);
const radius = counts.map((n) => 30 + 19 * Math.sqrt(n));
const between2 = new Map();
['requires', 'follows', 'cites'].forEach((t) => edges[t].forEach(([a, b]) => {
  if (area[a] !== area[b]) { const k = pair(area[a], area[b]); between2.set(k, (between2.get(k) || 0) + 1); }
}));
const areaNodes = model.areas.map((a, i) => ({
  id: i,
  x: 500 * Math.cos((i / model.areas.length) * 2 * Math.PI),
  y: 300 * Math.sin((i / model.areas.length) * 2 * Math.PI),
}));
const heaviest = Math.max(1, ...between2.values());
forceSimulation(areaNodes).randomSource(random).stop()
  .force('link', forceLink([...between2].map(([k, w]) => {
    const [s, t] = k.split('|').map(Number);
    return { source: s, target: t, w };
  })).distance((l) => radius[l.source.id] + radius[l.target.id] + 20).strength((l) => 0.1 + 0.5 * (l.w / heaviest)))
  .force('collide', forceCollide((d) => radius[d.id] + 22).strength(1).iterations(6))
  .force('x', forceX(0).strength(0.05))
  .force('y', forceY(0).strength(0.16))
  .tick(600);

const nodes = posts.map((_, i) => {
  const c = areaNodes[area[i]]; const a = random() * 2 * Math.PI; const r = random() * radius[area[i]] * 0.7;
  return { id: i, x: c.x + r * Math.cos(a), y: c.y + r * Math.sin(a) };
});
const nodeRadius = (i) => 4 + 7 * Math.sqrt(rank[i] / maxRank);
const springs = [
  ...edges.follows.map(([s, t]) => ({ source: s, target: t, d: 30, k: 0.5 })),
  ...edges.requires.map(([s, t]) => ({ source: s, target: t, d: 46, k: 0.12 })),
  ...edges.cites.map(([s, t]) => ({ source: s, target: t, d: 60, k: 0.03 })),
].map((l) => (area[l.source] === area[l.target] ? l : { ...l, k: 0.004, d: 200 }));
// Each tick keeps a post inside its area's circle, so regions never mix.
const contain = () => nodes.forEach((n) => {
  const c = areaNodes[area[n.id]]; const dx = n.x - c.x; const dy = n.y - c.y;
  const r = Math.hypot(dx, dy); const max = radius[area[n.id]] - 16;
  if (r > max) { n.x = c.x + (dx / r) * max; n.y = c.y + (dy / r) * max; }
});
const sim = forceSimulation(nodes).randomSource(random).stop()
  .force('link', forceLink(springs).distance((l) => l.d).strength((l) => l.k))
  .force('charge', forceManyBody().strength(-95).distanceMax(240))
  .force('collide', forceCollide((d) => nodeRadius(d.id) + 8).strength(1).iterations(3))
  .force('x', forceX((d) => areaNodes[area[d.id]].x).strength(0.05))
  .force('y', forceY((d) => areaNodes[area[d.id]].y).strength(0.05));
for (let t = 0; t < 500; t++) { sim.tick(); contain(); }

const pad = 26;
const minX = Math.min(...areaNodes.map((a) => a.x - radius[a.id])) - pad;
const minY = Math.min(...areaNodes.map((a) => a.y - radius[a.id])) - pad;
const maxX = Math.max(...areaNodes.map((a) => a.x + radius[a.id])) + pad;
const maxY = Math.max(...areaNodes.map((a) => a.y + radius[a.id])) + pad;

// ── Outputs ─────────────────────────────────────────────────────────────────
const stats = {
  posts: N,
  requires: edges.requires.length,
  follows: edges.follows.length,
  cites: edges.cites.length,
  related: edges.related.length,
  subjects: subjectList.length,
  series: series.length,
  withPrereq,
  isolated: isolated.length,
  largestComponent: components[0],
  longestChain: depth,
  orderConflicts,
};

const graph = {
  version: model.version,
  width: round(maxX - minX),
  height: round(maxY - minY),
  stats,
  areas: model.areas.map((a, i) => ({
    id: a.id, label: a.label, short: a.short, posts: counts[i], x: round(areaNodes[i].x - minX), y: round(areaNodes[i].y - minY), r: round(radius[i]),
  })),
  series: series.map((s) => ({ id: s.id, title: s.title, posts: s.posts })),
  nodes: posts.map((p, i) => [
    p.slug, area[i], round(nodes[i].x - minX), round(nodes[i].y - minY), round(rank[i] / maxRank, 3), round(between[i] / maxBetween, 3),
  ]),
  edges,
  subjects: subjectList.map((s) => [s.label, s.kind, s.posts]),
};

// One array element per line keeps the diff of a new post small.
const lines = (value) => `[\n${value.map((v) => JSON.stringify(v)).join(',\n')}\n]`;
const serialise = (g) => `{\n${Object.entries(g).map(([k, v]) => `${JSON.stringify(k)}: ${
  Array.isArray(v) ? lines(v)
    : k === 'edges' ? `{\n${Object.entries(v).map(([t, list]) => `${JSON.stringify(t)}: ${JSON.stringify(list)}`).join(',\n')}\n}`
      : JSON.stringify(v)}`).join(',\n')}\n}\n`;
const write = (file, text) => {
  const full = path.join(FRONT, file);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, text);
};
write('src/data/graphData.json', serialise(graph));
write('src/data/graphPrereqs.json', `{\n${posts.map((p, i) => [p.slug, requires[i].map((r) => posts[r].slug)])
  .filter(([, r]) => r.length).map(([s, r]) => `${JSON.stringify(s)}: ${JSON.stringify(r)}`).join(',\n')}\n}\n`);

// Linked data. schema.org covers everything except "read this first", which is
// defined here as a transitive property.
const GRAPH = `${SITE}/blog/graph/`;
const url = (i) => `${SITE}/blog/${posts[i].category}/${posts[i].slug}/`;
const slugify = (s) => s.toLowerCase().replace(/\+/g, ' plus ').replace(/#/g, ' sharp ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const subjectIds = new Map();
subjectList.forEach((s, k) => {
  let id = slugify(s.label);
  if ([...subjectIds.values()].includes(id)) id = `${id}-${k}`;
  subjectIds.set(k, id);
});
const subjectsOf = posts.map(() => []);
subjectList.forEach((s, k) => s.posts.forEach((i) => subjectsOf[i].push(k)));
const ref = (id) => ({ '@id': id });
const jsonld = {
  '@context': {
    '@vocab': 'https://schema.org/',
    rdfs: 'http://www.w3.org/2000/01/rdf-schema#',
    owl: 'http://www.w3.org/2002/07/owl#',
    skos: 'http://www.w3.org/2004/02/skos/core#',
    kg: `${GRAPH}#`,
    requires: { '@id': 'kg:requires', '@type': '@id' },
    follows: { '@id': 'kg:follows', '@type': '@id' },
    area: { '@id': 'kg:area', '@type': '@id' },
    citation: { '@type': '@id' },
    about: { '@type': '@id' },
    isPartOf: { '@type': '@id' },
  },
  '@graph': [
    { '@id': 'kg:requires', '@type': ['owl:ObjectProperty', 'owl:TransitiveProperty'], 'rdfs:label': 'requires', 'rdfs:comment': model.relations.requires.definition, 'rdfs:domain': ref('https://schema.org/BlogPosting'), 'rdfs:range': ref('https://schema.org/BlogPosting') },
    { '@id': 'kg:follows', '@type': 'owl:ObjectProperty', 'rdfs:label': 'follows', 'rdfs:comment': 'The earlier part of the same reading series.', 'rdfs:domain': ref('https://schema.org/BlogPosting'), 'rdfs:range': ref('https://schema.org/BlogPosting') },
    { '@id': 'kg:area', '@type': 'owl:ObjectProperty', 'rdfs:label': 'area', 'rdfs:comment': 'The one area of the blog a post belongs to.', 'rdfs:range': ref('skos:Concept') },
    ...model.areas.map((a) => ({ '@id': `kg:area-${a.id}`, '@type': 'skos:Concept', 'skos:prefLabel': a.label })),
    ...subjectList.map((s, k) => ({ '@id': `kg:subject-${subjectIds.get(k)}`, '@type': ['skos:Concept', 'DefinedTerm'], 'skos:prefLabel': s.label, name: s.label, ...(model.subjectAliases[s.label] ? { 'skos:altLabel': model.subjectAliases[s.label] } : {}) })),
    ...series.map((s) => ({ '@id': `${SITE}/blog/series/#${s.id}`, '@type': 'CreativeWorkSeries', name: s.title, hasPart: s.posts.map((i, k) => ({ '@type': 'ListItem', position: k + 1, item: ref(url(i)) })) })),
    ...posts.map((p, i) => ({
      '@id': url(i),
      '@type': 'BlogPosting',
      headline: p.title,
      url: url(i),
      area: `kg:area-${model.areas[area[i]].id}`,
      about: subjectsOf[i].map((k) => `kg:subject-${subjectIds.get(k)}`),
      ...(requires[i].length ? { requires: requires[i].map(url) } : {}),
      ...(edges.follows.some(([a]) => a === i) ? { follows: edges.follows.filter(([a]) => a === i).map(([, b]) => url(b)) } : {}),
      ...(edges.cites.some(([a]) => a === i) ? { citation: edges.cites.filter(([a]) => a === i).map(([, b]) => url(b)) } : {}),
      ...(series.some((s) => s.posts.includes(i)) ? { isPartOf: series.filter((s) => s.posts.includes(i)).map((s) => `${SITE}/blog/series/#${s.id}`) } : {}),
    })),
  ],
};
write('public/blog/data/knowledge-graph.jsonld', `${JSON.stringify(jsonld)}\n`);

// Cypher. Constraints first, then one UNWIND per label and relationship.
const q = (v) => (typeof v === 'number' ? String(v) : `'${String(v).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`);
const row = (o) => `{${Object.entries(o).map(([k, v]) => `${k}: ${q(v)}`).join(', ')}}`;
const unwind = (rows, body) => `UNWIND [\n  ${rows.map(row).join(',\n  ')}\n] AS row\n${body};\n`;
const rel = (list, type) => unwind(list.map(([a, b]) => ({ from: posts[a].slug, to: posts[b].slug })),
  `MATCH (a:Post {slug: row.from})\nMATCH (b:Post {slug: row.to})\nMERGE (a)-[:${type}]->(b)`);
const cypher = [
  '// The knowledge graph of juanlara18.github.io/portfolio/blog, generated by build-knowledge-graph.mjs.',
  '// Runs on Neo4j 5 or later, any edition. Safe to run again.',
  '// Try: MATCH p = (:Post {slug: \'debugging-adk-agent-flows\'})-[:REQUIRES*]->(:Post) RETURN p;',
  '',
  ...[['Post', 'slug'], ['Area', 'id'], ['Series', 'id'], ['Subject', 'id']].map(([l, k]) =>
    `CREATE CONSTRAINT ${l.toLowerCase()}_${k} IF NOT EXISTS FOR (n:${l}) REQUIRE n.${k} IS UNIQUE;`),
  '',
  unwind(model.areas.map((a) => ({ id: a.id, label: a.label })), 'MERGE (n:Area {id: row.id}) SET n.label = row.label'),
  unwind(series.map((s) => ({ id: s.id, title: s.title })), 'MERGE (n:Series {id: row.id}) SET n.title = row.title'),
  unwind(subjectList.map((s, k) => ({ id: subjectIds.get(k), label: s.label, kind: s.kind })), 'MERGE (n:Subject {id: row.id}) SET n.label = row.label, n.kind = row.kind'),
  unwind(posts.map((p, i) => ({ slug: p.slug, title: p.title, category: p.category, minutes: p.readingTime || 0, area: model.areas[area[i]].id, url: url(i) })),
    'MATCH (a:Area {id: row.area})\nMERGE (n:Post {slug: row.slug})\nSET n.title = row.title, n.category = row.category, n.readingMinutes = row.minutes, n.url = row.url\nMERGE (n)-[:IN_AREA]->(a)'),
  unwind(series.flatMap((s) => s.posts.map((i, k) => ({ slug: posts[i].slug, series: s.id, part: k + 1 }))),
    'MATCH (p:Post {slug: row.slug})\nMATCH (s:Series {id: row.series})\nMERGE (p)-[r:PART_OF]->(s) SET r.part = row.part'),
  unwind(subjectList.flatMap((s, k) => s.posts.map((i) => ({ slug: posts[i].slug, subject: subjectIds.get(k) }))),
    'MATCH (p:Post {slug: row.slug})\nMATCH (s:Subject {id: row.subject})\nMERGE (p)-[:ABOUT]->(s)'),
  rel(edges.requires, 'REQUIRES'),
  rel(edges.follows, 'FOLLOWS'),
  rel(edges.cites, 'CITES'),
].join('\n');
write('public/blog/data/knowledge-graph.cypher', cypher);

warnings.forEach((w) => console.warn(`[WARN] ${w}`));
console.log(`[OK] knowledge graph: ${N} posts, ${stats.requires} requires, ${stats.follows} follows, ${stats.cites} cites, ${stats.related} related (inferred), ${stats.subjects} subjects`);
console.log(`     ${withPrereq} posts state a prerequisite; longest chain ${depth}; ${isolated.length} posts with no stated relation`);
