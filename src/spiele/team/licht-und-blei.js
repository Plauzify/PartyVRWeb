// Licht und Blei: Im stockdunklen Dom trägt einer die Lampe und die Patronen, der andere das Gewehr. Nur was im Lichtkegel steht, ist verwundbar.
import { Spiel, mood, lamp } from '../spiel.js';
import { room, cyl, body } from '../../kern/kulisse.js';
import { Batch } from '../../kern/modelle.js';
import { figur, kapsel } from '../../kern/treffer.js';
import { T4, Schar, autsch, blick, Y, P3, V3, TAU, THREE, v3, clamp, rand, rig, net, leute, fx, play } from './_mgt4.js';

const LINSE = v3(0, -0.05, -0.34), LAUF = v3(0, 0.055, -0.93), KAMMER = v3(0, 0.05, -0.08), KISTE = v3(-0.42, 0.94, -0.2), WINKEL = 0.27, WEIT = 15, INNEN = 0.42; // Lichtaustritt, Mündung, Kammer, Patronenkiste, halber Öffnungswinkel, Reichweite, Abstand der Partner von der Mitte
export class LichtUndBlei extends T4(Spiel) {
  static titel = 'Licht und Blei'; static form = 'team'; static art = 'Schießen'; static runden = 2; static zeit = 55; static musik = 'spuk'; static guertel = false; static einheit = 'Treffer'; static paket = 'mgt4';
  static text = {
    ziel: 'Schatten steigen aus der Gruft und kommen auf euch zu. Einer trägt die Lampe, der andere das Gewehr. Kugeln treffen nur, was gerade beleuchtet ist.',
    links: 'Mit der freien Hand nimmt der Lampenträger Patronen aus der Kiste und steckt sie dem Partner ins Gewehr.', rechts: 'Halte den Lichtkegel auf einen Schatten oder ziele mit dem Gewehr und drück ab.',
    koerper: 'Bleibt eng beisammen. Der Schütze streckt dem Partner das leere Gewehr hin. In der zweiten Runde tauscht ihr die Rollen.', punkte: 'Jeder erlegte Schatten bringt einen Punkt. Erreicht euch einer, verliert ihr einen Punkt, und die Lampe geht aus.',
    tipp: 'Auch das Licht der anderen Teams zählt. Und wer selbst im Licht steht, kann getroffen werden.' };
  static tasten = [['R', 'hand', 'Lampe richten'], ['R', 'trigger', 'Gewehr abfeuern'], ['L', 'greif', 'Patrone nehmen und laden']];
  static film = { ab: 7, folge: true, k: [[-1.4, 2.2, 1.6, 0.2, 1.1, -4, 62], [2.2, 1.7, -2.6, -0.2, 1.3, 0.2, 55]] };

  build() {
    const g = this.root, n = this.teams.length, R = this.R = [0, 0, 6, 6.4, 7][n], X = 2 * R + 9; this.rund = true; this.teams.forEach((_, t) => { const a = t / n * TAU; this.stand(t, Math.sin(a) * R, Math.cos(a) * R, a); this.platz(t, 0, -INNEN, 0); this.platz(t, 1, INNEN, 0); });
    mood({ sun: [0.2, 0.9, 0.1], shade: 0.6, light: 0.42, fog: [0.02, 8, 28, 1] }); g.add(room(X, 7, X, { floor: 'fliesen', wall: 'ziegel', ceil: 'dielen', tile: 2.6, ceilTone: 0.3 }));
    const b = new Batch(60), H = X / 2; for (let w = 0; w < 4; w++) { const a = w * Math.PI / 2, c = Math.cos(a), s = Math.sin(a), at = (u, d) => [c * u + s * d, -s * u + c * d]; for (const u of [-0.28, 0, 0.28]) { const [x, z] = at(u * X, H - 0.05); b.put('mgt4_fenster', x, 1.7, z, a + Math.PI, u ? 1 : 1.2); } for (const u of [-0.42, -0.14, 0.14, 0.42]) { const [x, z] = at(u * X, H - 1.3); b.put('mgt4_pfeiler', x, 0, z, a, [1, 1.4, 1]); } for (const u of [-0.24, 0.24]) { const [x, z] = at(u * X, H - 2.3); b.put('bank', x, 0, z, a + 0.3 * u, 1.1); } }
    for (let k = 0; k < 9; k++) { const a = k / 9 * TAU, r = 1.75; b.put(k % 3 ? 'schaedel' : 'schaedelhaufen~', Math.sin(a) * r, 0, Math.cos(a) * r, a + 1, k % 3 ? 1 : 0.6); } this.teams.forEach((_, t) => { const p = this.tw(t, -INNEN + KISTE.x, 0, KISTE.z); b.put('kiste~', p.x, 0, p.z, this.S[t].rotation.y, [0.55, 0.88, 0.55]); for (let k = 0; k < 7; k++) { const q = this.tw(t, -INNEN + KISTE.x + 0.05 * Math.sin(k * 2.2), 0.9, KISTE.z + 0.06 * Math.cos(k * 1.7)); b.put('schrothuelse', q.x, q.y, q.z, [0.3 * k, k, 0], 0.11); } this.schild(t, 0, 2.5, 0.3, 0.18); }); g.add(b.build());
    const loch = cyl(1.45, 0.02, 0.01, { line: 0, seg: 36 }); loch.position.y = 0.012; g.add(loch); const rand_ = body(new THREE.TorusGeometry(1.5, 0.13, 8, 36), 0.5); rand_.rotation.x = Math.PI / 2; g.add(rand_);
    this.d = { a: new Schar(g, 'mgt4_schatten0', 26), b: new Schar(g, 'mgt4_schatten1', 26) }; const kg = new THREE.ConeGeometry(Math.tan(WINKEL) * 7, 7, 28, 1, true); kg.translate(0, -3.5, 0); kg.rotateX(Math.PI / 2); this.kegel = this.teams.map(() => { const m = new THREE.Mesh(kg, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.045, depthWrite: false, side: THREE.DoubleSide })); m.userData.noShadow = m.userData.own = true; m.renderOrder = 6; g.add(m); return m; });
    this.arten = { lampe: ['mgt4_lampe', 'griff', {}], gewehr: ['mgt4_gewehr', 'griff', {}], huelse: ['schrothuelse', 'griff', { pos: [0, 0, -0.05], s: 0.12 }] };
    this.munition('blei', { id: 'kugel', g: 0, life: 0.6, r: -0.08, scale: 0.05, ton: 'w_quer', laut: 0.8, blitz: 0.35, wand: (p, a, i) => this._flugweg(p, a, i) });
    this.on('fg', d => { const s = this.T[this.team(d.i)]; s.mun = Math.max(0, s.mun - 1); }); this.on('laden', d => { const s = this.T[d.t]; s.mun = Math.min(2, s.mun + 1); play('nachladen', { at: this.tw(d.t, 0.3, 1.2, -0.3), vol: 0.8, rate: 1.2 }); });
    this.treffer('tot', d => { const q = this.plan[d.id], p = V3(d.p); this.hin.add(d.id); fx.puff(p, 12, 0.25, 0.06); fx.blood(p, 34, 0.07, 0.02); fx.fetzen(p, 5, 0.02, 0.8); play('s_kreisch', { at: p, vol: 0.8, rate: 0.8 + 0.1 * (q.id % 4) }); if (net.runs(d.i)) this.teamAdd(this.team(d.i), 1, p.clone().add(v3(0, 0.5, 0))); });
    this.treffer('kratz', d => { const q = this.plan[d.id]; this.hin.add(d.id); const s = this.T[q.z], j = this.teams[q.z][d.id % 2] ?? this.teams[q.z][0]; s.aus = this.t + 2.2; autsch(leute.head(j).add(v3(0, -0.3, 0)), 26); play('s_biss', { at: leute.head(j), vol: 1 }); leute.f[j]?.zuck(1); if (this.teams[q.z].includes(this.mich)) for (const h of rig.hands) h.buzz(1, 260); if (this.chef) this.teamAdd(q.z, -1, this.tw(q.z, 0, 1.9, -0.8)); });
    this.on('voll', d => { const t = this.team(d.j), s = this.T[t]; if ((s.kalt ?? 0) > this.t) return; s.kalt = this.t + 5; s.aus = this.t + 2.2; autsch(V3(d.p), 30); leute.f[d.j]?.zuck(1); play('schrei', { at: V3(d.p), vol: 0.7 }); if (d.j === this.mich) for (const h of rig.hands) h.buzz(1, 220); if (net.runs(d.i)) this.teamAdd(this.team(d.i), 1, V3(d.p)); });
    this.hudAt = [0, 4.1, -(R + 3), 0, 1.5]; this.schatten = false;
  }
  ende() { this.tauschen(); }
  neu() {
    this.leer(); this.hin = new Set(); this.T = this.teams.map(() => ({ mun: 2, aus: 0, L: null })); this.plan = []; this.kalt = {}; const q = this.rng;
    for (let t = 2; t < this.zeit - 3; t += 4.3 - 1.7 * t / this.zeit) this.teams.forEach((_, z) => this.plan.push({ id: this.plan.length, z, t0: t + q.f() * 1.6, d: 9.5 - 2.4 * t / this.zeit + q.f(), s: (q.f() - 0.5) * 3.6, g: 0.92 + q.f() * 0.2 }));
    this.teams.forEach((_, t) => { this._trag(this.rolle(t, 0), this.main(this.rolle(t, 0)), 'lampe'); this._trag(this.rolle(t, 1), this.main(this.rolle(t, 1)), 'gewehr'); });
  }
  /** Ort eines Schattens zur Zeit t, null außerhalb seiner Zeit */
  _ort(q, t = this.t) { const e = t - q.t0; if (e < 0 || e > q.d + 0.3) return null; const k = clamp((e - 1.3) / (q.d - 1.3)), a = q.z / this.teams.length * TAU + q.s * (1 - k) ** 1.3 + 0.12 * Math.sin(e * 1.4), r = 0.7 + (this.R - 1.75) * k; return v3(Math.sin(a) * r, e < 1.3 ? -2.3 * (1 - e / 1.3) ** 2 : 0, Math.cos(a) * r); }
  /** Beleuchtet irgendeine Lampe diesen Ort? */
  _hell(p) { return this.T.some(s => { if (!s.L) return false; const d = p.clone().sub(s.L.p), l = d.length(); return l < WEIT && d.angleTo(s.L.d) < WINKEL; }); }
  _flugweg(p, a, i) {
    for (const q of this.plan) { if (this.hin.has(q.id)) continue; const o = this._ort(q); if (!o || kapsel(a, p, o.clone().setY(o.y + 0.3), o.clone().setY(o.y + 2.1 * q.g), 0.2) < 0) continue; const m = o.clone().setY(o.y + 1.4); if (this._hell(m)) { if (net.runs(i) && this.running) this.send('tot', { id: q.id, i, p: P3(m) }); return true; } fx.puff(m, 3, 0.15, 0.1); }
    for (const j of this.gegner(i)) if (figur(j, a, p, 0.03)) { if (net.runs(i) && this.running && this._hell(leute.head(j).add(v3(0, -0.3, 0)))) this.send('voll', { i, j, p: P3(p) }); return true; } return false;
  }
  immer() {
    if (!this.T) return; const D = this.d, wer = Math.floor(this.t * 2.6); D.a.beginn(); D.b.beginn();
    this.T.forEach((s, t) => { const A = this.rolle(t, 0), h = this.womit(A, 'lampe'), K = this.kegel[t]; s.L = null; if (h && s.aus < this.t) { s.L = this.ding(A, h, LINSE); lamp(t, s.L.p, WEIT, 1.5, s.L.d, Math.cos(WINKEL)); K.position.copy(s.L.p); K.quaternion.copy(blick(s.L.d)); K.quaternion.multiply(DREH); } else { const p = this.tw(t, 0, 2.2, 0); lamp(t, p, 2.6, 0.25); } K.visible = !!s.L; });
    for (const q of this.plan) { if (this.hin.has(q.id)) continue; const p = this._ort(q), z = p && this._ort(q, this.t + 0.1); if (!p) { if (this.chef && this.running && this.t > q.t0 + q.d && !q.weg) { q.weg = true; this.send('kratz', { id: q.id }); } continue; } if (z) q.a = Math.atan2(z.x - p.x, z.z - p.z); (((wer + q.id) % 2) ? D.a : D.b).setz(p, Y(q.a ?? 0), q.g); if (!q.ton) { q.ton = true; play('s_fluester', { at: p, vol: 0.6, rate: 0.8 }); } }
    D.a.ende(); D.b.ende();
  }
  ich(i, dt) {
    const t = this.team(i), s = this.T[t]; for (const h of rig.hands) { const w = this.tr[i][h.side];
      if (w === 'gewehr') { if (h.down && (this.kalt[i] ?? 0) < this.t) { this.kalt[i] = this.t + 0.4; if (s.mun <= 0) { play('klick', { at: h.pos, rate: 1.4 }); h.buzz(0.3, 30); continue; } const { p, d } = this.ding(i, h.side, LAUF); this.feuer(i, 'blei', p, d.multiplyScalar(48)); h.buzz(1, 120); } }
      else if (w === 'huelse') { const B = this.rolle(t, 1), k = this.womit(B, 'gewehr'); if (k && s.mun < 2 && this.ding(B, k, KAMMER).p.distanceTo(h.palm) < 0.3) { this.trage(i, h.side, null); this.send('laden', { t }); h.buzz(0.8, 70); } else if (!h.any) this.trage(i, h.side, null); }
      else if (!w && this.amt(i) === 0 && h.anyDown && this.w(i, KISTE.x, KISTE.y, KISTE.z).distanceTo(h.palm) < 0.26) { this.trage(i, h.side, 'huelse'); h.buzz(0.5, 40); } } void dt;
  }
  bot(i, dt, b) {
    const t = this.team(i), s = this.T[t], c = this.kopf(i, { u: 0, re: 0, ziel: v3(0, 1, 0), neu: 0, f: v3() }), vor = this.td(t, 0, 0, -1), leb = this.plan.filter(q => !this.hin.has(q.id) && this.t > q.t0 + 0.9 && this._ort(q)); b.H = { x: 0, y: 0, z: 0 }; b.L = b.R = null; b.speed = 9;
    if (this.amt(i) === 0) { // Lampe auf den Schatten, der als Nächstes ankommt
      const q = leb.filter(q => q.z === t).sort((x, y) => x.t0 + x.d - y.t0 - y.d)[0] ?? leb[0], a = this.w(i, 0.24, 1.32, -0.36), z = q ? this._ort(q, this.t - 0.25).setY(1.35) : this.tw(t, 0, 1, -4); c.ziel.lerp(z.sub(a).normalize(), 1 - Math.exp(-5 * dt)).normalize(); this.zu(b, 'R', a, c.ziel.clone()); b.H.yaw = clamp(Math.atan2(-this.tl(t, a.clone().add(c.ziel)).x, 3), -0.6, 0.6);
      if (s.mun < 2) { if (this.tr[i].L === 'huelse') { const B = this.rolle(t, 1), k = this.womit(B, 'gewehr'), p = k ? this.ding(B, k, KAMMER).p : null; if (p && p.distanceTo(this.w(i, 0, 1.2, 0)) < 1.15) { this.zu(b, 'L', p, vor); if (this.da(i, 'L', p, 0.25) && (c.u += dt) > 0.15) { c.u = 0; this.trage(i, 'L', null); this.send('laden', { t }); } } else this.zu(b, 'L', this.w(i, 0.1, 1.15, -0.35), vor); } else { const p = this.w(i, KISTE.x, KISTE.y, KISTE.z); this.zu(b, 'L', p, v3(0, -0.8, 0).addScaledVector(vor, 0.4)); if (this.da(i, 'L', p, 0.14) && (c.u += dt) > 0.12) { c.u = 0; this.trage(i, 'L', 'huelse'); } } } return;
    }
    const a = this.w(i, 0.12, 1.38, -0.2); if (s.mun <= 0) { this.zu(b, 'R', this.w(i, -0.14, 1.2, -0.26), v3(0, 0.25, 0).addScaledVector(vor, 1).normalize()); c.re = 0; if (!c.rief) { c.rief = true; this.rufe(i, 'Patronen!'); } return; } c.rief = false;
    const hell = leb.map(q => ({ q, p: this._ort(q).setY(1.35) })).filter(z => this._hell(z.p)).sort((x, y) => (y.q.z === t) - (x.q.z === t) || x.p.distanceTo(a) - y.p.distanceTo(a))[0]; let p = hell?.p, id = hell?.q.id;
    if (!p && this.skill > 0.6 && Math.floor(this.t / 6 + i) % 3 === 0) { const j = this.gegner(i).find(j => this._hell(leute.head(j).add(v3(0, -0.4, 0)))); if (j !== undefined) { p = leute.head(j).add(v3(0, -0.4, 0)); id = 'm' + j; } }
    if (!p) { c.re = 0; this.zu(b, 'R', a, vor); this.zu(b, 'L', a.clone().addScaledVector(vor, 0.42), vor); return; } if (c.id !== id) { c.id = id; c.re = 0; const e = 0.05 + 0.12 * (1 - this.skill); c.f.set(rand(-e, e), rand(-e, e), rand(-e, e)); }
    const d = p.sub(a).normalize().add(c.f).normalize(); this.zu(b, 'R', a, d); this.zu(b, 'L', a.clone().addScaledVector(d, 0.42).add(v3(0, 0.02, 0)), d); if ((c.re += dt) > 0.65 + 0.8 * (1 - this.skill) && (this.kalt[i] ?? 0) < this.t) { this.kalt[i] = this.t + 0.6; c.id = null; const L = this.ding(i, 'R', LAUF); this.feuer(i, 'blei', L.p, d.multiplyScalar(48)); }
  }
}
const DREH = new THREE.Quaternion();
