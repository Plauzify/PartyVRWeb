// Der Leib des Riesen, das Lager der Ausschlachter und alles Bewegte zum Anfassen. Hier wird nur aufgestellt, bewegt wird in riese-leben.js.
import * as THREE from 'three';
import { v3, clamp } from '../../kern/welt.js';
import { make, skinned, many, has, geo } from '../../kern/modelle.js';
import { solid, body } from '../../kern/kulisse.js';
import { MITTE } from './riese-netz.js';
const { sin, cos, PI, hypot, atan2, max, min, abs } = Math;
export const AUGEN = [[-59, 28.2, 9, 'riese_auge'], [-59.2, 28.2, -6.4, 'riese_augeblind']], KIEFERGELENK = v3(-70, 19, -1), HERZ = v3(-33.5, 14.6, 13), PEGEL = v3(9, 0, 28.6), KRAN = v3(11, 0, 38.4), SCHULTER = v3(-26, 8, -20), RUHE = v3(-37, 11.5, -53);
/** Höhe der Säure je Stufe 1 bis 3. Der Magengrund liegt an der tiefsten Stelle auf 3,6 m, die Ränder über 6 m */
export const SAEURE = [0, 1.5, 4.0, 5.15];
/** Halbmesser des Magens in Richtung a auf Höhe y, wie im Modell (tools/dinge/riese.mjs) */
const falte = (a, y) => 0.034 * abs(sin(a * 11 + 1.3 * sin(y * 0.4 + a * 3))) ** 0.7 + 0.014 * sin(a * 7 + y * 0.5) - 0.012;
export const magenrand = (a, y) => { const d = min(0.98, abs(y - 7) / 6.4), r = (1 - d ** 2.6) ** (1 / 2.6) - falte(a, y); return [20.6 * r, 19.6 * r]; };
export const imMagen = (x, z, rand = 0) => hypot((x - 5.5) / (20.6 - rand), (z + 2) / (19.6 - rand)) < 1;

export function leib(K, h) {
  const { b, g, bahn: B, belege } = h;   b.put('riese_aorta', ...HERZ.toArray(), 0, 10); b.put('riese_ohr', -75.6, 13.4, -17.6, [0.1, PI + 0.12, 0], 10);
  const T = K.teil = {}; T.leib = Object.entries(MITTE).map(([id, m]) => { const o = new THREE.Group(), fein = make(id), grob = has(id + '~') ? make(id + '~') : null; o.name = id; o.position.set(...m); o.scale.setScalar(10); o.add(fein); if (grob) { grob.visible = false; o.add(grob); } // getroffen wird immer die Fassung, die man sieht
    g.add(o); o.updateWorldMatrix(true, true); B.huelle.dazu(fein, geo(id), { id }); if (grob) B.huelle.dazu(grob, geo(id + '~'), { id }); return { o, fein, grob, box: new THREE.Box3().setFromObject(fein) }; });
  const mach = (id, p, s = 10, ry = 0, treff = true) => { const m = make(id); m.name = id; m.scale.setScalar(s); m.position.set(...p); m.rotation.y = ry; g.add(m); if (treff) h.haelt(m, id); return m; };
  T.kiefer = new THREE.Group(); T.kiefer.position.copy(KIEFERGELENK); const k = make('riese_kiefer'); k.name = 'riese_kiefer'; k.scale.setScalar(10); k.position.copy(KIEFERGELENK).negate(); T.kiefer.add(k); g.add(T.kiefer); h.haelt(k, 'riese_kiefer');
  T.augen = AUGEN.map(([x, y, z, id]) => { const o = new THREE.Group(), ball = make(id), lid = make('riese_lid'), unten = make('riese_lid', { line: false }); o.position.set(x, y, z); o.scale.setScalar(10); o.rotation.y = PI / 2; unten.rotation.z = PI; o.name = 'auge'; o.add(ball, lid, unten); g.add(o); return { o, ball, lid, unten }; });
  T.herz = mach('riese_herz', HERZ.toArray()); T.hirn = mach('riese_hirn', [-79, 27.4, -1.2]); T.zapfen = mach('riese_zaepfchen', [-75.8, 19.6, -5]); T.lunge = mach('riese_lunge', [-13, 5.6, 11.6]);
  T.finger = skinned('riese_finger'); T.finger.group.name = 'finger'; T.finger.group.scale.setScalar(10); g.add(T.finger.group);
  T.arm = { o: mach('riese_oberarm', [0, 0, 0]), u: mach('riese_unterarm', [0, 0, 0]), h: skinned('riese_linke') }; T.arm.h.group.name = 'linke'; T.arm.h.group.scale.setScalar(10); g.add(T.arm.h.group);
  T.zettel = mach('riese_zettel', [89.2, 15.2, -12.2], 1, 0.5); T.skalpell = mach('riese_skalpell', [43, 10.5, 21.5], 10);
  // Feldscheiben, die an einem Knick in der Fahrbahn stecken würden, ein wenig heben. Nur das Bild, das Feld selbst bleibt
  for (const f of B.felder) { const w = B.wege[f.weg]; if (w.eigen) continue; const st = f.dir.y / (hypot(f.dir.x, f.dir.z) || 1); let m = 0; for (const d of [-1.6, -0.9, 0.9, 1.6]) { const s = f.s + d; if (s > 0 && s < w.L) m = max(m, B.ort(w, s).pos.y - f.pos.y - st * d); } if (m < 0.04) continue; const y = f.pos.y; f.pos.y += m; B._scheibe(f); f.pos.y = y; }
  B.scheiben.geometry.attributes.position.needsUpdate = true;
  // --- In den Gängen ---
  const quer = (id, s, q) => B.ort(B.weg(id), s, q), dreh = d => atan2(d.x, d.z), luft = B.weg('luft');
  for (let s = 9; s < luft.L - 5; s += 3.6) { const o = quer('luft', s, 0.001); b.put('riese_knorpel', o.pos.x, o.pos.y - 0.3, o.pos.z, dreh(o.dir), 1); }
  const darm = B.weg('darm'); for (let i = 0; i < 64; i++) { const s = 6 + (darm.L - 46) * (i * 0.618 % 1), a = -0.35 + (i * 0.367 % 1) * 3.8, o = quer('darm', s, cos(a) * 3.9), y = o.pos.y + 2.45 + sin(a) * 3.9; if (y < o.pos.y + 0.6 || (o.pos.x > 28 && o.pos.x < 47 && y > 11.4)) continue; b.put('riese_zotte', o.pos.x, y, o.pos.z, [0, dreh(o.dir), 0].map((q, k) => k === 2 ? a + PI / 2 : q), 0.8 + 0.7 * (i * 0.27 % 1)); }
  // --- Magen: Insel mit der verschluckten Kapelle, Flöße, Säure ---
  const flo = B.weg('floss'), insel = B.felder[flo.felder[3]].pos; b.put('riese_kapelle', insel.x + 1.2, 3.6, insel.z - 6.6, [0.06, -0.35, -0.09], 1.12); b.put('riese_laterne', insel.x - 2.6, 4.3, insel.z - 3.4, -0.5, 1.15); b.put('fels1', insel.x + 1, 0.6, insel.z - 5.4, 0.6, [5.6, 4.4, 3.8], 0.6);
  T.floss = many('riese_floss', 7); T.floss.group.name = 'floss'; g.add(T.floss.group); T.saeure = saeure(); T.saeure.g.name = 'saeure'; g.add(T.saeure.g);
  // --- Lager und Lazarett am Boden ---
  const boden = (x, z) => B.hoehe(x, z), auf = (id, x, z, ry = 0, s = 1, y = 0, r = 1.4) => { belege(x, z, r * s); b.put(id, x, boden(x, z) + y, z, ry, s); };
  auf('riese_geruest', 19.5, 28.2, 0.03, 1, 0, 2.4); auf('riese_geruest', -29, 23.6, 0.25, 1, 0, 2.4); auf('riese_geruest', 13, -31.4, PI, 1, 0, 2.4); auf('riese_geruest', -62, 25.5, -0.3, 1.25, 0, 2.6);
  for (const [x, z, ry, s] of [[25.2, 28.6, PI, 1.1], [3.4, 27.4, PI, 1.15], [-2, -27.6, 0, 1.15], [28.5, -27.4, 0, 1.1], [-57, 22.5, PI, 1.5], [-87, 14, 2.4, 1.6]]) b.put('riese_leiter', x, boden(x, z), z, [-0.32, ry, 0], s);
  auf('riese_zelt', 23.4, 52.4, PI + 0.05, 1.1, 0, 3.6); auf('riese_zelt', 42.6, 43, -2.3, 1.0, 0, 3.6); auf('riese_zelt', 33.2, 54.6, PI + 0.5, 0.9, 0, 3.4);
  auf('riese_karren', 4.6, 40, 1.9, 1.1); auf('riese_karren', -22, 36.4, -0.9, 1.1); auf('riese_karren', 13.6, 47.6, 0.6, 1.0); auf('riese_karren', -12, -41, 2.2, 1.1);
  auf('riese_rahmen', -27.4, 34.4, 0.6, 1.05, 0, 2); auf('riese_rahmen', -15.4, 37.4, 0.15, 0.95, 0, 2); auf('riese_rahmen', 17.6, 38.6, -0.5, 1, 0, 2); auf('riese_rahmen', 2, -41.6, 2.9, 1.1, 0, 2); auf('riese_rahmen', -41, 31.5, 1.2, 1, 0, 2);
  b.put('riese_kran', KRAN.x, boden(KRAN.x, KRAN.z), KRAN.z, 0.3, 1); belege(KRAN.x, KRAN.z, 2.6); T.ausleger = mach('riese_ausleger', [KRAN.x, 9.8, KRAN.z], 1); T.brocken = mach('riese_brocken', [0, 0, 0], 1);
  b.put('riese_pegel', PEGEL.x, 0, PEGEL.z, 0, 1); belege(PEGEL.x, PEGEL.z, 3.2); T.pegel = body(new THREE.CylinderGeometry(1.18, 1.18, 1, 18, 1), 0.8, { line: 0.5 }); T.pegel.position.copy(PEGEL); g.add(T.pegel);
  for (const [x, z, ry, s] of [[-52, 78, 0.7, 1.5], [62, 74, -1.1, 1.8], [88, -58, 2.2, 1.6], [-30, -84, 1.9, 1.9], [30, -72, -0.5, 1.2]]) auf('riese_wrack', x, z, ry, s, -0.6, 5);
  // Gefesselt: Seile über Finger, Knöchel, Bauch und Stirn, dazu Pflöcke
  const seil = (P, r = 0.13) => { b.put(solid(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(p => v3(...p))), P.length * 4, r, 5), 0.62), 0, 0, 0); for (const p of [P[0], P.at(-1)]) if (p[1] < 1.5) b.put('riese_pflock', p[0], boden(p[0], p[2]), p[2], atan2(P[1][0] - p[0], P[1][2] - p[2]) - PI / 2, 1.3); };
  for (const x of [-7, 14]) seil([[x, 0.5, 29.6], [x, 7, 26.4], [x + 0.2, 12.4, 23.2]]); for (const x of [-26, -9, 6, 21, 40]) seil([[x, 0.5, -30.6], [x, 7, -26.6], [x + 0.2, 12.4, -22.6]]);
  seil([[79, 0.4, -10.4], [80, 6, -11.8], [80.6, 9.4, -16.8], [80, 6, -21.8], [79, 0.4, -23.4]], 0.16); seil([[14.6, 0.4, 70.4], [17, 2.7, 68], [19, 3.3, 64], [18.6, 3.3, 60], [17.6, 2.6, 56], [15, 0.4, 52.8]], 0.15); seil([[-66, 0.5, 24.5], [-63, 14, 18.4], [-62, 28, 15.6]]); seil([[-70, 0.5, -34], [-66, 16, -19], [-64, 28, -14.4]]);
  // Wundhaken: halten die Operationswunde offen
  for (const e of [1, -1]) for (const s of [21.5, 25.5]) { const o = quer('wunde', s, e * 4.7), ry = atan2(-o.dir.z * e, o.dir.x * e); b.put('riese_klammer', o.pos.x, o.pos.y + 4, o.pos.z, [0.18, ry, 0], 1.25); }
  // Laternen dort, wo Licht gebraucht wird
  T.lampen = [v3(insel.x - 2, 7, insel.z - 3)]; const licht = (id, s, e, y = 0) => { const w = B.weg(id), o = quer(id, s, e * (w.breite / 2 + 0.25)), m = quer(id, s, 0.001).pos, ry = atan2(-(m.z - o.pos.z), m.x - o.pos.x); b.put('riese_laterne', o.pos.x, o.pos.y - 0.1 + y, o.pos.z, ry, 1.15); T.lampen.push(v3(o.pos.x + cos(ry) * 0.7, o.pos.y + 2.75 + y, o.pos.z - sin(ry) * 0.7)); };
  for (const [id, s, e] of [['arm', 9, 1], ['arm', 30, -1], ['schulter', 14, 1], ['schulter', 36, -1], ['mund', 22, -1], ['mund', 40, 1], ['nase', 34, 1], ['nase', 58, -1], ['schlund', 12, 1], ['speise', 18, -1], ['luft', 13, 1], ['aorta', 10, -1], ['rand', 12, 1], ['rand', 34, 1], ['grund', 10, 1], ['bruecke', 18, 1], ['darm', 16, -1], ['darm', 34, 1], ['darm', 52, -1], ['darm', 69, 1], ['wunde', 16, 1], ['lazarett', 20, 1], ['lazarett', 34, -1], ['lager', 9, -1], ['lager', 26, 1], ['gasse', 14, 1], ['rippen', 14, 1], ['ohr', 20, -1], ['ohr', 44, 1], ['nacken', 22, 1], ['nacken', 48, -1], ['nacken', 72, 1], ['nacken', 94, -1], ['lappen', 24, 1], ['lappen', 48, -1]]) licht(id, s, e);
  // Leute: Chirurgen und Ausschlachter. Die Körper stehen fest, die Arme bewegt riese-leben.js
  const CH = [[20.4, 48.4, 2.9], [27.6, 47.4, -2.6], [36.4, 42.4, -2.0], [30.4, 47.6, 2.6], [39.4, 35.4, -1.7]], AU = [[7, 40.2, -1.2], [15.2, 36.8, 0.4], [-20, 38, 2.4], [-25.6, 36, 2.2], [-9.4, -40, 0.6], [-43.4, 33.4, 2.6], [20.4, 28, 0, 3.05], [-29.4, 23.4, 0.3, 6.05], [13.4, -31.2, PI, 6.05], [-61.4, 25.2, 2.6, 7.6]];
  T.leute = [['riese_chirurg', 'riese_arztarm', CH, 1.12, [0.2, 1.37, 0]], ['riese_dieb', 'riese_diebarm', AU, 1.08, [0.2, 1.25, 0]]].map(([id, arm, L, s, sch]) => { const m = many(arm, L.length); m.group.name = arm; g.add(m.group); return { m, s, id, L: L.map(([x, z, ry, y = 0]) => { const h_ = boden(x, z) + y; b.put(id, x, h_, z, ry, s); return { p: v3(...sch).multiplyScalar(s).applyAxisAngle(v3(0, 1, 0), ry).add(v3(x, h_, z)), ry }; }) }; });
  // Pumpen neben den Feldern „Pumpe“
  const PU = B.felder.filter(f => f.art === 'u'); T.raeder = many('riese_pumpenrad', max(1, PU.length)); T.raeder.group.name = 'raeder'; g.add(T.raeder.group); T.pumpen = PU.map(f => { const w = B.wege[f.weg], e = w.id === 'rand' ? 1 : -1, o = B.ort(w, f.s, e * (w.breite / 2 + 0.8)), ry = atan2(f.pos.x - o.pos.x, f.pos.z - o.pos.z), y = w.id === 'lager' ? boden(o.pos.x, o.pos.z) : o.pos.y - 0.1; b.put('riese_pumpe', o.pos.x, y, o.pos.z, ry, 1.1); return { p: v3(o.pos.x, y + 2.57, o.pos.z), ry, f: f.i, dreh: 0 }; });
  T.steine = many('riese_stein', 5); T.steine.nur(0); T.steine.group.name = 'steine'; g.add(T.steine.group); T.blasen = many(solid(new THREE.SphereGeometry(1, 12, 8), 0.74), 14); T.blasen.group.name = 'blasen'; g.add(T.blasen.group); T.maden = many('riese_made', 9); T.maden.group.name = 'maden'; g.add(T.maden.group); T.fliegen = many('riese_fliege', 14, { line: false }); T.fliegen.group.name = 'fliegen'; g.add(T.fliegen.group);
}

/** Säure: eine Fläche, die an der Magenwand anliegt. stell(y) */
function saeure() {
  const n = 40, r = 7, geo = new THREE.BufferGeometry(), P = new Float32Array((n * r + 1) * 3), I = []; for (let i = 0; i < n; i++) { const j = (i + 1) % n; I.push(0, 1 + j, 1 + i); for (let k = 0; k < r - 1; k++) { const a = 1 + k * n + i, b = 1 + k * n + j, c = a + n, d = b + n; I.push(a, b, d, a, d, c); } } geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setIndex(I); geo.computeVertexNormals();
  const N = new Float32Array(P.length); for (let i = 1; i < N.length; i += 3) N[i] = 1; geo.setAttribute('normal', new THREE.BufferAttribute(N, 3)); const g = new THREE.Group(), m = body(geo, 0.62, { line: 0, mat: { line: false, wave: true, fluss: 1 } }); m.userData.noShadow = true; m.frustumCulled = false; g.add(m); let alt = -1;
  return { g, m, y: 0, stell(y) { this.y = g.position.y = y; if (abs(y - alt) < 0.04) return; alt = y; const p = m.geometry.attributes.position; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, [rx, rz] = magenrand(a, y); for (let k = 0; k < r; k++) { const q = (k + 1) / r * 1.03; p.setXYZ(1 + k * n + i, 5.5 + cos(a) * rx * q, 0, -2 + sin(a) * rz * q); } } p.setXYZ(0, 5.5, 0, -2); p.needsUpdate = true; } };
}

const Y = v3(0, 1, 0), ELL = v3(), D = v3(), Q = new THREE.Quaternion(), POL = v3(), H1 = v3(), UNTEN = v3(0, -1, 0);
/** Linken Arm stellen: Handgelenk w, Finger zeigen nach r (Einheitsvektor), kr(i): Krümmung 0…1 je Finger, dreh um die Hand */
export function armStell(arm, w, r, kr, dreh = 0) {
  const L1 = 30, L2 = 28, d = D.copy(w).sub(SCHULTER), l = clamp(d.length(), 6, L1 + L2 - 0.5); d.normalize(); const a = (L1 * L1 - L2 * L2 + l * l) / (2 * l), hq = Math.sqrt(max(0, L1 * L1 - a * a)); POL.set(0.15, 1, -0.25); POL.addScaledVector(d, -POL.dot(d)).normalize(); ELL.copy(SCHULTER).addScaledVector(d, a).addScaledVector(POL, hq);
  const leg = (o, p, z) => { o.position.copy(p); o.quaternion.setFromUnitVectors(Y, H1.copy(z).sub(p).normalize()); }; leg(arm.o, SCHULTER, ELL); leg(arm.u, ELL, w); const H = arm.h.group; H.position.copy(w); H.quaternion.setFromUnitVectors(UNTEN, r).multiply(Q.setFromAxisAngle(Y, dreh)); for (let i = 0; i < 5; i++) { const k = kr(i); for (const [n, f] of [['a', 0.5], ['b', 0.9], ['c', 0.8]]) arm.h.bones[`f${i}${n}`].rotation.x = -k * f * (i ? 1 : 0.7); }
}
