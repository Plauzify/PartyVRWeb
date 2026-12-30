// Wegenetz des Riesen. Höhen werden aus wenigen Marken gerechnet: an Kreuzungen flach, dazwischen gleichmäßig.
import * as THREE from 'three';
/** Modelle in Weltmaßen stehen auf diesen Punkten, damit das Bild sie einzeln weglassen kann */
export const MITTE = { riese_brust: [-28, 0, 1], riese_bauch: [8, 0, 1], riese_becken: [44, 0, 1], riese_kopf: [-76, 0, 1], riese_zunge: [-76, 0, 1], riese_arm: [-10, 0, 50], riese_korb: [-28, 0, 1], riese_bein: [70, 0, -15], riese_hosenbein: [58, 0, 14] };
export const KNOTEN = { A: [8, 1.2, 58], B: [-32, 8, 46], C: [-42, 16, 0], S: [-10, 13.2, 0], E: [-67.5, 12.2, -13], G: [-46, 9.5, -9], H: [-26, 6, 8], M: [-12, 6.2, -6], P: [22, 7.2, 0], W: [35, 1.7, 30], V: [0, 1.5, 34], N: [-33, 0.8, -37] };
const HAUT = ['riese_haut', 0.72], KNO = ['riese_knochen', 0.84], ZUNGE = ['riese_zunge', 0.5], FL = ['riese_fleisch', 0.5], DARM = ['riese_darm', 0.56], BRETT = ['riese_bohlen', 0.62], WEG = ['riese_weg', 0.6];
/** [Kennung, von, nach, Zwischenpunkte [x, z] oder [x, y, z] mit Höhenmarke, Name, Stoff] */
const W = [
  ['arm', 'A', 'B', [[-14, 54.5]], 'Den Arm hinauf', HAUT],
  ['schulter', 'B', 'C', [[-35.5, 26], [-36.5, 12]], 'Über den blanken Knochen', KNO],
  ['planke', 'B', 'V', [[-22, 42], [-10, 42]], 'Die Laufplanke hinab', BRETT],
  ['mund', 'C', 'E', [[-54, 15.4, 0.8], [-66.5, 14.8, 3.2], [-73.2, 1], [-75.8, -5], [-73.4, -10.8]], 'Über die Zunge in den Mund', ZUNGE],
  ['nase', 'C', 'E', [[-43.2, 4.6], [-45.6, 16.4, 9.6], [-50.8, 11.8], [-57, 20, 9.6], [-65, 20.6, 6.8], [-74, 20, 5.6], [-81.4, 3], [-84.2, -3.6], [-81.4, -10.3], [-75.6, 12.6, -13]], 'Durch die Nase', FL],
  ['brust', 'C', 'S', [[-26, 15.2, 0]], 'Über das Brustbein', KNO],
  ['bruecke', 'S', 'P', [[0, 5], [12, 6]], 'Hängebrücke über den Magen', BRETT],
  ['lappen', 'S', 'N', [[-2.5, 12, -10], [-4, -23], [-15, -35]], 'Den Hautlappen hinab', HAUT],
  ['schlund', 'E', 'G', [[-57, 10.8, -14]], 'Den Schlund hinab', FL],
  ['speise', 'G', 'M', [[-30, -11]], 'Durch die Speiseröhre', FL],
  ['luft', 'G', 'H', [[-37, 0.6]], 'Zum Herzen', FL],
  ['aorta', 'H', 'M', [[-17, 2.4]], 'An der Aorta entlang', FL],
  ['grund', 'M', 'P', [[-3, -7.6], [4, 3.6, -5.2], [13.5, -4.4]], 'Über den Magengrund', FL],
  ['rand', 'M', 'P', [[-6.5, 5], [5, 7.2, 12.4], [17, 9.6]], 'Auf der Magenfalte', FL],
  ['floss', 'M', 'P', [[-3, 5.5, -15], [9, 5.5, -17], [18.6, -10.6]], 'Mit dem Floß zur Insel', BRETT],
  ['darm', 'P', 'W', [[30.5, 7.8, -9.5], [40, 7.2, -13], [48.6, -9.6], [52.4, -2.5], [53, 6], [57, 14], [60.4, 1.4, 22.4], [58.4, 1, 30], [52, 1, 33.4], [44, 1.1, 33]], 'Durch Darm und Hosenbein', DARM],
  ['wunde', 'P', 'W', [[25.5, 13]], 'Durch die Operationswunde', FL],
  ['lazarett', 'W', 'A', [[34, 34.4], [31.6, 0.9, 39], [26.4, 0.6, 41.3], [17, 0.6, 43.2], [11, 0.6, 46.4], [8.6, 0.8, 51.6]], 'Am Lazarett vorbei', WEG],
  ['lager', 'W', 'V', [[18, 0.6, 33.5]], 'Zum Lager der Ausschlachter', WEG],
  ['gasse', 'V', 'A', [[-2, 0.7, 45]], 'Zur offenen Hand', WEG],
  ['rippen', 'V', 'H', [[-12, 26.5], [-20.5, 18]], 'Zwischen den Rippen hinein', FL],
  ['ohr', 'N', 'E', [[-49, -35.4], [-59.5, -31.4], [-67.5, -29], [-73.2, -26.7], [-75.6, 11.4, -21], [-73.4, -15.4]], 'Zum Ohr hinein', BRETT],
  ['nacken', 'N', 'V', [[-43, 0.6, -24], [-47.4, 0.5, -6], [-46.6, 0.5, 12], [-37, 0.5, 25.4], [-20, 0.5, 32.6]], 'Unter dem Nacken hindurch', WEG],
];
/** Randstücke je Belag. In den Fleischgängen begrenzt die Wand */
const RAND = { riese_haut: 'riese_rand_naht', riese_knochen: 'riese_rand_wirbel', riese_bohlen: 'riese_rand_bohle', riese_weg: 'riese_rand_knochen' };
const am = (L, s) => { let i = 1; while (i < L.length - 1 && L[i][0] < s) i++; const [a, b] = [L[i - 1], L[i]], t = (s - a[0]) / (b[0] - a[0] || 1); return a[1] + (b[1] - a[1]) * Math.max(0, Math.min(1, t)); };
/** Zwischenpunkte mit Höhen: Marken nach Weglänge, an den Enden 9 m fast eben, dann geglättet */
function lege([id, von, nach, P, name, stoff]) {
  const a = KNOTEN[von], z = KNOTEN[nach], c = new THREE.CatmullRomCurve3([a, ...P, z].map(p => new THREE.Vector3(p[0], 0, p.at(-1))), false, 'centripetal'), n = P.length + 1, len = c.getLengths(400), L = len.at(-1);
  const M = [[0, a[1]]]; P.forEach((p, i) => { if (p.length > 2) M.push([len[Math.round(400 * (i + 1) / n)], p[1]]); }); M.push([L, z[1]]);
  const flach = (s, y, q, t) => { const st = Math.min(0.1, Math.abs(t - y) / Math.max(1, Math.abs(q - s)) * 0.5); return y + Math.sign(t - y) * st * 9; }; if (M[1][0] > 13) M.splice(1, 0, [9, flach(0, M[0][1], M[1][0], M[1][1])]); const k = M.length - 2; if (L - M[k][0] > 13) M.splice(k + 1, 0, [L - 9, flach(L, z[1], M[k][0], M[k][1])]);
  const m = Math.round(L / 4), O = []; for (let i = 1; i < m; i++) { const s = L * i / m, p = c.getPointAt(i / m); let y = 0; for (let q = -3; q <= 3; q++) y += am(M, Math.max(0, Math.min(L, s + q))); O.push([+p.x.toFixed(2), +(y / 7).toFixed(2), +p.z.toFixed(2)]); }
  return { id, von, nach, punkte: O, name, stoff, frei: true, randschritt: 2, rand: RAND[stoff[0]] ?? false, stuetze: id === 'ohr' || id === 'planke' ? 'riese_stuetze' : false, eigen: id === 'floss' };
}
export const WEGE = W.map(lege);
