// Staffellauf mit einem abgerissenen Arm. Beide laufen immer: Einer trägt den Arm und verliert Puste, der andere räumt die Bahn frei, schiebt den Gegnern Särge hin und übernimmt im Lauf.
import { THREE, W, v3, clamp, rand, rig, net, leute, fx, play, make, many, mood, publikum } from '../spiel.js';
import { Lauf } from '../lauf.js';
import { Koerper } from '../gemein.js';
import { sky, plane, ball } from '../../kern/kulisse.js';
import { Batch } from '../../kern/modelle.js';
import { damp } from '../../kern/welt.js';
import { QE, wappen, wechsel, viele, grobe, bin } from './_mgt1.js';

const BR = 2.7, Z0 = 4, LANG = 74, DINGE = [['kiste', 0.42, 0.42], ['fass', 0.36, 0.36], ['sarg', 0.5, 0.5]];
export class Armstaffel extends Lauf {
  static titel = 'Armstaffel'; static form = 'team'; static art = 'Staffellauf'; static runden = 3; static zeit = 45; static musik = 'kirmes'; static guertel = false; static einheit = 'Meter'; static paket = 'mgt1'; static nah = Infinity;
  static text = {
    ziel: 'Bringt den abgerissenen Arm vor den anderen ins Ziel. Ihr lauft beide, aber nur der Arm zählt.',
    links: 'Der Stick gibt die Richtung vor. Schwing beide Arme, dann rennst du.',
    rechts: 'Greif den Arm an deinem Partner, um zu übernehmen. Mit dem Arm in der Hand darfst du Gegner ohrfeigen, dann lassen sie ihren fallen.',
    koerper: 'Wer den Arm trägt, verliert Puste. Die fünf Perlen am Ärmel zeigen, wie viel noch da ist. Wer frei läuft, erholt sich und schiebt Kisten und Särge weg.',
    punkte: 'Es zählen die Meter des Arms. Im Ziel kommt für jede übrige Sekunde einer dazu.', tipp: 'Übergebt im vollen Lauf, das gibt Schwung. Stoß einen Sarg auf die Bahn nebenan, dann bremst er die anderen.' };
  static tasten = [['L', 'stick', 'Laufen'], ['B', 'hand', 'Arme schwingen: rennen'], ['B', 'greif', 'Arm übernehmen, aufheben'], ['B', 'hand', 'Kisten wegstoßen, Gegner schlagen']];
  static film = { ab: 7, folge: true, k: [[2.4, 2.1, -4.2, -0.4, 1.0, 1, 58], [-2.8, 1.9, 2.6, 0.6, 1.1, -3, 60]] };
  tempo = 2.6;

  build() {
    const g = this.root, r = this.rng, n = this.teams.length, B = this.B = n * BR; this.bahn = t => (t - (n - 1) / 2) * BR; this.rang = [0, 2.2, Z0 + 5];
    mood({ sun: [0.5, 0.75, 0.45], shade: 0.52, fog: [0.3, 20, 74, 1] }); g.add(sky({ low: 0.4, top: 0.1, seed: 41, moon: [640, 230, 95] })); const L = LANG + 34, zm = Z0 + 12 - L / 2; for (const [w, d, tx, y, z, ti, to] of [[L * 1.5, L * 1.5, 'gras', -0.04, zm, 5, 0.3], [B + 0.5, LANG + 9, 'erde', 0, Z0 + 4.5 - (LANG + 9) / 2, 3.4, 0.56]]) { const p = plane(w, d, tx, { y, tile: ti, tex: { tone: to } }); p.position.z = z; g.add(p); }
    const b = new Batch(20), S = B / 2 + 0.25; for (let t = 0; t <= n; t++) for (let z = Z0 - 1; z > Z0 - LANG; z -= 1.5) b.put('knochen', this.bahn(t) - BR / 2, 0.02, z, Math.PI / 2, 1.5); // Bahnlinien aus Knochen
    for (const e of [1, -1]) for (let z = Z0 - 5, k = 0; z > Z0 - LANG - 4; z -= 5.2, k++) { if (k % 3 === 2) { b.put(['baum1', 'baum2', 'baum3'][k % 9 / 3 | 0], e * (S + 3.4), 0, z, r.range(0, 6), 1.1); b.put('grab' + (1 + k % 3), e * (S + 1.1), 0, z + 1, -e * 1.4, 1); b.put('fackel', e * (S + 0.7), 0, z - 1.4, 0, 1.2); continue; } b.put('mgt1_tribuene', e * (S + 0.9), 0, z, -e * Math.PI / 2, [1.2, 1, 1]); for (let q = 0; q < 5; q++) { const st = q % 3; b.put('zuschauer' + r.int(0, 3) + '~', e * (S + 1.4 + st * 0.9), 0.55 + st * 0.55, z - 1.9 + q * 0.95, -e * Math.PI / 2 + r.range(-0.25, 0.25), r.range(0.9, 1.05)); } }
    for (const z of [Z0 - 0.4, Z0 - LANG]) { const w = B + 1.6; for (const e of [1, -1]) { b.put('zaunpfeiler', e * w / 2, 0, z, 0, [1.3, 2.2, 1.3]); } b.put('rohr', 0, 4.0, z, 0, [w / 2, 0.9, 0.9]); for (let k = 0; k < n * 3; k++) b.put(k % 3 === 1 ? 'schaedel' : 'knochen', (k - (n * 3 - 1) / 2) * BR / 3, 3.72, z, k % 3 === 1 ? Math.PI : 1.57, k % 3 === 1 ? 1.5 : 1); } b.put('kapelle~', 0, 0, Z0 - LANG - 14, 0, 1.4); b.put('villa~', -B - 12, 0, Z0 - LANG - 4, 0.6, 1);
    this.stufen = b.lod(/knochen|grab/); g.add(this.stufen.group);
    this.teams.forEach((_, t) => { for (const z of [Z0 - 0.4, Z0 - LANG]) { const w = wappen(t, 1.15); w.position.set(this.bahn(t), 3.1, z + 0.12); g.add(w); } }); this.teams.forEach((T, t) => T.forEach((i, k) => this._st(i, v3(this.bahn(t) + (k - (T.length - 1) / 2) * 1.0, 0, Z0 + 1.2), 0)));
    // Der Arm jedes Teams mit fünf Perlen für die Puste
    this.arme = this.teams.map((_, t) => { const m = wechsel('mgt1_arm', 6), P = m.perlen = []; for (let k = 0; k < 5; k++) { const q = new THREE.Object3D(); q.position.set(0, 0.058 - k * 0.0025, 0.105 - k * 0.043); m.add(q); P.push(q); } const K = new Koerper(this, 'arm' + t, m, { r: 0.09, prall: 0.4, reib: 3, roll: false, takt: 9, max: 5, grenze: (p, v) => { const x = this.bahn(t); if (Math.abs(p.x - x) > BR) { p.x = x + Math.sign(p.x - x) * BR; v.x *= -0.4; } } }); K.team = t; return K; });
    this.perlM = many(ball(0.013, 0.98, { glow: true, seg: 8 }).geometry, n * 5, { line: false }); g.add(this.perlM.group);
    // Hindernisse: je Reihe und Bahn zwei Dinge nebeneinander, wer sie nicht wegräumt, schiebt sie mühsam vor sich her
    this.block = []; const S2 = B / 2 - 0.1, reihen = Math.floor((LANG - 14) / 10.5); for (let z = 0; z < reihen; z++) for (let t = 0; t < n; t++) for (let e = 0; e < 2; e++) { const a = (z * 2 + e + (z % 2)) % 3, [id, rad] = DINGE[a], m = new THREE.Object3D(), K = new Koerper(this, 'b' + this.block.length, m, { r: rad, prall: 0, reib: 3.2, roll: false, takt: 8, nurSpiel: true, max: 7, grenze: (p, v) => { if (Math.abs(p.x) > S2 - rad) { p.x = Math.sign(p.x) * (S2 - rad); v.x = 0; } } }); K.hoch = id === 'sarg' ? 0.02 : 0; K.reihe = z; K.bahn = t; K.seite = e ? 1 : -1; K._zeig = () => { m.position.set(K.p.x, 0, K.p.z); m.rotation.y = K.w0 + K.p.x * 0.35; }; K.w0 = id === 'sarg' ? Math.PI / 2 : e; K.art = a; m.visible = false; this.block.push(K); }
    this.blockM = DINGE.map(([id], a) => { const m = viele(id, this.block.filter(K => K.art === a).length || 1, 8); g.add(m.group); return m; });
    this.hudAt = [0, 5.6, Z0 - 10, 0, 2.4]; this.schatten = { r: 44, at: [0, 0, Z0 - 36] };
    this.on('klatsch', d => { const p = v3(...d.p); fx.blood(p, 18, 0.06, 0.02); play('treffer', { at: p, vol: 1 }); play('schrei', { at: p, vol: 0.5, rate: 1.2 }); leute.f[d.j]?.zuck(1); this.wank[d.j] = this.t + 0.9; if (d.j === this.mich) for (const h of rig.hands) h.buzz(1, 220); });
    this.on('wechsel', d => { const s = this.st_[d.t]; s.schwung = d.s ? this.t + 2 : 0; s.gab = this.t; if (d.s) { const p = leute.handAt(d.i, d.h); fx.flash(p, 0.24); play('richtig', { at: p, vol: 0.8 }); if (this.team(this.mich) === d.t) this.ruf('Schwung!', 0.8, 0.14); } else play('wurf', { at: leute.handAt(d.i, d.h), vol: 0.5 }); });
    this.on('ziel', d => { if (this.zielz[d.t]) return; this.zielz[d.t] = Math.max(1, Math.ceil(this.zeit - d.z)); if (!this.erst) this.erst = d.z; const p = v3(this.bahn(d.t), 2.4, Z0 - LANG); play('fanfare', { at: p }); fx.blood(p, 30, 0.07); });
  }
  stellen() { super.stellen(); this.fein_ ??= grobe(this, 2.6); }
  weg() { super.weg(); this.fein_?.(); }
  neu(r) {
    super.neu(r); this.puste = {}; this.pz_ = {}; this.gem = {}; this.wank = {}; this.sw = {}; this.cd = {}; this.hieb = {}; this.zielz = {}; this.erst = 0; this.st_ = this.teams.map(() => ({ schwung: 0, gab: -9 })); for (const i of this.players) { this.puste[i] = 1; this.sw[i] = 0; }
    this.block.forEach((K, k) => { const t = K.bahn, off = 0.25 * Math.sin(k * 2.3 + r * 1.7); K.lege(v3(this.bahn(t) + K.seite * 0.62 + off * 0.3, K.r, Z0 - 10 - K.reihe * 10.5 - off * 2)); }); this.teams.forEach((T, t) => { const i = T[(r - 1) % T.length], K = this.arme[t]; K.lege(this.w(i, 0.3, 1, -0.3)); K.wer = i; K.letzter = i; K.hand = [i, this.main(i)]; });
  }
  boden() { return true; }
  _grenze(n) { const S = this.B / 2 - 0.2; n.x = clamp(n.x, -S, S); n.z = clamp(n.z, Z0 - LANG - 5, Z0 + 2.2); this._prall(this.mich, n); }
  /** Körper gegen Hindernis: man kommt nicht durch und schiebt es langsam */
  _prall(i, p) { for (const K of this.block) { const dx = p.x - K.p.x, dz = p.z - K.p.z, l = Math.hypot(dx, dz), R = K.r + 0.22; if (l >= R || l < 1e-4) continue; const nx = dx / l, nz = dz / l; if (this.running && !(K.schub > this.t)) { K.schub = this.t + 0.16; const f = this.traeger(this.team(i)) === i ? 1.0 : 1.7; K.stoss(i, v3(-nx * f, 0, -nz * f)); if (i === this.mich) { for (const h of rig.hands) h.buzz(0.3, 40); } } p.x = K.p.x + nx * R; p.z = K.p.z + nz * R; } }
  traeger(t) { const h = this.arme[t].hand; return h ? h[0] : -1; }
  weit(t) { return clamp(Z0 - this.arme[t].p.z, 0, LANG); }
  wert(t) { return Math.max(...this.teams[t].map(i => this.points[i])); }
  zeigTeam(t) { return this.zielz?.[t] ? 'Ziel' : `${Math.round(this.wert(t))} m`; }
  fertig() { const f = Object.keys(this.zielz).length; return f === this.teams.length || (f > 0 && this.t > this.erst + 6); }
  immer(dt) {
    super.immer(dt); const auge = W.camera.getWorldPosition(v3()); if (!(this.stT > this.t && this.t > 0.3)) { this.stT = this.t + 0.2; this.stufen.sicht(auge, 90, 0.7, 13); } if (!this.puste) return; if (this.hud) { const z = Math.max(auge.z - 9.5, Z0 - LANG + 3); this.hud.position.z = damp(this.hud.position.z, z, 2.2, dt); }
    for (const m of this.blockM) m.beginn(auge); for (const K of this.block) if (Math.abs(K.p.z - auge.z) < 46) this.blockM[K.art].leg(K.mesh.position, QE(0, K.mesh.rotation.y)); for (const m of this.blockM) m.ende();
    let np = 0; this.arme.forEach((K, t) => { K.mesh.sicht(auge); const i = this.traeger(t), p = i < 0 ? null : this.puste[i]; K.mesh.perlen.forEach((q, k) => { q.an = p !== null && p > k / 5 + 0.02; }); if (K.hand) { const s = K.hand[1]; if (!bin(i)) { K.mesh.quaternion.copy(leute.f[i].bn['hand' + s].getWorldQuaternion(new THREE.Quaternion())); if (this.isBot(i)) { const b = leute.body[i]; K.mesh.rotation.set(0.5, b.yaw, 0, 'YXZ'); } } } else if (this.running) K.mesh.rotation.set(0, K.p.x * 2, 1.5); K.mesh.updateMatrixWorld(true); for (const q of K.mesh.perlen) if (q.an) this.perlM.set(np++, q.matrixWorld); if (this.running && Math.random() < dt * 5) fx.tropfen(K.mesh.localToWorld(v3(0, 0, 0.2)), 0.02); }); this.perlM.nur(np);
    if (this.running) for (const i of this.players) { const tr = this.traeger(this.team(i)) === i; if (!net.runs(i)) this.puste[i] = clamp(this.puste[i] + (tr ? -dt / 7 : dt / 4)); else this.puste[i] = clamp(this.puste[i] + (tr ? -dt / 7.5 * (0.35 + 0.65 * this.sw[i]) : dt / 4)); if (tr && this.puste[i] < 0.25 && Math.random() < dt * 5) fx.smoke(leute.head(i).add(v3(0, -0.1, -0.15)), v3(0, 0.3, -0.5), 0.05, 0.6, 0.9, 0.4); }
  }
  /** Lauftempo in m/s: Schwung der Arme, Puste des Trägers, fliegender Wechsel */
  _tempo(i, s) { const t = this.team(i), tr = this.traeger(t) === i, P = this.puste[i]; let v = tr ? 1.9 + s * (0.9 + 1.5 * Math.min(1, P * 2.2)) : 2.1 + s * 2.1; if (tr && P <= 0) v = 1.5 + s * 0.5; if (this.st_[t].schwung > this.t) v += 1.1; if (this.wank[i] > this.t) v *= 0.25; return v; }
  /** Platz i übernimmt den Arm seines Teams mit Hand s */
  _nimm(i, s, tempo) { const t = this.team(i), K = this.arme[t], alt = this.traeger(t); if (alt === i || this.t < (this.cd['n' + t] ?? 0)) return false; this.cd['n' + t] = this.t + 0.8; K.halt(i, s); this.send('wechsel', { t, i, h: s, s: alt >= 0 && tempo > 2.6 && this.t > this.st_[t].gab + 2.5 ? 1 : 0 }); return true; }
  /** Ohrfeige mit dem Arm: Gegner taumelt und lässt seinen fallen */
  _klatsch(i, j, d) { this.cd['k' + i + j] = this.t + 1.6; const p = leute.head(j).add(v3(0, -0.12, 0)); this.send('klatsch', { i, j, p: [p.x, p.y, p.z].map(x => +x.toFixed(2)) }); this._stoss(j, d.multiplyScalar(3.4)); const t = this.team(j), K = this.arme[t]; if (this.traeger(t) === j) K.stoss(i, v3(d.x * 0.5 + rand(-0.6, 0.6), 2.4, rand(-0.5, 0.9))); }
  _punkte(i) { const t = this.team(i), w = this.weit(t); if (this.zielz[t]) return this.set(i, LANG + this.zielz[t]); if (this.t > this.zeit - 1 || this.t > (this.pz_[i] ?? 0) || this.erst) { this.pz_[i] = this.t + 0.8; this.set(i, Math.round(w * 10) / 10); } if (w >= LANG - 0.05 && this.traeger(t) === i && !(this.gem?.[this.round + '_' + t])) { (this.gem ??= {})[this.round + '_' + t] = 1; this.send('ziel', { t, z: +this.t.toFixed(2) }); } }

  ich(i, dt) {
    const t = this.team(i), K = this.arme[t], tr = this.traeger(t) === i, V = rig.xr ? clamp((Math.min(rig.L.vel.length(), 3) + Math.min(rig.R.vel.length(), 3)) / 2 / 1.25 - 0.12, 0, 1) : rig.keys.has('ShiftLeft') || rig.L.stick.length?.() > 0.3 ? 0.85 : 0.6; this.sw[i] = damp(this.sw[i], V, V > this.sw[i] ? 7 : 2.4, dt); const v = this._tempo(i, this.sw[i]); this.eile(v / this.tempo); if (tr && this.puste[i] < 0.2 && (this.hz_ = (this.hz_ ?? 0) - dt) < 0) { this.hz_ = 0.45; play('herz', { vol: 0.5 }); for (const h of rig.hands) h.buzz(0.4, 60); }
    if (!tr) for (const h of rig.hands) { if (!h.any) continue; const m = K.mesh, a = m.localToWorld(v3(0, 0, 0.18)), b = m.localToWorld(v3(0, 0, -0.42)); const nah = rig.xr ? 0.15 : 0.9; if (Lauf.strecke(h.palm, a, b) < nah && (K.hand || K.p.y < 1.6)) { const g = leute.head(i); const vz = this.vz_ ?? 0; void g; if (this._nimm(i, h.side, vz)) { h.buzz(1, 140); break; } } }
    const z = rig.feet.z; this.vz_ = damp(this.vz_ ?? 0, dt > 0 ? (((this.zAlt ?? z) - z) / dt) : 0, 8, dt); this.zAlt = z;
    // Schlagen und Stoßen mit den eigenen Händen
    for (const h of rig.hands) { const sch = rig.xr ? h.vel.length() : h.down ? 4 : 0, halt = K.hand && K.hand[0] === i && K.hand[1] === h.side; if (sch < 1.5) continue; const spitze = halt ? h.pos.clone().addScaledVector(h.dir, 0.38) : h.palm; if (halt && sch > 2) for (const j of this.gegner(i)) { if (this.t < (this.cd['k' + i + j] ?? 0)) continue; const o = leute.head(j), l = Math.min(Lauf.strecke(o, h.palm, spitze), Lauf.strecke(o.clone().add(v3(0, -0.45, 0)), h.palm, spitze)); if (l < (rig.xr ? 0.27 : 1.0)) { const d = o.sub(rig.head).setY(0).normalize(); h.buzz(1, 160); this._klatsch(i, j, d); } }
      for (const B of this.block) { if (this.t < (B.los ?? 0)) continue; const d = v3(B.p.x - spitze.x, 0, B.p.z - spitze.z); if (d.length() > B.r + (rig.xr ? 0.12 : 0.9) || spitze.y > 1.5) continue; B.los = this.t + 0.35; const r = rig.xr ? h.vel.clone().setY(0) : h.dir.setY(0); if (r.length() < 0.5) continue; r.normalize().multiplyScalar(clamp(sch * 2.6, 4, 7)); B.stoss(i, r); h.buzz(0.9, 90); play('bonk', { at: B.p, vol: 0.8, rate: 0.7 }); fx.puff(B.p.clone().setY(0.1), 5, 0.12, 0.6); } }
    this._punkte(i);
  }
  bot(i, dt, b) {
    const t = this.team(i), K = this.arme[t], tr = this.traeger(t) === i, o = this.partner(i), P = b.pos, c = this.cd['b' + i] ??= { x: 0, t: 0, reak: 0 }, x0 = this.bahn(t); this.sw[i] = damp(this.sw[i], 0.6 + this.skill * 0.4, 3, dt); const v = this._tempo(i, this.sw[i]) * (0.8 + this.skill * 0.1); let z = v3(x0, 0, P.z - 3); if ((c.t -= dt) < 0) { c.t = rand(0.6, 1.4); c.x = rand(-0.4, 0.4); } const ph = this.t * (5 + v * 1.4) + i; b.L = b.R = null; const vor = v3(-Math.sin(b.yaw), 0, -Math.cos(b.yaw)), q = v3(-vor.z, 0, vor.x), H = (e, w) => P.clone().addScaledVector(q, e * 0.27).addScaledVector(vor, 0.16 + 0.24 * w).setY(1.02 + 0.16 * w);
    b.L = { p: H(-1, Math.sin(ph)), d: vor, pose: 'faust' }; b.R = { p: H(1, -Math.sin(ph)), d: vor.clone().add(v3(0, 0.5, 0)), pose: 'faust' }; const op = o >= 0 ? this.ort(o) : null;
    if (tr) { // Träger: durch die Lücke, bei wenig Puste zum Partner hinüberhalten
      const h = this._huerde(P, x0); z.x = h ? this._luecke(P, h, x0) : x0 + c.x; if (op && this.puste[i] < 0.42) { const d = op.clone().sub(P), l = d.length(); if (l < 5) { z.x = op.x + Math.sign(P.x - op.x || 1) * 0.75; if (l < 1.7) { const m = P.clone().lerp(op, 0.5).setY(1.2); b.R = { p: m, d: d.normalize(), pose: 'griff' }; } } }
      for (const j of this.gegner(i)) { const d = this.ort(j).sub(P); if (d.length() < 1.25 && this.t > (this.cd['k' + i + j] ?? 0) && this.t > (c.k ?? 0)) { c.k = this.t + rand(1.6, 3.2); if (Math.random() < 0.25 + this.skill * 0.45) { b.R = { p: P.clone().addScaledVector(d, 0.55).setY(1.35), d, pose: 'griff' }; this._klatsch(i, j, d.setY(0).normalize()); } } }
    } else {
      const los = !K.hand, tz = los ? K.p : op, warte = los ? 0.1 : this.puste[o] < 0.5 && this.puste[i] > 0.6; if (los && tz) { z = tz.clone().setY(0); if (P.distanceTo(z) < 0.75) { b.R = { p: K.p.clone(), d: vor, pose: 'griff' }; if ((c.reak += dt) > 0.35 + (1 - this.skill) * 0.4 && this._nimm(i, 'R', 0)) c.reak = 0; } }
      else if (warte && tz) { z.set(tz.x + (P.x > tz.x ? 0.8 : -0.8), 0, tz.z - 1.6); const d = tz.distanceTo(P); if (d < 1.55) { b.R = { p: K.p.clone(), d: K.p.clone().sub(P).normalize(), pose: 'offen' }; if ((c.reak += dt) > 0.25 + (1 - this.skill) * 0.55 && this._nimm(i, 'R', v)) c.reak = 0; } else c.reak = 0; }
      else { // voraus laufen und räumen: nach außen oder den Nachbarn in die Bahn
        const h = this._huerde(tz ?? P, x0, 13); if (h) { const s = h.p.x > x0 ? -1 : 1; z.set(h.p.x + s * (h.r + 0.3), 0, h.p.z + 0.35); if (P.distanceTo(z) < 0.85 && this.t > (c.s ?? 0)) { c.s = this.t + rand(0.55, 1.0) - this.skill * 0.25; const d = v3(-s, 0, rand(-0.25, 0.15)).normalize(); b.R = b.L = { p: h.p.clone().setY(0.95), d, pose: 'flach' }; h.stoss(i, d.multiplyScalar(rand(4.4, 6.2))); play('bonk', { at: h.p, vol: 0.6, rate: 0.7 }); fx.puff(h.p.clone().setY(0.1), 4, 0.12, 0.6); } } else z.set(x0 + (c.x > 0 ? 0.85 : -0.85), 0, (tz?.z ?? P.z) - 3.4); }
    }
    this._bgeh(i, dt, b, z, v * (z.z > P.z + 0.3 ? 0.7 : 1)); this._prall(i, b.pos); b.pos.x = clamp(b.pos.x, -this.B / 2 + 0.2, this.B / 2 - 0.2); b.pos.z = Math.max(b.pos.z, Z0 - LANG - 4); this._punkte(i);
  }
  /** Nächstes Hindernis in der Bahn vor P */
  _huerde(P, x0, weit = 5) { let b = null, bd = weit; for (const K of this.block) { const d = P.z - K.p.z; if (d > -0.3 && d < bd && Math.abs(K.p.x - x0) < BR / 2 - 0.1 + K.r * 0.3) { bd = d; b = K; } } return b; }
  /** Wo passt man an der Reihe von h vorbei? */
  _luecke(P, h, x0) { let best = P.x, bw = -9; for (let x = x0 - BR * 0.75; x <= x0 + BR * 0.75; x += 0.15) { let f = 1; for (const K of this.block) if (Math.abs(K.p.z - h.p.z) < 1.3) f = Math.min(f, Math.abs(K.p.x - x) - K.r - 0.24); const w = Math.min(f, 0.12) * 6 - Math.abs(x - P.x) * 0.3; if (w > bw && Math.abs(x) < this.B / 2 - 0.25) { bw = w; best = x; } } return best; }
}
void publikum;
