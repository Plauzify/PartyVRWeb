// Gewitternacht auf der Wiese: Einer schleudert von der Wolke Blitze, drei stecken Blitzableiter in die Sockel und laden damit die Himmelskanone.
import { THREE, v3, clamp, rand, rig, net, leute, fx, play, make, mood, lamp } from '../spiel.js';
import { Fuenf, Trage, Strom, Seile, zack, streu, umgeh, zahl, TAU } from './_mgd5.js';
import { plane, sky } from '../../kern/kulisse.js';
import { Batch } from '../../kern/modelle.js';

const H = 10, SOCKEL = [[-4, 3.2], [4, 3.2], [-4.4, -2.6], [4.4, -2.6]], NAH = 2.5, LADEN = 1.9, BOE = 8;
export class Blitzgott extends Fuenf {
  static titel = 'Blitzgott'; static form = 'drei'; static art = 'Gewitter'; static zeit = 95; static musik = 'spiel2'; static guertel = false; static beiZeit = 1; static einheit = ''; static paket = 'mgd5'; tempo = 3.5; soloTempo = 2.4;
  static text = {
    ziel: 'Steckt die Blitzableiter in die vier Sockel. Jeder, der steht, lädt die Himmelskanone, und die holt den Blitzgott von der Wolke.', links: 'Lauf mit dem linken Stick.', rechts: 'Greif einen Blitzableiter, trag ihn zu einem Sockel und lass los.',
    koerper: 'Bleib neben einem stehenden Ableiter, dort schlägt der Blitz in die Stange ein.', punkte: 'Bei 100 Prozent schießt die Kanone. Ihr habt zusammen vierzehn Leben.', tipp: 'Wer einen Ableiter trägt, zieht Blitze aus größerer Entfernung an. Lauft nicht geradeaus.' };
  static tasten = [['L', 'stick', 'Laufen'], ['R', 'greif', 'Blitzableiter tragen'], ['R', 'greif', 'Am Sockel loslassen']];
  static textSolo = {
    ziel: 'Du bist der Blitzgott. Halte die drei davon ab, ihre Kanone zu laden.', links: 'Trigger halten, zielen und mit Schwung loslassen: Eine Böe wirft Ableiter um und stößt Leute weg.', rechts: 'Trigger halten, bis der Blitz hell ist, dann werfen. Er fliegt dorthin, wohin deine Hand zeigt.',
    koerper: 'Mit dem linken Stick schwebt deine Wolke.', punkte: 'Vierzehn Treffer oder die Zeit läuft ab: Dann hast du gewonnen.', tipp: 'Ein Blitz neben einem stehenden Ableiter lädt die Kanone. Wirf erst die Stange um, dann den Blitz.' };
  static tastenSolo = [['R', 'trigger', 'Halten und werfen: Blitz'], ['L', 'trigger', 'Halten und werfen: Böe'], ['L', 'stick', 'Wolke schweben lassen']];
  static film = { ab: 9, k: [[7.9, 3, 0.5, 1.4, 1.6, -13, 62], [2.5, 13, -17.5, 0, 1, 1, 58]] };

  build() {
    const g = this.root, s = this.solo; this.rund = true; this.teams[0].forEach((i, k) => this._st(i, v3((k - 1) * 2.4, 0, 9), 0)); this._st(s, v3(0, H, -12), Math.PI);
    mood({ sun: [-0.4, 0.7, 0.35], shade: 0.42, light: 0.95, fog: [0.13, 26, 120, 1] }); g.add(sky({ low: 0.26, top: 0.05, seed: 12, moon: false, stars: false, clouds: 22 })); g.add(plane(240, 240, 'gras', { tile: 6, tex: { tone: 0.4 } }));
    const b = new Batch(50); b.put('mgd5_maschine', 0, 0, 0, Math.PI, 1.05); for (const [x, z] of SOCKEL) b.put('mgd5_sockel', x, 0, z, Math.atan2(z, -x), 1);
    for (const [id, x, z, r, k] of [['villa', -24, -26, 0.5, 1.4], ['kapelle', 22, -30, -0.4, 1.5], ['haus2', 29, -4, -1.3, 1.3], ['baum1', -13, -6, 1, 1.5], ['baum3', 14.5, -9, 2, 1.6], ['fratzenbaum', -15, 8, 1.1, 1.2], ['baum2', 15, 9, 0, 1.4], ['vogelscheuche', -10.4, 2.4, 0.7, 1.1], ['vogelscheuche', 11, 2, -0.9, 1], ['kutsche', 9.5, 12.5, 2.2, 1], ['leichenhaufen', -9.5, 11, 0.4, 0.7], ['pfahlkopf0', -8.6, -6.5, 0.6, 1], ['pfahlkopf1', 8.8, -7, -0.5, 1], ['grab2', -7.6, -9.8, 0.3, 1], ['grab1', -5.4, -10.6, 0.1, 1], ['grab3', 6.4, -10.4, -0.4, 1], ['lache0', 2.6, 5.4, 0, 0.9], ['lache2', -2.2, -4.5, 1, 1], ['kiste', 6.4, 10.8, 0.3, 1], ['fass', 5.4, 11.4, 0, 1]]) b.put(id, x, 0, z, r, k);
    for (let k = 0; k < 26; k++) { const a = k / 26 * TAU; b.put(['fels1', 'baum2', 'fels3', 'baum1'][k % 4], Math.sin(a) * (46 + (k * 5 % 4) * 8), -0.4, Math.cos(a) * (46 + (k * 5 % 4) * 8), k, k % 2 ? 2.6 : 7); } for (let k = 0; k < 60; k++) { const a = k * 2.4, r = 5.5 + (k * 7 % 13); b.put('grasbueschel', Math.sin(a) * r, 0, Math.cos(a) * r, a, 0.8 + (k % 4) * 0.2); } for (let k = 0; k < 14; k++) b.put('zaun', -14 + k * 2.1, 0, 14.6, 0, 1); g.add(b.build());
    this.wolke = make('mgd5_wolke'); this.wolke.traverse(o => { o.userData.noShadow = true; }); g.add(this.wolke); this.kabel = new Seile(g, 5, 7, 0.035, 0.12);
    this.waende = [{ x: 0, z: 0, r: 1.3 }]; this.T = new Trage(this, 'abl', [0, 1, 2, 3].map(() => make('mgd5_ableiter')), { griff: 0.95, hoch: v3(0, -1.05, 0), beiLegt: (f, i, p) => this._stell(f, p), beiFall: f => { f.p.y = 0; f.s = -1; f.um = true; }, zeig: (f, m) => { m.rotation.z = f.wer < 0 && f.um ? 1.48 : 0; m.position.y = f.wer < 0 && f.um ? 0.12 : m.position.y; } });
    this.lad = new Strom(this, 'lad', 'chef', [0], 6); this.kraft = new Strom(this, 'arm', s, [0, 0], 10); if (this.mich === s) this.tafel(0, 13, 22, 4.6); else this.tafel(-8, 5.4, -13, 2.7); this.schatten = { r: 18, at: [0, 0, 0] };
    this.munition('blitz', { id: 'mgd5_blitz', scale: 2.2, g: 0, life: 1.6, ton: 'blitz', laut: 0.9, blitz: 0.5, r: -1, trail: p => fx.sparks(p, 1, 0.05, 1, 1), wand: (p, a, i) => { const f = p.y < 3 ? this._stange(p) : null; if (!f && p.y > 0.12) return false; if (net.runs(i) && this.running) this.send('ein', { p: zahl(p), f: f ? f.k : -1 }); return true; } });
    this.on('ein', d => this._einschlag(d)); this.on('boe', d => this._boe(d));
  }
  neu() { super.neu(); this.vorrat(14); this.lad.setz([0]); this.kraft.setz([0, 0]); this.T.F.forEach((f, k) => { this.T.lege(k, v3((k - 1.5) * 2, 0, 7), 0.2 * k); f.s = -1; f.um = true; }); this.c = {}; this.B = { t: 1.6, z: null, lad: 0, boe: 4 }; this.z0 = {}; this.fall = 0; }
  zeigTeam(t) { return t ? `${this.vor0 - this.vor} von ${this.vor0}` : `${Math.floor(this.lad.v[0])} Prozent`; }
  hoehe(x, z, y, i) { return i === this.solo ? H : 0; }
  soloGrenze(n) { n.x = clamp(n.x, -8, 8); n.z = clamp(n.z, -14, -10); }
  halt(i, p) { if (i === this.solo) return this.soloGrenze(p); p.x = clamp(p.x, -11.5, 11.5); p.z = clamp(p.z, -8.5, 13); }
  beiTod(d) { this.T.fallen(d.i, this.ort(d.i)); }
  /** Ableiter abgestellt: rastet im freien Sockel ein oder kippt um */
  _stell(f, p) { const s = SOCKEL.findIndex(([x, z], k) => Math.hypot(p.x - x, p.z - z) < 1.35 && !this.T.F.some(q => q !== f && q.s === k)); f.s = s; f.um = s < 0; f.fest = s >= 0; f.p.y = 0; if (s >= 0) { f.p.set(SOCKEL[s][0], 0.06, SOCKEL[s][1]); play('metall', { at: f.p, vol: 1 }); fx.sparks(f.p.clone().setY(1), 12); fx.ring(f.p.clone().setY(0.1), 0.9, 0.5, true); } else play('metall', { at: f.p, vol: 0.5, rate: 0.7 }); }
  get steht() { return this.T.F.filter(f => f.s >= 0); }
  _stange(p) { return this.steht.find(f => Math.hypot(f.p.x - p.x, f.p.z - p.z) < NAH * clamp(1.15 - p.y / 5, 0.25, 1)) ?? null; }
  _einschlag(d) {
    const p = v3(...d.p), f = d.f >= 0 ? this.T.F[d.f] : null; if (f) { const o = f.p.clone().setY(2.6); zack(v3(p.x, 6, p.z), o, 6, 0.09); zack(o, v3(0, 2.4, 0), 7, 0.08, 0.4, 0.4); fx.sparks(o, 16); play('blitz', { at: o, vol: 1 }); play('hupe', { at: v3(0, 1, 0), vol: 0.4, rate: 1.6 }); if (this.chef) this.lad.v[0] += 6; this.meld(this.mich === this.solo ? 'In die Stange' : 'Die Kanone lädt', 3); return; }
    p.y = 0.05; zack(v3(p.x, 7, p.z), p, 7, 0.1); fx.boom(p, 0.95); fx.fleck(p, v3(0, 1, 0), 1.1, { form: 13 }); play('donner', { at: p, vol: 1 }); for (const j of this.wache) if (net.runs(j)) { const l = this.ort(j).distanceTo(p.clone().setY(0)); if (l < (this.T.von(j) ? 2.2 : 1.35)) this.tod(j, 'feuer'); }
  }
  _boe(d) {
    const p = v3(...d.p), r = v3(d.d[0], 0, d.d[1]); play('wind', { at: p, vol: 1, rate: 1.3 }); for (let k = 0; k < 14; k++) fx.smoke(p.clone().add(v3(rand(-2.4, 2.4), rand(0.2, 1.6), rand(-2.4, 2.4))), r.clone().multiplyScalar(5), 0.2, 0.9); for (const f of this.steht) if (Math.hypot(f.p.x - p.x, f.p.z - p.z) < 2.7) { f.p.addScaledVector(r, 1.5).setY(0); f.s = -1; f.um = true; f.fest = false; play('metall', { at: f.p, vol: 0.9, rate: 0.6 }); }
    if (this.running) for (const j of this.wache) if (net.runs(j) && this.ort(j).distanceTo(p) < 2.7) this._stoss(j, r.clone().multiplyScalar(7));
  }
  immer(dt) {
    super.immer(dt); if (!this.T) return; const s = this.solo, o = leute.head(s), w = this.wolke, L = this.lad.v[0]; if (this.fall) { this.fall += dt; w.position.y = Math.max(-1, w.position.y - this.fall * 9 * dt); w.rotation.z += dt * 0.5; } else w.position.set(o.x, H - 0.34, o.z - 0.85);
    this.T.F.forEach((f, k) => { if (f.s >= 0) this.kabel.set(k, v3(f.p.x, 0.5, f.p.z), v3(f.p.x * 0.23, 0.6, f.p.z * 0.23), 0.25); else this.kabel.weg(k); });
    lamp(0, v3(0, 2.6, 0), 5 + L * 0.06, 0.4 + L * 0.012); lamp(1, v3(o.x, H + 1.5, o.z + 0.5), 6, 0.9); const h = leute.handAt(s, this.main(s)); lamp(2, h, 7, 1.2 * this.kraft.v[0]); if (!this.running) return;
    if (this.kraft.v[0] > 0.25 && Math.random() < this.kraft.v[0] * 0.25) fx.sparks(h, 2, 0.04); if (this.chef) { this.lad.v[0] = Math.min(100, L + this.steht.length * 0.82 * dt); if (this.lad.v[0] >= 100) this.sieg(0); }
    if ((this.wz = (this.wz ?? 1) - dt) < 0) { const S = this.steht; this.wz = 2.4 / Math.max(1, S.length); if (S.length) { const f = S[Math.floor(Math.random() * S.length)], a = f.p.clone().setY(2.6); zack(a.clone().add(v3(rand(-1, 1), 6, rand(-1, 1))), a, 5, 0.04, 0.4); zack(a, v3(0, 2.45, 0), 5, 0.035, 0.25); play('blitz', { at: a, vol: 0.35, rate: 1.5 }); } }
    if ((this.dz = (this.dz ?? 4) - dt) < 0) { this.dz = rand(6, 11); play('donner', { at: v3(rand(-40, 40), 14, -40), vol: 0.5, rate: 0.7 }); }
  }
  // --- Der Blitzgott ---
  _wirf(p, d) { this.feuer(this.solo, 'blitz', p, d.clone().normalize().multiplyScalar(34)); this.kraft.v[0] = 0; }
  _blase(p, d) { this.send('boe', { p: zahl(p.setY(0)), d: [d.x, d.z].map(x => +x.toFixed(2)) }); this.cd.boe = this.t + BOE; }
  _gott(dt) {
    const R = this.H, L = this.N, A = this.kraft.v; if (!this.bl) { this.bl = make('mgd5_blitz'); R.model.mount.add(this.bl); } if (R.held) { const v = A[0]; A[0] = Math.min(1, A[0] + dt / LADEN * 1.6); if (v < 1 && A[0] >= 1) { R.buzz(0.8, 90); play('stern', { at: R.pos, vol: 0.5 }); } if (Math.random() < 0.3) R.buzz(0.15 * A[0], 20); }
    this.bl.visible = A[0] > 0.05; this.bl.scale.setScalar(0.3 + A[0] * 0.7); R.pose = R.held ? 'griff' : null; if (R.up) { if (A[0] >= 0.98 && (!rig.xr || R.vel.length() > 0.7)) { this._wirf(R.palm.clone(), R.dir); R.buzz(1, 160); } else if (A[0] > 0.1) this.meld(A[0] < 0.98 ? 'Länger halten' : 'Mit Schwung werfen', 2); A[0] = 0; }
    if (L.up && (this.cd.boe ?? 0) < this.t) { const p = Fuenf.strahl(L.pos, L.dir), v = rig.xr ? L.vel.clone() : L.dir.clone(); v.y = 0; if (p && v.length() > 0.4) { this._blase(p, v.normalize()); L.buzz(0.8, 200); } } else if (L.up) this.meld('Die Böe sammelt sich noch', 2.5);
  }
  ich(i, dt) { if (i === this.solo) return this._gott(dt); if (!this.da(i)) return; const f = this.T.ich(i, () => { const y = rig.yaw, o = this.ort(i); return v3(o.x - Math.sin(y) * 0.5, 0, o.z - Math.cos(y) * 0.5); }); rig.walk.factor = f ? 0.8 : 1; }
  // --- Bots ---
  bot(i, dt, b) { if (i === this.solo) this._botGott(i, dt, b); else this._botLauf(i, dt, b); }
  /** Was will einer der drei? {z, nimm, leg} */
  plan(i, o) {
    const f = this.T.von(i), c = this.c[i] ??= {}; if (f) { const S = SOCKEL.map(([x, z], k) => ({ k, p: v3(x, 0, z) })).filter(s => !this.T.F.some(q => q.s === s.k)).sort((a, b) => a.p.distanceTo(o) - b.p.distanceTo(o)), z = S[Math.min(S.length - 1, this.dreier.filter(j => j < i && this.T.von(j)).length)]; return z ? { z: z.p, leg: z.p.distanceTo(o) < 0.85 } : { z: v3() }; }
    const n = this.T.naechstes(o, f => !this.dreier.some(j => j !== i && this.c[j]?.f === f.k && this.da(j) && !this.T.von(j))); c.f = n?.k; if (n) return { z: n.p, nimm: n.p.distanceTo(o) < 0.8 ? n.k : null }; const S = this.steht; return { z: S.length ? S[i % S.length].p.clone().add(v3(1.1, 0, 0.6)) : v3(0, 0, 4) };
  }
  _botLauf(i, dt, b) {
    if (!this.da(i)) return; const o = b.pos, c = this.c[i] ??= {}, p = this.plan(i, o), z = umgeh(o, p.z, this.waende, 0.45), d = z.clone().sub(o).setY(0), l = d.length(); if ((c.w = (c.w ?? 0) - dt) < 0) { c.w = rand(0.35, 0.9); c.q = rand(-1, 1) * (this.kraft.v[0] > 0.3 ? 1.5 : 0.7); } if (l > 1.6) { d.divideScalar(l); z.add(v3(-d.z, 0, d.x).multiplyScalar(c.q * Math.min(2, l * 0.5))); }
    this._bgeh(i, dt, b, z, this.T.von(i) ? 2.8 : 3.4); if (p.nimm != null && (c.n ?? 0) < this.t) { c.n = this.t + 0.7; this.T.nimm(p.nimm, i); } if (p.leg && (c.n ?? 0) < this.t) { c.n = this.t + 0.6; this.T.leg(this.T.von(i), i, p.z); } const tr = this.T.von(i); if (tr) this.halten(b); else b.L = b.R = null;
  }
  halten(b) { this.arm(b, 'R', 0.2, 1.25, -0.4); }
  _botGott(i, dt, b) {
    const B = this.B, A = this.kraft.v; this._schau(b, B.zi ?? v3(0, 0, 4), dt, 4); this._bgeh(i, dt, b, v3(Math.sin(this.t * 0.33) * 6, H, -12), 1.6); b.yaw = Math.PI + clamp(Math.atan2(-(B.zi?.x ?? 0) + b.pos.x, 14), -0.6, 0.6) * -1;
    if ((B.boe -= dt) < 0) { B.boe = 1; const S = this.steht; if (S.length && (this.cd.boe ?? 0) < this.t && Math.random() < 0.5 + this.skill * 0.4) { const f = S[Math.floor(Math.random() * S.length)], a = rand(0, 6); this._blase(f.p.clone(), v3(Math.sin(a), 0, Math.cos(a))); B.wink = this.t; } }
    if ((B.t -= dt) < 0) { B.t = 0.4; const L = this.wache.map(j => { const o = this.ort(j); return { j, w: (this._stange(o) ? -4 : 0) + (this.T.von(j) ? 2.5 : 0) + Math.random() * 2 }; }).sort((a, c) => c.w - a.w); B.z = L[0]?.w > -1.5 ? L[0].j : null; } A[0] = Math.min(1, A[0] + dt / LADEN / (1.35 - this.skill * 0.4));
    const h = this.lok(b, 0.35, 1.9, 0.05); if (B.z !== null && this.da(B.z)) { const o = this.ort(B.z), T = o.distanceTo(h) / 34; B.zi = o.addScaledVector(this.eil(B.z).clone().setY(0), T * (0.6 + this.skill * 0.5)); if (A[0] >= 1 && !this._stange(B.zi)) { const e = 2.5 - this.skill * 0.9; B.zi.add(v3(rand(-e, e), 0, rand(-e, e))); this._wirf(h, streu(B.zi.clone().sub(h).normalize(), 0.004)); B.wurf = this.t; A[0] = -0.25; } }
    const w = this.t - (B.wurf ?? -9); b.R = { p: w < 0.35 ? this.lok(b, 0.25, 1.25, -0.6) : this.lok(b, 0.35, 1.85 + 0.1 * Math.max(0, A[0]), 0.15), d: this.richt(b, 0, w < 0.35 ? -0.8 : -0.2, -1), pose: 'griff' }; b.L = this.t - (B.wink ?? -9) < 0.6 ? { p: this.lok(b, -0.5, 1.5, -0.5), d: this.richt(b, -0.3, -0.4, -1), pose: 'flach' } : null; b.H = { pitch: -0.45 };
  }
  ende() { if (this.sieger !== 0) return; const o = leute.head(this.solo); zack(v3(0, 3.6, 0), o, 9, 0.14, 0.5, 0.6); fx.boom(o, 2.6); play('kawumm', { at: o, vol: 1, rate: 0.7 }); this.fall = 0.1; if (this.mich !== this.solo) this.zerfetz(this.solo); }
}
void THREE; void leute;
