// Wegenetz des Marionettentheaters: Zuschauerraum, Bühne, Seitenbühnen, Unterbühne, Schnürboden und die fünf Bühnenwege, die jeder Akt neu legt.
// Der Zuschauerraum liegt bei +z, die Bühne bei −z. Bühnenboden ist y = 0, das Portal steht bei z = 6.
import { clamp, lerp } from '../../kern/welt.js';
const { hypot, round } = Math;

export const BY = 0.16, UY = -8.8, GY = -6.2, LY = 7.6, SY = 13; // Bühne, Unterbühne, Orchestergraben, Loge, Schnürboden
export const PORTAL = 6, RAMPE = 4.2, RUECK = -74, HAUS = 72; // Portalebene, vorderer Rand der Bühne, Rückwand, halbe Breite des Bühnenhauses
const A = [0, 0.9, 61], P = [0, -2.6, 31], G = [18, GY, 14], U = [0, UY, -10], V = [0, BY, -3], M = [0, BY, -27], BL = [-26, BY, -19], BR = [26, BY, -19], H = [0, BY, -59], W = [-50, BY, -39], F = [50, BY, -39], S1 = [-34, SY, -8], S2 = [34, SY, -8], L1 = [-46, LY, 36], L2 = [46, LY, 36];
export const KNOTEN = { A, P, G, U, V, M, BL, BR, H, W, F, S1, S2, L1, L2 };

/** Glatter Verlauf durch Punkte, ohne three */
export function glatt(Q, n = 9) { const r = []; for (let i = 0; i < Q.length - 1; i++) { const a = Q[Math.max(0, i - 1)], b = Q[i], c = Q[i + 1], d = Q[Math.min(Q.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n; r.push([0, 1, 2].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3))); } } r.push(Q.at(-1)); return r; }
/** Rampe durch die Punkte Q (Knoten, [x, z] …, Knoten): gleichmäßige Steigung zwischen den ebenen Enden a und z (in m) */
function steig(Q, a = 6, z = 6) { const y0 = Q[0][1], y1 = Q.at(-1)[1], L = glatt(Q.map(p => p.length > 2 ? p : [p[0], 0, p[1]]), 24), S = [0]; for (let i = 1; i < L.length; i++) S.push(S[i - 1] + hypot(L[i][0] - L[i - 1][0], L[i][2] - L[i - 1][2])); const l = S.at(-1), n = round(l / 5.5), r = []; for (let k = 1; k < n; k++) { const q = l * k / n, i = Math.min(L.length - 2, S.findIndex((x, j) => S[j + 1] >= q)), t = (q - S[i]) / (S[i + 1] - S[i] || 1); r.push([lerp(L[i][0], L[i + 1][0], t), lerp(y0, y1, clamp((q - a) / (l - a - z))), lerp(L[i][2], L[i + 1][2], t)]); } return r; }

const T = { laeufer: ['mt_laeufer', 0.86], brett: ['mt_brett', 0.84], schnuer: ['mt_brett', 0.72], keller: ['mt_brett', 0.66] };
const frei = (von, nach, punkte, name, o = {}) => ({ von, nach, punkte, name, frei: true, stoff: T.brett, rand: false, zug: 'bord', stuetze: false, ...o });
const loge = { stoff: T.laeufer, rand: false, zug: 'brust', stuetze: 'mt_saeule' }, seil = { stoff: T.schnuer, rand: false, zug: 'seil' }, unten = { stoff: T.keller, stuetze: 'mt_bock' };
export const RAMPE_H = [U, ...steig([U, [-12, -21], [-20, -35], [-17, -49], H], 9, 5), H];
/** Was jeder Akt mit den fünf Bühnenwegen macht. mh: Höhe der Drehscheibe in der Mitte */
export const AKTE = [
  { name: 'Der Wald', mh: BY, wege: {
    B1: ['V', 'BL', [[-7, BY, -10], [-16, BY, -11]], 'Auf dem Wurzelpfad'], B2: ['V', 'M', [[8, BY, -10], [9, BY, -20]], 'Zum hohlen Baum'],
    B3: ['M', 'BR', [[11, BY, -33], [21, BY, -29]], 'Durch das Dickicht'], B4: ['M', 'H', [[4, BY, -38], [7, BY, -49]], 'Zur Lichtung hinter den Kulissen'],
    B5: ['H', 'BL', [[-4, BY, -48], [-7.5, BY, -38], [-16, BY, -30]], 'Der Wolfspfad'] } },
  { name: 'Das Meer', mh: 3.4, wege: {
    B1: ['V', 'BR', [[7.5, 1.15, -9.5], [17, 1.8, -10]], 'Am Strand entlang'], B2: ['V', 'M', [[-7.5, 1.6, -10], [-9, 3, -19]], 'Über die Planke an Deck'],
    B3: ['M', 'BL', [[-11, 3.1, -33], [-21, 1.6, -29]], 'Über die Wellenbrecher'], B4: ['M', 'BR', [[11, 3.1, -33], [21, 1.6, -29]], 'Am Anker hinab'],
    B5: ['H', 'M', [[6, 0.8, -50], [4, 2.8, -38]], 'Der lange Steg'] } },
  { name: 'Die Hölle', mh: 2, wege: {
    B1: ['V', 'BL', [[-8, 1.2, -9.5], [-18, 1.7, -10]], 'Über die Knochenbrücke'], B2: ['V', 'BR', [[8, 1.2, -9.5], [18, 1.7, -10]], 'Am Kessel vorbei'],
    B3: ['M', 'V', [[-5, 1.7, -20], [4, 1, -12]], 'Zurück an die Rampe'], B4: ['M', 'BL', [[-11, 2, -33], [-21, 1.3, -29]], 'Über den Rost'],
    B5: ['H', 'M', [[4, 0.6, -54], [3, 1.6, -40]], 'Durch das Höllenmaul'] } },
];
/** Was in jedem Akt droht */
export const AKTTEXT = ['Zwischen den Bäumen läuft ein Wolf aus Sperrholz. Er ist echter, als er aussieht.', 'Das Schiff liegt quer über der Bühne. Wer unten steht, wird nass.', 'Der Weg nach vorn führt durch ein Maul. Der Teufel zahlt bar.'];
export const BWEGE = ['B1', 'B2', 'B3', 'B4', 'B5'];
export const WEGE = [
  frei('A', 'P', steig([A, [-2, 52], [-2, 41], P], 6, 8), 'Durch den Mittelgang', { stoff: T.laeufer }),
  frei('P', 'V', [[0, -1.9, 24], [0, -0.6, 15], [0, BY, 6]], 'Über den Laufsteg auf die Bühne', { rand: 'mt_rampenlicht', randschritt: 2, zug: null }),
  frei('P', 'G', steig([P, [12, 30.5], [23.5, 26.5], [25.5, 18], G], 5, 5), 'Hinab in den Orchestergraben', { stoff: T.laeufer }),
  frei('G', 'L2', steig([G, [32, 12], [46, 12], [56, 21], [54, 31], L2], 8, 6), 'Die Treppe zu den Logen', loge),
  frei('G', 'U', steig([G, [2, 15], [-10, 11], [-10, -1], U], 20, 5), 'Unter die Bühne', unten),
  frei('U', 'H', RAMPE_H.slice(1, -1), 'Aufstieg zur Hinterbühne', unten),
  ...BWEGE.map((id, i) => { const [von, nach, punkte, name] = AKTE[[0, 1, 2, 0, 1][i]].wege[id]; return frei(von, nach, punkte, name, { id, eigen: true, breite: 5.4, zug: null }); }),
  frei('BL', 'W', [[-36.5, BY, -20], [-45.5, BY, -28]], 'In die Puppenwerkstatt'),
  frei('BR', 'F', [[36.5, BY, -20], [45.5, BY, -28]], 'In den Kostümfundus'),
  frei('W', 'S1', steig([W, [-60, -31], [-63, -19], [-56, -7], [-45, -4.5], S1], 6, 6), 'Hinauf in den Schnürboden', { ...seil, stuetze: 'mt_geruest' }),
  frei('S2', 'S1', [[23, SY, -15], [8, SY, -19], [-8, SY, -19], [-23, SY, -15]], 'Die Brücke unter den Händen', seil),
  frei('S2', 'F', steig([S2, [47, -11], [59, -13], [65, -24], [62, -35], F], 6, 7), 'Die Requisitentreppe', { ...seil, stuetze: 'mt_geruest' }),
  frei('S1', 'L1', steig([S1, [-41, 7], [-47, 21], L1], 7, 6), 'An den Portalmasken vorbei', loge),
  frei('L2', 'S2', steig([L2, [47, 21], [41, 7], S2], 6, 7), 'Hinter dem Portal hinauf', loge),
  frei('L1', 'A', steig([L1, [-42, 49], [-30, 59.5], [-15, 63], A], 12, 7), 'Durch die linken Logen', loge),
  frei('L2', 'A', steig([L2, [42, 49], [30, 59.5], [15, 63], A], 12, 7), 'Durch die rechten Logen', loge),
  frei('F', 'H', [[42, BY, -52], [28, BY, -61], [13, BY, -62.5]], 'Hinter dem Prospekt entlang'),
  frei('H', 'W', [[-13, BY, -62.5], [-28, BY, -61], [-42, BY, -52]], 'Vorbei an den toten Puppen'),
];

/** Boden an dieser Stelle, ohne Fahrbahnen: Der Saal steigt nach hinten an, gleich steil wie der Mittelgang */
export const saal = z => lerp(-2.8, 0.7, clamp((z - 38.5) / 17));
export const imGraben = (x, z) => Math.abs(x) < 31 && z > RAMPE && z < 24;
export const unterBuehne = (x, z) => Math.abs(x) < 33 && z < RAMPE && z > -62;
/** Abstand von oben und Höhe der nächsten Stelle eines Verlaufs */
export function nah(P, x, z) { let m = 99, y = 0; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], ux = b[0] - a[0], uz = b[2] - a[2], t = clamp(((x - a[0]) * ux + (z - a[2]) * uz) / (ux * ux + uz * uz || 1)), d = hypot(a[0] + ux * t - x, a[2] + uz * t - z); if (d < m) { m = d; y = lerp(a[1], b[1], t); } } return [m, y]; }
const lauf = id => { const w = WEGE.find(w => (w.id ?? `${w.von}-${w.nach}`) === id); return glatt([KNOTEN[w.von], ...w.punkte, KNOTEN[w.nach]], 6); };
/** Einschnitte: Hier taucht ein Weg durch den Boden. [Verlauf, Bodenhöhe, von welcher Tiefe an offen] */
export const EINSCHNITT = { saal: [lauf('P-G'), lauf('G-L2')], graben: [lauf('G-U')], buehne: [lauf('U-H')] };
export const SCHNITT = 3.45;
/** Ist der Boden der Höhe y hier offen, weil ein Weg darunter durchfährt? tief: ab welchem Abstand unter dem Boden */
export const offenHier = (L, x, z, y, von, bis) => L.some(P => { const [d, h] = nah(P, x, z); return d < SCHNITT && h < y - von && h > y - bis; });
export const schlitz = (x, z) => offenHier(EINSCHNITT.buehne, x, z, 0, 0.02, 4.1);
export function land(x, z) { if (unterBuehne(x, z)) return UY - 0.2; if (z < RAMPE) return 0; if (imGraben(x, z)) return GY - 0.2; return saal(z); }

// --- Bühnenbilder ---
/** Alles, was mit einem Akt kommt und geht. art: flug (von oben an Seilen), tief (aus der Versenkung), gasse (von der Seite), klapp (liegt und stellt sich auf)
 *  orte: [x, z, Drehung, Größe, Höhe]. r: Platzbedarf in m, 0 darf über einem Weg stehen */
export const SATZ = [
  { akt: 0, id: 'mt_baum0', art: 'gasse', r: 1.6, orte: [[-19.5, -3.6, 0.15, 0.95], [18, -14, -0.1, 1.05], [-27.5, -33, 0.2, 1.15], [28, -34, -0.2, 1.1]] },
  { akt: 0, id: 'mt_baum1', art: 'klapp', r: 1.4, orte: [[-10.5, -17.5, 0.1, 1], [24.5, -8, -0.15, 1.15], [13.5, -39.5, -0.1, 1.2], [-20, -40, 0.12, 1.25], [-27, -8.5, 0.2, 1.1]] },
  { akt: 0, id: 'mt_busch', art: 'tief', r: 1.5, orte: [[3.6, -14.5, 0.1, 0.8], [-13.5, -4.8, 0, 0.9], [16, -25, 0.2, 0.9], [-3, -34, 0.1, 0.62], [14, -7, -0.1, 0.9]] },
  { akt: 0, id: 'mt_hohlbaum', art: 'tief', r: 0, orte: [[9.1, -17, 0.0, 1]] },
  { akt: 0, id: 'mt_mond', art: 'flug', r: 0, orte: [[19, -40, -0.1, 0.78, 13.5]] },
  { akt: 1, id: 'mt_welle0', art: 'gasse', r: 0.7, orte: [[-16, -15, 0, 0.9], [15, -14.6, 0, 1], [-1, -41.5, 0, 0.75]] },
  { akt: 1, id: 'mt_welle1', art: 'gasse', r: 0.7, orte: [[-16.5, -4.6, 0, 1], [14.5, -3.9, 0, 1], [-20, -36.6, 0, 1.1], [20, -36.6, 0, 1.1]] },
  { akt: 1, id: 'mt_welle2', art: 'gasse', r: 0.7, orte: [[-19, -41.5, 0, 1.3], [19, -41.5, 0, 1.3], [16, -18.6, 0, 0.9]] },
  { akt: 1, id: 'mt_schiff', art: 'tief', r: 0, orte: [[0, -27, 0, 1, 3.32]] },
  { akt: 1, id: 'mt_mast', art: 'tief', r: 0, orte: [[-8.6, -27, 0.12, 0.95, 3.3]] },
  { akt: 1, id: 'mt_wal', art: 'tief', r: 1.2, orte: [[8.5, -16.6, 0, 0.8, 0.2]] },
  { akt: 1, id: 'mt_sonne', art: 'flug', r: 0, orte: [[-17, -40, 0.1, 0.8, 16]] },
  { akt: 2, id: 'mt_flamme0', art: 'tief', r: 1, orte: [[-13, -4, 0, 0.8], [13.5, -4, 0, 0.8], [-20, -39, 0, 1.4], [20, -36, 0, 1.4], [10, -20.5, 0, 0.8], [-28, -31, 0.2, 1.1]] },
  { akt: 2, id: 'mt_flamme1', art: 'tief', r: 1, orte: [[-20, -3.2, 0, 0.7], [21, -3.4, 0, 0.8], [-13, -40, 0, 1.3], [14, -39, 0, 1.3], [27.5, -30, -0.2, 1.1], [-12, -25, 0, 0.7]] },
  { akt: 2, id: 'mt_teufel', art: 'klapp', r: 1.5, orte: [[-13.5, -15, 0.2, 0.8], [21, -26.5, -0.3, 0.95], [-26, -8, 0.4, 0.72]] },
  { akt: 2, id: 'mt_kessel', art: 'tief', r: 3, orte: [[15.5, -15.6, 0, 1]] },
  { akt: 2, id: 'mt_maul', art: 'tief', r: 0, orte: [[2.9, -43.6, 0, 1]] }, { akt: 2, id: 'mt_unterkiefer', art: 'tief', r: 0, orte: [[2.9, -43.6, 0, 1]] },
];
