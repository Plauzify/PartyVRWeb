// Aufbau des Walfriedhofs: alles, was steht, dazu Eis, Schollen, Haken und Seilkorb. Was von selbst lebt, steht in walfriedhof-leben.js.
import * as THREE from 'three';
import { W, v3, clamp, lerp, ease } from '../../kern/welt.js';
import { make, many, geo, has, Batch } from '../../kern/modelle.js';
import { solid, body } from '../../kern/kulisse.js';
import { texture } from '../../kern/texturen.js';
import { play } from '../../kern/ton.js';
import { fx } from '../../kern/effekte.js';
import { rig } from '../../kern/rig.js';
import * as N from './walfriedhof-netz.js';
import { Eis } from './walfriedhof-eis.js';
import { Leben } from './walfriedhof-leben.js';
const { sin, cos, PI, abs, hypot, atan2, max, min, round } = Math, TAU = PI * 2, SEIL = 5.1;
export const zu = (x, z, X, Z) => atan2(X - x, Z - z); // Drehung, damit +z von (x, z) nach (X, Z) zeigt
export const still = o => { o.traverse(x => { x.userData.noShadow = true; }); return o; };
/** Freies Netz aus Vierecken mit eigener Oberfläche */
export class Netz {
  P = []; U = []; I = [];
  vier(a, b, c, d, ua, ub, uc, ud) { const n = this.P.length / 3; for (const p of [a, b, c, d]) this.P.push(p.x, p.y, p.z); for (const u of [ua, ub, uc, ud]) this.U.push(...(u ?? [0, 0])); this.I.push(n, n + 1, n + 2, n, n + 2, n + 3); return this; }
  form() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2)); g.setIndex(this.I); g.computeVertexNormals(); return g; }
  netz(tex, ton, o = {}) { return body(this.form(), 1, { uv: true, line: 0, mat: { map: texture(tex, { tone: ton }), line: false, double: o.doppelt } }); }
}
const zahn = (x, s) => { const f = x * s; return abs(((sin(f * 12.9898) * 43758.5453) % 1)); };
/** Gletscherkante: Linie von oben gesehen, das Eis steht links davon (in Laufrichtung). h(k) Höhe, zackige Oberkante, dahinter fällt es auf den Anteil tief ab */
function kante(P, y0, h, tief, seed, N1, rueck = 9) {
  const n = P.length - 1; let u = 0; const oben = i => h(i / n) * (0.9 + 0.17 * zahn(i * 3.7 + seed, 1.13)), vor = i => 1.1 * (zahn(i * 1.9 + seed, 2.31) - 0.5); const L = P.map((p, i) => { const a = P[max(0, i - 1)], b = P[min(n, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l; return { p, nx, nz, H: oben(i), v: vor(i) }; });
  for (let i = 1; i <= n; i++) { const A = L[i - 1], B = L[i], l = hypot(B.p[0] - A.p[0], B.p[1] - A.p[1]) / 9, q = (o, t, y) => v3(o.p[0] + o.nx * (t + o.v * y), y0 + o.H * y, o.p[1] + o.nz * (t + o.v * y)); let v = 0; for (const [ya, yb, ta, tb] of [[0, 0.45, 0, 0.5], [0.45, 1, 0.5, 1.6]]) { const a = q(A, ta, ya), b = q(B, ta, ya), c = q(B, tb, yb), d = q(A, tb, yb), w = (yb - ya) * (A.H + B.H) / 18; N1.vier(a, b, c, d, [u, v], [u + l, v], [u + l, v + w], [u, v + w]); v += w; } const a = q(A, 1.6, 1), b = q(B, 1.6, 1), c = v3(B.p[0] + B.nx * rueck, y0 + B.H * tief, B.p[1] + B.nz * rueck), d = v3(A.p[0] + A.nx * rueck, y0 + A.H * tief, A.p[1] + A.nz * rueck); N1.vier(a, b, c, d, [u, 0.02], [u + l, 0.02], [u + l, 0.03], [u, 0.03]); u += l; }
}
const glatt = (P, n) => new THREE.CatmullRomCurve3(P.map(p => v3(p[0], 0, p[1])), false, 'centripetal').getSpacedPoints(n).map(p => [p.x, p.z]);
export const WAND = [[14, -76], [26, -73], [38, -71], [52, -70], [66, -66], [78, -58], [85, -46], [88, -32]], KALB = [0.42, 0.62]; // Abbruchstelle der Wand

export class Bau {
  constructor(K, h) {
    this.K = K; this.h = h; this.g = h.g; const B = this.B = h.bahn; this.eis = new Eis(B); h.g.add(this.eis.g); this.r = K.eis.map(() => 0); this.weit = new Batch(90);
    this._insel(h); this._bruecke(h, B); this._schaedel(h, B); this._schiff(h); this._klippe(h, B); this._werk(h, B); this._hafen(h, B); this._gletscher(h, B); this._ufer(h, B); this._sonder(h, B); for (const [id, m] of this.weit.items) B.huelle.fest(id, m); this.fern = this.weit.lod(null); h.g.add(this.fern.group);
    // Bewegtes: Schollen, Haken, Seilkorb, Bruchring
    this.schollen = many('wf_faehre', 6); still(this.schollen.group); h.g.add(this.schollen.group); this.lage = K.eis.map(() => null); this.haken = new THREE.Group(); this.haken.add(make('wf_haken')); const kabel = body(new THREE.CylinderGeometry(0.04, 0.04, 40, 5).translate(0, 20, 0), 0.2); this.haken.add(kabel); this.haken.visible = false; still(this.haken); h.g.add(this.haken);
    this._seil(h, B); this.brocken = many('wf_bruch0', 14); still(this.brocken.group); this.brocken.nur(0); this.brocken.group.visible = false; h.g.add(this.brocken.group); this.leben = new Leben(this, h); this.t = 0; for (const [n, o] of Object.entries({ fern: this.fern, schollen: this.schollen, brocken: this.brocken, korb: this.korbg, haken: this.haken, eis: this.eis.g, ...this.leben.gruppen() })) (o.group ?? o).name = 'wal_' + n;
  }
  // --- Insel mit dem aufgeschnittenen Wal ---
  _insel(h) {
    const [x, y, z] = N.KNOTEN.M, g = new THREE.CircleGeometry(4.5, 30).rotateX(-PI / 2), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + x) / 3.6, (p.getZ(i) + z) / 3.6); const m = body(g, 1, { uv: true, line: 0, mat: { map: texture(N.STEIN[0], { tone: N.STEIN[1] }), line: false } }); m.position.set(x, y + 0.07, z); m.userData.noShadow = true; h.g.add(m);
    h.setz('wf_kadaver', 9.6, 11.4, 0.74, 1, 0.0); h.belege(9.6, 11.4, 8); h.setz('wf_speck', -9.5, 1.2, 1.7, 1, 0.12); h.setz('wf_winde', 4.9, 7.4, 0.4, 1, 0.3); h.setz('wf_faesser', -1.4, -8.2, 0.9, 0.9, 0.02); h.setz('wf_boot', 10.4, -5.6, 2.3, 1, 0.02); h.setz('wf_laterne', -4.7, -1.8, 2.4, 1.3, 0.3); h.setz('wf_laterne', 5.4, -1.2, 0.6, 1.3, 0.3);
  }
  // --- Wirbelbrücke ---
  _bruecke(h, B) { const w = B.weg('M-T'); for (let s = 5.4; s < w.L - 6; s += 2.62) { const o = B.ort(w, s); if (o.pos.y - B.hoehe(o.pos.x, o.pos.z) < 0.7) continue; h.b.put('wf_glied', o.pos.x, o.pos.y - 0.1, o.pos.z, [-Math.asin(o.dir.y), atan2(o.dir.x, o.dir.z), 0], [1, 1, 1.08]); } }
  // --- Schädeltor und Rippenkathedrale ---
  _schaedel(h, B) {
    const w = B.weg('C-D'), o = B.ort(w, 20.2), y = N.EIS - 0.1; h.setz('wf_schaedeltor', o.pos.x, o.pos.z, atan2(-o.dir.x, -o.dir.z), 1.06, y); this.rippen = []; let s = 29.5; for (let k = 0; s < w.L - 3; k++, s += 3.95) { const q = B.ort(w, s); h.setz('wf_rippe', q.pos.x, q.pos.z, atan2(q.dir.x, q.dir.z), [1, 1.04 - 0.012 * k, 1.04], q.pos.y - 0.2); this.rippen.push(q); }
    // Der Schwanz verlässt den Weg und sinkt ins Eis
    const e = this.rippen.at(-1), ex = e.dir.x, ez = e.dir.z, y0 = e.pos.y - 0.2 + 12.9, C = new THREE.CatmullRomCurve3([v3(e.pos.x, y0, e.pos.z), v3(e.pos.x + ex * 4, y0 - 0.3, e.pos.z + ez * 4), v3(e.pos.x + ex * 10 + 0.4, y0 - 2.4, e.pos.z + ez * 10), v3(e.pos.x + ex * 16 + 1.6, y0 - 7.6, e.pos.z + ez * 16), v3(e.pos.x + ex * 19 - 1.6, -0.9, e.pos.z + ez * 22)], false, 'centripetal'), l = C.getLength(); for (let s = 3.1, k = 0; s < l; k++) { const t = lerp(1, 0.46, s / l), p = C.getPointAt(s / l), d = C.getTangentAt(s / l); h.b.put('wf_wirbel', p.x, p.y, p.z, [-Math.asin(d.y), atan2(d.x, d.z), 0.06 * sin(k * 2)], [1.32 * t, 1.25 * t, 1.12 * t]); s += 2.3 * t; }
    this.herzort = B.ort(w, 41.5).pos.clone().setY(11.9);
    for (const [k, ab, id, m] of [[2, 6.9, 'wf_eisblock', 1.2], [5, -7.4, 'wf_eisblock', 1.35]]) { const q = B.ort(w, 27 + k * 4, ab); h.setz(id, q.pos.x, q.pos.z, atan2(-q.dir.z, q.dir.x) + k, m); }
  }
  // --- Der zerdrückte Fänger ---
  _schiff(h) {
    const S = (id, l, q, y, ry = 0, s = 1) => { const [x, , z] = N.amSchiff(l, q); h.setz(id, x, z, N.SR + ry, s, y); }, W = (id, l, q, y, ry = 0, s = 1) => { const [x, , z] = N.amSchiff(l, q); this.weit.put(id, x, y, z, N.SR + ry, s); }; // Bohlen auf dem ganzen Deck, dazu Schnee an der Bordwand
    const halb = l => 7.3 * Math.sqrt(max(0, 1 - max(0, (l - 6) / 27.5) ** 2.6)) * (1 - 0.32 * max(0, (-l - 12) / 19) ** 2) * 1.02, D = new Netz(), R = new Netz(), P = (l, q, y) => v3(...N.amSchiff(l, q, N.DECK + y)); for (let k = 0; k < 24; k++) { const a = -30.2 + k * 2.6, b = min(32.4, a + 2.6), A = halb(a), B_ = halb(b), u = (l, q) => [l / 3.6, q / 3.6]; D.vier(P(a, A, -0.06), P(b, B_, -0.06), P(b, -B_, -0.06), P(a, -A, -0.06), u(a, A), u(b, B_), u(b, -B_), u(a, -A)); for (const s of [1, -1]) { if (abs(a) > 19) continue; const w = i => 0.7 + 1.1 * zahn(i * 1.7 + s, 1.9), wa = w(k), wb = w(k + 1); R.vier(P(a, s * (A - 0.1), 0.24), P(b, s * (B_ - 0.1), 0.24), P(b, s * (B_ - wb), -0.03), P(a, s * (A - wa), -0.03), [k * 0.4, 0], [k * 0.4 + 0.4, 0], [k * 0.4 + 0.4, 0.3], [k * 0.4, 0.3]); } } const deck = D.netz(N.HOLZ[0], 0.62, { doppelt: true }), rand = R.netz('walfriedhof_boden', 0.9, { doppelt: true }); rand.userData.noShadow = true; h.g.add(deck, rand); this.B.huelle.fest(deck.geometry, new THREE.Matrix4()); W('wf_bug', 0, 0, 0); W('wf_heck', 0, 0, 0); W('wf_bresche', 0, 0, 0); W('wf_mast0', 12.5, 5.3, N.DECK - 0.1, 0.05); W('wf_mast1', -12, -5.2, N.DECK - 0.1, -0.08);
    S('wf_winde', 17, -4.9, N.DECK - 0.1, 0.3); S('wf_faesser', 7.6, -5.4, N.DECK - 0.1, 1.5); S('wf_faesser', -15.6, 5.5, N.DECK - 0.1, -1.4, 0.95); S('wf_speck', -19.6, 5, N.DECK - 0.1, PI / 2, 0.85); S('wf_boot', 5.4, 5.7, N.DECK + 0.1, 0.04, 0.8); S('wf_ofen', -5.2, -5.6, N.DECK - 0.1, PI / 2, 0.9); for (const [l, q] of [[20.5, 5.2], [20.5, -4.6], [3, -5.9], [-3, 6], [-19, -5.4], [-20.5, 5.2]]) S('wf_laterne', l, q, N.DECK - 0.1, q > 0 ? 0 : PI, 1.05);
    this.kran = N.amSchiff(-1.5, 5.4, N.DECK - 0.1); for (const [l, q] of [[12.5, 5.3], [-12, -5.2], [-1.5, 5.4]]) { const p = N.amSchiff(l, q); h.belege(p[0], p[2], 1.2); }
    for (const [l, q, r, s] of [[-23, -9.6, 0.3, 1.2], [-13, 9.8, 2.8, 1.25], [14, 10.2, 3.1, 1.3], [25, -7.6, 0.1, 1.2], [13, -10, 0.2, 1.1], [-33, 0, 1.4, 1.1]]) { const [x, , z] = N.amSchiff(l, q); if (this.B.abstand(x, z) > 6) h.setz(l % 2 ? 'wf_pressung0' : 'wf_pressung1', x, z, N.SR + PI / 2 + r, s); }
  }
  // --- Klippe mit dem Leuchtturm ---
  _klippe(h) { const [x, z] = N.TURM, y = N.KLIPPE - 0.3; this.weit.put('wf_turm', x, y, z, zu(x, z, -41, -48), 1.12); h.belege(x, z, 6); this.turm = v3(x, y + 19.4 * 1.12, z); for (const [a, b, r] of [[-35.5, -55.6, 0.3], [-47.6, -53, 2.2]]) h.setz('wf_faesser', a, b, r, 0.9); h.setz('wf_stange', -45, -43.6, 1, 1.4); }
  // --- Trankocherei ---
  _werk(h, B) {
    const o = [4.6, -67.4]; h.setz('wf_kocherei', ...o, 0.12, 1.06); h.belege(...o, 7); const y = B.hoehe(...o); this.kessel = [-2.2, 2.2].map(x => v3(o[0] + cos(0.12) * x * 1.06, y + 3.1, o[1] - sin(0.12) * x * 1.06)); h.rauch([o[0] - 0.2, y + 10.3, o[1] - 1.2].reduce((v, c, i) => { v.setComponent(i, c); return v; }, v3()), 2.6);
    for (const [id, x, z, r, s] of [['wf_speck', -8.6, -57.5, 0.4, 1.1], ['wf_speck', 9.4, -48.2, 2.2, 1.1], ['wf_faesser', 12.6, -67.6, 0.7, 1.15], ['wf_faesser', -3, -69.6, 1.9, 1.1], ['wf_winde', -5.6, -51.6 + 6, 0.4, 1]]) if (B.abstand(x, z) > 4.6) { h.setz(id, x, z, r, s); h.belege(x, z, 1.8); }
  }
  // --- Hafen ---
  _hafen(h, B) {
    const w = B.weg('A-B'), o = B.ort(w, 10); h.setz('wf_kiefertor', o.pos.x, o.pos.z, atan2(-o.dir.x, -o.dir.z), 1.05, o.pos.y - 0.1); for (const [x, z, r, s] of [[-7, 62, 1.95, 1], [3, 72, 2.9, 1.05], [21, 70.5, -2.75, 1.05], [43, 68, -2.6, 0.95]]) { h.setz('wf_lagerhaus', x, z, r, s); h.belege(x, z, 6.4); h.rauch(v3(x, B.hoehe(x, z) + 7.6, z), 1.2); }
    for (const [id, x, z, r, s] of [['wf_boot', 17, 46, 0.9, 1.05], ['wf_boot', -9, 50.5, 2.2, 1], ['wf_boot', 47, 38, 0.3, 1.1], ['wf_faesser', 12, 66.5, 0.3, 1.1], ['wf_faesser', -2, 55, 1.2, 1.05], ['wf_speck', 32, 66, 2.9, 1.1], ['wf_winde', 20.5, 53, 0.5, 1.1]]) if (B.abstand(x, z) > 4.4) { h.setz(id, x, z, r, s); h.belege(x, z, 2); }
  }
  // --- Gletscherwand im Nordosten und Wände der Spalte ---
  _gletscher(h, B) {
    const P = glatt(WAND, 46), G = new Netz(), a = round(KALB[0] * 46), z = round(KALB[1] * 46), H = k => (17 + 7 * sin(k * PI) + 2 * sin(k * 21)) * lerp(0.16, 1, N.sm(0, 0.16, k)) * lerp(0.2, 1, N.sm(1, 0.86, k)); kante(P.slice(0, a + 1), -1, k => H(k * KALB[0]), 0.1, 3, G, 20); kante(P.slice(z), -1, k => H(KALB[1] + k * (1 - KALB[1])), 0.1, 9, G, 20); const fest = m => { h.g.add(m); B.huelle.fest(m.geometry, new THREE.Matrix4()); }; fest(G.netz('walfriedhof_gletscher', 0.94, { doppelt: true }));
    // Die Abbruchstelle: eigene Stücke, dahinter eine frische Wand
    const D = new Netz(); kante(P.slice(a - 1, z + 2).map(([x, y]) => [x + 5, y - 6.4]), -1, k => H(lerp(KALB[0], KALB[1], k)) * 0.92, 0.1, 21, D, 14); fest(D.netz('walfriedhof_gletscher', 0.86, { doppelt: true })); this.kalb = []; for (let i = 0; i < 3; i++) { const q = P.slice(a + round(i * (z - a) / 3), a + round((i + 1) * (z - a) / 3) + 1), m = q[q.length >> 1], S = new Netz(); kante(q.map(([x, y]) => [x - m[0], y - m[1]]), -1, k => H(lerp(KALB[0], KALB[1], (i + k) / 3)), 0.9, 40 + i * 7, S, 6); const o = S.netz('walfriedhof_gletscher', 0.94, { doppelt: true }); o.position.set(m[0], 0, m[1]); this.kalb.push(o); h.g.add(o); h.haelt(o, o.geometry); }
    // Spalte: zwei Wände aus blankem Eis, oben gezackt
    const S = new THREE.CatmullRomCurve3(N.SPALTENWEG.map(p => v3(...p)), false, 'centripetal').getSpacedPoints(64), W = new Netz(), quer = (i, q) => { const A = S[max(0, i - 1)], C = S[min(64, i + 1)], l = hypot(C.x - A.x, C.z - A.z); return v3(S[i].x - (C.z - A.z) / l * q, S[i].y, S[i].z + (C.x - A.x) / l * q); }; let u = 0; for (let i = 1; i <= 64; i++) { const l = S[i].distanceTo(S[i - 1]) / 7; for (const s of [1, -1]) { const A = quer(i - 1, s * 3.75), C = quer(i, s * 3.75), A2 = quer(i - 1, s * 5), C2 = quer(i, s * 5); if (A.y > -0.5 && C.y > -0.5) continue; const t = (p, k) => B.hoehe(p.x, p.z) * 0 + 0.15 + 0.95 * zahn(k * 2.3 + s, 1.7) * clamp(-S[k].y / 2), a = A.clone().setY(A.y - 0.7), c = C.clone().setY(C.y - 0.7); A2.y = t(A2, i - 1); C2.y = t(C2, i); const v = [(A2.y - a.y) / 7, (C2.y - c.y) / 7], A3 = quer(i - 1, s * 7.4), C3 = quer(i, s * 7.4); A3.y = B.hoehe(A3.x, A3.z) - 0.1; C3.y = B.hoehe(C3.x, C3.z) - 0.1; W.vier(a, c, C2, A2, [u, 0], [u + l, 0], [u + l, v[1]], [u, v[0]]); W.vier(A2, C2, C3, A3, [u, 0.02], [u + l, 0.02], [u + l, 0.03], [u, 0.03]); } u += l; } fest(W.netz('walfriedhof_gletscher', 0.8, { doppelt: true }));
    for (const [t, q, r] of [[0.32, 5, 0.4], [0.5, -5.1, 2.6], [0.68, 5, 1.2]]) { const i = round(t * 64), p = quer(i, q); h.setz('wf_eisblock', p.x, p.z, zu(p.x, p.z, S[i].x, S[i].z), 1.25, S[i].y + 1.0); }
    for (const [x, z, r, s] of [[24, -66, 0.2, 1.3], [48, -61, -0.4, 1.4], [78, -40, -1.2, 1.4], [62, -57, -0.5, 1.1], [80, -22, -1.5, 1.3]]) if (B.abstand(x, z) > 6.4) h.setz('wf_pressung' + (x % 4 ? 0 : 1), x, z, r, s);
  }
  // --- Ufer, Rand der Welt, Wegzeichen ---
  _ufer(h, B) {
    const r = h.r; for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, x = N.BUCHT[0] + cos(a) * (N.ufer(a) + 3.4), z = N.BUCHT[1] + sin(a) * (N.ufer(a) + 3.4); if (B.abstand(x, z) < 6.3 || !h.bahn.frei(x, z)) continue; h.setz(i % 2 ? 'wf_pressung0' : 'wf_pressung1', x, z, -a + PI / 2 + r.range(-0.3, 0.3), r.range(0.62, 0.95), -0.15); }
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU + 0.07, R = 97 + r.range(-4, 7), x = cos(a) * R, z = sin(a) * R; if (x > 4 && z < -22) continue; this.weit.put('wf_eisberg' + i % 2, x, N.land(x, z) - 1, z, r.range(0, 6.28), [r.range(1.1, 1.7), r.range(0.9, 1.75), r.range(1, 1.5)]); }
    for (const [x, z, s, q] of [[-70, 22, 0.9, 1], [-76, -8, 1.1, 0], [-24, 66, 0.8, 1], [84, 10, 0.95, 0], [-28, -86, 1, 1], [80, 44, 0.8, 1]]) { this.weit.put('wf_eisberg' + q, x, -0.6, z, x, s); h.belege(x, z, 7 * s); }
    // Schwarze Fahnen an beiden Enden der Eiswege, dazwischen Stangen im Schnee
    for (const w of this.eis.W) { for (const s of [3.4, w.L - 3.4]) for (const q of [4.1, -4.1]) { const o = B.ort(w, s, q).pos; if (B.naechst(o.x, o.z, v => v !== w)?.d < 3.8) continue; h.setz('wf_stange', o.x, o.z, r.range(0, 6), 1.25, o.y - 0.1); } for (let s = 9.5, k = 0; s < w.L - 9; s += 6.4, k++) { const o = B.ort(w, s, (k % 2 ? 1 : -1) * 4.15).pos; if (B.naechst(o.x, o.z, v => v !== w)?.d < 3.8) continue; h.b.put(solid(new THREE.CylinderGeometry(0.035, 0.05, 1.5, 5).translate(0, 0.7, 0), 0.12), o.x, o.y - 0.1, o.z, [0.07 * sin(s), 0, 0.09 * cos(s * 2)]); } }
    // Gestrüpp aus Rippen, verstreute Knochen, Boote und Eisblöcke auf den weiten Flächen
    let n = 0; for (let i = 0; i < 260 && n < 34; i++) { const a = r.range(0, TAU), R = 36 + 50 * Math.sqrt(r.f()), x = cos(a) * R, z = sin(a) * R; if (B.abstand(x, z) < 5.6 || !B.frei(x, z) || N.inBucht(x, z, 4) || (x > 6 && z < -60) || N.land(x, z) > 7) continue; const q = r.f(), id = q < 0.3 ? 'wf_wirbel' : q < 0.62 ? 'wf_pressung' + (n & 1) : q < 0.8 ? 'wf_eisblock' : q < 0.9 ? 'wf_faesser' : 'wf_boot', s = id === 'wf_wirbel' ? r.range(0.7, 1.2) : id.startsWith('wf_press') ? r.range(0.55, 1.05) : r.range(1, 1.3); if (id === 'wf_wirbel') h.b.put(id, x, B.hoehe(x, z) + 0.5 * s, z, [r.range(-0.4, 0.4), r.range(0, 6), r.range(0.6, 1.4)], s); else h.setz(id, x, z, r.range(0, 6.28), s); h.belege(x, z, id.startsWith('wf_press') ? 3 : 2); n++; }
  }
  // --- Was an den besonderen Feldern steht ---
  _sonder(h, B) {
    const ID = { h: 'wf_lafette', o: 'wf_ofen', a: 'wf_atemloch' }; this.geschuetz = {}; for (const f of B.felder) { const id = ID[f.art]; if (!id) continue; const w = B.wege[f.weg], weit = f.art === 'h' ? 3.9 : f.art === 'o' ? 4.7 : 4.9, wahl = [1, -1].map(q => { const o = B.ort(w, f.s + (f.art === 'h' ? 1.6 : 0), q * weit).pos, n = B.naechst(o.x, o.z, (v, y) => v !== w && abs(y - o.y) < 3); return { q, o, d: min(n ? n.d : 9, 9) + (B.frei(o.x, o.z) ? 1 : 0) }; }).sort((a, b) => b.d - a.d)[0], { o } = wahl, y = B.flaeche(o.x, o.z, f.pos.y + 0.5), dreh = zu(o.x, o.z, f.pos.x, f.pos.z);
      if (f.art === 'h') { const u = max(y, f.pos.y - 9), hoch = f.pos.y - u; if (hoch > 0.5) h.b.put(solid(new THREE.CylinderGeometry(0.85, 1.05, hoch + 0.3, 12), 0.5), o.x, u + hoch / 2 - 0.2, o.z, [0, 0, 0]); h.b.put('wf_lafette', o.x, f.pos.y - 0.05, o.z, dreh, 1.25); h.b.put('wf_kanone', o.x, f.pos.y - 0.05 + 1.65, o.z, [0.12, dreh + PI + wahl.q * 0.7, 0], 1.25); } else if (f.art === 'o') { h.setz('wf_ofen', o.x, o.z, dreh, 1.15); h.rauch(v3(o.x, y + 3.2, o.z), 0.7); } else h.b.put('wf_atemloch', o.x, y + 0.04, o.z, dreh, 1.35); h.belege(o.x, o.z, 1.6); }
    for (const p of this.kessel) h.rauch(p, 0.9);
  }
  // --- Zustand zeigen ---
  risse(k) { const v = this.r[k], z = this.K.eis[k].r; this.r[k] = z; this.wachs ??= []; if (z > v) { this.wachs[k] = { von: this.eis.stufe[k], nach: z, t: 0 }; play('k_walfriedhof_riss', { at: this.eis.W[k].pts[this.eis.W[k].n >> 1], vol: 0.9, ref: 20, rate: 1.1 - 0.08 * z }); } else { this.wachs[k] = null; this.eis.stufe[k] = z; } }
  oeffne(k, x) { this.eis.offen[k] = x; if (x > 0) this.eis.stufe[k] = max(this.eis.stufe[k], 3 * min(1, x * 2)); this._felder(k, x > 0.25); const e = this.K.eis[k]; if (!e.o || x < 0.5) this.scholle(k, null); else this.scholle(k, this.ruheort(k)); }
  /** Die wartende Scholle liegt neben dem Randfeld im Wasser, damit das Feld lesbar bleibt */
  ruheort(k) { const s = this.K.eis[k].s; return this.B.felder[this.eis.W[k].felder.at(s ? -1 : 0)].s + (s ? -6 : 6); }
  /** Felder auf offenem Wasser verschwinden, die beiden äußeren bleiben */
  _felder(k, zu) { const g = this.B.scheiben?.geometry.attributes.position; if (!g || !!(this.zu ??= [])[k] === zu) return; this.zu[k] = zu; for (const i of this.eis.W[k].felder.slice(1, -1)) { const f = this.B.felder[i]; for (let v = i * 27; v < i * 27 + 27; v++) g.setY(v, g.getY(v) + (zu ? -40 : 40)); f.unten = zu; } g.needsUpdate = true; }
  scholle(k, s) { this.lage[k] = s; if (s === null) this.schollen.hide(k); }
  richte() {
    const K = this.K; K.eis.forEach((e, k) => { this.wachs && (this.wachs[k] = null); this.r[k] = e.r; this.eis.stufe[k] = e.o ? 3 : e.r; this.oeffne(k, e.o ? 1 : 0); }); this.leben?.ziel(K.tier); if (this.korbg) this._korbruh();
  }
  // --- Seilkorb ---
  _seil(h, B) {
    const K = this.K, [a, z] = [0, 1].map(k => B.felder[K._halt(k)].pos.clone()); this.halt = [a, z]; const n = 40, d = z.clone().sub(a), l = hypot(d.x, d.z), at = (t, v = v3()) => v.set(lerp(a.x, z.x, t), lerp(a.y, z.y, t) - 2.1 * 4 * t * (1 - t), lerp(a.z, z.z, t)); this._at = at; const P = [-6 / l, ...Array.from({ length: n + 1 }, (_, i) => i / n), 1 + 6 / l].map(t => at(t).add(v3(0, SEIL + 0.42, 0)));
    const seil = body(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 90, 0.06, 4), 0.12, { line: 0.6 }); still(seil); h.g.add(seil); const ry = atan2(d.x, d.z); for (const p of [P[0], P.at(-1)]) h.setz('wf_seilmast', p.x, p.z, ry, 1.02, p.y - 5.35); this.laenge = a.distanceTo(z); this.korbg = still(make('wf_korb')); this.korbg.rotation.order = 'YXZ'; h.g.add(this.korbg); h.haelt(this.korbg, 'wf_korb~'); this.korbry = ry; this._korbruh();
  }
  seil(a, z) { return { L: this.laenge, at: k => this._at(a ? 1 - k : k) }; }
  /** Korb unter den Wagen: Ort des Wagens, Blickwinkel, wie weit er schon hängt */
  korb(o, w, k) { const g = this.korbg, seite = this.ruh; this.faehrt = true; g.position.set(lerp(seite.x, o.x, k), lerp(seite.y, o.y, k) - 0.1, lerp(seite.z, o.z, k)); g.rotation.set(0, w + PI, 0.015 * sin(this.t * 1.1) * k); if (k <= 0) this.faehrt = false; }
  /** Ruheplatz: am Seil, ein Stück neben dem Weg */
  _korbruh() { const k = this.K.korbort ?? 0, t = 11.5 / this.laenge; this.ruh = this._at(k ? 1 - t : t).add(v3(0, -0.1, 0)); this.faehrt = false; this.korbg.position.copy(this.ruh); this.korbg.rotation.set(0, this.korbry, 0); }
  // --- Der Alte stößt durch ---
  async stoss(S, p) { return this.leben.stoss(S, p); }
  /** Eisbrocken fliegen aus dem Loch: Aussehen, Dauer d Sekunden */
  splitter(S, p, kraft = 1, d = 2.6, n = 14) {
    const L = Array.from({ length: n }, (_, i) => { const a = i / n * TAU + zahn(i, 3), v = 3 + 4.5 * zahn(i, 5.1); return { x: cos(a) * v, z: sin(a) * v, y: 7 + 6 * zahn(i, 7.7), ax: v3(sin(a), 0.3, cos(a)).normalize(), w: 1.5 + 3 * zahn(i, 2.2), s: (0.35 + 0.75 * zahn(i, 9.1)) * (0.7 + 0.3 * kraft) }; }), m = this.brocken, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), o = v3(), lauf = (this.bk = (this.bk ?? 0) + 1); m.nur(n); m.group.visible = true;
    return S.tween(d, k => { if (lauf !== this.bk) return; const t = k * d; L.forEach((q, i) => { const y = q.y * kraft * t - 9.8 * t * t / 2, b = -0.7, tt = min(t, (q.y * kraft + Math.sqrt((q.y * kraft) ** 2 + 2 * 9.8 * 0.7)) / 9.8); o.set(p.x + q.x * tt, p.y + max(y, b), p.z + q.z * tt); m.set(i, M.compose(o, Q.setFromAxisAngle(q.ax, q.w * tt), v3(q.s, q.s, q.s).multiplyScalar(1 - ease.in(clamp((k - 0.8) / 0.2))))); }); if (k >= 1) m.group.visible = false; }, ease.line);
  }
  takt(dt, t) {
    this.t = t; const K = this.K; this.wachs?.forEach((w, k) => { if (!w) return; w.t = min(1, w.t + dt / 1.1); this.eis.stufe[k] = lerp(w.von, w.nach, ease.out(w.t)); if (w.t >= 1) this.wachs[k] = null; });
    this.schollen.group.visible = this.lage.some(s => s !== null); this.lage.forEach((s, k) => { if (s === null) return; const o = this.B.ort(this.eis.W[k], s); this.schollen.set(k, o.pos.setY(o.pos.y + 0.015 * sin(t * 0.7 + k) + 0.12), atan2(o.dir.x, o.dir.z) + 0.03 * sin(t * 0.31 + k * 2)); }); if (!this.faehrt) this.korbg.rotation.z = 0.03 * sin(t * 0.8); if ((this.wart = (this.wart ?? 0) - dt) < 0) { this.wart = 0.2; const riese = rig.scale.x > 3; this.fern.sicht(v3().setFromMatrixPosition(W.camera.matrixWorld), 400, riese ? 0 : 0.5, riese ? 0 : 46); } this.leben.takt(dt, t); void K;
  }
  weg() { this.eis.weg(); this.leben.weg(); }
}
export { geo, has, fx, abs };
