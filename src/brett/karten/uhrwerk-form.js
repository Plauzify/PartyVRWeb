// Formen, die aus dem Wegenetz gerechnet werden: Fahrbahnbänder, Grabenmauern, Rutschen, Dachflächen.
import * as THREE from 'three';
import { v3, clamp } from '../../kern/welt.js';
import { solid, body } from '../../kern/kulisse.js';
import { texture } from '../../kern/texturen.js';
import { make, fern } from '../../kern/modelle.js';

/** Netz aus Vierecken sammeln. flaeche(...) nimmt vier Ecken gegen den Uhrzeigersinn (von außen gesehen) mit Texturort */
export class Netz {
  constructor() { this.P = []; this.U = []; this.I = []; }
  vier(a, b, c, d, ua = [0, 0], ub = [1, 0], uc = [1, 1], ud = [0, 1]) { const n = this.P.length / 3; for (const p of [a, b, c, d]) this.P.push(p.x, p.y, p.z); for (const u of [ua, ub, uc, ud]) this.U.push(...u); this.I.push(n, n + 1, n + 2, n, n + 2, n + 3); return this; }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2)); g.setIndex(this.I); g.computeVertexNormals(); return g; }
  /** Mit gezeichneter Oberfläche */
  stoff(name, tone, o = {}) { const m = body(this.geo(), o.ton ?? 1, { uv: true, line: 0, mat: { map: texture(name, { tone }), line: false, double: o.doppelt ?? false } }); return m; }
  /** Einfarbig mit Umriss, für den Batch */
  fest(tone) { const g = this.geo(); g.deleteAttribute('uv'); return solid(g, tone); }
}
/** Punkt quer zum Verlauf: P Punkte, i Nummer, q Meter nach rechts, y Höhe dazu */
export function quer(P, i, q, y = 0) { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1; return v3(P[i].x - dz / l * q, P[i].y + y, P[i].z + dx / l * q); }
export function laengen(P) { const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + P[i].distanceTo(P[i - 1])); return S; }
/** Fahrbahn mit Wangen und Unterseite */
export function band(N, P, breite, dick = 0.45) { const q = breite / 2, S = laengen(P); for (let i = 1; i < P.length; i++) { const L = [quer(P, i - 1, -q, 0.03), quer(P, i - 1, q, 0.03), quer(P, i, q, 0.03), quer(P, i, -q, 0.03)], u = [S[i - 1] / 3.6, S[i] / 3.6], b = breite / 3.6, D = L.map(p => p.clone().setY(p.y - dick)); N.vier(L[0], L[1], L[2], L[3], [0, u[0]], [b, u[0]], [b, u[1]], [0, u[1]]); N.vier(D[0], L[0], L[3], D[3], [0, u[0]], [0.12, u[0]], [0.12, u[1]], [0, u[1]]); N.vier(L[1], D[1], D[2], L[2], [0, u[0]], [0.12, u[0]], [0.12, u[1]], [0, u[1]]); N.vier(D[1], D[0], D[3], D[2], [0, u[0]], [b, u[0]], [b, u[1]], [0, u[1]]); } return N; }
/** Leiste entlang des Wegs: Kasten mit Mitte q, Breite w, von y0 bis y1. von, bis: Anteil des Verlaufs */
export function leiste(N, P, q, w, y0, y1, von = 0, bis = 1) { const a = Math.round(von * (P.length - 1)), z = Math.round(bis * (P.length - 1)); for (let i = a + 1; i <= z; i++) { const e = (k, s, y) => quer(P, k, q + s * w / 2, y), A = [e(i - 1, -1, y0), e(i - 1, 1, y0), e(i - 1, 1, y1), e(i - 1, -1, y1)], B = [e(i, -1, y0), e(i, 1, y0), e(i, 1, y1), e(i, -1, y1)]; N.vier(A[3], A[2], B[2], B[3]); N.vier(A[0], A[3], B[3], B[0]); N.vier(A[2], A[1], B[1], B[2]); if (i === a + 1) N.vier(A[0], A[1], A[2], A[3]); if (i === z) N.vier(B[1], B[0], B[3], B[2]); } return N; }
/** Rinne der Rutsche: Boden und zwei hohe Wangen */
export function rinne(boden, wange, rand, P, breite) { const n = P.length - 1; band(boden, P, breite, 0.4); for (const s of [1, -1]) { leiste(wange, P, s * (breite / 2 + 0.12), 0.24, -0.5, 0.6, 3 / n, 1 - 4 / n); leiste(rand, P, s * (breite / 2 + 0.12), 0.36, 0.6, 0.74, 3 / n, 1 - 4 / n); } }
/** Modell in zwei Feinheiten: nah mit Umriss, fern grob und ohne */
export class Fein { constructor(eltern, id, nah = 45) { this.nah = nah; this.g = new THREE.Group(); this.a = make(id); this.b = make(fern(id), { line: false }); this.g.add(this.a, this.b); eltern.add(this.g); this.zeig(0); } zeig(d) { this.a.visible = d < this.nah; this.b.visible = !this.a.visible; } }
/** Mauer neben dem Weg, vom Boden bis zur Höhe oben, dazu ein Deckstein. Nur wo der Weg tiefer als tief liegt und ok(p) gilt */
export function mauer(N, D, P, q, oben, tief, ok) { const S = laengen(P); for (let i = 1; i < P.length; i++) { const a = quer(P, i - 1, q), b = quer(P, i, q); if ((a.y > -tief && b.y > -tief) || !ok(a) || !ok(b)) continue; const A = v3(a.x, oben, a.z), B = v3(b.x, oben, b.z), a0 = v3(a.x, a.y - 1, a.z), b0 = v3(b.x, b.y - 1, b.z), u = [S[i - 1] / 4, S[i] / 4], e = q > 0 ? [b0, a0, A, B] : [a0, b0, B, A], w = q > 0 ? [u[1], u[0]] : [u[0], u[1]]; N.vier(...e, [w[0], a0.y / 4], [w[1], b0.y / 4], [w[1], oben / 4], [w[0], oben / 4]);
  const s = Math.sign(q), A2 = quer(P, i - 1, q + s * 3.7), B2 = quer(P, i, q + s * 3.7), A1 = quer(P, i - 1, q - s * 0.18), B1 = quer(P, i, q - s * 0.18); for (const p of [A1, A2, B1, B2]) p.y = oben + 0.16; const t = s > 0 ? [A1, A2, B2, B1] : [A2, A1, B1, B2]; D.vier(...t); const u1 = A1.clone().setY(oben - 0.12), u2 = B1.clone().setY(oben - 0.12); s > 0 ? D.vier(u1, A1, B1, u2) : D.vier(u2, B1, A1, u1); } }
/** Zylinderwand von innen gesehen, Stücke dürfen fehlen */
export function schacht(N, x, z, r, y0, y1, n, ok = () => true) { for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, p = (w, y) => v3(x + Math.sin(w) * r, y, z - Math.cos(w) * r); if (!ok(p((a + b) / 2, 0))) continue; const u = r * 6.2832 / n / 4; N.vier(p(a, y0), p(b, y0), p(b, y1), p(a, y1), [i * u, y0 / 4], [(i + 1) * u, y0 / 4], [(i + 1) * u, y1 / 4], [i * u, y1 / 4]); } return N; }
/** Dachfläche links und rechts einer Strecke, die auf dem First läuft */
export function dach(N, P, innen, weit, fall, von, bis) { const S = laengen(P), a = Math.round(von * (P.length - 1)), z = Math.round(bis * (P.length - 1)); for (let i = a + 1; i <= z; i++) for (const s of [1, -1]) { const A = quer(P, i - 1, s * innen, -0.3), B = quer(P, i, s * innen, -0.3), C = quer(P, i, s * (innen + weit), -0.3 - fall), D = quer(P, i - 1, s * (innen + weit), -0.3 - fall), l = Math.hypot(weit, fall) / 3.6, u = [S[i - 1] / 3.6, S[i] / 3.6]; s > 0 ? N.vier(A, D, C, B, [u[0], l], [u[0], 0], [u[1], 0], [u[1], l]) : N.vier(D, A, B, C, [u[0], 0], [u[0], l], [u[1], l], [u[1], 0]); } return N; }
/** Wand unter der Traufe: senkrecht von der Höhe des Wegs (plus oben) bis zum Boden */
export function wandband(N, P, q, oben, von, bis, boden) { const S = laengen(P), a = Math.round(von * (P.length - 1)), z = Math.round(bis * (P.length - 1)), w = (A, B, u) => { const a0 = v3(A.x, boden(A.x, A.z) - 0.2, A.z), b0 = v3(B.x, boden(B.x, B.z) - 0.2, B.z); N.vier(a0, b0, B, A, [u[0], a0.y / 4], [u[1], b0.y / 4], [u[1], B.y / 4], [u[0], A.y / 4]); }; for (let i = a + 1; i <= z; i++) for (const s of [1, -1]) w(quer(P, i - 1, s * q, oben), quer(P, i, s * q, oben), [S[i - 1] / 4, S[i] / 4]); for (const i of [a, z]) { const A = quer(P, i, -q, oben), B = quer(P, i, q, oben), C = quer(P, i, 0, -0.5); w(A, B, [0, q / 2]); N.vier(A, B, C, C, [0, A.y / 4], [q / 2, B.y / 4], [q / 4, C.y / 4], [q / 4, C.y / 4]); } return N; }
export { clamp };
