// Genaue Trefferprüfung: Strecken gegen die echten Dreiecke der Modelle, gegen Gelände und gegen die Glieder der Figuren.
// Der Suchbaum eines Modells entsteht erst, wenn zum ersten Mal ein Strahl in seine Nähe kommt, und gilt dann für alle Exemplare.
import * as THREE from 'three';
import { v3, clamp } from './welt.js';
import { geo, fern } from './modelle.js';
import { leute } from '../figuren/leute.js';

const BLATT = 6, BAUM = new WeakMap(), I = new THREE.Matrix4(), A = v3(), B = v3(), C = v3(), D = v3();
/** Suchbaum über den Dreiecken einer Geometrie */
class Baum {
  constructor(g) {
    const p = this.p = g.attributes.position.array, ix = g.index?.array ?? Uint32Array.from({ length: p.length / 3 }, (_, i) => i), n = (g.drawRange.count === Infinity ? ix.length : g.drawRange.count) / 3 | 0, o = this.o = new Uint32Array(n * 3), m = new Float32Array(n * 3), ord = Uint32Array.from({ length: n }, (_, i) => i);
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) m[i * 3 + k] = (p[ix[i * 3] * 3 + k] + p[ix[i * 3 + 1] * 3 + k] + p[ix[i * 3 + 2] * 3 + k]) / 3;
    this.k = []; const box = []; // Knoten: [links oder −Beginn−1, Anzahl]
    const teil = (a, b) => {
      const nr = this.k.length / 2, q = nr * 6; this.k.push(0, 0); let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9, a0 = 1e9, b0 = 1e9, c0 = 1e9, a1 = -1e9, b1 = -1e9, c1 = -1e9;
      for (let i = a; i < b; i++) { const t = ord[i]; for (let e = 0; e < 3; e++) { const v = ix[t * 3 + e] * 3, x = p[v], y = p[v + 1], z = p[v + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; } const x = m[t * 3], y = m[t * 3 + 1], z = m[t * 3 + 2]; if (x < a0) a0 = x; if (x > a1) a1 = x; if (y < b0) b0 = y; if (y > b1) b1 = y; if (z < c0) c0 = z; if (z > c1) c1 = z; }
      box[q] = x0; box[q + 1] = y0; box[q + 2] = z0; box[q + 3] = x1; box[q + 4] = y1; box[q + 5] = z1; const L = [a1 - a0, b1 - b0, c1 - c0], ax = L[0] > L[1] ? (L[0] > L[2] ? 0 : 2) : L[1] > L[2] ? 1 : 2;
      if (b - a <= BLATT || L[ax] < 1e-6) { this.k[nr * 2] = -a - 1; this.k[nr * 2 + 1] = b - a; return nr; }
      const mitte = [a0 + a1, b0 + b1, c0 + c1][ax] / 2; let i = a, j = b - 1; while (i <= j) { if (m[ord[i] * 3 + ax] < mitte) i++; else { const t = ord[i]; ord[i] = ord[j]; ord[j--] = t; } } if (i === a || i === b) i = (a + b) >> 1;
      teil(a, i); this.k[nr * 2] = 1; this.k[nr * 2 + 1] = teil(i, b); return nr;
    };
    if (n) teil(0, n); this.k = Int32Array.from(this.k); this.box = Float32Array.from(box); for (let i = 0; i < n; i++) { const t = ord[i]; o[i * 3] = ix[t * 3] * 3; o[i * 3 + 1] = ix[t * 3 + 1] * 3; o[i * 3 + 2] = ix[t * 3 + 2] * 3; } this.stapel = new Int32Array(96);
  }
  /** Strecke a + t·d, t von 0 bis max. Ergebnis t oder −1, Normale steht danach in this.n */
  strahl(a, d, max = 1) {
    const { p, o, k, box, stapel: S } = this; if (!k.length) return -1; let z = 0, best = max, hit = -1; S[z++] = 0; const ix = 1 / (d.x || 1e-12), iy = 1 / (d.y || 1e-12), iz = 1 / (d.z || 1e-12);
    while (z) {
      const nr = S[--z], q = nr * 6; let t0 = (box[q] - a.x) * ix, t1 = (box[q + 3] - a.x) * ix, lo = Math.min(t0, t1), hi = Math.max(t0, t1); t0 = (box[q + 1] - a.y) * iy; t1 = (box[q + 4] - a.y) * iy; lo = Math.max(lo, Math.min(t0, t1)); hi = Math.min(hi, Math.max(t0, t1)); t0 = (box[q + 2] - a.z) * iz; t1 = (box[q + 5] - a.z) * iz; lo = Math.max(lo, Math.min(t0, t1)); hi = Math.min(hi, Math.max(t0, t1)); if (hi < Math.max(lo, 0) || lo > best) continue;
      const l = k[nr * 2], r = k[nr * 2 + 1]; if (l > 0) { S[z++] = r; S[z++] = nr + 1; continue; }
      for (let i = -l - 1, e = i + r; i < e; i++) {
        const u = o[i * 3], v = o[i * 3 + 1], w = o[i * 3 + 2], ux = p[v] - p[u], uy = p[v + 1] - p[u + 1], uz = p[v + 2] - p[u + 2], vx = p[w] - p[u], vy = p[w + 1] - p[u + 1], vz = p[w + 2] - p[u + 2], px = d.y * vz - d.z * vy, py = d.z * vx - d.x * vz, pz = d.x * vy - d.y * vx, det = ux * px + uy * py + uz * pz; if (Math.abs(det) < 1e-14) continue;
        const f = 1 / det, sx = a.x - p[u], sy = a.y - p[u + 1], sz = a.z - p[u + 2], x = (sx * px + sy * py + sz * pz) * f; if (x < 0 || x > 1) continue; const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, y = (d.x * qx + d.y * qy + d.z * qz) * f; if (y < 0 || x + y > 1) continue; const t = (vx * qx + vy * qy + vz * qz) * f; if (t >= 0 && t < best) { best = t; hit = t; (this.n ??= v3()).set(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx); }
      }
    }
    return hit;
  }
}
const baum = g => { let b = BAUM.get(g); if (!b) BAUM.set(g, b = new Baum(g)); return b; };
/** Strecke a→b gegen eine Geometrie mit Weltmatrix: null oder {t, n} */
export function gegen(g, m, a, b, inv = null) { const J = inv ?? I.copy(m).invert(); A.copy(a).applyMatrix4(J); B.copy(b).applyMatrix4(J).sub(A); const T = baum(g), t = T.strahl(A, B); if (t < 0) return null; const n = T.n.clone().transformDirection(m); if (n.dot(D.copy(b).sub(a)) > 0) n.negate(); return { t, n }; }
/** Strecke a→b gegen eine Kapsel p–q mit Radius r: t oder −1. Beginnt sie darin, ist t = 0 */
export function kapsel(a, b, p, q, r) {
  const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z, vx = q.x - p.x, vy = q.y - p.y, vz = q.z - p.z, wx = a.x - p.x, wy = a.y - p.y, wz = a.z - p.z, uu = ux * ux + uy * uy + uz * uz || 1e-9, vv = vx * vx + vy * vy + vz * vz || 1e-9, uv = ux * vx + uy * vy + uz * vz, wu = wx * ux + wy * uy + wz * uz, wv = wx * vx + wy * vy + wz * vz, de = uu * vv - uv * uv; let s = de > 1e-9 ? clamp((uv * wv - vv * wu) / de) : 0, t = clamp((wv + s * uv) / vv); s = clamp((t * uv - wu) / uu);
  t = clamp((wv + s * uv) / vv); const x = wx + s * ux - t * vx, y = wy + s * uy - t * vy, z = wz + s * uz - t * vz, d2 = x * x + y * y + z * z; if (d2 > r * r) return -1; return Math.max(0, s - Math.sqrt((r * r - d2) / uu));
}
/** Glieder einer Figur: [Knochen von, bis, Radius, Stelle] */
const GLIED = [['head', null, 0.15, 'kopf'], ['chest', 'neck', 0.17, 'brust'], ['hips', 'chest', 0.15, 'bauch'], ['armL', 'foreL', 0.065, 'arm'], ['armR', 'foreR', 0.065, 'arm'], ['foreL', 'handL', 0.055, 'arm'], ['foreR', 'handR', 0.055, 'arm'], ['legL', 'shinL', 0.09, 'bein'], ['legR', 'shinR', 0.09, 'bein'], ['shinL', 'footL', 0.07, 'bein'], ['shinR', 'footR', 0.07, 'bein']];
/** Haut einer Figur nach Knochen zerlegt: Jeder Knochen trägt die Dreiecke, die an ihm hängen, samt Hut, Haar und Kleid. Entsteht einmal je Modell */
const HAUT = new WeakMap(), STELLE = [[/^(head|jaw|hut|hat|ohr|haar|zopf|auge)/i, 'kopf'], [/^(arm|fore|hand|f[LR]\d)/, 'arm'], [/^(leg|shin|foot)/, 'bein'], [/^(hips|rock|schwanz)/i, 'bauch']];
function haut(sk) {
  const g = (sk.shadow ?? sk.mesh).geometry; let H = HAUT.get(g); if (H) return H; const { skinIndex: X, skinWeight: G, position: P } = g.attributes, ix = g.index.array, L = new Map(), n = (g.drawRange.count === Infinity ? ix.length : g.drawRange.count) / 3 | 0;
  for (let i = 0; i < n; i++) { const w = new Map(); let best = 0, m = -1; for (let k = 0; k < 3; k++) for (let e = 0; e < 4; e++) { const v = ix[i * 3 + k], b = X.getComponent(v, e), q = (w.get(b) ?? 0) + G.getComponent(v, e); w.set(b, q); if (q > m) { m = q; best = b; } } if (!L.has(best)) L.set(best, []); L.get(best).push(ix[i * 3], ix[i * 3 + 1], ix[i * 3 + 2]); }
  H = [...L].map(([b, I]) => { const B0 = new THREE.Box3(), v = v3(); for (const i of I) B0.expandByPoint(v.fromBufferAttribute(P, i)); const s = B0.getBoundingSphere(new THREE.Sphere()); let B = sk.skeleton.bones[b], st = null; while (B?.isBone && !st) { st = STELLE.find(([r]) => r.test(B.name))?.[1]; B = B.parent; } return { b, baum: new Baum({ attributes: { position: { array: P.array } }, index: { array: Uint32Array.from(I) }, drawRange: { count: Infinity } }), mitte: s.center, r: s.radius, stelle: st ?? 'brust' }; }); HAUT.set(g, H); return H;
}
const KM = new THREE.Matrix4(), KI = new THREE.Matrix4(), E0 = v3(), E1 = v3(), E2 = v3();
/** Trifft die Strecke Spieler i? dick: Radius des Geschosses. Dünne Geschosse müssen die Haut treffen, dicke dürfen sie streifen. null oder {t, stelle} */
export function figur(i, a, b, dick = 0) {
  const f = leute.f[i]; if (!f || f.hidden) return null; const k = f.scale.x, K = leute.head(i, C).clone(); if (kapsel(a, b, D.set(K.x, K.y - 0.9 * k, K.z), K, 1.1 * k + dick) < 0) return null; let best = null;
  if (dick > 0.035) for (const [von, bis, r, stelle] of GLIED) { const p = f.at(von), q = bis ? f.at(bis) : K.add(v3(0, 0.03 * k, 0)); const t = kapsel(a, b, p, q, r * k * 0.72 + dick); if (t >= 0 && (!best || t < best.t)) best = { t, stelle }; }
  for (const h of haut(f.sk)) { KM.multiplyMatrices(f.sk.skeleton.bones[h.b].matrixWorld, f.sk.skeleton.boneInverses[h.b]); E0.copy(h.mitte).applyMatrix4(KM); if (kapsel(a, b, E0, E0, h.r * k * 1.02) < 0) continue; KI.copy(KM).invert(); E1.copy(a).applyMatrix4(KI); E2.copy(b).applyMatrix4(KI).sub(E1); const t = h.baum.strahl(E1, E2); if (t >= 0 && (!best || t < best.t)) best = { t, stelle: h.stelle }; } return best;
}

/** Alles, was Schüsse aufhält. fest: steht still. dazu: bewegt sich. boden: Höhe des Geländes an x, z */
export class Trefferwelt {
  constructor(zelle = 14) { this.zelle = zelle; this.raster = new Map(); this.beweglich = new Set(); this.hoehe = null; this.nr = 0; }
  /** Modell (Name) oder Geometrie mit Weltmatrix fest einsetzen. o.art: frei wählbar, kommt im Treffer zurück */
  fest(id, m, o = {}) {
    const g = typeof id === 'string' ? geo(fern(id)) : id; g.boundingBox ?? g.computeBoundingBox(); const x = g.boundingBox.clone().applyMatrix4(m), e = { g, m: m.clone(), inv: m.clone().invert(), box: x, id, art: 'welt', nr: 0, ...o }, z = this.zelle;
    for (let i = Math.floor(x.min.x / z); i <= Math.floor(x.max.x / z); i++) for (let j = Math.floor(x.min.z / z); j <= Math.floor(x.max.z / z); j++) { const k = i * 4096 + j; if (!this.raster.has(k)) this.raster.set(k, []); this.raster.get(k).push(e); } return () => { e.aus = true; };
  }
  /** Bewegtes Ding: obj mit Weltmatrix, id oder geo. wer: Platz, dem es gehört. Ergebnis nimmt es wieder heraus */
  dazu(obj, id, o = {}) { const g = typeof id === 'string' ? geo(fern(id)) : id; g.boundingSphere ?? g.computeBoundingSphere(); const e = { obj, g, id, art: 'ding', ...o }; this.beweglich.add(e); return () => this.beweglich.delete(e); }
  /** Erster Treffer der Strecke a→b: null oder {t, p, n, art, id, teil}. o.ohne(teil): überspringen */
  strahl(a, b, o = {}) {
    let best = null; const nr = ++this.nr, z = this.zelle, L = Math.hypot(b.x - a.x, b.z - a.z), N = Math.max(1, Math.ceil(L / (z * 0.45))), nimm = (h, e) => { if (h && (!best || h.t < best.t)) best = { ...h, art: e.art, id: e.id, teil: e }; }; let alt = null;
    for (let s = 0; s <= N; s++) { const t = s / N; if (best && t > best.t + 0.5 / N) break; const k = Math.floor((a.x + (b.x - a.x) * t) / z) * 4096 + Math.floor((a.z + (b.z - a.z) * t) / z); if (k === alt) continue; alt = k; const l = this.raster.get(k); if (l) for (const e of l) { if (e.nr === nr || e.aus) continue; e.nr = nr; if (o.ohne?.(e) || !trifftKasten(e.box, a, b)) continue; nimm(gegen(e.g, e.m, a, b, e.inv), e); } }
    for (const e of this.beweglich) { if (o.ohne?.(e) || e.obj.visible === false) continue; const m = e.obj.matrixWorld, c = C.copy(e.g.boundingSphere.center).applyMatrix4(m), r = e.g.boundingSphere.radius * m.getMaxScaleOnAxis(); if (kapsel(a, b, c, c, r) < 0) continue; nimm(gegen(e.g, m, a, b), e); }
    if (this.hoehe) { const n = Math.max(1, Math.ceil(a.distanceTo(b) / 1.2)); let v = a.y - this.hoehe(a.x, a.z, a.y); for (let s = 1; s <= n; s++) { const t = s / n; if (best && (s - 1) / n > best.t) break; const y = a.y + (b.y - a.y) * t, h = y - this.hoehe(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, y); if (h < 0 && v >= 0) { nimm({ t: (s - 1 + v / (v - h)) / n, n: v3(0, 1, 0) }, { art: 'boden', id: 'boden' }); break; } v = h; } }
    if (best) best.p = a.clone().lerp(b, best.t); return best;
  }
  /** Freie Sicht von a nach b? */
  frei(a, b, o) { return !this.strahl(a, b, o); }
}
function trifftKasten(x, a, b) { let lo = 0, hi = 1; for (const k of ['x', 'y', 'z']) { const d = b[k] - a[k]; if (Math.abs(d) < 1e-9) { if (a[k] < x.min[k] || a[k] > x.max[k]) return false; continue; } const s = (x.min[k] - a[k]) / d, t = (x.max[k] - a[k]) / d; lo = Math.max(lo, Math.min(s, t)); hi = Math.min(hi, Math.max(s, t)); if (lo > hi) return false; } return true; }
