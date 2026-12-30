// Aufbau der Uhrwerk-Kathedrale: alles, was steht, und alles, was sich dreht, schwingt und schreitet.
import * as THREE from 'three';
import { W, v3, clamp, lerp, damp, wrap, rand } from '../../kern/welt.js';
import { make, many, geo, Batch } from '../../kern/modelle.js';
import { solid } from '../../kern/kulisse.js';
import { play } from '../../kern/ton.js';
import { fx } from '../../kern/effekte.js';
import { Schar, Arm, still } from '../leben.js';
import * as N from './uhrwerk-netz.js';
import { Netz, band, rinne, mauer, schacht, dach, wandband, quer, Fein } from './uhrwerk-form.js';
import { rig } from '../../kern/rig.js';
import { Tod, SCHIENE } from './uhrwerk-tod.js';
const { sin, cos, PI, abs, hypot, atan2, max, min } = Math, TAU = PI * 2, M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), Y = v3(0, 1, 0), Z = v3(0, 0, 1);
/** Lage eines Rads: Ort, Drehung um y, Kippung um x, Eigendrehung um die Achse a, Größe */
const lage = (p, ry, rx, a, spin, s) => M.compose(p, Q.setFromEuler(E.set(rx, ry, 0, 'YXZ')).multiply(Q2.setFromAxisAngle(a, spin)), v3(s, s, s));
/** Spiegelbild einer Geometrie an x = 0 */
function spiegel(g) { const h = g.clone(); for (const n of ['position', 'aN', 'aH']) { const a = h.attributes[n].array, k = h.attributes[n].itemSize; for (let i = 0; i < a.length; i += k) a[i] = -a[i]; } const x = h.index.array; for (let i = 0; i < x.length; i += 3) { const t = x[i]; x[i] = x[i + 1]; x[i + 1] = t; } return h; }
const zu = (x, z, X, Zz) => atan2(X - x, Zz - z); // Drehung, damit +z von (x, z) nach (X, Zz) zeigt
/** Große Pfeiler: Vierung um die Uhr (Winkel in Grad ab zwölf, Abstand) und Langhaus */
const VIERUNG = [[30, 41], [70, 47], [100, 45.5], [140, 42.5], [210, 42], [250, 48.5], [290, 50], [330, 41.5]].map(([a, r]) => [sin(a * PI / 180) * r, -cos(a * PI / 180) * r]);
const SCHIFF = [[-12, 34.5], [-12, 45], [-12, 55.5], [6.5, 45], [6.5, 55.5]];
export const ORGEL = [76, 4], GLOCKE = v3(-34, 28.6, -41), PIVOT = v3(-3, 32.9, 50), BEICHTE = [-50.5, 21], ALTAR = [31, -57], BECKEN = [53, 38];

export class Bau {
  constructor(K, h) {
    this.K = K; this.g = h.g; this.h = h; const B = this.B = h.bahn; this.t = 0; this.auge = v3(); const F = [0, 1, 2].map(k => B.felder[K._halt(k)].pos.y); this.weit = new Batch(100); this.liftY = k => k <= 1 ? lerp(F[0], F[1], k) : lerp(F[1], F[2], k - 1);
    const vorher = new Set(h.g.children); this._gruft(h, B); this._uhr(h, B); this._schiff(h); this._chor(h); this._orgel(h); this._west(h); this._turm(h, B); this._dach(h, B); this._werk(h); this._volk(h); for (const [id, m] of this.weit.items) B.huelle.fest(id, m);
    for (const o of h.g.children) if (o.isMesh && !o.isInstancedMesh && !vorher.has(o)) { o.updateMatrix(); B.huelle.fest(o.geometry, o.matrix); } // Mauern, Rutschen und Dach halten Schüsse auf
    this.fernbau = this.weit.lod(null); h.g.add(this.fernbau.group); this.wart = 0;
  }
  // --- Krypta ---
  _gruft(h, B) {
    const K = this.K, wand = new Netz(), deck = new Netz(), bahn = new Netz(), lin = P => new THREE.CatmullRomCurve3(P.map(p => v3(...p)), false, 'centripetal').getSpacedPoints(44), ausser = p => hypot(p.x, p.z) > N.GRUBE - 0.4 && N.nische(p.x, p.z) > 3.2;
    schacht(wand, 0, 0, N.GRUBE + 0.1, N.KB, 0, 96, p => N.graben(p.x * 1.02, p.z * 1.02).d > N.GRABEN); for (const R of [N.RAMPE_W, N.RAMPE_O, N.RAMPE_C]) for (const s of [1, -1]) mauer(wand, deck, lin(R), s * N.GRABEN, 0, 0.35, ausser);
    const S = N.SCHACHT, NI = N.NISCHE.map(p => v3(...p)), NP = Array.from({ length: 7 }, (_, i) => NI[0].clone().lerp(NI[1], i / 6)); for (const s of [1, -1]) mauer(wand, deck, NP, s * 3.3, 0, 0.35, p => N.graben(p.x, p.z).d > N.GRABEN - 0.2); schacht(wand, S[0], S[1], 3.3, NI[1].y - 1, 0, 24, p => (p.x - S[0]) * (NI[0].x - NI[1].x) + (p.z - S[1]) * (NI[0].z - NI[1].z) < 0.4);
    h.g.add(wand.stoff('uhrwerk_mauer', 0.5)); h.b.put(deck.fest(0.5), 0, 0, 0);
    band(bahn, K._kurve([...N.RAMPE_W, [-N.RAD_X, N.KY, 0]], 44), 5); band(bahn, K._kurve([[N.RAD_X, N.KY, 0], N.KNOTEN.K4], 8), 5); h.g.add(bahn.stoff('uhrwerk_strasse', 0.7, { doppelt: true }));
    this.arme = [0, 1].map(k => { const g = new THREE.Group(); g.add(make('uw_arm')); g.position.set(k ? N.RAD_X : -N.RAD_X, N.KY, 0); h.g.add(g); return g; });
    const frei = (x, z, m) => !(B.naechst(x, z, (w, y) => y < -0.8)?.d < m); for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * TAU, x = sin(a) * 18.9, z = -cos(a) * 18.9; if (frei(x, z, 4.4)) h.setz('uw_gruftsaeule', x, z, -a, [1, 1.04, 1], N.KB); }
    for (const g of [35, 152, 208]) { const a = g * PI / 180, x = sin(a) * 20.3, z = -cos(a) * 20.3; h.setz('uw_gebein', x, z, zu(x, z, 0, 0), [0.9, 0.78, 0.9], N.KB); } for (const [x, z, r] of [[-3.6, 14.8, 0.4], [3.8, 15.6, -0.2], [4.4, -14.6, 2.9], [14.5, -11.6, 0.9], [-15.4, 11, -1]]) h.setz('uw_sarkophag', x, z, r, 1, N.KB); for (const [x, z] of [[0.2, 15], [7.6, 14.6], [7, -15.8], [-12.4, 13.8], [13, 13.6], [16.4, -8.6]]) h.setz('uw_leuchter', x, z, x, 1.1, N.KB);
  }
  // --- Uhr ---
  _uhr(h, B) {
    for (let i = 0; i < 12; i++) h.b.put('uw_blatt', 0, 0, 0, -i * PI / 6); h.b.put('uw_ziffern', 0, -0.34, 0); h.b.put('uw_nabe', 0, N.NY, 0); h.b.put('uw_minute', 0, N.NY, -4.4, [-Math.atan((N.NY - N.RY) / 16.2), 0, 0]);
    this.zeiger = new THREE.Group(); this.zeiger.position.y = N.NY; this.balken = new THREE.Group(); this.balken.position.z = -4.4; this.zz = new Fein(this.balken, 'uw_zeiger', 48); this.zeiger.add(this.balken); h.g.add(this.zeiger); h.haelt(this.balken, geo('uw_zeiger~')); this.sekunde = still(make('uw_sekunde')); this.sekunde.position.y = 0.42; h.g.add(this.sekunde);
    const boden = new Netz(), wange = new Netz(), rand = new Netz(); for (const s of [1, 3, 5, 7, 9, 11, 12]) { const P = N.gefaelle(this.K._kurve([N.pol(s, N.RB, N.BY), ...N.rutsche(s), this.K.knoten[N.rutschZiel(s)]], 26)); rinne(boden, wange, rand, P, 4.2); for (const i of [6, 10, 14, 18]) if (P[i].y > 1.3 && !(B.naechst(P[i].x, P[i].z, (w, y) => w.id !== 'RUTSCHE' && y < P[i].y)?.d < 4.4)) h.b.put('uw_stuetze', P[i].x, P[i].y - 0.42, P[i].z, atan2(P[i + 1].x - P[i].x, P[i + 1].z - P[i].z), [0.8, P[i].y - 0.42, 1]); const [x, , z] = N.pol(s, N.RB, 0); h.setz('uw_balkon', x, z, PI - s * PI / 6, 1, 0); } h.g.add(boden.stoff('uhrwerk_strasse', 0.8, { doppelt: true })); h.b.put(wange.fest(0.2), 0, 0, 0); h.b.put(rand.fest(0.85), 0, 0, 0);
    this.truhenort = new THREE.Group(); const t = make('uw_truhe'); this.deckel = make('uw_deckel'); this.deckel.position.set(0, 0.8, -0.55); t.add(this.deckel); t.position.set(-3.05, N.BY, 0.2); t.rotation.y = PI / 2; t.scale.setScalar(1.15); this.truhenort.add(t); h.g.add(this.truhenort); this.truhe_ = t; this.auf = 0;
  }
  // --- Pfeiler, Rippen, Außenwände, Langhaus ---
  _schiff(h) {
    const rip = (x, z, X, Zz, s, y = 30) => h.b.put('uw_rippe', x, y, z, zu(x, z, X, Zz) + PI, s); for (const [x, z] of VIERUNG) { h.setz('uw_pfeiler', x, z, atan2(x, z), 1.12, 0); h.belege(x, z, 2.4); rip(x, z, 0, 0, 1.28, 33.4); } for (const [x, z] of SCHIFF) { h.setz('uw_pfeiler', x, z, 0, 1, 0); h.belege(x, z, 2.2); }
    const bg = ([x, z], [X, Zz], y, hoch) => { const l = hypot(X - x, Zz - z); h.b.put('uw_bogen', (x + X) / 2, y, (z + Zz) / 2, atan2(-(Zz - z), X - x), [l / 10.5, hoch, 1]); }; const V = VIERUNG; for (const i of [0, 1, 2]) bg(V[i], V[i + 1], 17, 1.5); bg(V[3], SCHIFF[3], 17, 1.5); bg(V[4], SCHIFF[0], 13.5, 1.1); bg(SCHIFF[0], SCHIFF[1], 13.5, 1); bg(SCHIFF[1], SCHIFF[2], 13.5, 1); bg(SCHIFF[3], SCHIFF[4], 13.5, 1);
    const LS = [[SCHIFF[1], SCHIFF[3]], [SCHIFF[2], SCHIFF[4]], [SCHIFF[1], SCHIFF[4]], [SCHIFF[2], SCHIFF[3]]]; for (const [a, b] of LS) { const l = hypot(a[0] - b[0], a[1] - b[1]) / 2 / 12.9; rip(...a, ...b, [1, 0.78, l]); rip(...b, ...a, [1, 0.78, l]); }
    for (let i = 0; i < 24; i++) { if (i === 0 || i === 12) continue; const a = i / 24 * TAU, x = sin(a) * 86, z = -cos(a) * 86; this.weit.put('uw_wand', x, 0, z, zu(x, z, 0, 0), [1.035, 1, 1]); } this.weit.put('uw_portal', 0, 0, 80, PI, 1); this.rose = new Fein(h.g, 'uw_rose', 60); still(this.rose.g); this.rose.g.position.set(0, 27, 79.4); this.rose.g.rotation.y = PI;
    for (let i = 0; i < 9; i++) for (const x of [3.1, -9]) if (i !== 1 && i !== 7 && !(x < 0 && i === 4)) h.setz('uw_bank', x, 41.5 + i * 2.05, 0, [x < 0 ? 0.9 : 1, 1, 1], 0); h.belege(3, 50, 8); h.belege(-9, 50, 6);
    this.pendel = new THREE.Group(); this.pendel.position.copy(PIVOT); this.pp = new Fein(this.pendel, 'uw_pendel', 40); h.g.add(this.pendel); h.haelt(this.pendel, geo('uw_pendel~')); h.b.put(solid(new THREE.BoxGeometry(0.5, 7, 0.5), 0.2), PIVOT.x, PIVOT.y + 3.4, PIVOT.z); this.pend = { z: PIVOT.z, tief: 0, w: 1 };
  }
  // --- Chor und Turm des Todes ---
  _chor(h) {
    this.weit.put('uw_turm', 0, 0, -76, 0, 1); h.belege(0, -76, 12); this.umlauf = new Fein(h.g, 'uw_umlauf', 40); this.umlauf.g.position.set(0, 0.02, -75.4); still(this.umlauf.g); this.um = 0; this.eile = 0; h.setz('uw_altar', ...ALTAR, zu(...ALTAR, 20, -49), 1, 0); h.belege(...ALTAR, 5); for (const [x, z] of [[24.5, -57.5], [36.5, -51.5], [-9, -66], [9, -66]]) h.setz('uw_leuchter', x, z, 0, 1.5, 0); for (const [x, z, r] of [[-17, -67, 0.6], [17, -66, -0.6]]) h.setz('uw_sarkophag', x, z, r, 1.15, 0);
    const T = new THREE.CylinderGeometry(0.22, 0.22, 88, 6).rotateX(PI / 2), g = solid(T, 0.16), q = solid(new THREE.BoxGeometry(4.4, 0.4, 0.4), 0.16); for (const s of [1, -1]) h.b.put(g, s * 1.5, SCHIENE, -37); for (let i = 0; i < 9; i++) h.b.put(q, 0, SCHIENE + 0.3, -80 + i * 10); this.tod = new Tod(h.g);
  }
  // --- Orgel ---
  _orgel(h) {
    const [x, z] = ORGEL; h.setz('uw_orgel', x, z, -PI / 2, 1, 0); h.belege(x, z, 12); const G = this.orgel = new THREE.Group(); G.position.set(x, 0, z); G.rotation.y = -PI / 2; const o = this.spieler = make('uw_organist'); o.position.z = 4.7; o.scale.setScalar(1.15); G.add(o); h.g.add(still(G)); this.haende = [1, -1].map(s => ({ s, a: new Arm(G, 'uw_aermel', 0.4, 1.0, 1.0, v3(s, -0.4, 0.6)), von: v3(s * 0.46, 2.5, 4.35) })); still(G); this.dampf = 0; this.spiel = 0;
    for (const s of [1, -1]) { h.setz('uw_leuchter', x - 5, z + s * 9, 0, 1.7, 0); h.setz('uw_sarkophag', x - 5, z + s * 14.5, PI / 2, 1.2, 0); }
  }
  // --- Beinhaus, Beichtstuhl, Taufkapelle ---
  _west(h) {
    for (const [x, z] of [[-77, -5], [-77.6, 4.2], [-76.4, 13.2]]) { h.setz('uw_gebein', x, z, zu(x, z, -60, 5), 1.05, 0); h.belege(x, z, 4.5); } h.setz('uw_beichtstuhl', ...BEICHTE, zu(...BEICHTE, -50, 12), 1.15, 0); h.setz('uw_beichtstuhl', -41.5, 23.4, zu(-41.5, 23.4, -42, 14), 1.1, 0); h.belege(...BEICHTE, 3); for (const [x, z] of [[-56, 19], [-45.8, 22.6], [-71, -2], [-71.5, 10]]) h.setz('uw_leuchter', x, z, 0, 1.4, 0);
    h.setz('uw_becken', ...BECKEN, 0.4, 1.25, 0); h.belege(...BECKEN, 3); for (const [x, z] of [[58, 42], [49, 44], [57, 33]]) h.setz('uw_leuchter', x, z, 0.6, 1.5, 0); for (const [x, z, r] of [[63, 27, 1.2], [60.5, 50, 0.7], [44, 56, 0.5]]) h.setz('uw_sarkophag', x, z, r, 1.2, 0); for (const [x, z] of [[66, 40], [52, 56]]) h.setz('uw_pfeiler', x, z, 0, 1.1, 0); for (const [x, z, r] of [[-20.5, 37, 0], [-25, 37, 0], [-20.5, 40.5, 0], [-25, 40.5, 0], [-20.5, 44, 0], [20, 44.5, 0.8]]) h.setz('uw_bank', x, z, r, 1, 0);
  }
  // --- Glockenturm mit Aufzug ---
  _turm(h, B) {
    for (const [x, z] of [[-23.2, -46.4], [-25.4, -30.8], [-44.7, -36.6], [-36.6, -53.2]]) { h.setz('uw_bein', x, z, 0, [1, 1, 1], 0); h.belege(x, z, 2); } this.weit.put('uw_helm', -33.5, 30, -41.5, 0.3, [1.5, 1.35, 1.5]); const bk = (a, b, y, d) => { const l = hypot(b[0] - a[0], b[1] - a[1]); h.b.put(solid(new THREE.BoxGeometry(l, d, d), 0.3), (a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, atan2(-(b[1] - a[1]), b[0] - a[0])); }; bk([-23.2, -46.4], [-44.7, -36.6], 29.7, 0.9); bk([-25.4, -30.8], [-36.6, -53.2], 29.7, 0.9); bk([-23.2, -46.4], [-25.4, -30.8], 13, 0.5); bk([-44.7, -36.6], [-36.6, -53.2], 24, 0.5);
    this.glocke = new THREE.Group(); this.glocke.position.copy(GLOCKE); this.glocke.rotation.y = 0.45; this.schwung = new THREE.Group(); this.gg = new Fein(this.schwung, 'uw_glocke', 40); this.glocke.add(this.schwung); h.g.add(this.glocke); h.haelt(this.schwung, geo('uw_glocke~')); this.laut = { n: 0, t: -99 };
    const S = N.SCHACHT; this.korb = make('uw_korb'); this.korb.position.set(S[0], 0, S[1]); h.g.add(this.korb); h.haelt(this.korb, solid(new THREE.CylinderGeometry(2.75, 2.75, 0.28, 16).translate(0, -0.14, 0), 0.5)); this.gewicht = many('uw_gewicht', 3, { line: false }); h.g.add(still(this.gewicht.group)); this.ketten = many(solid(new THREE.CylinderGeometry(0.06, 0.06, 1, 5).translate(0, 0.5, 0), 0.12), 5, { line: false }); h.g.add(still(this.ketten.group));
    const G = this.liftY(2), st = new Netz(), c = [v3(-30.4, G, -41.2), v3(-29, G, -40.6), v3(S[0] - 2.6, G, S[1] - 1)]; band(st, c, 5, 0.4); h.g.add(st.stoff('uhrwerk_steg', 0.8, { doppelt: true })); const tr = this.trommel = still(make('uw_wandrad', { line: false })); tr.position.set(S[0] + 0.2, 28.6, S[1] - 1.8); tr.scale.setScalar(0.42); h.g.add(tr); const pl = new THREE.TorusGeometry(3.1, 0.18, 5, 22).rotateX(PI / 2); h.b.put(solid(pl, 0.4), S[0], 0.12, S[1]);
  }
  // --- Dach mit Wasserspeiern ---
  _dach(h, B) {
    const w = B.weg('G-W'), P = w.pts, a = new Netz(), m = new Netz(), von = 0.2, bis = 0.8; dach(a, P, 2.95, 6.2, 4.4, von, bis); wandband(m, P, 8.2, -4.2, von, bis, (x, z) => N.land(x, z)); h.g.add(a.stoff('uhrwerk_schiefer', 0.72, { doppelt: true })); h.g.add(m.stoff('uhrwerk_mauer', 0.42, { doppelt: true }));
    for (const id of ['W-E', 'E-A', 'E-G']) { const w = B.weg(id); for (let s = 1.4, k = 0; s < w.L - 1; s += 2.84, k++) for (const e of [1, -1]) { const o = B.ort(w, s, e * (w.breite / 2 - 0.05)), { x, y, z } = o.pos; if (B.naechst(x, z, (q, v) => q !== w && abs(v - y) < 2.5)?.d < 3.3 || Object.values(B.kn).some(q => abs(q.p.y - y) < 2.5 && hypot(q.p.x - x, q.p.z - z) < 4.5)) continue; h.b.put('uw_gelaender', x, y, z, [0, atan2(-o.dir.z, o.dir.x) + (e > 0 ? 0 : PI), e * Math.asin(clamp(o.dir.y, -1, 1))]); } }
    this.speier = []; const n = P.length - 1; for (let i = 0; i < 9; i++) { const k = Math.round(lerp(von + 0.03, bis - 0.05, i / 8) * n), s = i % 2 ? 1 : -1, p = quer(P, k, s * 7.6, -3.2), a = quer(P, k, 0), ry = zu(p.x, p.z, a.x, a.z); this.speier.push({ p, ry, y: ry, w: i * 1.7 }); h.b.put(solid(new THREE.BoxGeometry(2.2, 1.2, 2.8), 0.4), p.x, p.y - 0.62, p.z, ry); }
    this.sSchar = new Schar(h.g, 'uw_speier', 9, 20); this.fl = [geo('uw_fluegel'), spiegel(geo('uw_fluegel'))].map(g => { const m = many(g, 9, { line: false }); h.g.add(still(m.group)); return m; });
  }
  // --- Räderwerk ---
  _werk(h) {
    const n = -PI / 4, C = v3(57, 8, -41), e = v3(cos(n), 0, -sin(n)); this.rad = new Schar(h.g, 'uw_rad', 4, 19); this.klein = new Schar(h.g, 'uw_wandrad', 8, 13);
    /** [Ort, ry, rx, Größe, Übersetzung, Phase] */
    this.R = [[v3(-N.RAD_X, N.KY - 1.35, 0), 0, 0, 1, 1, 0], [v3(N.RAD_X, N.KY - 1.35, 0), 0, 0, 1, 1, 0.03], [C, n, PI / 2, 1.5, 0.55, 0], [C.clone().addScaledVector(e, 17.8).add(v3(0, 9, 0)), n, PI / 2, 0.9, -0.92, 0.05]];
    const wand = g => { const a = g * PI / 180, x = sin(a) * 20.7, z = -cos(a) * 20.7; return [v3(x, -4.2, z), zu(x, z, 0, 0)]; }; this.r = [[v3(0, N.KY - 1.4, 0), 0, -PI / 2, 0.47, 4, 0], [...wand(63), 0, 0.82, 1.4, 0], [...wand(118), 0, 0.82, -1.4, 0], [...wand(240), 0, 0.82, 1.2, 0], [...wand(300), 0, 0.7, -1.5, 0], [C.clone().addScaledVector(e, -13.4).add(v3(0, 10.6, 0)), n, 0, 0.98, -1.55, 0], [C.clone().addScaledVector(e, -13).add(v3(0, -4, 1)), n, 0, 0.8, 1.9, 0.1], [C.clone().addScaledVector(e, 14).add(v3(0, -4.4, 1)), n, 0, 0.9, 1.8, 0]];
    for (const s of [-1, 0, 1]) { const p = C.clone().addScaledVector(e, s * 14).add(v3(1.6, 0, -1.6)); h.setz('uw_bein', p.x, p.z, n, [1, 0.8 + 0.1 * (s + 1), 1], 0); } const q = C.clone().add(v3(1.6, 13, -1.6)); h.b.put(solid(new THREE.BoxGeometry(31, 1.1, 1), 0.28), q.x, q.y + 6, q.z, n); h.belege(C.x, C.z, 11); this.C = C; this.e = e;
  }
  // --- Mönche und Leuchter ---
  _volk(h) {
    this.moenche = new Schar(h.g, 'uw_moench', 14, 22); this.leuchter = new Schar(h.g, 'uw_radleuchter', 6, 24); const V = VIERUNG, tip = ([x, z]) => { const r = hypot(x, z), k = (r - 15.4) / r; return v3(x * k, 47, z * k); }; this.L = [[tip(V[1]), 1.35], [tip(V[3]), 1.3], [tip(V[4]), 1.35], [tip(V[6]), 1.25], [v3(-2.8, 38.4, 60.5), 1.1], [v3(22, 38, 44), 1.05]];
  }
  /** Bewegliches nach dem Stand s stellen: {zeiger, rad: [k1, k2], lift} */
  stell(s) { const [r, y] = N.spitze(((s.zeiger - 1) % 12 + 12) % 12 + 1); this.zeiger.rotation.y = -s.zeiger * PI / 6; this.balken.rotation.x = Math.atan((y - N.NY) / (r - 8.8)); this.arme[0].rotation.y = -N.armWinkel(1, s.rad[0]) - PI / 2; this.arme[1].rotation.y = N.armWinkel(2, s.rad[1]) - PI / 2; this.korb.position.y = this.liftY(s.lift) - 0.02; const b = this.K.balk; this.truhenort.position.set(...N.pol(b, N.RB, 0)); this.truhenort.rotation.y = PI - b * PI / 6; }
  takt(dt, t) {
    this.t = t; const s = this.K.schau, A = W.camera.getWorldPosition(this.auge); this.sekunde.rotation.y = -t * 0.105; this.rose.g.rotation.z = t * 0.035; this.wucht = max(0, (s.wucht ?? 0) - dt * 1.6); s.wucht = this.wucht; this.balken.position.y = this.wucht > 0 ? -0.12 * sin(this.wucht * 19) * this.wucht : 0;
    if ((this.wart -= dt) < 0) { this.wart = 0.2; const riese = rig.scale.x > 3; this.fernbau.sicht(A, 400, riese ? 0 : 0.4, riese || hypot(A.x, A.z) < 60 ? 0 : 42); for (const m of this.B.raender?.children ?? []) if (m.userData.line) { const c = m.geometry.boundingSphere; m.userData.line.visible = !riese && A.distanceTo(c.center) - c.radius < 6; }
      const T = this.tod?.g ?? this.tod?.group ?? this.tod; if (T?.traverse) { const tn = !riese && A.distanceTo(T.getWorldPosition(v3())) < 34; T.traverse(o => { if (o.userData.line) o.userData.line.visible = tn; }); }
      const D = (o, v) => A.distanceTo(v); this.zz.zeig(hypot(A.x, A.z)); this.pp.zeig(hypot(A.x - PIVOT.x, A.z - PIVOT.z)); this.rose.zeig(D(0, v3(0, 20, 79))); this.umlauf.zeig(D(0, v3(0, 2, -75))); this.gg.zeig(D(0, GLOCKE)); this.tief = hypot(A.x, A.z) < 46 && !riese; this.truhenort.visible = D(0, this.truhenort.position) < 60; const wo = D(0, this.orgel.position), nah = wo < 32 && !riese; this.orgel.visible = wo < 62; this.trommel.visible = D(0, this.trommel.position) < 60; this.orgel.traverse(o => { if (o.userData.line) o.userData.line.visible = nah; }); const kn = hypot(A.x - N.SCHACHT[0], A.z - N.SCHACHT[1]) < 30; this.korb.traverse(o => { if (o.userData.line) o.userData.line.visible = kn; }); const sn = hypot(A.x, A.z) < 34; this.sekunde.traverse(o => { if (o.userData.line) o.userData.line.visible = sn; }); }
    // Räder: ständig langsam, beim Umlegen schneller
    this.dreh = (this.dreh ?? 0) + dt * (0.11 + 0.5 * clamp(this.wucht) + (this.werk ?? 0)); this.rad.los(); for (const [p, ry, rx, g, u, ph] of this.R) if (p.y > 0 || this.tief) this.rad.zeig(lage(p, ry, rx, Y, this.dreh * u + ph, g), A.distanceTo(p) - 9 * g); this.rad.ende(); this.klein.los(); for (const [p, ry, rx, g, u, ph] of this.r) if (p.y > 0 || this.tief) this.klein.zeig(lage(p, ry, rx, Z, this.dreh * u + ph, g), A.distanceTo(p)); this.klein.ende();
    // Pendel: in der Ruhe über der Straße, im Ereignis folgt es dem Wagen
    const p = this.pend; this.pendel.position.z = p.z; this.pendel.position.x = p.x ?? PIVOT.x; this.pendel.position.y = PIVOT.y + (p.hoch ?? 0.5); this.pendel.rotation.z = p.fest ?? 0.19 * sin(t * 0.72);
    this.korb.position.y = this.liftY(s.lift ?? 1) - 0.02; const S = N.SCHACHT, y = this.korb.position.y, gy = 25.2 - clamp((y + 2.5) / 20) * 24.6; this.gewicht.set(0, v3(S[0] - 0.2, gy, S[1] + 3.7), 0, 1); const wy = i => 11 + 6 * sin(t * 0.05 + i * 2.4); for (const i of [0, 1]) this.gewicht.set(i + 1, v3(this.C.x + this.e.x * (i ? 6 : -7) - 2.4, wy(i), this.C.z + this.e.z * (i ? 6 : -7) + 2.4), PI * 1.75, 1.25);
    const kt = (i, x, y0, z, y1) => this.ketten.set(i, M.compose(v3(x, y0, z), Q.identity(), v3(1, max(0.1, y1 - y0), 1))); kt(0, S[0], y + 6.3, S[1], 28.8); kt(1, S[0] - 0.2, gy + 3.7, S[1] + 3.7, 29.4); for (const i of [0, 1]) kt(i + 2, this.C.x + this.e.x * (i ? 6 : -7) - 2.4, wy(i) + 4.6, this.C.z + this.e.z * (i ? 6 : -7) + 2.4, 27); kt(4, PIVOT.x, 36, PIVOT.z, 40); this.trommel.rotation.z = y * 0.6;
    // Glocke
    const L = this.laut, q = t - L.t, k = q < L.n * 1.9 + 4 ? min(1, q / 1.2) * min(1, max(0, L.n * 1.9 + 4 - q) / 4) : 0; this.schwung.rotation.x = 0.045 * sin(t * 0.8) + 0.62 * k * sin(q * PI / 0.95);
    // Tod und Umlauf
    this.eile = damp(this.eile, this.tod.f > 0.02 && !this.tod.heim ? 0.75 : 0.07, 1.5, dt); this.um += this.eile * dt; this.umlauf.g.rotation.y = this.um; this.tod.tick(dt, t, A);
    // Orgelspieler
    this.spiel = max(0, this.spiel - dt); const wild = this.spiel > 0 ? 1 : 0.45; this.spieler.rotation.x = 0.05 * sin(t * 0.7) * (1 + wild); this.spieler.rotation.y = 0.12 * sin(t * 0.43); for (const { s, a, von } of this.haende) a.setz(von, v3(s * 0.6 + 0.55 * sin(t * (0.9 + wild) + s), 2.0 + 0.1 * abs(sin(t * (2.2 + 3 * wild) + s)), 3.25)); this.dampf -= dt; if (this.dampf < 0) { this.dampf = this.spiel > 0 ? 0.22 : 1.6; if (A.distanceTo(this.orgel.position) < 85) { const u = rand(-11, 11); fx.qualm(this.orgel.localToWorld(v3(u, abs(u) < 4 ? 25.5 : 21, 0.6)), this.spiel > 0 ? 0.8 : 0.45); } }
    // Truhe
    this.offen = max(0, (this.offen ?? 0) - dt); this.auf = damp(this.auf, this.offen > 0 ? 1 : 0, 5, dt); this.deckel.rotation.x = -1.9 * this.auf;
    // Wasserspeier sehen dir nach und atmen
    this.sSchar.los(); let j = 0; const wach = this.wach ?? 0; for (const x of this.speier) { const d = A.distanceTo(x.p), z = d < 40 ? clamp(wrap(atan2(A.x - x.p.x, A.z - x.p.z) - x.ry), -1, 1) : 0; x.y += clamp(wrap(x.ry + z - x.y), -0.35, 0.35) * dt; M.compose(x.p, Q.setFromEuler(E.set(0.03 * sin(t * 0.6 + x.w), x.y, 0, 'YXZ')), v3(1.15, 1.15 + 0.02 * sin(t * 0.9 + x.w), 1.15)); if (d < 75 && !x.weg) { this.sSchar.zeig(M, d); for (const s of [0, 1]) { const f = (s ? 1 : -1) * (0.5 + 0.12 * sin(t * 0.5 + x.w) + wach * 0.5 * sin(t * 6)); const o = v3(s ? -0.42 : 0.42, 2.0, -0.35).multiplyScalar(1.15).applyQuaternion(Q).add(x.p); this.fl[s].set(j, new THREE.Matrix4().compose(o, Q.clone().multiply(Q2.setFromEuler(E.set(-0.2, f, (s ? -1 : 1) * 0.35, 'YXZ'))), v3(1, 1, 1))); } j++; } } this.sSchar.ende(); for (const f of this.fl) { f.nur(j); f.group.visible = j > 0; }
    // Mönche: zwei Reihen gleiten im Kreis
    this.moenche.los(); for (let i = 0; i < 14; i++) { const r = i < 8, w = (r ? t * 0.055 + i * 0.27 : -t * 0.06 + i * 0.36), c = r ? [23, 40.5, 8, 4.4] : [58, -20.5, 8.5, 4], x = c[0] + cos(w) * c[2], z = c[1] + sin(w) * c[3], d = (r ? 1 : -1), dx = -sin(w) * c[2] * d, dz = cos(w) * c[3] * d; M.compose(v3(x, 0.05 + 0.03 * sin(t * 1.1 + i), z), Q.setFromEuler(E.set(0.03 * sin(t * 0.8 + i), atan2(dx, dz), 0, 'YXZ')), v3(1.15, 1.15, 1.15)); this.moenche.zeig(M, hypot(A.x - x, A.z - z)); } this.moenche.ende();
    this.leuchter.los(); this.L.forEach(([p, g], i) => { M.compose(p, Q.setFromEuler(E.set(0.022 * sin(t * 0.34 + i), t * 0.02 + i, 0.022 * sin(t * 0.29 + i * 2), 'XZY')), v3(g, g, g)); this.leuchter.zeig(M, A.distanceTo(p) - 12); }); this.leuchter.ende();
  }
  laeute(n) { this.laut = { n, t: this.t }; for (let i = 1; i < n; i++) setTimeout(() => { if (this.laut.n === n && this.glocke.parent) play('k_uhrwerk_glocke', { at: GLOCKE, vol: 0.8, ref: 60 }); }, i * 1900); }
  truhe() { this.offen = 2.6; }
  async maehen(S, wagen, hieb) { await this.tod.maehen(S, wagen, hieb); }
  async vorschau(S) { await this.tod.maehen(S, [], () => {}, 1.9, 2.4); }
  weg() { this.laut.n = 0; }
}
