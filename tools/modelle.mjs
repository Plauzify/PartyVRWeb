// Baut die Modelle: node tools/modelle.mjs [Paket …]
// Jede Datei in tools/dinge ergibt ein Paket assets/<name>.pak. Sie exportiert default { modellname: () => Model }.
// Unveränderte Modelle kommen aus dem Zwischenspeicher, der Rest entsteht parallel auf mehreren Kernen.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
const root = path.resolve(import.meta.dirname, '..'), src = path.join(root, 'tools/dinge'), out = path.join(root, 'assets'), tmp = path.join(root, 'node_modules/.modelle');
const load = f => import(pathToFileURL(path.join(src, f))).then(m => m.default);

if (!isMainThread) {
  const mods = {};
  parentPort.on('message', async ({ f, id }) => {
    try {
      const t = Date.now(), make = (mods[f] ??= await load(f))[id], r = make().pack();
      parentPort.postMessage({ f, id, head: r.head, data: new Uint8Array(r.data), t: Date.now() - t });
    } catch (e) { parentPort.postMessage({ f, id, err: e.stack }); }
  });
} else {
  fs.mkdirSync(out, { recursive: true }); fs.mkdirSync(tmp, { recursive: true });
  const want = process.argv.slice(2), files = fs.readdirSync(src).filter(f => f.endsWith('.mjs') && (!want.length || want.includes(f.slice(0, -4))));
  const read = p => fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '', libDir = path.join(root, 'tools/modell'), lib = read(path.join(libDir, 'form.mjs')) + read(path.join(libDir, 'model.mjs'));
  const jobs = [], done = {}, order = {};
  for (const f of files) {
    const name = f.slice(0, -4), text = read(path.join(src, f)), mod = await load(f), help = lib + read(path.join(libDir, name + '.mjs'));
    // Schlüssel: Funktion des Modells plus alles in der Datei, was keine Modellfunktion ist.
    const rest = Object.values(mod).reduce((s, fn) => s.replace(fn.toString(), ''), text);
    order[name] = Object.keys(mod); done[name] = {};
    for (const [id, fn] of Object.entries(mod)) {
      const key = crypto.createHash('md5').update(help + rest.replace(/export default[\s\S]*$/, '') + fn).digest('hex'), cache = path.join(tmp, `${name}.${id}`);
      const old = fs.existsSync(cache + '.json') ? JSON.parse(read(cache + '.json')) : null;
      if (old?.key === key) done[name][id] = { head: old.head, data: fs.readFileSync(cache) }; else jobs.push({ f, id, name, key, cache });
    }
  }
  const n = Math.min(jobs.length, Math.max(1, Math.min(8, os.cpus().length - 4)));
  let failed = 0;
  if (n) await Promise.all(Array.from({ length: n }, () => new Promise(res => {
    const w = new Worker(fileURLToPath(import.meta.url)); let j = null;
    const next = () => { j = jobs.shift(); if (j) w.postMessage({ f: j.f, id: j.id }); else { w.terminate(); res(); } };
    w.on('message', r => {
      if (r.err) { console.error(`FEHLER in ${r.id}: ${r.err}`); failed++; }
      else { const data = Buffer.from(r.data); fs.writeFileSync(j.cache, data); fs.writeFileSync(j.cache + '.json', JSON.stringify({ key: j.key, head: r.head })); done[j.name][j.id] = { head: r.head, data }; console.log(`  ${r.id}: ${r.head.v} Punkte, ${r.head.i / 3} Dreiecke, ${(r.t / 1000).toFixed(1)} s`); }
      next();
    });
    w.on('error', e => { console.error('FEHLER', j?.id, e); failed++; res(); });
    next();
  })));
  for (const [name, ids] of Object.entries(order)) {
    const heads = {}, bufs = []; let at = 0, tris = 0;
    for (const id of ids) { const r = done[name][id]; if (!r) continue; heads[id] = { ...r.head, at }; at += r.data.length; bufs.push(r.data); tris += r.head.i / 3; }
    const h = Buffer.from(JSON.stringify(heads)), pad = Buffer.alloc((4 - (h.length % 4)) % 4, 32), l = Buffer.alloc(4);
    l.writeUInt32LE(h.length + pad.length);
    const z = zlib.gzipSync(Buffer.concat([l, h, pad, ...bufs]), { level: 9 });
    fs.writeFileSync(path.join(out, name + '.pak'), z);
    console.log(`${name}: ${Object.keys(heads).length} Modelle, ${tris} Dreiecke, ${(z.length / 1024).toFixed(0)} KB`);
  }
  await import('./keile.mjs'); process.exit(failed ? 1 : 0);
}
