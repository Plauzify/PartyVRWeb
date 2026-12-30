// Im Gewächshaus um Mitternacht: Einer lockt mit der Lampe Motten an, der andere fängt sie im Netz und füttert die Pflanze. Hungert sie, beißt sie den Nächsten.
import { T3, Bau, THREE, W, v3, clamp, rand, leute, fx, play, make, mood, lamp, TAU, Schar, Seil, blick, euler, Batch, plane, sky, damp, bin, fetzen } from './_mgt3.js';

const A = v3(), B = v3(), C = v3(), Q = new THREE.Quaternion(), HUNGER = 20;
export class Fleischfresser extends T3 {
  static titel = 'Fleischfresser'; static form = 'team'; static art = 'Fangen und Füttern'; static zeit = 90; static musik = 'spuk'; static guertel = false; static einheit = 'Futter'; static paket = 'mgt3';
  static text = {
    ziel: 'Füttert eure Pflanze mit Motten. Jede Motte zählt einen Punkt, dicke zählen drei.',
    links: 'Lampe: Halte den Trigger und leuchte eine Motte an. Zieh sie mit dem Lichtkegel langsam zu euch herüber.',
    rechts: 'Netz: Schwing es durch die Motten, bis zu vier passen hinein. Halte es über das Maul und drück den Trigger.',
    koerper: 'Eine hungrige Pflanze reißt das Maul auf und brüllt. Geh sofort in die Knie, dann schnappt sie über dich hinweg.',
    punkte: 'Nach je zehn Punkten hat sie Kraft: Leuchtet einem Gegner ins Gesicht, und ihre Ranke holt sich drei Punkte.', tipp: 'Leuchtet die Lampe eines anderen Teams dieselbe Motte an, gewinnt, wer näher dran ist.' };
  static tasten = [['B', 'trigger', 'Leuchten, Netz ausleeren'], ['B', 'hand', 'Netz schwingen, Lampe richten'], ['B', 'hand', 'Vor dem Biss ducken']];
  static film = { ab: 12, folge: false, k: [[2.6, 2.3, 1.6, -0.1, 1.1, -1.2, 60], [-2.4, 1.7, -1.2, 0.2, 1.1, 0, 55]] };
  ruhig = true;

  build() {
    const g = this.root, r = this.rng, n = this.teams.length, R = this.R = 2.5 + n * 0.25, H = 7.2; mood({ sun: [0.3, 0.9, -0.25], shade: 0.52, light: 1.05, fog: [0.2, 9, 30, 1] }); this.ringstand(R); this.teams.forEach((T, t) => { this.platz(t, 0, -0.6, 0.1); this.platz(t, 1, 0.6, 0.1); }); this.arten = { lampe: ['mgt3_lampe'], netz: ['mgt3_netz'] };
    g.add(sky({ seed: 5, top: 0.08, low: 0.32 }), plane(H * 2, H * 2, 'pflaster', { round: true, tile: 2.8, tex: { tone: 0.6 } }));
    // Glashaus: eiserne Rippen, die sich oben treffen
    const b = new Bau(), N = 16; for (let k = 0; k < N; k++) { const a = k / N * TAU, s = Math.sin(a), c = Math.cos(a), w = 2 * H * Math.tan(Math.PI / N); b.k(0.12, 3.2, 0.12, s * H, 1.6, c * H, 0.12, a); const L = Math.hypot(H, 3), m = v3(s * H / 2, 4.7, c * H / 2); b.k(0.09, 0.09, L, m.x, m.y, m.z, 0.12, a, Math.atan2(3, H)); const e = (k + 0.5) / N * TAU, S = Math.sin(e), C_ = Math.cos(e), q = H * Math.cos(Math.PI / N); b.k(w * 0.98, 0.7, 0.16, S * q, 0.35, C_ * q, 0.34, e); for (const [y, f] of [[1.7, 1], [3.2, 1], [4.2, 0.67], [5.2, 0.34]]) b.k(w * f, 0.05, 0.06, S * q * f, y, C_ * q * f, 0.14, e); } b.z(0.4, 0.3, 0, 6.2, 0, 0.12).z(0.03, 1.1, 0, 6.9, 0, 0.12); b.fertig(g);
    const k = new Batch(30); for (let e = 0; e < 12; e++) { const a = (e + 0.5) / 12 * TAU, q = H - r.range(0.7, 1.3), x = Math.sin(a) * q, z = Math.cos(a) * q, id = ['palme', 'augenblume', 'pilz', 'augenblume', 'grasbueschel', 'pilz'][e % 6]; k.put(id, x, 0, z, r.range(0, 6), { palme: 0.8, augenblume: 1.5, pilz: 1.1, mgt3_pflanze: 1, grasbueschel: 1.8 }[id]); } for (let e = 0; e < 4; e++) { const a = e * 1.57 + 0.3; k.put('puppe', Math.sin(a) * 5.4, 4.2, Math.cos(a) * 5.4, a, 0.9); k.put('haus' + (1 + e % 3), Math.sin(a) * 19, -0.3, Math.cos(a) * 19, a + 3.1, 1); } k.put('brunnen', 0, -0.35, 0, 0, 0.42); g.add(k.build());
    this.teile = this.teams.map((_, t) => { const o = new THREE.Group(); this.S[t].add(o); o.position.set(0, 0, -0.42); const p = make('mgt3_pflanze'), u = make('mgt3_maulu'), k = make('mgt3_maulo'), h = new THREE.Group(); h.position.set(0, 0.76, 0); h.add(u, k); h.rotation.set(-0.5, Math.PI, 0); o.add(p, h); return { o, h, u, k }; }); this.namen(2.5, -0.5);
    this.mM = new Schar(g, 'mgt3_motte', 26); this.ranke = new Seil(g, 14, 0.05, 0.2); this.ranke.m.group.visible = false; this.lk = new Schar(g, this._kegel(), 4, { line: false, alpha: 0.13, glow: true }); this.hudAt = [0, 3.5, -5.4, 0, 1.25]; this.schatten = { r: 7, at: [0, 0, 0] };
    this.gleich(() => this.m, 'x y z', 'art dick'); this.gleich(() => this.T, 'hung', 'voll beute an gr');
    this.on('fang', d => { const p = v3(...d.p); fx.puff(p, 4, 0.05, 0.9); play('flattern', { at: p, vol: 0.7, rate: 1.5 }); this.buzz(d.i, 0.7, 60); });
    this.on('friss', d => { const q = this.teile[d.t], p = q.h.getWorldPosition(v3()); q.happ = 0.5; fx.blood(p, 16, 0.05, 0.02); play('knochen', { at: p, vol: 0.8, rate: 0.8 }); play('platsch', { at: p, vol: 0.6 }); for (const i of this.teams[d.t]) this.buzz(i, 0.4, 80); });
    this.on('biss', d => { const q = this.teile[d.t], p = v3(...d.p); q.happ = 0.7; q.nach = p; play('zombie', { at: p, vol: 1, rate: 0.7 }); play('knochen', { at: p, vol: 1 }); if (d.ab) { fx.word('Daneben!', p.clone().setY(1.9), 0.13); } });
    this.on('ranke', d => { this.rk = { t: this.t, a: d.a, b: d.b }; const p = leute.head(d.b); play('wurf', { at: p, vol: 1, rate: 0.5 }); fetzen(p, 3, 0.02, 0.7); play('zombie', { at: p, vol: 0.8 }); });
  }
  _kegel() { const g = new THREE.ConeGeometry(0.62, 2.6, 18, 1, true); g.rotateX(Math.PI / 2); g.translate(0, 0, -1.5); const m = plane(1, 1, 'papier'); void m; return bodyGeo(g); }
  auf() { const n = 5 + this.teams.length * 3; this.m = Array.from({ length: n }, (_, k) => this._motte({ dick: +(k % 5 === 0) }, this.rng.range(0, TAU), this.rng.range(0.2, 1.6), this.rng.range(1.1, 1.9))); this.T = this.teams.map(() => ({ hung: 0.15, voll: 0, beute: 0, an: 0, gr: 0, rache: 0 })); this.rk = null; for (const T of this.teams) { this._trag(T[0], this.main(T[0]), 'lampe'); this._trag(T[1], this.main(T[1]), 'netz'); } this.rp = {}; }
  _motte(m, a, q, y) { return Object.assign(m, { x: Math.sin(a) * q, z: Math.cos(a) * q, y, art: -1, ab: this.t + 3.5, ph: a * 7, vx: 0, vy: 0, vz: 0 }); }
  maul(t, out = v3()) { return this.S[t].localToWorld(out.set(0, 0.95 * (1 + 0.035 * Math.min(12, this.T[t].gr)), -0.55)); }

  rechne(dt) {
    for (const m of this.m) if (this.t < 1 && m.y < 3) m.ab = 0;
    const licht = this.T.map((T, t) => { const i = this.teams[t][0], s = this.main(i), an = this.zu_(i, s); T.an = +an; if (!an) { T.rache = 0; return null; } const p = this.am(i, s, 0, 0, -0.2), d = this.richt(i, s);
      if (T.voll) { let hit = -1; for (const j of this.gegner(i)) { const k = leute.head(j).sub(p); if (k.normalize().dot(d) > 0.985) hit = j; } T.rache = hit >= 0 ? T.rache + dt : 0; if (T.rache > 0.45) { T.voll = 0; T.rache = 0; this.send('ranke', { a: t, b: hit }); const u = this.team(hit), w = Math.min(3, this.tp[u]); if (w) this.teamAdd(u, -w); this.teamAdd(t, 3, this.maul(t).add(A.set(0, 0.6, 0))); this.aua(hit, 2, null, 26); } } return { p, d }; });
    const netze = this.teams.map(T => { const i = T[1], s = this.main(i), p = this.am(i, s, 0, -0.05, -0.72), a = this.rp[i], v = a ? p.distanceTo(a) / Math.max(dt, 0.004) : 0; this.rp[i] = p.clone(); (this.rv ??= {})[i] = Math.max((this.rv[i] ?? 0) * Math.exp(-9 * dt), Math.min(v, 9)); return { i, p, v: this.rv[i] }; });
    const voll = this.teams.map(() => 0), platz = Math.ceil(this.m.length / (this.teams.length + 1)); // eine Lampe lockt nie den ganzen Schwarm, sonst geht das andere Team leer aus
    for (const m of this.m) {
      if (m.art >= 0) { const N = netze[m.art]; A.copy(N.p); m.x = A.x + 0.05 * Math.sin(this.t * 17 + m.ph); m.y = A.y - 0.12 + 0.04 * Math.sin(this.t * 23 + m.ph * 2); m.z = A.z + 0.05 * Math.cos(this.t * 19 + m.ph); continue; }
      const t = this.t + m.ph; B.set(Math.sin(t * 0.9 + m.ph) * 1.7 - m.x, 1.5 + 0.35 * Math.sin(t * 0.7) - m.y, Math.cos(t * 0.8 + m.ph * 2) * 1.7 - m.z).multiplyScalar(0.7); let bd = 5, L = null, wo = -1; licht.forEach((l, t) => { if (!l || voll[t] >= platz) return; A.set(m.x, m.y, m.z).sub(l.p); const d = A.length(); if (d < bd && A.dot(l.d) / d > 0.9) { bd = d; L = l; wo = t; } }); if (L) voll[wo]++;
      if (L) { B.multiplyScalar(0.25); A.copy(L.p).addScaledVector(L.d, 0.55); A.x -= m.x; A.y -= m.y; A.z -= m.z; B.addScaledVector(A.normalize(), bd > 0.8 ? 4.6 : 0.6); } B.x += Math.sin(t * 9) * 1.2; B.y += Math.cos(t * 11) * 1.4; B.z += Math.sin(t * 10 + 2) * 1.2;
      m.vx = damp(m.vx, B.x, 2.4, dt); m.vy = damp(m.vy, B.y, 2.4, dt); m.vz = damp(m.vz, B.z, 2.4, dt); m.x += m.vx * dt * 0.6; m.y += m.vy * dt * 0.6; m.z += m.vz * dt * 0.6; m.y = clamp(m.y, 0.7, 4.6);
      netze.forEach((N, t) => { if (m.art < 0 && this.t > m.ab && this.T[t].beute < 4 && N.v > 1.3 && !this.hin(N.i) && A.set(m.x, m.y, m.z).distanceTo(N.p) < 0.23) { if (!this.istMensch(N.i)) { if ((this.T[t].satt ?? 0) > this.t) return; this.T[t].satt = this.t + 0.95 * (1 - this.skill); } m.art = t; this.T[t].beute++; this.send('fang', { i: N.i, p: [m.x, m.y, m.z] }); } });
    }
    this.T.forEach((T, t) => {
      const N = netze[t], M = this.maul(t), s = this.main(N.i); T.leer = this.zu_(N.i, s) ? (T.leer ?? 0) + dt : 0; if (T.beute && T.leer > 0.3 && Math.hypot(N.p.x - M.x, N.p.z - M.z) < 0.36 && N.p.y > M.y - 0.35 && N.p.y < M.y + 0.75) { let w = 0; for (const m of this.m) if (m.art === t) { w += m.dick ? 3 : 1; this._motte(m, rand(0, TAU), rand(0, 1), 4.6); } T.beute = 0; T.hung = Math.max(0, T.hung - 0.3 - w * 0.15); if (Math.floor((T.gr + w) / 10) > Math.floor(T.gr / 10)) T.voll = 1; T.gr += w; this.teamAdd(t, w, M.clone().add(A.set(0, 0.45, 0))); this.send('friss', { t }); }
      const alt = T.hung; T.hung += dt / HUNGER * (1 + this.t * 0.004); if (alt < 0.86 && T.hung >= 0.86) play('zombie', { at: M, vol: 1, rate: 0.55 });
      if (T.hung >= 1) { T.hung = 0.42; let z = -1, bd = 9; for (const i of this.teams[t]) { const d = leute.head(i, A).distanceTo(M) * rand(0.9, 1.1); if (d < bd) { bd = d; z = i; } } const p = leute.head(z), ab = p.y < 1.33; this.send('biss', { t, p: p.toArray(), ab }); if (!ab) { this.aua(z, 2.2, p, 36); const w = Math.min(2, this.tp[t]); if (w) this.teamAdd(t, -w, p.clone().add(A.set(0, 0.3, 0))); } }
    });
  }
  zeige(dt) {
    this.mM.beginn(); for (const m of this.m) { const f = Math.sin(this.t * 26 + m.ph), y = Math.atan2(-(m.vx || Math.sin(m.ph)), -(m.vz || 1)); this.mM.setz(A.set(m.x, m.y + f * 0.012, m.z), euler(0.25, y, f * 0.5, 'YXZ'), C.setScalar(m.dick ? 1.45 : 0.85).multiply(B.set(0.75 + 0.25 * f, 1, 1))); } this.mM.ende();
    this.lk.beginn(); this.teile.forEach((q, t) => { const T = this.T[t], i = this.teams[t][0], s = this.main(i); if (this.running && (bin(i) ? this.druck[i][s] : T.an) && !this.hin(i)) this.lk.setz(this.am(i, s, 0, 0, -0.18, A), this.lage(i, s, this._l ??= {}).q); q.happ = Math.max(0, (q.happ ?? 0) - dt); const wut = clamp((T.hung - 0.72) / 0.2), auf = 0.28 + 0.1 * Math.sin(this.t * 1.6 + t) + 0.75 * wut, h = q.happ > 0 ? Math.abs(Math.sin(q.happ * 13)) * 0.4 : auf; q.k.rotation.x = damp(q.k.rotation.x, -h * 0.9, 16, dt); q.u.rotation.x = damp(q.u.rotation.x, h * 0.45, 16, dt); const S = damp(q.o.scale.x, 1 + 0.035 * Math.min(12, T.gr), 4, dt); q.o.scale.setScalar(S);
      if (q.happ > 0 && q.nach) { A.copy(q.nach); q.o.worldToLocal(A).sub(q.h.position); q.dy = Math.atan2(A.x, A.z); q.vor = 0.45; } else { q.nach = null; q.vor = 0; q.dy = Math.PI + 0.4 * Math.sin(this.t * 0.8 + t * 2) + (wut ? 0.12 * Math.sin(this.t * 31) : 0); } const w = q.dy - q.h.rotation.y; q.h.rotation.y += Math.atan2(Math.sin(w), Math.cos(w)) * (1 - Math.exp(-(q.nach ? 25 : 5) * dt)); q.h.rotation.x = damp(q.h.rotation.x, q.nach ? -0.1 : -0.55 - 0.3 * wut, 8, dt); q.h.position.lerp(A.set(Math.sin(q.h.rotation.y) * q.vor, 0.76 + q.vor * 0.9, Math.cos(q.h.rotation.y) * q.vor), 1 - Math.exp(-18 * dt)); if (T.voll && Math.random() < dt * 14) fx.glanz(this.maul(t, A), 0.4, 1, 0.09); if (wut && Math.random() < dt * 8) fx.tropfen(this.maul(t, A), 0.02); });
    this.lk.ende(); const k = this.rk, an = k && this.t - k.t < 0.9; this.ranke.m.group.visible = !!an; if (an) { const u = Math.sin(clamp((this.t - k.t) / 0.9) * Math.PI), a = this.maul(k.a), b = leute.head(k.b).add(v3(0, -0.2, 0)); b.lerp(a, 1 - Math.min(1, u * 1.6)); this.ranke.leg(q => C.copy(a).lerp(b, q).add(B.set(Math.sin(q * 14 + this.t * 20) * 0.08, Math.sin(q * Math.PI) * 0.5, 0))); }
    if (this.running && this.mich >= 0 && this.T[this.team(this.mich)].hung > 0.86) this.buzz(this.mich, 0.25, 20);
  }
  plan(i, dt) {
    const t = this.team(i), T = this.T[t], S = this.skill, m = this.kopf(i, { z: null, w: 0 }), s = this.main(i), H = leute.head(i), sch = H.clone().add(v3(0, -0.35, 0)), M = this.maul(t), q = {}; if (T.hung > 0.86) { m.duck ??= Math.random() < 0.45 + S * 0.5 ? 0.25 + rand(0, 0.5) : 99; if ((m.duck -= dt) < 0) q.H = { y: -0.42, z: 0.12 }; } else m.duck = undefined;
    if (this.teams[t][0] === i) { m.w -= dt; const gut = T.voll && this.gegner(i); if (gut) { m.feind = gut.includes(m.feind) ? m.feind : gut[Math.floor(Math.random() * gut.length)]; A.copy(leute.head(m.feind)); } else { const N = this.m.filter(x => x.art < 0); if (!m.z || m.z.art >= 0 || m.w < 0) { let b = 9; m.w = 3.2; for (const x of N) { const d = C.set(x.x, x.y, x.z).distanceTo(M) - x.dick * 0.7 + rand(0, 1.4 - S); if (d < b) { b = d; m.z = x; } } } if (!m.z) return q; A.set(m.z.x, m.z.y, m.z.z); } const p = this.S[t].localToWorld(v3(-0.25, 1.3, -0.35)), d = A.clone().sub(p).normalize(); m.d = m.d ? m.d.lerp(d, 1 - Math.exp(-5 * dt)) : d; q[s] = { p, d: m.d.clone().normalize(), zu: true, ab: true, frei: true }; return q; }
    // Netz: ausleeren oder die nächste erreichbare Motte schlagen
    let z = null, b = 1.75; for (const x of this.m) if (x.art < 0 && x.y < 2.4) { const d = C.set(x.x, x.y, x.z).distanceTo(sch); if (d < b) { b = d; z = x; } } const d = v3(0, 0, -1).applyQuaternion(this.S[t].quaternion);
    if (T.beute && (T.beute > 1 + S || T.hung > 0.6 || !z)) { const r = M.clone().add(v3(0, 0.3, 0)), e = r.clone().sub(sch).normalize(); m.f = (m.f ?? 0) + dt; q[s] = { p: r.addScaledVector(e, -0.66), d: e, zu: m.f > 0.35, ab: m.f > 0.35, r: 0.3 }; return q; } m.f = 0;
    if (!z) { q[s] = { p: this.S[t].localToWorld(v3(0.75, 1.35, -0.3)), d: d.add(v3(0, 0.25, 0)) }; return q; }
    const r = v3(z.x, z.y, z.z), e = r.clone().sub(sch).normalize(), quer = v3(-e.z, 0, e.x), w = Math.sin(this.t * (4.5 + S * 2) + i) * (0.42 + (1 - S) * 0.15); r.addScaledVector(quer, w); const e2 = r.clone().sub(sch).normalize(); q[s] = { p: r.addScaledVector(e2, -0.7), d: e2 }; return q;
  }
}
import { solid } from '../../kern/kulisse.js';
const bodyGeo = g => solid(g, 0.97, { line: 0, glow: true }); void W; void Q;
