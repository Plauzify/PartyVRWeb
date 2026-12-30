// Gemeinsames der zehn Spiele des Pakets T5, aufgesetzt auf T3 (Gastgeber rechnet, plan(i) beschreibt die Hände):
// Ereignisse mit Ort, frisch gedrückte Hände, Dinge in fremden Händen, Würfe, bewegte Plätze, Rollen, Rufe der Bots.
import { T3, THREE, W, v3, clamp, rand, rig, net, leute, fx, play, Schar, euler } from './_mgt3.js';
import { Spiel } from '../spiel.js';
import { still, saal } from './_mgt1.js';

export * from './_mgt3.js';
export { still, saal };
const A = v3(), B = v3(), LR = ['L', 'R'], r3 = x => +x.toFixed(3);
export const P3 = p => [r3(p.x), r3(p.y), r3(p.z)], glatt = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export class T5 extends T3 {
  ruhig = true;
  constructor(s, o) {
    super(s, o); this.vor = this.points.map(() => ({ L: false, R: false })); this.neu_ = this.points.map(() => ({ L: false, R: false })); this.los_ = this.points.map(() => ({ L: false, R: false })); this.wuerfe = []; this.wS = {}; this.wNr = 0; this.dreh = 0;
    this.on('ef', d => this['e_' + d.t]?.(v3(...d.p), d)); this.on('hd', d => { if (this.tr[d.i][d.s] !== d.w) this._trag(d.i, d.s, d.w); });
    this.on('wf', d => { this.wuerfe.push({ ...d, p: v3(...d.p), a: v3(...d.p), v: v3(...d.v), t: 0 }); }); this.on('we', d => { const k = this.wuerfe.findIndex(w => w.id === d.id); if (k < 0) return; const w = this.wuerfe[k]; this.wuerfe.splice(k, 1); this.wurfEnde?.(w, v3(...d.p), d.x); });
    this.on('rufe', d => { play('stimme' + (net.slots[d.i]?.who ?? 0) % 6, { at: leute.head(d.i), vol: 0.7 }); if (d.j === this.mich) fx.word(d.text, this.w(d.j, 0, 1.95, -1.6), 0.12, { life: 2 }); });
  }
  // --- Ereignisse ---
  /** Vom Gastgeber: Auf allen Geräten läuft e_typ(ort, daten) */
  melde(t, p, x = {}) { this.send('ef', { t, p: P3(p), ...x }); }
  /** Gegenstand aus this.arten in eine Hand geben, auch in die eines entfernten Menschen (nur Gastgeber) */
  gib(i, s, w) { if (this.tr[i][s] === w) return; this._trag(i, s, w); this.send('hd', { i, s, w }); }
  /** Hat Platz i mit Hand s eben zugegriffen oder losgelassen? */
  frisch(i, s) { return this.neu_[i][s]; } offen(i, s) { return this.los_[i][s]; }
  nah(i, s, p, r) { return leute.handAt(i, s, A).distanceTo(p) < r; }
  rechne(dt) { for (const i of this.players) for (const s of LR) { const z = this.zu_(i, s); this.neu_[i][s] = z && !this.vor[i][s]; this.los_[i][s] = !z && this.vor[i][s]; this.vor[i][s] = z; } this.regel(dt); }
  regel() {}
  // --- Würfe: Der Gastgeber meldet Wurf und Ende, dazwischen fliegt jedes Gerät selbst ---
  wurfart(id, n = 16, s = 1) { this.wS[id] = { S: new Schar(this.root, id, n), s }; }
  werf(i, typ, p, v, x = {}) { this.send('wf', { id: ++this.wNr, i, typ, p: P3(p), v: P3(v), g: 9.8, ...x }); }
  /** Tempo eines Wurfs: Bots zielen mit Streuung, Menschen werfen mit der Hand und werden leicht zum Ziel gelenkt */
  wurftempo(i, s, ziele, tempo = 6.5) { const p = leute.handAt(i, s, v3()); if (this.isBot(i)) { const z = this.zielt?.[i] ?? ziele[0]; return z ? Spiel.bogen(p, z, tempo, 9.8, 0.75 - 0.62 * this.skill) : v3(0, 0, -1); } const v = this.ht.v(i, s).clone().multiplyScalar(1.45); return v.length() < 1.6 ? null : this.lenk(p, v.setLength(clamp(v.length(), 4, 9)), ziele, 0.4, 9.8, 0.85); }
  _fliegen(dt) {
    for (const k in this.wS) this.wS[k].S.beginn();
    for (const w of [...this.wuerfe]) { w.a.copy(w.p); w.t += dt; w.v.y -= w.g * dt; w.p.addScaledVector(w.v, dt); const Z = this.wS[w.typ]; Z?.S.setz(w.p, w.g ? euler(w.t * 5 + w.id, w.t * 3.1, w.id) : A.set(0, 0, 0) && Q.setFromUnitVectors(VOR, B.copy(w.v).normalize()), Z.s); if (this.chef && !w.aus) { const x = this.wurfTrifft?.(w, w.a, w.p, dt); if (x || w.p.y < (this.tief ?? 0) || w.t > (w.leben ?? 5)) { w.aus = true; this.send('we', { id: w.id, p: P3(w.p), x: x || null }); } } }
    for (const k in this.wS) this.wS[k].S.ende();
  }
  // --- Plätze ---
  /** Alle this.sitz an die Leute binden */
  anker() { this.root.updateMatrixWorld(true); for (const i of this.players) { const o = this.sitz[i]; leute.anchor(i, o); leute.f[i].stehen = true; const b = leute.body[i]; if (this.isBot(i)) { b.sit = false; b.H = b.L = b.R = null; } if (i === this.mich) { rig.walk = null; rig.seatOn(o, 0); } } }
  /** Platz auf einem bewegten Ding. Die Station (this.st) bleibt als Ausgangsort. */
  sitzplatz(i, ding, x, y, z, yaw = 0) { const o = new THREE.Object3D(); o.position.set(x, y, z); o.rotation.y = yaw; ding.add(o); (this.sitz ??= {})[i] = o; ding.updateWorldMatrix(true, true); this._st(i, o.getWorldPosition(v3()), ding.rotation.y + yaw); return o; }
  ruhe() { for (const i of this.players) if (this.sitz?.[i]) still(i); }
  stellen() { super.stellen(); if (this.sitz) this.anker(); }
  weg() { super.weg(); for (const f of leute.f) f.stehen = false; }
  neu(r) { this.wuerfe.length = 0; this.zielt = {}; for (const i of this.players) for (const s of LR) this.vor[i][s] = false; super.neu(r); }
  immer(dt) { super.immer(dt); if (this.bereit) this._fliegen(this.running ? dt : 0); }
  /** Haltungen aus plan() von der Welt in den Raum des bewegten Platzes umrechnen */
  inSitz(i, q) { const o = this.sitz[i], h = o.getWorldQuaternion(Q3).invert(); for (const s of LR) if (q[s]) { q[s].p = o.worldToLocal(q[s].p.clone()); if (q[s].d) q[s].d = q[s].d.clone().applyQuaternion(h); } return q; }
  /** Teamschild. Das eigene hängt niemandem vor den Augen. */
  schild(t, ...a) { const l = super.schild(t, ...a); if (!net.auto && this.teams[t].includes(net.mySlot())) l.visible = false; return l; }
  // --- Rollen ---
  amt(i) { return (this.teams[this.team(i)].indexOf(i) + this.dreh) % 2; }
  mitAmt(t, k) { const T = this.teams[t]; return T[(k + this.dreh) % 2] ?? T[0]; }
  tauschen() { this.dreh = 1 - this.dreh; for (const [a, b] of this.teams) if (b !== undefined) [this.st[a], this.st[b]] = [this.st[b], this.st[a]]; }
  rufe(i, text) { const j = this.partner(i); if (this.isBot(i) && j >= 0) this.send('rufe', { i, j, text }); }
  /** Bots und Prüfprogramm: Wurf der Hand s auf ein Ziel. m merkt sich den Ablauf, liefert true, wenn geworfen ist. a: Ausgangsort in der Welt */
  wurfplan(i, q, s, m, ziel, a, dt) { this.zielt[i] = ziel; m.wz = (m.wz ?? 0) + dt; const d = B.copy(ziel).sub(a); d.y += 0.12 * d.length(); d.normalize(); const k = clamp((m.wz - 0.45) / 0.18), p = a.clone().addScaledVector(d, -0.18 + 0.62 * k); q[s] = { p, d: d.clone(), zu: k < 0.75, r: 9 }; if (m.wz > 0.85) { m.wz = 0; return true; } return false; }
}
const Q = new THREE.Quaternion(), Q3 = new THREE.Quaternion(), VOR = v3(0, 0, -1); void W; void rand;
