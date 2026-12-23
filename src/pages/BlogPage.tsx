import React, { useEffect, useState } from 'react';
import { LayoutGrid, List, Search } from 'lucide-react';
import { BLOG_CATEGORIES, BLOG_DESCRIPTION, BLOG_PATH, BLOG_TITLE, BlogPostSummary, foldText, pickHighlights } from '../blog/model';
import { initialBlogData } from '../blog/initialData';
import { usePageMeta } from '../blog/usePageMeta';
import { fetchPublishedPosts } from '../services/blogStore';
import { GridCard, LeadCard, PostRow, SideCard } from '../components/BlogCard';

export function BlogPage() {
  usePageMeta(BLOG_TITLE, BLOG_DESCRIPTION, BLOG_PATH);
  const [posts, setPosts] = useState<BlogPostSummary[] | null>(initialBlogData.posts ?? null);
  const [failed, setFailed] = useState(false);
  const [category, setCategory] = useState('');
  const [query, setQuery] = useState('');
  const [view, setView] = useState<'list' | 'grid'>('list');

  useEffect(() => {
    if (posts) return;
    let active = true;
    fetchPublishedPosts().then(
      (rows) => active && setPosts(rows),
      () => active && setFailed(true)
    );
    return () => {
      active = false;
    };
  }, [posts]);

  const all = posts || [];
  const words = foldText(query).split('-').filter(Boolean);
  const filtering = !!category || words.length > 0;
  const matches = all.filter((p) => {
    const text = foldText(`${p.title} ${p.excerpt} ${p.category} ${p.focusKeyword}`);
    return (!category || p.category === category) && words.every((w) => text.includes(w));
  });
  const featured = filtering ? [] : pickHighlights(all);
  const rows = filtering ? matches : all;

  return (
    <div className="overflow-x-clip -mb-20 bg-brand-cream">
      <section className="bg-brand-cream-soft">
        <div className="bg-editorial-grid px-4 sm:px-6 lg:px-8 pt-10 sm:pt-14 pb-12 sm:pb-16 text-center">
          <div className="max-w-7xl mx-auto flex items-center gap-4 sm:gap-6 text-sm sm:text-base font-semibold text-[#b92850]">
            <span className="flex-1 h-px bg-brand-blue/15" />
            Cake Crush Journal
            <span className="flex-1 h-px bg-brand-blue/15" />
          </div>
          <h1 className="mt-4 font-display text-[2.6rem] sm:text-6xl lg:text-7xl font-extrabold leading-[1.08] tracking-[-0.04em] text-brand-blue">
            Tin tức & cẩm nang{' '}
            <span className="relative block w-fit mx-auto italic text-brand-pink">
              chọn bánh ngọt
              <svg aria-hidden="true" viewBox="0 0 400 12" preserveAspectRatio="none" className="absolute left-0 -bottom-2 w-full h-2.5">
                <path d="M3 9C110 2 280 1 397 7" fill="none" stroke="#D6F000" strokeWidth="5" strokeLinecap="round" />
              </svg>
            </span>
          </h1>
          <p className="mt-7 max-w-xl mx-auto text-base sm:text-lg leading-relaxed text-balance">
            Mẹo chọn bánh, giữ bánh tươi ngon và ý tưởng cho những dịp đáng nhớ.
          </p>
        </div>
      </section>

      <div className="bg-white border-y border-brand-blue/12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row lg:items-center justify-between lg:gap-8">
          <div className="flex gap-6 sm:gap-8 overflow-x-auto no-scrollbar" role="group" aria-label="Lọc theo chủ đề">
            {['', ...BLOG_CATEGORIES].map((c) => (
              <button
                key={c || 'all'}
                type="button"
                aria-pressed={category === c}
                onClick={() => setCategory(c)}
                className={`shrink-0 py-4 border-b-[3px] text-[15px] font-semibold transition-colors ${
                  category === c
                    ? 'border-brand-pink text-brand-blue'
                    : 'border-transparent text-text-muted hover:text-brand-blue'
                }`}
              >
                {c || 'Tất cả'}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2.5 py-3 lg:w-72 border-t lg:border-t-0 lg:border-l border-brand-blue/12 lg:pl-6">
            <Search className="w-[18px] h-[18px] shrink-0 text-[#b92850]" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm kiếm bài viết..."
              aria-label="Tìm bài viết"
              className="w-full bg-transparent py-1 text-base lg:text-[15px] placeholder:text-text-muted rounded-md outline-offset-4"
            />
          </label>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 pb-24">
        {!posts && (
          <p className="py-16 text-center text-text-muted" role="status">
            {failed ? 'Chưa tải được bài viết. Bạn tải lại trang giúp tiệm nhé.' : 'Đang tải bài viết…'}
          </p>
        )}
        {posts && posts.length === 0 && (
          <p className="py-16 text-center text-text-muted">Tiệm đang viết những bài đầu tiên. Bạn ghé lại sau nhé.</p>
        )}

        {featured.length > 0 && (
          <section className="mb-16 sm:mb-20">
            <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
              <SectionTitle eyebrow="Tiêu điểm tuần này">Đọc nhiều tại Cake Crush</SectionTitle>
              <p className="text-sm font-medium text-text-muted">Cập nhật bởi đội ngũ thợ bánh Đà Nẵng</p>
            </div>
            <div className={`mt-6 grid gap-5 ${featured.length > 1 ? 'lg:grid-cols-12' : 'max-w-3xl'}`}>
              <div className="lg:col-span-7">
                <LeadCard post={featured[0]} />
              </div>
              {featured.length > 1 && (
                <div className="lg:col-span-5 flex flex-col gap-5">
                  <SideCard post={featured[1]} tone="blue" />
                  {featured[2] && <SideCard post={featured[2]} tone="pink" />}
                </div>
              )}
            </div>
          </section>
        )}

        {(rows.length > 0 || (filtering && posts)) && (
          <section>
            <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
              <SectionTitle eyebrow="Mục lục bài viết">
                {words.length ? 'Kết quả tìm kiếm' : category || 'Tất cả tin tức & cẩm nang'}
              </SectionTitle>
              <div className="flex items-center gap-4">
                <p className="text-sm text-text-muted" role="status">
                  {rows.length} bài viết
                </p>
                <div className="flex rounded-full border border-brand-blue/15 bg-white p-1" role="group" aria-label="Kiểu hiển thị">
                  {(
                    [
                      ['list', 'Danh sách', List],
                      ['grid', 'Lưới ảnh', LayoutGrid],
                    ] as const
                  ).map(([key, label, Icon]) => (
                    <button
                      key={key}
                      type="button"
                      aria-pressed={view === key}
                      onClick={() => setView(key)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-sm font-semibold transition-colors ${
                        view === key ? 'bg-brand-blue text-white' : 'text-text-muted hover:text-brand-blue'
                      }`}
                    >
                      <Icon className="w-4 h-4" /> {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {rows.length === 0 ? (
              <div className="mt-6 py-16 border-y-2 border-brand-blue text-center">
                <p>
                  {words.length
                    ? 'Chưa có bài nào khớp. Bạn thử từ ngắn hơn, như “size bánh” hay “cupcake”.'
                    : 'Chủ đề này sắp có bài mới. Bạn xem các bài khác trước nhé.'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setCategory('');
                  }}
                  className="mt-5 px-6 py-3 rounded-full bg-brand-blue text-white font-bold hover:bg-[#b92850] transition-colors"
                >
                  Xem tất cả bài viết
                </button>
              </div>
            ) : view === 'list' ? (
              <div className="mt-6 border-b-2 border-brand-blue">
                {rows.map((post) => (
                  <PostRow key={post.slug} post={post} headingLevel="h3" />
                ))}
              </div>
            ) : (
              <div className="mt-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {rows.map((post) => (
                  <GridCard key={post.slug} post={post} />
                ))}
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}

function SectionTitle({ eyebrow, children }: { eyebrow: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#b92850]">{eyebrow}</p>
      <h2 className="mt-1 font-display text-3xl sm:text-4xl font-extrabold tracking-[-0.035em] text-brand-blue">{children}</h2>
    </div>
  );
}
