// Rücken an Rücken: Wölfe von allen Seiten. Jeder sieht nur seine Hälfte. Graue Wölfe fürchten das Beil, schwarze Nachtwölfe die Fackel. Das Werkzeug wandert über die Schulter.
import { Spiel, mood, lamp } from '../spiel.js';
import { sky, plane } from '../../kern/kulisse.js';
import { Batch } from '../../kern/modelle.js';
import { T4, Schar, autsch, euler, Y, P3, V3, TAU, THREE, W, v3, clamp, rand, rig, net, leute, fx, play } from './_mgt4.js';

const NAH = 0.36, WEIT = 9, KLINGE = v3(0, 0, -0.4), FEUER = v3(0, 0, -0.42), WORT = ['Beil!', 'Fackel!'], GUT = ['beil', 'fackel']; // Abstand zur Mitte, Start der Wölfe, wirksame Punkte der Werkzeuge
export class RueckenAnRuecken extends T4(Spiel) {
  static titel = 'Rücken an Rücken'; static form = 'team'; static art = 'Kampf'; static runden = 2; static zeit = 52; static musik = 'finale'; static guertel = false; static einheit = 'Wölfe'; static paket = 'mgt4';
  static text = {
    ziel: 'Ihr steht Rücken an Rücken im Schnee, und von allen Seiten kommen Wölfe. Jeder verteidigt die Hälfte, die er sieht.',
    links: 'Brauchst du das andere Werkzeug, greif über die Schulter nach hinten und nimm es deinem Partner aus der Hand.', rechts: 'Schlag zu, wenn der Wolf springt. Das Beil hilft gegen graue Wölfe, die Fackel gegen schwarze mit leuchtenden Augen.',
    koerper: 'Ruf laut, was kommt und was du brauchst. Halte deinem Partner das Werkzeug über die Schulter hin.', punkte: 'Jeder erschlagene Wolf bringt einen Punkt. Jeder Biss kostet einen.',
    tipp: 'Jeder dritte Wolf, den ihr erschlagt, ruft einen weiteren zu einem anderen Team.' };
  static tasten = [['R', 'hand', 'Mit Schwung zuschlagen'], ['L', 'greif', 'Partner Werkzeug abnehmen'], ['B', 'hand', 'Über die Schulter reichen']];
  static film = { ab: 8, folge: true, k: [[-2.3, 2.3, -2.6, 0.1, 1.1, 0.4, 62], [2.4, 1.5, 0.4, 0, 1.2, 0.3, 60]] };

  build() {
    const g = this.root, n = this.teams.length, D = this.D0 = [0, 0, 5, 6, 7][n]; this.rund = true; this.teams.forEach((_, t) => { const a = t / n * TAU; this.stand(t, -Math.sin(a) * D, -Math.cos(a) * D, a); this.platz(t, 0, 0, -NAH, 0); this.platz(t, 1, 0, NAH, Math.PI); });
    mood({ sun: [-0.4, 0.7, 0.3], shade: 0.42, light: 0.95, fog: [0.3, 14, 46, 1] }); g.add(sky({ top: 0.05, low: 0.38, seed: 12, moon: [500, 270, 95], clouds: 6 })); g.add(plane(90, 90, 'eis', { round: true, tile: 9, tone: 0.95 }));
    const b = new Batch(80); for (let i = 0; i < 46; i++) { const a = i / 46 * TAU + 0.05 * Math.sin(i * 7), r = D + 11 + 7 * ((i * 0.618) % 1); b.put('mgt4_tanne', Math.sin(a) * r, -0.1, Math.cos(a) * r, i, 1 + 0.5 * ((i * 0.37) % 1)); } for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.3; b.put('fels' + (1 + i % 3), Math.sin(a) * (D + 9.2), -0.2, Math.cos(a) * (D + 9.2), i, 1.2); } this.teams.forEach((_, t) => { for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, p = this.tw(t, Math.sin(a) * 1.55, 0, Math.cos(a) * 1.55); b.put(k % 3 ? 'knochen' : 'schaedel', p.x, 0.02, p.z, a + 1.5, 1); } for (const e of [-1, 1]) { const p = this.tw(t, e * 1.7, 0, 0); b.put('mgt4_stumpf', p.x, 0, p.z, e, 0.9); } this.schild(t, 0, 2.7, 0, 0.2); }); b.put('pfahlkopf0', 0.4, 0, 0, 0.5, 1); b.put('leichenhaufen', -0.4, 0, 0.3, 1, 0.8); g.add(b.build());
    this.d = { a: new Schar(g, 'mgt4_wolf', 24), as: new Schar(g, 'mgt4_wolfs', 12), b: new Schar(g, 'mgt4_nacht', 24), bs: new Schar(g, 'mgt4_nachts', 12) }; this.arten = { beil: ['beil', 'griff', {}], fackel: ['fackel', 'griff', { pos: [0, 0, 0.2], rot: [-Math.PI / 2, 0, 0], s: 0.36 }] };
    this.treffer('erl', d => { const q = this.q(d.id), p = V3(d.p); this.hin.add(d.id); fx.blood(p, 46, 0.07, 0.02); fx.fetzen(p, 6, 0.02, 0.9); if (q?.art) { fx.sparks(p, 16, 0.04); for (let k = 0; k < 8; k++) fx.flamme(p, v3(rand(-1, 1), 1, rand(-1, 1)), 0.2, 0.5); play('feuer', { at: p, vol: 0.8 }); } else play('w_fleisch', { at: p, vol: 1 }); play('s_kreisch2', { at: p, vol: 0.6, rate: q?.art ? 0.8 : 1.2 }); const t = this.team(d.i); if (this.chef) { this.teamAdd(t, 1, p.clone().add(v3(0, 0.5, 0))); if (++this.erl[t] % 3 === 0) { const u = (t + 1 + (this.erl[t] / 3 | 0) % (this.teams.length - 1)) % this.teams.length; this.send('extra', { id: 1000 + this.extra++, T: +(this.t + 4.4).toFixed(2), t: u, k: Math.random() < 0.5 ? 0 : 1, art: Math.random() < 0.5 ? 0 : 1, ang: +rand(-0.7, 0.7).toFixed(2) }); } } });
    this.on('extra', d => { this.plan.push({ ...d }); play('heuler', { at: this.tw(d.t, 0, 1, -8), vol: 0.8, rate: 0.7 }); });
    this.treffer('biss', d => { this.hin.add(d.id); const p = leute.head(d.i).add(v3(0, -0.35, 0)); autsch(p, 34); play('s_biss', { at: p, vol: 1 }); leute.f[d.i]?.zuck(1); if (d.i === this.mich) for (const h of rig.hands) h.buzz(1, 300); if (this.chef) this.teamAdd(this.team(d.i), -1, p.clone().add(v3(0, 0.7, 0))); });
    this.on('geb', d => { if (this.tr[d.v][d.sv] !== d.w || this.tr[d.i][d.s]) return; this._trag(d.v, d.sv, null); this._trag(d.i, d.s, d.w); play('klick', { at: leute.handAt(d.i, d.s), vol: 0.8, rate: 0.8 }); if (d.v === this.mich) for (const h of rig.hands) h.buzz(0.6, 60); });
    this.hudAt = [0, 4.4, -(D + 8), 0, 2.2]; this.schatten = false;
  }
  q(id) { return this.plan.find(q => q.id === id); }
  neu() {
    this.leer(); this.hin = new Set(); this.erl = this.teams.map(() => 0); this.extra = 0; this.plan = []; this.kalt = {}; this.teams.forEach((T, t) => { this._trag(T[0], this.main(T[0]), 'beil'); if (T[1] !== undefined) this._trag(T[1], this.main(T[1]), 'fackel'); void t; });
    const q = this.rng, F = []; let T = 4.6, k = 0; while (T < this.zeit - 1) { if (q.f() < 0.72) k = 1 - k; F.push({ T, k, art: F.length < 2 ? k : q.f() < 0.5 ? 0 : 1, ang: (q.f() - 0.5) * 1.5 }); T += 2.5 - 1.1 * T / this.zeit + q.f() * 0.6; } F.forEach((f, e) => this.teams.forEach((_, t) => this.plan.push({ ...f, id: e * 4 + t, t })));
  }
  /** Lage eines Wolfs: p Ort (Körpermitte beim Sprung), u Zeit bis zum Biss */
  _ort(q, t = this.t) { const u = q.T - t; if (u > 3.4 || u < -0.25) return null; const l = u > 0.7 ? 2.3 + (WEIT - 2.3) * ((u - 0.7) / 2.7) : 0.62 + 1.68 * clamp(u / 0.7), a = q.ang * (0.4 + 0.6 * clamp(l / 5)), e = q.k ? 1 : -1, s = 1 - clamp(u / 0.7); return { p: this.tw(q.t, Math.sin(a) * l * -e, u > 0.7 ? 0 : 1.42 * Math.sin(s * Math.PI * 0.56), e * (Math.cos(a) * l + NAH)), u, sprung: u <= 0.7 }; }
  immer() {
    if (!this.plan) return; const D = this.d; for (const k in D) D[k].beginn(); for (const q of this.plan) { if (this.hin.has(q.id)) continue; const o = this._ort(q); if (!o) continue; const z = this.tw(q.t, 0, 0, q.k ? NAH : -NAH), a = Math.atan2(z.x - o.p.x, z.z - o.p.z); if (!q.ton) { q.ton = true; play(q.art ? 's_fauch' : 'heuler', { at: o.p, vol: 0.5, rate: q.art ? 0.7 : 1.1 }); } if (o.sprung && !q.spr) { q.spr = true; play('s_bruell', { at: o.p, vol: 0.6, rate: 1.4 }); } if (o.sprung) (q.art ? D.bs : D.as).setz(o.p, Y(a).multiply(euler(-0.5 * clamp(o.u / 0.7), 0, 0))); else { const g = Math.abs(Math.sin(this.t * 9 + q.id)); (q.art ? D.b : D.a).setz(o.p.setY(0.16 * g), Y(a).multiply(euler(0.14 * Math.cos(this.t * 9 + q.id), 0, 0))); if (Math.random() < 0.08) fx.puff(o.p, 1, 0.12, 0.95); } }
    for (const k in D) D[k].ende(); let l = 0; for (const i of this.players) for (const s of ['L', 'R']) if (this.tr[i][s] === 'fackel') { const p = this.ding(i, s, FEUER).p; if (l < 4) lamp(l++, p, 5, 0.9); if (Math.random() < 0.5) fx.flamme(p, v3(0, 0.5, 0), 0.09, 0.35); }
    if (this.running) for (const q of this.plan) if (!q.gebissen && !this.hin.has(q.id) && this.t > q.T + 0.08) { const i = this.teams[q.t][q.k] ?? this.teams[q.t][0]; if (net.runs(i)) { q.gebissen = true; this.send('biss', { id: q.id, i }); } }
  }
  /** Wirksamer Punkt des Werkzeugs an der Hand, unabhängig von der festen Lage des Modells darin */
  _kopf_(i, s, art) { const L = this.lage(i, s, {}); return (art ? FEUER : KLINGE).clone().applyQuaternion(L.q).add(L.p); }
  _schlag(i, art, p) { for (const q of this.plan) { if (q.t !== this.team(i) || this.hin.has(q.id) || q.gebissen) continue; const o = this._ort(q); if (!o || !o.sprung || o.p.distanceTo(p) > 0.5) continue; if (q.art !== art) { if ((q.kl ?? 0) < this.t) { q.kl = this.t + 0.3; play('falsch', { at: p, vol: 0.5 }); fx.word(WORT[q.art], o.p.clone().add(v3(0, 0.4, 0)), 0.16); } continue; } q.gebissen = true; this.send('erl', { id: q.id, i, p: P3(o.p) }); return true; } return false; }
  _nimm(i, s, p, r) { const v = this.partner(i); if (v < 0) return false; for (const sv of ['L', 'R']) { const w = this.tr[v][sv]; if (!w) continue; const a = leute.handAt(v, sv), k = this._kopf_(v, sv, 0); if (Math.min(a.distanceTo(p), k.distanceTo(p), a.clone().lerp(k, 0.5).distanceTo(p)) < r) { this.send('geb', { i, s, v, sv, w }); return true; } } return false; }
  ich(i) {
    for (const h of rig.hands) { const w = this.tr[i][h.side]; if (!w) { if (h.anyDown && this._nimm(i, h.side, h.palm, 0.3)) h.buzz(0.8, 60); continue; } const art = GUT.indexOf(w), { v } = this.spitze(h, KLINGE), p = this._kopf_(i, h.side, art); if (v.length() > 1.5 && this._schlag(i, art, p)) h.buzz(1, 130); }
  }
  bot(i, dt, b) {
    const t = this.team(i), k = this.teams[t].indexOf(i), j = this.partner(i), c = this.kopf(i, { s: null, re: 0, fe: 0 }), vor = this.td(t, 0, 0, k ? 1 : -1), O = this.plan.filter(q => q.t === t && !this.hin.has(q.id) && !q.gebissen && q.T - this.t < 3.2 && q.T > this.t - 0.1).sort((a, z) => a.T - z.T), mein = O.find(q => q.k === k), sein = O.find(q => q.k !== k), hat = w => this.womit(i, w); b.H = { x: 0, y: 0, z: 0 }; b.L = b.R = null; b.speed = 13;
    const ruhe = s => this.w(i, s === 'L' ? -0.27 : 0.27, 1.3, -0.3); for (const s of ['L', 'R']) this.zu(b, s, ruhe(s), v3(0, 0.55, 0).add(vor).normalize());
    // Dem Partner hinhalten, was er als Nächstes braucht
    const brauch = sein && GUT[sein.art], gib = brauch && hat(brauch), selbst = mein && GUT[mein.art] === brauch && mein.T < sein.T + 0.2; if (gib && j >= 0 && !this.womit(j, brauch) && !selbst) this.zu(b, gib, this.w(i, gib === 'L' ? -0.24 : 0.24, 1.58, 0.06), v3(0, 0.45, 0).addScaledVector(vor, -1).normalize());
    if (!mein) { c.id = null; return; } const o = this._ort(mein), w = GUT[mein.art], s = hat(w); if (c.id !== mein.id) { c.id = mein.id; c.re = 0.35 + rand(0, 0.5) * (1.2 - this.skill); c.fehl = Math.random() < 0.32 * (1.12 - this.skill); c.rief = false; } if ((c.re -= dt) > 0 || !o) return;
    b.H.yaw = clamp(-(mein.ang), -0.7, 0.7); if (!s) { if (!c.rief) { c.rief = true; this.rufe(i, WORT[mein.art]); } const f = this.leereHand(i) ?? null, sv = j >= 0 ? this.womit(j, w) : null; if (f && sv) { const a = leute.handAt(j, sv).lerp(this._kopf_(j, sv, 0), 0.3), l = this.l(i, a); if (l.z < 0.62 && l.y > 1.05) { this.zu(b, f, a.clone(), v3(0, 0.4, 0).addScaledVector(vor, -1).normalize(), 'offen'); if (this.da(i, f, a, 0.24)) this._nimm(i, f, a, 0.3); } else this.zu(b, f, this.w(i, f === 'L' ? -0.25 : 0.25, 1.55, 0.05), v3(0, 0.6, 0).addScaledVector(vor, -1).normalize(), 'offen'); } return; }
    const u = o.u, k2 = clamp((0.42 - u) / 0.2); b.speed = u < 0.45 ? 26 : 12; if (u < 1.1) { const z = o.p.clone(), d = z.clone().sub(this.w(i, 0, 1.4, 0)).setY(0).normalize(), a = this.w(i, s === 'L' ? -0.2 : 0.2, 1.62 - 0.4 * k2, 0).addScaledVector(d, 0.1 + 0.3 * k2); this.zu(b, s, a, d.clone().multiplyScalar(0.25 + k2).add(v3(0, 1 - 1.15 * k2, 0)).normalize()); if (u < 0.24 && !c.fehl) this._schlag(i, mein.art, o.p); }
  }
}
void W; void THREE;
