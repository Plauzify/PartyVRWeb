// Wegenetz des Walfriedhofs: Ufer, sechs Wege über dünnes Eis, Knochenbrücke, Gletscherspalte, Klippe und das Deck des zerdrückten Fängers.
// −z ist Norden. Auf dem Eis gilt y = 0,16, die Bucht liegt in der Mitte.
import { clamp, lerp, v3 } from '../../kern/welt.js';
const { sin, cos, PI, hypot, atan2, max, min, round, sqrt } = Math;
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

export const EIS = 0.16, DECK = 8.2, KLIPPE = 11.4, SPALTE = -4.8, INSEL = 0.5, TERRASSE = 1.9;
/** Bucht mit dünnem Eis: Mitte und Halbmesser */
export const BUCHT = [-2, 1], BR = 31;
/** Schiffsachse: Bug im Nordosten, Heck am Rand der Bucht. Mitte, Richtung zum Bug, Drehung für Modelle (+z zeigt zum Bug) */
export const BUG = [63, -20], HECK = [35, 20], SCHIFF = [49, 0], SR = atan2(BUG[0] - HECK[0], BUG[1] - HECK[1]);
/** Ort am Schiff: l nach vorn, q nach Steuerbord (rechts, von oben gesehen in Fahrtrichtung Bug) */
export const amSchiff = (l, q, y = DECK) => [SCHIFF[0] + sin(SR) * l - cos(SR) * q, y, SCHIFF[1] + cos(SR) * l + sin(SR) * q];
export const TURM = [-50, -60], GERIPPE = [[-42.5, 30], [-49, 18], [-51.5, 3], [-46.5, -11]];

/** Glatter Verlauf durch Punkte ohne three */
function glatt(P, n = 9) { const r = []; for (let i = 0; i < P.length - 1; i++) { const a = P[max(0, i - 1)], b = P[i], c = P[i + 1], d = P[min(P.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n; r.push([0, 1, 2].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3))); } } r.push(P.at(-1)); return r; }
/** Rampe durch die Punkte P (Ort mit Höhe, [x, z] …, Ort mit Höhe): gleichmäßige Steigung, an den Enden ein Stück eben */
function steig(P, e = 6) { const y0 = P[0][1], y1 = P.at(-1)[1], L = glatt(P.map(p => p.length > 2 ? p : [p[0], 0, p[1]]), 24), S = [0]; for (let i = 1; i < L.length; i++) S.push(S[i - 1] + hypot(L[i][0] - L[i - 1][0], L[i][2] - L[i - 1][2])); const l = S.at(-1), n = round(l / 5.5), r = []; for (let k = 1; k < n; k++) { const q = l * k / n, i = min(L.length - 2, S.findIndex((x, j) => S[j + 1] >= q)), t = (q - S[i]) / (S[i + 1] - S[i] || 1); r.push([lerp(L[i][0], L[i + 1][0], t), lerp(y0, y1, weich(clamp((q - e) / (l - 2 * e)))), lerp(L[i][2], L[i + 1][2], t)]); } return r; }
/** Hinab bis auf y und wieder hinauf */
function tal(P, y) { const m = steig([[...P[0]], ...P.slice(1, -1), [P.at(-1)[0], 1, P.at(-1)[2]]].map((p, i) => i ? p : [p[0], 0, p[2]]), 0), n = m.length + 1; return m.map((p, i) => { const k = (i + 1) / n, e = min(k, 1 - k) * 2; return [p[0], lerp(P[0][1], y, weich(clamp((e - 0.12) / 0.78))), p[2]]; }); }
/** Fast gerade Rampe mit weichem Anfang und Ende */
function weich(t) { return lerp(t, t * t * (3 - 2 * t), 0.3); }

const K = { A: [12, EIS, 58], B: [-2, EIS, 36], C: [-41, EIS, 32], D: [-43, EIS, -15], L: [-41, KLIPPE, -48], T: [1, TERRASSE, -54], N: [-16, EIS, -31], M: [0, INSEL, 2], E: [31, EIS, -6], G: [42, EIS, -46], V: [BUG[0], DECK, BUG[1]], H: [HECK[0], DECK, HECK[1]], O: [66, EIS, 17] };
export const KNOTEN = K;
export const STEIN = ['walfriedhof_pfad', 0.92], HOLZ = ['walfriedhof_planken', 0.8], KNOCHEN = ['walfriedhof_wirbel', 0.95], SPALT = ['walfriedhof_pfad', 0.7];
/** Die Spalte als Linie, auch für Gelände und Wände */
export const SPALTENWEG = [K.N, ...tal([K.N, [-3, -36.5], [12, -39], [27, -42], K.G], SPALTE), K.G];
const eis = (von, nach, punkte, name) => ({ von, nach, punkte: punkte.map(([x, z]) => [x, EIS, z]), name, frei: true, eigen: true, breite: 6, rand: false, stuetze: false });
const hoch = (von, nach, P, name, o = {}) => ({ von, nach, punkte: steig([K[von], ...P, K[nach]], o.e), name, frei: true, stuetze: 'wf_bock', rand: 'wf_reling', randschritt: 2, stoff: HOLZ, ...o });
export const WEGE = [
  { von: 'A', nach: 'B', punkte: [[6, 47]], name: 'Durch den Hafen' },
  { von: 'B', nach: 'C', punkte: [[-13, 42.5], [-28, 41.5]], name: 'Am Südufer entlang' },
  eis('B', 'M', [[-4, 19]], 'Geradeaus über das Eis'),
  eis('C', 'M', [[-25, 21], [-12, 10]], 'Quer über die Bucht'),
  { von: 'C', nach: 'D', punkte: GERIPPE, name: 'Durch die Rippenkathedrale', stoff: KNOCHEN },
  { von: 'D', nach: 'N', punkte: [[-31, -25]], name: 'Am Westufer' },
  { von: 'D', nach: 'L', punkte: steig([K.D, [-55, -18], [-66, -29], [-64, -45], [-53, -50], K.L]), name: 'Hinauf zum Leuchtturm' },
  { von: 'L', nach: 'T', punkte: steig([K.L, [-33, -59.5], [-20, -66], [-6, -65.5], K.T]), name: 'Hinab zur Trankocherei' },
  { von: 'T', nach: 'G', punkte: steig([K.T, [15, -62], [31, -60], K.G]), name: 'Unter der Gletscherwand' },
  { von: 'T', nach: 'N', punkte: steig([K.T, [-10, -47], K.N], 4), name: 'Zurück ans Nordufer' },
  { von: 'N', nach: 'G', punkte: SPALTENWEG.slice(1, -1), name: 'Durch die Gletscherspalte', stoff: SPALT },
  eis('N', 'E', [[-1, -23.5], [16, -17]], 'Nordbogen über das Eis'),
  eis('M', 'N', [[-10.5, -13]], 'Nordwärts über das Eis'),
  hoch('M', 'T', [[5.5, -12], [6.5, -28], [5, -42]], 'Über die Wirbelbrücke', { punkte: [[3.4, 2.4, -8.6], [6.2, 4.9, -20], [6.8, 5.7, -30], [5.6, 4.3, -41.5]], stoff: KNOCHEN, stuetze: false, rand: false }),
  eis('M', 'E', [[15, 1]], 'Ostwärts über das Eis'),
  { von: 'E', nach: 'O', punkte: [[39, -5.5], [49, 0], [58, 7]], name: 'Durch den geborstenen Rumpf' },
  { von: 'O', nach: 'A', punkte: [[66.5, 32], [56, 46], [37, 57]], name: 'Hinter dem Wrack zum Hafen' },
  eis('E', 'B', [[24, 12], [13, 25]], 'Heimwärts über das Eis'),
  { von: 'G', nach: 'E', punkte: [[42, -32], [36.5, -18]], name: 'Am Ostufer' },
  hoch('G', 'V', [[55, -55], [70, -49], [73, -34]], 'Die Gangway zum Bug'),
  { von: 'V', nach: 'H', punkte: [[...amSchiff(12, 0.4)], [...amSchiff(0, 0)], [...amSchiff(-12, -0.4)]], name: 'Über das Fangdeck', frei: true, stoff: HOLZ, rand: false, stuetze: false },
  hoch('H', 'A', [[33, 34], [25, 47]], 'Das Fallreep zum Hafen', { e: 4 }),
];
/** Die sechs Wege über dünnes Eis */
export const DUENN = ['B-M', 'C-M', 'M-N', 'M-E', 'N-E', 'E-B'];

// --- Gelände ---
const linie = P => { const L = []; for (let i = 0; i < P.length - 1; i++) L.push([P[i], P[i + 1]]); return L; };
const SP = linie(glatt(SPALTENWEG, 3));
/** Nächster Punkt der Spalte: {d, y, t} */
export function spalte(x, z) { let b = null; SP.forEach(([p, q], i) => { const ux = q[0] - p[0], uz = q[2] - p[2], t = clamp(((x - p[0]) * ux + (z - p[2]) * uz) / (ux * ux + uz * uz || 1)), d = hypot(p[0] + ux * t - x, p[2] + uz * t - z); if (!b || d < b.d) b = { d, y: lerp(p[1], q[1], t), t: (i + t) / SP.length }; }); return b; }
/** Ufer der Bucht: Halbmesser in Richtung a, leicht unregelmäßig */
export const ufer = a => BR + 1.2 * sin(a * 3 + 1) + 0.8 * sin(a * 5 + 2.2);
export const inBucht = (x, z, m = 0) => hypot(x - BUCHT[0], z - BUCHT[1]) < ufer(atan2(z - BUCHT[1], x - BUCHT[0])) + m;
const huegel = (x, z, a, b) => sin(x * 0.061 + a) * cos(z * 0.052 + b);
export function land(x, z) {
  const R = hypot(x, z), rb = hypot(x - BUCHT[0], z - BUCHT[1]), u = ufer(atan2(z - BUCHT[1], x - BUCHT[0]));
  let y = 0.35 * huegel(x, z, 0.4, 1.1) * sm(u + 2, u + 14, rb) + 0.12 * sin(x * 0.31 + 1) * sin(z * 0.27) * sm(u + 3, u + 9, rb);
  y += max(0, R - 78) * 0.16; // außen steigt das Packeis an
  // Klippe mit dem Leuchtturm: Rücken aus Fels, oben flach
  const k = min(hypot((x + 50) / 1.15, z + 58), hypot(x + 38, (z + 58) * 1.1) + 1), kl = 1 - sm(9, 22, k + 1.6 * sin(atan2(z + 58, x + 50) * 5)); y = max(y, KLIPPE * kl ** 0.75 - 0.16);
  // Rücken von der Klippe zur Trankocherei
  const t = clamp((x + 34) / 34), rz = -66 - 2 * sin(t * PI), rd = Math.abs(z - rz); if (x > -40 && x < 8) y = max(y, lerp(KLIPPE, TERRASSE, t) * (1 - sm(5, 15, rd)) - 0.2);
  const td = hypot(x - 1, z + 56); y = max(y, (TERRASSE - 0.16) * (1 - sm(9, 17, td)));
  if (rb < u + 3) y = lerp(-2.6, y, sm(u - 2.4, u + 1.6, rb));
  const im = hypot(x - K.M[0], z - K.M[2]); if (im < 11) y = max(y, lerp(INSEL - 0.17, -0.5, sm(5, 10, im + 0.7 * sin(atan2(z - 2, x) * 4 + 1)))); // Schneeinsel
  const s = spalte(x, z); if (s.y < -0.4 && s.d < 9) y = min(y, lerp(s.y - 0.35, y, sm(3.7, 6.2, s.d)));
  return y - max(0, R - 107) * 12; // dahinter ist die Welt zu Ende
}
/** Liegt hier begehbares Eis oder die Insel? Höhe oder null */
export function eisflaeche(x, z) { return inBucht(x, z, 1.5) ? 0 : null; }
export { sm, v3, cos };
