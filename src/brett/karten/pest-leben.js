// Was sich im Pestwinkel bewegt: das Wasser und alles, was darauf schwimmt, der Pestdoktor, die Seuche am Wagen, Turmuhr, Glocke, Kran und die Augen in den Fenstern.
import * as THREE from 'three';
import { W, v3, clamp, lerp, damp, rand, wrap } from '../../kern/welt.js';
import { make, many, point } from '../../kern/modelle.js';
import { body, solid } from '../../kern/kulisse.js';
import { lamp } from '../../kern/tusche.js';
import { fx } from '../../kern/effekte.js';
import { play } from '../../kern/ton.js';
import { LINIEN, PEGEL, STICH, boden, nah } from './pest-netz.js';

const { sin, cos, atan2, hypot, PI, max, min, abs, floor } = Math, OBEN = v3(0, 1, 0), sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const A = v3(), C = v3(), D = v3(), M = new THREE.Matrix4(), N = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), S = v3();
const lage = (p, rx = 0, ry = 0, rz = 0, s = 1) => M.compose(p, Q.setFromEuler(E.set(rx, ry, rz)), S.setScalar(s));

/** Pestdoktor: vier Meter, geht mit langen Schritten, sieht sich um, schwenkt die Laterne */
export class Doktor {
  constructor(K, h) {
    this.K = K; this.B = h.bahn; const g = this.g = new THREE.Group(); g.rotation.order = 'YXZ'; this.leib = make('pe_doktor'); this.kopf = make('pe_doktor_kopf'); this.aR = make('pe_doktor_armR'); this.aL = make('pe_doktor_armL'); this.lampe = make('pe_lampe'); this.kopf.rotation.order = 'YXZ';
    this.kopf.position.copy(point('pe_doktor', 'kopf')); this.aR.position.copy(point('pe_doktor', 'armR')); this.aL.position.copy(point('pe_doktor', 'armL')); this.lampe.position.copy(point('pe_doktor_armR', 'lampe')); this.aR.add(this.lampe); g.add(this.leib, this.kopf, this.aR, this.aL); h.g.add(g); h.haelt(this.leib, 'pe_doktor'); h.haelt(this.kopf, 'pe_doktor_kopf');
    this.pos = v3(); this.ry = 0; this.weg = null; this.tempo = 0; this.phase = 0; this.schau = 0; this.nick = 0; this.licht = v3(); this.schnitt = 0; this.hoch = 0;
  }
  /** Ort neben einem Feld: am Rand der Fahrbahn, damit er keinem im Weg steht */
  ort(f, aus = v3()) { const F = this.B.felder[f], o = this.B.ort(F.weg, F.s, 3.0); return aus.copy(o.pos); }
  stell(f) { this.ort(f, this.pos); this.weg = null; const F = this.B.felder[f]; this.ry = atan2(-F.dir.x, -F.dir.z); }
  /** Über die Felder gehen. Ergebnis: wie lange es dauert */
  geh(L) { const P = [this.pos.clone(), ...L.map(f => this.ort(f))]; let l = 0; const S = [0]; for (let i = 1; i < P.length; i++) { l += P[i].distanceTo(P[i - 1]); S.push(l); } if (l < 0.1) return 0; this.weg = { P, S, l, t: 0, d: max(1.6, l / 5.2) }; return this.weg.d; }
  takt(dt, t, auge) {
    const w = this.weg; let v = 0; if (w) { w.t += dt; const k = clamp(w.t / w.d), x = w.l * k * k * (3 - 2 * k); let i = 1; while (i < w.S.length - 1 && w.S[i] < x) i++; const u = (x - w.S[i - 1]) / (w.S[i] - w.S[i - 1] || 1); A.lerpVectors(w.P[i - 1], w.P[i], u); v = A.distanceTo(this.pos) / max(dt, 0.001); C.subVectors(w.P[i], w.P[i - 1]); this.ziel = atan2(C.x, C.z); this.pos.copy(A); if (k >= 1) this.weg = null; }
    this.tempo = damp(this.tempo, min(v, 7), 5, dt); if (this.ziel !== undefined) this.ry += clamp(wrap(this.ziel - this.ry), -2.2 * dt, 2.2 * dt); const alt = this.phase; this.phase += dt * (0.4 + this.tempo * 0.95); if (this.tempo > 0.8 && floor(this.phase / PI) !== floor(alt / PI)) { const d = this.pos.distanceTo(auge); if (d < 45) { play('s_holz', { at: this.pos, vol: 0.5, rate: 0.6, ref: 6 }); if (this.pos.y < this.K.hoch) { play('platsch', { at: this.pos, vol: 0.4, rate: 0.7, ref: 6 }); fx.ring(C.copy(this.pos).setY(this.K.hoch + 0.05), 1.4); } } }
    const g = this.g, k = min(1, this.tempo / 4), s = sin(this.phase), sichtbar = g.visible = this.pos.distanceTo(auge) < (this.K.brett?.riese ? 400 : 120); if (!sichtbar) return; const nah = this.pos.distanceTo(auge) < (this.umriss ? 36 : 33); if (nah !== this.umriss) { this.umriss = nah; g.traverse(o => { if (o.userData.line) o.userData.line.visible = nah; }); } g.position.copy(this.pos); g.position.y += 0.02 + k * 0.1 * abs(s) + this.hoch; g.rotation.set(0.05 + 0.09 * k + 0.012 * sin(t * 0.7), this.ry, 0.035 * k * s + 0.01 * sin(t * 0.43));
    // Blick: zum Kranken, sonst zu dir, wenn du nah bist, sonst langsam umher
    const z = this.blick ?? (this.pos.distanceTo(auge) < 22 ? auge : null); let y = 0.6 * sin(t * 0.31), n = 0.12 + 0.05 * sin(t * 0.5); if (z) { y = clamp(wrap(atan2(z.x - this.pos.x, z.z - this.pos.z) - this.ry), -1.15, 1.15); n = clamp(atan2(this.pos.y + 3.4 - z.y, hypot(z.x - this.pos.x, z.z - this.pos.z)), -0.2, 0.75); } this.schau = damp(this.schau, y, 2.4, dt); this.nick = damp(this.nick, n, 2.4, dt); this.kopf.rotation.set(this.nick, this.schau, 0.12 * sin(t * 0.37));
    this.aR.rotation.set(-0.1 + 0.16 * k * s + 0.02 * sin(t * 0.6), 0, -0.05); this.aL.rotation.set(lerp(0.35 - 0.2 * k * s + 0.03 * sin(t * 0.52), -1.15, this.schnitt), 0, 0.06 - 0.35 * this.schnitt); this.lampe.rotation.set(0.12 * sin(t * 1.5) + 0.2 * k * s, 0, 0.1 * sin(t * 1.17)); g.updateMatrixWorld(true); this.lampe.getWorldPosition(this.licht); this.licht.y -= 0.6; lamp(0, this.licht, 11, 0.85);
  }
}
/** Seuche: Beulen auf der Haube, ein Schwarm Fliegen, dunkler Dunst */
class Befall {
  constructor(K, h) { this.K = K; this.b = many('pe_beule', 7); this.b.group.visible = false; const g = new THREE.SphereGeometry(0.012, 5, 4); g.scale(1, 0.7, 1.5); this.f = many(solid(g, 0.04), 34, { line: false }); this.f.group.visible = false; h.g.add(this.b.group, this.f.group); this.l = Array.from({ length: 34 }, (_, i) => ({ a: rand(0, 6), r: rand(0.3, 0.95), y: rand(0.8, 1.45), v: rand(1.2, 2.6) * (i % 2 ? 1 : -1), p: rand(0, 6) })); this.da = 0; this.n = 0; }
  takt(dt, t, auge) {
    const i = this.K.z.pest, w = i >= 0 ? this.K.brett?.wagen[i] : null; this.b.group.visible = this.f.group.visible = !!w; if (!w) { this.da = 0; this.wer = -1; return; } if (this.wer !== i) { this.wer = i; this.da = 0; } this.da = min(1, this.da + dt * 0.8);
    const R = [[0.36, 0.84, -1.1, 0.2], [-0.34, 0.78, -1.3, -0.3], [0.62, 0.6, 0.2, -1.3], [-0.64, 0.56, 0.4, 1.3], [0.3, 0.86, 1.3, 0.2], [-0.3, 0.72, 1.45, -0.3], [0.05, 0.88, -1.42, 0]]; R.forEach(([x, y, z, k], n) => { const s = 0.6 * sm(n * 0.09, n * 0.09 + 0.35, this.da) * (1 + 0.05 * sin(t * 1.3 + n * 2)); lage(A.set(x, y, z), 0, n * 1.7, k, max(0.001, s)); this.b.set(n, N.multiplyMatrices(w.matrixWorld, M)); });
    /* Der Schwarm hängt über der Haube, nie vor dem Gesicht */ w.localToWorld(C.set(0, 0, -1.35)); this.l.forEach((q, n) => { const a = q.a + t * q.v, r = q.r * (0.75 + 0.25 * sin(t * 0.9 + q.p)); A.set(C.x + cos(a) * r, C.y + q.y + 0.12 * sin(t * 2.3 + q.p * 3), C.z + sin(a) * r); this.f.set(n, lage(A, 0.3 * sin(t * 3 + n), -a + (q.v > 0 ? PI : 0), 0, 1 + 0 * n)); });
    if ((this.n -= dt) < 0) { this.n = 0.5; if (C.distanceTo(auge) < 60) fx.smoke(w.localToWorld(A.set(rand(-0.5, 0.5), 1, rand(-1, 0.4))), v3(0, 0.5, 0), 0.24, 2.2, 0.1, 0.4); }
    if (C.distanceTo(auge) < 25 && !(this.ton > t)) { this.ton = t + 3.4; play('s_fliegen', { at: C, vol: 0.35, ref: 3 }); }
  }
}
export function beleben(K, h) {
  const g = h.g, B = h.bahn; const wa = new THREE.PlaneGeometry(420, 420, 56, 56); wa.rotateX(-PI / 2); K.meer = body(wa, 0.13, { line: 0, mat: { line: false, wave: true, fluss: 1 } }); K.meer.userData.noShadow = true; K.meer.position.y = K.hoch; g.add(K.meer);
  // Kahnbrücke: Bohlen den Weg entlang, darunter die Kähne
  const w = B.weg('C-B'), nB = Math.floor((K.kahn.aus - K.kahn.ein + 1.4) / 1.42); K.bohlen = many('pe_bohle', nB); K.kaehne = many('pe_kahn', 8); g.add(K.bohlen.group, K.kaehne.group); K.kahnplatz = []; { const a = K.kahn.ein + 7.2, z = K.kahn.aus - 7.2, n = Math.max(1, Math.round((z - a) / 5.35)); for (let i = 0; i < n; i++) K.kahnplatz.push(a + (i + 0.5) * (z - a) / n); } K.kaehne.nur(min(8, K.kahnplatz.length)); K.nBohlen = nB; K.ferge = make('pe_ferge'); g.add(K.ferge);
  K.doktor = new Doktor(K, h); K.befall = new Befall(K, h);
  // Turm: ein Zeiger je Seite, Glocke
  const T = K.orte.turm; K.zeiger = []; if (T) { K.tm = new THREE.Matrix4().compose(v3(T.x, T.y, T.z), new THREE.Quaternion().setFromAxisAngle(OBEN, T.ry), v3(1, 1, 1)); K.zeiger = many('pe_zeiger', 4); g.add(K.zeiger.group); K.blatt = [0, 1, 2, 3].map(k => point('pe_turm', 'blatt' + k)); K.glocke = make('pe_glocke'); K.glocke.position.copy(point('pe_turm', 'glocke')).applyMatrix4(K.tm); K.glocke.rotation.order = 'YXZ'; g.add(K.glocke); K.gl = { a: 0, v: 0 }; }
  // Treibgut in den Kanälen und im Hafen
  K.treib = []; const S_ = many('pe_sarg', 7), L_ = many('pe_leiche', 7); g.add(S_.group, L_.group); let i = 0; for (const [k, s, q] of [[0, 28, 3.9], [0, 52, -3.8], [0, 70, 3.8], [0, 98, -3.9], [0, 118, 3.7], [1, 6, -3.5], [1, 22, 3.6], [0, 40, -3.9], [0, 84, 3.9], [0, 108, 3.6], [1, 34, -3.5], [0, 12, 2]]) { const l = LINIEN[k].l, j = min(l.length - 2, s), p = l[j], n = l[j + 1], x = n.x - p.x, z = n.z - p.z, d = hypot(x, z); const m = i % 2 ? L_ : S_, nr = i >> 1; i++; if (nr > 6) continue; K.treib.push({ m, nr, x: p.x - z / d * q, z: p.z + x / d * q, ux: x / d, uz: z / d, ry: rand(0, 6), p: s, grund: LINIEN[k].y }); } S_.nur((i + 1) >> 1); L_.nur(i >> 1);
  // Augen in dunklen Fenstern
  K.augen = []; for (const o of K.haeuser) { const p = point(o.id, 'auge'); if (!p) continue; const x = p.x * o.s, z = p.z * o.s; K.augen.push({ p: v3(o.x + x * cos(o.ry) + z * sin(o.ry), o.y + p.y * o.s, o.z + z * cos(o.ry) - x * sin(o.ry)), ry: o.ry, auf: 0, n: rand(0, 9) }); } const k = new THREE.SphereGeometry(0.05, 10, 7), pu = new THREE.SphereGeometry(0.024, 7, 5); K.aug = many(solid(k, 0.97, { glow: true }), 12, { line: false }); K.pup = many(solid(pu, 0.02), 12, { line: false }); g.add(K.aug.group, K.pup.group); K.augT = 0; K.augNah = [];
  K.schau = v3();
}
/** Alles, was von der Wasserhöhe abhängt, neu setzen */
export function wasserstand(K) {
  if (!K.meer) return; const y = K.hoch, B = K.bahn, w = B.weg('C-B'); K.meer.position.y = y; K.kahnhoehe(y); const P = v3(); for (let i = 0; i < K.nBohlen; i++) { const o = B.ort(w, K.kahn.ein + i * 1.42), l = hypot(o.dir.x, o.dir.z); K.bohlen.set(i, lage(P.copy(o.pos).setY(o.pos.y - 0.0), -atan2(o.dir.y, l), atan2(o.dir.x, o.dir.z), 0)); }
  K.kahnplatz.forEach((s, i) => { const o = B.ort(w, s), l = hypot(o.dir.x, o.dir.z); K.kaehne.set(i, lage(P.copy(o.pos).setY(o.pos.y - 0.42), -atan2(o.dir.y, l), atan2(o.dir.x, o.dir.z) , 0)); }); { const o = B.ort(w, (K.kahn.ein + K.kahn.aus) / 2, 3.1); K.ferge.position.copy(o.pos); K.ferge.position.y -= 0.15; K.ferge.rotation.y = atan2(-o.dir.z, o.dir.x) + PI; }
  const k = clamp((y - PEGEL[0]) / (PEGEL[2] - PEGEL[0])); K.schuetzen.forEach(m => { m.position.y = -3.3 + 3.4 * k; }); if (B.scheiben?.geometry) { for (const f of w.felder) B._scheibe(B.felder[f]); B.scheiben.geometry.attributes.position.needsUpdate = true; }
}
export function leben(K, dt, t) {
  if (!K.meer) return; const auge = W.camera.getWorldPosition(K.schau); K.doktor.takt(dt, t, auge); K.befall.takt(dt, t, auge);
  if (K.tm) { const h = K.hoch, k = h < PEGEL[1] ? (h - PEGEL[0]) / (PEGEL[1] - PEGEL[0]) : 1 + (h - PEGEL[1]) / (PEGEL[2] - PEGEL[1]), a = -(-120 + 120 * k) / 57.3 - 0.012 * sin(t * 0.8); if (K.brett?.riese || hypot(auge.x - K.tm.elements[12], auge.z - K.tm.elements[14]) < 130) for (let i = 0; i < 4; i++) { M.compose(K.blatt[i], Q.setFromEuler(E.set(0, i * PI / 2, 0)), S.setScalar(1)).multiply(N.makeRotationZ(a)); K.zeiger.set(i, N.multiplyMatrices(K.tm, M)); }
    const G = K.gl; G.v += (-G.a * 5.2 - G.v * 0.12) * dt; G.a += G.v * dt; if (abs(G.a) < 0.05 && abs(G.v) < 0.1) G.v += 0.05 * sin(t * 2.28) * dt * 6; K.glocke.rotation.set(G.a, K.orte.turm.ry, 0); }
  // Kran schwenkt langsam über dem Hafen, die Last pendelt
  const kr = K.kranarm; if (kr) { const o = K.orte.kran, r0 = atan2(o.x, o.z), ry = r0 + 0.75 * sin(t * 0.11); kr.rotation.y = ry; const p = point('pe_kran_arm', 'haken'), x = o.x + p.x * cos(ry) + p.z * sin(ry), z = o.z + p.z * cos(ry) - p.x * sin(ry), y = kr.position.y + p.y, l = 6.4 + 1.6 * sin(t * 0.17); A.set(x, y, z); const px = 0.05 * sin(t * 0.8), pz = 0.09 * cos(t * 0.11) + 0.03 * sin(t * 0.95); K.last.rotation.set(px, ry + 0.4 * sin(t * 0.21), pz); C.set(0, -l, 0).applyEuler(E.set(px, 0, pz)); K.last.position.copy(A).add(C); K.seil.position.copy(A).addScaledVector(C, 0.5); K.seil.scale.y = l; K.seil.rotation.set(px, 0, pz); }
  // Treibgut
  for (const q of K.treib) { const auf = K.hoch - 0.12, y = max(q.grund + 0.14, auf), schwimmt = auf > q.grund + 0.14 ? 1 : 0; A.set(q.x + q.ux * 2.4 * sin(t * 0.06 + q.p) * schwimmt, y + 0.05 * sin(t * 0.9 + q.p) * schwimmt, q.z + q.uz * 2.4 * sin(t * 0.06 + q.p) * schwimmt); q.m.set(q.nr, lage(A, 0.05 * sin(t * 0.7 + q.p) * schwimmt, q.ry + 0.3 * sin(t * 0.05 + q.p), 0.07 * sin(t * 0.8 + q.p * 2) * schwimmt)); }
  // Augen: die sechs nächsten Fenster vor dir
  if ((K.augT -= dt) < 0) { K.augT = 0.4; K.augNah = K.augen.map(a => [a.p.distanceTo(auge), a]).filter(x => x[0] > 5 && x[0] < 30).sort((a, b) => a[0] - b[0]).slice(0, 6).map(x => x[1]); }
  let n = 0; for (const a of K.augNah) { const blinz = abs(((t * 0.21 + a.n) % 1) - 0.5) < 0.018 ? 0.1 : 1, dx = auge.x - a.p.x, dz = auge.z - a.p.z, y = clamp(wrap(atan2(dx, dz) - a.ry), -0.8, 0.8), nk = clamp((a.p.y - auge.y) / max(3, hypot(dx, dz)), -0.6, 0.6); a.auf = damp(a.auf, a.p.distanceTo(auge) > 7 ? 1 : 0, 1.6, dt); for (const s of [1, -1]) { A.set(cos(a.ry) * s * 0.1 + a.p.x, a.p.y, -sin(a.ry) * s * 0.1 + a.p.z); K.aug.set(n, M.compose(A, Q.setFromAxisAngle(OBEN, a.ry), S.set(1, max(0.02, a.auf * blinz), 0.7))); A.x += sin(a.ry) * 0.032 + cos(a.ry) * y * 0.028; A.z += cos(a.ry) * 0.032 - sin(a.ry) * y * 0.028; A.y -= nk * 0.03; K.pup.set(n, M.compose(A, Q, S.set(1, max(0.02, a.auf * blinz), 0.7))); n++; } } K.aug.nur(n); K.pup.nur(n);
  if ((K.trT = (K.trT ?? 0) - dt) < 0) { K.trT = 0.9; const o = K.orte.brunnen; if (o && hypot(o.x - auge.x, o.z - auge.z) < 26) for (const k of ['traeneL', 'traeneR']) { const p = point('pe_brunnen', k); fx.tropfen(v3(o.x + p.x * cos(o.ry) + p.z * sin(o.ry), o.y + p.y - 0.5, o.z + p.z * cos(o.ry) - p.x * sin(o.ry)), o.y + 1); } }
}
void D; void STICH; void boden; void nah; void rand;
