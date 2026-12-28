#!/usr/bin/env node
/**
 * inject-blog-meta.js — generate per-route static HTML shards (every post plus
 * the non-post pages: about, projects, blog index, series, books, graph,
 * categories) with correct
 * Open Graph / Twitter meta tags so social crawlers (Twitter, LinkedIn,
 * Discord, Slack, Facebook) see post-specific titles, descriptions and images
 * when a link is shared.
 *
 * Why: the React app is client-rendered. Crawlers that don't execute JS fetch
 * the server HTML once — without this step every blog URL returns the generic
 * root index.html, so every shared link shows the same generic preview.
 *
 * It also writes the page's text, canonical link and structured data into the
 * HTML, so search engines and assistants that do not run JavaScript can read it.
 * Both come from the same sources the app uses (src/data/identity.js, brand.js).
 *
 * How: clone build/index.html into build/blog/<category>/<slug>/index.html,
 * replacing the head meta tags with values from blogData.json. React hydrates
 * normally for real users, so the client-side Helmet flow is unchanged.
 *
 * Runs as a `postbuild` step so it sees the final CRA bundle paths.
 */

const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const matter = require('gray-matter');

const BUILD_DIR = process.env.BUILD_PATH || path.join(__dirname, '..', 'build');
const SOURCE_HTML = path.join(BUILD_DIR, 'index.html');
const POSTS_DIR = path.join(__dirname, '..', 'public', 'blog', 'posts');
const BLOG_DATA = path.join(__dirname, '..', 'src', 'data', 'blogData.json');

try {
  const envPath = path.join(__dirname, '..', '.env.local');
  if (fs.existsSync(envPath)) {
    require('dotenv').config({ path: envPath });
  }
} catch (_) {
  // dotenv optional
}

const SITE_URL = (process.env.SITE_URL || 'https://juanlara18.github.io/portfolio').replace(/\/$/, '');
const DEFAULT_IMAGE = `${SITE_URL}/og-default.png`;

function escapeHtmlAttr(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function truncate(s, max = 200) {
  if (!s) return '';
  const clean = String(s).replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  return clean.slice(0, max - 1).replace(/\s+\S*$/, '') + '…';
}

// Replace a single <meta ... content="..."> tag by key (name or property).
function replaceMeta(html, attr, key, newContent) {
  const safeContent = escapeHtmlAttr(newContent);
  const pattern = new RegExp(
    `<meta\\s+${attr}="${key}"\\s+content="[^"]*"\\s*/?>`,
    'i'
  );
  const replacement = `<meta ${attr}="${key}" content="${safeContent}">`;
  if (pattern.test(html)) {
    return html.replace(pattern, replacement);
  }
  // Also try with attributes reversed (content first). Unusual but safe.
  const reversed = new RegExp(
    `<meta\\s+content="[^"]*"\\s+${attr}="${key}"\\s*/?>`,
    'i'
  );
  if (reversed.test(html)) {
    return html.replace(reversed, replacement);
  }
  return html;
}

function replaceTitle(html, title) {
  return html.replace(/<title>[^<]*<\/title>/i, `<title>${escapeHtmlAttr(title)}</title>`);
}

// Social preview image for a post: its header (the JPEG, not the WebP twin —
// LinkedIn and some other crawlers do not render WebP previews).
function resolveImage(post) {
  const candidate = post.headerImage;
  if (!candidate) return DEFAULT_IMAGE;
  if (/^https?:\/\//.test(candidate)) return candidate;
  const rel = candidate.startsWith('/') ? candidate : `/${candidate}`;
  return `${SITE_URL}${rel}`;
}

// Same category names the app shows (src/utils/blogUtils.js BLOG_CONFIG).
const CATEGORY_NAMES = {
  curiosities: 'Mathematical Curiosities',
  research: 'Research Notes',
  'field-notes': 'Field Notes',
};

// Routes that are not posts but should still answer 200 with their own meta.
// Titles and descriptions mirror each page's <SEO> so the pre-JS and post-JS
// heads agree.
function staticPages(categories, id) {
  return [
    {
      path: 'about',
      title: id.ABOUT_TITLE,
      description: id.ABOUT_DESCRIPTION,
    },
    {
      path: 'projects',
      title: 'Projects · Juan Lara',
      description: id.PROJECTS_DESCRIPTION,
    },
    {
      path: 'blog',
      title: 'Blog · Juan Lara',
      description: 'Technical articles about AI, machine learning, NLP, and computer science. Deep dives into research papers, curiosities, and practical ML engineering.',
    },
    {
      path: 'blog/series',
      title: 'Reading Series · Juan Lara',
      description: 'Curated, multi-part reading series from the blog — ordered arcs on RAG, agents, graph engineering, knowledge systems, ML fundamentals, data engineering, and more.',
    },
    {
      path: 'blog/books',
      title: 'Books & Papers · Juan Lara',
      description: 'Every book and academic paper cited across the blog, ranked by how many posts reference it — the recurring canonical sources behind the writing.',
    },
    {
      path: 'blog/graph',
      title: 'Knowledge Graph · Juan Lara',
      description: 'Every post and how it relies on the others: prerequisites, series, citations and subjects, with the reading path to any post.',
    },
    ...categories.map((category) => {
      const name = CATEGORY_NAMES[category] || category;
      return {
        path: `blog/category/${category}`,
        title: `${name} · Juan Lara`,
        description: `Browse ${name} posts by Juan Lara. Engineering notes on production AI, RAG systems, agentic architectures, and LLM ops.`,
      };
    }),
  ];
}

// Rewrite the head of index.html for one page. `url` is the canonical URL
// (trailing slash: GitHub Pages serves <path>/index.html there with a 200).
function injectMeta(sourceHtml, { title, description, url, image = DEFAULT_IMAGE, type = 'website' }) {
  let html = sourceHtml;
  html = replaceTitle(html, title);
  html = replaceMeta(html, 'name', 'title', title);
  html = replaceMeta(html, 'name', 'description', description);
  html = replaceMeta(html, 'property', 'og:type', type);
  html = replaceMeta(html, 'property', 'og:url', url);
  html = replaceMeta(html, 'property', 'og:title', title);
  html = replaceMeta(html, 'property', 'og:description', description);
  html = replaceMeta(html, 'property', 'og:image', image);
  html = replaceMeta(html, 'property', 'twitter:url', url);
  html = replaceMeta(html, 'property', 'twitter:title', title);
  html = replaceMeta(html, 'property', 'twitter:description', description);
  html = replaceMeta(html, 'property', 'twitter:image', image);
  return html;
}

// Canonical link and JSON-LD. `data-rh` hands them to react-helmet-async, which
// swaps them for its own on load instead of leaving two copies.
function injectHead(html, url, schema) {
  const json = JSON.stringify(schema).replace(/</g, '\\u003c');
  const tags =
    `<link data-rh="true" rel="canonical" href="${escapeHtmlAttr(url)}">` +
    `<script data-rh="true" type="application/ld+json">${json}</script>`;
  return html.replace('</head>', () => `${tags}</head>`);
}

function injectBody(html, content) {
  if (!html.includes('<div id="root"></div>')) throw new Error('inject-blog-meta: empty #root not found in index.html');
  return html.replace('<div id="root"></div>', () => `<div id="root"><div id="static-page">${content}</div></div>`);
}

const NAV = [['', 'Home'], ['about', 'About'], ['projects', 'Projects'], ['blog', 'Blog']];
const navHtml = () =>
  `<nav>${NAV.map(([p, label]) => `<a href="${SITE_URL}/${p ? `${p}/` : ''}">${label}</a>`).join(' · ')}</nav>`;
const paragraphs = (text) => text.split('\n\n').map((p) => `<p>${escapeHtmlAttr(p)}</p>`).join('');
const postUrl = (post) => `${SITE_URL}/blog/${encodeURIComponent(post.category)}/${encodeURIComponent(post.slug)}/`;
const postList = (posts) =>
  `<ul>${posts.map((p) => `<li><a href="${postUrl(p)}">${escapeHtmlAttr(p.title)}</a></li>`).join('')}</ul>`;

// A post's markdown as plain HTML: no images (they would download twice), no
// diagrams, and no raw HTML that could close the container early.
function markdownRenderer(marked, posts) {
  const bySlug = new Map(posts.map((p) => [p.slug, p]));
  const renderer = new marked.Renderer();
  renderer.html = () => '';
  renderer.image = (href, title, text) => escapeHtmlAttr(text || '');
  const code = renderer.code.bind(renderer);
  renderer.code = (source, lang, escaped) => (/^mermaid/i.test(lang || '') ? '' : code(source, lang, escaped));
  renderer.link = (href, title, text) => {
    const [target, hash] = String(href || '').split('#');
    const internal = target.match(/^\/blog\/([^/]+)\/?$/);
    const post = internal && bySlug.get(internal[1]);
    let url = href;
    if (post) url = postUrl(post) + (hash ? `#${hash}` : '');
    else if (target.startsWith('/')) url = SITE_URL + href;
    return `<a href="${escapeHtmlAttr(url)}">${text}</a>`;
  };
  return (markdown) => marked.parse(markdown, { renderer, headerIds: false, mangle: false });
}

function injectForPost(sourceHtml, post, id, toHtml) {
  const title = `${post.title} · Juan Lara`;
  const description = truncate(post.excerpt || post.description || '', 200) || title;
  const url = postUrl(post);
  const image = resolveImage(post);
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    headline: post.title,
    description,
    url,
    image: [image],
    author: id.PERSON_SCHEMA,
    publisher: id.PERSON_SCHEMA,
    inLanguage: 'en',
    datePublished: id.pastDate(post.date),
    dateModified: id.pastDate(post.updatedDate) || id.pastDate(post.date),
  };
  const file = path.join(POSTS_DIR, post.category, `${post.slug}.md`);
  const body = fs.existsSync(file) ? toHtml(matter(fs.readFileSync(file, 'utf8')).content) : '';
  const content =
    `${navHtml()}<article><h1>${escapeHtmlAttr(post.title)}</h1>` +
    `<p>By <a href="${SITE_URL}/about/">Juan Lara</a></p><p>${escapeHtmlAttr(post.excerpt || '')}</p>${body}</article>`;
  const html = injectMeta(sourceHtml, { title, description, url, image, type: 'article' });
  return injectBody(injectHead(html, url, schema), content);
}

function writeShard(outRelDir, html) {
  const outDir = path.join(BUILD_DIR, outRelDir);
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8');
}

// Text of a page that is not a post, from the same constants the app renders.
function pageContent(page, posts, id, brand) {
  const head = navHtml();
  const links = `<p>${id.SAME_AS.map((u) => `<a href="${u}">${u}</a>`).join(' · ')}</p>`;
  if (page.path === '') {
    return `${head}<h1>Juan Lara</h1><p>${escapeHtmlAttr(brand.STRAP_LINE)}</p>${paragraphs(brand.BIO_100)}${links}`;
  }
  if (page.path === 'about') return `${head}<h1>Juan Lara</h1>${paragraphs(brand.BIO_200)}${links}`;
  const list =
    page.path === 'blog' ? postList(posts)
    : page.path.startsWith('blog/category/') ? postList(posts.filter((p) => page.path.endsWith(`/${p.category}`)))
    : '';
  return `${head}<h1>${escapeHtmlAttr(page.title.replace(/ · Juan Lara$/, ''))}</h1>${paragraphs(page.description)}${list}`;
}

async function main() {
  if (!fs.existsSync(SOURCE_HTML)) {
    console.warn(`inject-blog-meta: ${SOURCE_HTML} not found — skipping`);
    return;
  }
  if (!fs.existsSync(BLOG_DATA)) {
    console.warn(`inject-blog-meta: ${BLOG_DATA} not found — skipping`);
    return;
  }

  const sourceHtml = fs.readFileSync(SOURCE_HTML, 'utf8');
  const data = JSON.parse(fs.readFileSync(BLOG_DATA, 'utf8'));
  const posts = Array.isArray(data.posts) ? data.posts : [];
  const load = (name) => import(pathToFileURL(path.join(__dirname, '..', 'src', 'data', name)).href);
  const [id, brand, { marked }] = await Promise.all([load('identity.js'), load('brand.js'), import('marked')]);
  if (id.SITE_URL !== SITE_URL) console.warn(`inject-blog-meta: SITE_URL (${SITE_URL}) differs from identity.js (${id.SITE_URL})`);
  const toHtml = markdownRenderer(marked, posts);

  let count = 0;
  for (const post of posts) {
    if (!post || !post.slug || !post.category) continue;
    const html = injectForPost(sourceHtml, post, id, toHtml);
    writeShard(path.join('blog', post.category, post.slug), html);
    count += 1;
  }

  // Non-post routes. Without a shard GitHub Pages answers these with 404.html
  // (status 404), which the SPA redirect hides from readers but not from
  // search engines.
  const categories = [...new Set(posts.map((p) => p.category).filter(Boolean))];
  const pages = staticPages(categories, id);
  const home = { path: '', title: brand.SEO_DEFAULT_TITLE, description: id.HOME_DESCRIPTION };
  for (const page of [...pages, home]) {
    const url = page.path ? `${SITE_URL}/${page.path}/` : `${SITE_URL}/`;
    const html = injectHead(injectMeta(sourceHtml, { ...page, url }), url, id.pageSchema(page));
    writeShard(page.path, injectBody(html, pageContent(page, posts, id, brand)));
  }

  console.log(`[OK] meta injected: ${count} post shard(s) + ${pages.length} page shard(s) -> build/`);
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}

module.exports = { main };
