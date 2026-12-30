// Die acht Figuren: schlanke, abgerissene Gestalten aus einem alten Gruselheft.
// Formen und Tuschelinien entstehen hier, die feine Zeichnung der Stoffe (st: 'leinen.rumpf') kommt aus src/kern/stoff.js.
import { Model, Form, K, V, T, KIND, curve, noise, skeleton, torso, TORSO, skirt, SIDES, fingerJoints, handFrame } from '../modell/figuren.mjs';
import { klecks, spritzer } from '../modell/model.mjs';
import { stoffNr } from '../../src/kern/stoff.js';

const H = 'head', J = 'jaw', { add, mul, sub, mix, norm, cross } = V, D = Math.SQRT1_2, G = Math.PI / 180;
const st = (under, o = {}) => ({ tone: under > 0.4 ? T.ink : T.grey, under, bones: H, ...o });
/** Modell, dessen Teile einen Stoff tragen dürfen: Die Nummer steht dort, wo Linien ihre Breite haben. */
export class Puppe extends Model {
  add(g, mat = {}, p, r) { if (typeof mat === 'object') mat = { err: 0.06, ...mat }; super.add(g, mat, p, r); if (p) return this; const P = this.parts.at(-1); if (mat.st && !P.w && P.mat.kind === 0) P.w = new Float32Array(P.pos.length / 3).fill(stoffNr(mat.st) / 5000); return this; }
  stroke(f, pts, w = 0.004, o = {}) { return super.stroke(f, pts, w, { seg: 2, ...o }); }
}
/** Neue Figur. mehr: zusätzliche Knochen, die schwingen (Namen mit w vorn, siehe Figur._schwung) */
const model = (o = {}) => { const b = skeleton(o); for (const S of ['L', 'R']) b['lid' + S] = ['head', b['eye' + S][1], add(b['eye' + S][1], [0, 0, 0.02])]; return new Puppe({ bones: { ...b, ...o.mehr }, size: 1.7, ground: true, ao: 0.22 }); };

// --- Orte auf dem Körper: Winkel in Grad, 0 ist vorn, positiv zur linken Körperseite ---
const um = (y, w, r = 0.16) => [Math.sin(w * G) * r, y, Math.cos(w * G) * r];
const amArm = (s, t, w, r = 0.07) => [(0.145 + t * 0.38 + Math.sin(w * G) * r * D) * s, 1.375 - t * 0.38 + Math.sin(w * G) * r * D, Math.cos(w * G) * r];
const amBein = (s, y, w, r = 0.09) => [0.08 * s + Math.sin(w * G) * r * s, y, 0.004 + Math.cos(w * G) * r];
/** Mehrere Linien auf einer Form: [[Punkte, Breite], …] */
const linien = (m, f, L, o) => { for (const [P, w, e] of L) m.stroke(f, P, w, { ...o, ...e }); };
/** Naht: Linie, darüber einzelne Stiche. x: Kreuzstich */
function naht(m, f, P, n, w, o = {}) {
  m.stroke(f, P, w, { ...o, even: true }); const c = curve(P, 6), k = c.length - 1, l = o.len ?? 0.007;
  for (let i = 0; i < n; i++) { const u = (i + 0.5) / n * k, j = Math.min(k - 1, Math.floor(u)), p = mix(c[j], c[j + 1], u - j), t = norm(sub(c[j + 1], c[j])), g = f ? f.snap(p, 4)[1] : o.n ?? [0, 0, 1], q = mul(norm(cross(t, g)), l), z = mul(t, l * (0.25 + 0.3 * noise(i * 1.7, l * 900, 3)));
    m.stroke(f, [add(p, add(q, z)), sub(p, add(q, z))], w * 1.25, { ...o, even: true, tone: o.faden ?? o.tone }); if (o.x) m.stroke(f, [add(p, sub(q, z)), sub(p, sub(q, z))], w * 1.25, { ...o, even: true, tone: o.faden ?? o.tone }); }
}
/** Falten: Hauptlinie und zwei dünnere daneben */
const falte = (m, f, P, w, d, o) => { m.stroke(f, P, w, o); const c = mix(P[0], P.at(-1), 0.5); for (const k of [1, 2]) m.stroke(f, P.map(p => add(mix(p, c, 0.16 * k), mul(d, k))), w * (0.75 - 0.2 * k), o); };
/** Flicken auf einer Form: Tuch mit Stoff, ringsum grobe Stiche */
function flicken(m, f, p, w, h, a, o) {
  const [q, n] = f.snap(p, 8), t0 = norm(cross(Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], n)), b0 = cross(n, t0), c = Math.cos(a), s = Math.sin(a), t = add(mul(t0, c), mul(b0, s)), b = add(mul(b0, c), mul(t0, -s)), auf = (x, y, e) => { const [z, k] = f.snap(add(q, add(mul(t, x * w), mul(b, y * h))), 5); return add(z, mul(k, e)); };
  const pos = [], nrm = [], idx = [], N = 4; for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) { const rand = i % N === 0 || j % N === 0; pos.push(...auf(i / N - 0.5 + 0.035 * noise(i * 2.1, j * 3.3, w * 99), j / N - 0.5 + 0.035 * noise(i * 3.7, j, h * 99), rand ? 0.0004 : 0.0032)); nrm.push(...n);
    if (i < N && j < N) { const e = i * (N + 1) + j; idx.push(e, e + N + 1, e + N + 2, e, e + N + 2, e + 1); } }
  m.add({ pos, nrm, idx }, { line: 0.5, ...o }); const l = st(o.tone, { bones: o.bones, lift: 0.0044, even: true, tone: o.faden ?? (o.tone > 0.4 ? T.ink : T.paper) });
  for (const [x0, y0, x1, y1] of [[-0.5, -0.5, 0.5, -0.5], [0.5, -0.5, 0.5, 0.5], [0.5, 0.5, -0.5, 0.5], [-0.5, 0.5, -0.5, -0.5]]) for (let i = 0; i < 4; i++) { const u = (i + 0.5) / 4, x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u, z = 0.12 * noise(i * 3, x * 9, y * 9); m.stroke(f, [auf(x * 0.74, y * 0.74 + z, 0), auf(x * 1.24, y * 1.24 - z, 0)], 0.0023, l); }
}
/** Nur die Vorderseite einer ausgestanzten Fläche */
const blatt = (poly, d = 0.001) => { const g = K.prism(poly, d, 0); g.idx.length = (poly.length - 2) * 3; return g; };
const knopf = (m, f, p, r, o = {}) => { const [q, n] = f.snap(p, 8); m.add(K.tube([[...add(q, mul(n, -r * 0.2)), r], [...add(q, mul(n, r * 0.34)), r], [...add(q, mul(n, r * 0.46)), r * 0.72]], 8, { n: 0 }), { tone: T.ink, gloss: 0.6, line: 0.5, ...o }); if (o.faden !== 0) for (const k of [1, -1]) { const t = norm(cross(n, [k, 1, 0.2]));
  m.stroke(null, [add(q, mul(t, -r * 0.42)), add(q, mul(t, r * 0.42))], r * 0.2, { n, lift: r * 0.52, even: true, bones: o.bones, tone: (o.tone ?? 0) > 0.4 ? T.ink : T.paper, under: o.tone ?? T.ink }); } };
/** Kette durch P, Glied für Glied dick und dünn */
const kette = (m, P, r, n, o) => { const c = curve(P.map(p => [...p]), 12), k = c.length - 1; m.add(K.tube(Array.from({ length: n * 2 + 1 }, (_, i) => { const u = i / (n * 2) * k, j = Math.min(k - 1, Math.floor(u)); return [...mix(c[j], c[j + 1], u - j), r * (i % 2 ? 1 : 0.38)]; }), 4, { n: 0 }), { tone: T.paper, gloss: 0.8, line: 0.5, ...o }); };
/** Strähne oder Fellzotte: billig, dreikantig */
const zotte = (m, p, d, r, o, k = 0.12) => m.add(K.tube([[...p, r], [...add(p, add(mul(d, 0.45), [0, k * V.len(d), 0])), r * 0.72], [...add(p, d), 0.0005]], 4, { n: 0, flat: [1, 0.55] }), o);
/** Ziffern und Buchstaben als Tuschelinien, h hoch, Mitte bei p. rechts/hoch: Richtungen auf der Form */
const ZEICHEN = { 0: '05,25,2f,0f,05', 1: '08,15,1f', 2: '07,15,27,29,0f,2f', 3: '05,25,19,2b,2e,1f,0e', 4: '15,0b,2b;1a,1f', 6: '15,0b,0f,2f,2b,0b', 7: '05,25,1f', 8: '0a,05,25,2a,0a,0f,2f,2a', 9: '2a,0a,05,25,2f', N: '0f,05,2f,25', R: '0f,05,25,2a,0a,2f', '°': '05,15,18,08,05', '.': '0e,0f', X: '05,2f;25,0f', E: '25,05,0f,2f;0a,1a', F: '25,05,0f;0a,1a', U: '05,0f,2f,25',
  T: '05,25;15,1f', '=': '08,28;0c,2c', M: '0f,05,1a,25,2f', A: '0f,15,2f;0c,2c', I: '15,1f', K: '05,0f;25,0a,2f', G: '25,05,0f,2f,2a,1a', L: '05,0f,2f', O: '05,25,2f,0f,05', S: '25,05,0a,2a,2f,0f' };
const schrift = (m, f, text, p, h, o = {}, rechts = [1, 0, 0], hoch = [0, 1, 0]) => [...text].forEach((c, i) => { for (const z of (ZEICHEN[c] ?? '').split(';')) if (z) { const P = z.split(',').map(q => add(p, add(mul(rechts, h * ((i - (text.length - 1) / 2) * 0.86 + (parseInt(q[0], 16) - 1) * 0.27)), mul(hoch, h * (10 - parseInt(q[1], 16)) * 0.1))));
  m.stroke(f, P, h * 0.13, { seg: 1, even: true, tone: T.ink, under: T.paper, ...o }); } });

// --- Wunden, Blut und Eingeweide ---
const blut = { tone: T.ink, gloss: 0.8, kind: KIND.blood }, rot = (o = {}) => ({ tone: T.ink, under: T.ink, kindBlood: 1, bones: H, ...o });
/** Aufgerissene Stelle: rohes Fleisch, zerfetzter Rand, auf Wunsch Rippen darin. p Mitte auf der Form, w × h Maße */
export function wunde(m, f, p, w, h, bones, o = {}) {
  const [a, n] = f.snap(p, 10), t = V.norm(V.cross(Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], n)), b = V.cross(n, t), k = 18, ort = (x, y, e) => V.add(f.snap(V.add(a, V.add(V.mul(t, x), V.mul(b, y))), 8)[0], V.mul(n, e)), R = i => 0.86 + 0.26 * noise(i * 1.3, p[0] * 90, p[1] * 40), pos = [...V.add(a, V.mul(n, 0.0012))], nrm = [...n], idx = [];
  for (const q of [0.5, 1]) for (let i = 0; i < k; i++) { const g = i / k * 6.2832; pos.push(...ort(Math.cos(g) * w * R(i % k) * q, Math.sin(g) * h * R(i % k) * q, 0.0016)); nrm.push(...n); } for (let i = 0; i < k; i++) { const j = (i + 1) % k; idx.push(0, 1 + i, 1 + j, 1 + i, 1 + k + i, 1 + k + j, 1 + i, 1 + k + j, 1 + j); }
  m.add({ pos, nrm, idx }, { ...blut, bones, line: 0 });
  for (let i = 0; i < k; i += o.fetzen === 0 ? 99 : 2) { const g = i / k * 6.2832, g2 = (i + 1.7) / k * 6.2832, A = ort(Math.cos(g) * w * R(i), Math.sin(g) * h * R(i), 0.001), B = ort(Math.cos(g2) * w * R((i + 1) % k), Math.sin(g2) * h * R((i + 1) % k), 0.001), e = 0.45 + 0.4 * Math.abs(noise(i, 7, p[1] * 9)), C = V.add(ort(Math.cos(g + 0.15) * w * (1 + e * 0.75),
    Math.sin(g + 0.15) * h * (1 + e * 0.5), 0.004 + 0.3 * e * Math.min(w, h)), [0, -0.12 * h, 0]); m.add(K.sheet((u, v) => V.mix(V.mix(A, B, u), C, v * 0.98), 1, 2, 0.0024), { tone: o.rand ?? T.light, bones, line: 0.7 }); }
  for (let i = 0; i < (o.rippen ?? 0); i++) { const y = ((i + 0.5) / o.rippen - 0.5) * h * 1.65, q = w * Math.sqrt(Math.max(0.1, 1 - (y / h) ** 2)) * 0.96; m.add(K.tube([-1, -0.5, 0, 0.5, 1].map(x => [...ort(x * q, y - 0.12 * h * x * x, 0.002 + 0.0035 * (1 - x * x)), 0.0042]), 6, m instanceof Puppe ? { n: 1 } : {}), { tone: T.white, bones, line: 0.6, gloss: 0.3 }); }
}
/** Zähe Fäden, die von einer Stelle herabhängen */
export const faeden = (m, P, bones) => { for (const [x, y, z, l] of P) m.add(K.tube([[x, y, z, 0.0032], [x + 0.002, y - l * 0.6, z + 0.002, 0.0016], [x, y - l * 0.93, z + 0.002, 0.003], [x, y - l, z + 0.002, 0.0008]], 5, m instanceof Puppe ? { n: 0 } : {}), { ...blut, bones, line: 0 }); };
/** Eingeweide, die an einem Weg entlang quellen */
export const darm = (m, P, r, bones, o = {}) => m.add(K.tube(P.map((p, i) => [...p, r * (1 + 0.16 * Math.sin(i * 2.7))]), o.seg ?? 8, { n: o.n ?? 4 }), { ...blut, bones, line: 0.8 });
/** Nagel im Fleisch: p Ort, d Richtung nach außen */
export const nagel = (m, p, d, l, bones = H) => { const n = norm(d), e = add(p, mul(n, l)); m.add(K.tube([[...p, 0.0021], [...e, 0.0021]], 5), { tone: T.light, gloss: 0.8, bones, line: 0.6 }); m.add(K.tube([[...e, 0.0052], [...add(e, mul(n, 0.0026)), 0.005]], 7), { tone: T.mid, gloss: 0.6, bones, line: 0.6 }); };
/** Kratzer dreier Krallen */
const kratzer = (m, f, a, b, w, d, bones) => { for (let i = -1; i < 2; i++) { const o = mul(d, i); m.stroke(f, [add(a, o), add(mix(a, b, 0.5), add(o, [0.003, 0, 0])), add(b, mul(o, 0.8))], w * (i ? 0.8 : 1.1), rot({ bones })); } };
/** Abgetrennte Hand, Stumpf oben im Ursprung */
const stummelhand = (m, tone, bones) => { const g = new Form(0.008).tube([[0, 0.012, 0, 0.0145], [0, -0.012, 0, 0.016]]).box([0, -0.036, 0], [0.021, 0.022, 0.009], 0.008);
  [[-0.017, 0.042], [-0.006, 0.05], [0.006, 0.047], [0.017, 0.038]].forEach(([x, l], i) => g.tube([[x, -0.052, 0, 0.0066], [x * 1.15, -0.052 - l * 0.55, 0.006 + 0.002 * i, 0.006], [x * 1.1, -0.052 - l, 0.019, 0.0045]])); g.tube([[0.02, -0.024, 0.002, 0.0075], [0.038, -0.045, 0.01, 0.0065], [0.036, -0.062, 0.017, 0.0045]]);
  m.add(g, { tone, bones, h: 0.0036, tris: 210, st: 'haut.rund' }); m.add(K.tube([[0, 0.009, 0, 0.0142], [0, 0.0165, 0, 0.0105]], 8), { ...blut, bones, line: 0 }); m.add(K.tube([[-0.003, 0.008, 0, 0.0042], [-0.003, 0.026, 0, 0.0048]], 6), { tone: T.white, bones, line: 0.6 });
  for (const x of [-0.017, -0.006, 0.006, 0.017]) m.stroke(g, [[x - 0.004, -0.055, 0.02], [x + 0.004, -0.055, 0.02]], 0.0016, st(tone, { bones, even: true })); };
/** Fliege oder Käfer, sitzt bei p, Kopf nach v, Rücken nach n */
const krabbler = (m, p, n, v, l, bones, art = 'fliege') => { const N = norm(n), a = norm(sub(v, mul(N, V.dot(v, N)))), q = cross(N, a), o = (x, y, z) => add(p, add(mul(q, x * l), add(mul(N, y * l), mul(a, z * l)))), k = { tone: T.ink, gloss: 0.9, bones, line: 0.4 };
  m.add(K.tube([[...o(0, 0.2, -0.5), l * 0.1], [...o(0, 0.26, -0.2), l * 0.26], [...o(0, 0.22, 0.12), l * 0.2], [...o(0, 0.2, 0.4), l * 0.15], [...o(0, 0.18, 0.5), l * 0.06]], 6, { n: 0 }), { ...k, tone: art === 'fliege' ? T.ink : T.coal });
  for (const s of [1, -1]) { if (art === 'fliege') m.add(K.tube([[...o(0.06 * s, 0.4, 0.05), l * 0.05], [...o(0.3 * s, 0.4, -0.45), l * 0.17], [...o(0.34 * s, 0.36, -0.75), l * 0.05]], 4, { n: 0, flat: [1, 0.12], up: N }), { tone: T.light, bones, line: 0.5 });
  else m.add(K.tube([[...o(0.05 * s, 0.2, 0.5), l * 0.03], [...o(0.22 * s, 0.24, 0.75), l * 0.02]], 3, { n: 0 }), { ...k, line: 0 }); for (const z of [-0.2, 0.05, 0.28]) m.add(K.tube([[...o(0.12 * s, 0.15, z), l * 0.035], [...o(0.4 * s, 0.22, z * 1.5), l * 0.03], [...o(0.55 * s, 0, z * 1.9), l * 0.02]], 3, { n: 0 }), { ...k, line: 0 }); } };
/** Taschenuhr mit stehenden Zeigern, Blatt nach +z */
const uhr = (m, r, bones, o = {}) => { m.add(K.tube([[0, 0, -0.003, r], [0, 0, 0.0025, r * 1.04], [0, 0, 0.0035, r * 0.86]], 14, { n: 0 }), { tone: T.light, gloss: 0.9, bones });
  m.add(K.tube([[0, 0, 0.0028, r * 0.84], [0, 0, 0.0038, r * 0.82]], 14, { n: 0 }), { tone: T.white, bones, line: 0 }); const z = 0.0044, l = (a, b, k, w) => m.stroke(null, [[Math.sin(a) * b * r, Math.cos(a) * b * r, z], [Math.sin(a) * k * r, Math.cos(a) * k * r, z]], w * r, { even: true, bones, tone: T.ink, under: T.white });
  for (let i = 0; i < 12; i++) l(i * 0.5236, 0.66, 0.79, i % 3 ? 0.06 : 0.13); l(-0.35, -0.08, 0.42, 0.12); l(0.08, -0.1, 0.66, 0.08); m.stroke(null, [[r * 0.75, r * 0.1, z], [r * 0.2, r * 0.05, z], [-r * 0.1, -r * 0.35, z], [-r * 0.6, -r * 0.45, z]], r * 0.05, { seg: 1, bones, tone: T.ink, under: T.white, lift: 0.0012 });
  m.add(K.tube([[0, r, 0, r * 0.16], [0, r * 1.25, 0, r * 0.2]], 6), { tone: T.light, gloss: 0.8, bones, line: 0.6 }); };

// --- Gesicht ---
/** Kugelkappe um Richtung d: ringe [[Winkel, Ton], …] */
const kappe = (p, R, d, ringe, n = 14) => { const a = norm(cross(Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], d)), b = cross(d, a), pos = [...add(p, mul(d, R))], nrm = [...d], idx = [], tone = [ringe[0][1]]; ringe.forEach(([w, t], k) => { for (let i = 0; i < n;
  i++) { const g = i / n * 6.2832, v = norm(add(mul(d, Math.cos(w)), add(mul(a, Math.sin(w) * Math.cos(g)), mul(b, Math.sin(w) * Math.sin(g))))); pos.push(...add(p, mul(v, R))); nrm.push(...v); tone.push(typeof t === 'function' ? t(i) : t);
  const j = (i + 1) % n, o = 1 + k * n; if (!k) idx.push(0, 1 + i, 1 + j); else idx.push(o - n + i, o + i, o + j, o - n + i, o + j, o - n + j); } }); return { g: { pos, nrm, idx }, tone }; };
/** Auge: Kugel, Iris mit Strahlen, Pupille, Adern, bewegliches Oberlid (Knochen lid…), Unterlid mit Tränensack.
 *  auf: Höhe der Lidkante in Grad, unten: Unterlid, neig: Neigung nach innen, iris und pupil: Winkel in Grad, adern: Anzahl */
function auge(m, S, p, r, o = {}) {
  const s = S === 'L' ? 1 : -1, B = 'eye' + S, d = norm([(o.dir?.[0] ?? 0.08) * s, o.dir?.[1] ?? 0, 1]), e = { kind: KIND.eye, gloss: 0.7, bones: B, line: 0 }, ir = (o.iris ?? 34) * G, pu = (o.pupil ?? 13) * G;
  m.add(K.ball(r, 12), { ...e, tone: o.tone ?? T.white, line: 0.5 }, p);
  const ring = (R, w) => { const { g, tone } = kappe(p, R, d, w); m.add(g, { ...e, tone: T.ink }); const P = m.parts.at(-1); P.mat.tone = v => { let b = 0, q = 1e9; for (let i = 0; i < tone.length; i++) { const x = (P.pos[i * 3] - v[0]) ** 2 + (P.pos[i * 3 + 1] - v[1]) ** 2 + (P.pos[i * 3 + 2] - v[2]) ** 2; if (x < q) { q = x; b = i; } } return tone[b]; }; };
  if (ir) ring(r * 1.012, [[ir * 0.5, i => i % 2 ? 0.5 : 0.3], [ir * 0.86, i => i % 2 ? o.farbe ?? 0.62 : 0.36], [ir, T.ink]]);
  ring(r * 1.024, [[pu, T.ink]]); const l = kappe(p, r * 1.04, norm(add(d, [0.24, 0.3, 0])), [[0.1, T.white]], 6); m.add(l.g, { ...e, tone: T.white, gloss: 0, kind: 0 });
  const bf = new Form(0).ball(p, r * 1.012); for (let i = 0; i < (o.adern ?? 5); i++) { const a = i / (o.adern ?? 5) * 6.28 + 0.5, q = (w, k) => add(p, mul([Math.cos(w) * Math.sin(k), Math.sin(w) * Math.sin(k), Math.cos(k)], r));
    m.stroke(bf, [q(a, 1.5), q(a + 0.22, 1.15), q(a - 0.05, 0.9), q(a + 0.12, 0.72)], r * 0.07, { tone: T.dark, under: T.white, bones: B, seg: 1, lift: 0.0003 }); }
  if (o.lid === undefined) return;
  // Lider: Ausschnitte einer etwas größeren Kugel. Die Kante ist nach innen geneigt und an den Winkeln geschlossen.
  const nei = (o.neig ?? 12) * G * s, R = r * (o.dick ?? 1.13), dreh = v => [v[0] * Math.cos(nei) - v[1] * Math.sin(nei), v[0] * Math.sin(nei) + v[1] * Math.cos(nei), v[2]], ort = (az, el, k = R) => add(p, mul(dreh([Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)]), k)), weit = 1.5;
  // Das Oberlid (dreht) läuft auf Kreisen um die Querachse, damit es beim Schließen überall anliegt
  const teil = (kante, ende, bones, w, tone, dreht) => { const N = 8, M = dreht ? 4 : 3, pos = [], nrm = [], idx = [], rand = []; for (let i = 0; i <= N; i++) { const az = (i / N * 2 - 1) * weit, k0 = kante(i / N * 2 - 1), ky = Math.sin(k0), kz = Math.cos(az) * Math.cos(k0), kx = Math.sin(az) * Math.cos(k0), kr = Math.hypot(ky, kz), k1 = Math.atan2(ky, kz);
    for (let j = 0; j <= M; j++) { const el = dreht ? k1 + ende * j / M : k0 + (ende - k0) * j / M, q = dreht ? add(p, mul(dreh([kx, kr * Math.sin(el), kr * Math.cos(el)]), R)) : ort(az, el); pos.push(...q); nrm.push(...norm(sub(q, p))); if (i < N && j < M) { const e = i * (M + 1) + j;
    if (ende > 0) idx.push(e, e + M + 1, e + M + 2, e, e + M + 2, e + 1); else idx.push(e, e + M + 2, e + M + 1, e, e + 1, e + M + 2); } } rand.push([...ort(az, k0, R * 0.995), w * r]); } m.add({ pos, nrm, idx }, { tone, st: o.st, bones, line: 0.6 }); m.add(K.tube(rand, 3, { n: 0 }), { tone: T.ink, gloss: 0.3, bones, line: 0 }); };
  const ob = (o.auf ?? 22) * G, un = (o.unten ?? 30) * G, lk = m.bones.find(b => b.name === 'lid' + S); if (lk) { lk.pos = p; lk.end = add(p, mul(dreh([1, 0, 0]), 0.01 * (ob + un))); } // Achse und Weg des Lids: 1 cm je rad bis geschlossen
  teil(x => ob * (1 - 0.75 * x ** 4) - 0.1 * x * x, 2 + un, 'lid' + S, o.wimper ?? 0.085, o.lid, true); teil(x => -un * (1 - 0.8 * x ** 4) - 0.02, -2.1, H, 0.05, o.lid);
  if (o.traene !== 0) m.add(K.ball(r * 0.2, 6), { ...blut, bones: H, line: 0 }, ort(-1.12 * s, -0.12, r * 1.02));
}
/** Zahnreihe mit Zahnfleisch entlang P. art: je Zahn ein Zeichen: s spitz, f Fangzahn, m flach, b abgebrochen, g Gold, - Lücke */
function gebiss(m, P, dir, art, l, r, bones, o = {}) {
  const c = curve(P, 8), k = c.length - 1, n = art.length, auf = u => { const j = Math.min(k - 1, Math.floor(u * k)); return mix(c[j], c[j + 1], u * k - j); }, dn = norm(dir);
  [...art].forEach((a, i) => { if (a === '-') return; const u = (i + 0.5) / n, p = auf(u), t = norm(sub(auf(Math.min(1, u + 0.02)), auf(Math.max(0, u - 0.02)))), up = norm(cross(t, dn)), v = 1 + (o.vary ?? 0.22) * noise(i * 2.3, l * 900, 1), L = l * v * (a === 'f' ? 1.9 : 1), q = (x, y) => add(p, add(mul(dn, L * x), mul(t, r * y))), z = 0.5 * noise(i * 1.9, 4, r * 800),
    R = r * (a === 'f' ? 1.2 : 1);
    const Q = a === 's' || a === 'f' ? [[...q(-0.2, 0), R * 0.8], [...q(0.35, z * 0.3), R * 0.92], [...q(0.78, z), R * 0.45], [...q(1, z * 1.4), 0.0004]] : a === 'b' ? [[...q(-0.2, 0), R * 0.85], [...q(0.34, 0), R], [...q(0.55, 0.5), R * 0.42]] : [[...q(-0.2, 0), R * 0.8], [...q(0.45, z * 0.4), R], [...q(0.95, z * 0.7), R * 0.84]];
    m.add(K.tube(Q, o.seg ?? 4, { n: 0, flat: [1, 0.62], up }), { tone: a === 'g' ? T.mid : a === 'b' ? T.light : o.tone ?? T.paper, gloss: a === 'g' ? 1 : 0.35, bones, line: 0.5 }); });
  if (o.fleisch !== 0) m.add(K.tube(Array.from({ length: n * 2 + 1 }, (_, i) => [...add(auf(i / n / 2), mul(dn, l * (i % 2 ? -0.26 : -0.02))), r * (i % 2 ? 0.95 : 0.8)]), 4, { n: 0 }), { tone: T.mid, gloss: 0.8, bones, line: 0.4 });
}

// --- Kleidung ---
const buegel = (x, a, b) => Math.exp(-(((x - a) / b) ** 2));
/** Ärmel. o: r [Schulter, Ellbogen, Handgelenk], st Stoff, bis Ende (1 Handgelenk), lean, falt, cuff {tone, st, knopf, hemd}, faden */
function aermel(m, tone, o = {}) {
  const r = o.r ?? [0.043, 0.032, 0.029], z = (o.lean ?? 0) * 0.7, bis = o.bis ?? 0.96; for (const [S, s] of SIDES) {
    const f = new Form(0.02), R = t => t < 0.5 ? r[0] + (r[1] - r[0]) * t * 2 : r[1] + (r[2] - r[1]) * (t - 0.5) * 2, B = ['chest', 'arm' + S, 'fore' + S];
    f.tube([[0.115 * s, 1.385, z, r[0] * 0.95], ...[0.05, 0.28, 0.505, 0.75, 1].filter(t => t < bis - 0.06).concat(bis).map(t => [...amArm(s, t, 0, 0).slice(0, 2), z - (t > 0.2 && t < 0.6 ? 0.005 : 0), R(t)])], { n: 4 });
    f.warp((x, y, q, d) => { const t = (Math.abs(x) - 0.145) / 0.38, w = buegel(t, 0.5, 0.13) + 0.5 * buegel(t, 0.08, 0.1) + 0.6 * buegel(t, bis - 0.05, 0.1); return d + (o.falt ?? 0.0036) * w * Math.sin(t * 88 + q * 60 + noise(x * 20, y * 20, q * 20) * 2.2); });
    m.add(f, { tone, st: o.st, bones: B, h: 0.0058, tris: o.tris ?? 270, sharp: 6 }); const l = st(tone, { bones: B, tone: tone > 0.4 ? T.ink : o.linie ?? T.mid }), A = (t, w) => add(amArm(s, t, w), [0, 0, z]);
    const L = [[[A(0.43, -70), A(0.47, -10), A(0.44, 45)], 0.0026], [[A(0.5, -80), A(0.52, -20), A(0.5, 30)], 0.003], [[A(0.56, -60), A(0.55, 0), A(0.58, 60)], 0.0024], [[A(0.49, 200), A(0.53, 160), A(0.5, 110)], 0.0024], [[A(0.05, 60), A(0.14, 20), A(0.26, 5)], 0.0024], [[A(0.1, -60), A(0.18, -30), A(0.3, -40)], 0.0022], [[A(0.62, 80), A(0.7, 40), A(0.78, 50)], 0.0018],
      [[A(0.08, 170), A(0.2, 150), A(0.34, 165)], 0.0022]].filter(([P]) => P[2] && (Math.abs(P[1][0]) - 0.1) / 0.38 < bis); linien(m, f, L, l);
    if (o.naht !== 0) m.stroke(f, [A(0.03, 100), A(0.045, 40), A(0.05, -20), A(0.03, -80)], 0.0026, l); if (o.je) o.je(f, S, s, A, l);
    const c = o.cuff; if (c) m.at([0.5 * s, 1.02, z], [0, 0, 45 * s], () => { const bn = { bones: 'fore' + S }; m.add(K.lathe([[r[2] + 0.002, 0.022], [r[2] + 0.009, 0.02], [r[2] + 0.012, -0.018], [r[2] + 0.008, -0.022], [r[2] - 0.004, -0.02]], 11), { tone: c.tone ?? T.paper, st: c.st, ...bn });
      for (let i = 0; i < (c.knopf ? c.zahl ?? 2 : 0); i++) m.add(K.ball(0.0055, 6), { tone: c.knopf, gloss: 0.7, ...bn, line: 0.5 }, [0.012 * i * s, 0.012 - i * 0.006, r[2] + 0.011]); if (c.hemd) m.add(K.lathe([[r[2] + 0.004, -0.018], [r[2] + 0.0055, -0.034], [r[2] - 0.004, -0.034]], 11), { tone: c.hemd, ...bn });
      for (let i = 0; i < (c.faden ?? 0); i++) { const a = i * 2.4 + s, q = r[2] + 0.009; zotte(m, [Math.sin(a) * q, -0.02, Math.cos(a) * q], [0.006 * Math.sin(a * 3), -0.016 - 0.008 * noise(i, 3, s), 0.004], 0.0016, { tone: c.tone ?? T.paper, ...bn, line: 0 }); } });
  }
}
/** Hose oder nackte Beine. o: r [Hüfte, Knie, Knöchel], st, tones [links, rechts], end Höhe des Saums, falt, form(f, s), je(f, S, s, Ort, Linie) */
function beine(m, tone, o = {}) {
  const r = o.r ?? [0.056, 0.04, 0.035], e = o.end ?? 0.09, st0 = o.sts ?? [o.st, o.st]; m.add(new Form(0.04).ball([0, 1.0, 0], [0.083, 0.06, 0.062]).ball([0, 0.94, -0.004], [0.088, 0.055, 0.064]), { tone, st: o.st?.replace('bein', 'rumpf'), bones: ['hips', 'spine', 'legL', 'legR'], h: 0.0085, tris: 130 });
  for (const [S, s] of SIDES) { const k = s > 0 ? 0 : 1, tn = o.tones?.[k] ?? tone, B = ['hips', 'leg' + S, 'shin' + S], f = new Form(0.02);
    f.tube([[0.055 * s, 0.94, 0, r[0]], [0.072 * s, 0.84, 0.004, r[0] * 0.95], [0.08 * s, 0.66, 0.012, (r[0] + r[1]) / 2], [0.08 * s, 0.5, 0.012, r[1]], [0.083 * s, 0.32, -0.004, (r[1] + r[2]) / 2 * 1.06], [0.085 * s, e + 0.02, -0.01, r[2]], [0.085 * s, e, -0.008, r[2] * (o.weit ?? 1.05)]], { n: 4 });
    f.warp((x, y, z, d) => d + (o.falt ?? 0.0036) * (buegel(y, 0.5, 0.06) + 0.9 * buegel(y, e + 0.04, 0.05) + 0.5 * buegel(y, 0.9, 0.05)) * Math.sin(y * 160 + z * 40 + x * 30 + noise(x * 15, y * 15, z * 15) * 2.2)); o.form?.(f, s);
    m.add(f, { tone: tn, st: st0[k], bones: B, h: 0.0062, tris: o.tris ?? 290, sharp: 6 }); const l = st(tn, { bones: B, tone: tn > 0.4 ? T.ink : o.linie ?? T.mid }), A = (y, w) => amBein(s, y, w);
      if (o.falt !== 0) linien(m, f, [[[A(0.875, 60), A(0.85, 10), A(0.83, -40)], 0.0028], [[A(0.9, 30), A(0.8, 5), A(0.68, 0)], 0.0022], [[A(0.55, -60), A(0.535, 0), A(0.55, 60)], 0.0026], [[A(0.5, -75), A(0.487, -20), A(0.5, 40)], 0.0028], [[A(0.462, -40), A(0.45, 20), A(0.468, 75)], 0.0024], [[A(0.52, 130), A(0.5, 180), A(0.515, 230)], 0.0026], [[A(0.47, 140), A(0.455,
      175), A(0.46, 215)], 0.0022], [[A(e + 0.075, -50), A(e + 0.062, 10), A(e + 0.078, 60)], 0.0026], [[A(e + 0.045, -70), A(e + 0.036, -10), A(e + 0.05, 45)], 0.0024], [[A(e + 0.06, 130), A(e + 0.045, 180), A(e + 0.058, 225)], 0.0022], [[A(0.42, 80), A(0.3, 88), A(e + 0.02, 90)], 0.0018]], l); o.je?.(f, S, s, A, l); }
}
/** Schuhe. art 'spitz' oder 'stiefel'. o: lang, spitze, curl, gloss, st, schnuer false, je(f, S, s) */
function schuhe(m, tone, art = 'spitz', o = {}) {
  for (const [S, s] of SIDES) { const B = 'foot' + S, x = 0.087 * s, f = new Form(0.02), t = 0.018 * s, L = o.lang ?? 0.15, hoch = art === 'stiefel';
    if (hoch) f.tube([[x, 0.3, -0.008, 0.047], [x, 0.2, -0.012, 0.044], [x, 0.1, -0.014, 0.043]], { n: 3 }); else f.tube([[x, 0.115, -0.012, 0.036], [x, 0.075, -0.012, 0.037]], { n: 2 });
    f.cone([x, 0.045, -0.03], [x + t * 0.5, 0.05, 0.05], 0.037, 0.036).cone([x + t * 0.5, 0.045, 0.05], [x + t, 0.034, L], 0.036, o.spitze ?? 0.021); if (o.curl) f.tube([[x + t, 0.034, 0.14, 0.022], [x + t * 1.1, 0.045, 0.19, 0.016], [x + t * 1.2, 0.09, 0.205, 0.009], [x + t * 1.1, 0.105, 0.18, 0.005]], { n: 4 });
    f.box([x, -0.05, 0.05], [0.2, 0.062, 0.3], 0.001, { cut: true, k: 0.003 }); m.add(f, { tone, st: o.st ?? 'leder.rund', gloss: o.gloss ?? 0.45, bones: hoch ? [B, 'shin' + S] : B, h: 0.0058, tris: o.tris ?? 270 });
    const so = [[-0.034, -0.062], [-0.036, 0.0], [-0.029, 0.04], [-0.037, 0.08], [-0.03, 0.12], [-0.012, L + 0.014], [0.012, L + 0.014], [0.034, 0.115], [0.038, 0.07], [0.031, 0.03], [0.034, -0.05], [0, -0.076]].map(([a, b]) => [a * s, b]); m.at([x + t * 0.4, 0.007, 0], [90, 0, 0], () => m.add(K.prism(so, 0.013, 0.003), { tone: T.ink, bones: B }));
      if (!hoch) m.add(K.box(0.055, 0.02, 0.05, 0.004), { tone: T.ink, bones: B }, [x, 0.012, -0.04]);
    const l = st(tone, { bones: B }), hell = { ...l, tone: tone > 0.4 ? T.ink : T.light }; linien(m, f, [[[[x - 0.05, 0.05, 0.075], [x + t, 0.1, 0.085], [x + 0.055, 0.05, 0.075]], 0.0024], [[[x - 0.04, 0.06, 0.1], [x + t, 0.1, 0.108], [x + 0.05, 0.055, 0.1]], 0.0018], [[[x - 0.05, 0.075, -0.02], [x - 0.04, 0.05, 0.02], [x - 0.036, 0.03, 0.05]], 0.0018], [[[x + 0.05, 0.075,
      -0.02], [x + 0.045, 0.05, 0.02], [x + 0.05, 0.03, 0.05]], 0.0018]], l);
    for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.4, q = [x + t * 0.8 + Math.sin(a) * 0.06, 0.02, 0.085 + Math.cos(a) * (L - 0.06)]; m.stroke(f, [q, add(q, [0, 0.007, -0.002])], 0.002, { ...hell, even: true }); }
    if (o.schnuer !== false) { for (let i = 0; i < 4; i++) { const z = 0.02 + i * 0.013, y = 0.14 - i * 0.012; m.stroke(f, [[x - 0.018 + t * 0.4, y, z], [x + 0.018 + t * 0.4, y, z + 0.009]], 0.0028, { ...l, tone: o.band ?? T.paper, even: true });
      } if (o.schleife !== 0) for (const k of [1, -1]) m.add(K.tube([[x + t * 0.3, 0.1, 0.022, 0.002], [x + t * 0.3 + 0.022 * k, 0.1, 0.03, 0.0026], [x + t * 0.3 + 0.034 * k, 0.082, 0.032, 0.0016]], 3, { n: 0 }), { tone: o.band ?? T.paper, bones: B, line: 0.4 }); }
    o.je?.(f, S, s, x, t); }
}

// --- Hände. Handraum wie in tools/modell/figuren.mjs: Handgelenk im Ursprung, Finger nach -z, Handrücken nach +y ---
/** Ring um eine Achse d */
const reif = (m, c, d, R, r, mat, n = 10, seg = 4) => { const a = norm(cross(Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], d)), b = cross(d, a); m.add(K.tube(Array.from({ length: n + 1 }, (_, i) => { const g = i / n * 6.28319; return [...add(c, add(mul(a, Math.cos(g) * R), mul(b, Math.sin(g) * R))), typeof r === 'function' ? r(i) : r];
  }), seg, { n: 0, open: true, up: d }), mat); };
/** Fleischform. teil: 'teller' nur die Handfläche mit Fingeransätzen, 0…4 nur dieser Finger, sonst alles. mehr: Aufschlag für Handschuhe, bis: offene Finger enden dort, nur: ohne Handteller ab diesem Anteil des ersten Glieds */
function handForm(Q, s, R, o = {}) {
  const f = new Form(0.012), d = o.mehr ?? 0, ein = typeof o.teil === 'number'; if (!o.nur && !ein) f.box([0, -0.002, -0.045], [0.031 + d, 0.0115 + d, 0.036 + d], 0.011, { k: 0.01 }).ball([-0.018 * s, -0.009, -0.03], [0.018 + d, 0.013 + d, 0.026], { k: 0.012 }).ball([0.021 * s, -0.008, -0.026], [0.011 + d, 0.009 + d, 0.022], { k: 0.01 }).cone([0, 0, 0.012], [0, 0, -0.02],
    0.0195 + d, 0.022 + d, { k: 0.016 });
  Q.forEach(([p, q, r], i) => { if (ein && o.teil !== i) return; const u = R * (i ? (i === 4 ? 0.88 : 1) : 1.12) + d, h = mix(p, q, 0.5), e = mix(q, r, 0.52), a = { k: i ? 0.006 : 0.012 };
    if (o.teil === 'teller') f.cone(p, mix(p, q, 0.1), u * 1.06, u * 0.98, a); else if (o.bis) { f.cone(p, mix(p, q, o.bis), u * 1.06, u, a); return; } else if (o.nur) f.cone(mix(p, q, o.nur), q, u * 0.92, u * 0.92, { k: 0 }); else f.cone(p, h, u * 1.05, u * 0.9, a).cone(h, q, u * 0.9, u * 0.92, { k: 0.003 });
    if (o.teil !== 'teller') f.ball(q, u * 1.03, { k: 0.004 }).cone(q, e, u * 0.9, u * 0.82, { k: 0.002 }).ball(e, u * 0.9, { k: 0.003 }).cone(e, r, u * 0.82, u * 0.68, { k: 0.002 });
    if (i && !o.nur && !ein) f.ball(add(p, [0, 0.0055, 0]), [0.0082 + d, 0.006, 0.0086], { k: 0.006 }).cone(add(p, [0, 0.0088, 0.004]), [p[0] * 0.4, 0.0092, -0.022], 0.0024, 0.0016, { k: 0.007 }); });
  return f;
}
/** Hand im Handraum bauen. s: 1 rechts, -1 links; bone(finger, glied) und palm sind Knochennamen; fein: 1 für die Figur, über 1 für die eigenen Hände */
export function hand(m, s, art, bone, palm, fein = 1) {
  const Q = fingerJoints(s), alle = [palm, ...Q.flatMap((_, i) => [bone(i, 0), bone(i, 1)])], nah = fein > 1, up = [0, 1, 0], hq = nah ? 0.0027 : 0.0041, mat = (tone, o) => ({ tone, bones: alle, h: hq, sharp: 6, err: nah ? 0.035 : 0.12, ...o });
  // Handteller und Finger sind eigene Teile, so spannt sich beim Beugen keine Haut zwischen den Fingern
  const fleisch = (tone, R, tris, o, x = {}, rau = 0) => { const g = teil => { const f = handForm(Q, s, R, { ...x, teil }); return rau ? f.rough(rau, 130) : f; };
    if (!x.nur) m.add(g('teller'), mat(tone, { ...o, bones: palm, tris: tris * 0.44 })); Q.forEach((_, i) => m.add(g(i), mat(tone, { ...o, bones: x.bis ? [palm, bone(i, 0)] : [palm, bone(i, 0), bone(i, 1)], tris: tris * (x.nur ? 0.2 : x.bis ? 0.07 : 0.115) }))); };
  const quer = (c, w, h, z = 0) => [add(c, [-w, h * 0.55, z]), add(c, [0, h * 1.2, 0]), add(c, [w, h * 0.55, z])];
  const gelenke = (f, tone, R) => Q.forEach(([p, q, r], i) => { const l = st(tone, { bones: [bone(i, 0), bone(i, 1)] }), e = mix(q, r, 0.52); for (const k of nah ? [-0.0032, 0, 0.0032] : [-0.0015, 0.0022]) m.stroke(f, quer(add(q, [0, 0, k]), R * 0.8, R, k * 0.6), 0.0013, l);
    if (nah) for (const k of [-0.0012, 0.0016]) m.stroke(f, quer(add(e, [0, 0, k]), R * 0.62, R, 0), 0.0011, l); if (nah && i) for (const c of [mix(p, q, 0.3), q, e]) m.stroke(f, quer(c, R * 0.7, -R, 0), 0.0012, l); });
  const teller = (f, tone) => { const l = st(tone, { bones: palm }), y = -0.03; linien(m, f, [[[[-0.03 * s, y, -0.055], [-0.008 * s, y, -0.05], [-0.004 * s, y, -0.02], [-0.012 * s, y, -0.004]], 0.0018], [[[-0.024 * s, y, -0.066], [0.004 * s, y, -0.056], [0.024 * s, y, -0.04]], 0.0016], [[[0.03 * s, y, -0.062], [0.012 * s, y, -0.066], [-0.006 * s, y, -0.078]], 0.0016]], l); };
  /** Fingernagel: gewölbte Platte, dunkler Rand am Bett */
  const naegel = (tone, R, o = {}) => Q.forEach(([, q, r], i) => { if (o.ohne?.includes(i)) return; const d = norm(sub(r, q)), x = norm(cross(d, up)), n = cross(x, d), u = R * (i ? (i === 4 ? 0.88 : 1) : 1.12), c = add(r, add(mul(d, -0.0015), mul(n, u * 0.6))), pos = [], nrm = [], idx = [], L = o.lang ?? 0.0062;
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { pos.push(...add(c, add(mul(x, a * u * 0.56), add(mul(d, b * L), mul(n, u * (a ? -0.16 : 0.1) - (b > 0 ? u * 0.16 : 0)))))); nrm.push(...norm(add(n, mul(x, a * 0.6)))); }
    for (const k of [0, 1, 3, 4]) idx.push(k, k + 4, k + 3, k, k + 1, k + 4); m.add({ pos, nrm, idx }, { tone: o.je?.[i] ?? tone, gloss: 0.5, bones: bone(i, 1), line: 0.5 });
    m.stroke(null, [add(c, add(mul(x, -u * 0.6), mul(d, -L * 0.7))), add(c, add(mul(n, u * 0.1), mul(d, -L * 1.15))), add(c, add(mul(x, u * 0.6), mul(d, -L * 0.7)))], 0.0013, { n, tone: T.ink, under: T.grey, bones: bone(i, 1), even: true }); });
  const krallen = (tone, l, R) => Q.forEach(([, q, r], i) => { const d = norm(sub(r, q)), o = (a, y) => add(r, add(mul(d, a * l), [0, y * l, 0])); m.add(K.tube([[...o(-0.16, 0.02), R * 0.62], [...o(0.25, 0.06), R * 0.56], [...o(0.66, -0.06), R * 0.32], [...o(1, -0.3), 0.0005]], nah ? 7 : 5, { n: nah ? 2 : 0 }), { tone, gloss: 0.5, bones: bone(i, 1), st: 'horn.rund',
    line: 0.7 }); });
  const adern = (f, tone) => linien(m, f, [[[[0.004 * s, 0.03, 0.0], [0.008 * s, 0.03, -0.022], [0.0, 0.03, -0.04], [0.002 * s, 0.03, -0.062]], 0.0019], [[[0.008 * s, 0.03, -0.022], [0.018 * s, 0.03, -0.04], [0.017 * s, 0.03, -0.06]], 0.0015], [[[0.0, 0.03, -0.04], [-0.012 * s, 0.03, -0.05], [-0.017 * s, 0.03, -0.066]], 0.0014]], { tone: tone > 0.4 ? T.dark : T.mid,
    under: tone, bones: palm });
  const ringAm = (i, u, r, o) => { const [p, q] = Q[i], c = mix(p, q, u), d = norm(sub(q, p)); reif(m, c, d, r, 0.0016, { tone: T.light, gloss: 1, bones: bone(i, 0), line: 0.7, ...o }, nah ? 14 : 8); return [c, d]; };

  if (art === 'knochen') {
    const kn = { tone: T.white, st: 'knochen.rund', gloss: 0 }, sg = nah ? 8 : 4, wurz = new Form(0.004); for (const [x, z, a] of [[-0.016, -0.006, 9.5], [-0.004, -0.007, 9], [0.009, -0.006, 9.5], [-0.011, 0.006, 8], [0.004, 0.006, 8.5]]) wurz.ball([x * s, 0, z], [a / 1000, 0.0072, 0.0085], { k: 0.002 });
      wurz.ball([-0.023 * s, -0.004, -0.008], [0.009, 0.008, 0.009], { k: 0.003 });
    m.add(wurz, { ...kn, bones: palm, h: nah ? 0.0024 : 0.0034, tris: 130 * fein ** 2 + 40 }); const rohr = (a, b, r0, r1, B) => { const d = sub(b, a), P = u => add(a, mul(d, u));
      m.add(K.tube([[...P(0), r0 * 0.7], [...P(0.08), r0], [...P(0.24), r0 * 0.72], [...P(0.5), r1 * 0.68], [...P(0.8), r1 * 0.74], [...P(0.93), r1], [...P(1), r1 * 0.7]], sg, { n: nah ? 2 : 0 }), { ...kn, bones: B, line: 0.8 }); };
    Q.forEach(([p, q, r], i) => { const e = mix(q, r, 0.54); if (i) rohr([p[0] * 0.55, 0, -0.012], add(p, [0, 0, 0.005]), 0.0062, 0.007, palm); rohr(add(p, mul(norm(sub(q, p)), 0.001)), sub(q, mul(norm(sub(q, p)), 0.002)), 0.0072, 0.0064, bone(i, 0)); rohr(q, e, 0.0062, 0.0053, bone(i, 1));
      m.add(K.tube([[...mix(q, r, 0.57), 0.005], [...mix(q, r, 0.72), 0.0034], [...mix(q, r, 0.9), 0.0038], [...r, 0.0014]], sg, { n: 0 }), { ...kn, bones: bone(i, 1), line: 0.8 }); });
    ringAm(3, 0.45, 0.0058, { tone: T.mid }); for (const [a, b, B] of [[[0.006 * s, 0.006, -0.004], [0.008 * s, 0.0075, -0.05], palm], [[-0.012 * s, 0.005, -0.012], [-0.022 * s, 0.006, -0.07], palm]]) m.add(K.tube([[...a, 0.0022], [...add(mix(a, b, 0.5), [0.003 * s, 0.002, 0]), 0.0012], [...b, 0.0022]], 5, { n: nah ? 3 : 1 }), { ...blut, bones: B, line: 0.4 }); return null;
  }
  if (art === 'handschuh') { // Ratte: gestrickte Halbfinger, darunter Pfoten mit Krallen
    const f = handForm(Q, s, 0.0084, { nur: 0.55 }); fleisch(T.grey, 0.0084, 330 * fein, { st: 'fell.rund' }, { nur: 0.55 }); gelenke(f, T.grey, 0.0084); krallen(T.paper, 0.017, 0.0084);
      const g = handForm(Q, s, 0.0084, { mehr: 0.0018, bis: 0.72 }); fleisch(T.light, 0.0084, 440 * fein, { st: 'strick.rund' }, { mehr: 0.0018, bis: 0.72 }); Q.forEach(([p, q], i) => { const d = norm(sub(q, p)), u = 0.0084 * (i ? (i === 4 ? 0.88 : 1) : 1.12) + 0.0024;
      reif(m, mix(p, q, 0.74), d, u, k => 0.0019 + 0.0005 * (k % 2), { tone: T.paper, bones: bone(i, 0), line: 0.6 }, nah ? 10 : 6, nah ? 5 : 3); });
    for (const [x, z, l] of [[0.012, -0.05, 0.014], [-0.02, -0.03, 0.012], [0.02, -0.02, 0.016]]) m.add(K.tube([[x * s, 0.0125, z, 0.0009], [(x + 0.004) * s, 0.019, z + 0.004, 0.0009], [(x + 0.009) * s, 0.015, z + l, 0.0005]], 3, { n: nah ? 3 : 0 }), { tone: T.paper, bones: palm, line: 0 });
      if (nah) flicken(m, g, [-0.006 * s, 0.03, -0.034], 0.021, 0.02, 0.3, { tone: T.dark, st: 'karo.rund', bones: palm }); return g;
  }
  if (art === 'haut') { // Metzger: dicke, behaarte Finger, ein Daumen im Verband, ein blauer Nagel
    const R = 0.0099, f = handForm(Q, s, R, { mehr: 0 }); fleisch(T.light, R, 820 * fein, { st: 'adern.rund' }); gelenke(f, T.light, R); teller(f, T.light); adern(f, T.light); naegel(T.paper, R, { je: { 2: T.coal }, ohne: [0] });
    const [, dq, dr] = Q[0], dd = norm(sub(dr, dq)); for (let i = 0; i < 4; i++) reif(m, mix(dq, dr, 0.2 + i * 0.25), norm(add(dd, [0.12 * (i % 2 ? 1 : -1), 0, 0])), R * 1.12, 0.0036, { tone: T.white, st: 'verband.rund', bones: bone(0, 1), line: 0.6 }, nah ? 10 : 6, nah ? 5 : 3); m.add(K.ball(R * 1.02, 7), { ...blut, bones: bone(0, 1), line: 0.5 }, dr);
    for (let i = 0; i < (nah ? 26 : 10); i++) { const k = 1 + i % 4, [p, q] = Q[k], c = i < 8 * (nah ? 2 : 1) ? add(mix(p, q, 0.25 + 0.3 * Math.abs(noise(i, 2, 7))), [0.004 * noise(i, 5, 1), R * 0.95, 0]) : [(0.022 * noise(i * 1.7, 1, 1)) * s + 0.006 * s, 0.013, -0.02 - 0.03 * Math.abs(noise(i * 2.1, 9, 2))];
      zotte(m, c, [0.004 * noise(i, 1, 9) + 0.003 * s, 0.0025, -0.009], 0.0007, { tone: T.ink, bones: i < 8 * (nah ? 2 : 1) ? bone(k, 0) : palm, line: 0 }); }
    ringAm(3, 0.32, R * 1.02, { tone: T.mid }); naht(m, f, [[0.02 * s, 0.03, -0.012], [0.008 * s, 0.03, -0.028], [0.012 * s, 0.03, -0.044]], nah ? 6 : 4, 0.0022, rot({ bones: palm, len: 0.0042, faden: T.ink })); return f;
  }
  if (art === 'leder') { // Doktor: Handschuhe mit Ziernähten, Schnalle, abgewetzte Spitzen
    const R = 0.0094, f = handForm(Q, s, R); fleisch(T.coal, R, 820 * fein, { st: 'leder.rund', gloss: 0.35 }); gelenke(f, T.coal, R); const l = st(T.coal, { bones: palm });
      for (const x of [-0.017, 0, 0.017]) naht(m, f, [[x * s, 0.03, -0.068], [x * s * 0.9, 0.03, -0.048], [x * s * 0.75, 0.03, -0.028]], nah ? 7 : 4, 0.0018, { ...l, len: 0.0022, faden: T.light }); teller(f, T.coal);
    Q.forEach(([p, q, r], i) => { const sd = [R * 1.1 * (i === 4 ? 0.88 : 1), 0, 0]; for (const k of [1, -1]) m.stroke(f, [add(p, mul(sd, k)), add(q, mul(sd, k)), add(r, mul(sd, k * 0.8))], 0.0015, { ...l, bones: [bone(i, 0), bone(i, 1)] });
      m.add(K.tube([[...mix(q, r, 0.62), R * 0.86], [...mix(q, r, 0.86), R * 0.8], [...add(r, mul(norm(sub(r, q)), 0.004)), R * 0.5]], nah ? 9 : 6, { n: 0 }), { tone: T.dark, st: 'leder.rund', gloss: 0.5, bones: bone(i, 1), line: 0.6 }); });
    reif(m, [0, 0, 0.002], [0, 0, 1], 0.0225, 0.0036, { tone: T.dark, bones: palm, st: 'leder.rund' }, 14, 5); m.add(K.box(0.013, 0.004, 0.011, 0.001), { tone: T.light, gloss: 0.9, bones: palm }, [0, 0.026, 0.002]); return f;
  }
  if (art === 'kralle') { // Bär: Plüschpfote mit Nähten, Ballen aus Leder und echten Krallen
    const R = 0.0108, f = handForm(Q, s, R).rough(0.0011, 130); fleisch(T.grey, R, 860 * fein, { st: 'fell.rund' }, {}, 0.0011); krallen(T.paper, 0.03, R); const l = st(T.grey, { bones: palm }); naht(m, f, [[0.034 * s, 0.002, 0.004], [0.037 * s, 0.003, -0.03], [0.035 * s, 0.003, -0.066]], nah ? 9 : 5, 0.0022, { ...l, len: 0.0045 });
      naht(m, f, [[-0.004 * s, 0.03, -0.004], [0.002 * s, 0.03, -0.034], [-0.002 * s, 0.03, -0.066]], nah ? 8 : 5, 0.0024, { ...l, len: 0.0052, x: nah, faden: T.ink });
    Q.forEach(([p, q, r], i) => { m.stroke(f, quer(q, R * 0.8, R), 0.0016, st(T.grey, { bones: [bone(i, 0), bone(i, 1)] })); if (i) m.add(K.ball([0.0068, 0.0032, 0.0078], nah ? 9 : 6), { tone: T.dark, st: 'leder.rund', bones: bone(i, 1), line: 0.6 }, add(mix(q, r, 0.55), [0, -R * 0.78, 0])); });
      m.add(K.ball([0.02, 0.0055, 0.017], nah ? 12 : 8), { tone: T.dark, st: 'leder.rund', bones: palm, line: 0.7 }, [0.004 * s, -0.0115, -0.042]);
    for (const [x, z] of [[0.012, -0.018], [0.017, -0.014], [0.0145, -0.023]]) m.add(K.ball(0.0052, 6), { tone: T.white, bones: palm, line: 0.6 }, [x * s, 0.0135, z]); return f;
  }
  if (art === 'wolf') { // Graf: schmale Pranke, lange Krallen, Siegelring
    const R = 0.0088, f = handForm(Q, s, R); fleisch(T.dark, R, 780 * fein, { st: 'fell.rund' }); gelenke(f, T.dark, R); krallen(T.light, 0.034, R); for (let i = 0; i < (nah ? 24 : 9); i++) { const x = 0.026 * noise(i * 1.3, 2, 2) * s, z = 0.004 - 0.05 * Math.abs(noise(i * 2.7, 4, 1));
      zotte(m, [x, 0.0125 - x * x * 5, z], [x * 0.2, 0.004, -0.019], 0.0032, { tone: i % 2 ? T.coal : T.mid, bones: palm, line: 0.6 }); }
    const [c, d] = ringAm(3, 0.4, R * 1.06, { tone: T.paper }), n = norm(cross(cross(d, up), d)); m.add(K.tube([[...add(c, mul(n, R * 0.95)), 0.0044], [...add(c, mul(n, R * 1.2)), 0.0058], [...add(c, mul(n, R * 1.42)), 0.004]], nah ? 8 : 6, { n: 0 }), { tone: T.ink, gloss: 1, bones: bone(3, 0), line: 0.7 }); return f;
  }
  if (art === 'clown') { // Clown: zu weiße Handschuhe, eine geplatzte Fingerkuppe, Knopf am Gelenk
    const R = 0.0096, f = handForm(Q, s, R); fleisch(T.white, R, 820 * fein, { st: 'tuch.rund' }); const l = st(T.white, { bones: palm }); for (const x of [-0.016, 0, 0.016]) m.stroke(f, [[x * s, 0.03, -0.068], [x * s * 0.95, 0.03, -0.05], [x * s * 0.8, 0.03, -0.026]], 0.0032, l);
      Q.forEach(([, q], i) => { for (const k of [-0.0015, 0.0025]) m.stroke(f, quer(add(q, [0, 0, k]), R * 0.8, R, 0), 0.0014, { ...l, bones: [bone(i, 0), bone(i, 1)] }); }); teller(f, T.white);
    const [, q, r] = Q[1], d = norm(sub(r, q)); m.add(K.tube([[...mix(q, r, 0.7), R * 0.8], [...mix(q, r, 0.95), R * 0.84], [...add(r, mul(d, 0.006)), R * 0.5]], nah ? 9 : 6, { n: 0 }), { tone: T.grey, st: 'haut.rund', bones: bone(1, 1), line: 0.6 });
      for (let i = 0; i < 5; i++) { const a = i * 1.257, v = [Math.cos(a) * R, Math.sin(a) * R, 0]; zotte(m, add(mix(q, r, 0.72), mul(v, 0.86)), add(mul(d, 0.006), mul(v, 0.35)), 0.0028, { tone: T.white, bones: bone(1, 1), line: 0.6 }, 0); } naegel(T.coal, R * 0.96, { ohne: [0, 2, 3, 4], lang: 0.007 });
    reif(m, [0, 0, 0.004], [0, 0, 1], 0.0215, 0.0038, { tone: T.white, bones: palm }, 14, 5); m.add(K.ball([0.0062, 0.003, 0.0062], 8), { tone: T.ink, gloss: 0.8, bones: palm }, [0, 0.0265, 0.004]); return f;
  }
  // Glubsch: schmutzige Binden, darunter schauen die Kuppen und lange Nägel heraus
  const R = 0.009, f = handForm(Q, s, R); fleisch(T.paper, R, 780 * fein, { st: 'verband.rund' }); const l = st(T.paper, { bones: palm }); for (let i = 0; i < 6; i++) { const z = 0.002 - i * 0.0145;
    m.stroke(f, [[-0.045, 0.002, z - 0.008], [0, 0.03, z], [0.045, 0.002, z - 0.011 * (i % 2 ? 1 : -1)]], 0.0021, l); if (nah) m.stroke(f, [[-0.045, -0.006, z - 0.01], [0, -0.03, z - 0.004 * (i % 2 ? 1 : -1)], [0.045, -0.006, z]], 0.0018, l); }
  Q.forEach(([p, q, r], i) => { for (const u of nah ? [0.25, 0.5, 0.75] : [0.35, 0.7]) reif(m, mix(p, q, u), norm(add(norm(sub(q, p)), [0.22 * (i % 2 ? 1 : -1), 0, 0])), R * (i === 4 ? 0.9 : 1.0), 0.0014, { tone: T.white, bones: bone(i, 0), line: 0.5 }, 7, 3);
    m.add(K.tube([[...mix(q, r, 0.6), R * 0.86], [...mix(q, r, 0.85), R * 0.8], [...add(r, mul(norm(sub(r, q)), 0.005)), R * 0.45]], nah ? 9 : 6, { n: 0 }), { tone: T.grey, st: 'haut.rund', bones: bone(i, 1), line: 0.6 }); }); naegel(T.light, R, { lang: 0.0095 });
  m.add(K.tube([[0.02 * s, 0.009, -0.012, 0.005], [0.036 * s, 0.004, -0.002, 0.005], [0.04 * s, -0.02, 0.008, 0.0046], [0.036 * s, -0.042, 0.004, 0.0036]], 4, { n: nah ? 4 : 2, flat: [1.2, 0.22], up: [1, 0, 0] }), { tone: T.paper, st: 'verband.rund', bones: palm }); return f;
}
const haende = (m, art, lean = 0) => { for (const [S, s] of SIDES) m.at([0.525 * s, 0.995, lean * 0.7], handFrame(s), 1, () => hand(m, -s, art, (i, j) => `f${S}${i}${j ? 'b' : 'a'}`, 'hand' + S, 0.5)); };

/** Ton, der um Punkte herum dunkler wird: [[Ort, Radius, Stärke], …], links und rechts gleich */
const schatten = (t, P) => v => { let k = 1; for (const [p, r, a] of P) { const d = ((Math.abs(v[0]) - Math.abs(p[0])) ** 2 + (v[1] - p[1]) ** 2 + (v[2] - p[2]) ** 2) / (r * r); if (d < 6) k -= a * Math.exp(-d); } return Math.max(t * k, Math.min(t, 0.37)); };

function ratte() {
  const l = 0.035, m = model({ lean: l, eyes: [[0.034, 1.63, 0.108], [-0.034, 1.63, 0.108]], tail: [[0, 0.95, -0.08], [0.02, 0.72, -0.2], [0.05, 0.4, -0.3], [0.02, 0.12, -0.48], [-0.12, 0.05, -0.68]], mehr: { wOhrL: ['head', [0.05, 1.68, 0.025], [0.085, 1.735, 0.02]], wOhrR: ['head', [-0.05, 1.68, 0.025], [-0.085, 1.735, 0.02]], wRockL: ['hips', [0.055, 0.98, -0.07], [0.05,
    0.5, -0.14]], wRockR: ['hips', [-0.055, 0.98, -0.07], [-0.05, 0.47, -0.14]], wSchal: ['chest', [0.03, 1.4, l + 0.075], [0.04, 1.16, l + 0.09]], wUhr: ['spine', [0.062, 1.075, 0.085], [0.064, 1.0, 0.09]] } });
  // Schädel mit langer Schnauze, tiefen Augenhöhlen und eingefallenen Backen
  const f = new Form(0.03);
  f.ball([0, 1.635, 0.045], [0.065, 0.072, 0.084]).ball([0, 1.6, 0.09], [0.052, 0.05, 0.06]).tube([[0, 1.598, 0.12, 0.045], [0, 1.588, 0.18, 0.031], [0, 1.576, 0.245, 0.02]], { k: 0.03 });
  f.mirror(q => q.ball([0.042, 1.588, 0.095], [0.026, 0.02, 0.034], { k: 0.018 }).ball([0.046, 1.566, 0.1], [0.02, 0.014, 0.03], { cut: true, k: 0.014 }).cone([0.013, 1.655, 0.125], [0.058, 1.656, 0.098], 0.0125, 0.0085, { k: 0.01 }).ball([0.035, 1.629, 0.124], [0.0225, 0.021, 0.024], { cut: true, k: 0.007 }).ball([0.013, 1.572, 0.225], [0.016, 0.014, 0.024],
    { k: 0.012 }).cone([0.012, 1.612, 0.16], [0.016, 1.598, 0.215], 0.006, 0.005, { k: 0.008 }));
  f.tube([[0, 1.44, l - 0.01, 0.034], [0, 1.52, l, 0.036], [0, 1.59, 0.04, 0.045]], { k: 0.03 }).rough(0.0014, 60);
  const E_ = [[0.034, 1.63, 0.118], 0.024, 0.42]; m.add(f, { tone: schatten(T.grey, [E_, [[0.045, 1.565, 0.1], 0.022, 0.3]]), st: 'fell.rund', bones: [H, 'neck', 'chest'], h: 0.0043, tris: 1000 });
  const jaw = new Form(0.02).tube([[0, 1.565, 0.055, 0.03], [0, 1.545, 0.13, 0.022], [0, 1.543, 0.195, 0.012]]); m.add(jaw, { tone: T.mid, st: 'fell.rund', bones: J, h: 0.0045, tris: 200 });
  m.add(K.tube([[0, 1.563, 0.08, 0.016], [0, 1.559, 0.15, 0.013], [0, 1.557, 0.192, 0.006]], 7, { n: 2 }), { tone: T.ink, bones: J, line: 0 }); m.add(K.tube([[0, 1.566, 0.1, 0.006], [0.002, 1.567, 0.15, 0.0085], [0.004, 1.562, 0.196, 0.0075], [0.008, 1.55, 0.21, 0.004]], 7, { n: 2, flat: [1, 0.45] }), { tone: T.light, gloss: 0.6, st: 'haut.rund', bones: J, line: 0.6 });
  m.add(K.ball([0.0148, 0.0122, 0.0112], 10), { tone: T.ink, gloss: 0.8, bones: H }, [0, 1.584, 0.262]); for (const s of [1, -1]) m.add(K.ball([0.003, 0.0038, 0.002], 6), { tone: T.mid, bones: H, line: 0 }, [0.0062 * s, 1.5815, 0.2715]);
  for (const s of [1, -1]) {
    m.add(K.tube(s > 0 ? [[0.005, 1.568, 0.243, 0.0056], [0.0055, 1.545, 0.248, 0.0053], [0.0062, 1.518, 0.243, 0.003]] : [[-0.005, 1.568, 0.243, 0.0056], [-0.005, 1.552, 0.247, 0.0055], [-0.0035, 1.543, 0.247, 0.0022]], 6, { flat: [1, 0.6], n: 2 }), { tone: T.paper, st: 'horn.rund', gloss: 0.3, bones: H, line: 0.7 });
    gebiss(m, [[0.013 * s, 1.563, 0.228], [0.0235 * s, 1.567, 0.18], [0.035 * s, 1.568, 0.132]], [0, -1, 0], s > 0 ? 'ssbs-s' : 's-ssbs', 0.013, 0.0036, H); gebiss(m, [[0.007 * s, 1.552, 0.19], [0.015 * s, 1.555, 0.15], [0.021 * s, 1.558, 0.112]], [0, 1, 0], s > 0 ? 'fs-ss' : 'fssb-', 0.0105, 0.0032, J);
    // Ohr: dünn, eingerissen, Adern schimmern durch
    const poly = Array.from({ length: 17 }, (_, i) => { const a = i / 17 * 6.283 - 1.9, r = 0.056 * (1 + 0.1 * Math.sin(a * 2)) * (i === 7 ? 0.6 : i === 11 ? 0.72 : s < 0 && i === 5 ? 0.5 : 1); return [Math.cos(a) * r * 0.86, Math.sin(a) * r + 0.034]; }), O = { bones: 'wOhr' + (s > 0 ? 'L' : 'R') };
    m.at([0.052 * s, 1.678, 0.025], [-8, 28 * s, -30 * s], () => { m.add(K.prism(poly, 0.008, 0.003), { tone: T.grey, st: 'fell.rund', ...O }); m.add(blatt(poly.map(p => [p[0] * 0.74, p[1] * 0.76 + 0.006])), { tone: T.dark, st: 'adern.flach', ...O, line: 0 }, [0, 0, 0.005]); const a = { bones: O.bones, tone: T.ink, under: T.dark };
      for (const [x, k] of [[-0.018, 0], [0, 1], [0.017, 0]]) { m.stroke(null, [[x * 0.4, 0.004, 0.006], [x * 0.9, 0.03, 0.006], [x * 1.3, 0.062, 0.006]], 0.0022, a);
      m.stroke(null, [[x * 0.9, 0.03, 0.006], [x * 0.9 + 0.008, 0.042, 0.006], [x + 0.011, 0.056, 0.006]], 0.0014, a); } if (s > 0) for (const q of [0.003, 0.011]) reif(m, [0.034 + q * 0.4, 0.05 - q, 0.001], [0, 1, 0.3], 0.006, 0.0011, { tone: T.paper, gloss: 1, ...O, line: 0.6 }, 8, 3); });
    auge(m, s > 0 ? 'L' : 'R', [0.034 * s, 1.63, 0.108], 0.0178, { dir: [0.22, 0], pupil: s > 0 ? 13 : 8, iris: s > 0 ? 36 : 26, farbe: s > 0 ? 0.62 : 0.8, tone: s > 0 ? T.white : 0.8, lid: T.mid, st: 'haut.rund', auf: s > 0 ? 26 : 14, unten: 34, neig: 14, adern: 6 });
    for (let i = 0; i < 5; i++) m.add(K.tube([[0.017 * s, 1.576 + (i % 3) * 0.006, 0.226 - i * 0.006, 0.0012], [(0.06 + i * 0.008) * s, 1.588 + i * 0.011, 0.236, 0.0009], [(0.12 + i * 0.006) * s, 1.562 + i * 0.022, 0.214, 0.0003]], 3, { n: 3 }), { tone: T.ink, bones: H, line: 0 });
    linien(m, f, [[[[0.012 * s, 1.606, 0.24], [0.022 * s, 1.612, 0.19], [0.03 * s, 1.606, 0.155]], 0.0026], [[[0.02 * s, 1.6, 0.15], [0.04 * s, 1.594, 0.14], [0.058 * s, 1.604, 0.11]], 0.0032], [[[0.022 * s, 1.595, 0.155], [0.042 * s, 1.586, 0.14], [0.058 * s, 1.592, 0.115]], 0.002], [[[0.052 * s, 1.632, 0.11], [0.062 * s, 1.636, 0.092], [0.068 * s, 1.646, 0.075]], 0.0022],
      [[[0.052 * s, 1.628, 0.108], [0.064 * s, 1.626, 0.09], [0.069 * s, 1.63, 0.07]], 0.0018], [[[0.018 * s, 1.655, 0.14], [0.036 * s, 1.668, 0.12], [0.056 * s, 1.662, 0.1]], 0.0034], [[[0.03 * s, 1.58, 0.14], [0.043 * s, 1.57, 0.115], [0.05 * s, 1.572, 0.085]], 0.0028]], st(T.grey));
    for (let i = 0; i < 14; i++) zotte(m, [(0.05 + 0.006 * noise(i, s, 1)) * s, 1.608 - i * 0.0075, 0.066 - (i % 2) * 0.02 - i * 0.004], [(0.017 + 0.012 * noise(i, s, 4)) * s, -0.024 - 0.012 * noise(i, 3, s), -0.012 + 0.012 * noise(i, s, 8)], 0.0062, { tone: i % 3 ? T.grey : T.mid, st: 'fell.rund', bones: i > 9 ? 'neck' : H, line: 0.6 }, 0.06);
  }
  for (let i = 0; i < 6; i++) m.stroke(f, [[-0.014, 1.611 + i * 0.004, 0.206 - i * 0.012], [0, 1.625 + i * 0.004, 0.206 - i * 0.012], [0.014, 1.611 + i * 0.004, 0.206 - i * 0.012]], 0.0022, st(T.grey));
    for (let i = 0; i < 9; i++) zotte(m, [(i - 4) * 0.009, 1.703 - Math.abs(i - 4) * 0.002, 0.034 - (i % 3) * 0.02], [(i - 4) * 0.008, 0.034 - Math.abs(i - 4) * 0.004, -0.026], 0.0085, { tone: i % 2 ? T.mid : T.dark, bones: H, line: 0.7 });
  naht(m, f, [[-0.012, 1.7, 0.07], [-0.03, 1.668, 0.115], [-0.056, 1.6, 0.115], [-0.05, 1.585, 0.12]], 8, 0.0026, st(T.grey, { len: 0.0052 }));
  // Weste, Hemdbrust, zerlumpter Frack
  const v = torso([[1.0, 0.078, 0.06], [1.1, 0.083, 0.064, l * 0.3], [1.23, 0.1, 0.073, l * 0.6], [1.36, 0.1, 0.062, l]], { lean: l }); m.add(v, { tone: T.light, st: 'karo.rumpf', bones: TORSO, h: 0.0075, tris: 300 });
  const L = st(T.light, { bones: TORSO }); m.stroke(v, [[0.004, 1.36, 0.14], [0.005, 1.2, 0.14], [0.004, 1.0, 0.1]], 0.003, { ...L, even: true }); for (const [i, y] of [1.27, 1.21, 1.15, 1.09, 1.03].entries()) if (i !== 2) knopf(m, v, [-0.004, y, 0.13], 0.0072, { bones: TORSO, tone: i === 3 ? T.paper : T.ink });
    else { m.stroke(v, [[-0.004, y, 0.13], [-0.008, y - 0.012, 0.13], [0, y - 0.022, 0.13]], 0.0016, L); }
  for (const s of [1, -1]) { m.stroke(v, [[0.022 * s, 1.085, 0.12], [0.042 * s, 1.08, 0.11], [0.06 * s, 1.086, 0.09]], 0.0034, L); m.stroke(v, [[0.02 * s, 1.0, 0.1], [0.03 * s, 1.02, 0.1], [0.05 * s, 1.03, 0.1]], 0.0024, L); }
  const c = torso([[1.0, 0.092, 0.072], [1.1, 0.096, 0.077, l * 0.3], [1.23, 0.115, 0.086, l * 0.6], [1.37, 0.115, 0.072, l]], { shoulder: [0.115, 1.378, 0.044], lean: l, fold: 0.0025 });
  c.prism([[0, 0.93], [0.075, 0.96], [0.042, 1.13], [0.058, 1.24], [0.034, 1.43], [-0.034, 1.43], [-0.058, 1.24], [-0.042, 1.13], [-0.075, 0.96]], 0.12, { p: [0, 0, 0.15], cut: true, k: 0.004 }); const C = { bones: TORSO }, sc = st(T.coal, { ...C, tone: T.mid }); m.add(c, { tone: T.coal, st: 'fischgrat.rumpf', ...C, h: 0.0066, tris: 440 });
  for (const s of [1, -1]) {
    m.add(K.sheet((u, w) => { const y = 1.39 - w * 0.25, q = c.snap([(0.036 + 0.03 * Math.sin(w * 3) + u * 0.038 * Math.sin(Math.min(1, w * 1.6) * 2.4 + 0.5) * (w > 0.4 && w < 0.52 ? 0.55 : 1)) * s, y, 0.13])[0]; return add(q, [0, 0, 0.006 + u * 0.004]); }, 2, 8, 0.005), { tone: T.dark, st: 'tuch.flach', ...C });
    linien(m, c, [[[um(1.36, 62 * s), um(1.31, 50 * s), um(1.26, 58 * s)], 0.0028], [[um(1.12, 80 * s), um(1.1, 55 * s), um(1.13, 40 * s)], 0.0028], [[um(1.09, 100 * s), um(1.075, 70 * s), um(1.095, 45 * s)], 0.0022], [[um(1.2, 95 * s), um(1.1, 92 * s), um(1.0, 95 * s)], 0.002], [[um(1.34, 120 * s), um(1.26, 135 * s), um(1.12, 160 * s)], 0.0024]], sc);
    skirt(m, s > 0 ? 42 : -178, s > 0 ? 178 : -42, [[1.03, 0.097, 0.077, 0], [0.9, 0.112, 0.1, -0.012], [0.7, 0.115, 0.14, -0.035], [s > 0 ? 0.52 : 0.47, 0.09, 0.15, -0.06]], { tone: T.coal, st: 'fischgrat.rumpf', bones: ['hips', 'wRock' + (s > 0 ? 'L' : 'R')] }, { rag: 0.045, nu: 13, nv: 4, waves: 2.5, lines: 4 });
  }
  m.stroke(c, [[0, 1.42, -0.1], [0.002, 1.2, -0.12], [0, 1.0, -0.12]], 0.0026, { ...sc, even: true }); for (const s of [1, -1]) knopf(m, c, [0.03 * s, 1.02, -0.12], 0.0085, { ...C, tone: T.light }); flicken(m, c, um(1.27, -150), 0.05, 0.055, 0.2, { tone: T.grey, st: 'leinen.flach', ...C });
  // Schal aus grober Wolle, ein Ende hängt lose
  const WO = ['neck', 'chest']; for (let i = 0; i < 2; i++) m.add(K.tube([[-0.05, 1.45 - i * 0.02, l + 0.02, 0.018], [0, 1.43 - i * 0.022, l + 0.058, 0.02], [0.05, 1.45 - i * 0.02, l + 0.02, 0.018], [0.03, 1.46, l - 0.045, 0.017], [-0.03, 1.46, l - 0.045, 0.017], [-0.05, 1.45 - i * 0.02, l + 0.02, 0.018]], 6, { n: 2 }), { tone: i ? T.paper : T.light, st: 'strick.rund',
    bones: WO });
  const sch = (u, w) => [0.03 + (u - 0.5) * 0.052 + 0.012 * Math.sin(w * 5), 1.42 - w * 0.27, l + 0.078 + 0.022 * Math.sin(w * 3) + 0.004 * Math.sin(u * 9)]; m.add(K.sheet(sch, 3, 8, 0.007), { tone: T.paper, st: 'strick.flach', bones: ['chest', 'wSchal'] });
    for (const w of [0.32, 0.4, 0.78, 0.86]) m.stroke(null, [0, 0.25, 0.5, 0.75, 1].map(u => add(sch(u, w), [0, 0, 0.0062])), 0.0085, st(T.paper, { bones: ['chest', 'wSchal'], even: true })); for (let i = 0; i < 6; i++) zotte(m, sch((i + 0.5) / 6, 0.99), [0.004 * noise(i, 1, 1), -0.022 - 0.006 * noise(i, 2, 1), 0.002], 0.0032, { tone: T.paper, bones: 'wSchal', line: 0.5 }, 0);
  aermel(m, T.coal, { r: [0.041, 0.03, 0.028], lean: l, st: 'fischgrat.arm', cuff: { tone: T.dark, st: 'tuch.arm', knopf: T.light, zahl: 2, hemd: T.paper, faden: 4 }, je: (f_, S, s, A) => { if (s < 0) flicken(m, f_, A(0.5, 190), 0.042, 0.05, 0.6, { tone: T.dark, st: 'kordel.flach', bones: ['arm' + S, 'fore' + S] });
    else naht(m, f_, [A(0.24, 30), A(0.32, 10), A(0.4, 24)], 6, 0.0022, st(T.coal, { bones: 'arm' + S, tone: T.light, len: 0.006 })); } });
  haende(m, 'handschuh', l);
  beine(m, T.dark, { r: [0.054, 0.037, 0.034], st: 'nadel.bein', end: 0.13, linie: T.ink, je: (f_, S, s, A) => { if (s > 0) flicken(m, f_, A(0.53, 5), 0.05, 0.058, -0.15, { tone: T.light, st: 'leinen.flach', bones: ['leg' + S, 'shin' + S] });
    for (let i = 0; i < 6; i++) { const a = i * 60 * G; zotte(m, [0.085 * s + Math.sin(a) * 0.033, 0.135, -0.008 + Math.cos(a) * 0.033], [Math.sin(a) * 0.004, -0.02 - 0.008 * noise(i, s, 2), Math.cos(a) * 0.004], 0.006, { tone: T.dark, bones: 'shin' + S, line: 0.6 }, 0); } } });
  // Schuhe: am linken ist die Kappe auf, zwei Zehen mit Krallen schauen heraus
  schuhe(m, T.coal, 'spitz', { lang: 0.17, spitze: 0.017, je: (f_, S, s, x, t) => { if (s < 0) return; for (const [k, z] of [[-0.011, 0.178], [0.003, 0.187], [0.015, 0.176]]) { m.add(K.tube([[x + t + k * 0.8, 0.032, z - 0.03, 0.0085], [x + t + k, 0.034, z - 0.008, 0.0085], [x + t + k, 0.028, z, 0.005]], 6, { n: 0 }), { tone: T.light, st: 'haut.rund', bones: 'foot' + S,
    line: 0.7 }); m.add(K.tube([[x + t + k, 0.033, z - 0.004, 0.0036], [x + t + k, 0.028, z + 0.011, 0.0022], [x + t + k, 0.02, z + 0.016, 0.0004]], 4, { n: 0 }), { tone: T.paper, bones: 'foot' + S, line: 0.6 }); } m.stroke(f_, [[x - 0.03, 0.03, 0.14], [x + t, 0.08, 0.142], [x + 0.045, 0.03, 0.138]], 0.006, st(T.coal, { bones: 'foot' + S, tone: T.ink })); } });
  // Nackter Schwanz mit Ringen, darin eine zugeschnappte Mausefalle
  const TB = ['tail0', 'tail1', 'tail2', 'tail3'], t = [[0, 0.95, -0.07, 0.021], [0.02, 0.72, -0.2, 0.017], [0.05, 0.4, -0.3, 0.013], [0.02, 0.12, -0.48, 0.0095], [-0.12, 0.05, -0.68, 0.005], [-0.2, 0.06, -0.76, 0.0015]]; m.add(K.tube(t, 6, { n: 4 }), { tone: T.light, st: 'schuppen.rund', bones: ['hips', ...TB] });
  m.at([-0.065, 0.066, -0.6], [0, 52, 4], () => { const F = { bones: 'tail3' }; m.add(K.box(0.06, 0.009, 0.034, 0.002), { tone: T.light, st: 'holz.rund', ...F }, [0, -0.012, 0]);
    m.add(K.tube([[-0.024, -0.006, 0.013, 0.0016], [0.004, 0.012, 0.0135, 0.0016], [0.008, 0.012, 0, 0.0016], [0.004, 0.012, -0.0135, 0.0016], [-0.024, -0.006, -0.013, 0.0016]], 4, { n: 1 }), { tone: T.paper, gloss: 1, ...F, line: 0.6 }); m.add(K.tube([[-0.024, -0.005, -0.012, 0.0038], [-0.024, -0.005, 0.012, 0.0038]], 5), { tone: T.mid, gloss: 0.8, ...F, line: 0.6 });
    m.add(K.ball([0.006, 0.004, 0.006], 6), { ...blut, ...F, line: 0 }, [0.008, 0.008, 0]); });
  // Taschenuhr mit stehendem Zeiger, Käfer in der Brusttasche, kleine Ratte im Frack, abgetrennte Hand
  kette(m, [[-0.02, 1.15, 0.092], [0.02, 1.108, 0.1], [0.062, 1.085, 0.088]], 0.0026, 11, { bones: TORSO }); m.at([0.064, 1.03, 0.0925], [0, 26, -6], () => uhr(m, 0.0185, 'wUhr')); kette(m, [[0.062, 1.085, 0.088], [0.064, 1.068, 0.091], [0.064, 1.05, 0.092]], 0.0024, 4, { bones: 'wUhr' });
  m.stroke(c, [um(1.245, 27), um(1.243, 36), um(1.248, 45)], 0.0048, { ...sc, tone: T.light, even: true }); { const [q, n] = c.snap(um(1.262, 36)); krabbler(m, add(q, mul(n, 0.001)), n, [0.3, 1, 0], 0.024, TORSO, 'kaefer');
    m.add(K.sheet((u, w) => add(c.snap(um(1.247 + w * 0.022 * (1 - Math.abs(u - 0.4)), 40 + u * 7))[0], mul(n, 0.004)), 2, 2, 0.002), { tone: T.white, ...C, line: 0.6 }); }
  m.at([-0.088, 1.01, 0.052], [0, -42, 0], () => { const R = { bones: ['hips'] }, k = new Form(0.008).ball([0, 0.012, 0], [0.0165, 0.017, 0.017]).cone([0, 0.01, 0.01], [0, 0.004, 0.03], 0.0095, 0.004).tube([[0, -0.02, -0.004, 0.017], [0, 0, 0, 0.0145]]); m.add(k, { tone: T.mid, st: 'fell.rund', ...R, h: 0.0036, tris: 120 });
    m.add(K.ball(0.0034, 6), { tone: T.ink, gloss: 1, ...R, line: 0 }, [0, 0.005, 0.034]); for (const s of [1, -1]) { m.add(K.ball([0.0085, 0.0095, 0.0025], 6), { tone: T.light, ...R, line: 0.7 }, [0.014 * s, 0.026, -0.004]); m.add(K.ball(0.0034, 6), { tone: T.white, gloss: 1, ...R, line: 0.6 }, [0.0085 * s, 0.016, 0.0135]);
    m.add(K.ball(0.0015, 5), { tone: T.ink, ...R, line: 0 }, [0.009 * s, 0.016, 0.0166]); m.add(K.tube([[0.008 * s, -0.008, 0.016, 0.004], [0.0085 * s, -0.013, 0.022, 0.0028]], 4), { tone: T.light, ...R, line: 0.6 }); } m.add(K.tube([[-0.026, -0.016, 0.012, 0.0042], [0, -0.0185, 0.021, 0.0042], [0.026, -0.016, 0.012, 0.0042]], 5, { n: 2 }), { tone: T.dark, ...R }); });
  m.at([0.112, 0.975, 0.062], [0, 30, 14], () => stummelhand(m, T.paper, ['hips'])); m.at([-0.045, 1.72, 0.01], [0, 0, 0], () => nagel(m, [0, -0.01, 0], [-0.4, 1, 0.1], 0.03));
  // Aas am Maul, Bissloch in der Seite, Kratzer
  klecks(m, f, [[[0.022, 1.575, 0.24], 0.012], [[-0.02, 1.57, 0.2], 0.014]], [H]); klecks(m, jaw, [[[0, 1.54, 0.2], 0.012]], [J]); faeden(m, [[0.012, 1.538, 0.195, 0.045], [-0.008, 1.535, 0.18, 0.03], [0.0062, 1.524, 0.2455, 0.03]], J);
  kratzer(m, f, [0.02, 1.692, 0.085], [0.058, 1.65, 0.075], 0.0034, [0.0075, 0.004, 0], [H]); wunde(m, c, [-0.11, 1.17, 0.045], 0.032, 0.056, TORSO, { rippen: 4, rand: T.dark }); klecks(m, c, [[[-0.115, 1.09, 0.03], 0.024], [[0.09, 1.33, 0.09], 0.015]], TORSO); klecks(m, v, [[[-0.026, 1.06, 0.13], 0.014]], TORSO);
  for (const [u, w, r] of [[0.35, 0.3, 0.014], [0.7, 0.6, 0.018]]) { const S_ = spritzer(w * 9 + 1), pos = [], nrm = []; for (const [x, y] of S_.P) { pos.push(...add(sch(Math.max(0.04, Math.min(0.96, u + x * r / 0.052)), Math.min(0.98, w - y * r / 0.27)), [0, 0, 0.0048])); nrm.push(0, 0, 1); } m.add({ pos, nrm, idx: S_.I }, { ...blut, bones: ['chest', 'wSchal'], line: 0 }); }
  return m;
}

function metzger() {
  const m = model({ eyes: [[0.04, 1.642, 0.083], [-0.04, 1.642, 0.083]], mehr: { wOhrL: ['head', [0.06, 1.715, 0.02], [0.112, 1.69, 0.04]], wOhrR: ['head', [-0.06, 1.715, 0.02], [-0.112, 1.69, 0.04]], wHand: ['hips', [0.118, 0.945, 0.088], [0.12, 0.85, 0.095]], wBand: ['hips', [0, 1.03, -0.112], [0, 0.86, -0.125]] } }), HA = T.light;
  const f = new Form(0.03);
  f.ball([0, 1.65, 0.02], [0.077, 0.088, 0.088]).ball([0, 1.585, 0.04], [0.07, 0.058, 0.066]).tube([[0, 1.608, 0.07, 0.05], [0, 1.6, 0.13, 0.037], [0, 1.598, 0.158, 0.036]], { k: 0.025 });
  f.mirror(q => q.ball([0.054, 1.563, 0.04], [0.028, 0.04, 0.042], { k: 0.022 }).cone([0.015, 1.668, 0.104], [0.068, 1.684, 0.068], 0.0135, 0.0105, { k: 0.012 }).ball([0.042, 1.643, 0.1], [0.024, 0.021, 0.024], { cut: true, k: 0.008 }).ball([0.054, 1.606, 0.078], [0.021, 0.013, 0.02], { k: 0.014 }).tube([[0.026, 1.6, 0.13, 0.006], [0.05, 1.585, 0.1, 0.007], [0.062, 1.555,
    0.075, 0.005]], { cut: true, k: 0.008 }));
  f.tube([[0, 1.42, 0, 0.043], [0, 1.5, 0.002, 0.042], [0, 1.58, 0.01, 0.05]], { k: 0.03 }).ball([0, 1.602, 0.194], [0.05, 0.05, 0.022], { cut: true, k: 0.004 }).ball([0, 1.562, 0.128], [0.036, 0.007, 0.03], { cut: true, k: 0.005 }).rough(0.0012, 45); for (const y of [1.46, 1.485]) f.torus([0, y, 0.002], 0.046, 0.0015, { cut: true, k: 0.005, rot: [10, 0, 0] });
  m.add(f, { tone: schatten(HA, [[[0.042, 1.643, 0.095], 0.026, 0.42], [[0.05, 1.58, 0.1], 0.016, 0.25], [[0, 1.56, 0.12], 0.02, 0.35]]), st: 'borsten.rund', bones: [H, 'neck', 'chest'], h: 0.0046, tris: 1180 });
  const sn = new Form(0.006).cyl([0, 1.6, 0.172], 0.036, 0.009, 0.006, { rot: [82, 0, 0] }).ball([0.0135, 1.602, 0.187], [0.0065, 0.011, 0.012], { cut: true }).ball([-0.0135, 1.602, 0.187], [0.0065, 0.011, 0.012], { cut: true }); m.add(sn, { tone: T.grey, st: 'haut.rund', gloss: 0.25, bones: H, h: 0.003, tris: 210 });
  for (const s of [1, -1]) { m.add(K.ball([0.0066, 0.011, 0.003], 8), { tone: T.ink, bones: H, line: 0 }, [0.0135 * s, 1.602, 0.175]); linien(m, sn, [[[[0.03 * s, 1.625, 0.18], [0.034 * s, 1.6, 0.18], [0.028 * s, 1.576, 0.18]], 0.002], [[[0.004 * s, 1.63, 0.18], [0.012 * s, 1.621, 0.185], [0.024 * s, 1.618, 0.18]], 0.0018], [[[0.004 * s, 1.57, 0.18], [0.013 * s, 1.582, 0.185],
    [0.024 * s, 1.582, 0.18]], 0.0018]], st(T.grey)); }
  const jaw = new Form(0.02).tube([[0.045, 1.55, 0.03, 0.022], [0.028, 1.532, 0.09, 0.021], [0, 1.528, 0.115, 0.021], [-0.028, 1.532, 0.09, 0.021], [-0.045, 1.55, 0.03, 0.022]]).ball([0, 1.535, 0.06], [0.036, 0.018, 0.045]).ball([0, 1.512, 0.05], [0.042, 0.016, 0.04]); m.add(jaw, { tone: HA, st: 'borsten.rund', bones: J, h: 0.0046, tris: 300 });
  m.add(K.ball([0.037, 0.009, 0.04], 10), { tone: T.ink, bones: J, line: 0 }, [0, 1.552, 0.082]); m.add(K.tube([[0, 1.553, 0.07, 0.014], [0.003, 1.557, 0.105, 0.015], [0.006, 1.552, 0.128, 0.01]], 7, { n: 2, flat: [1, 0.4] }), { tone: T.grey, st: 'haut.rund', gloss: 0.6, bones: J, line: 0.6 });
  gebiss(m, [[0.039, 1.569, 0.09], [0.022, 1.57, 0.127], [0, 1.57, 0.136], [-0.022, 1.57, 0.127], [-0.039, 1.569, 0.09]], [0, -1, 0.05], 'mbmgm-mbm', 0.0135, 0.0054, H); gebiss(m, [[0.034, 1.549, 0.092], [0.02, 1.547, 0.124], [0, 1.547, 0.131], [-0.02, 1.547, 0.124], [-0.034, 1.549, 0.092]], [0, 1, 0.05], 'bm-mmb-m', 0.0095, 0.005, J);
  for (const s of [1, -1]) {
    m.add(K.tube(s > 0 ? [[0.031, 1.545, 0.103, 0.0078], [0.046, 1.562, 0.127, 0.0064], [0.05, 1.594, 0.13, 0.0008]] : [[-0.031, 1.545, 0.103, 0.0078], [-0.045, 1.56, 0.126, 0.0066], [-0.048, 1.572, 0.128, 0.0045]], 6, { n: 2 }), { tone: T.paper, st: 'horn.rund', gloss: 0.4, bones: J });
    auge(m, s > 0 ? 'L' : 'R', [0.04 * s, 1.642, 0.083], s > 0 ? 0.0178 : 0.0148, { dir: [0.06, 0], pupil: s > 0 ? 8 : 12, iris: s > 0 ? 24 : 34, farbe: s > 0 ? 0.78 : 0.56, adern: s > 0 ? 8 : 4, lid: s > 0 ? T.grey : T.mid, st: 'haut.rund', auf: s > 0 ? 34 : 8, unten: s > 0 ? 36 : 24, neig: 16 });
    // Schlappohr mit Kerben, links eine Viehmarke, rechts ein Biss
    const O = { bones: ['wOhr' + (s > 0 ? 'L' : 'R')] }; m.add(K.sheet((u, v) => { const w = 0.043 * Math.sin(Math.min(1, v * 1.25 + 0.2) * 2.3) * (1 - v * v * 0.65), x = (u - 0.5) * 2 * w;
      return [(0.055 + v * 0.055 + (v > 0.6 ? (v - 0.6) * 0.02 : 0)) * s, 1.71 + 0.05 * Math.sin(v * 2.6) - v * v * 0.055 + (u > 0.7 && v > 0.5 && v < 0.75 ? -0.012 : 0), 0.02 + x + v * 0.03 - 0.015 * Math.cos(u * 3.1)]; }, 5, 7, 0.007), { tone: HA, st: 'adern.rund', ...O });
    linien(m, f, [[[[0.062 * s, 1.662, 0.1], [0.04 * s, 1.671, 0.11], [0.014 * s, 1.655, 0.12]], 0.005], [[[0.024 * s, 1.622, 0.11], [0.042 * s, 1.613, 0.1], [0.06 * s, 1.623, 0.085]], 0.0028], [[[0.028 * s, 1.614, 0.115], [0.044 * s, 1.604, 0.105], [0.062 * s, 1.613, 0.085]], 0.0022], [[[0.03 * s, 1.608, 0.13], [0.052 * s, 1.588, 0.105], [0.064 * s, 1.556, 0.08]], 0.0036],
      [[[0.056 * s, 1.645, 0.1], [0.068 * s, 1.65, 0.08], [0.074 * s, 1.66, 0.06]], 0.0022], [[[0.056 * s, 1.64, 0.1], [0.07 * s, 1.637, 0.08], [0.076 * s, 1.64, 0.055]], 0.002], [[[0.045 * s, 1.535, 0.06], [0.03 * s, 1.52, 0.08], [0.012 * s, 1.512, 0.09]], 0.0024], [[[0.05 * s, 1.52, 0.04], [0.03 * s, 1.503, 0.06], [0.01 * s, 1.498, 0.06]], 0.002]], st(HA));
  }
  m.at([0.1, 1.71, 0.062], [6, 24, -8], () => { m.add(K.prism([[-0.014, -0.02], [0.014, -0.02], [0.014, 0.008], [0.006, 0.016], [-0.006, 0.016], [-0.014, 0.008]], 0.0024, 0.0008), { tone: T.white, bones: 'wOhrL' }, [0, -0.012, 0]); schrift(m, null, '13', [0, -0.02, 0.0016], 0.015, { bones: 'wOhrL' });
    m.add(K.ball([0.0036, 0.0036, 0.002], 6), { tone: T.ink, bones: 'wOhrL', line: 0 }, [0, -0.001, 0.002]); });
  for (let i = 0; i < 4; i++) m.stroke(f, [[-0.034 + i * 0.003, 1.697 + i * 0.01, 0.1], [0, 1.69 + i * 0.011, 0.11], [0.034 - i * 0.003, 1.699 + i * 0.01, 0.1]], 0.0026, st(HA)); for (let i = 0; i < 4; i++) m.stroke(f, [[-0.022, 1.632 - i * 0.008, 0.14 + i * 0.006], [0, 1.639 - i * 0.008, 0.15 + i * 0.006], [0.022, 1.632 - i * 0.008, 0.14 + i * 0.006]], 0.0026, st(HA));
    for (let i = 0; i < 10; i++) zotte(m, [0.018 * noise(i, 2, 1), 1.733 - 0.004 * (i % 3), -0.03 + 0.03 * noise(i, 1, 4)], [0.016 * noise(i, 5, 5), 0.018, -0.006], 0.0016, { tone: T.ink, bones: H, line: 0 });
  // Beil im Schädel, der Knochen ringsum gesplittert
  m.at([0.022, 1.742, -0.006], [0, 78, 24], () => {
    m.add(K.prism([[-0.055, -0.035], [0.055, -0.03], [0.062, 0.0], [0.05, 0.04], [0.02, 0.043], [0.014, 0.036], [0.008, 0.044], [-0.05, 0.045]], 0.008, 0.003), { tone: T.paper, st: 'blech.flach', gloss: 0.8, bones: H }); m.stroke(null, [[-0.05, -0.016, 0.0045], [0.055, -0.012, 0.0045]], 0.0024, st(T.paper));
    m.add(K.tube([[-0.05, 0.02, 0, 0.0095], [-0.1, 0.03, 0, 0.008], [-0.17, 0.028, 0, 0.0095], [-0.18, 0.027, 0, 0.007]], 7, { n: 2 }), { tone: T.mid, st: 'holz.rund', bones: H }); for (const x of [-0.07, -0.12, -0.15]) m.add(K.ball(0.0035, 5), { tone: T.paper, bones: H, line: 0 }, [x, 0.027, 0.0085]);
  });
  for (const [x, z, l] of [[0.01, 0.075, 0.05], [0.026, 0.07, 0.085], [0.04, 0.055, 0.04]]) m.stroke(f, [[x, 1.728, z], [x + 0.004, 1.728 - l * 0.5, z + 0.03], [x + 0.002, 1.728 - l, z + 0.035]], 0.0075, rot());
    for (const [x, z, a] of [[0.0, 0.05, 1], [0.05, 0.03, -1], [0.012, -0.05, 1]]) m.stroke(f, [[x, 1.74, z], [x + 0.012 * a, 1.73, z + 0.012], [x + 0.008 * a, 1.72, z + 0.026]], 0.0026, st(HA));
  // Hemd mit Metzgerstreifen, offener Kragen, blutige Schürze
  const B_ = { bones: TORSO }, b = torso([[0.98, 0.09, 0.075, 0.006], [1.07, 0.1, 0.09, 0.012], [1.18, 0.108, 0.085, 0.006], [1.3, 0.12, 0.078], [1.38, 0.11, 0.06]], { shoulder: [0.125, 1.378, 0.05], fold: 0.003 }); m.add(b, { tone: T.paper, st: 'nadel.rumpf', ...B_, h: 0.0072, tris: 620 }); const L = st(T.paper, B_);
  linien(m, b, [[[um(1.38, 60), um(1.33, 80), um(1.27, 86)], 0.0028], [[um(1.38, -60), um(1.33, -80), um(1.27, -86)], 0.0028], [[um(1.36, 170), um(1.25, 178), um(1.06, 180)], 0.0026], [[um(1.12, 100), um(1.09, 130), um(1.1, 160)], 0.0028], [[um(1.1, -100), um(1.08, -130), um(1.095, -160)], 0.0028], [[um(1.07, 110), um(1.055, 140), um(1.06, 165)], 0.0022]], L);
  for (const s of [1, -1]) m.add(K.sheet((u, v) => [(0.012 + u * 0.05 + v * 0.01) * s, 1.412 - v * 0.05 * (1 - u * 0.55) + u * 0.02, 0.062 - u * 0.03 + v * 0.018 * (1 - u)], 3, 2, 0.005), { tone: T.paper, st: 'nadel.flach', bones: ['chest', 'neck'] });
  const AP = ['chest', 'spine', 'hips', 'legL', 'legR']; m.add(K.sheet((u, v) => { const a = (u - 0.5) * (1.7 + 0.9 * Math.min(1, v * 1.6)), y = 1.3 - v * 0.62, r = v < 0.45 ? 0.1 + 0.018 * Math.sin(v * 6) : 0.112 + (v - 0.45) * 0.05, w = v < 0.3 ? 0.55 + v * 1.5 : 1;
    return [Math.sin(a * w) * (r + 0.012), y + (v > 0.99 ? 0.012 * Math.sin(u * 26) : 0), Math.cos(a * w) * (r - 0.004) + 0.012 + 0.008 * v * Math.sin(u * 17)]; }, 13, 9, 0.006), { tone: T.white, st: 'leinen.flach', bones: AP });
  const schuerze = (a, y, e = 0) => { const v = (1.3 - y) / 0.62, r = v < 0.45 ? 0.1 + 0.018 * Math.sin(v * 6) : 0.112 + (v - 0.45) * 0.05, W_ = (1.7 + 0.9 * Math.min(1, v * 1.6)) * (v < 0.3 ? 0.55 + v * 1.5 : 1), u = Math.max(0, Math.min(1, 0.5 + a / W_)); return [Math.sin(a) * (r + 0.0165 + e), y, Math.cos(a) * (r + 0.0005 + e) + 0.0125 + 0.008 * v * Math.sin(u * 17)];
    }, au = (P, w, o = {}) => { const a = P[1][0]; m.stroke(null, P.map(([x, y]) => schuerze(x, y)), w, { n: [Math.sin(a), 0, Math.cos(a)], lift: 0.0016, tone: T.ink, under: T.white, bones: AP, ...o }); };
  for (const [P, w] of [[[[-0.5, 1.02], [-0.46, 0.9], [-0.52, 0.76]], 0.003], [[[0.62, 1.0], [0.66, 0.88], [0.6, 0.73]], 0.003], [[[0.1, 0.92], [0.14, 0.82], [0.08, 0.71]], 0.0024], [[[-0.9, 1.0], [-0.86, 0.86], [-0.92, 0.75]], 0.0026], [[[0.95, 1.0], [0.92, 0.88], [0.98, 0.76]], 0.0026], [[[-0.3, 1.28], [0, 1.284], [0.3, 1.28]], 0.0022], [[[-0.42, 1.04], [-0.38, 0.99],
    [-0.45, 0.94]], 0.0026]]) au(P, w); for (let i = 0; i < 17; i++) { const a = -0.98 + i * 0.122; au([[a, 0.712], [a + 0.05, 0.712]], 0.002, { even: true }); }
  // Schürzentasche mit Einkaufszettel und Bratenthermometer
  { const T_ = (u, v) => schuerze(-0.82 + u * 0.62, 0.985 - v * 0.1 - 0.008 * Math.sin(u * 3.1) * (1 - v), 0.006), n = [-0.48, 0, 0.88]; m.add(K.sheet(T_, 4, 2, 0.004), { tone: T.white, st: 'leinen.flach', bones: ['hips', 'legR'] });
    for (const [a, c] of [[[0.05, 0.04], [0.05, 0.95]], [[0.05, 0.95], [0.95, 0.95]], [[0.95, 0.95], [0.95, 0.04]]]) for (let i = 0; i < 6; i++) { const q = k => T_(a[0] + (c[0] - a[0]) * (i + k) / 6, a[1] + (c[1] - a[1]) * (i + k) / 6); m.stroke(null, [q(0.1), q(0.65)], 0.002, { n, lift: 0.003, even: true, tone: T.ink, under: T.white, bones: ['hips', 'legR'] }); }
    m.at(add(T_(0.7, 0.1), [0, 0, -0.003]), [-4, -30, 7], () => { const Z = { bones: ['hips'] }; m.add(K.prism([[-0.014, -0.02], [0.014, -0.02], [0.013, 0.036], [0.004, 0.034], [-0.004, 0.038], [-0.014, 0.035]], 0.0012, 0.0003), { tone: T.white, ...Z });
      for (let i = 0; i < 5; i++) m.stroke(null, [[-0.01, 0.029 - i * 0.006, 0.001], [0.001, 0.0295 - i * 0.006, 0.001], [0.009 - (i % 3) * 0.004, 0.029 - i * 0.006, 0.001]], 0.0014, { ...Z, even: true }); m.stroke(null, [[-0.012, 0.0235, 0.0014], [0.01, 0.0225, 0.0014]], 0.0022, rot(Z)); });
    m.at(add(T_(0.25, 0.1), [0, 0, 0]), [-6, -40, -6], () => { m.add(K.tube([[0, -0.02, 0, 0.0016], [0, 0.03, 0, 0.0016]], 4), { tone: T.light, gloss: 1, bones: ['hips'] });
      m.add(K.tube([[0, 0.04, -0.003, 0.0125], [0, 0.04, 0.002, 0.0125]], 10), { tone: T.paper, gloss: 0.6, bones: ['hips'] }); m.stroke(null, [[0, 0.04, 0.0025], [0.006, 0.047, 0.0025]], 0.0016, { bones: 'hips', even: true }); }); }
  for (const s of [1, -1]) m.add(K.tube([[0.05 * s, 1.3, 0.1, 0.0065], [0.055 * s, 1.4, 0.052, 0.0065], [0.03 * s, 1.44, -0.03, 0.0065], [0, 1.44, -0.05, 0.0065]], 4, { n: 3, flat: [1, 0.5] }), { tone: T.paper, st: 'leinen.rund', bones: ['chest', 'neck'] });
  for (const s of [1, -1]) { m.add(K.tube([[0.004 * s, 1.03, -0.118, 0.004], [0.034 * s, 1.052, -0.13, 0.008], [0.044 * s, 1.03, -0.13, 0.008], [0.006 * s, 1.026, -0.12, 0.003]], 4, { n: 2, flat: [1.2, 0.35] }), { tone: T.paper, bones: 'wBand' });
    m.add(K.tube([[0.004 * s, 1.03, -0.12, 0.005], [0.018 * s, 0.95, -0.13, 0.007], [0.026 * s, 0.87 + 0.03 * s, -0.126, 0.008]], 4, { n: 2, flat: [1.3, 0.25] }), { tone: T.paper, st: 'leinen.flach', bones: 'wBand' }); }
  // Gürtel mit Haken, Messerscheide, Beute
  m.add(K.torus(0.116, 0.011, 20, 5), { tone: T.coal, st: 'leder.rund', gloss: 0.4, bones: ['hips', 'spine'] }, [0, 1.02, 0.008]); m.add(K.prism([[-0.021, -0.017], [0.021, -0.017], [0.021, 0.017], [-0.021, 0.017]], 0.008, 0.002, [[[-0.013, -0.01], [0.013, -0.01], [0.013, 0.01], [-0.013, 0.01]]]), { tone: T.light, gloss: 0.8, bones: 'hips' }, [0, 1.02, 0.13]);
    m.add(K.tube([[-0.002, 1.02, 0.134, 0.0022], [0.02, 1.02, 0.137, 0.0016]], 4), { tone: T.paper, gloss: 1, bones: 'hips', line: 0.5 });
  m.add(K.tube([[0.1, 1.01, 0.06, 0.003], [0.112, 0.97, 0.065, 0.003], [0.108, 0.94, 0.075, 0.003], [0.112, 0.925, 0.092, 0.003], [0.12, 0.94, 0.1, 0.001]], 5, { n: 2 }), { tone: T.paper, gloss: 0.8, bones: 'hips' }); m.at([0.118, 0.928, 0.088], [0, 20, 8], () => stummelhand(m, T.white, ['wHand']));
  m.at([-0.115, 0.93, 0.05], [0, -60, 4], () => { const S_ = { bones: ['hips', 'legR'] }; m.add(K.box(0.034, 0.13, 0.014, 0.005), { tone: T.dark, st: 'leder.flach', ...S_ });
    for (const x of [-0.013, 0.013]) for (let i = 0; i < 6; i++) m.stroke(null, [[x, 0.05 - i * 0.019, 0.0072], [x, 0.04 - i * 0.019, 0.0072]], 0.002, { ...S_, tone: T.paper, under: T.dark, even: true });
    for (const [x, h] of [[-0.007, 0.065], [0.009, 0.045]]) { m.add(K.tube([[x, 0.06, 0, 0.0065], [x, 0.065 + h, 0, 0.0072]], 6), { tone: T.mid, st: 'holz.flach', bones: 'hips' }); m.add(K.ball(0.0022, 5), { tone: T.paper, bones: 'hips', line: 0 }, [x, 0.085, 0.0065]); } });
  // Aufgekrempelte Ärmel, darunter behaarte Unterarme: links ein Herz für Mama, rechts eine frische Naht
  aermel(m, T.paper, { r: [0.047, 0.039, 0.034], bis: 0.5, st: 'nadel.arm', naht: 1, tris: 270 });
  for (const [S, s] of SIDES) {
    const F = { bones: ['arm' + S, 'fore' + S] }, a = new Form(0.02).tube([0.42, 0.52, 0.64, 0.8, 0.92, 1].map((t, i) => [...amArm(s, t, 0, 0), [0.031, 0.034, 0.0375, 0.032, 0.0265, 0.0255][i]]), { n: 3 }); m.add(a, { tone: HA, st: 'borsten.arm', ...F, h: 0.0058, tris: 200 }); const l = st(HA, F), A = (t, w) => amArm(s, t, w);
    m.at([amArm(s, 0.5, 0, 0)[0], amArm(s, 0.5, 0, 0)[1], 0], [0, 0, 45 * s], () => m.add(K.lathe([[0.036, 0.018], [0.045, 0.014], [0.047, 0.002], [0.044, -0.004], [0.046, -0.012], [0.042, -0.02], [0.03, -0.018]], 12), { tone: T.paper, st: 'nadel.arm', ...F }));
    linien(m, a, [[[A(0.6, 80), A(0.75, 60), A(0.92, 40)], 0.0024], [[A(0.62, -60), A(0.76, -30), A(0.9, -20)], 0.0022], [[A(0.94, -60), A(0.95, 0), A(0.94, 60)], 0.002], [[A(0.97, -60), A(0.975, 0), A(0.965, 60)], 0.0018], [[A(0.62, 170), A(0.74, 150), A(0.88, 160)], 0.0022]], l);
    if (s > 0) { const P = (x, y) => { const t = 0.72 - y / 0.54, w = 40 + x / 0.036 / G; return A(t, w); }; for (const k of [1, -1]) m.stroke(a, [P(0, -0.016), P(0.013 * k, -0.002), P(0.013 * k, 0.008), P(0.006 * k, 0.012), P(0, 0.006)], 0.0032, l);
      m.stroke(a, [P(-0.02, 0.012), P(0, 0), P(0.02, -0.012)], 0.0022, { ...l, even: true }); [['M', -1.5], ['A', -0.5], ['M', 0.5], ['A', 1.5]].forEach(([c, i]) => schrift(m, a, c, P(i * 0.0092, -0.026), 0.0098, F, mul(norm(sub(P(0.004, 0), P(-0.004, 0))), 1), norm(sub(P(0, 0.004), P(0, -0.004)))));
      } else naht(m, a, [A(0.6, 60), A(0.7, 34), A(0.8, 42), A(0.88, 20)], 9, 0.0034, rot({ ...F, len: 0.0068, faden: T.ink }));
  }
  haende(m, 'haut'); beine(m, T.dark, { r: [0.062, 0.046, 0.04], st: 'karo.bein', end: 0.27, linie: T.ink }); schuhe(m, T.coal, 'stiefel', { lang: 0.14, spitze: 0.027, schnuer: false, gloss: 0.6, je: (g, S, s, x) => { reif(m, [x, 0.297, -0.008], [0, 1, 0], 0.046, 0.006, { tone: T.coal, gloss: 0.6, bones: 'shin' + S }, 12, 4);
    klecks(m, g, [[[x + 0.01, 0.12, 0.09], 0.017]], ['foot' + S]); } });
  // Frisch von der Schicht: Darm um den Hals, Klammern in der Wange, Gabel in der Schulter, Fliegen
  [[-0.02, 1.24, 0.04], [0.05, 1.1, 0.05], [0.005, 0.81, 0.055], [0.066, 0.87, 0.026], [0.035, 0.75, 0.03], [-0.045, 0.74, 0.026], [0.012, 0.98, 0.03]].forEach(([x, y, r], q) => { const S = spritzer(q * 2.9 + 1), pos = [], nrm = [];
    for (const [X, Y] of S.P) { const a = (x + X * r) / 0.125; pos.push(...schuerze(a, Math.max(0.693, y + Y * r))); nrm.push(Math.sin(a), 0, Math.cos(a)); } m.add({ pos, nrm, idx: S.I }, { ...blut, bones: AP, line: 0 }); });
  darm(m, [[0.078, 1.437, -0.018], [0.096, 1.392, 0.062], [0.06, 1.3, 0.106], [0.082, 1.24, 0.108], [0.052, 1.2, 0.122], [0.078, 1.165, 0.118], [0.06, 1.13, 0.124]], 0.0125, ['chest', 'spine'], { seg: 6, n: 3 });
    darm(m, [[0.078, 1.437, -0.018], [0, 1.437, -0.066], [-0.078, 1.437, -0.018], [-0.098, 1.388, 0.062], [-0.07, 1.295, 0.1], [-0.088, 1.25, 0.1]], 0.0125, ['chest', 'neck'], { seg: 6, n: 3 });
  naht(m, f, [[0.05, 1.6, 0.11], [0.066, 1.6, 0.075], [0.076, 1.612, 0.04]], 6, 0.004, rot({ len: 0.0085, faden: T.ink })); for (const [y, z] of [[1.695, 0.075], [1.684, 0.081], [1.673, 0.087]]) { const [q, n] = f.snap([-0.045, y, z]);
    m.add(K.tube([[...add(q, [-0.009, 0, 0.002]), 0.0013], [...add(q, add(mul(n, 0.004), [-0.008, 0, 0])), 0.0013], [...add(q, add(mul(n, 0.004), [0.008, 0, 0])), 0.0013], [...add(q, [0.009, 0, -0.002]), 0.0013]], 4, { n: 0 }), { tone: T.white, gloss: 1, bones: H, line: 0.6 }); }
  m.at([-0.1, 1.425, -0.02], [-28, 0, 22], () => { const S_ = { tone: T.light, gloss: 1, bones: ['chest'] }; m.add(K.tube([[0, 0.02, 0, 0.0032], [0, 0.07, 0, 0.0024], [0, 0.13, 0.002, 0.0046], [0, 0.145, 0.002, 0.003]], 5, { n: 1, flat: [1, 0.5] }), S_);
    m.add(K.tube([[-0.011, -0.012, 0, 0.0016], [-0.01, 0.012, 0, 0.0022], [0, 0.022, 0, 0.0028], [0.01, 0.012, 0, 0.0022], [0.011, -0.012, 0, 0.0016]], 4, { n: 1 }), S_); }); klecks(m, b, [[[-0.1, 1.42, -0.01], 0.022], [[0, 1.25, -0.1], 0.03]], TORSO);
  { const [q, n] = b.snap([0.085, 1.4, 0.03]); krabbler(m, q, n, [0.3, 0.2, 1], 0.02, ['chest']); const [q2, n2] = f.snap([-0.03, 1.72, 0.05]); krabbler(m, q2, n2, [0.6, 0, 1], 0.018, [H]); krabbler(m, schuerze(-0.32, 1.12), [-0.3, 0, 1], [0.4, 1, 0], 0.02, ['spine']); }
  klecks(m, f, [[[0.03, 1.72, 0.09], 0.02], [[-0.05, 1.58, 0.08], 0.014]], [H]); klecks(m, jaw, [[[0.01, 1.53, 0.14], 0.015]], [J]); faeden(m, [[0.02, 1.52, 0.125, 0.04], [-0.012, 1.518, 0.13, 0.028]], J);
  return m;
}

function doktor() {
  const HO = [0, 1.7, -0.008];
  const m = model({ eyes: [[0.036, 1.632, 0.084], [-0.036, 1.632, 0.084]], mehr: { wFeder: ['head', [-0.082, 1.725, 0.0], [-0.15, 1.8, -0.09]], wKraut: ['hips', [0.128, 1.02, -0.02], [0.14, 0.86, -0.03]], wListe: ['hips', [-0.045, 1.0, 0.1], [-0.05, 0.8, 0.13]], wUhr: ['hips', [0.05, 1.03, 0.1], [0.06, 0.94, 0.115]] } }), LE = T.light;
  // Ledermaske mit langem Schnabel, längs vernäht wie ein Mund, der nicht reden soll
  const f = new Form(0.03);
  f.ball([0, 1.635, 0.02], [0.074, 0.094, 0.084]).ball([0, 1.57, 0.035], [0.052, 0.05, 0.055]);
  f.tube([[0, 1.612, 0.075, 0.041], [0, 1.6, 0.135, 0.034], [0, 1.572, 0.21, 0.024], [0, 1.522, 0.285, 0.012], [0, 1.49, 0.318, 0.004]], { k: 0.03, n: 6 });
  f.mirror(q => q.cone([0.014, 1.664, 0.1], [0.064, 1.68, 0.066], 0.011, 0.008, { k: 0.012 }).ball([0.052, 1.595, 0.07], [0.016, 0.022, 0.02], { cut: true, k: 0.014 }).tube([[0.034, 1.597, 0.1, 0.0035], [0.031, 1.58, 0.15, 0.0035], [0.023, 1.548, 0.22, 0.003], [0.009, 1.5, 0.3, 0.002]], { cut: true, k: 0.005 })).rough(0.0009, 38);
  m.add(f, { tone: schatten(LE, [[[0.036, 1.632, 0.09], 0.034, 0.4], [[0.05, 1.59, 0.075], 0.02, 0.3], [[0, 1.5, 0.3], 0.03, 0.2]]), st: 'leder.rund', bones: H, h: 0.0044, tris: 980 }); const l = st(LE);
  for (const s of [1, -1]) {
    naht(m, f, [[0.034 * s, 1.597, 0.1], [0.031 * s, 1.58, 0.15], [0.023 * s, 1.548, 0.22], [0.009 * s, 1.5, 0.3]], 9, 0.0026, { ...l, len: 0.0085 });
    naht(m, f, [[0.062 * s, 1.7, 0.06], [0.075 * s, 1.65, 0.05], [0.07 * s, 1.59, 0.06], [0.045 * s, 1.545, 0.08]], 8, 0.002, { ...l, len: 0.0055 });
    linien(m, f, [[[[0.02 * s, 1.655, 0.115], [0.012 * s, 1.648, 0.135], [0.014 * s, 1.636, 0.15]], 0.0028], [[[0.03 * s, 1.612, 0.11], [0.026 * s, 1.608, 0.135], [0.012 * s, 1.625, 0.15]], 0.002], [[[0.062 * s, 1.612, 0.08], [0.056 * s, 1.59, 0.085], [0.044 * s, 1.57, 0.09]], 0.0026], [[[0.068 * s, 1.61, 0.06], [0.06 * s, 1.58, 0.07], [0.05 * s, 1.562, 0.075]], 0.002],
      [[[0.03 * s, 1.69, 0.085], [0.05 * s, 1.697, 0.075], [0.066 * s, 1.688, 0.06]], 0.0026], [[[0.006 * s, 1.612, 0.165], [0.018 * s, 1.6, 0.17], [0.026 * s, 1.58, 0.175]], 0.0018], [[[0.004 * s, 1.594, 0.19], [0.014 * s, 1.584, 0.196], [0.02 * s, 1.566, 0.2]], 0.0016]], l);
    for (let i = 0; i < 3; i++) { const [q, n] = f.snap([0.03 * s, 1.601 - i * 0.012, 0.15 + i * 0.022], 6); m.add(K.tube([[...sub(q, mul(n, 0.001)), 0.0052], [...add(q, mul(n, 0.0014)), 0.005], [...add(q, mul(n, 0.0014)), 0.003], [...sub(q, mul(n, 0.001)), 0.0028]], 5, { n: 0 }), { tone: T.paper, gloss: 0.9, bones: H, line: 0.5 });
      m.add(K.tube([[...q, 0.003], [...add(q, mul(n, 0.0003)), 0.0028]], 5, { n: 0 }), { tone: T.ink, bones: H, line: 0 }); }
    // Schutzbrille, das linke Glas gesprungen. Dahinter schaut jemand heraus.
    m.at([0.036 * s, 1.632, 0.086], [86, 0, 0], () => m.at([0, 0, 0], [0, 0, -16 * s], () => { m.add(K.lathe([[0.024, -0.014], [0.031, -0.012], [0.0325, 0.006], [0.029, 0.013], [0.0235, 0.011], [0.0235, -0.002]], 15), { tone: T.dark, st: 'blech.rund', gloss: 0.8, bones: H });
      m.add(K.lathe([[0, -0.006], [0.0236, -0.004], [0.0236, 0.006]].reverse(), 14), { tone: T.ink, gloss: 0, bones: H, line: 0 }); for (let i = 0; i < 5; i++) m.add(K.ball(0.0027, 4), { tone: T.paper, gloss: 1, bones: H, line: 0 }, [Math.cos(i * 1.2566 + 0.3) * 0.0285, 0.0125, Math.sin(i * 1.2566 + 0.3) * 0.0285]);
      const g = (a, r) => [Math.cos(a) * r, 0.0098, Math.sin(a) * r], o = { bones: H, n: [0, 1, 0], tone: T.light, under: T.ink, seg: 1, even: true };
      if (s > 0) { const c = [-0.006, 0.0098, 0.007]; for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.2, e = g(a, 0.0235); m.stroke(null, [c, add(mix(c, e, 0.5), [0.0012 * (i % 2 ? 1 : -1), 0, 0.001]), e], 0.0009, o); }
        for (let i = 0; i < 4; i++) m.stroke(null, [mix(c, g(i * 0.9 + 0.2, 0.0235), 0.42), mix(c, g(i * 0.9 + 1.1, 0.0235), 0.38)], 0.0008, o); } else m.stroke(null, [g(4.1, 0.02), g(4.5, 0.021), g(4.9, 0.02)], 0.002, { ...o, tone: T.white }); }));
    auge(m, s > 0 ? 'L' : 'R', [0.0385 * s, 1.632, 0.0895], 0.0125, { dir: [0.1, 0], pupil: s > 0 ? 9 : 14, iris: s > 0 ? 28 : 36, farbe: 0.72, adern: 6, lid: T.mid, st: 'haut.rund', auf: s > 0 ? 40 : 16, unten: s > 0 ? 38 : 20, neig: 14, traene: 0 });
    m.add(K.tube([[0.066 * s, 1.638, 0.075, 0.005], [0.082 * s, 1.645, 0.02, 0.005], [0.06 * s, 1.65, -0.055, 0.005], [0, 1.652, -0.08, 0.005]], 4, { flat: [0.5, 1.6], n: 2 }), { tone: T.coal, bones: H });
  }
  m.add(K.tube([[0.012, 1.632, 0.1, 0.0045], [0, 1.638, 0.108, 0.0045], [-0.012, 1.632, 0.1, 0.0045]], 5, { n: 2 }), { tone: T.dark, gloss: 0.8, bones: H }); flicken(m, f, [-0.03, 1.585, 0.12], 0.026, 0.022, 0.4, { tone: T.mid, st: 'leder.flach', bones: H });
  // Kapuze, Hut mit Mottenlöchern, Krähenfeder und Schnalle
  const hood = new Form(0.03).ball([0, 1.625, -0.012], [0.09, 0.105, 0.09]).tube([[0, 1.54, -0.005, 0.078], [0, 1.46, 0, 0.066], [0, 1.4, 0, 0.09]], { k: 0.04 }).ball([0, 1.615, 0.09], [0.071, 0.088, 0.09], { cut: true, k: 0.008 });
  hood.warp((x, y, z, d) => d + 0.0028 * Math.sin(y * 90 + Math.abs(x) * 80) * Math.exp(-(((y - 1.47) / 0.06) ** 2)));
  m.add(hood, { tone: T.coal, st: 'leinen.rund', bones: [H, 'neck', 'chest'], h: 0.006, tris: 480 }); const lh = st(T.coal, { bones: [H, 'neck'] });
  linien(m, hood, [[[um(1.5, -60, 0.09), um(1.485, 0, 0.09), um(1.5, 60, 0.09)], 0.003], [[um(1.47, -70, 0.09), um(1.45, -10, 0.09), um(1.468, 50, 0.09)], 0.003], [[um(1.44, -40, 0.09), um(1.43, 20, 0.09), um(1.445, 70, 0.09)], 0.0026], [[um(1.5, 150, 0.09), um(1.48, 180, 0.09), um(1.5, 210, 0.09)], 0.003], [[um(1.62, 180, 0.12), um(1.55, 178, 0.12), um(1.47, 182, 0.12)],
    0.0026]], lh);
  m.at(HO, [-7, 0, 3], () => {
    m.add(K.lathe([[0.072, -0.004], [0.13, -0.006], [0.186, 0.012], [0.19, 0.018], [0.135, 0.004], [0.086, 0.01], [0.08, 0.02], [0.074, 0.088], [0.066, 0.104], [0.04, 0.108], [0, 0.1]], 22), { tone: T.coal, st: 'fell.flach', bones: H });
    m.add(K.lathe([[0.0835, 0.01], [0.0835, 0.032], [0.08, 0.034], [0.078, 0.01]], 18), { tone: T.light, st: 'leinen.flach', bones: H }); m.add(K.prism([[-0.015, -0.017], [0.015, -0.017], [0.015, 0.017], [-0.015, 0.017]], 0.006, 0.0015, [[[-0.009, -0.01], [0.009, -0.01], [0.009, 0.01], [-0.009, 0.01]]]), { tone: T.paper, gloss: 0.9, bones: H }, [0.02, 0.021, 0.084], [0, 13,
      0]);
    const o = { bones: H, n: [0, 1, 0], under: T.coal, even: true }; for (const [a, r, k] of [[1.0, 0.13, 0.006], [1.25, 0.155, 0.0035], [2.3, 0.14, 0.005], [4.4, 0.15, 0.0055], [5.4, 0.12, 0.0035]]) m.add(K.ball([k, 0.0008, k * 0.8], 6), { tone: T.mid, bones: H, line: 0 }, [Math.cos(a) * r, 0.0062 + (r - 0.13) * 0.1, Math.sin(a) * r]);
    for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3; m.stroke(null, [[Math.cos(a) * 0.1, 0.0065, Math.sin(a) * 0.1], [Math.cos(a + 0.05) * 0.15, 0.0105, Math.sin(a + 0.05) * 0.15]], 0.0022, { ...o, even: false, tone: T.mid });
      m.stroke(null, [[Math.cos(a) * 0.0785, 0.045, Math.sin(a) * 0.0785], [Math.cos(a + 0.08) * 0.075, 0.09, Math.sin(a + 0.08) * 0.075]], 0.0026, { bones: H, n: [Math.cos(a), 0, Math.sin(a)], under: T.coal, tone: T.mid, lift: 0.002 }); }
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; m.stroke(null, [[Math.cos(a) * 0.178, 0.0165, Math.sin(a) * 0.178], [Math.cos(a + 0.18) * 0.178, 0.0165, Math.sin(a + 0.18) * 0.178]], 0.0018, { ...o, tone: T.grey, seg: 1 }); }
  });
  { const W = { bones: 'wFeder' }, F = (u, w) => { const e = [-0.082 - 0.07 * w, 1.72 + 0.115 * w - 0.03 * w * w, 0.01 - 0.12 * w], b = (u - 0.5) * 0.04 * Math.sin(Math.min(1, w * 1.15 + 0.12) * 2.9) * (u > 0.5 && ((w > 0.35 && w < 0.42) || (w > 0.6 && w < 0.67)) ? 0.35 : 1); return add(e, [0.35 * b, 0.45 * b, 0.8 * b]); };
    m.add(K.sheet(F, 2, 9, 0.002), { tone: T.ink, st: 'nadel.flach', gloss: 0.6, ...W }); m.stroke(null, [F(0.5, 0), F(0.5, 0.5), F(0.5, 1)], 0.0022, { ...W, n: [-0.9, 0.3, 0], tone: T.light, under: T.ink, lift: 0.0025 }); }
  // Mantel: doppelte Knopfreihe, ein Knopf fehlt, ein anderer hängt am Faden
  const coat = torso([[0.98, 0.094, 0.078], [1.08, 0.088, 0.072], [1.2, 0.104, 0.08], [1.33, 0.115, 0.078], [1.39, 0.1, 0.066]], { shoulder: [0.12, 1.375, 0.046], fold: 0.003 });
  m.add(coat, { tone: T.coal, st: 'tuch.rumpf', bones: TORSO, h: 0.0072, tris: 420 }); const lm = st(T.coal, { bones: TORSO, tone: T.mid });
  skirt(m, -174, 174, [[1.05, 0.093, 0.077], [0.9, 0.115, 0.1], [0.62, 0.15, 0.135, -0.01], [0.3, 0.185, 0.175, -0.02], [0.17, 0.2, 0.19, -0.025]], { tone: T.coal, st: 'tuch.rumpf', bones: ['hips', 'legL', 'legR', 'shinL', 'shinR'], sharp: 3 }, { nu: 26, nv: 5, waves: 8, lines: 12, rag: 0.022, fold: 0.055 });
  naht(m, coat, [[0.006, 1.36, 0.12], [0.006, 1.2, 0.12], [0.006, 1.03, 0.12]], 1, 0.003, { ...lm, even: true, len: 0.001 });
  for (let i = 0; i < 6; i++) for (const s of [1, -1]) { const p = [0.03 * s, 1.3 - i * 0.05, 0.12]; if (i === 2 && s > 0) { const [q] = coat.snap(p); m.stroke(null, [q, add(q, [0.004, -0.01, 0.003]), add(q, [0.001, -0.016, 0.003])], 0.0012, { bones: TORSO, tone: T.paper, under: T.coal, even: true });
    } else knopf(m, coat, p, 0.0072, { tone: T.light, gloss: 0.7, bones: TORSO }); }
  linien(m, coat, [[[um(1.3, 75), um(1.22, 70), um(1.12, 80)], 0.0026], [[um(1.3, -75), um(1.22, -70), um(1.12, -80)], 0.0026], [[um(1.12, 60), um(1.09, 35), um(1.1, 15)], 0.0026], [[um(1.13, -60), um(1.1, -35), um(1.11, -15)], 0.0026], [[um(1.2, 180), um(1.1, 180), um(1.0, 180)], 0.0026]], lm);
  for (const [r, y0, y1, t, sn] of [[0.165, 1.41, 1.2, T.dark, 'leder.rumpf'], [0.135, 1.44, 1.29, T.coal, 'leinen.rumpf']]) skirt(m, 12, 348, [[y0, 0.07, 0.066], [y0 - 0.045, r * 0.92, 0.098 - 0.012 * (r < 0.15)], [(y0 + y1) / 2 - 0.02, r * 1.15, 0.114], [y1, r * 1.24, 0.128]], { tone: t, st: sn, bones: ['chest', 'neck', 'armL', 'armR'], sharp: 3 }, { nu: 22, nv: 4, waves: 7,
    fold: 0.03, lines: 0, rag: 0.02 });
  m.add(K.torus(0.012, 0.0035, 12, 4), { tone: T.paper, gloss: 0.8, bones: 'chest' }, [0, 1.392, 0.082], [70, 0, 0]); m.add(K.tube([[0.03, 1.4, 0.075, 0.003], [0, 1.385, 0.086, 0.003], [-0.03, 1.4, 0.075, 0.003]], 4, { n: 1 }), { tone: T.paper, bones: 'chest' });
  // Gurt mit Tasche, gestempelt; Fläschchen mit Etiketten, eins mit einem Zahn darin
  m.add(K.tube([[0.11, 1.38, 0.03, 0.008], [0.05, 1.24, 0.103, 0.008], [-0.05, 1.08, 0.098, 0.008], [-0.11, 0.98, 0.03, 0.008], [-0.06, 1.05, -0.085, 0.008], [0.07, 1.28, -0.095, 0.008], [0.11, 1.38, 0.03, 0.008]], 5, { flat: [0.35, 1.5], up: [0, 0, 1], n: 3 }), { tone: T.mid, st: 'leder.rund', bones: TORSO });
  m.at([-0.155, 0.9, 0.02], [0, -78, 0], () => { const B = { bones: ['hips', 'legR'] }; m.add(K.box(0.13, 0.095, 0.045, 0.012), { tone: T.mid, st: 'leder.flach', ...B }); m.add(K.prism([[-0.068, 0.05], [0.068, 0.05], [0.062, -0.005], [0, -0.03], [-0.062, -0.005]], 0.008, 0.002), { tone: T.dark, st: 'leder.flach', ...B }, [0, 0, 0.025]);
    m.add(K.box(0.02, 0.02, 0.008, 0.002), { tone: T.paper, gloss: 0.8, ...B }, [0, -0.02, 0.031]);
    for (let i = 0; i < 9; i++) { const q = u => u < 0.5 ? mix([-0.057, -0.002, 0.03], [0, -0.024, 0.03], u * 2) : mix([0, -0.024, 0.03], [0.057, -0.002, 0.03], u * 2 - 1);
      m.stroke(null, [q(i / 9 + 0.02), q(i / 9 + 0.075)], 0.002, { ...B, tone: T.paper, under: T.dark, even: true, seg: 1 }); } m.add(K.prism([[-0.012, -0.0035], [0.012, -0.0035], [0.012, 0.0035], [-0.012, 0.0035]], 0.002, 0.0004), { tone: T.white, ...B, line: 0 }, [0, 0.022, 0.03]);
      m.add(K.prism([[-0.0035, -0.012], [0.0035, -0.012], [0.0035, 0.012], [-0.0035, 0.012]], 0.002, 0.0004), { tone: T.white, ...B, line: 0 }, [0, 0.022, 0.0302]); });
  for (let i = 0; i < 3; i++) m.at([0.1 + i * 0.014, 1.0, 0.055 - i * 0.032], [0, 50 + i * 20, 0], () => { const B = { bones: 'hips' }; m.add(K.lathe([[0, -0.045], [0.0105, -0.045], [0.0115, -0.04], [0.0115, -0.012], [0.005, -0.002], [0.005, 0.01], [0, 0.01]], 9), { tone: [T.paper, T.grey, T.light][i], gloss: 0.9, ...B });
    m.add(K.tube([[0, 0.006, 0, 0.006], [0, 0.018, 0, 0.0055]], 6), { tone: T.mid, st: 'holz.flach', ...B }); m.add(K.prism([[-0.0075, -0.009], [0.0075, -0.009], [0.0075, 0.009], [-0.0075, 0.009]], 0.001, 0), { tone: T.white, ...B, line: 0.4 }, [0, -0.026, 0.011]);
    if (i === 1) schrift(m, null, 'X', [0, -0.026, 0.0118], 0.011, B); else for (let k = 0; k < 3; k++) m.stroke(null, [[-0.005, -0.021 - k * 0.005, 0.0118], [0.005 - k * 0.0015, -0.021 - k * 0.005, 0.0118]], 0.0011, { ...B, even: true, seg: 1 }); });
  // Liste mit durchgestrichenen Namen, Kräuterbündel, stehengebliebene Uhr
  { const B = { bones: 'wListe' }, Z = (u, w) => [-0.078 + u * 0.064 + 0.004 * Math.sin(w * 5), 1.0 - w * 0.2, 0.112 + w * 0.056 + 0.006 * Math.sin(w * 6 + u * 2) + (w > 0.92 ? 0.012 : 0)], o = { ...B, n: [0, 0.2, 1], under: T.white, seg: 1, even: true, lift: 0.0035 };
    m.add(K.sheet(Z, 3, 6, 0.003), { tone: T.white, st: 'verband.flach', ...B }); m.stroke(null, [Z(0.12, 0.09), Z(0.88, 0.09)], 0.0035, o);
    for (let i = 0; i < 8; i++) { const w = 0.18 + i * 0.09, e = 0.62 + 0.26 * noise(i * 3, 1, 1); m.stroke(null, [Z(0.12, w), Z(0.3, w + 0.012), Z(0.45, w - 0.01), Z(Math.min(0.86, e), w + 0.004)], 0.0022, o); if (i < 6) m.stroke(null, [Z(0.06, w + 0.014), Z(Math.min(0.94, e + 0.08), w - 0.012)], 0.0024, { ...o, ...rot(B), under: T.white, lift: 0.0042 }); } }
  { const B = { bones: 'wKraut' }; m.add(K.tube([[0.12, 1.02, -0.01, 0.003], [0.13, 0.985, -0.018, 0.0065], [0.134, 0.965, -0.02, 0.009]], 5, { n: 1 }), { tone: T.paper, st: 'verband.rund', ...B });
    for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.006 + 0.0025 * (i % 3); zotte(m, [0.134 + Math.cos(a) * r, 0.968, -0.02 + Math.sin(a) * r], [Math.cos(a) * 0.024, -0.075 - 0.02 * (i % 3), Math.sin(a) * 0.024], 0.0105, { tone: i % 3 ? T.grey : T.mid, st: 'fell.rund', ...B, line: 0.6 }, 0); } }
  kette(m, [[-0.03, 1.1, 0.098], [0.02, 1.055, 0.106], [0.055, 1.035, 0.1]], 0.0024, 11, { bones: TORSO }); kette(m, [[0.055, 1.035, 0.1], [0.058, 0.985, 0.116]], 0.0022, 4, { bones: 'wUhr' }); m.at([0.058, 0.965, 0.122], [-6, 14, 5], () => uhr(m, 0.0175, 'wUhr'));
  aermel(m, T.coal, { r: [0.045, 0.036, 0.036], st: 'tuch.arm', cuff: { tone: T.dark, st: 'leder.arm', knopf: T.light, faden: T.mid } });
  haende(m, 'leder'); beine(m, T.dark, { r: [0.055, 0.038, 0.034], st: 'kordel.bein', tris: 220 }); schuhe(m, T.dark, 'stiefel', { lang: 0.15, spitze: 0.02, tris: 250, je: (g, S, s, x) => { for (const y of [0.13, 0.2]) { reif(m, [x, y, -0.012], [0, 1, 0], 0.045, 0.0045, { tone: T.coal, bones: 'shin' + S }, 10, 4);
    m.add(K.box(0.008, 0.013, 0.012, 0.002), { tone: T.paper, gloss: 0.9, bones: 'shin' + S, line: 0.5 }, [x + 0.046 * s, y, -0.006]); } } });
  // Schnabel bis zum Ansatz im Blut, Kette aus Zähnen, Auge im Glas, Skalpelle
  klecks(m, f, [[[0.012, 1.5, 0.31], 0.012], [[0.02, 1.54, 0.25], 0.018], [[-0.022, 1.55, 0.24], 0.016], [[0.03, 1.585, 0.17], 0.013]], [H]); m.add(new Form(0.004).tube([[0, 1.538, 0.265, 0.0168], [0, 1.52, 0.288, 0.0128], [0, 1.489, 0.3195, 0.0052]]), { ...blut, bones: H, h: 0.0035, tris: 130, line: 0.4 }); faeden(m, [[0, 1.488, 0.318, 0.06], [0.006, 1.505, 0.292, 0.035]], H);
  for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2.1, x = Math.sin(a) * 0.098, y = 1.375 - 0.045 * Math.cos(a) ** 2, z = 0.056 + 0.074 * Math.cos(a); m.add(K.tube([[x, y, z, 0.0052], [x * 1.02, y - 0.012, z + 0.002, 0.0048], [x * 1.03 + 0.002, y - 0.022, z, 0.0008]], 5, { n: 0 }), { tone: i === 5 ? T.mid : T.white, bones: ['chest'], gloss: i === 5 ? 1 : 0.4,
    line: 0.6 }); if (i % 3 === 1) m.add(K.ball(0.0045, 5), { ...blut, bones: ['chest'], line: 0 }, [x, y + 0.002, z]); }
  klecks(m, coat, [[[-0.03, 1.15, 0.12], 0.028], [[0.05, 1.1, 0.11], 0.02]], TORSO);
  m.at([-0.1, 0.965, 0.1], [0, -36, 0], () => { const B = { bones: ['hips'] }; m.add(K.lathe([[0, -0.036], [0.022, -0.036], [0.024, -0.03], [0.024, 0.016], [0.018, 0.022], [0, 0.022]], 13), { tone: T.light, gloss: 1, ...B }); m.add(K.tube([[0, 0.02, 0, 0.0205], [0, 0.031, 0, 0.02]], 11), { tone: T.ink, st: 'blech.flach', ...B });
    m.add(K.ball(0.0165, 11), { tone: T.white, gloss: 1, ...B, line: 0.5 }, [0, -0.008, 0.0125]); m.add(K.ball([0.009, 0.009, 0.004], 9), { tone: T.mid, gloss: 1, ...B, line: 0 }, [0.002, -0.007, 0.0268]); m.add(K.ball([0.0048, 0.0048, 0.003], 7), { tone: T.ink, ...B, line: 0 }, [0.002, -0.007, 0.0295]);
    for (let i = 0; i < 4; i++) m.stroke(null, [[0.012 * Math.cos(i * 1.6 + 1), -0.008 + 0.012 * Math.sin(i * 1.6 + 1), 0.0245], [0.0155 * Math.cos(i * 1.6 + 1.3), -0.008 + 0.0155 * Math.sin(i * 1.6 + 1.3), 0.02]], 0.0012, rot({ ...B, under: T.white, even: true })); m.add(K.tube([[0, -0.022, 0.02, 0.0025], [0.004, -0.034, 0.022, 0.0015]], 5), { ...blut, ...B, line: 0 }); });
  for (let i = 0; i < 3; i++) m.at([0.045 + i * 0.013, 1.225 - i * 0.004, 0.104 - i * 0.006], [8, i * 12, -10 + i * 8], () => { m.add(K.prism([[-0.003, 0], [0.003, 0], [0.0045, 0.026], [-0.002, 0.036]], 0.0016, 0.0005), { tone: T.white, gloss: 1, bones: ['chest'], line: 0.7 });
    m.add(K.tube([[0, 0, 0, 0.0032], [0, -0.03, 0, 0.0028]], 5), { tone: T.mid, gloss: 0.7, bones: ['chest'], line: 0.7 }); });
  return m;
}

function karl() {
  const HZ = [0.006, 1.722, -0.006];
  const m = model({ eyes: [[0.031, 1.63, 0.066], [-0.031, 1.63, 0.066]], mehr: { wRockL: ['hips', [0.09, 1.0, -0.06], [0.08, 0.6, -0.2]], wRockR: ['hips', [-0.09, 1.0, -0.06], [-0.08, 0.6, -0.2]], wMono: ['head', [0.056, 1.612, 0.075], [0.07, 1.5, 0.08]], wSpinne: ['chest', [-0.03, 1.235, 0.03], [-0.03, 1.15, 0.035]], wRose: ['chest', [0.078, 1.33, 0.085], [0.09, 1.27,
    0.1]] } }), KN = T.white;
  // Schädel: Augenhöhlen, Nasenloch, Jochbögen, Schläfen, ein ausgebrochenes Stück am Hinterkopf
  const f = new Form(0.02);
  f.ball([0, 1.665, 0.0], [0.074, 0.075, 0.09]).ball([0, 1.66, 0.045], [0.06, 0.056, 0.05]).ball([0, 1.592, 0.062], [0.034, 0.034, 0.034], { k: 0.026 }).ball([0, 1.6, -0.02], [0.046, 0.034, 0.05], { k: 0.02 });
  f.mirror(q => q.tube([[0.03, 1.605, 0.088, 0.0095], [0.056, 1.608, 0.062, 0.0085], [0.066, 1.615, 0.02, 0.0065]], { k: 0.012 }).cone([0.01, 1.655, 0.092], [0.054, 1.656, 0.07], 0.01, 0.009, { k: 0.012 }).ball([0.068, 1.645, 0.03], [0.018, 0.032, 0.03], { cut: true, k: 0.016 }).ball([0.031, 1.629, 0.088], [0.021, 0.02, 0.032], { cut: true, k: 0.006, rot: [0, 0,
    -12] }).cone([0.0055, 1.606, 0.1], [0.0055, 1.592, 0.1], 0.0058, 0.0072, { cut: true, k: 0.002 }).ball([0.042, 1.582, 0.055], [0.014, 0.018, 0.02], { cut: true, k: 0.012 }));
  f.cone([0, 1.625, 0.09], [0, 1.61, 0.1], 0.0055, 0.004, { k: 0.008 }).rough(0.0007, 55);
  m.add(f, { tone: schatten(KN, [[[0.031, 1.63, 0.08], 0.021, 0.6], [[0.066, 1.645, 0.03], 0.02, 0.25], [[0.042, 1.582, 0.06], 0.013, 0.3], [[0.0055, 1.6, 0.1], 0.007, 0.5]]), st: 'knochen.rund', bones: H, h: 0.004, tris: 1060 }); const l = st(KN);
  m.add(new Form(0).ball([0.031, 1.629, 0.052], [0.0215, 0.0205, 0.012]).ball([-0.031, 1.629, 0.052], [0.0215, 0.0205, 0.012]).ball([0, 1.6, 0.08], [0.012, 0.012, 0.008]), { tone: T.ink, bones: H, h: 0.004, tris: 110, line: 0 });
  const jaw = new Form(0.012).tube([[0.05, 1.608, -0.002, 0.0085], [0.049, 1.566, 0.012, 0.0115], [0.034, 1.545, 0.055, 0.0115], [0, 1.538, 0.083, 0.0135], [-0.034, 1.545, 0.055, 0.0115], [-0.049, 1.566, 0.012, 0.0115], [-0.05, 1.608, -0.002, 0.0085]], { n: 5 });
  m.add(jaw, { tone: KN, st: 'knochen.rund', bones: J, h: 0.004, tris: 340 });
  gebiss(m, [[0.032, 1.585, 0.066], [0.019, 1.583, 0.0875], [0, 1.582, 0.0935], [-0.019, 1.583, 0.0875], [-0.032, 1.585, 0.066]], [0, -1, 0.04], 'mmgmm-mmbmm', 0.0205, 0.0044, H, { vary: 0.12, tone: T.white, fleisch: 0 });
    gebiss(m, [[0.031, 1.546, 0.062], [0.018, 1.545, 0.083], [0, 1.544, 0.0895], [-0.018, 1.545, 0.083], [-0.031, 1.546, 0.062]], [0, 1, 0.03], 'mmm-mmmbmm', 0.0185, 0.0043, J, { vary: 0.18, tone: T.white, fleisch: 0 });
  m.add(new Form(0.01).tube([[0.026, 1.562, 0.05, 0.011], [0, 1.56, 0.072, 0.013], [-0.026, 1.562, 0.05, 0.011]]), { tone: T.ink, bones: H, h: 0.004, tris: 60, line: 0 });
  for (const s of [1, -1]) {
    auge(m, s > 0 ? 'L' : 'R', [0.031 * s, 1.629, 0.068], s > 0 ? 0.0125 : 0.0092, { dir: [0.05, 0], pupil: s > 0 ? 9 : 15, iris: s > 0 ? 28 : 40, farbe: 0.75, adern: 7, lid: T.mid, st: 'haut.rund', auf: s > 0 ? 48 : 20, unten: s > 0 ? 46 : 26, neig: 14, dick: 1.1, traene: 0 });
    linien(m, f, [[[[0.012 * s, 1.648, 0.1], [0.03 * s, 1.655, 0.095], [0.052 * s, 1.647, 0.075]], 0.003], [[[0.014 * s, 1.615, 0.1], [0.03 * s, 1.608, 0.095], [0.048 * s, 1.615, 0.08]], 0.0024], [[[0.058 * s, 1.63, 0.065], [0.063 * s, 1.645, 0.05], [0.058 * s, 1.665, 0.045]], 0.0026], [[[0.03 * s, 1.594, 0.092], [0.045 * s, 1.594, 0.075], [0.06 * s, 1.6, 0.05]], 0.0024],
      [[[0.05 * s, 1.7, 0.07], [0.056 * s, 1.68, 0.06], [0.052 * s, 1.67, 0.066]], 0.0016]], l);
    for (let i = 0; i < 5; i++) m.stroke(f, [[(0.006 + i * 0.006) * s, 1.587, 0.1 - i * 0.004], [(0.0062 + i * 0.0062) * s, 1.58, 0.1 - i * 0.004]], 0.0015, { ...l, even: true });
  }
  for (const c of [[[0.02, 1.735, 0.05], [0.026, 1.715, 0.07], [0.016, 1.7, 0.08], [0.024, 1.682, 0.09]], [[0.026, 1.715, 0.07], [0.04, 1.71, 0.062]], [[0.016, 1.7, 0.08], [0.004, 1.694, 0.09]], [[-0.05, 1.72, 0.03], [-0.055, 1.69, 0.04], [-0.046, 1.68, 0.06]], [[0.03, 1.69, -0.07], [0.0, 1.66, -0.1], [-0.03, 1.69, -0.08]], [[0, 1.66, -0.1], [0.004, 1.62, -0.1]]]) m.stroke(f,
    c, 0.0024, { ...l, seg: 3 });
  // Fliegendes Haar am Hinterkopf, Monokel an der Kette, ein Wurm zieht um
  for (let i = 0; i < 9; i++) { const a = (150 + i * 8) * G * (i % 2 ? 1 : -1); zotte(m, [Math.sin(a) * 0.066, 1.655 - 0.006 * (i % 3), Math.cos(a) * 0.082], [Math.sin(a) * 0.014, -0.058 - 0.014 * (i % 3), Math.cos(a) * 0.018], 0.0042, { tone: i % 3 ? T.light : T.grey, st: 'nadel.flach', bones: H, line: 0.5 }, 0.3); }
  m.at([0.033, 1.63, 0.099], [86, 12, 0], () => { m.add(K.torus(0.0225, 0.0026, 16, 4), { tone: T.paper, gloss: 1, bones: H }); m.stroke(null, [[-0.012, 0.001, 0.006], [-0.004, 0.001, 0.013]], 0.0022, { bones: H, n: [0, 1, 0], tone: T.white, under: T.ink, even: true });
    m.stroke(null, [[0.014, 0.001, -0.015], [0.004, 0.001, -0.004], [0.008, 0.001, 0.006], [-0.002, 0.001, 0.02]], 0.0011, { bones: H, n: [0, 1, 0], tone: T.white, under: T.ink, even: true, seg: 1 }); }); kette(m, [[0.055, 1.622, 0.094], [0.075, 1.56, 0.088], [0.07, 1.49, 0.08], [0.078, 1.42, 0.083]], 0.002, 15, { bones: ['wMono', 'chest'] });
  { const [q, n] = f.snap([-0.066, 1.656, 0.036]); m.add(K.tube([[...sub(q, mul(n, 0.004)), 0.0085], [...add(q, mul(n, 0.0008)), 0.008]], 8, { n: 0 }), { tone: T.ink, bones: H, line: 0 });
    m.add(K.tube([[...sub(q, mul(n, 0.004)), 0.0048], [...add(q, mul(n, 0.012)), 0.0052], [...add(q, add(mul(n, 0.022), [0, 0.006, 0.006])), 0.005], [...add(q, add(mul(n, 0.026), [0, -0.004, 0.017])), 0.0046], [...add(q, add(mul(n, 0.021), [0, -0.014, 0.022])), 0.0024]], 6, { n: 2 }), { tone: T.light, st: 'schuppen.rund', gloss: 0.5, bones: H, line: 0.7 }); }
  // Zylinder, zerdrückt, mit Loch und Ratz im Deckel, Pik-Ass im Band
  m.at(HZ, [-6, 0, -9], () => {
    m.add(K.lathe([[0.066, -0.004], [0.104, 0.001], [0.112, 0.01], [0.109, 0.013], [0.1, 0.006], [0.07, 0.006], [0.067, 0.012], [0.065, 0.08], [0.073, 0.168], [0.07, 0.174], [0, 0.174]], 20), { tone: T.coal, st: 'fell.flach', gloss: 0.35, bones: H });
      m.add(K.lathe([[0.0685, 0.007], [0.0675, 0.036], [0.066, 0.037], [0.064, 0.007]], 18), { tone: T.light, st: 'damast.flach', bones: H });
    m.at([0.045, 0.03, 0.052], [0, 40, 10], () => { m.add(K.prism([[-0.017, -0.013], [0.017, -0.013], [0.017, 0.045], [-0.017, 0.045]], 0.0016, 0.0004), { tone: T.white, bones: H });
      m.add(K.prism([[0, 0.032], [0.009, 0.02], [0.005, 0.016], [0.0012, 0.0185], [0.0035, 0.012], [-0.0035, 0.012], [-0.0012, 0.0185], [-0.005, 0.016], [-0.009, 0.02]].map(p => [p[0], p[1] - 0.002]), 0.001, 0.0002), { tone: T.ink, bones: H, line: 0 }, [0, 0, 0.0012]); schrift(m, null, 'A', [-0.0115, 0.038, 0.001], 0.008, { bones: H }); });
    for (let i = 0; i < 5; i++) { const a = 0.6 + i * 0.35; m.stroke(null, [[Math.cos(a) * 0.0665, 0.05, Math.sin(a) * 0.0665], [Math.cos(a + 0.05) * 0.069, 0.1, Math.sin(a + 0.05) * 0.069], [Math.cos(a) * 0.073, 0.15, Math.sin(a) * 0.073]], 0.0024, st(T.coal, { tone: T.mid, n: [Math.cos(a), 0, Math.sin(a)] })); }
    { const a = 2.05, o = (u, y, r = 0.0705) => [Math.cos(a + u) * r, y, Math.sin(a + u) * r], P = [[0.16, 0.1], [0.05, 0.128], [-0.06, 0.122], [-0.17, 0.112], [-0.1, 0.095], [-0.2, 0.082], [-0.02, 0.078], [0.12, 0.08]], pos = [...o(0, 0.102)], nrm = [Math.cos(a), 0, Math.sin(a)], idx = []; P.forEach(([u, y], i) => { pos.push(...o(u, y)); nrm.push(Math.cos(a), 0, Math.sin(a));
      idx.push(0, 1 + i, 1 + (i + 1) % P.length, 0, 1 + (i + 1) % P.length, 1 + i); }); m.add({ pos, nrm, idx }, { tone: T.ink, bones: H, line: 0 }); for (const [u, y, d] of [[0.05, 0.126, 0.02], [-0.16, 0.112, 0.014], [0.11, 0.082, -0.014]]) zotte(m, o(u, y), [Math.cos(a) * 0.012, d, Math.sin(a) * 0.012], 0.006, { tone: T.dark, bones: H, line: 0.6 }); }
  });
  // Wirbelsäule, Rippen, Becken unter offenem Frack. Eine Rippe ist gebrochen, zwei sind mit Draht geflickt.
  m.add(K.tube([[0, 1.4, -0.004, 0.005], [0, 1.58, -0.004, 0.005]], 4), { tone: T.ink, bones: ['neck', H], line: 0 }); for (let i = 0; i < 15; i++) { const y = 1.0 + i * 0.0385, z = y < 1.2 ? -0.004 : y > 1.44 ? 0 : -0.026 - 0.014 * Math.sin((y - 1.2) * 11), B = { tone: T.paper, st: 'knochen.rund', bones: y > 1.42 ? ['neck', H] : TORSO, line: 0.7 };
    m.add(K.tube([[0, y - 0.013, z, 0.0125], [0, y - 0.006, z, 0.0165], [0, y + 0.007, z, 0.0165], [0, y + 0.013, z, 0.0125]], 6, { n: 0 }), B); m.add(K.tube([[-0.028, y - 0.002, z - 0.008, 0.0024], [0, y, z - 0.004, 0.007], [0.028, y - 0.002, z - 0.008, 0.0024]], 4, { n: 0 }), B); }
  for (let i = 0; i < 7; i++) {
    const y = 1.375 - i * 0.032, w = 0.062 + 0.034 * Math.sin((i + 1.2) / 8 * 2.7), d = 0.056 + 0.016 * Math.sin((i + 1) / 8 * 2.8), dr = 0.012 + i * 0.0075, B = { tone: T.paper, st: 'knochen.rund', bones: ['chest', 'spine'], line: 0.7 };
    for (const s of [1, -1]) { const P = [[0.012 * s, y + 0.008, -0.036, 0.0058], [w * 0.75 * s, y + 0.006, -d * 0.62, 0.006], [w * s, y - dr * 0.4, 0, 0.0062], [w * 0.72 * s, y - dr, d * 0.76, 0.0058], [(i > 4 ? 0.036 : 0.012) * s, y - dr * (i > 4 ? 1.1 : 0.85), d * 0.98, 0.0048]];
      if (i === 3 && s < 0) { P.length = 4; P[3] = [w * 0.86 * s, y - dr * 0.8, d * 0.5, 0.0035]; m.add(K.tube([[w * 0.66 * s, y - dr - 0.006, d * 0.86, 0.0032], [0.012 * s, y - dr * 0.85, d * 0.98, 0.0048]], 5, { n: 1, flat: [0.75, 1.25] }), B); } m.add(K.tube(P, 5, { flat: [0.75, 1.25], n: 2 }), B);
      if (s > 0 && (i === 2 || i === 4)) reif(m, mix(P[3], P[4], 0.35).slice(0, 3), sub(P[4], P[3]).slice(0, 3), 0.0068, 0.0013, { tone: T.light, gloss: 1, bones: ['chest'], line: 0.4 }, 7, 3); }
  }
  m.add(new Form(0.008).tube([[0, 1.385, 0.052, 0.012], [0, 1.32, 0.069, 0.0095], [0, 1.24, 0.074, 0.0095], [0, 1.2, 0.071, 0.004]]), { tone: T.paper, st: 'knochen.rund', bones: 'chest', h: 0.004, tris: 90 });
    for (const s of [1, -1]) m.add(K.tube([[0.01 * s, 1.392, 0.052, 0.0075], [0.06 * s, 1.402, 0.048, 0.0062], [0.12 * s, 1.392, 0.012, 0.0075]], 6, { n: 2 }), { tone: T.paper, st: 'knochen.rund', bones: 'chest' });
  // Im Brustkorb wohnt eine Spinne
  { const B = { bones: ['chest', 'spine'], tone: T.white, under: T.ink, even: true, seg: 1 }, c = [-0.036, 1.27, 0.056], P = [[-0.082, 1.335, 0.035], [-0.03, 1.352, 0.05], [0.002, 1.31, 0.062], [0.004, 1.245, 0.066], [-0.03, 1.2, 0.058], [-0.082, 1.215, 0.035], [-0.09, 1.275, 0.03]]; for (const p of P) m.stroke(null, [c, p], 0.001, { ...B, n: [0, 0, 1] });
    for (const k of [0.35, 0.62, 0.88]) m.stroke(null, [...P, P[0]].map((p, i) => add(mix(c, p, k), [0, -0.003 * (i % 2), 0])), 0.0009, { ...B, n: [0, 0, 1] }); }
  { const B = { bones: 'wSpinne' }, p = [-0.03, 1.165, 0.062]; m.add(K.tube([[-0.03, 1.215, 0.056, 0.0006], [...add(p, [0, 0.01, 0]), 0.0006]], 3, { n: 0 }), { tone: T.white, ...B, line: 0 }); m.add(K.ball([0.0105, 0.0125, 0.0095], 8), { tone: T.ink, gloss: 0.9, ...B }, p); m.add(K.ball(0.006, 6), { tone: T.ink, gloss: 0.9, ...B }, add(p, [0, -0.015, 0.003]));
    for (const s of [1, -1]) for (let i = 0; i < 4; i++) m.add(K.tube([[...add(p, [0.004 * s, -0.012 + i * 0.003, 0.003]), 0.0011], [...add(p, [(0.016 + i * 0.001) * s, -0.012 + i * 0.012, 0.012]), 0.0011], [...add(p, [(0.024 - i * 0.001) * s, -0.032 + i * 0.019, 0.004]), 0.0005]], 3, { n: 0 }), { tone: T.ink, ...B, line: 0 });
    m.stroke(null, [add(p, [-0.003, 0.004, 0.0095]), add(p, [0.003, -0.004, 0.0095])], 0.002, { ...B, tone: T.white, under: T.ink, even: true }); m.stroke(null, [add(p, [0.003, 0.004, 0.0095]), add(p, [-0.003, -0.004, 0.0095])], 0.002, { ...B, tone: T.white, under: T.ink, even: true }); }
  // Frack mit seidenen Aufschlägen, verwelkte Rose im Knopfloch
  const c = torso([[1.02, 0.09, 0.07], [1.12, 0.094, 0.074], [1.25, 0.112, 0.084], [1.37, 0.116, 0.075]], { shoulder: [0.122, 1.375, 0.044], fold: 0.0025 });
  c.ball([0, 1.2, 0.02], [0.1, 0.3, 0.078], { cut: true, k: 0.004 }).prism([[0, 0.9], [0.09, 0.9], [0.066, 1.1], [0.072, 1.25], [0.05, 1.45], [-0.05, 1.45], [-0.072, 1.25], [-0.066, 1.1], [-0.09, 0.9]], 0.14, { p: [0, 0, 0.14], cut: true, k: 0.004 });
  m.add(c, { tone: T.coal, st: 'nadel.rumpf', bones: TORSO, h: 0.0062, tris: 560 }); const lm = st(T.coal, { bones: TORSO, tone: T.mid });
  for (const s of [1, -1]) { m.add(K.sheet((u, w) => { const y = 1.42 - w * 0.36, x = 0.052 + 0.016 * Math.sin(w * 3.2) + u * 0.04 * Math.sin(Math.min(1, w * 1.3) * 2.6 + 0.35) * (w > 0.42 && w < 0.5 ? 0.5 : 1);
    const q = c.snap([x * s, y, 0.12])[0]; return [x * s, y, Math.max(q[2], 0.05) + 0.008]; }, 3, 8, 0.005), { tone: T.dark, st: 'damast.flach', gloss: 0.4, bones: TORSO });
    for (const y of [1.09, 1.05]) knopf(m, c, [0.084 * s, y, 0.1], 0.008, { tone: T.light, bones: TORSO }); linien(m, c, [[[um(1.31, 62 * s), um(1.22, 66 * s), um(1.13, 60 * s)], 0.0024], [[um(1.12, 95 * s), um(1.09, 75 * s), um(1.1, 60 * s)], 0.0026], [[um(1.28, 150 * s), um(1.2, 145 * s), um(1.08, 155 * s)], 0.0024]], lm); }
  naht(m, c, [um(1.38, 180), um(1.22, 180), um(1.04, 180)], 1, 0.0026, { ...lm, len: 0.001 }); flicken(m, c, [-0.06, 1.24, -0.1], 0.042, 0.046, 0.3, { tone: T.dark, st: 'karo.flach', bones: TORSO });
  { const B = { bones: 'wRose' }, p = [0.08, 1.322, 0.098]; m.add(K.tube([[0.078, 1.35, 0.088, 0.002], [0.082, 1.338, 0.097, 0.002], [...p, 0.002]], 4, { n: 0 }), { tone: T.mid, ...B }); m.add(K.ball([0.0085, 0.01, 0.0085], 6), { ...blut, ...B, line: 0.5 }, add(p, [0, -0.008, 0.002]));
    for (let i = 0; i < 6; i++) { const a = i * 1.05; zotte(m, add(p, [Math.cos(a) * 0.004, 0, Math.sin(a) * 0.004]), [Math.cos(a) * 0.012, -0.018 - 0.006 * (i % 2), Math.sin(a) * 0.012], 0.0068, { ...blut, ...B, line: 0.5 }, 0.05); } for (const k of [1, -1]) zotte(m, [0.08, 1.342, 0.094], [0.014 * k, -0.012, 0.006], 0.004, { tone: T.dark, ...B, line: 0.5 }); }
  const RS = [[1.05, 0.096, 0.076], [0.9, 0.11, 0.1, -0.015], [0.7, 0.105, 0.14, -0.04], [0.48, 0.065, 0.15, -0.06]]; skirt(m, 50, 176, RS, { tone: T.coal, st: 'nadel.rumpf', bones: ['hips', 'wRockL'] }, { nu: 11, nv: 5, waves: 2, rag: 0.03 }); skirt(m, -176, -50, RS, { tone: T.coal, st: 'nadel.rumpf', bones: ['hips', 'wRockR'] }, { nu: 11, nv: 5, waves: 2, rag: 0.03 });
  m.add(K.lathe([[0.04, -0.02], [0.044, 0.024], [0.041, 0.026], [0.036, -0.02]], 14), { tone: T.white, st: 'leinen.rund', bones: ['neck'] }, [0, 1.44, 0.0]);
  for (const s of [1, -1]) m.add(new Form(0.006).cone([0.006 * s, 1.425, 0.05], [0.044 * s, 1.43 - 0.006 * s, 0.048], 0.007, 0.02, { k: 0.004 }).box([0.03 * s, 1.427, 0.075], [0.05, 0.05, 0.019], 0.004, { cut: true }), { tone: T.ink, st: 'damast.flach', gloss: 0.4, bones: 'neck', h: 0.0045, tris: 110 });
    m.add(K.ball(0.0095, 7), { tone: T.ink, gloss: 0.5, bones: 'neck' }, [0, 1.426, 0.052]);
  aermel(m, T.coal, { r: [0.04, 0.029, 0.027], st: 'nadel.arm', cuff: { tone: T.dark, st: 'damast.arm', knopf: T.paper, hemd: T.white, faden: T.mid } });
  haende(m, 'knochen'); beine(m, T.coal, { r: [0.05, 0.034, 0.031], st: 'nadel.bein', end: 0.13, tris: 260 }); schuhe(m, T.paper, 'spitz', { lang: 0.17, spitze: 0.016, tris: 250, je: (g, S, s, x, t) => { linien(m, g, [[[[x - 0.034, 0.06, 0.075], [x + t, 0.09, 0.1], [x + 0.04, 0.06, 0.075]], 0.012], [[[x - 0.035, 0.05, -0.02], [x - 0.01, 0.07, -0.05], [x + 0.03, 0.05, -0.03]],
    0.01]], { tone: T.ink, under: T.paper, bones: 'foot' + S, seg: 3 }); m.add(K.tube([[x, 0.105, -0.01, 0.022], [x, 0.16, -0.011, 0.02]], 7), { tone: T.paper, st: 'knochen.rund', bones: ['foot' + S, 'shin' + S] }); } });
  // Sein Herz hängt noch drin, Fleischreste am Schädel, Einschussloch, Nägel
  m.add(new Form(0.014).ball([0.012, 1.285, 0.012], [0.03, 0.036, 0.028]).ball([-0.008, 1.3, 0.008], [0.02, 0.022, 0.02]).tube([[0.018, 1.315, 0.004, 0.009], [0.022, 1.345, -0.004, 0.008], [0.004, 1.362, -0.012, 0.007]]).tube([[-0.004, 1.318, 0.006, 0.007], [-0.018, 1.345, 0, 0.006]]), { ...blut, bones: ['chest'], h: 0.005, tris: 260 });
    faeden(m, [[0.012, 1.25, 0.018, 0.09], [-0.004, 1.262, 0.012, 0.05]], ['chest', 'spine']); darm(m, [[0.03, 1.13, 0.03], [-0.03, 1.115, 0.045], [0.028, 1.095, 0.052], [-0.026, 1.075, 0.05], [0.024, 1.055, 0.056], [-0.01, 1.03, 0.06]], 0.0115, ['spine', 'hips'], { seg: 6, n: 3 });
  klecks(m, f, [[[-0.055, 1.6, 0.05], 0.013], [[0.05, 1.71, 0.05], 0.012]], [H]); klecks(m, jaw, [[[-0.045, 1.56, 0.03], 0.013]], [J]); for (const [a, b] of [[[0.052, 1.6, 0.02], [0.05, 1.572, 0.018]], [[-0.054, 1.602, 0.016], [-0.051, 1.57, 0.02]], [[-0.05, 1.6, 0.034], [-0.046, 1.566, 0.036]]]) m.add(K.tube([[...a, 0.0042], [...add(mix(a, b, 0.5), [a[0] * 0.05, 0, 0.002]),
    0.0028], [...b, 0.0042]], 5, { n: 1 }), { ...blut, bones: [H, J], line: 0.5 });
  m.at([-0.03, 1.7, 0.068], [-32, -24, 0], () => { m.add(K.cyl(0.0078, 0.0016, 10, 0.0003), { tone: T.ink, bones: H, line: 0 }, [0, 0, 0.003], [90, 0, 0]); for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3, e = 0.022 + 0.008 * (i % 2);
    m.stroke(null, [[Math.cos(a) * 0.007, Math.sin(a) * 0.007, 0.0035], [Math.cos(a + 0.25) * e * 0.6, Math.sin(a + 0.25) * e * 0.6, 0.0024], [Math.cos(a) * e, Math.sin(a) * e, -0.0005]], 0.0026, st(KN, { n: [0, 0, 1], seg: 2 })); } }); nagel(m, [0.062, 1.69, 0.0], [1, 0.3, 0.1], 0.02); nagel(m, [0.06, 1.672, -0.03], [1, 0.1, -0.3], 0.024);
    klecks(m, c, [[[0.105, 1.3, 0.05], 0.016], [[-0.11, 1.28, 0.03], 0.018]], TORSO);
  return m;
}

function baer() {
  const FE = T.grey, m = model({ eyes: [[0.036, 1.642, 0.075], [-0.036, 1.642, 0.075]], mehr: { wOhrL: ['head', [0.055, 1.695, 0.0], [0.085, 1.75, -0.005]], wOhrR: ['head', [-0.055, 1.695, 0.0], [-0.085, 1.75, -0.005]], wSchild: ['hips', [0.088, 1.0, -0.03], [0.13, 0.93, -0.035]], wDarm: ['hips', [0.02, 1.04, 0.105], [0.022, 0.93, 0.105]] } });
  const f = new Form(0.03);
  f.ball([0, 1.645, 0.012], [0.079, 0.083, 0.08]).ball([0, 1.6, 0.075], [0.044, 0.038, 0.046], { k: 0.025 }).tube([[0, 1.42, 0, 0.036], [0, 1.5, 0, 0.034], [0, 1.58, 0.005, 0.046]], { k: 0.03 });
  f.mirror(q => q.cone([0.014, 1.668, 0.092], [0.056, 1.678, 0.066], 0.012, 0.011, { k: 0.014 }).ball([0.05, 1.59, 0.03], [0.026, 0.03, 0.034], { k: 0.02 }).tube([[0.018, 1.635, 0.115, 0.004], [0.044, 1.615, 0.095, 0.005], [0.058, 1.585, 0.07, 0.004]], { cut: true, k: 0.01 }));
  f.ball([-0.036, 1.642, 0.088], 0.022, { cut: true, k: 0.006 }).rough(0.0022, 34).rough(0.0011, 95);
  m.add(f, { tone: schatten(FE, [[[0.036, 1.642, 0.09], 0.027, 0.45], [[0.045, 1.6, 0.09], 0.016, 0.25], [[0, 1.55, 0.05], 0.03, 0.3]]), st: 'fell.rund', bones: [H, 'neck', 'chest'], h: 0.0044, tris: 1250 }); const l = st(FE);
  m.add(new Form(0).ball([0, 1.609, 0.09], [0.034, 0.028, 0.034]).rough(0.0014, 50), { tone: T.light, st: 'borsten.rund', bones: H, h: 0.0042, tris: 220 }); m.add(new Form(0.004).ball([0, 1.623, 0.122], [0.015, 0.0105, 0.009]), { tone: T.ink, st: 'leder.rund', gloss: 0.8, bones: H, h: 0.003, tris: 80 });
    naht(m, f, [[0, 1.612, 0.13], [0.001, 1.6, 0.13], [0, 1.59, 0.12]], 3, 0.0022, st(T.light, { len: 0.004 }));
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; const p = [Math.cos(a) * 0.033, 1.609 + Math.sin(a) * 0.027, 0.11 - 0.01 * Math.abs(Math.cos(a))]; m.stroke(f, [p, add(p, [Math.cos(a) * 0.007, Math.sin(a) * 0.007, -0.006])], 0.0019, { ...l, even: true, lift: 0.003 }); }
  const jaw = new Form(0.02).tube([[0.034, 1.572, 0.04, 0.017], [0.02, 1.563, 0.085, 0.016], [0, 1.56, 0.1, 0.016], [-0.02, 1.563, 0.085, 0.016], [-0.034, 1.572, 0.04, 0.017]]).ball([0, 1.565, 0.05], [0.03, 0.017, 0.04]).rough(0.0015, 50);
  m.add(jaw, { tone: T.light, st: 'fell.rund', bones: J, h: 0.0046, tris: 230 }); m.add(new Form(0).ball([0, 1.58, 0.07], [0.034, 0.007, 0.042]), { tone: T.ink, bones: J, h: 0.004, tris: 50, line: 0 });
    m.add(K.tube([[0, 1.582, 0.06, 0.012], [0.004, 1.585, 0.09, 0.013], [0.01, 1.579, 0.112, 0.008]], 6, { n: 2, flat: [1, 0.4] }), { tone: T.grey, st: 'haut.rund', gloss: 0.6, bones: J, line: 0.6 });
  gebiss(m, [[0.036, 1.594, 0.08], [0.021, 1.593, 0.112], [0, 1.592, 0.1205], [-0.021, 1.593, 0.112], [-0.036, 1.594, 0.08]], [0, -1, 0.12], 'sfsbssfs', 0.0165, 0.0052, H); gebiss(m, [[0.029, 1.572, 0.074], [0.016, 1.571, 0.1], [-0.016, 1.571, 0.1], [-0.029, 1.572, 0.074]], [0, 1, 0.05], 'sf-ssbfs', 0.011, 0.0039, J);
  // Knopfauge links, halb abgerissen am Faden. Rechts eine leere Höhle, aus der ein Mensch schaut.
  m.at([0.0365, 1.6385, 0.09], [90, 0, 0], () => m.at([0, 0, 0], [-14, 0, -20], () => { const B = { bones: 'eyeL' }; m.add(K.lathe([[0, -0.004], [0.021, -0.004], [0.0225, 0.001], [0.021, 0.005], [0.0165, 0.004], [0.015, 0.0015], [0, 0.0015]], 15), { tone: T.ink, gloss: 0.25, ...B });
    for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.78; m.add(K.ball([0.0024, 0.0006, 0.0024], 5), { tone: T.light, ...B, line: 0 }, [Math.cos(a) * 0.0068, 0.0024, Math.sin(a) * 0.0068]); }
    for (const k of [1, -1]) m.add(K.tube([[0.005, 0.0044, 0.005 * k, 0.0011], [-0.005, 0.0044, -0.005 * k, 0.0011]], 4), { tone: T.paper, ...B, line: 0 }); m.stroke(null, [[0.017, 0.0055, -0.004], [0.013, 0.0045, -0.003], [0.015, 0.0045, 0.001], [0.009, 0.002, 0.003]], 0.0012, { ...B, n: [0, 1, 0], tone: T.light, under: T.ink, even: true, seg: 1 }); }));
  for (const [a, b, c] of [[[0.043, 1.655, 0.094], [0.054, 1.663, 0.1], [0.06, 1.655, 0.082]], [[0.03, 1.625, 0.1], [0.026, 1.605, 0.112], [0.032, 1.585, 0.113]], [[0.034, 1.624, 0.1], [0.038, 1.6, 0.114], [0.042, 1.59, 0.108]]]) m.add(K.tube([[...a, 0.0011], [...b, 0.0011], [...c, 0.0009]], 4, { n: 3 }), { tone: T.ink, bones: H, line: 0 });
  m.add(new Form(0).ball([-0.036, 1.642, 0.066], 0.0205), { tone: T.ink, bones: H, h: 0.004, tris: 70, line: 0 }); auge(m, 'R', [-0.036, 1.641, 0.0755], 0.0128, { dir: [-0.05, 0], pupil: 10, iris: 30, farbe: 0.78, adern: 7, lid: T.light, st: 'haut.rund', auf: 34, unten: 34, neig: 10 });
  for (let i = 0; i < 9; i++) { const a = i * 0.7; zotte(m, [-0.036 + Math.cos(a) * 0.0215, 1.642 + Math.sin(a) * 0.0215, 0.084 - 0.006 * Math.abs(Math.cos(a))], [Math.cos(a) * 0.01, Math.sin(a) * 0.01, 0.007], 0.0034, { tone: FE, st: 'fell.rund', bones: H, line: 0.6 }); }
  for (const s of [1, -1]) {
    const poly = Array.from({ length: 16 }, (_, i) => { const a = i / 16 * 6.283, r = 0.033 * (s < 0 && (i === 3 || i === 4) ? 0.45 : 1) * (1 + 0.05 * noise(i, s, 2)); return [Math.cos(a) * r, Math.sin(a) * r]; }), O = { bones: 'wOhr' + (s > 0 ? 'L' : 'R') };
    m.at([0.064 * s, 1.718, 0.002], [0, 18 * s, -25 * s], () => { m.add(K.prism(poly, 0.02, 0.006), { tone: FE, st: 'fell.flach', ...O }); m.add(blatt(poly.map(p => [p[0] * 0.62, p[1] * 0.62 - 0.002])), { tone: T.dark, st: 'kordel.flach', ...O, line: 0 }, [0, 0, 0.0106]);
      if (s < 0) for (let i = 0; i < 3; i++) zotte(m, [0.004 + i * 0.006, 0.02 - i * 0.002, 0], [0.003, 0.014 - i * 0.003, 0.004], 0.005, { tone: T.white, ...O, line: 0.6 });
      else { m.add(K.tube([[-0.02, -0.022, 0.011, 0.0011], [-0.008, -0.01, 0.0125, 0.0011], [0.008, 0.004, 0.0125, 0.0011], [0.02, 0.016, 0.011, 0.0011]], 4, { n: 0 }), { tone: T.white, gloss: 1, ...O, line: 0.4 }); } });
    linien(m, f, [[[[0.016 * s, 1.662, 0.1], [0.036 * s, 1.678, 0.09], [0.056 * s, 1.674, 0.07]], 0.0042], [[[0.012 * s, 1.655, 0.11], [0.018 * s, 1.645, 0.112], [0.014 * s, 1.636, 0.12]], 0.0024], [[[0.06 * s, 1.655, 0.07], [0.072 * s, 1.66, 0.045], [0.078 * s, 1.67, 0.02]], 0.0022]], l);
  }
  naht(m, f, [[0, 1.635, 0.13], [0.002, 1.68, 0.1], [0, 1.72, 0.05], [0, 1.73, 0], [0, 1.7, -0.07], [0, 1.62, -0.08], [0, 1.5, -0.05]], 17, 0.0024, { ...l, len: 0.0078 }); naht(m, f, [[-0.058, 1.7, 0.05], [-0.04, 1.715, 0.05], [-0.022, 1.7, 0.08]], 5, 0.0022, { ...l, len: 0.007 }); naht(m, f, [[0.055, 1.61, 0.07], [0.07, 1.59, 0.03]], 5, 0.0022, { ...l, len: 0.007 });
    flicken(m, f, [0.062, 1.625, 0.045], 0.03, 0.034, 0.3, { tone: T.paper, st: 'leinen.flach', bones: H });
  // Körper: Flicken, Bauchnaht mit herausquellender Füllung, Reißverschluss im Rücken und ein Aufziehschlüssel
  const b = torso([[0.96, 0.088, 0.07], [1.06, 0.088, 0.075, 0.004], [1.17, 0.094, 0.077, 0.004], [1.3, 0.1, 0.073], [1.38, 0.088, 0.058]], { shoulder: [0.112, 1.376, 0.043] }).rough(0.0028, 30).rough(0.001, 90);
  b.ball([0.018, 1.13, 0.085], [0.02, 0.042, 0.03], { cut: true, k: 0.006 }); m.add(b, { tone: FE, st: 'fell.rumpf', bones: TORSO, h: 0.0065, tris: 660 }); const lb = st(FE, { bones: TORSO });
  m.add(new Form(0.01).ball([0.018, 1.13, 0.068], [0.02, 0.04, 0.014]).ball([0.022, 1.11, 0.082], 0.012).ball([0.012, 1.135, 0.083], 0.013).ball([0.024, 1.152, 0.078], 0.01).rough(0.004, 80), { tone: T.white, st: 'borsten.rund', bones: TORSO, h: 0.0045, tris: 190 });
  naht(m, b, [[-0.004, 1.35, 0.1], [0, 1.26, 0.12], [0.01, 1.175, 0.12]], 7, 0.0028, { ...lb, len: 0.011 }); naht(m, b, [[0.022, 1.085, 0.12], [0.014, 1.03, 0.12], [0, 0.97, 0.12]], 5, 0.0028, { ...lb, len: 0.011 }); for (const s of [1, -1]) naht(m, b, [um(1.36, 95 * s), um(1.2, 90 * s), um(1.0, 90 * s)], 11, 0.0022, { ...lb, len: 0.008 });
  flicken(m, b, [-0.05, 1.235, 0.12], 0.056, 0.06, 0.2, { tone: T.dark, st: 'karo.flach', bones: TORSO }); flicken(m, b, [0.058, 1.03, 0.12], 0.05, 0.052, -0.25, { tone: T.paper, st: 'leinen.flach', bones: TORSO }); flicken(m, b, [0.05, 1.27, -0.1], 0.055, 0.065, 0.15, { tone: T.mid, st: 'kordel.flach', bones: TORSO });
  for (let i = 0; i < 2; i++) m.at([0.062 - i * 0.02, 1.2 - i * 0.052, 0.079], [0, 34 - i * 10, 62 + i * 14], () => { const B = { tone: T.white, gloss: 1, bones: TORSO, line: 0.5 }; m.add(K.tube([[-0.018, -0.003, 0.003, 0.0014], [0, 0, 0.0065, 0.0014], [0.018, -0.002, 0.003, 0.0014]], 4, { n: 0 }), B);
    m.add(K.tube([[-0.018, -0.003, 0.003, 0.0014], [-0.022, 0.003, 0.004, 0.0014], [-0.014, 0.007, 0.006, 0.0014], [0.014, 0.0055, 0.006, 0.0014]], 4, { n: 0 }), B); m.add(K.ball([0.0055, 0.006, 0.0032], 6), B, [0.017, 0.0015, 0.005]); });
  { const Z = y => { const [q, n] = b.snap([0, y, -0.12]); return add(q, mul(n, 0.0035)); }; m.stroke(b, [1.35, 1.28, 1.2, 1.1, 1.02].map(y => [0, y, -0.12]), 0.013, { ...lb, even: true });
    for (let i = 0; i < 22; i++) { const y = 1.345 - i * 0.0145, k = i % 2 ? 1 : -1; m.stroke(b, [[0.001 * k, y, -0.12], [0.0058 * k, y, -0.12]], 0.0042, { ...lb, tone: T.paper, under: T.ink, even: true, lift: 0.0085, seg: 1 }); } m.at(add(Z(1.27), [0, 0, -0.001]), () => { m.add(K.box(0.012, 0.014, 0.006, 0.002), { tone: T.light, gloss: 1, bones: TORSO });
    m.add(K.tube([[0, -0.004, -0.004, 0.003], [0, -0.03, -0.006, 0.0042]], 5, { flat: [1, 0.4] }), { tone: T.light, gloss: 1, bones: TORSO }); });
    const p = Z(1.13); m.add(K.tube([[...add(p, [0, 0, 0.004]), 0.011], [...add(p, [0, 0, -0.003]), 0.0105], [...add(p, [0, 0, -0.004]), 0.0055], [...add(p, [0, 0, -0.045]), 0.0048]], 9, { n: 0 }), { tone: T.light, st: 'blech.rund', gloss: 1, bones: TORSO });
      for (const s of [1, -1]) m.add(K.tube(Array.from({ length: 9 }, (_, i) => { const a = i / 8 * 6.283; return [p[0] + (0.021 - 0.019 * Math.cos(a)) * s, p[1] + 0.017 * Math.sin(a), p[2] - 0.046, 0.0042]; }), 5, { n: 0 }), { tone: T.light, st: 'blech.rund', gloss: 1, bones: TORSO }); }
  m.add(K.torus(0.05, 0.013, 16, 6), { tone: T.coal, st: 'strick.rund', bones: ['neck', 'chest'] }, [0, 1.43, 0.004], [8, 0, 0]);
  m.add(K.sheet((u, v) => { const x = (u - 0.5) * 0.12 * (1 - v); return [x + 0.012 * v, 1.435 - v * 0.105 - Math.abs(x) * 0.1, 0.06 + 0.024 * Math.sin(v * 2.4) - x * x * 4]; }, 5, 4, 0.004), { tone: T.coal, st: 'karo.flach', bones: ['chest'] });
  // Wäscheschild: bei 30 Grad waschen
  { const B = { bones: 'wSchild' }, Z = (u, v) => [0.09 + v * 0.052 + 0.004 * Math.sin(v * 4), 1.008 - v * 0.055 - 0.004 * Math.sin(v * 5), -0.012 - u * 0.04]; m.add(K.sheet(Z, 2, 3, 0.002), { tone: T.white, st: 'leinen.flach', ...B });
    const n = norm(cross(sub(Z(1, 0.5), Z(0, 0.5)), sub(Z(0.5, 1), Z(0.5, 0)))), o = { ...B, lift: 0.003 }, r = norm(sub(Z(1, 0.5), Z(0, 0.5))), h = norm(sub(Z(0.5, 0), Z(0.5, 1)));
    for (const k of [n[1] > 0 ? 1 : -1]) { const q = mul(n, 0.0026 * k); schrift(m, null, '30°', add(Z(0.5, 0.45), q), 0.017, { ...B, n: mul(n, k), under: T.white }, r, h); m.stroke(null, [add(Z(0.15, 0.62), q), add(Z(0.24, 0.84), q), add(Z(0.76, 0.84), q), add(Z(0.85, 0.62), q)], 0.0022, { ...o, n: mul(n, k), tone: T.ink, under: T.white, even: true, seg: 1 }); } }
  flicken(m, b, [-0.07, 1.33, 0.08], 0.036, 0.04, -0.4, { tone: T.light, st: 'nadel.flach', bones: ['chest', 'armR'] });
  aermel(m, FE, { je: (g, S, s, A) => { if (s > 0) flicken(m, g, A(0.33, 20), 0.036, 0.05, 0.7, { tone: T.dark, st: 'karo.flach', bones: 'armL' }); else naht(m, g, [A(0.6, 60), A(0.7, 20), A(0.8, 35)], 6, 0.0024, st(FE, { bones: 'foreR', len: 0.008 })); }, r: [0.042, 0.032, 0.03], falt: 0.0014, st: 'fell.arm', naht: 0, tris: 250 });
  for (const [S, s] of SIDES) for (const t of [0.1, 0.86]) { const B = { bones: (t < 0.5 ? 'arm' : 'fore') + S }, [x, y] = amArm(s, t, 0, 0), R = t < 0.5 ? 0.0425 : 0.0315; reif(m, [x, y, 0], [D * s, -D, 0], R, 0.003, { tone: T.ink, ...B, line: 0 }, 12, 3);
    for (let i = 0; i < 9; i++) { const w = i * 40 - 100, c = q => amArm(s, t + q, w, R + 0.0015), a = c(-0.02), e = c(0.022 + 0.008 * (i % 2)); m.stroke(null, [a, e], 0.0022, { n: norm(sub(c(0), [x, y, 0])), tone: T.ink, under: FE, ...B, even: true, seg: 1, lift: 0.002 }); } }
  haende(m, 'kralle');
  beine(m, FE, { r: [0.056, 0.04, 0.036], falt: 0.0012, end: 0.07, st: 'fell.bein', sts: ['fell.bein', 'kordel.bein'], tones: [FE, T.dark], tris: 290, je: (g, S, s, A) => { if (s > 0) flicken(m, g, A(0.52, 10), 0.05, 0.06, 0.15, { tone: T.paper, st: 'leinen.flach', bones: ['legL', 'shinL'] });
    else { flicken(m, g, A(0.7, 25), 0.044, 0.05, -0.3, { tone: T.light, st: 'karo.flach', bones: 'legR' }); naht(m, g, [A(0.4, 40), A(0.3, 20), A(0.2, 30)], 6, 0.0024, st(T.dark, { bones: 'shinR', len: 0.008, tone: T.paper })); } } });
  for (const [S, s] of SIDES) { reif(m, [0.075 * s, 0.83, 0.004], [0, 1, 0], 0.053, 0.0032, { tone: T.ink, bones: 'leg' + S, line: 0 }, 14, 3); for (let i = 0; i < 9; i++) { const w = (i * 34 - 130) * G, p = k => [0.075 * s + Math.sin(w) * (0.0535 + 0.001 * k), 0.83 + 0.011 * k, 0.004 + Math.cos(w) * 0.0535];
    m.stroke(null, [p(-1), p(1.1)], 0.0024, { n: [Math.sin(w), 0, Math.cos(w)], tone: T.ink, under: FE, bones: 'leg' + S, even: true, seg: 1, lift: 0.002 }); }
    const q = new Form(0.02).ball([0.088 * s, 0.05, 0.02], [0.044, 0.05, 0.062]).ball([0.096 * s, 0.035, 0.085], [0.04, 0.034, 0.05]).box([0.09 * s, -0.05, 0.05], [0.2, 0.054, 0.3], 0.001, { cut: true, k: 0.004 }).rough(0.0022, 40); m.add(q, { tone: FE, st: 'fell.rund', bones: 'foot' + S, h: 0.0055, tris: 270 });
      for (let i = -1; i <= 1; i++) { m.add(K.tube([[(0.098 + i * 0.021) * s, 0.036, 0.122, 0.0075], [(0.1 + i * 0.024) * s, 0.032, 0.142, 0.005], [(0.101 + i * 0.026) * s, 0.012, 0.158, 0.0006]], 5, { n: 0 }), { tone: T.paper, st: 'horn.rund', gloss: 0.4, bones: 'foot' + S });
      m.stroke(q, [[(0.088 + i * 0.02) * s, 0.06, 0.1], [(0.09 + i * 0.022) * s, 0.045, 0.125], [(0.091 + i * 0.023) * s, 0.02, 0.13]], 0.0026, st(FE, { bones: 'foot' + S })); } naht(m, q, [[0.05 * s, 0.03, -0.02], [0.046 * s, 0.045, 0.03], [0.055 * s, 0.04, 0.09]], 5, 0.0022, st(FE, { bones: 'foot' + S, len: 0.007 })); }
  // Unter dem Fell steckt jemand: Rippen im Bauch, Gedärm in der Naht, Maul voll Blut
  wunde(m, b, [-0.045, 1.09, 0.085], 0.028, 0.044, TORSO, { rippen: 3, rand: FE }); wunde(m, b, [0.05, 1.29, 0.08], 0.022, 0.03, TORSO, { rippen: 2, rand: FE }); darm(m, [[0.018, 1.145, 0.082], [0.034, 1.11, 0.1], [0.012, 1.085, 0.108], [0.036, 1.055, 0.106], [0.016, 1.02, 0.108], [0.03, 0.985, 0.104], [0.022, 0.95, 0.1]], 0.0115, ['spine', 'hips', 'wDarm'], { seg: 6, n: 3 });
    klecks(m, b, [[[-0.02, 1.02, 0.12], 0.026], [[0.07, 1.12, 0.07], 0.016]], TORSO);
  klecks(m, f, [[[-0.03, 1.59, 0.1], 0.016], [[-0.04, 1.615, 0.1], 0.012]], [H]); klecks(m, jaw, [[[0, 1.555, 0.13], 0.017]], [J]); faeden(m, [[0.012, 1.548, 0.112, 0.05], [-0.014, 1.55, 0.108, 0.034], [0.024, 1.555, 0.095, 0.02]], J); kratzer(m, f, [0.02, 1.715, 0.07], [0.068, 1.672, 0.04], 0.0036, [0.004, 0.01, 0], [H]);
  m.at([-0.03, 1.728, 0.0], [0, 0, 24], () => { m.add(K.tube([[0, -0.02, 0, 0.0012], [0, 0.05, 0, 0.0014]], 4), { tone: T.white, gloss: 1, bones: H, line: 0.6 }); m.add(K.tube([[0, 0.046, 0, 0.0012], [0.02, 0.02, 0.012, 0.0012], [0.012, -0.03, 0.03, 0.0012]], 4, { n: 3 }), { tone: T.ink, bones: H, line: 0 }); }); nagel(m, [0.03, 1.72, 0.03], [0.3, 1, 0.2], 0.024);
  return m;
}

/** Halskrause oder Rüsche: n Falten zwischen den Halbmessern ri und ra, flach und billig, Saum in Tusche */
function krause(m, p, ri, ra, n, h, mat, o = {}) {
  const N = n * 2, pos = [], nrm = [], idx = [], z = o.z ?? 1, ab = o.ab ?? 0.012, q = (i, v) => { const a = i / N * 6.28319, r = (ri + (ra - ri) * v) * (1 + (o.rag ?? 0.03) * noise(i % N * 1.7, 3, ra * 90) * v); return [Math.sin(a) * r, ab * -v * v + h * v * (i % 2 ? 1 : -1), Math.cos(a) * r * z]; }, V_ = [0, 0.55, 1];
  for (let i = 0; i < N; i++) for (let j = 0; j < 2; j++) { const P = [q(i, V_[j]), q(i + 1, V_[j]), q(i + 1, V_[j + 1]), q(i, V_[j + 1])], g = norm(cross(sub(P[1], P[3]), sub(P[2], P[0]))), k = g[1] < 0 ? -1 : 1, e = pos.length / 3;
    for (const s of [1, -1]) for (const x of P) { pos.push(...add(x, mul(g, 0.0007 * s))); nrm.push(...mul(g, s)); } const vorn = [0, 1, 2, 0, 2, 3], c = norm(cross(sub(P[1], P[0]), sub(P[2], P[0]))), gl = V.dot(c, g) > 0; for (const s of [0, 1]) { const w = (s === 0) === gl ? vorn : [0, 2, 1, 0, 3, 2]; idx.push(...w.map(t => e + s * 4 + t)); } }
  m.add({ pos, nrm, idx }, { sharp: 0, line: 0.7, ...mat }, p, o.rot); m.at(p, o.rot ?? [0, 0, 0], () => m.stroke(null, Array.from({ length: N + 1 }, (_, i) => q(i, 1.004)), o.saum ?? 0.0026, { n: [0, 1, 0], seg: 1, even: true, tone: T.ink, under: mat.tone, bones: mat.bones, lift: 0.0012 }));
}
function clown() {
  const m = model({ eyes: [[0.032, 1.642, 0.07], [-0.032, 1.642, 0.07]], mehr: { wHut: ['head', [0.03, 1.84, 0.01], [0.055, 1.93, 0.02]], wHupe: ['hips', [0.098, 1.0, 0.05], [0.115, 0.87, 0.06]], wBallon: ['hips', [-0.1, 1.0, 0.03], [-0.125, 0.78, 0.04]], wHaarL: ['head', [0.062, 1.66, -0.01], [0.13, 1.66, -0.02]], wHaarR: ['head', [-0.062, 1.66, -0.01], [-0.13, 1.66,
    -0.02]] } }), WE = T.white;
  const f = new Form(0.03);
  f.ball([0, 1.66, 0.0], [0.068, 0.08, 0.08]).ball([0, 1.6, 0.03], [0.054, 0.06, 0.055]).tube([[0, 1.56, 0.052, 0.024], [0, 1.53, 0.07, 0.016], [0, 1.517, 0.088, 0.009]], { k: 0.03 }).tube([[0, 1.42, 0, 0.033], [0, 1.5, 0, 0.031], [0, 1.58, 0, 0.042]], { k: 0.03 });
  f.mirror(q => q.ball([0.046, 1.614, 0.048], [0.02, 0.015, 0.019], { k: 0.016 }).ball([0.05, 1.583, 0.045], [0.018, 0.024, 0.02], { cut: true, k: 0.02 }).cone([0.012, 1.667, 0.077], [0.05, 1.68, 0.056], 0.0105, 0.008, { k: 0.012 }).ball([0.032, 1.642, 0.083], [0.0185, 0.017, 0.018], { cut: true, k: 0.007 }).tube([[0.016, 1.612, 0.092, 0.003], [0.036, 1.6, 0.08, 0.004], [0.05,
    1.575, 0.062, 0.003]], { cut: true, k: 0.007 }));
  f.ball([0, 1.573, 0.088], [0.046, 0.0165, 0.03], { cut: true, k: 0.004 });
  m.add(f, { tone: schatten(WE, [[[0.032, 1.642, 0.075], 0.022, 0.5], [[0.05, 1.583, 0.05], 0.018, 0.3], [[0, 1.5, 0.03], 0.03, 0.25]]), st: 'leder.rund', bones: [H, 'neck', 'chest'], h: 0.0043, tris: 1240 }); const l = st(WE);
  m.add(new Form(0).ball([0, 1.574, 0.06], [0.047, 0.019, 0.018]), { tone: T.ink, bones: H, h: 0.004, tris: 80, line: 0 }); m.add(K.tube([[0, 1.565, 0.055, 0.012], [0.004, 1.566, 0.08, 0.012], [0.01, 1.559, 0.098, 0.007]], 6, { n: 2, flat: [1, 0.4] }), { tone: T.mid, st: 'haut.rund', gloss: 0.7, bones: J, line: 0.6 });
  gebiss(m, [[0.041, 1.592, 0.06], [0.023, 1.588, 0.0795], [0, 1.586, 0.0855], [-0.023, 1.588, 0.0795], [-0.041, 1.592, 0.06]], [0, -1, 0.03], 'ssbssf-ssgsss', 0.017, 0.0042, H, { vary: 0.45, tone: T.light });
    gebiss(m, [[0.039, 1.565, 0.058], [0.021, 1.557, 0.0775], [0, 1.555, 0.083], [-0.021, 1.557, 0.0775], [-0.039, 1.565, 0.058]], [0, 1, 0.03], 'sss-sssbss-s', 0.0125, 0.0038, J, { vary: 0.45, tone: T.light });
  // Schminke: breites Maul, Rauten durch die Augen, unter der Farbe platzt die Haut
  for (const [a, w] of [[[[0.066, 1.612, 0.04], [0.042, 1.6, 0.068], [0, 1.594, 0.09], [-0.042, 1.6, 0.068], [-0.066, 1.612, 0.04]], 0.0068], [[[0.066, 1.612, 0.04], [0.044, 1.563, 0.064], [0, 1.544, 0.085], [-0.044, 1.563, 0.064], [-0.066, 1.612, 0.04]], 0.0085]]) m.stroke(f, a, w, { ...l, seg: 3 });
  m.stroke(f, [[0.066, 1.604, 0.05], [0.05, 1.6, 0.075], [0.022, 1.613, 0.095], [0, 1.616, 0.1], [-0.022, 1.613, 0.095], [-0.05, 1.6, 0.075], [-0.066, 1.604, 0.05]], 0.0012, { ...l, even: true });
  for (const s of [1, -1]) {
    m.stroke(f, [[0.033 * s, 1.712, 0.07], [0.034 * s, 1.685, 0.075], [0.0345 * s, 1.664, 0.08]], 0.017, l); m.stroke(f, [[0.034 * s, 1.626, 0.08], [0.036 * s, 1.61, 0.075], [0.037 * s, 1.58, 0.07]], 0.0085, l);
    linien(m, f, [[[[0.054 * s, 1.65, 0.07], [0.064 * s, 1.656, 0.05], [0.068 * s, 1.668, 0.03]], 0.0024], [[[0.054 * s, 1.643, 0.07], [0.066 * s, 1.643, 0.045], [0.07 * s, 1.648, 0.02]], 0.002], [[[0.012 * s, 1.66, 0.09], [0.008 * s, 1.672, 0.09], [0.012 * s, 1.685, 0.085]], 0.0026], [[[0.05 * s, 1.612, 0.072], [0.058 * s, 1.59, 0.055], [0.052 * s, 1.565, 0.05]], 0.0022],
      [[[0.012 * s, 1.545, 0.09], [0.022 * s, 1.535, 0.08], [0.02 * s, 1.522, 0.08]], 0.0018]], l);
    auge(m, s > 0 ? 'L' : 'R', [0.032 * s, 1.642, 0.069], s > 0 ? 0.0178 : 0.0142, { dir: [0.08, 0], pupil: s > 0 ? 7 : 14, iris: s > 0 ? 21 : 36, farbe: 0.8, adern: 8, lid: T.light, st: 'haut.rund', auf: s > 0 ? 50 : 14, unten: s > 0 ? 42 : 24, neig: -10 });
    for (let i = 0; i < 11; i++) { const a = i / 11 * 3.4 - 1.3; zotte(m, [0.06 * s, 1.655 + Math.sin(a) * 0.032, -0.012 + Math.cos(a) * 0.03], [(0.056 + 0.026 * noise(i, s, 1)) * s, Math.sin(a) * 0.055 + 0.004, Math.cos(a) * 0.036 - 0.014], 0.0145, { tone: i % 3 ? T.coal : T.dark, st: 'fell.rund', bones: 'wHaar' + (s > 0 ? 'L' : 'R'), line: 0.9 }, 0.25); }
  }
  m.add(K.ball(0.0168, 12), { tone: T.ink, st: 'leder.rund', gloss: 1, bones: H }, [0, 1.618, 0.1]);
  // Spitzhut, geflickt, mit müder Spitze
  m.at([0.012, 1.735, -0.008], [-10, 0, -13], () => { m.add(K.lathe([[0.05, -0.004], [0.052, 0.0], [0.047, 0.01], [0.037, 0.05], [0.026, 0.094]], 15), { tone: WE, st: 'raute.rund', bones: H });
    m.add(K.tube([[0, 0.09, 0, 0.0265], [-0.002, 0.125, 0.004, 0.018], [0.012, 0.155, 0.012, 0.0115], [0.035, 0.158, 0.018, 0.0055]], 9, { n: 2 }), { tone: WE, st: 'raute.rund', bones: ['wHut', H] });
    for (const [p, r, bo] of [[[0.043, 0.152, 0.02], 0.0145, 'wHut'], [[0, 0.093, 0.028], 0.011, H], [[0, 0.045, 0.04], 0.0125, H]]) m.add(new Form(0).ball(p, r).rough(0.003, 160), { tone: T.coal, st: 'fell.rund', bones: bo, h: 0.004, tris: 84 });
    m.at([0, 0.002, 0], () => krause(m, [0, 0, 0], 0.045, 0.063, 13, 0.004, { tone: T.paper, st: 'leinen.rund', bones: H }, { ab: 0.004 })); naht(m, new Form(0).cone([0, 0.0, 0], [0, 0.18, 0], 0.052, 0.004), [[-0.03, 0.02, 0.05], [-0.024, 0.05, 0.05], [-0.02, 0.08, 0.04]], 5, 0.0024, st(WE, { len: 0.007 })); });
  krause(m, [0, 1.442, 0.004], 0.028, 0.14, 17, 0.0135, { tone: WE, st: 'leinen.flach', bones: ['neck', 'chest'] }, { z: 0.92, ab: 0.02 }); krause(m, [0, 1.42, 0.004], 0.04, 0.165, 19, 0.015, { tone: T.paper, st: 'leinen.flach', bones: ['neck', 'chest'] }, { z: 0.92, ab: 0.026, rag: 0.06 });
  // Zweifarbiger, schmaler Anzug mit Rauten und Bommeln
  const half = (s, t) => { const b = torso([[0.97, 0.09, 0.07], [1.07, 0.082, 0.067], [1.2, 0.095, 0.074], [1.34, 0.102, 0.07], [1.39, 0.09, 0.058]], { shoulder: [0.116, 1.376, 0.043], fold: 0.003 }); b.box([-0.25 * s, 1.2, 0], [0.25, 0.4, 0.3], 0.0005, { cut: true, k: 0.0005 });
    m.add(b, { tone: t, st: 'raute.rumpf', bones: TORSO, h: 0.0068, tris: 340 }); return b; }, bl = half(1, WE), br = half(-1, T.coal);
  linien(m, bl, [[[um(1.32, 60), um(1.24, 55), um(1.14, 62)], 0.0026], [[um(1.1, 80), um(1.07, 55), um(1.085, 25)], 0.0028], [[um(1.06, 70), um(1.045, 45), um(1.055, 25)], 0.0022], [[um(1.3, 140), um(1.2, 150), um(1.08, 145)], 0.0026]], st(WE, { bones: TORSO }));
    linien(m, br, [[[um(1.32, -60), um(1.24, -55), um(1.14, -62)], 0.0026], [[um(1.1, -80), um(1.07, -55), um(1.085, -25)], 0.0028], [[um(1.3, -140), um(1.2, -150), um(1.08, -145)], 0.0026]], st(T.coal, { bones: TORSO, tone: T.mid }));
  for (let i = 0; i < 4; i++) { const y = 1.33 - i * 0.082, z = 0.077 - (i === 2 ? 0.004 : 0); if (i === 2) { m.stroke(bl, [[0.001, y, 0.12], [0.004, y - 0.012, 0.12], [0.002, y - 0.022, 0.12]], 0.0016, st(WE, { bones: TORSO, even: true })); continue;
    } m.add(new Form(0).ball([0, y, z], 0.0155).rough(0.0035, 150), { tone: i % 2 ? T.paper : T.grey, st: 'fell.rund', bones: TORSO, h: 0.004, tris: 100 }); }
  flicken(m, br, [-0.055, 1.02, 0.1], 0.044, 0.044, 0.25, { tone: T.light, st: 'karo.flach', bones: ['hips', 'spine'] }); naht(m, br, [[-0.06, 1.3, -0.1], [-0.045, 1.22, -0.1], [-0.055, 1.14, -0.1]], 7, 0.0026, { ...st(T.coal, { bones: TORSO }), tone: T.paper, len: 0.01 });
  skirt(m, 4, 356, [[1.0, 0.087, 0.068], [0.965, 0.112, 0.09], [0.925, 0.132, 0.11]], { tone: T.light, st: 'leinen.rumpf', bones: ['hips', 'legL', 'legR'] }, { nu: 32, nv: 2, waves: 10, fold: 0.09, lines: 0, rag: 0.008 });
  // Spritzblume: in der Mitte sitzt ein Auge. Hupe am Gürtel, ein Ballon ohne Luft.
  { const [q, n] = bl.snap([0.066, 1.318, 0.1]), B = { bones: 'chest' }, p = add(q, mul(n, 0.012)); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283, d = [Math.cos(a), Math.sin(a), 0];
    m.add(K.tube([[...add(p, mul(d, 0.006)), 0.005], [...add(p, add(mul(d, 0.018), [0, 0, 0.003])), 0.0085], [...add(p, add(mul(d, 0.028), [0, i % 3 ? 0 : -0.006, -0.002])), 0.003]], 5, { n: 0, flat: [1, 0.35], up: [0, 0, 1] }), { tone: i === 4 ? T.light : T.paper, st: 'adern.flach', ...B, line: 0.7 });
    } m.add(K.ball([0.0115, 0.0115, 0.009], 9), { tone: WE, gloss: 1, ...B, line: 0.5 }, add(p, [0, 0, 0.003])); m.add(K.ball([0.0055, 0.0055, 0.002], 8), { tone: T.mid, gloss: 1, ...B, line: 0 }, add(p, [0.001, -0.001, 0.0118])); m.add(K.ball([0.0028, 0.0028, 0.0015], 6), { tone: T.ink, ...B, line: 0 }, add(p, [0.001, -0.001, 0.0134]));
    m.add(K.tube([[...add(p, [0, 0, -0.004]), 0.0024], [...add(q, [0.012, -0.03, 0.004]), 0.0024], [...add(q, [0.02, -0.065, 0.002]), 0.0024]], 4, { n: 2 }), { tone: T.ink, bones: ['chest'], line: 0 }); }
  m.at([0.105, 0.955, 0.075], [8, 20, 10], () => { const B = { bones: 'wHupe' }; m.add(K.lathe([[0, 0.062], [0.012, 0.06], [0.0185, 0.046], [0.017, 0.032], [0.006, 0.022], [0.006, 0.016]], 11), { tone: T.ink, st: 'leder.rund', gloss: 0.6, ...B });
    m.add(K.lathe([[0.0065, 0.018], [0.0065, -0.02], [0.009, -0.045], [0.02, -0.068], [0.0185, -0.068], [0.006, -0.044]], 11), { tone: T.light, st: 'blech.rund', gloss: 1, ...B }); for (const y of [0.012, -0.018]) m.add(K.torus(0.0072, 0.0022, 10, 4), { tone: T.paper, gloss: 1, ...B, line: 0.5 }, [0, y, 0]); });
  { const B = { bones: 'wBallon' }; m.add(K.tube([[-0.092, 1.0, 0.05, 0.0012], [-0.118, 0.92, 0.09, 0.0012], [-0.114, 0.872, 0.092, 0.0012]], 4, { n: 3 }), { tone: T.paper, ...B, line: 0 });
    m.add(K.tube([[-0.114, 0.874, 0.092, 0.007], [-0.115, 0.866, 0.092, 0.0028], [-0.119, 0.845, 0.093, 0.013], [-0.126, 0.805, 0.094, 0.0215], [-0.131, 0.765, 0.093, 0.017], [-0.132, 0.742, 0.092, 0.004]], 8, { n: 1, flat: [1, 0.55] }), { tone: T.grey, st: 'haut.rund', gloss: 0.7, ...B });
    for (const k of [-1, 0, 1]) m.stroke(null, [[-0.118 + k * 0.005, 0.85, 0.101], [-0.125 + k * 0.011, 0.815, 0.1065], [-0.128 + k * 0.006, 0.78, 0.104]], 0.002, { ...B, n: [0, 0, 1], tone: T.ink, under: T.grey }); }
  aermel(m, T.coal, { r: [0.04, 0.032, 0.03], st: 'raute.arm' }); for (const [S, s] of SIDES) m.at([0.5 * s, 1.02, 0], [0, 0, 45 * s], () => krause(m, [0, 0.008, 0], 0.026, 0.063, 12, 0.0075, { tone: WE, st: 'leinen.flach', bones: 'fore' + S }));
  haende(m, 'clown'); beine(m, WE, { r: [0.055, 0.04, 0.032], st: 'raute.bein', tones: [T.coal, WE], end: 0.12, tris: 290 }); for (const [S, s] of SIDES) krause(m, [0.085 * s, 0.142, -0.008], 0.03, 0.063, 12, 0.0065, { tone: WE, st: 'leinen.flach', bones: 'shin' + S });
  schuhe(m, T.coal, 'spitz', { lang: 0.19, spitze: 0.02, curl: true, gloss: 0.9, schnuer: false, tris: 340, je: (g, S, s, x, t) => { m.add(K.ball(0.0115, 8), { tone: T.paper, st: 'fell.rund', bones: 'foot' + S }, [x + t * 1.1, 0.108, 0.176]); if (s < 0) { m.add(K.ball([0.024, 0.012, 0.018], 8), { ...blut, bones: 'foot' + S, line: 0 }, [x + t * 0.75, 0.026, 0.1]);
    for (let i = 0; i < 4; i++) { const p = [x + t * 0.6 + (i - 1.5) * 0.0115, 0.024 - 0.001 * Math.abs(i - 1), 0.112]; m.add(K.tube([[...p, 0.0062], [...add(p, [0.001 * i, -0.001, 0.014]), 0.0066], [...add(p, [0.001 * i, -0.004, 0.022]), 0.004]], 6, { n: 0 }), { tone: T.paper, st: 'haut.rund', bones: 'foot' + S, line: 0.7 });
    m.add(K.ball([0.0038, 0.0014, 0.0042], 5), { tone: T.ink, bones: 'foot' + S, line: 0 }, add(p, [0.001 * i, 0.0044, 0.0165])); } } else flicken(m, g, [x + t * 0.8, 0.1, 0.07], 0.03, 0.034, 0.3, { tone: T.mid, st: 'leder.flach', bones: 'foot' + S }); } });
  // Das Grinsen ist aufgeschnitten und zugeklammert, blutige Tränen, Nägel als Haarschmuck, Messer im Bauch
  for (const s of [1, -1]) { naht(m, f, [[0.044 * s, 1.6, 0.068], [0.058 * s, 1.608, 0.05], [0.064 * s, 1.626, 0.03], [0.066 * s, 1.645, 0.012]], 7, 0.0046, rot({ len: 0.0085, faden: T.ink })); m.stroke(f, [[0.03 * s, 1.626, 0.08], [0.031 * s, 1.61, 0.078], [0.03 * s, 1.55 + 0.02 * (s < 0), 0.07]], 0.0052, rot());
    m.stroke(f, [[0.04 * s, 1.627, 0.08], [0.0425 * s, 1.612, 0.075], [0.0415 * s, 1.596, 0.07]], 0.0036, rot()); nagel(m, [0.03 * s, 1.725, 0.045], [0.5 * s, 1, 0.45], 0.026); nagel(m, [0.012 * s, 1.722, 0.062], [0.2 * s, 0.8, 0.8], 0.02); }
  klecks(m, f, [[[0.008, 1.55, 0.1], 0.014]], [H]); faeden(m, [[0.012, 1.545, 0.08, 0.042], [-0.02, 1.553, 0.072, 0.028]], J); klecks(m, bl, [[[0.075, 1.16, 0.09], 0.028], [[0.03, 1.05, 0.1], 0.022]], TORSO); klecks(m, br, [[[-0.05, 1.3, 0.1], 0.018]], TORSO);
  wunde(m, bl, [0.055, 1.1, 0.075], 0.017, 0.012, TORSO, { fetzen: 0 }); m.at([0.058, 1.102, 0.072], [96, 14, 0], () => { const B = { bones: ['spine', 'hips'] }; m.add(K.prism([[-0.0085, -0.02], [0.0085, -0.02], [0.0085, 0.034], [-0.0085, 0.034]], 0.003, 0.001), { tone: WE, gloss: 1, ...B });
    m.add(K.box(0.03, 0.006, 0.011, 0.002), { tone: T.mid, gloss: 0.7, ...B }, [0, 0.036, 0]); m.add(K.tube([[0, 0.038, 0, 0.0085], [0, 0.066, 0, 0.0075], [0, 0.092, 0, 0.0092]], 7, { n: 1 }), { tone: T.ink, st: 'holz.rund', ...B }); for (const y of [0.05, 0.078]) m.add(K.torus(0.0088, 0.0014, 8, 3), { tone: T.light, gloss: 1, ...B, line: 0 }, [0, y, 0]); });
  return m;
}

function graf() {
  const FE = T.dark, m = model({ lean: 0.02, eyes: [[0.031, 1.652, 0.094], [-0.031, 1.652, 0.094]], mehr: { wOhrL: ['head', [0.045, 1.71, 0.018], [0.075, 1.8, 0.01]], wOhrR: ['head', [-0.045, 1.71, 0.018], [-0.075, 1.8, 0.01]], wUmhang: ['chest', [0, 1.2, -0.11], [0, 0.75, -0.2]], wSaum: ['wUmhang', [0, 0.75, -0.2], [0, 0.28, -0.26]], wMarke: ['chest', [0.0, 1.345, 0.135], [0,
    1.28, 0.14]] } });
  const f = new Form(0.03);
  f.ball([0, 1.655, 0.02], [0.068, 0.07, 0.082]).tube([[0, 1.622, 0.08, 0.043], [0, 1.612, 0.14, 0.031], [0, 1.602, 0.198, 0.0225]], { k: 0.03 }).tube([[0, 1.42, 0.01, 0.046], [0, 1.52, 0.012, 0.045], [0, 1.6, 0.02, 0.052]], { k: 0.03 });
  f.mirror(q => q.cone([0.011, 1.674, 0.108], [0.054, 1.69, 0.078], 0.013, 0.0095, { k: 0.012 }).ball([0.032, 1.652, 0.108], [0.02, 0.016, 0.02], { cut: true, k: 0.007 }).ball([0.046, 1.622, 0.07], [0.024, 0.024, 0.034], { k: 0.018 }).cone([0.0135, 1.634, 0.12], [0.009, 1.62, 0.185], 0.012, 0.009, { k: 0.01 }).tube([[0.026, 1.626, 0.13, 0.003], [0.03, 1.612, 0.155, 0.004],
    [0.022, 1.608, 0.185, 0.003]], { cut: true, k: 0.007 })).rough(0.0016, 45);
  m.add(f, { tone: schatten(FE, [[[0.032, 1.652, 0.105], 0.024, 0.5], [[0.03, 1.6, 0.12], 0.02, 0.25], [[0, 1.5, 0.04], 0.03, 0.2]]), st: 'fell.rund', bones: [H, 'neck', 'chest'], h: 0.0045, tris: 1180 }); const l = st(FE, { tone: T.ink }), hell = st(FE, { tone: T.grey });
  const jaw = new Form(0.02).tube([[0.034, 1.583, 0.05, 0.018], [0.021, 1.572, 0.12, 0.014], [0, 1.57, 0.172, 0.0125], [-0.021, 1.572, 0.12, 0.014], [-0.034, 1.583, 0.05, 0.018]]).ball([0, 1.575, 0.09], [0.025, 0.014, 0.06]); m.add(jaw, { tone: FE, st: 'fell.rund', bones: J, h: 0.0046, tris: 230 });
  m.add(new Form(0).ball([0, 1.587, 0.11], [0.024, 0.006, 0.062]), { tone: T.ink, bones: J, h: 0.004, tris: 50, line: 0 }); m.add(K.tube([[0.0, 1.588, 0.09, 0.013], [0.004, 1.59, 0.16, 0.0125], [0.012, 1.58, 0.197, 0.0115], [0.015, 1.552, 0.206, 0.0085], [0.014, 1.54, 0.202, 0.003]], 7, { n: 2, flat: [1, 0.45] }), { tone: T.light, st: 'haut.rund', gloss: 0.5, bones: J });
    m.stroke(null, [[0.004, 1.597, 0.165], [0.012, 1.588, 0.201], [0.015, 1.558, 0.2125]], 0.002, st(T.light, { bones: J, n: [0, 0.6, 0.8] }));
  const na = new Form(0.004).ball([0, 1.616, 0.22], [0.0175, 0.0125, 0.0125]).ball([0.009, 1.614, 0.232], 0.004, { cut: true }).ball([-0.009, 1.614, 0.232], 0.004, { cut: true }); m.add(na, { tone: T.ink, st: 'leder.rund', gloss: 0.9, bones: H, h: 0.0032, tris: 120 });
  for (const s of [1, -1]) {
    gebiss(m, [[0.012 * s, 1.59, 0.205], [0.0245 * s, 1.594, 0.16], [0.034 * s, 1.599, 0.1]], [0, -1, 0], s > 0 ? 'sfss-sss' : 'sbs-ssgs', 0.0205, 0.0048, H, { vary: 0.4 }); gebiss(m, [[0.01 * s, 1.579, 0.172], [0.021 * s, 1.581, 0.13], [0.028 * s, 1.586, 0.09]], [0, 1, 0], 'fs-ssbs', 0.0125, 0.0037, J, { vary: 0.35 });
    auge(m, s > 0 ? 'L' : 'R', [0.031 * s, 1.652, 0.094], 0.0148, { dir: [0.14, 0], pupil: 9, iris: s > 0 ? 30 : 44, farbe: s > 0 ? 0.8 : 0.9, adern: 6, lid: T.coal, st: 'fell.rund', auf: 18, unten: 28, neig: 26, traene: 0.2 });
      if (s < 0) naht(m, f, [[-0.036, 1.7, 0.09], [-0.043, 1.675, 0.1], [-0.05, 1.63, 0.09], [-0.052, 1.61, 0.08]], 6, 0.0028, st(FE, { tone: T.light, len: 0.0058, faden: T.ink }));
    const ohr = [[-0.026, 0], [-0.03, 0.03], [-0.018, 0.075], [0.002, 0.118], [0.01, 0.09], ...(s > 0 ? [[0.024, 0.074], [0.013, 0.064]] : []), [0.027, 0.045], [0.028, 0]], O = { bones: 'wOhr' + (s > 0 ? 'L' : 'R') };
    m.at([0.043 * s, 1.698, 0.018], [-6, 14 * s, -17 * s], () => { m.add(K.prism(ohr, 0.013, 0.004), { tone: FE, st: 'fell.flach', ...O }); m.add(blatt(ohr.map(p => [p[0] * 0.6, p[1] * 0.72 + 0.008])), { tone: T.grey, st: 'adern.flach', ...O, line: 0 }, [0, 0, 0.0072]);
      for (let i = 0; i < 3; i++) zotte(m, [(i - 1) * 0.008, 0.006, 0.006], [(i - 1) * 0.005, 0.034 - 0.006 * Math.abs(i - 1), 0.008], 0.0045, { tone: T.mid, ...O, line: 0.6 });
      if (s < 0) for (const y of [0.03, 0.05]) m.at([-0.026 + (y - 0.03) * 0.4, y, 0], [0, 70, 0], () => m.add(K.torus(0.0078, 0.0016, 9, 4), { tone: T.paper, gloss: 1, ...O, line: 0.5 }, undefined, undefined)); });
    for (let i = 0; i < 9; i++) zotte(m, [(0.05 + 0.004 * noise(i, s, 1)) * s, 1.658 - i * 0.0175, 0.052 - i * 0.0065], [(0.04 - i * 0.0015 + 0.008 * noise(i, s, 2)) * s, -0.036 - 0.01 * noise(i, 4, s), -0.024], 0.0135, { tone: i % 2 ? FE : T.mid, st: 'fell.rund', bones: i > 5 ? 'neck' : H, line: 0.85 }, 0.06);
    linien(m, f, [[[[0.012 * s, 1.645, 0.128], [0.022 * s, 1.633, 0.138], [0.028 * s, 1.625, 0.135]], 0.0028], [[[0.01 * s, 1.638, 0.146], [0.021 * s, 1.626, 0.155], [0.027 * s, 1.617, 0.15]], 0.0025], [[[0.009 * s, 1.63, 0.165], [0.018 * s, 1.62, 0.17], [0.024 * s, 1.61, 0.17]], 0.0022], [[[0.015 * s, 1.672, 0.115], [0.034 * s, 1.679, 0.108], [0.054 * s, 1.69, 0.085]],
      0.004]], l); linien(m, f, [[[[0.05 * s, 1.66, 0.085], [0.06 * s, 1.668, 0.065], [0.066 * s, 1.68, 0.045]], 0.0022], [[[0.05 * s, 1.645, 0.088], [0.062 * s, 1.645, 0.065], [0.068 * s, 1.652, 0.04]], 0.0018], [[[0.036 * s, 1.602, 0.11], [0.046 * s, 1.605, 0.09], [0.056 * s, 1.618, 0.07]], 0.0022]], hell);
    for (let i = 0; i < 3; i++) m.add(K.ball(0.0016, 4), { tone: T.ink, bones: H, line: 0 }, f.snap([(0.02 + i * 0.002) * s, 1.612 - i * 0.004, 0.19 - i * 0.012], 6)[0]);
  }
  for (let i = 0; i < 8; i++) { const y = 1.725 - i * 0.026; zotte(m, [0.016 * Math.sin(i * 2.4), y, i < 3 ? 0.0 - i * 0.02 : -0.05 - Math.min(i, 5) * 0.001], [0.02 * Math.sin(i * 1.7), i < 3 ? 0.038 : -0.03, -0.058], 0.018, { tone: i % 2 ? FE : T.coal, st: 'fell.rund', bones: i > 6 ? 'neck' : H }, 0.05); }
  // Weste aus Damast mit fehlendem Knopf, Uhrkette, Orden mit Einschuss, Hundemarke
  const v = torso([[0.98, 0.09, 0.07], [1.08, 0.084, 0.068], [1.2, 0.099, 0.078, 0.006], [1.34, 0.112, 0.078, 0.012], [1.39, 0.095, 0.06, 0.014]], { shoulder: [0.118, 1.376, 0.044], lean: 0.014, fold: 0.002 }); m.add(v, { tone: T.grey, st: 'damast.rumpf', bones: TORSO, h: 0.0068, tris: 440 }); const lv = st(T.grey, { bones: TORSO });
  m.stroke(v, [[0.012, 1.3, 0.13], [0.011, 1.15, 0.13], [0.01, 1.0, 0.13]], 0.0026, { ...lv, even: true }); [1.25, 1.2, 1.15, 1.1, 1.05].forEach((y, i) => { if (i === 2) m.stroke(v, [[0, y + 0.002, 0.13], [0.004, y - 0.008, 0.13], [0.001, y - 0.014, 0.13]], 0.0014, { ...lv, even: true }); else knopf(m, v, [0, y, 0.13], 0.0068, { tone: T.paper, gloss: 0.9, bones: TORSO }); });
  linien(m, v, [[[um(1.12, 60), um(1.09, 40), um(1.105, 18)], 0.0026], [[um(1.11, -60), um(1.085, -40), um(1.1, -16)], 0.0026], [[um(1.3, 55), um(1.22, 50), um(1.14, 58)], 0.0022]], lv); m.stroke(v, [um(1.125, -48), um(1.12, -36), um(1.128, -24)], 0.004, lv);
  kette(m, [[-0.05, 1.12, 0.078], [-0.026, 1.092, 0.094], [0.004, 1.1, 0.0935], [0.034, 1.115, 0.09]], 0.0024, 13, { bones: TORSO });
  { const [q, n] = v.snap([-0.068, 1.315, 0.1]), B = { bones: 'chest' }, p = add(q, mul(n, 0.003)); m.at(p, [0, -24, 4], () => { m.add(K.prism([[-0.009, 0], [0.009, 0], [0.009, 0.026], [-0.009, 0.026]], 0.0024, 0.0005), { tone: T.white, st: 'nadel.flach', ...B });
    m.add(K.prism(Array.from({ length: 10 }, (_, i) => { const a = i / 10 * 6.283 + 1.57, r = i % 2 ? 0.0075 : 0.0165; return [Math.cos(a) * r, Math.sin(a) * r - 0.012]; }), 0.003, 0.0008), { tone: T.paper, gloss: 1, ...B }, [0, 0, 0.002]); m.add(K.ball([0.0034, 0.0034, 0.0008], 6), { tone: T.ink, ...B, line: 0 }, [0.002, -0.013, 0.0042]);
    for (let i = 0; i < 4; i++) m.stroke(null, [[0.002 + Math.cos(i * 1.7) * 0.003, -0.013 + Math.sin(i * 1.7) * 0.003, 0.0042], [0.002 + Math.cos(i * 1.7 + 0.2) * 0.0085, -0.013 + Math.sin(i * 1.7 + 0.2) * 0.0085, 0.004]], 0.0012, { ...B, seg: 1 }); }); }
  for (let i = 0; i < 4; i++) m.add(K.sheet((u, w) => [(u - 0.5) * (0.05 + i * 0.008) * (0.7 + w * 0.5), 1.425 - i * 0.03 - w * 0.045, 0.084 + i * 0.0085 + 0.012 * w + 0.007 * Math.sin(u * 15 + i) * w], 7, 1, 0.003), { tone: T.white, st: 'leinen.flach', bones: ['chest', 'neck'] }); m.add(K.ball(0.0085, 8), { tone: T.ink, gloss: 1, bones: 'chest' }, [0, 1.425, 0.072]);
  { const B = { bones: 'wMarke' }; kette(m, [[-0.066, 1.42, 0.045], [-0.045, 1.38, 0.1], [0, 1.345, 0.138], [0.045, 1.38, 0.1], [0.066, 1.42, 0.045]], 0.0024, 17, { bones: 'chest' });
    m.at([0.002, 1.312, 0.143], [-8, 6, 5], () => { m.add(K.prism([[-0.013, -0.01], [-0.019, -0.013], [-0.021, -0.006], [-0.015, 0], [-0.021, 0.006], [-0.019, 0.013], [-0.013, 0.01], [0.013, 0.01], [0.019, 0.013], [0.021, 0.006], [0.015, 0], [0.021, -0.006], [0.019, -0.013], [0.013, -0.01]], 0.0032, 0.0008), { tone: T.light, st: 'blech.flach', gloss: 1, ...B });
    schrift(m, null, '666', [0, 0, 0.002], 0.011, { ...B, under: T.light }); m.add(K.tube([[0, 0.01, 0, 0.0018], [0, 0.03, -0.004, 0.0018]], 4), { tone: T.light, gloss: 1, ...B, line: 0.4 }); }); }
  // Hoher Kragen, Umhang mit hellem Futter, unten zerrissen
  m.add(K.sheet((u, w) => { const a = (48 + 264 * u) * G, r = 0.068 + w * 0.052 + 0.012 * Math.cos(a) * w, up = 0.13 + 0.035 * Math.cos((u - 0.5) * 6.28) - (Math.abs(u - 0.5) > 0.42 ? 0.0 : 0.02); return [Math.sin(a) * r * 1.12, 1.4 + w * up, Math.cos(a) * r + 0.004]; }, 17, 3, 0.006), { tone: T.coal, st: 'damast.rumpf', bones: ['chest', 'neck'], sharp: 3 });
  const U = [[1.405, 0.095, 0.07, 0.004], [1.33, 0.178, 0.092, -0.01], [1.05, 0.205, 0.13, -0.03], [0.65, 0.24, 0.17, -0.045], [0.24, 0.285, 0.21, -0.055]], UB = ['chest', 'wUmhang', 'wSaum'];
  skirt(m, 72, 288, U, { tone: T.coal, st: 'tuch.rumpf', bones: UB, sharp: 2 }, { nu: 25, nv: 7, waves: 5, fold: 0.05, lines: 9, rag: 0.04 }); skirt(m, 74, 286, U.map(([y, a, b, z]) => [y - 0.004, a - 0.009, b - 0.009, z]), { tone: T.light, st: 'damast.rumpf', bones: UB, sharp: 2, line: 0 }, { nu: 22, nv: 5, waves: 5, fold: 0.05, lines: 0, rag: 0.01 });
  m.add(K.tube([[0.07, 1.392, 0.052, 0.004], [0, 1.366, 0.1, 0.004], [-0.07, 1.392, 0.052, 0.004]], 5, { n: 2 }), { tone: T.paper, gloss: 0.8, bones: 'chest' }); for (const s of [1, -1]) m.add(K.ball([0.012, 0.012, 0.006], 8), { tone: T.paper, st: 'blech.rund', gloss: 1, bones: 'chest' }, [0.072 * s, 1.392, 0.056]);
  for (const [w, y, r] of [[110, 0.42, 0.265], [128, 0.62, 0.225], [100, 0.55, 0.245]]) { const p = [Math.sin(w * G) * r, y, Math.cos(w * G) * r * 0.72 - 0.05]; m.add(K.ball(0.007, 5), { tone: T.mid, bones: 'wSaum' }, p);
    for (let i = 0; i < 9; i++) { const a = i * 2.4, b = Math.sin(i * 1.3), d = [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)]; m.stroke(null, [add(p, mul(d, 0.005)), add(p, mul(d, 0.0125))], 0.0014, { bones: 'wSaum', even: true, seg: 1, tone: T.ink, under: T.coal, n: [d[2], 0, -d[0]] }); } }
  aermel(m, T.coal, { r: [0.043, 0.032, 0.031], lean: 0.02, st: 'fischgrat.arm', cuff: { tone: T.grey, st: 'damast.arm', knopf: T.white, hemd: T.white, faden: T.mid } }); haende(m, 'wolf', 0.02);
  beine(m, T.coal, { r: [0.055, 0.037, 0.034], end: 0.13, st: 'nadel.bein', tris: 280, je: (g, S, s, A) => { if (s > 0) flicken(m, g, A(0.5, 5), 0.042, 0.05, 0.2, { tone: T.dark, st: 'karo.flach', bones: ['legL', 'shinL'] }); } });
    schuhe(m, T.ink, 'spitz', { lang: 0.17, spitze: 0.017, gloss: 0.9, tris: 280, je: (g, S, s, x, t) => { m.at([x + t * 0.5, 0.094, 0.05], [48, 0, 0], () => m.add(K.prism([[-0.014, -0.01], [0.014, -0.01], [0.014, 0.01], [-0.014, 0.01]], 0.004, 0.001, [[[-0.009, -0.005], [0.009, -0.005], [0.009, 0.005], [-0.009, 0.005]]]), { tone: T.paper, gloss: 1, bones: 'foot' + S })); } });
  // Frisch gespeist: Lefzen, Jabot und Weste voll, am Kiefer fehlt das Fell, Kette aus Fingern
  klecks(m, f, [[[0.022, 1.6, 0.19], 0.014], [[-0.024, 1.605, 0.17], 0.015]], [H]); klecks(m, jaw, [[[0.01, 1.565, 0.19], 0.014], [[-0.02, 1.57, 0.14], 0.015]], [J]); faeden(m, [[0.012, 1.562, 0.178, 0.055], [-0.012, 1.562, 0.165, 0.036], [0.02, 1.566, 0.14, 0.024]], J);
  wunde(m, f, [-0.058, 1.612, 0.062], 0.016, 0.02, [H], { rand: FE }); for (let i = 0; i < 5; i++) m.add(K.tube([[-0.0665 - 0.001 * i, 1.614, 0.05 + i * 0.0062, 0.0026], [-0.0665 - 0.001 * i, 1.604, 0.05 + i * 0.0062, 0.0022]], 4), { tone: T.white, bones: H, line: 0.5 }); kratzer(m, f, [0.014, 1.7, 0.07], [0.056, 1.66, 0.085], 0.0034, [0.002, 0.009, 0], [H]);
  for (const [x, y, z, r] of [[0.004, 1.4, 0.1, 0.015], [-0.016, 1.365, 0.114, 0.018], [0.018, 1.325, 0.127, 0.015]]) m.add(new Form(0.002).ball([x, y, z], [r, r * 1.15, 0.0045]).tube([[x + r * 0.3, y, z, 0.004], [x + r * 0.3, y - r * 2, z + 0.004, 0.0022]]).rough(0.002, 160), { ...blut, bones: ['chest', 'neck'], h: 0.0036, tris: 90, line: 0 });
    klecks(m, v, [[[0.03, 1.21, 0.13], 0.022], [[0.05, 1.06, 0.12], 0.018]], TORSO);
  m.add(K.tube(Array.from({ length: 9 }, (_, i) => { const a = (i / 8 - 0.5) * 2.5; return [Math.sin(a) * 0.105, 1.298 - 0.05 * Math.cos(a), 0.052 + 0.07 * Math.cos(a), 0.0014]; }), 4, { n: 0 }), { tone: T.ink, bones: ['chest', 'spine'], line: 0 });
  for (let i = 0; i < 5; i++) { const a = (i / 4 - 0.5) * 1.5, x = Math.sin(a) * 0.105, y = 1.29 - 0.05 * Math.cos(a), z = 0.05 + 0.07 * Math.cos(a), B = { bones: ['chest', 'spine'] };
    m.add(K.tube([[x, y + 0.004, z, 0.0056], [x * 1.02, y - 0.018, z + 0.004, 0.0058], [x * 1.03, y - 0.036, z + 0.001, 0.0044]], 6, { n: 1 }), { tone: T.white, st: 'haut.rund', ...B, line: 0.7 }); m.add(K.ball([0.0036, 0.0046, 0.0016], 5), { tone: i === 3 ? T.ink : T.light, gloss: 0.7, ...B, line: 0.4 }, [x * 1.03, y - 0.031, z + 0.0055]);
    m.add(K.ball(0.0052, 5), { ...blut, ...B, line: 0 }, [x, y + 0.005, z]); m.stroke(null, [[x * 1.02 - 0.003, y - 0.016, z + 0.0098], [x * 1.02 + 0.003, y - 0.0165, z + 0.0098]], 0.001, { ...B, even: true, seg: 1 }); }
  return m;
}

function glubsch() {
  const HT = T.paper, m = model({ lean: 0.02, eyes: [[0.036, 1.636, 0.082], [-0.034, 1.632, 0.074]], mehr: { wRiemenL: ['foreL', [0.5, 1.02, 0.045], [0.6, 0.92, 0.056]], wRiemenR: ['foreR', [-0.5, 1.02, 0.045], [-0.6, 0.92, 0.056]], wSchloss: ['hips', [0.03, 0.985, 0.1], [0.032, 0.91, 0.108]], wKabel: ['head', [0, 1.75, -0.02], [0, 1.6, -0.1]] } });
  const f = new Form(0.03);
  f.ball([0, 1.638, 0.01], [0.07, 0.066, 0.08]).ball([0, 1.583, 0.032], [0.049, 0.055, 0.052]).tube([[0, 1.42, 0.012, 0.03], [0, 1.5, 0.014, 0.027], [0, 1.57, 0.006, 0.037]], { k: 0.03 }).cone([0, 1.63, 0.082], [0, 1.6, 0.098], 0.007, 0.0095, { k: 0.012 });
  f.mirror(q => q.ball([0.046, 1.598, 0.052], [0.016, 0.012, 0.016], { k: 0.014 }).ball([0.046, 1.573, 0.045], [0.018, 0.022, 0.02], { cut: true, k: 0.02 }).ball([0.07, 1.622, -0.004], [0.009, 0.024, 0.017], { k: 0.006 }).ball([0.077, 1.622, 0.004], [0.004, 0.014, 0.009], { cut: true, k: 0.003 }).tube([[0.011, 1.41, 0.03, 0.006], [0.019, 1.48, 0.032, 0.005], [0.03, 1.55,
    0.025, 0.004]], { k: 0.01 }).tube([[0.014, 1.602, 0.097, 0.003], [0.028, 1.585, 0.085, 0.004], [0.03, 1.555, 0.075, 0.003]], { cut: true, k: 0.007 }));
  f.box([0, 1.8, 0], [0.2, 0.121, 0.2], 0.001, { cut: true, k: 0.002 }).ball([0, 1.552, 0.082], [0.028, 0.0145, 0.03], { cut: true, k: 0.005 });
  m.add(f, { tone: schatten(HT, [[[0.036, 1.634, 0.085], 0.028, 0.45], [[0.046, 1.573, 0.05], 0.018, 0.25], [[0, 1.5, 0.04], 0.03, 0.2]]), st: 'adern.rund', bones: [H, 'neck', 'chest'], h: 0.0045, tris: 1100 }); const l = st(HT);
  m.add(new Form(0).ball([0, 1.553, 0.063], [0.029, 0.017, 0.014]), { tone: T.ink, bones: H, h: 0.004, tris: 60, line: 0 }); gebiss(m, [[0.0235, 1.5665, 0.07], [0.012, 1.567, 0.0785], [0, 1.567, 0.081], [-0.012, 1.567, 0.0785], [-0.0235, 1.5665, 0.07]], [0, -1, 0.05], 'mb-mm-bm', 0.0115, 0.0036, H, { vary: 0.4, tone: T.light });
    gebiss(m, [[0.02, 1.539, 0.068], [0, 1.5385, 0.0785], [-0.02, 1.539, 0.068]], [0, 1, 0.05], '-m-bm-', 0.0095, 0.0036, J, { vary: 0.4, tone: T.light });
  // Freiliegendes Hirn im aufgesägten Schädel, die Kante mit Klammern gehalten
  const br = new Form(0.012).mirror(q => q.ball([0.027, 1.692, 0.004], [0.037, 0.04, 0.066], { k: 0.004 }));
  br.warp((x, y, z, d) => { const u = Math.abs(x) * 70 + 2.6 * noise(x * 38 + 5, y * 38, z * 38), v = z * 62 + 2.6 * noise(x * 38, y * 38 + 9, z * 38); return d + 0.0045 * (1 - Math.min(1, Math.abs(Math.sin(u + 1.4 * Math.sin(v))) * 1.7)); });
  m.add(br, { tone: v => { const u = Math.abs(v[0]) * 70 + 2.6 * noise(v[0] * 38 + 5, v[1] * 38, v[2] * 38), w = v[2] * 62 + 2.6 * noise(v[0] * 38, v[1] * 38 + 9, v[2] * 38), k = Math.min(1, Math.abs(Math.sin(u + 1.4 * Math.sin(w))) * 1.7); return k < 0.35 ? T.mid : T.light; }, gloss: 0.5, bones: H, h: 0.0036, tris: 1180 });
  for (const s of [1, -1]) for (let j = 0; j < 4; j++) { const P = Array.from({ length: 15 }, (_, i) => { const az = (-84 + i * 12) * G, el = (14 + j * 19 + (i % 2 ? 8 : -8) + 3 * noise(i, j, s)) * G; return [(0.027 + 0.041 * Math.cos(el) * Math.cos(az)) * s, 1.692 + 0.044 * Math.sin(el), 0.004 + 0.07 * Math.cos(el) * Math.sin(az)]; });
    m.stroke(br, P, 0.0032, st(T.light, { seg: 2, even: true })); }
  m.add(K.tube(Array.from({ length: 17 }, (_, i) => { const a = i / 16 * 6.283; return [Math.sin(a) * 0.0685, 1.68 + 0.002 * Math.sin(a * 5), Math.cos(a) * 0.078 + 0.01, 0.0042 + 0.001 * Math.sin(a * 7)]; }), 5, { n: 1 }), { tone: T.white, st: 'knochen.rund', bones: H });
  for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.5, o = (r, y) => [Math.sin(a) * r, y, Math.cos(a) * (r + 0.0095) + 0.01]; m.add(K.tube([[...o(0.064, 1.662), 0.0013], [...o(0.0735, 1.664), 0.0013], [...o(0.0745, 1.69), 0.0013], [...o(0.064, 1.693), 0.0013]], 4, { n: 0 }), { tone: T.light, gloss: 1, bones: H, line: 0.5 }); }
  for (const [x, e] of [[0.03, 0.05], [-0.045, 0.075], [0.052, 0.03]]) m.stroke(f, [[x, 1.676, 0.08], [x * 1.06, 1.676 - e * 0.5, 0.09], [x * 1.04, 1.676 - e, 0.09]], 0.0055, rot());
  auge(m, 'L', [0.036, 1.636, 0.081], 0.0268, { dir: [0.1, 0.03], pupil: 7, iris: 22, farbe: 0.78, adern: 13, lid: T.light, st: 'adern.rund', auf: 52, unten: 44, neig: -8, dick: 1.08, wimper: 0.055 }); auge(m, 'R', [-0.034, 1.632, 0.074], 0.0178, { dir: [-0.12, -0.06], pupil: 12, iris: 33, farbe: 0.72, adern: 8, lid: T.light, st: 'adern.rund', auf: 20, unten: 26, neig: -14 });
  for (const s of [1, -1]) { for (let i = 0; i < 3; i++) m.stroke(f, [[0.018 * s, 1.604 - i * 0.005, 0.09], [0.036 * s, 1.601 - i * 0.007, 0.08], [0.054 * s, 1.609 - i * 0.007, 0.06]], 0.0022, l);
    linien(m, f, [[[[0.026 * s, 1.575, 0.08], [0.033 * s, 1.555, 0.07], [0.028 * s, 1.535, 0.065]], 0.0026], [[[0.016 * s, 1.532, 0.085], [0.006 * s, 1.526, 0.09], [0, 1.5275, 0.09]], 0.002], [[[0.03 * s, 1.665, 0.085], [0.045 * s, 1.668, 0.075], [0.056 * s, 1.66, 0.06]], 0.0024], [[[0.014 * s, 1.48, 0.045], [0.02 * s, 1.52, 0.045], [0.03 * s, 1.55, 0.035]], 0.0022]], l);
    for (let i = 0; i < 3; i++) m.stroke(f, [[0.0565 * s, 1.655 - i * 0.012, 0.07], [0.0665 * s, 1.655 - i * 0.014, 0.045]], 0.0018, l); }
  for (let i = 0; i < 11; i++) { const a = (120 + i * 12) * G; zotte(m, [Math.sin(a) * 0.066, 1.655 - 0.008 * (i % 3), Math.cos(a) * 0.076 + 0.01], [Math.sin(a) * 0.016 + 0.006 * noise(i, 1, 1), -0.05 - 0.02 * (i % 3), Math.cos(a) * 0.016], 0.003, { tone: T.ink, bones: H, line: 0 }, 0.25); }
  // Zwangsjacke aus Steppstoff mit Riemen, Nummer auf der Brust, Vorhängeschloss
  const b = torso([[0.97, 0.096, 0.076], [1.07, 0.094, 0.074, 0.004], [1.2, 0.102, 0.08, 0.008], [1.33, 0.108, 0.075, 0.012], [1.395, 0.08, 0.056, 0.014]], { shoulder: [0.112, 1.374, 0.043], lean: 0.014, fold: 0.0035 });
  m.add(b, { tone: T.white, st: 'stepp.rumpf', bones: TORSO, h: 0.0066, tris: 560 }); const lb = st(T.white, { bones: TORSO }); m.stroke(b, [[0, 1.4, 0.12], [0.002, 1.2, 0.13], [0, 0.98, 0.12]], 0.0028, lb); naht(m, b, [[0.008, 1.38, 0.12], [0.01, 1.2, 0.13], [0.008, 1.0, 0.12]], 1, 0.0014, { ...lb, len: 0.001 });
  linien(m, b, [[[um(1.36, 70), um(1.3, 60), um(1.25, 64)], 0.0026], [[um(1.36, -70), um(1.3, -60), um(1.25, -64)], 0.0026], [[um(1.23, 70), um(1.215, 45), um(1.225, 20)], 0.0024], [[um(1.13, -80), um(1.12, -50), um(1.128, -25)], 0.0026], [[um(1.06, 75), um(1.04, 45), um(1.05, 20)], 0.0024], [[um(1.34, 180), um(1.2, 178), um(1.0, 181)], 0.0026], [[um(1.15, 140), um(1.13, 170),
    um(1.145, 200)], 0.0026]], lb);
  { const r = norm([0.9, 0, 0.42]); schrift(m, b, '0427', [-0.05, 1.362, 0.1], 0.021, { bones: 'chest' }, r); m.stroke(b, [[-0.085, 1.346, 0.09], [-0.05, 1.344, 0.11], [-0.016, 1.346, 0.12]], 0.002, { ...lb, even: true }); }
  for (const y of [1.31, 1.2, 1.09, 0.995]) { const q = Array.from({ length: 13 }, (_, i) => { const a = i / 12 * 6.283, p = b.snap([Math.sin(a) * 0.13, y, Math.cos(a) * 0.12])[0]; return [p[0] * 1.035, y + 0.003 * Math.sin(a * 2 + y * 9), p[2] * 1.035, 0.0085]; });
    m.add(K.tube(q, 5, { flat: [0.3, 1.2], up: [0, 1, 0], n: 0 }), { tone: T.mid, st: 'leder.rund', bones: TORSO }); m.at([0.022, y, b.snap([0.022, y, 0.12])[0][2] + 0.004], () => { m.add(K.prism([[-0.012, -0.013], [0.012, -0.013], [0.012, 0.013], [-0.012, 0.013]], 0.004, 0.001, [[[-0.007, -0.008], [0.007, -0.008], [0.007, 0.008], [-0.007, 0.008]]]), { tone: T.ink, gloss: 0.8,
    bones: TORSO }); m.add(K.tube([[-0.009, 0, 0.003, 0.0014], [0.008, 0.001, 0.004, 0.0012]], 4), { tone: T.paper, gloss: 1, bones: TORSO, line: 0 }); }); for (const x of [-0.02, -0.032, -0.044]) { const [p, n] = b.snap([x, y, 0.12]); m.add(K.ball([0.0019, 0.0019, 0.001], 5), { tone: T.ink, bones: TORSO, line: 0 }, add(p, mul(n, 0.006))); } }
  m.at([0.022, 0.955, 0.102], [-4, 8, 5], () => { const B = { bones: 'wSchloss' }; m.add(K.tube([[-0.0085, 0.008, 0, 0.0025], [-0.0085, 0.024, 0, 0.0025], [0, 0.034, 0, 0.0025], [0.0085, 0.024, 0, 0.0025], [0.0085, 0.008, 0, 0.0025]], 5, { n: 1 }), { tone: T.paper, gloss: 1, ...B });
    m.add(K.prism([[-0.014, 0.01], [0.014, 0.01], [0.0155, -0.006], [0.009, -0.02], [-0.009, -0.02], [-0.0155, -0.006]], 0.011, 0.002), { tone: T.grey, st: 'blech.flach', gloss: 0.8, ...B });
    m.add(K.ball([0.0034, 0.0034, 0.0008], 6), { tone: T.ink, ...B, line: 0 }, [0, -0.002, 0.0058]); m.stroke(null, [[0, -0.002, 0.0058], [0, -0.0115, 0.0058]], 0.0028, { ...B, even: true }); });
  m.add(K.lathe([[0.041, -0.02], [0.044, 0.016], [0.04, 0.018], [0.035, -0.018]], 14), { tone: T.white, st: 'leinen.rund', bones: ['neck', 'chest'] }, [0, 1.418, 0.012]); skirt(m, 6, 354, [[1.0, 0.093, 0.075], [0.92, 0.106, 0.088], [0.8, 0.12, 0.1]], { tone: T.white, st: 'stepp.rumpf', bones: ['hips', 'legL', 'legR'] }, { nu: 26, nv: 3, waves: 7, lines: 9, rag: 0.03 });
  // Fieberthermometer in der Brusttasche, darunter Tabletten
  m.at([0.07, 1.245, 0.088], [-4, 40, -10], () => { const B = { bones: 'chest' }; m.add(K.sheet((u, v) => [(u - 0.5) * 0.048, -v * 0.05 - 0.004 * Math.sin(u * 3.1) * (1 - v), 0.004 * Math.sin(u * 3.1)], 3, 1, 0.003), { tone: T.white, st: 'leinen.flach', ...B });
    m.stroke(null, [[-0.022, -0.006, 0.004], [-0.022, -0.046, 0.004], [0.022, -0.046, 0.004], [0.022, -0.006, 0.004]], 0.0018, { ...B, n: [0, 0, 1], lift: 0.003, even: true, under: T.white });
    m.add(K.tube([[0.008, -0.02, -0.002, 0.0032], [0.012, 0.028, -0.004, 0.0032], [0.0125, 0.034, -0.004, 0.002]], 6, { n: 0 }), { tone: T.white, gloss: 1, ...B }); m.stroke(null, [[0.0095, 0.0, 0.0002], [0.0118, 0.027, -0.0008]], 0.0016, rot({ ...B, n: [0, 0, 1], under: T.white, even: true }));
    for (let i = 0; i < 2; i++) m.add(K.tube([[-0.012 + i * 0.008, 0.002, 0, 0.0038], [-0.011 + i * 0.008, 0.01, 0, 0.0038]], 6), { tone: i ? T.white : T.ink, gloss: 1, ...B, line: 0.5 }); });
  aermel(m, T.white, { r: [0.044, 0.036, 0.036], lean: 0.02, falt: 0.0045, st: 'stepp.arm', je: (g, S, s, A) => { if (s > 0) flicken(m, g, A(0.3, 10), 0.04, 0.046, 0.3, { tone: T.light, st: 'karo.flach', bones: 'armL' }); } });
  for (const [S, s] of SIDES) m.at([0.5 * s, 1.02, 0.014], [0, 0, 45 * s], () => { const B = { bones: 'wRiemen' + S }; m.add(K.torus(0.0365, 0.0055, 13, 5), { tone: T.mid, st: 'leder.rund', bones: 'fore' + S });
    m.add(K.tube([[0.0, 0, 0.038, 0.0065], [0.012, -0.06, 0.05, 0.0065], [-0.004, -0.13, 0.042, 0.006]], 5, { flat: [1.2, 0.3], up: [0, 0, 1], n: 2 }), { tone: T.mid, st: 'leder.rund', ...B }); m.add(K.torus(0.011, 0.0026, 10, 4), { tone: T.ink, gloss: 0.8, ...B }, [-0.004, -0.14, 0.042], [90, 0, 0]);
    for (let i = 0; i < 3; i++) m.add(K.ball([0.0019, 0.0019, 0.001], 5), { tone: T.ink, ...B, line: 0 }, [0.0065 - i * 0.004, -0.085 - i * 0.012, 0.0505 - i * 0.0015]); });
  haende(m, 'binde', 0.02); beine(m, HT, { r: [0.044, 0.031, 0.024], falt: 0, end: 0.05, weit: 1, st: 'adern.bein', tris: 280, form: (q, s) => q.ball([0.08 * s, 0.5, 0.022], [0.032, 0.036, 0.034], { k: 0.02 }), je: (g, S, s, A, lg) => { linien(m, g, [[[A(0.53, -40), A(0.52, 0), A(0.53, 40)], 0.0024], [[A(0.475, -45), A(0.465, 0), A(0.475, 45)], 0.0026], [[A(0.505, -30), A(0.5,
    0), A(0.505, 30)], 0.0016], [[A(0.42, 5), A(0.3, 3), A(0.16, 2)], 0.0018]], lg); if (s < 0) { flicken(m, g, A(0.505, 5), 0.042, 0.036, 0.5, { tone: T.white, st: 'verband.flach', bones: ['legR', 'shinR'] }); klecks(m, g, [[A(0.36, 10), 0.014]], ['shinR']); } else naht(m, g, [A(0.4, 30), A(0.32, 5), A(0.24, 20)], 6, 0.0024, { ...lg, len: 0.007 }); } });
  // Badeschuhe aus Verband, ein großer Zeh schaut heraus
  for (const [S, s] of SIDES) { const B = 'foot' + S, q = new Form(0.02).cone([0.085 * s, 0.05, -0.025], [0.09 * s, 0.045, 0.05], 0.03, 0.03).cone([0.09 * s, 0.04, 0.05], [0.1 * s, 0.028, 0.135], 0.031, 0.022).box([0.09 * s, -0.05, 0.05], [0.2, 0.051, 0.3], 0.001, { cut: true, k: 0.003 }); m.add(q, { tone: T.light, st: 'verband.rund', bones: B, h: 0.0055, tris: 230 });
    for (let i = 0; i < 6; i++) m.stroke(q, [[0.05 * s, 0.03, -0.03 + i * 0.029], [0.092 * s, 0.11, -0.02 + i * 0.029 + (i % 2 ? 0.01 : -0.006)], [0.135 * s, 0.03, -0.03 + i * 0.029]], 0.002, st(T.light, { bones: B }));
    for (let i = 0; i < 3; i++) { const x = (0.088 + i * 0.0135) * s; m.add(K.tube([[x, 0.026, 0.135, 0.0085 - i * 0.0012], [x, 0.025, 0.156 - i * 0.004, 0.0088 - i * 0.0012], [x, 0.02, 0.165 - i * 0.004, 0.005]], 6, { n: 0 }), { tone: HT, st: 'haut.rund', bones: B });
    m.add(K.ball([0.0052 - i * 0.0008, 0.0016, 0.0054], 6), { tone: i ? T.paper : T.ink, gloss: 0.5, bones: B, line: 0.5 }, [x, 0.0325 - i * 0.0012, 0.1575 - i * 0.004]); } reif(m, [0.0855 * s, 0.1, -0.008], [0, 1, 0], 0.0285, 0.0045, { tone: T.light, st: 'verband.rund', bones: 'shin' + S }, 10, 4);
    reif(m, [0.0855 * s, 0.113, -0.007], [0.12 * s, 1, 0.1], 0.0285, 0.0045, { tone: T.light, st: 'verband.rund', bones: 'shin' + S }, 10, 4); }
  // Elektroden und Blut am Hirn, zugenähter Mundwinkel, Nasenbluten, Bissloch in der Jacke
  for (const [x, z] of [[0.028, 0.035], [-0.03, 0.02], [0.024, -0.02]]) { m.add(K.tube([[x, 1.722, z, 0.0022], [x * 1.25, 1.758, z, 0.0022]], 5), { tone: T.light, gloss: 0.9, bones: H, line: 0.6 }); m.add(K.ball(0.0052, 7), { tone: T.ink, gloss: 0.8, bones: H }, [x * 1.25, 1.76, z]);
    m.add(K.tube([[x * 1.25, 1.762, z, 0.0016], [x * 2.2, 1.775, z - 0.03, 0.0016], [x * 2.3, 1.7, z - 0.09, 0.0016], [x * 1.2, 1.56, -0.075, 0.0016], [x * 0.8, 1.43, -0.05, 0.0016]], 4, { n: 3 }), { tone: T.ink, bones: [H, 'wKabel', 'neck'], line: 0 }); }
  klecks(m, br, [[[-0.052, 1.712, 0.028], 0.013], [[-0.03, 1.7, 0.08], 0.012]], [H]); klecks(m, f, [[[-0.05, 1.655, 0.07], 0.016]], [H]); for (const s of [1, -1]) m.stroke(f, [[0.0055 * s, 1.594, 0.12], [0.007 * s, 1.58, 0.12], [0.008 * s, 1.572 + 0.004 * s, 0.11]], 0.0046, rot());
    naht(m, f, [[0.026, 1.553, 0.08], [0.036, 1.558, 0.07], [0.046, 1.572, 0.05]], 5, 0.0032, rot({ len: 0.007, faden: T.ink })); faeden(m, [[0.01, 1.54, 0.08, 0.026]], J);
  wunde(m, b, [-0.055, 1.255, 0.08], 0.026, 0.027, TORSO, { rippen: 2, rand: T.white }); wunde(m, b, [0.05, 1.04, 0.075], 0.018, 0.016, TORSO, { rand: T.white }); klecks(m, b, [[[0.02, 1.35, 0.1], 0.024], [[-0.05, 1.15, 0.11], 0.026], [[0, 1.2, -0.12], 0.028]], TORSO);
  return m;
}

// Bausteine für tools/dinge/hand.mjs
export { st, naht, flicken, reif, zotte, linien, schrift, krause, blut, rot };
export default { ratte, metzger, doktor, karl, baer, clown, graf, glubsch };
