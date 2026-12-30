// Zwei an einer Säge: Nur ziehen treibt das Blatt. Wer schiebt, staucht es, und dann klemmt es.
import { Spiel, THREE, W, v3, clamp, rand, rig, net, leute, fx, play, make, mood, lamp } from '../spiel.js';
import { plane, sky, box, fest } from '../../kern/kulisse.js';
import { Batch, point } from '../../kern/modelle.js';
import { haelt, kleb, selbst, zeige, tafel, nach, bhand } from './_mgz1.js';

const G = 0.86, HUB = 0.27, HOCH = 0.95, R = 0.27, TIEF = 0.55, ABST = 1.3, REIHE = 3.3; // Griff am Blatt, halber Hub, Höhe und Halbmesser des Werkstücks, Schnitttiefe, Abstand der Leute
const DINGE = [['mgz1_stamm', 'mgz1_stamm', 0.0285, 'Der Stamm ist durch'], ['mgz1_sargV', 'mgz1_sargH', 0.031, 'Der Sarg ist durch'], ['mgz1_schreiV', 'mgz1_schreiH', 0.027, 'Es ist still']];
export class Zweimannsaege extends Spiel {
  static titel = 'Zweimannsäge'; static form = 'zwei'; static maxTeams = 4; static art = 'Zusammen'; static runden = 1; static zeit = 100; static musik = 'fabrik'; static guertel = false; static paket = 'mgz1'; static einheit = 'Prozent';
  static text = {
    ziel: 'Du und dein Partner halten dieselbe Säge. Zersägt den Baumstamm, dann den Sarg und dann das, was schreit. Das schnellste Team gewinnt.',
    links: 'Greif den Griff und halte ihn fest, mit einer Hand oder mit beiden.', rechts: 'Zieh den Griff lang zu dir heran. Zieht dein Partner, lass deine Hand mitgehen.',
    koerper: 'Das Blatt sinkt mit jedem Zug. Geh mit den Händen mit nach unten.', punkte: 'Jeder gezogene Zentimeter schneidet. Drei Schnitte sind hundert Prozent.',
    tipp: 'Schieben hilft nicht, es staucht das Blatt. Klemmt die Säge, müsst ihr beide gleichzeitig ziehen, bis sie wieder gerade ist.' };
  static tasten = [['B', 'greif', 'Griff der Säge halten'], ['B', 'hand', 'Lang ziehen, dann nachgeben'], ['B', 'hand', 'Klemmt sie: beide ziehen']];
  static film = { ab: 47, k: [[2.6, 2.5, 1.6, 0.2, 0.9, -1.3, 52], [-1.9, 1.7, -2.6, 0.1, 1.1, -0.9, 58]] };

  build() {
    const g = this.root, n = this.teams.length, q = this.rng; this.rund = true; mood({ sun: [-0.35, 0.8, 0.5], shade: 0.5, fog: [0.34, 14, 58, 1] }); g.add(sky({ low: 0.4, top: 0.06, seed: 21, moon: [700, 260, 95], clouds: 5 })); g.add(plane(90, 90, 'erde', { tile: 7, tex: { tone: 0.8, seed: 4 } }));
    this.bock = this.teams.map((T, t) => { const o = new THREE.Group(); o.position.set((t % 2 ? 0.5 : -0.5) * (n > 1 ? 1 : 0), 0, (t - (n - 1) / 2) * REIHE); g.add(o); T.forEach((i, k) => this._st(i, v3(o.position.x + (k ? ABST : -ABST), 0, o.position.z), k ? Math.PI / 2 : -Math.PI / 2)); return o; });
    const b = new Batch(60); for (const o of this.bock) b.put('mgz1_bock', o.position.x, 0, o.position.z, 0, 1); const L = (n - 1) / 2 * REIHE;
    for (let k = 0; k < 22; k++) { const a = k / 22 * Math.PI * 2 + q.range(-0.08, 0.08), r = 11 + (k % 3) * 4.5 + q.range(-1, 1.5) + L * 0.6; b.put('mgz1_tanne', Math.sin(a) * r, -0.1, Math.cos(a) * r, a * 3, q.range(0.95, 1.6)); }
    for (const [x, z, w] of [[-5.6, -L - 3.2, 0.3], [5.8, L + 2.8, 0.2]]) for (const [dx, y] of [[-0.56, 0.27], [0, 0.27], [0.56, 0.27], [-0.28, 0.75]]) { b.put('mgz1_stamm', x + dx, y, z, w * 0, 1); b.put('mgz1_stamm', x + dx, y, z, Math.PI, 1); }
    b.put('haus2', 9.5, 0, -L - 8.5, -0.7, 1.15); b.put('mgz1_sargV', -4.7, 0.27, L + 3.2, 0.9); b.put('mgz1_sargH', -4.7, 0.27, L + 3.2, 0.9 + Math.PI); b.put('kiste', 4.6, 0, -L - 3.4, 0.4); b.put('pfahlkopf0', -4.4, 0, -L - 4.8, 0.6); b.put('pfahlkopf1', 4.9, 0, L + 4.6, 3.6); b.put('kaefigmensch', 7.2, 3.1, L + 5.2, 2.4); b.put('galgen', 7.7, 0, L + 5.2, -2.2, 1.05); b.put('leichenhaufen', -7.4, 0, L + 6.4, 1); for (let k = 0; k < 9; k++) b.put(k % 3 ? 'knochen' : 'schaedel', q.range(-4, 4), k % 3 ? 0.05 : 0.1, (k % 2 ? 1 : -1) * (L + q.range(1.8, 4)), q.range(0, 6)); g.add(b.build());
    this.feuer_ = v3(-6.2, 0.1, L * 0 - 0.2); const fe = new Batch(9); for (let k = 0; k < 5; k++) fe.put('knochen', this.feuer_.x + Math.sin(k * 1.26) * 0.18, 0.12, this.feuer_.z + Math.cos(k * 1.26) * 0.18, [0.5, k * 1.26, 0.2], 1.7); for (let k = 0; k < 9; k++) fe.put('schaedel', this.feuer_.x + Math.sin(k * 0.7) * 0.62, 0.08, this.feuer_.z + Math.cos(k * 0.7) * 0.62, k * 0.7, 0.9); g.add(fe.build()); lamp(0, this.feuer_.clone().setY(0.9), 7, 0.5);
    this.S = this.teams.map((_, t) => this._stelle(t)); this.schatten = { r: 10 + n, at: [0, 0, 0] }; this.hudAt = [0, 3, -7, 0, 1];
    this.on('sg', d => { const s = this.S[d.t]; if (net.runs(this.teams[d.t][0])) return; if (d.o === s.o) { s.zd = d.d; s.s = clamp(s.s + clamp(d.s - this._war(s, 0.08), -0.12, 0.12) * 0.5, -HUB, HUB); } s.kl = d.k; }); this.on('klemmt', d => this._klemm(d)); this.on('durch', d => this._durch(d.t, d.o));
  }
  /** Werkstück, Säge und Schnittspalt eines Teams */
  _stelle(t) {
    const o = this.bock[t], s = { saege: make('mgz1_saege'), teil: DINGE.map(([a, b]) => { const g = new THREE.Group(), v = make(a), h = make(b); h.rotation.y = Math.PI; for (const m of [v, h]) { const w = new THREE.Group(); w.add(m); g.add(w); } g.v = g.children[0]; g.h = g.children[1]; if (a === 'mgz1_schreiV') { g.kiefer = make('mgz1_schreikiefer'); g.kiefer.position.copy(point(a, 'kiefer')); v.add(g.kiefer); } o.add(g); return g; }), spalt: box(R * 2.3, 1, 0.012, 0.03, { line: 0 }) };
    s.saege.userData.noShadow = true; o.add(s.saege, s.spalt); fest(o); return s;
  }
  werkzeug() { tafel(this, 0, 3.15, -5.2, 1); }
  neu() { this.S.forEach((s, t) => { Object.assign(s, { o: 0, d: 0, zd: 0, s: 0, v: 0, kl: false, stau: 0, frei: 0, zug: 0, still: 0, weg: 0, biege: 0, span: 0, neu: 0, seite: 0, schrei: 1 }); s.teil.forEach((g, k) => { g.visible = k === 0; g.position.set(0, HOCH, 0); g.v.position.set(0, 0, 0); g.h.position.set(0, 0, 0); g.v.rotation.set(0, 0, 0); g.h.rotation.set(0, 0, 0); }); this._zeig(s, t, 0); }); this.cd = {}; }
  /** Griffe in Weltkoordinaten: k = 0 links (−x), 1 rechts */
  _griff(t, k, out = v3()) { const s = this.S[t], o = this.bock[t].position; return out.set(o.x + s.s + (k ? G : -G), s.saege.position.y + 0.23, o.z); }
  /** Hand von Platz i am Griff: Lage längs der Säge, oder null */
  _hand(i) { const t = this.team(i), k = this.teams[t].indexOf(i), g = this._griff(t, k, P1); let x = 0, y = 0, n = 0; for (const d of ['L', 'R']) { if (!haelt(i, d)) continue; const p = selbst(i) ? (rig[d].saege ? rig[d].palm : null) : leute.handAt(i, d, P2); if (!p || Math.abs(p.x - g.x) > 0.6 || Math.abs(p.y - g.y) > 0.5 || Math.abs(p.z - g.z) > 0.45) continue; x += p.x; y += p.y; n++; } return n ? { x: x / n - this.bock[t].position.x - (k ? G : -G), y: y / n } : null; }
  /** Lage der Säge vor einem Augenblick: Die Hand eines Mitspielers kommt verspätet an und gehört zu diesem Stand */
  _war(s, vor) { const L = s.spur ?? []; for (let k = L.length - 1; k >= 0; k--) if (L[k][0] <= this.t - vor) return L[k][1]; return s.s; }
  _rechne(s, t, dt) {
    const T = this.teams[t], a = this._hand(T[0]), b = this._hand(T[1]), chef = net.runs(T[0]); s.a = a; s.b = b; if (s.neu > this.t || s.o > 2) { s.v = 0; return; }
    // Zug treibt, Schub staucht nur
    (s.spur ??= []).push([this.t, s.s]); if (s.spur.length > 60) s.spur.shift(); const sa = net.runs(T[0]) ? s.s : this._war(s, 0.15), sb = net.runs(T[1]) ? s.s : this._war(s, 0.15), za = a ? sa - a.x : 0, zb = b ? b.x - sb : 0, zugA = Math.max(0, za), zugB = Math.max(0, zb), druck = Math.max(a ? -za : 0, b ? -zb : 0); let v = clamp(zugB - zugA, -0.3, 0.3) * 15; if (a && b && zugA > 0.09 && zugB > 0.09) v *= 0.35; v += (Math.max(0, -za) - Math.max(0, -zb)) * 2.5; if (!a || !b) v *= 0.45; if (s.kl) v = 0;
    s.v += (v - s.v) * (1 - Math.exp(-18 * dt)); const s0 = s.s; s.s = clamp(s.s + s.v * dt, -HUB, HUB); const weg = Math.abs(s.s - s0); s.biege = nach(s.biege, s.kl ? 0.12 : clamp(druck - 0.05, 0, 0.1), 12, dt); s.weg += weg; s.vm = nach(s.vm ?? 0, weg / Math.max(dt, 1e-3), 6, dt);
    if (Math.sign(s.v) !== s.seite && Math.abs(s.v) > 0.25) { s.seite = Math.sign(s.v); play('saege', { at: this.bock[t].position.clone().setY(1), vol: 0.32, rate: (s.o === 2 ? 0.75 : s.o ? 0.95 : 1.15) + rand(-0.06, 0.06) }); }
    if (!chef || !this.running) { s.d += (s.zd - s.d) * (1 - Math.exp(-9 * dt)); return; }
    s.zd = s.d = Math.min(TIEF, s.d + weg * DINGE[s.o][2] * (a && b ? 1 : 0.3)); this.set(T[0], Math.min(99, Math.floor((s.o + s.d / TIEF) / 3 * 100)));
    if (s.kl) { if (zugA > 0.05 && zugB > 0.05) s.frei += dt; else s.frei = Math.max(0, s.frei - dt * 0.5); if (s.frei > 0.45) this.send('klemmt', { t, k: false }); s.frei_ = 1; } else { s.stau = druck > 0.1 ? s.stau + dt * (druck > 0.17 ? 2 : 1) : Math.max(0, s.stau - dt * 2); if (s.stau > 0.42 && !s.wartet) { s.wartet = true; this.send('klemmt', { t, k: true }); } }
    if ((s.sende = (s.sende ?? 0) - dt) < 0 && net.active) { s.sende = 0.14; this.send('sg', { t, o: s.o, d: +s.d.toFixed(3), s: +s.s.toFixed(3), k: s.kl }); }
    if (s.d >= TIEF && s.fertig !== s.o) { s.fertig = s.o; this.send('durch', { t, o: s.o }); }
  }
  _klemm(d) { const s = this.S[d.t], p = this.bock[d.t].position.clone().setY(s.saege.position.y + 0.15); s.kl = d.k; s.stau = s.frei = 0; s.wartet = false; if (d.k) { play('quietsch', { at: p, vol: 0.8, rate: 0.7 }); play('metall', { at: p, vol: 0.6 }); fx.sparks(p, 14, 0.02, 1, 2.6); fx.word('Klemmt! Beide ziehen!', p.setY(p.y + 0.35), 0.1, { life: 1.6 }); if (this.teams[d.t].includes(this.mich)) for (const h of rig.hands) h.buzz(1, 260); } else { play('pop', { at: p, vol: 0.7, rate: 0.8 }); if (this.teams[d.t].includes(this.mich)) for (const h of rig.hands) h.buzz(0.5, 80); } }
  _durch(t, o) {
    const s = this.S[t], g = s.teil[o], p = this.bock[t].position.clone().setY(HOCH); s.o = o + 1; s.d = s.zd = 0; s.neu = this.t + 1.5; s.kl = false; play(o === 2 ? 'schrei' : 'bonk', { at: p, vol: 0.9, rate: o === 2 ? 0.55 : 0.7 }); fx.word(DINGE[o][3], p.clone().setY(1.95), 0.13, { life: 1.5 }); if (o) { fx.fetzen(p, o === 2 ? 14 : 8, 0.02); play('platsch', { at: p, vol: 0.9 }); } else fx.puff(p, 16, 0.14, 0.95);
    let z = 0; const off = this.scope.tick(dt => { z += dt; const f = Math.min(1, z / 0.85), y = -0.95 * f * f; for (const [w, k] of [[g.v, 1], [g.h, -1]]) { w.position.set(0, Math.max(-HOCH + R, y * (HOCH - R) / 0.95), k * 0.34 * f); w.rotation.set(k * 0.95 * f * f * (1 - Math.max(0, f - 0.7) * 1.2), 0, 0); } if (z > 1.45) { off(); g.visible = false; const h = s.teil[o + 1]; if (h && this.running && s.o === o + 1) { h.visible = true; let y2 = 0; play('kette' === '' ? '' : 'rattern', { at: p, vol: 0.4 }); const ab = this.scope.tick(d2 => { y2 += d2; const q = Math.min(1, y2 / 0.35); h.position.y = HOCH + 2.4 * (1 - q * q); if (q >= 1) { ab(); play('bonk', { at: p, vol: 0.7 }); fx.puff(p, 6, 0.1, 0.95); if (o + 1 === 2) play('schrei', { at: p, vol: 0.9, rate: 1.3 }); } }); } } });
    if (o === 2 && net.runs(this.teams[t][0])) { this.set(this.teams[t][0], 100); this.sieg(t); }
  }
  _zeig(s, t, dt) {
    const y = HOCH + R - s.d - (s.o === 0 && s.d < 0.01 ? -0.01 : 0), h = s.o > 2 || s.neu > this.t ? HOCH + R + 0.12 : y; s.y = s.y === undefined ? h : nach(s.y, h, 14, dt || 1); s.saege.position.set(s.s, s.y, 0); s.saege.rotation.set(Math.sin(s.weg * 9) * 0.012 + s.biege * 1.4 * Math.sin(this.t * (s.kl ? 0 : 1)), 0, s.kl ? 0.05 : 0); s.saege.scale.z = 1 + s.biege * 60;
    const tief = clamp(s.d + 0.02, 0.02, TIEF); s.spalt.visible = s.o < 3 && s.neu <= this.t && s.d > 0.01; s.spalt.scale.y = tief; s.spalt.position.set(0, HOCH + R - tief / 2 + 0.006, 0); const g = s.teil[2]; if (g.visible && s.o === 2) { const auf = 0.25 + 0.75 * clamp((s.vm ?? 0) * 1.4); s.auf = nach(s.auf ?? 0, auf, 10, dt); g.kiefer.rotation.x = 0.1 + s.auf * 0.55; g.v.rotation.y = Math.sin(this.t * 7) * 0.035 * s.auf; g.h.rotation.y = Math.sin(this.t * 8 + 1) * 0.05 * s.auf; }
  }
  immer(dt) {
    fx.flamme(this.feuer_.clone().add(v3(rand(-0.15, 0.15), 0.12, rand(-0.15, 0.15))), v3(0, 1, 0), 0.13, 0.5); if (this.S[0].o === undefined) return;
    this.S.forEach((s, t) => {
      if (this.running) this._rechne(s, t, dt); this._zeig(s, t, dt); if (!this.running || s.o > 2) return; s.span += Math.abs(s.v) * dt;
      if (s.span > 0.13 && s.neu <= this.t) { s.span = 0; const o = this.bock[t].position; for (const k of [1, -1]) { const p = v3(o.x + k * R * 0.9, s.y + 0.02, o.z); if (s.o === 0 || (s.o === 1 && s.d < 0.16)) { fx.smoke(p, v3(k * 0.5 + s.v * 0.2, -0.5, rand(-0.2, 0.2)), 0.03, 0.7, 0.93, 0.8); } else { fx.blood(p, s.o === 2 ? 5 : 3, 0.03, 0.02); } } if (s.o === 1 && s.d > 0.14 && s.d < 0.2) fx.sparks(v3(o.x, s.y, o.z), 5, 0.016, 1, 2); if (s.o > 0) play('blut', { at: o, vol: 0.22, rate: rand(0.8, 1.2) }); if (s.o === 2 && (s.schrei -= 0.13) < 0) { s.schrei = 0.9; play('schrei', { at: o.clone().setY(1), vol: 0.7, rate: rand(1.1, 1.5) }); } if (s.o === 1 && s.d > 0.1 && !s.klopf) { s.klopf = 1; play('schrei', { at: o.clone().setY(1), vol: 0.45, rate: 0.7 }); } }
    });
  }
  fertig() { return this.S.some(s => s.o > 2); }
  ende() { for (const h of rig.hands) { h.saege = false; h.pose = null; } }
  zeig(v) { return Math.round(v) + ' %'; }
  _spalten() { const S = super._spalten(); S.forEach((q, t) => { q.unter = ['Baumstamm', 'Sarg', 'Es schreit', 'fertig'][this.S[t].o ?? 0]; }); return S; }
  ich(i, dt) {
    const t = this.team(i), k = this.teams[t].indexOf(i), s = this.S[t], g = this._griff(t, k); if (!rig.xr) { for (const h of rig.hands) h.saege = h.side === 'R' && h.any; if (rig.R.any) { const ziel = v3(g.x + (k ? 1 : -1) * 0.1, g.y, g.z); rig.R.pos.copy(ziel).sub(v3(0, -0.012, -0.062).applyQuaternion(rig.R.quat)); } }
    for (const h of rig.hands) {
      if (!h.any) { h.saege = false; if (h.pose === 'griff') h.pose = null; continue; } if (rig.xr && !h.saege && h.anyDown && h.palm.distanceTo(g) < 0.24) { h.saege = true; h.buzz(0.5, 40); } if (!h.saege) continue; h.pose = 'griff'; if (h.palm.distanceTo(g) > 0.5) { h.saege = false; continue; }
      const y0 = g.y + (h.side === 'L' ? 0.035 : -0.035); kleb(h, v3(g.x, y0, g.z), zeige(v3(k ? -1 : 1, 0.15, h.side === 'L' ? (k ? -0.25 : 0.25) : (k ? 0.25 : -0.25)).normalize())); const v = Math.abs(s.v); if (s.kl) h.buzz(0.15, 20); else if (v > 0.15) h.buzz(clamp(v * 0.28 + (s.biege > 0.03 ? 0.4 : 0), 0.05, 0.8), 22);
    } void dt;
  }
  bot(i, dt, b) {
    const t = this.team(i), T = this.teams[t], k = T.indexOf(i), j = T[1 - k], s = this.S[t], g = this._griff(t, k), r = k ? 1 : -1, c = this.cd[i] ??= { x: 0, w: 0, e: 0 }, mensch = !net.isBot(j), er = k ? s.a : s.b;
    // Wer ist dran? Am Ende des Hubs wechselt der Zug. Beim menschlichen Partner richtet er sich nach dessen Hand.
    if (!c.z) c.z = k === 0 ? 1 : -1; const erZieht = er && (k ? s.s - er.x : er.x - s.s) > 0.035; c.w -= dt; if (c.z > 0 && s.s * r > HUB * 0.82) { c.z = -1; c.still = 0; } else if (c.z < 0 && s.s * r < -HUB * 0.82) { c.z = 1; c.still = 0; c.k = rand(0.7, 1.12); } if (Math.abs(s.v) < 0.12) c.still = (c.still ?? 0) + dt; else c.still = 0; if (c.still > (mensch ? 0.4 : 0.3 + k * 0.25)) { c.z = erZieht ? -1 : 1; c.still = 0; } if (mensch && erZieht && c.z > 0 && s.s * r < 0.1) c.z = -1;
    if (c.w < 0) { c.w = rand(1.5, 3.5); c.e = Math.random() < 0.3 * (1.15 - this.skill) ? 0.45 : 0; } c.e -= dt; const V = (0.62 + this.skill * 0.62) * (c.k ??= 1), vor = (s.s + clamp(s.v, -1.4, 1.4) * 0.075) * r; let z = c.z > 0 ? Math.min(c.x + V * dt, s.s * r + 0.13, HUB + 0.07) : vor - 0.005;
    if (s.kl) z = nach(c.x, s.s * r + 0.09 * (this.t % 1.2 > 0.5 * (1 - this.skill) ? 1 : 0), 9, dt); else if (c.e > 0 && c.z < 0) z = nach(c.x, s.s * r - 0.22, 9, dt); c.x = c.z > 0 || s.kl ? z : nach(c.x, z, 30, dt);
    const o = this.bock[t].position, y = g.y, x = o.x + (k ? G : -G) + c.x * r, d = v3(-r, 0.1, 0), fern = s.o > 2; b.speed = 26; const w = fern ? 'offen' : 'griff'; b.R = bhand(v3(x, y - 0.035, o.z), d, w); b.L = bhand(v3(x, y + 0.04, o.z + 0.01), d, w); b.H = { x: 0, y: -0.1 - 0.12 * clamp(s.d / TIEF), z: -0.02 - c.x * -0.28, pitch: -0.42 - 0.2 * s.d, yaw: 0, roll: 0 };
  }
}
const P1 = v3(), P2 = v3(); void W; void leute;
