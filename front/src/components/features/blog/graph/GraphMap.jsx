// The map: areas as regions, posts as nodes, stated relations as lines.
//
// The layout comes from the build, so it is there on first paint and is the
// same on every visit. Everything is drawn in screen units (world position
// times scale), so text and strokes keep their size at any zoom. On a tall
// screen the two axes swap, which turns the landscape map into a portrait one.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Minus, Plus, Scan } from 'lucide-react';
import { nodeInDirection } from '../../../../utils/knowledgeGraph';
import BRAND_TOKENS from '../../../../data/brandTokens.json';

const MAX_ZOOM = 8;
const ARROWS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };

const radiusOf = (node, s) => (4 + 7 * Math.sqrt(node.rank)) * Math.min(1.5, Math.max(0.62, Math.sqrt(s)));

// Greedy labels: the most important node picks first, below, above, right or
// left of itself; a label that would cover another one is left out.
function placeLabels(candidates, taken, dots, frame, s) {
  const boxes = [...taken];
  const hits = (b) => dots.filter((d) => d.x > b.x - d.r && d.x < b.x + b.w + d.r && d.y > b.y - d.r && d.y < b.y + b.h + d.r).length;
  const free = (b) => boxes.every((o) => b.x + b.w < o.x || o.x + o.w < b.x || b.y + b.h < o.y || o.y + o.h < b.y);
  const placed = [];
  candidates.forEach(({ node, x, y, force }) => {
    const r = radiusOf(node, s);
    const w = node.label.length * 6.3 + 6;
    const h = 15;
    const spots = [
      { x: x - w / 2, y: y + r + 2, tx: x, ty: y + r + 13, anchor: 'middle' },
      { x: x - w / 2, y: y - r - h - 1, tx: x, ty: y - r - 5, anchor: 'middle' },
      { x: x + r + 3, y: y - h / 2, tx: x + r + 5, ty: y + 4, anchor: 'start' },
      { x: x - r - w - 3, y: y - h / 2, tx: x - r - 5, ty: y + 4, anchor: 'end' },
    ].map((b) => ({ ...b, w, h }));
    // A label never covers another; among the free spots, the one over fewest nodes.
    const inFrame = (b) => b.x > frame.x && b.x + b.w < frame.x + frame.w && b.y > frame.y && b.y + b.h < frame.y + frame.h;
    const open = spots.filter((b) => inFrame(b) && free(b)).map((b) => ({ ...b, cost: hits(b) })).sort((a, b) => a.cost - b.cost);
    const spot = open[0] || (force ? spots[0] : null);
    if (!force && spot && spot.cost > 1) return;
    if (!spot) return;
    boxes.push(spot);
    placed.push({ i: node.i, label: node.label, x: spot.tx, y: spot.ty, anchor: spot.anchor });
  });
  return placed;
}

export default function GraphMap({ graph, highlight, types, onSelect, onArea, focus }) {
  const boxRef = useRef(null);
  const svgRef = useRef(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [view, setView] = useState(null); // null: the whole map, whatever the size
  const [hover, setHover] = useState(null);
  const pointers = useRef(new Map());
  const gesture = useRef(null);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([e]) => {
      const { width, height } = e.contentRect;
      if (width > 0 && height > 0) setSize({ w: width, h: height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const portrait = size.h > 0 && size.w / size.h < 0.9;
  const points = useMemo(
    () => graph.nodes.map((n) => (portrait ? { x: n.y, y: n.x } : { x: n.x, y: n.y })),
    [graph, portrait],
  );
  const areas = useMemo(
    () => graph.areas.map((a) => (portrait ? { ...a, x: a.y, y: a.x } : a)),
    [graph, portrait],
  );

  const fit = useMemo(() => {
    const gw = portrait ? graph.height : graph.width;
    const gh = portrait ? graph.width : graph.height;
    const s = Math.min(size.w / gw, size.h / gh) || 0;
    return { s, x: (size.w - gw * s) / 2, y: (size.h - gh * s) / 2 };
  }, [graph, portrait, size]);
  const { s, x: tx, y: ty } = view || fit;
  const zoom = fit.s ? s / fit.s : 1;

  const zoomAt = useCallback((factor, cx, cy) => {
    setView((v) => {
      const now = v || fit;
      const next = Math.min(fit.s * MAX_ZOOM, Math.max(fit.s, now.s * factor));
      if (next <= fit.s * 1.001) return null;
      const ratio = next / now.s;
      return { s: next, x: cx - (cx - now.x) * ratio, y: cy - (cy - now.y) * ratio };
    });
  }, [fit]);

  const panBy = useCallback((dx, dy) => {
    setView((v) => {
      if (!v) return v;
      const gw = (portrait ? graph.height : graph.width) * v.s;
      const gh = (portrait ? graph.width : graph.height) * v.s;
      // The map may not leave the frame: at least a third of it stays in view.
      const clamp = (value, length, frame) => Math.min(frame * 0.6, Math.max(frame * 0.4 - length, value));
      return { s: v.s, x: clamp(v.x + dx, gw, size.w), y: clamp(v.y + dy, gh, size.h) };
    });
  }, [graph, portrait, size]);

  // Frame what is selected: the post with its path and what it prepares for, or
  // every member of a set. Clearing the selection returns to the whole map.
  const shown = useRef(null);
  const frame = useRef(0);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  useEffect(() => {
    if (!size.w || !fit.s) return;
    const core = [...highlight.nodes].filter(([, role]) => role !== 'near').map(([i]) => points[i]);
    let target = fit;
    if (core.length) {
      const xs = core.map((p) => p.x); const ys = core.map((p) => p.y);
      const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      const margin = Math.min(150, size.w * 0.2);
      const next = Math.max(fit.s, Math.min(fit.s * 2.4, (size.w - 2 * margin) / (x1 - x0 || 1), (size.h - 160) / (y1 - y0 || 1)));
      if (next > fit.s * 1.05) target = { s: next, x: size.w / 2 - ((x0 + x1) / 2) * next, y: size.h / 2 - ((y0 + y1) / 2) * next };
    }
    const settle = () => setView(target === fit ? null : target);
    const from = shown.current;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    cancelAnimationFrame(frame.current);
    if (!from || still) { settle(); return; }
    const t0 = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - t0) / 380);
      const e = 1 - (1 - t) ** 3;
      if (t === 1) { settle(); return; }
      setView({ s: from.s + (target.s - from.s) * e, x: from.x + (target.x - from.x) * e, y: from.y + (target.y - from.y) * e });
      frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  }, [highlight, fit, points, size]);
  useEffect(() => { if (s) shown.current = { s, x: tx, y: ty }; }, [s, tx, ty]);

  // Ctrl or Cmd + wheel (and trackpad pinch) zooms; a plain wheel scrolls the page.
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return undefined;
    const onWheel = (e) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      zoomAt(Math.exp(-e.deltaY * 0.004), e.clientX - rect.left, e.clientY - rect.top);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [zoomAt]);

  const nearest = useCallback((px, py, reach) => {
    let best = null;
    points.forEach((p, i) => {
      const d = Math.hypot(p.x * s + tx - px, p.y * s + ty - py) - radiusOf(graph.nodes[i], s);
      if (d < reach && (!best || d < best.d)) best = { i, d };
    });
    return best ? best.i : null;
  }, [points, s, tx, ty, graph]);

  const local = (e) => {
    const rect = svgRef.current.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };
  const onPointerDown = (e) => {
    cancelAnimationFrame(frame.current);
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    pointers.current.set(e.pointerId, local(e));
    svgRef.current.setPointerCapture?.(e.pointerId);
    gesture.current = { moved: pointers.current.size > 1, start: local(e) };
  };
  const onPointerMove = (e) => {
    const p = local(e);
    const before = pointers.current.get(e.pointerId);
    if (!before) {
      if (e.pointerType === 'mouse') setHover(nearest(p.x, p.y, 6));
      return;
    }
    if (pointers.current.size === 2) {
      const other = [...pointers.current].find(([id]) => id !== e.pointerId)[1];
      const was = Math.hypot(before.x - other.x, before.y - other.y);
      const is = Math.hypot(p.x - other.x, p.y - other.y);
      if (was > 0) zoomAt(is / was, (p.x + other.x) / 2, (p.y + other.y) / 2);
      panBy((p.x - before.x) / 2, (p.y - before.y) / 2);
      gesture.current.moved = true;
    } else {
      const { start } = gesture.current;
      if (Math.hypot(p.x - start.x, p.y - start.y) > 6) gesture.current.moved = true;
      if (gesture.current.moved) panBy(p.x - before.x, p.y - before.y);
    }
    pointers.current.set(e.pointerId, p);
  };
  const onPointerUp = (e) => {
    const was = pointers.current.delete(e.pointerId);
    if (!was || gesture.current?.moved || pointers.current.size > 0) return;
    const p = local(e);
    const i = nearest(p.x, p.y, e.pointerType === 'mouse' ? 6 : 18);
    if (i != null) { onSelect(i); return; }
    const area = areas.findIndex((a) => Math.hypot(a.x * s + tx - p.x, a.y * s + ty - p.y) < a.r * s
      || (Math.abs(a.x * s + tx - p.x) < a.label.length * 4.6 && Math.abs((a.y - a.r) * s + ty - 12 - p.y) < 14));
    if (area >= 0 && highlight.kind === 'none') onArea(area);
    else onSelect(null);
  };
  const onPointerCancel = (e) => pointers.current.delete(e.pointerId);

  const onKeyDown = (e) => {
    if (ARROWS[e.key]) {
      e.preventDefault();
      const from = focus ?? graph.nodes.reduce((b, n) => (n.rank > graph.nodes[b].rank ? n.i : b), 0);
      const to = focus == null ? from : nodeInDirection(points, from, ARROWS[e.key]);
      if (to != null) onSelect(to, { replace: focus != null });
    } else if (e.key === '+' || e.key === '=') zoomAt(1.4, size.w / 2, size.h / 2);
    else if (e.key === '-') zoomAt(1 / 1.4, size.w / 2, size.h / 2);
    else if (e.key === '0') setView(null);
    else if (e.key === 'Escape') onSelect(null);
  };

  const active = highlight.kind !== 'none';

  const regions = useMemo(() => areas.map((a) => (
    <circle key={a.id} cx={a.x * s} cy={a.y * s} r={a.r * s} className={`kg-region ${active && !highlight.areas.has(a.id) ? 'is-dim' : ''}`} />
  )), [areas, s, active, highlight]);

  const lines = useMemo(() => {
    const list = [];
    ['cites', 'related', 'follows', 'requires'].forEach((type) => {
      graph.edges[type].forEach(([from, to]) => {
        const role = highlight.edgeRole(type, from, to);
        if (!role && !types.has(type)) return;
        // Lines are drawn in reading order: from what comes first to what comes after.
        const a = points[to]; const b = points[from];
        const dx = b.x - a.x; const dy = b.y - a.y; const len = Math.hypot(dx, dy) || 1;
        const arrow = role && type !== 'related' && type !== 'cites';
        const end = Math.max(radiusOf(graph.nodes[from], s), highlight.steps.has(from) ? 8 : 0) + (arrow ? 3 : 0);
        list.push({
          key: `${type}-${from}-${to}`,
          cls: `kg-edge kg-${type} ${role ? `is-${role}` : active ? 'is-dim' : ''}`,
          arrow,
          order: role ? 1 : 0,
          x1: a.x * s,
          y1: a.y * s,
          x2: b.x * s - (dx / len) * end,
          y2: b.y * s - (dy / len) * end,
        });
      });
    });
    return list.sort((p, q) => p.order - q.order).map((l) => (
      <line key={l.key} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} className={l.cls} markerEnd={l.arrow ? 'url(#kg-arrow)' : undefined} />
    ));
  }, [graph, points, s, types, highlight, active]);

  const dots = useMemo(() => graph.nodes.map((n) => {
    const role = highlight.nodes.get(n.i);
    const tone = BRAND_TOKENS.categories[n.category] || 'primary';
    return (
      <circle
        key={n.slug}
        cx={points[n.i].x * s}
        cy={points[n.i].y * s}
        r={Math.max(radiusOf(n, s) * (role === 'focus' ? 1.25 : 1), highlight.steps.has(n.i) ? 8 : 0)}
        className={`kg-node kg-tone-${tone} ${role ? `is-${role}` : active ? 'is-dim' : ''}`}
      />
    );
  }), [graph, points, s, highlight, active]);

  // Small maps use short names. At rest a name never leaves the frame.
  const areaLabels = useMemo(() => areas.map((a) => {
    const text = fit.s < 0.6 ? a.short : a.label;
    const half = text.length * 4.1 + 4;
    const lx = view ? a.x * s : Math.min(size.w - tx - half, Math.max(half - tx, a.x * s));
    return { ...a, text, lx, ly: (a.y - a.r) * s - 7 };
  }), [areas, s, tx, fit, view, size]);

  const labels = useMemo(() => {
    const taken = areaLabels.map((a) => ({ x: a.lx - a.text.length * 4.1, y: a.ly - 12, w: a.text.length * 8.2, h: 17 }));
    const at = (n) => ({ node: n, x: points[n.i].x * s, y: points[n.i].y * s });
    const weight = { focus: 3, path: 2, next: 1.5, member: 1, near: 0.5 };
    let pool;
    if (active) {
      pool = graph.nodes.filter((n) => highlight.nodes.has(n.i))
        .map((n) => ({ ...at(n), force: highlight.nodes.get(n.i) === 'focus', p: weight[highlight.nodes.get(n.i)] + n.rank }));
    } else {
      const floor = 0.24 / (zoom * zoom);
      pool = graph.nodes.filter((n) => n.rank >= floor).map((n) => ({ ...at(n), p: n.rank }));
    }
    pool.sort((a, b) => b.p - a.p);
    const shownDots = graph.nodes.filter((n) => !active || highlight.nodes.has(n.i))
      .map((n) => ({ x: points[n.i].x * s, y: points[n.i].y * s, r: radiusOf(n, s) }));
    return placeLabels(pool, taken, shownDots, { x: 4 - tx, y: 4 - ty, w: size.w - 8, h: size.h - 8 }, s);
  }, [graph, points, s, tx, ty, size, zoom, highlight, active, areaLabels]);

  const hovered = hover != null && highlight.nodes.get(hover) !== 'focus' ? graph.nodes[hover] : null;

  return (
    <div className="kg-map" ref={boxRef}>
      <svg
        ref={svgRef}
        width={size.w || '100%'}
        height={size.h || '100%'}
        role="application"
        aria-label="Map of the blog. Arrow keys move between posts, plus and minus zoom, zero shows the whole map, Escape clears. The same information is in the panel next to the map."
        tabIndex={0}
        className={hover != null ? 'is-over' : ''}
        style={{ touchAction: view ? 'none' : 'pan-y' }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        onPointerLeave={() => setHover(null)}
        onKeyDown={onKeyDown}
      >
        <defs>
          <marker id="kg-arrow" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="7" markerHeight="7" markerUnits="userSpaceOnUse" orient="auto">
            <path d="M0 0.8 L7 4 L0 7.2 Z" className="kg-arrow" />
          </marker>
        </defs>
        {size.w > 0 && (
          <g transform={`translate(${tx} ${ty})`}>
            {regions}
            {lines}
            {dots}
            {areaLabels.map((a) => (
              <text key={a.id} x={a.lx} y={a.ly} className={`kg-area-label ${active && !highlight.areas.has(a.id) ? 'is-dim' : ''}`}>{a.text}</text>
            ))}
            {labels.filter((l) => l.i !== hover).map((l) => (
              <text key={l.i} x={l.x} y={l.y} textAnchor={l.anchor} className={`kg-label ${highlight.nodes.get(l.i) === 'focus' ? 'is-focus' : ''}`}>{l.label}</text>
            ))}
            {[...highlight.steps].map(([i, step]) => (
              <text key={i} x={points[i].x * s} y={points[i].y * s + 3} className="kg-step">{step}</text>
            ))}
            {hovered && (
              <g>
                <circle cx={points[hover].x * s} cy={points[hover].y * s} r={radiusOf(hovered, s) + 4} className="kg-ring" />
                <text x={points[hover].x * s} y={points[hover].y * s - radiusOf(hovered, s) - 9} className="kg-label is-hover">{hovered.label}</text>
              </g>
            )}
          </g>
        )}
      </svg>
      <div className="kg-zoom">
        <button type="button" onClick={() => zoomAt(1.5, size.w / 2, size.h / 2)} aria-label="Zoom in"><Plus size={16} /></button>
        <button type="button" onClick={() => zoomAt(1 / 1.5, size.w / 2, size.h / 2)} disabled={!view} aria-label="Zoom out"><Minus size={16} /></button>
        <button type="button" onClick={() => setView(null)} disabled={!view} aria-label="Show the whole map"><Scan size={16} /></button>
      </div>
    </div>
  );
}
