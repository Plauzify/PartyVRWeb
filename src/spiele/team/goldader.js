// Bergwerk: Einer klopft die Wand ab und schlägt im Takt der Pumpe, der andere fängt die Brocken mit der Lore und kippt sie in den Schacht.
import { THREE, mood, lamp } from '../spiel.js';
import { Lauf } from '../lauf.js';
import { plane } from '../../kern/kulisse.js';
import { Batch } from '../../kern/modelle.js';
import { TAU, mitTeam, Schar, euler, autsch, W, v3, clamp, rand, rig, net, leute, fx, play, make } from './_mgt2.js';

const FELS = -1.5, GLEIS = -0.95, STEH = -0.34, SCHLAG = 0.8, VOLL = 5, ENDE = 2.2, SPITZE = v3(0, -0.28, -0.485), HAKEN = [-1.72, 1.2, -0.75]; // Felswand, Gleis, so nah darf man heran, Sekunden je Pumpenschlag, Brocken je Lore, Platz des Schachts
const SX = s => -1.2 + (s % 5) * 0.6, SY = s => s < 5 ? 1.2 : 1.68;
export class Goldader extends mitTeam(Lauf) {
  static titel = 'Goldader'; static form = 'team'; static art = 'Bergwerk'; static runden = 1; static zeit = 90; static musik = 'fabrik'; static guertel = false; static einheit = 'Gold'; static paket = 'mgt2'; tempo = 2.3;
  static text = {
    ziel: 'Holt Gold aus eurer Wand. Einer schlägt Brocken heraus, der andere fängt sie mit der Lore auf und kippt sie rechts in den Schacht.',
    links: 'Mit dem Stick gehst du. Pack die Lore am Bügel, dann rollt sie mit deiner Hand mit.', rechts: 'Nimm die Spitzhacke vom Pfosten und schlag mit Schwung gegen die Felsbuckel. Zum Auskippen hebst du den Bügel der Lore hoch.',
    koerper: 'Hör zu: Klopf die Buckel ab. Der dumpfe, hohle hat Gold. Triffst du im Takt der Pumpe, zählt der Schlag doppelt.', punkte: 'Ein Goldbrocken im Schacht bringt drei Punkte, ein Stein einen. In die Lore passen fünf.',
    tipp: 'Der Brocken fällt gerade herunter. Steht die Lore nicht darunter, zerspringt er. Lässt ein anderes Team seine Lore los, darfst du sie umkippen, und die Hacke trifft auch Leute.' };
  static tasten = [['B', 'greif', 'Hacke oder Lore packen'], ['B', 'hand', 'Zuschlagen, Lore schieben'], ['L', 'stick', 'Gehen'], ['R', 'stick', 'Drehen']];
  static film = { ab: 9, k: [[2.6, 2.4, 2.0, 0.6, 1.0, -1.1, 60], [-1.5, 1.9, 0.9, 0.5, 1.15, -1.3, 58]] };

  build() {
    const g = this.root, n = this.teams.length, D = this.D = [2.4, 2.4, 2.4, 2.6, 3][n]; this.vieleck(D); this.teams.forEach((T, t) => T.forEach((_, k) => this.platz(t, k, k ? 0.55 : -0.75, 0.05)));
    mood({ sun: [0.2, 0.9, 0.35], shade: 0.42, light: 0.86, fog: [0.05, 9, 26, 1] }); g.add(plane(34, 34, 'erde', { tile: 3, tex: { tone: 0.36 } })); const d = plane(34, 34, 'erde', { tile: 4, tone: 0.45, tex: { tone: 0.3 } }); d.rotation.x = Math.PI; d.position.y = 4.7; d.userData.noShadow = true; g.add(d);
    const b = new Batch(60), put = (t, id, x, y, z, r = 0, s = 1) => { const p = this.tw(t, x, y, z), a = this.S[t].rotation.y; b.put(id, p.x, p.y, p.z, Array.isArray(r) ? [r[0], r[1] + a, r[2]] : r + a, s); };
    this.teams.forEach((_, t) => {
      put(t, 'mgt2_felswand', 0, 0, FELS - 0.06, 0, [1, 1.35, 1]); for (const s of [-1, 1]) { if (n === 2) put(t, 'mgt2_felswand', s * 5.1, 0, 0.6, -s * Math.PI / 2, [1.1, 1.35, 1]); else put(t, 'mgt2_felswand', s * 5.0, 0, FELS - 0.2, 0, [0.95, 1.35, 1.2]); }
      put(t, 'mgt2_stock', 0, 0, FELS + 0.08, 0, [1.22, 1.08, 1]); for (let k = 0; k < 4; k++) put(t, 'mgt2_gleis', -1.45 + k * 1.2, 0, GLEIS); put(t, 'mgt2_schacht', ENDE, 0, FELS - 0.02, 0, 0.95); put(t, 'fackel', -2.35, 0.25, FELS + 0.35, 0, 1.1); put(t, 'fass~', -2.6, 0, -0.5, 1); put(t, 'kiste~', 3.35, 0, -0.9, 0.5, 0.8); put(t, 'schaedelhaufen~', -3.3, 0, -0.9, t, 0.7);
      for (let k = 0; k < 5; k++) { put(t, 'fels' + (k % 3 + 1) + '~', -4 + k * 2.1 + rand(-0.3, 0.3), 5.0, 0.2 - (k % 2) * 1.1, [Math.PI, k * 1.9, 0], 0.62 + (k % 3) * 0.2); put(t, 'mgt2_stein', -1.6 + k * 0.85, 0.03, -1.3, k * 1.7, 0.8 + (k % 3) * 0.3); } });
    b.put('kessel~', 0, 0, 0, 0.4, 0.36); b.put('mgt2_stock', 0, 0, 0, Math.PI / 4, [0.62, 1.4, 1]); if (n === 2) for (const s of [1, -1]) { for (const e of [1, -1]) { b.put('fels2~', s * 4.6, 0.7, e * 3.4, s + e, 1.5); b.put('fels3~', s * 4.3, 2.8, e * 3.5, s * 2 + e, 1.45); b.put('fels1~', s * 4.7, 4.3, e * 3.3, s - e, 1.4); } b.put('kaefigmensch~', s * 3.9, 4.2, 0, s, 0.8); b.put('lore', s * 4.1, 0, 0.3, s * 1.2, 1); } g.add(b.build());
    this.waende = [{ x: 0, z: 0, r: 0.62 }]; this.rad = make('zahnrad1'); this.rad.position.set(0, 2.45, 0.24); this.rad.scale.setScalar(0.75); this.kolben = make('kolbenarm'); this.kolben.position.set(0, 1.9, 0); this.kolben.scale.setScalar(0.85); const mitte = new THREE.Group(); mitte.rotation.y = Math.PI / 4; mitte.add(this.rad, this.kolben); g.add(mitte);
    // Loren: Gestell, darauf die Mulde an ihrer hinteren Kante gelagert
    this.lore = this.teams.map((_, t) => { const h = new THREE.Group(), k = new THREE.Group(), m = make('mgt2_mulde'); h.position.set(0, 0.06, GLEIS); k.position.set(0, 0.23, -0.27); m.position.z = 0.27; k.add(m); h.add(make('mgt2_gestell'), k); this.S[t].add(h); return { h, k, m, x: 0, zx: 0, a: 0, za: 0, wer: -1 }; }); this.hacke = this.teams.map((_, t) => { const m = make('mgt2_hacke'); m.position.set(...HAKEN); m.rotation.set(-1.35, 0.2, 0.15); this.S[t].add(m); return m; });
    this.sG = new Schar(g, 'mgt2_gold', n * 9); this.sS = new Schar(g, 'mgt2_stein', n * 9); this.sA = new Schar(g, 'mgt2_ader', n * 10); this.teams.forEach((_, t) => { lamp(t, this.tw(t, -0.6, 2.5, -0.2), 4.4, 0.62); this.schild(t, 0, 3.05, FELS + 0.35, 0.26); });
    this.arten = { hacke: ['mgt2_hacke', 'griff'] }; this.hudAt = [0, 3.62, -(D + 1.15), 0, 1.05]; this.schatten = { r: 8, at: [0, 0, 0] };
    this.on('griff', d => { this.lore[d.t].wer = d.i; }); this.on('k', L => { for (const [t, x, a] of L) if (!net.runs(this.lore[t].wer)) { this.lore[t].zx = x; this.lore[t].za = a; } });
    this.on('schlag', d => { const w = this.wand[d.t], hohl = this.hohl[d.t] === d.s, p = this.tw(d.t, SX(d.s), SY(d.s), FELS + 0.17); w.hp[d.s] -= d.k; w.stoss[d.s] = 1; this.zuletzt[d.t] = d.s; fx.sparks(p, d.k > 1 ? 9 : 4, 0.02, 1, 2.4); fx.puff(p, 2, 0.06, 0.6); if (hohl) { play('trommel', { at: p, vol: 1, rate: 1.05 }); play('tock', { at: p, vol: 0.7, rate: 0.6 }); } else play('metall', { at: p, vol: 0.55, rate: 1.5 }); if (d.k > 1) play('hacken', { at: p, vol: 0.5, rate: 0.8 }); });
    this.on('bruch', d => { const w = this.wand[d.t], g_ = this.hohl[d.t] === d.s; w.weg[d.s] = this.t + 4.5; w.hp[d.s] = 8; if (g_) { this.hohl[d.t] = this.folge[d.t][++w.nr % 60]; w.hp[this.hohl[d.t]] = 4; } this.faellt.push({ t: d.t, x: SX(d.s), y: SY(d.s), g: g_ ? 1 : 0, t0: this.t, q: rand(0, 6) }); const p = this.tw(d.t, SX(d.s), SY(d.s), FELS + 0.2); play('knochen', { at: p, vol: 0.9, rate: 0.6 }); fx.puff(p, 8, 0.12, 0.55); });
    this.on('drin', d => { const L = this.lore[d.t], p = this.tw(d.t, d.x, d.ja ? 0.6 : 0.1, GLEIS); this.faellt = this.faellt.filter(f => f.t !== d.t || Math.abs(f.x - d.x) > 0.01); if (d.ja) { this.last[d.t].push(d.g); L.wackel = 1; play('metall', { at: p, vol: 0.8, rate: 0.6 }); } else { play('klirr', { at: p, vol: 0.6, rate: 0.6 }); fx.puff(p, 6, 0.1, 0.6); for (let k = 0; k < 3; k++) this.flug(p, { id: 'mgt2_stein', scale: 0.4, vel: v3(rand(-1.4, 1.4), 2, rand(-1.4, 1.4)), g: 9.8, spin: 8, life: 0.5 }); } });
    this.on('leer', d => { const l = this.last[d.t], p = this.tw(d.t, this.lore[d.t].x, 0.7, GLEIS - 0.35); l.forEach((g_, k) => this.flug(p.clone().add(v3(rand(-0.2, 0.2), 0.1 * k, 0)), { id: g_ ? 'mgt2_gold' : 'mgt2_stein', vel: this.td(d.t, rand(-0.5, 0.5), 0.8, -1.3), g: 9.8, spin: 6, life: 0.55 })); this.last[d.t] = []; if (d.gut) { play('muenze', { at: p, vol: 1 }); play('rattern', { at: p, vol: 0.6, rate: 0.7 }); } else { play('klirr', { at: p, vol: 1, rate: 0.5 }); fx.puff(p, 12, 0.2, 0.6); if (this.teams[d.t].includes(net.mySlot())) this.ruf('Lore umgekippt!', 1.1, 0.17); } });
    this.on('pick', d => { const p = v3(...d.p); autsch(p, 26); leute.f[d.j]?.zuck(1); this.lahm[d.j] = this.t + 1.6; const L = this.lore.find(l => l.wer === d.j); if (L) L.wer = -1; if (d.j === this.mich) { play('treffer', { vol: 0.8 }); this.eile(0.35); for (const h of rig.hands) { h.buzz(1, 220); h.karre = undefined; } } });
  }
  neu() {
    super.neu(); this.leer(); const q = this.rng, n = this.teams.length, F = Array.from({ length: 60 }, () => q.int(0, 9)); for (let k = 1; k < 60; k++) if (F[k] === F[k - 1]) F[k] = (F[k] + 3) % 10; this.folge = this.teams.map(() => F); this.hohl = this.teams.map(() => F[0]); this.wand = this.teams.map(() => ({ hp: Array(10).fill(8), weg: Array(10).fill(-9), stoss: Array(10).fill(0), nr: 0 })); this.wand.forEach((w, t) => { w.hp[this.hohl[t]] = 4; });
    this.last = this.teams.map(() => []); this.faellt = []; this.zuletzt = this.teams.map(() => 2); this.lahm = {}; this.lore.forEach(l => { l.x = l.zx = 0; l.a = l.za = 0; l.wer = -1; l.leer = false; }); this.bw = -1; void n;
  }
  _grenze(n) { super._grenze(n); this._imVieleck(n, STEH, 4.2); }
  /** Im Takt der Pumpe? Abstand zum nächsten Schlag in Sekunden */
  _takt(t = this.t) { const k = t / SCHLAG; return Math.abs(k - Math.round(k)) * SCHLAG; }
  _haut(i, t, s, im) { const w = this.wand[t], k = im ? 2 : 1; if (w.weg[s] > this.t) return; const tot = w.hp[s] - k <= 0; this.send('schlag', { t, s, k }); if (tot && !w.bricht) { w.bricht = this.t; this.send('bruch', { t, s }); } }
  immer(dt) {
    super.immer(dt); if (!this.wand) return; const k = this.running ? this.t / SCHLAG : W.t / SCHLAG, hub = Math.max(0, Math.cos(k * TAU)); this.kolben.position.y = 1.85 + 0.28 * (1 - hub ** 3); this.rad.rotation.z = -k * 0.55; const s = Math.round(k); if (this.running && s !== this.bw && k >= s) { this.bw = s; play('metall', { at: v3(0, 1.5, 0), vol: 0.75, rate: 0.5 }); play('dampf', { at: v3(0, 2, 0), vol: 0.12, rate: 1.6 }); if (s % 3 === 0) fx.smoke(v3(0, 2.6, 0), v3(0, 0.7, 0), 0.2, 2, 0.6, 0.35); }
    this.sG.beginn(); this.sS.beginn(); this.sA.beginn(); const Q = new THREE.Quaternion();
    this.teams.forEach((_, t) => {
      const L = this.lore[t], w = this.wand[t], yaw = this.S[t].rotation.y; w.bricht = w.bricht && this.t - w.bricht < 0.5 ? w.bricht : 0; if (!net.runs(L.wer)) { if (L.wer < 0) { L.za = 0; if (net.isHost && L.a > 0.01) L.za = 0; } L.x += (L.zx - L.x) * (1 - Math.exp(-12 * dt)); } L.a += (L.za - L.a) * (1 - Math.exp(-12 * dt)); L.wackel = (L.wackel ?? 0) * Math.exp(-6 * dt); L.h.position.x = L.x; L.h.position.y = 0.06 - 0.03 * L.wackel; L.k.rotation.x = -L.a * 1.35; if (Math.abs(L.x - (L.rx ?? 0)) > 0.28) { L.rx = L.x; play('rattern', { at: L.h.getWorldPosition(v3()), vol: 0.3, rate: 0.8 }); }
      L.m.updateWorldMatrix(true, false); L.m.getWorldQuaternion(Q); this.last[t].forEach((g, k_) => (g ? this.sG : this.sS).setz(L.m.localToWorld(v3([-0.2, 0.17, 0, -0.18, 0.2][k_], 0.14 + (k_ > 2 ? 0.17 : 0), [0.08, 0.1, -0.12, -0.05, -0.06][k_])), Q, 1.15));
      for (let s_ = 0; s_ < 10; s_++) { w.stoss[s_] *= Math.exp(-9 * dt); const r = w.weg[s_] - this.t, da = r > 0 ? clamp(1 - r / 1.2) : 1; if (da <= 0) continue; this.sA.setz(this.tw(t, SX(s_), SY(s_), FELS - 0.02 - 0.2 * (1 - da) + 0.02 * w.stoss[s_]), euler(0, yaw, (s_ * 2.7) % 2.4 - 1.2, 'YXZ'), 0.92 + (s_ % 3) * 0.08 + 0.06 * w.stoss[s_]); }
      this.hacke[t].visible = !this.teams[t].some(i => this.womit(i, 'hacke')); if (Math.random() < dt * 9) fx.flamme(this.tw(t, -2.35, 2.2, FELS + 0.35), v3(0, 0.5, 0), 0.09, 0.4);
    });
    for (const f of [...this.faellt]) { const u = this.t - f.t0, y = Math.max(0.1, f.y - 4.9 * u * u); (f.g ? this.sG : this.sS).setz(this.tw(f.t, f.x, y, FELS + 0.2 + Math.min(1, u / 0.3) * (GLEIS - FELS - 0.2)), euler(u * 5, f.q, 0), 1.15); if (this.chef && !f.aus && y < 0.62) { f.aus = true; const L = this.lore[f.t], ja = Math.abs(L.x - f.x) < 0.37 && L.a < 0.3 && this.last[f.t].length < VOLL; this.send('drin', { t: f.t, x: f.x, g: f.g, ja }); } if (u > 1.2) this.faellt.splice(this.faellt.indexOf(f), 1); }
    this.sG.ende(); this.sS.ende(); this.sA.ende(); if (this.running) this.stetig('k', 11, dt, () => this.lore.map((L, t) => [t, +L.x.toFixed(2), +L.za.toFixed(2)]).filter(([t, x, a]) => { const L = this.lore[t]; if (!(L.wer >= 0 && net.runs(L.wer)) || (L.sx === x && L.sa === a)) return false; L.sx = x; L.sa = a; return true; }));
  }
  /** Lore des Teams u durch Platz i bewegen: Ziel zx, Kippwinkel a von 0 bis 1 */
  _schieb(i, u, zx, a, dt) { const L = this.lore[u]; L.x += clamp(clamp(zx, -1.35, ENDE) - L.x, -2.6 * dt, 2.6 * dt); L.zx = L.x; L.za = clamp(a); if (L.a > 0.8 && !L.leer) { L.leer = true; if (this.last[u].length) { const gut = L.x > ENDE - 0.35, v = this.last[u].reduce((s, g) => s + (g ? 3 : 1), 0); this.send('leer', { t: u, gut }); if (gut) this.teamAdd(u, v, this.tw(u, ENDE - 0.1, 1.35, FELS + 0.4)); } } if (L.a < 0.3) L.leer = false; }
  /** Darf Platz i die Lore des Teams u packen? Eigene immer, fremde nur, wenn niemand sie hält. */
  _frei(i, u) { const w = this.lore[u].wer; return w < 0 || w === i || (this.team(i) === u && this.team(w) !== u); }
  _packt(i, u) { if (this.lore[u].wer !== i) { this.lore[u].wer = i; this.send('griff', { t: u, i }); play('klick', { at: this.lore[u].h.getWorldPosition(v3()), vol: 0.5, rate: 0.7 }); } }
  _los(i, u) { if (this.lore[u].wer === i) { this.lore[u].wer = -1; this.send('griff', { t: u, i: -1 }); this.send('k', [[u, +this.lore[u].x.toFixed(2), 0]]); } }
  /** Trifft die Spitze einen Gegner? */
  _pickt(i, a, p) { if ((this.kalt['p' + i] ?? 0) > this.t) return false; for (const j of this.gegner(i)) if (this.trifft(a, p, j, 0.03)) { this.kalt['p' + i] = this.t + 1.2; this.send('pick', { i, j, p: p.toArray().map(x => +x.toFixed(2)) }); const d = this.ort(j).sub(this.ort(i)).setY(0).normalize(); this._stoss(j, d.multiplyScalar(4)); return true; } return false; }
  ich(i, dt) {
    const t = this.team(i), lahm = (this.lahm[i] ?? 0) > this.t; if (!lahm && this._war) this.eile(1); this._war = lahm; this._schubsen(i);
    for (const h of rig.hands) {
      const s = h.side, w = this.tr[i][s], p = h.palm; if (w === 'hacke') {
        if (!h.any) { this.trage(i, s, null); play('tock', { at: p, vol: 0.4 }); continue; } const { p: q, v } = this.spitze(h, SPITZE), l = this.tl(t, q); if (v.length() > 2 && h.sp) { if (this._pickt(i, h.sp, q)) h.buzz(1, 120); } h.sp = q.clone();
        const lv = v.clone().transformDirection(this.S[t].matrixWorld.clone().invert()).multiplyScalar(v.length()); if (l.z < FELS + 0.2 && l.z > FELS - 0.5 && lv.z < -0.9 && (h.kalt ?? 0) < W.t) { let b = -1, bd = 0.32; for (let k = 0; k < 10; k++) { const e = Math.hypot(l.x - SX(k), l.y - SY(k)); if (e < bd && this.wand[t].weg[k] < this.t) { bd = e; b = k; } } h.kalt = W.t + 0.28; const im = this._takt(this.t) < 0.17; h.buzz(1, im ? 110 : 50); if (b >= 0) this._haut(i, t, b, im); else { play('metall', { at: q, vol: 0.4, rate: 1.8 }); fx.sparks(q, 4, 0.015); } } continue; }
      if (h.anyDown && !lahm) { if (this.hacke[t].visible && this.tw(t, ...HAKEN).distanceTo(p) < 0.42) { this.trage(i, s, 'hacke'); h.buzz(0.6, 50); continue; } for (let u = 0; u < this.S.length; u++) { const L = this.lore[u], q = this.tl(u, p); if (Math.abs(q.x - L.x) < 0.5 && Math.abs(q.y - 0.78) < 0.26 && Math.abs(q.z - GLEIS - 0.4) < 0.3 && this._frei(i, u)) { this._packt(i, u); h.karre = u; h.kx = q.x - L.x; h.ky = q.y; h.pose = 'griff'; h.buzz(0.5, 40); break; } } }
      if (h.karre !== undefined) { const u = h.karre, L = this.lore[u]; if (!h.any || L.wer !== i) { this._los(i, u); h.karre = undefined; h.pose = null; } else { const q = this.tl(u, p); this._schieb(i, u, q.x - h.kx, (q.y - h.ky - 0.05) / 0.42, dt); if (Math.abs(q.x - h.kx - L.x) > 0.75 || q.z - GLEIS > 1.1) { this._los(i, u); h.karre = undefined; h.pose = null; } else if (this.jede('lr' + s, 8, dt) && Math.abs(q.x - h.kx - L.x) > 0.02) h.buzz(0.15, 25); } }
    }
  }
  bot(i, dt, b) {
    const t = this.team(i), k = this.teams[t].indexOf(i), par = this.partner(i), c = this.kopf(i, { taub: new Set(), n: 0, s: -1, an: rand(0.3, 0.8) }), S = this.S[t], w = this.wand[t], L = this.lore[t], hat = this.womit(i, 'hacke'), er = par >= 0 && this.womit(par, 'hacke'); b.speed = 11; b.L = b.R = null; b.H = { x: 0, y: 0, z: 0 }; if ((this.lahm[i] ?? 0) > this.t) { b.gest = 'trauer'; return; } b.gest = 'ruhe';
    const zuMensch = par >= 0 && !this.isBot(par), hauer = hat || (!er && (zuMensch ? L.wer === par || this.t > 16 : k === 0)); let ziel;
    if (hauer) {
      if (!hat) { const p = this.tw(t, ...HAKEN); ziel = this.tw(t, -1.5, 0, -0.15); this.zu(b, 'R', p, this.td(t, -0.3, 0.2, -1)); if (this.t > c.an && this.da(i, 'R', p, 0.22) && this.hacke[t].visible) { this.trage(i, 'R', 'hacke'); c.n = 0; } }
      else {
        // Taube Stellen merkt er sich, bis eine hohle bricht
        if (c.nr !== w.nr) { c.nr = w.nr; c.taub.clear(); c.gut = -1; c.s = -1; } if (c.s < 0 || w.weg[c.s] > this.t || c.taub.has(c.s)) { let best = -1, bd = 99; for (let s = 0; s < 10; s++) if (!c.taub.has(s) && w.weg[s] < this.t) { const d = Math.abs(SX(s) - this.tl(t, b.pos).x) + rand(0, 0.9); if (d < bd) { bd = d; best = s; } } if (best < 0) c.taub.clear(); c.s = best; c.n = 0; }
        if (c.s >= 0) { const s = c.s, front = v3(SX(s), SY(s), FELS + 0.14), fast = w.hp[s] <= 2; if (!c.n) c.n = (Math.ceil((this.t + 0.5) / SCHLAG)) * SCHLAG + rand(-1, 1) * (0.3 - this.skill * 0.22); const da = Math.abs(this.tl(t, b.pos).x - SX(s) + 0.12) < 0.35, drunter = Math.abs(L.x - SX(s)) < 0.3 && L.za < 0.2 && this.last[t].length < VOLL; c.w = fast && !drunter ? (c.w ?? 0) + dt : 0; if (c.n - this.t < 0.3 && (!da || (fast && !drunter && c.w < 5))) c.n = 0; else if (c.n && this.t >= c.n) { this._haut(i, t, s, this._takt(c.n) < 0.17); const hohl = this.hohl[t] === s; if (!hohl && Math.random() < 0.75 + this.skill * 0.25) c.taub.add(s); c.n = 0; c.h = this.t; }
          const u = c.n ? c.n - this.t : 1, z = u < 0.17 ? 1 - u / 0.17 : u < 0.6 ? 0 : this.t - (c.h ?? -9) < 0.12 ? 1 : 0, hoch = 1 - z * z, p = this.tw(t, front.x + 0.02, front.y + 0.3 * hoch, front.z + 0.56 - 0.1 * hoch); this.zu(b, 'R', p, this.td(t, 0, 0.5 + 0.6 * hoch, -0.85 + 1.15 * hoch), 'griff', this.td(t, 0, 0.85 - 0.6 * hoch, 0.5 + 0.5 * hoch)); this.zu(b, 'L', p.clone().add(this.td(t, -0.03, -0.12 - 0.06 * hoch, 0.14)), this.td(t, 0.3, 0.7, -0.6)); b.H = { y: -0.05 * z, z: 0.1 * hoch - 0.05 }; ziel = this.tw(t, SX(s) - 0.2, 0, -0.08); } else ziel = this.tw(t, 0, 0, 0);
      }
    } else {
      // An der Lore: unter die Stelle, die der Partner bearbeitet, und voll in den Schacht
      const l = this.last[t], rest = this.zeit - this.t, weg = c.kipp || l.length >= VOLL - (this.skill > 0.6 && l.length === 4 && this.wand[t].hp[this.zuletzt[t]] > 4 ? 1 : 0) || (l.length && rest < 9); const griffe = s => this.tw(t, L.x + (s === 'L' ? -0.24 : 0.24), 0.8 + 0.36 * L.a, GLEIS + 0.42 - 0.12 * L.a), nah = this.da(i, 'R', griffe('R'), 0.28);
      if (L.wer !== i) { if (nah && this._frei(i, t) && !(zuMensch && L.wer === par)) this._packt(i, t); } else { let zx = L.x, a = 0; if (weg) { c.kipp = l.length > 0; zx = ENDE; if (L.x > ENDE - 0.12) a = Math.min(1, (c.a = (c.a ?? 0) + dt * 2)); else c.a = 0; } else { c.a = 0; c.kipp = false; c.zx ??= 0; c.r = (c.r ?? 0) - dt; if (c.r < 0) { c.r = 0.45 - this.skill * 0.3; c.zx = SX(this.zuletzt[t]) + rand(-1, 1) * 0.16 * (1 - this.skill); } zx = c.zx; } this._schieb(i, t, L.x + clamp(zx - L.x, -1.9 * dt, 1.9 * dt), a, dt); }
      for (const s of ['L', 'R']) this.zu(b, s, griffe(s), this.td(t, 0, -0.1, -1)); ziel = this.tw(t, L.x + 0.1, 0, -0.02); if (er && Math.abs(this.tl(t, this.ort(par)).x - L.x) < 0.5) ziel = this.tw(t, L.x + (this.tl(t, this.ort(par)).x > L.x ? -0.38 : 0.38), 0, 0.02); b.H = { y: -0.1, z: -0.06, pitch: -0.25 };
      if (zuMensch && L.wer === par) ziel = this.tw(t, 0.9, 0, 0.8);
    }
    this._bgeh(i, dt, b, ziel, 1.9); this._imVieleck(b.pos, STEH, 4.2); b.yaw = S.rotation.y;
  }
  weg() { super.weg(); for (const h of rig.hands) h.karre = undefined; }
}
