// Im Labor: Zwei Leute sind der Draht. Einer packt den Pluspol, der andere den Minuspol, in der Mitte halten sie sich an den Händen. Wer zu lange hält, brennt durch.
import { T3, Bau, THREE, W, v3, clamp, rand, leute, fx, play, many, mood, lamp, Schar, Strahl, Batch, plane, wall, box, bin, Label, damp } from './_mgt3.js';

const A = v3(), B = v3(), GAP = 3.05, XX = [-1.0, -0.62, -0.26, 0.26, 0.62, 1.0], YY = [0.92, 1.28, 1.64], TZ = -0.78, KZ = TZ + 0.115;
export class Stromkreis extends T3 {
  static titel = 'Stromkreis'; static form = 'team'; static art = 'Zusammenhalten'; static zeit = 80; static musik = 'fabrik'; static guertel = false; static einheit = 'Kreise'; static paket = 'mgt3';
  static text = {
    ziel: 'Ihr seid der Draht. Schließt den Kreis zwischen dem leuchtenden Pluspol und dem leuchtenden Minuspol, so oft ihr könnt.',
    links: 'Pack mit der äußeren Hand den Pol auf deiner Seite und halt ihn fest.',
    rechts: 'Gib deinem Partner die innere Hand und drück zu. Haltet beide, bis der Kreis voll ist.',
    koerper: 'Je voller der Kreis, desto stärker kribbeln die Hände. Knallt es, lasst sofort los, sonst brennt ihr durch.',
    punkte: 'Jeder volle Kreis zählt 1. Nach je drei Kreisen fährt ein Blitz in die Tafel des Teams, das vorn liegt.', tipp: 'Blinkt eure Tafel und summt es, lasst alles los. Wer dann noch zupackt, wird gegrillt und verliert einen Punkt.' };
  static tasten = [['B', 'greif', 'Pol und Partnerhand halten'], ['B', 'hand', 'Bei Knall sofort loslassen']];
  static film = { ab: 8, folge: false, k: [[1.9, 1.9, 1.6, 0.4, 1.25, -0.8, 60], [-1.3, 1.5, 0.9, 0.7, 1.3, -0.7, 58]] };
  ruhig = true;

  build() {
    const g = this.root, n = this.teams.length, BB = n * GAP / 2 + 2.2, r = this.rng; mood({ sun: [0.25, 0.85, 0.5], shade: 0.46, light: 0.86, fog: [0.12, 9, 26, 1] }); lamp(0, v3(0, 4, -3), 9, 0.7); this.rund = false; this.teams.forEach((T, t) => { this.stand(t, (t - (n - 1) / 2) * GAP, 0); this.platz(t, 0, -0.46, 0); this.platz(t, 1, 0.46, 0); });
    g.add(plane(BB * 2, 13, 'fliesen', { tile: 2.4, tex: { tone: 0.42 } }), wall(BB * 2, 6, 'ziegel', 0, -5.4, 0, { tile: 3, tex: { tone: 0.34 } }), wall(13, 6, 'ziegel', -BB, 0, Math.PI / 2, { tile: 3, tex: { tone: 0.3 } }), wall(13, 6, 'ziegel', BB, 0, -Math.PI / 2, { tile: 3, tex: { tone: 0.3 } })); const de = plane(BB * 2, 13, 'beton', { tile: 4, tex: { tone: 0.2 } }); de.rotation.x = Math.PI; de.position.y = 6; g.add(de, wall(BB * 2, 6, 'beton', 0, 6.4, Math.PI, { tex: { tone: 0.3 } }));
    const b = new Bau(); for (let k = 0; k < 4; k++) b.k(BB * 2, 0.22, 0.24, 0, 5.8, -4.5 + k * 2.8, 0.12); for (const e of [1, -1]) for (let k = 0; k < 3; k++) { b.z(0.09, 6, e * (BB - 0.3), 3, -4 + k * 3, 0.2).z(0.14, 0.1, e * (BB - 0.3), 1.2 + k * 0.4, -4 + k * 3, 0.5); } for (const [x, z] of [[-BB + 1.1, -4], [BB - 1.1, -4]]) { b.k(0.7, 0.1, 0.7, x, 0.6, z, 0.4).k(0.7, 1.1, 0.1, x, 1.15, z - 0.32, 0.36); for (const a of [1, -1]) for (const c of [1, -1]) b.k(0.09, 0.6, 0.09, x + a * 0.3, 0.3, z + c * 0.3, 0.25); b.k(0.09, 0.09, 0.6, x + 0.36, 0.9, z, 0.25).k(0.09, 0.09, 0.6, x - 0.36, 0.9, z, 0.25); } b.fertig(g);
    const k = new Batch(30); this.sp = []; for (let e = 0; e <= n; e++) { const x = (e - n / 2) * GAP; k.put('mgt3_spule', x, 0, -3.3, e, 1.25); this.sp.push(v3(x, 3.3, -3.3)); } this.teams.forEach((_, t) => k.put('mgt3_schalttafel', this.S[t].position.x, 0, TZ, 0, 1)); for (const e of [1, -1]) { k.put('leichensack', e * (BB - 0.9), 5.2, -1.6, 0.4, 0.9); k.put('kaefigmensch', e * (BB - 1), 5.4, 1.6, e, 0.9); k.put('zombie0', e * (BB - 1.1), 0.66, -3.9, 0, 0.72); k.put('kiste', e * (BB - 0.7), 0, 3.6, 0.3, 1); k.put('schaedelhaufen', e * (BB - 1.7), 0, 4.8, 3, 1); k.put('lache' + r.int(0, 2), e * (BB - 1.6), 0.012, -1.4, e, 0.8); } g.add(k.build());
    this.pM = many('mgt3_pol', 18 * n); this.teams.forEach((_, t) => { for (let q = 0; q < 18; q++) this.pM.set(t * 18 + q, this.S[t].localToWorld(this.pol(q).setZ(TZ))); }); g.add(this.pM.group);
    // Leuchtende Pole mit Zeichen, Füllstand, Bogen
    this.an = this.teams.map((_, t) => { const S = this.S[t], o = [1, 0].map(p => { const q = new THREE.Group(), M = { glow: true }; q.add(box(0.13, 0.034, 0.02, 0.98, M)); if (p) q.add(box(0.034, 0.13, 0.021, 0.98, M)); const kr = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.012, 8, 30), new THREE.MeshBasicMaterial({ color: 0xf6f6f6 })); kr.position.y = -0.17; q.add(kr); q.userData.kr = kr; kr.userData.own = true; S.add(q); return q; }); const f = box(2.2, 0.07, 0.03, 0.97, { glow: true }); f.position.set(0, 0.56, TZ + 0.05); S.add(f); const bo = new Strahl(0.016); g.add(bo.mesh); const l = new Label('', { size: 0.13, bill: true }); l.position.set(0, 2.62, TZ); S.add(l); return { p: o[0], m: o[1], f, bo, l }; });
    this.bl = this.teams.map(() => { const s = new Strahl(0.05); g.add(s.mesh); return s; }); this.idle = new Strahl(0.02); g.add(this.idle.mesh); this.hudAt = [0, 2.12, TZ + 0.07, 0, 0.6]; this.namen(2.9, TZ); this.schatten = { r: BB + 1, at: [0, 0, 0] };
    this.gleich(() => this.T, 'lad', 'nr zu warn voll');
    this.on('voll', d => { const p = this.S[d.t].localToWorld(v3(0, 1.15, -0.35)); fx.sparks(p, 22, 0.05, 1, 4); fx.ring(p, 0.5, 0.35); play('blitz', { at: p, vol: 0.8 }); play('richtig', { at: p, vol: 0.4, rate: 0.8 + (d.n % 8) * 0.07 }); });
    this.on('brat', d => { for (const i of this.teams[d.t]) if (d.w.includes(i)) { const p = leute.head(i); fx.puff(p, 8, 0.12, 0.2); fx.sparks(p, 16, 0.05, 1, 3); } play('blitz', { at: this.S[d.t].position.clone().setY(1.5), vol: 1, rate: 0.7 }); });
    this.on('warn', d => { const p = this.S[d.t].position.clone().setY(2); play('rattern', { at: p, vol: 0.9, rate: 1.7 }); play('heuler', { at: p, vol: 0.5, rate: 1.4 }); }); this.on('blitz', d => { this.blt = { t: this.t, z: d.t }; const p = this.S[d.t].localToWorld(v3(0, 1.4, TZ + 0.1)); play('donner', { at: p, vol: 1, rate: 1.3 }); fx.sparks(p, 30, 0.06, 1, 5); fx.puff(p, 8, 0.2, 0.3); });
  }
  pol(q, out = v3()) { return out.set(XX[q % 6], YY[Math.floor(q / 6)], KZ); }
  auf() { this.folge = Array.from({ length: 90 }, (_, k) => { const a = this.rng.range(0, 3) | 0, b = 3 + (this.rng.range(0, 3) | 0), ya = this.rng.range(0, 3) | 0, yb = this.rng.range(0, 3) | 0; return { l: ya * 6 + a, r: yb * 6 + b, um: this.rng.f() < 0.5, k }; }); this.T = this.teams.map(() => ({ nr: 0, lad: 0, zu: 0, warn: 0, voll: 0, n: 0, tot: 0, pause: 0.4 })); this.blt = null; }
  soll(nr) { return 0.75 + Math.min(1, nr * 0.05); }
  /** Welche Hand von i liegt auf Pol q? */
  _auf(i, q, t) { this.S[t].localToWorld(this.pol(q, B)); for (const s of ['L', 'R']) if (this.zu_(i, s) && leute.handAt(i, s, A).distanceTo(B) < 0.17) return s; return null; }

  rechne(dt) {
    this.T.forEach((T, t) => {
      const [a, b] = this.teams[t], F = this.folge[T.nr % 90]; if ((T.pause -= dt) > 0) { T.zu = 0; return; }
      if (T.voll > 0) { T.voll -= dt; const w = this._kreis(t, F); if (!w) { T.voll = 0; T.lad = 0; T.nr++; T.pause = 0.15; T.zu = 0; } else if (T.voll <= 0) { T.voll = 0; T.lad = 0; T.nr++; T.zu = 0; T.pause = 1.2; this.send('brat', { t, w: [a, b] }); this.aua(a, 1.7, null, 6); this.aua(b, 1.7, null, 6); } }
      else { const w = this._kreis(t, F); if (w && !T.zu) this.send('kontakt', t); T.zu = +w; T.lad = clamp(T.lad + (w ? dt / this.soll(T.nr) : -dt * 1.5)); if (T.lad >= 1) { T.voll = 0.85; T.n++; this.teamAdd(t, 1, this.S[t].localToWorld(v3(0, 1.75, -0.5))); this.send('voll', { t, n: T.n }); if (T.n % 3 === 0) { let z = -1, bw = -1; this.teams.forEach((_, u) => { const w = this.tp[u] + rand(0, 0.5) - (this.T[u].warn > 0 ? 50 : 0); if (u !== t && w > bw) { bw = w; z = u; } }); if (z >= 0) { this.T[z].warn = 1.25; this.send('warn', { t: z }); } } }
        // Falscher Pol: kleiner Schlag
        for (const i of [a, b]) for (const s of ['L', 'R']) if (this.zu_(i, s) && !this.hin(i)) { const p = this.S[t].worldToLocal(leute.handAt(i, s, A)); if (Math.abs(p.z - KZ) < 0.1) for (let q = 0; q < 18; q++) if (q !== F.l && q !== F.r && this.pol(q, B).distanceTo(p) < 0.09 && !(T.al === q)) { this.send('brat', { t, w: [i] }); this.aua(i, 0.8, null, 0); break; } } }
      if (T.warn > 0) { T.warn -= dt; if (T.warn <= 0) { T.warn = 0; this.send('blitz', { t }); const w = [a, b].filter(i => this.zu_(i, 'L') || this.zu_(i, 'R')); if (w.length) { this.send('brat', { t, w }); for (const i of w) this.aua(i, 2.2, null, 16); if (this.tp[t]) this.teamAdd(t, -1); } T.lad = 0; T.voll = 0; T.zu = 0; T.pause = 0.5; } }
    });
  }
  /** Ist der Kreis geschlossen? */
  _kreis(t, F) { const [a, b] = this.teams[t]; for (const [x, y] of [[a, b], [b, a]]) { const s = this._auf(x, F.l, t), u = this._auf(y, F.r, t); if (!s || !u) continue; const e = s === 'L' ? 'R' : 'L', f = u === 'L' ? 'R' : 'L'; if (this.zu_(x, e) && this.zu_(y, f) && leute.handAt(x, e, A).distanceTo(leute.handAt(y, f, B)) < 0.24) return true; } return false; }
  zeige(dt) {
    if (this.hud) this.hud.position.x = this.S[Math.max(0, this.team(this.mich) ?? 0)].position.x;
    this.T.forEach((T, t) => { const q = this.an[t], F = this.folge[T.nr % 90], S = this.S[t], blink = T.warn > 0 && Math.sin(this.t * 22) > 0, da = T.pause === undefined || T.voll <= 0; const P = [F.um ? F.r : F.l, F.um ? F.l : F.r]; [q.p, q.m].forEach((o, k) => { this.pol(P[k], A); o.position.set(A.x, A.y + 0.17, TZ + 0.03); o.visible = da; const s = 1 + 0.12 * Math.sin(this.t * 6); o.userData.kr.scale.setScalar(s); }); q.f.scale.x = Math.max(0.001, blink ? 1 : T.lad); q.f.visible = T.lad > 0.01 || blink; if (T.warn > 0 !== !!q.w) { q.w = T.warn > 0; q.l.set(q.w ? 'Loslassen!' : ''); }
      if (T.zu || T.voll > 0) { const a = S.localToWorld(this.pol(F.l, v3())), b = S.localToWorld(this.pol(F.r, v3())); q.bo.zeig(a, b, A.set(0, 0.25, 1), this.t, 0.06 + T.lad * 0.12); if (Math.random() < dt * (6 + 26 * T.lad)) fx.sparks(a.lerp(b, Math.random()).add(v3(0, 0, 0.2)), 2, 0.025, 1, 1.6); if (this.team(this.mich) === t) this.buzz(this.mich, 0.12 + T.lad * 0.75, 20); } else q.bo.weg(); if (T.warn > 0 && this.team(this.mich) === t) this.buzz(this.mich, blink ? 0.9 : 0.1, 20); });
    this.bl.forEach((s, t) => { const k = this.blt; if (k && k.z === t && this.t - k.t < 0.4) { const a = this.sp[t + (this.t * 20 | 0) % 2], b = this.S[t].localToWorld(v3(Math.sin(this.t * 40) * 0.8, 1.5, TZ + 0.05)); s.zeig(a, b, A.set(0, 0.6, 0.6), this.t, 0.35); } else s.weg(); }); const k = Math.floor(this.t / 1.7), n = this.sp.length - 1; if (this.t % 1.7 < 0.5) this.idle.zeig(this.sp[k % n], this.sp[k % n + 1], A.set(0, 1, 0), this.t, 0.25); else this.idle.weg(); void damp;
  }
  plan(i, dt) {
    const t = this.team(i), T = this.T[t], S = this.skill, m = this.kopf(i, { nr: -1 }), li = this.teams[t][0] === i, F = this.folge[T.nr % 90], au = li ? 'L' : 'R', inn = li ? 'R' : 'L', e = li ? -1 : 1, q = {}, ruhe = (x, y) => this.S[t].localToWorld(v3(x, y, -0.32)); if (m.nr !== T.nr) { m.nr = T.nr; m.w = 0.12 + (1 - S) * 0.7 + rand(0, 0.45); m.l = undefined; } m.w -= dt; const vorn = v3(0, 0.05, -1);
    let los = false; if (T.voll > 0) { m.l ??= 0.18 + rand(0, 0.45) + (1 - S) * 0.35; los = (m.l -= dt) < 0; } if (T.warn > 0) { m.a ??= 0.3 + rand(0, 0.55) + (1 - S) * 0.7; if ((m.a -= dt) < 0) los = true; } else m.a = undefined;
    q[au] = m.w > 0 || los ? { p: ruhe(e * 0.72, 1.15), d: vorn } : { p: this.S[t].localToWorld(this.pol(li ? F.l : F.r)).add(v3(0, 0, 0.03)), d: vorn, zu: true }; q[inn] = { p: ruhe(e * 0.05, 1.14 + 0.02 * Math.sin(this.t * 3)), d: v3(-e * 0.6, 0.1, -1), zu: !los && m.w < 0.2, r: 0.2 }; return q;
  }
  kurz(i) { return `Kreis ${this.T[this.team(i)].nr}`; }
}
void W; void THREE; void Schar; void bin;
