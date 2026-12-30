// Räume des Theaters aus Flächen: Böden mit Einschnitten für die Wege, Wände, die man nur von innen sieht, Rampenmauern, Vorhangtuch.
import * as THREE from 'three';
import { v3 } from '../../kern/welt.js';
import { solid, body } from '../../kern/kulisse.js';
import { texture } from '../../kern/texturen.js';
const { hypot, sin, cos, max, min, abs } = Math;

/** Vierecke sammeln. Ecken gegen den Uhrzeigersinn, von der sichtbaren Seite aus gesehen */
export class Flaechen {
  constructor() { this.P = []; this.U = []; this.I = []; }
  vier(A, B, C, D, a, b, c, d) { const n = this.P.length / 3; this.P.push(...A, ...B, ...C, ...D); this.U.push(...a, ...b, ...c, ...d); this.I.push(n, n + 1, n + 2, n, n + 2, n + 3); }
  /** Waagerechter Boden in Zeilen: je Zeile laufen gleiche Zellen zusammen, das spart Dreiecke. offen(x, z): hier fehlt der Boden. unten: von unten gesehen (Decke) */
  boden(x0, x1, z0, z1, hoehe, offen, { m = 7, dz = 0.5, unten = false } = {}) {
    const y = typeof hoehe === 'function' ? hoehe : () => hoehe, st = 0.5; for (let z = z0; z < z1 - 1e-6; z += dz) { const e = min(z1, z + dz), c = (z + e) / 2; let a = null; const zu = b => { if (a === null) return; const ya = y(z), ye = y(e), E = [[a, ye, e], [b, ye, e], [b, ya, z], [a, ya, z]], U = E.map(p => [p[0] / m, p[2] / m]); if (unten) this.vier(E[3], E[2], E[1], E[0], U[3], U[2], U[1], U[0]); else this.vier(...E, ...U); a = null; };
      for (let x = x0; x < x1 - 1e-6; x += st) { if (offen?.(x + st / 2, c)) zu(x); else a ??= x; } zu(x1); } return this;
  }
  /** Senkrechte Wand entlang eines Zugs von Punkten [x, z]. Sichtbar von der rechten Seite in Laufrichtung */
  wand(Q, y0, y1, m = 6) { let s = 0; const f = (y, p) => typeof y === 'function' ? y(p[0], p[1]) : y; for (let i = 1; i < Q.length; i++) { const a = Q[i - 1], b = Q[i], l = hypot(b[0] - a[0], b[1] - a[1]); const A0 = f(y0, a), B0 = f(y0, b), A1 = f(y1, a), B1 = f(y1, b); this.vier([a[0], A0, a[1]], [b[0], B0, b[1]], [b[0], B1, b[1]], [a[0], A1, a[1]], [s / m, A0 / m], [(s + l) / m, B0 / m], [(s + l) / m, B1 / m], [s / m, A1 / m]); s += l; } return this; }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2)); g.setIndex(this.I); g.computeVertexNormals(); return g; }
  /** Mit gezeichneter Oberfläche. schatten: false, wenn sie keinen werfen soll */
  stoff(name, tone, o = {}) { const m = body(this.geo(), o.ton ?? 1, { uv: true, line: 0, mat: { map: texture(name, { tone, ...o.tex }), line: false, double: !!o.doppelt } }); if (o.schatten === false) m.userData.noShadow = true; return m; }
  /** Einfarbig mit Umriss, für den Stapel der festen Kulisse */
  fest(tone) { const g = this.geo(); g.deleteAttribute('uv'); return solid(g, tone); }
}
/** Punkt q Meter rechts neben einem Verlauf aus [x, y, z] */
export function neben(P, i, q) { const a = P[max(0, i - 1)], b = P[min(P.length - 1, i + 1)], dx = b[0] - a[0], dz = b[2] - a[2], l = hypot(dx, dz) || 1; return [P[i][0] - dz / l * q, P[i][1], P[i][2] + dx / l * q]; }
/** Mauern links und rechts eines Wegs, der im Boden der Höhe oben(x, z) verschwindet, dazu ein breiter Deckbalken. ok(x, z): nur hier */
export function rampe(W, D, P, oben, ok = () => true, tief = 0.1) {
  for (const s of [1, -1]) for (let i = 1; i < P.length; i++) {
    const a = neben(P, i - 1, s * 3.14), b = neben(P, i, s * 3.14), ya = oben(a[0], a[2]), yb = oben(b[0], b[2]); if ((a[1] > ya - tief && b[1] > yb - tief) || !ok(a[0], a[2]) || !ok(b[0], b[2])) continue; const u = i * 0.3, v = u + 0.3, A = [a[0], a[1] - 1, a[2]], B = [b[0], b[1] - 1, b[2]], A1 = [a[0], ya + 0.14, a[2]], B1 = [b[0], yb + 0.14, b[2]];
    if (s > 0) W.vier(B, A, A1, B1, [v, B[1] / 5], [u, A[1] / 5], [u, ya / 5], [v, yb / 5]); else W.vier(A, B, B1, A1, [u, A[1] / 5], [v, B[1] / 5], [v, yb / 5], [u, ya / 5]);
    const c = neben(P, i - 1, s * 4.1), d = neben(P, i, s * 4.1), C = [c[0], ya + 0.14, c[2]], E = [d[0], yb + 0.14, d[2]], N = [0, 0], C0 = [c[0], ya - 0.1, c[2]], E0 = [d[0], yb - 0.1, d[2]]; if (s > 0) { D.vier(C, E, B1, A1, N, N, N, N); D.vier(C0, E0, E, C, N, N, N, N); } else { D.vier(A1, B1, E, C, N, N, N, N); D.vier(E0, C0, C, E, N, N, N, N); }
  }
}
/** Schweres Tuch in Falten: b breit, h hoch, hängt von y = h bis 0, Ursprung an der Kante x = 0 */
export function tuch(b, h, falten = 14, tief = 0.7) { const n = falten * 6, g = new THREE.PlaneGeometry(b, h, n, 5), p = g.attributes.position; g.translate(b / 2, h / 2, 0); for (let i = 0; i < p.count; i++) { const u = p.getX(i) / b, v = p.getY(i) / h; p.setZ(i, tief * sin(u * falten * 6.2832) * (0.55 + 0.45 * (1 - v)) + 0.18 * sin(u * 31 + v * 3)); } g.computeVertexNormals(); return g; }
/** Zug von Punkten auf der Hufeisenform des Saals: gerade Seiten bis zM, dann halbe Ellipse */
export function hufeisen(b, zM, tief, von, schritt) { const L = []; for (let z = von; z < zM; z += schritt) L.push([b, z]); const n = 60, E = []; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI; E.push([b * cos(a), zM + tief * sin(a)]); } return [...L, ...E, ...L.map(([, z]) => [-b, z]).reverse()]; }
/** Gleichmäßig auf einem Zug verteilte Stellen: {x, z, nx, nz} mit Blick nach innen */
export function reihe(Q, breite) { const S = [0]; for (let i = 1; i < Q.length; i++) S.push(S[i - 1] + hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1])); const n = Math.floor(S.at(-1) / breite), w = S.at(-1) / n, r = []; for (let k = 0; k < n; k++) { const s = (k + 0.5) * w; let i = S.findIndex(x => x >= s); i = max(1, i); const t = (s - S[i - 1]) / (S[i] - S[i - 1] || 1), a = Q[i - 1], b = Q[i], dx = b[0] - a[0], dz = b[1] - a[1], l = hypot(dx, dz) || 1; r.push({ x: a[0] + dx * t, z: a[1] + dz * t, nx: -dz / l, nz: dx / l, w }); } return r; }
void v3; void abs;
