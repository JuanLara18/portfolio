// The knowledge graph of the blog, as the page uses it.
//
// graphData.json is written by scripts/build-knowledge-graph.mjs, which also
// validates it: by the time it gets here there are no dangling edges and no
// prerequisite cycles. Edges point from a post to what it relies on:
//   requires  [post, prerequisite]
//   follows   [later part, earlier part]
//   cites     [citing, cited]
//   related   [a, b], computed, no direction

export const RELATION_TYPES = ['requires', 'follows', 'cites', 'related'];

/** Title short enough for a map label: the part before the colon, cut at a word. */
export function shortTitle(title, max = 34) {
  const head = title.split(/:\s/)[0].trim();
  if (head.length <= max) return head;
  const cut = head.slice(0, max);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), max * 0.6)).replace(/[\s,]+$/, '')}…`;
}

/** Join the graph with the post metadata and index every relation both ways. */
export function createGraph(data, posts) {
  const meta = new Map(posts.map((p) => [p.slug, p]));
  const nodes = data.nodes.map(([slug, area, x, y, rank, bridge], i) => {
    const p = meta.get(slug) || {};
    return {
      i,
      slug,
      area,
      x,
      y,
      rank,
      bridge,
      title: p.title || slug,
      label: shortTitle(p.title || slug),
      excerpt: p.excerpt || '',
      category: p.category,
      minutes: p.readingTime || 0,
      path: `/blog/${p.category}/${slug}`,
    };
  });
  const bySlug = new Map(nodes.map((n) => [n.slug, n.i]));
  const out = {};
  const into = {};
  RELATION_TYPES.forEach((type) => {
    out[type] = nodes.map(() => []);
    into[type] = nodes.map(() => []);
    (data.edges[type] || []).forEach(([a, b]) => {
      out[type][a].push(b);
      into[type][b].push(a);
      if (type === 'related') { out[type][b].push(a); into[type][a].push(b); }
    });
  });
  const subjects = data.subjects.map(([label, kind, list], i) => ({ i, label, kind, posts: list }));
  const subjectsOf = nodes.map(() => []);
  subjects.forEach((s) => s.posts.forEach((p) => subjectsOf[p].push(s.i)));
  const seriesOf = nodes.map(() => []);
  data.series.forEach((s, k) => s.posts.forEach((p, part) => seriesOf[p].push({ series: k, part })));
  return { ...data, nodes, bySlug, out, into, subjects, subjectsOf, seriesOf };
}

/** Every post reachable from `start` along `next`, without `start` itself. */
export function closure(next, start) {
  const seen = new Set();
  const todo = [start];
  while (todo.length) {
    next[todo.pop()].forEach((v) => {
      if (v !== start && !seen.has(v)) { seen.add(v); todo.push(v); }
    });
  }
  return seen;
}

/**
 * Posts in an order that never puts a post before its own prerequisite. Among
 * posts that are ready, the more foundational one goes first.
 */
export function readingOrder(graph, members) {
  const pending = new Set(members);
  const ordered = [];
  while (pending.size) {
    const ready = [...pending].filter((v) => graph.out.requires[v].every((u) => !pending.has(u)));
    if (ready.length === 0) return [...ordered, ...pending]; // a cycle: the build forbids it
    ready.sort((a, b) => graph.nodes[b].rank - graph.nodes[a].rank || a - b);
    ordered.push(ready[0]);
    pending.delete(ready[0]);
  }
  return ordered;
}

/**
 * What to read, in order, before a post: every prerequisite, direct or not.
 * A post that states none falls back to the earlier parts of its series, which
 * is a weaker claim, so `kind` says which one it is.
 */
export function readingPath(graph, v) {
  const needs = closure(graph.out.requires, v);
  if (needs.size > 0) {
    const posts = readingOrder(graph, needs);
    return { kind: 'requires', posts, minutes: totalMinutes(graph, posts) };
  }
  const home = graph.seriesOf[v][0];
  if (home && home.part > 0) {
    const posts = graph.series[home.series].posts.slice(0, home.part);
    return { kind: 'series', posts, minutes: totalMinutes(graph, posts) };
  }
  return { kind: 'none', posts: [], minutes: 0 };
}

export function totalMinutes(graph, posts) {
  return posts.reduce((t, v) => t + graph.nodes[v].minutes, 0);
}

export function formatMinutes(minutes) {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = Math.round((minutes % 60) / 5) * 5;
  if (m === 60) return `${h + 1} h`;
  return m ? `${h} h ${m} min` : `${h} h`;
}

/** Everything the panel says about one post, with no post listed twice. */
export function neighbourhood(graph, v) {
  const used = new Set([v]);
  const take = (list) => list.filter((u) => !used.has(u) && used.add(u))
    .sort((a, b) => graph.nodes[b].rank - graph.nodes[a].rank);
  const home = graph.seriesOf[v][0];
  const series = home && {
    ...graph.series[home.series],
    part: home.part + 1,
    total: graph.series[home.series].posts.length,
    prev: graph.series[home.series].posts[home.part - 1],
    next: graph.series[home.series].posts[home.part + 1],
  };
  return {
    series: series || null,
    requires: take(graph.out.requires[v]),
    preparesFor: take(graph.into.requires[v]),
    cites: take(graph.out.cites[v]),
    citedBy: take(graph.into.cites[v]),
    related: take(graph.out.related[v]),
  };
}

const fold = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

// 3: whole text, 2: start of a word, 1: somewhere inside. Every word must match.
function matchScore(text, words) {
  let total = 0;
  for (const w of words) {
    const at = text.indexOf(w);
    if (at < 0) return 0;
    const wordStart = at === 0 || /[^a-z0-9]/.test(text[at - 1]) || new RegExp(`[^a-z0-9]${w.replace(/[^a-z0-9]/g, '\\$&')}`).test(text);
    total += wordStart ? 2 : 1;
  }
  return total / words.length + (text === words.join(' ') ? 1 : 0);
}

/** Posts, subjects, series and areas that match a query, best first. */
export function searchGraph(graph, query, limits = { posts: 6, subjects: 5, series: 3, areas: 2 }) {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const top = (list, n) => list.filter((r) => r.score > 0).sort((a, b) => b.score - a.score || b.weight - a.weight).slice(0, n);
  const areas = top(graph.areas.map((a) => ({ type: 'area', id: a.id, label: a.label, detail: `${a.posts} posts`, score: matchScore(fold(a.label), words), weight: a.posts })), limits.areas);
  const series = top(graph.series.map((s) => ({ type: 'series', id: s.id, label: s.title, detail: `${s.posts.length} parts`, score: matchScore(fold(s.title), words), weight: s.posts.length })), limits.series);
  const subjects = top(graph.subjects.map((s) => ({
    type: 'subject', id: s.label, label: s.label, detail: s.posts.length === 1 ? '1 post' : `${s.posts.length} posts`, score: matchScore(fold(s.label), words), weight: s.posts.length,
  })), limits.subjects);
  const posts = top(graph.nodes.map((n) => {
    const title = matchScore(fold(n.title), words);
    const about = title ? 0 : Math.max(0, ...graph.subjectsOf[n.i].map((s) => matchScore(fold(graph.subjects[s].label), words))) * 0.6;
    const excerpt = title || about ? 0 : matchScore(fold(n.excerpt), words) * 0.3;
    return { type: 'post', id: n.slug, label: n.title, detail: `${n.minutes} min`, score: title || about || excerpt, weight: n.rank };
  }), limits.posts);
  return [...areas, ...series, ...subjects, ...posts];
}

/** The nearest node in a direction ('left' | 'right' | 'up' | 'down'), for arrow keys. */
export function nodeInDirection(points, from, direction) {
  const axis = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[direction];
  let best = null;
  points.forEach((p, i) => {
    if (i === from) return;
    const dx = p.x - points[from].x;
    const dy = p.y - points[from].y;
    const along = dx * axis[0] + dy * axis[1];
    const across = Math.abs(dx * axis[1]) + Math.abs(dy * axis[0]);
    if (along <= 0 || across > along * 1.5) return;
    const cost = along + across * 2;
    if (!best || cost < best.cost) best = { i, cost };
  });
  return best ? best.i : null;
}
