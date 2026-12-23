import { PagesContext, readDocument } from '../../../src/blog/server';

/** Serves a blog photo as a normal image file, so search and chat apps can show it. */
export const onRequestGet = async (ctx: PagesContext) => {
  const id = String(ctx.params.id).replace(/\.jpg$/, '');
  if (!/^[a-z0-9-]{1,80}$/.test(id)) return new Response('Not found', { status: 404 });
  const image = await readDocument<{ dataUrl?: string }>(ctx.env, `blogImages/${id}`).catch(() => undefined);
  if (image === undefined) return new Response('Unavailable', { status: 503 });
  const base64 = image?.dataUrl?.match(/^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/)?.[1];
  if (!base64) return new Response('Not found', { status: 404 });
  return new Response(Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)), {
    headers: {
      'Content-Type': 'image/jpeg',
      // Photos are never edited in place: a new upload gets a new id
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
    },
  });
};
