import React, { useMemo } from 'react';
import { BlogPost, formatPostDate, keepNames, readingMinutes } from '../blog/model';
import { renderMarkdown } from '../blog/markdown';

/** Article heading, cover and body. Also used by the admin editor as its preview. */
export function BlogArticle({
  post,
  onNavigate,
  back,
}: {
  post: BlogPost;
  onNavigate?: (to: string) => void;
  back?: React.ReactNode;
}) {
  const { html, headings } = useMemo(() => renderMarkdown(post.content), [post.content]);
  const hasContents = headings.length >= 3;

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const href = (e.target as HTMLElement).closest('a')?.getAttribute('href');
    if (!href || !/^[/#]/.test(href) || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (href.startsWith('#')) {
      document.getElementById(href.slice(1))?.scrollIntoView({ behavior: 'smooth' });
    } else {
      onNavigate?.(href);
    }
  };

  return (
    <article>
      <header className="bg-editorial-grid">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-7 sm:pt-10 pb-10 sm:pb-12">
          {back}
          <h1 className="mt-7 max-w-5xl font-display text-[2.4rem] sm:text-6xl lg:text-7xl font-extrabold tracking-[-0.045em] leading-[1.05] text-brand-blue text-balance">
            {keepNames(post.title) || 'Tiêu đề bài viết'}
          </h1>
          <div className="mt-6 grid lg:grid-cols-[1fr_auto] gap-6 items-end text-text-body">
            <p className="max-w-2xl text-lg sm:text-xl leading-relaxed">{post.excerpt}</p>
            <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm sm:text-base text-text-muted">
              <li className="font-semibold text-[#b92850]">{post.category}</li>
              <li>
                <time dateTime={post.publishedAt || undefined}>
                  {formatPostDate(post.publishedAt || new Date().toISOString())}
                </time>
              </li>
              <li>{readingMinutes(post.content)} phút đọc</li>
            </ul>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {post.coverImage && (
          <img
            src={post.coverImage}
            alt={post.coverAlt || post.title}
            referrerPolicy="no-referrer"
            fetchPriority="high"
            className="w-full aspect-[4/3] sm:aspect-[2/1] object-cover rounded-[1.75rem]"
          />
        )}

        <div
          className={`mt-12 sm:mt-16 grid gap-10 lg:gap-16 ${
            hasContents ? 'lg:grid-cols-[17rem_minmax(0,44rem)]' : 'max-w-[44rem] mx-auto'
          } justify-center`}
          onClick={handleClick}
        >
          {hasContents && (
            <nav aria-label="Trong bài này" className="lg:sticky lg:top-28 self-start">
              <p className="font-display text-xl font-extrabold text-brand-blue">Trong bài này</p>
              <ol className="mt-3 border-t-2 border-brand-blue">
                {headings.map((h) => (
                  <li key={h.id} className="border-b border-brand-blue/15">
                    <a href={`#${h.id}`} className="block py-2.5 leading-snug text-brand-blue hover:text-[#b92850]">
                      {h.text}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          )}
          <div className="min-w-0">
            {/* Safe: renderMarkdown escapes everything it is given */}
            <div className="blog-prose" dangerouslySetInnerHTML={{ __html: html }} />
            {post.author && <p className="mt-10 text-text-muted">Bài viết của {post.author}</p>}
          </div>
        </div>
      </div>
    </article>
  );
}
