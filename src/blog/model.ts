/**
 * Blog ("Tin tức") model shared by the web app and the Cloudflare Pages
 * Functions in /functions, so it must stay free of React and Firebase.
 */
import { PUBLIC_SITE_URL } from '../config/site';

export type BlogStatus = 'draft' | 'published';

export interface BlogPost {
  /** Also the Firestore document id, so a post keeps its address for good. */
  slug: string;
  title: string;
  excerpt: string;
  /** Markdown, see ./markdown.ts */
  content: string;
  category: string;
  /** Site path (/assets/..., /tin-tuc/anh/...) or https URL. */
  coverImage: string;
  coverAlt: string;
  focusKeyword: string;
  seoTitle: string;
  seoDescription: string;
  author: string;
  status: BlogStatus;
  /** Place in the highlight block of the news page: '1' large, '2' and '3' beside it, '' none. */
  highlight: '' | '1' | '2' | '3';
  /** Set the first time the post is published. Staff can move it back for older posts. */
  publishedAt: string;
  createdAt: string;
  updatedAt: string;
}

export type BlogPostSummary = Omit<BlogPost, 'content'>;

export const BLOG_PATH = '/tin-tuc';
export const BLOG_TITLE = 'Tin tức & cẩm nang bánh ngọt | Cake Crush Đà Nẵng';
export const BLOG_DESCRIPTION =
  'Mẹo chọn bánh sinh nhật, gợi ý kích thước, hương vị và những câu chuyện mới từ tiệm bánh Cake Crush Đà Nẵng.';
export const BLOG_CATEGORIES = ['Tin tức', 'Cẩm nang chọn bánh', 'Tiệc & Sự kiện', 'Xu hướng & Mùa lễ', 'Chuyện nhà bếp'];

export const HIGHLIGHT_SLOTS = ['1', '2', '3'] as const;

export const SEO_TITLE_MAX = 60;
export const SEO_DESCRIPTION_MIN = 110;
export const SEO_DESCRIPTION_MAX = 160;

export const isValidSlug = (slug: string) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) && slug.length <= 100;
export const postPath = (slug: string) => `${BLOG_PATH}/${slug}`;
export const absoluteUrl = (path: string) => new URL(path || '/', PUBLIC_SITE_URL).href;

export function toSummary({ content: _content, ...summary }: BlogPost): BlogPostSummary {
  return summary;
}

export function sortNewestFirst<T extends { publishedAt: string }>(posts: T[]): T[] {
  return [...posts].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

/** The three highlighted posts: the ones staff picked, with the newest filling empty places. */
export function pickHighlights<T extends { slug: string; highlight?: string }>(newestFirst: T[]): T[] {
  const picked = HIGHLIGHT_SLOTS.map((slot) => newestFirst.find((p) => p.highlight === slot));
  const spare = newestFirst.filter((p) => !picked.includes(p));
  return picked.map((p) => p ?? spare.shift()).filter((p): p is T => !!p);
}

/** Three posts to read next, same topic first. */
export function pickRelated<T extends { slug: string; category: string }>(newestFirst: T[], slug: string, category?: string): T[] {
  const others = newestFirst.filter((p) => p.slug !== slug);
  return [...others.filter((p) => p.category === category), ...others.filter((p) => p.category !== category)].slice(0, 3);
}

export function formatPostDate(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? ''
    : d.toLocaleDateString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        timeZone: 'Asia/Ho_Chi_Minh',
      });
}

/** Lower case without accents, so "banh kem" finds "Bánh kem". */
export const foldText = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, '-');

/** Stops a heading from breaking inside the two names used most. */
export const keepNames = (s: string) => s.replace(/Đà Nẵng/g, 'Đà\u00a0Nẵng').replace(/Cake Crush/g, 'Cake\u00a0Crush');

export function countWords(markdown: string): number {
  return (markdown.replace(/\]\([^)]*\)/g, ' ').match(/[\p{L}\p{N}]+/gu) || []).length;
}

export const readingMinutes = (markdown: string) => Math.max(1, Math.round(countWords(markdown) / 220));

export function pageTitle(post: Pick<BlogPost, 'seoTitle' | 'title'>): string {
  const base = post.seoTitle || post.title;
  return /cake crush/i.test(base) ? base : `${base} | Cake Crush`;
}

export const pageDescription = (post: Pick<BlogPost, 'seoDescription' | 'excerpt'>) =>
  post.seoDescription || post.excerpt;

/** Structured data for the news page: the blog and its posts. */
export function listJsonLd(posts: BlogPostSummary[]): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: BLOG_TITLE,
    description: BLOG_DESCRIPTION,
    url: absoluteUrl(BLOG_PATH),
    inLanguage: 'vi',
    publisher: { '@type': 'Organization', name: 'Cake Crush', url: absoluteUrl('/') },
    blogPost: posts.map((p) => ({
      '@type': 'BlogPosting',
      headline: p.title,
      url: absoluteUrl(postPath(p.slug)),
      image: p.coverImage ? absoluteUrl(p.coverImage) : undefined,
      datePublished: p.publishedAt,
      dateModified: p.updatedAt,
    })),
  };
}

/** Structured data search engines read to show author, date and photo. */
export function postJsonLd(post: BlogPost): object {
  const url = absoluteUrl(postPath(post.slug));
  const logo = absoluteUrl('/assets/stickers/sticker-scallop-logo.png');
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BlogPosting',
        headline: post.title,
        description: pageDescription(post),
        image: post.coverImage ? [absoluteUrl(post.coverImage)] : undefined,
        datePublished: post.publishedAt,
        dateModified: post.updatedAt,
        inLanguage: 'vi',
        articleSection: post.category,
        keywords: post.focusKeyword || undefined,
        mainEntityOfPage: url,
        author: { '@type': 'Organization', name: post.author || 'Cake Crush', url: absoluteUrl('/') },
        publisher: {
          '@type': 'Organization',
          name: 'Cake Crush',
          logo: { '@type': 'ImageObject', url: logo },
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Trang chủ', item: absoluteUrl('/') },
          { '@type': 'ListItem', position: 2, name: 'Tin tức', item: absoluteUrl(BLOG_PATH) },
          { '@type': 'ListItem', position: 3, name: post.title, item: url },
        ],
      },
    ],
  };
}
