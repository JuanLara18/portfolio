import data from '../data/graphData.json';
import model from '../data/graphModel.json';
import prereqs from '../data/graphPrereqs.json';
import blogData from '../data/blogData.json';
import {
  closure, createGraph, formatMinutes, neighbourhood, nodeInDirection, readingOrder, readingPath, searchGraph, shortTitle,
} from './knowledgeGraph';

// a -> b -> c (requires); d and e are parts 2 and 1 of a series; f stands alone.
const fixture = createGraph({
  width: 100,
  height: 100,
  areas: [{ id: 'x', label: 'Area X', posts: 6, x: 50, y: 50, r: 40 }],
  series: [{ id: 's', title: 'A Series', posts: [4, 3] }],
  nodes: [['a', 0, 0, 0, 0.1, 0], ['b', 0, 10, 0, 0.5, 0], ['c', 0, 20, 0, 1, 0], ['d', 0, 0, 10, 0.2, 0], ['e', 0, 0, 20, 0.2, 0], ['f', 0, 5, 5, 0, 0]],
  edges: { requires: [[0, 1], [1, 2], [0, 2]], follows: [[3, 4]], cites: [[0, 1], [0, 3]], related: [[0, 5]] },
  subjects: [['PageRank', 'tag', [1, 2]], ['Cypher', 'technology', [0]]],
}, ['a', 'b', 'c', 'd', 'e', 'f'].map((slug, k) => ({ slug, title: `Post ${slug}`, category: 'research', readingTime: 10 * (k + 1), excerpt: slug === 'f' ? 'context engineering' : '' })));

describe('reading paths', () => {
  it('closes prerequisites transitively', () => {
    expect([...closure(fixture.out.requires, 0)].sort()).toEqual([1, 2]);
  });
  it('orders prerequisites before what needs them', () => {
    expect(readingPath(fixture, 0)).toEqual({ kind: 'requires', posts: [2, 1], minutes: 50 });
  });
  it('falls back to earlier parts of the series, and says so', () => {
    expect(readingPath(fixture, 3)).toEqual({ kind: 'series', posts: [4], minutes: 50 });
  });
  it('claims nothing when nothing is stated', () => {
    expect(readingPath(fixture, 5)).toEqual({ kind: 'none', posts: [], minutes: 0 });
  });
  it('lists each neighbour once, under its strongest relation', () => {
    const n = neighbourhood(fixture, 0);
    expect(n.requires).toEqual([2, 1]);
    expect(n.cites).toEqual([3]);
    expect(n.related).toEqual([5]);
  });
});

describe('search', () => {
  it('finds subjects and the posts about them', () => {
    const r = searchGraph(fixture, 'pagerank');
    expect(r[0]).toMatchObject({ type: 'subject', id: 'PageRank' });
    expect(r.filter((x) => x.type === 'post').map((x) => x.id)).toEqual(['c', 'b']);
  });
  it('falls back to the excerpt', () => {
    expect(searchGraph(fixture, 'context engineering').map((x) => x.id)).toEqual(['f']);
  });
  it('treats regular expression characters as text', () => {
    expect(searchGraph(fixture, 'c++ (')).toEqual([]);
  });
});

describe('helpers', () => {
  it('shortens titles at a word', () => {
    expect(shortTitle('PageRank: the eigenvector')).toBe('PageRank');
    expect(shortTitle('A title that is clearly much longer than a label')).toMatch(/…$/);
  });
  it('formats minutes', () => {
    expect([formatMinutes(45), formatMinutes(60), formatMinutes(134), formatMinutes(119)]).toEqual(['45 min', '1 h', '2 h 15 min', '2 h']);
  });
  it('walks the map by direction', () => {
    expect(nodeInDirection(fixture.nodes, 0, 'right')).toBe(1);
    expect(nodeInDirection(fixture.nodes, 0, 'left')).toBeNull();
  });
});

describe('the shipped graph', () => {
  const graph = createGraph(data, blogData.posts);

  it('has every post exactly once, in one declared area', () => {
    expect(graph.nodes.map((n) => n.slug).sort()).toEqual(blogData.posts.map((p) => p.slug).sort());
    graph.nodes.forEach((n) => expect(graph.areas[n.area]).toBeDefined());
    expect(graph.areas.map((a) => a.id)).toEqual(model.areas.map((a) => a.id));
  });
  it('keeps every reading path in order', () => {
    graph.nodes.forEach((n) => {
      const { kind, posts } = readingPath(graph, n.i);
      expect(posts).not.toContain(n.i);
      if (kind !== 'requires') return;
      const at = new Map(posts.map((p, k) => [p, k]));
      posts.forEach((p) => graph.out.requires[p].forEach((q) => expect(at.get(q)).toBeLessThan(at.get(p))));
    });
    expect(readingOrder(graph, graph.nodes.map((n) => n.i))).toHaveLength(graph.nodes.length);
  });
  it('draws no post outside its area', () => {
    graph.nodes.forEach((n) => {
      const a = graph.areas[n.area];
      expect(Math.hypot(n.x - a.x, n.y - a.y)).toBeLessThanOrEqual(a.r);
    });
  });
  it('agrees with the prerequisites shown on post pages', () => {
    const listed = Object.values(prereqs).reduce((t, l) => t + l.length, 0);
    expect(listed).toBe(graph.stats.requires);
  });
  it('holds each alias under one subject', () => {
    const labels = graph.subjects.map((s) => s.label);
    expect(new Set(labels.map((l) => l.toLowerCase())).size).toBe(labels.length);
    Object.values(model.subjectAliases).flat().forEach((alias) => expect(labels).not.toContain(alias));
  });
});
