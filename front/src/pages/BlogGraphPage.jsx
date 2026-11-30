// /blog/graph: the knowledge graph of the blog.
//
// The selection lives in the URL (?post, ?subject, ?series, ?area), so any view
// can be linked and the back button returns to it.
import { useCallback, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowDown, ArrowLeft, Download, Network } from 'lucide-react';
import { SEO } from '../components/common/SEO';
import GraphMap from '../components/features/blog/graph/GraphMap';
import GraphPanel from '../components/features/blog/graph/GraphPanel';
import GraphSearch from '../components/features/blog/graph/GraphSearch';
import blogData from '../data/blogData.json';
import graphData from '../data/graphData.json';
import graphModel from '../data/graphModel.json';
import { RELATION_TYPES, createGraph, readingPath } from '../utils/knowledgeGraph';
import '../styles/knowledge-graph.css';

const GRAPH = createGraph(graphData, blogData.posts || []);
const ALIASES = new Map(Object.entries(graphModel.subjectAliases)
  .flatMap(([name, list]) => list.map((a) => [a.toLowerCase(), name.toLowerCase()])));
const FILES = `${process.env.PUBLIC_URL || ''}/blog/data`;

function readSelection(params) {
  const post = params.get('post');
  if (post && GRAPH.bySlug.has(post)) return { kind: 'post', i: GRAPH.bySlug.get(post) };
  const asked = params.get('subject')?.toLowerCase();
  const label = asked && (ALIASES.get(asked) || asked);
  const subject = label && GRAPH.subjects.find((s) => s.label.toLowerCase() === label);
  if (subject) return { kind: 'subject', subject };
  const series = GRAPH.series.find((s) => s.id === params.get('series'));
  if (series) return { kind: 'series', series };
  const area = GRAPH.areas.findIndex((a) => a.id === params.get('area'));
  if (area >= 0) return { kind: 'area', area };
  return { kind: 'none' };
}

// What the selection lights up: a role per node, a role per edge, and the step
// numbers of the reading path.
function highlightOf(selection) {
  const nodes = new Map();
  const steps = new Map();
  let edgeRole = () => null;
  if (selection.kind === 'post') {
    const { i } = selection;
    const path = readingPath(GRAPH, i);
    const onPath = new Set([...(path.kind === 'requires' ? path.posts : []), i]);
    RELATION_TYPES.forEach((t) => [...GRAPH.out[t][i], ...GRAPH.into[t][i]].forEach((j) => nodes.set(j, 'near')));
    GRAPH.into.requires[i].forEach((j) => nodes.set(j, 'next'));
    path.posts.forEach((j, k) => { nodes.set(j, 'path'); steps.set(j, k + 1); });
    nodes.set(i, 'focus');
    edgeRole = (type, from, to) => {
      if (type === 'requires' && onPath.has(from) && onPath.has(to)) return 'path';
      if (type === 'requires' && to === i) return 'next';
      if (type === 'follows' && path.kind === 'series' && nodes.get(to) === 'path' && (from === i || nodes.get(from) === 'path')
        && Math.abs((steps.get(from) ?? path.posts.length + 1) - steps.get(to)) === 1) return 'path';
      return from === i || to === i ? 'near' : null;
    };
  } else {
    const members = selection.kind === 'subject' ? selection.subject.posts
      : selection.kind === 'series' ? selection.series.posts
        : selection.kind === 'area' ? GRAPH.nodes.filter((n) => n.area === selection.area).map((n) => n.i) : [];
    members.forEach((j) => nodes.set(j, 'member'));
    if (selection.kind === 'series') {
      members.forEach((j, k) => steps.set(j, k + 1));
      const at = new Map(members.map((j, k) => [j, k]));
      edgeRole = (type, from, to) => (type === 'follows' && at.has(to) && at.get(from) === at.get(to) + 1 ? 'path' : null);
    } else if (members.length) {
      edgeRole = (type, from, to) => ((type === 'requires' || type === 'follows') && nodes.has(from) && nodes.has(to) ? 'near' : null);
    }
  }
  const areas = new Set([...nodes.keys()].map((j) => GRAPH.areas[GRAPH.nodes[j].area].id));
  return { kind: selection.kind, nodes, steps, edgeRole, areas };
}

const titleOf = (sel) => ({
  post: () => GRAPH.nodes[sel.i].title,
  subject: () => sel.subject.label,
  series: () => sel.series.title,
  area: () => GRAPH.areas[sel.area].label,
  none: () => '',
}[sel.kind]());

function Model() {
  const { stats } = GRAPH;
  const pct = (n) => Math.round((100 * n) / stats.posts);
  return (
    <section className="kg-model" aria-labelledby="kg-model-title">
      <h2 id="kg-model-title" className="type-section">How the graph is made</h2>
      <p>
        Posts are the nodes. Three relations come from what the author wrote and one is computed; the map never mixes
        them. The graph is rebuilt and checked with every deploy: a prerequisite cycle, a relation to a post that does
        not exist or a series without an area stops the build.
      </p>
      <div className="kg-table">
        <table>
          <thead><tr><th scope="col">Relation</th><th scope="col">Means</th><th scope="col">Comes from</th><th scope="col">Basis</th><th scope="col">Count</th></tr></thead>
          <tbody>
            {RELATION_TYPES.map((t) => {
              const r = graphModel.relations[t];
              return (
                <tr key={t}>
                  <th scope="row">{r.label}</th>
                  <td>{r.definition}</td>
                  <td>{r.source}</td>
                  <td>{r.asserted ? 'Stated' : 'Computed'}</td>
                  <td>{stats[t]}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <dl className="kg-facts">
        <div><dt>{stats.largestComponent} of {stats.posts}</dt><dd>posts joined by stated relations; {stats.isolated} stand alone</dd></div>
        <div><dt>{pct(stats.withPrereq)}%</dt><dd>of posts state a prerequisite; the rest may have some not yet recorded</dd></div>
        <div><dt>{stats.longestChain}</dt><dd>posts in the longest chain of prerequisites</dd></div>
        <div><dt>{stats.subjects}</dt><dd>subjects: topics, concepts and technologies, with synonyms merged</dd></div>
      </dl>
      <p>
        Node size is PageRank over prerequisites and citations, so it grows with how much the rest of the blog relies on
        a post. Bridges are the posts with the highest betweenness.
      </p>
      <div className="kg-files">
        <a href={`${FILES}/knowledge-graph.jsonld`} download><Download size={14} aria-hidden="true" />JSON-LD</a>
        <a href={`${FILES}/knowledge-graph.cypher`} download><Download size={14} aria-hidden="true" />Cypher for Neo4j</a>
      </div>
    </section>
  );
}

export default function BlogGraphPage() {
  const [params, setParams] = useSearchParams();
  const [types, setTypes] = useState(() => new Set(['requires', 'follows']));
  const panelRef = useRef(null);

  const selection = useMemo(() => readSelection(params), [params]);
  const highlight = useMemo(() => highlightOf(selection), [selection]);
  const selected = titleOf(selection);

  const go = useCallback((next, options) => {
    setParams(next, { preventScrollReset: true, ...options });
    panelRef.current?.scrollTo?.({ top: 0 });
  }, [setParams]);
  const selectPost = useCallback((i, options) => {
    if (i == null) go({}, options);
    else go({ post: GRAPH.nodes[i].slug }, options);
  }, [go]);

  const actions = useMemo(() => {
    // From the panel on a phone, the new content starts above the fold.
    const toPanel = (fn) => (...args) => {
      fn(...args);
      const top = panelRef.current?.getBoundingClientRect().top;
      if (top != null && top < 0) panelRef.current.scrollIntoView({ block: 'start' });
    };
    return {
      onSelect: toPanel((i) => selectPost(i)),
      onSubject: toPanel((label) => go({ subject: label })),
      onSeries: toPanel((id) => go({ series: id })),
      onArea: toPanel((k) => go({ area: GRAPH.areas[k].id })),
      onClose: () => go({}),
    };
  }, [go, selectPost]);

  const onPick = useCallback((r) => go({ [r.type]: r.id }), [go]);
  const toggle = (t) => setTypes((now) => {
    const next = new Set(now);
    if (!next.delete(t)) next.add(t);
    return next;
  });

  return (
    <div className="kg-page">
      <SEO
        title="Knowledge Graph · Juan Lara"
        description="Every post and how it relies on the others: prerequisites, series, citations and subjects, with the reading path to any post."
        canonical="https://juanlara18.github.io/portfolio/blog/graph/"
        breadcrumbs={[
          { name: 'Blog', url: 'https://juanlara18.github.io/portfolio/blog/' },
          { name: 'Knowledge Graph', url: 'https://juanlara18.github.io/portfolio/blog/graph/' },
        ]}
      />

      <Link to="/blog" className="kg-back"><ArrowLeft size={14} aria-hidden="true" />All posts</Link>
      <div className="kg-intro">
        <div>
          <p className="kg-eyebrow"><Network size={14} aria-hidden="true" />{GRAPH.stats.posts} posts, {GRAPH.stats.requires + GRAPH.stats.follows + GRAPH.stats.cites} stated relations</p>
          <h1 className="type-title">Knowledge graph<span className="text-brand-contrast">.</span></h1>
          <p className="kg-lead">What each post relies on, and what it opens up. Pick one to see what to read first.</p>
        </div>
        <GraphSearch graph={GRAPH} onPick={onPick} />
      </div>

      <div className="kg-stage">
        <div className="kg-left">
          <GraphMap
            graph={GRAPH}
            highlight={highlight}
            types={types}
            focus={selection.kind === 'post' ? selection.i : null}
            onSelect={selectPost}
            onArea={(k) => go({ area: GRAPH.areas[k].id })}
          />
          {selected && (
            <button type="button" className="kg-peek" onClick={() => panelRef.current?.scrollIntoView({ block: 'start' })}>
              <span>{selected}</span><ArrowDown size={16} aria-hidden="true" />
            </button>
          )}
          <div className="kg-legend">
            <div role="group" aria-label="Relations drawn on the map">
              {RELATION_TYPES.map((t) => (
                <button type="button" key={t} aria-pressed={types.has(t)} onClick={() => toggle(t)}>
                  <svg width="22" height="8" aria-hidden="true"><line x1="0" y1="4" x2="22" y2="4" className={`kg-edge kg-${t} is-key`} /></svg>
                  {graphModel.relations[t].label}
                </button>
              ))}
            </div>
            <p>
              <span className="kg-key kg-tone-primary" />Field Notes
              <span className="kg-key kg-tone-harmonic" />Research
              <span className="kg-key kg-tone-muted" />Curiosities
            </p>
          </div>
        </div>
        <aside className="kg-panel" ref={panelRef} aria-label={selected ? `Selected: ${selected}` : 'Overview'}>
          <GraphPanel graph={GRAPH} selection={selection} actions={actions} />
        </aside>
        <p className="sr-only" role="status">{selected && `Selected: ${selected}`}</p>
      </div>

      <Model />
    </div>
  );
}
