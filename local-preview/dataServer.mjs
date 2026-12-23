// Sample data for the local preview. Answers the same Firestore REST calls the
// Pages Functions make, so they run unchanged. Only reachable from this computer.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), 'data.json');
const db = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : { posts: {}, images: {} };
if (!Object.keys(db.posts).length) {
  const { STARTER_POSTS } = await import('../src/blog/starterPosts.ts');
  STARTER_POSTS.forEach((p, i) => {
    const at = new Date(Date.now() - i * 3 * 864e5).toISOString();
    db.posts[p.slug] = { ...p, status: 'published', highlight: '', publishedAt: at, createdAt: at, updatedAt: at };
  });
}
const persist = () => fs.writeFileSync(FILE, JSON.stringify(db));
persist();

const asDocument = (o) => ({ fields: Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { stringValue: v }])) });
const ORIGIN = /^http:\/\/(localhost|127\.0\.0\.1):8788$/;

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const origin = req.headers.origin;
  if (origin && ORIGIN.test(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods', 'GET, PUT, DELETE');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  }
  const reply = (status, body) => res.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(body));
  if (req.method === 'OPTIONS') return res.writeHead(204).end();
  let raw = '';
  for await (const chunk of req) raw += chunk;
  const body = raw ? JSON.parse(raw) : {};

  if (url.pathname === '/local/posts') {
    if (req.method === 'PUT') {
      if (url.searchParams.get('new') === '1' && db.posts[body.slug]) return reply(409, {});
      db.posts[body.slug] = body;
      persist();
    } else if (req.method === 'DELETE') {
      delete db.posts[body.slug];
      persist();
    }
    return reply(200, Object.values(db.posts));
  }
  if (url.pathname === '/local/images' && req.method === 'PUT') {
    db.images[body.id] = body;
    persist();
    return reply(200, {});
  }
  if (url.pathname === '/documents:runQuery') {
    return reply(200, Object.values(db.posts).filter((p) => p.status === 'published').map(({ content, ...p }) => ({ document: asDocument(p) })));
  }
  const [, kind, id] = url.pathname.match(/^\/documents\/(newsPosts|newsImages)\/([a-z0-9-]+)$/) || [];
  const found = kind === 'newsPosts' ? db.posts[id] : kind ? db.images[id] : null;
  if (!found) return reply(404, {});
  // Like the real rules: a draft is not readable by visitors
  return kind === 'newsPosts' && found.status !== 'published' ? reply(403, {}) : reply(200, asDocument(found));
}).listen(4319, '127.0.0.1', () => console.log('Local data ready'));
