// Fechten im ausgebrannten Ballsaal: Nur die Spitze zählt, Klinge an Klinge lenkt ab, nach jedem Stich geht es zurück in die Ausgangslage.
import { THREE, W, v3, clamp, rand, rig, net, leute, fx, play, make, many, mood, lamp } from '../spiel.js';
import { Lauf } from '../lauf.js';
import { sky, room, box, fest } from '../../kern/kulisse.js';
import { Batch } from '../../kern/modelle.js';
import { figur } from '../../kern/treffer.js';
import { rausMit, Liegen, pendel, richtung, rund, TAU, feld } from './_mga3.js';

const R = 3.9, KL = 1.0, A = v3(), B = v3(), C = v3(), D = v3();
export class Degenspitzen extends Lauf {
  static titel = 'Degenspitzen'; static art = 'Fechten'; static runden = 3; static zeit = 45; static musik = 'pirat'; static guertel = false; static paket = 'mga3'; tempo = 2.1; stossAn = false; rang = [0, 1.7, 5.6];
  static text = {
    ziel: 'Vier Degen, jeder gegen jeden. Wer drei rote Flecken hat, liegt.', links: 'Mit dem Stick gehst du vor und zurück. Bleib auf Abstand, bis du zustößt.', rechts: 'Führt den Degen. Stoß die Spitze geradeaus in den Gegner. Mit dem Stick drehst du dich.',
    koerper: 'Kopf und Oberkörper darfst du wegdrehen, getroffen wird nur, was die Spitze wirklich berührt.', punkte: 'Jeder Stich 2. Wer am Ende noch steht, bekommt 4 dazu.', tipp: 'Schlag mit deiner Klinge gegen seine, dann zählt sein Stich einen Augenblick lang nicht. Danach ist er offen.' };
  static tasten = [['R', 'hand', 'Zustoßen und abwehren'], ['L', 'stick', 'Gehen'], ['R', 'stick', 'Drehen']];
  static film = { ab: 5, k: [[2.3, 1.9, 0.4, -0.4, 1.15, -2.2, 62], [-2.4, 2.4, -4.4, 0.3, 1.0, -2.0, 64]] };

  build() {
    const g = this.root; this.kreis(2.3, { min: 4 }); mood({ sun: [-0.35, 0.85, 0.3], shade: 0.42, light: 0.8, fog: [0.14, 10, 46, 1] }); g.add(sky({ low: 0.26, top: 0.05, seed: 31, moon: [860, 170, 96], clouds: 6 })); g.add(room(15, 4.4, 15, { ceil: false, wall: 'tapete', wallTile: 2.8, wallTex: { tone: 0.46 }, floor: 'dielen', floorTile: 3, floorTex: { tone: 0.4 } }));
    const T = new THREE.Group(), stk = (w, h, d, x, y, z, t, rx = 0, ry = 0, rz = 0) => { const s = box(w, h, d, t); s.position.set(x, y, z); s.rotation.set(rx, ry, rz); T.add(s); }; for (let k = 0; k < 4; k++) { const w = k * TAU / 4; for (let q = -1; q < 2; q++) { const x = q * 3.7, c = Math.cos(w), s = Math.sin(w); stk(0.42, 4.7, 0.34, -s * 7.3 + c * x, 2.35, -c * 7.3 - s * x, 0.6, 0, w); } } for (let k = -2; k < 3; k++) if (k !== 1) stk(15.4, 0.26, 0.26, 0, 4.5, k * 3, 0.13, 0, 0, k === -1 ? 0.05 : 0); stk(6, 0.26, 0.26, -5, 4.3, 3, 0.12, 0, 0, 0.16); stk(5.2, 0.24, 0.24, 5.3, 1.5, 4.6, 0.12, 0.2, 0.7, 0.62); stk(3.4, 0.2, 0.22, -5.4, 0.2, -4.6, 0.12, 0, 0.6, 0.06); g.add(T); fest(T);
    const b = new Batch(60); for (let k = 0; k < 4; k++) for (const x of [-1.85, 1.85]) { const w = k * TAU / 4; b.put('mga3_spiegel', -Math.sin(w) * 7.4 + Math.cos(w) * x, 0.05, -Math.cos(w) * 7.4 - Math.sin(w) * x, w, 1.25); } for (let k = 0; k < 4; k++) { const w = (k + 0.5) * TAU / 4, c = Math.cos(w), s = Math.sin(w); b.put('statue', -s * 8.6, 0, -c * 8.6, w, hoch3); b.put('kerzen', -s * 6.6, 0, -c * 6.6, w, 1.5); b.put('vorhang', -s * 9.4, 0, -c * 9.4, w, 1); } for (let k = 0; k < 12; k++) { const w = (k + 0.5) / 12 * TAU; b.put(k % 3 ? 'publikum' + (1 + k % 3) : 'zuschauer' + (k % 4), Math.sin(w) * 5.7, 0, Math.cos(w) * 5.7, w + Math.PI, 1); }
    b.put('kronleuchter', 5.0, 1.15, -4.9, [0.35, 0, 0.9], 1); b.put('schaedelhaufen', -5.6, 0, 4.6, 0, 1.1); b.put('leichenhaufen', 5.7, 0, 5.6, 2, 0.6); b.put('lache1', 0.7, 0.024, 0.2, 1, 0.7); b.put('schleif', -1.4, 0.025, -1.0, 2, 0.8); b.put('lache2', -0.4, 0.024, 2.0, 0, 0.5); g.add(b.build()); this.hudAt = [0, 3.5, -7.0, 0, 1.4]; this.schatten = { r: 8, at: [0, 0, 0] }; this.lieg = new Liegen(this);
    this.on('klirr', d => { const p = v3(...d.p); play('metall', { at: p, vol: 0.75, rate: 1.7 + Math.random() * 0.5 }); fx.sparks(p, 8, 0.016, 1, 2.6); for (const i of [d.i, d.j]) if (net.runs(i)) this.bund[i] = this.t + 0.32; if ([d.i, d.j].includes(this.mich)) this.H.buzz(0.8, 55); }); this.on('stich', d => this._stich(d));
  }
  werkzeug() { for (const i of this.players) this.hand(i, this.main(i), 'mga3_degen'); }
  neu() { super.neu(); this.lieg.auf(); this.herzen(3); this.bund = {}; this.schutz = {}; this.K = {}; this.cd = {}; this.klk = {}; for (const i of this.players) this.K[i] = { a: v3(), b: v3(), alt: null, v: v3() }; }
  weg() { this.lieg.auf(); super.weg(); }
  raus(i) { rausMit(this, i); }
  beiRaus(i) { const p = leute.head(i); if (this.isBot(i)) this.lieg.um(i); else super.beiRaus(i); play('schrei', { at: p, vol: 0.9, rate: 0.9 }); fx.blood(p.setY(1.2), 30, 0.055, 0.02); play('jubel', { at: v3(0, 1.5, -5), vol: 0.45 }); if (i === this.mich) this.hand(i, this.main(i), null); }
  ende() { for (const i of this.lebende) if (net.runs(i)) this.points[i] += 4; if (this.mich >= 0 && !this.H.item) this.hand(this.mich, this.main(this.mich), 'mga3_degen'); }
  _grenze(n) { if (this.gefallen[this.mich] || !this.alive[this.mich]) return; this._drin(n, this.mich); }
  _drin(n, i) { for (const j of this.lebende) { if (j === i) continue; const o = leute.head(j, A), dx = n.x - o.x, dz = n.z - o.z, l = Math.hypot(dx, dz); if (l < 0.6 && l > 1e-3) { n.x = o.x + dx / l * 0.6; n.z = o.z + dz / l * 0.6; } } const l = Math.hypot(n.x, n.z); if (l > R) { n.x *= R / l; n.z *= R / l; } }
  /** Klinge des Platzes i: a am Korb, b an der Spitze, v Tempo der Spitze */
  _klinge(i, dt) { const k = this.K[i], s = this.main(i); if (i === this.mich && this.H.item) { this.H.item.localToWorld(k.a.set(0, 0, -0.1)); this.H.item.localToWorld(k.b.set(0, 0, -KL)); } else { leute.handAt(i, s, k.a); richtung(i, s, D); k.b.copy(k.a).addScaledVector(D, KL); k.a.addScaledVector(D, 0.1); } if (!k.alt) k.alt = k.b.clone(); k.von = (k.von ??= v3()).copy(k.alt); k.v.lerp(D.copy(k.b).sub(k.alt).divideScalar(Math.max(dt, 1e-3)), 0.55); k.alt.copy(k.b); return k; }
  /** Kleinster Abstand zweier Klingen, Ort nach B */
  _abstand(p, q) { let best = 9; for (let k = 2; k <= 10; k++) { A.lerpVectors(p.a, p.b, k / 10); C.copy(q.b).sub(q.a); const t = clamp(D.copy(A).sub(q.a).dot(C) / C.lengthSq()), d = D.copy(q.a).addScaledVector(C, t).distanceTo(A); if (d < best) { best = d; B.copy(D); } } return best; }
  _pruefe(i) {
    const k = this.K[i]; for (const j of this.lebende) { if (j === i) continue; const q = this.K[j]; if ((this.klk[i] ?? 0) < this.t && k.b.distanceTo(q.b) < 1.9 && A.copy(k.v).sub(q.v).length() > 0.7 && this._abstand(k, q) < 0.05) { this.klk[i] = this.t + 0.24; this.bund[i] = this.t + 0.32; this.send('klirr', { i, j, p: feld(B) }); } }
    if ((this.bund[i] ?? 0) > this.t || (this.schutz[i] ?? 0) > this.t) return; const d = A.copy(k.b).sub(k.a).normalize(), vor = k.v.dot(d); if (vor < 0.75 || vor < k.v.length() * 0.45) return; const von = C.copy(k.von).addScaledVector(d, -0.05).clone(), bis = k.b.clone().addScaledVector(d, 0.03); for (const j of this.lebende) { if (j === i || (this.schutz[j] ?? 0) > this.t) continue; const t = figur(j, von, bis, 0.012); if (!t) continue; this.schutz[i] = this.schutz[j] = this.t + 1.3; const p = von.lerp(bis, t.t); this.send('stich', { i, j, p: feld(p), d: [rund(d.x), rund(d.y), rund(d.z)] }); this.add(i, 2, p.clone().add(v3(0, 0.45, 0))); return; }
  }
  _stich(d) {
    if (!this.alive[d.j]) return; const p = v3(...d.p), v = v3(...d.d); this.schutz[d.i] = this.schutz[d.j] = this.t + 1.3; play('hacken', { at: p, vol: 0.9, rate: 1.5 }); fx.schwall(p, v, 16, 0.045, 0.02, 3); fx.schwall(p, v.clone().negate(), 12, 0.04, 0.02, 2.2); if (d.j !== this.mich) fx.fleck(p, v.clone().negate(), 0.17, { an: leute.f[d.j], leben: 45 }); fx.fleck(v3(p.x + v.x * 0.5, 0.02, p.z + v.z * 0.5), v3(0, 1, 0), 0.3); if (net.runs(d.i)) this.wunde(d.j, 1, d.i, p); if (d.i === this.mich) this.H.buzz(1, 130);
    this.spaeter(0.3, () => { for (const i of [d.i, d.j]) if (net.runs(i) && this.alive[i]) { const o = this.st[i]; fx.puff(this.ort(i).setY(0.3), 6, 0.2, 0.8); this.setzHin(i, o.position.clone(), o.rotation.y); if (this.K[i]) this.K[i].alt = null; if (this.cd[i]) this.cd[i].st = null; } });
  }
  immer(dt) {
    super.immer(dt); if (!this.K) return; this.lieg.tick(dt); for (const i of this.lebende) this._klinge(i, dt); if (this.running) for (const i of this.lebende) if (net.runs(i)) this._pruefe(i);
    lamp(0, C.set(0, 3.2, 0), 6.5, 0.5); for (let k = 0; k < 3; k++) { const w = (k + 0.5) * TAU / 4; lamp(k + 1, D.set(-Math.sin(w) * 5.7, 1.5, -Math.cos(w) * 5.7), 5, 0.48 + pendel(W.t, k, 0.03)); }
  }
  ich(i) { const k = this.K[i]; if (!rig.xr && this.H.down) { k.von.copy(k.b); k.b.addScaledVector(this.H.dir, 0.7); k.v.copy(this.H.dir).multiplyScalar(5); this._pruefe(i); k.alt.copy(k.b); } }
  bot(i, dt, b) {
    const c = this.cd[i] ??= { ziel: null, wann: 0, t: rand(0.8, 1.8), st: null, par: 0, dreh: rand(-1, 1), dt: 0, w: 1.95 }, k = this.skill; if (c.ziel === null || !this.alive[c.ziel] || (c.wann -= dt) < 0) { const G = this.gegner(i).sort((x, y) => this.ort(x).distanceTo(b.pos) - this.ort(y).distanceTo(b.pos)); if (!G.length) return; c.ziel = G[Math.random() < 0.75 ? 0 : G.length - 1]; c.wann = rand(3.5, 7); }
    if ((c.dt -= dt) < 0) { c.dt = rand(0.5, 1.3); c.dreh = rand(-1, 1); c.w = rand(1.65, 2.15); } const o = this.ort(c.ziel), d = o.clone().sub(b.pos).setY(0), l = d.length(); d.normalize(); const quer = v3(d.z, 0, -d.x), st = c.st, vorn = st ? 1.3 : c.w; this._bgeh(i, dt, b, o.clone().addScaledVector(d, -vorn).addScaledVector(quer, c.dreh * 0.55), st ? 3 : 1.6 + k * 0.4); this._drin(b.pos, i); b.yaw = Math.atan2(-d.x, -d.z); b.speed = 26;
    const S = b.pos.clone().setY(1.28).addScaledVector(quer, -0.16), q = this.K[c.ziel], ziel = leute.head(c.ziel).add(v3(0, -0.42, 0)); let p = S.clone().addScaledVector(d, 0.36).add(v3(0, -0.06 + 0.03 * Math.sin(this.t * 3 + i), 0)), r = ziel.clone().sub(p).normalize(); r.x += 0.05 * Math.sin(this.t * 2.2 + i); r.y += 0.06 * Math.cos(this.t * 1.8 + i); // Kommt eine fremde Spitze schnell näher, die Klinge querlegen
    if (!st && c.par <= 0 && q && q.v.length() > 2 && q.b.distanceTo(S) < 0.95 && (c.pk ?? 0) < this.t) { c.pk = this.t + 0.5; if (Math.random() < 0.2 + 0.5 * k) c.par = 0.4; } if (c.par > 0) { c.par -= dt; const s = Math.sin((0.4 - c.par) / 0.4 * Math.PI); r = d.clone().addScaledVector(quer, 0.9 * s - 0.35).add(v3(0, 0.55, 0)).normalize(); if (c.par <= 0) c.t = Math.min(c.t, rand(0.05, 0.4)); }
    if (st) { st.t += dt; const f = st.t < 0.18 ? st.t / 0.18 : st.t < 0.32 ? 1 : Math.max(0, 1 - (st.t - 0.32) / 0.25), z = ziel.clone().add(st.e); r = z.sub(S).normalize(); p = S.clone().addScaledVector(r, 0.2 + 0.44 * f); b.H = { x: 0, y: -0.08 * f, z: -0.16 * f }; if (st.t > 0.6) { c.st = null; c.t = rand(0.9, 2.1) * (1.9 - k * 1.2); } } else { b.H = { x: Math.sin(this.t * 1.9 + i) * 0.05, y: -0.04, z: -0.03 }; c.t -= dt; if (c.t < 0 && l < 2.3 && c.par <= 0 && (this.schutz[c.ziel] ?? 0) < this.t) { const e = 0.1 + (1 - k) * 0.55; c.st = { t: 0, e: v3(rand(-e, e), rand(-e, e), rand(-e, e)) }; play('hover', { at: p, vol: 0.2, rate: 2 }); } }
    b.R = { p, d: r, pose: 'griff' }; b.L = { p: b.pos.clone().setY(1.35).addScaledVector(quer, 0.36).addScaledVector(d, -0.2), d: v3(quer.x, 0.9, quer.z), pose: 'offen' };
  }
}
const hoch3 = 0.8; void make; void many;
