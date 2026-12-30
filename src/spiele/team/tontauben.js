// Tontauben: Einer schleudert Teller über die Klippe, der Partner holt sie mit der Doppelflinte vom Himmel. Fremde Teller zählen doppelt.
import { Spiel, mood, lamp } from '../spiel.js';
import { sky, block, plane } from '../../kern/kulisse.js';
import { Batch } from '../../kern/modelle.js';
import { T4, Schar, wasser, euler, P3, V3, TAU, v3, clamp, rand, rig, net, leute, fx, play, W } from './_mgt4.js';

const STAPEL = v3(-0.36, 0.94, -0.3), LAUF = v3(0, 0.055, -0.83), GRAV = 2.6, PAUSE = 0.7; // Tellerständer, Mündung, sanfter Fall der Teller, Pause zwischen zwei Würfen
export class Tontauben extends T4(Spiel) {
  static titel = 'Tontauben'; static form = 'team'; static art = 'Schießen'; static runden = 2; static zeit = 48; static musik = 'kirmes'; static guertel = false; static einheit = 'Punkte'; static paket = 'mgt4';
  static text = {
    ziel: 'Einer schleudert Teller über die Klippe, der andere schießt sie ab, bevor sie im Meer verschwinden.',
    links: 'Nimm einen Teller vom Ständer und schleudere ihn aufs Meer hinaus. Je ruhiger der Wurf, desto leichter hat es dein Partner.', rechts: 'Die Flinte hat zwei Schuss. Halte ein wenig vor den Teller. Zum Nachladen reißt du den Lauf steil nach oben.',
    koerper: 'Sprecht euch ab, wann der Teller fliegt. In der zweiten Runde tauscht ihr.', punkte: 'Ein eigener Teller zählt einen Punkt, ein fremder zwei. Schwarze Teller mit Schädel zählen dreimal so viel.',
    tipp: 'Du darfst so gemein werfen, dass kein Gegner drankommt, zum Beispiel flach nach unten. Dein Partner muss es nur wissen.' };
  static tasten = [['L', 'greif', 'Teller nehmen und schleudern'], ['R', 'trigger', 'Flinte abfeuern'], ['R', 'hand', 'Lauf hochreißen: nachladen']];
  static film = { ab: 5, folge: true, k: [[-1.6, 2.0, 1.9, 0.6, 2.2, -5, 62], [2.6, 1.6, -1.6, 0.3, 1.3, 0, 55]] };

  build() {
    const g = this.root, n = this.teams.length, G = 2.7, B = n * G + 2.4; this.teams.forEach((_, t) => { this.stand(t, (t - (n - 1) / 2) * G, 0); this.platz(t, 0, -0.55, 0.05); this.platz(t, 1, 0.5, 0); });
    mood({ sun: [-0.4, 0.7, 0.35], shade: 0.5, light: 1, fog: [0.24, 40, 130, 1] }); g.add(sky({ top: 0.05, low: 0.36, seed: 8, moon: [1500, 270, 70], clouds: 9 })); const boden = block(B, 0.5, 5, 'pflaster', { tile: 1.8 }); boden.position.set(0, -0.25, 1.3); g.add(boden); const m = wasser(260, 220, { tone: 0.22, seg: 40, wave: true }); m.position.set(0, -9, -95); g.add(m); const wiese = plane(70, 26, 'gras', { tile: 5, tone: 0.5 }); wiese.position.set(0, -0.3, 16); g.add(wiese);
    const b = new Batch(90); for (let i = 0; i < 26; i++) { const x = (i - 12.5) * 2.4 + Math.sin(i * 3.1); b.put('fels' + (1 + i % 3), x, -3.4 - (i % 3) * 1.1, 2.4 + Math.sin(i * 1.9) * 0.9, i, 3.2 + (i % 4) * 0.35); } for (const e of [-1, 1]) for (let i = 0; i < 4; i++) b.put('fels' + (1 + i % 3), e * (B / 2 + 5 + i * 4.5), -7.5 + i * 0.4, -6 - i * 5, i * 2, 4 + i); b.put('mgt4_turm', -19, -5.4, -24, 0.3, 1.25); b.put('fels2', -19, -9.5, -24, 1, 7); b.put('boot~', 13, -9, -30, 0.7, 3); b.put('boot~', 28, -9, -52, -0.5, 4);
    for (let i = 0; i <= n * 3; i++) b.put('zaunpfeiler~', (i / (n * 3) - 0.5) * (B - 0.3), 0, -1.12, 0, 0.7); for (let i = 0; i < 8; i++) b.put(i % 2 ? 'grab2' : 'grasbueschel', (i - 3.5) * 2.7 + 0.6, -0.3, 5.4 + (i % 3) * 0.9, i, 1); for (const e of [-1, 1]) b.put('baum3', e * (B / 2 + 1.8), -0.3, 5.5, e, 1.1); this.teams.forEach((_, t) => { const p = this.tw(t, -0.55 + STAPEL.x, 0, 0.05 + STAPEL.z); b.put('mgt4_staender', p.x, 0, p.z, t, 1); this.schild(t, 0, 2.55, 0.9, 0.2); }); g.add(b.build());
    this.d = { t0: new Schar(g, 'mgt4_teller0', 40), t1: new Schar(g, 'mgt4_teller1', 24), k: new Schar(g, 'kraeheRumpf', 7) }; this.strahl = v3();
    this.arten = { flinte: ['mgt4_flinte', 'griff', {}], teller0: ['mgt4_teller0', 'griff', { pos: [0, -0.01, -0.15] }], teller1: ['mgt4_teller1', 'griff', { pos: [0, -0.01, -0.15] }] };
    this.munition('schrot', { id: 'schrothuelse', scale: 0.01, g: 0, life: 0.75, r: -0.3, ton: 'w_schrot', laut: 0.7, blitz: 0.4, wand: (p, a, i) => this._garbe(p, a, i) }); this.on('fg', d => this._salve(d));
    this.on('teller', d => { this.F.push({ ...d, p: V3(d.p), v: V3(d.v), t0: d.t0 }); this.nr[this.team(d.i)]++; play('wurf', { at: V3(d.p), vol: 0.6, rate: 1.3 }); });
    this.treffer('kaputt', d => { const q = this.F.find(f => f.id === d.id), p = V3(d.p); if (q) q.weg = true; fx.splitter(p, v3(0, 1, 0), 16, 0.07, q?.art ? 0.15 : 0.95, undefined, 4); fx.puff(p, 8, 0.2, 0.9); play('klirr', { at: p, vol: 1, rate: 0.9 + Math.random() * 0.3 }); if (net.runs(d.i)) { const t = this.team(d.i), w = (q?.art ? 3 : 1) * (q && this.team(q.i) !== t ? 2 : 1); this.teamAdd(t, w, p, w > 2 ? `+${w}!` : null); } });
    this.on('lade', d => play('nachladen', { at: leute.head(d.i), vol: 0.7 })); this.hudAt = [0, 5.2, -11, 0, 2.4]; this.schatten = { r: 9, at: [0, 0, 0] }; lamp(0, v3(-19, 4, -24), 10, 0.8);
  }
  ende() { this.tauschen(); }
  neu() { this.leer(); this.F = []; this.nr = this.teams.map(() => 0); this.lauf = {}; this.kalt = {}; this.G = []; const q = this.rng; this.folge = Array.from({ length: 80 }, () => q.f() < 0.22 ? 1 : 0); this.teams.forEach((_, t) => { const B = this.rolle(t, 1); this._trag(B, this.main(B), 'flinte'); this.lauf[B] = 2; }); }
  _art(t) { return this.folge[this.nr[t] % 80]; }
  _wo(f, t = this.t) { const e = t - f.t0; return f.p.clone().addScaledVector(f.v, e).add(v3(0, -GRAV * e * e / 2, 0)); }
  /** Teller loslassen: v ist das Tempo der Hand */
  _wirf(i, art, p, v) { const s = v.length(), k = clamp(s * 2.1, 5, 15) / (s || 1); this.send('teller', { id: i + ':' + (this.zahl = (this.zahl ?? 0) + 1) + ':' + this.round, i, art, p: P3(p), v: P3(v.clone().multiplyScalar(k)), t0: +this.t.toFixed(2) }); this.kalt[i] = this.t + PAUSE; }
  /** Schrotgarbe: wird mit der Weite breiter */
  _garbe(p, a, i) { const m = p.clone().add(a).multiplyScalar(0.5), r = 0.17 + 0.024 * m.distanceTo(leute.head(i)); for (const f of this.F) { if (f.weg) continue; const o = this._wo(f); if (Spiel.strecke(o, a, p) < r) { if (net.runs(i) && this.running) this.send('kaputt', { id: f.id, i, p: P3(o) }); return true; } } return false; }
  /** Sichtbare Körner */
  _salve(d) { const p = V3(d.p), v = V3(d.v).normalize(); for (let k = 0; k < 9; k++) { const q = v.clone().add(v3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(0.028)); this.G.push({ p: p.clone(), v: q.multiplyScalar(48), t: 0 }); } fx.puff(p.clone().addScaledVector(v, 0.2), 6, 0.12, 0.8); }
  immer(dt) {
    if (!this.F) return; const D = this.d; for (const k in D) D[k].beginn(); this.F = this.F.filter(f => { if (f.weg) return false; const p = this._wo(f); if (p.y < -9) { fx.puff(p, 5, 0.3, 0.9); play('platsch', { at: p, vol: 0.5 }); return false; } D[f.art ? 't1' : 't0'].setz(p, euler(0.25 * Math.sin(this.t * 3 + f.t0), this.t * 14, 0.18), 1.5); return true; });
    this.teams.forEach((_, t) => { for (let k = 0; k < 4; k++) { const a = this.folge[(this.nr[t] + 3 - k) % 80]; D[a ? 't1' : 't0'].setz(this.tw(t, -0.55 + STAPEL.x, 0.875 + k * 0.022, 0.05 + STAPEL.z), euler(0, k, 0)); } }); for (let k = 0; k < 7; k++) { const a = W.t * 0.16 + k * 0.9, r = 17 + 2 * k; D.k.setz(v3(Math.sin(a) * r, 7 + Math.sin(W.t * 0.7 + k * 2), -26 + Math.cos(a) * 9), euler(0, a + Math.PI / 2, 0.3), 1.6); } for (const k in D) D[k].ende();
    this.G = this.G.filter(q => { const a = q.p.clone(); q.p.addScaledVector(q.v, dt); q.t += dt; fx.strich(a, q.p, 0.018, 0.05, 1, 0.9); return q.t < 0.6; });
  }
  _schuss(i, s, d = null) { const L = this.ding(i, s, LAUF); this.kalt[i] = this.t + 0.28; if (this.lauf[i] <= 0) { play('klick', { at: L.p, rate: 1.3 }); return false; } this.lauf[i]--; this.feuer(i, 'schrot', L.p, (d ?? L.d).clone().multiplyScalar(55)); return true; }
  _lade(i) { this.lauf[i] = 2; this.kalt[i] = this.t + 0.5; this.send('lade', { i }); }
  ich(i) {
    const t = this.team(i); for (const h of rig.hands) { const w = this.tr[i][h.side];
      if (w === 'flinte') { const d = this.ding(i, h.side, LAUF).d; if (this.lauf[i] < 2 && d.y > 0.78 && (this.kalt[i] ?? 0) < this.t) { this._lade(i); h.buzz(0.7, 90); } else if (h.down && (this.kalt[i] ?? 0) < this.t) h.buzz(this._schuss(i, h.side) ? 1 : 0.2, 130); }
      else if (w) { if (!h.any) { const v = h.vel.clone(); this.trage(i, h.side, null); if (v.length() > 1) this._wirf(i, w === 'teller1' ? 1 : 0, h.palm, v); else play('klirr', { at: h.palm, vol: 0.5 }); } }
      else if (this.amt(i) === 0 && h.anyDown && (this.kalt[i] ?? 0) < this.t && this.w(i, STAPEL.x, STAPEL.y, STAPEL.z).distanceTo(h.palm) < 0.27) { this.trage(i, h.side, 'teller' + this._art(t)); h.buzz(0.4, 40); } }
  }
  bot(i, dt, b) {
    const t = this.team(i), c = this.kopf(i, { u: 0, re: 0, f: v3(), w: 0 }), vor = v3(0, 0, -1); b.H = { x: 0, y: 0, z: 0 }; b.L = b.R = null; b.speed = 13;
    if (this.amt(i) === 0) { const p = this.w(i, STAPEL.x, STAPEL.y, STAPEL.z), hat = this.tr[i].L; if (!hat) { this.zu(b, 'L', p, v3(0, -0.7, -0.6).normalize()); if (this.da(i, 'L', p, 0.14) && (this.kalt[i] ?? 0) < this.t && (c.u += dt) > 0.15) { c.u = 0; c.ab = rand(0.25, 0.9); const ziel = v3(rand(-0.5, 0.5), rand(0.25, 0.75), -1).normalize(); c.ziel = ziel; this.trage(i, 'L', 'teller' + this._art(t)); } return; }
      c.u += dt; const k = clamp((c.u - c.ab) / 0.2), a = this.w(i, -0.3 + 0.35 * k, 1.05 + 0.3 * k, 0.1 - 0.6 * k); b.speed = c.u > c.ab ? 26 : 12; this.zu(b, 'L', a, c.ziel); b.H.yaw = 0.3 * (1 - k); if (k >= 1) { c.u = 0; this.trage(i, 'L', null); this._wirf(i, hat === 'teller1' ? 1 : 0, a, c.ziel.clone().multiplyScalar(rand(3.6, 5.6))); this.kalt[i] += rand(0, 0.9); } return; }
    const a = this.w(i, 0.12, 1.4, -0.2); if (this.lauf[i] <= 0) { this.zu(b, 'R', this.w(i, 0.2, 1.25, -0.25), v3(0, 0.95, -0.3).normalize()); if ((c.u += dt) > 0.7) { c.u = 0; this._lade(i); } return; }
    if (c.z?.weg || !this.F.includes(c.z)) { c.z = this.F.filter(f => !f.weg && this.t - f.t0 > 0.25 && this._wo(f).y > -4).sort((x, y) => (this.team(y.i) === t) * 2 + y.art * 2 + Math.random() - (this.team(x.i) === t) * 2 - x.art * 2 - Math.random())[0]; c.re = 0; const e = 0.02 + 0.1 * (1 - this.skill); c.f.set(rand(-e, e), rand(-e, e), 0); }
    if (!c.z) { this.zu(b, 'R', a, v3(0, 0.2, -1).normalize()); this.zu(b, 'L', a.clone().add(v3(0, 0.05, -0.4)), vor); return; } const l = this._wo(c.z).distanceTo(a), d = this._wo(c.z, this.t + l / 55).sub(a).normalize().add(c.f).normalize(); this.zu(b, 'R', a, d); this.zu(b, 'L', a.clone().addScaledVector(d, 0.42), d); b.H.pitch = d.y * 0.6; b.H.yaw = clamp(-d.x, -0.6, 0.6);
    if ((c.re += dt) > 0.55 + 0.7 * (1 - this.skill) && (this.kalt[i] ?? 0) < this.t) { this._schuss(i, 'R', d); c.re = 0.2; c.f.multiplyScalar(0.6); this.kalt[i] = this.t + 0.5; }
  }
}
void TAU;
