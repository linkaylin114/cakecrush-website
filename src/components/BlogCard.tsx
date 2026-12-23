import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { BlogPostSummary, formatPostDate, keepNames, postPath } from '../blog/model';
import { useApp } from '../context/AppContext';
import { SafeImage } from './SafeImage';

/** A real link (for search engines and "open in new tab") that navigates without a reload. */
export function BlogLink({
  to,
  className,
  children,
}: {
  to: string;
  className?: string;
  children: React.ReactNode;
}) {
  const { navigate } = useApp();
  return (
    <a
      href={to}
      className={className}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        navigate(to);
      }}
    >
      {children}
    </a>
  );
}

/** The newest post, shown large. */
export function LeadCard({ post }: { post: BlogPostSummary }) {
  return (
    <BlogLink
      to={postPath(post.slug)}
      className="group h-full flex flex-col overflow-hidden rounded-[1.75rem] border-2 border-brand-blue bg-white"
    >
      <img
        src={post.coverImage}
        alt={post.coverAlt || post.title}
        referrerPolicy="no-referrer"
        fetchPriority="high"
        className="w-full aspect-[4/3] sm:aspect-[16/10] object-cover"
      />
      <div className="flex-1 flex flex-col p-6 sm:p-8">
        <PostMeta post={post} />
        <h3 className="mt-2.5 font-display text-2xl sm:text-[2.1rem] font-extrabold leading-[1.14] tracking-[-0.03em] text-brand-blue text-balance group-hover:text-[#b92850] transition-colors">
          {keepNames(post.title)}
        </h3>
        <div className="mt-3 flex-1 flex items-end justify-between gap-6">
          <p className="self-start leading-relaxed">{post.excerpt}</p>
          <ArrowBadge className="bg-brand-lime text-brand-blue" />
        </div>
      </div>
    </BlogLink>
  );
}

/** Smaller companion to the lead card. */
export function SideCard({ post, tone }: { post: BlogPostSummary; tone: 'blue' | 'pink' }) {
  const blue = tone === 'blue';
  return (
    <BlogLink
      to={postPath(post.slug)}
      className={`group flex-1 flex flex-col justify-between gap-5 rounded-[1.75rem] p-5 sm:p-6 ${
        blue ? 'bg-brand-blue text-white' : 'bg-brand-pink-soft text-text-body'
      }`}
    >
      <div className="grid grid-cols-[6.5rem_1fr] sm:grid-cols-[10rem_1fr] lg:grid-cols-[9.5rem_1fr] gap-4 sm:gap-5">
        <SafeImage
          src={post.coverImage}
          alt={post.coverAlt || post.title}
          aspectClassName="aspect-square"
          containerClassName="rounded-2xl self-start"
        />
        <div>
          <p className={`text-sm font-semibold ${blue ? 'text-brand-lime' : 'text-[#b92850]'}`}>{post.category}</p>
          <h3
            className={`mt-1.5 font-display text-xl sm:text-2xl font-extrabold leading-[1.18] tracking-[-0.025em] text-balance ${
              blue ? 'text-white' : 'text-brand-blue'
            }`}
          >
            {keepNames(post.title)}
          </h3>
        </div>
      </div>
      <p className="leading-relaxed line-clamp-3">{post.excerpt}</p>
      <div className={`flex items-center justify-between pt-4 border-t text-sm ${blue ? 'border-white/20' : 'border-brand-blue/15'}`}>
        <time dateTime={post.publishedAt}>{formatPostDate(post.publishedAt)}</time>
        <span className={`inline-flex items-center gap-1.5 font-bold ${blue ? 'text-brand-lime' : 'text-brand-blue'}`}>
          Đọc bài <ArrowUpRight className="w-4 h-4" />
        </span>
      </div>
    </BlogLink>
  );
}

/** Photo grid version of the archive. */
export function GridCard({ post }: { post: BlogPostSummary }) {
  return (
    <BlogLink
      to={postPath(post.slug)}
      className="group flex flex-col overflow-hidden rounded-[1.75rem] border border-brand-blue/15 bg-white"
    >
      <SafeImage src={post.coverImage} alt={post.coverAlt || post.title} aspectClassName="aspect-[4/3]" />
      <div className="flex-1 flex flex-col p-6">
        <PostMeta post={post} />
        <h3 className="mt-2 font-display text-xl sm:text-[1.4rem] font-extrabold leading-[1.2] tracking-[-0.025em] text-brand-blue text-balance group-hover:text-[#b92850] transition-colors">
          {keepNames(post.title)}
        </h3>
        <p className="mt-2.5 leading-relaxed line-clamp-3">{post.excerpt}</p>
      </div>
    </BlogLink>
  );
}

function PostMeta({ post }: { post: BlogPostSummary }) {
  return (
    <p className="flex flex-wrap items-center justify-between gap-x-4 text-sm">
      <span className="font-semibold text-[#b92850]">{post.category}</span>
      <time dateTime={post.publishedAt} className="text-text-muted">
        {formatPostDate(post.publishedAt)}
      </time>
    </p>
  );
}

/** One line of the archive: date, photo, title. */
export function PostRow({ post, headingLevel = 'h2' }: { post: BlogPostSummary; headingLevel?: 'h2' | 'h3' }) {
  const Heading = headingLevel;
  const [day, month, year] = formatPostDate(post.publishedAt).split('/');
  return (
    <BlogLink
      to={postPath(post.slug)}
      className="group grid grid-cols-[7rem_1fr] sm:grid-cols-[5.5rem_12rem_1fr_auto] lg:grid-cols-[8rem_17rem_1fr_auto] gap-x-4 sm:gap-x-7 lg:gap-x-10 items-center py-6 sm:py-7 border-t-2 border-brand-blue"
    >
      <time dateTime={post.publishedAt} className="hidden sm:block self-start text-brand-blue">
        <span className="block font-display text-5xl lg:text-7xl font-extrabold leading-none tracking-[-0.05em]">{day}</span>
        <span className="block mt-1.5 text-sm">
          Tháng {Number(month)}, {year}
        </span>
      </time>
      <div className="self-start rounded-2xl overflow-hidden">
        <SafeImage src={post.coverImage} alt={post.coverAlt || post.title} aspectClassName="aspect-square sm:aspect-[4/3]" />
      </div>
      <div>
        <p className="text-sm font-semibold text-[#b92850]">{post.category}</p>
        <Heading className="mt-1.5 font-display text-xl sm:text-2xl lg:text-[2rem] font-extrabold leading-[1.14] tracking-[-0.03em] text-brand-blue text-balance group-hover:text-[#b92850] transition-colors">
          {keepNames(post.title)}
        </Heading>
        <p className="hidden lg:block mt-3 max-w-xl leading-relaxed line-clamp-2">{post.excerpt}</p>
        <time dateTime={post.publishedAt} className="sm:hidden block mt-2 text-sm text-text-muted">
          {formatPostDate(post.publishedAt)}
        </time>
      </div>
      <ArrowBadge className="hidden sm:flex bg-brand-pink-soft text-brand-blue group-hover:bg-brand-blue group-hover:text-white" />
    </BlogLink>
  );
}

export function ArrowBadge({ className = '' }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`${/\bhidden\b/.test(className) ? '' : 'flex'} shrink-0 w-11 h-11 items-center justify-center rounded-full transition-[color,background-color,transform] group-hover:rotate-45 ${className}`}
    >
      <ArrowUpRight className="w-5 h-5" />
    </span>
  );
}
