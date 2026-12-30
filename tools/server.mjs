// Kleiner Server zum Ausprobieren: node tools/server.mjs [Port]. Auf localhost erlaubt der Browser VR und Mikrofon.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { katalog } from './katalog.mjs';
const root = path.resolve(import.meta.dirname, '..'), port = +(process.argv[2] ?? 8123);
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
http.createServer((q, r) => {
  if (q.url.startsWith('/src/spiele/katalog.json')) { r.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(katalog())); return; } // immer aktuell, auch ohne tools/katalog.mjs
  let f = path.normalize(path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)));
  if (!f.startsWith(root)) { r.writeHead(403).end(); return; }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) { r.writeHead(404).end('fehlt'); return; }
  r.writeHead(200, { 'content-type': types[path.extname(f)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
  fs.createReadStream(f).pipe(r);
}).listen(port, () => console.log(`http://localhost:${port}`));
