// Gleisanlage der Endstation: Verlauf der sechs Gleisstücke, Halte, Übergänge und der Schienenkörper.
import * as THREE from 'three';
import { v3, clamp, Rng } from '../../kern/welt.js';
import { body } from '../../kern/kulisse.js';
import { texture } from '../../kern/texturen.js';

/** Stützpunkte [x, z, Höhe, Richtung x, Richtung z]. Wo eine Straße kreuzt, liegt der Punkt genau auf dem Feld. */
export const LINIEN = {
  w: [[-41.2, -22, 0, -0.25, 1], [-43, -10, 0], [-43, 10, 0], [-43.6, 24.4, 0], [-40, 34, 0, 0.5, 1]], // durch die Halle
  so: [[-40, 34, 0, 0.5, 1], [-30, 45, 0], [-14, 50.4, 0.1], [4, 51.5, 0.4], [16, 51.8, 1], [25, 51, 1.6], [31, 49, 2.1], [36.4, 47.7, 2.7], [41.5, 45.3, 3.3], [46.2, 42.3, 3.8], [50.3, 38.5, 4.2], [53.9, 34.2, 4.5], [57.7, 30, 4.8], [60, 20, 5, 0, -1]], // Kohlenhof und Viadukt
  si: [[-40, 34, 0, 0.5, 1], [-34, 33.4, 0], [-24, 28, 0.2], [-7.5, 20.5, 0.7], [12, 18.5, 0.7], [28.8, 13.5, 1], [45, 13, 3], [55, 20, 4.6], [60, 20, 5, 0.4, -1]], // unter dem Stellwerk entlang
  e: [[60, 20, 5, 0, -1], [59, 0, 5], [56.3, -14.3, 4.6], [53, -21, 4.1, -0.6, -1]], // Lokfriedhof
  no: [[53, -21, 4.1, -0.6, -1], [45, -30, 2.8], [33.4, -33.9, 1.7], [10.1, -42.3, 0.3], [-10, -45, 0], [-28, -42, 0], [-38.8, -31.4, 0], [-41.2, -22, 0, -0.25, 1]], // Schuppen und Rangierbahnhof
  ni: [[53, -21, 4.1, -0.6, -1], [44, -25, 3], [29.4, -24, 1.5], [15.2, -25.6, 0.5], [-12, -27, 0], [-28, -28.4, 0], [-35.4, -27.2, 0], [-41.2, -22, 0, -0.25, 1]], // Güterboden
};
/** Glatte Kurve: Hermite mit Richtungen, die an den Weichen fest sind. Alle 0,5 m ein Punkt */
export function strecke(L) {
  const P = L.map(q => v3(q[0], q[2], q[1])), H = L.map((q, i) => { if (q.length > 3) return v3(q[3], 0, q[4]).normalize(); const a = P[i - 1], b = P[i], c = P[i + 1], u = b.clone().sub(a), v = c.clone().sub(b), lu = u.length(), lv = v.length(); u.y = v.y = 0;
    return u.multiplyScalar(lv / lu).add(v.multiplyScalar(lu / lv)).normalize(); }), S = P.map((p, i) => { const a = P[Math.max(0, i - 1)], c = P[Math.min(P.length - 1, i + 1)]; return i && i < P.length - 1 ? (c.y - a.y) / Math.hypot(c.x - a.x, c.z - a.z) : 0; }), out = [];
  for (let i = 0; i < P.length - 1; i++) { const d = P[i].distanceTo(P[i + 1]), n = Math.ceil(d / 0.5);
    for (let k = 0; k < (i === P.length - 2 ? n + 1 : n); k++) { const t = k / n, t2 = t * t, t3 = t2 * t, a = (t3 - 2 * t2 + t) * d, b = (t3 - t2) * d, h0 = 2 * t3 - 3 * t2 + 1, h1 = 3 * t2 - 2 * t3;
    out.push(v3(P[i].x * h0 + P[i + 1].x * h1 + H[i].x * a + H[i + 1].x * b, P[i].y * h0 + P[i + 1].y * h1 + S[i] * a + S[i + 1] * b, P[i].z * h0 + P[i + 1].z * h1 + H[i].z * a + H[i + 1].z * b)); } }
  return out;
}
export class Linie {
  constructor(id, L = LINIEN[id]) { this.id = id; const p = this.p = strecke(L), s = this.s = [0]; for (let i = 1; i < p.length; i++) s.push(s[i - 1] + p[i].distanceTo(p[i - 1])); this.L = s.at(-1); }
  /** Punkt bei s Metern */
  ort(s, aus = v3()) { const S = this.s, n = S.length; let a = 0, b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (S[m] <= s) a = m; else b = m; } const t = (s - S[a]) / (S[b] - S[a] || 1); return aus.lerpVectors(this.p[a], this.p[b], t); }
  /** Stelle, die (x, z) am nächsten liegt: {d, s, y} */
  nah(x, z) { let m = 1e9, k = 0; for (let i = 0; i < this.p.length; i++) { const d = (this.p[i].x - x) ** 2 + (this.p[i].z - z) ** 2; if (d < m) { m = d; k = i; } } return { d: Math.sqrt(m), s: this.s[k], y: this.p[k].y }; }
}
export const LINIE = Object.fromEntries(Object.keys(LINIEN).map(k => [k, new Linie(k)]));
/** Tote Gleise zwischen Rangierbahnhof und Güterboden. Darauf stehen vergessene Wagen */
export const TOT = [[[[-30, -36.6, 0, 1, 0.1], [-18, -36.2, 0], [4.5, -34.6, 0.2, 1, 0.1]], [9, 27]], [[[-27, -32.4, 0, 1, 0.05], [-12, -32, 0], [5.5, -30.4, 0.2, 1, 0.1]], [16]]].map(([L, w], i) => Object.assign(new Linie('t' + i, L), { wagen: w }));
/** Hier trägt der Viadukt das Gleis, das Gelände bleibt unten */
export const aufViadukt = (id, p) => id === 'so' && p.x > 32.5 && p.z > 27;
/** Alle Punkte im Abstand von rund 2 m, für das Gelände */
export const BETT = [...Object.entries(LINIE), ...TOT.map(t => [t.id, t])].flatMap(([id, l]) => l.p.filter((p, i) => i % 3 === 0 && !aufViadukt(id, p)));

/** Fahrweg aus mehreren Gleisstücken hintereinander */
export class Fahrweg {
  constructor(ids) { this.t = []; this.L = 0; for (const id of ids) this.dran(id); }
  dran(id) { this.t.push({ id, l: LINIE[id], ab: this.L }); this.L += LINIE[id].L; return this; }
  ort(d, aus) { let q = this.t[0]; for (const x of this.t) if (d >= x.ab) q = x; return q.l.ort(clamp(d - q.ab, 0, q.l.L), aus); }
  /** Meter vom Anfang bis zur Stelle s auf dem letzten Stück id */
  stelle(id, s) { for (let i = this.t.length - 1; i >= 0; i--) if (this.t[i].id === id) return this.t[i].ab + s; return 0; }
}

/** Schwellen, Schienen und Schotterbett. frei: [[Linie, s, halbe Breite]] ohne Schwellen (Übergänge) */
export function gleisbau(uebergaenge, bahn) {
  const g = new THREE.Group(), r = new Rng(7), zelle = new Map(), Z = p => { const k = Math.floor((p.x + 120) / 90) + ',' + Math.floor((p.z + 120) / 90); if (!zelle.has(k)) zelle.set(k, { P: [], N: [], I: [], A: [] }); return zelle.get(k); };
  const quader = (o, m, w, h, d) => { const b = QUADER, n = o.P.length / 3, v = v3(), M3 = new THREE.Matrix3().getNormalMatrix(m);
    for (let i = 0; i < 24; i++) { v.set(b.p[i * 3] * w, b.p[i * 3 + 1] * h, b.p[i * 3 + 2] * d).applyMatrix4(m); o.P.push(v.x, v.y, v.z); v.set(b.n[i * 3], b.n[i * 3 + 1], b.n[i * 3 + 2]).applyMatrix3(M3).normalize(); o.N.push(v.x, v.y, v.z); } for (let i = 0; i < 36; i++) if (i < 18 || i >= 24) o.I.push(n + b.i[i]); };
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), lage = (p, dir, dy = 0, dreh = 0, seit = 0) => { E.set(-Math.atan2(dir.y, Math.hypot(dir.x, dir.z)), Math.atan2(dir.x, dir.z) + dreh, 0); const l = Math.hypot(dir.x, dir.z) || 1;
    return M.compose(v3(p.x + dir.z / l * seit, p.y + 0.05 + dy, p.z - dir.x / l * seit), Q.setFromEuler(E), EINS); };
  const BP = [], BU = [], BI = [], a = v3(), b = v3(), dir = v3();
  for (const [id, l] of [...Object.entries(LINIE), ...TOT.map(t => [t.id, t])]) {
    const n = Math.round(l.L / 0.68), leer = uebergaenge.filter(u => u.id === id);
    for (let k = 0; k < n; k++) { const s = (k + 0.5) / n * l.L; if (leer.some(u => Math.abs(u.s - s) < u.b)) continue; if (id[1] === 'i' && (s < 3.5 || s > l.L - 3.5)) continue; l.ort(s, a); l.ort(Math.min(l.L, s + 0.4), b); l.ort(Math.max(0, s - 0.4), dir); dir.subVectors(b, dir);
      quader(Z(a), lage(a, dir, 0.045, r.range(-0.05, 0.05), r.range(-0.08, 0.08)), 2.7 * r.range(0.94, 1.05), 0.13, 0.27); }
    // Schienen: auf freier Strecke auf den Schwellen, am Übergang bündig in der Fahrbahn
    const m = Math.ceil(l.L / 1.7), punkt = (s, e, aus) => { l.ort(s, aus); l.ort(Math.min(l.L, s + 0.4), b); l.ort(Math.max(0, s - 0.4), dir); dir.subVectors(b, dir); const h = Math.hypot(dir.x, dir.z) || 1; aus.x += dir.z / h * e * 0.95; aus.z -= dir.x / h * e * 0.95;
      const u = leer.find(u => Math.abs(u.s - s) < u.b + 1.5), frei = aus.y + 0.21; const weg = u && bahn.naechst(aus.x, aus.z, w => (w.id === 'F-K') === !!u.viadukt), Y = u && (u.viadukt ? (weg?.y ?? aus.y) + 0.04 : bahn.flaeche(aus.x, aus.z, aus.y + 2.5));
      aus.y = u ? frei + (Y - 0.035 - frei) * clamp((u.b + 1.5 - Math.abs(u.s - s)) / 1.3) : frei; return aus; };
    for (let k = 0; k < m; k++) { const s0 = k / m * l.L, s1 = (k + 1) / m * l.L, teile = leer.some(u => Math.abs(u.s - (s0 + s1) / 2) < u.b + 2.4) ? 2 : 1;
      for (const e of [1, -1]) for (let q = 0; q < teile; q++) { const x = punkt(s0 + (s1 - s0) * q / teile, e, v3()), y = punkt(s0 + (s1 - s0) * (q + 1) / teile, e, v3()), p = x.clone().lerp(y, 0.5); dir.subVectors(y, x); p.y -= 0.05; quader(Z(p), lage(p, dir), 0.1, 0.16, dir.length() + 0.06); } }
    // Schotterbett, liegt ein Stück über dem Gelände
    const c = Math.ceil(l.L / 1.6), o = BP.length / 3; for (let k = 0; k <= c; k++) { const s = k / c * l.L; l.ort(s, a); l.ort(Math.min(l.L, s + 0.5), b); l.ort(Math.max(0, s - 0.5), dir); dir.subVectors(b, dir);
      const h = Math.hypot(dir.x, dir.z), qx = dir.z / h, qz = -dir.x / h, w = aufViadukt(id, a) ? 0 : 1;
      for (const [q, y] of [[-2.75, -0.2], [-1.62, 0.15], [1.62, 0.15], [2.75, -0.2]]) { const e = leer.some(u => Math.abs(u.s - s) < u.b + 0.7) ? -0.35 : 0; BP.push(a.x + qx * q * (w || 0.01), a.y - 0.07 + (w ? y + e : -0.4), a.z + qz * q * (w || 0.01)); BU.push(q / 2.4, s / 2.4);
      } if (k) { const j = o + k * 4; for (let e = 0; e < 3; e++) BI.push(j - 4 + e, j + e, j + 1 + e, j - 4 + e, j + 1 + e, j - 3 + e); } }
  }
  for (const o of zelle.values()) { const x = new THREE.BufferGeometry(); x.setAttribute('position', new THREE.Float32BufferAttribute(o.P, 3)); x.setAttribute('normal', new THREE.Float32BufferAttribute(o.N, 3)); x.setIndex(o.I); const m = body(x, 0.2, { line: 0.6 }); g.add(m); }
  const x = new THREE.BufferGeometry(); x.setAttribute('position', new THREE.Float32BufferAttribute(BP, 3)); x.setAttribute('uv', new THREE.Float32BufferAttribute(BU, 2)); x.setIndex(BI); x.computeVertexNormals();
    const m = body(x, 1, { uv: true, line: 0, mat: { map: texture('endstation_schotter', { tone: 0.5 }), line: false, double: true } }); m.userData.noShadow = true; g.add(m); return g;
}
const EINS = v3(1, 1, 1), QUADER = (() => { const g = new THREE.BoxGeometry(1, 1, 1); return { p: g.attributes.position.array, n: g.attributes.normal.array, i: g.index.array }; })();
