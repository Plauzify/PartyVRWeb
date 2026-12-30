// Wegenetz der Uhrwerk-Kathedrale: Orte, Wege, Zeiger, Zahnradbrücken, Rutschen und das Gelände mit Krypta.
// Stunden laufen von oben gesehen im Uhrzeigersinn, zwölf Uhr liegt bei −z (Chor und Turm).
import { v3, clamp, lerp } from '../../kern/welt.js';
const { sin, cos, PI, hypot, round, floor } = Math;

export const NY = 3.6, RY = 0.16, BY = 6.2, KY = -5.6, KB = -8; // Nabe, Ring, Balkon, Kryptawege, Kryptaboden
export const R = 25, RB = 26.5, RAD_X = 10.5, RAD_R = 8.5; // Ring, Balkone, Mitte und Halbmesser der beiden großen Zahnräder
export const PENDEL_Z = 50, SCHACHT = [-25, -39]; // Pendel im Langhaus, Aufzugsschacht
/** Punkt am Zifferblatt: Stunde (auch gebrochen), Abstand, Höhe */
export const pol = (h, r, y) => [sin(h * PI / 6) * r, y, -cos(h * PI / 6) * r];
export const RINGE = [12, 2, 4, 6, 8, 10];
/** Steht der Zeiger auf einem Balkon? Um zwölf hebt er sich über den Minutenzeiger */
export const balkon = h => h % 2 === 1 || h === 12;

/** Glatter Verlauf durch Punkte, wie ihn die Bahn auch rechnet, nur feiner und ohne three */
function glatt(P, n = 9) { const r = []; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n; r.push([0, 1, 2].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3))); } } r.push(P.at(-1)); return r; }
/** Rampe durch die Punkte P (Knoten, [x, z] …, Knoten): gleichmäßige Steigung, an beiden Enden 6 m eben. Ergebnis: Zwischenpunkte alle paar Meter */
function steig(P) { const y0 = P[0][1], y1 = P.at(-1)[1], L = glatt(P.map(p => p.length > 2 ? p : [p[0], 0, p[1]]), 24), S = [0]; for (let i = 1; i < L.length; i++) S.push(S[i - 1] + hypot(L[i][0] - L[i - 1][0], L[i][2] - L[i - 1][2])); const l = S.at(-1), n = round(l / 5.5), r = []; for (let k = 1; k < n; k++) { const q = l * k / n, i = Math.min(L.length - 2, S.findIndex((x, j) => S[j + 1] >= q)), t = (q - S[i]) / (S[i + 1] - S[i] || 1); r.push([lerp(L[i][0], L[i + 1][0], t), lerp(y0, y1, clamp((q - 6) / (l - 12))), lerp(L[i][2], L[i + 1][2], t)]); } return r; }
const ring = {}; for (const h of RINGE) ring['R' + h] = pol(h, R, RY);
const PA = [0, RY, 65], PE = [-36, 7.2, 30], PG = [-34, 17, -40], PW = [-60, RY, 5], PC = [0, RY, -58], PO = [60, RY, 4], P2 = [0, KY, -9.5], P4 = [23.5, KY, 0];
export const KNOTEN = { A: PA, E: PE, G: PG, W: PW, C: PC, O: PO, ...ring, N: [0, NY, 0], Z: pol(9, RB, BY), K2: P2, K3: [0, KY, 9.5], K4: P4 };
/** Zwischenpunkte der Rutsche vom Balkon h bis zur nächsten Einmündung. Vor zwölf Uhr macht sie eine Kehre */
export const rutsche = h => h === 12 ? [[-0.5, 5.6, -34], [3, 4.6, -41], [10, 3, -40.5], [12, 1.5, -33]] : [pol(h + 0.12, 32.3, 5.6), pol(h + 0.44, 35.6, 3.8), pol(h + 0.78, 33.4, 1.4)];
const S = { boden: ['uhrwerk_strasse', 0.95], steg: ['uhrwerk_steg', 0.8], gruft: ['uhrwerk_strasse', 0.62], dach: ['uhrwerk_schiefer', 0.8] };
const frei = (von, nach, punkte, name, o = {}) => ({ von, nach, punkte, name, frei: true, stoff: S.boden, stuetze: false, ...o });
const RW = steig([PW, [-48, 3.2], [-34, 1], [-20, KY, 0]]);
export const RAMPE_W = [PW, ...RW, [-20, KY, 0]], RAMPE_O = [P4, ...steig([P4, [36, 0.6], [49, 2], PO]), PO], RAMPE_C = [P2, ...steig([P2, [-9, -18.5], [-17, -32], [-15.5, -45], [-7, -53.5], PC]), PC];
export const WEGE = [
  frei('A', 'R6', [[-3, RY, 52], [-3, RY, 38]], 'Durch das Langhaus'),
  frei('W', 'E', steig([PW, [-66, 16], [-62, 30], [-49, 36], PE]), 'Auf die Empore', { stoff: S.steg, rand: false, stuetze: 'uw_stuetze' }),
  frei('E', 'A', steig([PE, [-37, 46], [-28, 59], [-13, 66], PA]), 'Die Treppe zum Portal', { stoff: S.steg, rand: false, stuetze: 'uw_stuetze' }),
  frei('E', 'G', steig([PE, [-40, 14], [-44.5, -5], [-42, -24], PG]), 'Hinauf in den Glockenstuhl', { stoff: S.steg, rand: false, stuetze: 'uw_stuetze' }),
  frei('G', 'W', steig([PG, [-44, -50], [-58, -45], [-66, -28], [-66, -10], PW]), 'Über das Dach', { stoff: S.dach, stuetze: 'uw_stuetze' }),
  ...RINGE.map((h, i) => { const n = RINGE[(i + 1) % 6]; return frei('R' + h, 'R' + n, [0.5, 1, 1.5].map(q => pol(h % 12 + q, R, RY)), ['Der Ring, zwölf bis zwei', 'Der Ring, zwei bis vier', 'Der Ring, vier bis sechs', 'Der Ring, sechs bis acht', 'Der Ring, acht bis zehn', 'Der Ring, zehn bis zwölf'][i]); }),
  frei('R8', 'W', [[-36, RY, 16], [-49, RY, 13]], 'Zum Beinhaus'),
  frei('R10', 'C', [[-30, RY, -24], [-32.5, RY, -38], [-24, RY, -51.5], [-12, RY, -58.5]], 'Hinter dem Turm zum Chor'),
  frei('R12', 'N', [pol(0, 12, 2)], 'Über den Minutenzeiger zur Nabe', { eigen: true, breite: 4.6 }),
  frei('N', 'R10', [pol(10, 13, 2)], 'Über den Stundenzeiger', { eigen: true, breite: 5, id: 'ZEIGER' }),
  frei('Z', 'R10', rutsche(9), 'Die Rutsche', { eigen: true, breite: 4.2, id: 'RUTSCHE' }),
  frei('C', 'R2', [[13, RY, -54], [26, RY, -42.5], [35.5, RY, -27], [32.5, RY, -16.5]], 'Durch den Chor zurück'),
  frei('R2', 'O', [[36, RY, -10], [50, RY, -5]], 'Zur Orgel'),
  frei('O', 'A', [[54, RY, 20], [40, RY, 38], [21, RY, 55]], 'Durch das Seitenschiff'),
  frei('O', 'R4', [[49, RY, 15], [35, RY, 20]], 'Zurück zum Ring'),
  frei('W', 'K2', [...RAMPE_W.slice(1), [-RAD_X, KY, 0]], 'Hinab in die Krypta', { eigen: true, breite: 5, id: 'GRUFT' }),
  frei('K3', 'K4', [[RAD_X, KY, 0]], 'Über das zweite Rad', { eigen: true, breite: 5, id: 'RAD2' }),
  frei('K2', 'C', RAMPE_C.slice(1, -1), 'Aufstieg zum Chor', { stoff: S.gruft }),
  frei('K4', 'O', RAMPE_O.slice(1, -1), 'Aufstieg zur Orgel', { stoff: S.gruft }),
];

/** Ende des Zeigers bei Stunde h (gebrochen: dazwischen gleitend): Abstand und Höhe */
export function spitze(h) { const a = ((floor(h) - 1) % 12 + 12) % 12 + 1, b = a % 12 + 1, k = h - floor(h), f = x => balkon(x) ? [RB, BY] : [R, RY], p = f(a), q = f(b); return [lerp(p[0], q[0], k), lerp(p[1], q[1], k)]; }
/** Verlauf des Stundenzeigers als gerader Balken zwischen Nabe und Rand */
export function zeigerPunkte(h, n = 18) { const [r, y] = spitze(h); return Array.from({ length: n + 1 }, (_, i) => { const q = r * i / n; return v3(...pol(h, q, lerp(NY, y, clamp((q - 4.4) / (r - 8.8))))); }); }
/** Rutsche mit gleichmäßigem Gefälle: bekommt die Punkte der Bahn und setzt nur die Höhen */
export function gefaelle(pts) { const S = [0]; for (let i = 1; i < pts.length; i++) S.push(S[i - 1] + hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z)); const l = S.at(-1), a = pts[0].y, b = pts.at(-1).y; pts.forEach((p, i) => { const t = clamp((S[i] - 3.4) / (l - 7.6)); p.y = lerp(a, b, lerp(t, t * t * (3 - 2 * t), 0.35)); }); return pts; }
export const minutenPunkte = (n = 18) => Array.from({ length: n + 1 }, (_, i) => { const q = R * (1 - i / n); return v3(...pol(0, q, lerp(NY, RY, clamp((q - 4.4) / (R - 8.8))))); });
/** Zwischenpunkte der Rutsche vom Balkon h bis zur nächsten Einmündung */
export const rutschZiel = h => h === 12 ? 'R12' : 'R' + (h % 12 + 1);
/** Winkel eines Zahnradarms: 0 zeigt auf das eine Ziel, 1 auf das andere. Ergebnis: Punkte ab der Radmitte */
const ARM = Math.atan2(9.5, RAD_X), LARM = hypot(9.5, RAD_X);
export const armWinkel = (rad, k) => rad === 1 ? lerp(-ARM, ARM, k) : lerp(0, PI + ARM, k); // Drehung um −y ab +x
export function armPunkte(rad, k) { const a = rad === 1 ? armWinkel(1, k) : -armWinkel(2, k) , c = rad === 1 ? -RAD_X : RAD_X, l = rad === 1 ? LARM : lerp(23.5 - RAD_X, LARM, k); return [c + cos(a) * l, KY, sin(a) * l]; }
/** Wohin die beiden Räder zur Stunde h weisen. Sie legen um, wenn der Zeiger drei, sechs, neun und zwölf erreicht */
export const rad1 = h => floor(h % 12 / 3) % 2; // 0: Aufstieg zum Chor, 1: hinüber zum zweiten Rad
export const rad2 = h => floor(h % 12 / 6) % 2; // 0: Aufstieg zur Orgel, 1: zurück zum Aufstieg zum Chor

// --- Gelände: Krypta unter dem Zifferblatt und drei offene Rampen ---
const linie = P => { const L = []; for (let i = 0; i < P.length - 1; i++) L.push([P[i], P[i + 1]]); return L; };
const GRAEBEN = [RAMPE_W, RAMPE_O, RAMPE_C].map(P => linie(glatt(P)));
export const GRUBE = 21.3, GRABEN = 4.3; // Halbmesser der Grube, halbe Breite der Gräben
/** Tiefster Graben an dieser Stelle: {d, y} */
export function graben(x, z) { let best = null; for (const G of GRAEBEN) for (const [a, b] of G) { const ux = b[0] - a[0], uz = b[2] - a[2], t = clamp(((x - a[0]) * ux + (z - a[2]) * uz) / (ux * ux + uz * uz || 1)), d = hypot(a[0] + ux * t - x, a[2] + uz * t - z); if (!best || d < best.d) best = { d, y: lerp(a[1], b[1], t) }; } return best; }
/** Nische zwischen Aufstieg und Aufzugsschacht: Abstand zur Mittellinie */
export const NISCHE = [[-17.4, -2.4, -37.1], [SCHACHT[0], -2.4, SCHACHT[1]]];
export function nische(x, z) { const [a, b] = NISCHE, ux = b[0] - a[0], uz = b[2] - a[2], t = clamp(((x - a[0]) * ux + (z - a[2]) * uz) / (ux * ux + uz * uz)); return hypot(a[0] + ux * t - x, a[2] + uz * t - z); }
export function land(x, z) { const r = hypot(x, z); let y = r < GRUBE + 2.1 ? KB : r < GRUBE + 3 ? lerp(KB, 0, (r - GRUBE - 2.1) / 0.9) : 0; if (Math.abs(x) < 72 && z > -72 && z < 14 && r > 12) { const g = graben(x, z); if (g.d < GRABEN + 3.2) y = Math.min(y, lerp(g.y - 0.5, 0, clamp((g.d - GRABEN - 2.2) / 0.9)));   if (x < -14 && z < -32) y = Math.min(y, lerp(-2.9, 0, clamp((nische(x, z) - 5) / 0.8))); } return Math.min(y, 0); }
export { round };
