// Rudern im Stehen, einer links, einer rechts. Das Blatt drückt gegen das Wasser, mehr braucht es nicht: Schub, Bremse und Lenkung folgen daraus.
import { THREE, W, v3, clamp, rand, rig, net, leute, fx, play, make, many, mood, Spiel } from '../spiel.js';
import { sky, fest, cyl, box } from '../../kern/kulisse.js';
import { Batch, point, fern } from '../../kern/modelle.js';
import { wrap } from '../../kern/welt.js';
import { haelt, selbst, kleb, zeige, nach, bhand, blutfluss } from './_mgz1.js';

const L = 172, DECK = 0.34, INNEN = 0.72, BLATT = 1.83, STROM = 0.75, A = v3(), B = v3(), C = v3(), D = v3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = v3(0, 1, 0), EINS = v3(1, 1, 1);
let SP = 1; // Der Fluss läuft erst gerade, damit kein Boot die Innenbahn geschenkt bekommt, und biegt jedes Mal zufällig nach links oder rechts
const mitte = s => { const k = clamp((s - 5) / 22); return SP * k * k * (3 - 2 * k) * (3.4 * Math.sin(s / 19) + 1.7 * Math.sin(s / 11 + 1) - 1.7 * Math.sin(1)); }, DOLLE = [v3(-0.98, 0.62, -0.3), v3(0.98, 0.62, -0.3)], SITZ = [v3(-0.42, 0, 0.24), v3(0.42, 0, 0.24)];
export class Galeere extends Spiel {
  static titel = 'Galeere'; static form = 'zwei'; static maxTeams = 4; static art = 'Rennen'; static runden = 1; static zeit = 110; static musik = 'spiel3'; static guertel = false; static paket = 'mgz1'; static einheit = 'Meter'; static nah = Infinity;
  static text = {
    ziel: 'Rudert den Blutfluss hinunter. Einer hat den linken Riemen, einer den rechten. Das erste Boot im Ziel gewinnt.',
    links: 'Fass deinen Riemen, am besten mit beiden Händen, und schieb ihn kräftig nach vorn.', rechts: 'Drück den Griff dann nach unten, hol ihn zurück und heb ihn wieder an.',
    koerper: 'Griff hoch heißt Blatt im Wasser, Griff tief heißt Blatt in der Luft.', punkte: 'Jeder Meter zählt. Im Ziel gibt es zehn dazu.',
    tipp: 'Rudert im selben Takt, dann zieht das Boot viel stärker. Hält einer sein Blatt still ins Wasser, dreht das Boot zu ihm. Mit dem Griff ganz tief fegt dein Blatt über das andere Boot hinweg und trifft dort Köpfe.' };
  static tasten = [['B', 'greif', 'Riemen festhalten'], ['B', 'schieben', 'Nach vorn: das Boot fährt'], ['B', 'senken', 'Nach unten: das Blatt kommt heraus']];
  static film = { ab: 12, folge: true, k: [[3.6, 2.7, 3.2, 0, 0.9, -1.6, 62], [-1.5, 2.9, 4.4, 0.3, 0.7, -2.6, 64]] };

  build() {
    const g = this.root, n = this.teams.length, q = this.rng, H = this.HB = 6.6 + (n - 2) * 1.5; this.rund = true; SP = q.f() < 0.5 ? -1 : 1; mood({ sun: [0.55, 0.7, 0.4], shade: 0.5, fog: [0.3, 14, 50, 1] }); g.add(sky({ low: 0.3, top: 0.06, seed: 71, moon: [1000, 260, 120], turn: 0.2, clouds: 10 })); const w = this.fluss = blutfluss(70, 252); w.position.set(0, 0, -86); g.add(w);
    const b = new Batch(15), f = new THREE.Group(); g.add(f); this.fels = [];
    // Ufer aus Felsen, dahinter höhere, dazwischen Leben
    for (let s = -14; s < L + 34; s += 3.1) for (const e of [-1, 1]) { const x = mitte(clamp(s, 0, L + 20)) + e * (H + 1.0 + q.range(0, 0.8)), k = q.int(1, 3); b.put('fels' + k, x, -0.5, -s, q.range(0, 6), q.range(1.5, 2.1)); if (Math.round(s / 3.1) % 3 === (e > 0 ? 0 : 1)) b.put(fern('fels' + (1 + k % 3)), x + e * 5.2, -0.8, -s + 1, q.range(0, 6), q.range(3.0, 4.6)); }
    const Z = [['laterne', 0.9, 1.2], ['pfahlkopf0', 0.5, 1.5], ['zuschauer0', 0.6, 1.1], ['fratzenbaum', 3.4, 0.9], ['zuschauer2', 0.7, 1.1], ['pfahlkopf1', 0.5, 1.5], ['kaefigmensch', 0.7, 1], ['baum2', 2.6, 1.3], ['zuschauer1', 0.6, 1.1], ['leichenhaufen', 1.6, 1], ['zuschauer3', 0.6, 1.1], ['baum3', 2.8, 1.3]]; let zi = 0; for (let s = 5; s < L; s += 7.4) for (const e of [-1, 1]) { const [m, ab, gr] = Z[zi++ % Z.length]; b.put(/^(leichenhaufen|pfahlkopf|kaefigmensch|baum)/.test(m) ? fern(m) : m, mitte(s) + e * (H + 0.9 + ab), m === 'kaefigmensch' ? 3.4 : 0.95, -s, -e * 1.45, gr); }
    // Treibgut im Blut: Knochen, Glieder, Köpfe
    for (let k = 0; k < 64; k++) { const s = q.range(-6, L + 8), x = mitte(clamp(s, 0, L + 20)) + q.range(-1, 1) * (H - 0.6), m = ['knochen', 'glied0', 'schaedel', 'glied1', 'knochen', 'kopf0', 'glied2', 'fleisch1'][k % 8]; b.put(fern(m), x, m === 'schaedel' || m === 'kopf0' ? 0.0 : 0.03, -s, [q.range(-0.3, 0.3), q.range(0, 6), q.range(-0.3, 0.3)], q.range(1, 1.5)); }
    // Hindernisse im Fluss
    let seite = (q.f() < 0.5 ? -1 : 1); for (let s = 21, k = 0; s < L - 9; s += q.range(10.5, 13.5), k++) { seite = -seite; const x = mitte(s) + seite * q.range(0.8, H * 0.55), gross = k % 3 === 1, r = gross ? 1.25 : q.range(0.75, 1.0); if (gross) b.put('mgz1_klippe', x, -0.35, -s, q.range(-0.4, 0.4), 1.0); else b.put('fels' + (1 + k % 3), x, -0.4, -s, q.range(0, 6), r * 1.25); this.fels.push({ s, x, r }); if (n > 2 && k % 2) { const y = mitte(s) - seite * H * 0.66; b.put('fels2', y, -0.4, -s - 2, k, 1.1); this.fels.push({ s: s + 2, x: y, r: 0.85 }); } }
    this.arme = [58, 97, 139].map((s, k) => { const m = make('tentakel'), x = mitte(s) + (k % 2 ? 1 : -1) * H * 0.35; m.position.set(x, -0.6, -s); m.scale.setScalar(0.75); g.add(m); this.fels.push({ s, x, r: 0.7, arm: m }); return m; }); b.put(fern('schiff'), mitte(76) - H - 4.5, -1.2, -76, 0.7, 0.55); b.put('leuchtturm', mitte(L) + H + 7, 0.6, -L - 16, 0, 1); b.put('kapelle', mitte(L) - H - 9, 0.8, -L - 14, 0.5, 1); this.stueck = b.build(); g.add(this.stueck);
    // Zieltor und Meilentore für die Anzeige
    const tor = (s, gr) => { const x = mitte(s); for (const e of [-1, 1]) { const p = cyl(0.17, 7.4, 0.14, { seg: 8, top: 0.12 }); p.position.set(x + e * (H - 0.1), 3.2, -s); f.add(p); } const k = cyl(0.13, H * 2 + 0.6, 0.14, { seg: 8 }); k.rotation.z = Math.PI / 2; k.position.set(x, 6.6, -s); f.add(k); if (gr) for (let i = 0; i < 9; i++) { const m = box(H * 2 / 9 * 0.94, 0.55, 0.05, i % 2 ? 0.95 : 0.05); m.position.set(x + (i - 4) * H * 2 / 9, 5.9, -s); f.add(m); } }; this.tore = [12, 46, 86, 124, L]; this.tore.forEach(s => tor(s, s === L)); fest(f);
    this.boote = this.teams.map((T, t) => { const G = new THREE.Group(), m = make('mgz1_galeere'), tr = make('mgz1_trommler'); m.userData.noShadow = tr.userData.noShadow = true; G.add(m); tr.position.set(0, 0.02, -1.42); tr.scale.setScalar(0.86); G.add(tr); const S = [make('mgz1_schlaegel'), make('mgz1_schlaegel')]; S.forEach((h, k) => { h.position.copy(point('mgz1_trommler', k ? 'armR' : 'armL')); tr.add(h); }); G.add(...T.map((_, k) => { const o = new THREE.Object3D(); o.position.copy(SITZ[k]); return o; })); const O = G.children.slice(-T.length); g.add(G); return { t, g: G, S, O, x0: (t - (n - 1) / 2) * 3.5 }; });
    this.riemen = many('mgz1_riemen', n * 2); this.riemen.group.traverse(x => { x.userData.noShadow = true; }); g.add(this.riemen.group); this.teams.forEach((T, t) => T.forEach((i, k) => this._st(i, v3(this.boote[t].x0 + SITZ[k].x, DECK, SITZ[k].z), 0))); this.schatten = false; this.hudAt = [0, 5.3, -12.4, 0, 1.5];
    this.on('bt', d => { if (!net.runs(this.teams[d.t][0])) this.boote[d.t].ziel = { ...d, seit: this.t }; });
    this.on('rempel', d => { const s = this.boote[d.t]; play('kork', { at: s.g.position, vol: 0.7, rate: 0.6 }); if (net.runs(this.teams[d.t][0])) { s.vx += d.v[0]; s.vz += d.v[1]; s.w += d.w; } if (this.teams[d.t].includes(this.mich)) for (const h of rig.hands) h.buzz(0.7, 120); });
    this.on('hieb', d => { const p = leute.head(d.i, v3()); this.taub[d.i] = this.t + 1.7; leute.f[d.i]?.zuck(1.3); play('treffer', { at: p, vol: 0.9 }); play('ohh', { at: p, vol: 0.6, rate: rand(0.8, 1.2) }); fx.blood(p, 24, 0.05, 0.02); fx.word('Kopftreffer', p.clone().add(v3(0, 0.5, 0)), 0.14, { life: 1.1 }); if (d.i === this.mich) { for (const h of rig.hands) h.buzz(1, 350); this.ruf('Getroffen', 1, 0.2); } });
    this.on('rums', d => { const p = v3(d.p[0], 0.4, d.p[1]); play('bonk', { at: p, vol: 0.8, rate: 0.6 }); fx.puff(p, 6, 0.12, 0.8); if (this.teams[d.t].includes(this.mich)) for (const h of rig.hands) h.buzz(0.8, 160); });
  }
  stellen() {
    super.stellen(); for (const s of this.boote) { s.g.position.set(s.x0, DECK, 0); s.g.rotation.y = 0; s.g.updateMatrixWorld(true); this.teams[s.t].forEach((i, k) => { leute.anchor(i, s.O[k]); if (i === this.mich) rig.seatOn(s.O[k], 0); }); }
  }
  neu() { this.taub = {}; this.cd = {}; this.takt = {}; for (const s of this.boote) { Object.assign(s, { x: s.x0, z: 0, a: 0, vx: 0, vz: 0, w: 0, best: 0, ziel: null, schub: 0, r: [0, 1].map(k => ({ H: this._ruhe(k), alt: null, d: v3(), blatt: v3(), vz: 0, tief: 0, zug: false, seit: -9, halt: false, letzt: 0 })), schlag: -9, kalt: {}, bum: -9 }); } for (const h of rig.hands) h.rud = false; }
  _ruhe(k) { return v3((k ? 1 : -1) * 0.37, 0.8, -0.1); }
  /** Richtung, in die das Boot sollte: Flussmitte ein Stück voraus, um Felsen herum */
  static kurs(s, g) { const S = -s.z; let zx = mitte(S + 6.5) + s.x0 * 0.25; for (const f of g.fels) { const d = f.s - S; if (d > -1.2 && d < 12 && Math.abs(f.x - zx) < f.r + 1.5) zx = f.x + (f.x > mitte(f.s) ? -1 : 1) * (f.r + 1.75); } const m = mitte(S + 5); zx = clamp(zx, m - g.HB + 1.3, m + g.HB - 1.3); return clamp(-(zx - s.x) * 0.2, -0.75, 0.75) - (mitte(S + 6) - mitte(S)) / 6 * 0.35; }
  // --- Riemen ---
  /** Griff aus den Händen holen, im Raum des Bootes */
  _griff(s, k, dt) {
    const i = this.teams[s.t][k], r = s.r[k]; A.set(0, 0, 0); let n = 0; if ((this.taub[i] ?? 0) < this.t) for (const d of ['L', 'R']) { if (selbst(i)) { if (rig[d].rud) { A.add(s.g.worldToLocal(rig[d].palm.clone())); n++; } } else if (haelt(i, d)) { B.copy(s.g.worldToLocal(leute.handAt(i, d, v3()))); if (B.distanceTo(r.H) < 0.75) { A.add(B); n++; } } }
    r.halt = n > 0; const e = k ? 1 : -1, P = DOLLE[k]; if (n) { A.divideScalar(n); A.x = P.x - e * clamp(e * (P.x - A.x), 0.38, 0.92); A.y = clamp(A.y, 0.12, 1.22); A.z = clamp(A.z, P.z - 0.62, P.z + 0.6); r.H.lerp(A, 1 - Math.exp(-22 * dt)); } else r.H.lerp(this._ruhe(k), 1 - Math.exp(-4 * dt));
    D.copy(P).sub(r.H).normalize(); r.d.copy(D); r.blatt.copy(P).addScaledVector(D, BLATT); if (r.alt && dt > 0) r.vz = nach(r.vz, clamp((r.blatt.z - r.alt.z) / dt, -7, 7), 25, dt); (r.alt ??= v3()).copy(r.blatt); r.tief = clamp((0.06 - (r.blatt.y + DECK)) / 0.14);
    B.copy(P).addScaledVector(D, -INNEN); M.compose(B, Q.setFromRotationMatrix(M.lookAt(D, C.set(0, 0, 0), UP)), EINS); M.premultiply(s.g.matrixWorld); this.riemen.set(s.t * 2 + k, M);
  }
  /** Boot rechnen (nur beim Ersten des Teams): Blätter, Strömung, Ufer, Felsen, andere Boote */
  _rechne(s, dt) {
    const c = Math.cos(s.a), q = Math.sin(s.a), S = -s.z, dm = (mitte(S + 0.5) - mitte(S - 0.5)), fl = Math.hypot(dm, 1), sx = dm / fl * STROM, sz = -1 / fl * STROM; let u = -((s.vx - sx) * q + (s.vz - sz) * c), quer = (s.vx - sx) * c - (s.vz - sz) * q; const T = this.takt[s.t] ??= { n: 0 };
    s.r.forEach((r, k) => { const e = k ? 1 : -1, v = r.vz - u, zieht = r.tief > 0.45 && v > 0.7 && r.halt; if (zieht && !r.zug) { r.seit = this.t; if (Math.abs(this.t - s.r[1 - k].seit) < 0.24) { s.schlag = this.t; T.n++; } else if (this.t - s.r[1 - k].seit > 0.6) T.n = 0; } r.zug = zieht; const kraft = v * r.tief * (r.halt ? 0.82 : 0.12) * (v > 0 && this.t - s.schlag < 0.75 ? 1.32 : 1); u += kraft * dt; s.w += e * kraft * 0.36 * dt; });
    u *= Math.exp(-0.36 * dt); quer *= Math.exp(-1.5 * dt); s.w *= Math.exp(-1.9 * dt); s.a = clamp(s.a + s.w * dt, -1.25, 1.25); s.w -= s.a * 0.25 * dt; const c2 = Math.cos(s.a), q2 = Math.sin(s.a); s.vx = sx - u * q2 + quer * c2; s.vz = sz - u * c2 - quer * q2; s.x += s.vx * dt; s.z += s.vz * dt; s.u = u;
    const stoss = (x, z, nx, nz, tief, hart) => { s.x += nx * tief; s.z += nz * tief; const v = s.vx * nx + s.vz * nz; if (v < 0) { s.vx -= nx * v * 1.35; s.vz -= nz * v * 1.35; } const hx = x - s.x, hz = z - s.z; s.w += clamp((hz * nx - hx * nz) * -v * 0.25, -0.5, 0.5); if (v < -0.6 && s.bum < this.t - 0.6) { s.bum = this.t; if (hart) this.send('rums', { t: s.t, p: [+x.toFixed(1), +z.toFixed(1)] }); } };
    for (const o of [-1.45, 0, 1.45]) { const x = s.x + q2 * o, z = s.z + c2 * o, rr = o ? 0.72 : 1.05, m = mitte(clamp(-z, 0, L + 20)), ab = x - m; if (Math.abs(ab) > this.HB - rr * 0.8) stoss(x, z, -Math.sign(ab), 0, Math.abs(ab) - this.HB + rr * 0.8, true); for (const f of this.fels) { const dx = x - f.x, dz = z + f.s, d = Math.hypot(dx, dz), R = f.r + rr; if (d < R && d > 0.01) stoss(x, z, dx / d, dz / d, R - d, true); }
      for (const j of this.boote) if (j !== s) for (const p of [-1.45, 0, 1.45]) { const dx = x - j.x - Math.sin(j.a) * p, dz = z - j.z - Math.cos(j.a) * p, d = Math.hypot(dx, dz), R = rr + (p ? 0.72 : 1.05); if (d < R && d > 0.01) stoss(x, z, dx / d, dz / d, (R - d) * 0.5, false); } }
    if (s.z > 3) { s.z = 3; s.vz = Math.min(0, s.vz); } s.best = Math.max(s.best, -s.z); if (this.running) { const i = this.teams[s.t][0]; if (s.best >= L) { if (!s.da) { s.da = true; this.set(i, L + 10); this.sieg(s.t); } } else this.set(i, Math.floor(s.best)); }
  }
  /** Mit dem Blatt gegen fremde Boote und Köpfe */
  _fegen(s, k, dt) {
    const i = this.teams[s.t][k], r = s.r[k]; if (!net.runs(i) || !r.halt || !this.running) return; const p = s.g.localToWorld(A.copy(r.blatt)), a = s.g.localToWorld(B.copy(DOLLE[k])).clone(), e = p.clone(); C.copy(p).sub(a); const v = r.vz * 0.9; void dt; for (const j of this.boote) { if (j === s || j.g.position.distanceTo(s.g.position) > 7) continue; j.g.worldToLocal(D.copy(p)); if (Math.abs(D.x) < 1.2 && Math.abs(D.z) < 2.3 && p.y > 0.05 && p.y < 1.0 && (s.kalt[j.t + 'b' + k] ?? 0) < this.t && Math.abs(v) > 0.5) { s.kalt[j.t + 'b' + k] = this.t + 0.45; const n = v3(j.x - s.x, 0, j.z - s.z).normalize(), f = clamp(Math.abs(v) * 0.38, 0.4, 1.5); this.send('rempel', { t: j.t, v: [+(n.x * f).toFixed(2), +(n.z * f).toFixed(2)], w: +(rand(0.12, 0.3) * Math.sign(D.z * n.x || 1)).toFixed(2) }); this.send('rempel', { t: s.t, v: [+(-n.x * f * 0.6).toFixed(2), +(-n.z * f * 0.6).toFixed(2)], w: 0 }); }
      if (Math.abs(v) > 1.7) for (const z of this.teams[j.t]) { if ((this.taub[z] ?? 0) > this.t - 1.6) continue; const h = leute.head(z, v3()), t = clamp(h.clone().sub(a).dot(C) / C.lengthSq(), 0, 1.18); if (t > 0.4 && h.distanceTo(D.copy(a).addScaledVector(C, t)) < 0.27) { this.send('hieb', { i: z, von: i }); if (selbst(i)) for (const x of rig.hands) x.buzz(0.9, 120); } } } void e;
  }
  immer(dt) {
    const hz = rig.head.z; for (const m of this.stueck.children) { const k = m.geometry.boundingSphere; m.visible = Math.abs(k.center.z - hz) - k.radius < 50; } // dahinter ist alles Nebel
    this.fluss.position.z = -86 - (this.zugt = ((this.zugt ?? 0) + dt * STROM) % 9);
    if (!this.boote[0].r) return; const T = this.t;
    for (const s of this.boote) {
      const eigen = net.runs(this.teams[s.t][0]); if (this.running && !eigen && s.ziel) { const z = s.ziel, al = Math.min(0.5, T - z.seit), e = 1 - Math.exp(-8 * dt); s.x += s.vx * dt; s.z += s.vz * dt; s.a += s.w * dt; s.x += (z.x + z.vx * al - s.x) * e; s.z += (z.z + z.vz * al - s.z) * e; s.a += (z.a + z.w * al - s.a) * e; s.vx = z.vx; s.vz = z.vz; s.w = z.w; }
      s.g.position.set(s.x, DECK, s.z); s.g.rotation.y = s.a; s.g.updateMatrixWorld(true); for (const k of [0, 1]) { this._griff(s, k, dt); const r = s.r[k]; if (r.tief > 0.3 && Math.abs(r.vz) > 0.8 && Math.random() < dt * 26) { s.g.localToWorld(A.copy(r.blatt)); A.y = 0.06; fx.blood(A, 1, 0.045, 0); } if (r.tief > 0.5 && r.letzt <= 0.5 && this.running) play('platsch', { at: s.g.localToWorld(A.copy(r.blatt)), vol: 0.3, rate: rand(0.8, 1.1) }); r.letzt = r.tief; }
      if (this.running && eigen) { this._rechne(s, dt); if (net.active && (s.sn = (s.sn ?? 0) - dt) < 0) { s.sn = 0.14; const z = x => +x.toFixed(2); this.send('bt', { t: s.t, x: z(s.x), z: z(s.z), a: z(s.a), vx: z(s.vx), vz: z(s.vz), w: z(s.w) }); } } for (const k of [0, 1]) this._fegen(s, k, dt);
      // Trommler: schlägt mit, wenn beide zugleich ziehen, sonst gibt er den Takt vor
      const ph = (T / 1.25) % 1; if (this.running && ph < (s.ph ?? 0)) { play('trommel', { at: s.g.position, vol: 0.4, rate: 0.7 }); } s.ph = ph; for (const k of [0, 1]) { const h = s.S[k], q = (ph + (k ? 0.5 : 0)) % 1, hoch = Math.sin(q * Math.PI) ** 0.7; h.rotation.set(0.2 - hoch * 1.1, (k ? -1 : 1) * 0.42, 0, 'YXZ'); }
    }
    this.arme.forEach((m, k) => { m.rotation.set(0.14 * Math.sin(T * 0.9 + k * 2), T * 0.12 + k, 0.16 * Math.sin(T * 0.7 + k)); }); if (this.hud) { const t = this.team(this.mich), S = t === undefined ? Math.max(...this.boote.map(s => -s.z)) : -this.boote[t].z, z = this.tore.find(x => x > S + 3) ?? L; this.hud.position.set(mitte(z), z === L ? 7.6 : 5.35, -z + 0.2); }
  }
  zeig(v) { return Math.round(v) + ' m'; }
  ende() { for (const h of rig.hands) { h.rud = false; h.pose = null; } }
  ich(i, dt) {
    const t = this.team(i), k = this.teams[t].indexOf(i), s = this.boote[t], r = s.r[k], taub = (this.taub[i] ?? 0) > this.t; rig.drive = Math.hypot(s.vx, s.vz) * 0.7; const G = s.g.localToWorld(v3().copy(r.H));
    if (!rig.xr && rig.hands.some(h => h.any)) { const f = this.t * 1.5 % 1, z = f < 0.5 ? 0.02 - f * 1.36 : -0.66 + (f - 0.5) * 1.36, m = rig.keys.has(k ? 'KeyD' : 'KeyA'); for (const h of rig.hands) { h.rud = true; h.pos.copy(s.g.localToWorld(v3((k ? 1 : -1) * 0.37, f < 0.5 || m ? 1.05 : 0.78, m ? -0.3 : z))); } }
    for (const h of rig.hands) { if (!h.any || taub) { if (h.rud) h.pose = null; h.rud = false; continue; } if (h.anyDown && h.palm.distanceTo(G) < 0.36) { h.rud = true; h.buzz(0.4, 40); } if (!h.rud) continue; if (h.palm.distanceTo(G) > 0.6) { h.rud = false; h.pose = null; h.buzz(0.6, 60); continue; } h.pose = 'griff'; const u = rig.hands.every(x => x.rud), o = u ? (h.side === 'L' ? -1 : 1) * 0.07 : 0, d = v3().copy(r.d).applyQuaternion(s.g.getWorldQuaternion(Q)); kleb(h, G.clone().addScaledVector(d, o * (k ? 1 : -1)), zeige(v3(0, 0.1, -1).applyQuaternion(s.g.getWorldQuaternion(Q)))); if (r.tief > 0.4 && Math.abs(r.vz) > 0.6 && Math.random() < dt * 14) h.buzz(clamp(Math.abs(r.vz) * 0.12, 0.05, 0.5), 30); }
  }
  bot(i, dt, b) {
    const t = this.team(i), T = this.teams[t], k = T.indexOf(i), j = T[1 - k], s = this.boote[t], e = k ? 1 : -1, c = this.cd[i] ??= { p: 0, hieb: rand(3, 7), h: 0, fehl: 0 }, mensch = !net.isBot(j), S = -s.z; b.H = { x: 0, y: 0, z: 0, pitch: 0 }; if ((this.taub[i] ?? 0) > this.t) { b.L = b.R = null; b.H = { y: -0.25, pitch: -0.7, roll: e * 0.4 }; return; }
    // Kurs: Flussmitte ein Stück voraus, um Felsen herum
    const soll = Galeere.kurs(s, this), err = wrap(soll - s.a) - s.w * 0.5; let kraft = clamp(1 + e * err * 2.1, 0.05, 1);
    // Takt: Bots teilen sich eine Phase, beim Menschen übernimmt der Bot dessen Zug
    const per = 1.42 - this.skill * 0.25; let gang = per * rand(0.92, 1.1); if (mensch) { const r = s.r[1 - k], T = this.t; if (r.zug && !c.zug) { const ab = T - (c.letzt ?? -9); if (ab > 0.6 && ab < 2.8) c.per = (c.per ?? ab) * 0.4 + ab * 0.6; c.letzt = T; c.p = 0.05; } c.zug = r.zug; gang = c.per ?? per; if (c.p > 0.9 && T - (c.letzt ?? -9) > gang * 1.15 && T - (c.letzt ?? -9) < 3) c.p = 0.93; } else if (k) { const o = this.cd[j]; if (o && Math.abs(wrap((o.p - c.p) * 6.283)) > 0.5 + (1 - this.skill) * 0.8) c.p = o.p; } c.p = (c.p + dt / gang) % 1; const f = c.p, zieh = f < 0.46; let z = zieh ? 0.04 - 0.68 * (f / 0.46) * (0.35 + 0.65 * kraft) : -0.62 + 0.66 * (f - 0.46) / 0.54, y = zieh ? 1.06 : 0.82; if (kraft < 0.22 && err * e < -0.25) { z = -0.28; y = 1.08; } else if (kraft < 0.3) y = 0.82;
    // Gegner längsseits: ausholen und fegen
    c.hieb -= dt; if (c.h <= 0 && c.hieb < 0) { c.hieb = rand(4, 9) - this.skill * 2; const o = this.boote.find(o => o !== s && (o.x - s.x) * e > 1.4 && (o.x - s.x) * e < 4.0 && Math.abs(o.z - s.z) < 1.4); if (o) c.h = 1.1; } if (c.h > 0) { c.h -= dt; const q = 1 - c.h / 1.1; y = 0.3; z = q < 0.45 ? 0.2 : 0.2 - 1.05 * clamp((q - 0.45) / 0.3); }
    const H = v3(e * 0.37, y, z).sub(SITZ[k]), d = v3(e * 0.15, 0.1, -1); b.speed = 20; b.R = bhand(H.clone().add(v3(0.06, 0, 0)), d); b.L = bhand(H.clone().add(v3(-0.06, 0, 0)), d); b.H.z = -0.1 - (z + 0.3) * -0.25; b.H.pitch = -0.08; b.yaw = 0;
  }
}
