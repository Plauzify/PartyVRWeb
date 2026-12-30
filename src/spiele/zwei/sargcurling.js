// Eisstock mit Särgen: Einer schiebt an, der andere steht vorn auf dem Deckel und wischt das Eis. Beide Teams schieben von gegenüber ins selbe Haus.
import { THREE, W, v3, clamp, rand, rig, net, leute, fx, play, make, mood, lamp, Spiel } from '../spiel.js';
import { sky, plane, cyl, box, fest } from '../../kern/kulisse.js';
import { Batch, fern } from '../../kern/modelle.js';
import { Sitzend, Funk, Stand, selbst, spitze, kleb, zeige, nach, bhand, r2, pt, Takt } from './_mgz4.js';

const N = 5, Z0 = 12.4, HB = 2.9, RING = [0.6, 1.3, 2.1], EIS = 0.52, BLANK = 0.3, A = v3(), B = v3();
export class Sargcurling extends Sitzend(Spiel) {
  static titel = 'Sargcurling'; static form = 'zwei'; static art = 'Geschick'; static runden = 1; static zeit = 115; static musik = 'spuk'; static guertel = false; static paket = 'mgz4'; static einheit = 'Punkte'; static nah = 20;
  static text = {
    ziel: 'Schiebt eure fünf Särge in die Mitte der Zielscheibe. Die anderen schieben von gegenüber, und wegstoßen ist erlaubt.',
    links: 'Beim Schieben: Fass den Knochenbügel mit beiden Händen und stoß den Sarg kräftig nach vorn.', rechts: 'Auf dem Sarg: Halte den Besen vor dir schräg aufs Eis und wisch schnell hin und her.',
    koerper: 'Nach jedem Sarg tauscht ihr. Einer schiebt, der andere fährt vorn auf dem Deckel mit.', punkte: 'Blutkern drei, mittlerer Ring zwei, äußerer Ring einen Punkt. Es zählt, was am Ende dort steht.',
    tipp: 'Wischen macht das Eis glatt, der Sarg rutscht weiter. Wischst du links vor dem Sarg, zieht er nach links.' };
  static tasten = [['B', 'greif', 'Bügel festhalten'], ['B', 'schieben', 'Sarg anstoßen'], ['R', 'hand', 'Mit dem Besen wischen']];
  static film = { ab: 7, folge: true, k: [[3.2, 2.6, -3, -0.5, 0.7, -9, 60], [-2.6, 2.2, -7, 0, 0.4, -12.5, 62]] };

  build() {
    const g = this.root, q = this.rng; this.gegenueber(Z0 + 1.65, 0); mood({ sun: [0.35, 0.8, 0.45], shade: 0.55, fog: [0.34, 24, 80, 1] }); g.add(sky({ low: 0.36, top: 0.07, seed: 91, moon: [1420, 230, 96], clouds: 9 }));
    g.add(plane(90, 90, 'erde', { tile: 6, tex: { tone: 0.72 }, y: -0.06 })); g.add(plane(HB * 2 + 0.3, 33, 'eis', { tile: 5, tex: { tone: 0.8 }, y: 0 })); const f = new THREE.Group();
    [[RING[2], 0.34, 0.004], [RING[1], 0.9, 0.007]].forEach(([r, t, y]) => { const m = cyl(r, 0.004, t, { seg: 48, line: 0 }); m.position.y = y; f.add(m); }); const k = cyl(RING[0], 0.004, 1, { seg: 40, line: 0, blood: true }); k.position.y = 0.011; f.add(k);
    for (const s of [-1, 1]) { const b = box(0.18, 0.34, 33, 0.2); b.position.set(s * (HB + 0.15), 0.15, 0); f.add(b); for (const z of [5.6, 9.8]) { const l = box(HB * 2, 0.003, 0.06, 0.25, { line: 0 }); l.position.set(0, 0.004, s * z); f.add(l); } } g.add(f); fest(f);
    const b = new Batch(30); for (const s of [-1, 1]) for (let z = -13, k = 0; z <= 13; z += 2.1, k++) { b.put(fern('zuschauer' + (k * 3 + (s > 0 ? 1 : 0)) % 4), s * (HB + 1.5 + q.range(0, 0.4)), 0, z + q.range(-0.4, 0.4), -s * Math.PI / 2 + q.range(-0.3, 0.3), 1); if (k % 2) b.put(fern('zuschauer' + (k + 2) % 4), s * (HB + 2.7), 0.25, z + 0.8, -s * Math.PI / 2, 1.05); }
    for (const s of [-1, 1]) for (const z of [-8, 0, 8]) b.put('mgz4_mast', s * (HB + 0.75), 0, z + 1, -s * Math.PI / 2, 1); for (let k = 0; k < 26; k++) { const a = k / 26 * 6.283, r = 21 + q.range(0, 9); b.put(fern('baum' + (1 + k % 3)), Math.sin(a) * r, 0, Math.cos(a) * r, k, q.range(1.1, 1.9)); }
    b.put(fern('kapelle'), -16, 0, -13, 0.7, 1); b.put(fern('haus3'), 16, 0, -9, -1.1, 1.3); b.put(fern('haus1'), 15, 0, 13, -2.2, 1.3); for (const [x, z] of [[-4.9, 11], [5.3, -11.6], [5, 6], [-5.2, -5]]) b.put('graphand', x, 0, z, x, 1.2); b.put('leichenhaufen', 6.6, 0, 2, 1, 1); b.put('sarg_offen', -4.6, 0, 14.4, 0.4, 1); b.put('sarg_offen', 4.6, 0, -14.4, 0.3, 1); for (const s of [-1, 1]) { b.put('laterne', 1.9, 0, s * 15.6, 0, 1); b.put('schaedelhaufen', -2.1, 0, s * 15.6, 0, 1); } g.add(b.build());
    this.S = []; this.teams.forEach((_, t) => { for (let n = 0; n < N; n++) { const m = make('mgz4_sarg'); m.traverse(x => { x.userData.noShadow = true; }); m.rotation.order = 'YXZ'; g.add(m); this.S.push({ t, n, m, x: 0, z: 0, a: 0, vx: 0, vz: 0, w: 0, an: false }); } });
    this.fk = new Funk(this, 'sg', this.S.length * 4, { sprung: 3 }); this.wi = this.players.map(i => new Stand(this, 'wi' + i, i, { p: 0, s: 0 })); this.hudAt = [0, 3.7, -17.5, 0, 2.3]; this.schatten = { r: 17, at: [0, 0, 0] }; this.takt = new Takt();
    this.on('schub', d => { const s = this.T[d.t]; if (s.ph !== 'schub') return; s.ph = 'gleit'; s.seit = this.t; const c = this._sarg(d.t), r = d.t ? -1 : 1; c.vz = -r * d.v; c.vx = r * d.x; play('huepf', { at: c.m.position, vol: 0.5, rate: 0.6 }); });
    this.on('weiter', d => { const s = this.T[d.t]; if (d.n !== s.n) return; s.n++; s.ph = s.n < N ? 'schub' : 'aus'; s.seit = this.t; s.zug = 0; if (s.n < N) this._stell(d.t); });
    this.on('krach', d => { const p = v3(...d.p).setY(0.45); play('kawumm', { at: p, vol: clamp(d.v * 0.18, 0.15, 0.7), rate: 1.5 }); play('knochen', { at: p, vol: 0.8 }); fx.blood(p, 10 + d.v * 9 | 0, 0.05, 0.02); fx.sparks(p, 6, 0.03, 1, 2.5); if (d.v > 1.6) fx.fetzen(p, 3, 0.02, 0.7); for (const i of this.players) if (this._faehrt(i) && this.sitz[i].position.distanceTo(p) < 2.6) { leute.f[i]?.zuck(1.2); if (i === this.mich) for (const h of rig.hands) h.buzz(1, 220); } });
    this.on('versenkt', d => { const p = v3(d.x, 0.1, d.z); play('platsch', { at: p, vol: 0.9, rate: 0.7 }); fx.puff(p, 12, 0.3, 0.9); fx.blood(p, 20, 0.07, 0.02); }); this.on('schluss', () => { this.zuende = true; });
  }
  _sarg(t) { return this.S[t * N + Math.min(N - 1, this.T[t].n)]; }
  /** Wer schiebt gerade (0 oder 1 im Team)? */
  _schieber(t) { return this.teams[t][this.T[t].n % 2]; }
  _faehrt(i) { const s = this.T?.[this.team(i)]; return !!s && s.n < N && this._schieber(this.team(i)) !== i; }
  /** Neuen Sarg an den Start */
  _stell(t) { const c = this._sarg(t), r = t ? -1 : 1; Object.assign(c, { an: true, x: 0, z: r * Z0, a: t ? Math.PI : 0, vx: 0, vz: 0, w: 0 }); const k = this.S.indexOf(c) * 4; [c.x, c.z, c.a, 1].forEach((x, j) => { this.fk.s[k + j] = this.fk.z[k + j] = x; }); }
  werkzeug() { for (const i of this.players) this.hand(i, this.main(i), 'mgz4_besen'); }
  neu() { this.zuende = false; this.T = this.teams.map(() => ({ n: 0, ph: 'schub', seit: 0, zug: 0 })); this.c = {}; for (const c of this.S) c.an = false; this.fk.setze(this.S.flatMap(() => [0, 0, 0, 0])); this.teams.forEach((_, t) => this._stell(t)); this.wert_ = [0, 0]; this.griff = {}; }
  fertig() { return this.zuende; }
  /** Nur Gastgeber: Särge gleiten, drehen, stoßen */
  _rechne(dt) {
    for (const c of this.S) {
      if (!c.an) continue; const v = Math.hypot(c.vx, c.vz), s = this.T[c.t], dran = c === this._sarg(c.t) && s.ph === 'gleit'; let br = EIS; if (dran) { const i = this.teams[c.t].find(j => j !== this._schieber(c.t)), w = this.wi[this.players.indexOf(i)].s; br = EIS + (BLANK - EIS) * w.p; if (v > 0.25) c.vx += (c.t ? -1 : 1) * w.s * w.p * 0.34 * dt; }
      if (v > 0.001) { const k = Math.max(0, v - br * dt) / v; c.vx *= k; c.vz *= k; } c.w *= Math.exp(-0.8 * dt); if (v < 0.05) c.w *= Math.exp(-5 * dt); c.x += c.vx * dt; c.z += c.vz * dt; c.a += c.w * dt; if (Math.abs(c.x) > HB - 0.45) { c.x = Math.sign(c.x) * (HB - 0.45); if (Math.abs(c.vx) > 0.4) this._krach(c.x, c.z, Math.abs(c.vx)); c.vx *= -0.5; }
      const drueben = (c.t ? c.z : -c.z), ruht = Math.hypot(c.vx, c.vz) < 0.04; if (drueben > 7.5 || (!dran && Math.abs(c.z) > 8 && s.ph !== 'schub') || (ruht && dran && -drueben > 6.5 && this.t - s.seit > 1)) { c.an = false; this.send('versenkt', { x: r2(c.x), z: r2(c.z) }); if (dran) this._weiter(c.t); continue; }
      if (dran && ruht && this.t - s.seit > 1) this._weiter(c.t);
    }
    for (let i = 0; i < this.S.length; i++) for (let j = i + 1; j < this.S.length; j++) { const a = this.S[i], b = this.S[j]; if (!a.an || !b.an || Math.hypot(a.x - b.x, a.z - b.z) > 2.3) continue; let T = 0, X = 0, Zz = 0, nx = 0, nz = 0; for (const p of [-0.62, 0, 0.62]) for (const q of [-0.62, 0, 0.62]) { const ax = a.x + Math.sin(a.a) * p, az = a.z + Math.cos(a.a) * p, bx = b.x + Math.sin(b.a) * q, bz = b.z + Math.cos(b.a) * q, dx = bx - ax, dz = bz - az, d = Math.hypot(dx, dz) || 0.01; if (0.76 - d > T) { T = 0.76 - d; nx = dx / d; nz = dz / d; X = (ax + bx) / 2; Zz = (az + bz) / 2; } }
      if (T <= 0) continue; a.x -= nx * T / 2; a.z -= nz * T / 2; b.x += nx * T / 2; b.z += nz * T / 2; const v = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz; if (v <= 0) continue; const J = v * 0.88; a.vx -= nx * J; a.vz -= nz * J; b.vx += nx * J; b.vz += nz * J; const dreh = (o, s) => { o.w += clamp(((Zz - o.z) * nx - (X - o.x) * nz) * s * J * 0.9, -2, 2); }; dreh(a, -1); dreh(b, 1); if (v > 0.3) this._krach(X, Zz, v); }
    this.S.forEach((c, k) => { const s = this.fk.s; s[k * 4] = c.x; s[k * 4 + 1] = c.z; s[k * 4 + 2] = c.a; s[k * 4 + 3] = c.an ? 1 : 0; });
    if (this.takt.dran('wert', 0.4)) { this.teams.forEach((_, t) => { const p = this.S.reduce((a, c) => a + (c.t === t && c.an && Math.hypot(c.vx, c.vz) < 0.3 ? this._punkte(c) : 0), 0); if (p !== this.wert_[t]) { this.teamAdd(t, p - this.wert_[t]); this.wert_[t] = p; } }); if (!this.zuende && this.T.every(s => s.ph === 'aus') && this.S.every(c => !c.an || Math.hypot(c.vx, c.vz) < 0.05)) this.send('schluss'); }
  }
  _punkte(c) { const d = Math.hypot(c.x, c.z); return d < RING[0] ? 3 : d < RING[1] ? 2 : d < RING[2] ? 1 : 0; }
  _krach(x, z, v) { if (this.takt.dran('krach', 0.12)) this.send('krach', { p: [r2(x), 0.4, r2(z)], v: r2(v) }); }
  _weiter(t) { const s = this.T[t]; if (this.takt.dran('w' + t + s.n, 9)) this.spaeter(0.9, () => this.send('weiter', { t, n: s.n })); }
  immer(dt) {
    if (!this.T) return; if (this.chef && this.running) this._rechne(dt); this.fk.tick(dt); for (const w of this.wi) w.tick(dt); const s = this.fk.s;
    this.S.forEach((c, k) => { if (!this.chef) { c.x = s[k * 4]; c.z = s[k * 4 + 1]; c.a = s[k * 4 + 2]; if (this.running) c.an = s[k * 4 + 3] > 0.5; } const zug = c === this._sarg(c.t) && this.T[c.t].ph === 'schub' ? this.T[c.t].zug : 0; c.m.visible = c.an; c.m.position.set(c.x, 0, c.z + (c.t ? 1 : -1) * zug); c.m.rotation.y = c.a; });
    for (const i of this.players) { const t = this.team(i), o = this.sitz[i], r = t ? -1 : 1; if (!o) continue; if (this._faehrt(i)) { const c = this._sarg(t).m; o.position.set(0, 0.52, -0.38).applyAxisAngle(A.set(0, 1, 0), c.rotation.y).add(c.position); o.rotation.y = c.rotation.y; } else { o.position.set(this.T[t].n < N ? 0 : (i % 2 ? 0.7 : -0.7), 0, r * (Z0 + 1.62)); o.rotation.y = t ? Math.PI : 0; } const it = selbst(i) ? this.H.item : leute.f[i].hand[this.main(i)].item; if (it) it.visible = this._faehrt(i); }
  }
  /** Besenspitze gegen das Eis: Tempo macht glatt, die Seite lenkt */
  _wischt(i, dt) {
    const w = this.wi[this.players.indexOf(i)], c = this.c[i] ??= { a: null, v: 0 }, p = spitze(i, this.main(i), 1.62, B), o = this.sitz[i].worldToLocal(p.clone()); if (!this._faehrt(i)) { w.s.p = 0; c.a = null; return; } const auf = p.y < 0.28; if (c.a && dt > 0) c.v = nach(c.v, auf ? Math.min(6, Math.hypot(o.x - c.a.x, o.z - c.a.z) / dt) : 0, 7, dt); c.a = o; w.s.p = clamp((c.v - 0.35) / 1.7); w.s.s = nach(w.s.s, clamp(o.x / 0.42, -1, 1), 5, dt);
    if (auf && c.v > 0.8 && Math.random() < dt * 22) fx.puff(p.clone().setY(0.05), 1, 0.07, 1); if (w.s.p > 0.35 && this.takt.dran('w' + i, 0.24)) play('schritt' + (Math.random() * 5 | 0), { at: p, vol: 0.4, rate: 1.9 }); if (selbst(i) && auf && c.v > 0.7 && Math.random() < dt * 16) this.H.buzz(0.15 + w.s.p * 0.3, 25);
  }
  _stoss(i, v, x) { const t = this.team(i), s = this.T[t]; if (s.ph !== 'schub' || s.weg === s.n) return; s.weg = s.n; this.send('schub', { t, v: r2(clamp(v, 1.2, 5)), x: r2(x) }); }
  ich(i, dt) {
    const t = this.team(i), s = this.T[t], c = this._sarg(t); rig.drive = this._faehrt(i) ? Math.hypot(c.vx, c.vz) * 0.5 : 0; this._wischt(i, dt); if (this._faehrt(i) || s.ph !== 'schub' || this.t - s.seit < 0.4) { for (const h of rig.hands) { h.bg = null; if (h.pose === 'griff' && !h.grab) h.pose = null; } return; }
    const o = this.sitz[i]; let n = 0, z = 0, vz = 0, vx = 0; for (const h of rig.hands) { const p = o.worldToLocal(h.palm.clone()), e = h.side === 'L' ? -1 : 1; if (h.any && !h.bg && Math.abs(p.y - 0.98) < 0.28 && Math.abs(p.z + 0.56 + s.zug) < 0.32 && Math.abs(p.x) < 0.5) { h.bg = p.z + s.zug; h.buzz(0.4, 40); } if (!h.any) { if (h.bg && s.zug > 0.12 && s.v > 0.5) this._stoss(i, s.v * 1.5, s.vx ?? 0); if (h.bg) h.pose = null; h.bg = null; } if (!h.bg) continue; n++; z += h.bg - p.z; const v = h.vel.clone().applyQuaternion(o.quaternion.clone().invert()); vz -= v.z; vx += v.x; h.pose = 'griff'; kleb(h, o.localToWorld(v3(e * 0.17, 0.98, -0.56 - s.zug)), zeige(v3(0, 0.1, -1).applyQuaternion(o.quaternion))); }
    if (n) { s.zug = clamp(z / n, -0.05, 0.62); s.v = vz / n; s.vx = clamp(vx / n / Math.max(0.5, vz / n), -0.1, 0.1) * s.v * 1.3; if (s.zug > 0.5) { this._stoss(i, Math.max(1, s.v) * 1.5, s.vx); for (const h of rig.hands) h.buzz(0.8, 90); } } else s.zug = nach(s.zug, 0, 6, dt);
  }
  bot(i, dt, b) {
    const t = this.team(i), s = this.T[t], c = this._sarg(t), k = this.c['b' + i] ??= { n: -1 }, F = 1 - this.skill; b.speed = 18; b.H = { x: 0, y: 0, z: 0 }; this._wischt(i, dt);
    if (this._faehrt(i)) { const v = Math.hypot(c.vx, c.vz), rest = Math.abs(c.z) + (t ? (c.z > 0 ? -2 * c.z : 0) : (c.z < 0 ? 2 * c.z : 0)), roll = v * v / (2 * EIS), will = s.ph === 'gleit' && v > 0.2 && roll < rest + 0.1 + k.f; if (k.n !== s.n) { k.n = s.n; k.f = rand(-1, 1) * F * 2.2; k.p = 0; } const seit = clamp((t ? c.x : -c.x) * 1.1 - (t ? -c.vx : c.vx) * 2, -1, 1), lenk = s.ph === 'gleit' && v > 0.5 && Math.abs(seit) > 0.35; k.m = nach(k.m ?? 0, will || lenk ? 1 : 0, 6, dt); k.p += dt * (9 + this.skill * 7) * k.m; const x = seit * 0.32 + Math.sin(k.p) * 0.3 * k.m; b.R = bhand(v3(0.12, 1.02, -0.34), v3(x - 0.1, k.m > 0.2 ? -1.13 : -0.75, -1.05)); b.L = bhand(v3(0.06 + x * 0.25, 0.78, -0.58), v3(0.3, -0.5, -1)); b.H = { x: 0, y: -0.06, z: -0.06, pitch: -0.35, yaw: -x * 0.25 }; return; }
    if (s.ph !== 'schub') { b.L = b.R = null; b.H = { pitch: -0.1, y: 0, x: 0, z: 0 }; return; } const T = this.t - s.seit; if (k.n !== s.n) { k.n = s.n; k.warte = rand(1.0, 1.9); const d = Z0 + rand(-1, 1) * F * 3 - 0.3; k.v = Math.sqrt(2 * (EIS * 0.62 + BLANK * 0.38) * d); k.x = rand(-1, 1) * F * 0.22; } const u = T - k.warte; s.zug = u < 0 ? 0 : u < 0.35 ? -0.05 * u / 0.35 : clamp((u - 0.35) / 0.28) * 0.6; for (const [d, e] of [['L', -1], ['R', 1]]) b[d] = bhand(v3(e * 0.17, 0.98, -0.56 - s.zug), v3(0, 0.1, -1)); b.H = { x: 0, y: -0.1, z: -0.1 - s.zug * 0.3, pitch: -0.15 }; if (u > 0.64) this._stoss(i, k.v, k.x);
  }
  ende() { for (const h of rig.hands) { h.bg = null; h.pose = null; } }
}
void W; void lamp; void net; void pt;
