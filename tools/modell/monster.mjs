// Baukasten für Monster: Gelenke mit Zielpunkten, Köpfe mit echtem Kiefer, Zähne, Hände, Tücher, Wunden, Haare.
// Einheiten in Metern, Figuren schauen nach +z. s = 1 ist die Seite mit x > 0 (linke Hand der Figur), s = -1 die andere.
import { Model, Form, K, V, T, KIND, curve, noise, rot, turn, klecks } from './model.mjs';
export { Model, Form, K, V, T, KIND, curve, noise, rot, turn, klecks };
import { MeshoptEncoder, MeshoptSimplifier as Einfach } from 'meshoptimizer';
await Einfach.ready;
await MeshoptEncoder.ready;
export const TAU = Math.PI * 2, { cos, sin, abs, min, max, sqrt, hypot, PI } = Math;
export const BL = { tone: T.ink, gloss: 0.8, kind: KIND.blood }, st = (u, o = {}) => ({ tone: u > 0.4 ? T.ink : T.grey, under: u, lift: 0.0015, ...o }), GLUT = { tone: T.white, kind: KIND.glow, line: 0 };
export const zf = (i, k = 0) => { const x = sin(i * 127.1 + k * 311.7 + 7.3) * 43758.5453; return x - Math.floor(x); }, zw = (i, a, b, k = 0) => a + (b - a) * zf(i, k), klemm = (x, a = 0, b = 1) => max(a, min(b, x)), weich = (a, b, x) => { const t = klemm((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/** Modell mit Feinheit q: 1 für Nahaufnahmen, darunter schlanker. lokal: Tonfunktion im Raum des Bauteils */
export class Wesen extends Model {
  constructor(size, q = 1, o = {}) { super({ size, ao: size * 0.085, ground: true, ...o }); this.q = q; this.fein = q > 0.5; }
  n(k, klein = 1) { return max(klein, Math.round(k * this.q)); }
  /** n für Ringe und Reihen: fällt nur mit der Wurzel */
  nr(k, klein = 4) { return max(klein, Math.round(k * sqrt(this.q) * 1.05)); }
  add(g, mat = {}, p, r) {
    if (p) return super.add(g, mat, p, r);
    if (typeof mat === 'number') mat = { tone: mat };
    if (g instanceof Form) g = g.mesh((mat.h ?? 0.008) * (this.fein ? 1 : 1.3), Math.round((mat.tris ?? 800) * (mat.fest ? 1 : this.q)), mat.err ?? 0.02);
    if (mat.lokal) { const n = g.pos.length / 3, a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = mat.lokal([g.pos[i * 3], g.pos[i * 3 + 1], g.pos[i * 3 + 2]], [g.nrm[i * 3], g.nrm[i * 3 + 1], g.nrm[i * 3 + 2]]); let i = 0; mat = { ...mat, tone: () => a[i++ % n] }; }
    return super.add(g, mat);
  }
  /** Schwerkraft und andere Weltrichtungen im jetzigen Raum */
  hin(d) { const r = this.m.r; return [r[0] * d[0] + r[1] * d[1] + r[2] * d[2], r[3] * d[0] + r[4] * d[1] + r[5] * d[2], r[6] * d[0] + r[7] * d[1] + r[8] * d[2]]; }
  zurueck(p) { return V.mul(this.hin(V.sub(p, this.m.p)), 1 / this.m.s); }
  /** Senkt das fertige Modell auf this.max Dreiecke. Kopf und Hände behalten mehr als der Rest, leuchtende Teile bleiben ganz. */
  schlank(g) {
    const I = new Uint32Array(g.I), ziel = (this.max ?? 1e9) * 3; if (I.length <= ziel) return I;
    const n = g.P.length / 3, P = new Float32Array(g.P), A = new Float32Array(n * 4), fest = new Uint8Array(n), Z = this.zonen ?? (this.points.kopf ? [[this.points.kopf, this.o.size * 0.115]] : []), nah = i => Z.some(([p, r]) => Math.hypot(P[i * 3] - p[0], P[i * 3 + 1] - p[1], P[i * 3 + 2] - p[2]) < r);
    for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) A[i * 4 + k] = g.N[i * 3 + k]; A[i * 4 + 3] = g.C[i * 4]; if (g.C[i * 4 + 3] === 2) fest[i] = 1; }
    const X = [[], []], wo = new Uint8Array(n); for (let t = 0; t < I.length; t += 3) { const k = nah(I[t]) || g.C[I[t] * 4 + 3] === 1 ? 0 : 1; X[k].push(I[t], I[t + 1], I[t + 2]); for (let j = 0; j < 3; j++) wo[I[t + j]] |= 1 << k; } for (let i = 0; i < n; i++) if (wo[i] === 3) fest[i] = 1;
    const T2 = X.map(x => new Uint32Array(x)), mach = e => T2.map((x, k) => x.length ? Einfach.simplifyWithAttributes(x, P, 3, A, 4, [0.006, 0.006, 0.006, 0.016], fest, 0, e * (k ? 1 : 0.42), ['ErrorAbsolute'])[0] : x); let a = 0, b = 0.03, best = null;
    for (let i = 0; i < 12; i++) { const e = (a + b) / 2, r = mach(e); if (r[0].length + r[1].length > ziel) a = e; else { b = e; best = r; } } if (!best) best = mach(b); for (let i = 0; i < n; i++) if (!g.W[i * 2 + 1] && (g.C[i * 4 + 3] === 1 || g.C[i * 4 + 3] === 3)) { const d = min(0.0045, b * (nah(i) ? 0.3 : 0.75));
      for (let k = 0; k < 3; k++) g.P[i * 3 + k] += g.N[i * 3 + k] * d; } const o = new Uint32Array(best[0].length + best[1].length); o.set(best[0]); o.set(best[1], best[0].length); return o;
  }
  /** Wie im Original, aber mit gerundeten Werten und geordneten Punkten: das Paket wird deutlich kleiner */
  bake() {
    const g = super.bake(), n = g.P.length / 3, I = this.schlank(g), [remap, uniq] = MeshoptEncoder.reorderMesh(I, true, true), h = (v, s) => Math.round(v * s) / s;
    const nach = (a, k) => { const b = new Array(uniq * k); for (let i = 0; i < n; i++) if (remap[i] < uniq) for (let j = 0; j < k; j++) b[remap[i] * k + j] = a[i * k + j]; return b; };
    const N = nach(g.N, 3).map(v => h(v, 31.75)), H = nach(g.H, 3).map(v => h(v, 31.75)), W = nach(g.W, 2), C = nach(g.C, 4).map((v, i) => i % 4 === 3 ? v : h(v, 64)); // Wo der Umriss der Flächennormale folgt, steht beides gleich da: das packt sich fast weg
    for (let i = 0; i < uniq; i++) { const l = W[i * 2 + 1], o = !l || H[i * 3] * N[i * 3] + H[i * 3 + 1] * N[i * 3 + 1] + H[i * 3 + 2] * N[i * 3 + 2] > 0.95; if (!l) { H[i * 3] = H[i * 3 + 2] = 0; H[i * 3 + 1] = 1; } else if (o) for (let k = 0; k < 3; k++) H[i * 3 + k] = N[i * 3 + k]; W[i * 2 + 1] = h(l, 10); }
    return { P: nach(g.P, 3), N, H, C, W, S: [], SW: [], I: Array.from(I) };
  }
  pack() { const r = super.pack(), n = r.head.v, a = new Uint16Array(r.data.buffer, r.data.byteOffset, n * 3); for (let i = 0; i < a.length; i++) a[i] = min(65520, Math.round(a[i] / 16) * 16); return r; }
}

// --- Rahmen und Gelenke ---
/** Drehmatrix: +z zeigt nach d, +y möglichst nach oben */
export function blick(d, oben = [0, 1, 0]) { const z = V.norm(d); if (abs(V.dot(z, oben)) > 0.985) oben = abs(z[1]) > 0.7 ? [0, 0, z[1] > 0 ? -1 : 1] : [0, 1, 0]; const x = V.norm(V.cross(oben, z)), y = V.cross(z, x); return [...x, ...y, ...z]; }
export const mal = (a, b) => { const o = []; for (let i = 0; i < 3; i++) o.push(...turn(a, b.slice(i * 3, i * 3 + 3))); return o; };
export const rahmen = (p, r = [0, 0, 0]) => { const R = r.length === 9 ? r : rot(r); return { p, r: R, xf: q => V.add(p, turn(R, q)), dir: q => turn(R, q) }; };
/** Zwei Knochen von a nach b, Knick in Richtung pol: [Mitte, Ende] */
export function knick(a, b, l1, l2, pol) { let d = V.sub(b, a), L = V.len(d); const M = (l1 + l2) * 0.997; if (L > M) { b = V.add(a, V.mul(d, M / L)); L = M; d = V.sub(b, a); } const n = V.norm(d), c = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = sqrt(max(0, l1 * l1 - c * c)), p = V.norm(V.sub(pol, V.mul(n, V.dot(pol, n)))); return [V.add(V.add(a, V.mul(n, c)), V.mul(p, h)), b]; }
/** Haltung einer Gestalt: becken, brust, kopf als [Ort, Drehung], Ziele für Hände (h) und Füße (f). Seiten L (x > 0) und R */
export function haltung(o) {
  const B = rahmen(...o.becken), C = rahmen(...o.brust), H = rahmen(...o.kopf), out = { B, C, H, a: {}, b: {} }, [a1, a2] = o.arm ?? [0.29, 0.27], [b1, b2] = o.bein ?? [0.45, 0.45];
  for (const [k, s] of [['L', 1], ['R', -1]]) {
    if (o['h' + k]) { const S = C.xf([s * (o.sb ?? 0.17), o.sy ?? 0.1, o.sz ?? 0]), [e, h] = knick(S, o['h' + k], a1, a2, o['p' + k] ?? [s * 0.6, -0.3, -0.6]); out.a[s] = { S, E: e, W: h, d: V.norm(V.sub(h, e)) }; }
    if (o['f' + k]) { const S = B.xf([s * (o.hb ?? 0.085), 0, 0]), [e, h] = knick(S, o['f' + k], b1, b2, o['q' + k] ?? B.dir([s * 0.12, 0, 1])); out.b[s] = { S, E: e, W: h, d: V.norm(V.sub(h, e)) }; }
  }
  return out;
}

// --- Zähne, Maul, Augen ---
/** Ein Zahn: Fuß im Ursprung, Spitze nach +y. spitz 0 = Schneidezahn, 1 = Nadel */
export function zahn(b, t, l, spitz = 0) {
  const R = [[1, 1, 0], [1 - spitz * 0.35, 1 - spitz * 0.3, 0.45], [spitz > 0.5 ? 0.1 : 0.82 - spitz, spitz > 0.5 ? 0.1 : 0.4, 1]], pos = [], nrm = [], idx = [], E = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  for (const [x, z, y] of R) for (const [a, c] of E) { pos.push(a * b / 2 * x, y * l, c * t / 2 * z); nrm.push(...V.norm([a * 0.7 / b, spitz * 0.25 / l, c / t].map(v => v * min(b, t)))); }
  for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) { const a = r * 4 + i, c = r * 4 + (i + 1) % 4; idx.push(a, c, a + 4, c, c + 4, a + 4); }
  const q = pos.length / 3; for (let i = 0; i < 4; i++) { pos.push(...pos.slice((8 + i) * 3, (8 + i) * 3 + 3)); nrm.push(0, 1, 0); } idx.push(q, q + 1, q + 2, q, q + 2, q + 3);
  // Umlauf prüfen: außen soll außen sein
  for (let i = 0; i < idx.length; i += 3) { const [A, B, C] = [0, 1, 2].map(k => pos.slice(idx[i + k] * 3, idx[i + k] * 3 + 3)), n = V.cross(V.sub(B, A), V.sub(C, A)), m = nrm.slice(idx[i] * 3, idx[i] * 3 + 3); if (V.dot(n, m) < 0) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]; }
  return { pos, nrm, idx };
}
/** Punkt auf dem Zahnbogen: f von -1 bis 1, Breite w (halb), Tiefe d */
const bogen = (f, w, d) => [sin(f * 1.35) / sin(1.35) * w, -d * (1 - cos(f * 1.35))];
/** Zahnreihe mit Zahnfleisch im Ursprung: Bogenmitte vorn bei z = 0. auf 1: Zähne zeigen nach oben (Unterkiefer), -1 nach unten */
export function gebiss(m, o) {
  const { n = 12, w = 0.03, d = 0.035, l = 0.012, auf = 1, spitz = 0, wirr = 0.4, fehlt = [], fleisch = 0.0055, seed = 1, neig = 0 } = o, b = o.b ?? w * 2.5 / n;
  for (let i = 0; i < n; i++) { if (fehlt.includes(i)) continue; const f = (i + 0.5) / n * 2 - 1, [x, z] = bogen(f, w, d), h = l * (0.72 + 0.5 * zf(i, seed)) * (o.reiss && abs(abs(f) - o.reiss) < 0.75 / n ? 1.8 : 1), sp = typeof spitz === 'function' ? spitz(f) : spitz;
    m.at([x, 0, z], [neig + wirr * (zf(i, seed + 1) - 0.5) * 40, f * 1.35 * 57.3, wirr * (zf(i, seed + 2) - 0.5) * 38 + (auf > 0 ? 0 : 180)], () => m.add(zahn(b * (0.8 + 0.3 * zf(i, seed + 3)), b * 0.62, h, sp), { lokal: p => p[1] < h * 0.3 ? 0.5 : zf(i, seed + 4) < 0.16 ? 0.62 : T.white - 0.16 * zf(i, seed + 5), gloss: 0.4, line: o.linie ?? 0.4 })); }
  if (fleisch) { const k = m.fein ? Math.round(n * 1.5) : max(5, n >> 1); m.add(K.tube(Array.from({ length: k + 1 }, (_, i) => { const f = (i / k * 2 - 1) * 1.04, [x, z] = bogen(f, w, d); return [x, -auf * fleisch * 0.35, z, fleisch * (0.95 + 0.2 * (m.fein ? (i % 2 ? 1 : -1) : 0))]; }), m.fein ? 5 : 3, { n: 1 }), { ...BL, line: 0.4 }); }
}
/** Zunge aus Punkten [x,y,z,r] */
export function zunge(m, P, o = {}) { const f = new Form(0.004).tube(P, { n: m.fein ? 5 : 3 }); m.add(f, { ...BL, h: o.h ?? 0.006, tris: o.tris ?? 260 }); if (m.fein) m.stroke(f, P.slice(1).map(p => [p[0], p[1] + p[3] * 2, p[2] + p[3]]), 0.003, { tone: 0.02, under: 0.1, lift: 0.001 }); return f; }
/** Fäden aus Speichel oder Blut zwischen a und b */
export const faden = (m, a, b, r = 0.0016, mat = {}) => { const c = V.mix(a, b, 0.5); m.add(K.tube([[...a, r * 1.8], [...V.mix(a, c, 0.6), r * 0.8], [...c, r * 0.6], [...V.mix(b, c, 0.6), r * 0.8], [...b, r * 1.8]], 3, { n: 1 }), { ...BL, line: 0, ...mat }); };
/** Laufnase nach unten (Weltrichtung) ab Punkt p */
export const tropf = (m, p, l, r = 0.0025) => { const u = m.hin([0, -1, 0]), q = t => V.add(p, V.mul(u, l * t)); m.add(K.tube([[...q(0), r], [...q(0.55), r * 0.45], [...q(0.86), r * 0.9], [...q(0.95), r * 0.8], [...q(1), r * 0.15]], 4, { n: 1 }), { ...BL, line: 0 }); };
/** Augapfel, der nach +z schaut. leer: ohne Pupille, trüb */
export function auge(m, r, o = {}) {
  const seg = m.fein ? 12 : 7, kap = (R, a, mat) => m.add(K.lathe([[sin(a) * R, cos(a) * R], [sin(a * 0.55) * R, cos(a * 0.55) * R], [0, R]], m.fein ? 12 : 7), { line: 0, ...mat }, [0, 0, 0], [90, 0, 0]);
  m.add(K.ball(r, seg), { tone: o.ton ?? T.white, gloss: 1, line: 0.5 }); if (o.trueb) { kap(r * 1.02, 0.5, { tone: T.light, gloss: 1 }); kap(r * 1.035, 0.13, { tone: T.mid }); } else { if (o.iris !== 0) kap(r * 1.02, o.iris ?? 0.52, { tone: o.irisTon ?? T.mid, gloss: 0.8 }); kap(r * 1.04, o.pupille ?? 0.2, { tone: 0.02, gloss: 1 }); }
  if (m.fein && o.adern !== 0) for (let i = 0; i < (o.adern ?? 6); i++) { const a = i * TAU / (o.adern ?? 6) + zf(i, 3), P = (q, b) => { const c = [cos(a + b) * sin(q), sin(a + b) * sin(q), cos(q)]; return V.mul(c, r * 1.012); };
    m.add(K.tube([[...P(1.75, 0), r * 0.035], [...P(1.3, 0.14), r * 0.028], [...P(0.95, -0.06), r * 0.018], [...P(0.68, 0.1 * (i % 2)), r * 0.006]], 3, { n: 1 }), { ...BL, line: 0 }); }
}
/** Lid als Kugelschale um ein Auge: von/bis in Grad über dem Blick */
export const lid = (m, r, von, bis, mat, neig = 0) => m.at([0, 0, 0], [0, 0, neig], () => m.add(K.sheet((u, v) => { const a = (u - 0.5) * 2.7, e = (von + (bis - von) * v) / 57.3; const q = [sin(a) * cos(e), sin(e), cos(a) * cos(e)]; return V.mul(q, r); }, m.fein ? 8 : 4, m.fein ? 3 : 1, r * 0.16), { line: 0.5, ...mat }));

/** Hagerer Menschenkopf. Ursprung auf Augenhöhe in der Mitte. auf: Kieferwinkel in Grad, dehn: Kiefer ausgehängt um so viele Meter.
 *  Liefert {f, kief(p), kiefer: [Ort, Drehung], oben, unten} für alles Weitere. */
export function kopfform(o = {}) {
  const auf = (o.auf ?? 0) / 57.3, dehn = o.dehn ?? 0, G = [0, -0.028, -0.004], b = o.b ?? 1, mg = o.mager ?? 0.7;
  const kief = p => { const y = p[1] - G[1], z = p[2] - G[2]; return [p[0], G[1] + y * cos(auf) - z * sin(auf) - dehn, G[2] + z * cos(auf) + y * sin(auf)]; }, kt = (p, r) => [...kief(p), r];
  const f = new Form(0.02).ball([0, 0.046, -0.018], [0.078 * b, 0.092, 0.098]).ball([0, -0.022, 0.034], [0.056 * b, 0.066, 0.056]);
  f.mirror(q => { q.ball([0.049 * b, -0.024, 0.062], [0.021, 0.015, 0.024], { k: 0.014 }).tube([[0.066 * b, 0.012, 0.05, 0.009], [0.042 * b, 0.025, 0.079, 0.0105], [0.014, 0.014, 0.087, 0.0085]], { k: 0.024 });
    q.tube([[0.063 * b, -0.03, -0.004, 0.015], kt([0.055 * b, -0.07, 0.024], 0.015), kt([0.026, -0.108, 0.072], 0.014), kt([0.0, -0.112, 0.082], 0.016)], { k: 0.02 });
    if (auf > 0.15) q.tube([[0.048 * b, -0.034, 0.05, 0.009], [...V.mix([0.05 * b, -0.04, 0.05], kief([0.05 * b, -0.08, 0.045]), 0.5), 0.0055], kt([0.046 * b, -0.085, 0.045], 0.008)], { k: 0.016 });
    if (o.ohr !== false) q.ball([0.081 * b, -0.006, -0.012], [0.009, 0.03, 0.019], { rot: [0, 24, -6], k: 0.008 }).ball([0.089 * b, -0.004, -0.006], [0.006, 0.02, 0.011], { cut: true, k: 0.004 }); });
  if (auf < 0.15) f.ball([0, -0.075, 0.05], [0.042 * b, 0.038, 0.045]); else f.cone([0, -0.05, 0.0], kief([0, -0.09, 0.02]), 0.04 * b, 0.032 * b, { k: 0.02 });
  if (o.nase === 'loch') f.mirror(q => q.ball([0.007, -0.028, 0.094], [0.0075, 0.014, 0.02], { cut: true, k: 0.004, rot: [0, 0, 14] })); else if (o.nase !== 'ohne') { f.tube([[0, 0.008, 0.088, 0.007], [0, -0.014, 0.1, 0.0075], [0, -0.031, 0.109, 0.0095]],
    { k: 0.01 }).mirror(q => q.ball([0.009, -0.034, 0.098], [0.008, 0.007, 0.009], { k: 0.005 }).ball([0.006, -0.042, 0.104], [0.0042, 0.005, 0.006], { cut: true, k: 0.003 })); }
  f.mirror(q => { q.ball([0.082 * b, -0.052, 0.048], [0.026, 0.034, 0.036], { cut: true, k: 0.022 * mg + 0.002 }).ball([0.088 * b, 0.03, 0.042], [0.02, 0.026, 0.03], { cut: true, k: 0.02 }); if (o.augen !== 'ohne') q.ball([0.033 * b, -0.001, 0.1], [0.0225, 0.0185, 0.032], { cut: true, k: 0.01 }); });
  const O = [0, -0.056, 0.09], U = kief([0, -0.074, 0.088]), mitte = V.mix(O, U, 0.5), weit = V.len(V.sub(O, U)) / 2, mb = (o.mund ?? 0.034) + weit * 0.16;
  if (o.maul !== false) { f.ball([mitte[0], mitte[1], mitte[2] + 0.006 - weit * 0.25], [mb, weit + 0.001, 0.05], { cut: true, k: 0.006, rot: [o.auf / 2 || 0, 0, 0] }); if (auf > 0.15) f.ball([0, mitte[1] * 0.75, 0.022], [0.026, weit * 0.6 + 0.012, 0.045], { cut: true, k: 0.01 }); }
  if (o.hals !== 0) { const h = o.hals ?? 0.17; f.tube([[0, -0.05, -0.03, 0.045], [0, -0.06 - h * 0.5, -0.045, 0.037], [0, -0.06 - h, -0.05, 0.043]], { k: 0.02 }).mirror(q => q.tube([[0.058, -0.045, -0.026, 0.009], [0.036, -0.06 - h * 0.5, -0.016, 0.0095], [0.012, -0.06 - h, 0.0, 0.009]], { k: 0.012 })).tube([[0, -0.075 - h * 0.3, -0.008, 0.012], [0, -0.06 - h * 0.62, -0.006, 0.014],
    [0, -0.06 - h * 0.9, -0.01, 0.01]], { k: 0.014 }); }
  o.extra?.(f, kief); if (o.falten !== 0) { const a = 0.0016 * (o.falten ?? 1); f.warp((x, y, z, d) => abs(d) > 0.02 ? d : d + a * sin(y * 210 + 9 * abs(x) * 10 + 2 * noise(x * 30, y * 20, z * 30)) * weich(0.03, 0.06, y) * weich(0.02, 0.06, z) + a * 0.8 * noise(x * 60, y * 45, z * 60)); }
  const schlund = p => auf > 0.15 && hypot(p[0] / 0.028, (p[1] - mitte[1] * 0.75) / (weit * 0.6 + 0.015), (p[2] - 0.022) / 0.048) < 1.06, innen = p => schlund(p) || hypot((p[0] - mitte[0]) / (mb * 1.02), (p[1] - mitte[1]) / (weit + 0.004), (p[2] - mitte[2]) / 0.075) < 1.03 && p[2] < O[2] + 0.004 - (O[2] - U[2]) * klemm((O[1] - p[1]) / max(0.01, O[1] - U[1]));
  return { f, kief, kiefer: [[0, G[1] - dehn, G[2]], [o.auf ?? 0, 0, 0]], G, O, U, mitte, weit, mb, innen, b };
}
/** Hautton eines Kopfes: dunkle Augenhöhlen, schwarzer Rachen, schmutzige Schläfen */
export const hautton = (Q, ton = T.paper, o = {}) => p => { if (o.maul !== false && Q.innen(p)) return 0.035; const e = hypot(abs(p[0]) - 0.033 * Q.b, p[1] + 0.001, (p[2] - 0.085) * 0.7), l = hypot(max(0, abs(p[0]) - Q.mb), p[1] - Q.mitte[1]) - Q.weit; let t = ton;
  if (o.augen !== false) t *= o.lider ? 0.3 + 0.7 * max(weich(0.021, 0.036, e), weich(0.0195, 0.0165, hypot(abs(p[0]) - 0.033 * Q.b, p[1]))) : 0.16 + 0.84 * weich(0.016, 0.036, e); if (o.maul !== false && p[2] > 0.03) t *= 0.45 + 0.55 * weich(0.0, 0.016, l); return t * (1 - (o.schmutz ?? 0.22) * weich(0.05, 0.6, noise(p[0] * 22 + 5, p[1] * 16, p[2] * 22))); };
/** Zähne, Zahnfleisch, Zunge und Fäden in einen Kopf aus kopfform setzen */
export function maulwerk(m, Q, o = {}) {
  const w = Q.mb * 0.94, d = 0.03, n = o.n ?? 12, l = o.l ?? 0.012, a = (Q.kiefer[1][0]) / 57.3;
  m.at([0, Q.O[1] + 0.002, Q.O[2] - 0.008], [0, 0, 0], () => gebiss(m, { n, w, d, l, auf: -1, spitz: o.spitz, wirr: o.wirr, seed: o.seed ?? 1, fehlt: o.fehltO, reiss: o.reiss, neig: -4 }));
  m.at(Q.kiefer[0], Q.kiefer[1], () => m.at([0, -0.074 - Q.G[1] - 0.002, 0.08 - Q.G[2]], [0, 0, 0], () => gebiss(m, { n: n - 1, w: w * 0.92, d, l: l * 0.9, auf: 1, spitz: o.spitz, wirr: o.wirr, seed: (o.seed ?? 1) + 11, fehlt: o.fehltU, neig: 4 })));
  if (a > 0.2 && o.zunge !== 0) { const z = o.zunge ?? 0.06, A = [0, Q.mitte[1] * 0.8 - 0.01, 0.01], B = Q.kief([0, -0.06, 0.05]), C = Q.kief([0.004, -0.058, 0.085]); zunge(m,
    [[...A, 0.014], [...B, 0.0145], [...C, 0.013], ...(z > 0.04 ? [[C[0] + 0.006, C[1] - z * 0.45, C[2] + 0.012, 0.0105], [C[0] - 0.004, C[1] - z, C[2] + 0.004, 0.004]] : [[C[0], C[1] + 0.004, C[2] + z * 0.3, 0.007]])]); }
  if (a > 0.2 && m.fein) for (let i = 0; i < (o.faeden ?? 5); i++) { const f = zw(i, -0.85, 0.85, 5), x = sin(f * 1.35) / sin(1.35) * w, z = -d * (1 - cos(f * 1.35)); faden(m, [x, Q.O[1] - 0.008, Q.O[2] - 0.008 + z], V.add(Q.kief([x * 0.9, -0.07, 0.08 + z]), [0.003, 0, 0]), zw(i, 0.0007, 0.0014, 6), i % 2 ? { tone: T.light, kind: 0, gloss: 1 } : {}); }
}
/** Blutiger Mundrand, Falten um Mund, Nase und Stirn */
export function runzeln(m, Q, u, o = {}) {
  const { f, mitte: c, mb, weit: h } = Q, S = (p, w, x) => m.stroke(f, p, w, st(u, x));
  if (Q.weit > 0.012 || o.lippe) { const P = Array.from({ length: 13 }, (_, i) => { const a = i / 12 * TAU; return [cos(a) * (mb + 0.003), c[1] + sin(a) * (h + 0.0035), c[2] + 0.02 - sin(-a) * 0]; }); m.stroke(f, P, m.fein ? 0.0045 : 0.007, { ...BL, kindBlood: 1, under: 0.1, even: true, lift: 0.0012, seg: 2 }); }
  for (const s of [1, -1]) { S([[s * 0.016, -0.03, 0.12], [s * 0.034, -0.045, 0.1], [s * (mb + 0.008), c[1] - h * 0.3, 0.08]], 0.0032); if (!m.fein) continue; S([[s * 0.014, 0.006, 0.12], [s * 0.02, -0.02, 0.11], [s * 0.044, -0.027, 0.1]], 0.0022); S([[s * 0.022, -0.028, 0.11], [s * 0.038, -0.033, 0.1], [s * 0.055, -0.024, 0.08]], 0.0018);
    for (let i = 0; i < 3; i++) S([[s * 0.057, 0.004 - i * 0.007, 0.08], [s * 0.07, 0.01 - i * 0.012, 0.06]], 0.0018);
    for (let i = 0; i < (Q.weit > 0.02 ? 6 : 3); i++) { const a = -1.1 + i * 0.42, r = 0.006, x = mb + cos(a) * r, y = c[1] + sin(a) * h; S([[s * x, y, 0.1], [s * (x + 0.012 + 0.008 * zf(i, 2)), y + sin(a) * 0.01, 0.08]], 0.0022); } }
  if (m.fein) { for (let i = 0; i < 4; i++) S([[-0.045 + 0.004 * i, 0.044 + i * 0.013, 0.1], [0.0, 0.038 + i * 0.014, 0.12], [0.045 - 0.006 * i, 0.045 + i * 0.013, 0.1]], 0.002); for (const x of [-0.006, 0.005]) S([[x, 0.028, 0.12], [x * 1.4, 0.014, 0.12]], 0.0024); }
}
/** Adern: verzweigte feine Linien auf einer Form */
export function adern(m, f, S, ton, o = {}) { const w = o.w ?? 0.0022; S.forEach(([p, d, l], q) => { let a = p, r = d; const lauf = (a, r, l, w, tief) => { const P = [a], n = 3; for (let i = 1; i <= n; i++) { r = V.norm(V.add(r, [noise(q * 3.1, i * 2.7, tief) * 0.7, noise(q * 5.3 + 9, i * 1.9, tief) * 0.5, noise(q * 1.7, i * 3.3, tief + 4) * 0.7]));
  a = f.snap(V.add(a, V.mul(r, l / n)))[0]; P.push(a); if (i === 2 && tief < 1 && m.fein) lauf(a, V.norm(V.add(r, V.mul([zf(q, 1) - 0.5, zf(q, 2) - 0.5, zf(q, 3) - 0.5], 2.2))), l * 0.55, w * 0.7, tief + 1); } m.stroke(f, P, w, { tone: ton, under: o.under ?? T.paper, lift: 0.001, seg: 2 }); }; lauf(a, r, l, w, 0); }); }
/** Naht: Schnitt mit einzelnen Fäden darüber. faden: Ton des Garns, blut: blutiger Spalt */
export function naht(m, f, P, w, q, n, o = {}) {
  const u = o.u ?? T.paper; m.stroke(f, P, w, o.blut ? { ...BL, kindBlood: 1, under: 0.1, lift: 0.0012 } : st(u)); const c = curve(P, 4);
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n * (c.length - 1), k = min(c.length - 2, t | 0), a = V.mix(c[k], c[k + 1], t - k), [p, nr] = f.snap(a), d = V.norm(V.sub(c[k + 1], c[k])), s = V.norm(V.cross(d, nr)), z = q * zw(i, 0.8, 1.25, n), sch = V.mul(d, z * zw(i, -0.35, 0.35, 3)); const A = f.snap(V.add(V.add(p, V.mul(s, z)), sch))[0],
    B = f.snap(V.sub(V.sub(p, V.mul(s, z)), sch))[0], h = V.mul(nr, w * 0.5 + (o.dick ?? 0.0014) * 1.2);
    if (m.fein && !o.flach) m.add(K.tube([[...V.sub(A, V.mul(nr, 0.001)), o.dick ?? 0.0014], [...V.add(p, h), (o.dick ?? 0.0014) * 1.1], [...V.sub(B, V.mul(nr, 0.001)), o.dick ?? 0.0014]], 3, { n: 1 }), { tone: o.faden ?? T.ink, line: 0.3 }); else m.stroke(f, [A, p, B], w * 0.9, st(u, { even: true })); }
}
/** Offene Stelle: Blutfläche auf der Form, rundum hochstehende Hautfetzen */
export function wunde(m, f, p, rx, ry, o = {}) {
  const [a, n] = f.snap(p, 10), up = abs(n[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0], t = V.norm(V.cross(up, n)), b = V.cross(n, t), k = m.fein ? 16 : 10, D = (o.dreh ?? 0) / 57.3, P = (w, r) => { const x = cos(w) * rx * r, y = sin(w) * ry * r, X = x * cos(D) - y * sin(D), Y = x * sin(D) + y * cos(D); return f.snap(V.add(a, V.add(V.mul(t, X), V.mul(b, Y))), 6); };
  const pos = [...V.add(a, V.mul(n, 0.0012))], nrm = [...n], idx = [], R = i => 1 + 0.28 * (zf(i, rx * 999) - 0.5) + 0.1 * sin(i * 2.1); for (let i = 0; i < k; i++) { const [q, nn] = P(i / k * TAU, R(i)); pos.push(...V.add(q, V.mul(nn, 0.0014))); nrm.push(...nn); idx.push(0, 1 + i, 1 + (i + 1) % k); } m.add({ pos, nrm, idx }, { ...BL, line: 0 });
  if (o.fetzen !== 0) for (let i = 0; i < k; i++) { if (zf(i, 9) < 0.25) continue; const w0 = i / k * TAU, w1 = (i + 1) / k * TAU, [A, n0] = P(w0, R(i) * 1.02), [B] = P(w1, R(i + 1 === k ? 0 : i + 1) * 1.02), [C] = P((w0 + w1) / 2, 0.72 + 0.2 * zf(i, 4)), h = V.add(C, V.mul(n0, max(rx, ry) * zw(i, 0.12, 0.34, 5))); const nn = V.norm(V.cross(V.sub(B, A), V.sub(h, A))),
    s = V.dot(nn, n0) > 0 ? 1 : -1; m.add({ pos: [...A, ...B, ...h, ...A, ...B, ...h], nrm: [...V.mul(nn, s), ...V.mul(nn, s), ...V.mul(nn, s), ...V.mul(nn, -s), ...V.mul(nn, -s), ...V.mul(nn, -s)], idx: s > 0 ? [0, 1, 2, 3, 5, 4] : [0, 2, 1, 3, 4, 5] }, { tone: o.haut ?? T.paper, line: 0.5 }); }
  if (o.lauf) for (let i = 0; i < o.lauf; i++) { const [q] = P(PI * (1.25 + 0.5 * i / max(1, o.lauf - 1)), 0.95), l = max(rx, ry) * zw(i, 1.2, 3.2, 6), u = m.hin([0, -1, 0]); m.stroke(f, [q, V.add(q, V.mul(u, l * 0.5)), V.add(q, V.mul(u, l))], max(0.003, rx * 0.16), { ...BL, kindBlood: 1, under: 0.1, lift: 0.0012 }); }
}

// --- Glieder ---
/** Arm oder Bein an eine Form hängen: S, E, W mit Radien. mager: Gelenke stehen hervor */
export function glied(f, { S, E, W }, r, o = {}) { const mg = o.mager ?? 0.5, M = (a, b, t) => V.mix(a, b, t); f.tube([[...S, r[0]], [...M(S, E, 0.35), r[0] * (1 - 0.18 * mg)], [...M(S, E, 0.8), r[1] * (1 - 0.2 * mg)], [...E, r[1] * (1 + 0.12 * mg)]],
  { n: 3, k: o.k }).tube([[...E, r[1] * (1 + 0.12 * mg)], [...M(E, W, 0.28), r[1] * (1.02 - 0.12 * mg)], [...M(E, W, 0.75), r[2] * (1.02 - 0.12 * mg)], [...W, r[2]]], { n: 3 }); if (o.knochen) f.ball(E, r[1] * (1.1 + 0.25 * mg), { k: r[1] * 0.6 }); return f; }
/** Hand im eigenen Raum: Handgelenk im Ursprung, Finger nach +z, Handrücken nach +y. g: Beugung je Glied in Grad, l: Fingerlänge, kralle: Nagellänge */
export function hand(m, s, p, R, o = {}) {
  const L = o.l ?? 1, g = o.g ?? [-12, 34, 30], sp = o.sp ?? 1, d = o.d ?? 1, ton = o.ton ?? T.paper, kr = o.kralle ?? 0.012, F = [[-0.031, 0.083, 0.036, 0.026, 0.02], [-0.011, 0.089, 0.041, 0.029, 0.021], [0.011, 0.086, 0.038, 0.027, 0.02], [0.03, 0.077, 0.03, 0.021, 0.018]], enden = [];
  m.at(p, R, o.s ?? 1, () => {
    const f = new Form(0.009).box([0, 0, 0.046], [0.036 * d, 0.0115 * d, 0.042], 0.011).tube([[0, 0, -0.01, 0.021 * d], [0, 0, 0.02, 0.022 * d]], { k: 0.014 }).ball([-s * 0.026, -0.008, 0.026], [0.015 * d, 0.013 * d, 0.026], { k: 0.012 });
    const kette = (b, r0, W, G, r) => { const P = [[...b, r[0]]]; let a = 0, q = b; W.forEach((l, i) => { a += G[i] / 57.3; q = V.add(q, V.mul([sin(r0) * cos(a), -sin(a), cos(r0) * cos(a)], l)); P.push([...q, r[i + 1]]); }); return { P, d: [sin(r0) * cos(a), -sin(a), cos(r0) * cos(a)], r0, a }; };
    const alle = F.map(([x, z, ...W], i) => kette([s * x * d, 0.001, z], s * x * 5.2 * sp, W.map(w => w * L), g.map((v, k) => v * (1 + 0.14 * (i - 1.5) * (k ? 1 : -1)) + (k ? 0 : 6 * (zf(i, 7) - 0.5) * (o.wirr ?? 1))), [0.0098 * d, 0.0082 * d, 0.0068 * d, 0.0045 * d]));
      if (o.daumen !== false) alle.push(kette([-s * 0.032 * d, -0.007, 0.034], -s * (0.85 + 0.1 * sp), [0.034 * L ** 0.6, 0.026 * L ** 0.7, 0.02], [g[0] * 0.3 + 14, 12, g[2] * 0.5], [0.0105 * d, 0.0092 * d, 0.0076 * d, 0.0052 * d]));
    for (const { P } of alle) { for (let i = 0; i < 3; i++) f.cone(P[i].slice(0, 3), P[i + 1].slice(0, 3), P[i][3], P[i + 1][3], { k: 0.0035 }); for (let i = 1; i < 3; i++) f.ball(P[i].slice(0, 3), P[i][3] * 1.16, { k: 0.003 }); f.ball(V.add(P[0].slice(0, 3), [0, 0.004, 0]), P[0][3] * 1.0, { k: 0.007 }); }
    m.add(f, { h: 0.0046, tris: o.tris ?? 900, lokal: o.lokal ?? (q => ton * (1 - 0.3 * weich(0.1, 0.17 * L, q[2])) * (1 - 0.16 * weich(0, 0.6, noise(q[0] * 40, q[1] * 40, q[2] * 30)))) });
    for (const { P, d: D, a } of alle) { const e = P[3].slice(0, 3); if (kr > 0) { const n = [0, cos(a), sin(a) * 0.6], A = V.add(e, V.mul(n, 0.002)), B = V.add(V.add(e, V.mul(D, kr * 0.62)), [0, 0.0005, 0]), C = V.add(V.add(e, V.mul(D, kr)), [0, -kr * 0.32, 0]);
      m.add(K.tube([[...V.sub(A, V.mul(D, 0.007)), 0.0042 * d], [...B, 0.003 * d], [...C, 0.0004]], m.fein ? 5 : 3, { n: 1, flat: [1, 0.62] }), { tone: o.nagel ?? T.coal, gloss: 0.6, line: 0.5 }); } enden.push(m.xf(V.add(e, V.mul(D, kr)))); }
    if (m.fein) { for (const { P } of alle) for (let i = 1; i < 3; i++) for (const k of [-0.0028, 0.0028]) { const a = P[i], v = V.norm(V.sub(P[i + 1], P[i])); m.stroke(f, [[a[0] - 0.006, a[1] + 0.012, a[2]], [a[0], a[1] + 0.014, a[2]], [a[0] + 0.006, a[1] + 0.012, a[2]]].map(q => V.add(q, V.mul(v, k))), 0.0014, st(ton)); } for (let i = 0; i < 4;
      i++) m.stroke(f, [[s * F[i][0] * 0.35, 0.03, 0.016], [s * F[i][0] * 0.9, 0.03, 0.068]], 0.0017, { tone: ton * 0.55, under: ton, lift: 0.0008 }); }
    o.dazu?.(f, alle);
  });
  return enden;
}
/** Handraum aus Richtung und Handrücken */
export const handraum = (d, ruecken = [0, 1, 0], roll = 0) => { const R = blick(d, ruecken); return roll ? mal(R, rot([0, 0, roll])) : R; };
/** Nackter Fuß: Knöchel im Ursprung, Zehen nach +z, Sohle bei y = -0.07 */
export function fuss(m, s, p, r, o = {}) { const ton = o.ton ?? T.paper; m.at(p, r, o.s ?? 1, () => { const f = new Form(0.014).tube([[0, 0.05, 0, 0.032], [0, 0, -0.004, 0.034], [0, -0.035, 0.03, 0.032], [s * 0.004, -0.048, 0.09, 0.028], [s * 0.004, -0.053, 0.13, 0.022]]).ball([0, -0.045, -0.03], [0.028, 0.026, 0.03]).ball([0, -0.055, 0.11], [0.042, 0.016, 0.035]);
  for (let i = 0; i < 5; i++) { const x = s * (-0.032 + i * 0.0165), z = 0.148 - i * 0.009 - (i === 0 ? 0.004 : 0), q = i ? 0.0085 - i * 0.0004 : 0.0125; f.tube([[x, -0.055, z - 0.02, q], [x * 1.06, -0.053, z, q * 1.05], [x * 1.08, -0.06, z + 0.018, q * 0.92]], { k: 0.004 }); } f.box([0, -0.095, 0.05], [0.2, 0.025, 0.3], 0, { cut: true, k: 0.004 });
  m.add(f, { h: 0.0068, tris: o.tris ?? 520, lokal: q => ton * (0.5 + 0.5 * weich(-0.075, -0.03, q[1])) }); for (let i = 0; i < 5; i++) { const x = s * (-0.032 + i * 0.0165) * 1.08, z = 0.166 - i * 0.009 - (i === 0 ? 0.004 : 0); m.add(K.ball([i ? 0.0052 : 0.0085, 0.0022, 0.0066], 6), { tone: o.nagel ?? T.mid, gloss: 0.4, line: 0.3 }, [x, i ? -0.0515 : -0.0485, z], [24, 0, 0]);
  } o.dazu?.(f); }); }
/** Schuh: Knöchel im Ursprung */
export function schuh(m, s, p, r, o = {}) { m.at(p, r, o.s ?? 1, () => { const L = o.lang ?? 1, f = new Form(0.016).tube([[0, 0.05, -0.004, 0.042], [0, 0.0, -0.006, 0.042], [0, -0.032, 0.05 * L, 0.038], [s * 0.004, -0.047, 0.115 * L, 0.032], [s * 0.004, -0.053, 0.16 * L, 0.02]]).ball([0, -0.045, -0.025], [0.036, 0.032, 0.038]).box([0, -0.1, 0.05], [0.2, 0.026, 0.4], 0,
  { cut: true, k: 0.004 }).rough(0.002, 40); m.add(f, { tone: o.ton ?? T.ink, gloss: 0.7, h: 0.009, tris: o.tris ?? 320 }); m.add(K.prism([[-0.034, -0.062], [0.034, -0.062], [0.041, 0.05], [0.036, 0.12 * L], [0.018, 0.19 * L], [-0.018, 0.19 * L], [-0.036, 0.12 * L], [-0.041, 0.05]].map(([x, y]) => [x * 0.93, y * 0.93]), 0.01, 0.003), { tone: o.sohle ?? T.dark, line: 0.8 },
  [0, -0.071, 0], [90, 0, 0]); if (m.fein) for (let i = 0; i < 3; i++) m.stroke(f, [[-0.018, 0.06, 0.03 + i * 0.018], [0.018, 0.06, 0.036 + i * 0.018]], 0.0045, { tone: T.grey, under: T.ink, lift: 0.002, even: true }); }); }

// --- Tuch ---
/** Schlauch aus Stoff entlang Ringen [x,y,z,rx,rz]: Falten nehmen nach unten zu, der Saum ist zerrissen. Liefert ein Ding mit snap() für Linien und Blut. */
/** Beine aus haltung() als Kapseln für tuch({ um }) */
export const beine = (H, r = 0.05) => [1, -1].flatMap(s => [[H.b[s].S, H.b[s].E, r * 1.15], [H.b[s].E, H.b[s].W, r]]);
export function tuch(m, ringe, o = {}) {
  const c = curve(ringe, 6), N = c.length - 1, nu = o.nu ?? m.nr(34, 14), nv = o.nv ?? m.nr(12, 5), fa = o.falten ?? 9, am = o.tief ?? 0.12, za = o.zack ?? 0.12, sd = o.seed ?? 1, X0 = o.seite ?? [1, 0, 0], von = o.von ?? 0, bis = o.bis ?? TAU, zu = bis - von > TAU - 0.01;
  const at = t => { const k = min(N - 1, Math.floor(t * N)), f = t * N - k, p = c[k].map((v, i) => v + (c[k + 1][i] - v) * f), d = V.norm(V.sub(c[min(N, k + 1)], c[k])), x = V.norm(V.sub(X0, V.mul(d, V.dot(X0, d)))); return { p, x, z: V.cross(d, x) }; };
  // o.um: [[a, b, r], …] Kapseln (Beine), über die der Stoff hinweggehen muss
  const raus = (c0, w) => { if (!o.um) return V.add(c0, w); const l = V.len(w), d = V.mul(w, 1 / l); let e = l; for (let t = 0.01; t < l + 0.28; t += 0.008) { const p = V.add(c0, V.mul(d, t)); for (const [a, b, r] of o.um) { const ab = V.sub(b, a), k = klemm(V.dot(V.sub(p, a), ab) / V.dot(ab, ab)); if (V.len(V.sub(p, V.add(a, V.mul(ab, k)))) < r && t + 0.008 > e) e = t + 0.008;
    } } return V.add(c0, V.mul(d, e)); };
  const F = (u, v) => { const a = von + u * (bis - von) - PI / 2, ku = Math.round(u * nu), riss = za * (0.55 * zf(zu ? ku % nu : ku, sd) + 0.45 * (0.5 + 0.5 * noise(u * 9, sd, 3))), t = v * (1 - riss * (o.saum ? 1 : v)), q = at(klemm(t)),
    g = am * weich(0.02, 1, v) * (0.75 * sin(a * fa + sd + 1.4 * noise(v * 3, sd, 1)) + 0.5 * noise(cos(a) * 2.4 + sd, sin(a) * 2.4, v * 5)) + (o.knitter ?? 0.03) * noise(cos(a) * 5, sin(a) * 5 + sd, v * 14); return raus(q.p.slice(0, 3), V.add(V.mul(q.x, cos(a) * q.p[3] * (1 + g)), V.mul(q.z, sin(a) * q.p[4] * (1 + g)))); };
  return flaeche(m, F, nu, nv, { zu, wende: true, ...o });
}
/** Fläche aus F(u,v), eine Seite sichtbar (innen steht Schwarz) oder beide. Liefert snap() */
export function flaeche(m, F, nu, nv, o = {}) {
  const w = nv + 1, P = [], N = [], pos = [], nrm = [], idx = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) P.push(F(i / nu, j / nv)); const U = i => o.zu ? ((i % nu) + nu) % nu : klemm(i, 0, nu), g = (i, j) => P[U(i) * w + klemm(j, 0, nv)];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) N.push(V.mul(V.norm(V.cross(V.sub(g(i + 1, j), g(i - 1, j)), V.sub(g(i, j + 1), g(i, j - 1)))), o.wende ? 1 : -1));
  const seite = (s, d) => { const b = pos.length / 3; P.forEach((p, k) => { pos.push(...V.add(p, V.mul(N[k], d))); nrm.push(...V.mul(N[k], s)); }); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const q = b + i * w + j, r = q + w; if ((s > 0) === !!o.wende) idx.push(q, r, r + 1, q, r + 1, q + 1); else idx.push(q, r + 1, r, q, q + 1, r + 1); } };
  seite(1, 0); if (o.innen) seite(-1, -(o.dick ?? 0.004)); m.add({ pos, nrm, idx }, { tone: T.dark, ...(o.mat ?? {}) });
  const nahe = (p, a, b, c) => { const ab = V.sub(b, a), ac = V.sub(c, a), ap = V.sub(p, a), d1 = V.dot(ab, ap), d2 = V.dot(ac, ap), l1 = V.dot(ab, ab), l2 = V.dot(ac, ac), k = V.dot(ab, ac), D = l1 * l2 - k * k; if (D > 1e-14) { const u = (l2 * d1 - k * d2) / D, v = (l1 * d2 - k * d1) / D; if (u >= 0 && v >= 0 && u + v <= 1) return V.add(a, V.add(V.mul(ab, u), V.mul(ac, v)));
    } let r = a, rd = 1e9; for (const [q, w2] of [[a, b], [b, c], [c, a]]) { const e = V.sub(w2, q), x = V.add(q, V.mul(e, klemm(V.dot(V.sub(p, q), e) / (V.dot(e, e) || 1e-12)))), d = V.len(V.sub(x, p)); if (d < rd) { rd = d; r = x; } } return r; };
  return { P, N, F, snap(p) { let b = 0, bd = 1e9; for (let k = 0; k < P.length; k++) { const q = P[k], d = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 + (q[2] - p[2]) ** 2; if (d < bd) { bd = d; b = k; } } const n = N[b], i0 = Math.floor(b / w), j0 = b % w; let q = P[b], qd = 1e9;
    for (let i = i0 - 1; i <= i0; i++) for (let j = max(0, j0 - 1); j <= min(nv - 1, j0); j++) { if (!o.zu && (i < 0 || i >= nu)) continue; const A = g(i, j), B = g(i + 1, j), C = g(i + 1, j + 1), D = g(i, j + 1); for (const t of [[A, B, C], [A, C, D]]) { const x = nahe(p, ...t), d = V.len(V.sub(x, p)); if (d < qd) { qd = d; q = x; } } } return [V.add(q, V.mul(n, o.heben ?? 0.0015)), n];
    } };
}
/** Haare: n Strähnen ab einem Schädel (Mitte c, Radien r), sie fallen in Weltrichtung nach unten. wo(i) gibt [Winkel, Höhe -1..1] */
export function haare(m, o) {
  const c = o.c ?? [0, 0.045, -0.018], R = o.r ?? [0.081, 0.095, 0.101], u = m.hin(o.fall ?? [0, -1, 0]), n = m.n(o.n ?? 50, 9), aus = p => { const d = V.sub(p, c), k = hypot(d[0] / R[0], d[1] / R[1], d[2] / R[2]); return k < 1.05 ? V.add(c, V.mul(d, 1.05 / max(k, 0.05))) : p; };
  for (let i = 0; i < n; i++) { const [a, h] = (o.wo ?? (i => [zw(i, 0.55, TAU - 0.55, 1), zw(i, 0.1, 0.95, 2)]))(i, n), q = sqrt(max(0, 1 - h * h)), e = [sin(a) * q, h, cos(a) * q], p0 = V.add(c, [e[0] * R[0], e[1] * R[1], e[2] * R[2]]), l = (o.l ?? 0.3) * zw(i, 0.6, 1.25, 3), r = (o.dicke ?? 0.0042) * (m.fein ? 1 : 1.8) * zw(i, 0.7, 1.3, 4),
    w = (k, s) => V.mul([zf(i, k) - 0.5, zf(i, k + 1) - 0.5, zf(i, k + 2) - 0.5], s * (o.wirr ?? 1)), b = (o.bausch ?? 0.012) * zw(i, 0.4, 1.6, 8);
    const p1 = aus(V.add(V.add(p0, V.mul(e, b)), V.mul(u, l * 0.18))), p2 = aus(V.add(V.add(p1, V.mul(u, l * 0.36)), w(10, l * 0.22))), p3 = V.add(V.add(p2, V.mul(u, l * 0.46)), w(20, l * 0.3));
      m.add(K.tube([[...V.sub(p0, V.mul(e, 0.004)), r], [...p1, r * 1.15], [...p2, r * 0.8], [...p3, r * 0.1]], 3, { n: m.fein && i % 3 ? 2 : 1, flat: o.flach ?? [1.5, 0.7] }), { tone: o.ton ?? T.ink, line: o.linie ?? 0.4, gloss: o.glanz ?? 0 }); }
}
/** Rippenkorb mit Wirbelsäule im eigenen Raum, Brustbein vorn. k Paare von y0 abwärts */
export function rippen(m, o = {}) { const n = o.k ?? 7, y0 = o.y ?? 0.13, dy = o.dy ?? 0.036, B = o.b ?? 0.125, D = o.t ?? 0.085, mat = { tone: o.ton ?? T.paper, line: 0.6, ...(o.mat ?? {}) }, sg = m.fein ? 6 : 4;
  for (let i = 0; i < n; i++) for (const s of [1, -1]) { if (o.fehlt?.includes(i * s)) continue; const y = y0 - i * dy, w = B * sin(0.75 + i * 0.27), kurz = i >= n - 2 ? 0.62 : 1, br = o.bruch?.includes(i * s) ? 0.5 : 1;
  m.add(K.tube([[s * 0.012, y, -D, 0.0075], [s * w * 0.75, y + 0.008, -D * 0.72, 0.0075], [s * w, y - 0.022, 0.0, 0.0072], ...(br < 1 ? [[s * w * 0.97, y - 0.035, D * 0.3, 0.004]] : [[s * w * 0.72, y - 0.045, D * 0.82, 0.007], ...(kurz === 1 ? [[s * 0.018, y - 0.045 + 0.02 * (i / n), D * 1.12, 0.0065]] : [[s * w * 0.55, y - 0.05, D * 0.95, 0.004]])])], sg, { n: m.fein ? 3 : 1 }), mat);
  } if (o.brustbein !== false) m.add(K.tube([[0, y0 - 0.01, D * 1.1, 0.012], [0, y0 - dy * 2.5, D * 1.17, 0.0135], [0, y0 - dy * (n - 3), D * 1.12, 0.005]], sg, { n: 2, flat: [1.2, 0.6] }), mat); wirbel(m, [[0, y0 + 0.05, -D * 0.95], [0, y0 - dy * 3, -D * 1.05], [0, y0 - dy * (n + 0.5), -D * 0.8]], o.w ?? 0.013, mat); }
/** Wirbelsäule durch Punkte */
export function wirbel(m, P, r, mat = {}) { const c = curve(P, 8), l = [0]; for (let i = 1; i < c.length; i++) l.push(l[i - 1] + V.len(V.sub(c[i], c[i - 1]))); const n = max(2, Math.round(l.at(-1) / (r * (m.fein ? 1.9 : 3))));
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n * l.at(-1); let k = 0; while (k < c.length - 2 && l[k + 1] < t) k++; const p = V.mix(c[k], c[k + 1], (t - l[k]) / (l[k + 1] - l[k])), d = V.sub(c[k + 1], c[k]);
  m.at(p, blick(d, [0, 0, 1]), () => { m.add(K.ball([r * 1.05, r, r * 0.8], m.fein ? 8 : 6), { tone: T.paper, line: 0.6, ...mat }); if (m.fein) m.add(K.tube([[0, -r * 0.5, 0, r * 0.42], [0, -r * 1.9, 0, r * 0.14]], 4, { n: 1 }), { tone: T.paper, line: 0.4, ...mat }); }); } }
/** Darm und andere Schläuche, blutig */
export const darm = (m, P, r, o = {}) => m.add(K.tube(curve(P, 3).map((p, i) => [...p.slice(0, 3), r * (1 + 0.17 * sin(i * 2.3)) * (o.duenn ? 1 - 0.6 * i / (P.length * 3) : 1)]), m.fein ? 7 : 5, { n: m.fein ? 2 : 1 }), { ...BL, line: 0.7, ...o });
/** Knöpfe, Nägel, Nieten auf einer Form */
export const knopf = (m, f, p, r, mat = {}) => { const [q, n] = f.snap(p); m.at(q, blick(n), () => m.add(K.lathe([[0, 0], [r, 0], [r, r * 0.4], [r * 0.7, r * 0.55], [0, r * 0.4]], m.fein ? 10 : 6), { tone: T.light, gloss: 0.7, line: 0.6, ...mat }, [0, 0, 0], [90, 0, 0])); };
/** Drei Haltungen eines Monsters eintragen */
export const dreimal = (id, fn, o = {}) => Object.fromEntries(['steh', 'geh', 'pack'].map(h => [`${id}_${h}`, () => { const m = fn(h, h === 'pack' ? o.qp ?? 0.7 : o.q ?? 0.3); m.max = h === 'pack' ? o.mp ?? 8500 : o.ms ?? 4020; return m; }]));

/** Rumpf als zwei nebeneinander liegende Schläuche: vorn und hinten flacher als breit. r: [Hüfte, Taille, Brust, Schulter] */
export function rumpf(f, H, r, ab = 0.055, o = {}) { for (const s of [1, -1]) f.tube([[...H.B.xf([s * ab, -0.05, 0]), r[0] * 0.9], [...H.B.xf([s * ab, 0.03, 0]), r[0]], [...V.mix(H.B.xf([s * ab * 0.85, 0.1, 0]), H.C.xf([s * ab * 0.85, -0.1, 0]), 0.5), r[1]], [...H.C.xf([s * ab * 1.05, 0.0, 0.004]), r[2]], [...H.C.xf([s * ab * (o.sch ?? 1.5), 0.1, -0.005]), r[3]]], { n: 4, k: 0.05 });
  return f; }
/** Knitterfalten für Kleidung und Haut */
export const knitter = (f, a = 0.008, w = 16) => f.warp((x, y, z, d) => abs(d) > a * 5 ? d : d + a * noise(x * w, y * w * 0.7, z * w) + a * 0.55 * sin(y * w * 3.1 + 5 * noise(x * w * 0.6, y * w * 0.4, z * w * 0.6)));
/** Hals und Kragen: verbindet Brust und Kopf mit einem Schlauch in Hautfarbe */
export const hals = (f, H, r = 0.04, o = {}) => f.tube([[...H.C.xf([0, 0.1, -0.01]), r * 1.25], [...V.mix(H.C.xf([0, 0.17, -0.005]), H.H.xf([0, -0.12, -0.05]), 0.5), r], [...H.H.xf([0, -0.06, -0.03]), r * 1.05]], { n: 4, ...o });
/** Alles im Kopfraum einer Haltung bauen und den Punkt kopf setzen */
export const amKopf = (m, H, s, fn) => m.at(H.H.p, H.H.r, s, () => { m.point('kopf', [0, 0, 0.05]); fn(); });
/** Gurt oder Seil, das sich einer Form anlegt: Ellipse um p (Drehung r), Dicke d, flach f */
export function gurt(m, f, p, r, rx, rz, d, mat = {}, flat = [1.6, 0.5]) { const R = rahmen(p, r), n = m.nr(26, 12), P = Array.from({ length: n + 1 }, (_, i) => { const a = i / n * TAU - PI / 2, [q, nn] = f.snap(R.xf([cos(a) * rx, 0, sin(a) * rz]), 8); return [...V.add(q, V.mul(nn, d * flat[1] * 0.6)), d]; });
  m.add(K.tube(P, m.fein ? 6 : 4, { n: 1, up: R.dir([0, 0, 1]), flat: [flat[0], flat[1]], open: true }), { tone: T.coal, line: 0.7, ...mat }); return P; }
/** Lappen auf einem Tuch: Ausschnitt [u0, u1] × [v0, v1] um d vor die Fläche gehoben. Vorn ist u = 0,5, größere u liegen bei kleinerem x */
export function lappen(m, k, [u0, u1], [v0, v1], d, o = {}) { const nu = o.nu ?? m.nr(9, 5), nv = o.nv ?? m.nr(8, 4), z = o.zack ?? 0.12; return flaeche(m, (u, v) => { const U = u0 + (u1 - u0) * u, W = v0 + (v1 - v0) * v * (1 - z * zf(Math.round(u * nu), 6)), p = k.F(U, W), a = k.F(U + 0.02, W), b = k.F(U, min(1, W + 0.03)), c = k.F(U, max(0, W - 0.03)),
  n = V.norm(V.cross(V.sub(a, p), V.sub(b, c))); return V.add(p, V.mul(n, d)); }, nu, nv, { wende: true, innen: o.innen ?? m.fein, mat: o.mat ?? {} }); }
