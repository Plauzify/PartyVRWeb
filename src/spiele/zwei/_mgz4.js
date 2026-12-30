// Gemeinsames der zehn Spiele aus Paket Z4: Sitze, die sich bewegen, Richtung fremder Hände, Zahlen vom Gastgeber.
import { THREE, v3, rig, net, leute } from '../spiel.js';
import { selbst } from './_mgz1.js';
export { selbst, haelt, kleb, zeige, nach, Strick, Kette, tafel, Takt, bhand, blutfluss } from './_mgz1.js';
export { TAU, r2, pt, Stand, Splitter, brocken, ohneSchatten, bodenfleck, Klang, kugel, quader } from './_mgz2.js';

const Q = new THREE.Quaternion(), M = new THREE.Matrix4();
/** Lage einer Hand in der Welt, eigene aus der Brille, andere aus der Figur */
export const handq = (i, side, out = new THREE.Quaternion()) => { if (selbst(i)) return out.copy(rig[side].quat); const f = leute.f[i]; return f.getWorldQuaternion(out).multiply(f.hand[side].q); };
/** Richtung, in die eine Hand zeigt */
export const handd = (i, side, out = v3()) => out.set(0, 0, -1).applyQuaternion(handq(i, side, Q));
/** Punkt l Meter vor der Handfläche in Richtung der Hand */
export const spitze = (i, side, l, out = v3()) => { const p = leute.handAt(i, side, v3()); return handd(i, side, out).multiplyScalar(l).add(p); };
export const weich = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

/** Jeder Platz bekommt einen Sitz (this.sitz[i]), der sich frei bewegen lässt. Wer darauf steht, fährt mit. Eigene Klasse überschreibt sitzOrt(i, o). */
export const Sitzend = B => class extends B {
  sitz = {};
  sitzOrt(i, o) { o.position.copy(this.st[i].position); o.rotation.y = this.st[i].rotation.y; }
  stellen() { super.stellen(); for (const i of this.players) { let o = this.sitz[i]; if (!o) { o = this.sitz[i] = new THREE.Object3D(); this.root.add(o); } this.sitzOrt(i, o); o.updateWorldMatrix(true, false); leute.anchor(i, o); leute.f[i].stehen = true; if (i === this.mich) rig.seatOn(o, 0); } }
  weg() { super.weg?.(); for (const f of leute.f) f.stehen = false; }
  /** Weltort und Weltrichtung im Raum des Sitzes, so wie Bots ihre Hände bekommen */
  lok(i, p) { return this.sitz[i].worldToLocal(p.clone()); }
  lokd(i, d) { return d.clone().transformDirection(M.copy(this.sitz[i].matrixWorld).invert()); }
};

/** Zahlenreihe, die nur der Gastgeber rechnet. Bei den anderen gleitet s hinterher. sprung: größere Unterschiede springen sofort */
export class Funk {
  constructor(S, name, n, o = {}) { Object.assign(this, { S, name, takt: 11, k: 13, sprung: 2.5, genau: 100, warte: 0, ...o }); this.s = Array(n).fill(0); this.z = Array(n).fill(0); S.on('fk' + name, d => { if (!net.isHost) this.z = d; }); }
  setze(a) { a.forEach((x, k) => { this.s[k] = this.z[k] = x; }); this.alt = null; }
  tick(dt) {
    if (net.isHost) { if (net.active && this.S.running && (this.warte -= dt) < 0) { this.warte = 1 / this.takt; const d = this.s.map(x => Math.round(x * this.genau) / this.genau), j = d.join(); if (j !== this.alt) { this.alt = j; this.S.send('fk' + this.name, d); } } return; }
    const e = 1 - Math.exp(-this.k * dt); this.z.forEach((z, k) => { this.s[k] = Math.abs(z - this.s[k]) > this.sprung ? z : this.s[k] + (z - this.s[k]) * e; });
  }
}
