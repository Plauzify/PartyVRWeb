// Heckenlabyrinth ohne Licht: Wer einen anderen eine Sekunde in den Strahl nimmt, verbrennt ihn. Wer die Klappe schließt, verschwindet.
import { Spiel, THREE, W, v3, clamp, rand, rig, net, leute, fx, play, make, mood, lamp } from '../spiel.js';
import { Lauf } from '../lauf.js';
import { plane, sky, body } from '../../kern/kulisse.js';
import { Batch, point } from '../../kern/modelle.js';
import { zz, TAU } from './_mga1.js';

const N = 6, C = 2.1, UP = v3(0, 1, 0), WEIT = 9, KEGEL = Math.cos(0.2), DUNKEL = 7;
export class Laternenjagd extends Lauf {
  static titel = 'Laternenjagd'; static art = 'Verstecken'; static runden = 1; static zeit = 95; static musik = 'spuk'; static guertel = false; static einheit = 'Punkte'; static paket = 'mga1'; static nah = 60;
  static text = {
    ziel: 'Ihr irrt durch ein stockdunkles Heckenlabyrinth. Halte einen anderen eine ganze Sekunde lang im Strahl deiner Laterne, dann verbrennt er.',
    links: 'Mit dem linken Stick läufst du, mit dem rechten drehst du dich.', rechts: 'Diese Hand hält die Laterne, der Strahl folgt ihr. Der Trigger öffnet und schließt die Klappe.',
    koerper: 'Dreh den Kopf und horch. Schritte hörst du aus der Richtung, aus der sie kommen.', punkte: 'Jeder Verbrannte bringt drei Punkte. Wirst du selbst verbrannt, verlierst du einen.',
    tipp: 'Mit geschlossener Klappe bist du unsichtbar, aber blind. Nach sieben Sekunden springt sie von selbst wieder auf.' };
  static tasten = [['L', 'stick', 'Laufen'], ['R', 'stick', 'Drehen'], ['R', 'hand', 'Strahl auf den Gegner halten'], ['R', 'trigger', 'Klappe öffnen und schließen']];
  static film = { ab: 11, folge: true, dauer: 8, k: [[0.4, 4.1, 2.5, 0, 0.5, -1.0, 58], [-2.3, 3.7, -2.2, 0, 0.6, 0, 60]] };
  tempo = 2.3; stossAn = false;

  build() {
    const g = this.root, q = this.rng; mood({ sun: [0.3, 0.8, 0.3], shade: 0.62, light: 0.4, fog: [0.03, 5, 26, 1] }); g.add(sky({ low: 0.1, top: 0.03, seed: 4, moon: [300, 180, 46], turn: 0.3 })); g.add(plane(46, 46, 'erde', { tile: 4, tex: { tone: 0.42 } })); this._irrgarten(q);
    const b = new Batch(6.5); for (const w of this.waende) if (!w.stein) b.put('mga1_hecke', w.x, 0, w.z, (w.w > w.d ? 0 : Math.PI / 2) + (q.f() < 0.5 ? Math.PI : 0), [1, 1, 1]); for (const w of this.waende) if (w.stein) b.put(w.stein, w.x, 0, w.z, q.range(0, 6), w.s);
    for (let k = 0; k < 16; k++) { const c = this._mitte(q.int(0, N * N - 1)); b.put(['knochen', 'schaedel', 'grasbueschel', 'knochen'][k % 4], c.x + q.range(-0.6, 0.6), k % 4 === 2 ? 0 : 0.03, c.z + q.range(-0.6, 0.6), q.range(0, 6), 1); } for (const w of this.waende) if (!w.stein && q.f() < 0.3) { const quer = w.w > w.d, e = q.f() < 0.5 ? 1 : -1, x = q.range(-0.7, 0.7), y = q.range(0.7, 1.7); b.put('schaedel', w.x + (quer ? x : e * 0.21), y, w.z + (quer ? e * 0.21 : x), (quer ? 0 : Math.PI / 2) + (e > 0 ? 0 : Math.PI) + q.range(-0.4, 0.4), 1); } for (let k = 0; k < 14; k++) { const a = k / 14 * TAU; b.put('baum' + (k % 3 + 1), Math.sin(a) * 13.5, 0, Math.cos(a) * 13.5, a, 1.4); } g.add(b.build());
    const P = this.players, E = [0, N * N - 1, N - 1, N * (N - 1)]; P.forEach((i, k) => { const c = this._mitte(E[k]); this._st(i, c, Math.atan2(c.x, c.z)); }); this.L = {}; const kg = new THREE.ConeGeometry(Math.tan(0.2), 1, 26, 1, true); kg.translate(0, -0.5, 0); kg.rotateX(Math.PI / 2); // Spitze im Ursprung, Öffnung nach -z
    P.forEach((i, k) => { const m = body(kg.clone(), 1, { glow: true, line: 0, mat: { line: false, alpha: 0.12, double: true, own: true } }); m.userData.noShadow = true; m.frustumCulled = false; m.renderOrder = 6; g.add(m); const s = body(new THREE.CircleGeometry(0.037, 18).rotateY(Math.PI), 1, { glow: true, line: 0, mat: { line: false } }); s.userData.noShadow = true; g.add(s); this.L[i] = { k, m, s, an: true, seit: 0, p: v3(), d: v3(0, 0, -1), l: 4, e: {}, weg: 0, sch: v3(), tot: 0 }; });
    this.schatten = false; this.on('klappe', d => this._klappe(d)); this.on('sengt', d => this._sengt(d)); this.on('brenn', d => this._brenn(d));
  }
  /** Gänge graben: erst ein Baum durch alle Felder, dann ein Drittel der übrigen Wände weg, damit es Rundwege gibt */
  _irrgarten(q) {
    const offen = new Set(), da = new Set([0]), S = [0], K = (a, b) => a < b ? a + '.' + b : b + '.' + a, nb = c => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, z]) => [c % N + x, (c / N | 0) + z]).filter(([x, z]) => x >= 0 && z >= 0 && x < N && z < N).map(([x, z]) => z * N + x); while (S.length) { const c = S.at(-1), F = nb(c).filter(d => !da.has(d)); if (!F.length) { S.pop(); continue; } const d = F[q.int(0, F.length - 1)]; offen.add(K(c, d)); da.add(d); S.push(d); }
    for (let c = 0; c < N * N; c++) for (const d of nb(c)) if (d > c && !offen.has(K(c, d)) && q.f() < 0.42) offen.add(K(c, d)); this.weg_ = Array.from({ length: N * N }, (_, c) => nb(c).filter(d => offen.has(K(c, d)))); const h = N * C / 2, W_ = this.waende = [], B = 0.42;
    for (let c = 0; c < N * N; c++) { const x = c % N, z = c / N | 0; if (x < N - 1 && !offen.has(K(c, c + 1))) W_.push({ x: (x + 1) * C - h, z: (z + 0.5) * C - h, w: B, d: C + 0.3 }); if (z < N - 1 && !offen.has(K(c, c + N))) W_.push({ x: (x + 0.5) * C - h, z: (z + 1) * C - h, w: C + 0.3, d: B }); } for (let k = 0; k < N; k++) for (const s of [1, -1]) { W_.push({ x: (k + 0.5) * C - h, z: s * h, w: C + 0.3, d: B }); W_.push({ x: s * h, z: (k + 0.5) * C - h, w: B, d: C + 0.3 }); }
    for (let k = 0; k < 5; k++) { const x = q.int(1, N - 1), z = q.int(1, N - 1); W_.push({ x: x * C - h, z: z * C - h, w: 0.5, d: 0.5, stein: ['grab1', 'grab2', 'grab3', 'pfahlkopf0', 'grab1'][k], s: 0.9 }); }
  }
  _mitte(c) { return v3((c % N + 0.5) * C - N * C / 2, 0, ((c / N | 0) + 0.5) * C - N * C / 2); }
  _feld(p) { const f = x => clamp(Math.floor((x + N * C / 2) / C), 0, N - 1); return f(p.z) * N + f(p.x); }
  /** Strecke im Grundriss bis zur ersten Hecke, höchstens max */
  _strahl(p, d, max = WEIT) { let m = max; const l = Math.hypot(d.x, d.z) || 1e-4, x = d.x / l, z = d.z / l; for (const w of this.waende) { if (w.stein) continue; const X = w.w / 2 - 0.02, Z = w.d / 2 - 0.02; let a = -1e9, b = 1e9; for (const [o, r, h] of [[p.x - w.x, x, X], [p.z - w.z, z, Z]]) { if (Math.abs(r) < 1e-5) { if (Math.abs(o) > h) { a = 1; b = 0; } continue; } const u = (-h - o) / r, v = (h - o) / r; a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v)); } if (a <= b && b > 0 && a < m) m = Math.max(0, a); } return m; }
  _frei(p, z) { const d = P1.copy(z).sub(p); return this._strahl(p, d, 40) >= Math.hypot(d.x, d.z) - 0.05; }
  _hat(i) { this.hand(i, this.main(i), 'mga1_laterne'); }
  werkzeug() { for (const i of this.players) this._hat(i); }
  neu() { super.neu(); for (const i of this.players) Object.assign(this.L[i], { an: true, seit: 0, e: {}, tot: 0, weg: 0 }); this.cd = {}; }
  _klappe(d) { const L = this.L[d.i]; L.an = d.an; L.seit = this.t; play('klick', { at: L.p, vol: 0.8, rate: d.an ? 1.2 : 0.8 }); if (d.an) play('feuerzeug', { at: L.p, vol: 0.4 }); }
  _sengt(d) { const p = leute.head(d.j).add(v3(rand(-0.15, 0.15), rand(-0.6, -0.2), rand(-0.15, 0.15))); this.L[d.j].heiss = this.t; this.L[d.j].von = d.i; fx.smoke(p, v3(0, 0.7, 0), 0.13 + 0.2 * d.k, 0.9, 0.85, 0.6); if (d.k > 0.5) fx.flamme(p, v3(0, 0.6, 0), 0.07, 0.35); play('dampf', { at: p, vol: 0.35 + 0.4 * d.k, rate: 1 + d.k * 0.4 }); if (d.j === this.mich) for (const h of rig.hands) h.buzz(0.25 + 0.7 * d.k, 120); if (d.i === this.mich) this.H.buzz(0.15 + 0.3 * d.k, 60); }
  /** j ist verbrannt und taucht im Feld c wieder auf */
  _brenn(d) {
    if (this.t < this.L[d.j].tot) return;    const p = leute.head(d.j); for (let k = 0; k < 26; k++) fx.flamme(p.clone().add(v3(rand(-0.22, 0.22), rand(-1.3, 0.1), rand(-0.22, 0.22))), v3(0, 1.4, 0), 0.16, 0.7); fx.fetzen(p.clone().add(v3(0, -0.6, 0)), 8, 0.02); fx.puff(p, 10, 0.3, 0.1); play('schrei', { at: p, vol: 1, rate: 0.8 + 0.07 * (net.slots[d.j]?.who ?? 0) }); play('feuer', { at: p, vol: 0.9 }); const L = this.L[d.j]; L.tot = this.t + 1.6; L.e = {}; for (const i of this.players) this.L[i].e[d.j] = 0; L.an = false; L.seit = this.t;
    this.add(d.i, 3, p.clone().add(v3(0, 0.4, 0))); this.add(d.j, -1); if (d.i === this.mich) play('richtig', { vol: 0.6 }); const z = this._mitte(d.c); if (net.runs(d.j)) { if (d.j === this.mich) { for (const h of rig.hands) h.buzz(1, 400); this.ruf('Verbrannt', 1.2, 0.2); (async () => { await rig.iris(this.scope, false, 0.3); this.setzHin(d.j, z, Math.atan2(z.x, z.z)); await rig.iris(this.scope, true, 0.5); })().catch(() => {}); } else { this.setzHin(d.j, z, 0); this.cd[d.j] = null; } }
  }
  // --- Licht ---
  _leuchte(i, L, dt) {
    const ich = i === this.mich, S = this.main(i); if (ich) { const h = rig[S]; if (h.item) h.item.localToWorld(L.p.copy(LINSE)); else L.p.copy(h.pos); L.d.copy(h.dir); } else { const f = leute.f[i], h = f?.hand[S]; if (h) { L.d.set(0, 0, -1).applyQuaternion(h.q).applyQuaternion(f.quaternion).normalize(); leute.handAt(i, S, L.p).add(P2.set(0, -0.1, 0)).addScaledVector(L.d, 0.08); } }
    const an = L.an && this.t >= L.tot; L.h = (L.h ?? 0) + ((an ? 1 : 0) - (L.h ?? 0)) * Math.min(1, dt * 16); L.l = this._strahl(L.p, L.d) / Math.max(0.35, Math.hypot(L.d.x, L.d.z)); if (L.d.y < -0.05) L.l = Math.min(L.l, L.p.y / -L.d.y); if (L.d.y > 0.05) L.l = Math.min(L.l, 9); L.l = Math.min(L.l, WEIT); L.m.visible = L.s.visible = L.h > 0.02;
    if (L.h > 0.02) { lamp(L.k, P2.copy(L.p).addScaledVector(L.d, -0.12), Math.min(WEIT + 3, L.l * 1.5 + 1.4), 2.1 * L.h, L.d, KEGEL - 0.012); M.lookAt(NULL, L.d, UP); Q.setFromRotationMatrix(M); L.m.quaternion.copy(Q); L.m.position.copy(L.p).addScaledVector(L.d, -0.12); L.m.scale.setScalar(Math.max(0.1, L.l + 0.12)); L.m.material.uniforms.uAlpha.value = 0.13 * L.h * (ich ? 0.5 : 1); L.s.position.copy(L.p).addScaledVector(L.d, 0.006); L.s.quaternion.copy(Q); } else lamp(L.k, null);
  }
  /** Liegt j im Strahl von i? */
  _imLicht(i, j, rand_ = 0) { const L = this.L[i]; if (L.h < 0.5) return false; const H = leute.head(j, P3); for (const y of [-0.05, -0.5]) { const d = P4.copy(H).setY(H.y + y).sub(L.p), l = d.length(); if (l > 0.2 && l < WEIT && d.divideScalar(l).dot(L.d) > KEGEL - rand_ && this._frei(L.p, H)) return true; } return false; }
  immer(dt) {
    super.immer(dt); if (this.hud) { const p = this.mich >= 0 ? rig.position : this.st[this.players[0]].position; this.hud.position.set(p.x, 10.5, p.z - 12); this.hud.rotation.x = 0.55; this.hud.scale.setScalar(3.1); } if (!this.L) return; for (const i of this.players) this._leuchte(i, this.L[i], dt);
    for (const j of this.players) { const L = this.L[j], p = this.ort(j), f = leute.f[j]; L.weg += Math.min(0.2, Math.hypot(p.x - L.sch.x, p.z - L.sch.z)); L.sch.copy(p); if (L.weg > 0.8 && this.running) { L.weg = 0; if (this.t > L.tot) play('schritt' + ((Math.random() * 6) | 0), { at: P2.copy(p).setY(0.1), vol: j === this.mich ? 0.25 : 1, rate: 0.9 }); }
      if (j !== this.mich && f) { const hell = !this.running || (this.t >= L.tot && (L.an || this.players.some(i => i !== j && this._imLicht(i, j, 0.03)))); f.hidden = !hell; } if (this.running && L.an === false && net.runs(j) && this.t - L.seit > DUNKEL && this.t > L.tot && !L.sagt) { L.sagt = true; this.send('klappe', { i: j, an: true }); } if (L.an) L.sagt = false;
      if (this.running && net.runs(j)) for (const z of this.gegner(j)) { const Z = this.L[z]; if (this.t > Z.tot + 1 && this._imLicht(j, z)) { L.e[z] = (L.e[z] ?? 0) + dt; if (this.t > (L.sz ?? 0)) { L.sz = this.t + 0.16; this.send('sengt', { i: j, j: z, k: +clamp(L.e[z]).toFixed(2) }); } if (L.e[z] >= 1) { L.e[z] = -9; this.send('brenn', { i: j, j: z, c: this._fern(z) }); } } else if (L.e[z] > 0) L.e[z] = Math.max(0, L.e[z] - dt * 0.8); } }
  }
  /** Feld, das von allen Lebenden am weitesten weg liegt */
  _fern(j) { let b = 0, bd = -1; const O = this.players.filter(i => i !== j).map(i => this.ort(i)); for (let c = 0; c < N * N; c++) { const m = this._mitte(c), d = Math.min(...O.map(o => o.distanceTo(m))) + Math.random(); if (d > bd) { bd = d; b = c; } } return b; }
  ich(i) { const L = this.L[i], h = this.H; if (this.t < L.tot) return; if (h.down && this.t - L.seit > 0.25) { h.buzz(0.4, 30); this.send('klappe', { i, an: !L.an }); } }
  /** Nächstes Feld auf dem kürzesten Weg von a nach b */
  _pfad(a, b) { if (a === b) return a; const v = new Map([[b, b]]), Q_ = [b]; while (Q_.length) { const c = Q_.shift(); for (const d of this.weg_[c]) if (!v.has(d)) { v.set(d, c); if (d === a) return c; Q_.push(d); } } return a; }
  bot(i, dt, b) {
    const L = this.L[i], c = this.cd[i] ??= { ziel: (Math.random() * N * N) | 0, sieht: null, seit: 0, an: this.t + rand(3, 8), w: 0 }, H = leute.head(i, v3()), S = P5.set(0.2, 1.28, -0.3).applyAxisAngle(UP, b.yaw).add(b.pos).clone(); if (this.t < L.tot) return;
    // Sehen: nur wer eine offene Laterne hat oder angeleuchtet wird, im Blickfeld und ohne Hecke dazwischen
    let z = null, zd = 9; for (const j of this.gegner(i)) { if (this.t < this.L[j].tot + 0.8 || !(this.L[j].an || this._imLicht(i, j, 0.02))) continue; const o = this.ort(j), d = o.sub(b.pos), l = d.length(), v = (-Math.sin(b.yaw) * d.x - Math.cos(b.yaw) * d.z) / Math.max(l, 0.01); if (l < zd && (v > 0.25 || l < 1.6 || (L.heiss > this.t - 0.4 && L.von === j)) && this._frei(H, this.ort(j))) { z = j; zd = l; } }
    if (z !== c.sieht) { if (z !== null && c.sieht === null) c.seit = this.t + rand(0.35, 0.7) + (1 - this.skill) * 0.4; if (z !== null) { c.sieht = z; c.zuletzt = this._feld(this.ort(z)); } else if (this.t > (c.halt ?? 0)) c.sieht = null; } if (z !== null) { c.halt = this.t + 0.4; c.zuletzt = this._feld(this.ort(z)); }
    if (z !== null && this.t > c.seit) { if (!L.an && this.t - L.seit > 0.4) this.send('klappe', { i, an: true }), L.seit = this.t; const t = leute.head(z, v3()).add(v3(0, -0.35, 0)), e = 0.11 * (1.15 - this.skill); t.x += e * zd * Math.sin(this.t * 1.9 + i); t.y += e * 0.6 * zd * Math.sin(this.t * 2.6 + i * 2); const d = t.sub(S).normalize(); c.d = (c.d ?? d.clone()).lerp(d, 1 - Math.exp(-(3.5 + 4 * this.skill) * dt)).normalize(); const y = Math.atan2(-c.d.x, -c.d.z); let u = y - b.yaw; u = Math.atan2(Math.sin(u), Math.cos(u)); const seit = Math.sin(this.t * 1.3 + i * 2) > 0 ? 1 : -1; this._bgeh(i, dt, b, b.pos.clone().add(v3(Math.cos(b.yaw) * seit, 0, -Math.sin(b.yaw) * seit).multiplyScalar(0.6)).addScaledVector(d.setY(0), zd > 3 ? 0.8 : -0.3), 1.2); b.yaw += u * (1 - Math.exp(-7 * dt)); b.R = { p: S.addScaledVector(c.d, 0.1).add(v3(0, 0.05, 0)), d: c.d.clone(), pose: 'griff' }; return; }
    const hier = this._feld(b.pos); if (hier === c.ziel || this.t > c.w) { c.w = this.t + rand(5, 9); if (c.zuletzt !== undefined && c.zuletzt !== hier && Math.random() < 0.75) { c.ziel = c.zuletzt; c.zuletzt = undefined; } else { const laut = this.gegner(i).filter(j => this.ort(j).distanceTo(b.pos) < 5); c.ziel = laut.length && Math.random() < 0.6 ? this.weg_[this._feld(this.ort(laut[0]))][0] ?? 0 : (Math.random() * N * N) | 0; } }
    if (L.heiss > this.t - 0.3 && this.L[L.von]?.an) { c.ziel = this.weg_[hier][(Math.random() * this.weg_[hier].length) | 0]; if (L.an && Math.random() < dt * 3 * this.skill) this.send('klappe', { i, an: false }); } if (this.t > c.an) { c.an = this.t + (L.an ? rand(2.5, 5) : rand(5, 11)); this.send('klappe', { i, an: !L.an }); }
    this._bgeh(i, dt, b, this._mitte(this._pfad(hier, c.ziel)), L.an ? 1.9 : 1.5); const s = Math.sin(this.t * 1.5 + i * 3) * 0.5; c.d = v3(-Math.sin(b.yaw + s), -0.08, -Math.cos(b.yaw + s)); b.R = { p: S.addScaledVector(c.d, 0.05), d: c.d.clone(), pose: 'griff' }; b.H = { yaw: s * 0.6 };
  }
  weg() { super.weg(); for (let k = 0; k < 4; k++) lamp(k, null); }
}
const P1 = v3(), P2 = v3(), P3 = v3(), P4 = v3(), P5 = v3(), NULL = v3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), LINSE = v3(0, -0.135, -0.145); void W; void make; void point; void zz; void Spiel;
