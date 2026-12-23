// node local-preview/start.mjs  →  http://localhost:8788/tin-tuc and /admin
import { spawn, spawnSync } from 'node:child_process';
const run = (cmd) => spawn(cmd, { stdio: 'inherit', shell: true });
if (spawnSync('npx vite build --config local-preview/vite.config.ts', { stdio: 'inherit', shell: true }).status) process.exit(1);
run('npx tsx local-preview/dataServer.mjs');
run('npx -y wrangler@4 pages dev local-preview/dist --port 8788 --ip 127.0.0.1 --binding FIRESTORE_REST=http://127.0.0.1:4319/documents');
