// Gemeinsames der zehn Spiele des Pakets T4: Rollen, die zur Halbzeit wechseln, Punkte an Werkzeugen, Stangen, Rufe der Bots.
import { mitTeam, Schar, Seil, wasser, euler, blick, autsch, matrix, TAU, UP, VOR, THREE, W, v3, clamp, rand, rig, net, leute, fx, play, make, many, Label } from './_mgt2.js';
import { Takt, still, lokal, richtung, bin } from './_mgt1.js';
import { solid } from '../../kern/kulisse.js';

const Q = new THREE.Quaternion(), D = v3(), C = v3(), S = v3(), X = new THREE.Matrix4();
export const r2 = x => +x.toFixed(2), P3 = p => [r2(p.x), r2(p.y), r2(p.z)], V3 = a => v3(a[0], a[1], a[2]);
export const T4 = Basis => class extends mitTeam(Basis) {
  /** Platz mit Rolle k (0 oder 1) im Team t. tauschen() dreht die Rollen samt Standorten für die nächste Runde. */
  rolle(t, k) { const T = this.teams[t]; return T[(k + (this.dreh ?? 0)) % T.length]; }
  tauschen() { this.dreh = ((this.dreh ?? 0) + 1) % 2; for (const [a, b] of this.teams) if (b !== undefined) [this.st[a], this.st[b]] = [this.st[b], this.st[a]]; }
  /** Welche Rolle hat Platz i? */
  amt(i) { return this.rolle(this.team(i), 0) === i ? 0 : 1; }
  /** Punkt o am Werkzeug in Hand s des Platzes i: Ort p, Richtung d nach vorn */
  ding(i, s, o) { if (bin(i) && rig[s].item) { const m = rig[s].item; m.updateWorldMatrix(true, false); return { p: m.localToWorld(o.clone()), d: v3(0, 0, -1).transformDirection(m.matrixWorld) }; } const L = this.lage(i, s, {}); return { p: o.clone().applyQuaternion(L.q).add(L.p), d: v3(0, 0, -1).applyQuaternion(L.q) }; }
  /** Erste leere Hand eines Platzes */
  leereHand(i) { return !this.tr[i].R ? 'R' : !this.tr[i].L ? 'L' : null; }
  /** Bot ruft seinem Partner etwas zu: Ton beim Bot, Schrift vor den Augen eines Menschen */
  rufe(i, text) { const j = this.partner(i); if (!this.isBot(i) || j < 0) return; this.send('rufe', { i, j, text }); }
  _rufe(d) { play('stimme' + (net.slots[d.i]?.who ?? 0) % 6, { at: leute.head(d.i), vol: 0.7 }); if (d.j === this.mich) fx.word(d.text, this.w(d.j, 0, 1.95, -1.5), 0.13, { life: 1.7 }); }
  constructor(s, o) { super(s, o); this.on('rufe', d => this._rufe(d)); }
};
/** Viele Stangen oder Seilstücke, jedes Bild neu: beginn(), von(a, b, r), ende() */
export class Stangen extends Schar {
  constructor(root, n, tone = 0.6, o = {}) { super(root, solid(new THREE.CylinderGeometry(1, 1, 1, o.seg ?? 6), tone, o), n); }
  von(a, b, r = 0.012) { D.copy(b).sub(a); const l = D.length() || 1e-4; Q.setFromUnitVectors(UP, D.divideScalar(l)); this.mat(X.compose(C.copy(a).lerp(b, 0.5), Q, S.set(r, l, r))); }
}
/** Drehung um y */
export const Y = a => new THREE.Quaternion().setFromAxisAngle(UP, a);
export { Takt, still, lokal, richtung, bin, Schar, Seil, wasser, euler, blick, autsch, matrix, TAU, UP, VOR, THREE, W, v3, clamp, rand, rig, net, leute, fx, play, make, many, Label };
