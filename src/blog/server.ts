/**
 * Server side of the blog, used by the Cloudflare Pages Functions in /functions.
 * It writes the article text and its search/social tags into index.html, so
 * Google, Facebook and Zalo see the full page without running JavaScript.
 */
import firebaseConfig from '../../firebase-applet-config.json';
import { absoluteUrl, BLOG_DESCRIPTION, BLOG_PATH, BLOG_TITLE, BlogPost, BlogPostSummary, formatPostDate, listJsonLd, pageDescription, pageTitle, pickRelated, postJsonLd, postPath, sortNewestFirst, toSummary } from './model';
import { escapeHtml, renderMarkdown } from './markdown';

export interface Env {
  ASSETS: { fetch: (input: URL | string) => Promise<Response> };
  /** Only set by the local preview, to read from sample data. */
  FIRESTORE_REST?: string;
}

export interface PagesContext {
  request: Request;
  env: Env;
  params: Record<string, string | string[]>;
}

interface RewriterElement {
  setAttribute(name: string, value: string): void;
  setInnerContent(content: string, options?: { html: boolean }): void;
  append(content: string, options?: { html: boolean }): void;
  after(content: string, options?: { html: boolean }): void;
}
declare const HTMLRewriter: new () => {
  on(selector: string, handlers: { element(el: RewriterElement): void }): InstanceType<typeof HTMLRewriter>;
  transform(response: Response): Response;
};

// ---- Firestore REST (read only, as an anonymous visitor, so firestore.rules apply)

type FirestoreValue = { [type: string]: unknown };

function decode(value: FirestoreValue): unknown {
  if ('stringValue' in value) return value.stringValue;
  if ('integerValue' in value) return Number(value.integerValue);
  if ('doubleValue' in value) return value.doubleValue;
  if ('booleanValue' in value) return value.booleanValue;
  return null;
}

const decodeFields = <T>(fields: Record<string, FirestoreValue> = {}) =>
  Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, decode(v)])) as T;

const documentsUrl = (env: Env) =>
  env.FIRESTORE_REST ||
  `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/${firebaseConfig.firestoreDatabaseId}/documents`;

/** null when the document is missing or not public. Throws when Firestore is unreachable. */
export async function readDocument<T>(env: Env, path: string): Promise<T | null> {
  const res = await fetch(`${documentsUrl(env)}/${path}`);
  if (res.status === 404 || res.status === 403) return null;
  if (!res.ok) throw new Error(`Firestore ${res.status}`);
  return decodeFields<T>(((await res.json()) as { fields?: Record<string, FirestoreValue> }).fields);
}

const SUMMARY_FIELDS = ['slug', 'title', 'excerpt', 'category', 'coverImage', 'coverAlt', 'focusKeyword', 'seoTitle', 'seoDescription', 'author', 'status', 'highlight', 'publishedAt', 'createdAt', 'updatedAt'];

export async function listPublished(env: Env): Promise<BlogPostSummary[]> {
  const res = await fetch(`${documentsUrl(env)}:runQuery`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      structuredQuery: {
        select: { fields: SUMMARY_FIELDS.map((fieldPath) => ({ fieldPath })) },
        from: [{ collectionId: 'blogPosts' }],
        where: { fieldFilter: { field: { fieldPath: 'status' }, op: 'EQUAL', value: { stringValue: 'published' } } },
      },
    }),
  });
  if (!res.ok) throw new Error(`Firestore ${res.status}`);
  const rows = (await res.json()) as Array<{ document?: { fields: Record<string, FirestoreValue> } }>;
  return sortNewestFirst(rows.filter((r) => r.document).map((r) => decodeFields<BlogPostSummary>(r.document!.fields)));
}

// ---- HTML

/** Data the page component starts from, so it does not have to load it again. */
const dataScript = (data: unknown) =>
  `<script type="application/json" id="blog-data">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;

const jsonLd = (data: object) =>
  `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;

interface PageHead {
  title: string;
  description: string;
  path: string;
  image?: string;
  type: 'website' | 'article';
  extra?: string;
  noindex?: boolean;
}

async function renderPage(ctx: PagesContext, head: PageHead, body: string, data: unknown, status: number): Promise<Response> {
  const shell = await ctx.env.ASSETS.fetch(new URL('/', ctx.request.url));
  const url = absoluteUrl(head.path);
  const image = head.image ? escapeHtml(absoluteUrl(head.image)) : '';
  const tags = [
    head.noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${escapeHtml(url)}">`,
    `<meta property="og:url" content="${escapeHtml(url)}">`,
    '<meta property="og:site_name" content="Cake Crush">',
    '<meta property="og:locale" content="vi_VN">',
    image && `<meta property="og:image" content="${image}"><meta name="twitter:image" content="${image}">`,
    head.extra,
  ];
  const attr = (name: string, value: string) => ({ element: (el: RewriterElement) => el.setAttribute(name, value) });

  const page = new HTMLRewriter()
    .on('title', { element: (el) => el.setInnerContent(head.title) })
    .on('meta[name="description"]', attr('content', head.description))
    .on('meta[property="og:title"]', attr('content', head.title))
    .on('meta[property="og:description"]', attr('content', head.description))
    .on('meta[property="og:type"]', attr('content', head.type))
    .on('head', { element: (el) => el.append(tags.filter(Boolean).join('\n'), { html: true }) })
    .on('#root', {
      element: (el) => {
        el.setInnerContent(body, { html: true });
        el.after(dataScript(data), { html: true });
      },
    })
    .transform(shell);

  return new Response(page.body, {
    status,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=0, must-revalidate' },
  });
}

const wrap = (inner: string) => `<main class="max-w-3xl mx-auto px-4 sm:px-6 py-12">${inner}</main>`;
const NAV = `<nav><a href="/">Cake Crush</a> · <a href="${BLOG_PATH}">Tin tức</a> · <a href="/banh">Đặt bánh trước</a></nav>`;

const postLinks = (posts: BlogPostSummary[]) =>
  `<ul>${posts
    .map((p) => `<li><a href="${postPath(p.slug)}">${escapeHtml(p.title)}</a><p>${escapeHtml(p.excerpt)}</p></li>`)
    .join('')}</ul>`;

export async function renderList(ctx: PagesContext): Promise<Response> {
  let posts: BlogPostSummary[] | null = null;
  try {
    posts = await listPublished(ctx.env);
  } catch (error) {
    console.error(error);
  }
  return renderPage(
    ctx,
    { title: BLOG_TITLE, description: BLOG_DESCRIPTION, path: BLOG_PATH, image: posts?.[0]?.coverImage, type: 'website', extra: posts ? jsonLd(listJsonLd(posts)) : '' },
    wrap(`${NAV}<h1>Tin tức &amp; cẩm nang chọn bánh ngọt</h1>${postLinks(posts || [])}`),
    { posts },
    posts ? 200 : 503
  );
}

export async function renderPost(ctx: PagesContext, slug: string): Promise<Response> {
  let post: BlogPost | null = null;
  let related: BlogPostSummary[] = [];
  let failed = false;
  try {
    // One bad read of the "more posts" list must not take the article down
    const [found, all] = await Promise.all([
      readDocument<BlogPost>(ctx.env, `blogPosts/${slug}`),
      listPublished(ctx.env).catch(() => []),
    ]);
    post = found?.status === 'published' ? found : null;
    related = pickRelated(all, slug, post?.category);
  } catch (error) {
    console.error(error);
    failed = true;
  }

  if (!post) {
    return renderPage(
      ctx,
      { title: 'Không tìm thấy bài viết | Cake Crush', description: BLOG_DESCRIPTION, path: postPath(slug), type: 'website', noindex: !failed },
      wrap(`${NAV}<h1>Không tìm thấy bài viết</h1>${postLinks(related)}`),
      // After an outage the browser tries again by itself
      failed ? {} : { slug, post: null, related },
      failed ? 503 : 404
    );
  }

  const description = pageDescription(post);
  const extra = [
    `<meta property="article:published_time" content="${escapeHtml(post.publishedAt)}">`,
    `<meta property="article:modified_time" content="${escapeHtml(post.updatedAt)}">`,
    `<meta property="og:image:alt" content="${escapeHtml(post.coverAlt || post.title)}">`,
    jsonLd(postJsonLd(post)),
  ].join('\n');
  const cover = post.coverImage
    ? `<img src="${escapeHtml(post.coverImage)}" alt="${escapeHtml(post.coverAlt)}" class="w-full rounded-3xl my-6">`
    : '';
  const body = wrap(
    `${NAV}<article><h1 class="font-display text-3xl sm:text-5xl font-extrabold text-brand-blue mt-6">${escapeHtml(post.title)}</h1>` +
      `<p><time datetime="${escapeHtml(post.publishedAt)}">${formatPostDate(post.publishedAt)}</time> · ${escapeHtml(post.author)}</p>` +
      `<p>${escapeHtml(post.excerpt)}</p>${cover}<div class="blog-prose">${renderMarkdown(post.content).html}</div></article>` +
      (related.length ? `<h2>Đọc thêm</h2>${postLinks(related)}` : '')
  );
  return renderPage(
    ctx,
    { title: pageTitle(post), description, path: postPath(slug), image: post.coverImage, type: 'article', extra },
    body,
    { slug, post, related: related.map((p) => toSummary(p as BlogPost)) },
    200
  );
}
