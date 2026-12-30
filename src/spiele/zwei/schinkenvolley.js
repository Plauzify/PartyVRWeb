// Volleyball mit einem rohen Schinken über Stacheldraht, zwei gegen zwei.
import { THREE, W, v3, clamp, rand, rig, net, leute, fx, play, make, mood } from '../spiel.js';
import { Lauf } from '../lauf.js';
import { Koerper } from '../gemein.js';
import { plane, sky, cyl, tube, box, fest } from '../../kern/kulisse.js';
import { Batch } from '../../kern/modelle.js';

const B = 3.1, T = 4.3, NETZ = 2.05, G = 4.4; // halbe Breite, Tiefe je Seite, Höhe des Drahts, Schwerkraft des Schinkens
export class Schinkenvolley extends Lauf {
  static titel = 'Schinkenvolley'; static form = 'zwei'; static art = 'Ballspiel'; static runden = 1; static zeit = 100; static musik = 'kirmes'; static guertel = false; tempo = 2.6; stossAn = false;
  static text = {
    ziel: 'Zwei gegen zwei. Der Schinken muss über den Stacheldraht und drüben auf den Boden. Wer zuerst sieben Punkte hat, gewinnt.',
    links: 'Mit dem Stick läufst du in deiner Hälfte. Mit der Hand schlägst du den Schinken: je schneller, desto weiter.', rechts: 'Schlagen wie links. Mit dem Stick drehst du dich.',
    koerper: 'Triffst du ihn über Kopfhöhe von oben nach unten, schmetterst du.', punkte: 'Ein Punkt, wenn er bei den anderen liegt oder sie ihn öfter als dreimal berühren.', tipp: 'Zweimal hintereinander darfst du ihn nicht berühren. Leg ihn deinem Partner hoch vor, dann schmettert er.' };
  static tasten = [['L', 'stick', 'Laufen'], ['R', 'stick', 'Drehen'], ['B', 'hand', 'Schinken mit Schwung schlagen']];
  static film = { ab: 6, folge: true, k: [[1.8, 2.6, 2.6, -0.3, 1.5, -3, 60], [-2.6, 2.2, 1.0, 0.4, 1.4, -2, 62]] };

  build() {
    const g = this.root; this.gegenueber(2.5, 2); mood({ sun: [0.4, 0.85, 0.3], shade: 0.55, fog: [0.3, 18, 70, 1] }); g.add(sky({ low: 0.42, top: 0.12, seed: 31, moon: [1500, 280, 90] })); g.add(plane(60, 60, 'erde', { tile: 5, tex: { tone: 0.4 } })); g.add(plane(B * 2, T * 2, 'erde', { tile: 3, tex: { tone: 0.62 }, y: 0.012 }));
    const netz = new THREE.Group(); for (const [w, d, x, z] of [[B * 2 + 0.1, 0.09, 0, T], [B * 2 + 0.1, 0.09, 0, -T], [0.09, T * 2, B, 0], [0.09, T * 2, -B, 0]]) { const m = box(w, 0.012, d, 0.95, { line: 0 }); m.position.set(x, 0.02, z); netz.add(m); }
    for (const s of [-1, 1]) { const p = cyl(0.09, NETZ + 0.35, 0.22); p.position.set(s * (B + 0.25), NETZ / 2 + 0.17, 0); netz.add(p); } for (const y of [0.55, 1.05, 1.55, NETZ]) netz.add(this._draht(y)); g.add(netz); fest(netz);
    const b = new Batch(60); for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2 + 0.2, r = 9 + k % 3; b.put(['halbschwein', 'fass', 'baum2', 'kiste', 'pfahlkopf0', 'laterne'][k % 6], Math.sin(a) * r, k % 6 === 0 ? 0 : 0, Math.cos(a) * r, a + Math.PI, 1); } b.put('haus2', -15, 0, -9, 1, 1.4); b.put('halle', 17, 0, -4, -1.4, 0.8); b.put('haus3', 3, 0, -19, 0, 1.4); b.put('haus1', -4, 0, 19, Math.PI, 1.4); g.add(b.build());
    this.hudAt = [0, 3.6, -8.4, 0, 1.3]; this.schatten = { r: 9, at: [0, 0, 0] };
    const m = make('fleisch0'), h = new THREE.Group(); m.scale.setScalar(1.5); h.add(m); this.ball = new Koerper(this, 'ball', h, { r: 0.2, g: G, prall: 0.3, luft: 0.06, max: 11, nurSpiel: true, grenze: (p, v, k, stumm) => this._netz(p, v, stumm), beiBoden: k => this._liegt(k) });
    this.on('knball', d => { if (d.w < 0) return; const t = this.team(d.w); this.ball.frei = true; if (t === this.seite) this.beruehrt++; else { this.seite = t; this.beruehrt = 1; } fx.blood(this.ball.p.clone(), 7, 0.035, 0.02); play('platsch', { at: this.ball.p, vol: 0.6, rate: rand(0.9, 1.15) }); if (this.chef && this.beruehrt > 3) this._punkt(1 - t, 'Vier Berührungen'); });
    this.on('punkt', d => { this.frei_ = this.t + 1.6; this.seite = d.t; this.beruehrt = 0; this.warteAuf = d.i; this.ruf(d.w, 1.1, 0.17); play(this.team(net.mySlot()) === d.t ? 'jubel' : 'ohh', { vol: 0.5 }); });
  }
  _draht(y) { const P = []; for (let k = 0; k <= 24; k++) P.push(v3(-B - 0.25 + k / 24 * (2 * B + 0.5), y - 0.04 * Math.sin(k / 24 * Math.PI) + (k % 2) * 0.012, (k % 2) * 0.014)); const g = new THREE.Group(); g.add(tube(P, 0.009, 0.12, { seg: 48, sides: 4 })); for (let k = 1; k < 24; k += 1) for (const s of [1, -1]) { const d = cyl(0.004, 0.11, 0.08, { seg: 4, line: 0.4 }); d.position.copy(P[k]); d.rotation.set(s * 0.8, 0, s * 0.8); g.add(d); } return g; }
  neu() { super.neu(); this.seite = this.rng.int(0, 1); this.beruehrt = 0; this.frei_ = 0; this.cd = {}; this.warteAuf = this.teams[this.seite][0]; this.ball.lege(this._auf()); this.ball.frei = false; }
  /** Aufschlag: Der Schinken schwebt vor dem, der dran ist */
  _auf() { const o = this.st[this.warteAuf].position; return v3(o.x, 1.62, o.z - Math.sign(o.z) * 0.62); }
  _grenze(n) { const s = this.team(this.mich) ? -1 : 1; n.x = clamp(n.x, -B - 0.6, B + 0.6); n.z = s * clamp(n.z * s, 0.45, T + 0.9); }
  _netz(p, v, stumm) { if (Math.abs(p.z) < 0.16 && p.y < NETZ + 0.05 && Math.abs(p.x) < B + 0.3 && v.z * p.z < 0) { p.z = Math.sign(p.z || 1) * 0.17; v.z *= -0.18; v.x *= 0.4; if (!stumm) { fx.blood(p.clone(), 12, 0.04, 0.02); play('saege', { at: p, vol: 0.25, rate: 1.7 }); } } }
  _liegt(k) { if (!this.running || this.t < this.frei_ || !this.chef && !k.mein) return; const p = k.p, drin = Math.abs(p.x) < B + 0.12 && Math.abs(p.z) < T + 0.12, s = p.z > 0 ? 0 : 1; this._punkt(drin ? 1 - s : 1 - this.seite, drin ? 'Schinken am Boden' : 'Aus'); }
  _punkt(t, w) { if (this.t < this.frei_ || this._pt === this.frei_) return; this._pt = this.frei_; this.teamAdd(t, 1); this.send('punkt', { t, w, i: this.teams[t][this.rng2 = ((this.rng2 ?? 0) + 1) % this.teams[t].length] }); }
  immer(dt) { super.immer(dt); if (!this.running) return; if (this.frei_ && this.t > this.frei_ - 0.5 && this.ball.frei && this.beruehrt === 0) { this.ball.lege(this._auf()); this.ball.frei = false; } if (this.chef) for (const t of [0, 1]) if (this.tp[t] >= 7) this.sieg(t); }
  /** Schlag von Platz i: Richtung und Schwung der Hand bestimmen, wo der Schinken landet */
  _hau(i, p, v) {
    const k = this.ball; if (k.letzter === i && this.beruehrt > 0 && this.seite === this.team(i)) return false; if (!k.frei && i !== this.warteAuf) return false; if (this.t < this.frei_ || !k.schlag(i, p, v, 0.13, 0.1)) return false;
    const s = v.length(), d = v.clone().setY(0), hoch = v.y / Math.max(s, 0.1), smash = k.p.y > 1.9 && v.y < -0.5 && s > 2; const l = d.length() || 1; d.divideScalar(l); const weit = clamp(s * 1.15, 1.2, 7.5), z = k.p.clone().addScaledVector(d, weit); z.x = clamp(z.x, -B * 1.08, B * 1.08); z.z = clamp(z.z, -T * 1.06, T * 1.06); z.y = 0.2; const zeit = smash ? 0.62 : clamp(1.15 + hoch * 0.55 + (l < 1.2 ? 0.25 : 0), 1, 1.8);
    const n = z.clone().sub(k.p).divideScalar(zeit); n.y += G * zeit / 2; k.stoss(i, n); return true;
  }
  ich(i) { for (const h of rig.hands) { const v = rig.xr ? h.vel.clone() : h.down ? h.dir.multiplyScalar(4).add(v3(0, 1.6, 0)) : null; if (v && v.length() > 0.9 && this._hau(i, h.palm, v)) { h.buzz(0.9, 70); break; } } }
  /** Wo kommt der Schinken auf Höhe y herunter? */
  _lande(y = 1.5) { const k = this.ball; if (!k.frei) return { p: k.p.clone(), t: 0 }; const a = k.v.y, w = Math.max(0, a * a + 2 * G * (k.p.y - y)), t = (a + Math.sqrt(w)) / G; return { p: k.p.clone().addScaledVector(k.v, t).setY(y), t }; }
  bot(i, dt, b) {
    const k = this.ball, t = this.team(i), s = t ? -1 : 1, heim = this.st[i].position, c = this.cd[i] ??= { t: 0, e: v3(), arm: 0 }, L = this._lande(), par = this.partner(i), darf = !(k.letzter === i && this.seite === t && this.beruehrt > 0) && (k.frei || this.warteAuf === i), meins = L.p.z * s > -0.1, ich = this.ort(i).distanceTo(L.p.clone().setY(0)), er = this.ort(par).distanceTo(L.p.clone().setY(0));
    if ((c.t -= dt) <= 0) { c.t = rand(0.4, 0.8); const e = 0.55 * (1 - this.skill); c.e.set(rand(-e, e), 0, rand(-e, e)); } const hin = meins && darf && (ich < er || k.letzter === par || !k.frei), ziel = hin ? L.p.clone().add(c.e).add(v3(0, 0, s * 0.35)) : heim.clone().lerp(v3(-this.ort(par).x * 0.7, 0, s * 2.4), 0.5); ziel.z = s * clamp(ziel.z * s, 0.5, T + 0.7); ziel.x = clamp(ziel.x, -B - 0.4, B + 0.4);
    this._bgeh(i, dt, b, ziel, 2.7); b.yaw = Math.atan2(-(k.p.x - b.pos.x), -(k.p.z - b.pos.z)); const o = k.p.clone(), nah = o.clone().sub(b.pos).setY(0).length(); c.arm -= dt; if (hin && nah < 1.1) { const d = v3(0, 0.4, -s).normalize(); b.R = { p: o.clone().add(v3(0.1, c.arm > 0 ? 0.1 : -0.2, s * 0.14)), d, pose: 'flach' }; b.L = { p: o.clone().add(v3(-0.12, c.arm > 0 ? 0.1 : -0.2, s * 0.14)), d, pose: 'flach' }; } else b.L = b.R = null;
    if (!hin || !this.running || this.t < this.frei_ + 0.5 || nah > 0.75 || o.y > 2.15 || o.y < 0.5 || (!k.frei && Math.random() > dt * 2) || (k.frei && (k.v.y > 0.4 || o.y > 1.75))) return; c.arm = 0.25; const vor = this.beruehrt < 2 && Math.random() < 0.55 && this.seite === t && k.frei, z = vor ? this.ort(par).add(v3(0, 0, -s * 0.4)) : v3(rand(-B, B) * 0.9, 0, -s * rand(1.2, T * (0.85 + (1 - this.skill) * 0.25))), zeit = vor ? 1.6 : rand(1.2, 1.6), v = z.sub(o).setY(0).divideScalar(zeit); v.y = (0.2 - o.y) / zeit + G * zeit / 2; if (!vor && Math.random() < 0.13 * (1.4 - this.skill)) v.multiplyScalar(0.7); k.stoss(i, v);
  }
}
void W; void leute;
