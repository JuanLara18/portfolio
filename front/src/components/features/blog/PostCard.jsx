import { Link } from 'react-router-dom';
import { BLOG_CONFIG, getWebPPath, categoryToneClass } from '../../../utils/blogUtils';
import { variants as motionVariants } from '../../../utils';
import { motion } from 'framer-motion';

const fadeInUp = motionVariants.fadeInUp();

/**
 * Editorial Post Card (Brand v3)
 * Magazine-style entry: no card chrome, hairline only at the bottom.
 * Typography and whitespace structure the listing.
 * `lead` opens the index: full width, photo beside the text on wide screens.
 */
export const PostCard = ({ post, lead = false }) => {
  const categoryConfig = BLOG_CONFIG.categories[post.category];

  // Get the header image path with PUBLIC_URL
  const getImageUrl = (path) => {
    if (!path) return '';
    const base = process.env.PUBLIC_URL || '';
    if (path.startsWith('http')) return path;
    if (path.startsWith('/')) return `${base}${path}`;
    return `${base}/${path}`;
  };

  const headerImagePath = post.headerImage || `/blog/headers/default-${post.category}.jpg`;
  const fallbackPath = `/blog/headers/default.jpg`;

  const postUrl = `/blog/${post.category}/${post.slug}`;

  return (
    <motion.article
      variants={fadeInUp}
      className={`relative group pb-8 border-b border-gray-200/60 dark:border-white/[0.08] ${
        lead
          ? 'flex flex-col md:col-span-2 lg:col-span-3 lg:grid lg:grid-cols-3 lg:gap-x-10 lg:items-end lg:pb-12'
          : 'flex flex-col h-full'
      }`}
    >
      {/* Header Image — flush, no rounding, natural colour */}
      <div className={`relative overflow-hidden aspect-[16/9] mb-5 ${lead ? 'lg:col-span-2 lg:mb-0' : ''}`}>
        <picture>
          <source
            srcSet={getImageUrl(getWebPPath(headerImagePath))}
            type="image/webp"
          />
          <img
            src={getImageUrl(headerImagePath)}
            alt={post.title}
            loading={lead ? 'eager' : 'lazy'}
            onError={(e) => {
              e.target.src = getImageUrl(fallbackPath);
            }}
            className="w-full h-full object-cover"
          />
        </picture>
      </div>

      {/* `contents` keeps the plain card a single column of siblings */}
      <div className={lead ? 'flex flex-col' : 'contents'}>
      {/* Kicker — category */}
      <div className={`font-mono text-[10px] tracking-[0.18em] uppercase mb-3 ${categoryToneClass(post.category)}`}>
        {categoryConfig?.name || post.category}
      </div>

      {/* Title — serif; stretched link covers the whole card */}
      <h2 className={`type-section leading-tight text-gray-900 dark:text-brand-fg mb-3 group-hover:text-cyan-700 dark:group-hover:text-brand-accent transition-colors ${
        lead ? 'text-2xl md:text-4xl line-clamp-4' : 'text-2xl md:text-[1.7rem] line-clamp-2'
      }`}>
        <Link to={postUrl} className="after:absolute after:inset-0 after:content-['']">
          {post.title.split(':')[0]}
        </Link>
      </h2>

      {/* Meta — mono uppercase, dot-separated */}
      <div className="font-mono text-[10px] tracking-[0.12em] uppercase text-gray-500 dark:text-brand-fg-muted mb-4">
        <span>{post.readingTime} min read</span>
      </div>

      {/* Excerpt — clean 3-line clamp (no flex-1; tags use mt-auto to anchor) */}
      <p
        className="text-gray-600 dark:text-brand-fg-muted mb-4 leading-relaxed text-sm overflow-hidden"
        style={{
          display: '-webkit-box',
          WebkitLineClamp: lead ? 5 : 3,
          WebkitBoxOrient: 'vertical',
        }}
      >
        {post.excerpt}
      </p>

      {/* Tags — inline mono uppercase, middle-dot separated, no boxes */}
      {post.tags && post.tags.length > 0 && (
        <div className="relative z-10 font-mono text-[10px] tracking-[0.12em] uppercase text-gray-500 dark:text-brand-fg-muted mt-auto">
          {post.tags.slice(0, 3).map((tag, index) => (
            <span key={tag}>
              {index > 0 && <span className="mx-1.5 opacity-50">·</span>}
              <Link
                to={`/blog/tag/${encodeURIComponent(tag)}`}
                className="hover:text-cyan-700 dark:hover:text-brand-accent transition-colors"
              >
                {tag}
              </Link>
            </span>
          ))}
        </div>
      )}
      </div>
    </motion.article>
  );
};

export default PostCard;
