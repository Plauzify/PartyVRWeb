// Zwei Wagen kreisen in der Arena: Einer hält die Zügel, einer den Speer. Ringe stechen, Gegner stechen, mit den Radklingen rammen.
import { THREE, W, v3, clamp, rand, rig, net, leute, fx, play, make, many, mood, Spiel } from '../spiel.js';
import { sky, plane, solid } from '../../kern/kulisse.js';
import { Batch, fern } from '../../kern/modelle.js';
import { wrap } from '../../kern/welt.js';
import { Sitzend, Stand, Strick, spitze, nach, bhand, r2, pt, Takt, kugel } from './_mgz4.js';

const AR = 17.2, INNEN = 5.2, BAHN = 12.1, RB = 13.55, N = 9, BODEN = 0.42, SITZ = [v3(-0.31, BODEN, 0.12), v3(0.33, BODEN, 0.16)], LANG = 1.86, A = v3(), B = v3(), Cc = v3();
export class Streitwagen extends Sitzend(Spiel) {
  static titel = 'Streitwagen'; static form = 'zwei'; static art = 'Arena'; static runden = 1; static zeit = 100; static musik = 'pirat'; static guertel = false; static paket = 'mgz4'; static einheit = 'Punkte'; static nah = Infinity;
  static text = {
    ziel: 'Kreist mit eurem Wagen durch die Arena. Einer lenkt das Knochenpferd, der andere sticht mit dem Speer.',
    links: 'Zügel: Halte sie mit beiden Händen. Zieh links für links und rechts für rechts, beide zugleich bremsen.', rechts: 'Speer: Stich durch die Knochenringe am Rand der Bahn oder in die Gegner.',
    koerper: 'Schlag beide Zügel kurz nach unten, dann galoppiert das Pferd schneller.', punkte: 'Ein Punkt je Ring, zwei für einen Stich, einer für ein zerschnittenes Rad.',
    tipp: 'Fahrt gegen den Uhrzeigersinn, dann hängen die Ringe auf der Seite des Speers. Wer den anderen seitlich mit mehr Tempo streift, zerschneidet ihm das Rad.' };
  static tasten = [['B', 'greif', 'Zügel festhalten (links)'], ['B', 'ziehen', 'Lenken und bremsen (links)'], ['B', 'senken', 'Antreiben (links)'], ['R', 'hand', 'Mit dem Speer stechen (rechts)']];
  static film = { ab: 8, folge: true, k: [[3.6, 2.8, 3.6, 0.3, 1.1, -2, 62], [-3.4, 2.2, -4, 0, 1.1, 0, 60]] };

  build() {
    const g = this.root, q = this.rng; mood({ sun: [0.55, 0.65, 0.3], shade: 0.5, fog: [0.55, 26, 85, 1] }); g.add(sky({ low: 0.6, top: 0.16, seed: 37, moon: [400, 290, 92], clouds: 13 })); g.add(plane(90, 90, 'erde', { tile: 6, tex: { tone: 0.66 } })); const b = new Batch(24);
    const M = 28; for (let k = 0; k < M; k++) { const a = k / M * 6.283, r = AR + 0.8, x = Math.sin(a) * r, z = Math.cos(a) * r, m = new THREE.BoxGeometry(2 * Math.PI * r / M + 0.05, 1.3, 0.35); const h = solid(m, k % 2 ? 0.4 : 0.46); b.put(h, x, 0.65, z, a, 1); if (k % 2 === 0) { b.put('mgz4_stufen', Math.sin(a) * (r + 1.0), 0.6, Math.cos(a) * (r + 1.0), a + Math.PI, 0.92); for (let j = 0; j < 7; j++) { const R = r + 1.0 + (j % 3) * 0.87, s = a + ((j * 0.37) % 1 - 0.5) * 0.24; b.put(fern('zuschauer' + (k + j) % 4), Math.sin(s) * R, 0.6 + 0.5 * (1 + j % 3), Math.cos(s) * R, s + q.range(-0.2, 0.2), 0.95); } } if (k % 7 === 3) b.put('fackel', Math.sin(a) * (r - 0.3), 0.2, Math.cos(a) * (r - 0.3), 0, 1.2); }
    b.put('sternaltar', 0, 0, 0, 0, 2.2); b.put('statue', 0, 1.6, 0, 0.6, 1.5); for (let k = 0; k < 6; k++) { const a = k * 1.047; b.put(['pfahlkopf0', 'schaedelhaufen', 'pfahlkopf1', 'leichenhaufen', 'pfahlkopf0', 'fels2'][k], Math.sin(a) * 3.4, 0, Math.cos(a) * 3.4, a, k === 3 ? 0.7 : 1.1); } for (let k = 0; k < 10; k++) b.put('lache' + k % 3, Math.sin(k * 2.1) * (8 + k % 4 * 2), 0.012, Math.cos(k * 2.1) * (8 + k % 4 * 2), k, 0.8); for (let k = 0; k < 12; k++) { const a = k * 0.5236 + 0.2; b.put(fern(['schornstein', 'kapelle', 'villa', 'haus2'][k % 4]), Math.sin(a) * 41, 0, Math.cos(a) * 41, a, 1.4); }
    this.R = Array.from({ length: N }, (_, k) => { const a = k / N * 6.283 + 0.35, y = 1.78 + 0.16 * (k % 3); b.put('mgz4_galgen', Math.sin(a) * RB, y - 1.9, Math.cos(a) * RB, a - Math.PI / 2, 1); return { a, p: v3(Math.sin(a) * RB, y - 0.02, Math.cos(a) * RB), da: 0 }; }); g.add(b.build()); this.ringe = many('mgz4_ring', N); g.add(this.ringe.group);
    this.G = this.teams.map((T, t) => { const o = new THREE.Group(), p = make('mgz4_pferd'), w = make('mgz4_wagen'), L = [], R = []; p.position.set(0, 0, -2.6); o.add(p, w); for (const [x, z] of [[-0.13, -0.5], [0.13, -0.5], [-0.13, 0.6], [0.13, 0.6]]) { const m = make('mgz4_huf'); m.position.set(x, 1.14, z); p.add(m); L.push(m); } for (const s of [-1, 1]) { const m = make('mgz4_rad'), h = new THREE.Group(); h.position.set(s * 0.86, 0.43, 0.1); h.rotation.y = s < 0 ? Math.PI : 0; h.add(m); o.add(h); R.push(m); } g.add(o); o.traverse(x => { x.userData.noShadow = true; }); T.forEach((i, k) => { const [x, z, a] = this._los(t); this._st(i, v3(x, BODEN, z), a); const n = this.sitz[i] = new THREE.Object3D(); n.position.copy(SITZ[k]); o.add(n); }); return { o, p, L, R, ph: 0, dreh: 0, kaputt: -9 }; });
    this.F = this.teams.map((T, t) => new Stand(this, 'sw' + t, T[0], { x: 0, z: 0, a: 0, v: 0, l: 0 }, { winkel: ['a'], takt: 13, k: 10 })); this.zug = new Strick(g, 4, 0.14); this.schatten = { r: 20, at: [0, 0, 0] }; this.hudAt = [0, 6, 0, 0, 2]; this.takt = new Takt();
    this.on('ring', d => { const r = this.R[d.k]; if (this.t < r.da) return; r.da = this.t + 7; play('muenze', { at: r.p, vol: 0.7 }); play('knochen', { at: r.p, vol: 0.6 }); fx.glanz(r.p, 0.25, 6, 0.1); if (this.chef) this.teamAdd(this.team(d.i), 1, r.p.clone().add(v3(0, 0.4, 0))); if (d.i === this.mich) this.H.buzz(0.9, 90); });
    this.on('stich', d => { const p = v3(...d.p); fx.blood(p, 44, 0.075, 0.02); fx.fetzen(p, 3, 0.02, 0.8); play('blut', { at: p, vol: 0.9 }); play('schrei', { at: p, vol: 0.7 }); leute.f[d.j]?.zuck(1.4); if (this.chef) this.teamAdd(this.team(d.i), 2, p.clone().add(v3(0, 0.6, 0))); if (d.j === this.mich) { for (const h of rig.hands) h.buzz(1, 350); this.ruf('Aufgespießt', 1, 0.18); } if (d.i === this.mich) this.H.buzz(1, 160); });
    this.on('klinge', d => { const G = this.G[d.t]; G.kaputt = this.t; const p = v3(...d.p); fx.sparks(p, 22, 0.05, 1, 4); fx.splitter(p, v3(0, 1, 0), 12, 0.07, 0.8, 0.02); play('saege', { at: p, vol: 0.8 }); play('kawumm', { at: p, vol: 0.5, rate: 1.5 }); if (this.chef) this.teamAdd(1 - d.t, 1, p.clone().add(v3(0, 1, 0))); for (const t of [0, 1]) if (this.teams[t].includes(this.mich)) for (const h of rig.hands) h.buzz(1, 250); if (net.runs(this.teams[d.t][0])) this.F[d.t].s.v *= 0.35; });
  }
  _los(t) { const a = t ? Math.PI : 0; return [Math.sin(a) * BAHN, Math.cos(a) * BAHN, a - Math.PI / 2]; }
  sitzOrt(i, o) { o.position.copy(SITZ[this.teams[this.team(i)].indexOf(i)]); o.rotation.y = 0; }
  werkzeug() { for (const T of this.teams) this.hand(T[1], this.main(T[1]), 'mgz4_speer'); }
  neu() { this.c = {}; this.teams.forEach((_, t) => { const [x, z, a] = this._los(t); this.F[t].setze({ x, z, a, v: 0, l: 0 }); this.G[t].kaputt = -9; }); for (const r of this.R) r.da = 0; this.stichT = {}; }
  /** Wagen fahren: l Lenkung (links +1), z Zug an beiden Zügeln, hieb: antreiben */
  _fahr(t, dt, l, z, hieb) {
    const s = this.F[t].s, lahm = this.t - this.G[t].kaputt < 3; if (hieb && !lahm) { s.v = Math.min(11, s.v + 2.1); play('kork', { at: this.G[t].p.getWorldPosition(A), vol: 0.5, rate: 1.4 }); } const soll = lahm ? 3 : 6.4 * (1 - z * 0.8); s.v = nach(s.v, soll, s.v > soll ? 0.35 + z * 2.4 : 1.1, dt); s.l = nach(s.l, clamp(l, -1, 1), 7, dt); s.a = wrap(s.a + s.l * clamp(s.v / 5, 0, 1) * 1.15 * dt); s.x -= Math.sin(s.a) * s.v * dt; s.z -= Math.cos(s.a) * s.v * dt; const r = Math.hypot(s.x, s.z) || 1;
    const stoss = (R, e) => { s.x *= R / r; s.z *= R / r; const rx = s.x / R, rz = s.z / R, vx = -Math.sin(s.a), vz = -Math.cos(s.a), n = (vx * rx + vz * rz) * e; if (n > 0) { const w = Math.atan2(-(vx - rx * n * e), -(vz - rz * n * e)); s.a = wrap(s.a + wrap(w - s.a) * Math.min(1, dt * 9)); s.v *= Math.exp(-n * 2.2 * dt); if (n > 0.3 && this.takt.dran('wand' + t, 0.7)) { play('bonk', { at: v3(s.x, 0.5, s.z), vol: 0.6 }); fx.sparks(v3(s.x + rx * e, 0.5, s.z + rz * e), 6, 0.04); } } }; if (r > AR - 1.2) stoss(AR - 1.2, 1); if (r < INNEN) stoss(INNEN, -1);
    const o = this.F[1 - t].s, dx = s.x - o.x, dz = s.z - o.z, d = Math.hypot(dx, dz); if (d < 2.0 && d > 0.01) { s.x += dx / d * (2.0 - d) * 0.5; s.z += dz / d * (2.0 - d) * 0.5; }
  }
  immer(dt) {
    if (!this.c) return; const T = this.t; this.G.forEach((G, t) => {
      const f = this.F[t], s = f.s; f.tick(dt); const w = T - G.kaputt < 3; G.o.position.set(s.x, 0, s.z); G.o.rotation.y = s.a; G.ph += dt * (2 + s.v * 1.05); G.dreh -= s.v * dt / 0.43; const go = clamp(s.v / 5); G.L.forEach((m, k) => { m.rotation.x = Math.sin(G.ph * 1.35 + [0, 0.7, 3.4, 4.1][k]) * 0.62 * go; }); G.p.position.y = Math.abs(Math.sin(G.ph * 0.67)) * 0.09 * go; G.p.rotation.x = Math.sin(G.ph * 1.35) * 0.05 * go; G.R.forEach((m, k) => { m.rotation.x = k ? G.dreh : -G.dreh; m.parent.rotation.z = w ? Math.sin(T * 14 + k) * 0.2 : 0; }); G.o.updateMatrixWorld(true);
      if (this.running && s.v > 3 && Math.random() < dt * 16) fx.puff(G.o.localToWorld(A.set(rand(-0.9, 0.9), 0.08, 0.6)), 1, 0.17, 0.75); if (this.running && s.v > 1 && this.takt.dran('huf' + t, clamp(1.6 / s.v, 0.14, 0.5))) play('schritt' + (Math.random() * 5 | 0), { at: G.p.getWorldPosition(A), vol: 0.35, rate: 0.7 }); const i = this.teams[t][0]; ['L', 'R'].forEach((h, k) => this.zug.teil(t * 2 + k, G.p.localToWorld(A.set(k ? 0.07 : -0.07, 1.8, -1.42)).clone(), leute.handAt(i, h, B), 0.011));
      if (this.running && net.runs(this.teams[t][1])) this._stich(this.teams[t][1]);
    });
    this.R.forEach((r, k) => { if (T < r.da) this.ringe.hide(k); else this.ringe.set(k, r.p, r.a + Math.PI / 2 + Math.sin(W.t * 1.1 + k) * 0.12, 1); });
    if (this.chef && this.running) { const [a, b] = this.F.map(f => f.s), d = Math.hypot(a.x - b.x, a.z - b.z); if (d < 2.35 && Math.abs(a.v - b.v) > 0.9 && this.takt.dran('kl', 4)) { const t = a.v > b.v ? 1 : 0; this.send('klinge', { t, p: [r2((a.x + b.x) / 2), 0.5, r2((a.z + b.z) / 2)] }); } }
    if (this.hud) { const c = W.camera.matrixWorld.elements, w = Math.atan2(c[12], c[14]); this.hud.position.set(0, 6.4, 0); this.hud.rotation.y = w; this.hud.scale.setScalar(2.3); }
  }
  /** Speerspitze gegen Ringe und Gegner */
  _stich(i) {
    const t = this.team(i), s = this.main(i), p = spitze(i, s, LANG, Cc).clone(), a = spitze(i, s, LANG - 0.75, B).clone(); this.R.forEach((r, k) => { if (this.t > r.da && kugel(a, p, r.p, 0.2) !== null && this.takt.dran('ri' + k, 1)) this.send('ring', { k, i }); });
    const c = this.c['s' + i] ??= { a: null, v: 0 }; if (c.a && W.dt > 0) c.v = nach(c.v, Math.min(20, p.distanceTo(c.a) / W.dt), 25, W.dt); c.a = p; if (c.v < 2.2) return; for (const j of this.teams[1 - t]) { if ((this.stichT[j] ?? 0) > this.t) continue; const h = leute.head(j, v3()); if ([0, 0.45, 0.85].some(y => kugel(a, p, v3(h.x, h.y - y, h.z), y ? 0.26 : 0.2) !== null)) { this.stichT[j] = this.t + 2.5; this.send('stich', { i, j, p: pt(p) }); } }
  }
  ich(i, dt) {
    const t = this.team(i), k = this.teams[t].indexOf(i), s = this.F[t].s, o = this.sitz[i]; rig.drive = s.v * 0.09 + Math.abs(s.l) * 0.3; if (k) { this.H.pose = 'griff'; return; }
    let n = 0, hieb = 0; const z = { L: 0, R: 0 }, c = this.c[i] ??= { kalt: 0 }; for (const h of rig.hands) { if (!h.any) { if (h.bg) h.pose = null; h.bg = null; continue; } const p = o.worldToLocal(h.palm.clone()); if (!h.bg) { h.bg = true; h.buzz(0.3, 30); } n++; h.pose = 'griff'; z[h.side] = clamp((p.z + 0.44) / 0.27); if (h.vel.y < -1.5) hieb++; } const hb = n === 2 && hieb === 2 && c.kalt < this.t; if (hb) { c.kalt = this.t + 0.6; for (const h of rig.hands) h.buzz(0.7, 70); } this._fahr(t, dt, n ? z.L - z.R : 0, Math.min(z.L, z.R), hb);
  }
  bot(i, dt, b) {
    const t = this.team(i), k = this.teams[t].indexOf(i), s = this.F[t].s, o = this.F[1 - t].s, F = 1 - this.skill, c = this.c[i] ??= { w: 0, e: 0, h: rand(2, 4), r: 0, ram: 0 }; b.speed = 15; b.yaw = 0;
    if (!k) {
      const w = Math.atan2(s.x, s.z), r = Math.hypot(s.x, s.z); if ((c.w -= dt) < 0) { c.w = rand(0.8, 1.6); c.e = rand(-1, 1) * F * 0.8; const vor = wrap(Math.atan2(o.x, o.z) - w); c.ram = Math.abs(vor) < 0.7 && Math.random() < 0.35 + this.skill * 0.25 ? 1 : 0; } const R = c.ram ? Math.hypot(o.x, o.z) + (r > Math.hypot(o.x, o.z) ? 0.9 : -0.9) : BAHN + c.e, vw = w + 0.34, zx = Math.sin(vw) * R, zz = Math.cos(vw) * R, l = clamp(wrap(Math.atan2(s.x - zx, s.z - zz) - s.a) * 2.2, -1, 1); c.h -= dt; const hieb = c.h < 0; if (hieb) { c.h = rand(1.6, 3.4) + F * 1.5; c.hz = 0.3; } c.hz = Math.max(0, (c.hz ?? 0) - dt); this._fahr(t, dt, l, 0, hieb);
      const y = 1.08 - (c.hz > 0.15 ? -0.12 : c.hz > 0 ? 0.16 : 0) + 0.02 * Math.sin(this.t * 7); b.L = bhand(v3(-0.13, y, -0.44 + Math.max(0, s.l) * 0.26), v3(0, 0.1, -1)); b.R = bhand(v3(0.13, y, -0.44 + Math.max(0, -s.l) * 0.26), v3(0, 0.1, -1)); b.H = { x: -s.l * 0.06, y: -0.04, z: -0.05, yaw: s.l * 0.3, pitch: -0.06 }; return;
    }
    // Speer: erst Gegner in Reichweite, sonst der nächste Ring voraus
    const H0 = this.sitz[i].localToWorld(v3(0.22, 1.32, -0.18)); let z = null, stich = false; const j = this.teams[1 - t].map(j => leute.head(j, v3()).add(v3(0, -0.35, 0))).sort((a, b) => a.distanceTo(H0) - b.distanceTo(H0))[0]; if (j.distanceTo(H0) < 2.75) { z = j; stich = true; } else { let bd = 5; for (const r of this.R) { if (this.t < r.da) continue; const l = this.lok(i, r.p), d = l.length(); if (l.z < 0.1 && l.x > -0.6 && d < bd) { bd = d; z = r.p.clone(); } } }
    if (z !== c.zz && (!z || !c.zz || z.distanceTo(c.zz) > 1.2)) { const e = 0.05 + F * 0.42; c.er = v3(rand(-e, e), rand(-e, e) * 0.7, rand(-e, e)); } c.zz = z; const d = z ? this.lokd(i, z.clone().add(c.er).sub(H0).normalize()) : v3(0.35, 0.02, -1).normalize(); if (d.z > 0.3) d.set(0.8, 0, -0.4).normalize(); (c.d ??= d.clone()).lerp(d, 1 - Math.exp(-(4 + this.skill * 5) * dt)).normalize(); const u = stich ? (this.t * 1.7) % 1 : 0, vor = stich ? (u < 0.5 ? -0.25 * u / 0.5 : -0.25 + 1.2 * (u - 0.5)) : 0.1, h = v3(0.22, 1.3, -0.16).addScaledVector(c.d, vor); b.R = bhand(h, c.d); b.L = bhand(v3(-0.18, 1.02, -0.42), v3(0, 0, -1)); b.H = { x: c.d.x * 0.08, y: -0.04, z: 0, yaw: clamp(-c.d.x, -0.9, 0.9), pitch: c.d.y * 0.4 };
  }
  ende() { for (const h of rig.hands) { h.bg = null; h.pose = null; } }
}

