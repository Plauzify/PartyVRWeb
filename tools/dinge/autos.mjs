// Acht schmale Wagen, einer je Figur, und der Baukasten, aus dem auch die Doppelsitzer (doppel.mjs) entstehen.
// Der Wagen fährt nach -z, Räder kommen einzeln dazu, damit sie rollen und lenken. Feste Teile stecken alle im Modell, damit die Trefferprüfung sie kennt.
// Knochen bewegt src/brett/wagen-leben.js: haube, lenkrad, zeiger, figur, pendel, licht, stoss, kot. Schäden (d60_, d30_, d15_) liegen zuerst im Blech verborgen und kommen erst mit dem Schaden heraus.
import { MeshoptSimplifier } from 'meshoptimizer';
import { Model, Form, K as K0, V, T, KIND, noise, turn, curve, klecks, spritzer } from '../modell/model.mjs';
import { skull } from './dinge.mjs';
export const TAU = Math.PI * 2; const { cos, sin, abs, min, max, sqrt, hypot } = Math, klemm = (x, a = 0, b = 1) => max(a, min(b, x)), misch = (a, b, t) => a + (b - a) * t;
export const st = (u, o = {}) => ({ tone: u > 0.4 ? T.ink : T.grey, under: u, ...o });
export const chrome = { tone: T.light, gloss: 0.8 }, iron = { tone: T.coal, gloss: 0.35 }, blut = { tone: T.ink, gloss: 0.8, kind: KIND.blood }, knochen = { tone: T.paper, gloss: 0.25 }, leder = { tone: T.dark, gloss: 0.3 }, holz = { tone: T.mid, gloss: 0.15 };

/** Bausteine mit weniger Dreiecken: Ein Wagen trägt Hunderte Kleinteile und darf nah höchstens 26.000 haben */
export const K = { ...K0, tube: (p, s = 6, o = {}) => K0.tube(p, s, { n: 2, ...o }),
  ball(r, seg = 10) { const R = Array.isArray(r) ? r : [r, r, r], n = max(4, seg >> 1), g = K0.lathe(Array.from({ length: n + 1 }, (_, i) => { const a = -Math.PI / 2 + Math.PI * i / n; return [max(0, cos(a)), sin(a)]; }), seg);
    for (let i = 0; i < g.pos.length; i += 3) { const q = V.norm([0, 1, 2].map(k => g.nrm[i + k] / R[k])); for (let k = 0; k < 3; k++) { g.pos[i + k] *= R[k]; g.nrm[i + k] = q[k]; } } return g; },
  /** Kasten mit harten Kanten für Winziges */
  klotz(w, h, d) { const g = { pos: [], nrm: [], idx: [] }, H = [w / 2, h / 2, d / 2]; for (let a = 0; a < 3; a++) for (const s of [1, -1]) { const u = (a + 1) % 3, v = (a + 2) % 3, q = g.pos.length / 3;
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = [0, 0, 0], n = [0, 0, 0]; p[a] = s * H[a]; p[u] = x * H[u]; p[v] = y * H[v]; n[a] = s; g.pos.push(...p); g.nrm.push(...n); } g.idx.push(...(s > 0 ? [q, q + 1, q + 2, q, q + 2, q + 3] : [q, q + 2, q + 1, q, q + 3, q + 2])); } return g; } };
// --- Kurven und Flächen ---
/** Weiche Kurve durch Punkte, gleichmäßig über die Länge: t von 0 bis 1 → Punkt. Weitere Werte je Punkt laufen mit */
export const bahn = (pts, n = 8) => { const c = curve(pts, n), L = [0]; for (let i = 1; i < c.length; i++) L.push(L[i - 1] + hypot(...c[i].slice(0, 3).map((v, k) => v - c[i - 1][k])));
  return t => { const s = klemm(t) * L.at(-1); let i = 1; while (i < c.length - 1 && L[i] < s) i++; const f = (s - L[i - 1]) / (L[i] - L[i - 1] || 1); return c[i - 1].map((v, k) => v + (c[i][k] - v) * f); }; };
/** Tabelle [[z, a, b, …], …] mit wachsendem z, weich dazwischen → z => [a, b, …] */
export const tabelle = R => z => { z = klemm(z, R[0][0], R.at(-1)[0]); let i = 0; while (i < R.length - 2 && R[i + 1][0] < z) i++; const a = R[i], b = R[i + 1], h = b[0] - a[0], t = (z - a[0]) / h, st = (k, q) => { const p = R[max(0, k - 1)], n = R[min(R.length - 1, k + 1)]; return (n[q] - p[q]) / (n[0] - p[0]); };
  return a.slice(1).map((v, k) => { const t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * v + (t3 - 2 * t2 + t) * h * st(i, k + 1) + (3 * t2 - 2 * t3) * b[k + 1] + (t3 - t2) * h * st(i + 1, k + 1); }); };
/** Querschnitt der Karosserie: a von -1 (links unten) über 0 (oben) bis 1 (rechts unten) → [x, y]. n: 2 rund, 5 kantig */
export const bogen = (w, yt, yb, n, zug = 0.14) => { const S = [[0, yt]], L = [0], N = 36; for (let i = 1; i <= N; i++) { const t = (1 - i / N) * Math.PI / 2, y = yb + (yt - yb) * abs(sin(t)) ** (2 / n), x = w * abs(cos(t)) ** (2 / n) * (1 - zug * ((yt - y) / (yt - yb)) ** 3); S.push([x, y]);
  L.push(L[i - 1] + hypot(x - S[i - 1][0], y - S[i - 1][1])); } return a => { const s = min(1, abs(a)) * L[N]; let i = 1; while (i < N && L[i] < s) i++; const f = (s - L[i - 1]) / (L[i] - L[i - 1] || 1); return [(S[i - 1][0] + (S[i][0] - S[i - 1][0]) * f) * (a < 0 ? -1 : 1), S[i - 1][1] + (S[i][1] - S[i - 1][1]) * f]; }; };
/** Einseitige glatte Fläche aus fn(u, v). aus(p): Richtung nach außen */
export function flaeche(fn, nu, nv, aus = p => [p[0], p[1] - 0.55, 0]) {
  const pos = [], nrm = [], idx = [], e = 3e-3, w = nv + 1; let s = 0;
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu, v = j / nv, p = fn(u, v), n = V.norm(V.cross(V.sub(fn(min(1, u + e), v), fn(max(0, u - e), v)), V.sub(fn(u, min(1, v + e)), fn(u, max(0, v - e))))); pos.push(...p); nrm.push(...n); s += V.dot(n, aus(p)); }
  if (s < 0) for (let i = 0; i < nrm.length; i++) nrm[i] *= -1;
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const q = i * w + j, r = q + w; if (s < 0) idx.push(q, r + 1, r, q, q + 1, r + 1); else idx.push(q, r, r + 1, q, r + 1, q + 1); }
  return { pos, nrm, idx };
}
/** Nächster Punkt auf einem Netz: damit sitzen Linien, Nieten und Blut genau auf der Fläche (gleiche Bedienung wie Form.snap) */
export class Haut {
  constructor(...G) { this.t = []; for (const { pos: p, nrm: n, idx } of G) for (let i = 0; i < idx.length; i += 3) this.t.push([0, 1, 2].flatMap(k => { const q = idx[i + k] * 3; return [p[q], p[q + 1], p[q + 2], n[q], n[q + 1], n[q + 2]]; })); }
  mit(...H) { const h = new Haut(); h.t = this.t.concat(...H.map(x => x.t)); return h; }
  snap(p) {
    let best = 1e18, B = null; for (const t of this.t) {
      const ax = t[0], ay = t[1], az = t[2], ux = t[6] - ax, uy = t[7] - ay, uz = t[8] - az, vx = t[12] - ax, vy = t[13] - ay, vz = t[14] - az, wx = p[0] - ax, wy = p[1] - ay, wz = p[2] - az, d1 = ux * wx + uy * wy + uz * wz, d2 = vx * wx + vy * wy + vz * wz, uu = ux * ux + uy * uy + uz * uz, uv = ux * vx + uy * vy + uz * vz,
        vv = vx * vx + vy * vy + vz * vz, de = uu * vv - uv * uv; if (de < 1e-16) continue;
      let b = (vv * d1 - uv * d2) / de, c = (uu * d2 - uv * d1) / de; if (b < 0 || c < 0 || b + c > 1) { let m = 1e18;
        for (const [q, r] of [[klemm(d1 / uu), 0], [0, klemm(d2 / vv)], (k => [1 - k, k])(klemm((uu - d1 + d2 - uv) / (uu + vv - 2 * uv)))]) { const d = (ux * q + vx * r - wx) ** 2 + (uy * q + vy * r - wy) ** 2 + (uz * q + vz * r - wz) ** 2; if (d < m) { m = d; b = q; c = r; } } }
      const d = (ux * b + vx * c - wx) ** 2 + (uy * b + vy * c - wy) ** 2 + (uz * b + vz * c - wz) ** 2; if (d < best) { best = d; B = [t, b, c]; }
    }
    const [t, b, c] = B, a = 1 - b - c; return [[0, 1, 2].map(k => t[k] * a + t[k + 6] * b + t[k + 12] * c), V.norm([3, 4, 5].map(k => t[k] * a + t[k + 6] * b + t[k + 12] * c))];
  }
}
/** Zwei Richtungen in der Fläche mit Normale n: quer und nach oben */
export const achsen = n => { const t = V.norm(V.cross(abs(n[1]) > 0.95 ? [0, 0, -1] : [0, 1, 0], n)); return [t, V.cross(n, t)]; };
export const richt = n => { const [t, b] = achsen(n); return [...t, ...b, ...n]; };

/** Doppelte Punkte zusammenlegen und so lange flache Dreiecke sparen, bis höchstens ziel übrig sind. Knochen und Töne bleiben */
export function straffen(g, ziel, fest = () => false) {
  const n = g.P.length / 3, neu = new Int32Array(n), M = new Map(), kn = g.S.length > 0; for (let i = 0; i < n; i++) { let k = ''; for (let j = 0; j < 3; j++) k += Math.round(g.P[i * 3 + j] * 2e4) + ',' + Math.round(g.N[i * 3 + j] * 60) + ',' + Math.round(g.H[i * 3 + j] * 40) + ',';
    for (let j = 0; j < 4; j++) k += Math.round(g.C[i * 4 + j] * 255) + ',' + (kn ? g.S[i * 4 + j] + ',' + Math.round(g.SW[i * 4 + j] * 50) : '') + ','; k += Math.round(g.W[i * 2] * 5000) + ',' + Math.round(g.W[i * 2 + 1] * 20); if (!M.has(k)) M.set(k, i); neu[i] = M.get(k); }
  let I = Uint32Array.from(g.I, i => neu[i]); const J = []; for (let i = 0; i < I.length; i += 3) if (I[i] !== I[i + 1] && I[i + 1] !== I[i + 2] && I[i] !== I[i + 2]) J.push(I[i], I[i + 1], I[i + 2]); I = Uint32Array.from(J); const vorher = I.length / 3;
  if (vorher > ziel) { const A = new Float32Array(n * 8), L = new Uint8Array(n); for (let i = 0; i < n; i++) { L[i] = fest(g.P[i * 3], g.P[i * 3 + 1], g.P[i * 3 + 2], i) ? 1 : 0; for (let k = 0; k < 3; k++) A[i * 8 + k] = g.N[i * 3 + k]; A[i * 8 + 3] = g.C[i * 4]; A[i * 8 + 4] = g.C[i * 4 + 2]; A[i * 8 + 5] = g.W[i * 2] * 20;
    if (kn) A[i * 8 + 6] = g.S[i * 4] * g.SW[i * 4] + g.S[i * 4 + 1] * g.SW[i * 4 + 1]; } I = MeshoptSimplifier.simplifyWithAttributes(I, new Float32Array(g.P), 3, A, 8, [0.12, 0.12, 0.12, 0.5, 0.2, 0.3, 0.5, 0], L, ziel * 3, 0.02, [])[0]; }
  const alt = new Int32Array(n).fill(-1), ord = []; for (const i of I) if (alt[i] < 0) { alt[i] = ord.length; ord.push(i); } const nimm = (a, w) => { const o = new Array(ord.length * w); for (let i = 0; i < ord.length; i++) for (let k = 0; k < w; k++) o[i * w + k] = a[ord[i] * w + k]; return o; };
  if (process.env.ZAHLEN) console.log('    ', n, '→', ord.length, 'Punkte,', vorher, '→', I.length / 3, 'Dreiecke'); const grob = (a, q) => a.map(v => Math.round(v * q) / q);
    /* gröbere Stufen packen sich kleiner */ return { P: grob(nimm(g.P, 3), 4000), N: grob(nimm(g.N, 3), 31.75), H: grob(nimm(g.H, 3), 15.875), C: grob(nimm(g.C, 4), 51), W: grob(nimm(g.W, 2), 1250).map((v, i) => i % 2 ? Math.round(v * 20) / 20 : v), S: kn ? nimm(g.S, 4) : [], SW: kn ? grob(nimm(g.SW, 4), 17) : [],
    I: Array.from(I, i => alt[i]) };
}

// --- Der Baukasten ---
const SCHRIFT = Object.fromEntries(('A:002640 1232|Ä:002640 1232 0607 4647|Ö:060040460600 1718 3738|Ü:062046 1718 3738|B:00063645443303 3342413000|C:4536160501103041|D:00062644422000|E:46060040 0333|F:460600 0333|G:45361605011030414323|H:0600 4640 0343|I:2620|J:4641301001|K:0600 460340|L:060040|M:0006234640|N:00064046|' +
  'O:160501103041453616|P:00063645443303|R:00063645443303 2340|S:453616050413334241301001|T:0646 2620|U:060110304146|V:062046|W:0610233046|X:0640 4600|Z:06460040|0:160501103041453616|1:152620|2:05163645440040|' +
  '3:0516364544334241301001|4:30360242|5:460603334241301001|6:4536160501103041423303|7:064610|8:13040516364544331302011030414233|9:0110304145361605041343|-:1333|!:2622 2120|+:1333 2422').split('|').map(q => [q[0], q.slice(2).split(' ').map(w => w.match(/../g).map(c => [+c[0], +c[1]]))]));
export class Bau extends Model {
  constructor(o = {}) { super({ size: 2.6, ground: true, ao: 0.45, bones: { rumpf: [null, [0, 0, 0], [0, 0.1, 0]] }, ...o }); this.kn = 'rumpf'; this.nr = 0; }
  add(g, mat = {}, p, r) { if (p) return super.add(g, mat, p, r); if (typeof mat === 'number') mat = { tone: mat }; return super.add(g, { ...mat, bones: mat.bones ?? this.kn }); }
  /** Beweglicher Teil: Knochen am Ort, ende gibt seine Achse an */
  teil(name, ort, ende, fn) { const alt = this.kn; this.bones.push({ name, parent: alt, pos: this.xf(ort), end: this.xf(ende) }); this.kn = name; fn(); this.kn = alt; return this; }
  /** Weiter an einem schon angelegten Knochen bauen */
  an(name, fn) { const alt = this.kn; this.kn = name; fn(); this.kn = alt; return this; }
  /** Schaden: liegt tief unter der Fläche und kommt heraus, wenn das Leben unter stufe Prozent fällt. fn baut am sichtbaren Ort */
  schaden(stufe, H, p, fn, tief = 0.1) { const [q, n] = H.snap ? H.snap(p) : [p, V.norm(H)], a = this.xf(q), N = turn(this.m.r, n); this.bones.push({ name: `d${stufe}_${this.nr++}`, parent: this.kn, pos: V.sub(a, V.mul(N, tief)), end: a }); return this.an(this.bones.at(-1).name, () => this.at(q, richt(n), 1, () => fn(q, n))); }
  _versteckt() { const L = []; let at = 0; for (const p of this.parts) { const n = p.pos.length / 3, B = /^d\d/.test(p.mat.bones) && this.bones.find(b => b.name === p.mat.bones); if (B) L.push([at, at + n, V.sub(B.pos, B.end)]); at += n; } return L; }
  _ao(P, N, C, I) { const z = new Uint8Array(P.length / 3); for (const [a, b] of this._versteckt()) z.fill(1, a, b); const J = []; for (let i = 0; i < I.length; i += 3) if (!z[I[i]]) J.push(I[i], I[i + 1], I[i + 2]); super._ao(P, N, C, J); }
  bake() { if (this.fertig) return this.fertig; const g = this.fertig = super.bake(); for (const [a, b, v] of this._versteckt()) for (let i = a; i < b; i++) for (let k = 0; k < 3; k++) g.P[i * 3 + k] += v[k]; const nah = this.o.fest ?? ((x, y, z) => abs(x) < 0.44 && y > 0.66 && y < 1.02 && z > -0.45 && z < 0),
    halt = this.parts.flatMap(p => new Array(p.pos.length / 3).fill(!!p.mat.fest)); return Object.assign(g, straffen(g, this.o.dreiecke ?? 25800, (x, y, z, i) => halt[i] || nah(x, y, z))); }
  /** Glatte Fläche einbauen und als Haut zurückgeben */
  decke(fn, nu, nv, mat, aus) { const g = flaeche(fn, nu, nv, aus); this.add(g, mat); return new Haut(g); }
  blech(fn, nu, nv, dick, mat) { const g = K.sheet(fn, nu, nv, dick); this.add(g, mat); return new Haut(g); }
  /** n Nieten entlang einer Linie auf der Haut (ohne Haut: o.n als Normale) */
  nieten(H, pts, n, r = 0.0065, mat = chrome, o = {}) {
    const B = pts.length > 1 ? bahn(pts, o.eckig ? 1 : 6) : () => pts[0], pos = [], nrm = [], idx = []; for (let i = 0; i < n; i++) { const [p, N] = H ? H.snap(B(n > 1 ? i / (n - (o.rund ? 0 : 1)) : 0)) : [B(n > 1 ? i / (n - (o.rund ? 0 : 1)) : 0), o.n ?? [0, 0, 1]], [t, b] = achsen(N), q = pos.length / 3, S = 5,
      klein = r < 0.0052; for (const [R, h, k] of klein ? [[1, 0, 0.8]] : [[1, 0, 0.9], [0.66, 0.6, 0.5]]) for (let j = 0; j < S; j++) { const a = j / S * TAU, d = V.add(V.mul(t, cos(a)), V.mul(b, sin(a))); pos.push(...V.add(p, V.add(V.mul(d, R * r), V.mul(N, h * r)))); nrm.push(...V.norm(V.add(V.mul(d, k), V.mul(N, 1 - k * 0.6))));
      } if (klein) { pos.push(...V.add(p, V.mul(N, 0.8 * r))); nrm.push(...N); for (let j = 0; j < S; j++) idx.push(q + j, q + (j + 1) % S, q + S); } else {
      for (let j = 0; j < S; j++) { const k = (j + 1) % S; idx.push(q + j, q + k, q + S + j, q + S + j, q + k, q + S + k); } for (let j = 1; j < S - 1; j++) idx.push(q + S, q + S + j, q + S + j + 1); } }
    return this.add({ pos, nrm, idx }, { line: 0.5, ...mat });
  }
  /** Naht: n Stiche entlang einer Linie. quer: Stiche stehen quer (Flicken), sonst laufen sie mit */
  naht(H, pts, n, l = 0.011, w = 0.0032, o = {}) { const B = bahn(pts, 6), L = 1 / n; for (let i = 0; i < n; i++) { const t = (i + 0.5) * L, a = B(t - 0.02), b = B(t + 0.02), p = B(t), d = V.norm(V.sub(b, a)); if (!hypot(...d)) continue; const N = H ? H.snap(p)[1] : o.n,
    r = o.quer ? V.norm(V.add(V.cross(N, d), V.mul(d, o.schraeg ?? 0))) : d; this.stroke(H, [V.sub(p, V.mul(r, l / 2)), V.add(p, V.mul(r, l / 2))], w, { tone: T.light, under: T.dark, even: true, lift: 0.0018, ...o }); } return this; }
  /** Ein paar Kratzer: heller Grat und dunkle Rille */
  kratzer(H, p, l, winkel = 20, n = 3, ton = T.mid) { const [q, N] = H.snap(p), [t, b] = achsen(N); for (let i = 0; i < n; i++) { const a = (winkel + 14 * noise(i, p[0] * 9, p[2] * 9)) / 57.3, d = V.add(V.mul(t, cos(a)), V.mul(b, sin(a))), e = V.add(V.mul(t, -sin(a)), V.mul(b, cos(a))),
    m = V.add(q, V.add(V.mul(e, (i - (n - 1) / 2) * l * 0.13), V.mul(d, l * 0.3 * noise(i, 3, p[1] * 9)))), k = l * (0.55 + 0.3 * abs(noise(i, 7, p[2])));
    this.stroke(H, [V.sub(m, V.mul(d, k / 2)), V.add(m, V.mul(e, 0.02 * l)), V.add(m, V.mul(d, k / 2))], 0.0042, { tone: ton > 0.5 ? T.dark : T.light, under: ton, lift: 0.0016 }); } return this; }
  /** Eingraviertes Rankenornament: Stiel mit zwei Schnecken */
  ranke(H, p, r, dreh = 0, ton = T.ink, unter = T.mid, spiegel = 1) { const [q, N] = H.snap(p), [t, b] = achsen(N), c = cos(dreh / 57.3), s = sin(dreh / 57.3), P = ([x, y]) => { x *= spiegel; const X = (x * c - y * s) * r, Y = (x * s + y * c) * r; return V.add(q, V.add(V.mul(t, X), V.mul(b, Y))); },
    spirale = (cx, cy, R, a0, dir, um = 1.35) => Array.from({ length: 12 }, (_, i) => { const f = i / 11, a = a0 + dir * f * um * TAU, k = R * (1 - f) ** 0.8 + 0.02; return [cx + cos(a) * k, cy + sin(a) * k]; });
    for (const [L, w] of [[[[-1, -0.25], [-0.5, 0.05], [0, 0], [0.45, -0.18]], 1], [[[0.45, -0.18], ...spirale(0.72, 0.12, 0.32, -1.9, 1)], 0.8], [[[-0.5, 0.05], ...spirale(-0.42, 0.36, 0.26, -1.6, 1)], 0.7], [[[0, 0], ...spirale(0.06, -0.3, 0.22, 1.6, -1)], 0.7]]) this.stroke(H, L.map(P), 0.075 * r * w,
    { tone: ton, under: unter, seg: 2 }); return this; }
  /** Schrift aus Strichen in der xy-Ebene, Mitte im Ursprung, schaut nach +z */
  schrift(text, h, o = {}) { const k = h / 6, W = [...text].reduce((a, c) => a + (c === ' ' ? 3 : c === 'I' || c === '1' || c === '!' ? 3.4 : 5.4), -1.4); let x = -W / 2;
    for (const c of text) { const eng = 'I1!'.includes(c); for (const L of SCHRIFT[c] ?? []) this.stroke(null, L.map(([a, b]) => [(x + a - (eng ? 1 : 0)) * k, (b - 3) * k, 0]), o.w ?? h * 0.15, { n: [0, 0, 1], tone: T.ink, under: T.light, even: true, seg: 1, lift: 0.0012, ...o });
    x += c === ' ' ? 3 : eng ? 3.4 : 5.4; } return this; }
  /** Schild mit eingeschlagener Schrift, Nieten in den Ecken */
  schild(text, b, h, o = {}) { const lang = [...text].reduce((a, c) => a + (c === ' ' ? 3 : 'I1!'.includes(c) ? 3.4 : 5.4), -1.4), hoch = min(o.h ?? h * 0.5, (b * (o.nieten === false ? 0.92 : 0.84)) * 6 / lang); this.add(K.box(b, h, 0.006, 0.002), { ...chrome, tone: o.tone ?? T.light });
    this.at([0, 0, 0.003], () => { this.schrift(text, hoch, { under: o.tone ?? T.light, tone: (o.tone ?? 1) > 0.4 ? T.ink : T.paper }); if (o.nieten !== false) this.nieten(null, [[-b / 2 + 0.006, 0, 0], [b / 2 - 0.006, 0, 0]], 2, 0.0028, iron); }); return this; }
  /** Unregelmäßiger Fleck (Ruß, Rost) auf der Haut */
  fleck(H, p, r, mat = { tone: T.ink }, saat = 1) { const [a, N] = H.snap(p), [t, b] = achsen(N), S = spritzer(saat, true), pos = [], nrm = [];
    for (const [x, y] of S.P) { const [q, n] = H.snap(V.add(a, V.add(V.mul(t, x * r), V.mul(b, y * r)))); pos.push(...V.add(q, V.mul(n, 0.0022))); nrm.push(...n); } return this.add({ pos, nrm, idx: S.I.slice() }, { line: 0, ...mat }); }
  /** Beule: flache Scheibe, deren Schattierung in die Tiefe geht, mit Knicken */
  beule(H, p, r, ton, o = {}) { const [a, N] = H.snap(p), [t, b] = achsen(N), pos = [], nrm = [], idx = [], S = 14, R = [0, 0.4, 0.75, 1];
    for (const k of R) for (let j = 0; j < S; j++) { const w = j / S * TAU, q = k * r * (1 + 0.22 * noise(j * 0.9, p[2] * 31, 2)), d = V.add(V.mul(t, cos(w)), V.mul(b, sin(w))), [c, n] = H.snap(V.add(a, V.mul(d, q))); pos.push(...V.add(c, V.mul(n, k === 1 ? 0.0006 : 0.003)));
    nrm.push(...V.norm(V.sub(n, V.mul(d, k === 1 ? -0.35 : 1.15 * k)))); } for (let i = 0; i < 3; i++) for (let j = 0; j < S; j++) { const q = i * S + j, k = i * S + (j + 1) % S; idx.push(q, q + S, k, k, q + S, k + S); } this.add({ pos, nrm, idx }, { tone: ton * 0.86, gloss: 0.3, line: 0 });
    for (let i = 0; i < (o.knicke ?? 4); i++) { const w = i * 1.7 + p[1] * 9, d = V.add(V.mul(t, cos(w)), V.mul(b, sin(w))), e = V.add(V.mul(t, -sin(w)), V.mul(b, cos(w)));
    this.stroke(H, [0.15, 0.6, 1.15 + 0.3 * abs(noise(i, 2, p[2]))].map((k, q) => V.add(a, V.add(V.mul(d, k * r), V.mul(e, (q === 1 ? 0.12 : 0) * r)))), 0.006, { tone: ton > 0.35 ? T.ink : T.mid, under: ton, lift: 0.0045 }); } return this; }
  /** Einschussloch in der örtlichen Ebene (nach schaden): Loch, aufgebogene Zacken, Risse */
  loch(r, ton = T.light) { const n = 9, P = Array.from({ length: n }, (_, i) => { const a = i / n * TAU, q = r * (0.8 + 0.25 * noise(i, r * 99, 3)); return [cos(a) * q, sin(a) * q]; }); this.add(K.prism(P, 0.004, 0.0004), { tone: T.ink, line: 0 }, [0, 0, 0.0015]);
    { const pos = [], nrm = [], idx = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, l = r * (0.75 + 0.45 * noise(i, 5, r * 70)), D = (w, q, z) => [cos(w) * q, sin(w) * q, z], h = Math.PI / n * 0.92, q = pos.length / 3;
    pos.push(...D(a - h, r * 0.92, 0.002), ...D(a + h, r * 0.92, 0.002), ...D(a, r * 1.02, 0.0075), ...D(a + 0.1, r + l, 0.0055)); const N = V.norm([cos(a) * 0.5, sin(a) * 0.5, 0.8]); nrm.push(...N, ...N, 0, 0, 1, ...N); idx.push(q, q + 3, q + 2, q + 3, q + 1, q + 2, q, q + 2, q + 1); } this.add({ pos, nrm, idx },
    { tone: ton, gloss: 0.6, line: 0.7 }); } for (let i = 0; i < 3; i++) { const a = i * 2.2 + r * 80; this.stroke(null, [[cos(a) * r, sin(a) * r, 0], [cos(a + 0.12) * r * 1.9, sin(a + 0.12) * r * 1.9, 0], [cos(a - 0.05) * r * 2.9, sin(a - 0.05) * r * 2.9, 0]], r * 0.2,
    { n: [0, 0, 1], tone: T.ink, under: T.mid, lift: 0.004 }); } return this; }
  /** Aufgerissenes Blech in der örtlichen Ebene: dunkler Schlitz, drei Lappen rollen sich heraus */
  riss(l, b, ton = T.mid) { const P = []; for (let i = 0; i < 7; i++) P.push([misch(-l / 2, l / 2, i / 6), (b / 2) * sin((i / 6) * Math.PI) * (0.8 + 0.4 * noise(i, 1, l * 40)) + 0.002]);
    for (let i = 5; i > 0; i--) P.push([misch(-l / 2, l / 2, i / 6), -(b / 2) * sin((i / 6) * Math.PI) * (0.8 + 0.4 * noise(i, 4, l * 40)) - 0.002]); this.add(K.prism(P, 0.004, 0.0004), { tone: T.ink, line: 0 }, [0, 0, 0.0015]);
    for (const [x, s, k] of [[-0.2, 1, 1], [0.16, 1, 0.8], [-0.02, -1, 0.9]]) this.add(K.sheet((u, v) => { const w = l * 0.17 * (1 - v * 0.75), a = v * 1.9; return [x * l + (u - 0.5) * 2 * w, s * (b * 0.42 - sin(a) * b * 0.12 + v * b * 0.32 * k), 0.002 + (1 - cos(a)) * b * 0.22 * k]; }, 2, 3, 0.004), { tone: ton, gloss: 0.6 });
    for (const s of [1, -1]) this.stroke(null, [[s * l * 0.48, 0, 0], [s * l * 0.62, 0.05 * l, 0], [s * l * 0.8, 0.02 * l, 0]], 0.006, { n: [0, 0, 1], tone: T.ink, under: ton, lift: 0.003 }); return this; }
  /** Rundes Anzeigeinstrument zur Zier: Ring, Zifferblatt, Striche, Zeiger */
  zier(r, zeiger = 30, o = {}) { const hell = o.hell ?? true, f = hell ? T.white : T.ink, s = hell ? T.ink : T.white; this.add(K.lathe([[r * 0.8, 0.002], [r * 0.86, r * 0.24], [r * 1.02, r * 0.26], [r * 1.12, r * 0.1], [r * 1.12, 0]], 16), chrome, [0, 0, 0], [90, 0, 0]);
    this.add(K.cyl(r * 0.84, 0.003, 14, 0), { tone: hell ? T.light : T.ink, line: 0, kind: hell ? KIND.glow : 0 }, [0, 0, r * 0.08], [90, 0, 0]);
    this.at([0, 0, r * 0.08 + 0.0016], () => { for (let i = 0; i < 7; i++) { const a = (-120 + i * 40) / 57.3; this.stroke(null, [[sin(a) * r * 0.58, cos(a) * r * 0.58, 0], [sin(a) * r * 0.76, cos(a) * r * 0.76, 0]], r * (i % 3 ? 0.05 : 0.1), { n: [0, 0, 1], tone: s, under: f, even: true }); } const a = zeiger / 57.3;
    this.stroke(null, [[-sin(a) * r * 0.2, -cos(a) * r * 0.2, 0], [sin(a) * r * 0.66, cos(a) * r * 0.66, 0]], r * 0.11, { n: [0, 0, 1], tone: s, under: f, lift: 0.0016, even: true }); if (o.text) this.at([0, -r * 0.42, 0], () => this.schrift(o.text, r * 0.26, { tone: s, under: f })); });
    this.add(K.cyl(r * 0.1, 0.004, 6, 0), iron, [0, 0, r * 0.08 + 0.003], [90, 0, 0]); return this; }
}

// --- Bauteile, die sich alle Wagen teilen ---
/** Röhrenknochen von a nach b */
export const bein = (m, a, b, r, o = {}) => m.add(new Form(r * 0.5).tube([[...a, r * 1.1], [...V.mix(a, b, 0.15), r * 0.72], [...V.mix(a, b, 0.85), r * 0.72], [...b, r * 1.1]]).ball(V.add(a, [r * 0.8, 0, 0]), r * 1.15).ball(V.add(a, [-r * 0.8, 0, 0]), r * 1.15).ball(V.add(b, [r * 0.8, 0, 0]),
  r * 1.1).ball(V.add(b, [-r * 0.8, 0, 0]), r * 1.1), { ...knochen, h: r * 0.55, tris: 150, ...o });
export const kette = (m, a, b, n, r, hang = 0.08) => { for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, p = V.add(V.mix(a, b, t), [0, -hang * 4 * t * (1 - t), 0]); m.add(K.torus(r, r * 0.27, 7, 3), { ...iron, line: 0.6 }, p, [90, i % 2 ? 90 : 0, 0]); } };
export const stachel = (m, p, d, l, r, mat = chrome) => m.add(K.tube([[...p, r], [...V.add(p, V.mul(V.norm(d), l * 0.5)), r * 0.62], [...V.add(p, V.mul(V.norm(d), l)), 0.0008]], 5, { n: 1 }), mat);
export const faden = (m, x, y, z, l, k = 1) => m.add(K.tube([[x, y, z, 0.007 * k], [x, y - l * 0.6, z, 0.0035 * k], [x, y - l * 0.92, z, 0.0068 * k], [x, y - l, z, 0.002 * k]], 5, { n: 2 }), { ...blut, line: 0 });
/** Abgetrennte Hand, Finger zeigen nach unten (oder gedreht über m.at) */
export const hand = (m, k = 1) => { const g = new Form(0.016 * k).tube([[0, 0.05 * k, 0, 0.03 * k], [0, -0.02 * k, 0, 0.034 * k]]).box([0, -0.07 * k, 0], [0.043 * k, 0.045 * k, 0.018 * k], 0.016 * k);
  [[-0.034, 0.085], [-0.012, 0.1], [0.012, 0.095], [0.034, 0.075]].forEach(([x, l]) => g.tube([[x * k, -0.1 * k, 0, 0.0135 * k], [x * 1.2 * k, (-0.1 - l * 0.55) * k, 0.012 * k, 0.012 * k], [x * 1.15 * k, (-0.1 - l) * k, 0.04 * k, 0.008 * k]]));
  g.tube([[0.04 * k, -0.05 * k, 0, 0.015 * k], [0.078 * k, -0.09 * k, 0.018 * k, 0.012 * k], [0.075 * k, -0.125 * k, 0.034 * k, 0.008 * k]]); m.add(g, { tone: T.white, h: 0.0085 * k, tris: 260 }); m.add(new Form(0).ball([0, 0.05 * k, 0], [0.031 * k, 0.012 * k, 0.031 * k]), { ...blut, h: 0.009 * k, tris: 50, line: 0 });
  m.add(K.tube([[0, 0.05 * k, 0, 0.009 * k], [0, 0.09 * k, 0, 0.011 * k]], 7), knochen); klecks(m, g, [[[0.01, -0.05 * k, 0.1], 0.02 * k]]); };
/** Augapfel mit Iris und Adern, schaut nach +z */
export const auge = (m, r, o = {}) => { const n = r < 0.02 ? 8 : 12; m.add(K.ball(r, n), { tone: T.white, gloss: 1, line: 0.6 }); m.add(K.lathe([[r * 0.5, r * 0.868], [r * 0.3, r * 0.965], [0, r * 1.01]], n), { tone: T.mid, line: 0 }, [0, 0, 0], [90, 0, 0]);
  m.add(K.lathe([[r * 0.27, r * 0.98], [0, r * 1.03]], n), { tone: T.ink, gloss: 1, line: 0 }, [0, 0, 0], [90, 0, 0]);
  for (let i = 0; i < (o.adern ?? 6); i++) { const a = i * 1.05 + 0.3, P = (q, b) => [cos(a + b) * r * q, sin(a + b) * r * q, r * sqrt(max(0, 1 - q * q)) * 1.012]; m.add(K.tube([[...P(0.97, 0), r * 0.035], [...P(0.78, 0.12), r * 0.026], [...P(0.58, -0.1 * (i % 2)), r * 0.008]], 3, { n: 1 }), { ...blut, line: 0 });
  } if (o.lid) m.add(K.torus(r * 1.0, r * 0.17, n + 3, 4), { tone: o.lid, gloss: 0.3 }, [0, 0, r * 0.12], [90, 0, 0]); };
/** Aufgerissenes Maul als Kühler: Lippen, Schlund, Zahnreihen, Blut. w × h Halbmaße, g Grinsen, fang lange Eckzähne */
export function maul(m, { w = 0.19, h = 0.12, n = 9, l = 0.075, fang = 0, flach = false, g = 0.03, lippe = T.mid, zunge = true, nager = false } = {}) {
  const heb = x => g * (x / w) ** 2, P = Array.from({ length: 26 }, (_, i) => { const a = i / 26 * TAU, x = cos(a) * w; return [x, sin(a) * h + heb(x)]; }), rand = (x, s) => s * h * sqrt(max(0, 1 - (x / w) ** 2)) + heb(x);
  m.add(K.prism(P, 0.02, 0.003), { tone: T.ink, line: 0 }); m.add(K.tube([...P, P[0]].map(([x, y], i) => [x, y, -0.012, 0.0155 + 0.003 * noise(i % 26, w * 50, 1)]), 6, { n: 1 }), { tone: lippe, gloss: 0.3 });
  for (const s of [1, -1]) for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n * 2 - 1) * w * 0.9, k = abs(i - (n - 1) / 2), eck = fang && abs(k - (n - 1) / 2 + 1.5) < 0.6 && s > 0, platt = flach || (nager && s > 0 && k < 1),
    L = (eck ? fang : l * (0.8 + 0.35 * noise(i * 1.9, s, w * 30))) * (nager && s > 0 && k < 1 ? 2.1 : 1), b = w * 1.8 / n; if (nager && s > 0 && k >= 1 && k < 2) continue;
    m.at([x, rand(x, s) * 0.96, -0.02], [0, 0, noise(i, s, 4) * 8 + (s > 0 ? 180 : 0)], () => { m.add(platt ? K.box(b * 0.88, L, 0.02, 0.006) : K.lathe([[b * 0.46, -0.004], [b * 0.4, L * 0.45], [0, L]], 6), { tone: i % 4 === 2 ? T.light : T.white, gloss: 0.35, line: 0.8 }, [0, platt ? L / 2 - 0.006 : 0, 0]);
    if (platt && i % 3 === 1) m.stroke(null, [[0, L * 0.9, -0.0105], [b * 0.1, L * 0.5, -0.0105], [-b * 0.05, L * 0.2, -0.0105]], 0.003, { n: [0, 0, -1], under: T.white }); if (i % 3 === 0 || eck) m.add(K.lathe([[b * 0.52, -0.006], [b * 0.47, L * 0.2], [b * 0.2, L * 0.32]], 6), { ...blut, line: 0 }); });
    if (eck) faden(m, x, rand(x, s) - L * 0.9, -0.022, 0.09); }
  if (zunge) m.add(new Form(0.01).tube([[0, -h * 0.5, 0.01, w * 0.26], [0, -h * 0.62, -0.03, w * 0.24]]), { ...blut, h: 0.016, tris: 100, line: 0.4 }); for (const [x, L] of [[-0.55, 0.1], [-0.1, 0.17], [0.42, 0.13]]) faden(m, x * w, rand(x * w, -1) - 0.008, -0.026, L);
}
/** Haube, Rumpf und Heck aus einem Guss. o.form: [z, halbe Breite, oben, unten, Kante], o.z: [Nase, Haubenende, Brett, Rückwand, Ende], o.rand: [z, Höhe der Bordkante] */
export function karosse(m, o) {
  const G = tabelle(o.form), F = tabelle(o.rand), [nase, haube, brett, hinten, ende] = o.z, merk = new Map(), B = z => { const k = z.toFixed(5); let b = merk.get(k); if (!b) merk.set(k, b = bogen(...G(z), o.zug)); return b; }, Q = (z, a) => { const [x, y] = B(z)(a); return [x, y, z]; };
  const suche = (z, y) => { const b = B(z); let u = 0, v = 1; for (let i = 0; i < 16; i++) { const h = (u + v) / 2; if (b(h)[1] > y) u = h; else v = h; } return (u + v) / 2; }, kante = z => suche(z, F(z)[0]), seite = (s, z, y) => Q(z, s * suche(z, y)), w = { m, o, Q, seite, kante, G, F, oben: z => G(z)[1], breit: z => G(z)[0] },
    leib = o.leib ?? o.lack, aus = p => [p[0], p[1] - 0.55, p[2] > hinten ? (p[2] - hinten) * 0.4 : 0];
  m.teil('haube', [0, G(haube)[1], haube], [0, G(haube)[1], nase], () => { w.H = m.decke((u, v) => Q(misch(nase, haube, u), v * 2 - 1), o.nh ?? 10, o.nq ?? 22, o.haube ?? o.lack, aus); });
  const A = [m.decke((u, v) => Q(misch(haube + 0.004, brett, u), v * 2 - 1), 4, o.nq ?? 22, leib, aus), ...[1, -1].map(s => m.decke((u, v) => { const z = misch(brett, hinten, u); return Q(z, s * misch(kante(z), 1, v)); }, 16, 5, leib, aus)), m.decke((u, v) => Q(misch(hinten, ende, u), v * 2 - 1), o.nt ?? 9, 18, leib, aus)];
    w.L = A[0].mit(...A.slice(1)); w.links = A[2]; w.rechts = A[1]; w.heck = A[3];
  // Motor unter der Haube: Man sieht ihn erst, wenn sie schief aufsteht
  { const l = haube - nase - 0.14, z = (haube + nase) / 2 + 0.03, b = G(z)[0]; m.add(K.box(b * 1.1, 0.24, l, 0.02), iron, [0, 0.55, z]); m.add(K.box(b * 0.5, 0.1, l * 0.86, 0.02), { tone: T.mid, gloss: 0.6 }, [0, 0.7, z]);
    for (let i = 0; i < 4; i++) m.add(K.cyl(0.018, 0.05, 6, 0), chrome, [0, 0.76, z + (i / 3 - 0.5) * l * 0.66]); for (const s of [1, -1]) m.add(K.box(0.03, 0.05, l * 0.8, 0.01), chrome, [s * b * 0.62, 0.56, z]); }
  // Innenraum: Wände, Boden, Schotten vorn und hinten
  for (const s of [1, -1]) m.decke((u, v) => { const z = misch(brett, hinten, u), p = Q(z, s * misch(kante(z), 1, v * 0.9)); return [p[0] - s * 0.024, max(0.4, p[1] - 0.002), z]; }, 8, 3, o.innen ?? leder, p => [-p[0], 0, 0]);
    m.add(K.box(2 * G((brett + hinten) / 2)[0] - 0.05, 0.012, hinten - brett, 0.002), { tone: T.coal }, [0, 0.41, (hinten + brett) / 2]);
  for (const [z, d, y] of [[brett, -0.006, 0], [hinten, 0.004, 0]]) { const k = z === hinten ? kante(z) : 0, P = Array.from({ length: 25 }, (_, i) => Q(z, i / 12 - 1).slice(0, 2)).map(([x, q]) => [x * 0.988, y + (q - 0.6) * 0.985 + 0.6]); void k;
    m.add(K.prism(P, 0.01, 0.001), { ...(o.innen ?? leder), line: 0 }, [0, 0, z + d]); }
  m.add(K.prism(Array.from({ length: 21 }, (_, i) => Q(ende, i / 10 - 1).slice(0, 2)).map(([x, y]) => [x * 0.97, (y - 0.55) * 0.97 + 0.55]), 0.01, 0.001), { tone: T.ink, line: 0 }, [0, 0, ende - 0.03]);
  // Gepolsterte Bordkante mit Naht
  const re = Array.from({ length: 11 }, (_, i) => { const z = misch(brett, hinten, i / 10); return Q(z, kante(z)); }), bo = (z, k, n) => Array.from({ length: n }, (_, i) => Q(z, misch(k, -k, (i + 1) / (n + 1)))),
    ring = [...re, ...bo(hinten, kante(hinten), 7), ...re.slice().reverse().map(p => [-p[0], p[1], p[2]]), ...bo(brett, -kante(brett), 9)]; ring.push(ring[0]); m.add(K.tube(ring.map(p => [...p, o.wulst ?? 0.0155]), 5, { n: 1, open: true }), o.polster ?? leder);
    m.naht(null, ring.map(p => V.add(p, [0, 0.0158, 0])), o.stiche ?? 64, 0.017, 0.0036, { n: [0, 1, 0], quer: true, schraeg: 0.5, tone: o.faden ?? T.light, under: (o.polster ?? leder).tone });
  w.ring = ring; return w;
}
/** Haubenmitte, Scharniere, Kiemen, Gurte mit Schnallen, Nietenreihen */
export function haubenwerk(w, o = {}) {
  const { m, Q, seite, H, L, G } = w, [nase, haube, brett] = w.o.z, ton = (w.o.haube ?? w.o.lack).tone, dunkel = ton > 0.3 ? T.ink : T.black ?? T.ink, linie = o.linie ?? (ton > 0.4 ? T.ink : T.light);
  m.an('haube', () => {
    m.stroke(H, [0.02, 0.35, 0.7, 0.985].map(t => Q(misch(nase, haube, t), 0)), 0.013, { tone: linie, under: ton, even: true, lift: 0.0016 }); m.nieten(H, [Q(nase + 0.05, 0.05), Q(haube - 0.04, 0.05)], 9, 0.0048, o.niete ?? chrome); m.nieten(H, [Q(nase + 0.05, -0.05), Q(haube - 0.04, -0.05)], 9, 0.0048, o.niete ?? chrome);
    for (const s of [1, -1]) { const y0 = misch(G(nase)[2], G(nase)[1], 0.3), y1 = misch(G(nase)[2], G(nase)[1], 0.66), n = o.kiemen ?? 7;
      if (n) for (let i = 0; i < n; i++) { const z = misch(nase + 0.16, haube - 0.1, i / (n - 1)), a = seite(s, z, y0), b = seite(s, z, y1), c = seite(s, z + 0.034, y1 - 0.012), d = seite(s, z + 0.034, y0 + 0.012), f = 0.013 * s, C = [c[0] + f, c[1], c[2]], D = [d[0] + f, d[1], d[2]], N = V.norm([s, 0.1, -0.35]);
      m.add({ pos: [a, b, C, D, c, d].flat(), nrm: [N, N, N, N, [s, 0.9, 0.2], [s, -0.9, 0.2]].flatMap(q => V.norm(q)), idx: s > 0 ? [0, 1, 2, 0, 2, 3, 1, 4, 2, 0, 3, 5] : [0, 2, 1, 0, 3, 2, 1, 2, 4, 0, 5, 3] }, { ...(w.o.haube ?? w.o.lack), line: 0.7 });
      m.stroke(H, [seite(s, z + 0.041, y1 - 0.012), seite(s, z + 0.041, y0 + 0.012)], 0.012, { tone: T.ink, under: ton, even: true }); } m.stroke(H, [0.05, 0.5, 0.96].map(t => { const z = misch(nase, haube, t); return seite(s, z, misch(G(z)[2], G(z)[1], 0.76)); }), 0.0065,
      { tone: ton > 0.3 ? T.ink : T.grey, under: ton, even: true }); }
    for (const z of o.gurte ?? [haube - 0.09]) { const g = z + 0.0, S = m.decke((u, v) => { const p = Q(g + (v - 0.5) * 0.036, (u * 2 - 1) * 0.86), n = V.norm([p[0], (p[1] - 0.6) * 1.3, 0]); return V.add(p, V.mul(n, 0.005 + 0.002 * sin(v * Math.PI))); }, 18, 1, { ...leder, tone: o.gurt ?? (ton > 0.4 ? T.coal : T.mid) });
      for (const q of [0.12, 0.88]) m.naht(S, Array.from({ length: 9 }, (_, i) => Q(g + (q - 0.5) * 0.036, (i / 4 - 1) * 0.82)), 34, 0.012, 0.0026, { tone: T.paper, under: T.dark });
      for (const s of [1, -1]) { const p = Q(g, s * 0.6), [q, n] = S.snap(p); m.at(q, richt(n), 1, () => { m.add(K.prism([[-0.026, -0.019], [0.026, -0.019], [0.026, 0.019], [-0.026, 0.019]], 0.006, 0.002, [[[-0.016, -0.011], [0.016, -0.011], [0.016, 0.011], [-0.016, 0.011]]]), chrome, [0, 0, 0.005]);
      m.add(K.klotz(0.004, 0.034, 0.004), chrome, [0, 0.001, 0.01]); }); } }
  });
  const nv = Array.from({ length: 15 }, (_, i) => Q(haube + 0.018, (i / 7 - 1) * 0.94)); m.nieten(L, nv, 22, 0.0055, o.niete ?? chrome); m.stroke(L, nv.map(p => [p[0], p[1], p[2] - 0.014]), 0.007, { tone: T.ink, under: ton, even: true }); void brett; void dunkel;
}
/** Kühler: Rahmen mit Nieten, darin Stäbe oder ein Maul. Verschluss oben trägt die Kühlerfigur */
export function kuehler(w, o = {}) {
  const { m, Q, G } = w, z = w.o.z[0], [b, yt, yb] = G(z), yc = (yt + yb) / 2, R = k => Array.from({ length: 27 }, (_, i) => Q(z, i / 13 - 1)).map(([x, y]) => [x * k, (y - yc) * k]), rahmen = o.rahmen ?? chrome;
  m.at([0, yc, z - 0.02], () => {
    m.add(K.prism(R(1.07), 0.075, 0.014, [R(0.86)]), rahmen); m.add(K.prism(R(0.9), 0.02, 0.002), { tone: T.ink, line: 0 }, [0, 0, 0.012]); const N = R(0.965); m.nieten(null, N.map(([x, y]) => [-x, y, -0.0375]), o.nieten ?? 20, 0.0062, iron, { n: [0, 0, -1] });
      m.stroke(null, R(1.03).map(([x, y]) => [x, y, -0.0375]), 0.004, { n: [0, 0, -1], tone: T.ink, under: rahmen.tone, even: true, seg: 1 });
    if (o.maul) m.at([0, o.maul.y ?? 0, -0.03], () => maul(m, { w: b * 0.8, h: (yt - yb) * 0.29, ...o.maul }));
      else { const n = o.staebe ?? 11, I = R(0.87), hoch = x => { let y = 0; for (let i = 1; i < I.length; i++) { const [a, c] = [I[i - 1], I[i]]; if ((a[0] - x) * (c[0] - x) <= 0 && a[0] !== c[0]) y = max(y, a[1] + (c[1] - a[1]) * (x - a[0]) / (c[0] - a[0])); } return y; };
      for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n * 2 - 1) * b * 0.82, h = hoch(x), kr = o.krumm?.[i] ?? 0; m.add(K.tube([[x, -(yt - yb) * 0.42, -0.006, 0.0062], [x + kr, 0, -0.014 - abs(kr) * 0.6, 0.0062], [x, h, -0.006, 0.0062]], 6, { n: 2 }), chrome); } m.add(K.box(b * 1.64, 0.012, 0.012, 0.003), chrome,
      [0, -0.02, -0.012]); }
  }); m.point('kuehler', [0, yc, z - 0.1]);
}
/** Kotflügel und Trittbrett in einem Schwung. pfad: [z, y, halbe Breite, Wölbung], x: Mitte */
export function kotfluegel(m, s, x, pfad, mat, o = {}) {
  const P = bahn(pfad, o.eckig ? 1 : 5), nu = o.nu ?? 27, nv = o.nv ?? 4, fn = (u, v) => { const [z, y, b, k = 1] = P(u), a = P(max(0, u - 0.004)), c = P(min(1, u + 0.004)), d = V.norm([0, c[1] - a[1], c[0] - a[0]]), q = v * 2 - 1, h = 0.034 * k * abs(q) ** 2.4; return [s * (x + q * b), y - d[2] * h, z + d[1] * h]; };
  const g = K.sheet(s > 0 ? fn : (u, v) => fn(u, 1 - v), nu, nv, 0.009), F = new Haut(g); m.add(g, mat); m.kf ??= {}; m.kf[s] = F; for (const v of [0, 1]) m.add(K.tube(Array.from({ length: nu + 1 }, (_, i) => [...fn(i / nu, v), 0.0068]), 4, { n: 0 }), o.wulst ?? mat);
  const [tz0, tz1] = o.tritt ?? [-0.26, 0.2]; for (let i = -2; i <= 2; i++) m.stroke(F, [[s * (x + i * 0.028), 0.5, tz0], [s * (x + i * 0.028), 0.5, tz1]], 0.011, { tone: mat.tone > 0.35 ? T.ink : T.grey, under: mat.tone, even: true, lift: 0.0014 });
    const L = (v, a, b, n) => Array.from({ length: n }, (_, i) => V.add(fn(misch(a, b, i / (n - 1)), v), [0, 0.02, 0])); if (o.nieten !== false) { m.nieten(F, L(0.88, 0.03, 0.36, 12), 13, 0.0055, o.niete ?? chrome); m.nieten(F, L(0.88, 0.66, 0.97, 12), 13, 0.0055, o.niete ?? chrome); }
  m.stroke(F, L(0.74, 0.02, 0.36, 9), 0.0042, { tone: mat.tone > 0.35 ? T.ink : T.light, under: mat.tone, even: true }); m.stroke(F, L(0.74, 0.66, 0.98, 9), 0.0042, { tone: mat.tone > 0.35 ? T.ink : T.light, under: mat.tone, even: true }); return F;
}
/** Rahmen, Achsen, Blattfedern, Lenkgestänge. X: Mitte der Räder, L: Holme von bis */
export function fahrwerk(m, { x = 0.52, xh = 0.54, holm = 0.25, z0 = -1.44, z1 = 1.12, vorn = -0.95, hinten = 0.72 } = {}) {
  for (const s of [1, -1]) { m.add(K.box(0.04, 0.07, z1 - z0, 0.006), iron, [s * holm, 0.35, (z0 + z1) / 2]); m.nieten(null, [[s * (holm + 0.0205), 0.35, z0 + 0.1], [s * (holm + 0.0205), 0.35, z1 - 0.1]], 10, 0.007, iron, { n: [s, 0, 0] });
    for (const [z, q] of [[vorn, x], [hinten, xh]]) { for (let i = 0; i < 3; i++) { const l = 0.27 - i * 0.07; m.add(K.tube([[s * (q - 0.15), 0.335 - i * 0.012, z - l, 0.02], [s * (q - 0.15), 0.285 - i * 0.013, z, 0.02], [s * (q - 0.15), 0.335 - i * 0.012, z + l, 0.02]], 4, { flat: [1, 0.28], n: 2, up: [0, 1, 0] }), chrome);
    } m.add(K.torus(0.026, 0.006, 8, 4), iron, [s * (q - 0.15), 0.3, z], [0, 0, 90]); } m.add(K.tube([[s * holm, 0.36, z0 + 0.02, 0.022], [s * (holm - 0.01), 0.35, z0 - 0.06, 0.018]], 6), iron); }
  for (const z of [z0 + 0.12, -0.5, 0.2, z1 - 0.03]) m.add(K.cyl(0.018, holm * 2, 6, 0), iron, [0, 0.34, z], [0, 0, 90]); m.add(K.tube([[-x, 0.36, vorn, 0.024], [-x * 0.6, 0.3, vorn, 0.022], [x * 0.6, 0.3, vorn, 0.022], [x, 0.36, vorn, 0.024]], 7, { n: 3 }), chrome);
    m.add(K.cyl(0.025, xh * 2, 8, 0.004), iron, [0, 0.36, hinten], [0, 0, 90]); m.add(K.ball([0.085, 0.095, 0.1], 12), iron, [0, 0.36, hinten]); m.nieten(null, [0, 1, 2, 3, 4, 5, 6].map(i => [cos(i / 6 * TAU) * 0.055, 0.36 + sin(i / 6 * TAU) * 0.055, hinten + 0.088]), 6, 0.007, chrome, { n: [0, 0, 1], rund: true });
    m.add(K.tube([[-x + 0.08, 0.32, vorn + 0.14, 0.01], [x - 0.08, 0.32, vorn + 0.14, 0.01]], 6), chrome);
}
/** Scheinwerfer: Auge in verchromter Schale mit Lid, Halter und Kabel. s: Seite, p: Mitte */
export function lampe(m, s, p, o = {}) {
  const r = o.r ?? 0.088, k = r / 0.095, lid = o.lid ?? { tone: T.mid, gloss: 0.4 }; m.teil('licht' + (s > 0 ? 1 : 0), V.add(p, [0, -r, 0.02]), p, () => m.at(p, [0, -s * (o.gier ?? 4), 0], k, () => {
    m.add(K.lathe([[0, 0.135], [0.03, 0.13], [0.066, 0.095], [0.092, 0.03], [0.095, 0]], 14), o.schale ?? chrome, [0, 0, 0], [90, 0, 0]); m.add(K.torus(0.091, 0.0105, 18, 5), chrome, [0, 0, -0.01], [90, 0, 0]); m.add(K.ball([0.082, 0.082, 0.032], 14), { tone: T.white, kind: KIND.glow }, [0, 0, -0.008]);
      m.add(K.lathe([[0, 0.0155], [0.02, 0.013], [0.031, 0]], 10), { tone: T.ink, line: 0 }, [-s * 0.016, 0.005, -0.0265], [-90, 0, 0]); m.add(K.cyl(0.006, 0.002, 6, 0), { tone: T.white, kind: KIND.glow, line: 0 }, [-s * 0.006, 0.017, -0.0415], [90, 0, 0]);
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + s, r0 = 0.076, r1 = 0.043 + 0.01 * noise(i, s, 1), D = q => -0.008 - 0.0325 * sqrt(max(0, 1 - (q / 0.082) ** 2));
      m.add(K.tube([[cos(a) * r0, sin(a) * r0, D(r0), 0.0028], [cos(a + 0.14) * (r0 + r1) / 2, sin(a + 0.14) * (r0 + r1) / 2, D((r0 + r1) / 2), 0.0022], [cos(a) * r1, sin(a) * r1, D(r1), 0.0009]], 3, { n: 1 }), { ...blut, line: 0 }); }
    m.at([0, 0, 0], [0, 0, s * (o.boese ?? 14)], () => { m.add(K.sheet((u, v) => { const a = u * Math.PI, e = -0.35 + v * 1.05; return [cos(a) * 0.106 * cos(e * 0.6), 0.034 + sin(a) * 0.074 - (1 - sin(a)) * 0.012, 0.012 - sin(v * 1.5) * 0.062 * (0.35 + 0.65 * sin(a))]; }, 9, 3, 0.007), lid);
      m.nieten(null, Array.from({ length: 7 }, (_, i) => { const a = (0.12 + 0.76 * i / 6) * Math.PI; return [cos(a) * 0.107, 0.034 + sin(a) * 0.076, 0.022]; }), 7, 0.0048, o.niete ?? chrome, { n: [0, 1, 0] }); });
    m.add(K.tube([[0, -0.09, 0.03, 0.011], [0, -0.16, 0.05, 0.014]], 7), chrome); m.add(K.torus(0.014, 0.005, 8, 3), iron, [0, -0.1, 0.03]); m.add(K.tube([[0.02, -0.03, 0.12, 0.005], [0.03, -0.1, 0.14, 0.005], [0.0, -0.19, 0.1, 0.005]], 5), { tone: T.ink });
    m.schaden(60, [0, 0, -1], [0, 0, -0.043], () => { for (const [a, l] of [[0.5, 0.05], [1.9, 0.062], [3.1, 0.045], [4.4, 0.06], [5.4, 0.05]]) m.stroke(null, [[0, 0, 0], [cos(a) * l * 0.5, sin(a + 0.15) * l * 0.5, 0], [cos(a - 0.1) * l, sin(a - 0.1) * l, 0]], 0.005, { n: [0, 0, 1], under: T.white });
      m.add(K.prism([[0.01, 0.012], [0.05, 0.03], [0.03, 0.052]], 0.003, 0.0005), { tone: T.ink, line: 0 }); }, 0.06); }));
}
/** Doppelte Stoßstange auf Federeisen, hängt am Knochen stoss. b: halbe Breite */
export function stossstange(m, z, b, o = {}) {
  const h = o.holm ?? 0.25; for (const s of [1, -1]) m.add(K.tube([[s * h, 0.35, z + 0.1, 0.016], [s * (h - 0.01), 0.33, z + 0.03, 0.014]], 6), iron);
    m.teil('stoss', [-h, 0.34, z + 0.03], [h, 0.34, z + 0.03], () => { for (const [y, r] of [[0.345, 0.026], [0.275, 0.014]]) m.add(K.tube([[-b, y + 0.01, z + 0.08, r], [-b * 0.55, y, z + 0.012, r], [0, y - 0.004, z - 0.006, r], [b * 0.55, y, z + 0.012, r], [b, y + 0.01, z + 0.08, r]], 7, { flat: [1, 0.55], n: 4 }),
    o.mat ?? chrome); for (const s of [1, -1]) { m.add(new Form(0.01).box([s * h * 0.95, 0.315, z - 0.004], [0.018, 0.075, 0.022], 0.014), { ...(o.mat ?? chrome), h: 0.012, tris: 130 }); m.nieten(null, [[s * h * 0.95, 0.35, z - 0.026], [s * h * 0.95, 0.28, z - 0.026]], 2, 0.0065, iron, { n: [0, 0, -1] });
    } for (const [x, l] of o.blut ?? [[-0.7, 0.12], [-0.3, 0.1], [0.08, 0.14], [0.5, 0.16], [0.8, 0.1]]) faden(m, x * b, 0.328, z - 0.005 + abs(x) ** 2 * 0.06, l); o.mehr?.(); });
}
/** Auspuff einer Seite: drei gerippte Krümmer aus der Haube, Sammelrohr, Endstück */
export function auspuff(w, s, o = {}) {
  const { m, seite } = w, x = o.x ?? 0.31, e = o.ende ?? [s * x, 0.37, 1.22], zz = o.z ?? [-1.04, -0.9, -0.76], hx = o.hx ?? 0.305, y0 = o.y ?? 0.63, rippe = P => { const B = bahn(P, 5); return Array.from({ length: 10 }, (_, i) => { const p = B(i / 9); p[3] *= i % 2 ? 1.14 : 0.94; return p; }); };
  for (const z of zz) { const p = seite(s, z, y0); m.add(K.tube(rippe([[p[0] - s * 0.02, y0, z, 0.021], [p[0] + s * 0.035, y0 - 0.015, z + 0.02, 0.022], [s * hx, y0 - 0.12, z + 0.08, 0.022]]), 6, { n: 0 }), chrome); m.add(K.torus(0.026, 0.006, 9, 3), iron, [p[0], y0, z], [0, 0, 90]); }
  m.add(K.tube([[s * hx, y0 - 0.1, zz[0] + 0.05, 0.026], [s * hx, y0 - 0.14, zz.at(-1) + 0.08, 0.03], [s * hx, 0.34, zz.at(-1) + 0.32, 0.029], [s * x, 0.325, 0, 0.028], [s * x, 0.325, 0.7, 0.028], [...V.sub(e, [0, 0.005, 0.12]), 0.029], [...e, 0.036]], 8, { n: 2 }), chrome);
    m.add(K.cyl(0.03, 0.01, 12, 0), { tone: T.ink, line: 0 }, V.add(e, [0, 0.0005, 0.001]), [92, 0, 0]); for (const z of [-0.2, 0.35, 0.95]) m.add(K.torus(0.031, 0.006, 9, 3), iron, [s * x, z > 0.8 ? misch(0.325, e[1] - 0.005, 0.55) : 0.325, z], [90, 0, 0]);
}
/** Sitz mit Pfeifenpolster, Knöpfen und Naht. x: Mitte, b: halbe Breite */
export function sitz(m, x, o = {}) {
  const b = o.b ?? 0.245, mat = { gloss: 0.3, tone: T.dark, ...(o.mat ?? {}) }, n = o.pfeifen ?? 6, y1 = o.hoch ?? 0.82, bauch = u => 0.021 * abs(sin(u * n * Math.PI)) ** 0.7, hell = mat.tone > 0.45 ? T.ink : T.light;
  m.add(K.box(b * 2, 0.09, 0.44, 0.02), mat, [x, 0.49, 0.22]); m.at([x, 0.68, 0.49], [9, 0, 0], () => m.add(K.box(b * 2 + 0.02, (y1 - 0.53), 0.045, 0.018), mat));
    const S = m.decke((u, v) => [x + (u * 2 - 1) * b * 0.96, 0.532 + bauch(u) * sin(min(1, v * 6 + 0.1) * 1.57) - (v < 0.12 ? (0.12 - v) * 0.25 : 0), 0.012 + v * 0.4], n * 3, 4, mat, () => [0, 1, 0]),
    R = (u, v) => { const y = 0.545 + v * (y1 - 0.55); return [x + (u * 2 - 1) * b * 0.98, y, 0.44 + v * 0.045 - bauch(u) * sin(min(1, (1 - v) * 7 + 0.05) * 1.57) * sin(min(1, v * 9 + 0.1) * 1.57)]; }, L = m.decke(R, n * 3, 5, mat, () => [0, 0, -1]);
  for (let i = 1; i < n; i++) { const u = i / n; m.stroke(L, [R(u, 0.04), R(u, 0.5), R(u, 0.95)], 0.006, { tone: T.ink, under: mat.tone, even: true }); m.naht(L, [R(u + 0.02, 0.06), R(u + 0.02, 0.94)], 9, 0.011, 0.0026, { tone: hell, under: mat.tone });
    m.stroke(S, [[x + (u * 2 - 1) * b * 0.96, 0.6, 0.03], [x + (u * 2 - 1) * b * 0.96, 0.6, 0.4]], 0.006, { tone: T.ink, under: mat.tone, even: true }); } m.nieten(L, [R(0.5 / n, 0.62), R(1 - 0.5 / n, 0.62)], n, 0.0085, o.knopf ?? chrome);
    m.add(K.tube([[x - b, 0.545, 0.445, 0.011], [x - b - 0.004, y1 - 0.02, 0.487, 0.012], [x - b + 0.04, y1 + 0.012, 0.495, 0.012], [x + b - 0.04, y1 + 0.012, 0.495, 0.012], [x + b + 0.004, y1 - 0.02, 0.487, 0.012], [x + b, 0.545, 0.445, 0.011]], 6, { n: 3 }), mat); return L;
}
/** Lenkrad auf seiner Säule. rad(m): Kranz und Speichen, liegt in der xz-Ebene, +y zeigt zum Fahrer */
export function lenkrad(m, x, rad, o = {}) { const p = [x, 0.83, -0.12], d = [0, 0.616, 0.788]; m.add(K.tube([[x, 0.6, -0.41, 0.018], [x, 0.80, -0.155, 0.0165]], 8), iron); m.add(K.torus(0.021, 0.006, 12, 5), chrome, [x, 0.755, -0.215], [52, 0, 0]);
  m.teil('lenkrad', p, V.add(p, V.mul(d, 0.1)), () => m.at(p, [52, 0, 0], () => { m.add(K.cyl(0.024, 0.03, 14, 0.004), iron, [0, -0.012, 0]); rad(m, 0.142); })); void o; }
/** Kranz mit Lederbezug, Naht und Speichen */
export function kranz(m, R, o = {}) { const mat = o.mat ?? leder, r = o.r ?? 0.0115; m.add(K.torus(R, r, 30, 6), mat);
  if (o.naht !== false) m.naht(null, Array.from({ length: 33 }, (_, i) => { const a = i / 32 * TAU; return [cos(a) * (R - r * 0.55), r * 0.82, sin(a) * (R - r * 0.55)]; }), o.n ?? 36, 0.0105, 0.0024, { n: [0, 1, 0], quer: true, schraeg: 0.6, tone: mat.tone > 0.45 ? T.ink : T.light, under: mat.tone });
  if (o.speichen !== 0) for (const a of o.speichen ?? [30, 150, 270]) { const c = cos(a / 57.3), s = sin(a / 57.3); m.add(K.tube([[c * 0.015, 0.0, s * 0.015, 0.011], [c * R * 0.55, -0.004, s * R * 0.55, 0.008], [c * R, 0, s * R, 0.0095]], 6, { flat: [1, 0.45], up: [0, 1, 0], n: 3 }), o.eisen ?? chrome); } }
/** Lebensuhr: Gehäuse mit Ring, Zeiger als Knochen. Das Zifferblatt malt src/brett/wagen-uhr.js an die Punkte uhr0, uhr1 */
export const UHR = 0.072;
export function uhr(m, nr, p, auge0, o = {}) {
  const n = V.norm(V.sub(auge0, p)), R = richt(n), r = UHR; m.at(p, R, 1, () => { m.at([0, 0, 0], [90, 0, 0], () => { m.add(K.lathe([[0, -0.062], [r * 0.5, -0.058], [r * 0.92, -0.034], [r * 1.1, -0.004], [r * 1.0, -0.003], [0, -0.003]], 16), o.topf ?? iron);
    m.add(K.lathe([[r * 0.985, -0.004], [r * 1.0, 0.0125], [r * 1.07, 0.0155], [r * 1.18, 0.006], [r * 1.2, -0.008]], 26), o.ring ?? chrome); });
    m.nieten(null, Array.from({ length: 13 }, (_, i) => [cos(i / 12 * TAU) * r * 1.125, sin(i / 12 * TAU) * r * 1.125, 0.011]), 12, 0.0036, iron, { n: [0, 0, 1], rund: true }); o.zier?.(r); });
  if (o.fuss) m.add(K.tube([[...V.sub(p, V.mul(n, 0.05)), 0.02], [...V.add(o.fuss, [0, 0.03, 0]), 0.017], [...o.fuss, 0.024]], 8, { n: 3 }), o.topf ?? iron); m.point('uhr' + nr, p).point('uhrn' + nr, V.add(p, n));
    m.teil('zeiger' + nr, V.add(p, V.mul(n, 0.004)), V.add(p, V.mul(n, 0.05)), () => m.at(V.add(p, V.mul(n, 0.0045)), R, 1,
    () => { m.add(K.prism([[-0.0034, -r * 0.26], [0.0034, -r * 0.26], [0.0022, 0], [0.0008, r * 0.74], [-0.0008, r * 0.74], [-0.0022, 0]], 0.0016, 0.0003), { tone: T.white, line: 0.35 }); m.add(K.cyl(0.0068, 0.005, 12, 0.001), chrome, [0, 0, 0.001], [90, 0, 0]); }));
}
/** Schild am Heck, Rücklichter, kleine Stange */
export function heck(m, z, text, o = {}) { const y = o.y ?? 0.52, x = o.x ?? 0.24; for (const s of [1, -1]) { m.add(K.tube([[s * 0.2, 0.36, z - 0.16, 0.014], [s * x, y - 0.03, z, 0.012]], 6), iron);
  m.at([s * x, y, z + 0.004], () => { m.add(K.lathe([[0, -0.05], [0.03, -0.035], [0.04, 0], [0, 0.0]], 10), chrome, [0, 0, 0], [90, 0, 0]); m.add(K.ball([0.031, 0.031, 0.014], 10), { tone: T.white, kind: KIND.glow }); }); } m.at([0, y - 0.02, z + 0.006], [-8, 0, 0],
  () => { m.add(K.box(0.3, 0.1, 0.01, 0.003), iron, [0, 0, -0.005]); m.schild(text, 0.28, 0.085, { h: 0.05, tone: T.paper }); }); }
/** Kaputte Windschutzscheibe: niedriger Rahmen, in den Ecken stehen noch Scherben */
export function scheibe(m, x, y, z, b, h, o = {}) { const P = Array.from({ length: 13 }, (_, i) => { const a = i / 12 * Math.PI; return [x + cos(a) * b, y + sin(a) ** 0.7 * h, z + sin(a) * -0.012]; }); m.add(K.tube(P.map(p => [...p, 0.0065]), 5, { n: 1 }), o.mat ?? chrome);
  for (const s of [1, -1]) { m.add(K.cyl(0.013, 0.02, 8, 0), chrome, [x + s * b, y + 0.004, z]); m.add(K.klotz(0.03, 0.008, 0.012), chrome, [x + s * b, y + 0.018, z]); } const M = (a, k) => [cos(a) * b * k, sin(a) ** 0.7 * h * k];
  for (const [a0, a1, k] of o.scherben ?? [[0.05, 0.55, 0.62], [0.55, 0.85, 0.8], [2.45, 3.05, 0.55], [2.15, 2.45, 0.78]]) m.add(K.prism([M(a0, 0.98), M((a0 + a1) / 2, 0.985), M(a1, 0.98), M((a0 + a1) / 2 + 0.05, k)], 0.0035, 0.0006), { tone: T.white, gloss: 0.9, line: 0.7 }, [x, y, z - 0.004]); }
/** Armaturenbrett: Platte mit graviertem Rand, Nieten, Kerben. bau() setzt die Instrumente, Ursprung ist die Mitte der Platte, +z zeigt zum Fahrer */
export function brett(m, b0, b1, h, mat, bau, o = {}) {
  m.at(o.p ?? [0, 0.8, -0.272], [o.neig ?? -33, 0, 0], () => { const r = 0.03, P = [[-b1 + r, -h], [b1 - r, -h], [b1, -h + r], [b0, h - r], [b0 - r, h], [-b0 + r, h], [-b0, h - r], [-b1, -h + r]], I = k => P.map(([x, y]) => [x * (1 - k / b0), y * (1 - k / h)]); m.add(K.prism(P, 0.02, 0.005), mat, [0, 0, -0.01]);
    const u = mat.tone > 0.35; for (const [k, w] of [[0.014, 0.0042], [0.021, 0.0018]]) m.stroke(null, [...I(k), I(k)[0]].map(([x, y]) => [x, y, 0]), w, { n: [0, 0, 1], tone: u ? T.ink : T.light, under: mat.tone, even: true, seg: 1 });
    m.nieten(null, [...I(0.0075), I(0.0075)[0]].map(([x, y]) => [x, y, 0]), o.nieten ?? 26, 0.0042, chrome, { n: [0, 0, 1], rund: true, eckig: true });
    if (o.maser) for (let i = 0; i < o.maser; i++) { const y = misch(-h + 0.03, h - 0.03, (i + 0.5) / o.maser), a = -b1 + 0.05 + 0.1 * abs(noise(i, 1, 2));
      m.stroke(null, Array.from({ length: 6 }, (_, k) => { const t = k / 5; return [misch(a, b1 - 0.05 - 0.12 * abs(noise(i, 3, 2)), t), y + 0.006 * noise(i * 3, t * 3, 1), 0]; }), 0.0022, { n: [0, 0, 1], tone: u ? T.dark : T.mid, under: mat.tone, lift: 0.0005 }); } bau(m); });
}
/** Kippschalter in der Ebene des Bretts */
export const schalter = (m, x, y, an = true) => m.at([x, y, 0], () => { m.add(K.cyl(0.0085, 0.006, 8, 0), chrome, [0, 0, 0.003], [90, 0, 0]); m.add(K.tube([[0, 0, 0.005, 0.0032], [0, an ? 0.012 : -0.012, 0.02, 0.0048]], 5), { tone: T.paper }); });
/** Schlüssel mit pendelndem Anhänger (Knochen pendel…). was(m): Anhänger, hängt vom Ursprung nach unten */
export const schluessel = (m, name, x, y, was) => m.at([x, y, 0], () => { m.add(K.cyl(0.011, 0.006, 9, 0), chrome, [0, 0, 0.003], [90, 0, 0]); m.add(K.klotz(0.004, 0.02, 0.022), chrome, [0, 0, 0.015]);
  m.teil(name, [0, -0.006, 0.024], [0, -0.06, 0.024], () => m.at([0, -0.008, 0.024], m._auf ?? [33, 0, 0], () => { m.add(K.torus(0.008, 0.0016, 8, 3), chrome, [0, -0.006, 0], [90, 0, 0]); m.at([0, -0.014, 0], () => was(m)); })); });
/** Fernfassung mit denselben Punkten wie das feine Modell: nur ein eigener Index */
export const fern = (fn, ziel, fest = () => false) => () => ({ pack() { const m = fn(), g = m.pack(), n = g.head.v, b = m.bake(), P = new Float32Array(b.P), A = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) A[i * 4 + k] = b.N[i * 3 + k]; A[i * 4 + 3] = b.C[i * 4]; } const L = Uint8Array.from({ length: n }, (_, i) => { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; return (z > 1.1 && abs(x) < 0.15 && abs(y - 0.51) < 0.055) || fest(x, y, z) ? 1 : 0; });
  const [out] = MeshoptSimplifier.simplifyWithAttributes(Uint32Array.from(b.I), P, 3, A, 4, [0.1, 0.1, 0.1, 0.35], L, ziel * 3, 0.03, ['Prune']), I = g.head.wide ? Uint32Array.from(out) : Uint16Array.from(out), d = Buffer.from(I.buffer);
  return { data: Buffer.concat([d, Buffer.alloc((4 - d.length % 4) % 4)]), head: { nur: true, wide: g.head.wide, v: n, i: out.length } }; } });

// --- Einsitzer ---
export const WHEELS = [[-0.52, 0.36, -0.95], [0.52, 0.36, -0.95], [-0.54, 0.36, 0.72], [0.54, 0.36, 0.72]];
const FORM = [[-1.36, 0.222, 0.815, 0.415, 3.4], [-1.0, 0.262, 0.848, 0.4, 3.2], [-0.6, 0.325, 0.882, 0.38, 3.2], [-0.33, 0.395, 0.905, 0.36, 4.6], [0.1, 0.405, 0.93, 0.35, 5], [0.52, 0.375, 0.835, 0.35, 4.2], [0.9, 0.3, 0.79, 0.37, 3.2], [1.27, 0.14, 0.66, 0.45, 2.6]];
const RAND = [[-0.33, 0.86], [-0.2, 0.795], [0.0, 0.745], [0.28, 0.745], [0.44, 0.785], [0.52, 0.8]];
export const PFAD = [[-1.4, 0.47, 0.058, 1], [-1.345, 0.66, 0.074, 1], [-1.17, 0.79, 0.086, 1], [-0.95, 0.825, 0.09, 1], [-0.74, 0.775, 0.09, 1], [-0.58, 0.62, 0.086, 1], [-0.47, 0.43, 0.08, 0.7], [-0.36, 0.325, 0.078, 0.2], [-0.22, 0.3, 0.078, 0], [0.1, 0.3, 0.078, 0], [0.22, 0.325, 0.078, 0.2], [0.3, 0.42, 0.082, 0.7],
  [0.4, 0.62, 0.088, 1], [0.55, 0.775, 0.092, 1], [0.72, 0.825, 0.092, 1], [0.92, 0.775, 0.088, 1], [1.06, 0.64, 0.076, 1], [1.15, 0.47, 0.056, 1]];
/** Ablage links neben dem Lenkrad: Hier liegen die Gegenstände (zeig in wagen.js). was(m): Zier auf der Platte, Ursprung Plattenmitte, +z oben, +y nach vorn */
export function ablage(w, o = {}) {
  const { m, seite } = w, mat = o.mat ?? holz, b = o.b ?? 0.25, t = 0.085, x = o.x ?? -0.345; m.at([x, 0.921, -0.425], [-90, 0, 0],
    () => { const r = o.rund ?? 0.03, P = [[-b + r, -t], [b - r, -t], [b, -t + r], [b, t - r], [b - r, t], [-b + r, t], [-b, t - r], [-b, -t + r]]; m.add(K.prism(P, 0.018, 0.005), mat, [0, 0, -0.009]);
    if (o.leiste !== false) m.add(K.tube([...P, P[0]].map(([x, y]) => [x * 0.99, y * 0.98, 0.003, 0.0055]), 4, { n: 1 }), o.leiste ?? chrome);
    for (const i of [-1, 0, 1]) m.at([i * 0.155, 0, 0], () => { const q = 0.062, R = Array.from({ length: 17 }, (_, k) => { const a = k / 16 * TAU, c = cos(a), s = sin(a); return [Math.sign(c) * abs(c) ** 0.45 * q, Math.sign(s) * abs(s) ** 0.45 * q, 0]; });
    if (o.mulde) m.add(K.prism(R.slice(0, 16).map(p => p.slice(0, 2)), 0.002, 0.0004), { line: 0, ...o.mulde }, [0, 0, 0.0008]); m.stroke(null, R, 0.0036, { n: [0, 0, 1], tone: mat.tone > 0.35 ? T.ink : T.light, under: mat.tone, even: true, seg: 1, lift: 0.0022 }); });
    if (o.nieten !== false) m.nieten(null, [[-b * 0.95, -t * 0.86, 0], [b * 0.95, -t * 0.86, 0]], 11, 0.0036, chrome, { n: [0, 0, 1] }); o.was?.(m); });
  if (o.x !== undefined) for (const q of [1, -1]) m.add(K.tube([[x + q * 0.17, 0.915, -0.4, 0.009], [x + q * 0.17, 0.87, -0.43, 0.011]], 6), iron); else if (o.arm) o.arm(m); else for (const z of [-0.47, -0.38]) m.add(K.tube([[-0.55, 0.91, z, 0.008], [-0.5, 0.86, z, 0.009], [...seite(-1, z, 0.72), 0.011]], 6), iron);
}
/** Blut an Seiten, Haube, Kotflügeln */
const gestreckt = w => { const f = w.o.lang ?? (z => z); return { Q: (z, a) => w.Q(f(z), a), seite: (s, z, y) => w.seite(s, f(z), y) }; };
function blutig(w, o = {}) { const { m, H, L } = w, { Q, seite } = gestreckt(w), X = w.o.mass.x, f = w.o.lang ?? (z => z); klecks(m, L, [[seite(1, 0.62, 0.66), 0.09], [seite(-1, 0.05, 0.62), 0.075], [seite(-1, 0.86, 0.6), 0.055], [Q(-0.46, -0.45), 0.05], ...(o.leib ?? [])], 'rumpf');
  klecks(m, H, [[Q(-1.12, 0.16), 0.07], [seite(-1, -0.72, 0.7), 0.05], ...(o.haube ?? [])], 'haube'); if (m.kf) { klecks(m, m.kf[1], [[[X, 0.9, f(0.62)], 0.05]], 'rumpf'); klecks(m, m.kf[-1], [[[-X, 0.9, f(-1.0)], 0.06]], 'rumpf'); } }
/** Sichtbare Schäden in drei Stufen */
function schaeden(w) {
  const { m, H, L } = w, { Q, seite } = gestreckt(w), tH = (w.o.haube ?? w.o.lack).tone, tL = (w.o.leib ?? w.o.lack).tone, blank = tL > 0.6 ? T.grey : T.light, russ = { tone: T.ink };
  const beule = (s, X, p, r, t, tief) => { const [q] = X.snap(p); m.schaden(s, X, p, () => {}, tief); m.at([0, 0, 0], () => m.an(m.bones.at(-1).name, () => m.beule(X, q, r, t))); }, fleck = (s, X, p, r, i) => { m.schaden(s, X, p, () => {}, 0.05); m.an(m.bones.at(-1).name, () => m.fleck(X, p, r, russ, i)); };
  m.an('haube', () => { beule(60, H, Q(-1.08, 0.36), 0.075, tH); m.schaden(60, H, Q(-0.86, -0.22), () => m.loch(0.013, blank)); fleck(30, H, Q(-0.68, 0.12), 0.11, 2); m.schaden(30, H, seite(-1, -1.0, 0.78), () => m.riss(0.17, 0.05, tH)); m.schaden(30, H, Q(-0.96, 0.12), () => m.loch(0.016, blank));
    m.schaden(30, H, Q(-0.78, -0.3), () => m.loch(0.012, blank)); fleck(15, H, Q(-1.2, 0.3), 0.15, 5); m.schaden(15, H, Q(-1.18, 0.34), () => m.riss(0.2, 0.09, tH), 0.13); fleck(15, H, Q(-1.02, -0.2), 0.09, 7); });
  beule(60, L, seite(-1, 0.84, 0.66), 0.08, tL); m.schaden(60, L, seite(1, 0.72, 0.7), () => m.loch(0.013, blank)); m.schaden(60, L, seite(1, 0.02, 0.62), () => m.loch(0.011, blank), 0.013); m.schaden(30, L, seite(1, 0.88, 0.62), () => m.riss(0.15, 0.05, tL)); m.schaden(30, L, seite(-1, 0.7, 0.72), () => m.loch(0.015, blank));
    m.schaden(30, L, Q(-0.47, 0.42), () => m.loch(0.012, blank)); fleck(15, L, Q(-0.5, 0.5), 0.1, 3); m.schaden(15, L, Q(0.8, 0.12), () => m.riss(0.16, 0.06, tL)); m.schaden(15, L, seite(-1, 0.98, 0.6), () => m.loch(0.018, blank));
}
/** Maße: Einsitzer und Doppelsitzer entstehen aus demselben Bauplan */
export const EINS = { x: 0.53, form: FORM, rand: RAND, z: [-1.36, -0.6, -0.33, 0.52, 1.27], pfad: PFAD, fahr: {}, lampe: [0.348, 0.738, -1.3], stoss: [-1.5, 0.46, 0.25], heck: [1.29, 0.22], aus: { y: 0.53 }, ende: [0.31, 0.37, 1.24], brett: [0.372, 0.335], sitze: [0], kot: [-0.74, -1.4] };
export function wagen(o, D = EINS) { return () => {
  const m = new Bau(D.bau), w = karosse(m, { form: D.form, rand: D.rand, z: D.z, lang: D.lang, ...o, mass: D }), { Q, seite, L } = w, t = (o.leib ?? o.lack).tone, linie = t > 0.4 ? T.ink : T.light, fl = o.fluegel ?? o.lack, [lx, ly, lz] = D.lampe, [ex, ey, ez] = D.ende, zwei = D.sitze.length > 1;
  if (o.werk !== false) haubenwerk(w, o.werk); if (o.kuehler !== false) kuehler(w, o.kuehler); fahrwerk(m, D.fahr);
  m.bones.push({ name: 'kot1', parent: 'rumpf', pos: [D.x, 0.8, D.kot[0]], end: [D.x, 0.47, D.kot[1]] });
  for (const s of [1, -1]) {
    if (o.kf !== false) m.an(s > 0 ? ['rumpf', 'kot1'] : 'rumpf', () => kotfluegel(m, s, D.x, o.pfad ?? D.pfad, { ...fl, sharp: 8 }, { ...D.kf, ...o.kf })); auspuff(w, s, { ...D.aus, ende: [s * ex, ey, ez - 0.02], ...o.auspuff });
      if (o.lampen !== false) lampe(m, s, [s * lx, ly, lz], { lid: o.lid ?? fl, boese: o.boese, r: D.lr });
    m.add(K.tube([[s * lx, ly - 0.153, lz + 0.045, 0.013], [s * (lx + 0.002), ly - 0.238, lz + 0.1, 0.013], [s * (lx - 0.098), 0.4, lz + 0.15, 0.014]], 6), chrome); m.add(K.tube([[s * (lx + 0.002), ly - 0.168, lz + 0.05, 0.009], [s * (lx + 0.102), ly - 0.078, lz + 0.1, 0.009]], 6), chrome);
      m.point(s > 0 ? 'auspuff0' : 'auspuff1', [s * ex, ey, ez]);
  }
  stossstange(m, D.stoss[0], D.stoss[1], { holm: D.stoss[2], ...o.stoss }); heck(m, D.heck[0], o.name, { x: D.heck[1], ...o.heck }); const x0 = D.sitze[0], bank = [].concat(o.sitz ?? {}); D.sitze.forEach((x, i) => sitz(m, x, bank[i] ?? bank[0])); lenkrad(m, x0, o.rad);
  m.add(K.tube([[x0 + 0.12, 0.42, -0.1, 0.012], [x0 + 0.135, 0.5, -0.06, 0.009], [x0 + 0.15, 0.66, -0.0, 0.008]], 6), chrome); m.at([x0 + 0.15, 0.68, 0.005], [-15, 0, 0], () => (o.knauf ?? (q => q.add(K.ball(0.022, 10), { tone: T.ink, gloss: 1 })))(m));
  brett(m, ...D.brett, 0.118, o.brett ?? holz, o.tafel ?? (() => {}), o.brettO); D.sitze.forEach((x, i) => { const u = x + (zwei ? 0.225 : 0.258); uhr(m, i, [u, 0.976, -0.375], [x, 1.22, 0.2], { fuss: [u + 0.01, 0.88, -0.43], ...o.uhr }); ablage(w, { ...o.ablage, ...(zwei ? { x: x - 0.115, b: 0.225 } : {}) });
    if (o.scheibe !== false) scheibe(m, x + 0.02, 0.9, -0.545, zwei ? 0.215 : 0.235, 0.125, o.scheibe); });
  // Türen: Fuge, Scharniere, Griff. Zierlinie der Flanke
  for (const s of [1, -1]) {
    const X = s > 0 ? w.rechts : w.links; m.stroke(X, [[-0.2, 0.78], [-0.205, 0.6], [-0.17, 0.46], [-0.08, 0.43], [0.2, 0.43], [0.3, 0.47], [0.33, 0.6], [0.335, 0.75]].map(([z, y]) => seite(s, z, y)), 0.0075, { tone: T.ink, under: t, even: true, seg: 4 });
    for (const y of [0.52, 0.68]) { const [p, n] = X.snap(seite(s, 0.345, y)); m.at(p, richt(n), 1, () => { m.add(K.klotz(0.05, 0.018, 0.007), chrome, [0, 0, 0.003]); m.add(K.cyl(0.0065, 0.026, 6, 0), chrome, [0, 0, 0.006]); }); }
    const [p, n] = X.snap(seite(s, -0.13, 0.655)); m.at(p, richt(n), 1, () => { m.add(K.klotz(0.034, 0.034, 0.006), chrome, [0, 0, 0.002]); m.add(K.tube([[0, 0, 0.004, 0.006], [0, 0, 0.022, 0.006], [s * -0.045, 0.004, 0.026, 0.0065], [s * -0.075, 0.0, 0.02, 0.004]], 6), chrome); });
    const [z0, z1] = [D.z[3] + 0.08, D.z[4]]; if (o.zierlinie !== false) m.stroke(w.L, [0, 0.25, 0.5, 0.75, 0.9].map(k => seite(s, misch(z0 - 0.2, z1, k), misch(0.6, 0.57, k))), 0.012, { tone: linie, under: t, lift: 0.0016 });
      m.nieten(w.heck, [0, 0.33, 0.66, 1].map(k => seite(s, misch(z0 - 0.05, z1 - 0.07, k), misch(0.45, 0.5, k))), 12, 0.0055, o.niete ?? chrome);
  }
  m.stroke(L, Array.from({ length: 9 }, (_, i) => Q(D.z[3] + 0.1, (i / 4 - 1) * 0.9)), 0.007, { tone: T.ink, under: t, even: true });
  blutig(w, o.blutig); schaeden(w); o.extra?.(w, m); m.point('sitz', [x0, 0.02, 0.2]).point('lenkrad', [x0, 0.83, -0.12]).point('tafel', [0, 0.98, -0.4]).point('rauch', gestreckt(w).Q(-0.98, 0)).point('brand', gestreckt(w).seite(1, -1.14, 0.8));
    if (zwei) { D.sitze.forEach((x, i) => m.point('sitz' + i, [x, 0.02, 0.2])); D.raeder.forEach((r, i) => m.point('rad' + i, r)); } return m;
}; }
const auto = o => wagen(o);
export const autorad = () => { const m = new Model({ size: 0.8, ground: false, ao: 0.12 }); m.at([0, 0, 0], [0, 90, 0],
  () => { m.add(K.torus(0.315, 0.045, 30, 9), { tone: T.ink, gloss: 0.2 }, [0, 0, 0], [90, 0, 0]); for (let i = 0; i < 30; i++) { const a = i / 30 * TAU;
  m.stroke(null, [[cos(a) * 0.357, sin(a) * 0.357, -0.03], [cos(a + 0.05) * 0.3615, sin(a + 0.05) * 0.3615, 0], [cos(a) * 0.357, sin(a) * 0.357, 0.03]], 0.008, { tone: T.dark, under: T.ink, n: [cos(a), sin(a), 0], even: true }); } m.add(K.torus(0.265, 0.016, 28, 6), { tone: T.paper }, [0, 0, 0], [90, 0, 0]);
  m.add(K.cyl(0.055, 0.12, 14, 0.012), chrome, [0, 0, 0], [90, 0, 0]); for (const s of [1, -1]) m.add(K.lathe([[0.034, 0], [0.03, 0.025], [0, 0.075]], 10), chrome, [0, 0, s * 0.058], [s * 90, 0, 0]);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, d = [cos(a), sin(a)], q = [-d[1], d[0]]; m.add(new Form(0.008).tube([[d[0] * 0.05, d[1] * 0.05, 0, 0.0145], [d[0] * 0.1, d[1] * 0.1, 0, 0.0095], [d[0] * 0.21, d[1] * 0.21, 0, 0.0095], [d[0] * 0.255, d[1] * 0.255, 0, 0.013]]).ball([d[0] * 0.245 + q[0] * 0.012,
    d[1] * 0.245 + q[1] * 0.012, 0], 0.0145).ball([d[0] * 0.245 - q[0] * 0.012, d[1] * 0.245 - q[1] * 0.012, 0], 0.0145), { ...knochen, h: 0.0095, tris: 90 });
    } for (const [a, l] of [[0.6, 0.5], [2.9, 0.85], [4.6, 0.4]]) m.add(K.tube(Array.from({ length: 9 }, (_, i) => { const w = a + l * (i / 8 - 0.5), f = sin(i / 8 * Math.PI); return [cos(w) * 0.316, sin(w) * 0.316, 0, 0.036 + 0.0125 * Math.sqrt(f)]; }), 9, { n: 1 }), { ...blut, line: 0 }); }); return m; };
const lack = (tone, gloss = 0.7) => ({ tone, gloss });
/** Kleinteile, die mehrere Wagen brauchen */
export const kerze = (m, h = 0.09, r = 0.022) => { m.add(K.cyl(r, h, 9, 0.004), { tone: T.white }, [0, h / 2, 0]);
  for (const [a, l] of [[0.4, 0.5], [2.2, 0.75], [4.1, 0.4]]) m.add(K.tube([[cos(a) * r, h * 0.97, sin(a) * r, r * 0.25], [cos(a) * r * 1.08, h * (1 - l), sin(a) * r * 1.08, r * 0.3]], 5), { tone: T.white, line: 0.4 });
  m.add(K.lathe([[0, h], [r * 0.5, h + r * 0.6], [r * 0.28, h + r * 1.7], [0, h + r * 2.5]], 8), { tone: T.white, kind: KIND.glow }); };
export const kaese = (m, k = 1) => { m.add(K.prism([[-0.05, -0.02], [0.05, -0.02], [0.05, 0.03], [-0.05, 0.0]].map(p => p.map(v => v * k)), 0.056 * k, 0.004 * k), { tone: T.light, gloss: 0.2 });
  for (const s of [1, -1]) for (const [x, y, r] of [[0.03, 0.008, 0.011], [-0.005, 0.0, 0.008], [0.012, -0.012, 0.006], [-0.03, -0.012, 0.005]]) m.add(K.lathe([[r * k, 0], [0, 0.0006 * k]], 8), { tone: T.dark, line: 0 }, [x * k, y * k, s * 0.0282 * k], [s * 90, 0, 0]);
  for (const [y, z, r] of [[0.012, 0.01, 0.01], [-0.004, -0.013, 0.008]]) m.add(K.lathe([[r * k, 0], [0, 0.0006 * k]], 8), { tone: T.dark, line: 0 }, [0.0502 * k, y * k, z * k], [0, 0, -90]); };
export const stange = (m, a, b, r, mat = chrome) => m.add(K.tube([[...a, r], [...b, r]], 6), mat);
/** Kleiner Rattenkopf, schaut nach +z */
export const rattenkopf = (m, k = 1, mat = { tone: T.grey }) => { m.add(new Form(0.012 * k).ball([0, 0, 0], [0.05 * k, 0.046 * k, 0.056 * k]).tube([[0, -0.006 * k, 0.03 * k, 0.034 * k], [0, -0.014 * k, 0.09 * k, 0.012 * k]]), { ...mat, h: 0.0085 * k, tris: 170 });
  for (const s of [1, -1]) { m.add(K.ball([0.034 * k, 0.036 * k, 0.007 * k], 9), mat, [s * 0.044 * k, 0.046 * k, -0.016 * k], [0, s * 16, s * -14]); m.add(K.ball([0.024 * k, 0.026 * k, 0.003 * k], 8), { tone: T.dark, line: 0 }, [s * 0.045 * k, 0.046 * k, -0.0098 * k], [0, s * 16, s * -14]);
  m.add(K.ball(0.0085 * k, 6), { tone: T.white, kind: KIND.glow, line: 0.5 }, [s * 0.024 * k, 0.012 * k, 0.046 * k]); m.add(K.lathe([[0.0038 * k, 0], [0, 0.0014 * k]], 6), { tone: T.ink, line: 0 }, [s * 0.0265 * k, 0.012 * k, 0.0538 * k], [90, 0, 0]);
  for (const a of [-12, 6, 22]) m.add(K.tube([[s * 0.01 * k, -0.012 * k, 0.082 * k, 0.0011 * k], [s * 0.06 * k, (-0.012 + a * 0.0011) * k, 0.076 * k, 0.0005 * k]], 3), { tone: T.ink, line: 0 }); } m.add(K.ball(0.009 * k, 6), { tone: T.ink, gloss: 1 }, [0, -0.01 * k, 0.101 * k]);
  m.add(K.klotz(0.012 * k, 0.019 * k, 0.004 * k), { tone: T.white, line: 0.5 }, [0, -0.032 * k, 0.09 * k]); };
/** Flicken aus vier Ecken auf einer Haut: aufgenäht oder (o.blech) aufgenietet. o.kn: Knochen */
export const flicken = (m, X, P, ton, o = {}) => m.an(o.kn ?? m.kn, () => {
  const n = 5, pos = [], nrm = [], idx = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { const [q, N] = X.snap(V.mix(V.mix(P[0], P[1], j / n), V.mix(P[3], P[2], j / n), i / n)); pos.push(...V.add(q, V.mul(N, 0.0065))); nrm.push(...N); }
  const t = i => pos.slice(i * 3, i * 3 + 3), um = V.dot(V.cross(V.sub(t(1), t(0)), V.sub(t(n + 1), t(0))), nrm.slice(0, 3)) < 0; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const q = i * (n + 1) + j, r = q + n + 1; idx.push(...(um ? [q, r, q + 1, q + 1, r, r + 1] : [q, q + 1, r, q + 1, r + 1, r])); }
  m.add({ pos, nrm, idx }, { tone: ton, gloss: o.blech ? 0.6 : 0.1, line: 0 }); const R = [...P, P[0]].flatMap((p, i, A) => i < 4 ? [p, V.mix(p, A[i + 1], 0.5)] : [p]); m.stroke(X, R, 0.006, { tone: T.ink, under: ton, even: true, lift: 0.0075 });
  if (o.blech) { const c = V.mul(P.reduce((a, p) => V.add(a, p)), 0.25), H = { snap: p => { const [q, N] = X.snap(p); return [V.add(q, V.mul(N, 0.0065)), N]; } }; m.nieten(H, R.map(p => V.mix(p, c, 0.13)), o.n ?? 14, 0.0065, o.niete ?? chrome, { rund: true, eckig: true }); } else m.naht(X, R, 20, 0.024, 0.0048,
    { quer: true, tone: ton > 0.4 ? T.ink : T.paper, under: ton, lift: 0.009 });
});
/** Hornschnabel vor dem Kühler. B: [z, y, Radius] von der Wurzel zur Spitze */
export const schnabel = (m, B, k = 1, breit = 0.72) => {
  const P = bahn(B, 5), H = { tone: T.light, gloss: 0.8 }, S = m.decke((u, v) => { const [z, y, r] = P(u), a = (v - 0.5) * Math.PI * 1.25; return [sin(a) * r * breit, y + cos(a) * r * 0.72 + 0.03, z]; }, 12, 10, H, p => [p[0], p[1] - 0.6, 0]), z0 = B[0][0];
  for (const s of [1, -1]) { m.stroke(S, [0.1, 0.4, 0.75, 0.95].map(t => { const [z, y, r] = P(t); return [s * r * breit, y, z]; }), 0.012, { tone: T.ink, under: T.light }); m.stroke(S, [[s * 0.05 * k, B[0][1] + 0.15, z0 - 0.08], [s * 0.06 * k, B[0][1] + 0.14, z0 - 0.14]], 0.018, { tone: T.ink, under: T.light });
    m.naht(S, [0.03, 0.1].map(t => { const [z, y, r] = P(t); return [s * r * 0.6, y + r * 0.5, z]; }), 3, 0.02, 0.004, { tone: T.ink, under: T.light, quer: true }); }
  m.nieten(S, Array.from({ length: 11 }, (_, i) => { const a = (i / 10 - 0.5) * Math.PI * 1.2, r = B[0][2] * 0.7; return [sin(a) * r, B[0][1] + 0.03 + cos(a) * r, z0 - 0.025]; }), 11, 0.006, iron); return [S, P];
};
/** Kühlerfigur auf der Haube: bewegt sich selbst (Knochen figur, darin kopf) */
export const figur = (w, z, fn, o = {}) => w.m.an('haube', () => { const y = w.oben(z); w.m.teil('figur', [0, y, z], [0, y + 0.14, z], () => w.m.at([0, y - 0.004, z], [0, 180, 0], () => { if (o.sockel !== false) w.m.add(K.cyl(0.036, 0.014, 12, 0.004), chrome, [0, 0.006, 0]); fn(w.m); })); });
/** Kranz aus n Knochen */
export const knochenkranz = (m, R, n, r = 0.0095, mat = knochen) => { for (let i = 0; i < n; i++) { const P = t => { const a = (i + 0.04 + t * 0.92) / n * TAU; return [cos(a) * R, 0, sin(a) * R]; };
  m.add(K.tube([[...P(0), r * 1.35], [...P(0.1), r * 1.45], [...P(0.22), r * 0.85], [...P(0.5), r * 0.78], [...P(0.78), r * 0.85], [...P(0.9), r * 1.45], [...P(1), r * 1.35]], 6, { n: 1 }), mat); } };
/** Bügel hinter dem Fahrer, frei in der Mitte */
export const gestell = (m, x, z, y0, y1, mat = iron) => { for (const s of [1, -1]) { stange(m, [s * x, y0, z], [s * x, y1, z + 0.08], 0.011, mat); m.add(K.torus(0.016, 0.006, 8, 3), mat, [s * x, y0 + 0.08, z + 0.014], [9, 0, 0]); } stange(m, [-x, y1, z + 0.08], [x, y1, z + 0.08], 0.011, mat); };
/** Fleischerhaken, hängt vom Ursprung nach unten */
export const haken = (m, k = 1) => m.add(K.tube([[0, 0, 0, 0.004 * k], [0, -0.03 * k, 0, 0.0045 * k], [0.022 * k, -0.06 * k, 0, 0.0048 * k], [0.0, -0.085 * k, 0, 0.0045 * k], [-0.022 * k, -0.066 * k, 0, 0.0012 * k]], 5, { n: 2 }), chrome);
/** Fläschchen mit Korken, steht auf dem Ursprung */
export const flasche = (m, k = 1, inhalt = blut) => { m.add(K.lathe([[0, 0], [0.018 * k, 0.001], [0.019 * k, 0.034 * k], [0.008 * k, 0.046 * k], [0.008 * k, 0.056 * k], [0.0105 * k, 0.06 * k]], 10), { ...inhalt }); m.add(K.cyl(0.0075 * k, 0.012 * k, 8, 0), holz, [0, 0.064 * k, 0]);
  m.add(K.klotz(0.02 * k, 0.014 * k, 0.002), { tone: T.paper, line: 0.5 }, [0, 0.02 * k, 0.0185 * k]); };
/** Knopf mit vier Löchern und Fadenkreuz, liegt in der xy-Ebene */
export const knopf = (m, r, mat = { tone: T.light, gloss: 0.5 }) => { m.add(K.lathe([[0, r * 0.12], [r * 0.7, r * 0.1], [r * 0.82, r * 0.26], [r, r * 0.16], [r, 0]], 14), mat, [0, 0, 0], [90, 0, 0]);
  for (const s of [1, -1]) m.stroke(null, [[-r * 0.3, -s * r * 0.3, r * 0.12], [r * 0.3, s * r * 0.3, r * 0.12]], r * 0.13, { n: [0, 0, 1], tone: T.ink, under: mat.tone, even: true, seg: 1 }); };
const fleischwurst = (m, n, k = 1) => { for (let i = 0; i < n; i++) { const y = -0.035 * k - i * 0.075 * k, s = i % 2 ? 1 : -1;
  m.add(K.tube([[0, y + 0.036 * k, 0, 0.004 * k], [s * 0.006 * k, y + 0.026 * k, 0, 0.017 * k], [s * 0.012 * k, y, 0, 0.02 * k], [s * 0.006 * k, y - 0.026 * k, 0, 0.017 * k], [0, y - 0.036 * k, 0, 0.004 * k]], 7, { n: 2 }), { tone: T.mid, gloss: 0.8 }); } };
export const beil = (m, k = 1) => { m.add(K.prism([[-0.012, 0.0], [0.1, 0.0], [0.104, 0.075], [-0.012, 0.068]].map(p => p.map(v => v * k)), 0.006 * k, 0.0015 * k), chrome); m.add(K.cyl(0.0055 * k, 0.007 * k, 8, 0), { tone: T.ink }, [0.085 * k, 0.058 * k, 0], [90, 0, 0]);
  m.add(K.tube([[-0.01 * k, 0.055 * k, 0, 0.008 * k], [-0.09 * k, 0.058 * k, 0, 0.0095 * k], [-0.13 * k, 0.05 * k, 0, 0.0105 * k]], 6), holz); m.add(K.prism([[-0.005, -0.001], [0.099, -0.001], [0.09, 0.016], [0.05, 0.01], [0.02, 0.022]].map(p => p.map(v => v * k)), 0.0072 * k, 0.0004), { ...blut, line: 0 }); };
/** Schweinekopf, schaut nach +z */
export const schwein = (m, k = 1, mat = { tone: T.light, gloss: 0.5 }) => { m.add(new Form(0.01 * k).ball([0, 0, 0], [0.05 * k, 0.047 * k, 0.045 * k]).ball([0, -0.018 * k, 0.02 * k], [0.04 * k, 0.03 * k, 0.035 * k]), { ...mat, h: 0.0085 * k, tris: 170 });
  m.add(K.cyl(0.021 * k, 0.026 * k, 12, 0.004 * k), mat, [0, -0.008 * k, 0.055 * k], [90, 0, 0]); for (const s of [1, -1]) { m.add(K.cyl(0.0052 * k, 0.002 * k, 7, 0), { tone: T.ink, line: 0 }, [s * 0.0085 * k, -0.008 * k, 0.069 * k], [90, 0, 0]);
  m.add(K.prism([[-0.018, 0], [0.018, 0], [0.004, 0.045]].map(p => p.map(v => v * k)), 0.006 * k, 0.001 * k), mat, [s * 0.034 * k, 0.032 * k, 0.004 * k], [30, 0, s * -28]); m.add(K.ball(0.007 * k, 6), { tone: T.ink, gloss: 1, line: 0 }, [s * 0.021 * k, 0.012 * k, 0.041 * k]); } };
/** Krähenkopf, schaut nach +z */
export const kraehe = (m, k = 1, mat = { tone: T.coal, gloss: 0.6 }) => { m.add(K.ball([0.036 * k, 0.037 * k, 0.042 * k], 10), mat); m.add(K.tube([[0, -0.002 * k, 0.03 * k, 0.019 * k], [0, -0.004 * k, 0.07 * k, 0.011 * k], [0, -0.016 * k, 0.108 * k, 0.001]], 7, { n: 3, flat: [0.75, 1] }), { tone: T.light, gloss: 0.6 });
  for (const s of [1, -1]) { m.add(K.ball(0.0095 * k, 7), { tone: T.white, kind: KIND.glow, line: 0.6 }, [s * 0.028 * k, 0.01 * k, 0.022 * k]); m.add(K.lathe([[0.0042 * k, 0], [0, 0.001 * k]], 6), { tone: T.ink, line: 0 }, [s * 0.0345 * k, 0.011 * k, 0.0285 * k], [40, s * 60, 0]); } };
/** Fledermausflügel: Finger mit gespannter Haut. s: Seite, liegt in der Ebene x nach außen, y nach oben */
export const fluegel = (m, s, k = 1, mat = { tone: T.coal, gloss: 0.3 }, F = [[0.34, 0.3], [0.42, 0.12], [0.4, -0.06], [0.27, -0.17]]) => { const W = [0.05, 0.13], pos = [];
  for (let i = 0; i < F.length; i++) { const [x, y] = F[i]; m.add(K.tube([[0, 0, 0, 0.012 * k], [s * W[0] * k, W[1] * k, 0, 0.011 * k], [s * misch(W[0], x, 0.5) * k, (misch(W[1], y, 0.5) + 0.03) * k, 0.008 * k, 0.007 * k], [s * x * k, y * k, 0, 0.0015]], 5, { n: 2 }), { ...mat, tone: min(1, mat.tone + 0.12) });
  } const R = [[0, -0.12]].concat(F.slice().reverse()); void pos; for (let i = 0; i < R.length - 1; i++) { const a = R[i], b = R[i + 1];
  m.add(K.sheet((u, v) => { const c = misch(a[0], b[0], u), d = misch(a[1], b[1], u), bo = 1 - 0.2 * sin(u * Math.PI) * v, X = misch(W[0], c, v) * (v > 0 ? bo : 1), Y = misch(W[1], d, v * (v > 0 ? 1 : 1)); return [s * X * k, (misch(W[1], Y, 1) * 1) * k + (1 - bo) * 0.04 * k, 0.012 * k * sin(u * Math.PI) * v]; }, 4, 3,
  0.004 * k), mat); } };

const E = {
  // Ratzfatz: rostiges Blech, Käselöcher, Schwanz, Gestell mit Beute
  ratte: auto({ lack: lack(T.mid, 0.5), leib: lack(T.mid, 0.5), zug: 0.1, form: FORM.map(r => [...r.slice(0, 4), r[4] + 0.6]), name: 'GULLY 7', sitz: { mat: { tone: T.coal } }, polster: { tone: T.coal, gloss: 0.3 }, kuehler: { maul: { n: 8, l: 0.045, nager: true, lippe: T.dark }, rahmen: { tone: T.grey, gloss: 0.6 } },
    brett: { tone: T.grey, gloss: 0.12 },
    rad: (m, R) => { kranz(m, R, { mat: { tone: T.light }, naht: false, speichen: [90, 210, 330], eisen: iron });
      for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; m.stroke(null, [[cos(a) * (R - 0.0115), 0.004, sin(a) * (R - 0.0115)], [cos(a + 0.05) * R, 0.0118, sin(a + 0.05) * R], [cos(a + 0.1) * (R + 0.0115), 0.004, sin(a + 0.1) * (R + 0.0115)]], 0.0034, { n: [0, 1, 0], tone: T.ink, under: T.light, even: true, seg: 2 });
      } m.at([0, 0.012, 0], [-90, 0, 0], () => rattenkopf(m, 0.62)); }, knauf: m => m.at([0, 0.02, 0], [0, 90, 0], () => kaese(m, 0.5)),
    tafel: m => { m.at([-0.268, 0.034, 0], () => m.zier(0.036, -70, { text: 'GAS' })); m.at([-0.187, 0.044, 0], () => m.zier(0.026, 40)); for (let i = 0; i < 3; i++) schalter(m, 0.135 + i * 0.028, 0.075, i !== 1); m.at([0.245, 0.018, 0], () => m.schild('RATZFATZ', 0.14, 0.034, { h: 0.0175 }));
      m.at([0.238, -0.052, 0.004], () => { m.add(K.box(0.13, 0.062, 0.008, 0.002), { tone: T.light }); m.add(K.tube([[-0.052, -0.024, 0.008, 0.002], [-0.052, 0.024, 0.008, 0.002], [0.0, 0.024, 0.01, 0.002], [0.0, -0.024, 0.01, 0.002]], 5, { n: 1 }), chrome);
      m.add(K.tube(Array.from({ length: 17 }, (_, i) => [0.0 + cos(i * 0.9) * 0.005, -0.022 + i * 0.0028, 0.009 + sin(i * 0.9) * 0.005, 0.0013]), 4, { n: 1 }), chrome); m.at([0.038, 0, 0.012], [0, 0, 20], () => kaese(m, 0.34)); m.add(K.box(0.03, 0.006, 0.003, 0.001), { ...blut, line: 0 }, [-0.045, 0, 0.0055]); });
      m.at([-0.248, -0.06, 0], () => { m.add(K.prism([[-0.06, -0.028], [0.056, -0.034], [0.062, 0.026], [-0.052, 0.031]], 0.004, 0.001), { tone: T.mid, gloss: 0.4 }, [0, 0, 0.002]);
      m.nieten(null, [[-0.05, -0.022, 0.004], [0.048, -0.027, 0.004], [0.053, 0.02, 0.004], [-0.044, 0.024, 0.004], [-0.05, -0.022, 0.004]], 10, 0.0042, chrome, { rund: true, eckig: true }); m.at([0, 0, 0.004], () => m.schrift('ZU HEISS', 0.0148, { tone: T.ink, under: T.mid })); });
      schluessel(m, 'pendel2', 0.16, 0.035, q => q.at([0, -0.02, 0], [0, 40, 90], () => kaese(q, 0.42))); for (const [x, l] of [[0.02, 0.06], [0.05, 0.035]]) faden(m, x, 0.11, 0.004, l, 0.5); },
    ablage: { mat: { tone: T.light, gloss: 0.6 }, rund: 0.045, leiste: { tone: T.paper, gloss: 0.8 }, mulde: { tone: T.dark },
      was: m => { m.add(K.sheet((u, v) => { const a = v * 4.4; return [-0.245 + 0.018 * (1 - cos(a)) - 0.012 * a * 0.2, -0.075 + u * 0.15, 0.004 + 0.02 * sin(a) + 0.018]; }, 3, 12, 0.0025), { tone: T.light, gloss: 0.7 }); } },
    extra: (w, m) => { const { Q, seite, L, H } = w; for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1, z = 0.6 + 0.42 * abs(noise(i, 1, 3)) * 1.5, y = 0.52 + 0.2 * abs(noise(i, 2, 7)), r = 0.016 + 0.02 * abs(noise(i, 5, 1)), [p, n] = L.snap(seite(s, z, y));
      m.at(p, richt(n), 1, () => { m.add(K.cyl(r, 0.004, 9, 0), { tone: T.ink, line: 0 }, [0, 0, 0.0006], [90, 0, 0]); m.add(K.torus(r, 0.0035, 10, 3), { tone: T.dark, line: 0.6 }, [0, 0, 0.001], [90, 0, 0]); }); }
      m.add(K.tube([[0, 0.66, 1.24, 0.036], [0.05, 0.6, 1.36, 0.03], [-0.02, 0.62, 1.47, 0.024], [-0.06, 0.78, 1.53, 0.018], [0.03, 0.93, 1.56, 0.011], [0.1, 0.98, 1.6, 0.004]], 8, { n: 5 }), { tone: T.light, gloss: 0.3 });
        m.an('haube', () => { for (const s of [1, -1]) for (const a of [-0.05, 0, 0.055]) m.add(K.tube([[s * 0.13, 0.66 + a, -1.42, 0.0032], [s * 0.26, 0.67 + a * 2, -1.47, 0.0025], [s * 0.4, 0.64 + a * 3.4, -1.44, 0.001]], 4), { tone: T.ink, line: 0.4 }); });
      for (const s of [1, -1]) { m.add(K.ball([0.075, 0.08, 0.012], 14), { tone: T.mid, gloss: 0.4 }, [s * 0.205, 0.87, -1.35], [-12, s * -14, s * -24]); m.add(K.ball([0.054, 0.058, 0.004], 12), { tone: T.dark, line: 0 }, [s * 0.207, 0.868, -1.3625], [-12, s * -14, s * -24]);
        stange(m, [s * 0.3, 0.74, 0.74], [s * 0.3, 1.24, 0.82], 0.011, iron); m.add(K.torus(0.016, 0.006, 8, 4), iron, [s * 0.3, 0.82, 0.754], [9, 0, 0]); } stange(m, [-0.32, 1.24, 0.82], [0.32, 1.24, 0.82], 0.011, iron);
        m.teil('pendel0', [-0.225, 1.235, 0.82], [-0.225, 1.0, 0.82], () => { stange(m, [-0.225, 1.235, 0.82], [-0.225, 1.15, 0.82], 0.0035, { tone: T.light }); m.at([-0.225, 1.06, 0.82], [0, 40, 0], () => hand(m, 0.95)); });
        m.teil('pendel1', [0.22, 1.235, 0.82], [0.22, 1.0, 0.82], () => { stange(m, [0.22, 1.235, 0.82], [0.22, 1.13, 0.82], 0.0035, { tone: T.light }); m.at([0.22, 1.085, 0.825], [0, 20, 0], () => skull(m, 0.055, { fine: 9, tris: 200 })); faden(m, 0.215, 1.04, 0.86, 0.08, 0.6); });
        kette(m, [-0.3, 0.62, 1.02], [0.3, 0.62, 1.02], 14, 0.022, 0.05); for (const s of [1, -1]) stachel(m, seite(s, -0.4, 0.72), [s, 0.25, -0.2], 0.1, 0.014);
      m.beule(w.rechts, seite(1, 0.16, 0.6), 0.06, T.mid); m.beule(H, Q(-0.85, 0.5), 0.05, T.mid); for (const [p, a] of [[seite(1, 0.8, 0.7), 10], [seite(-1, 0.1, 0.66), 160], [seite(-1, 1.0, 0.62), 30]]) m.kratzer(L, p, 0.13, a, 3, T.mid); m.an('haube', () => m.kratzer(H, Q(-0.8, -0.35), 0.16, 60, 4, T.mid));
      figur(w, -1.18, m => { m.add(new Form(0.014).ball([0, 0.04, -0.012], [0.03, 0.034, 0.036]).tube([[0, 0.05, -0.008, 0.026], [0, 0.088, 0.012, 0.018]]).tube([[0.018, 0.074, 0.01, 0.009], [0.022, 0.064, 0.036, 0.006]]).tube([[-0.018, 0.074, 0.01, 0.009], [-0.022, 0.064, 0.036, 0.006]]),
        { tone: T.light, gloss: 0.7, h: 0.007, tris: 300 }); m.at([0, 0.066, 0.045], [0, 90, 0], () => kaese(m, 0.32)); m.add(K.tube([[0, 0.02, -0.04, 0.006], [0.03, 0.02, -0.07, 0.0045], [0.05, 0.03, -0.05, 0.002]], 5), { tone: T.light, gloss: 0.6 });
        m.teil('kopf', [0, 0.088, 0.012], [0, 0.1, 0.05], () => m.at([0, 0.105, 0.012], () => rattenkopf(m, 0.52, { tone: T.light, gloss: 0.7 }))); }); } }),
  // Metzger Grunz: weißes Email, Hackbrett als Armatur, Haken und Würste
  metzger: auto({ lack: lack(T.paper, 0.9), leib: lack(T.paper, 0.9), fluegel: lack(T.coal), zug: 0.08, name: 'FLEISCH', sitz: { mat: { tone: T.dark }, pfeifen: 5 }, boese: 20, kuehler: { maul: { n: 7, l: 0.045, flach: true, lippe: T.light }, rahmen: { tone: T.light, gloss: 0.9 } }, brett: { tone: T.light, gloss: 0.12 },
    brettO: { maser: 9 },
    rad: (m, R) => { kranz(m, R, { mat: { tone: T.paper, gloss: 0.6 }, r: 0.012, speichen: 0, n: 30 }); for (const a of [30, 150, 270]) m.at([0, 0, 0], [0, -a, 0], () => m.add(K.tube([[0.02, 0, 0, 0.0085], [R * 0.6, -0.004, 0.012, 0.007], [R * 0.86, 0, -0.012, 0.0075], [R, 0, 0, 0.0085]], 6, { n: 3 }), chrome));
      m.at([0, 0.006, 0], [-90, 0, 0], () => schwein(m, 0.72, { tone: T.light, gloss: 0.5 })); }, knauf: m => bein(m, [0, -0.01, 0], [0, 0.055, 0], 0.012, { tris: 90 }),
    tafel: m => { m.at([-0.262, 0.024, 0], () => m.zier(0.044, 60, { text: 'KILO' })); m.at([-0.24, -0.068, 0.003], () => m.schild('FRISCH', 0.12, 0.034, { h: 0.02 }));
      for (const [x, l, b] of [[0.17, 0.1, 0.016], [0.205, 0.085, 0.012]]) m.at([x, 0.045, 0.006], () => { m.add(K.prism([[-b / 2, 0], [b / 2, 0], [b / 2, -l * 0.62], [-b / 2, -l * 0.8]], 0.003, 0.0006), chrome); m.add(K.tube([[0, 0, 0, 0.006], [0, 0.045, 0, 0.0075]], 6), { tone: T.ink });
      m.add(K.prism([[-b / 2, -l * 0.35], [b / 2, -l * 0.3], [b / 2, -l * 0.6], [-b / 2, -l * 0.78]], 0.0036, 0.0002), { ...blut, line: 0 }); }); m.add(K.klotz(0.075, 0.012, 0.01), iron, [0.187, 0.038, 0.004]); m.at([0.268, -0.004, 0], () => m.schild('GRUNZ', 0.1, 0.034, { h: 0.021 }));
      for (let i = 0; i < 3; i++) m.kratzer({ snap: p => [[p[0], p[1], 0], [0, 0, 1]] }, [-0.1 + i * 0.09, 0.07 - i * 0.03, 0], 0.09, 60 - i * 34, 3, T.light); m.fleck({ snap: p => [[p[0], p[1], 0], [0, 0, 1]] }, [0.25, -0.066, 0], 0.036, { ...blut }, 3);
      m.fleck({ snap: p => [[p[0], p[1], 0], [0, 0, 1]] }, [-0.17, 0.082, 0], 0.024, { ...blut }, 5); m.at([0.262, -0.064, 0.003], [0, 0, 28],
      () => { m.add(K.tube([[-0.03, 0, 0.007, 0.008], [0.0, 0.004, 0.009, 0.0085], [0.026, 0, 0.008, 0.007], [0.034, -0.002, 0.007, 0.002]], 6), { tone: T.white }); m.add(K.klotz(0.004, 0.0165, 0.0165), { ...blut, line: 0 }, [-0.031, 0, 0.0075]);
      m.add(K.lathe([[0.0055, 0], [0, 0.002]], 7), { tone: T.light, line: 0.5 }, [0.027, 0.0005, 0.0145], [90, 0, 0]); }); schluessel(m, 'pendel2', 0.25, 0.07, q => q.at([0, -0.022, 0], () => schwein(q, 0.32))); },
    ablage: { mat: { tone: T.light, gloss: 0.15 }, rund: 0.018, leiste: false, was: m => { for (const [x, y, a] of [[-0.09, 0.02, 40], [0.07, -0.02, 70], [0.2, 0.03, 25], [-0.2, -0.03, 80]]) m.kratzer({ snap: p => [[p[0], p[1], 0], [0, 0, 1]] }, [x, y, 0], 0.08, a, 2, T.light);
      m.fleck({ snap: p => [[p[0], p[1], 0], [0, 0, 1]] }, [-0.21, 0.045, 0], 0.036, { ...blut }, 2); m.add(K.cyl(0.012, 0.022, 10, 0), { tone: T.ink, line: 0 }, [-0.225, -0.06, -0.008], [90, 0, 0]); } },
    extra: (w, m) => { const { Q, seite, L, H } = w; for (const s of [1, -1]) { for (const z of [0.62, 0.86, 1.06]) m.stroke(L, [0.8, 0.66, 0.5].map(y => seite(s, z, y)), 0.004, { tone: T.grey, under: T.paper, even: true }); m.an('haube', () => m.kratzer(H, Q(-0.9, s * 0.4), 0.12, 30 * s, 3, T.paper)); } m.kratzer(L,
      seite(1, 0.0, 0.56), 0.16, 12, 4, T.paper); m.beule(w.links, seite(-1, 0.14, 0.57), 0.055, T.paper);
      gestell(m, 0.31, 0.74, 0.74, 1.24, chrome); m.teil('pendel0', [-0.225, 1.24, 0.82], [-0.225, 1.0, 0.82], () => m.at([-0.225, 1.235, 0.82], [0, 30, 0],
        () => { haken(m); m.at([0.0, -0.17, 0], () => { m.add(new Form(0.02).ball([0, -0.012, 0], [0.056, 0.064, 0.045]).tube([[0, 0.03, 0, 0.03], [0, 0.075, 0, 0.018]]), { tone: T.light, gloss: 0.7, h: 0.012, tris: 200 }); m.add(K.tube([[0, 0.07, 0, 0.009], [0, 0.104, 0, 0.011]], 7), knochen);
        m.add(K.cyl(0.046, 0.004, 12, 0), { ...blut, line: 0 }, [0, -0.052, 0.018], [38, 0, 0]); }); faden(m, 0.0, -0.225, 0.02, 0.08, 0.7); })); m.teil('pendel1', [0.225, 1.24, 0.82], [0.225, 1.0, 0.82], () => m.at([0.225, 1.235, 0.82], [0, -20, 0], () => { haken(m, 0.8); m.at([0, -0.06, 0], () => fleischwurst(m, 4)); }));
      m.at([-0.205, w.oben(0.9) - 0.035, 0.98], [-8, 65, 0], () => { m.add(K.cyl(0.075, 0.075, 14, 0.008), holz, [0, 0.02, 0]); m.at([-0.01, 0.045, 0], [0, 0, -12], () => beil(m, 1.05)); }); for (const [x, y] of [[-0.31, 0.6], [0.31, 0.62]]) faden(m, x, y, 0.98, 0.14, 1.2);
      figur(w, -1.18, m => { m.at([0, 0.018, 0], () => { m.add(new Form(0.012).ball([0, 0.03, -0.012], [0.034, 0.032, 0.038]), { tone: T.light, gloss: 0.8, h: 0.0085, tris: 110 });
        m.teil('kopf', [0, 0.05, 0.01], [0, 0.09, 0.03], () => m.at([0, 0.074, 0.02], () => { schwein(m, 0.62, { tone: T.light, gloss: 0.8 }); m.at([0.004, 0.018, 0], [0, 90, 18], 0.42, () => beil(m)); })); }); }); } }),
  // Doktor Krähe: schwarzer Lack, Schnabel statt Kühler, Fläschchen, Laternen
  doktor: auto({ lack: lack(T.coal, 1), leib: lack(T.coal, 1), fluegel: lack(T.dark, 0.9), form: FORM.map(r => [...r.slice(0, 4), r[4] - 0.5]), name: 'PEST 13', sitz: { mat: { tone: T.dark }, pfeifen: 7 }, boese: 8, lid: { tone: T.grey, gloss: 0.4 }, kuehler: { staebe: 9, rahmen: { tone: T.light, gloss: 1 } },
    brett: { tone: T.dark, gloss: 0.12 }, faden: T.paper,
    stoss: { mat: { tone: T.light, gloss: 1 } },
    rad: (m, R) => { kranz(m, R, { mat: { tone: T.coal, gloss: 0.5 }, r: 0.0105, speichen: [18, 90, 162, 234, 306], n: 40 }); m.at([0, 0.012, 0], [-90, 0, 0], () => { m.add(K.cyl(0.028, 0.01, 16, 0.002), chrome, [0, 0, 0], [90, 0, 0]); m.at([0, 0.004, 0.012], [38, 0, 0], () => kraehe(m, 0.6, { tone: T.coal, gloss: 0.6 })); });
      }, knauf: m => m.at([0, 0.02, 0], [0, 190, 0], () => skull(m, 0.022, { fine: 8, tris: 150 })),
    tafel: m => { m.at([-0.275, 0.034, 0], () => m.zier(0.036, 95, { text: 'PULS' })); m.at([-0.194, 0.034, 0], () => m.zier(0.028, -40, { hell: false })); m.add(K.klotz(0.17, 0.012, 0.032), holz, [-0.232, -0.092, 0.016]);
      for (let i = 0; i < 4; i++) m.at([-0.297 + i * 0.042, -0.086, 0.016], [0, 0, 0], () => flasche(m, 0.84 + 0.12 * (i % 2), [blut, { tone: T.white, gloss: 1 }, { tone: T.grey, gloss: 1 }, blut][i])); m.add(K.tube([[-0.317, -0.052, 0.037, 0.0022], [-0.147, -0.052, 0.037, 0.0022]], 4), chrome);
      for (let i = 0; i < 3; i++) schalter(m, 0.19 + i * 0.026, 0.078, i === 1); m.at([0.24, 0.03, 0], () => m.schild('DR KRÄHE', 0.14, 0.036, { h: 0.018 }));
      m.at([0.236, -0.05, 0.004], () => { m.add(K.box(0.15, 0.07, 0.006, 0.002), { tone: T.light, gloss: 0.9 }); for (const [x, a] of [[-0.055, 0], [-0.03, 6], [-0.006, -5]]) m.at([x, 0, 0.006], [0, 0, a],
      () => { m.add(K.tube([[0, -0.03, 0, 0.0022], [0, 0.008, 0, 0.003]], 5), chrome); m.add(K.prism([[-0.003, 0.008], [0.003, 0.008], [0.001, 0.03]], 0.0014, 0.0002), chrome); });
      m.at([0.04, 0.0, 0.007], [0, 0, 24], () => { m.add(K.cyl(0.0068, 0.04, 9, 0), { tone: T.white, gloss: 1 }, [0, 0, 0]); m.add(K.cyl(0.0071, 0.022, 9, 0), { ...blut, line: 0 }, [0, -0.008, 0]); m.add(K.tube([[0, 0.02, 0, 0.0016], [0, 0.04, 0, 0.0004]], 4), chrome);
      m.add(K.tube([[0, -0.02, 0, 0.002], [0, -0.034, 0, 0.002]], 4), chrome); m.add(K.klotz(0.012, 0.003, 0.006), chrome, [0, -0.034, 0]); }); });
      schluessel(m, 'pendel2', 0.16, 0.015, q => { q.add(K.lathe([[0.011, -0.012], [0.0025, -0.024], [0.0025, -0.026], [0.011, -0.038]], 8), { tone: T.white, gloss: 1 }); q.add(K.lathe([[0, -0.031], [0.009, -0.0365], [0.0105, -0.038]], 8), { ...blut, line: 0 });
      for (const y of [-0.011, -0.039]) q.add(K.cyl(0.0125, 0.003, 8, 0), chrome, [0, y, 0]); }); },
    ablage: { mat: { tone: T.light, gloss: 0.9 }, rund: 0.06, leiste: { tone: T.paper, gloss: 1 }, mulde: { tone: T.dark }, was: m => { m.fleck({ snap: p => [[p[0], p[1], 0], [0, 0, 1]] }, [0.08, -0.055, 0], 0.024, { ...blut }, 4); } },
    extra: (w, m) => { const { Q, seite, L, H } = w; const [S] = schnabel(m, [[-1.36, 0.63, 0.15], [-1.46, 0.655, 0.125], [-1.6, 0.63, 0.085], [-1.74, 0.55, 0.045], [-1.845, 0.45, 0.004]]); klecks(m, S, [[[0.02, 0.6, -1.76], 0.05], [[-0.05, 0.68, -1.55], 0.04]], 'rumpf'); faden(m, 0.004, 0.455, -1.83, 0.15, 1.2);
      faden(m, -0.02, 0.5, -1.78, 0.09);
      m.an('haube', () => { for (const s of [1, -1]) m.ranke(H, seite(s, -0.78, 0.8), 0.1, s > 0 ? 0 : 0, T.light, T.coal, s); }); for (const s of [1, -1]) { m.ranke(L, seite(s, 0.78, 0.67), 0.13, 0, T.light, T.coal, s); m.ranke(s > 0 ? w.rechts : w.links, seite(s, 0.08, 0.57), 0.1, 0, T.light, T.coal, s);
        m.add(K.tube([[s * 0.36, 0.78, 0.62, 0.01], [s * 0.4, 0.98, 0.64, 0.009], [s * 0.35, 1.12, 0.64, 0.008], [s * 0.31, 1.1, 0.64, 0.007]], 6, { n: 4 }), iron);
          m.teil(s > 0 ? 'pendel0' : 'pendel1', [s * 0.31, 1.1, 0.64], [s * 0.31, 0.95, 0.64], () => m.at([s * 0.31, 1.095, 0.64],
          () => { m.add(K.torus(0.012, 0.003, 9, 3), iron, [0, -0.01, 0], [90, 0, 0]); m.add(K.lathe([[0.004, -0.02], [0.02, -0.032], [0.042, -0.046], [0.036, -0.05]], 6), iron); m.add(K.cyl(0.024, 0.06, 8, 0), { tone: T.white, kind: KIND.glow }, [0, -0.082, 0]);
          for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; m.add(K.tube([[cos(a) * 0.034, -0.048, sin(a) * 0.034, 0.003], [cos(a) * 0.028, -0.116, sin(a) * 0.028, 0.003]], 4), iron); } m.add(K.lathe([[0, -0.134], [0.022, -0.126], [0.034, -0.114], [0.028, -0.108]], 6), iron); })); }
      m.at([0.06, w.oben(0.98) - 0.02, 0.98], [-14, 12, 0], () => { m.add(K.box(0.24, 0.1, 0.13, 0.02), { tone: T.dark, gloss: 0.5 }, [0, 0.03, 0]); m.add(K.tube([[-0.05, 0.08, 0, 0.007], [-0.03, 0.115, 0, 0.007], [0.03, 0.115, 0, 0.007], [0.05, 0.08, 0, 0.007]], 6), leder);
        m.add(K.klotz(0.245, 0.006, 0.135), chrome, [0, 0.06, 0]); for (const s of [1, -1]) { m.add(K.klotz(0.055, 0.016, 0.003), { tone: T.white, line: 0.5 }, [0.0, 0.03, s * 0.066]); m.add(K.klotz(0.016, 0.055, 0.0032), { tone: T.white, line: 0.5 }, [0.0, 0.03, s * 0.066]); } });
      figur(w, -1.12, m => { m.add(K.tube([[0, 0.012, 0, 0.014], [0, 0.03, -0.004, 0.022], [0, 0.055, 0, 0.02], [0, 0.078, 0.006, 0.012]], 8, { n: 2 }), { tone: T.light, gloss: 0.9 });
        for (const s of [1, -1]) for (let i = 0; i < 4; i++) m.add(K.tube([[s * 0.012, 0.056 - i * 0.006, -0.002, 0.007], [s * (0.05 + i * 0.004), 0.084 - i * 0.017, -0.016, 0.0065], [s * (0.088 - i * 0.012), 0.088 - i * 0.026, -0.036, 0.001]], 5, { flat: [1, 0.4], n: 2 }), { tone: T.light, gloss: 0.9 });
        m.teil('kopf', [0, 0.078, 0.006], [0, 0.1, 0.03], () => m.at([0, 0.094, 0.012], () => kraehe(m, 0.56, { tone: T.light, gloss: 0.9 }))); }); } }),
  // Klapper-Karl: Knochenwagen mit Rippen über der Haube und Grabstein als Ablage
  karl: auto({ lack: lack(T.dark, 0.5), leib: lack(T.dark, 0.5), fluegel: { tone: T.paper, gloss: 0.5 }, zug: 0.12, name: 'RIP 1890', sitz: { mat: { tone: T.grey }, pfeifen: 6, knopf: { tone: T.paper } }, polster: { tone: T.grey, gloss: 0.3 }, boese: 4, lid: { tone: T.paper, gloss: 0.4 },
    kuehler: { maul: { n: 10, l: 0.04, flach: true, lippe: T.paper, zunge: false, g: 0.05 }, rahmen: { tone: T.paper, gloss: 0.4 } }, werk: { gurte: [] }, brett: { tone: T.dark, gloss: 0.12 }, stoss: { mat: knochen },
    rad: (m, R) => { knochenkranz(m, R, 9); for (const a of [90, 210, 330]) bein(m, [cos(a / 57.3) * 0.026, 0, sin(a / 57.3) * 0.026], [cos(a / 57.3) * (R - 0.012), 0, sin(a / 57.3) * (R - 0.012)], 0.0085, { tris: 70 }); m.at([0, 0.014, 0], [-90, 0, 0], () => skull(m, 0.036, { fine: 11, tris: 420 })); },
      knauf: m => { for (let i = 0; i < 4; i++) m.add(K.lathe([[0, -0.01], [0.012, -0.007], [0.015, 0], [0.012, 0.007], [0, 0.01]], 8), knochen, [0, i * 0.02 - 0.03, 0]); m.at([0, 0.06, 0], [0, 190, 0], () => skull(m, 0.02, { fine: 8, tris: 130 })); },
    tafel: m => { m.at([-0.262, 0.028, 0], () => m.zier(0.042, 118, { text: 'TOT' })); m.at([-0.178, 0.056, 0], () => m.zier(0.026, 10, { hell: false }));
      m.at([-0.236, -0.066, 0.006], () => { for (let i = 0; i < 5; i++) { const x = -0.066 + i * 0.033, l = [0.02, 0.034, 0.038, 0.033, 0.022][i];
      m.add(K.tube([[x * 0.6, -0.03, 0.004, 0.0065], [x * 0.85, -0.008, 0.007, 0.005], [x, l * 0.3, 0.008, 0.0055], [x * 1.05, l * 0.7, 0.007, 0.0042], [x * 1.08, l, 0.004, 0.003]], 5, { n: 1 }), knochen); } m.add(K.tube([[-0.03, -0.034, 0.003, 0.008], [0.03, -0.034, 0.003, 0.008]], 6), knochen); });
      for (let i = 0; i < 3; i++) schalter(m, 0.165 + i * 0.028, 0.078, i !== 0); m.at([0.24, 0.026, 0], () => m.schild('KARL', 0.12, 0.036, { h: 0.022, tone: T.paper }));
      m.at([0.238, -0.05, 0.004], () => { m.add(K.lathe([[0.02, -0.036], [0.022, -0.03], [0.004, 0], [0.022, 0.03], [0.02, 0.036]], 10), { tone: T.white, gloss: 1 }, [-0.045, 0, 0.022]); m.add(K.lathe([[0, -0.03], [0.016, -0.028], [0.003, -0.016]], 8), { tone: T.ink, line: 0 }, [-0.045, 0.002, 0.03]);
      for (const y of [-0.038, 0.038]) m.add(K.cyl(0.026, 0.006, 10, 0), iron, [-0.045, y, 0.022]); for (const s of [1, -1]) m.add(K.tube([[-0.045 + s * 0.021, -0.038, 0.022, 0.003], [-0.045 + s * 0.021, 0.038, 0.022, 0.003]], 4), chrome);
      m.at([0.036, -0.004, 0], [0, 0, -10], () => { m.add(K.box(0.066, 0.05, 0.003, 0.001), { tone: T.paper }); m.at([0, 0.01, 0.0016], () => m.schrift('BALD', 0.013, { under: T.paper })); m.at([0, -0.01, 0.0016], () => m.schrift('ZURÜCK', 0.01, { under: T.paper })); }); });
      schluessel(m, 'pendel2', 0.158, 0.02, q => q.at([0, -0.02, 0], () => skull(q, 0.017, { fine: 7, tris: 110 }))); },
    ablage: { mat: { tone: T.light, gloss: 0.1 }, rund: 0.05, leiste: false, nieten: false, was: m => { m.fleck({ snap: p => [[p[0], p[1], 0], [0, 0, 1]] }, [0.2, 0.05, 0], 0.03, { ...blut }, 7); m.stroke(null, [[-0.25, 0.02, 0], [-0.22, 0.05, 0], [-0.226, 0.085, 0]], 0.004, { n: [0, 0, 1], under: T.light }); },
      arm: m => { for (const z of [-0.48, -0.37]) bein(m, [-0.56, 0.9, z], [-0.38, 0.8, z], 0.013, { tris: 90 }); } },
    extra: (w, m) => { const { Q, seite, L, H } = w; m.an('haube', () => { for (let i = 0; i < 6; i++) { const z = -1.24 + i * 0.115;
      for (const s of [1, -1]) m.add(K.tube([0.03, 0.2, 0.42, 0.62, 0.76].map((a, k) => { const p = Q(z, s * a), n = V.norm([p[0], (p[1] - 0.6) * 1.2, 0]); return [...V.add(p, V.mul(n, 0.008)), [0.014, 0.013, 0.0125, 0.012, 0.007][k]]; }), 6, { n: 2 }), knochen); } for (let i = 0; i < 9; i++) { const z = -1.28 + i * 0.082,
      y = w.oben(z); m.add(K.lathe([[0, -0.03], [0.022, -0.028], [0.017, 0], [0.022, 0.028], [0, 0.03]], 7), knochen, [0, y + 0.012, z], [90, 0, 0]); m.add(K.prism([[-0.02, 0], [0.018, 0], [0.026, 0.026], [0.012, 0.022]], 0.008, 0.002), knochen, [0, y + 0.026, z], [0, -90, 0]); } });
      for (let i = 0; i < 4; i++) { const z = 0.66 + i * 0.14; for (const s of [1, -1]) m.add(K.tube([0.04, 0.25, 0.5, 0.72].map((a, k) => { const p = Q(z, s * a), n = V.norm([p[0], (p[1] - 0.6) * 1.2, 0]); return [...V.add(p, V.mul(n, 0.008)), [0.013, 0.013, 0.012, 0.006][k]]; }), 6, { n: 2 }), knochen); } for (let i = 0;
        i < 8; i++) { const z = 0.6 + i * 0.086, y = w.oben(z); m.add(K.lathe([[0, -0.03], [0.021, -0.028], [0.016, 0], [0.021, 0.028], [0, 0.03]], 7), knochen, [0, y + 0.012, z], [90 + 10, 0, 0]); }
      for (const s of [1, -1]) { bein(m, [s * 0.32, 0.74, 0.7], [s * 0.35, 1.12, 0.82], 0.02, { tris: 130 }); m.teil(s > 0 ? 'pendel0' : 'pendel1', [s * 0.35, 1.12, 0.82], [s * 0.35, 0.95, 0.84],
        () => m.at([s * 0.35, 1.12, 0.85], () => { m.add(K.tube([[0, 0.01, -0.02, 0.003], [0, -0.05, 0, 0.003]], 4), iron);
        if (s > 0) { m.at([0, -0.11, 0], [0, 30, 0], () => skull(m, 0.05, { fine: 10, tris: 260 })); } else { m.add(K.lathe([[0.004, -0.045], [0.02, -0.055], [0.028, -0.09], [0.04, -0.118], [0.036, -0.12], [0, -0.1]], 12), iron); m.add(K.ball(0.011, 7), chrome, [0, -0.122, 0]); } })); } m.beule(w.rechts, seite(1, 0.16, 0.58), 0.06,
        T.dark); m.kratzer(w.links, seite(-1, 0.05, 0.58), 0.16, 20, 4, T.dark);
      figur(w, -1.21, m => { m.at([0, 0.016, 0], () => { m.add(K.tube([[0, 0.0, 0, 0.007], [0, 0.036, 0.004, 0.0055], [0, 0.06, 0, 0.0065]], 6), knochen); for (let i = 0; i < 3; i++) m.add(K.torus(0.014 - i * 0.001, 0.0032, 9, 3), knochen, [0, 0.026 + i * 0.011, 0.007], [12, 0, 0]);
        for (const s of [1, -1]) m.add(K.tube([[0, 0.056, 0, 0.005], [s * 0.022, 0.054, 0, 0.0045], [s * 0.034, 0.034, 0.012, 0.004], [s * 0.026, 0.028, 0.034, 0.003]], 5, { n: 1 }), knochen);
        m.teil('kopf', [0, 0.062, 0], [0, 0.1, 0.02], () => { m.at([0, 0.085, 0.004], () => skull(m, 0.023, { fine: 9, tris: 200 })); m.add(K.lathe([[0.034, 0.104], [0.034, 0.108], [0.019, 0.109], [0.018, 0.135], [0, 0.136]], 12), { tone: T.ink, gloss: 0.5 }); }); }); }, { sockel: true }); } }),
  // Fetzenbär: zusammengenähtes Fell, Knöpfe, Füllung quillt heraus
  baer: auto({ lack: { tone: T.mid, gloss: 0.1 }, leib: { tone: T.mid, gloss: 0.1 }, fluegel: { tone: T.dark, gloss: 0.15 }, form: FORM.map(r => [...r.slice(0, 4), r[4] - 0.7]), zug: 0.1, name: 'BRUMM 3', sitz: { mat: { tone: T.light }, pfeifen: 4, knopf: { tone: T.ink, gloss: 0.6 } }, polster: { tone: T.light, gloss: 0.1 },
    faden: T.ink, boese: -6, lid: { tone: T.dark, gloss: 0.1 }, werk: { kiemen: 0, gurte: [-0.7, -1.02] }, kuehler: { maul: { n: 9, l: 0.05, lippe: T.light, g: 0.02 }, rahmen: { tone: T.light, gloss: 0.1 }, nieten: 16 }, brett: { tone: T.mid, gloss: 0.1 }, zierlinie: false,
    rad: (m, R) => { kranz(m, R, { mat: { tone: T.dark, gloss: 0.1 }, r: 0.0145, speichen: 0, n: 26 }); for (const a of [40, 140, 270]) m.add(K.tube([[cos(a / 57.3) * 0.02, 0, sin(a / 57.3) * 0.02, 0.013], [cos(a / 57.3) * R * 0.6, -0.004, sin(a / 57.3) * R * 0.6, 0.009], [cos(a / 57.3) * R, 0, sin(a / 57.3) * R, 0.012]], 6),
      { tone: T.mid, gloss: 0.1 }); m.at([0, 0.012, 0], [-90, 0, 0], () => { m.add(K.ball([0.036, 0.034, 0.024], 12), { tone: T.light, gloss: 0.1 }); for (const s of [1, -1]) m.add(K.ball([0.014, 0.014, 0.007], 8), { tone: T.dark }, [s * 0.028, 0.03, -0.004]);
      m.at([-0.013, 0.008, 0.019], () => knopf(m, 0.0095, { tone: T.ink, gloss: 0.6 })); m.at([0.014, 0.008, 0.0225], () => { for (const s of [1, -1]) m.stroke(null, [[-0.007, -s * 0.007, 0], [0.007, s * 0.007, 0]], 0.0028, { n: [0, 0, 1], under: T.light, even: true, seg: 1 }); });
      m.add(K.ball([0.008, 0.0055, 0.005], 6), { tone: T.ink, gloss: 0.8 }, [0, -0.005, 0.024]); m.stroke(null, [[-0.013, -0.018, 0.0215], [0, -0.0135, 0.0235], [0.013, -0.019, 0.0215]], 0.003, { n: [0, 0, 1], under: T.light }); }); },
      knauf: m => m.at([0, 0.02, 0], [0, 0, 0], () => { m.add(K.ball(0.024, 10), { tone: T.light, gloss: 0.1 }); m.at([0, 0.024, 0], [-90, 0, 0], () => knopf(m, 0.013, { tone: T.ink, gloss: 0.6 })); }),
    tafel: m => { const E2 = { snap: p => [[p[0], p[1], 0], [0, 0, 1]] }; m.at([-0.262, 0.03, 0], () => { knopf(m, 0.043); m.add(K.tube([[0, 0, 0.012, 0.004], [0.02, 0.026, 0.014, 0.002]], 5), { tone: T.ink }); }); m.at([-0.178, 0.05, 0], () => knopf(m, 0.024, { tone: T.ink, gloss: 0.7 }));
      m.add(K.prism([[-0.07, -0.03], [0.066, -0.034], [0.06, 0.032], [-0.064, 0.028]], 0.004, 0.001), { tone: T.light, gloss: 0.1 }, [-0.246, -0.062, 0.002]);
      m.naht(null, [[-0.316, -0.092, 0.004], [-0.18, -0.096, 0.004], [-0.186, -0.03, 0.004], [-0.31, -0.034, 0.004], [-0.316, -0.092, 0.004]], 22, 0.013, 0.003, { n: [0, 0, 1], quer: true, tone: T.ink, under: T.light }); m.at([-0.246, -0.062, 0.004], () => m.schrift('LIEB SEIN', 0.0138, { under: T.light }));
      m.at([0.238, 0.034, 0], () => m.schild('FETZEN', 0.13, 0.034, { h: 0.02 })); m.stroke(null, [[0.16, -0.03, 0], [0.2, -0.05, 0], [0.24, -0.046, 0], [0.31, -0.07, 0]], 0.02, { n: [0, 0, 1], tone: T.ink, under: T.mid });
      for (const [x, y, r] of [[0.19, -0.05, 0.013], [0.21, -0.056, 0.016], [0.235, -0.05, 0.014], [0.226, -0.068, 0.012], [0.255, -0.058, 0.013]]) m.add(K.ball([r, r, r * 0.8], 7), { tone: T.white }, [x, y, 0.004]); m.naht(E2, [[0.26, -0.05, 0], [0.316, -0.072, 0]], 5, 0.024, 0.003, { quer: true, tone: T.light, under: T.mid });
      for (let i = 0; i < 3; i++) m.at([0.165 + i * 0.03, 0.082, 0], () => knopf(m, 0.0095, { tone: [T.light, T.ink, T.paper][i], gloss: 0.5 }));
      schluessel(m, 'pendel2', 0.158, 0.03, q => q.at([0, -0.016, 0], () => { q.add(K.ball([0.012, 0.013, 0.009], 8), { tone: T.light, gloss: 0.1 }); q.add(K.tube([[0, -0.01, 0, 0.007], [0.001, -0.026, 0, 0.0085], [0.007, -0.036, 0.003, 0.006]], 6), { tone: T.light, gloss: 0.1 });
      q.add(K.ball([0.0065, 0.004, 0.0065], 7), { ...blut, line: 0 }, [0, 0.01, 0]); })); },
    ablage: { mat: { tone: T.light, gloss: 0.1 }, rund: 0.04, leiste: { tone: T.dark, gloss: 0.1 }, nieten: false,
      was: m => { m.naht(null, [[-0.23, -0.068, 0], [0.23, -0.068, 0]], 24, 0.012, 0.003, { n: [0, 0, 1], quer: true, tone: T.ink, under: T.light }); m.naht(null, [[-0.23, 0.07, 0], [0.23, 0.07, 0]], 24, 0.012, 0.003, { n: [0, 0, 1], quer: true, tone: T.ink, under: T.light }); } },
    extra: (w, m) => { const { Q, seite, L, H } = w; const flick = (X, P, ton, kn) => flicken(m, X, P, ton, { kn });
      flick(H, [Q(-1.2, -0.5), Q(-1.18, -0.2), Q(-0.98, -0.16), Q(-0.96, -0.5)], T.light, 'haube'); flick(H, [Q(-0.92, 0.2), Q(-0.94, 0.56), Q(-0.74, 0.52), Q(-0.72, 0.24)], T.dark, 'haube'); flick(w.heck, [Q(0.66, -0.45), Q(0.68, -0.1), Q(0.92, -0.12), Q(0.94, -0.5)], T.light);
        flick(w.heck, [Q(0.82, 0.28), Q(0.8, 0.66), Q(1.02, 0.6), Q(1.0, 0.24)], T.dark); flick(w.rechts, [seite(1, -0.02, 0.68), seite(1, 0.2, 0.7), seite(1, 0.22, 0.5), seite(1, 0.0, 0.48)], T.light);
      m.naht(w.links, [seite(-1, -0.02, 0.7), seite(-1, 0.1, 0.6), seite(-1, 0.22, 0.47)], 9, 0.036, 0.0055, { quer: true, tone: T.light, under: T.mid }); m.stroke(w.links, [seite(-1, -0.03, 0.71), seite(-1, 0.1, 0.6), seite(-1, 0.23, 0.46)], 0.011, { tone: T.ink, under: T.mid });
        for (const [z, y, r] of [[0.98, 0.62, 0.03], [1.02, 0.6, 0.036], [1.05, 0.63, 0.028], [1.0, 0.585, 0.026]]) m.add(K.ball(r, 8), { tone: T.white }, V.add(seite(1, z, y), [0.004, 0, 0]));
      m.an('haube', () => { for (const s of [1, -1]) { m.add(K.ball([0.07, 0.07, 0.03], 12), { tone: T.mid, gloss: 0.1 }, [s * 0.21, 0.835, -1.31], [-12, s * -10, 0]); m.add(K.ball([0.043, 0.043, 0.012], 10), { tone: T.light, line: 0 }, [s * 0.212, 0.832, -1.338], [-12, s * -10, 0]); } });
      m.add(K.ball([0.072, 0.07, 0.066], 10), { tone: T.light, gloss: 0.1 }, [0, 0.62, 1.29]); for (const s of [1, -1]) {
        m.teil(s > 0 ? 'pendel0' : 'pendel1', [s * 0.3, 0.85, 0.84], [s * 0.3, 0.68, 0.94], () => { m.at([s * 0.3, 0.85, 0.84], [s > 0 ? 6 : -4, 0, s * 14],
        () => { m.add(K.tube([[0, 0.02, 0, 0.022], [0, -0.06, 0.03, 0.036], [0, -0.14, 0.05, 0.04], [0, -0.18, 0.07, 0.03]], 8, { n: 3 }), { tone: s > 0 ? T.light : T.mid, gloss: 0.1 }); for (const x of [-0.016, 0, 0.016]) m.add(K.tube([[x, -0.17, 0.092, 0.004], [x, -0.192, 0.106, 0.001]], 4), { tone: T.ink });
        m.naht(null, [[0, 0.0, 0.034], [0, -0.05, 0.066]], 4, 0.02, 0.004, { n: [0, 0.3, 1], quer: true, tone: T.ink, under: T.light }); }); }); }
      figur(w, -1.19, m => { const F = { tone: T.light, gloss: 0.1 }; m.at([0, 0.014, 0], () => { m.add(K.ball([0.028, 0.03, 0.025], 10), F, [0, 0.026, 0]);
        for (const s of [1, -1]) { m.add(K.tube([[s * 0.018, 0.01, 0.01, 0.011], [s * 0.028, 0.006, 0.038, 0.012]], 6), F); m.add(K.tube([[s * 0.022, 0.042, 0, 0.0095], [s * 0.04, 0.03, 0.014, 0.0085]], 6), F); } m.stroke(null, [[0, 0.045, 0.0235], [0, 0.028, 0.0265], [0, 0.01, 0.0235]], 0.004, { n: [0, 0, 1], under: T.light });
        m.teil('kopf', [0, 0.056, 0], [0, 0.09, 0.02], () => m.at([0, 0.075, 0.004], [0, 0, -10], () => { m.add(K.ball([0.027, 0.025, 0.024], 10), F); m.add(K.ball([0.0125, 0.01, 0.01], 8), { tone: T.white }, [0, -0.007, 0.021]); m.add(K.ball(0.0042, 6), { tone: T.ink }, [0, -0.003, 0.031]);
        for (const s of [1, -1]) m.add(K.ball([0.0115, 0.0115, 0.006], 8), F, [s * 0.021, 0.022, 0]); m.at([-0.01, 0.006, 0.0215], () => knopf(m, 0.0065, { tone: T.ink }));
        m.at([0.0105, 0.006, 0.0225], () => { for (const s of [1, -1]) m.stroke(null, [[-0.005, -s * 0.005, 0], [0.005, s * 0.005, 0]], 0.0022, { n: [0, 0, 1], under: T.light, even: true, seg: 1 }); }); })); }); }); } }),
  // Pippo Pestbeule: Streifen, Bälle, Aufziehschlüssel, Schachtelteufel im Armaturenbrett
  clown: auto({ lack: lack(T.white, 0.9), leib: lack(T.white, 0.9), fluegel: lack(T.ink, 0.9), zug: 0.06, name: 'HA HA HA', sitz: { mat: { tone: T.dark }, pfeifen: 8, knopf: { tone: T.white } }, boese: -16, kuehler: { maul: { n: 9, l: 0.042, flach: true, lippe: T.dark, g: 0.075 }, rahmen: { tone: T.ink, gloss: 0.9 } },
    brett: { tone: T.paper, gloss: 0.12 }, werk: { kiemen: 5 },
    rad: (m, R) => { const n = 12; for (let i = 0; i < n; i++) { const P = [0, 0.33, 0.66, 1].map(t => { const a = (i + t) / n * TAU; return [cos(a) * R, 0, sin(a) * R, 0.012]; }); m.add(K.tube(P, 6, { n: 1 }), { tone: i % 2 ? T.white : T.ink, gloss: 0.7 }); } for (const a of [30, 150, 270]) { const c = cos(a / 57.3),
      s = sin(a / 57.3); m.add(K.tube([[c * 0.02, 0, s * 0.02, 0.008], [c * R, 0, s * R, 0.008]], 6), chrome); m.add(K.ball(0.0155, 9), { tone: T.white, gloss: 1 }, [c * R * 0.55, 0, s * R * 0.55]); } m.at([0, 0.012, 0], [-90, 0, 0],
      () => { m.add(K.ball([0.034, 0.037, 0.02], 12), { tone: T.white, gloss: 0.6 }); for (const s of [1, -1]) { m.add(K.ball([0.017, 0.019, 0.015], 8), { tone: T.dark, gloss: 0.1 }, [s * 0.034, 0.014, -0.004]);
      m.stroke(null, [[s * 0.013, 0.021, 0.0175], [s * 0.013, 0.011, 0.02], [s * 0.013, -0.001, 0.0195]], 0.0065, { n: [0, 0, 1], under: T.white }); } m.add(K.ball(0.0092, 9), { ...blut }, [0, 0.0, 0.0225]);
      m.stroke(null, [[-0.021, -0.006, 0.0165], [-0.01, -0.0185, 0.0185], [0.01, -0.0185, 0.0185], [0.021, -0.006, 0.0165]], 0.0058, { n: [0, 0, 1], under: T.white }); }); }, knauf: m => { m.add(K.ball(0.026, 11), { tone: T.white, gloss: 1 }, [0, 0.02, 0]); m.add(K.torus(0.0255, 0.004, 14, 4), { tone: T.ink }, [0, 0.02, 0]); },
    tafel: m => { m.at([-0.258, 0.026, 0], () => m.zier(0.044, -100, { text: 'SPASS' })); m.at([-0.172, 0.056, 0], () => m.zier(0.024, 60, { hell: false }));
      for (let i = 0; i < 5; i++) m.at([-0.3 + i * 0.034, -0.068, 0], () => { m.add(K.cyl(0.014, 0.004, 12, 0), chrome, [0, 0, 0.002], [90, 0, 0]); m.add(K.ball([0.0115, 0.0115, 0.009], 8), { tone: [T.ink, T.white, T.grey, T.white, T.ink][i], gloss: 1 }, [0, 0, 0.004]); });
      m.at([0.24, 0.044, 0], () => m.schild('PIPPO', 0.12, 0.036, { h: 0.022 })); m.at([0.236, -0.05, 0], () => { m.add(K.box(0.1, 0.082, 0.02, 0.003), { tone: T.ink, gloss: 0.8 }, [0, 0, 0.004]); m.add(K.klotz(0.084, 0.066, 0.004), { tone: T.dark, line: 0 }, [0, 0, 0.0135]);
      for (const [x, y] of [[-0.042, -0.033], [0.042, -0.033], [0.042, 0.033], [-0.042, 0.033]]) m.add(K.ball(0.0038, 5), chrome, [x, y, 0.0145]);
      m.teil('pendel2', [0, -0.018, 0.014], [0, 0.02, 0.05], () => { m.add(K.tube(Array.from({ length: 22 }, (_, i) => [cos(i * 0.95) * 0.012, -0.018 + i * 0.001 + sin(i * 0.95) * 0.0085, 0.014 + i * 0.0014, 0.0016]), 4, { n: 1 }), chrome);
      m.at([0, 0.008, 0.052], [-24, 0, 0], () => { m.add(K.ball([0.02, 0.022, 0.018], 10), { tone: T.white, gloss: 0.7 }); m.add(K.ball(0.0062, 7), blut, [0, -0.001, 0.0185]);
      for (const s of [1, -1]) { m.add(K.ball([0.0035, 0.0055, 0.002], 6), { tone: T.ink, line: 0 }, [s * 0.0075, 0.0075, 0.0162]); m.add(K.lathe([[0.012, 0], [0.006, 0.02], [0, 0.038]], 7), { tone: T.ink }, [s * 0.012, 0.014, -0.002], [-10, 0, s * -52]); m.add(K.ball(0.0045, 6), chrome, [s * 0.0425, 0.0375, -0.008]); } m.stroke(null,
      [[-0.012, -0.005, 0.0155], [0, -0.0135, 0.0165], [0.012, -0.005, 0.0155]], 0.0036, { n: [0, 0, 1], under: T.white }); }); }); }); for (let i = 0; i < 3; i++) m.stroke(null, [[0.155 + i * 0.01, 0.1, 0], [0.13 + i * 0.012, 0.03, 0]], 0.004, { n: [0, 0, 1], under: T.paper });
      m.fleck({ snap: p => [[p[0], p[1], 0], [0, 0, 1]] }, [-0.13, 0.01, 0], 0.03, { ...blut }, 8); },
    ablage: { mat: { tone: T.white, gloss: 0.4 }, rund: 0.05, leiste: { tone: T.ink, gloss: 0.8 }, nieten: false, was: m => { for (let i = 0; i < 16; i++) m.add(K.prism([[-0.0145, 0], [0.0145, 0], [0, -0.03]], 0.004, 0.0004), { tone: i % 2 ? T.ink : T.paper, line: 0.5 }, [-0.2175 + i * 0.029, -0.084, -0.003], [70, 0, 0]); } },
    extra: (w, m) => { const { Q, seite, L, H } = w, streif = (X, z, b, kn) => { const g = () => m.stroke(X, Array.from({ length: 15 }, (_, i) => Q(z, (i / 7 - 1) * 0.98)), b, { tone: T.ink, under: T.white, even: true, lift: 0.0015 }); kn ? m.an(kn, g) : g(); };
      for (const z of [-1.22, -1.06, -0.9, -0.74]) streif(H, z, 0.055, 'haube'); for (const z of [0.7, 0.84, 0.98, 1.12]) streif(w.heck, z, 0.05);
      for (const s of [1, -1]) { const X = s > 0 ? w.rechts : w.links; for (const [z, y] of [[-0.05, 0.62], [0.1, 0.54], [0.24, 0.63]]) { const [p, n] = X.snap(seite(s, z, y)); m.at(p, richt(n), 1, () => { m.add(K.lathe([[0.038, 0], [0, 0.0012]], 14), { tone: T.ink, line: 0 }, [0, 0, 0.0012], [90, 0, 0]); }); } }
      m.teil('schluessel', [0, 0.665, 1.24], [0, 0.665, 1.5], () => { m.add(K.cyl(0.02, 0.16, 10, 0.004), chrome, [0, 0.665, 1.32], [90, 0, 0]);
        for (const s of [1, -1]) m.add(K.tube(Array.from({ length: 13 }, (_, i) => { const a = i / 12 * TAU; return [s * (0.075 - cos(a) * 0.07), 0.665 + sin(a) * 0.058, 1.4, 0.0145]; }), 6, { n: 1 }), chrome); }); m.add(K.torus(0.034, 0.009, 12, 5), iron, [0, 0.665, 1.262], [90, 0, 0]);
      for (const [s, x, y, k] of [[1, 0.36, 1.3, 1], [-1, -0.38, 1.18, 0.86]]) m.teil(s > 0 ? 'pendel0' : 'pendel1', [s * 0.3, 0.76, 0.74], [x, y, 0.8],
        () => { m.add(K.tube([[s * 0.3, 0.74, 0.74, 0.0028], [misch(s * 0.3, x, 0.3), misch(0.76, y, 0.45), 0.8, 0.0028], [x, y - 0.1 * k, 0.8, 0.0028]], 4, { n: 3 }), { tone: T.light });
        m.at([x, y, 0.8], () => { m.add(K.ball([0.088 * k, 0.102 * k, 0.088 * k], 14), { tone: s > 0 ? T.white : T.ink, gloss: 1 }); m.add(K.lathe([[0.014, -0.012], [0.004, 0]], 7), { tone: T.ink }, [0, -0.1 * k, 0]);
        if (s > 0) { for (const q of [1, -1]) m.add(K.lathe([[0.012, 0], [0, 0.002]], 9), { tone: T.ink, line: 0 }, [q * 0.03, 0.022, -0.0825], [-94, 0, q * 18]); m.stroke(null, [[-0.045, -0.012, -0.076], [-0.02, -0.038, -0.082], [0.02, -0.038, -0.082], [0.045, -0.012, -0.076]], 0.012, { n: [0, 0, -1], under: T.white }); } }); });
      figur(w, -1.2, m => { m.at([0, 0.014, 0], () => { m.add(K.lathe([[0.034, 0], [0.03, 0.02], [0.016, 0.05], [0, 0.056]], 10), { tone: T.ink, gloss: 0.8 }); m.add(K.torus(0.022, 0.008, 12, 5), { tone: T.white }, [0, 0.05, 0]);
        for (const y of [0.018, 0.034]) m.add(K.ball(0.0062, 6), { tone: T.white }, [0, y, 0.03 - y * 0.25]); m.teil('kopf', [0, 0.052, 0], [0, 0.09, 0.02],
        () => m.at([0, 0.078, 0], [0, 0, 8], () => { m.add(K.ball([0.023, 0.026, 0.022], 10), { tone: T.white, gloss: 0.8 }); m.add(K.ball(0.0082, 7), blut, [0, -0.002, 0.023]);
        for (const s of [1, -1]) { m.add(K.ball([0.0125, 0.013, 0.011], 7), { tone: T.dark, gloss: 0.1 }, [s * 0.023, 0.008, -0.004]); m.stroke(null, [[s * 0.0095, 0.0165, 0.0185], [s * 0.0095, 0.003, 0.0205]], 0.0042, { n: [0, 0, 1], under: T.white }); } m.stroke(null,
        [[-0.014, -0.008, 0.0175], [0, -0.0165, 0.0178], [0.014, -0.008, 0.0175]], 0.0042, { n: [0, 0, 1], under: T.white }); m.add(K.lathe([[0.015, 0], [0.007, 0.026], [0, 0.046]], 8), { tone: T.ink, gloss: 0.8 }, [0, 0.022, 0], [0, 0, -8]); m.add(K.ball(0.0058, 6), { tone: T.white }, [0.0066, 0.068, 0]); })); }); }); } }),
  // Graf Reißer: Sarg auf Rädern, Fledermausflügel, Samt und Kerzen
  graf: auto({ lack: lack(T.ink, 1), leib: lack(T.ink, 1), fluegel: lack(T.coal, 1), form: FORM.map((r, i) => [...r.slice(0, 4), i > 4 ? 6 : r[4]]), zug: 0.2, name: 'GRAF 1431', sitz: { mat: { tone: T.mid, gloss: 0.1 }, pfeifen: 6, knopf: { tone: T.paper } }, polster: { tone: T.mid, gloss: 0.1 }, faden: T.paper, boese: 24,
    lid: { tone: T.coal, gloss: 0.8 }, kuehler: { maul: { n: 9, l: 0.035, fang: 0.1, lippe: T.dark, g: 0.035 }, rahmen: { tone: T.light, gloss: 1 } }, brett: { tone: T.coal, gloss: 0.12 },
    rad: (m, R) => { kranz(m, R, { mat: { tone: T.coal, gloss: 0.4 }, r: 0.0105, speichen: 0, n: 34 }); for (const a of [90, 210, 330]) { const c = cos(a / 57.3), s = sin(a / 57.3), P = (r, q) => [c * r - s * q, 0, s * r + c * q];
      for (const q of [1, -1]) m.add(K.tube([[...P(0.018, 0), 0.006], [...P(R * 0.45, q * 0.026), 0.0055], [...P(R * 0.75, q * 0.012), 0.005], [...P(R, q * 0.03), 0.0045]], 5, { n: 3 }), chrome); m.add(K.ball(0.0075, 6), chrome, P(R * 0.75, 0)); } m.at([0, 0.012, 0], [-90, 0, 0],
      () => { m.add(new Form(0.01).ball([0, 0.002, 0], [0.031, 0.033, 0.026]).ball([0, -0.012, 0.018], [0.015, 0.012, 0.018]), { tone: T.grey, gloss: 0.3, h: 0.007, tris: 200 });
      for (const s of [1, -1]) { m.add(K.lathe([[0.012, 0], [0.007, 0.02], [0, 0.036]], 6), { tone: T.grey, gloss: 0.3 }, [s * 0.02, 0.024, -0.002], [0, 0, s * -20]); m.add(K.ball([0.0062, 0.0045, 0.004], 6), { tone: T.white, kind: KIND.glow, line: 0.5 }, [s * 0.0125, 0.007, 0.0235], [0, 0, s * 20]);
      m.add(K.lathe([[0.003, 0], [0.002, -0.008], [0, -0.014]], 5), { tone: T.white, line: 0.5 }, [s * 0.007, -0.02, 0.029]); } m.add(K.ball(0.006, 6), { tone: T.ink, gloss: 1 }, [0, -0.007, 0.036]); }); },
      knauf: m => { m.add(K.lathe([[0, -0.012], [0.012, -0.008], [0.02, 0.008], [0.013, 0.024], [0, 0.032]], 8), { ...blut, gloss: 1 }); m.add(K.lathe([[0.011, -0.016], [0.021, -0.002], [0.019, 0.001]], 8), chrome); },
    tafel: m => { const E2 = { snap: p => [[p[0], p[1], 0], [0, 0, 1]] }; m.at([-0.26, 0.03, 0], () => m.zier(0.041, -118, { text: 'DURST' })); m.at([-0.178, 0.054, 0], () => m.zier(0.025, 150, { hell: false })); m.ranke(E2, [-0.245, -0.06, 0], 0.06, 0, T.paper, T.coal, 1);
      m.at([0.24, 0.05, 0], () => m.schild('GRAF', 0.11, 0.034, { h: 0.021, tone: T.paper })); m.at([0.245, -0.042, 0.002],
      () => { m.add(K.prism([[-0.03, -0.055], [0.03, -0.055], [0.044, 0.028], [0.024, 0.052], [-0.024, 0.052], [-0.044, 0.028]], 0.01, 0.002), { tone: T.dark, gloss: 0.8 });
      m.stroke(null, [[-0.023, -0.047, 0.005], [0.023, -0.047, 0.005], [0.035, 0.025, 0.005], [0.019, 0.044, 0.005], [-0.019, 0.044, 0.005], [-0.035, 0.025, 0.005], [-0.023, -0.047, 0.005]], 0.003, { n: [0, 0, 1], tone: T.paper, under: T.dark, even: true, seg: 1 }); m.add(K.klotz(0.006, 0.056, 0.004), chrome, [0, -0.004, 0.007]);
      m.add(K.klotz(0.032, 0.006, 0.0042), chrome, [0, 0.01, 0.007]); }); for (let i = 0; i < 2; i++) schalter(m, 0.158 + i * 0.022, 0.082, i === 1);
      m.at([0.172, -0.05, 0], () => { m.add(K.lathe([[0.012, 0], [0.004, 0.004], [0.003, 0.022], [0.013, 0.034], [0.016, 0.05], [0.0145, 0.05]], 10), { tone: T.white, gloss: 1 }, [0, -0.03, 0.02]); m.add(K.lathe([[0.0135, 0.036], [0.0145, 0.046], [0, 0.0465]], 10), { ...blut, line: 0 }, [0, -0.03, 0.02]); });
      faden(m, -0.29, 0.112, 0.004, 0.05, 0.5); faden(m, 0.31, 0.112, 0.004, 0.07, 0.5); schluessel(m, 'pendel2', 0.31, 0.02, q => { q.add(K.klotz(0.005, 0.034, 0.004), chrome, [0, -0.018, 0]); q.add(K.klotz(0.02, 0.005, 0.0042), chrome, [0, -0.014, 0]); }); },
    ablage: { mat: { tone: T.coal, gloss: 0.9 }, rund: 0.05, leiste: { tone: T.light, gloss: 1 }, mulde: { tone: T.mid, gloss: 0.1 } }, uhr: { ring: { tone: T.paper, gloss: 1 } },
    extra: (w, m) => { const { Q, seite, L, H } = w; m.an('haube', () => { for (const s of [1, -1]) m.ranke(H, seite(s, -0.78, 0.8), 0.11, 0, T.light, T.ink, s); m.stroke(H, [Q(-1.3, 0.22), Q(-1.0, 0.24), Q(-0.66, 0.26)], 0.006, { tone: T.light, under: T.ink, even: true });
      m.stroke(H, [Q(-1.3, -0.22), Q(-1.0, -0.24), Q(-0.66, -0.26)], 0.006, { tone: T.light, under: T.ink, even: true }); });
      for (const s of [1, -1]) { m.ranke(s > 0 ? w.rechts : w.links, seite(s, 0.08, 0.57), 0.12, 0, T.light, T.ink, s); m.stroke(w.heck, [0.58, 0.8, 1.0, 1.2].map(z => Q(z, s * 0.34)), 0.007, { tone: T.light, under: T.ink, even: true }); m.ranke(L, seite(s, 0.8, 0.68), 0.13, 0, T.light, T.ink, s);
        m.teil(s > 0 ? 'pendel0' : 'pendel1', [s * 0.27, 0.78, 0.8], [s * 0.5, 0.98, 0.86], () => m.at([s * 0.27, 0.78, 0.8], [14, s * -24, 0], 1.12, () => fluegel(m, s, 1, { tone: T.dark, gloss: 0.2 }))); m.add(K.torus(0.02, 0.008, 10, 4), chrome, [s * 0.27, 0.775, 0.8]);
        for (const z of [0.7, 0.98]) { const [p, n] = L.snap(Q(z, s * 0.62)); m.at(p, richt(n), 1, () => { m.add(K.torus(0.03, 0.005, 12, 4), chrome, [0, -0.02, 0.01], [70, 0, 0]); m.add(K.klotz(0.03, 0.014, 0.01), chrome, [0, 0.006, 0.004]); }); } }
      const y = w.oben(0.88); m.at([0, y + 0.004, 0.88], [-10, 0, 0], () => { m.add(K.klotz(0.02, 0.012, 0.28), chrome, [0, 0.003, 0]); m.add(K.klotz(0.13, 0.012, 0.02), chrome, [0, 0.003, -0.05]); });
        for (const [x, z, h] of [[-0.24, 0.6, 0.1], [0.24, 0.6, 0.075], [-0.21, 1.0, 0.06]]) m.at([x, w.oben(z) - 0.035, z], () => { m.add(K.lathe([[0.034, 0.0], [0.036, 0.012], [0.018, 0.016]], 10), chrome); kerze(m, h, 0.017); });
      m.beule(w.links, seite(-1, 0.16, 0.5), 0.05, T.coal); m.kratzer(L, seite(1, 1.0, 0.6), 0.14, 14, 4, T.coal); for (const [x, l] of [[-0.12, 0.09], [0.0, 0.13], [0.14, 0.07]]) faden(m, x, 0.615, 1.272, l);
      figur(w, -1.19, m => { const F = { tone: T.light, gloss: 0.9 }; m.add(K.tube([[0, 0.012, 0, 0.012], [0, 0.036, -0.002, 0.018], [0, 0.056, 0.004, 0.013]], 7, { n: 2 }), F); for (const s of [1, -1]) m.at([s * 0.008, 0.048, -0.006], [0, s * -14, 0], 0.24, () => fluegel(m, s, 1, F));
        m.teil('kopf', [0, 0.056, 0.004], [0, 0.09, 0.02], () => m.at([0, 0.074, 0.01], () => { m.add(K.ball([0.019, 0.019, 0.02], 9), F); m.add(K.ball([0.009, 0.007, 0.01], 7), F, [0, -0.006, 0.017]);
        for (const s of [1, -1]) { m.add(K.lathe([[0.009, 0], [0.006, 0.016], [0, 0.03]], 6), F, [s * 0.012, 0.012, 0], [0, 0, s * -18]); m.add(K.ball(0.0032, 5), { tone: T.ink, line: 0 }, [s * 0.008, 0.004, 0.0172]);
        m.add(K.lathe([[0.0022, 0], [0, -0.009]], 5), { tone: T.white, line: 0.4 }, [s * 0.0045, -0.01, 0.0235]); } })); }); } }),
  // Glubsch: Augen überall, das Hirn liegt offen im Glas
  glubsch: auto({ lack: lack(T.light, 0.6), leib: lack(T.light, 0.6), fluegel: lack(T.grey, 0.6), form: FORM.map(r => [...r.slice(0, 4), r[4] - 0.9]), zug: 0.16, name: 'HIRN 8', sitz: { mat: { tone: T.grey }, pfeifen: 7 }, boese: 2, lid: { tone: T.light, gloss: 0.5 }, kuehler: { staebe: 0, rahmen: { tone: T.mid, gloss: 0.5 } },
    brett: { tone: T.mid, gloss: 0.12 }, werk: { kiemen: 0, gurte: [-0.7] }, zierlinie: false,
    rad: (m, R) => { kranz(m, R, { mat: { tone: T.light, gloss: 0.5 }, r: 0.0125, naht: false, speichen: 0 }); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + 0.2, c = cos(a), s = sin(a);
      m.add(K.tube([[c * 0.03, 0.0, s * 0.03, 0.0075], [cos(a + 0.18) * R * 0.5, 0.002, sin(a + 0.18) * R * 0.5, 0.005], [cos(a - 0.05) * R * 0.8, 0, sin(a - 0.05) * R * 0.8, 0.0055], [c * R, 0, s * R, 0.0085]], 5, { n: 2 }), { ...blut, line: 0.7 }); } for (let i = 0; i < 9; i++) { const a = i / 9 * TAU;
      m.stroke(null, [[cos(a) * (R - 0.006), 0.0108, sin(a) * (R - 0.006)], [cos(a + 0.12) * R, 0.0128, sin(a + 0.12) * R], [cos(a + 0.24) * (R + 0.006), 0.0108, sin(a + 0.24) * (R + 0.006)]], 0.003, { n: [0, 1, 0], under: T.light }); } m.at([0, 0.006, 0], [-90, 0, 0], () => auge(m, 0.038, { adern: 7, lid: T.mid })); },
      knauf: m => m.at([0, 0.022, 0], [-50, 0, 0], () => auge(m, 0.024, { adern: 4 })),
    tafel: m => { m.at([-0.258, 0.028, 0], () => m.zier(0.043, 40, { text: 'IQ' })); m.at([-0.176, 0.054, 0], () => m.zier(0.026, -80, { hell: false }));
      m.at([-0.24, -0.066, 0], () => { for (let i = 0; i < 3; i++) m.at([-0.055 + i * 0.05, 0.002, 0.008], [0, (i - 1) * -10 + 8, 0], () => { m.add(K.torus(0.019, 0.004, 12, 4), chrome, [0, 0, -0.005], [90, 0, 0]); auge(m, 0.0165, { adern: 4 }); }); }); m.at([0.226, 0.05, 0], () => m.schild('GLUBSCH', 0.118, 0.034, { h: 0.0165 }));
      m.at([0.236, -0.042, 0.012], () => { m.add(K.cyl(0.036, 0.074, 14, 0.004), { tone: T.white, gloss: 1 }); m.add(K.cyl(0.0385, 0.012, 14, 0.002), iron, [0, 0.042, 0]); m.add(K.cyl(0.0385, 0.01, 14, 0.002), iron, [0, -0.04, 0]);
      m.stroke(null, [[-0.024, 0.024, 0.0285], [-0.024, -0.022, 0.0285]], 0.004, { n: [0, 0, 1], tone: T.paper, under: T.white }); m.at([0.004, -0.004, 0.02], [0, 14, 0], () => auge(m, 0.0185, { adern: 5 })); });
      m.add(K.tube([[0.275, -0.07, 0.01, 0.005], [0.315, -0.05, 0.02, 0.005], [0.32, 0.03, 0.012, 0.005], [0.3, 0.09, 0.0, 0.005]], 5, { n: 4 }), { tone: T.ink, gloss: 0.7 }); m.add(K.tube([[0.2, -0.075, 0.01, 0.0045], [0.165, -0.06, 0.015, 0.0045], [0.16, 0.02, 0.01, 0.0045], [0.17, 0.09, 0.0, 0.0045]], 5, { n: 4 }), { ...blut });
      schluessel(m, 'pendel2', 0.155, 0.045, q => q.at([0, -0.022, 0], () => auge(q, 0.013, { adern: 3 }))); },
    ablage: { mat: { tone: T.paper, gloss: 0.8 }, rund: 0.07, leiste: { tone: T.light, gloss: 1 }, mulde: { tone: T.mid }, was: m => { m.fleck({ snap: p => [[p[0], p[1], 0], [0, 0, 1]] }, [-0.2, -0.05, 0], 0.03, { ...blut }, 9); } }, uhr: { topf: { tone: T.mid, gloss: 0.6 } },
    extra: (w, m) => { const { Q, seite, L, H } = w; m.at([0, 0.61, -1.4], [0, 180, 0], () => { m.add(K.ball([0.15, 0.15, 0.09], 18), { tone: T.white, gloss: 1 }); m.add(K.ball([0.072, 0.072, 0.03], 16), { tone: T.mid, gloss: 0.5 }, [0, 0, 0.066]);
      for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; m.stroke(null, [[cos(a) * 0.034, sin(a) * 0.034, 0.0945], [cos(a) * 0.066, sin(a) * 0.066, 0.079]], 0.004, { n: [0, 0, 1], under: T.mid }); } m.add(K.lathe([[0.034, 0], [0.026, 0.006], [0, 0.008]], 14), { tone: T.ink, gloss: 1, line: 0 }, [0, 0, 0.092], [90, 0, 0]);
      m.add(K.ball([0.011, 0.011, 0.004], 7), { tone: T.white, kind: KIND.glow, line: 0 }, [0.024, 0.026, 0.0985]); for (let i = 0; i < 10; i++) { const a = i * 0.63 + 0.2, D = (r, b) => [cos(a + b) * r, sin(a + b) * r, 0.091 * sqrt(max(0, 1 - (r / 0.151) ** 2)) + 0.0015];
      m.add(K.tube([[...D(0.146, 0), 0.005], [...D(0.12, 0.14), 0.0036], [...D(0.088, -0.06), 0.001]], 4, { n: 2 }), { ...blut, line: 0 });
      } for (const s of [1, -1]) m.add(K.sheet((u, v) => { const a = u * Math.PI, y = s * (0.166 - v * (s > 0 ? 0.075 : 0.05) * (0.35 + 0.65 * sin(a))) * sin(a); return [cos(a) * 0.17, y, 0.02 + 0.075 * sin(v * 1.57) * sin(a)]; }, 12, 3, 0.008), { tone: T.light, gloss: 0.5 }); });
      for (const [z, a, r] of [[-1.02, -0.34, 0.034], [-0.86, 0.42, 0.042], [-0.7, -0.5, 0.03]]) m.an('haube', () => { const [p, n] = H.snap(Q(z, a)); m.at(p, richt(n), 1, () => auge(m, r, { adern: 5, lid: T.mid })); });
        for (const [z, s, y, r] of [[0.76, 1, 0.66, 0.045], [0.98, 1, 0.58, 0.03], [0.84, -1, 0.62, 0.05], [0.12, 1, 0.56, 0.04], [0.06, -1, 0.6, 0.034]]) { const [p, n] = L.snap(seite(s, z, y)); m.at(p, richt(n), 1, () => auge(m, r, { adern: 5, lid: T.mid })); }
      for (const [k, P, X] of [['haube', [Q(-1.3, 0.1), Q(-1.1, 0.2), Q(-0.95, 0.1), Q(-0.75, 0.24)], H], ['haube', [Q(-1.25, -0.1), Q(-1.05, -0.14), Q(-0.9, -0.3), Q(-0.66, -0.24)], H], ['rumpf', [Q(0.6, 0.6), Q(0.8, 0.5), Q(0.95, 0.6), Q(1.2, 0.4)], L],
        ['rumpf', [Q(0.6, -0.5), Q(0.85, -0.42), Q(1.0, -0.5), Q(1.2, -0.3)], L]]) m.an(k, () => m.stroke(X, P, 0.013, { tone: T.grey, under: T.light, lift: 0.002 }));
      m.at([0, w.oben(0.95) - 0.035, 0.95], [-8, 0, 0], () => { m.add(K.cyl(0.17, 0.03, 20, 0.006), iron, [0, 0.03, 0]); m.nieten(null, Array.from({ length: 17 }, (_, i) => [cos(i / 16 * TAU) * 0.158, 0.046, sin(i / 16 * TAU) * 0.158]), 16, 0.007, chrome, { n: [0, 1, 0], rund: true });
        const g = new Form(0.02).ball([0.052, 0.07, 0], [0.075, 0.06, 0.115]).ball([-0.052, 0.07, 0], [0.075, 0.06, 0.115]).ball([0, 0.05, 0.08], [0.06, 0.035, 0.045]); m.add(g, { tone: T.paper, gloss: 0.8, h: 0.018, tris: 420 });
        for (const s of [1, -1]) for (let i = 0; i < 6; i++) { const z = -0.085 + i * 0.034; m.stroke(g, [[s * 0.012, 0.14, z], [s * 0.05, 0.14, z + 0.02], [s * 0.075, 0.125, z - 0.008], [s * 0.11, 0.1, z + 0.014]], 0.0085, { tone: T.ink, under: T.paper }); } m.stroke(g, [[0, 0.14, -0.1], [0, 0.14, 0], [0, 0.14, 0.1]], 0.011,
        { tone: T.ink, under: T.paper }); klecks(m, g, [[[0.06, 0.14, -0.04], 0.035]], 'rumpf'); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.78; m.add(K.tube([[cos(a) * 0.15, 0.04, sin(a) * 0.15, 0.006], [cos(a) * 0.12, 0.13, sin(a) * 0.12, 0.005], [0, 0.17, 0, 0.005]], 5, { n: 3 }), chrome); } m.add(K.ball(0.014, 8),
        chrome, [0, 0.172, 0]); });
      for (const s of [1, -1]) { m.add(K.tube([[s * 0.13, 0.76, 0.86, 0.012], [s * 0.26, 0.84, 0.72, 0.012], [s * 0.3, 0.74, 0.6, 0.012]], 6, { n: 4 }), s > 0 ? { ...blut } : { tone: T.ink, gloss: 0.7 });
        m.add(K.tube([[s * 0.3, 0.74, 0.8, 0.012], [s * 0.36, 0.94, 0.84, 0.01], [s * 0.31, 1.1, 0.8, 0.011]], 7, { n: 4 }), { tone: T.light, gloss: 0.5 });
        m.teil(s > 0 ? 'pendel0' : 'pendel1', [s * 0.36, 0.94, 0.84], [s * 0.31, 1.13, 0.8], () => m.at([s * 0.31, 1.13, 0.8], [0, 180 + s * -16, 0], () => auge(m, 0.058, { adern: 7, lid: T.mid }))); }
      figur(w, -1.2, m => { m.add(K.tube([[0, 0.01, 0, 0.016], [0.006, 0.034, 0, 0.0085], [-0.004, 0.056, 0, 0.0085], [0, 0.07, 0.004, 0.01]], 7, { n: 3 }), chrome); m.teil('kopf', [0, 0.07, 0.004], [0, 0.1, 0.03], () => m.at([0, 0.096, 0.004], () => auge(m, 0.031, { adern: 6, lid: T.mid }))); }); } }),
};
export default Object.fromEntries([...Object.entries(E).flatMap(([k, f]) => [['auto_' + k, f], ['auto_' + k + '~', fern(f, 7000)]]), ['autorad', autorad], ['autorad~', fern(autorad, 620)]]);
