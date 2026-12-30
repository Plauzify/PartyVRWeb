// Der Nachtexpress: Lok mit Gesicht, Kohlentender, Flachwagen, Postwagen. Er lebt: Er atmet, kaut, schaut und dampft.
import * as THREE from 'three';
import { W, v3, clamp, damp, lerp, rand } from '../../kern/welt.js';
import { make, many, has, point } from '../../kern/modelle.js';
import { fx } from '../../kern/effekte.js';

/** Modell, das ab einer Entfernung seine einfache Fassung zeigt: m.fern(an) */
export const zweifach = id => { const m = make(id), nah = m.geometry, weit = has(id + '~') ? make(id + '~').geometry : nah; m.fern = an => { const g = an ? weit : nah; if (m.geometry !== g) m.geometry = m.userData.line.geometry = g; }; return m; };
/** Abstand der Wagenmitte zur Nase der Lok, halber Achsabstand */
const REIHE = [['lok', 5, 3.1], ['tender', 12.6, 1.8], ['flach', 19.4, 2.7], ['post', 27.8, 2.7]], A = v3(), B = v3(), P = v3(), Q = new THREE.Quaternion(), E = new THREE.Euler();
const huelle = (m, p, r) => { m.frustumCulled = true; m.boundingSphere = new THREE.Sphere(p, r); };
export const LANG = 32;
export class Zug extends THREE.Group {
  constructor(h) {
    super(); this.d = 0; this.v = 0; this.weg = null; this.t = Math.random() * 9; this.maul = 0; this.hunger = 0; this.wut = 0; this.paff = 0; this.takt = 0; this.stoss = 0;
    this.w = REIHE.map(([id, ab, achs]) => { const g = new THREE.Group(); g.ab = ab; g.achs = achs; this.add(g); return g; }); const [lok, ten, fl, po] = this.w;
    this.leib = new THREE.Group(); lok.add(this.leib); const kessel = zweifach('es_lok'); this.leib.add(kessel); this.kiefer = make('es_lok_kiefer'); this.kiefer.position.copy(point('es_lok', 'kiefer')); this.leib.add(this.kiefer);
    this.augen = [1, -1].map(s => ({ p: point('es_lok', s > 0 ? 'augeL' : 'augeR'), x: 0, y: 0, l: 0 })); this.aug = many('es_lok_auge', 2); this.lid = many('es_lok_lid', 2); this.leib.add(this.aug.group, this.lid.group); for (const m of [...this.aug.group.children, ...this.lid.group.children]) huelle(m, v3(0, 2.5, 4.5), 2);
    this.raeder = [2.1, 0.2, -1.7].flatMap(z => [1, -1].map(s => [s, z])); this.rad = many('es_rad', 6); this.stange = many('es_stange', 2); lok.add(this.rad.group, this.stange.group); for (const m of [...this.rad.group.children, ...this.stange.group.children]) huelle(m, v3(0, 1, 0), 4);
    const kohle = zweifach('es_tender'), sack = zweifach('es_postwagen'); ten.add(kohle); fl.add(make('es_flachwagen')); po.add(sack); this.fein = [[kessel, lok], [kohle, ten], [sack, po]]; this.flach = fl; this.post = po; this.lok = lok; this.tender = ten;
    if (h) { h.haelt(this.leib, 'es_lok'); h.haelt(ten, 'es_tender'); h.haelt(fl, 'es_flachwagen'); h.haelt(po, 'es_postwagen'); }
  }
  /** Alle Wagen auf den Fahrweg stellen, Nase bei d */
  stell(weg, d) {
    this.v = this.weg === weg ? (d - this.d) / Math.max(W.dt, 0.004) : 0; this.weg = weg; this.d = d;
    for (const g of this.w) { const m = d - g.ab; weg.ort(m + g.achs, A); weg.ort(m - g.achs, B); P.addVectors(A, B).multiplyScalar(0.5); const x = A.x - B.x, y = A.y - B.y, z = A.z - B.z; g.position.set(P.x, P.y + 0.27, P.z); g.rotation.set(-Math.atan2(y, Math.hypot(x, z)), Math.atan2(x, z), 0, 'YXZ'); }
    const a = d / 0.8; this.raeder.forEach(([s, z], i) => { E.set(s > 0 ? a : -a, s > 0 ? 0 : Math.PI, 0, 'YXZ'); this.rad.set(i, P.set(s * 1.02, 0.82, z), Q.setFromEuler(E)); });
      [1, -1].forEach((s, i) => { const e = a + (s > 0 ? 0 : Math.PI / 2); this.stange.set(i, P.set(s * 1.2, 0.82 + Math.cos(e) * 0.34, 0.2 + Math.sin(e) * 0.34)); });
  }
  /** Leben in jedem Bild. ziel: wohin sie schaut */
  leb(dt, ziel) {
    W.camera.getWorldPosition(A); for (const [m, g] of this.fein) m.fern(g.position.distanceTo(A) > (g === this.lok ? 26 : 17)); const weit = this.lok.position.distanceTo(A); for (const q of [this.rad, this.stange, this.aug, this.lid]) q.group.children[1].visible = weit < 30; this.stange.group.visible = weit < 70;
    this.t += dt; const t = this.t, v = Math.abs(this.v), lauf = clamp(v / 14); this.hunger = damp(this.hunger, this.wut, 2.5, dt);
    const atem = Math.sin(t * 1.3), L = this.leib; L.position.y = 0.025 * atem * (1 - lauf) + 0.03 * Math.sin(this.d * 1.9) * lauf; L.scale.set(1 + 0.008 * atem, 1 + 0.012 * atem, 1); L.rotation.z = 0.012 * Math.sin(this.d * 0.9) * lauf; L.rotation.x = -0.02 * this.stoss; this.stoss = damp(this.stoss, 0, 3, dt);
    const kau = Math.max(0, Math.sin(t * 0.55)) ** 6 * (0.35 + 0.35 * Math.max(0, Math.sin(t * 5.2))), auf = lerp(0.08 + kau, 0.86 + 0.1 * Math.sin(t * 9), this.hunger); this.maul = damp(this.maul, auf, 7, dt); this.kiefer.rotation.x = this.maul * 0.62;
    this.lok.updateMatrixWorld(true); const blink = Math.max(0, 1 - Math.abs((t * 0.31) % 1 - 0.5) * 38);
    this.augen.forEach((g, i) => { if (ziel) { A.copy(ziel); this.leib.worldToLocal(A).sub(g.p); g.y = damp(g.y, clamp(Math.atan2(A.x, Math.max(0.6, A.z)), -0.75, 0.75), 4, dt); g.x = damp(g.x, clamp(-Math.atan2(A.y, Math.hypot(A.x, A.z)), -0.5, 0.6), 4, dt);
      } g.l = damp(g.l, blink > 0 ? 1.25 * blink : lerp(0.34, 0.08, this.hunger), 16, dt); this.aug.set(i, g.p, Q.setFromEuler(E.set(g.x, g.y, 0, 'YXZ'))); this.lid.set(i, g.p, Q.setFromEuler(E.set(g.l, 0, 0, 'YXZ'))); });
    // Qualm aus dem Schornstein: im Stand ein Seufzer, in Fahrt ein Stoß je Kolbenschlag
    const schlot = point('es_lok', 'schlot');
    if (v > 0.8) { this.takt += v * dt; if (this.takt > (v > 16 ? 5 : 2.6)) { this.takt = 0; fx.smoke(L.localToWorld(A.copy(schlot)), B.set(rand(-0.3, 0.3), rand(1.4, 2.2), rand(-0.3, 0.3)), rand(0.7, 1), 3, rand(0.12, 0.3), 0.75);
      if (Math.random() < 0.5) { const s = Math.random() < 0.5 ? 1 : -1; fx.smoke(this.lok.localToWorld(A.set(s * 1.4, 0.7, 3.4)), B.set(s * 1.6, 0.3, 0).applyQuaternion(this.lok.quaternion), 0.5, 0.9, 0.92, 0.6); } } }
    else if ((this.paff -= dt) < 0) { this.paff = 1.25; fx.smoke(L.localToWorld(A.copy(schlot)), B.set(rand(-0.15, 0.15), rand(0.7, 1), rand(-0.15, 0.15)), 0.55, 3, 0.3, 0.55); }
  }
  /** Mitte des Flachwagens und seine Richtung */
  sitz(aus = v3()) { return aus.copy(this.flach.position).add(P.set(0, point('es_flachwagen', 'deck').y, 0)); }
  richtung(aus = v3()) { return aus.set(0, 0, 1).applyQuaternion(this.flach.quaternion); }
  nase(aus = v3()) { return this.lok.localToWorld(aus.set(0, 2, 5)); }
}
