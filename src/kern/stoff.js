// Stoffe: feine Zeichnung auf Figuren und Händen (Nadelstreifen, Leinwand, Fell, Haut mit Adern, Verband …).
// Jeder Eckpunkt trägt im Modell die Nummer seines Stoffs. Der Ort auf dem Stoff kommt aus der Ruhehaltung, die Zeichnung klebt also
// fest auf der Figur. Mipmaps mitteln sie in der Ferne zu ruhigen Flächen.
import * as THREE from 'three';

/** Lagen: wie der Stoff um das Teil liegt. Nummer im Modell = 1 + Stoff · 6 + Lage */
export const LAGEN = ['rund', 'rumpf', 'bein', 'arm', 'flach', 'unterarm'];
/** Stoff: [Kachelgröße in m, dunkle Striche, helle Striche, Schmutz]. Auf dunklem Tuch kehrt sich die Zeichnung um. */
export const STOFFE = {
  leinen: [0.17, 0.62, 0.35, 0.5], nadel: [0.15, 0.55, 0.4, 0.35], karo: [0.13, 0.5, 0.3, 0.35], kordel: [0.12, 0.6, 0.3, 0.4], fell: [0.17, 0.78, 0.3, 0.3], haut: [0.16, 0.62, 0.25, 0.35], adern: [0.2, 0.6, 0.25, 0.3],
  leder: [0.17, 0.7, 0.35, 0.3], knochen: [0.18, 0.62, 0.2, 0.45], verband: [0.13, 0.62, 0.25, 0.6], fischgrat: [0.13, 0.55, 0.24, 0.4], strick: [0.1, 0.66, 0.3, 0.35], tuch: [0.2, 0.6, 0.3, 0.45], borsten: [0.17, 0.8, 0.25, 0.3],
  holz: [0.12, 0.6, 0.3, 0.3], stepp: [0.2, 0.62, 0.25, 0.6], damast: [0.11, 0.5, 0.26, 0.3], horn: [0.05, 0.6, 0.25, 0.3], schuppen: [0.075, 0.6, 0.3, 0.3], raute: [0.19, 0.93, 0.8, 0.4], blech: [0.12, 0.55, 0.35, 0.5],
};
const NAMEN = Object.keys(STOFFE), N = NAMEN.length, S = 512;
/** Nummer zu „stoff.lage“, zum Beispiel leinen.arm */
export function stoffNr(s) { const [a, b = 'rund'] = s.split('.'), i = NAMEN.indexOf(a), l = LAGEN.indexOf(b); if (i < 0 || l < 0) throw Error('Stoff unbekannt: ' + s); return 1 + i * 6 + l; }

// --- Zeichnen. Ton 0,5 lässt die Fläche, wie sie ist, darunter Tusche, darüber Kreide. Alles kachelt.
let zahl = 7; const f = () => { zahl = (zahl + 0x6D2B79F5) >>> 0; let t = zahl; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const r = (a, b) => a + (b - a) * f(), grau = t => { const v = Math.round(t * 255); return `rgb(${v},${v},${v})`; };
/** Weiches Rauschen, das kachelt: n Felder je Kachel, Ergebnis 0…1 */
function wolke(n) { const G = Float32Array.from({ length: n * n }, f), h = t => t * t * (3 - 2 * t), at = (i, j) => G[((j % n + n) % n) * n + (i % n + n) % n]; return (x, y) => { x = x / S * n; y = y / S * n;
  const i = Math.floor(x), j = Math.floor(y), a = h(x - i), b = h(y - j); return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b; }; }
/** Pfad an allen Kachelrändern wiederholt */
function kachel(P, w, fn) { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const [x, y] of P) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y); } for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) if (b + dx > -w && a + dx < S + w && d + dy > -w && c + dy < S + w) fn(dx, dy); }
/** Federstrich, an den Enden dünn. e: Dicke am Anfang und Ende (0…1) */
function strich(g, P, w, t, e = [0.1, 0.1]) {
  const n = P.length, L = [], R = []; for (let i = 0; i < n; i++) { const p = P[Math.max(0, i - 1)], q = P[Math.min(n - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, u = i / (n - 1), k = w / 2 * Math.min(1, u < 0.5 ? e[0] + (1 - e[0]) * u * 2.6 : e[1] + (1 - e[1]) * (1 - u) * 2.6), x = -(q[1] - p[1]) / l * k, y = (q[0] - p[0]) / l * k;
    L.push([P[i][0] + x, P[i][1] + y]); R.unshift([P[i][0] - x, P[i][1] - y]); }
  const Q = [...L, ...R]; g.fillStyle = grau(t); kachel(P, w, (dx, dy) => { g.beginPath(); Q.forEach(([x, y], i) => i ? g.lineTo(x + dx, y + dy) : g.moveTo(x + dx, y + dy)); g.fill(); });
}
const punkt = (g, x, y, a, t, b = a, w = 0) => { g.fillStyle = grau(t); kachel([[x, y]], Math.max(a, b) + 1, (dx, dy) => { g.beginPath(); g.ellipse(x + dx, y + dy, a, b, w, 0, 7); g.fill(); }); };
/** Bogen von einem Ort aus: Richtung w, Länge l, Krümmung k */
const bogen = (x, y, w, l, k = 0, n = 5) => Array.from({ length: n }, (_, i) => { const u = i / (n - 1), a = w + k * u; return [x + Math.cos(a) * l * u, y + Math.sin(a) * l * u]; });
/** Zittriger Weg */
const irr = (x, y, w, l, n, z) => { const P = [[x, y]]; for (let i = 0; i < n; i++) { w += r(-z, z); x += Math.cos(w) * l / n; y += Math.sin(w) * l / n; P.push([x, y]); } return P; };
/** Fleck mit ausgefranstem Rand: mehrere Wellen übereinander, damit keine Kreise entstehen */
const fleck = (g, x, y, a, t, z = 0.4) => {
  const n = a > 12 ? 34 : 14, W = [2, 3, 5, 8].map(h => [h, z * r(0.3, 0.75) / Math.pow(h, 0.85), r(0, 6.3)]), dr = r(0, 3.1), st = r(0.55, 0.95);
  const P = Array.from({ length: n }, (_, i) => { const w = i / n * 6.283, k = a * Math.max(0.25, W.reduce((q, [h, b, v]) => q + b * Math.sin(w * h + v), 1)), u = Math.cos(w) * k, v = Math.sin(w) * k * st; return [x + u * Math.cos(dr) - v * Math.sin(dr), y + u * Math.sin(dr) + v * Math.cos(dr)]; });
  g.fillStyle = grau(t); kachel(P, 2, (dx, dy) => { g.beginPath(); P.forEach(([u, v], i) => i ? g.lineTo(u + dx, v + dy) : g.moveTo(u + dx, v + dy)); g.fill(); });
};
/** Gewebe aus kurzen Fäden, nur stellenweise gezeichnet, dazwischen bleibt die Fläche ruhig */
const gewebe = (g, n, w, t, ab) => { const m = wolke(4), m2 = wolke(9), h = S / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = (i + 0.5) * h, y = (j + 0.5) * h, k = m(x, y) * 0.7 + m2(x, y) * 0.4 - ab; if (k < 0 || f() < 0.12) continue;
  const q = Math.min(1, 0.45 + k * 2.2) * w; if ((i + j) % 2) strich(g, [[x - h * 0.55, y + r(-0.6, 0.6)], [x + h * 0.55, y + r(-0.6, 0.6)]], q, t, [0.7, 0.7]); else strich(g, [[x + r(-0.6, 0.6), y - h * 0.55], [x + r(-0.6, 0.6), y + h * 0.55]], q, t, [0.7, 0.7]); } };
const koeper = (g, n, w, t, ab, l = 1.1) => { const m = wolke(4), h = S / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = i * h + (j % 2) * h / 2, y = j * h, k = m(x, y) - ab; if (k > 0) strich(g, [[x, y], [x + h * l * 0.5, y + h * l * 0.8]], w * Math.min(1, 0.4 + k * 2.5), t, [0.5, 0.5]); } };
const faden = (g, n, t) => { for (let i = 0; i < n; i++) strich(g, irr(r(0, S), r(0, S), r(0, 6.3), r(26, 70), 9, 0.7), 1.9, t, [0.6, 0.6]); };
const motten = (g, n) => { for (let i = 0; i < n; i++) { const x = r(0, S), y = r(0, S), a = r(3.5, 9); fleck(g, x, y, a * 1.5, 0.66, 0.7); fleck(g, x, y, a, 0.03, 0.6); for (let k = 0; k < 4; k++) strich(g, bogen(x, y, r(0, 6.3), a * r(1.4, 2.3), 0.6, 3), 1.5, 0.62); } };

const MALE = {
  leinen(g) { gewebe(g, 64, 3.1, 0.2, 0.42); for (let i = 0; i < 12; i++) { const x = r(0, S), y = r(0, S), q = f() < 0.5; strich(g, q ? [[x, y], [x + 30, y + 1], [x + r(50, 90), y]] : [[x, y], [x + 1, y + 30], [x, y + r(50, 90)]], 4.6, 0.26); } faden(g, 5, 0.18); },
  nadel(g) { koeper(g, 44, 2, 0.4, 0.55); for (let i = 0; i < 8; i++) { let y = r(0, 10); while (y < S) { const l = r(11, 19); if (f() > 0.07) strich(g, [[i * 64 + 32 + r(-0.8, 0.8), y], [i * 64 + 32 + r(-0.8, 0.8), y + l]], r(3.6, 5), 0.06, [0.7, 0.7]); y += l + 3.4; } } motten(g, 2); },
  karo(g) { const lang = (x, w, t) => { for (const q of [0, 1]) for (let y = 0; y < S; y += 64) { const P = [[x + r(-1, 1), y - 4], [x + r(-1, 1), y + 32], [x + r(-1, 1), y + 68]]; strich(g, q ? P.map(([a, b]) => [b, a]) : P, w, t, [0.9, 0.9]); } };
    for (const o of [0, 256]) { for (let k = 0; k < 7; k++) lang(o + 60 + k * 9, 3.2, 0.3); lang(o + 44, 5, 0.1); lang(o + 136, 5, 0.1); lang(o + 210, 3, 0.8); } motten(g, 2); },
  kordel(g) { const m = wolke(4); for (let i = 0; i < 32; i++) for (let j = 0; j < 16; j++) { const x = i * 16 + 8, y = j * 32, k = m(x, y); if (k < 0.27 && f() < 0.7) continue; strich(g, [[x + r(-0.5, 0.5), y - 3], [x + r(-0.5, 0.5), y + 35]], 2 + 3 * k, 0.12, [0.8, 0.8]); if (k > 0.45) strich(g, [[x + 6, y], [x + 6, y + r(12, 30)]], 1.8, 0.72); } },
  fell(g) { const m = wolke(5), d = wolke(4); for (let i = 0; i < 1000; i++) { const x = r(0, S), y = r(0, S), k = m(x, y); if (k < 0.34) continue; const w = -1.571 + (d(x, y) - 0.5) * 2.1, l = r(20, 48) * (0.6 + k * 0.6); strich(g, bogen(x, y, w, l, r(-0.5, 0.5)), r(2, 4.6), f() < 0.26 ? 0.86 : 0.06, [0.55, 0.03]); }
    for (let i = 0; i < 15; i++) { const x = r(0, S), y = r(0, S), w = -1.571 + (d(x, y) - 0.5) * 2.1; for (let k = -1; k < 2; k++) strich(g, bogen(x + k * 6, y, w + k * 0.16, r(34, 54), -k * 0.16), 3.8, 0.08, [0.7, 0.02]); } },
  haut(g) { const m = wolke(5); for (let i = 0; i < 520; i++) { const x = r(0, S), y = r(0, S); if (m(x, y) > 0.55) punkt(g, x, y, r(0.9, 2), 0.2); } for (let i = 0; i < 46; i++) { const x = r(0, S), y = r(0, S); strich(g, bogen(x, y, r(-0.4, 0.4), r(18, 54), r(-0.5, 0.5)), r(1.4, 2.6), 0.2); }
    for (let i = 0; i < 7; i++) { const x = r(0, S), y = r(0, S), a = r(3, 6.5); punkt(g, x, y, a, 0.24); punkt(g, x - a * 0.3, y - a * 0.3, a * 0.35, 0.66); if (f() < 0.6) strich(g, bogen(x, y, r(0, 6.3), r(14, 24), 0.7), 1.6, 0.05); } },
  adern(g) { const ast = (x, y, w, b, l) => { const P = irr(x, y, w, l, 8, 0.42); strich(g, P, b, 0.24, [0.95, b > 2.2 ? 0.55 : 0.05]); if (b < 1.7) return; const e = P.at(-1), v = Math.atan2(e[1] - P.at(-2)[1], e[0] - P.at(-2)[0]); ast(e[0], e[1], v + r(0.2, 0.7), b * 0.68, l * r(0.6, 0.85)); if (f() < 0.8) ast(e[0], e[1], v - r(0.25, 0.8), b * 0.58, l * r(0.5, 0.8)); };
    for (const [x, y, w] of [[60, 20, 1.3], [300, 90, 1.9], [440, 330, 1.2], [180, 340, 1.7]]) ast(x, y, w, 5.4, 82); const m = wolke(6); for (let i = 0; i < 260; i++) { const x = r(0, S), y = r(0, S); if (m(x, y) > 0.58) punkt(g, x, y, r(0.9, 1.8), 0.2); } for (let i = 0; i < 16; i++) strich(g, bogen(r(0, S), r(0, S), r(-0.4, 0.4), r(20, 46), r(-0.5, 0.5)), 1.8, 0.22); },
  leder(g) { const n = 13, h = S / n, P = Array.from({ length: n * n }, () => [r(-0.36, 0.36), r(-0.36, 0.36)]), at = (i, j) => { const q = P[(j % n) * n + i % n]; return [(i + 0.5 + q[0]) * h, (j + 0.5 + q[1]) * h]; }, m = wolke(4);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (const [a, b] of [[1, 0], [0, 1], [1, 1]]) { const p = at(i, j), q = at(i + a, j + b), k = m(p[0], p[1]); if ((a && b ? 0.3 : 0.86) < f() || k < 0.3) continue; strich(g, [p, [(p[0] + q[0]) / 2 + r(-5, 5), (p[1] + q[1]) / 2 + r(-5, 5)], q], 1.2 + 3 * k, 0.14, [0.6, 0.3]); }
    for (let i = 0; i < 9; i++) { const x = r(0, S), y = r(0, S), w = r(0, 3); for (let k = 0; k < 5; k++) strich(g, bogen(x + r(-14, 14), y + r(-14, 14), w + r(-0.15, 0.15), r(14, 44), 0.2, 3), 2, 0.84); } },
  knochen(g) { const m = wolke(5); for (let i = 0; i < 9; i++) { const P = irr(r(0, S), r(0, S), 1.57 + r(-0.6, 0.6), r(90, 210), 13, 0.75); strich(g, P, r(2, 3.6), 0.1, [0.4, 0.03]); const p = P[5 + Math.floor(f() * 5)]; strich(g, irr(p[0], p[1], r(0.2, 2.9), r(26, 60), 6, 0.7), 1.9, 0.14, [0.7, 0.03]); }
    for (let i = 0; i < 420; i++) { const x = r(0, S), y = r(0, S); if (m(x, y) > 0.6) punkt(g, x, y, r(0.9, 2.6), 0.2, r(0.9, 2.2)); } for (let i = 0; i < 44; i++) { const x = r(0, S), y = r(0, S); strich(g, bogen(x, y, 1.571 + r(-0.15, 0.15), r(18, 60), r(-0.2, 0.2)), 1.6, 0.3); } },
  verband(g) { const m = wolke(4); for (let i = 0; i < 42; i++) for (let j = 0; j < 42; j++) { const x = i * S / 42, y = j * S / 42; if (m(x, y) < 0.5) continue; strich(g, [[x, y], [x + 11, y + 2.8]], 1.5, 0.3, [0.6, 0.6]); strich(g, [[x, y], [x - 2.8, y + 11]], 1.5, 0.34, [0.6, 0.6]); } for (let k = 0; k < 5; k++) { const y0 = k * S / 5;
    for (const [o, w, t] of [[0, 5, 0.06], [9, 2, 0.32]]) { const P = Array.from({ length: 17 }, (_, i) => [i * 32, y0 + o + i * S / 5 / 16 + (i % 16 ? r(-2.6, 2.6) : 0)]); strich(g, P, w, t, [0.95, 0.95]); } for (let i = 0; i < 7; i++) { const x = r(0, S); strich(g, bogen(x, y0 + x / 5, r(1, 2.2), r(9, 24), r(-0.8, 0.8)), 1.7, 0.14, [0.7, 0.2]); } }
    for (let i = 0; i < 3; i++) { const x = r(0, S), y = r(0, S), a = r(26, 46); fleck(g, x, y, a, 0.34, 0.5); fleck(g, x, y, a * 0.9, 0.42, 0.5); } },
  fischgrat(g) { const m = wolke(4); for (let i = 0; i < 16; i++) for (let j = 0; j < 52; j++) { const x = i * 32, y = j * S / 52, k = m(x, y); if (k < 0.3 && f() < 0.75) continue; const q = i % 2 ? 1 : -1; strich(g, [[x + 2, y - 8 * q], [x + 30, y + 8 * q]], 1.5 + 2.6 * k, 0.12, [0.6, 0.6]); } motten(g, 3); },
  strick(g) { for (let i = 0; i < 20; i++) for (let j = 0; j < 22; j++) { const h = S / 20, v = S / 22, x = i * h, y = j * v; if (f() < 0.03) continue; for (const q of [1, -1]) strich(g, [[x + q * h * 0.42, y + v * 0.75], [x + q * h * 0.3, y + v * 0.2], [x + q * 1.5, y - v * 0.35]], 4.4, 0.1, [0.5, 0.4]); }
    for (let i = 0; i < 3; i++) { const x = r(0, S), y = r(0, S); fleck(g, x, y, r(9, 15), 0.02, 0.6); faden(g, 2, 0.2); } },
  tuch(g) { koeper(g, 52, 2, 0.24, 0.5); motten(g, 5); faden(g, 6, 0.16); for (let i = 0; i < 70; i++) punkt(g, r(0, S), r(0, S), r(0.8, 1.7), 0.12); for (let i = 0; i < 10; i++) { const x = r(0, S), y = r(0, S); strich(g, bogen(x, y, r(1.1, 2), r(50, 110), r(-0.5, 0.5), 7), 2.6, 0.2); } },
  borsten(g) { const m = wolke(4); for (let i = 0; i < 620; i++) { const x = r(0, S), y = r(0, S), k = m(x, y); if (k < 0.42) continue; strich(g, bogen(x, y, -1.571 + r(-0.7, 0.7), r(8, 19), r(-0.6, 0.6), 3), r(1.6, 2.7), 0.03, [0.9, 0.05]); } for (let i = 0; i < 22; i++) strich(g, bogen(r(0, S), r(0, S), r(-0.4, 0.4), r(22, 60), r(-0.5, 0.5)), r(1.6, 2.6), 0.2);
    for (let i = 0; i < 9; i++) { const x = r(0, S), y = r(0, S); punkt(g, x, y, r(3, 5), 0.25); } },
  holz(g) { for (let i = 0; i < 26; i++) { const x = i * S / 26 + r(-4, 4), a = r(3, 9), p = r(0, 6.3); strich(g, Array.from({ length: 17 }, (_, k) => [x + a * Math.sin(k / 16 * 6.283 + p), k * 32]), r(1.4, 4), 0.14, [0.9, 0.9]); } for (let i = 0; i < 3; i++) { const x = r(0, S), y = r(0, S); for (let k = 3; k; k--) punkt(g, x, y, 5 * k, k % 2 ? 0.1 : 0.45, 10 * k); } },
  stepp(g) { gewebe(g, 74, 2.3, 0.26, 0.52); for (let i = 0; i < 4; i++) { const x = i * 128 + 64; for (let y = 0; y < S; y += 25.6) { if (f() < 0.04) continue; strich(g, [[x + r(-1, 1), y], [x + r(-1, 1), y + 17]], 5, 0.04, [0.8, 0.8]);
    for (const q of [1, -1]) if (f() < 0.55) strich(g, bogen(x + q * 5, y + 20, q > 0 ? r(-0.3, 0.5) : 3.14 + r(-0.5, 0.3), r(10, 32), 0.3 * q), 2.2, 0.2, [0.9, 0.03]); } } faden(g, 6, 0.14); for (let i = 0; i < 2; i++) { const x = r(0, S), y = r(0, S); fleck(g, x, y, r(24, 44), 0.38, 0.5); } },
  damast(g) { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = i * 128 + (j % 2) * 64, y = j * 128; for (const a of [1, -1]) strich(g, [[x - 64 * a, y], [x - 58 * a, y + 32], [x - 32 * a, y + 64], [x - 6 * a, y + 96], [x, y + 128]], 2.6, 0.2, [0.9, 0.9]);
    for (let k = 0; k < 8; k++) { const w = k * 0.785; strich(g, bogen(x + Math.cos(w) * 5, y + Math.sin(w) * 5, w, k % 2 ? 15 : 29, k % 2 ? 0.5 : 0, 5), k % 2 ? 5 : 8.5, 0.08, [0.2, 0.05]); } punkt(g, x, y, 4, 0.1);
    for (const q of [1, -1]) { strich(g, bogen(x + 40 * q, y + 14, 1.57, 24, 2.2 * q, 7), 3, 0.14); strich(g, bogen(x + 40 * q, y - 14, -1.57, 24, -2.2 * q, 7), 3, 0.14); } } },
  horn(g) { for (let i = 0; i < 46; i++) { const x = r(0, S), y = r(0, S); strich(g, bogen(x, y, 1.571 + r(-0.12, 0.12), r(60, 210), r(-0.2, 0.2)), r(2, 6), f() < 0.25 ? 0.8 : 0.16); } for (let i = 0; i < 6; i++) strich(g, bogen(r(0, S), r(0, S), r(-0.3, 0.3), r(60, 130), 0.4), 5, 0.1); },
  schuppen(g) { const m = wolke(4); for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { const x = i * 32 + (j % 2) * 16, y = j * 32, k = m(x, y); strich(g, Array.from({ length: 6 }, (_, q) => { const a = Math.PI * q / 5; return [x - Math.cos(a) * 17, y - Math.sin(a) * 17]; }), 2.4 + 3.4 * k, 0.1, [0.5, 0.5]);
    if (k > 0.55) strich(g, [[x, y - 6], [x, y - 13]], 2, 0.2); } for (let i = 0; i < 40; i++) strich(g, bogen(r(0, S), r(0, S), -1.57 + r(-0.5, 0.5), r(18, 34), 0.3, 3), 1.8, 0.05); },
  raute(g) { for (const [x, y] of [[128, 128], [384, 384]]) { const P = [[x, y - 128], [x + 126, y], [x, y + 128], [x - 126, y]]; g.fillStyle = grau(0.02); kachel(P, 2, (dx, dy) => { g.beginPath(); P.forEach(([u, v], i) => i ? g.lineTo(u + dx, v + dy) : g.moveTo(u + dx, v + dy)); g.fill(); }); P.forEach((p, i) => { const q = P[(i + 1) % 4];
    for (let k = 0; k < 9; k++) { const u = (k + 0.5) / 9, a = p[0] + (q[0] - p[0]) * u, b = p[1] + (q[1] - p[1]) * u; strich(g, [[a - 7, b], [a + 7, b + r(-2, 2)]], 3, k % 2 ? 0.62 : 0.3, [0.5, 0.5]); } }); } motten(g, 3); faden(g, 5, 0.3); },
  blech(g) { for (let i = 0; i < 60; i++) { const w = r(-0.5, 0.9); strich(g, bogen(r(0, S), r(0, S), w, r(30, 150), r(-0.12, 0.12)), r(1.3, 2.8), f() < 0.5 ? 0.2 : 0.86); } for (let i = 0; i < 9; i++) { const x = r(0, S), y = r(0, S), a = r(8, 26); fleck(g, x, y, a, 0.26, 0.8); fleck(g, x + 2, y + 2, a * 0.55, 0.1, 0.8); }
    for (let i = 0; i < 120; i++) punkt(g, r(0, S), r(0, S), r(0.8, 2.4), 0.18); },
};
/** Große Flecken über allem, damit sich kein Muster sichtbar wiederholt */
function schmutz(g) { const m = wolke(3); for (let i = 0; i < 13; i++) { const x = r(0, S), y = r(0, S), a = r(14, 46) * (0.6 + m(x, y)); fleck(g, x, y, a, 0.4, 0.62); fleck(g, x + r(-6, 6), y + r(-6, 6), a * 0.55, 0.3, 0.7);
  for (let k = 0; k < 4; k++) punkt(g, x + r(-1.7, 1.7) * a, y + r(-1.7, 1.7) * a, r(1.5, 5), 0.3); } for (let i = 0; i < 9; i++) { const x = r(0, S), y = r(0, S); strich(g, bogen(x, y, -1.571 + r(-0.1, 0.1), r(50, 130), 0, 6), r(4, 9), 0.33, [0.9, 0.3]); } for (let i = 0; i < 10; i++) { const x = r(0, S), y = r(0, S), w = r(0, 3);
  for (let k = 0; k < 4; k++) strich(g, bogen(x, y + k * 7, w, r(30, 80), 0.2), 3, 0.4); } }

let karte = null; const uA = { value: Array.from({ length: N }, (_, i) => new THREE.Vector4(...STOFFE[NAMEN[i]])) }, uK = { value: null };
/** Alle Zeichnungen einmal malen, erst wenn die erste Figur sie braucht */
function malen() {
  if (karte) return; const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d', { willReadFrequently: true }), D = new Uint8Array(S * S * (N + 1));
  [...NAMEN.map(n => MALE[n]), schmutz].forEach((fn, i) => { zahl = 4711 + i * 977; g.fillStyle = grau(0.5); g.fillRect(0, 0, S, S); fn(g); const d = g.getImageData(0, 0, S, S).data, o = i * S * S; for (let k = 0; k < S * S; k++) D[o + k] = d[k * 4]; });
  karte = new THREE.DataArrayTexture(D, S, S, N + 1); karte.format = THREE.RedFormat; karte.wrapS = karte.wrapT = THREE.RepeatWrapping; karte.minFilter = THREE.LinearMipmapLinearFilter; karte.magFilter = THREE.LinearFilter; karte.generateMipmaps = true; karte.anisotropy = 4; karte.needsUpdate = true; uK.value = karte;
}

const VS0 = 'varying vec3 vN, vW;', VS1 = 'vN = mat3(m) * n;', FS0 = 'varying vec3 vN, vW;', FS1 = 'tone *= uTint;';
const KOPF_V = /* glsl */`varying vec3 vN, vW, vR, vRn;
flat varying vec4 vStA; flat varying vec2 vStB;
uniform vec4 uStoffe[${N}];`;
const RUMPF_V = /* glsl */`vN = mat3(m) * n;
  vR = position; vRn = aN.xyz; vStA = vec4(0.0); vStB = vec2(-1.0, 0.0);
  int stArt = int(floor(aC.w * 255.0 + 0.5)), stNr = stArt == 1 || stArt == 3 ? 0 : int(floor(aN.w * 127.0 + 0.5));
  if (stNr > 0) { int s = (stNr - 1) / 6; vStA = uStoffe[s]; vStB = vec2(float(stNr - 1 - s * 6), float(s) + 0.25); if (aC.r < 0.36) vStA.y = -vStA.y; }`;
const KOPF_F = /* glsl */`varying vec3 vN, vW, vR, vRn;
flat varying vec4 vStA; flat varying vec2 vStB;
precision highp sampler2DArray;
uniform sampler2DArray uStoff;
float kreide(float t, float m, float dunkel, float hell) { m = (m - 0.5) * 2.0; if (dunkel < 0.0) m = -m; return m < 0.0 ? t * (1.0 + m * abs(dunkel)) : t + (1.0 - t) * m * hell; }
float stoff(float t) {
  float lage = vStB.x, z = floor(vStB.y), w = vStA.x, m; vec3 p = vR, a = dFdx(vR), b = dFdy(vR);
  if (lage < 0.5) { // rundum: drei Seiten, weich überblendet
    vec3 g = pow(abs(normalize(vRn)), vec3(5.0)); g /= g.x + g.y + g.z; m = 0.0;
    if (g.x > 0.03) m += g.x * textureGrad(uStoff, vec3(p.zy / w, z), a.zy / w, b.zy / w).r; else m += g.x * 0.5;
    if (g.y > 0.03) m += g.y * textureGrad(uStoff, vec3(p.xz / w + 0.37, z), a.xz / w, b.xz / w).r; else m += g.y * 0.5;
    if (g.z > 0.03) m += g.z * textureGrad(uStoff, vec3(p.xy / w + 0.71, z), a.xy / w, b.xy / w).r; else m += g.z * 0.5;
  } else if (lage > 3.5 && lage < 4.5) m = textureGrad(uStoff, vec3(p.xy / w, z), a.xy / w, b.xy / w).r;
  else { // um eine Achse gewickelt: Rumpf, Bein, Arm oder Unterarm
    float um = 0.62;
    if (lage > 4.5) { p = p.xzy; a = a.xzy; b = b.xzy; um = 0.23; }
    else if (lage > 1.5) { float s = p.x < 0.0 ? -1.0 : 1.0; p.x *= s; a.x *= s; b.x *= s; if (lage < 2.5) { p.x -= 0.08; um = 0.27; } else { p.xy -= vec2(0.145, 1.375); mat2 q = mat2(0.70711, 0.70711, 0.70711, -0.70711); p.xy = q * p.xy; a.xy = q * a.xy; b.xy = q * b.xy; p.y = -p.y; a.y = -a.y; b.y = -b.y; um = 0.22; } }
    float n = max(1.0, floor(um / w + 0.5)) / 6.283185, r = max(dot(p.xz, p.xz), 1e-5);
    m = textureGrad(uStoff, vec3(atan(p.x, p.z) * n, p.y / w, z), vec2((p.z * a.x - p.x * a.z) / r * n, a.y / w), vec2((p.z * b.x - p.x * b.z) / r * n, b.y / w)).r;
  }
  t = kreide(t, m, vStA.y, vStA.z); vec2 q = vec2(vR.x + vR.z * 0.7, vR.y) * 1.45;
  return kreide(t, texture(uStoff, vec3(q, ${N}.0)).r, vStA.w * sign(vStA.y), vStA.w * 0.3);
}`;
/** Ein eigenes Tusche-Material um die Stoffe erweitern. Passt der Shader nicht mehr dazu, bleibt es, wie es ist. */
export function mitStoff(mat) {
  if (!mat.vertexShader.includes(VS0) || !mat.vertexShader.includes(VS1) || !mat.fragmentShader.includes(FS0) || !mat.fragmentShader.includes(FS1)) { console.warn('Stoffe passen nicht zum Tusche-Shader'); return mat; }
  malen(); mat.vertexShader = mat.vertexShader.replace(VS0, KOPF_V).replace(VS1, RUMPF_V); mat.fragmentShader = mat.fragmentShader.replace(FS0, KOPF_F).replace(FS1, 'if (vStB.x > -0.5) tone = stoff(tone);\n  ' + FS1);
  mat.uniforms.uStoff = uK; mat.uniforms.uStoffe = uA; mat.needsUpdate = true; return mat;
}
/** Malt eine Zeichnung auf eine Leinwand (nur zum Ansehen) */
export function probe(name, g) { zahl = 4711 + (name === 'schmutz' ? N : NAMEN.indexOf(name)) * 977; g.fillStyle = grau(0.5); g.fillRect(0, 0, S, S); (MALE[name] ?? schmutz)(g); }
