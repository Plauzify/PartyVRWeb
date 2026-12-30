// Der Damm bricht: Löcher stopfen, einer setzt den Pfropfen, der andere schlägt ihn fest. Am Ventil flutet man die Nachbarn.
import { THREE, mood, lamp } from '../spiel.js';
import { Lauf } from '../lauf.js';
import { plane, sky, block, fest } from '../../kern/kulisse.js';
import { Batch } from '../../kern/modelle.js';
import { TAU, UP, mitTeam, wasser, strahlen, Schar, euler, W, v3, clamp, rand, rig, net, leute, fx, play, make, Label } from './_mgt2.js';

const FELD = 3.16, WAND = -1.2, VOLL = 1.35, HALT = 6, NASS = 10; // Abstand der Kammern, Vorderseite des Damms, Pegel zum Ertrinken, so lange hält ein loser Pfropfen, ein Schwamm
const FUND = { kork: [-1.12, 1.0, 0.34], schaedel: [1.02, 1.02, 0.42], schwamm: [1.2, 0.84, 0.12], klopfer: [-1.36, 1.3, -0.5] }, KOPF = v3(0, 0, -0.32);
export class LoecherImDamm extends mitTeam(Lauf) {
  static titel = 'Löcher im Damm'; static form = 'team'; static art = 'Rettung'; static runden = 1; static zeit = 80; static musik = 'pirat'; static guertel = false; static letzte = true; static einheit = 'Wasser'; static paket = 'mgt2'; tempo = 1.7; stossAn = false;
  static text = {
    ziel: 'Das Meer drückt durch den Damm in eure Kammer. Haltet die Löcher zu und stopft sie. Steht das Wasser bis zur Brust, seid ihr ertrunken. Am Ende gewinnt die trockenste Kammer.',
    links: 'Greif einen Pfropfen aus dem linken Eimer und drück ihn ins Loch. Für große Löcher liegen rechts Schädel. Ein Schwamm hält zehn Sekunden.', rechts: 'Halt eine leere Hand auf ein Loch, dann läuft fast nichts. Der Hammer hängt links am Pfeiler: Drei Schläge machen einen Pfropfen fest.',
    koerper: 'Mit dem linken Stick gehst du in der Kammer umher. Auch dein Kopf dichtet ein Loch ab.', punkte: 'Es zählt, wie wenig Wasser in der Kammer steht. Wer ertrinkt, scheidet aus.',
    tipp: 'Es gibt nur einen Hammer. Ein Pfropfen ohne Schläge fliegt nach sechs Sekunden heraus. Habt ihr Luft, dreht das Ventil an der Mauer, dann läuft das Wasser zu den Nachbarn.' };
  static tasten = [['B', 'greif', 'Pfropfen, Hammer, Ventil greifen'], ['B', 'hand', 'Loch zuhalten'], ['L', 'stick', 'Gehen']];
  static film = { ab: 12, k: [[2.2, 2.3, 2.6, 0.4, 1.1, -0.9, 58], [-0.5, 1.7, 0.9, 0.7, 1.15, -0.95, 60]] };

  build() {
    const g = this.root, n = this.teams.length, X = t => (t - (n - 1) / 2) * FELD; this.teams.forEach((T, t) => { this.stand(t, X(t), 0); T.forEach((_, k) => this.platz(t, k, k ? 0.6 : -0.6, 0)); }); const w = n * FELD / 2 + 0.2;
    mood({ sun: [0.35, 0.75, 0.55], shade: 0.55, fog: [0.2, 22, 120, 1] }); this.teams.forEach((_, t) => lamp(t, v3(X(t), 2.1, 0.5), 3.4, 0.4));
    g.add(sky({ low: 0.34, top: 0.06, seed: 21, moon: [1000, 330, 110], turn: 0.4, clouds: 11 })); g.add(plane(70, 26, 'pflaster', { tile: 3.4, tex: { tone: 0.4 } }).translateZ(12)); g.add(plane(n * FELD, 2.3, 'fliesen', { tile: 1.6, tex: { tone: 0.42 }, y: 0.012 }).translateZ(-0.1));
    this.meer = wasser(170, 90, { tone: 0.13, wave: true, seg: 40 }); this.meer.position.set(0, 2.18, -46.2); g.add(this.meer);
    const b = new Batch(60); for (let t = 0; t < n; t++) { const x = X(t); b.put('mgt2_damm', x, 0, WAND, 0, [t % 2 ? -1 : 1, 1, 1]); b.put('kiste~', x - 1.12, 0, 0.34, 0.06, [0.8, 0.95, 0.8]); b.put('mgt2_eimer', x - 1.12, 0.7, 0.34, 0.7); b.put('kiste~', x + 1.1, 0, 0.32, -0.05, [0.8, 0.95, 0.9]); b.put('mgt2_eimer', x + 1.02, 0.7, 0.44, 0.2); b.put('mgt2_speier', x, 2.55, WAND + 0.12, 0, 0.95); b.put('zaun', x - 0.76, -0.02, 1.02, 0, [0.76, 0.8, 1]); b.put('zaun', x + 0.76, -0.02, 1.02, 0, [0.76, 0.8, 1]);
      for (let k = 0; k < 7; k++) b.put('mgt2_kork', x - 1.12 + 0.07 * Math.sin(k * 2.2), 0.9 + (k % 3) * 0.05, 0.34 + 0.07 * Math.cos(k * 2.2), [k * 1.3, k * 2, 0.6], 0.85); for (let k = 0; k < 4; k++) b.put('schaedel~', x + 1.02 + 0.06 * Math.sin(k * 1.7), 0.94 + (k % 2) * 0.07, 0.44 + 0.07 * Math.cos(k * 1.7), [0.4, k * 1.6, 0.2], 0.8); for (let k = 0; k < 2; k++) b.put('mgt2_schwamm', x + 1.2 - 0.02 * k, 0.76 + k * 0.1, 0.1 + 0.03 * k, k * 0.5, 0.95); }
    for (let t = 0; t <= n; t++) { const x = X(t) - FELD / 2; b.put('mgt2_pfeiler', x, 0, WAND + 0.02); b.put('mgt2_mauer', x, 0, -0.02, 0, [1, 1, 1.15]); }
    for (const s of [1, -1]) { b.put('leuchtturm', s * 26, -1, -30, 0.4, 1.3); for (let k = 0; k < 4; k++) b.put('fels' + (k % 3 + 1), s * (w + 4 + k * 3.5), 1.4, -4 - k * 2.2, k * 1.3, 1.5 + 0.4 * (k % 2)); b.put('laterne', s * (w + 1.2), 0, 1.6, s * 0.4); b.put('fass', s * (w + 1.1), 0, 0.3, 1); b.put('anker', s * (w + 1.5), 0, 3, 0.5); b.put('boot', s * (w + 4), 0, 3.4, s * 0.9); }
    [['haus1', -9, 14, 2.8], ['haus2', -3, 17, 3.1], ['haus3', 4, 16, -3], ['haus1', 10, 13, -2.7], ['haus2', -15, 11, 2.4], ['haus3', 16, 9, -2.3], ['kapelle', 0.5, 25, Math.PI]].forEach(([m, x, z, r]) => b.put(m, x, 0, z, r, 1.25)); b.put('schiff', -13, 1.6, -44, 0.9, 1.1); g.add(b.build());
    const mauern = new THREE.Group(); for (const s of [1, -1]) { const m = block(24, 3, 1.4, 'ziegel', { tile: 2.2, tex: { tone: 0.42 } }); m.position.set(s * (w + 12.05), 1.1, WAND - 0.62); mauern.add(m); } g.add(mauern);
    this.arm = ['fangarm', 'fangarm'].map((m, k) => { const a = make(m); a.position.set(k ? 7.5 : -6.5, -3.6, k ? -15 : -11); a.rotation.y = k ? 2.2 : 0.6; a.scale.setScalar(0.75); g.add(a); return a; });
    // Bewegtes
    const N = n * 45; this.D = { loch: new Schar(g, 'mgt2_loch', n * 12), kork: new Schar(g, 'mgt2_kork', N), schaedel: new Schar(g, 'schaedel~', N), schwamm: new Schar(g, 'mgt2_schwamm', n * 8), strahl: strahlen(g, n * 14), guss: strahlen(g, n * 3, { line: 0.5 }) };
    this.nass = this.teams.map((_, t) => { const m = wasser(FELD - 0.3, 2.2, { tone: 0.3, alpha: 0.72 }); m.position.set(0, 0.02, -0.1); this.S[t].add(m); return m; }); this.hammer = this.teams.map((_, t) => { const m = make('mgt2_klopfer'); m.position.set(...FUND.klopfer); m.rotation.set(Math.PI / 2, 0, 0.12); this.S[t].add(m); return m; });
    this.rad = this.teams.map((_, t) => [-1, 1].map(s => { const m = make('mgt2_ventil'), h = new THREE.Group(); h.position.set(s * 1.4, 1.12, -0.5); h.rotation.y = -s * Math.PI / 2; h.add(m); this.S[t].add(h); const u = this._nachbar(t, s); const l = new Label(n > 2 ? this.teamName(u) : 'Nachbarn', { size: 0.075 }); l.position.set(0, 0.27, 0.03); h.add(l); return { m, h, a: 0, ab: -99, an: u, s }; }));
    this.arten = { kork: ['mgt2_kork', 'griff', { pos: [0, 0.01, -0.03] }], schaedel: ['schaedel', 'griff', { pos: [0, 0.02, -0.05], s: 0.85 }], schwamm: ['mgt2_schwamm', 'griff', { pos: [0, 0.01, -0.02] }], klopfer: ['mgt2_klopfer', 'griff'] };
    this.hudAt = [0, 3.75, -5.5, 0, 1.25]; this.rang = [0, 1.5, 5.2]; this.schatten = { r: 9 + n, at: [0, 0, 0] };
    // Meldungen: erste zählt, danach steht der Zustand des Lochs auf allen Geräten gleich
    this.on('stopf', d => { const h = this.L.get(d.id); if (!h || h.zu) return; h.zu = d.w; h.tz = this.t; h.n = 0; const p = this._ort(h); play('kork', { at: p, vol: 0.8, rate: d.w === 'schaedel' ? 0.6 : 0.9 }); fx.puff(p, 3, 0.06, 0.9); });
    this.on('hau', d => { const h = this.L.get(d.id); if (!h || !h.zu || h.zu === 'schwamm' || h.fest) return; h.n += d.k; h.tz = this.t; const p = this._ort(h); play('hacken', { at: p, vol: 0.7, rate: 0.75 + h.n * 0.12 }); fx.sparks(p, 5, 0.018, 0.9, 1.6); if (h.n >= 3) { h.fest = true; play('richtig', { at: p, vol: 0.35, rate: 1.3 }); } });
    this.on('platz', d => { const h = this.L.get(d.id); if (!h || !h.zu || h.fest) return; const w = h.zu, p = this._ort(h); h.zu = null; h.n = 0; play('kork', { at: p, vol: 1, rate: 0.6 }); this.flug(p, { id: this.arten[w][0], vel: this.td(h.t, rand(-0.6, 0.6), 1.2, 3.4), g: 9.8, life: 1.2, spin: 9 }); });
    this.on('pegel', d => { d.forEach((v, t) => { this.zw[t] = v; }); }); this.on('dreh', d => { if (!net.runs(d.i)) this.rad[d.t][d.k].z = d.a; });
    this.on('ventil', d => { const r = this.rad[d.t][d.k]; r.ab = this.t; const u = r.an; if (!this._lebt(u)) return; this.guss[u] = this.t + 3.2; this._neuesLoch(u, d.x, d.y, true, 60 + (this.zahl[u]++) % 20); play('dampf', { at: this.tw(u, 0, 2.4, -0.8), vol: 0.9 }); if (this.teams[u].includes(net.mySlot())) this.ruf('Ventil offen!', 1, 0.17); });
    this.on('tot', t => { for (const i of this.teams[t]) if (net.runs(i)) { this.points[i] = Math.max(0.01, Math.round(this.t) / 100); this.raus(i); } const p = this.tw(t, 0, 1.2, 0); play('platsch', { at: p, vol: 1, rate: 0.6 }); fx.puff(p, 14, 0.4, 0.9); fx.word('Ertrunken', p.add(v3(0, 0.7, 0)), 0.26); });
  }
  _nachbar(t, s) { const n = this.teams.length; return (t + s + n) % n; }
  _lebt(t) { return this.teams[t].some(i => this.alive[i]); }
  _ort(h) { return this.tw(h.t, h.x, h.y, WAND); }
  _neuesLoch(t, x, y, gross, k, ab = this.t) { const id = t * 100 + k; this.L.set(id, { id, t, x, y, gross, ab, zu: null, n: 0, fest: false, tz: 0, auf: false }); }
  neu() {
    super.neu(); this.leer(); const q = this.rng; this.L = new Map(); this.pg = this.teams.map(() => 0.02); this.zw = this.pg.slice(); this.guss = this.teams.map(() => -1); this.zahl = this.teams.map(() => 0);
    // Derselbe Plan für alle Kammern
    const P = []; for (let k = 0, t = 0.6; k < 40 && t < 78; k++) { let x, y, e = 0; do { x = q.range(-1.05, 1.05); y = q.range(0.55, 1.8); } while (e++ < 30 && P.some(p => Math.hypot(p.x - x, p.y - y) < 0.34 - e * 0.006)); P.push({ x, y, t, g: k > 3 && q.f() < 0.24 }); t += Math.max(2.1, 3.9 - k * 0.09) * q.range(0.75, 1.25); }
    this.teams.forEach((_, t) => P.forEach((p, k) => this._neuesLoch(t, p.x, p.y, p.g, k, p.t))); for (const r of this.rad.flat()) { r.a = r.z = 0; r.ab = -99; }
  }
  _grenze(n) { const o = this.S[this.team(this.mich)].position; n.x = clamp(n.x, o.x - 1.05, o.x + 1.05); n.z = clamp(n.z, -0.78, 0.55); n.y = 0; }
  /** Loch und Pfropfen an die Wand zeichnen */
  _setz(h) { const p = v3(h.wx, h.y, WAND), s = h.gross ? 1.75 : 1, D = this.D; if (!h.fest) D.loch.setz(p.clone().setZ(WAND + 0.004), null, s); if (!h.zu) return; const wackelt = h.fest ? 0 : 0.012 * clamp((this.t - h.tz - 2) / 3) * Math.sin(W.t * 50 + h.id), z = 0.06 - 0.017 * Math.min(3, h.n) + wackelt; if (h.zu === 'kork') { p.z += z; D.kork.setz(p, euler(wackelt * 4, 0, h.id), h.gross ? 1.75 : 1); } else if (h.zu === 'schaedel') { p.z += z - 0.01; p.y -= 0.02; D.schaedel.setz(p, null, 1.35); } else { p.z += 0.03; D.schwamm.setz(p, euler(0, 0, h.id), h.gross ? 1.8 : 1.3); } }
  /** Wie viel läuft durch? Hände und Köpfe des Teams dichten ab. */
  _fluss(h) {
    if (!h.auf || h.fest) return 0; if (h.zu === 'schwamm') return this.t > h.tz + NASS - 1.5 ? 0.6 : 0.05; if (h.zu) return h.gross && h.zu === 'kork' ? 0.4 : 0.1 + 0.12 * clamp((this.t - h.tz) / HALT);
    let n = 0; for (const i of this.teams[h.t]) { if (!this.alive[i]) continue; const H = this.hk[i]; for (const s of ['L', 'R']) if (Math.hypot(H[s].x - h.wx, H[s].y - h.y) < (h.gross ? 0.17 : 0.13) && Math.abs(H[s].z - WAND) < 0.19) n++; if (Math.hypot(H.k.x - h.wx, H.k.y - h.y) < 0.2 && Math.abs(H.k.z - WAND) < 0.3) n += 2; } h.hand = n; return h.gross ? [1, 0.45, 0.07][Math.min(2, n)] : n ? 0.06 : 1;
  }
  immer(dt) {
    super.immer(dt); this.arm.forEach((a, k) => { a.rotation.z = Math.sin(W.t * 0.35 + k * 2) * 0.12; a.rotation.x = Math.cos(W.t * 0.27 + k) * 0.1; a.position.y = -3.4 + Math.sin(W.t * 0.22 + k * 1.7) * 0.7; }); if (!this.L) return;
    this.hk ??= this.points.map(() => ({ L: v3(), R: v3(), k: v3() })); for (const i of this.players) { leute.handAt(i, 'L', this.hk[i].L); leute.handAt(i, 'R', this.hk[i].R); leute.head(i, this.hk[i].k); }
    const zu = this.teams.map(() => 0); for (const k in this.D) this.D[k].beginn(); for (const h of this.L.values()) {
      if (!h.auf) { if (!this.running || this.t < h.ab) { if (this.running && this.t > h.ab - 1.1 && !h.warn) { h.warn = true; play('knarz', { at: this._ort(h), vol: 0.55, rate: 1.4 }); fx.puff(this._ort(h), 3, 0.05, 0.6); } continue; } h.auf = true; h.wx = this._ort(h).x; const p = this._ort(h); play('hacken', { at: p, vol: 0.8, rate: 0.6 }); fx.puff(p, 6, 0.1, 0.9); }
      this._setz(h); if (!this._lebt(h.t)) continue;
      const f = this._fluss(h); h.f = f; zu[h.t] += f * (h.gross ? 0.0165 : 0.0092); const y = Math.max(0.1, h.y - this.pg[h.t]), k = h.j = (h.j ?? 0) + (f - (h.j ?? 0)) * (1 - Math.exp(-14 * dt)); if (k > 0.02) { const weit = (0.35 + 1.0 * k) * Math.sqrt(y) * (0.97 + 0.03 * Math.sin(W.t * 21 + h.id)); this.D.strahl.zeig(this._ort(h).add(v3(0, 0, 0.01)), 0, weit, y, (h.gross ? 0.062 : 0.032) * (0.35 + 0.65 * k)); if (this.running && Math.random() < dt * 5 * k) fx.puff(this.tw(h.t, h.x, this.pg[h.t] + 0.03, WAND + weit * 0.98), 1, 0.07, 0.92); }
    }
    this.teams.forEach((_, t) => { const an = this.running && this.t < this.guss[t]; for (let k = 0; k < 3; k++) { const y = 2.42 - this.pg[t]; if (an) this.D.guss.zeig(this.tw(t, 0, 2.42, WAND + 0.25), (k - 1) * 0.2, 0.55 + 0.08 * Math.sin(W.t * 17 + k), y, 0.1); } if (an) { zu[t] += 0.036; if (Math.random() < dt * 14) fx.puff(this.tw(t, rand(-0.3, 0.3), this.pg[t] + 0.05, rand(-0.5, 0)), 1, 0.16, 0.95); }
      if (this.running && this._lebt(t)) this.pg[t] = clamp(this.pg[t] + (zu[t] - 0.0035) * dt, 0.02, VOLL); if (!this.chef) this.pg[t] += (this.zw[t] - this.pg[t]) * (1 - Math.exp(-3 * dt)); this.nass[t].position.y = this.pg[t] + 0.012 * Math.sin(W.t * 1.4 + t); this.hammer[t].visible = !this.teams[t].some(i => this.womit(i, 'klopfer')); for (const r of this.rad[t]) { r.a += ((r.z ?? 0) - r.a) * (1 - Math.exp(-14 * dt)); r.m.rotation.z = r.a; } }); for (const k in this.D) this.D[k].ende();
    if (!this.running) return; for (const i of this.players) if (net.runs(i) && this.alive[i]) this.set(i, Math.round((VOLL - this.pg[this.team(i)]) * 100));
    if (this.chef) { if (this.jede('pegel', 5, dt)) this.send('pegel', this.pg.map(v => +v.toFixed(3))); this.teams.forEach((_, t) => { if (this.pg[t] >= VOLL - 0.01 && this._lebt(t) && !(this.weg_ ??= new Set()).has(t)) { this.weg_.add(t); this.send('tot', t); } }); for (const h of this.L.values()) if (h.zu && !h.fest && this.t > h.tz + (h.zu === 'schwamm' ? NASS : HALT) && h.pl !== h.tz) { h.pl = h.tz; this.send('platz', { id: h.id }); } }
  }
  zeigTeam(t) { return `${Math.round((this.pg?.[t] ?? 0) * 100)} cm`; }
  beiRaus(i) { super.beiRaus(i); if (this.tr[i]) for (const s of ['L', 'R']) this._trag(i, s, null); }
  /** Nächstes offenes Loch des Teams bei p, das w braucht */
  _bei(t, p, r, f) { let b = null, bd = r; for (const h of this.L.values()) if (h.t === t && h.auf && f(h)) { const d = this._ort(h).distanceTo(p); if (d < bd) { bd = d; b = h; } } return b; }
  /** Hand am Ventilrad: dreht mit. Nach anderthalb Umdrehungen ist das Ventil der Nachbarn offen. */
  _dreh(i, t, k, p, dt) {
    const r = this.rad[t][k]; if (this.t < r.ab + 14) return false; const q = r.h.worldToLocal(p.clone()), a = Math.atan2(q.y, q.x); if (Math.hypot(q.x, q.y) > 0.32 || Math.abs(q.z) > 0.2) { r.la = undefined; return false; }
    if (r.la !== undefined && W.t - r.lt < 0.2) { let d = a - r.la; d = Math.atan2(Math.sin(d), Math.cos(d)); r.z = (r.z ?? 0) + d; r.weg = (r.weg ?? 0) + d; } r.la = a; r.lt = W.t; if (this.jede('dr' + i, 7, dt)) { this.send('dreh', { i, t, k, a: +r.z.toFixed(2) }); play('rattern', { at: p, vol: 0.25, rate: 1.4 }); } if (Math.abs(r.weg ?? 0) > TAU * 1.5) { r.weg = 0; r.la = undefined; r.ab = this.t; this.send('ventil', { t, k, x: +rand(-1, 1).toFixed(2), y: +rand(0.6, 1.7).toFixed(2) }); return 'auf'; } return true;
  }
  ich(i, dt) {
    const t = this.team(i); for (const h of rig.hands) {
      const s = h.side, w = this.tr[i][s], p = h.palm; if (!w && h.anyDown) { let b = null, bd = rig.xr ? 0.24 : 0.4; for (const k in FUND) { if (k === 'klopfer' && !this.hammer[t].visible) continue; const d = this.tw(t, ...FUND[k]).distanceTo(p); if (d < bd) { bd = d; b = k; } } if (b) { this.trage(i, s, b); h.buzz(0.5, 40); play('klick', { at: p, vol: 0.5, rate: 0.8 }); h.dreht = false; continue; } h.dreht = true; }
      if (w && !h.any) { this.trage(i, s, null); play('tock', { at: p, vol: 0.4 }); continue; }
      if (w === 'klopfer') { const { p: q, v } = this.spitze(h, KOPF), z = this._bei(t, q, 0.2, l => l.zu && l.zu !== 'schwamm' && !l.fest); if (z && v.z < -0.8 && (h.kalt ?? 0) < W.t) { h.kalt = W.t + 0.22; h.buzz(1, 70); this.send('hau', { id: z.id, k: 1 }); } }
      else if (w) { const z = this._bei(t, p.clone().addScaledVector(h.dir, 0.05), 0.19, l => !l.zu); if (z) { this.send('stopf', { id: z.id, w }); this.trage(i, s, null); h.buzz(0.9, 90); } }
      else if (h.any && h.dreht) for (const k of [0, 1]) { const e = this._dreh(i, t, k, p, dt); if (e) h.buzz(e === 'auf' ? 1 : 0.15, e === 'auf' ? 200 : 20); }
      if (!w) { const z = this._bei(t, p, 0.19, l => !l.zu); if (z && this.jede('bz' + s, 9, dt)) h.buzz(0.35, 60); }
    }
  }
  bot(i, dt, b) {
    const t = this.team(i), k = this.teams[t].indexOf(i), c = this.kopf(i, { w: 0, arg: rand(8, 16) }), par = this.partner(i), S = this.S[t].position, H = [...this.L.values()].filter(h => h.t === t && h.auf && !h.fest), hat = this.womit(i, 'klopfer'), er = par >= 0 && this.alive[par] ? this.womit(par, 'klopfer') : null; b.speed = 7 + this.skill * 5; b.yaw = 0; b.L = b.R = null; b.H = { x: 0, y: 0, z: 0 }; c.w -= dt;
    // Der zweite holt den Hammer, wenn ihn der Partner nicht will
    const schlaeger = hat || (!er && (par < 0 || this.isBot(par) ? k === 1 : H.some(h => h.zu && this.t > h.tz + 1.6))), offen = H.filter(h => !h.zu).sort((x, y) => (y.gross - x.gross) * 0.6 + (x.ab - y.ab) * 0.1), los = H.filter(h => h.zu && h.zu !== 'schwamm').sort((x, y) => x.tz - y.tz); let ort = null, L = null;
    const hand = (s, h, z = 0.05) => { const p = this._ort(h).add(v3(0, 0, z)); this.zu(b, s, p, v3(0, 0.15, -1), 'flach'); return p; };
    if (schlaeger) {
      if (!hat) { const p = this.tw(t, ...FUND.klopfer); ort = p; this.zu(b, 'R', p, v3(-0.4, 0.4, -1)); if (this.da(i, 'R', p, 0.16)) { if (c.g === undefined) c.g = this.t + 0.25; if (this.t > c.g) { c.g = undefined; if (this.hammer[t].visible) this.trage(i, 'R', 'klopfer'); } } }
      else { const z = c.z && !c.z.fest && c.z.zu && c.z.t === t ? c.z : (c.z = los[0]); if (z) { ort = this._ort(z); const f = (c.f = (c.f ?? 0) + dt * (2.0 + this.skill)) % 1, zur = f < 0.65 ? Math.sin(f / 0.65 * Math.PI / 2) : 1 - (f - 0.65) / 0.35, p = ort.clone().add(v3(0.04, -0.3, 0.09 + 0.3 * zur)); this.zu(b, 'R', p, v3(0, 1, 0.35 * zur - 0.05), 'griff', v3(0, 0, 1)); if (f < c.lf && Math.hypot(b.pos.x - ort.x + 0.15) < 0.5) { if (Math.random() < 0.55 + this.skill * 0.45) this.send('hau', { id: z.id, k: 1 }); else play('tock', { at: ort, vol: 0.4 }); } c.lf = f; } else this.zu(b, 'R', b.pos.clone().add(v3(0.3, 1.1, -0.3)), v3(0, 0.7, -0.5)); }
      const frei = offen.filter(h => !(h.hand > 0) || h === c.l); L = !frei.includes(c.l) ? (c.w < 0 ? (c.w = 0.5 - this.skill * 0.3, c.l = frei[0]) : null) : c.l; if (L && (!ort || Math.abs(this._ort(L).x - ort.x) < 1)) { hand('L', L); ort ??= this._ort(L).add(v3(0.25, 0, 0)); }
    } else {
      const trag = this.tr[i].R, z = c.z && !c.z.zu && offen.includes(c.z) ? c.z : c.w < 0 ? (c.w = 0.55 - this.skill * 0.35, c.z = offen.find(h => h !== this.kopf(par >= 0 ? par : i).l) ?? offen[0]) : null;
      if (!trag) { const w = z?.gross ? 'schaedel' : 'kork', p = this.tw(t, ...FUND[w]); ort = p; this.zu(b, 'R', p, v3(0, -0.8, -0.4)); if (this.da(i, 'R', p, 0.17)) { c.g ??= this.t + 0.3 - this.skill * 0.15; if (this.t > c.g) { c.g = undefined; this.trage(i, 'R', w); } } else c.g = undefined; if (z && Math.abs(this._ort(z).x - p.x) < 1.1) hand('L', z); }
      else if (z) { ort = this._ort(z); const p = ort.clone().add(v3(0, 0, 0.1)); this.zu(b, 'R', p, v3(0, 0, -1)); if (z.gross && trag === 'kork') { this.trage(i, 'R', null); } else if (this.da(i, 'R', p, 0.12) && this.t > (c.s ?? 0)) { c.s = this.t + 0.4; if (Math.random() < 0.65 + this.skill * 0.35) { this.send('stopf', { id: z.id, w: trag }); this.trage(i, 'R', null); c.z = null; } } }
    }
    // Nichts zu tun: ans Ventil
    if (!offen.length && !(schlaeger && los.length) && this.t > c.arg) { const q = k ? 1 : 0, r = this.rad[t][q]; if (this.t > r.ab + 14 && this._lebt(r.an) && r.an !== t) { c.a = (c.a ?? 0) + dt * (4 + this.skill * 2.5); const p = r.h.localToWorld(v3(Math.cos(c.a) * 0.17, Math.sin(c.a) * 0.17, 0.02)), s = q ? 'R' : 'L'; if (this.tr[i][s] && this.tr[i][s] !== 'klopfer') this.trage(i, s, null); const e = s === 'R' && hat ? 'L' : s; this.zu(b, e, p, v3(q ? 1 : -1, 0, -0.2)); ort = this.tw(t, q ? 0.85 : -0.85, 0, -0.5); if (this.da(i, e, p, 0.2) && this._dreh(i, t, q, p, dt) === 'auf') c.arg = this.t + rand(11, 24) - this.skill * 5; } }
    const ziel = v3(clamp((ort?.x ?? this.st[i].position.x) - (schlaeger ? 0.12 : 0.2), S.x - 0.95, S.x + 0.95), 0, ort && ort.z > 0 ? 0.0 : -0.66); if (par >= 0) { const o = this.ort(par); if (Math.abs(o.x - ziel.x) < 0.42) ziel.x = clamp(o.x + (b.pos.x < o.x ? -0.46 : 0.46), S.x - 0.95, S.x + 0.95); } this._bgeh(i, dt, b, ziel, 1.5); b.yaw = 0; const tief = Math.min(b.R?.p.y ?? 2, b.L?.p.y ?? 2); if (tief < 0.95) b.H = { y: -(0.95 - tief) * 0.75, z: -0.05, pitch: -0.3 };
  }
}
void UP; void leute;
