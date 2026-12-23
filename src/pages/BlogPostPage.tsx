import React, { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { BLOG_DESCRIPTION, BLOG_PATH, BlogPost, BlogPostSummary, pageDescription, pageTitle, pickRelated, postPath } from '../blog/model';
import { initialBlogData } from '../blog/initialData';
import { usePageMeta } from '../blog/usePageMeta';
import { fetchPublishedPost, fetchPublishedPosts } from '../services/blogStore';
import { useApp } from '../context/AppContext';
import { BlogArticle } from '../components/BlogArticle';
import { BlogLink, PostRow } from '../components/BlogCard';
import { Icing } from '../components/BlogShapes';

export function BlogPostPage({ slug }: { slug: string }) {
  const { navigate } = useApp();
  const preloaded = initialBlogData.slug === slug ? initialBlogData : null;
  // undefined = loading, null = no such post
  const [post, setPost] = useState<BlogPost | null | undefined>(preloaded?.post);
  const [related, setRelated] = useState<BlogPostSummary[]>(preloaded?.related ?? []);
  const [failed, setFailed] = useState(false);

  usePageMeta(
    post ? pageTitle(post) : 'Tin tức | Cake Crush',
    post ? pageDescription(post) : BLOG_DESCRIPTION,
    postPath(slug)
  );

  useEffect(() => {
    if (preloaded) return;
    let active = true;
    const loadPost = fetchPublishedPost(slug);
    loadPost.then(
      (row) => active && setPost(row),
      () => active && setFailed(true)
    );
    Promise.all([fetchPublishedPosts(), loadPost]).then(
      ([rows, row]) => active && setRelated(pickRelated(rows, slug, row?.category)),
      () => {}
    );
    return () => {
      active = false;
    };
  }, [slug, preloaded]);

  if (!post) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-24 text-center">
        {post === undefined ? (
          <p className="text-text-muted" role="status">
            {failed ? 'Chưa tải được bài viết. Bạn tải lại trang giúp tiệm nhé.' : 'Đang tải bài viết…'}
          </p>
        ) : (
          <>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-brand-blue">Không tìm thấy bài viết</h1>
            <p className="mt-4 text-text-muted">Bài này có thể đã được gỡ. Bạn xem các bài khác của tiệm nhé.</p>
            <BlogLink
              to={BLOG_PATH}
              className="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-brand-blue text-white text-sm font-bold"
            >
              <ArrowLeft className="w-4 h-4" /> Xem tất cả bài viết
            </BlogLink>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="-mb-20 bg-brand-cream-soft overflow-x-clip">
      <BlogArticle
        post={post}
        onNavigate={navigate}
        back={
          <BlogLink
            to={BLOG_PATH}
            className="inline-flex items-center gap-2 font-bold text-brand-blue hover:text-[#b92850]"
          >
            <ArrowLeft className="w-4 h-4" /> Tất cả bài viết
          </BlogLink>
        }
      />

      <aside className="relative mt-20 bg-brand-blue text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-10 sm:pt-20 flex flex-col sm:flex-row sm:items-end justify-between gap-8">
          <p className="font-display text-4xl sm:text-6xl font-extrabold leading-[1.04] tracking-[-0.04em] text-white">
            Đã có chiếc bánh nào
            <br className="hidden sm:block" /> lọt vào mắt bạn chưa?
          </p>
          <BlogLink
            to="/banh"
            className="shrink-0 self-start sm:self-auto px-7 py-4 rounded-full bg-brand-lime text-brand-blue font-bold hover:bg-white transition-colors"
          >
            Xem các mẫu bánh
          </BlogLink>
        </div>
        <Icing className="text-brand-blue h-20 sm:h-28" />
      </aside>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-32 sm:pt-44 pb-24">
        {related.length > 0 && (
          <>
            <h2 className="font-display text-4xl sm:text-6xl font-extrabold tracking-[-0.04em] text-brand-blue">Đọc thêm</h2>
            <div className="mt-8 border-b-2 border-brand-blue">
              {related.map((p) => (
                <PostRow key={p.slug} post={p} headingLevel="h3" />
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
