// Vier Revolver, eine Uhr: Erst wenn der Zeiger auf der Zwölf steht, darf gezogen werden.
import { Spiel, THREE, W, v3, clamp, rand, rig, net, leute, fx, play, make, many, mood } from '../spiel.js';
import { plane, sky, cyl, box, ring, body, fest } from '../../kern/kulisse.js';
import { Batch, point } from '../../kern/modelle.js';

const TAU = Math.PI * 2;
export class Mitternachtsduell extends Spiel {
  static titel = 'Mitternachtsduell'; static art = 'Duell'; static runden = 5; static zeit = 34; static musik = 'spuk'; static guertel = false; static letzte = true; static einheit = 'Sekunden';
  static text = {
    ziel: 'Vier Revolver stehen im Kreis. Sobald der Zeiger der Uhr auf die Zwölf springt, darf gezogen und geschossen werden. Wer als Letzter steht, gewinnt die Runde.',
    links: 'Bist du Linkshänder, hängt der Revolver links. Sonst dient diese Hand nur dem Gleichgewicht.', rechts: 'Greif den Revolver an der Hüfte, zieh ihn heraus, ziel und drück den Trigger. Er hat sechs Schuss.',
    koerper: 'Du darfst dich ducken und zur Seite lehnen, sobald der Erste zieht.', punkte: 'Ein Treffer am Körper kostet ein Herz, ein Kopftreffer beide. Es zählt, wie lange du stehst.',
    tipp: 'Der Zeiger springt unregelmäßig und zuckt manchmal nur. Wer zu früh zieht, hat zweieinhalb Sekunden Ladehemmung.' };
  static tasten = [['R', 'greif', 'Revolver aus dem Holster ziehen'], ['R', 'trigger', 'Schießen'], ['B', 'hand', 'Ducken und ausweichen hilft']];
  static film = { ab: 1.5, dauer: 8, k: [[1.3, 2.1, 2.4, 0, 1.3, -4, 54], [-1.3, 1.6, -1.5, 0.1, 1.2, 0.2, 56]] };

  build() {
    const g = this.root, q = this.rng; this.kreis(4.1, { min: 4 }); mood({ sun: [0.3, 0.8, 0.45], shade: 0.6, fog: [0.16, 14, 60, 1] }); g.add(sky({ low: 0.3, top: 0.05, seed: 12, moon: [900, 300, 120], turn: 0.7 })); g.add(plane(70, 70, 'pflaster', { tile: 3, tex: { tone: 0.42 } }));
    const b = new Batch(60); for (let k = 0; k < 14; k++) { const a = k / 14 * TAU + 0.1, r = 13 + (k % 3) * 1.4; b.put(['haus1', 'haus2', 'haus3'][k % 3], Math.sin(a) * r, 0, Math.cos(a) * r, a + Math.PI, 1.15); }
    for (let k = 0; k < 8; k++) { const a = (k + 0.5) / 8 * TAU, r = 7.4; b.put(k % 2 ? 'laterne' : 'sarg_offen', Math.sin(a) * r, 0, Math.cos(a) * r, a + (k % 2 ? 0 : 1.2), 1); b.put(['fass', 'kiste', 'schaedelhaufen'][k % 3], Math.sin(a + 0.16) * (r + 0.7), 0, Math.cos(a + 0.16) * (r + 0.7), q.range(0, 6), 1); } g.add(b.build());
    this._uhr(); this.hudAt = [0, 3.5, -8.6, 0, 1.25]; this.schatten = { r: 11, at: [0, 0, 0] };
    this.munition('kugel', { id: 'patrone', g: 0, life: 0.7, scale: 4.5, r: 0.03, ton: 'schuss', blitz: 0.22, wand: p => Math.hypot(p.x, p.z) < 0.17 && p.y < 3.6, treffer: (i, j, p, wo) => this.wunde(j, wo === 'kopf' ? 2 : 1, i, p) });
    this.on('zieht', d => { this.gez[d.i] = d.t; this.hand(d.i, d.s, 'pistole'); play('klick', { at: leute.head(d.i).add(v3(0, -0.6, 0)), rate: 1.3, vol: 0.7 }); if (d.t < this.zwoelf) { this.klemmt[d.i] = d.t + 2.5; play('falsch', { at: leute.head(d.i), vol: 0.7 }); fx.word('Zu früh', leute.head(d.i).add(v3(0, 0.35, 0)), 0.15); } });
  }
  /** Standuhr mit vier Zifferblättern in der Mitte */
  _uhr() {
    const u = this.uhr = new THREE.Group(); const fuss = cyl(0.3, 0.3, 0.2, { top: 0.22 }), mast = cyl(0.075, 2.5, 0.16), kopf = box(0.98, 0.98, 0.98, 0.14); fuss.position.y = 0.15; mast.position.y = 1.5; kopf.position.y = 3.05; u.add(fuss, mast, kopf); this.zeiger = [];
    for (let s = 0; s < 4; s++) { const f = new THREE.Group(); f.position.y = 3.05; f.rotation.y = s * Math.PI / 2 + Math.PI / 4; f.add(...[[0.43, 0.94, 0], [0.4, 0.9, 0.004]].map(([r, t, z]) => { const m = body(new THREE.CylinderGeometry(r, r, 0.02, 40), t, { line: z ? 0 : 1 }); m.rotation.x = Math.PI / 2; m.position.z = 0.5 + z; return m; })); const rand_ = ring(0.44, 0.028, 0.5); rand_.position.z = 0.51; f.add(rand_);
      for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, m = box(k ? 0.018 : 0.04, k % 3 ? 0.05 : 0.1, 0.01, 0.05, { line: 0 }); m.position.set(Math.sin(a) * 0.335, Math.cos(a) * 0.335, 0.522); m.rotation.z = -a; f.add(m); } const z = new THREE.Group(), nadel = box(0.045, 0.3, 0.012, 0.04, { line: 0 }); nadel.position.set(0, 0.13, 0); z.add(nadel); z.position.z = 0.535; f.add(z); this.zeiger.push(z); u.add(f); } for (const z of this.zeiger) { z.eltern = z.parent; z.removeFromParent(); }
    const dach = body(new THREE.ConeGeometry(0.8, 0.6, 4), 0.1); dach.position.y = 3.84; dach.rotation.y = Math.PI / 4; u.add(dach); u.rotation.y = Math.PI / 4; this.root.add(u); fest(u); for (const z of this.zeiger) z.eltern.add(z);
  }
  neu() {
    const q = this.rng; this.herzen(2); this.gez = {}; this.klemmt = {}; this.schuss = {}; this.cd = {}; this.S = []; let t = q.range(1.4, 2.4), h = q.int(6, 10); this.start0 = h;
    for (; h < 12; h++) { if (q.f() < 0.35) { this.S.push({ t: t + q.range(0.2, 0.6), zuck: true, h }); t += q.range(0.8, 1.3); } t += q.range(0.45, 2.1); this.S.push({ t, h: h + 1 }); } this.zwoelf = t; this.zs = 0; this.zw = h;
    for (const i of this.players) this.hand(i, this.main(i), null); if (this.mich >= 0) this._holster(this.mich);
  }
  /** Eigener Revolver an der Hüfte */
  _holster(i) {
    this.colt?.removeFromParent(); if (this.griff && this.dinge.includes(this.griff)) this.ungreif(this.griff); const m = this.colt = make('pistole'); this.root.add(m); const s = this.H.side;
    this.griff = this.greif(m, { r: 0.24, can: h => h.side === s, onGrab: h => { this.ungreif(this.griff); m.removeFromParent(); this.colt = null; this.send('zieht', { i, s: h.side, t: this.running ? this.t : -1 }); this.warte = 0.12; } });
  }
  immer() {
    if (this.colt) { const s = this.H.side === 'R' ? 1 : -1, y = rig.yaw, h = rig.head; this.colt.position.copy(h).add(v3(0.21 * s, -0.68, 0.02).applyAxisAngle(v3(0, 1, 0), y)); this.colt.rotation.set(-1.25, y, 0, 'YXZ'); }
    if (!this.S) return; let h = this.start0, z = 0; if (this.running) for (const [k, s] of this.S.entries()) { if (this.t < s.t) break; if (!s.zuck) h = s.h; else if (this.t - s.t < 0.35) z = Math.sin((this.t - s.t) * 27) * 0.09; if (k >= this.zs) { this.zs = k + 1; if (s.zuck) play('tick', { at: v3(0, 3, 0), vol: 0.9, rate: 0.7 }); else play(s.h === 12 ? 'glocke' : 'tock', { at: v3(0, 3, 0), vol: 1, rate: s.h === 12 ? 0.7 : 0.8 }); if (s.h === 12) this.ruf('Zieht!', 0.7, 0.34); } }
    this.zw += (h - this.zw) * (1 - Math.exp(-22 * W.dt)); for (const q of this.zeiger) q.rotation.z = -(this.zw / 12) * TAU - z;
  }
  zeig(v) { return v.toFixed(1); }
  fertig() { return this.einer() || (this.lebende.every(i => (this.schuss[i] ?? 0) >= 6)); }
  _knall(i, p, d) { this.schuss[i] = (this.schuss[i] ?? 0) + 1; this.feuer(i, 'kugel', p, d.multiplyScalar(38)); }
  ich(i, dt) {
    this.set(i, Math.round(this.t * 10) / 10); const h = this.H; this.warte = (this.warte ?? 0) - dt; if (!h.item || !h.down || this.warte > 0) return; if (this.t < this.zwoelf || this.t < (this.klemmt[i] ?? 0) || (this.schuss[i] ?? 0) >= 6) { play('klick', { at: h.pos, vol: 0.7 }); h.buzz(0.2, 40); return; }
    this.warte = 0.3; this._knall(i, h.item.localToWorld(point('pistole', 'lauf')), h.dir); h.model.kick = 1; h.buzz(1, 80);
  }
  bot(i, dt, b) {
    this.set(i, Math.round(this.t * 10) / 10); const c = this.cd[i] ??= { t: this.zwoelf + (Math.random() < 0.07 ? rand(-0.5, -0.05) : rand(0.35, 0.95) - this.skill * 0.25), s: 0, z: null }; if (this.t < c.t) return;
    if (this.gez[i] === undefined) { if (!c.z1) { c.z1 = 1; this.send('zieht', { i, s: 'R', t: this.t }); } c.s = Math.max(this.t + 0.28, c.t < this.zwoelf ? c.t + 2.6 : 0); return; }
    if (c.z === null || !this.alive[c.z]) { const G = this.gegner(i); if (!G.length) return; c.z = G[(Math.random() * G.length) | 0]; } const p = b.pos.clone().add(v3(0.2, 1.36, 0).applyAxisAngle(v3(0, 1, 0), b.yaw)), z = leute.head(c.z).add(v3(0, -0.32, 0)), d = z.sub(p).normalize(); p.addScaledVector(d, 0.42); b.R = { p, d, pose: 'griff' }; b.H = { x: Math.sin(this.t * 2.3 + i) * 0.16, y: -0.14 };
    if (this.t > c.s && (this.schuss[i] ?? 0) < 6) { c.s = this.t + rand(0.5, 1); const e = 0.02 + (1 - this.skill) * 0.12; this._knall(i, p.clone().addScaledVector(d, 0.25), d.clone().add(v3(rand(-e, e), rand(-e, e), rand(-e, e))).normalize()); if (Math.random() < 0.4) c.z = null; }
  }
  beiRaus(i) { this.zerfetz(i); if (i === this.mich) { this.hand(i, this.H.side, null); this.colt?.removeFromParent(); this.colt = null; } }
}
void clamp; void net; void many;
