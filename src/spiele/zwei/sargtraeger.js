// Zu zweit einen offenen Sarg durch den Friedhof tragen: Der Vordere geht rückwärts, der Hintere sieht den Weg.
import { THREE, W, v3, clamp, rand, rig, net, leute, fx, play, make, mood } from '../spiel.js';
import { Lauf } from '../lauf.js';
import { plane, sky, block, box, cyl, fest } from '../../kern/kulisse.js';
import { Batch, point } from '../../kern/modelle.js';
import { haelt, kleb, selbst, zeige, nach, bhand, Strick } from './_mgz1.js';

const BR = 4.3, HB = 1.62, G = 1.16, STEH = 0.47, ZIEL = 44.2, GRUFT = [31, 34.4], BEIL = 38.6; // Bahnabstand, halbe Bahn, Griffe vor und hinter der Mitte, Standhöhe, Ziel, Gruft, Pendel
const WEG = [[-3, 0], [4.6, 0], [6.4, -0.8], [7.8, -0.8], [9.8, 0.8], [11.6, 0.8], [13.6, 0], [30, 0], [41, 0], [43, 0.18], [60, 0.18]], HUNDE = [[17.6, -1, 0], [24.4, 1, 0.45], [27.2, -1, 0.1], [41.2, 1, 0.7]], P1 = v3(), P2 = v3();
const hoehe = s => 0.6 * clamp((s - 13.8) / 1.7) * clamp((22.2 - s) / 1.7), kurs = s => { for (let k = 1; k < WEG.length; k++) if (s <= WEG[k][0]) { const [a, x] = WEG[k - 1], [b, y] = WEG[k]; return x + (y - x) * clamp((s - a) / (b - a)); } return 0; };
export class Sargtraeger extends Lauf {
  static titel = 'Sargträger'; static form = 'zwei'; static maxTeams = 4; static art = 'Zusammen'; static runden = 1; static zeit = 100; static musik = 'spuk'; static guertel = false; static paket = 'mgz1'; static einheit = 'Meter'; static nah = Infinity; tempo = 2; stossAn = false;
  static text = {
    ziel: 'Tragt die Leiche über den Friedhof und kippt sie ins offene Grab. Das Team, das sie zuerst beerdigt, gewinnt.',
    links: 'Halte mit jeder Hand einen Griff des Sarges fest. Mit dem Stick gehst du.', rechts: 'Halte den anderen Griff. Mit dem Stick drehst du dich.',
    koerper: 'Im niedrigen Gang musst du dich ducken. Auf den Stufen hebt der Untere und senkt der Obere.', punkte: 'Es zählt, wie weit die Leiche gekommen ist. Unter der Erde zählt sie zehn mehr.',
    tipp: 'Halt den Sarg waagerecht. Fällt sie heraus: abstellen, aufheben und wieder hineinlegen. Der Hintere sieht den Weg, also sag an, wo es langgeht.' };
  static kurs = kurs; static ZIEL = ZIEL; gruft(s) { return s > GRUFT[0] - 1.4 && s < GRUFT[1] + 1.2; }
  static tasten = [['B', 'greif', 'Griffe halten, Leiche aufheben'], ['L', 'stick', 'Gehen'], ['B', 'hand', 'Sarg waagerecht halten'], ['R', 'stick', 'Drehen']];
  static film = { ab: 7, folge: true, k: [[2.3, 2.3, -4.4, -0.2, 0.9, -1.2, 58], [-2.5, 1.9, 1.6, 0.1, 1.0, -2.2, 60]] };

  build() {
    const g = this.root, n = this.teams.length, q = this.rng; this.rund = true; mood({ sun: [0.5, 0.75, 0.35], shade: 0.52, fog: [0.2, 14, 62, 1] }); g.add(sky({ low: 0.3, top: 0.05, seed: 44, moon: [1080, 330, 130], turn: 0.4, clouds: 9 })); const boden = plane(90, 120, 'erde', { tile: 6, tex: { tone: 0.3, seed: 9 } }); boden.position.z = -24; g.add(boden);
    this.X = this.teams.map((_, t) => (t - (n - 1) / 2) * BR); const b = new Batch(16), f = new THREE.Group(); g.add(f); const quader = (w, h, d, x, y, z, tone = 0.62, tex = 'ziegel') => { const m = block(w, h, d, tex, { tile: 2.2, tex: { tone } }); m.position.set(x, y, z); f.add(m); return m; };
    this.X.forEach((x, t) => {
      this.teams[t].forEach((i, k) => this._st(i, v3(x, 0, k ? G + 0.45 : -G - 0.45), k ? 0 : Math.PI)); const p = plane(HB * 2, 52, 'pflaster', { tile: 2.6, tex: { tone: 0.5 }, y: 0.012 }); p.position.set(x, 0.012, -22); g.add(p);
      for (const s of [-1, 1]) { if (s < 0 && t) continue; quader(0.2, 0.3, 52, x + s * (HB + 0.26) + (s > 0 && t < n - 1 ? 0.27 : 0), 0.15, -22, 0.6, 'beton'); }
      for (const [s, o] of [[7.1, -0.8], [10.7, 0.8]]) for (const e of [-1, 1]) { const innen = o + e * 0.62, aussen = e * (HB + 0.1), w = Math.abs(aussen - innen); if (w < 0.1) continue; quader(w, 1.25, 0.3, x + (innen + aussen) / 2, 0.62, -s); quader(w + 0.08, 0.1, 0.42, x + (innen + aussen) / 2, 1.3, -s, 0.7, 'beton'); this.waende.push({ x: x + (innen + aussen) / 2, z: -s, w, d: 0.3 }); for (let k = 0; k < w / 0.24; k++) { const sp = cyl(0.014, 0.3, 0.12, { seg: 5, top: 0.002 }); sp.position.set(x + Math.min(innen, aussen) + 0.12 + k * 0.24, 1.48, -s); f.add(sp); } b.put('schaedel', x + innen - e * 0.02 + e * 0.12, 1.44, -s, e * 0.4, 1.1); }
      for (let k = 0; k < 3; k++) { quader(HB * 2, 0.2, 8.4 - 0.0 - k * 1.13, x, 0.1 + k * 0.2, -18, 0.66 + k * 0.04, 'beton'); }
      for (const s of GRUFT) b.put('mgz1_gruft', x, 0, -s, 0, 1); quader(3.0, 0.16, 3.2, x, 1.44, -(GRUFT[0] + GRUFT[1]) / 2, 0.45, 'beton'); for (const e of [-1, 1]) { quader(0.4, 1.4, 3.1, x + e * 1.48, 0.7, -(GRUFT[0] + GRUFT[1]) / 2, 0.4); this.waende.push({ x: x + e * 1.5, z: -(GRUFT[0] + GRUFT[1]) / 2, w: 0.5, d: 3.9 }); }
      for (const e of [-1, 1]) { const m = cyl(0.1, 4.4, 0.14, { seg: 8 }); m.position.set(x + e * (HB + 0.14), 2.2, -BEIL); f.add(m); } const quer = cyl(0.09, HB * 2 + 0.7, 0.14, { seg: 8 }); quer.rotation.z = Math.PI / 2; quer.position.set(x, 4.3, -BEIL); f.add(quer);
      const loch = box(0.95, 0.02, 2.3, 0.02, { line: 0 }); loch.position.set(x + 1.12, 0.022, -ZIEL); f.add(loch); this.waende.push({ x: x + 1.2, z: -ZIEL, w: 0.9, d: 2.2 }); for (const [dx, dz, w, d] of [[-0.52, 0, 0.12, 2.5], [0.52, 0, 0.12, 2.5], [0, 1.2, 1.1, 0.12], [0, -1.2, 1.1, 0.12]]) { const m = box(w, 0.09, d, 0.2); m.position.set(x + 1.12 + dx, 0.05, -ZIEL + dz); f.add(m); } b.put('grab2', x + 1.12, 0, -ZIEL - 1.75, 0, 0.9); b.put('erdhaufen', x - 1.35, 0, -ZIEL - 1.2, 0.5, 0.9); b.put('kerzen', x + 0.45, 0, -ZIEL - 1.5, 1);
    });
    const R = this.X[n - 1] + BR / 2 + 0.9; for (let k = 0; k < 15; k++) for (const e of [-1, 1]) { const z = 2 - k * 3.4 + q.range(-0.6, 0.6); b.put(['grab1', 'grab2', 'grab3', 'grab2'][q.int(0, 3)], e * (R + q.range(0.2, 0.9)), 0, z, -e * 0.5 + q.range(-0.3, 0.3)); if (k % 3 === 1) b.put('laterne', e * (R - 0.25), 0, z + 1.5, e > 0 ? Math.PI : 0); if (k % 4 === 2) b.put(['zuschauer0', 'zuschauer1', 'zuschauer3', 'zuschauer2'][q.int(0, 3)], e * (R + 1.6), 0, z + 1, -e * 1.4); if (k % 5 === 0) b.put(['baum1', 'baum2', 'baum3'][k % 3], e * (R + 3.4 + q.range(0, 2)), 0, z, q.range(0, 6), 1.15); }
    for (const [e, z] of [[-1, -9], [1, -26], [-1, -37]]) b.put('fratzenbaum', e * (R + 5.5), 0, z, -e * 1.3, 0.9); b.put('kapelle', 0, 0, -59, 0, 1.2); b.put('tor', 0, 0, -49.5, 0, 1); b.put('villa', -24, 0, -52, 0.6, 0.9); b.put('statue', R + 1.4, 0, -44, -1.2); b.put('vogelscheuche', -R - 1.6, 0, -20, 1.2); b.put('kutsche', 0.4, 0, 9.5, 1.35, 1.1); b.put('haus2', -9, 0, 19, 2.8, 1.2); b.put('villa', 9, 0, 27, 3.5, 0.8); b.put('fratzenbaum', 8.5, 0, 12, 3.6, 0.9); for (let k = 0; k < 8; k++) { const x = (k - 3.5) * 1.35, l = k % 4; b.put('zuschauer' + l, x, 0, 6.2 + Math.abs(x) * 0.22, Math.PI + x * 0.05); if (k % 2) b.put('grab' + (1 + k % 3), x * 2.1, 0, 12.5 + l, 3.1); } for (const e of [-1, 1]) { b.put('laterne', e * R, 0, 5.4, 1.6); b.put('baum' + (e > 0 ? 1 : 3), e * (R + 3), 0, 10, 2, 1.2); } g.add(b.build()); fest(f);
    this.hunde = this.X.map(x => HUNDE.map(([s, e, ph]) => { const h = new THREE.Group(), m = make('mgz1_hund'), k = make('mgz1_hundkiefer'); k.position.copy(point('mgz1_hund', 'kiefer')); m.add(k); h.add(m); g.add(h); const pf = cyl(0.05, 0.5, 0.12, { seg: 6 }); pf.position.set(x + e * (HB - 0.02), 0.25 + hoehe(s), -s + 0.45); f.add(pf); m.userData.noShadow = true; return { h, m, k, s, e, ph, x }; })); this.leinen = new Strick(g, n * HUNDE.length * 5, 0.5); fest(f);
    this.beile = this.X.map((x, t) => { const p = new THREE.Group(), m = make('riesenbeil'); m.scale.setScalar(0.36); m.position.y = -3.55; m.rotation.y = 0; p.add(m); p.position.set(x, 4.3, -BEIL); p.userData.t = t; g.add(p); return p; });
    this.Q = this.X.map((x, t) => { const S = make('mgz1_bahre'), L = make('mgz1_leiche'); for (const m of [S, L]) m.userData.noShadow = true; g.add(S, L); return { t, x, S, L, E: [v3(), v3()], halt: [false, false], roll: 0, ort: v3(), von: v3(), qv: new THREE.Quaternion() }; });
    this.schatten = { r: 27, at: [0, 0, -22] }; this.hudAt = [0, 3.1, -8, 0, 1.05];
    this.on('lei', d => { const s = this.Q[d.t]; if (net.runs(this.teams[d.t][0])) return; s.zu = d.u; s.zw = d.w; if (d.p && !s.halt[0] && !s.halt[1]) { s.E[0].set(...d.p[0]); s.E[1].set(...d.p[1]); } });
    this.on('faellt', d => this._faellt(d)); this.on('nimm', d => { const s = this.Q[d.t]; if (s.wo !== 'liegt') return; s.wo = 'hand'; s.wer = d.i; s.seite = d.s; play('platsch', { at: s.ort, vol: 0.5 }); }); this.on('leg', d => { const s = this.Q[d.t]; if (s.wo !== 'hand') return; if (d.rein) { s.wo = 'drin'; s.u = s.w = s.vu = s.vw = 0; s.kante = 0; s.schutz = this.t + 1; play('bonk', { at: s.S.position, vol: 0.6, rate: 0.7 }); } else { s.wo = 'liegt'; s.ort.set(d.p[0], hoehe(-d.p[1]), d.p[1]); s.dreh = d.y; } });
    this.on('biss', d => { const s = this.Q[d.t], p = s.S.position.clone(); s.riss = { e: d.e, bis: this.t + 0.55 }; if (d.a === 'hund') { play('hacken', { at: p, vol: 0.7, rate: 1.2 }); fx.blood(p.setY(p.y + 0.2), 9, 0.035); } else { play('metall', { at: p, vol: 0.8 }); fx.sparks(p, 10, 0.025); } if (this.teams[d.t].includes(this.mich)) for (const h of rig.hands) h.buzz(0.9, 240); });
  }
  neu() { super.neu(); for (const s of this.Q) { Object.assign(s, { wo: 'drin', u: 0, w: 0, vu: 0, vw: 0, zu: 0, zw: 0, kante: 0, riss: null, best: 0, schutz: 0, wer: -1, dreh: 0, roll: 0, acc: v3(), vm: v3(), alt: null, dran: {} }); s.E[0].set(s.x, STEH + 0.1, -G); s.E[1].set(s.x, STEH + 0.1, G); s.halt = [false, false]; } this.cd = {}; for (const h of rig.hands) h.traegt = false; }
  // --- Sarg ---
  /** Hände des Platzes am Griffpaar: Mitte und Neigung, oder null */
  _ende(s, k) {
    const i = this.teams[s.t][k], E = s.E[k]; let p = null, m = null; for (const d of ['L', 'R']) { if (!haelt(i, d) || (s.wo === 'hand' && s.wer === i && s.seite === d)) continue; const q = selbst(i) ? (rig[d].traegt ? rig[d].palm : null) : leute.handAt(i, d, v3()); if (!q || Math.hypot(q.x - E.x, q.z - E.z) > 0.95 || Math.abs(q.y - E.y) > 1) continue; if ((d === 'R') === (k === 1)) p = q; else m = q; }
    if (!p && !m) return null; if (p && m) { const c = p.clone().add(m).multiplyScalar(0.5); return { c, roll: Math.atan2(p.y - m.y, 0.48) }; } const c = (p ?? m).clone(); c.y -= 0.12; return { c, roll: p ? 0.42 : -0.42, eins: true };
  }
  _sarg(s, dt) {
    const e = 1 - Math.exp(-16 * dt), H = [this._ende(s, 0), this._ende(s, 1)]; let r = 0, n = 0; for (const k of [0, 1]) { s.halt[k] = !!H[k]; const E = s.E[k]; if (H[k]) { E.lerp(H[k].c, e); r += H[k].roll; n++; } else { const b = hoehe(-E.z) + STEH + 0.1; E.y += (b - E.y) * (1 - Math.exp(-7 * dt)); } }
    P1.copy(s.E[1]).sub(s.E[0]); const l = Math.hypot(P1.x, P1.z) || 1; if (Math.abs(l - 2 * G) > 0.01) { const f = (l - 2 * G) / l * (s.halt[0] === s.halt[1] ? 0.5 : 1); if (s.halt[0] || !s.halt[1]) { if (!s.halt[1] || s.halt[0] === s.halt[1]) { s.E[1].x -= P1.x * f; s.E[1].z -= P1.z * f; } } if (s.halt[1] || !s.halt[0]) { if (!s.halt[0] || s.halt[0] === s.halt[1]) { s.E[0].x += P1.x * f; s.E[0].z += P1.z * f; } } }
    s.roll += ((n ? r / n : 0) - s.roll) * (1 - Math.exp(-12 * dt)); s.steig = (s.E[1].y - s.E[0].y) / (2 * G); const S = s.S; S.position.copy(s.E[0]).add(s.E[1]).multiplyScalar(0.5); const yaw = Math.atan2(s.E[1].x - s.E[0].x, s.E[1].z - s.E[0].z); S.rotation.set(-Math.asin(clamp(s.steig, -0.9, 0.9)), yaw, s.roll, 'YXZ'); S.position.add(P1.set(0, -0.1, 0).applyQuaternion(S.quaternion)); S.updateMatrixWorld(true); s.yaw = yaw; s.s = -S.position.z;
  }
  /** Die Leiche rutscht. Rechnet nur das Gerät des Ersten im Team. */
  _rutsch(s, dt) {
    const T = this.teams[s.t]; if (!net.runs(T[0])) { s.u = nach(s.u, s.zu, 12, dt); s.w = nach(s.w, s.zw, 12, dt); return; }
    if (s.wo === 'drin') {
      if (s.alt && dt > 0) { P1.copy(s.S.position).sub(s.alt).divideScalar(dt); P2.copy(P1).sub(s.vm).divideScalar(dt); s.vm.lerp(P1, 1 - Math.exp(-7 * dt)); s.acc.lerp(P2.clampLength(0, 6), 1 - Math.exp(-6 * dt)); } s.alt = (s.alt ?? v3()).copy(s.S.position); const r = s.riss && s.riss.bis > this.t ? s.riss.e * 4.4 : 0, reib = (a, v) => Math.abs(v) < 0.02 && Math.abs(a) < 0.55 ? 0 : a - Math.sign(v || a) * 0.45;
      const au = reib(-6.2 * Math.sin(s.steig) - s.acc.z * 0.16, s.vu), aw = reib(-6.2 * Math.sin(s.roll) + r - s.acc.x * 0.16, s.vw); s.vu = (s.vu + au * dt) * Math.exp(-2.2 * dt); s.vw = (s.vw + aw * dt) * Math.exp(-2.2 * dt); s.u += s.vu * dt; s.w += s.vw * dt;
      const ku = Math.abs(s.u) > 0.15, kw = Math.abs(s.w) > 0.12; if (ku) { s.u = Math.sign(s.u) * 0.15; if (s.vu * s.u > 0) s.vu *= 0.5; } if (kw) { s.w = Math.sign(s.w) * 0.12; if (s.vw * s.w > 0) s.vw *= 0.5; } const druck = Math.max(ku ? au * Math.sign(s.u) - 0.55 : 0, kw ? aw * Math.sign(s.w) - 0.55 : 0); s.kante = clamp(s.kante + (druck > 0 ? dt * (1 + druck * 0.6) : -dt * 1.6), 0, 1); if (s.schutz > this.t) s.kante = 0;
      if (s.kante > 0.5) { const e = kw && Math.abs(aw) >= Math.abs(au) * 0.8 ? Math.sign(s.w) : 0, a = e ? 0 : Math.sign(s.u), q = s.S.localToWorld(v3(e * 0.85, 0, a * 1.5)); q.x = clamp(q.x, s.x - HB + 0.3, s.x + HB - 0.3); s.kante = 0; const grab = e !== 0 && Math.abs(s.s - ZIEL) < 1.35 && q.x > s.x + 0.45; if (grab) q.set(s.x + 1.12, 0, -ZIEL); s.wo = 'wartet'; this.send('faellt', { t: s.t, p: [+q.x.toFixed(2), +q.z.toFixed(2)], g: grab }); return; }
      s.best = Math.max(s.best, Math.min(ZIEL, s.s)); this.set(T[0], Math.floor(Math.max(0, s.best)));
    }
    if (net.active && (s.takt = (s.takt ?? 0) - dt) < 0) { s.takt = 0.12; const z = x => +x.toFixed(2); this.send('lei', { t: s.t, u: z(s.u), w: z(s.w), p: s.halt[0] || s.halt[1] ? null : s.E.map(e => [z(e.x), z(e.y), z(e.z)]) }); }
  }
  _faellt(d) {
    const s = this.Q[d.t]; s.von.copy(s.L.position); s.qv.copy(s.L.quaternion); s.ort.set(d.p[0], d.g ? -0.55 : hoehe(-d.p[1]), d.p[1]); s.wo = 'flug'; s.fl = 0; s.nach = d.g ? 'grab' : 'liegt'; s.dreh = d.g ? 0 : s.yaw + rand(-0.4, 0.4); s.riss = null; play('ohh', { at: s.ort, vol: 0.6 }); if (d.g) { if (this.running && net.runs(this.teams[d.t][0])) { this.set(this.teams[d.t][0], ZIEL + 10 | 0); this.sieg(d.t); } fx.word('Beerdigt', s.ort.clone().setY(1.7), 0.2, { life: 2 }); play('glocke', { at: s.ort, vol: 0.9 }); } else { fx.word('Sie ist weg', s.S.position.clone().setY(1.75), 0.12, { life: 1.3 }); if (this.teams[d.t].includes(this.mich)) for (const h of rig.hands) h.buzz(0.8, 200); }
  }
  _leiche(s, dt) {
    const L = s.L; if (s.wo === 'drin' || s.wo === 'wartet') { L.quaternion.copy(s.S.quaternion); L.position.copy(s.S.localToWorld(P1.set(s.w, 0.02 + (s.kante > 0 ? s.kante * 0.12 : 0), s.u))); if (Math.random() < dt * 0.7) fx.tropfen(s.S.localToWorld(P1.set(0.2, -0.03, 0.2)), hoehe(s.s) + 0.02); }
    else if (s.wo === 'flug') { s.fl += dt / 0.55; const k = Math.min(1, s.fl); L.position.lerpVectors(s.von, s.ort, k); L.position.y += Math.sin(k * Math.PI) * 0.35; Q1.setFromEuler(EU.set(0, s.dreh, 0)); L.quaternion.slerpQuaternions(s.qv, Q1, k); if (k >= 1) { s.wo = s.nach; play('platsch', { at: s.ort, vol: 0.7, rate: 0.7 }); fx.blood(s.ort.clone().add(v3(0, 0.2, 0)), 16, 0.05, s.ort.y + 0.02); if (s.wo === 'grab') fx.puff(s.ort.clone().setY(0.2), 14, 0.16, 0.3); } }
    else if (s.wo === 'hand') { const h = selbst(s.wer) ? rig[s.seite].palm : leute.handAt(s.wer, s.seite, P1), f = this.ort(s.wer).sub(h).setY(0), a = f.lengthSq() > 0.01 ? Math.atan2(-f.x, -f.z) + Math.PI : 0, bo = hoehe(-h.z), st = clamp((h.y - bo - 0.1) / 1.2, 0, 0.9); L.rotation.set(Math.asin(st), a + 1.2, 0, 'YXZ'); L.position.copy(h).add(P2.set(0, -0.1, 0.5).applyQuaternion(L.quaternion)); s.ort.copy(L.position); s.dreh = a + 1.2; }
    else { L.position.copy(s.ort); L.rotation.set(0, s.dreh, 0); }
  }
  /** Ausfall eines Hundes: 0 liegt am Rand, 1 mitten auf dem Weg */
  _sprung(h) { const k = ((this.t / 3.1 + h.ph) % 1 + 1) % 1; return k < 0.62 ? 0 : k < 0.7 ? -0.12 * (k - 0.62) / 0.08 : k < 0.78 ? -0.12 + 1.12 * ((k - 0.7) / 0.08) ** 0.8 : k < 0.86 ? 1 : 1 - (k - 0.86) / 0.14; }
  _pendel(t) { return Math.sin(this.t * 1.85 + t * 0) * 0.62; }
  immer(dt) {
    super.immer(dt); const S = this.Q; if (S[0].wo === undefined) return;
    for (const s of S) { this._sarg(s, dt); if (this.running) this._rutsch(s, dt); this._leiche(s, dt); }
    let q = 0; this.hunde.forEach((H, t) => H.forEach(h => { const f = this._sprung(h), y0 = hoehe(h.s), x = h.x + h.e * (HB - 0.05 - 1.02 * Math.max(0, f)); h.h.position.set(x, y0 + Math.sin(clamp(f) * Math.PI) * 0.26, -h.s); h.h.rotation.set(-0.35 * clamp(f) * (f < 1 ? 1 : 0.3), -h.e * Math.PI / 2, 0, 'YXZ'); h.k.rotation.x = 0.1 + 0.6 * clamp(f + 0.15) + (f <= 0 ? 0.08 * Math.sin(this.t * 9 + h.s) : 0); if (f > 0.5 && !h.laut) { h.laut = true; play('zug', { at: h.h.position, vol: 0.35, rate: 2.1 }); } else if (f <= 0) h.laut = false;
      const a = P1.set(h.x + h.e * (HB - 0.02), y0 + 0.4, -h.s + 0.45), b = h.m.localToWorld(P2.copy(point('mgz1_hund', 'kette'))); this.leinen.bogen(q, 5, a.clone(), b.clone(), 1.25, 0.012, y0 + 0.03); q += 5;
      const s = S[t]; if (this.running && f > 0.7 && s.wo === 'drin' && net.runs(this.teams[t][0]) && (s.dran[h.s] ?? -9) < this.t - 2 && Math.abs(s.s - h.s) < 1.3 && Math.abs(s.S.position.x - (x - h.e * 0.55)) < 0.42) { s.dran[h.s] = this.t; this.send('biss', { t, e: h.e, a: 'hund' }); } }));
    this.beile.forEach((b, t) => { const w = this._pendel(t); b.rotation.z = w; const x = this.X[t] + Math.sin(w) * 3.5, s = S[t], v = Math.cos(this.t * 1.85); if (Math.abs(w) < 0.08 && !b.laut) { b.laut = true; play('wurf', { at: b.position.clone().setY(1), vol: 0.5, rate: 0.6 }); } else if (Math.abs(w) > 0.3) b.laut = false; if (this.running && s.wo === 'drin' && net.runs(this.teams[t][0]) && (s.dran.beil ?? -9) < this.t - 1.2 && Math.abs(s.s - BEIL) < 1.15 && Math.abs(s.S.position.x - x) < 0.5) { s.dran.beil = this.t; this.send('biss', { t, e: Math.sign(v), a: 'beil' }); } });
    const me = net.mySlot(), t = this.team(me); if (this.hud && t !== undefined) { const k = this.teams[t].indexOf(me), z = -S[t].s + (k ? -8.6 : 8.6); this.hud.position.set(this.X[t] + (k ? -0.9 : 0.9), 3.35, nach(this.hud.position.z, z, 1.6, dt)); this.hud.rotation.y = k ? 0 : Math.PI; }
  }
  // --- Gehen ---
  _hier(i) { const p = leute.head(i, v3()); p.y = 0; return p; }
  /** Grenzen eines Trägers: Bahn, Mauern, Gruft und die Länge des Sarges */
  _bleib(i, n, alt, kopf) {
    const t = this.team(i), k = this.teams[t].indexOf(i), s = this.Q[t], x = this.X[t]; this._waende(n, 0.26); n.x = clamp(n.x, x - HB + 0.12, x + HB - 0.12); n.z = clamp(n.z, -48, 3.2);
    if (s.halt[k]) { const o = s.E[1 - k], dx = n.x - o.x, dz = n.z - o.z, l = Math.hypot(dx, dz) || 1, L = clamp(l, 2 * G + 0.2, 2 * G + 0.66); n.x = o.x + dx / l * L; n.z = o.z + dz / l * L; this._waende(n, 0.26); } const c = -n.z; if (kopf > 1.4 && c > GRUFT[0] - 0.45 && c < GRUFT[1] + 0.45) { const a = -alt.z; if (a <= GRUFT[0] - 0.4) n.z = -(GRUFT[0] - 0.46); else if (a >= GRUFT[1] + 0.4) n.z = -(GRUFT[1] + 0.46); else n.z = alt.z + (n.z - alt.z) * 0.15; if ((this.stirn ?? 0) < this.t && i === this.mich) { this.stirn = this.t + 1.6; this.ruf('Ducken!', 0.9, 0.18); play('bonk', { vol: 0.6 }); for (const h of rig.hands) h.buzz(0.7, 90); } }
    return n;
  }
  _grenze(n) { const i = this.mich; if (i < 0 || !this.Q[0].wo) return; this._bleib(i, n, rig.feet, rig.head.y - rig.position.y); n.y = nach(rig.position.y, hoehe(-n.z), 9, W.dt); }
  zeig(v) { return Math.round(v) + ' m'; }
  ende() { for (const h of rig.hands) { h.traegt = false; h.pose = null; } }
  ich(i, dt) {
    const t = this.team(i), k = this.teams[t].indexOf(i), s = this.Q[t], S = s.S; this.eile(s.halt[k] && !s.halt[1 - k] ? 0.5 : s.wo === 'hand' && s.wer === i ? 0.7 : 1);
    for (const h of rig.hands) {
      const e = (h.side === 'R') === (k === 1) ? 1 : -1, g = S.localToWorld(v3(e * 0.24, 0.1, k ? 1.16 : -1.16)); if (!rig.xr && h.any) { h.pos.copy(g).add(v3(0, 0.05, 0)); } if (!h.any) { if (s.wo === 'hand' && s.wer === i && s.seite === h.side && h.anyUp) this._ablegen(s, h.palm); h.traegt = false; if (h.pose === 'griff') h.pose = null; continue; }
      if (h.anyDown) { const p = h.palm; if (s.wo === 'liegt' && Math.hypot(p.x - s.ort.x, p.z - s.ort.z) < 0.85 && p.y < hoehe(-p.z) + 1.15 && !(Math.hypot(p.x - g.x, p.z - g.z) < 0.25)) { this.send('nimm', { t, i, s: h.side }); h.buzz(0.6, 80); h.pose = 'griff'; continue; } if (Math.hypot(p.x - g.x, p.z - g.z) < 0.32 && Math.abs(p.y - g.y) < 0.6) { h.traegt = true; h.buzz(0.5, 40); } }
      if (!h.traegt) continue; if (Math.hypot(h.palm.x - g.x, h.palm.z - g.z) > 0.85) { h.traegt = false; h.pose = null; continue; } h.pose = 'griff'; kleb(h, g, zeige(v3(0, 0.05, k ? -1 : 1).applyAxisAngle(v3(0, 1, 0), s.yaw))); if (s.kante > 0.08) h.buzz(0.3 + s.kante * 0.6, 25);
    } void dt;
  }
  _ablegen(s, p) { const S = s.S.position, c = Math.cos(s.yaw), q = Math.sin(s.yaw), dx = p.x - S.x, dz = p.z - S.z, quer = Math.abs(dx * c - dz * q), lang = Math.abs(dx * q + dz * c), rein = quer < 0.62 && lang < 1.15; this.send('leg', { t: s.t, rein, p: [+p.x.toFixed(2), +p.z.toFixed(2)], y: +s.dreh.toFixed(2) }); }
  bot(i, dt, b) {
    const t = this.team(i), T = this.teams[t], k = T.indexOf(i), j = T[1 - k], s = this.Q[t], c = this.cd[i] ??= { p: rand(3, 6), e: 0, bald: 0, hund: {}, warte: 0 }, r = k ? 1 : -1, V = 0.92 + this.skill * 0.33, alt = b.pos.clone(), mensch = !net.isBot(j); b.H = { x: 0, y: 0 }; let ziel, tempo = V; const da = -b.pos.z;
    const zumGriff = s.E[k].clone().add(v3(Math.sin(s.yaw) * r * 0.45, 0, Math.cos(s.yaw) * r * 0.45)).setY(0); b.yaw = s.yaw + (k ? 0 : Math.PI);
    if (s.wo === 'liegt' || s.wo === 'hand' || s.wo === 'flug') {
      // Einer holt die Leiche, der andere wartet am Griff
      c.seit = (c.seit ?? 0) + dt; const nah = q => this._hier(q).distanceTo(P1.copy(s.ort).setY(0)), holt = s.wo === 'hand' ? s.wer === i : mensch ? c.seit > 1.6 : nah(i) < nah(j) || (nah(i) === nah(j) && !k); if (!holt) { ziel = zumGriff; b.L = b.R = null; }
      else if (s.wo === 'hand') { const e = Math.sign(b.pos.x - s.S.position.x) || 1; ziel = s.S.position.clone().add(v3(e * 0.62, 0, 0)).setY(0); b.R = bhand(b.pos.clone().add(v3(-e * 0.35, 0.95, 0)), v3(-e, -0.2, 0)); b.L = null; if (b.pos.distanceTo(ziel.clone().setY(b.pos.y)) < 0.25) { this._ablegen(s, b.pos.clone().add(v3(-e * 0.45, 1, 0))); c.seit = 0; } }
      else { ziel = s.ort.clone().setY(0); const d = ziel.clone().sub(b.pos).setY(0), l = d.length(); if (l > 0.1) ziel.addScaledVector(d, -0.45 / l); if (l < 0.62 && s.wo === 'liegt') { b.H = { x: 0, y: -0.55, z: -0.25, pitch: -0.9 }; b.R = bhand(s.ort.clone().add(v3(0, 0.3, 0)), v3(0, -1, -0.2)); if ((c.buck = (c.buck ?? 0) + dt) > 0.55) { c.buck = 0; this.send('nimm', { t, i, s: 'R' }); } } else b.R = b.L = null; b.yaw = Math.atan2(-d.x, -d.z); }
      this._bgeh(i, dt, b, ziel, 1.9); b.pos.y = hoehe(-b.pos.z); b.pos.x = clamp(b.pos.x, s.x - HB + 0.12, s.x + HB - 0.12); return;
    }
    c.seit = 0; const amGriff = s.halt[k] || b.pos.clone().setY(0).distanceTo(zumGriff) < 0.4; if (!amGriff || s.wo === 'grab') { this._bgeh(i, dt, b, zumGriff, 1.9); b.yaw = s.yaw + (k ? 0 : Math.PI); b.pos.y = hoehe(-b.pos.z); b.L = b.R = null; if (s.wo === 'grab') b.gest = 'jubel'; return; }
    // Tragen: Kurs halten, dem Hund ausweichen, vor dem Pendel warten
    const ich = da, er = -this._hier(j).z, vorn = k ? er : ich, abst = 2 * G + 0.9, soll = k ? er - abst : er + abst; let ss = s.halt[1 - k] ? Math.min(ich + 0.7, soll + (k ? 0.5 : 0.42)) : ich; const bw = BEIL - 1.55; if (vorn < bw + 0.5 && vorn > bw - 0.4 && ((c.mut ??= Math.random() > 0.4 + this.skill * 0.6) === false)) { const p1 = Math.sin((this.t + 0.95) * 1.85) * 0.62; if (Math.abs(p1) < 0.42) ss = Math.min(ss, ich); } const mitte = s.s, amZiel = mitte > ZIEL - 0.25; if (amZiel) ss = ich - (mitte - ZIEL) * 1; if (!k && ss > ZIEL + 2.4) ss = ZIEL + 2.4;
    let x = kurs(ss); for (const [hs, e] of HUNDE) if (Math.abs(ss - hs) < 2.6) { c.hund[hs] ??= Math.random() < this.skill; if (c.hund[hs]) x = -e * 0.62; } ziel = v3(s.x + x, 0, -ss); this._bgeh(i, dt, b, ziel, tempo); this._bleib(i, b.pos, alt, 1); b.pos.y = hoehe(-b.pos.z); b.yaw = s.yaw + (k ? 0 : Math.PI);
    const ho = hoehe(-b.pos.z), hj = hoehe(er), gruft = da > GRUFT[0] - 1.4 && da < GRUFT[1] + 1.2, mj = gruft || (er > GRUFT[0] - 1.4 && er < GRUFT[1] + 1.2); if (gruft) b.H.y = -0.42; c.h = nach(c.h ?? 0.92, clamp((ho + hj) / 2 + (mj ? 0.76 : 0.93) - ho, 0.6, 1.36), 2.4 + this.skill * 4, dt); let y = ho + c.h;
    if ((c.p -= dt) < 0) { c.p = rand(3.5, 8); if (Math.random() < 1.05 - this.skill) { c.e = rand(0.5, 0.95); c.eh = (Math.random() < 0.5 ? -1 : 1) * rand(0.18, 0.28); } } let kipp = clamp((s.w * 1.4 + s.vw * 0.5) * (0.4 + this.skill), -0.16, 0.16); if (s.riss && s.riss.bis > this.t && s.riss.bis - this.t < 0.42) kipp += s.riss.e * 0.16 * this.skill; if ((c.e -= dt) > 0) kipp = c.eh; if (amZiel) kipp = -0.26; const dy = y + clamp(-(s.u * r) * 0.35, -0.08, 0.08);
    const vor = v3(0, 0, -r).applyAxisAngle(v3(0, 1, 0), s.yaw), quer = v3(1, 0, 0).applyAxisAngle(v3(0, 1, 0), s.yaw), m = b.pos.clone().setY(dy).addScaledVector(vor, 0.45), po = m.clone().addScaledVector(quer, 0.24), ne = m.clone().addScaledVector(quer, -0.24); po.y += kipp / 2; ne.y -= kipp / 2; const d = vor.clone().setY(0.05); b.speed = 20; b[k ? 'R' : 'L'] = bhand(po, d); b[k ? 'L' : 'R'] = bhand(ne, d); b.H.yaw = k ? 0 : Math.sin(this.t * 0.9) > 0.4 ? 0.9 : 0; b.H.pitch = k ? -0.12 : -0.2;
  }
}
const Q1 = new THREE.Quaternion(), EU = new THREE.Euler();
