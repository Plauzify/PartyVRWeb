// Vereinfachte Fassungen der Kulissenmodelle für die Ferne: node tools/fern.mjs → assets/fern.pak (Name mit ~)
// Läuft nach tools/modelle.mjs. Punkte bleiben unverändert, nur Dreiecke fallen weg.
import { readFileSync, writeFileSync } from 'node:fs'; import { gunzipSync, gzipSync } from 'node:zlib'; import { MeshoptSimplifier as S } from 'meshoptimizer';
await S.ready; const heads = {}, bufs = []; let at = 0, alt = 0, neu = 0; const pad = b => Buffer.concat([b, Buffer.alloc((4 - b.length % 4) % 4)]);
for (const pack of ['kulisse', 'bauten', 'spielzeug', 'dinge']) {
  const b = gunzipSync(readFileSync(`assets/${pack}.pak`)), n = b.readUInt32LE(0), H = JSON.parse(b.subarray(4, 4 + n));
  for (const [id, m] of Object.entries(H)) {
    if (m.bones || m.i < 900 || (pack === 'dinge' && !['muenze', 'stern'].includes(id))) continue; let o = 4 + n + m.at; const take = (C, k) => { const s = b.subarray(o, o + k * C.BYTES_PER_ELEMENT), a = new C(s.buffer.slice(s.byteOffset, s.byteOffset + s.byteLength)); o += a.byteLength + (4 - a.byteLength % 4) % 4; return a; };
    const q = take(Uint16Array, m.v * 3), nr = take(Int8Array, m.v * 4), hu = take(Int8Array, m.v * 4), co = take(Uint8Array, m.v * 4), ix = Uint32Array.from(m.wide ? take(Uint32Array, m.i) : take(Uint16Array, m.i));
    const P = new Float32Array(m.v * 3), A = new Float32Array(m.v * 4); for (let i = 0; i < P.length; i++) P[i] = q[i] / 65535 * m.span[i % 3] + m.lo[i % 3]; for (let i = 0; i < m.v; i++) { for (let k = 0; k < 3; k++) A[i * 4 + k] = nr[i * 4 + k] / 127; A[i * 4 + 3] = co[i * 4] / 255; }
    const ziel = (pack === 'dinge' ? 1300 : Math.max(80, Math.min(800, m.i / 3 * 0.17))) * 3; let [out] = S.simplifyWithAttributes(ix, P, 3, A, 4, [0.12, 0.12, 0.12, 0.35], null, Math.round(ziel / 3) * 3, pack === 'dinge' ? 0.012 : 0.06, ['Prune']); if (out.length > ziel * 1.25) { const [o2] = S.simplifySloppy(ix, P, 3, null, Math.round(ziel / 3) * 3, 0.05); if (o2.length > 90) out = o2; }
    const map = new Map(), idx = []; for (const i of out) { if (!map.has(i)) map.set(i, map.size); idx.push(map.get(i)); } const V = map.size, Q = new Uint16Array(V * 3), N = new Int8Array(V * 4), U = new Int8Array(V * 4), C = new Uint8Array(V * 4); for (const [i, j] of map) { for (let k = 0; k < 3; k++) Q[j * 3 + k] = q[i * 3 + k]; for (let k = 0; k < 4; k++) { N[j * 4 + k] = nr[i * 4 + k]; U[j * 4 + k] = hu[i * 4 + k]; C[j * 4 + k] = co[i * 4 + k]; } }
    const data = Buffer.concat([Q, N, U, C, new Uint16Array(idx)].map(a => pad(Buffer.from(a.buffer)))); heads[id + '~'] = { v: V, i: idx.length, lo: m.lo, span: m.span, points: {}, at }; at += data.length; bufs.push(data); alt += m.i / 3; neu += idx.length / 3; if (process.argv.includes('--alle')) console.log(id, m.i / 3, '→', idx.length / 3);
  }
}
const h = Buffer.from(JSON.stringify(heads)), p = Buffer.alloc((4 - h.length % 4) % 4, 32), l = Buffer.alloc(4); l.writeUInt32LE(h.length + p.length); const z = gzipSync(Buffer.concat([l, h, p, ...bufs]), { level: 9 }); writeFileSync('assets/fern.pak', z); console.log(`fern: ${bufs.length} Modelle, ${alt} → ${neu} Dreiecke, ${z.length >> 10} KB`);
