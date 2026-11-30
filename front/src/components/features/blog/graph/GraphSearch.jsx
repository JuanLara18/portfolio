// Search over posts, subjects (topics, concepts, technologies), series and areas.
import { useId, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { searchGraph } from '../../../../utils/knowledgeGraph';

const KIND = { post: 'Post', subject: 'Subject', series: 'Series', area: 'Area' };

export default function GraphSearch({ graph, onPick }) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef(null);
  const listId = useId();
  const results = useMemo(() => searchGraph(graph, query), [graph, query]);
  const shown = open && query.trim().length > 0;

  const pick = (r) => {
    setQuery('');
    setOpen(false);
    inputRef.current?.blur();
    onPick(r);
  };
  const onKeyDown = (e) => {
    if (e.key === 'Escape') { setQuery(''); setOpen(false); return; }
    if (!shown || results.length === 0) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setCursor((c) => (c + 1) % results.length); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setCursor((c) => (c - 1 + results.length) % results.length); }
    if (e.key === 'Enter') { e.preventDefault(); pick(results[Math.min(cursor, results.length - 1)]); }
  };

  return (
    <div className="kg-search">
      <Search size={15} aria-hidden="true" />
      <input
        ref={inputRef}
        type="text"
        role="combobox"
        aria-label="Search posts, concepts, technologies and series"
        aria-expanded={shown}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={shown && results.length ? `${listId}-${Math.min(cursor, results.length - 1)}` : undefined}
        autoComplete="off"
        placeholder="Search a post, concept or technology"
        value={query}
        onChange={(e) => { setQuery(e.target.value); setCursor(0); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={onKeyDown}
      />
      {query && (
        <button type="button" onClick={() => { setQuery(''); inputRef.current?.focus(); }} aria-label="Clear search"><X size={15} /></button>
      )}
      {shown && (
        <ul id={listId} role="listbox" aria-label="Results" className="kg-results">
          {results.length === 0 && <li className="kg-empty">Nothing matches “{query.trim()}”.</li>}
          {results.map((r, k) => (
            // The keyboard picks from the input (aria-activedescendant).
            <li
              key={`${r.type}-${r.id}`}
              id={`${listId}-${k}`}
              role="option"
              aria-selected={k === cursor}
              className={k === cursor ? 'is-cursor' : ''}
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => setCursor(k)}
              onClick={() => pick(r)}
            >
              <span className="kg-result-label">{r.label}</span>
              <span className="kg-result-kind">{KIND[r.type]}, {r.detail}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
