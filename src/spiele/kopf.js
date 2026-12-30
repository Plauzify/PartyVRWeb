// Kopf und Glück: Knochenxylophon, Falltür-Quiz, Blinder Griff, Schierlingsbecher
import { Spiel, THREE, W, v3, clamp, rand, rig, net, leute, nameOf, fx, play, make, many, mood, lamp, Board, TITLE, Label } from './spiel.js';
import { plane, wall, box, block, cyl, solid, room, fest } from '../kern/kulisse.js';
import { Batch, fern } from '../kern/modelle.js';
import { Lauf } from './lauf.js';
import { FRAGEN } from './fragen.js';

const Z = v3(0, 0, -1), Y = v3(0, 1, 0), QE = (x, y = 0, z = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ')), TIEF = v3(0, -50, 0), TON = [1, 1.122, 1.335, 1.498, 1.782], rd = v => [v.x, v.y, v.z].map(q => +q.toFixed(2));

/** Beinhauskonzert: Melodie nachspielen, Fehler treffen die eigenen Finger, wer fertig ist, stört mit dem Schreischädel */
export class Knochenxylophon extends Spiel {
  static titel = 'Knochenxylophon'; static art = 'Gedächtnis'; static aktiv = false; static zeit = 92; static musik = ''; static guertel = false; static paket = 'mgr3';
  static text = {
    ziel: 'Der Dirigent spielt eine Melodie vor. Hör zu und merk dir, welche Knochen aufleuchten. Danach spielst du sie nach.', links: 'Klöppel. Schlag von oben auf den Knochen.', rechts: 'Klöppel, genauso.',
    punkte: 'Jeder richtige Ton 1, eine fehlerfreie Melodie noch einmal 3, für den Schnellsten 2 dazu. Beim ersten falschen Ton triffst du deine Finger und die Melodie ist für dich vorbei.', tipp: 'Wer fehlerfrei fertig ist, darf einmal auf den Schädel rechts neben sich schlagen. Er schreit, und bei allen anderen leuchten falsche Knochen auf.' };
  build() {
    const g = this.root, n = this.players.length, Bw = Math.max(9, n * 2.4 + 4), b = new Batch(50); mood({ sun: [0.2, 0.8, 0.5], shade: 0.46, light: 0.92, fog: [0.07, 7, 22, 1] }); this.reihe(2.4);
    const r0 = room(Bw, 5.4, 12, { floor: 'pflaster', wall: 'knochenwand', ceil: 'ziegel', floorTex: { tone: 0.38 }, wallTex: { tone: 0.42 }, ceilTex: { tone: 0.2 }, base: false }); r0.position.z = -1.8; g.add(r0); this.T = many('mgr3_klang', n * 5); this.G = many(solid(new THREE.BoxGeometry(0.13, 0.03, 0.5), 1, { glow: 1 }), n * 5, { line: false }); g.add(this.T.group, this.G.group); this.G.group.traverse(o => { o.userData.noShadow = true; });
    for (const i of this.players) { const x = this.st[i].position.x; b.put('mgr3_bank', x, 0, 0); b.put('mgr3_schrei', x + 0.92, 0, -0.5, -0.5, 1); b.put('lache' + (i % 3), x - 0.3, 0.004, -0.2, i, 0.35); }
    const p0 = block(2.6, 0.5, 1.8, 'pflaster', { tile: 2, tex: { tone: 0.5 } }); p0.position.set(0, 0.25, -4.2); g.add(p0); b.put('mgr3_dirigent', 0, 0.5, -4.2, 0, 1.05); this.arm = make('mgr3_taktarm'); this.arm.position.set(-0.315, 2.453, -4.18); this.arm.scale.setScalar(1.05); g.add(this.arm); this.sw = -9; b.put('mgr3_orgel', 0, 0, -7.1);
    for (const x of [-1, 1]) { b.put('sarg_offen', x * (Bw / 2 - 1), 0, -2.2, x * 0.4, 1); b.put('schaedelhaufen', x * 2.6, 0, -5.4, x, 1.1); b.put('kerzen', x * 1.7, 0, -3.9, 0, 1.6); b.put('fackel', x * 3.5, 0, -7.2, 0, 1.3); b.put('mgr3_raucher', x * (Bw / 2 - 0.8), 0, -4.8, -x * 0.7, 1.05); const s = box(0.7, 0.46, 0.5, 0.25); s.position.set(x * (Bw / 2 - 0.8), 0.23, -4.85); g.add(s); }
    b.put('kronleuchter', 0, 5.4, -3, 0, 1.4); g.add(b.build()); this.hudAt = [0, 4.35, -6.2, 0, 1.15]; this.schild = new Label(' ', { size: 0.24 }); this.schild.position.set(0, 0.3, -3.27); g.add(this.schild); this.schatten = { r: 8, at: [0, 0, -1.8] };
    const r = this.rng; this.plan = []; let t = 1.2; for (let k = 0; ; k++) { const L = 3 + k, s = Math.max(0.36, 0.62 - k * 0.04), e = L * 0.85 + 2; if (t + L * s + e > this.constructor.zeit) break; const m = []; for (let q = 0; q < L; q++) { let x; do x = r.int(0, 4); while (q > 1 && x === m[q - 1] && x === m[q - 2]); m.push(x); } this.plan.push({ k, t, m, s, los: t + L * s + 0.35, bis: t + L * s + e }); t += L * s + e + 0.7; }
    this.on('ton', d => { if (!net.runs(d.i)) this._ton(d.i, d.k); }); this.on('patz', d => { const p = v3(...d.p); fx.blood(p, 18, 0.035, 0.02); fx.splitter(p, Y, 5, 0.02, 0.95, 0.02, 2); leute.f[d.i]?.zuck(0.6); play('s_knack', { at: p, vol: 0.7 }); play('falsch', { at: p, vol: 0.4 }); });
    this.treffer('erst', d => { if (net.runs(d.i)) this.add(d.i, 2, this.w(d.i, 0, 1.75, -0.9), 'Schnellster +2'); });
    this.on('schrei', d => { const p = this.w(d.i, 0.92, 0.95, -0.5); play('s_kreisch', { at: p, vol: 0.9, ref: 3 }); play('s_lach', { at: this.arm.position, vol: 0.6 }); fx.schwall(p, v3(0, 0.5, 1), 14, 0.035, 0.02, 2.4); fx.ring(p, 0.6); for (const j of this.players) if (j !== d.i) this.wirr[j] = this.t + 2.6; if (d.i !== this.mich && this.mich >= 0) this.ruf(`${nameOf(d.i)} bringt dich durcheinander`, 1.1, 0.12); });
  }
  werkzeug() { for (const i of this.players) for (const s of ['L', 'R']) this.hand(i, s, 'kloeppel', 'griff'); }
  neu() { this.idx = this.points.map(() => 0); this.aus = this.points.map(() => null); this.akt = {}; this.fl = {}; this.cd = {}; this.wirr = this.points.map(() => 0); this.darf = this.points.map(() => false); this.wz = 0; }
  _jetzt() { return this.plan.find(p => this.t >= p.t && this.t < p.bis + 0.2) ?? null; }
  _bar(i, k) { return this.w(i, (k - 2) * 0.215, 0.9, -0.59); }
  _ton(i, k, laut = 0.8) { play('knochen', { at: this._bar(i, k), rate: TON[k], vol: laut }); this.fl[i + ':' + k] = this.t; }
  immer(dt) {
    let q = 0; const c = this.running ? this._jetzt() : null; if (c) {
      const d = Math.floor((this.t - c.t) / c.s); if (d >= 0 && d < c.m.length && this.dk !== c.t + d * 100) { this.dk = c.t + d * 100; this.sw = this.t; for (const i of this.players) this.fl[i + ':' + c.m[d]] = this.t; play('knochen', { rate: TON[c.m[d]], vol: 0.9 }); }
      const s = this.t < c.los - 0.2 ? 'Zuhören' : 'Jetzt du'; if (s !== this.ls) { this.ls = s; this.schild.set(s); if (s === 'Jetzt du') { play('glocke', { vol: 0.4, rate: 1.4 }); this.sw = this.t; } }
    }
    const a0 = this.running ? this.t - this.sw : 9, h = a0 < 0.3 ? Math.sin(a0 / 0.3 * Math.PI) : 0; this.arm.rotation.set(-0.35 + 0.05 * Math.sin(W.t * 1.3) + 0.7 * h, -0.55 + 0.15 * Math.sin(W.t * 0.8), 0); if (this.running && (this.wz -= dt) < 0) { this.wz = 0.17; for (const i of this.players) if (this.wirr[i] > this.t) this.fl[i + ':' + ((Math.random() * 5) | 0)] = this.t; }
    for (const i of this.players) for (let k = 0; k < 5; k++) { const a = this.t - (this.fl?.[i + ':' + k] ?? -9), on = a < 0.26 && a >= 0, p = this._bar(i, k); this.T.set(q, p.clone().add(v3(0, on ? -0.014 : 0, 0)), 0, [1.35, 1, 0.98 - k * 0.05]); this.G.set(q, on ? p.add(v3(0, 0.045, 0)) : TIEF, 0, 1.1 - k * 0.05); q++; }
  }
  _schlag(i, k) {
    this._ton(i, k); this.send('ton', { i, k }); const c = this._jetzt(); if (!c || this.t < c.los - 0.25 || this.aus[i] === c) return; if (this.akt[i] !== c) this.idx[i] = 0; this.akt[i] = c;
    if (c.m[this.idx[i]] !== k) { this.aus[i] = c; this.idx[i] = 0; const s = k < 2 ? 'L' : 'R', p = i === this.mich ? rig[s].palm.clone() : leute.handAt(i, s); this.send('patz', { i, p: rd(p) }); fx.word('Auf die Finger', this.w(i, 0, 1.4, -0.8), 0.11, { tone: 0.1, edge: 0.95 }); if (i === this.mich) rig[s].buzz(1, 300); return; }
    this.idx[i]++; this.add(i, 1, this._bar(i, k).add(v3(0, 0.3, 0))); if (this.idx[i] < c.m.length) return; this.aus[i] = c; this.idx[i] = 0; this.darf[i] = true; this.add(i, 3, this.w(i, 0, 1.5, -0.8)); play('richtig', { at: this.w(i, 0, 1.2, -0.6) }); if (!this.tot?.has('erst' + c.k)) this.send('erst', { id: c.k, i });
  }
  _schrei(i) { if (!this.darf[i] || !this.gegner(i).length) return; this.darf[i] = false; this.send('schrei', { i }); }
  ich(i) {
    for (const h of rig.hands) {
      const p = this.l(i, v3(0, 0, -0.33).applyQuaternion(h.quat).add(h.pos)), v = h.ly !== undefined ? (p.y - h.ly) / Math.max(W.dt, 0.004) : 0; h.ly = p.y; if (this.darf[i] && Math.hypot(p.x - 0.92, p.y - 0.95, p.z + 0.5) < 0.2) { h.buzz(1, 120); this._schrei(i); }
      const k = Math.round(p.x / 0.215 + 2); if (k < 0 || k > 4 || Math.abs(p.x - (k - 2) * 0.215) > 0.1) continue; if (rig.xr ? p.y < 0.99 && p.y > 0.8 && v < -0.35 && p.z > -1 && p.z < -0.2 && !h.unten : h.down) { h.unten = true; h.buzz(0.7, 40); this._schlag(i, k); } if (p.y > 1.02) h.unten = false;
    }
  }
  bot(i, dt, b) {
    const c = this._jetzt(), s = this.cd[i] ??= {}, ruhe = k => ({ p: this.w(i, k === 'L' ? -0.25 : 0.25, 1.15, -0.25), d: v3(0, 0.1, -1).normalize(), pose: 'griff' }); b.H = { pitch: -0.45 }; if (!c || this.t < c.los || this.aus[i] === c) { b.L = ruhe('L'); b.R = ruhe('R'); s.t = null; if (this.darf[i] && c && this.aus[i] === c) { s.z = (s.z ?? rand(0.5, 1.4)) - dt; if (s.z < 0.3) b.R = { p: this.w(i, 0.75, 1.1, -0.25), d: v3(0.3, -0.2, -1).normalize(), pose: 'griff' }; if (s.z < 0) { s.z = undefined; this._schrei(i); } } return; }
    s.t ??= rand(0.3, 0.7); s.t -= dt; const k = c.m[this.akt[i] === c ? this.idx[i] : 0], p = this._bar(i, k), h = k < 2 ? 'L' : 'R', w = this.wirr[i] > this.t ? 3 : 1; b.speed = 20; b[h] = { p: p.clone().add(v3(0, s.t < 0.1 ? 0.06 : 0.24, 0.27)), d: v3(0, s.t < 0.1 ? -0.12 : 0.35, -1).normalize(), pose: 'griff' }; b[h === 'L' ? 'R' : 'L'] = ruhe(h === 'L' ? 'R' : 'L');
    if (s.t <= 0) { const f = Math.random() < (0.01 + (1 - this.skill) * 0.085) * (c.m.length / 4) ** 1.5 * w; /* lange Melodien vergisst auch ein Bot */ this._schlag(i, f ? (k + 1 + ((Math.random() * 3) | 0)) % 5 : k); s.t = rand(0.42, 0.7) + 0.35 * (1 - this.skill); }
  }
}

const FX = [-4.2, 0, 4.2], GONG = 9.4;
/** Quizabend über der Stachelgrube: hinlaufen, einander wegschubsen, falsche Türen klappen auf */
export class FalltuerQuiz extends Lauf {
  static titel = 'Falltür-Quiz'; static art = 'Wissen'; static aktiv = false; static zeit = 90; static musik = 'spiel3'; static guertel = true; static paket = 'mgr3';
  static text = {
    ziel: 'An der Wand steht eine Frage, auf dem Boden liegen drei Falltüren. Stell dich bis zum Gong auf die Antwort, die stimmt. Die anderen beiden öffnen sich über der Stachelgrube.', links: 'Mit dem Stick läufst du. Mit der Hand kannst du andere wegstoßen.', rechts: 'Mit dem Stick drehst du dich. Stoßen geht genauso.',
    punkte: 'Richtige Antwort 2, die letzte Frage zählt 4. Wer in die Grube fällt, verliert 1.', tipp: 'Die Gruben bleiben nach dem Gong noch zwei Sekunden offen. Wer am Rand steht, lässt sich leicht hineinstoßen.' };
  static tasten = [['L', 'stick', 'Laufen'], ['B', 'hand', 'Stoßen: Hand mit Schwung nach vorn']];
  tempo = 3;
  build() {
    const g = this.root, b = new Batch(60), t = new THREE.Group(); mood({ sun: [0.2, 0.9, 0.35], shade: 0.48, light: 0.95, fog: [0.06, 10, 30, 1] }); this.reihe(1.5, 2.8); for (const [x, z, r] of [[0, -7.5, 0], [7.5, 0, -1], [-7.5, 0, 1], [0, 7.5, 2]]) g.add(wall(15, 7.4, 'tapete', x, z, r * Math.PI / 2, { tile: 4, tex: { a: 0.34, b: 0.24 } })); const c = plane(15, 15, 'dielen', { tile: 4, tex: { tone: 0.2 } }); c.rotation.x = Math.PI; c.position.y = 7.4; g.add(c);
    for (const [w, d, x, z] of [[15, 6.2, 0, 4.4], [15, 4.4, 0, -5.3], [1.65, 4.4, -6.675, -0.9], [1.65, 4.4, 6.675, -0.9], [0.9, 4.4, -2.1, -0.9], [0.9, 4.4, 2.1, -0.9]]) { const p = plane(w, d, 'dielen', { tile: 3, tex: { tone: 0.5 } }); p.position.set(x, 0, z); g.add(p); const k = box(w, 0.35, d, 0.2, { line: 0 }); k.position.set(x, -0.18, z); t.add(k); }
    this.K = FX.map((X, k) => {
      const h = [1, -1].map(s => { const m = make('mgr3_fluegel'); m.position.set(X - s * 1.65, -0.01, -0.9); m.rotation.y = s > 0 ? 0 : Math.PI; g.add(m); return m; }), l = new Label('ABC'[k], { size: 0.8, double: true }); l.rotation.x = -Math.PI / 2; l.position.set(X, 0.02, 1.75); g.add(l); b.put('mgr3_grube', X, -4.6, -0.9, k * Math.PI, 1);
      for (const [w, x, z, r] of [[4.4, -1.68, 0, 1], [4.4, 1.68, 0, -1], [3.36, 0, -2.2, 0], [3.36, 0, 2.2, 2]]) { const q = wall(w, 4.5, 'ziegel', X + x, -0.9 + z, r * Math.PI / 2, { tile: 2.4, tex: { tone: 0.24 }, y: -4.6 }); g.add(q); } return { h, auf: 0 }; });
    const bo = plane(15, 6, 'erde', { tile: 4, tex: { tone: 0.08 }, y: -4.61 }); g.add(bo, t); fest(t); b.put('mgr3_meister', -5.9, 0, -5.9, 0.45, 1.15); for (const x of [-6.6, 6.6]) { b.put('vorhang', x, 0, -7, 0, 1.6); b.put('fackel', x * 1.05, 0, 1.8, 0, 1.2); b.put('sarg_offen', x * 0.95, 0, 4.2, x > 0 ? 1.2 : -1.2, 1); }
    b.put('kronleuchter', 0, 7.4, 0, 0, 2); b.put('schaedelhaufen', 5.6, 0, -5.8, 0.4, 1.1); b.put('leichensack', 3.6, 7, -5.6, 0.4); b.put('leichensack', -3.4, 7, 5, 1); g.add(b.build()); this.zu = many('publikum1', 12); this.zu.group.position.set(0, 0, 6.6); for (let k = 0; k < 12; k++) this.zu.set(k, v3((k - 5.5) * 1.05, 0, 0.1 * (k % 2)), Math.PI, 1); g.add(this.zu.group);
    this.tf = new Board(9.4, 3.3, q => {
      const F = this.fr; if (!F) { q.text('Falltür-Quiz', 4.7, 1.1, { size: 0.9, font: TITLE, align: 'center' }); return; } q.text(F.letzte ? 'Letzte Frage, zählt doppelt' : `Frage ${F.nr}`, 0.35, 0.2, { size: 0.2, tone: 0.75 }); q.text(this.uhr ?? '', 9.05, 0.12, { size: 0.42, font: TITLE, align: 'right' }); q.text(F.f, 0.35, 0.52, { size: 0.38, font: TITLE, width: 8.6, lead: 1.1 });
      F.a.forEach((a, k) => { const X = 0.35 + k * 2.97, r = F.zeigt && k === F.r; q.rect(X, 1.95, 2.8, 1.05, r ? 0.95 : 0.22); q.text('ABC'[k], X + 0.14, 2.05, { size: 0.3, font: TITLE, tone: r ? 0.05 : 0.95 }); q.text(a, X + 1.4, 2.45, { size: 0.3, align: 'center', fit: 2.6, tone: r ? 0.05 : F.zeigt ? 0.5 : 0.95 }); });
    }, { res: 170 }); this.tf.position.set(0, 4.02, -7.3); g.add(this.tf); this.hudAt = [0, 6.2, -7.2, 0, 1.1]; this.schatten = { r: 9, at: [0, 0, 0] };
    const r = this.rng, Q = r.shuffle([...FRAGEN]).slice(0, 7); this.plan = Q.map(([f, ...a], k) => { const O = r.shuffle([0, 1, 2]); return { nr: k + 1, t: 0.6 + k * 12.6, f, a: O.map(x => a[x]), r: O.indexOf(0), letzte: k === Q.length - 1 }; });
    this.on('auf', d => { const p = v3(...d.p); p.y = -3.6; fx.fetzen(p, 6, -4.5); fx.schwall(p, Y, 40, 0.09, -4.5, 9.5, 0.25); play('s_fleisch', { at: p, vol: 1, ref: 4 }); play('platsch', { at: p, vol: 1, rate: 0.8, ref: 4 }); play('s_lach', { at: v3(-5.9, 2, -5.9), vol: 0.6 }); });
  }
  boden(x, z) { const k = this._feld({ x, z }); return k < 0 || this.K[k].auf < 0.35; }
  _feld(p) { if (p.z > 1.3 || p.z < -3.1) return -1; return FX.findIndex(x => Math.abs(p.x - x) < 1.62); }
  _grenze(n) { n.x = clamp(n.x, -6.9, 6.9); n.z = clamp(n.z, -4.6, 5.6); super._grenze(n); }
  neu() { super.neu(); this.fr = null; this.cd = {}; this.gew = null; this.zeigt_ = null; for (const q of this.K) q.auf = 0; }
  /** In der Grube gelandet: Punkt weg, danach geht es am Anfang weiter */
  _weg(i) { if (this.gefallen[i] || !net.runs(i)) return; this.gefallen[i] = true; const p = i === this.mich ? rig.feet.clone() : leute.body[i].pos.clone(); this.send('auf', { i, p: rd(p) }); this.add(i, -1); this.spaeter(0.5, () => this.setzHin(i, this.st[i].getWorldPosition(v3()), 0)); if (i === this.mich) { this.ruf('Aufgespießt −1', 1, 0.16); for (const h of rig.hands) h.buzz(1, 400); } }
  immer(dt) {
    super.immer(dt); if (!this.running) return; const F = this.plan.findLast(p => p.t <= this.t); if (!F) return; const a = this.t - F.t; if (F !== this.fr) { this.fr = F; F.zeigt = false; this.tf.redraw(); play('trommel', { vol: 0.4 }); } const u = String(Math.max(0, Math.ceil(GONG - a))); if (u !== this.uhr) { this.uhr = u; this.tf.redraw(); if (+u < 4 && +u > 0) play('tick', { vol: 0.5 }); }
    if (a > GONG && this.gew !== F) { this.gew = F; F.zeigt = true; this.tf.redraw(); play('glocke', { vol: 0.8 }); play('kawumm', { vol: 0.4, rate: 0.8 }); for (const i of this.players) if (net.runs(i) && this._feld(i === this.mich ? rig.feet : leute.body[i].pos) === F.r) this.add(i, F.letzte ? 4 : 2, leute.head(i).add(v3(0, 0.3, -0.8))); }
    this.K.forEach((q, k) => { const z = a > GONG && a < GONG + 2.4 && k !== F.r ? 1 : 0; q.auf += (z - q.auf) * (1 - Math.exp(-(z ? 11 : 6) * dt)); lamp(k, q.auf > 0.05 ? v3(FX[k], -2.2, -0.3) : null, 4.5, 1.2 * q.auf); q.h[0].rotation.z = -q.auf * 1.5; q.h[1].rotation.z = -q.auf * 1.5; });
  }
  /** Sanfter als sonst: Ein Stoß versetzt um gut einen halben Meter */
  _stoss(j, v) { super._stoss(j, v.multiplyScalar(0.5)); }
  ich(i) { this._schubsen(i); }
  bot(i, dt, b) {
    const F = this.fr, c = this.cd[i] ??= {}; b.gest = 'ruhe'; if (!F) return; const a = this.t - F.t; if (c.f !== F) { c.f = F; c.w = rand(1, 4) + (1 - this.skill) * 1.6; c.k = Math.random() < 0.3 + this.skill * 0.55 ? F.r : (Math.random() * 3) | 0; c.p = v3(FX[c.k] + rand(-1, 1), 0, rand(-2, 0.6)); }
    if (a > GONG && a < GONG + 2.6) { if (this._feld(b.pos) === F.r) b.gest = 'jubel'; this._bgeh(i, dt, b, b.pos, 0); this._bschubs(i, b, 0.35); return; } if (a > GONG) { this._bgeh(i, dt, b, this.st[i].position, 2.4); return; }
    this._bgeh(i, dt, b, a < c.w ? b.pos : c.p, 2.7); if (a > GONG - 3.5) this._bschubs(i, b, 0.25);
  }
  ende() { rig.open = 1; } weg() { super.weg(); this.tf?.free?.(); }
}

const ART = { zahn: { m: 'mgr3_goldzahn', n: 2, s: 0.7 }, herz: { m: 'mgr3_herz', n: 3, s: 0.8 }, ratte: { m: 'ratte_klein', n: -1, s: 1 } };
/** Alle greifen in denselben aufgeschnittenen Bauch: Zähne und Herzen ertasten, Ratten meiden, fremde Hände quetschen */
export class BlinderGriff extends Spiel {
  static titel = 'Blinder Griff'; static art = 'Gefühl'; static aktiv = false; static zeit = 66; static musik = 'spuk'; static guertel = false; static paket = 'mgr3';
  static text = {
    ziel: 'Ihr steht um einen aufgeschnittenen Bauch voller Blut. Darin liegen Goldzähne und Herzen. Finde sie nur mit den Händen.', links: 'Tauch die Hand ein. Je näher du bist, desto stärker brummt sie. Der Trigger greift zu.', rechts: 'Genauso. Mit zwei Händen suchst du schneller.',
    punkte: 'Ein Goldzahn brummt gleichmäßig und bringt 2, ein Herz schlägt und bringt 3. Eine Ratte brummt stotternd, beißt und kostet 1. In den letzten 15 Sekunden zählt jeder Fund doppelt.', tipp: 'Drück zu, wenn du eine fremde Hand im Blut erwischst. Das kostet den anderen 1 und betäubt die Hand für anderthalb Sekunden.' };
  static tasten = [['B', 'hand', 'Eintauchen und tasten'], ['B', 'trigger', 'Zugreifen']];
  build() {
    const g = this.root, n = this.players.length, b = new Batch(50), t = new THREE.Group(); mood({ sun: [0.2, 0.85, 0.4], shade: 0.46, light: 0.94, fog: [0.05, 6, 20, 1] }); this.kreis(1.06, { min: 3 }); g.add(room(10, 4.4, 10, { floor: 'fliesen', wall: 'fliesen', ceil: 'beton', floorTex: { n: 6, a: 0.56, b: 0.38 }, wallTex: { n: 7, a: 0.5, b: 0.42 }, ceilTex: { tone: 0.2 } })); b.put('mgr3_bauch', 0, 0, 0); b.put('lache1', 0.5, 0.004, 0.9, 1, 0.8); b.put('lache2', -0.8, 0.004, -0.6, 2, 0.8);
    this.bl = make('mgr3_blut'); this.bl.position.y = 0.79; g.add(this.bl); for (let k = 0; k < 4; k++) { const a = (k + 0.5) * Math.PI / 2, x = Math.sin(a), z = Math.cos(a); b.put(['leichensack', 'halbschwein', 'hakenleib', 'leichensack'][k], x * 3.4, 4.1, z * 3.4, a); b.put('mgr3_tropf', x * 2.1, 0, z * 2.1, a, 1); b.put('schaedelhaufen', x * 5.6, 0, z * 5.6, a + Math.PI, 0.9); }
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, x = Math.sin(a) * 4.3, z = Math.cos(a) * 4.3; const s = box(2.2, 0.8, 0.8, 0.5); s.position.set(x, 0.4, z); s.rotation.y = a; t.add(s); b.put(['mgr3_kopf0', 'mgr3_kopf1', 'glied1', 'mgr3_kopf0'][k], x * 0.98, 0.96, z * 0.98, a + Math.PI, 1.1); b.put('mgr3_glas', x + Math.cos(a) * 0.6, 0.8, z - Math.sin(a) * 0.6, a + Math.PI, 1.6); b.put('mgr3_glas', x - Math.cos(a) * 0.7, 0.8, z + Math.sin(a) * 0.7, a + Math.PI, 1.3); }
    for (const i of this.players) { const p = this.w(i, 0.5, 0, 0.1), s = cyl(0.13, 0.84, 0.3, { seg: 14 }); s.position.set(p.x, 0.42, p.z); t.add(s); b.put('mgr3_glas', p.x, 0.84, p.z, this.st[i].rotation.y, 1); } b.put('kronleuchter', 0, 4.4, 0, 0, 1); g.add(t, b.build()); fest(t); this.GL = ['mgr3_goldzahn', 'mgr3_herz'].map(id => many(id, n * 4)); g.add(...this.GL.map(m => m.group)); this.hudAt = [0, 3.35, -4.6, 0, 1.05]; this.schatten = { r: 5, at: [0, 0, 0] };
    const r = this.rng; this.L_ = ['zahn', 'zahn', 'herz', 'ratte', 'ratte'].map(a => Array.from({ length: 40 }, () => { const w = r.range(0, 6.28), R = 0.48 * Math.sqrt(r.f()); return { a, x: Math.sin(w) * R, z: Math.cos(w) * R, w: r.range(0, 6) }; }));
    this.treffer('fund', d => {
      const [s, k] = d.id.split(':').map(Number), f = this.L_[s][k], p = v3(f.x, 0.82, f.z), A = ART[f.a], dop = this.t > 51 ? 2 : 1; this.ix[s] = k + 1; this.leer[s] = this.t + 0.7; fx.schwall(p, Y, 14, 0.04, 0.02, 2.4, 0.5); play('platsch', { at: p, vol: 0.7, rate: f.a === 'herz' ? 0.8 : 1.2 });
      if (f.a === 'ratte') { fx.fly('ratte_klein', p, this.w(d.i, rand(-1, 1), 0.1, 1.2), 1, 1, 0.8, 0.5); play('s_biss', { at: p, vol: 0.9 }); play('s_kreisch', { at: p, vol: 0.4, rate: 1.8 }); if (net.runs(d.i)) { this._taub(d.i, d.s); this.wunde(d.i, 1, null, p); this.add(d.i, -1, p.add(v3(0, 0.45, 0)), 'Rattenbiss −1'); } return; }
      const e = f.a === 'herz' ? 1 : 0; fx.fly(A.m, p, this.w(d.i, 0.5, 0.95, 0.1), 1, A.s, 0.6, 0.35); play('richtig', { at: p, vol: 0.5 }); this.im[d.i].push(e); if (net.runs(d.i)) this.add(d.i, A.n * dop, p.add(v3(0, 0.45, 0)), `${e ? 'Herz' : 'Goldzahn'} +${A.n * dop}`);
    });
    this.on('zwick', d => { const p = v3(...d.p); fx.schwall(p, Y, 16, 0.04, 0.02, 2.2); play('s_knack', { at: p, vol: 0.9 }); if (!net.runs(d.j)) return; this._taub(d.j, d.s); this.wunde(d.j, 1, d.i, p); this.add(d.j, -1, p.add(v3(0, 0.4, 0)), `Gequetscht von ${nameOf(d.i)} −1`); });
  }
  neu() { this.ix = [0, 0, 0, 0, 0]; this.leer = [0, 0, 0, 0, 0]; this.nr = this.points.map(() => 0); this.zu = {}; this.cd = {}; this.im = this.points.map(() => []); }
  /** Ort des Fundes an Stelle s, Ratten schwimmen langsam umher. null: noch nicht nachgewachsen */
  _fund(s) { if (this.t < this.leer[s]) return null; const f = this.L_[s][this.ix[s]]; if (!f) return null; const p = v3(f.x, 0.8, f.z); if (f.a === 'ratte') { p.x += 0.09 * Math.sin(this.t * 0.8 + f.w); p.z += 0.09 * Math.cos(this.t * 0.7 + f.w); } return { s, f, p }; }
  /** Nächster Zahn aus eigener Sicht, für tools/kann.mjs */
  get plan() { const q = this._fund(0) ?? this._fund(1) ?? this._fund(2), p = q && this.mich >= 0 ? this.l(this.mich, q.p) : v3(); return this.points.map(() => ({ z: [p.x, p.z + 0.56] })); }
  _taub(i, s) { this.zu[i + s] = this.t + 1.5; }
  _drin(p) { return p.y < 0.93 && p.y > 0.4 && Math.hypot(p.x, p.z) < 0.6; }
  immer(dt) {
    this.bl.rotation.y = W.t * 0.05; this.bl.position.y = 0.79 + 0.004 * Math.sin(W.t * 1.1); if ((this.bt = (this.bt ?? 0) - dt) < 0) { this.bt = rand(0.5, 1.1) * (this.running && this.t > 51 ? 0.3 : 1); const a = rand(0, 6.28), R = rand(0, 0.5); fx.blood(v3(Math.sin(a) * R, 0.81, Math.cos(a) * R), 3, 0.02, 0.8); } lamp(0, v3(0, 2.6, 0), 4, 0.55);
    if (this.running && this.t > 51 && !this.sp2) { this.sp2 = true; this.ruf('Alles doppelt!', 1.2); play('hupe', { vol: 0.5, rate: 0.7 }); } const u = [0, 0]; if (this.im) for (const i of this.players) this.im[i].slice(-4).forEach((e, k) => { if (u[e] < this.GL[e].count) this.GL[e].set(u[e]++, this.w(i, 0.5 + 0.025 * Math.sin(k * 2), 0.92 + k * 0.045, 0.1 + 0.025 * Math.cos(k * 2)), QE(k, i + k, 0.6), e ? 0.62 : 0.6); }); this.GL.forEach((m, e) => m.nur(u[e]));
  }
  ich(i) {
    for (const h of rig.hands) {
      const p = h.palm.clone(); if (!rig.xr) p.y = 0.8; if (!this._drin(p)) { h.pose = null; continue; } if ((this.zu[i + h.side] ?? 0) > this.t) { h.buzz(0.9, 15); h.pose = 'griff'; continue; } h.pose = 'offen'; let q = null, bd = 9; for (let s = 0; s < 5; s++) { const f = this._fund(s); if (!f) continue; const d = Math.hypot(p.x - f.p.x, p.z - f.p.z); if (d < bd) { bd = d; q = f; } }
      const s = clamp(1 - bd / 0.3), a = q?.f.a; if (s > 0.05) { if (a === 'ratte') { if (Math.floor(this.t * 9) % 2) h.buzz(s, 20); } else if (a === 'herz') { const u = this.t * 1.15 % 1; if (u < 0.12 || (u > 0.24 && u < 0.34)) h.buzz(0.25 + 0.75 * s, 20); } else h.buzz(s * s, 16); }
      if (!h.anyDown) continue; let z = null; for (const j of this.gegner(i)) for (const e of ['L', 'R']) { const o = leute.handAt(j, e); if (this._drin(o) && Math.hypot(o.x - p.x, o.z - p.z) < 0.11) z = [j, e, o]; }
      if (z && z[0] !== undefined && bd > 0.05) { this.send('zwick', { i, j: z[0], s: z[1], p: rd(z[2]) }); h.buzz(0.8, 90); } else if (q && bd < 0.1) { this.send('fund', { id: q.s + ':' + this.ix[q.s], i, s: h.side }); h.buzz(1, 120); } else { this.zu[i + h.side] = this.t + 0.5; play('platsch', { at: p, vol: 0.3 }); fx.word('Nur Gedärm', p.setY(1.2), 0.08); }
    }
  }
  bot(i, dt, b) {
    const c = this.cd[i] ??= { t: rand(1.5, 4), s: 0, a: rand(0, 6) }, q = this._fund(c.s); b.H = { pitch: -0.55, z: -0.08 }; const taub = (this.zu[i + 'R'] ?? 0) > this.t; if (!taub) c.t -= dt; const k = clamp(1 - c.t / 2.6), a = this.t * 2.2 + c.a, z = q?.p ?? v3(), x = z.x * k + Math.sin(a) * 0.34 * (1 - k), y = z.z * k + Math.cos(a * 1.3) * 0.34 * (1 - k), d = v3(-this.st[i].position.x, -0.75, -this.st[i].position.z).normalize();
    b.R = { p: v3(x, taub ? 1.15 : 0.86, y), d, pose: taub ? 'griff' : 'offen' }; const l = this.w(i, -0.22 + 0.1 * Math.sin(a * 0.7), 0.88, -0.62 + 0.1 * Math.cos(a)); b.L = { p: l, d, pose: 'offen' }; if (c.t > 0) return; c.t = rand(2, 4.2) + (1 - this.skill) * 1.6; c.a = rand(0, 6);
    if (q) { const r = Math.random(), rat = this._fund(3 + ((Math.random() * 2) | 0)); if (r < 0.16) { const N = this.gegner(i), j = N[(Math.random() * N.length) | 0]; if (j !== undefined) { const s = Math.random() < 0.5 ? 'L' : 'R', o = leute.handAt(j, s); if (this._drin(o)) this.send('zwick', { i, j, s, p: rd(o) }); } } else if (r < 0.9 - (1 - this.skill) * 0.25) this.send('fund', { id: c.s + ':' + this.ix[c.s], i, s: 'R' }); else if (rat) this.send('fund', { id: rat.s + ':' + this.ix[rat.s], i, s: 'R' }); } c.s = Math.random() < 0.75 ? (Math.random() * 2) | 0 : 2;
  }
}

const TH = 0.84;
/** Ein Tisch, ein Satz Becher, ein Geber, der kopfüber von der Decke hängt. Auf jeden Becher passt nur eine Hand */
export class Schierlingsbecher extends Spiel {
  static titel = 'Schierlingsbecher'; static art = 'Aufpassen'; static aktiv = false; static zeit = 100; static musik = 'spiel1'; static guertel = true; static duell = true; static paket = 'mgr3';
  static text = {
    ziel: 'Unter einem Becher liegt der Totenkopf. Behalt ihn im Auge, während der Geber die Becher vertauscht. Beim Gong greifst du nach dem richtigen.', links: 'Greif den Becher, unter dem du den Kopf vermutest.', rechts: 'Genauso. Der erste Griff zählt, und auf jeden Becher passt nur eine Hand.',
    punkte: 'Richtig 2, ab der vierten Runde 3, ab der sechsten 4. Unter allen anderen Bechern steckt ein Gebiss, das dir einen Finger abbeißt und 1 kostet.', tipp: 'Ab der fünften Runde liegen zwei Köpfe auf dem Tisch. Wer vor dem Gong zugreift, wird sofort gebissen.' };
  build() {
    const g = this.root, n = this.players.length, b = new Batch(50), t = new THREE.Group(); mood({ sun: [0.2, 0.85, 0.5], shade: 0.48, light: 0.95, fog: [0.05, 6, 20, 1] }); this.kreis(1.1, { min: 3 }); g.add(room(9.6, 4.3, 9.6, { floor: 'dielen', wall: 'tapete', ceil: 'dielen', floorTex: { tone: 0.42 }, wallTex: { a: 0.36, b: 0.24 }, ceilTone: 0.3 }));
    for (const [r, h, y, o, s] of [[0.74, 0.06, TH - 0.03, 0.5, 40], [0.76, 0.03, TH - 0.07, 0.16, 40], [0.12, 0.72, 0.4, 0.2, 14], [0.42, 0.07, 0.035, 0.16, 24]]) { const m = cyl(r, h, o, { seg: s }); m.position.y = y; t.add(m); } b.put('lache0', 0, TH + 0.003, 0, 1, 0.42); b.put('lache2', 0.7, 0.004, 0.9, 1, 0.7);
    for (let k = 0; k < 4; k++) { const a = (k + 0.5) * Math.PI / 2, x = Math.sin(a), z = Math.cos(a); b.put('fass', x * 5.2, 0, z * 5.2, a, 1.2); b.put('fackel', x * 4.7, 0, z * 4.7, a + Math.PI, 1.1); const e = k * Math.PI / 2; b.put('vorhang', Math.sin(e) * 4.4, 0, Math.cos(e) * 4.4, e + Math.PI, 1.15); b.put(k % 2 ? 'zuschauer1' : 'zuschauer2', Math.sin(e + 0.28) * 3.6, 0, Math.cos(e + 0.28) * 3.6, e + 0.28 + Math.PI, 1); b.put('zuschauer' + (k % 2 ? 3 : 0), Math.sin(e - 0.24) * 3.5, 0, Math.cos(e - 0.24) * 3.5, e - 0.24 + Math.PI, 1); }
    g.add(t, b.build()); fest(t); this.ge = make('mgr3_geber'); this.ge.position.set(0, 3.08, 0); g.add(this.ge); this.A = [-1, 1].map(s => { const o = make('mgr3_oberarm'), u = make('mgr3_unterarm'); g.add(o, u); return { s, o, u, z: v3(s * 0.4, 1.25, 0) }; }); this.B = many('mgr3_becher', 6); this.S = many('schaedel', 2); this.GB = many('mgr3_maul', 6); this.FI = many('glied1~', n * 8); g.add(this.B.group, this.S.group, this.GB.group, this.FI.group); this.fi = [];
    this.hudAt = [0, 3.3, -4.2, 0, 0.95]; this.schatten = { r: 5, at: [0, 0, 0] }; const r = this.rng; this.plan = []; let s0 = 0.8;
    for (let k = 0; ; k++) { const N = k < 2 ? 4 : k < 4 ? 5 : 6, m = 5 + k * 2, s = Math.max(0.26, 0.58 - k * 0.05), z = r.int(0, N - 1), z2 = k >= 4 ? (z + r.int(1, N - 1)) % N : -1, T = []; let l = null; for (let q = 0; q < m; q++) { let a, c; do { a = r.int(0, N - 1); c = r.int(0, N - 1); } while (a === c || (l && l[0] === Math.min(a, c) && l[1] === Math.max(a, c))); l = [Math.min(a, c), Math.max(a, c)]; T.push(l); } const e = s0 + 2 + m * s; if (e + 5.6 > this.constructor.zeit) break; this.plan.push({ k, t: s0, N, T, s, z, z2, wahl: e, auf: e + 3.4 }); s0 = e + 5.4; }
    this.treffer('griff', d => { const c = this.plan[d.k]; this.w_[d.i][d.k] = d.b; this.be[d.b] = d.i; const p = this._ring(c, this.t).o[d.b].clone().setY(TH + 0.24); play('klick', { at: p, vol: 0.7 }); fx.ring(p, 0.14, 0.3, true); if (d.i === this.mich) fx.word('Deiner', p.clone().add(v3(0, 0.16, 0)), 0.08); });
    this.on('biss', d => { const p = v3(...d.p); fx.schwall(p, Y, 26, 0.04, 0.02, 3, 0.6); play('s_biss', { at: p, vol: 1 }); play('schrei', { at: leute.head(d.i), vol: 0.5, rate: 1.1 }); leute.f[d.i]?.zuck(0.9); const q = p.clone().setY(TH + 0.02).add(v3(rand(-0.1, 0.1), 0, rand(-0.1, 0.1))), R = Math.hypot(q.x, q.z); if (R > 0.62) q.multiply(v3(0.62 / R, 1, 0.62 / R)); this.fi.push([q, QE(0, rand(0, 6), 0)]); if (this.fi.length > this.FI.count) this.fi.shift(); this.FI.nur(this.fi.length); this.fi.forEach(([a, e], k) => this.FI.set(k, a, e, 0.16)); if (net.runs(d.i)) { this.wunde(d.i, 1, null, p); this.add(d.i, -1, p.clone().add(v3(0, 0.4, 0)), d.f ? 'Zu früh −1' : 'Finger ab −1'); if (d.i === this.mich) for (const h of rig.hands) h.buzz(1, 350); } });
  }
  neu() { this.w_ = this.points.map(() => ({})); this.be = {}; this.cd = {}; this.fr_ = {}; this.fi.length = 0; this.FI.nur(0); this.lz = this.lj = this.lk = undefined; }
  _jetzt() { return this.plan.findLast(p => p.t <= this.t) ?? null; }
  /** Weltorte aller Becher zur Zeit t und welche beiden gerade wandern */
  _ring(c, t) {
    const p = [...Array(c.N).keys()], a = Math.max(0, (t - c.t - 2) / c.s), q = Math.floor(a), X = k => { const w = k / c.N * Math.PI * 2 + 0.4; return v3(Math.sin(w) * 0.4, TH, Math.cos(w) * 0.4); }, dreh = (u, v) => { const x = p.indexOf(u), y = p.indexOf(v); return [x, y]; }; for (let i = 0; i < Math.min(q, c.T.length); i++) { const [u, v] = c.T[i], [x, y] = dreh(u, v); p[x] = v; p[y] = u; }
    const o = p.map(X); let w = null; if (q < c.T.length && a > 0) { const [u, v] = c.T[q], f = a - q, e = f * f * (3 - 2 * f), [x, y] = dreh(u, v), A = X(u), B = X(v), s = v3(B.z - A.z, 0, A.x - B.x).normalize().multiplyScalar(0.1 * Math.sin(e * Math.PI)); o[x] = A.clone().lerp(B, e).add(s); o[y] = B.clone().lerp(A, e).sub(s); w = [x, y]; } return { o, w };
  }
  /** Dasselbe aus Sicht eines Platzes: [x, z], z bezogen auf -0,66 */
  _platz(c, t, i = this.mich) { return { o: this._ring(c, t).o.map(q => { const l = this.l(i, q); return [l.x, l.z + 0.66]; }) }; }
  _gut(c, b) { return b === c.z || b === c.z2; }
  _strecke(m, a, b) { const d = b.clone().sub(a), l = d.length(); m.position.copy(a); m.quaternion.setFromUnitVectors(Y, d.divideScalar(l)); m.scale.set(0.95, l, 0.95); }
  immer(dt) {
    const c = this.running ? this._jetzt() : null, R = c ? this._ring(c, this.t) : null, a = c ? this.t - c.t : 0; lamp(0, v3(0, 2.4, 0), 4, 0.5); if (c && this.lz2 !== c.k) { this.lz2 = c.k; this.be = {}; }
    if (R) { const k = Math.floor((a - 2) / c.s); if (a > 2 && k < c.T.length && this.lk !== c.k * 100 + k) { this.lk = c.k * 100 + k; play('wurf', { at: v3(0, 1, 0), vol: 0.3, rate: 1.5 }); } }
    const zeig = c && a < 1.7 ? Math.sin(clamp(a / 1.7) * Math.PI) ** 0.6 * 0.26 : 0, auf = c && this.t > c.auf ? clamp((this.t - c.auf) * 5) * clamp((c.auf + 1.7 - this.t) * 4) : 0; let sk = 0, gb = 0; for (let k = 0; k < 6; k++) { if (!R || k >= c.N) { this.B.set(k, TIEF, 0, 1); continue; } const p = R.o[k], gut = this._gut(c, k); this.B.set(k, p.clone().add(v3(0, (gut ? zeig : 0) + 0.28 * auf, 0)), k, 1.15); if (gut) this.S.set(sk++, p.clone().add(v3(0, 0.06, 0)), Math.atan2(p.x, p.z), 0.42); else if (auf > 0) this.GB.set(gb++, p, k, 1.1); } this.S.nur(sk); this.GB.nur(gb);
    this.ge.rotation.set(0.05 * Math.sin(W.t * 0.7), 0.35 * Math.sin(W.t * 0.33), 0.04 * Math.sin(W.t * 0.9)); this.ge.updateMatrixWorld(); const oben = v3(0, 0.23, 0); this.A.forEach((q, e) => {
      const sch = this.ge.localToWorld(v3(q.s * 0.2, -0.6, 0)); let z = v3(q.s * 0.62, 1.36 + 0.04 * Math.sin(W.t + e), 0.1 * Math.sin(W.t * 0.6 + e)); if (R?.w) { const [x, y] = R.w, A = R.o[x], B = R.o[y], um = A.x > B.x; z = (e === 0) === um ? B.clone().add(oben) : A.clone().add(oben); } else if (c && (zeig > 0.02 || auf > 0) && e === 0) z = R.o[c.z].clone().add(v3(0, 0.23 + zeig + 0.28 * auf, 0)); q.z.lerp(z, 1 - Math.exp(-22 * dt));
      const d = q.z.clone().sub(sch), l = Math.min(d.length(), 1.62), h = Math.sqrt(Math.max(0, 0.82 ** 2 - (l / 2) ** 2)), el = sch.clone().lerp(q.z, 0.5).add(v3(q.s, 0.25, 0).normalize().multiplyScalar(h)); this._strecke(q.o, sch, el); this._strecke(q.u, el, q.z); });
    if (c && this.t > c.auf && this.lz !== c.k) { this.lz = c.k; for (const i of this.players) if (net.runs(i)) { const w = this.w_[i][c.k], ok = w !== undefined && this._gut(c, w); if (ok) this.add(i, c.k < 3 ? 2 : c.k < 5 ? 3 : 4, R.o[w].clone().add(v3(0, 0.6, 0))); else if (w !== undefined) this.send('biss', { i, p: rd(R.o[w].clone().add(v3(0, 0.1, 0))) }); if (i === this.mich) { play(ok ? 'richtig' : 'falsch'); if (w === undefined) this.ruf('Zu spät', 0.9, 0.18); } } }
    if (c && this.t > c.wahl && this.lj !== c.k) { this.lj = c.k; play('glocke', { vol: 0.5, rate: 1.3 }); if (this.mich >= 0) this.ruf('Greif zu!', 0.8, 0.18); }
  }
  /** Tafel links neben dem Geber, sonst hinge er davor */
  _hud() { super._hud(); const s = this.st[net.mySlot()]; if (s) { this.hud.position.copy(this.w(net.mySlot(), -2.05, 3.0, -4.4)); this.hud.rotation.y = s.rotation.y + 0.35; } }
  _griff(i, c, b) { if (this.be[b] === undefined) this.send('griff', { id: c.k * 10 + b, k: c.k, b, i }); }
  ich(i) {
    const c = this._jetzt(); if (!c || this.t < c.t + 2 || this.t > c.auf || this.w_[i][c.k] !== undefined) return; const O = this._ring(c, this.t).o, frueh = this.t < c.wahl; if (frueh && this.fr_[i] === c.k) return;
    for (const h of rig.hands) { const p = h.palm; let b = -1, bd = rig.xr ? 0.16 : 0.3; O.forEach((q, k) => { const d = Math.hypot(p.x - q.x, (p.y - TH - 0.13) * 0.8, p.z - q.z); if (d < bd) { bd = d; b = k; } }); if (b < 0 || !(h.anyDown || (!frueh && rig.xr && bd < 0.06))) continue; if (frueh) { this.fr_[i] = c.k; this.send('biss', { i, f: 1, p: rd(p) }); return; } if (this.be[b] !== undefined) { if (h.anyDown) fx.word('Schon vergeben', O[b].clone().setY(1.3), 0.08); continue; } h.buzz(0.8, 60); this._griff(i, c, b); return; }
  }
  bot(i, dt, b) {
    const c = this._jetzt(); b.H = { pitch: -0.4 }; b.R = null; if (!c || this.t < c.wahl) return; const s = this.cd[i] ??= {}, w = this.w_[i][c.k]; if (s.c !== c) { s.c = c; s.t = rand(0.5, 1.7) + (1 - this.skill) * 0.5; s.k = Math.random() < clamp(1.02 - c.k * 0.13 * (1.35 - this.skill)) ? (c.z2 >= 0 && Math.random() < 0.5 ? c.z2 : c.z) : (Math.random() * c.N) | 0; } s.t -= dt;
    if (w === undefined && this.be[s.k] !== undefined && this.t < c.auf) { const frei = [...Array(c.N).keys()].filter(k => this.be[k] === undefined); if (!frei.length) return; s.k = c.z2 >= 0 && this.be[c.z2] === undefined && Math.random() < this.skill ? c.z2 : frei[(Math.random() * frei.length) | 0]; s.t = rand(0.5, 1.2); s.n = Math.random() < 0.45; }
    const q = this._ring(c, this.t).o[w ?? s.k]; if ((s.t < 0.35 || w !== undefined) && this.t < c.auf + 0.5) b.R = { p: q.clone().add(v3(0, 0.2, 0)), d: v3(q.x - this.st[i].position.x, -0.35, q.z - this.st[i].position.z).normalize(), pose: 'griff' }; if (s.t <= 0 && w === undefined && !s.n && this.t < c.auf) { s.t = 0.4; this._griff(i, c, s.k); } if (this.t > c.auf) s.n = false;
  }
}
void Z; void fern;
