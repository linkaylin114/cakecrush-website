import { absoluteUrl, BLOG_PATH, postPath } from '../src/blog/model';
import { escapeHtml } from '../src/blog/markdown';
import { listPublished, PagesContext } from '../src/blog/server';

const PAGES = ['/', '/banh', '/banh-san', '/bo-suu-tap', '/chinh-sach-dat-banh', '/lien-he'];

export const onRequestGet = async (ctx: PagesContext) => {
  let posts;
  try {
    posts = await listPublished(ctx.env);
  } catch {
    // Search engines keep the previous sitemap and come back later
    return new Response('Unavailable', { status: 503 });
  }
  const entry = (path: string, lastmod?: string) =>
    `<url><loc>${escapeHtml(absoluteUrl(path))}</loc>${lastmod ? `<lastmod>${escapeHtml(lastmod)}</lastmod>` : ''}</url>`;
  const xml = [
    ...PAGES.map((p) => entry(p)),
    entry(BLOG_PATH, posts.map((p) => p.updatedAt).sort().at(-1)),
    ...posts.map((p) => entry(postPath(p.slug), p.updatedAt)),
  ].join('\n');
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${xml}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=300' } }
  );
};
