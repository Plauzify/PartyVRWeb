// Ballsaal der Hingerichteten: Solange das Orchestrion spielt, dreht sich der Kranz der elektrischen Stühle. Bei Stille setzen, aber nicht auf den, der brummt.
import { THREE, W, v3, clamp, rand, rig, net, leute, fx, play, many, mood, lamp } from '../spiel.js';
import { Lauf } from '../lauf.js';
import { plane, mark } from '../../kern/kulisse.js';
import { Batch, make } from '../../kern/modelle.js';
import { music } from '../../kern/ton.js';
import { saal, UP, TAU, wrap, r2, ruhe, beben } from './_mga5.js';

const RING = 1.55, SPERRE = 2.55, SUCH = 4.6, NACH = 2.6, ZYK = 5, HOCK = 1.27, A = v3(), B = v3(), Q = new THREE.Quaternion();
export class ReiseNachJerusalem extends Lauf {
  static titel = 'Reise nach Jerusalem'; static art = 'Hinsetzen'; static runden = 1; static zeit = 92; static musik = 'kirmes'; static guertel = false; static einheit = 'Punkte'; static paket = 'mga5';
  tempo = 2.7;
  static text = {
    ziel: 'Lauf um die Stühle, solange die Musik spielt. Wird es still, setz dich, bevor der Strom kommt.', links: 'Mit dem Stick läufst du. Mit der Hand kannst du andere wegstoßen.', rechts: 'Stoß andere vom Stuhl weg. Halte die Hand an einen Stuhl, dann spürst du, ob er brummt.',
    koerper: 'Geh an einen Stuhl und dann wirklich in die Knie, bis du sitzt.', punkte: 'Ein sicherer Platz bringt 2 Punkte, der erste Platz 1 dazu. Wer den Schlag bekommt, verliert 1.', tipp: 'Ein Stuhl ist falsch verkabelt und brummt leise. Merk ihn dir, solange er an dir vorbeifährt.' };
  static tasten = [['L', 'stick', 'Um die Stühle laufen'], ['B', 'hand', 'In die Knie gehen: hinsetzen'], ['B', 'hand', 'Andere wegstoßen']];
  static film = { ab: 8, folge: true, k: [[2.0, 2.4, 1.8, -0.2, 0.9, -1.8, 66], [0, 6.2, 1.0, 0, 0.3, -3.6, 70]] };

  build() {
    const g = this.root, n = this.players.length; this.kreis(3.6, { min: 4 }); mood({ sun: [0.3, 0.85, 0.3], shade: 0.42, light: 0.9, fog: [0.1, 9, 24, 1] }); g.add(plane(18, 18, 'mosaik', { tile: 4, tex: { tone: 0.55 }, round: true })); saal(g, 7.6, 14, 5.4, 'tapete', { tile: 3.4, tex: { tone: 0.34 } }); const d = plane(18, 18, 'dielen', { tile: 4, tone: 0.24 }); d.rotation.x = Math.PI; d.position.y = 5.4; g.add(d);
    const b = new Batch(60); b.put('mga5_orchestrion', 0, 0.1, 0, 0, 1); for (let k = 0; k < 14; k++) { const a = (k + 0.5) / 14 * TAU, s = Math.sin(a), c = Math.cos(a); if (k % 2) b.put('vorhang', s * 7.4, 0, c * 7.4, a + Math.PI, 1.15); else { b.put('zuschauer' + (k / 2) % 4, s * 6.3, 0, c * 6.3, a + Math.PI, 1); b.put(k % 4 ? 'bank' : 'kerzen', s * 6.9, 0, c * 6.9, a + Math.PI, 1); } } for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + 0.4; b.put('kronleuchter', Math.sin(a) * 4.4, 5.3, Math.cos(a) * 4.4, a, 1.2); b.put(k % 2 ? 'gehenkter0' : 'kaefigmensch', Math.sin(a + 0.8) * 5.9, k % 2 ? 5.2 : 0, Math.cos(a + 0.8) * 5.9, a, k % 2 ? 0.8 : 0.9); } for (let k = 0; k < 8; k++) b.put('lache' + k % 3, Math.sin(k * 2.1) * 3.6, 0.012, Math.cos(k * 2.1) * 3.6, k, 0.7); g.add(b.build());
    this.teller = new THREE.Group(); const p = plane(4.5, 4.5, 'dielen', { tile: 2, tone: 0.7, round: true }); p.position.y = 0.02; this.teller.add(p); g.add(this.teller); this.stuhl = many('mga5_estuhl', n); g.add(this.stuhl.group); this.grenze = mark(SPERRE - 0.25, 0.95, { w: 0.05 }); this.grenze.position.y = 0.03; g.add(this.grenze); this.krone = make('kronleuchter'); this.krone.visible = false; this.waende = [{ x: 0, z: 0, r: 0.62 }]; this.hudAt = [0, 3.7, -6.4, 0, 1.9]; this.schatten = { r: 8, at: [0, 0, 0] };
    this.on('sitz', d => { if (d.c !== this.zy || this.ph !== 1 || this.sitz.has(d.k) || [...this.sitz.values()].includes(d.i)) { if (d.i === this.mich) this.gem = 0; return; } this.sitz.set(d.k, d.i); const q = this._ort(d.k, v3()); play('knarz', { at: q, vol: 0.8 }); play('klick', { at: q, vol: 0.9, rate: 0.6 }); this.erst ??= d.i; if (d.i === this.mich) { rig.place(q, this._dreh(d.k)); beben(0.6, 80); this.ruf('Du sitzt', 0.8, 0.15); } else if (net.isBot(d.i)) { const f = leute.body[d.i]; f.pos.copy(q); f.yaw = this._dreh(d.k); } });
    this.on('strom', d => this._strom(d));
  }
  neu() { super.neu(); const q = this.rng, n = this.players.length; this.plan = []; let t = 0.5; for (let c = 0; c < ZYK; c++) { const m = q.range(6.2, 10.5) - c * 0.6, f = new Set([q.int(0, n - 1)]); if (c >= 3 && n > 3) f.add(q.int(0, n - 1)); this.plan.push({ t, still: t + m, ende: t + m + SUCH, aus: t + m + SUCH + NACH, falsch: f, w: q.pick([1, -1]) * q.range(0.32, 0.5) }); t += m + SUCH + NACH; } this.zy = -1; this.ph = 0; this.sitz = new Map(); this.w0 = 0; this.cd = {}; this.fertigT = t; this.gem = 0; this.erst = null; this.brumm?.stop(); this.brumm = null; }
  weg() { super.weg(); this.brumm?.stop(); }
  fertig() { return this.t >= this.fertigT; }
  boden() { return true; }
  _weg(i) { this.setzHin(i, this.st[i].position.clone(), this.st[i].rotation.y); }
  _dreh(k) { return this.w0 + k / this.players.length * TAU + Math.PI; }
  /** Platz vor dem Stuhl k, wo die Füße des Sitzenden stehen */
  _ort(k, out) { const a = this.w0 + k / this.players.length * TAU; return out.set(Math.sin(a) * RING, 0, Math.cos(a) * RING); }
  _sitzt(i) { if (this.sitz) for (const [k, j] of this.sitz) if (j === i) return k; return -1; }
  _grenze(n) { const l = Math.hypot(n.x, n.z) || 1; if (this.mich >= 0 && this._sitzt(this.mich) >= 0) { this._ort(this._sitzt(this.mich), A); n.x = A.x; n.z = A.z; return; } const u = this.ph === 1 ? 0.75 : SPERRE, m = l > 5.4 ? 5.4 : l < u ? u : l; n.x *= m / l; n.z *= m / l; super._grenze(n); }
  _strom(d) {
    if (this.ph !== 1 || d.c !== this.zy) return; this.ph = 2; const oben = v3(0, 2.2, 0); play('blitz', { at: oben, vol: 1 }); for (const i of this.players) { const p = leute.head(i), k = this._sitzt(i); if (d.o.includes(i)) { const z = p.clone().add(v3(0, 0.1, 0)); for (let e = 0; e < 3; e++) { let a = oben.clone(); for (let s = 1; s <= 6; s++) { const b = oben.clone().lerp(z, s / 6); if (s < 6) b.add(v3(rand(-0.2, 0.2), rand(-0.15, 0.3), rand(-0.2, 0.2))); fx.strich(a, b, 0.035, 0.45 + e * 0.2, 1, 1); a = b; } } fx.sparks(z, 24, 0.03, 1, 4); fx.smoke(z, v3(0, 0.8, 0), 0.2, 2.2, 0.3); fx.smoke(z, v3(0.1, 0.5, 0), 0.16, 2.6, 0.2); fx.blood(p, 20, 0.04, 0.02); play('schrei', { at: p, vol: 0.9, rate: 1.2 }); for (const e of [0, 0.25, 0.5, 0.75]) this.spaeter(e + 0.01, () => { leute.f[i]?.zuck(1.3); fx.sparks(leute.head(i), 6, 0.02, 1, 3); }); if (net.runs(i)) this.add(i, -1, z.clone().add(v3(0, 0.5, 0))); if (i === this.mich) { beben(1, 700); this.ruf(k >= 0 ? 'Der Stuhl war falsch verkabelt' : 'Kein Platz für dich', 1.6, 0.17); } } else if (k >= 0) { fx.glanz(p, 0.4, 5, 0.09); if (net.runs(i)) this.add(i, i === this.erst ? 3 : 2, p.clone().add(v3(0, 0.5, 0))); } }
    for (const k of this.plan[this.zy].falsch) fx.smoke(this._ort(k, A).setY(1.4), v3(0, 0.6, 0), 0.2, 2.5, 0.25);
  }
  immer(dt) {
    super.immer(dt); if (!this.plan) return; const t = this.t; if (this.running) { const c = this.plan.findIndex(p => t < p.aus), p = this.plan[c]; if (p) { if (c !== this.zy) { this.zy = c; this.ph = 0; this.sitz.clear(); this.erst = null; this.gem = 0; this.cd = {}; if (c) { music('kirmes'); play('pfiff_hoch', { vol: 0.6 }); if (this.mich >= 0) rig.place(rig.feet.clone().setLength(3.4), rig.yaw); this.ruf('Weiter geht es', 1, 0.17); } this.brumm?.stop(); this.brumm = play('motor', { at: this._ort([...p.falsch][0], v3()), vol: 0.34, rate: 0.55, loop: true, ref: 0.9, roll: 1.6 }); }
        if (this.ph === 0) { this.w0 += p.w * dt * clamp((p.still - t) * 1.2); if (t > p.still) { this.ph = 1; music(''); play('zug', { vol: 0.5, rate: 0.6 }); this.ruf('Still! Setz dich', 1.2, 0.22); } } else if (this.ph === 1 && this.chef && !this.gs && (t > p.ende || this.sitz.size >= this.players.length)) { this.gs = true; this.send('strom', { c, o: this.players.filter(i => { const k = this._sitzt(i); return k < 0 || p.falsch.has(k); }) }); } if (this.ph !== 1) this.gs = false; if (this.ph === 1 && !(this.tk > t)) { this.tk = t + 0.5; play('tick', { at: A.set(0, 1.5, 0), vol: 0.7, rate: 0.8 + (t - p.still) * 0.15 }); } this.brumm?.move(this._ort([...p.falsch][W.t * 0.7 % p.falsch.size | 0], A)); } }
    else if (this.brumm && !this.plan.some(p => t < p.aus)) { this.brumm.stop(); this.brumm = null; }
    this.teller.rotation.y = this.w0; const P = this.plan[Math.max(0, this.zy)]; for (let k = 0; k < this.players.length; k++) { const a = this.w0 + k / this.players.length * TAU, bz = P.falsch.has(k) && this.ph < 2 ? 0.0022 * Math.sin(W.t * 70) : 0, r = RING - 0.28; this.stuhl.set(k, A.set(Math.sin(a) * r + bz, 0.02, Math.cos(a) * r), a, 1); } this.grenze.visible = this.ph !== 1; lamp(0, v3(0, 3.4, 0), 8, this.ph === 0 ? 0.95 : 0.7); lamp(1, v3(0, 2.2, 0), 5, this.ph === 2 ? 0.9 : 0.25);
  }
  ich(i) {
    if (this._sitzt(i) >= 0) { this.eile(0); return; } this.eile(1); this._schubsen(i); if (this.ph === 2) return; const f = rig.feet, P = this.plan[this.zy]; if (P) for (const h of rig.hands) for (const k of P.falsch) if (this._ort(k, A).setY(0.8).distanceTo(h.palm) < 0.75) h.buzz(0.25, 25); if (this.ph !== 1) return; let b = -1, w = 0.62; for (let k = 0; k < this.players.length; k++) { if (this.sitz.has(k)) continue; const l = this._ort(k, A).distanceTo(B.copy(f).setY(0)); if (l < w) { w = l; b = k; } }
    if (b >= 0 && rig.head.y < HOCK && !(this.gem > this.t)) { this.gem = this.t + 0.6; this.send('sitz', { k: b, i, c: this.zy }); } else if (b >= 0 && !(this.sag > this.t)) { this.sag = this.t + 5; this.ruf('In die Knie', 0.9, 0.16); }
  }
  bot(i, dt, b) {
    const K = this.skill, c = this.cd[i] ??= { r: rand(2.75, 3.3), v: rand(1.5, 2.1), an: rand(0.25, 0.6) + (1 - K) * 0.5, weiss: Math.random() < 0.25 + K * 0.6 }, P = this.plan[Math.max(0, this.zy)], s = this._sitzt(i); b.speed = 14; ruhe(this, i, b); if (s >= 0) { this._ort(s, b.pos); b.yaw = this._dreh(s); b.H = { y: -0.46, z: 0.05 }; const f = v3(-Math.sin(b.yaw), 0, -Math.cos(b.yaw)), r = v3(Math.cos(b.yaw), 0, -Math.sin(b.yaw)); for (const [S, e] of [['L', -1], ['R', 1]]) b[S] = { p: b.pos.clone().addScaledVector(r, e * 0.27).addScaledVector(f, -0.1).setY(0.78), d: f, pose: 'flach' }; return; } b.H = null;
    if (this.ph !== 1) { const p = b.pos, a = Math.atan2(p.x, p.z) + 0.55 * Math.sign(P.w), z = v3(Math.sin(a) * c.r, 0, Math.cos(a) * c.r); this._bgeh(i, dt, b, z, this.ph === 2 ? 0.7 : c.v); if (this.ph === 0) this._bschubs(i, b, 0.12); this._ab(b, SPERRE); return; }
    if (this.t < P.still + c.an) { this._bgeh(i, dt, b, b.pos.clone(), 0); return; } let z = -1, w = 99; for (let k = 0; k < this.players.length; k++) { if (this.sitz.has(k) || (c.weiss && P.falsch.has(k))) continue; const l = this._ort(k, A).distanceTo(b.pos) + (k === c.z ? -0.4 : 0); if (l < w) { w = l; z = k; } } c.z = z; if (z < 0) { this._bgeh(i, dt, b, b.pos.clone().setLength(2.6), 1.4); return; } this._ort(z, A); const d = A.distanceTo(b.pos), Z = A.clone(); if (d > 0.35) { this._bgeh(i, dt, b, Z, 2.0 + K * 0.6); this._bschubs(i, b, 0.35 + K * 0.3); c.kn = 0; } else { this._bgeh(i, dt, b, b.pos.clone(), 0); c.kn = (c.kn ?? 0) + dt; b.yaw += wrap(this._dreh(z) - b.yaw) * Math.min(1, dt * 9); b.H = { y: -0.5 * clamp(c.kn / 0.3) }; if (c.kn > 0.42 && !(c.gs > this.t)) { c.gs = this.t + 0.5; this.send('sitz', { k: z, i, c: this.zy }); } }
  }
  /** Bots bleiben während der Musik draußen */
  _ab(b, r) { const l = Math.hypot(b.pos.x, b.pos.z) || 1; if (l < r) { b.pos.x *= r / l; b.pos.z *= r / l; } }
}
void Q; void UP; void r2;
