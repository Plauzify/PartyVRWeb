// Flippern mit Augäpfeln: Jeder an seinem Tisch, ein Treffer in den Rachen spuckt den Ball auf den Tisch des Führenden.
import { Spiel, THREE, W, v3, clamp, rand, rig, net, leute, fx, play, make, many, mood, lamp } from '../spiel.js';
import { room, box, fest } from '../../kern/kulisse.js';
import { Batch } from '../../kern/modelle.js';
import { stueck, pendel, hoch, rund, takt } from './_mga3.js';

const B = 0.42, RB = 0.026, G = 1.35, NEIG = 0.244, PIV = 0.19, PV = 0.178, LF = 0.15, RUHE = -0.5, HOCH = 0.6, PILZE = [[0, 0.98], [-0.15, 0.76], [0.15, 0.76]], MAUL = [-0.27, 0.27];
const spiegeln = P => [...P, ...P.map(([a, b, c, d]) => [-a, b, -c, d])], WAND = spiegeln([[0.41, 0.44, 0.4, 0.36], [0.4, 0.36, 0.2, 0.185], [0.42, 1.1, 0.38, 1.24], [0.38, 1.24, 0.25, 1.33], [0.32, 0.62, 0.3, 0.48], [0.3, 0.48, 0.21, 0.37], [0.21, 0.37, 0.32, 0.46], [0.32, 0.46, 0.32, 0.62]]);
const M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), A = v3(), C = v3(), EINS = v3(1, 1, 1);
export class Flipperhoelle extends Spiel {
  static titel = 'Flipperhölle'; static art = 'Flippern'; static runden = 1; static zeit = 80; static musik = 'kirmes'; static guertel = false; static paket = 'mga3';
  static text = {
    ziel: 'Halte die Augäpfel mit den Knochenfingern im Spiel und sammle mehr Punkte als die anderen.', links: 'Die Zeigefingertaste hebt den linken Knochenfinger. Halten lässt ihn oben, dann rollt der Ball auf ihm aus.', rechts: 'Hebt genauso den rechten Knochenfinger.',
    koerper: 'Fass mit der Greiftaste den Rand des Tisches und stoß ihn an. Das rettet Bälle, aber drei Stöße hintereinander sperren die Finger.', punkte: 'Schädel 1, Rachen 5. Ein verlorener Ball kostet 2.', tipp: 'Ein Ball im Rachen fliegt auf den Tisch deines stärksten Gegners. Mit vielen Bällen verliert er schneller welche.' };
  static tasten = [['L', 'trigger', 'Linker Knochenfinger'], ['R', 'trigger', 'Rechter Knochenfinger'], ['B', 'greif', 'Tischrand fassen und stoßen']];
  static film = { ab: 6, k: [[0.75, 2.0, 0.5, -0.05, 0.95, -0.95, 58], [2.6, 2.2, 1.6, 0.6, 1.0, -1.2, 62]] };

  build() {
    const g = this.root, n = this.players.length; this.reihe(1.62); mood({ sun: [0.2, 0.95, 0.35], shade: 0.42, light: 0.6, fog: [0.05, 7, 22, 1] });
    g.add(room(18, 5.2, 15, { wall: 'tapete', wallTile: 2.6, wallTex: { tone: 0.3 }, floor: 'teppich', floorTile: 3, floorTex: { tone: 0.32 }, ceil: 'dielen', ceilTone: 0.4 }));
    const T = new THREE.Group(); for (let k = -3; k < 4; k++) { const s = box(0.3, 5.2, 0.3, 0.2); s.position.set(k * 2.9, 2.6, -7.3); T.add(s); } const steg = box(18, 0.35, 1.6, 0.18); steg.position.set(0, 0.17, -6.6); T.add(steg); g.add(T); fest(T);
    const b = new Batch(60); for (const [x, z, r] of [[-6.6, -4.4, 0.7], [6.6, -4.4, -0.7], [-4.4, -5.2, 0.35], [4.4, -5.2, -0.35]]) { b.put('mga3_tisch', x, 0.86, z, [NEIG, r, 0]); b.put('zuschauer' + (Math.abs(x * 7 + z | 0) % 4), x + Math.sin(r) * 0.75, 0, z + Math.cos(r) * 0.75, r + Math.PI, 1); }
    for (let k = 0; k < 7; k++) b.put(['kerzen', 'schaedelhaufen', 'kerzen', 'fass'][k % 4], -6 + k * 2, 0.35, -6.6, k, k % 4 === 3 ? 0.8 : 0.9); for (const x of [-5.8, 5.8]) { b.put('kronleuchter', x, 5.1 - 0.2, -4, 0, 0.8); b.put('vorhang', x * 1.32, 0, -7.1, 0, 1); } b.put('lache1', 0.8, 0.02, 0.6, 1, 0.6); b.put('lache2', -2.2, 0.02, 0.9, 2, 0.5); g.add(b.build());
    // Der Hausherr schaut über die Tische
    this.kopf = make('fuerstKopf'); this.kiefer = make('fuerstKiefer'); const s = hoch('fuerstKopf', 2.6), K = this.herr = new THREE.Group(); K.add(this.kopf, this.kiefer); K.scale.setScalar(s); K.position.set(0, 3.0, -6.9); g.add(K);
    this.F = {}; for (const i of this.players) { const f = new THREE.Group(); f.position.set(0, 0.86, -0.42); f.rotation.x = NEIG; this.st[i].add(f); f.o = f.position.clone(); this.F[i] = f; }
    this.mT = many('mga3_tisch', n); this.mF = many('mga3_finger', n * 2); this.mP = many('mga3_pilz', n * 3); this.mR = many('mga3_rachen', n * 2); this.mB = many('mga3_auge', n * 6); for (const m of [this.mT, this.mF, this.mP, this.mR, this.mB]) g.add(m.group);
    this.hudAt = [0, 3.55, -4.6, 0, 1.25]; this.schatten = { r: 7, at: [0, 0, -1] };
    this.on('f', d => { const z = this.Z[d.i]; if (!net.runs(d.i)) z[d.s] = d.an; play('klick', { at: this._w(d.i, d.s === 'L' ? -0.2 : 0.2, 0.17), vol: 0.35, rate: d.an ? 0.8 : 0.6 }); });
    this.on('b', d => { for (const [i, L] of d) if (!net.runs(i)) { const Z = this.Z[i]; Z.b = L.map(([id, u, v, du, dv]) => { const a = Z.b.find(q => q.id === id); return { id, u, v, du, dv, q: a?.q ?? new THREE.Quaternion() }; }); } });
    this.on('pilz', d => { const p = this._w(d.i, ...PILZE[d.k]); this.Z[d.i].pk[d.k] = 1; play('boing', { at: p, vol: 0.5, rate: 1.2 + d.k * 0.2 }); fx.sparks(p, 5, 0.015, 1, 1.2); });
    this.on('maul', d => this._maul(d)); this.on('aus', d => { const p = this._w(d.i, d.u, -0.02); play('platsch', { at: p, vol: 0.7, rate: 1.3 }); fx.blood(p, 14, 0.03, 0.02); this.add(d.i, -2, p.clone().add(v3(0, 0.25, 0))); if (d.i === this.mich) for (const h of rig.hands) h.buzz(0.8, 160); });
    this.on('stoss', d => { const z = this.Z[d.i]; z.r = 1; z.rx = d.x; play('bonk', { at: this._w(d.i, 0, 0.4), vol: 0.8, rate: 0.7 }); if (d.z) { z.sperr = this.t + 2.5; play('falsch', { at: this._w(d.i, 0, 0.4), vol: 0.6 }); if (d.i === this.mich) this.ruf('Gesperrt', 1.2); } });
  }
  neu() { this.Z = {}; this.nr = 0; this.players.forEach((i, k) => { this.Z[i] = { L: false, R: false, aL: RUHE, aR: RUHE, wL: 0, wR: 0, b: [], pk: [0, 0, 0], mk: [0, 0], leer: 0.2 + k * 0.05, n: 0, sperr: 0, st: [], r: 0, rx: 0, kalt: 0 }; }); this.cd = {}; this.fl = []; this.sn = 0; this.lach = 0; }
  _w(i, u, v, y = 0.03) { return this.F[i].localToWorld(v3(u, y, -v)); }
  _ball(i, u, v, du, dv) { const Z = this.Z[i]; if (Z.b.length < 6) Z.b.push({ id: i * 1000 + Z.n++, u, v, du, dv, q: new THREE.Quaternion(), kalt: 0 }); }
  /** Ein Ball verschwindet im Rachen und fliegt zum Führenden unter den Gegnern */
  _maul(d) { const a = this._w(d.i, MAUL[d.k], 1.12, 0.1), z = this._w(d.j, 0, 1.2, 0.12), m = make('mga3_auge'); m.scale.setScalar(1.7); W.scene.add(m); this.Z[d.i].mk[d.k] = 1; this.lach = 1; play('kichern', { at: a, vol: 0.7, rate: 0.8 }); play('schuss', { at: a, vol: 0.3, rate: 1.6 }); fx.blood(a, 10, 0.03); this.add(d.i, 5, a.clone().add(v3(0, 0.3, 0))); this.fl.push({ m, a, z, t: 0, d }); }
  _physik(i, dt) {
    const Z = this.Z[i], n = Math.min(12, Math.ceil(dt * 260)), h = dt / n; for (let k = 0; k < n; k++) {
      for (const s of ['L', 'R']) { const an = Z[s] && Z.sperr < this.t, a = Z['a' + s], z = clamp(a + (an ? 17 : -11) * h, RUHE, HOCH); Z['w' + s] = (z - a) / h; Z['a' + s] = z; }
      for (const b of Z.b) {
        b.dv -= G * h; const l = Math.hypot(b.du, b.dv); if (l > 3.1) { b.du *= 3.1 / l; b.dv *= 3.1 / l; } b.u += b.du * h; b.v += b.dv * h; if (Math.abs(b.u) > B - RB) { b.u = Math.sign(b.u) * (B - RB); b.du *= -0.6; } if (b.v > 1.33 - RB) { b.v = 1.33 - RB; b.dv *= -0.5; }
        for (const w of WAND) this._stab(b, w[0], w[1], w[2], w[3], 0.012, 0.5); for (const e of [-1, 1]) { const a = e < 0 ? Z.aL : Z.aR, w = e < 0 ? Z.wL : Z.wR, x = e * PIV, dx = -e * Math.cos(a) * LF, dy = Math.sin(a) * LF; this._stab(b, x, PV, x + dx, PV + dy, 0.016, 0.35, x, PV, -e * w); }
        for (let p = 0; p < 3; p++) { const dx = b.u - PILZE[p][0], dy = b.v - PILZE[p][1], d = Math.hypot(dx, dy); if (d < 0.055 + RB) { const nx = dx / (d || 1), ny = dy / (d || 1), vn = b.du * nx + b.dv * ny; b.u += nx * (0.055 + RB - d); b.v += ny * (0.055 + RB - d); if (vn < 0.1) { const j = Math.max(1.25, -vn * 0.9) - vn; b.du += nx * j; b.dv += ny * j; } if ((b.kalt ?? 0) < this.t) { b.kalt = this.t + 0.12; this.send('pilz', { i, k: p }); this.add(i, 1); } } }
        for (let m = 0; m < 2; m++) { const dx = b.u - MAUL[m]; for (const e of [-0.082, 0.082]) this._stab(b, MAUL[m] + e, 1.07, MAUL[m] + e, 1.15, 0.018, 0.4); if (Math.abs(dx) < 0.06 && b.v > 1.055 && b.v < 1.16) { b.weg = true; const j = this.gegner(i).sort((x, y) => this.points[y] - this.points[x] || x - y)[0] ?? i; this.send('maul', { i, k: m, j }); } }
        if (b.v < -0.03) { b.weg = true; this.send('aus', { i, u: rund(b.u) }); }
      }
      if (Z.b.some(b => b.weg)) Z.b = Z.b.filter(b => !b.weg);
    }
  }
  /** Ball gegen einen runden Stab a–b mit Dicke r. ox, oy, w: Drehpunkt und Drehtempo beim Flipper */
  _stab(b, ax, ay, bx, by, r, e, ox = 0, oy = 0, w = 0) { const x = bx - ax, y = by - ay, k = clamp(((b.u - ax) * x + (b.v - ay) * y) / (x * x + y * y || 1)), px = ax + x * k, py = ay + y * k, dx = b.u - px, dy = b.v - py, d = Math.hypot(dx, dy), R = RB + r; if (d >= R || d < 1e-6) return; const nx = dx / d, ny = dy / d; b.u += nx * (R - d); b.v += ny * (R - d); const sx = -(py - oy) * w, sy = (px - ox) * w, vn = (b.du - sx) * nx + (b.dv - sy) * ny; if (vn < 0) { b.du -= (1 + e) * vn * nx; b.dv -= (1 + e) * vn * ny; } }
  immer(dt) {
    const L = []; let n = 0; for (const i of this.players) {
      const Z = this.Z?.[i]; if (!Z) return; const f = this.F[i], k = this.players.indexOf(i); Z.r *= Math.exp(-7 * dt); f.position.copy(f.o).add(A.set(Z.rx * 0.03 * Z.r * Math.sin(W.t * 40), 0, -0.02 * Z.r)); f.updateMatrixWorld(true); this.mT.set(k, f.matrixWorld);
      if (this.running) { if (net.runs(i)) { this._physik(i, dt); if (!Z.b.length && (Z.leer -= dt) < 0) { Z.leer = 0.9; this._ball(i, rand(-0.08, 0.08), 1.25, rand(-0.5, 0.5), 0); } L.push([i, Z.b.map(b => [b.id, rund(b.u, 3), rund(b.v, 3), rund(b.du), rund(b.dv)])]); } else { for (const s of ['L', 'R']) Z['a' + s] = clamp(Z['a' + s] + (Z[s] ? 17 : -11) * dt, RUHE, HOCH); for (const b of Z.b) { b.dv -= G * dt; b.u = clamp(b.u + b.du * dt, -B + RB, B - RB); b.v += b.dv * dt; } } }
      for (const e of [-1, 1]) { const a = e < 0 ? Z.aL : Z.aR; M.compose(A.set(e * PIV, 0.026, -PV), Q.setFromEuler(E.set(0, e < 0 ? a : Math.PI - a, 0)), EINS); this.mF.set(k * 2 + (e > 0 ? 1 : 0), M2.multiplyMatrices(f.matrixWorld, M)); }
      PILZE.forEach(([u, v], p) => { Z.pk[p] *= Math.exp(-9 * dt); const s = 1 + 0.28 * Z.pk[p]; M.makeScale(s, s, s).setPosition(u, 0, -v); this.mP.set(k * 3 + p, M2.multiplyMatrices(f.matrixWorld, M)); }); MAUL.forEach((u, p) => { Z.mk[p] *= Math.exp(-4 * dt); const s = 0.95 + 0.25 * Z.mk[p]; M.makeScale(s, s * (1 + 0.3 * Z.mk[p]), s).setPosition(u, 0, -1.15); this.mR.set(k * 2 + p, M2.multiplyMatrices(f.matrixWorld, M)); });
      for (const b of Z.b) { if (n >= this.mB.count) break; const s = Math.hypot(b.du, b.dv); if (s > 0.02) b.q.premultiply(Q.setFromAxisAngle(A.set(-b.dv / s, 0, -b.du / s), s * dt / RB)); M.compose(A.set(b.u, RB, -b.v), b.q, EINS); this.mB.set(n++, M2.multiplyMatrices(f.matrixWorld, M)); }
    }
    this.mB.nur(n); if (net.active && this.running && (this.sn -= dt) < 0) { this.sn = 0.085; this.send('b', L); }
    this.fl = this.fl.filter(f => { f.t += dt / 0.9; const k = Math.min(1, f.t); f.m.position.lerpVectors(f.a, f.z, k); f.m.position.y += Math.sin(k * Math.PI) * 0.7; f.m.rotation.x += 9 * dt; if (Math.random() < 0.3) fx.tropfen(f.m.position, 0.02); if (k < 1) return true; f.m.removeFromParent(); play('platsch', { at: f.z, vol: 0.5 }); if (net.runs(f.d.j)) this._ball(f.d.j, rand(-0.1, 0.1), 1.2, rand(-0.6, 0.6), -0.2); return false; });
    this.lach *= Math.exp(-1.2 * dt); this.kiefer.position.y = -0.12 * this.lach * (0.6 + 0.4 * Math.sin(W.t * 16)) / this.herr.scale.x; this.herr.rotation.set(0.08 + pendel(W.t, 1, 0.03), pendel(W.t * 0.7, 2, 0.12), 0); lamp(0, C.set(-2.2, 3.4, 0.2), 6, 0.5); lamp(1, C.set(2.2, 3.4, 0.2), 6, 0.5); lamp(2, C.set(0, 2.2, -5.0), 6, 0.6); lamp(3, C.set(0, 3.2, 3), 6, 0.25);
  }
  weg() { for (const f of this.fl ?? []) f.m.removeFromParent(); }
  _taste(i, s, an) { const Z = this.Z[i]; if (Z[s] === an) return; Z[s] = an; this.send('f', { i, s, an }); }
  _stossen(i, x) { const Z = this.Z[i]; if (Z.kalt > this.t) return false; Z.kalt = this.t + 0.45; for (const b of Z.b) { b.du += clamp(x, -1, 1) * 0.55; b.dv += 0.5; } Z.st = Z.st.filter(q => q > this.t - 4); Z.st.push(this.t); const z = Z.st.length > 2; if (z) Z.st = []; this.send('stoss', { i, x: rund(clamp(x, -1, 1)), z }); return true; }
  ich(i) { for (const h of rig.hands) { this._taste(i, h.side, h.held); const p = this.F[i].worldToLocal(h.palm); if (h.gripHeld && Math.abs(Math.abs(p.x) - 0.46) < 0.2 && p.z < 0.25 && p.z > -1.2 && Math.abs(p.y) < 0.3 && h.vel.length() > 0.75 && this._stossen(i, h.vel.x)) h.buzz(1, 90); } if (rig.hands.some(h => h.down)) for (const h of rig.hands) if (h.down) h.buzz(0.35, 25); }
  bot(i, dt, b) {
    const Z = this.Z[i], c = this.cd[i] ??= { L: 0, R: 0, gr: 0.2 }, k = this.skill; for (const s of ['L', 'R']) { const e = s === 'L' ? -1 : 1; if (c[s] > 0) { c[s] -= dt; if (c[s] <= 0) this._taste(i, s, false); continue; } for (const q of Z.b) { if (q.dv < 0 && q.v < c.gr && q.v > 0.06 && q.u * e > -0.012 && q.u * e < 0.2) { if (Math.random() < 0.5 + k * 0.5) this._taste(i, s, true); c[s] = rand(0.14, 0.3); c.gr = 0.235 + rand(-0.09, 0.07) * (1.3 - k); break; } if (q.dv < -0.7 && Math.abs(q.u) < 0.03 && q.v < 0.16 && q.v > 0.05 && takt(this, 'r' + i, 2) && Math.random() < 0.4) this._stossen(i, rand(-1, 1)); } }
    for (const s of ['L', 'R']) { const e = s === 'L' ? -1 : 1; b[s] = { p: this.F[i].localToWorld(A.set(e * 0.5, 0.02 - (Z[s] ? 0.012 : 0), 0.02)).clone(), d: v3(-e * 0.25, -0.15, -1), pose: 'griff' }; } const q = Z.b[0]; b.H = { x: (q?.u ?? 0) * 0.15 + Z.rx * Z.r * 0.05, y: -0.06, z: -0.08, pitch: -0.5 + (q?.v ?? 0.5) * 0.2, yaw: -(q?.u ?? 0) * 0.5 };
  }
}
void stueck; void leute;
