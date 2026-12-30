// Handhebelwagen auf parallelen Gleisen: Die Partner drücken abwechselnd, legen mit dem Stock Weichen um und schubsen Kühe von den Schienen, am liebsten zum Nachbarn.
import { T3, Bau, THREE, W, v3, clamp, rand, rig, leute, fx, play, make, many, mood, lamp, still, Batch, plane, sky, damp, bin, fetzen, tube, euler } from './_mgt3.js';

const A = v3(), B = v3(), GL = 3.4, L = 190, HY = 1.05, BEI = 0.42, UML = 16, TAFEL = 11;
export class Draisine extends T3 {
  static titel = 'Draisine'; static form = 'team'; static art = 'Wettfahrt'; static zeit = 90; static musik = 'kirmes'; static guertel = false; static einheit = 'Meter'; static paket = 'mgt3'; static nah = 12;
  static text = {
    ziel: 'Pumpt euren Wagen als Erste durch das Zieltor. Einer steht links am Hebel, der andere rechts.',
    links: 'Greif deine Stange und drück sie hinunter, während dein Partner seine hochlässt. Dann umgekehrt, immer im Wechsel.',
    rechts: 'In der äußeren Hand hast du einen Stock. Schlag damit die Scheibe am Gleis um, sonst rumpelt ihr über das Nebengleis.',
    koerper: 'Stoß Kühe mit dem Stock vom Gleis. Der Stock trifft auch Köpfe auf dem Wagen neben euch.',
    punkte: 'Es zählt die Strecke in Metern. Wer durchs Tor fährt, gewinnt sofort.', tipp: 'Zählt laut mit. Drückt ihr beide gleichzeitig, bewegt sich nichts. Eine gestoßene Kuh landet oft beim Nachbarn.' };
  static tasten = [['B', 'greif', 'Hebelstange festhalten'], ['B', 'hand', 'Hoch und runter im Wechsel'], ['B', 'hand', 'Stock: Weichen, Kühe, Köpfe']];
  static film = { ab: 9, folge: true, k: [[3.6, 2.4, -3.2, 0.4, 1, 0.4, 62], [-2.6, 2.6, 3.4, 0.6, 1, -3.5, 60]] };
  schatten = false;

  build() {
    const g = this.root, r = this.rng, n = this.teams.length, BB = n * GL / 2; this.bahn = t => (t - (n - 1) / 2) * GL; mood({ sun: [0.5, 0.7, 0.35], shade: 0.5, light: 0.98, fog: [0.42, 26, 85, 1] }); this.rund = false; this.arten = { stab: ['mgt3_stab'] };
    g.add(sky({ seed: 11, top: 0.18, low: 0.45, stars: false, clouds: 11 })); const bo = plane(120, L + 90, 'gras', { tile: 7, tex: { tone: 0.4 } }); bo.position.set(0, -0.12, -L / 2 + 15); g.add(bo); const sch = plane(BB * 2 + 0.8, L + 40, 'erde', { tile: 3, tex: { tone: 0.5 } }); sch.position.set(0, -0.01, -L / 2 + 10); g.add(sch);
    this.wei = []; this.teams.forEach((_, t) => { for (let k = 0; k < 6; k++) this.wei.push({ t, s: 22 + k * 31 + (k % 2 ? 3 : 0), e: k % 2 ? 1 : -1 }); });
    const b = new Bau(), sw = many('kiste', 1); void sw; this.teams.forEach((_, t) => { const x = this.bahn(t); for (const e of [1, -1]) b.k(0.07, 0.1, L + 36, x + e * 0.38, 0.03, -L / 2 + 10, 0.75); });
    for (const w of this.wei) { const x = this.bahn(w.t); for (const e of [1, -1]) b.dazu(tube(Array.from({ length: 9 }, (_, k) => { const s = w.s + 4 + k / 8 * UML; return v3(x + e * 0.38 + this._ab(w, s), 0.02, -s); }), 0.045, 0.6, { seg: 18, sides: 4 })); for (let k = 0; k < 8; k++) b.k(0.5, 0.26, 0.4, x + 0.95 + rand(-0.4, 0.4), 0.05, -(w.s + 8 + k), 0.3, k, 0.3, 0.2); }
    for (const e of [1, -1]) { b.k(0.4, 5.4, 0.4, e * (BB + 0.5), 2.7, -L, 0.14); for (let k = 0; k < 14; k++) b.k(0.12, 6.4, 0.12, e * (BB + 2.6), 3.1, -k * 17, 0.16).k(1.2, 0.08, 0.08, e * (BB + 2.6), 5.7, -k * 17, 0.16); b.k(0.03, 0.03, L + 20, e * (BB + 2.1), 5.76, -L / 2, 0.1).k(0.03, 0.03, L + 20, e * (BB + 3.1), 5.76, -L / 2, 0.1); } for (let k = 0; k < Math.ceil(BB * 2 / 0.5); k++) for (let j = 0; j < 2; j++) b.k(0.5, 0.5, 0.12, -BB + 0.25 + k * 0.5, 4.6 + j * 0.5, -L, (k + j) % 2 ? 0.95 : 0.06); b.fertig(g);
    const schw = many(schwelle(), Math.ceil((L + 34) / 1.05) * n); let c = 0; this.teams.forEach((_, t) => { for (let z = 24; z > -L - 10; z -= 1.05) if (c < schw.count) schw.set(c++, A.set(this.bahn(t), 0.0, z), 0.02 * Math.sin(z * 3), 1); }); schw.nur(c); schw.mesh.userData.own = true; this.schwM = schw; g.add(schw.group);
    const k = new Batch(36); for (let z = 12; z > -L - 34; z -= 6.5) for (const e of [1, -1]) { const x = e * (BB + r.range(4.5, 9)), id = r.pick(['baum1', 'baum2', 'fels1', 'vogelscheuche', 'zaun', 'grab2', 'mgt3_kuh', 'galgen', 'grasbueschel']); k.put(id, x, -0.1, z, id === 'zaun' ? 1.57 : r.range(0, 6), id === 'grasbueschel' ? 2.2 : 1); if (r.f() < 0.45) k.put(r.pick(['haus1', 'haus3', 'baum3', 'kapelle', 'fratzenbaum', 'baum1']), e * (BB + r.range(15, 26)), -0.1, z - 3, r.range(0, 6), r.range(0.9, 1.4)); } for (const e of [1, -1]) k.put('leichenhaufen', e * (BB + 2.4), 0, -L + 4, e, 0.8); g.add(k.build());
    this.wag = this.teams.map((_, t) => { const o = new THREE.Group(); o.add(make('mgt3_wagen')); const w = make('mgt3_wippe'); w.position.set(0, HY, 0); o.add(w); g.add(o); o.wippe = w; return o; }); this.sitz = {}; this.teams.forEach((T, t) => T.forEach((i, j) => { const o = new THREE.Object3D(), e = j ? 1 : -1; o.position.set(e * 0.6, 0.34, 0.56); this.wag[t].add(o); o.e = e; this.sitz[i] = o; this._st(i, v3(this.bahn(t) + e * 0.6, 0, 0.56), 0); }));
    this.wM = many('mgt3_weiche', this.wei.length); g.add(this.wM.group); this.kM = many('mgt3_kuh', n * TAFEL); g.add(this.kM.group); this.hudAt = [0, 4.1, -9, 0, 1.9];
    this.gleich(() => this.T, 's v w', 'halt'); this.gleich(() => this.wei, '', 'um'); this.gleich(() => this.K, 'x', 'art');
    this.on('um', d => { const w = this.wei[d]; play('metall', { at: v3(this.bahn(w.t) + w.e * 1.35, 1.2, -w.s), vol: 0.9 }); }); this.on('muh', d => { play('hupe', { at: v3(d.x, 1, d.z), vol: 0.8, rate: 0.45 }); play('treffer', { at: v3(d.x, 1, d.z), vol: 0.5 }); this.buzz(d.i, 0.8, 70); });
    this.on('platz', d => { const p = v3(d.x, 0.9, d.z); fetzen(p, 9, 0.02, 1.3); fx.blood(p, 40, 0.12, 0.02); play('kawumm', { at: p, vol: 0.7, rate: 1.2 }); play('hupe', { at: p, vol: 0.9, rate: 0.35 }); for (const i of this.teams[d.t]) this.buzz(i, 1, 300); });
  }
  /** Versatz des Nebengleises */
  _ab(w, s) { const k = clamp((s - w.s - 4) / UML); return 0.95 * Math.min(1, Math.sin(k * Math.PI) * 1.7); }
  quer(t, s) { for (const w of this.wei) if (w.t === t && !w.um && s > w.s + 4 && s < w.s + 4 + UML) return this._ab(w, s); return 0; }
  _setz() { this.teams.forEach((T, t) => { this.wag[t].position.set(this.bahn(t), 0, 0); this.wag[t].updateMatrixWorld(true); }); for (const i of this.players) { const o = this.sitz[i]; leute.anchor(i, o); leute.f[i].stehen = true; const b = leute.body[i]; if (this.isBot(i)) { b.sit = false; b.H = b.L = b.R = null; } if (i === this.mich) { rig.walk = null; rig.seatOn(o, 0); } } }
  stellen() { super.stellen(); this._setz(); }
  weg() { super.weg(); for (const f of leute.f) f.stehen = false; }
  auf() { const r = this.rng, n = this.teams.length; this.T = this.teams.map(() => ({ s: 0, v: 0, w: 0, halt: 0 })); for (const w of this.wei) w.um = false; this.K = []; for (let k = 0; k < TAFEL; k++) this.teams.forEach((_, t) => this.K.push({ x: this.bahn(t), z: -(15 + k * 15.2 + ((k * 7 + 3) % 5)), art: k % 2 && k > 1 && r.f() < 0.35 ? 2 : 0, vx: 0, y: r.range(-0.5, 0.5) + (r.f() < 0.5 ? 0 : Math.PI) + Math.PI / 2, z0: 0 })); void n; for (const i of this.players) this._trag(i, this.sitz[i].e > 0 ? 'R' : 'L', 'stab'); this._setz(); this.kl = {}; }
  aussen(i) { return this.sitz[i].e > 0 ? 'R' : 'L'; }

  rechne(dt) {
    this.T.forEach((T, t) => {
      const z = [null, null]; this.teams[t].forEach((i, j) => { const o = this.wag[t]; for (const s of ['L', 'R']) if (this.zu_(i, s)) { const p = o.worldToLocal(leute.handAt(i, s, A)); if (Math.abs(p.x - (j ? 0.62 : -0.62)) < 0.34 && Math.abs(p.z) < 0.5 && p.y > 0.55 && p.y < 1.75) z[j] = clamp((p.y - HY) / 0.26, -1, 1); } });
      const ziel = z[0] === null && z[1] === null ? T.w : z[0] === null ? z[1] * 0.55 : z[1] === null ? -z[0] * 0.55 : (z[1] - z[0]) / 2, alt = T.w; T.w = damp(T.w, ziel, 14, dt); const nq = this.quer(t, T.s), schlecht = nq > 0.25; if (T.halt > 0) { T.halt = Math.max(0, T.halt - dt); T.v = 0; } else T.v += (0.72 * Math.min(Math.abs(T.w - alt), 0.2) - (schlecht ? 1.3 : 0.42) * T.v * dt);
      T.v = Math.max(0, T.v); T.s += T.v * dt; const x = this.bahn(t) + nq; for (const K of this.K) if (K.art < 2 && Math.abs(K.x - x) < 1.1 && Math.abs(-K.z - T.s - 1) < 0.75 && T.v > 0.3) { K.art = 3; T.halt = 1.5; T.v = 0; this.send('platz', { t, x: K.x, z: K.z }); }
      const m = Math.min(L, Math.floor(T.s)), d = m - this.tp[t]; if (d >= 3 && this.jede('m' + t, 1.5, dt)) this.teamAdd(t, d); if (T.s >= L) { if (d > 0) this.teamAdd(t, d); this.sieg(t); }
    });
    for (const K of this.K) if (K.art === 1) { K.x += K.vx * dt; K.vx *= Math.exp(-0.9 * dt); if (Math.abs(K.vx) < 0.35) { K.art = 0; K.vx = 0; } }
    // Stöcke
    for (const i of this.players) { if (this.hin(i)) continue; const s = this.aussen(i), t = this.team(i), p = this.am(i, s, 0, 0, -1.0), q = this.am(i, s, 0, 0, -0.55, B), k = this.kl[i] ??= { p: p.clone(), v: v3() }, V = A.copy(p).sub(k.p); V.z += this.T[t].v * dt; k.v.lerp(V.divideScalar(Math.max(dt, 0.004)), 0.4); k.p.copy(p); const f = k.v.length();
      for (let e = 0; e < this.wei.length; e++) { const w = this.wei[e]; if (w.um || Math.abs(p.z + w.s) > 0.7) continue; const x = this.bahn(w.t) + w.e * 1.35; for (const o of [p, q]) if (Math.hypot(o.x - x, o.z + w.s) < 0.34 && o.y > 0.4 && o.y < 1.75) { w.um = true; this.send('um', e); this.buzz(i, 0.8, 70); break; } }
      if (f > 0.5) for (const K of this.K) if (K.art === 0 && Math.abs(p.x - K.x) < 0.95 && Math.abs(p.z - K.z) < 0.85 && p.y > 0.35 && p.y < 1.7) { const r = Math.abs(k.v.x) > 0.5 ? Math.sign(k.v.x) : -this.sitz[i].e; K.art = 1; K.vx = r * clamp(2.6 + f * 0.25, 2.6, 3.8); this.send('muh', { i, x: K.x, z: K.z }); break; }
      if (f > 1.2) for (const j of this.gegner(i)) if (!this.hin(j) && (leute.head(j, A).distanceTo(p) < 0.24 || A.distanceTo(q) < 0.24)) this.aua(j, 1.6, null, 24); }
  }
  zeige(dt) {
    this.T.forEach((T, t) => { const o = this.wag[t], x = this.bahn(t) + this.quer(t, T.s), alt = o.position.z; o.position.x = damp(o.position.x, x, 9, dt); o.position.z = -T.s; const ho = Math.abs(o.position.x - this.bahn(t)) > 0.3; o.position.y = 0.05 + (ho && T.v > 0.5 ? 0.018 * Math.sin(T.s * 6) : 0); o.wippe.rotation.z = T.w * 0.41; o.updateMatrixWorld(true); for (const i of this.teams[t]) still(i); if (Math.floor(T.s / 2.6) !== o.takt) { o.takt = Math.floor(T.s / 2.6); if (this.running) play('metall', { at: o.position.clone().setY(0.2), vol: 0.16, rate: 0.6 }); } if (this.teams[t].includes(this.mich)) { rig.drive = Math.abs(alt - o.position.z) / Math.max(dt, 0.004) * 0.3; if (this.hud) this.hud.position.set(0, 4.3, o.position.z - 10); if (ho && T.v > 0.6) this.buzz(this.mich, 0.2, 20); } }); if (this.mich < 0 && this.hud) this.hud.position.z = this.wag[0].position.z - 10;
    const Z = this.wag[Math.max(0, this.team(this.mich) ?? 0)].position.z, sicht = z => z < Z + 9 && z > Z - 58; let k = 0; this.wei.forEach(w => { w.a = damp(w.a ?? 0, w.um ? 1 : 0, 8, dt); if (sicht(-w.s)) this.wM.set(k++, A.set(this.bahn(w.t) + w.e * 1.35, 0, -w.s), euler(0, 0, -w.e * (0.05 + w.a * 1.25))); }); this.wM.nur(k); k = 0; this.K.forEach(K => { const r = K.art === 1; if (K.art < 2 && sicht(K.z)) this.kM.set(k++, A.set(K.x, r ? 0.1 * Math.abs(Math.sin(this.t * 14)) : 0, K.z), euler(0, K.y, r ? 0.14 * Math.sin(this.t * 15) : 0, 'YXZ')); }); this.kM.nur(k);
  }
  mensch(i) { const o = this.sitz[i]; for (const h of rig.hands) if (h.any && h.palm.distanceTo(this.wag[this.team(i)].localToWorld(A.set(o.e * 0.62, HY + o.e * this.T[this.team(i)].w * 0.26, 0.1))) < 0.3) h.buzz(0.12 + Math.min(0.3, this.T[this.team(i)].v * 0.05), 15); }
  /** Alles in Sitzkoordinaten: Ursprung am Boden des Wagens hinter der Stange */
  plan(i, dt) {
    const o = this.sitz[i], t = this.team(i), T = this.T[t], e = o.e, S = this.skill, m = this.kopf(i, { ph: 0, f: rand(-0.4, 0.4), z: 0 }), au = this.aussen(i), inn = au === 'R' ? 'L' : 'R', q = {}; m.ph += dt * (4.4 + S * 2.2); m.f += rand(-1, 1) * dt * (1 - S) * 2; m.f *= Math.exp(-0.5 * dt); const y = HY - 0.34 + e * Math.sin(this.t * (4.4 + S * 2.4) + m.f) * 0.27;
    q[inn] = { p: v3(e * 0.0 - e * 0.02, y, -0.5), d: v3(0, -0.1, -1), zu: true, r: 0.3 }; q[au] = { p: v3(e * 0.16, 1.15, -0.3), d: v3(e * 0.1, 0.5, -1) };
    const ort = (x, h, z) => o.worldToLocal(v3(x, h, z)), fuehr = (z, seit) => { const a = v3(e * 0.12, 1.2, -0.15), d = z.clone().sub(a), l = d.length(); d.normalize(); const p = a.clone().addScaledVector(d, clamp(l - 1.0, 0.05, 0.5)); if (seit) p.x += seit; q[au] = { p, d }; }; const vor = T.v * 0.12;
    for (const w of this.wei) if (w.t === t && !w.um && w.e === e && w.s - T.s > -0.6 && w.s - T.s < 1.9 + vor) { if ((m['w' + w.s] ??= Math.random()) < 0.62 + S * 0.36) fuehr(ort(this.bahn(t) + e * 1.35, 1.2, -w.s)); return q; }
    for (const K of this.K) { const d = -K.z - T.s; if (K.art === 0 && Math.abs(K.x - this.bahn(t)) < 1 && d > 0.5 && d < 2.5 + vor * 2 && (K['b' + t] ??= e) === e) { if ((K['g' + t] ??= Math.random()) < 0.5 + S * 0.42) fuehr(ort(K.x - e * 0.1, 0.9, K.z), -e * 0.22 * Math.sin(this.t * 13)); return q; } }
    if ((m.z -= dt) < 0) { if (m.z < -1) m.z = rand(4, 9); for (const j of this.gegner(i)) { const p = o.worldToLocal(leute.head(j)); if (p.x * e > 0 && p.length() < 2.9) { fuehr(p, 0.25 * Math.sin(this.t * 12)); break; } } } return q;
  }
  kurz(i) { const T = this.T[this.team(i)]; return `${T.s.toFixed(0)} m, ${T.v.toFixed(1)} m/s`; }
}
import { solid } from '../../kern/kulisse.js';
const schwelle = () => solid(new THREE.BoxGeometry(1.25, 0.08, 0.22), 0.26); void W; void bin; void lamp;
