// Sucht in allen Paketen Dreiecke, die einen Tuschestrich mit einer Fläche verbinden: Der Umriss reißt sie als schwarzen Keil in die Bildecke.
// node tools/keile.mjs            nur zählen
// node tools/keile.mjs --heil     gleich reparieren: Der Strichpunkt im gemischten Dreieck wird durch den nächsten Flächenpunkt ersetzt (macht fern.mjs von selbst)
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'; import { gunzipSync, gzipSync } from 'node:zlib';
const heil = process.argv.includes('--heil') || /(fern|modelle)\.mjs$/.test(process.argv[1]); let n = 0, M = 0; const L = [], fein = {}; for (const f of readdirSync('assets').filter(f => f.endsWith('.pak')).sort((a, b) => (a === 'fern.pak') - (b === 'fern.pak'))) {
  const b = gunzipSync(readFileSync('assets/' + f)), k = b.readUInt32LE(0), H = JSON.parse(b.subarray(4, 4 + k)); let neu = false; for (const [id, m] of Object.entries(H)) {
    M++; const pad = x => x + (4 - x % 4) % 4; let o = 4 + k + m.at, C, P, sp = m.span; if (m.nur) { const g = fein[id.slice(0, -1)]; if (!g) continue; ({ C, P, sp } = g); } else { P = new Uint16Array(b.buffer.slice(b.byteOffset + o, b.byteOffset + o + m.v * 6)); o += pad(m.v * 6) + pad(m.v * 4) * 2; C = b.subarray(o, o + m.v * 4); o += pad(m.v * 4); if (m.bones) o += pad(m.v * 4) * 2; fein[id] = { C, P, sp }; }
    let q = 0; const s = m.wide ? 4 : 2, rd = i => m.wide ? b.readUInt32LE(o + i * s) : b.readUInt16LE(o + i * s), wr = (i, x) => m.wide ? b.writeUInt32LE(x, o + i * s) : b.writeUInt16LE(x, o + i * s); for (let i = 0; i < m.i; i += 3) { const a = [0, 1, 2].filter(j => C[rd(i + j) * 4 + 3] === 1).length; if (a % 3) { q++; if (heil) for (let j = 0; j < 3; j++) { const u = rd(i + j); if (C[u * 4 + 3] !== 1) continue; let best = u, w = Infinity; for (let v = 0; v < P.length / 3; v++) { if (C[v * 4 + 3] === 1) continue; let d = 0; for (let c = 0; c < 3; c++) d += ((P[v * 3 + c] - P[u * 3 + c]) * sp[c]) ** 2; if (d < w) { w = d; best = v; } } wr(i + j, best); neu = true; } } } if (q) { n++; L.push([q, f + ':' + id]); }
  }
  if (neu) writeFileSync('assets/' + f, gzipSync(b, { level: 9 }));
}
L.sort((a, b) => b[0] - a[0]); console.log(`${M} Modelle, ${n} mit Keilen${heil ? ', repariert' : ''}`, L.slice(0, 40).map(x => x.join(' ')).join(', ')); process.exitCode = n && !heil ? 1 : 0;
