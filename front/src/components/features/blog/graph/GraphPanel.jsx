// The panel says in words what the map shows, so the page works without it.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, X } from 'lucide-react';
import { BLOG_CONFIG, categoryToneClass } from '../../../../utils/blogUtils';
import { formatMinutes, neighbourhood, readingOrder, readingPath, totalMinutes } from '../../../../utils/knowledgeGraph';

const PREVIEW = 6;
const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** A list of posts that opens the rest on demand. */
function PostList({ graph, posts, onSelect, numbered = false, mark, preview = PREVIEW }) {
  const [all, setAll] = useState(false);
  useEffect(() => setAll(false), [posts]);
  const shown = all ? posts : posts.slice(0, preview);
  const Tag = numbered ? 'ol' : 'ul';
  return (
    <>
      <Tag className={`kg-posts ${numbered ? 'is-numbered' : ''}`}>
        {shown.map((i, k) => (
          <li key={i}>
            <button type="button" onClick={() => onSelect(i)}>
              {numbered && <span className="kg-number" aria-hidden="true">{k + 1}</span>}
              <span className="kg-post-title">{graph.nodes[i].title}</span>
              <span className="kg-post-meta">{graph.nodes[i].minutes} min{mark?.has(i) ? ', direct' : ''}</span>
            </button>
          </li>
        ))}
      </Tag>
      {posts.length > preview && (
        <button type="button" className="kg-more" onClick={() => setAll((v) => !v)}>
          {all ? 'Show fewer' : `Show all ${posts.length}`}
        </button>
      )}
    </>
  );
}

function Group({ title, note, children }) {
  return (
    <section className="kg-group">
      <h3>{title}{note && <span>{note}</span>}</h3>
      {children}
    </section>
  );
}

function Head({ kicker, title, children, onClose, tone = '' }) {
  return (
    <header className="kg-head">
      <div className="kg-head-row">
        <p className={`kg-kicker ${tone}`}>{kicker}</p>
        <button type="button" onClick={onClose} className="kg-close" aria-label="Clear selection"><X size={16} /></button>
      </div>
      <h2>{title}</h2>
      {children}
    </header>
  );
}

function PostPanel({ graph, i, onSelect, onSubject, onSeries, onClose }) {
  const n = graph.nodes[i];
  const path = readingPath(graph, i);
  const near = neighbourhood(graph, i);
  const direct = new Set(graph.out.requires[i]);
  const subjects = graph.subjectsOf[i].map((s) => graph.subjects[s]).filter((s) => s.posts.length > 1)
    .sort((a, b) => a.posts.length - b.posts.length).slice(0, 10); // the most specific first
  return (
    <>
      <Head kicker={`${BLOG_CONFIG.categories[n.category]?.name || n.category}, ${graph.areas[n.area].label}`} tone={categoryToneClass(n.category)} title={n.title} onClose={onClose}>
        <p className="kg-excerpt">{n.excerpt}</p>
        <Link to={n.path} className="kg-read">Read the post <span>{n.minutes} min</span><ArrowRight size={15} aria-hidden="true" /></Link>
      </Head>

      {path.kind === 'requires' && (
        <Group title="Read first" note={`${count(path.posts.length, 'post')}, ${formatMinutes(path.minutes)}`}>
          <PostList graph={graph} posts={path.posts} onSelect={onSelect} numbered mark={direct} />
        </Group>
      )}
      {path.kind === 'series' && (
        <Group title="Earlier in the series" note={`${count(path.posts.length, 'post')}, ${formatMinutes(path.minutes)}`}>
          <PostList graph={graph} posts={path.posts} onSelect={onSelect} numbered />
        </Group>
      )}
      {path.kind === 'none' && <p className="kg-note">No prerequisites stated. You can start here.</p>}

      {near.series && (
        <Group title="Series" note={`part ${near.series.part} of ${near.series.total}`}>
          <button type="button" className="kg-series" onClick={() => onSeries(near.series.id)}>{near.series.title}</button>
          {near.series.next != null && <PostList graph={graph} posts={[near.series.next]} onSelect={onSelect} />}
        </Group>
      )}
      {near.preparesFor.length > 0 && (
        <Group title="Prepares you for" note={count(near.preparesFor.length, 'post')}>
          <PostList graph={graph} posts={near.preparesFor} onSelect={onSelect} preview={4} />
        </Group>
      )}
      {near.cites.length > 0 && (
        <Group title="Cites" note={count(near.cites.length, 'post')}>
          <PostList graph={graph} posts={near.cites} onSelect={onSelect} preview={4} />
        </Group>
      )}
      {near.citedBy.length > 0 && (
        <Group title="Cited by" note={count(near.citedBy.length, 'post')}>
          <PostList graph={graph} posts={near.citedBy} onSelect={onSelect} preview={4} />
        </Group>
      )}
      {near.related.length > 0 && (
        <Group title="Related" note="computed, not stated">
          <PostList graph={graph} posts={near.related} onSelect={onSelect} preview={3} />
        </Group>
      )}
      {subjects.length > 0 && (
        <Group title="Subjects">
          <div className="kg-chips">
            {subjects.map((s) => (
              <button type="button" key={s.i} onClick={() => onSubject(s.label)}>{s.label} <span>{s.posts.length}</span></button>
            ))}
          </div>
        </Group>
      )}
    </>
  );
}

const SUBJECT_KIND = { tag: 'Topic', concept: 'Concept', technology: 'Technology' };

function SetPanel({ graph, kicker, title, posts, note, onSelect, onClose, children }) {
  return (
    <>
      <Head kicker={kicker} title={title} onClose={onClose}>
        <p className="kg-excerpt">{count(posts.length, 'post')}, {formatMinutes(totalMinutes(graph, posts))} of reading. {note}</p>
        {children}
      </Head>
      <Group title="In reading order">
        <PostList graph={graph} posts={posts} onSelect={onSelect} numbered preview={12} />
      </Group>
    </>
  );
}

function Overview({ graph, onSelect, onArea }) {
  const top = (key, n) => [...graph.nodes].sort((a, b) => b[key] - a[key]).slice(0, n).map((x) => x.i);
  const [tops] = useState(() => ({ rank: top('rank', 6), bridge: top('bridge', 4) }));
  return (
    <>
      <Group title="Areas" note={`${graph.stats.posts} posts`}>
        <div className="kg-areas">
          {graph.areas.map((a, k) => (
            <button type="button" key={a.id} onClick={() => onArea(k)}><span>{a.label}</span><span>{a.posts}</span></button>
          ))}
        </div>
      </Group>
      <Group title="Foundations" note="most relied upon">
        <PostList graph={graph} posts={tops.rank} onSelect={onSelect} />
      </Group>
      <Group title="Bridges" note="join distant areas">
        <PostList graph={graph} posts={tops.bridge} onSelect={onSelect} />
      </Group>
    </>
  );
}

export default function GraphPanel({ graph, selection, actions }) {
  const { onSelect, onSubject, onSeries, onArea, onClose } = actions;
  if (selection.kind === 'post') {
    return <PostPanel graph={graph} i={selection.i} onSelect={onSelect} onSubject={onSubject} onSeries={onSeries} onClose={onClose} />;
  }
  if (selection.kind === 'subject') {
    const s = selection.subject;
    return (
      <SetPanel graph={graph} kicker={SUBJECT_KIND[s.kind]} title={s.label} posts={readingOrder(graph, s.posts)} note="Prerequisites come before the posts that need them." onSelect={onSelect} onClose={onClose} />
    );
  }
  if (selection.kind === 'series') {
    const s = selection.series;
    return (
      <SetPanel graph={graph} kicker="Series" title={s.title} posts={s.posts} note="In the order it was written to be read." onSelect={onSelect} onClose={onClose}>
        <Link to={`/blog/series#${s.id}`} className="kg-read">Open the series<ArrowRight size={15} aria-hidden="true" /></Link>
      </SetPanel>
    );
  }
  if (selection.kind === 'area') {
    const members = graph.nodes.filter((n) => n.area === selection.area).map((n) => n.i);
    return (
      <SetPanel graph={graph} kicker="Area" title={graph.areas[selection.area].label} posts={readingOrder(graph, members)} note="Prerequisites come before the posts that need them; the most relied upon go first." onSelect={onSelect} onClose={onClose} />
    );
  }
  return <Overview graph={graph} onSelect={onSelect} onArea={onArea} />;
}
