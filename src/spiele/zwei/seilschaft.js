// Zu zweit am Seil die Wand hoch: Einer klettert, der andere holt das Seil ein. Oben den Haken einschlagen, dann tauschen.
import { THREE, W, v3, clamp, rand, rig, net, leute, fx, play, make, many, mood, Spiel } from '../spiel.js';
import { sky, plane, solid } from '../../kern/kulisse.js';
import { Batch, fern } from '../../kern/modelle.js';
import { Sitzend, Stand, selbst, Strick, kleb, zeige, nach, bhand, r2, Takt } from './_mgz4.js';

const STUFE = 3.4, N = 6, GAP = 4.3, WZ = -0.62, LUFT = 1.25, TIEF = -13, A = v3(), B = v3(), VOR = v3(0, 0, -1);
export class Seilschaft extends Sitzend(Spiel) {
  static titel = 'Seilschaft'; static form = 'zwei'; static maxTeams = 4; static art = 'Klettern'; static runden = 1; static zeit = 115; static musik = 'spiel2'; static guertel = false; static paket = 'mgz4'; static einheit = 'Meter'; static nah = 14;
  static text = {
    ziel: 'Klettert zu zweit die Felswand hoch. Immer nur einer klettert, der andere sichert ihn am Seil. Wer zuerst oben ist, gewinnt.',
    links: 'Klettern: Fass einen Schädelgriff, zieh dich daran hoch und greif mit der anderen Hand den nächsten.', rechts: 'Sichern: Fass das Seil vor dir und zieh es Hand über Hand nach unten.',
    koerper: 'Steine kommen von oben. Lehn den Kopf zur Seite, sonst verlierst du den Halt.', punkte: 'Jeder Meter zählt.',
    tipp: 'Am Ende jeder Stufe schlägst du mit der freien Faust dreimal auf den Haken. Danach regnet es bei den anderen Steine, und ihr tauscht die Rollen.' };
  static tasten = [['B', 'greif', 'Griff oder Seil festhalten'], ['B', 'ziehen', 'Nach unten ziehen'], ['R', 'hand', 'Haken einschlagen']];
  static film = { ab: 8, folge: true, k: [[2.6, 3.4, 3.4, 0.2, 2.4, -0.6, 62], [-2.2, 1.2, 2.6, 0.4, 3.2, -0.6, 66]] };

  build() {
    const g = this.root, n = this.teams.length, q = this.rng; mood({ sun: [0.45, 0.7, 0.65], shade: 0.5, fog: [0.42, 20, 75, 1] }); g.add(sky({ low: 0.46, top: 0.12, seed: 17, moon: [560, 250, 110], clouds: 14 })); const o = plane(130, 90, 'gras', { tile: 7, tex: { tone: 0.42 }, y: TIEF }); o.position.z = 30; g.add(o);
    this.teams.forEach((T, t) => T.forEach((i, k) => this._st(i, v3((t - (n - 1) / 2) * GAP + (k ? 0.72 : -0.72), 0, 0), 0)));
    const b = new Batch(14), br = Math.ceil((n * GAP + 9) / 6) * 2, H = N * STUFE; for (let x = -br / 2; x < br / 2; x++) for (let y = -3; y < H / 4 + 2; y++) b.put((x * 5 + y * 3 + 60) % 9 === 0 ? 'mgz4_wand' : 'mgz4_wand2', (x + 0.5) * 3, y * 4, WZ - 0.14 - Math.max(0, Math.abs(x * 3 + 1.5) - n * GAP / 2) * 0.12, 0, [(x + y) % 2 ? -1 : 1, 1, 1]);
    for (let y = 0; y <= N; y++) for (const i of this.players) b.put('mgz4_brett', this.st[i].position.x, y * STUFE, -0.12, 0, 1); // Standbretter je Stufe
    this.G = {}; for (const i of this.players) { const L = this.G[i] = [], x0 = this.st[i].position.x; for (let y = 1.0, k = 0; y < H + 2.2; y += 0.3, k++) { const p = v3(x0 + (k % 2 ? 0.2 : -0.2) + q.range(-0.05, 0.05), y, WZ + 0.05); L.push(p); b.put(k % 10 === 2 ? 'mgz4_griff' : 'mgz4_griff2', p.x, p.y, p.z - 0.02, 0, 0.72); } }
    for (let t = 0; t <= n; t++) for (let k = 0; k < 5; k++) { const x = (t - n / 2) * GAP, y = 1.4 + k * 4.4 + (t % 2) * 1.8; if (t > 0 && t < n || k % 2) b.put(fern(['kaefigmensch', 'leichensack', 'hakenleib', 'halbschwein'][(t + k) % 4]), x + (t ? 0.2 : -1.2), y + 2.6, WZ + 0.75, q.range(-0.6, 0.6), 0.8); b.put(fern('fels' + (1 + k % 3)), x + (t < n / 2 ? -2.8 : 2.8), y, WZ - 0.6, k, q.range(0.9, 1.5)); }
    for (let k = 0; k < 26; k++) { const x = q.range(-45, 45), z = q.range(8, 55); b.put(fern('baum' + (1 + k % 3)), x, TIEF, z, k, q.range(1.4, 2.4)); } for (let k = 0; k < 9; k++) b.put(fern('haus' + (1 + k % 3)), -20 + k * 5 + q.range(-1, 1), TIEF, 22 + (k % 3) * 6, k, 1.2); b.put(fern('kapelle'), 6, TIEF, 17, 2.6, 1.1); for (let t = 0; t < n; t++) { b.put('pfahlkopf' + t % 2, (t - (n - 1) / 2) * GAP - 1.3, H, WZ - 0.4, 0, 1); b.put('wegweiser', (t - (n - 1) / 2) * GAP + 1.4, H + 0.2, WZ - 0.4, 0, 0.8); } g.add(b.build());
    this.hk = many('mgz4_haken', n * N); g.add(this.hk.group); this.stein = many(solid(new THREE.DodecahedronGeometry(0.17, 0), 0.4), 24); g.add(this.stein.group); for (let k = 0; k < 24; k++) this.stein.hide(k); this.seil = new Strick(g, n * 14, 0.8); this.knoten = many(solid(new THREE.SphereGeometry(0.03, 7, 5), 0.6), n * 7); g.add(this.knoten.group);
    this.kr = [0, 1, 2].map(() => { const m = new THREE.Group(), r = make('kraeheRumpf'), f = [make('kraeheFluegel'), make('kraeheFluegel')]; f[0].scale.x = -1; m.add(r, ...f); m.scale.setScalar(1.6); g.add(m); m.f = f; return m; });
    this.P = {}; for (const i of this.players) this.P[i] = new Stand(this, 'kl' + i, i, { h: 0, z: 0, f: 0 }, { takt: 12 }); this.schatten = false; this.hudAt = [0, 2, -1, 0, 0.62]; this.takt = new Takt();
    this.on('hau', d => { const s = this.T[d.t]; if (d.n !== s.n) return; s.hau = d.h; const p = this._haken(d.t, s.n); play('hacken', { at: p, vol: 0.9, rate: 1 + d.h * 0.12 }); play('metall', { at: p, vol: 0.5, rate: 1.3 }); fx.sparks(p, 8, 0.03, 1, 2.5); });
    this.on('stufe', d => { const s = this.T[d.t]; if (d.n !== s.n) return; s.n++; s.k = 1 - s.k; s.hau = 0; s.seit = this.t; const p = this._haken(d.t, s.n - 1); play('glocke', { at: p, vol: 0.7, rate: 1.2 }); fx.word(`Stufe ${s.n}`, p.clone().add(v3(0, 0.45, 0.2)), 0.16); if (s.n >= N) { if (this.chef) this.sieg(d.t); return; } this.T.forEach((_, u) => { if (u !== d.t) this._lawine(u, d.s + u); }); });
    this.on('stein', d => { const p = leute.head(d.i); play('bonk', { at: p, vol: 0.9 }); play('ohh', { at: p, vol: 0.6 }); fx.blood(p, 22, 0.05); fx.splitter(p, v3(0, 0.4, 1), 8, 0.05, 0.5, TIEF); leute.f[d.i]?.zuck(1.2); if (d.i === this.mich) { for (const h of rig.hands) h.buzz(1, 300); this.ruf('Getroffen', 0.9, 0.18); } });
    this.on('gefangen', d => { const p = leute.head(d.i); play('knarz', { at: p, vol: 0.9, rate: 1.4 }); const j = this.partner(d.i); if (j === this.mich) { for (const h of rig.hands) h.buzz(0.9, 220); this.ruf('Gehalten', 0.8, 0.17); } }); this.on('sturz', d => { play('schrei', { at: leute.head(d.i), vol: 0.7 }); });
  }
  _haken(t, n) { return v3((t - (this.teams.length - 1) / 2) * GAP + (this._k(t, n) ? 0.35 : -0.35), (n + 1) * STUFE + 1.42, WZ + 0.3); }
  _k(t, n) { return n % 2; }
  _kletterer(t) { return this.teams[t][this.T[t].k]; }
  /** Drei bis vier Steine auf die Spalte des Kletterers, überall gleich aus demselben Startwert */
  _lawine(t, s) { const x = this.st[this._kletterer(t)].position.x, y = this.T[t].n * STUFE + 10; for (let k = 0; k < 3; k++) { s = (s * 16807 + 11) % 2147483647; const e = [-0.2, 0.05, 0.2][s % 3]; this.L.push({ t, x: x + e, y, seit: this.t + 0.9 + k * 0.75, dreh: s % 7, tot: false }); } play('donner', { at: v3(x, y, 0), vol: 0.5, rate: 1.4 }); }
  neu() { this.T = this.teams.map(() => ({ n: 0, k: 0, hau: 0, seit: 0 })); this.L = []; this.c = {}; this.vf = {}; this.taub = {}; for (const i of this.players) this.P[i].setze({ h: 0, z: 0, f: 0 }); this.natur = 9 + this.rng.range(0, 3); this.saat = this.rng.int(5, 99999); }
  sitzOrt(i, o) { super.sitzOrt(i, o); }
  /** Grenze nach oben: so weit das Seil eingeholt ist, höchstens bis zum Haken */
  _grenze(i) { const t = this.team(i); return Math.min((this.T[t].n + 1) * STUFE, this.P[this.partner(i)].s.z + LUFT); }
  /** Rechnet die Höhe eines Platzes. dy: gewünschte Bewegung aus den Händen, halt: Hängt er an der Wand? */
  _hoch(i, dt, dy, halt) {
    const t = this.team(i), s = this.T[t], p = this.P[i].s, boden = s.n * STUFE, j = this.partner(i), klettert = this._kletterer(t) === i;
    if (!klettert) { if (p.h < boden) p.h = Math.min(boden, p.h + dt * 2.6); this.vf[i] = 0; return; } // wird am neuen Haken hochgezogen
    if (halt) { if (this.vf[i]) this.vf[i] = 0; const g = this._grenze(i); if (dy > 0 && p.h + dy > g) { if (this.P[j].s.z + LUFT < boden + STUFE && this.takt.dran('straff' + i, 1.4)) { fx.word('Seil einholen', leute.head(i).add(v3(0, 0.45, -0.3)), 0.1); if (selbst(i)) for (const h of rig.hands) h.buzz(0.3, 60); } dy = Math.max(0, g - p.h); } p.h = Math.max(boden, p.h + dy); }
    else if (p.h > boden) { const v = this.vf[i] = (this.vf[i] ?? 0) + 7 * dt; if (v < 0.2) this.send('sturz', { i }); p.h -= v * dt; const fang = this.P[j].s.f > 0.5 ? Math.max(boden, Math.min(this.P[j].s.z, (this.c.top?.[i] ?? 99) - 0.5)) : boden; if (p.h <= fang) { p.h = fang; if (v > 1.2 && this.takt.dran('fang' + i, 0.8)) this.send('gefangen', { i }); this.vf[i] = Math.min(this.vf[i], 0.3); if (fang > boden) this.haengt = { ...this.haengt, [i]: true }; } }
    if (halt || p.h <= boden) (this.c.top ??= {})[i] = p.h; if (this.running) this.set(i, Math.round(p.h * 10) / 10);
    for (const L of this.L) if (L.t === t && !L.tot) { const y = this._stein(L); if (y !== null && Math.abs(y - leute.head(i, A).y) < 0.3 && Math.hypot(A.x - L.x, 0) < 0.25) { L.tot = true; this.taub[i] = this.t + 0.7; this.send('stein', { i }); } }
  }
  _stein(L) { const T = this.t - L.seit; return T < 0 || T > 5 ? null : L.y - 5.5 * T; }
  /** Schlag auf den Haken */
  _hau(i, p, v) { const t = this.team(i), s = this.T[t]; if (this._kletterer(t) !== i || this.P[i].s.h < (s.n + 1) * STUFE - 0.35 || v < 0.9 || p.distanceTo(this._haken(t, s.n)) > 0.24 || !this.takt.dran('hau' + i, 0.28)) return false; const h = (s.eigen = s.eigenN === s.n ? s.eigen + 1 : 1); s.eigenN = s.n; this.send('hau', { t, n: s.n, h }); if (h >= 3) { this.P[i].s.h = (s.n + 1) * STUFE; this.send('stufe', { t, n: s.n, s: Math.floor(rand(1, 1e6)) }); } return true; }
  wert(t) { return this.teams[t].reduce((a, i) => a + this.points[i], 0) / 2; }
  zeigTeam(t) { return Math.round(this.wert(t)) + ' m'; }
  immer(dt) {
    if (!this.T) return; for (const i of this.players) { this.P[i].tick(dt); if (this.sitz[i]) this.sitz[i].position.y = this.P[i].s.h; } const n = this.teams.length;
    if (this.running && this.t > this.natur) { this.natur += 11; this.saat = (this.saat * 48271) % 2147483647; this.teams.forEach((_, t) => this._lawine(t, this.saat)); }
    this.L = this.L.filter(L => this.t - L.seit < 5); for (let k = 0; k < 24; k++) { const L = this.L[k], y = L && !L.tot ? this._stein(L) : null; if (y === null || y === undefined) this.stein.hide(k); else this.stein.set(k, v3(L.x, y, -0.12), L.dreh + this.t * 3, 1); }
    this.teams.forEach((T, t) => {
      const s = this.T[t]; for (let k = 0; k < N; k++) { const p = this._haken(t, k); p.z -= k < s.n ? 0.2 : k === s.n ? s.hau * 0.06 : 0; this.hk.set(t * N + k, p, 0, 1); }
      // Seil: Kletterer, Rolle am nächsten Haken, Hände des Sichernden, Rest nach unten
      const a = this._kletterer(t), b = this.partner(a), o = this._haken(t, Math.min(N - 1, s.n)).add(v3(0, -0.24, 0)), k = leute.head(a).add(v3(0, -0.62, 0)), x = this.st[b].position.x, y = this.P[b].s.h, u = v3(x, y + 1.55, -0.42), e = t * 14; this.seil.teil(e, k, o, 0.014); this.seil.teil(e + 1, o, u, 0.014); this.seil.teil(e + 2, u, v3(x, y + 0.6, -0.42), 0.014); this.seil.bogen(e + 3, 6, v3(x, y + 0.6, -0.42), v3(x + 0.35, y - 1.6, -0.2), 2.6, 0.014); for (let q = e + 9; q < e + 14; q++) this.seil.weg(q);
      for (let q = 0; q < 7; q++) { const f = ((q * 0.3 - this.P[b].s.z) % 2.1 + 2.1) % 2.1; this.knoten.set(t * 7 + q, v3(x, y + 0.5 + f, -0.42), 0, f < 1.05 ? 1 : 0.001); }
    });
    this.kr.forEach((m, k) => { const w = W.t * (0.25 + k * 0.05) + k * 2, f = Math.sin(W.t * 9 + k); m.position.set(Math.sin(w) * (7 + k * 2), 8 + k * 5 + Math.sin(w * 2), 7 + Math.cos(w) * 4); m.rotation.y = w + Math.PI / 2 + Math.PI; m.f[0].rotation.z = -f * 0.6; m.f[1].rotation.z = f * 0.6; });
    if (this.hud) { const me = this.mich, t = me >= 0 ? this.team(me) : 0, h = me >= 0 ? this.P[me].s.h : 2; this.hud.position.set((t - (n - 1) / 2) * GAP + (t === n - 1 ? -1 : 1) * GAP / 2, h + 1.75, 0.1); this.hud.scale.setScalar(0.55); this.hud.rotation.y = (t === n - 1 ? 1 : -1) * 0.5; }
  }
  ich(i, dt) {
    const t = this.team(i), kl = this._kletterer(t) === i, P = this.P[i].s, taub = (this.taub[i] ?? 0) > this.t; let dy = 0, n = 0, f = 0;
    for (const h of rig.hands) {
      if (h.art !== undefined && h.art !== kl) h.an = null; h.art = kl; if (!h.any || taub) { if (h.an) h.pose = null; h.an = null; } const p = h.palm;
      if (kl) { if (h.anyDown && !taub) { let bd = 0.2; for (const q of this.G[i]) { const d = q.distanceTo(A.copy(p).setZ(q.z + (p.z - q.z) * 0.5)); if (d < bd) { bd = d; h.an = q; } } if (h.an) { h.buzz(0.5, 40); play('knochen', { at: p, vol: 0.4, rate: rand(0.9, 1.2) }); } } if (h.an) { n++; dy += h.an.y - p.y; h.pose = 'griff'; kleb(h, h.an.clone().add(v3(0, 0.03, 0.07)), zeige(v3(0, 0.5, -1))); } else if (this._hau(i, p, h.vel.length())) h.buzz(1, 90); }
      else { const x = this.st[i].position.x; if (h.any && !h.an && Math.hypot(p.x - x, p.z + 0.42) < 0.24) { h.an = { y: p.y - P.h }; h.buzz(0.4, 40); } if (h.an) { f = 1; const y = p.y - P.h, d = h.an.y - y; h.an.y = y; if (d > 0) { const z = this.P[this.partner(i)].s.h, a = Math.min(d * 1.5, Math.max(0, z - P.z)); P.z += a; if (a > 0.002 && Math.random() < dt * 20) h.buzz(0.15, 20); } h.pose = 'griff'; kleb(h, v3(x, p.y, -0.42), zeige(v3(0, 0.1, -1))); } }
    }
    if (!kl) { P.f = f; if (this.T[t].alt !== this.T[t].n) { this.T[t].alt = this.T[t].n; P.z = this.T[t].n * STUFE; } } else P.f = 0; this._hoch(i, dt, n ? dy / n : 0, n > 0); rig.drive = 0;
  }
  bot(i, dt, b) {
    const t = this.team(i), s = this.T[t], kl = this._kletterer(t) === i, P = this.P[i].s, c = this.c[i] ??= { p: 0, n: -1, lehn: 0, w: 0 }; b.speed = 17; b.yaw = 0; if (c.n !== s.n) { c.n = s.n; c.w = rand(0.3, 0.8) + (1 - this.skill) * 0.5; if (!kl) P.z = s.n * STUFE; c.sch = 0; } c.w -= dt;
    if (!kl) { P.f = c.w < 0 && !(Math.sin(this.t * 0.9 + i * 2) > 0.8 + this.skill * 0.19) ? 1 : 0; const z = this.P[this.partner(i)].s.h, fehlt = z - P.z; if (P.f && fehlt > 0.03) { const d = Math.min(fehlt, dt * (0.62 + this.skill * 0.5)); P.z += d; c.p += d; } const u = (c.p / 0.5) % 1, y = k => 1.5 - ((u + k) % 1) * 0.62; b.L = bhand(v3(-0.03, y(0), -0.42), v3(0.2, 0.3, -1), P.f ? 'griff' : 'offen'); b.R = bhand(v3(0.03, y(0.5), -0.42), v3(-0.2, 0.3, -1), P.f ? 'griff' : 'offen'); b.H = { x: 0, y: -0.03, z: 0, pitch: 0.35, yaw: (this.st[i].position.x < this.st[this.partner(i)].position.x ? -1 : 1) * 0.35 }; this._hoch(i, dt, 0, true); return; }
    const boden = s.n * STUFE, oben = P.h > boden + STUFE - 0.3, taub = (this.taub[i] ?? 0) > this.t, halt = !taub && !(this.vf[i] > 0.4 && P.h > boden + 0.02 && this.P[this.partner(i)].s.f < 0.5); let dy = 0; if (halt && c.w < 0 && !oben) dy = dt * (0.5 + this.skill * 0.42) * (0.75 + 0.35 * Math.sin(P.h * 10)); this._hoch(i, dt, dy, halt);
    const L = this.L.find(L => L.t === t && !L.tot && (y => y !== null && y - P.h > 1.2 && y - P.h < 5)(this._stein(L))); if (L && L.bot === undefined) L.bot = Math.random() < 0.25 + this.skill * 0.62; c.lehn = nach(c.lehn, L?.bot ? (L.x > this.st[i].position.x ? -0.34 : 0.34) : 0, 7, dt);
    const G = this.G[i], um = Math.floor((P.h + 1.45) / 0.3), g = k => { const q = G.find(q => q.y > P.h + 1.15 + k * 0.3 && Math.sign(q.x - this.st[i].position.x) === (k ? 1 : -1)) ?? G[0]; return this.lok(i, q).add(v3(0, 0.03, 0.06)); }; void um; const po = taub ? 'offen' : 'griff'; b.L = bhand(g(0), v3(0, 0.5, -1), po); b.R = bhand(g(1), v3(0, 0.5, -1), po); b.H = { x: c.lehn, y: 0, z: -0.05, pitch: 0.3, roll: -c.lehn * 0.6 };
    if (oben) { c.sch += dt * (1.6 + this.skill); const H = this._haken(t, s.n), u = c.sch % 1, z = this.lok(i, H), e = this.st[i].position.x < H.x ? 'R' : 'L'; b[e] = bhand(z.add(v3(0, u < 0.6 ? 0.2 : 0.02, u < 0.6 ? 0.42 * u / 0.6 : 0.42 * (1 - u) / 0.4)), v3(0, -0.1, -1), 'faust'); if (u > 0.9 && !c.hieb) { c.hieb = true; this._hau(i, H, 3); } if (u < 0.5) c.hieb = false; }
  }
  ende() { for (const h of rig.hands) { h.an = null; h.pose = null; } }
}
void net; void B; void VOR; void r2;
