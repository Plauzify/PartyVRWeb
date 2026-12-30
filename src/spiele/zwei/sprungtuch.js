// Zwei halten ein Tuch, aus den Fenstern springen Kranke. Federn lassen, dann in den Leichenwagen kippen.
import { THREE, v3, clamp, rand, rig, net, leute, fx, play, make, many, mood } from '../spiel.js';
import { Lauf } from '../lauf.js';
import { plane, sky } from '../../kern/kulisse.js';
import { Batch } from '../../kern/modelle.js';
import { damp } from '../../kern/welt.js';
import { ohneSchatten, bodenfleck, pt, r2, TAU, OBEN } from './_mgz2.js';

const G = 5, FRONT = -3.5, KARRE = 3.05, SITZ = 1.6, NU = 8, NV = NU, JE = 6, Q = new THREE.Quaternion(), E = new THREE.Euler(), P1 = v3(), P2 = v3(), P3 = v3(); // Hausfront, Karren neben der Mitte, Abstand der Träger zur Mitte, Netz des Tuchs, Springer je Bahn
export class Sprungtuch extends Lauf {
  static titel = 'Sprungtuch'; static form = 'zwei'; static art = 'Rettung'; static runden = 1; static zeit = 80; static musik = 'spiel3'; static guertel = false; static maxTeams = 4; static paket = 'mgz2'; tempo = 2.5; stossAn = false;
  static text = {
    ziel: 'Das Krankenhaus brennt. Fangt die Springer mit dem Tuch, lasst sie federn und kippt sie in den Leichenwagen.',
    links: 'Deine linke Hand hält einen Zipfel. Mit dem Stick läufst du dorthin, wo der Schatten auf dem Pflaster wächst.', rechts: 'Deine rechte Hand hält den zweiten Zipfel. Mit dem Stick drehst du dich.',
    koerper: 'Der Abstand zu deinem Partner spannt das Tuch. Zu nah, dann schlägt der Springer durch. Zu weit, dann reißt es euch aus den Händen.', punkte: 'Direkt in den Wagen ist ein Punkt, einmal gefedert sind es zwei, zweimal gefedert drei. Wer auf das Pflaster schlägt, kostet einen.', tipp: 'Zum Werfen hebt der, der weiter vom Wagen weg steht, beide Hände hoch. Der andere senkt sie.' };
  static tasten = [['B', 'hand', 'Heben und senken: Tuch kippen'], ['L', 'stick', 'Laufen'], ['R', 'stick', 'Drehen'], ['R', 'trigger', 'Nur am Bildschirm: kippen']];
  static film = { ab: 9, folge: false, k: [[-2.2, 2.5, 3.6, 1.6, 2.0, -1.4, 64], [3.9, 1.8, 2.9, 0.4, 2.1, -1.8, 64]] };

  build() {
    const g = this.root, n = this.teams.length; mood({ sun: [0.45, 0.75, 0.6], shade: 0.42, fog: [0.8, 16, 52, 1] }); g.add(sky({ low: 0.9, top: 0.55, seed: 13 })); g.add(plane(90, 60, 'pflaster', { tile: 3.4, tex: { tone: 0.6 } })); this.m = this.teams.map((_, t) => t === 0 ? -1 : t === n - 1 ? 1 : t % 2 ? 1 : -1); const x = [0]; for (let t = 1; t < n; t++) x.push(x[t - 1] + 5.9 + (this.m[t - 1] > 0 ? 1.6 : 0) + (this.m[t] < 0 ? 1.6 : 0)); const mitte = x[n - 1] / 2; this.X = x.map(q => q - mitte);
    this.teams.forEach((T, t) => T.forEach((i, k) => this._st(i, v3(this.X[t] + (k ? SITZ : -SITZ), 0, -1), k ? 0.95 : -0.95))); const b = new Batch(60); this.X.forEach((x, t) => { b.put('mgz2_spital', x, 0, FRONT, 0, 1); const c = this._wagen(t); b.put('mgz2_karren', c.x, 0, c.z, 0, [1.05, 1, 1.15]); b.put('laterne', x - this.m[t] * 2.9, 0, 1.7, t, 0.9); });
    // Straße: Nachbarhäuser, Gaffer hinter dem Zaun, Kutsche, Hydrant aus Knochen
    const R = this.X[n - 1] + 2.9; for (const s of [-1, 1]) { b.put('haus' + (s > 0 ? 1 : 3), s * (R + 3.6), 0, FRONT - 2.6, s * -0.1, 1.35); b.put('haus2', s * (R + 9), 0, FRONT + 1, s * -0.5, 1.35); b.put('baum2', s * (R + 3.1), 0, 1.6, s, 1.1); b.put('kutsche', s * (R + 4.6), 0, 5, s * 1.9, 1); b.put('schaedelhaufen', s * (R + 1.2), 0, FRONT + 0.7, s, 0.8); b.put('fass', s * (R + 1.9), 0, FRONT + 0.9, 0, 1); } for (let q = -R - 1; q <= R + 1; q += 1.95) b.put('zaun', q, 0, 4.6, 0, [1, 0.7, 1]); for (let k = 0, q = -R; q <= R; q += 1.15, k++) b.put(['zuschauer0', 'zuschauer2', 'zuschauer1', 'zuschauer3'][k % 4], q + (k * 3 % 4) * 0.1, -0.35, 5.4 + (k % 2) * 0.5, Math.PI + (k * 5 % 3 - 1) * 0.2, 1); for (let k = 0; k < 7; k++) b.put(['haus3', 'mgz2_brandruine', 'haus1', 'kapelle', 'haus2', 'halle', 'haus3'][k], -24 + k * 8, 0, 17 + (k % 2) * 3, Math.PI, 1.5); g.add(b.build()); this.schatten = { r: R + 4, at: [0, 0, 0] }; this.hudAt = [0, n % 2 ? 9.6 : 5.2, n % 2 ? FRONT : FRONT + 0.35, 0, n % 2 ? 1.6 : 1.15];
    // Tücher
    this.T = this.teams.map((_, t) => { const m = plane(1, 1, 'zelt', { seg: NU, tile: 1, double: true, tex: { tone: 0.95 } }); m.frustumCulled = false; m.position.set(0, 0, 0); g.add(m); return { t, m, pos: m.geometry.attributes.position, nrm: m.geometry.attributes.aN, a: v3(), b: v3(), u: v3(1, 0, 0), q: v3(0, 0, 1), L: 2.4, w: 0.8, ya: 1, yb: 1, vy: 0, delle: 0, ab: 0, dp: [0.5, 0] }; });
    this.S = many('mgz2_springer', n * JE); g.add(this.S.group); ohneSchatten(this.S.group); this.lachen = many('lache0', n * 4); ohneSchatten(this.lachen.group); g.add(this.lachen.group); this.fleck = this.teams.map(() => [0, 1].map(() => { const f = bodenfleck(0.4, 0.4, 0.5); g.add(f); return f; }));
    // Plan: für alle Teams dieselben Fenster und Zeiten
    const r = this.rng; this.plan = []; let t = 1.2, alt = -1; while (t < this.constructor.zeit - 8) { let f; do f = r.int(0, 5); while (f === alt); alt = f; const oben = f > 2, T = Math.sqrt(2 * ((oben ? 6.4 : 3.9) + 0.3 - 1.05) / G); this.plan.push({ id: this.plan.length, t, x: [-1.7, 0, 1.7][f % 3], y: oben ? 6.4 : 3.9, T, zx: r.range(-1.1, 1.1), zz: r.range(-1.6, 0.1), a: r.range(0, 6) }); t += Math.max(4.4, 7.6 - t * 0.055) * r.range(0.92, 1.08); }
    this.on('spr', d => this._ereignis(d)); this.on('reiss', d => { const T = this.T[d.t]; T.ab = this.t + 1.4; play('zug', { at: T.a, vol: 0.5, rate: 1.7 }); play('flattern', { at: T.a, vol: 0.8 }); if (d.t === this.team(net.mySlot())) this.ruf('Zu weit auseinander', 1.1, 0.13); });
  }
  _wagen(t) { return v3(this.X[t] + this.m[t] * KARRE, 0, -0.9); }
  /** Wer den Fall für Team t rechnet: ein Mensch, wenn es einen gibt */
  rechner(t) { const T = this.teams[t]; return T.find(i => !this.isBot(i)) ?? T[0]; }
  neu() { super.neu(); this.cd = {}; this.J = this.teams.map(() => []); this.tot = this.teams.map(() => 0); this.voll = this.teams.map(() => 0); this.nr_ = 0; this.S.nur(0); this.lachen.nur(0); this.T.forEach(T => { T.ab = 0; T.delle = 0; }); }
  _grenze(n) { const t = this.team(this.mich); n.x = clamp(n.x, this.X[t] - 2.9, this.X[t] + 2.9); n.z = clamp(n.z, FRONT + 0.6, 1.5); this._waende(n); }
  /** Ort des Springers j zur Zeit s */
  _ort(j, s = this.t, o = v3()) { const u = Math.max(0, s - j.t0); return o.set(j.p.x + j.v.x * u, j.p.y + j.v.y * u - G * u * u / 2, j.p.z + j.v.z * u); }
  /** Wann erreicht er die Höhe y im Fallen? */
  _wann(j, y) { return j.t0 + (j.v.y + Math.sqrt(Math.max(0, j.v.y * j.v.y + 2 * G * (j.p.y - y)))) / G; }
  _ereignis(d) {
    const L = this.J[d.t], j = L.find(q => q.id === d.id); if (!j) return; const p = v3(...d.p), mein = d.t === this.team(net.mySlot()); if (d.v) { j.p.copy(p); j.v.set(...d.v); j.t0 = this.t; j.n = d.n; j.wurf = d.a === 'wurf'; const T = this.T[d.t]; T.delle = 0.55; T.dp = d.d; play('boing', { at: p, vol: 0.8, rate: d.a === 'wurf' ? 0.7 : 0.85 }); play('schrei', { at: p, vol: 0.45, rate: rand(0.95, 1.25) }); if (mein) for (const h of rig.hands) h.buzz(0.9, 110); return; }
    if (d.a === 'karren') { j.liegt = this.voll[d.t]++; play('bonk', { at: p, vol: 0.9, rate: 0.6 }); play('knochen', { at: p, vol: 0.6 }); fx.blood(p, 14, 0.05, 0.02); fx.word('+' + d.n, p.clone().add(v3(0, 0.8, 0)), 0.32); if (mein) play('richtig', { vol: 0.4 }); if (d.n === 3 && mein) this.ruf('Drei Punkte', 0.9, 0.13); for (let k = L.length - 1, m = 0; k >= 0; k--) if (L[k].liegt !== undefined && ++m > 3) L.splice(k, 1); return; }
    L.splice(L.indexOf(j), 1); play('platsch', { at: p, vol: 1, rate: 0.75 }); play('knochen', { at: p, vol: 1 }); fx.blood(p.clone().setY(0.15), 60, 0.08, 0.02); fx.fetzen?.(p.clone().setY(0.2), 6, 0.02, 3); this.lachen.set(d.t * 4 + this.tot[d.t]++ % 4, v3(p.x, 0.012 + this.tot[d.t] * 0.0015, p.z), rand(0, TAU), 0.75); if (mein) play('ohh', { vol: 0.5 }); if (d.n && mein) this.ruf(d.n === 1 ? 'Das Tuch war zu schlaff' : '', 1.1, 0.13);
  }
  /** Tuch aus den vier Händen */
  _tuch(T, dt) {
    const [i, j] = this.teams[T.t], al = leute.handAt(i, 'L', P1), a = T.a.copy(leute.handAt(i, 'R', P2)).add(al).multiplyScalar(0.5), ba = P1.distanceTo(P2), bl = leute.handAt(j, 'L', P1), b = T.b.copy(leute.handAt(j, 'R', P2)).add(bl).multiplyScalar(0.5), bb = P1.distanceTo(P2); if (!rig.xr && this.maus) (i === this.mich ? a : j === this.mich ? b : P3).y += this.maus; const va = a.y - T.ya, vb = b.y - T.yb; if (dt > 0) T.vy = damp(T.vy, clamp((va + vb) / 2 / dt, -3, 3), 14, dt); T.ya = a.y; T.yb = b.y; T.u.copy(b).sub(a).setY(0); T.L = T.u.length(); if (T.L > 0.05) T.u.divideScalar(T.L); else T.u.set(1, 0, 0); T.q.set(-T.u.z, 0, T.u.x); T.w = clamp((ba + bb) * 0.5, 0.8, 1.05); T.sack = clamp((2.75 - T.L) * 0.5, 0.06, 1); T.delle = damp(T.delle, 0, 6, dt); T.an = this.t > T.ab;
  }
  _hoehe(T, u, v) { const y = T.ya + (T.yb - T.ya) * u, s = 4 * u * (1 - u), d = Math.exp(-((u - T.dp[0]) ** 2 * 14 + (v - T.dp[1]) ** 2 * 2.5)); return Math.max(0.03, y - T.sack * s - 0.07 * v * v - T.delle * d); }
  _maltuch(T) {
    const p = T.pos.array, n = T.nrm.array, f = 127, s = T.nrm.itemSize, ps = T.pos.itemSize; let k = 0; const ab = T.an ? 1 : 0; for (let y = 0; y <= NV; y++) for (let x = 0; x <= NU; x++, k++) { const u = x / NU, v = y / NV * 2 - 1, rnd = 1 - 0.12 * Math.sin(u * Math.PI) * Math.abs(v), h = ab ? this._hoehe(T, u, v) : 0.05 + 0.05 * Math.sin(u * 9 + v * 4), hx = ab ? this._hoehe(T, Math.min(1, u + 0.05), v) - this._hoehe(T, Math.max(0, u - 0.05), v) : 0.1 * Math.cos(u * 9 + v * 4), hv = ab ? this._hoehe(T, u, v + 0.1) - this._hoehe(T, u, v - 0.1) : 0; P1.copy(T.a).addScaledVector(T.u, T.L * u).addScaledVector(T.q, v * T.w * rnd); p[k * ps] = P1.x; p[k * ps + 1] = h; p[k * ps + 2] = P1.z; P2.copy(T.u).multiplyScalar(-hx / (0.1 * Math.max(0.3, T.L))).addScaledVector(T.q, -hv / (0.2 * T.w)); P2.y = 1; P2.normalize(); n[k * s] = P2.x * f; n[k * s + 1] = P2.y * f; n[k * s + 2] = P2.z * f; } T.pos.needsUpdate = T.nrm.needsUpdate = true;
  }
  /** Nur beim Rechner des Teams: fällt einer auf Tuch, Karren oder Pflaster? */
  _rechne(t, dt) {
    const T = this.T[t]; if (T.L > 3.45 && T.an && !(T.sp > this.t)) { T.sp = this.t + 2; this.send('reiss', { t }); } const c = this._wagen(t);
    for (const j of this.J[t]) {
      if (j.liegt !== undefined || j.warte > this.t || j.sp > this.t) continue; const p = this._ort(j, this.t, P1.clone()), vy = j.v.y - G * (this.t - j.t0); if (vy > 0) continue; const id = j.id;
      if (Math.abs(p.x - c.x) < 0.78 && Math.abs(p.z - c.z) < 1.1 && p.y < 1.25) { j.sp = this.t + 9; const n = clamp(j.n, 1, 3); this.teamAdd(t, n); this.send('spr', { t, id, a: 'karren', p: pt(p), n }); continue; }
      if (T.an && !j.wurf) { const d = P2.copy(p).sub(T.a), u = (d.x * T.u.x + d.z * T.u.z) / Math.max(0.1, T.L), v = (d.x * T.q.x + d.z * T.q.z) / T.w; if (u > -0.04 && u < 1.04 && Math.abs(v) < 1.12) { const h = this._hoehe(T, clamp(u), clamp(v, -1, 1)); if (p.y - 0.28 < h && p.y > h - 0.55) { const straff = clamp((T.L - 1.35) / 0.95); j.sp = this.t + 0.3; if (straff < 0.12 || h < 0.35) { this._aus(t, j, p, 1); continue; } this._federn(t, T, j, p, u, v, straff, vy, c); continue; } } }
      if (p.y < 0.2) this._aus(t, j, p, 0);
    }
  }
  _aus(t, j, p, n) { j.sp = this.t + 9; if (this.tp[t] > 0) this.teamAdd(t, -1); this.send('spr', { t, id: j.id, a: 'platsch', p: pt(p), n }); }
  _federn(t, T, j, p, u, v, straff, vy, c) {
    const zu = P2.copy(c).sub(p).setY(0), weit = zu.length(); zu.divideScalar(weit || 1); const gef = (T.yb - T.ya) / T.L, kipp = -gef * T.u.dot(zu), hub = 3.5 + 1.9 * straff + clamp(T.vy, 0, 2) * 0.8, V = v3(0, hub, 0), n = j.n + 1; let a = 'huepf';
    if (kipp > 0.1) { a = 'wurf'; const zeit = (hub + Math.sqrt(hub * hub + 2 * G * Math.max(0, p.y - 0.95))) / G, f = 0.35 * clamp(kipp / 0.24, 0.55, 1.4) + 0.65; V.x = zu.x * weit / zeit * f; V.z = zu.z * weit / zeit * f; } else { const zeit = 2 * hub / G, x = clamp(p.x + rand(-1.25, 1.25) + (u - 0.5) * 0.7, this.X[t] - 1.15, this.X[t] + 1.15), z = clamp(p.z + rand(-1, 1) + v * 0.3, -1.9, 0.4); V.x = (x - p.x) / zeit; V.z = (z - p.z) / zeit; } this.send('spr', { t, id: j.id, a, n, p: pt(p), v: pt(V), d: [r2(clamp(u)), r2(clamp(v, -1, 1))] });
  }
  /** Der Springer, um den sich Team t jetzt kümmern muss: [Springer, Ort, Zeit bis dahin] */
  _dran(t) { let b = null, bz = 99; for (const j of this.J[t]) { if (j.liegt !== undefined || j.wurf) continue; const z = this._wann(j, 1.2) - this.t; if (z > -0.15 && z < bz) { bz = z; b = j; } } return b ? { j: b, o: this._ort(b, this._wann(b, 1.2)), z: bz } : null; }
  _wahl(t, j) { const x = Math.sin(j.id * 12.99 + j.n * 78.23 + t * 37.7) * 43758.5; return x - Math.floor(x); }

  ich(i, dt) { const T = this.T[this.team(i)]; for (const h of rig.hands) h.pose = T.an ? 'griff' : null; if (T.an && T.L > 3.1 && Math.random() < dt * 8) for (const h of rig.hands) h.buzz(0.4, 30); if (T.an && T.L < 1.75 && Math.random() < dt * 3) for (const h of rig.hands) h.buzz(0.15, 20); }
  bot(i, dt, b) {
    const t = this.team(i), k = this.teams[t].indexOf(i), c = this.cd[i] ??= { t: 0, e: v3(), h: 1.05 }, j = this.partner(i), pos = b.pos, d = this._dran(t), s = k ? 1 : -1; if ((c.t -= dt) <= 0) { c.t = rand(0.6, 1.2); const e = 0.34 * (1 - this.skill); c.e.set(rand(-e, e), 0, rand(-e, e)); }
    const C = d ? d.o.clone().setY(0) : v3(this.X[t], 0, -1), z = v3(); C.x = clamp(C.x, this.X[t] - 1.3, this.X[t] + 1.3); C.add(c.e); if (this.isBot(j) || net.auto) z.copy(C).add(v3(s * SITZ, 0, 0)); else { const o = this.ort(j); z.copy(C).multiplyScalar(2).sub(o).sub(o); let l = z.length(); if (l < 0.6) { z.set(s, 0, 0); l = 1; } z.setLength(clamp(l, 2.85, 3.3)).add(o); } z.x = clamp(z.x, this.X[t] - 2.9, this.X[t] + 2.9); z.z = clamp(z.z, FRONT + 0.6, 1.5); this._bgeh(i, dt, b, z, 2.6);
    const o = this.ort(j), w = Math.atan2(-(o.x - pos.x), -(o.z - pos.z)); b.yaw += Math.atan2(Math.sin(w - b.yaw), Math.cos(w - b.yaw)) * (1 - Math.exp(-9 * dt)); const werfen = d && d.z < 0.55 && (d.j.n >= 2 ? this._wahl(t, d.j) < 0.68 + this.skill * 0.32 : this._wahl(t, d.j) < 0.1), fern = pos.distanceTo(this._wagen(t)) > o.distanceTo(this._wagen(t)); let h = 1.08; if (werfen) h = fern ? 1.5 : 0.82; else if (d && d.z < 0.16) h = 1.24; c.h = damp(c.h, h, werfen ? 7 : 11, dt); if (d && d.z > 0.8) b.H = { pitch: 0.35 }; else b.H = null;
    const vor = (x, y, q) => v3(x, y, -q).applyAxisAngle(OBEN, b.yaw).add(v3(pos.x, 0, pos.z)), D = v3(0, 0.15, -1).applyAxisAngle(OBEN, b.yaw); b.speed = 20; b.L = { p: vor(-0.36, c.h, 0.38), d: D, pose: 'griff' }; b.R = { p: vor(0.36, c.h, 0.38), d: D, pose: 'griff' };
  }
  immer(dt) {
    super.immer(dt); if (!this.J) return; if (!rig.xr && this.mich >= 0) { const c = this._wagen(this.team(this.mich)), fern = this.ort(this.mich).distanceTo(c) > this.ort(this.partner(this.mich)).distanceTo(c); this.maus = damp(this.maus ?? 0, this.running && this.H.held ? (fern ? 0.4 : -0.35) : 0, 9, dt); }
    if (this.running) while (this.nr_ < this.plan.length && this.t > this.plan[this.nr_].t) { const q = this.plan[this.nr_++]; this.X.forEach((x, t) => { const T = q.T + 0.18, p = v3(x + q.x, q.y - 0.3, FRONT + 0.35), v = v3((x + q.zx - p.x) / T, 0.9, (q.zz - p.z) / T); this.J[t].push({ id: q.id, t0: q.t + 1.5, warte: q.t + 1.5, p, v, n: 0, a: q.a }); }); play('schrei', { at: v3(this.X[0] + q.x, q.y, FRONT), vol: 0.7, rate: rand(0.9, 1.3) }); }
    let n = 0; this.T.forEach((T, t) => {
      this._tuch(T, dt); this._maltuch(T); if (this.running && net.runs(this.rechner(t))) this._rechne(t, dt); let f = 0; const c = this._wagen(t);
      this.J[t].forEach(j => { if (n >= this.S.count) return; if (j.liegt !== undefined) { const m = j.liegt % 4; E.set(Math.PI / 2 * (m % 2 ? 1 : -1), 0.25 * (m - 1.5), 0, 'YXZ'); this.S.set(n++, P3.set(c.x + (m - 1.5) * 0.2, 0.95 + Math.min(j.liegt, 3) * 0.09, c.z + 0.1), Q.setFromEuler(E), 0.82); return; } const p = this._ort(j, this.t, P3); if (j.warte > this.t) { const u = clamp((this.t - j.warte + 1.5) * 3); p.set(j.p.x, j.p.y - 0.1 + 0.3 * u, FRONT - 0.3 + 0.62 * u); E.set(0, 0.25 * Math.sin(this.t * 3 + j.a), 0.06 * Math.sin(this.t * 7)); } else { const w = this.t - j.t0; E.set(j.n ? w * 2.6 * (j.n % 2 ? 1 : -1) - 1.2 : -1.45 * clamp(w * 1.4), j.a, 0.3 * Math.sin(w * 5), 'YXZ'); } this.S.set(n++, p, Q.setFromEuler(E), 0.9);
        if (!j.wurf && f < 2 && this.t > j.warte - 0.9) { const z = this._wann(j, 1.2), o = this._ort(j, z, P2), F = this.fleck[t][f++], u = clamp(1 - (z - this.t) / 2.4, 0.15, 1); F.visible = true; F.position.set(o.x, 0.028, o.z); F.scale.set(0.2 + 0.34 * u, 1, 0.2 + 0.34 * u); F.material.opacity = 0.2 + 0.5 * u; } }); for (; f < 2; f++) this.fleck[t][f].visible = false;
      if (Math.random() < dt * 9) { const q = Math.floor(rand(0, 6)); fx.flamme(v3(this.X[t] + [-1.7, 0, 1.7][q % 3] + rand(-0.25, 0.25), (q > 2 ? 6.4 : 3.9) - 0.45, FRONT + 0.05), v3(0, rand(1, 1.8), 0.25), rand(0.35, 0.6), 0.7); } if (Math.random() < dt * 1.6) fx.smoke(v3(this.X[t] + [-1.7, 0, 1.7][Math.floor(rand(0, 3))], 7, FRONT + 0.1), v3(0.2, 1.1, 0.1), 0.7, 3.2, 0.25, 0.4); }); this.S.nur(n);
  }
}
