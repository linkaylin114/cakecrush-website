/** Local stand-in for src/services/blogStore.ts: same functions, sample data on this computer only. */
import type { StaffAccount } from '../src/types/admin';
import { BLOG_PATH, BlogPost, BlogPostSummary, sortNewestFirst, toSummary } from '../src/blog/model';
import { compressBlogImage } from '../src/blog/compressImage';

const API = 'http://127.0.0.1:4319/local';
export class SlugTakenError extends Error {}

const call = async (path: string, init?: RequestInit) => {
  const res = await fetch(API + path, init);
  if (res.status === 409) throw new SlugTakenError();
  if (!res.ok) throw new Error('local data server');
  return res.json();
};
const send = (method: string, body: unknown) => ({ method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const all = () => call('/posts') as Promise<BlogPost[]>;

export const fetchPublishedPosts = async (): Promise<BlogPostSummary[]> =>
  sortNewestFirst((await all()).filter((p) => p.status === 'published').map(toSummary));
export const fetchPublishedPost = async (slug: string) =>
  (await all()).find((p) => p.slug === slug && p.status === 'published') ?? null;

export function subscribeAllPosts(onRows: (rows: BlogPost[]) => void, onError: () => void) {
  let active = true;
  const load = () => all().then((rows) => active && onRows(rows), () => active && onError());
  void load();
  window.addEventListener('local-blog-change', load);
  return () => {
    active = false;
    window.removeEventListener('local-blog-change', load);
  };
}
const changed = () => window.dispatchEvent(new Event('local-blog-change'));

export async function saveBlogPost(_staff: StaffAccount, post: BlogPost, isNew: boolean) {
  await call(`/posts?new=${isNew ? 1 : 0}`, send('PUT', post));
  changed();
}
export async function setHighlight(_staff: StaffAccount, slot: '1' | '2' | '3', post: BlogPost | null, allPosts: BlogPost[]) {
  for (const p of allPosts) {
    if (p.highlight === slot && p.slug !== post?.slug) await call('/posts?new=0', send('PUT', { ...p, highlight: '' }));
  }
  if (post) await call('/posts?new=0', send('PUT', { ...post, highlight: slot }));
  changed();
}
export async function deleteBlogPost(_staff: StaffAccount, post: BlogPost) {
  await call('/posts', send('DELETE', { slug: post.slug }));
  changed();
}
export async function uploadBlogImage(_staff: StaffAccount, file: File) {
  const id = `local-${Date.now().toString(36)}`;
  await call('/images', send('PUT', { id, dataUrl: await compressBlogImage(file) }));
  return `${BLOG_PATH}/anh/${id}.jpg`;
}
