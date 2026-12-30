// Pestwinkel, das Netz: Kreuzungen, Wege, Kanäle, Wasserstände und die Form des Bodens. Nur Zahlen, läuft auch ohne Browser.
import * as THREE from 'three';
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Höhen: Kai, Gasse, Kanalgrund, Stichkanal. Die Fahrbahn liegt 16 cm über dem Boden */
export const KAI = 2.44, GASSE = 0, GRUND = -2.2, STICH = -3.3;
/** Wasserstände: Ebbe, halbe Flut, Flut */
export const PEGEL = [-2.62, -0.8, 1.36], STAND = ['Ebbe', 'Halbe Flut', 'Flut'];
const M = 0.885, q = p => p.length > 2 ? [p[0] * M, p[1], p[2] * M] : [p[0] * M, p[1] * M], k = KAI + 0.16, g = GASSE + 0.16, t = GRUND + 0.16;
export const KNOTEN = Object.fromEntries(Object.entries({ A: [0, k, 61], J: [38, k, 49], D: [59, k, 12], E: [42, k, -35], K: [4, 5, -58], F: [-38, k, -46], C: [-59, k, -6], I: [-42, k, 43], B: [1, k, -4], U: [-26, 9.4, 8], V: [28, 9.4, -17] }).map(([a, p]) => [a, q(p)]));
/** Gleichmäßiges Gefälle: Wegpunkte ohne Höhe liegen auf der Geraden dazwischen. Rechnet das Einebnen an den Kreuzungen (Bahn._leg) schon ein, damit dort kein Buckel entsteht */
function gefaelle(w) {
  const a = v3(...KNOTEN[w.von]), z = v3(...KNOTEN[w.nach]), P = [a, ...w.punkte.map(p => v3(p[0], 0, p.at(-1))), z].map(p => v3(p.x, 0, p.z)), l = new THREE.CatmullRomCurve3(P, false, 'centripetal').getSpacedPoints(400), L = l.reduce((s, p, i) => i ? s + p.distanceTo(l[i - 1]) : 0, 0), wo = p => { let m = 9e9, j = 0; l.forEach((o, i) => { const d = (o.x - p[0]) ** 2 + (o.z - p.at(-1)) ** 2; if (d < m) { m = d; j = i; } }); return j / 400 * L; };
  const eb = k => 'UV'.includes(k) ? 9 : k === 'B' ? 7.4 : 5, S = [[0, a.y], [eb(w.von), a.y], ...w.punkte.filter(p => p.length > 2).map(p => [wo(p), p[1]]), [L - eb(w.nach), z.y], [L, z.y]], h = s => { let i = 1; while (i < S.length - 1 && S[i][0] < s) i++; return lerp(S[i - 1][1], S[i][1], clamp((s - S[i - 1][0]) / (S[i][0] - S[i - 1][0] || 1))); }, weich = s => { let y = 0; for (let k = -4; k <= 4; k++) y += h(clamp(s + k * 0.7, 0, L)); return y / 9; };
  return Array.from({ length: Math.floor((L - 5) / 2.2) + 1 }, (_, i, n = Math.floor((L - 5) / 2.2)) => { const s = 2.5 + (L - 5) * i / n, p = l[Math.round(s / L * 400)]; let y = weich(s); for (const e of [a, z]) { const f = sm(3.8, 9.4, Math.hypot(p.x - e.x, p.z - e.z)); if (Math.abs(y - e.y) < 5) y = e.y + (y - e.y) / Math.max(f, 0.12); } return [p.x, y, p.z]; });
}
/** wann: bei welchen Wasserständen befahrbar. art: kai, gasse, kahn, grund, dach */
export const WEGE = [
  { von: 'A', nach: 'J', art: 'kai', name: 'Seilerwall', punkte: [[20, 62]] },
  { von: 'A', nach: 'B', art: 'gasse', name: 'Totengasse', punkte: [[-3, 51], [-2, g, 37], [3, g, 30], [3, g, 22], [2, g, 17], [1, 6]] },
  { von: 'J', nach: 'D', art: 'kai', frei: true, name: 'Ostwehr', punkte: [[54, k, 38], [62, k, 26]] },
  { von: 'D', nach: 'E', art: 'kai', name: 'Lohmauer', punkte: [[67, -6], [60, -25]] },
  { von: 'E', nach: 'K', art: 'kai', name: 'Kapellenberg', punkte: [[29, -52]] },
  { von: 'E', nach: 'B', art: 'kai', name: 'Brunnenstieg', punkte: [[25, -22], [12, -13]] },
  { von: 'K', nach: 'F', art: 'kai', name: 'Schindanger', punkte: [[-17, -62]] },
  { von: 'K', nach: 'B', art: 'gasse', name: 'Glöcknergasse', punkte: [[0, -47], [-1, -38], [4, g, -29], [4, g, -23], [2, -12]] },
  { von: 'F', nach: 'C', art: 'kai', frei: true, name: 'Hafenmauer', punkte: [[-56, k, -36], [-65, k, -20]] },
  { von: 'F', nach: 'U', art: 'dach', name: 'Leiter der Diebe', punkte: [[-41, -32], [-39, -15]] },
  { von: 'C', nach: 'I', art: 'kai', frei: true, name: 'Fischerkai', punkte: [[-66, k, 12], [-61, k, 33]] },
  { von: 'C', nach: 'B', art: 'kahn', name: 'Kähne', punkte: [[-49, 0.5, -12], [-39, 0.5, -13], [-28, 0.5, -11], [-17, 0.5, -8]] },
  { von: 'I', nach: 'A', art: 'kai', name: 'Torweg', punkte: [[-23, 60]] },
  { von: 'I', nach: 'U', art: 'dach', name: 'Dachstiege', punkte: [[-47, 32], [-44, 20], [-36, 11]] },
  { von: 'B', nach: 'F', art: 'gasse', name: 'Rattengasse', punkte: [[-6.5, -14], [-14, g, -21.5], [-18, g, -33], [-25, -43]] },
  { von: 'B', nach: 'D', art: 'gasse', name: 'Färbergasse', punkte: [[12, -3], [20, g, -2], [32, g, 6], [40, g, 11], [47, 13]] },
  { von: 'B', nach: 'J', art: 'grund', name: 'Kanalgrund', punkte: [[10, 5], [17, 15], [24, t, 23], [31, t, 26.5], [37, 30], [40, 37]] },
  { von: 'B', nach: 'I', art: 'kai', frei: true, name: 'Buckelbrücke', punkte: [[-10, 5], [-16, 5, 18], [-19, 5, 24], [-28, 35]] },
  { von: 'U', nach: 'V', art: 'dach', name: 'Über die Dächer', punkte: [[-14, 10.2, 13], [4, 10.4, 12], [19, 10, 2]] },
  { von: 'V', nach: 'K', art: 'dach', name: 'Glockensteig', punkte: [[24, -31], [13, -44]] },
  { von: 'V', nach: 'D', art: 'dach', name: 'Gerberleiter', punkte: [[41, -17], [53, -9]] },
].map(w => ({ ...w, id: w.von + '-' + w.nach, frei: w.frei || w.art !== 'kai', punkte: w.punkte.map(q) })).map(w => w.frei ? { ...w, punkte: gefaelle(w) } : w);
export const WANN = { kai: [1, 1, 1], dach: [1, 1, 1], gasse: [1, 1, 0], kahn: [0, 0, 1], grund: [1, 0, 0] };
export const GRUND_ZU = { gasse: 'Unter Wasser', kahn: 'Fährt nur bei Flut', grund: 'Nur bei Ebbe trocken' };
/** Mitte der Kanäle mit halber Breite und Grund */
export const KANAL = [
  { b: 5.4, y: GRUND, p: [[-86, 12], [-61, 17], [-38, 21], [-14, 21], [10, 22], [32, 26.5], [56, 31], [90, 40]].map(q) },
  { b: 4.9, y: STICH, p: [[-86, -24], [-60, -19], [-46, -14], [-30, -11.5], [-19, -8.8]].map(q) },
];
/** Fertige Linie: Punkte im Abstand von etwa 1 m */
const linie = P => { const c = new THREE.CatmullRomCurve3(P.map(p => p.length > 2 ? v3(...p) : v3(p[0], 0, p[1])), false, 'centripetal'); return c.getSpacedPoints(Math.ceil(c.getLength())); };
export const LINIEN = KANAL.map(o => ({ ...o, l: linie(o.p) }));
export const GASSEN = WEGE.filter(w => w.art === 'gasse' || w.art === 'grund').map(w => ({ id: w.id, b: 4.2, l: linie([KNOTEN[w.von], ...w.punkte, KNOTEN[w.nach]]) }));
/** Außenkante der Stadt: um die Mitte, Winkel → Halbmesser */
const RINGLINIE = ['A-J', 'J-D', 'D-E', 'E-K', 'K-F', 'F-C', 'C-I', 'I-A'].flatMap(id => { const w = WEGE.find(w => w.id === id); return linie([KNOTEN[w.von], ...w.punkte.map(p => p.length > 2 ? p : [p[0], k, p[1]]), KNOTEN[w.nach]]); });
const N = 256, RADIUS = Array.from({ length: N }, (_, i) => { const a = i / N * 6.28319 - 3.14159; let R = 50, d = 9; for (const p of RINGLINIE) { const e = Math.abs(((Math.atan2(p.x, p.z) - a + 9.42478) % 6.28319) - 3.14159); if (e < d) { d = e; R = Math.hypot(p.x, p.z); } } return R; });
/** Wie weit der Kai hinter der Ringstraße noch reicht: am Hafen knapp, sonst Platz für eine Häuserzeile */
const BREIT = a => { const x = Math.sin(a), z = Math.cos(a); return x < -0.86 ? 5.2 : z < -0.55 ? 15 : z > 0.92 ? 10.5 : x > 0.88 ? 6.6 : 12.6; };
const GLATT = RADIUS.map((_, i) => { let s = 0, n = 0; for (let j = -5; j <= 5; j++) { const a = ((i + j + N) % N) / N * 6.28319 - 3.14159; s += RADIUS[(i + j + N) % N] + BREIT(a); n++; } return s / n; });
export const aussen = (x, z) => { const f = (Math.atan2(x, z) + 3.14159) / 6.28319 * N, i = (Math.floor(f) + N) % N; return lerp(GLATT[i], GLATT[(i + 1) % N], f - Math.floor(f)); };
export const AUSSEN = Array.from({ length: 300 }, (_, i) => { const a = i / 300 * 6.28319; return v3(Math.sin(a), 0, Math.cos(a)).multiplyScalar(aussen(Math.sin(a), Math.cos(a))); });
/** nächste Stelle einer Linie: {d, y} */
export function nah(l, x, z) { let m = 1e9, j = 0; for (let i = 0; i < l.length; i++) { const d = (l[i].x - x) ** 2 + (l[i].z - z) ** 2; if (d < m) { m = d; j = i; } } let best = Math.sqrt(m), y = l[j].y; for (const i of [j - 1, j]) { const a = l[i], b = l[i + 1]; if (!a || !b) continue; const ux = b.x - a.x, uz = b.z - a.z, s = clamp(((x - a.x) * ux + (z - a.z) * uz) / (ux * ux + uz * uz || 1)), d = Math.hypot(a.x + ux * s - x, a.z + uz * s - z); if (d <= best) { best = d; y = lerp(a.y, b.y, s); } } return { d: best, y }; }
/** Höhe des Kais mit dem Kapellenberg */
export const kaiHoehe = (x, z) => KAI + (KNOTEN.K[1] - 0.16 - KAI) * (1 - sm(9, 34, Math.hypot(x - KNOTEN.K[0], z - KNOTEN.K[2])));
/** Boden der Stadt: Kai, darin Gassen und Kanäle mit senkrechten Wänden, außen das Watt */
export function boden(x, z) {
  const R = Math.hypot(x, z), a = aussen(x, z); if (R > a) return -2.35 - 0.05 * Math.min(18, R - a) + 0.42 * Math.sin(x * 0.13 + 1) * Math.cos(z * 0.11) + 0.2 * Math.sin(x * 0.31 + z * 0.27);
  let y = kaiHoehe(x, z); for (const g of GASSEN) { const n = nah(g.l, x, z); if (n.d < g.b) y = Math.min(y, n.y - 0.16); } for (const c of LINIEN) if (nah(c.l, x, z).d < c.b) y = Math.min(y, c.y + 0.12 * Math.sin(x * 0.6) * Math.cos(z * 0.5)); return y;
}
/** In welchem Teil der Stadt liegt der Punkt? 0 Kai, 1 bis 9 Gassen, ab 10 Kanäle, −1 vor der Mauer */
export function teil(x, z) { if (Math.hypot(x, z) > aussen(x, z)) return -1; let y = kaiHoehe(x, z), t = 0; GASSEN.forEach((g, i) => { const n = nah(g.l, x, z); if (n.d < g.b && n.y - 0.16 < y) { y = n.y - 0.16; t = i + 1; } }); LINIEN.forEach((c, i) => { if (nah(c.l, x, z).d < c.b) t = 10 + i; }); return t; }
