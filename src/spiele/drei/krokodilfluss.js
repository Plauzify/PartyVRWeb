// Ein trüber Fluss mit sinkenden Baumstämmen. Drei tragen Hühner hinüber, der Einzelne lauert als Krokodil darunter und sieht nur Schatten.
import { THREE, v3, clamp, rand, rig, net, leute, fx, play, make, many, mood, lamp } from '../spiel.js';
import { Fuenf, Trage, Strom, zahl, TAU } from './_mgd5.js';
import { plane, sky, solid } from '../../kern/kulisse.js';
import { Batch } from '../../kern/modelle.js';
import { wrap } from '../../kern/welt.js';

const UFER = 6.6, OBEN = 0.3, TIEF = -0.75, GRUND = -2.9, SPIEGEL = -0.14, REIHEN = [4.9, 2.45, 0, -2.45, -4.9], LANG = 1.42, DICK = 0.42, ZIEL = 7, WEITE = 1.2;
export class Krokodilfluss extends Fuenf {
  static titel = 'Krokodilfluss'; static form = 'drei'; static art = 'Jagd'; static zeit = 100; static musik = 'vulkan'; static guertel = false; static beiZeit = 1; static einheit = ''; static paket = 'mgd5'; tempo = 3.3; soloTempo = 3.1; tief = -9;
  static text = {
    ziel: 'Tragt sieben Hühner über den Fluss. Im Wasser lauert ein Krokodil, und die Baumstämme sinken unter eurem Gewicht.', links: 'Lauf mit dem linken Stick.', rechts: 'Greif ein Huhn und halt es fest. Drüben lässt du es los.',
    koerper: 'Reiß beide Hände nach oben, um von Stamm zu Stamm zu springen.', punkte: 'Sieben Hühner am anderen Ufer gewinnen. Ihr habt zusammen sieben Leben.', tipp: 'Steigen neben dir Blasen auf, spring sofort. In der Luft erwischt es dich nicht.' };
  static tasten = [['L', 'stick', 'Laufen'], ['B', 'hand', 'Hochreißen: springen'], ['R', 'greif', 'Huhn tragen']];
  static textSolo = {
    ziel: 'Du bist das Krokodil und schwimmst unter dem Fluss. Über dir siehst du nur Schatten.', links: 'Schwimm mit dem linken Stick. Halte den Trigger, um tief zu tauchen, dann sieht dich niemand.', rechts: 'Dreh dich mit dem rechten Stick.',
    koerper: 'Breite beide Arme aus und klatsch sie zusammen: Dann schießt dein Maul nach oben.', punkte: 'Neun Bisse oder die Zeit läuft ab: Dann hast du gewonnen.', tipp: 'Schwimm genau unter einen Schatten und beiß dorthin, wo er gleich landet. Getroffene Stämme gehen unter.' };
  static tastenSolo = [['L', 'stick', 'Schwimmen'], ['B', 'hand', 'Zuklatschen: beißen'], ['L', 'trigger', 'Halten: tief tauchen']];
  static film = { ab: 10, k: [[7.5, 3.6, 4.5, -2, 0.2, -6, 62], [-3.5, 1.4, -10.5, 0, 0.2, -4, 60]] };

  build() {
    const g = this.root, s = this.solo, q = this.rng, u = this.mich === s; this.rund = true; this.teams[0].forEach((i, k) => this._st(i, v3((k - 1) * 2, OBEN, 8.4), 0)); this._st(s, v3(0, GRUND, -1), Math.PI);
    mood(u ? { sun: [0.2, 1, 0.1], shade: 0.5, light: 0.9, fog: [0.24, 3, 19, 1] } : { sun: [0.5, 0.6, 0.3], shade: 0.45, light: 1, fog: [0.42, 22, 90, 1] }); if (!u) g.add(sky({ low: 0.5, top: 0.22, seed: 21, moon: [500, 260, 70], stars: false, clouds: 12 }));
    const W1 = plane(80, UFER * 2, 'sumpf', { tile: 5, y: SPIEGEL, tex: { tone: 0.3 } }); if (u) { const m = plane(80, UFER * 2, 'sumpf', { tile: 6, tex: { tone: 0.72 } }); m.rotation.x = Math.PI; m.position.y = SPIEGEL; g.add(m); } else g.add(W1);
    for (const z of [1, -1]) { const m = plane(90, 40, 'gras', { tile: 6, y: OBEN, tex: { tone: 0.46 } }); m.position.z = z * (UFER + 20); g.add(m); const e = new THREE.BoxGeometry(80, 3.4, 0.3), b = new THREE.Mesh(solid(e, 0.2), make('kiste').material); b.position.set(0, OBEN - 1.7, z * (UFER + 0.14)); b.userData.own = true; g.add(b); }
    const gr = plane(80, UFER * 2, 'erde', { tile: 4, y: GRUND, tex: { tone: 0.3 } }); g.add(gr); this.S = []; REIHEN.forEach((z, r) => { for (let k = 0; k < 4; k++) this.S.push({ x: (k - 1.5) * 3.9 + (r % 2 ? 0.95 : -0.95) + q.range(-0.25, 0.25), z: z + q.range(-0.12, 0.12), r, y: 0, last: 0, t: 0 }); });
    this.sm = many('mgd5_stamm', this.S.length); g.add(this.sm.group); this.schatten_ = many(solid(new THREE.CylinderGeometry(1, 1, 0.01, 20), 0.03, { line: 0 }), 8, { line: false }); g.add(this.schatten_.group); this.schatten_.group.traverse(o => { o.userData.noShadow = true; o.frustumCulled = false; }); for (let k = 0; k < 8; k++) this.schatten_.hide(k);
    const b = new Batch(46); for (let k = 0; k < 34; k++) { const z = k % 2 ? 1 : -1, x = -17 + k * 1.05; if (Math.abs(x) < 5.4 && k % 3) continue; b.put('mgd5_schilf', x, k % 4 < 2 ? OBEN - 0.05 : -0.7, z * (UFER + (k % 4 < 2 ? 0.5 : -0.35)), k, 1 + (k % 3) * 0.15); } for (const [id, x, z, r, k] of [['huette', 0, 0, 0, 0], ['mgd5_spielkiste', 3.4, 9.2, -0.4, 0.8], ['baum1', -9, 10.5, 1, 1.5], ['baum3', 9, 11, 2, 1.7], ['baum2', -10, -9.6, 0, 1.6], ['fratzenbaum', 10.4, -9.4, -0.8, 1.2], ['boot', -7.6, 8.4, 1.2, 1], ['haus3', -5, -17, 0.3, 1.2], ['haus1', 8, -19, -0.3, 1.2], ['wegweiser', -3.8, 9.4, 0.4, 1], ['pfahlkopf0', 5.6, 8.2, -0.4, 1], ['pfahlkopf1', -5.4, -8.2, 2.6, 1], ['leichenhaufen', 7.4, -8.6, 0.4, 0.55], ['kaefig', 0.9, -9.6, 0.2, 0.9], ['zaun', -2, -10.8, 0, 1], ['zaun', 0.2, -10.8, 0, 1], ['zaun', 2.4, -10.8, 0, 1], ['korb', 2, 9, 0, 1.4], ['fass', 4.4, 9.8, 0, 1]]) if (id !== 'huette') b.put(id, x, OBEN, z, r, k);
    for (let k = 0; k < 26; k++) { const a = k / 26 * TAU; b.put(['baum2', 'baum1', 'fels1'][k % 3], Math.sin(a) * (30 + k % 4 * 5), OBEN - 0.3, Math.cos(a) * (26 + k % 4 * 5) + Math.sign(Math.cos(a)) * 3, k, k % 3 === 2 ? 5 : 2.3); } for (let k = 0; k < 14; k++) b.put(['rippen', 'fels3', 'schaedelhaufen', 'anker', 'fels2', 'knochen', 'mgd5_schilf'][k % 7], q.range(-9, 9), GRUND, q.range(-5.6, 5.6), k * 1.7, k % 7 === 0 ? 0.35 : k % 7 === 6 ? 1.1 : 0.9); g.add(b.build());
    this.kr = make('mgd5_krokodil'); g.add(this.kr); this.kr.visible = !u; this.rm = make('mgd5_rachen'); this.rm.visible = false; g.add(this.rm); this.T = new Trage(this, 'hu', [0, 1, 2, 3].map(() => make('mgd5_huhn')), { griff: 0.9, hoch: v3(0, -0.02, 0), beiLegt: (f, i, p) => this._ab(f, i, p), beiNimmt: f => play('flattern', { at: f.p, vol: 0.7 }), zeig: (f, m) => { m.scale.setScalar(1.15); if (f.wer >= 0) m.rotation.z = 0.25 * Math.sin(this.t * 17); else m.rotation.x = 0.35 * Math.max(0, Math.sin(this.t * 3 + f.k * 2)); } });
    this.dr = many('mgd5_huhn', ZIEL); g.add(this.dr.group); this.tk = new Strom(this, 'tk', s, [0], 8); if (u) this.tafel(0, -1.25, 6.2, 0.75); else this.tafel(-6.4, 4.4, -12, 2.4); this.schatten = { r: 16, at: [0, 0, 0] }; if (u) this.schatten = false;
    this.on('biss', d => { this.bs = { p: v3(...d.p), t: this.t, z: false }; play('brodeln', { at: this.bs.p, vol: 1, rate: 1.4 }); });
  }
  neu() { super.neu(); this.vorrat(7); this.tk.setz([0]); this.dort = 0; for (let k = 0; k < ZIEL; k++) this.dr.hide(k); this.T.F.forEach((f, k) => this._neuHuhn(f, k)); this.S.forEach(s => { s.y = 0; s.t = 0; }); this.bs = null; this.c = {}; this.B = { t: 2, z: null }; this.krp = v3(0, 0, -1); this.kry = 0; }
  _neuHuhn(f) { this.T.lege(f.k, v3(1.2 + f.k * 0.6, OBEN + 0.28, 8.7 + (f.k % 2) * 0.5), f.k * 1.3); }
  zeigTeam(t) { return t ? `${this.vor0 - this.vor} von ${this.vor0}` : `${this.dort ?? 0} von ${ZIEL} Hühnern`; }
  stamm(x, z) { return this.S.find(s => Math.abs(z - s.z) < DICK && Math.abs(x - s.x) < LANG); }
  hoehe(x, z, y, i) { if (i === this.solo) return GRUND; if (Math.abs(z) > UFER) return y < OBEN - 0.6 && Math.abs(z) < UFER + 0.5 ? TIEF : OBEN; const s = this.stamm(x, z), h = s ? OBEN + s.y : -9; return s && y > h - 0.5 && h > TIEF ? h : TIEF; }
  soloGrenze(n) { n.x = clamp(n.x, -9, 9); n.z = clamp(n.z, -5.9, 5.9); }
  halt(i, p) { if (i === this.solo) return this.soloGrenze(p); p.x = clamp(p.x, -8.4, 8.4); p.z = clamp(p.z, -10, 10); if (p.y < -0.4) p.z = clamp(p.z, -UFER + 0.05, UFER - 0.05); }
  heim(i) { return { p: v3((this.dreier.indexOf(i) - 1) * 2, OBEN, 8.6), yaw: 0 }; }
  wort() { return 'Gefressen'; }
  beiTod(d) { const f = this.T.von(d.i); this.T.fallen(d.i, this.ort(d.i)); if (f) this._neuHuhn(f); }
  _ab(f, i, p) { if (p.z < -UFER) { const k = this.dort++; this.dr.set(Math.min(k, ZIEL - 1), v3(-1.8 + (k % 4) * 0.9, OBEN + 0.28, -8.8 - (k >> 2) * 0.9), k * 1.9, 1.15); play('richtig', { at: p, vol: 0.9 }); fx.word(`${this.dort} von ${ZIEL}`, p.clone().setY(1.9), 0.3, { life: 1.3 }); this._neuHuhn(f); if (this.dort >= ZIEL && this.chef) this.sieg(0); } else if (Math.abs(p.z) < UFER) { fx.puff(p.clone().setY(0), 6, 0.12, 0.8); play('platsch', { at: p, vol: 0.6 }); this._neuHuhn(f); } else f.p.y = OBEN + 0.28; }
  imWasser(i) { return this.fuss(i).y < -0.35; }

  immer(dt) {
    super.immer(dt); if (!this.kr || !this.krp) return; const s = this.solo, u = this.mich === s, o = leute.head(s), f = leute.f[s]; if (f && this.running) f.hidden = true; for (const j of this.wache) { const p = this.fuss(j), l = p.y > OBEN - 1.2 && this.luft(j) < 0.15 ? this.stamm(p.x, p.z) : null; if (l && p.y > OBEN + l.y - 0.3) l.last = this.t; }
    this.S.forEach((l, k) => { const an = this.running && this.t - l.last < 0.15; l.t = an ? l.t + dt : Math.max(0, l.t - dt * 0.8); if (l.weg > this.t) l.y = Math.max(-1.4, l.y - 3 * dt); else if (l.t > 1.3) l.y = Math.max(-1.3, l.y - 0.42 * dt); else l.y = Math.min(0, l.y + 0.5 * dt); this.sm.set(k, v3(l.x, OBEN - 0.32 + l.y + 0.02 * Math.sin(this.t * 1.3 + k), l.z), k % 2 ? 0 : Math.PI, 1.22); });
    const v = this.eil(s); this.krp.x = o.x; this.krp.z = o.z; if (Math.hypot(v.x, v.z) > 0.5) this.kry += wrap(Math.atan2(-v.x, -v.z) - this.kry) * (1 - Math.exp(-5 * dt)); this.kr.position.set(this.krp.x, SPIEGEL - 0.02 - 0.75 * this.tk.v[0], this.krp.z); this.kr.rotation.set(0, this.kry + 0.08 * Math.sin(this.t * 4), 0); this._maul(dt);
    if (u) { this.dreier.forEach((j, k) => { const p = this.fuss(j); if (!this.da(j) || p.y < -0.4 || Math.abs(p.z) > UFER) return this.schatten_.hide(k); this.schatten_.set(k, v3(p.x, SPIEGEL - (this.stamm(p.x, p.z) ? 0.29 : 0.02), p.z), 0, 0.36 / (1 + this.luft(j) * 0.4)); }); }
    lamp(0, v3(3, 2.4, 9), 7, 0.9); if (!this.running) return; for (const j of this.wache) if (this.imWasser(j) && Math.random() < 0.12) fx.puff(this.ort(j).setY(SPIEGEL), 2, 0.08, 0.9); if (!u && this.tk.v[0] < 0.4 && Math.random() < 0.06) fx.puff(this.krp.clone().setY(SPIEGEL), 1, 0.07, 0.8); if ((this.hz_ = (this.hz_ ?? 3) - dt) < 0) { this.hz_ = rand(2, 5); play('kraehe', { at: v3(2, 0.6, 9), vol: 0.35, rate: 1.7 }); }
  }
  /** Das Maul schießt hoch: 0,55 s Blasen, dann der Biss */
  _maul(dt) {
    const B = this.bs, m = this.rm; void dt; if (!B) { m.visible = false; return; } const q = this.t - B.t; if (q < 0.55) { m.visible = false; for (let k = 0; k < 2; k++) fx.puff(v3(B.p.x + rand(-0.7, 0.7), SPIEGEL + 0.05, B.p.z + rand(-0.7, 0.7)), 1, 0.12, 0.95); return; }
    if (!B.z) { B.z = true; play('platsch', { at: B.p, vol: 1, rate: 0.7 }); play('knochen', { at: B.p, vol: 1, rate: 0.6 }); fx.puff(B.p.clone().setY(0.2), 22, 0.3, 0.95); fx.ring(B.p.clone().setY(0.02), 1.2, 0.6, true); for (const l of this.S) if (Math.abs(l.x - B.p.x) < LANG + 0.5 && Math.abs(l.z - B.p.z) < 0.95) l.weg = this.t + 1.5; if (this.running) for (const j of this.wache) if (net.runs(j)) { const p = this.fuss(j); if (Math.hypot(p.x - B.p.x, p.z - B.p.z) < WEITE && p.y < OBEN + 0.38 && Math.abs(p.z) < UFER) this.tod(j, 'fetzen'); } }
    const h = Math.sin(clamp((q - 0.5) / 0.85) * Math.PI); m.visible = q < 1.35 && this.mich !== this.solo; m.position.set(B.p.x, -2 + 2.2 * h, B.p.z); m.rotation.y = this.kry; if (q > 1.4) this.bs = null;
  }
  _beiss(p) { this.cd.biss = this.t + 2.5; this.send('biss', { p: zahl(p.setY(0)) }); }
  ich(i, dt) {
    if (i === this.solo) {
      const L = rig.L, R = rig.R, a = L.palm.distanceTo(R.palm); this.tk.v[0] += ((L.held ? 1 : 0) - this.tk.v[0]) * (1 - Math.exp(-5 * dt)); rig.walk.factor = L.held ? 0.62 : 1; if (a > 0.62) this.weit = this.t; if (a < 0.3 && this.t - (this.weit ?? -9) < 0.7 || !rig.xr && R.down) { this.weit = -9; if ((this.cd.biss ?? 0) < this.t) { this._beiss(this.ort(i)); for (const h of rig.hands) h.buzz(1, 260); } else this.meld('Du holst noch Luft', 2); } return;
    }
    if (!this.da(i)) return; this._hoch(i); const w = this.imWasser(i); rig.walk.factor = w ? 0.45 : 1; const f = this.T.ich(i, () => this.ort(i).add(v3(0, OBEN, 0))); if (w && f) { rig.R.last = null; rig.R.pose = null; this.T.leg(f, i, this.ort(i).setY(-0.2).setZ(clamp(rig.feet.z, -UFER + 0.1, UFER - 0.1))); this.meld('Das Huhn ist weggeschwommen', 3); } else if (f && rig.feet.z < -UFER - 0.4) this.meld('Lass das Huhn los', 3);
  }
  // --- Bots ---
  bot(i, dt, b) { if (i === this.solo) this._botKroko(i, dt, b); else this._botLauf(i, dt, b); }
  /** Nächster Schritt eines Läufers: {z, sprung, nimm, leg} */
  plan(i, o, y) {
    const c = this.c[i] ??= {}, f = this.T.von(i), hin = !!f, d = hin ? -1 : 1; if (y < -0.35) { const s = this.S.filter(s => s.y > -0.25 && !(s.weg > this.t)).sort((a, b) => Math.hypot(a.x - o.x, a.z - o.z) - Math.hypot(b.x - o.x, b.z - o.z))[0]; const z = s ? v3(clamp(o.x, s.x - 1, s.x + 1), 0, s.z) : v3(o.x, 0, 6); return { z, sprung: z.distanceTo(v3(o.x, 0, o.z)) < 0.6, blick: z }; }
    if (hin && o.z < -UFER - 0.5) return { z: v3(o.x, 0, -8), leg: true }; if (!hin && o.z > UFER) { const n = this.T.naechstes(o); if (!n) return { z: v3((this.dreier.indexOf(i) - 1) * 2, 0, 8) }; return { z: n.p.clone().setY(0), nimm: Math.hypot(n.p.x - o.x, n.p.z - o.z) < 0.8 ? n.k : null }; }
    const jetzt = this.stamm(o.x, o.z), r = jetzt ? jetzt.r - d : o.z > 0 ? (d < 0 ? 0 : -1) : d > 0 ? 4 : 5, ufer = r < 0 ? 7.4 : r > 4 ? -7.4 : null; let z; if (ufer !== null) z = v3(o.x, 0, ufer); else { const L = this.S.filter(s => s.r === r && s.y > -0.3 && !(s.weg > this.t)).map(s => ({ s, x: clamp(o.x, s.x - LANG + 0.3, s.x + LANG - 0.3) })).sort((a, b) => Math.abs(a.x - o.x) - Math.abs(b.x - o.x)); if (!L.length || Math.abs(L[0].x - o.x) > 3) return { z: v3(L[0]?.x ?? o.x, 0, o.z) }; z = v3(L[0].x, 0, L[0].s.z); }
    if (c.r !== r) { c.r = r; c.w = this.t + rand(0.4, 1.5) * (1.3 - this.skill); } const quer = Math.abs(z.x - o.x); if (this.t < c.w || quer > 1.5) return { z: jetzt || Math.abs(o.z) > UFER ? v3(quer > 0.4 ? z.x : o.x, 0, jetzt ? jetzt.z : Math.sign(o.z) * 7) : z }; const kante = jetzt ? (o.z - jetzt.z) * d > 0.12 : Math.abs(o.z) < UFER + 0.35; return { z, sprung: kante, blick: z };
  }
  _botLauf(i, dt, b) {
    if (!this.da(i)) return; const o = b.pos, c = this.c[i] ??= {}, w = o.y < -0.35, fl = this.luft(i) > 0.05; let p; if (fl && c.p) p = c.p; else p = c.p = this.plan(i, o, o.y); this._bgeh(i, dt, b, p.z, w ? 1.5 : 3.2); if (p.sprung && !fl) this.spring(i); const B = this.bs; if (B && !B.z && !fl && !c.aus && Math.hypot(B.p.x - o.x, B.p.z - o.z) < 1.6) { c.aus = true; if (Math.random() < 0.25 + this.skill * 0.55) this.spaeter(rand(0.15, 0.4), () => { if (this.da(i)) this.spring(i); }); } if (!B) c.aus = false;
    if (p.nimm != null && (c.n ?? 0) < this.t) { c.n = this.t + 0.7; this.T.nimm(p.nimm, i); } const f = this.T.von(i); if (f && (p.leg || w) && (c.n ?? 0) < this.t) { c.n = this.t + 0.6; this.T.leg(f, i, w ? o.clone().setY(-0.2) : o.clone().setY(OBEN)); } if (fl || w) { this.arm(b, 'L', 0.4, w ? 1.2 : 1.7, -0.3, null, 'offen'); this.arm(b, 'R', 0.35, w ? 1.2 : 1.55, -0.35); } else { b.L = null; if (f) this.arm(b, 'R', 0.18, 1.2, -0.38); else b.R = null; }
  }
  _botKroko(i, dt, b) {
    const B = this.B, o = b.pos; if ((B.t -= dt) < 0) { B.t = 0.5; const L = this.wache.filter(j => Math.abs(this.ort(j).z) < UFER).map(j => { const p = this.ort(j); return { j, w: p.distanceTo(o.clone().setY(0)) - (this.imWasser(j) ? 4 : 0) - (B.z === j ? 1 : 0) }; }).sort((a, c) => a.w - c.w); B.z = L[0]?.j ?? null; }
    let z = v3(Math.sin(this.t * 0.5) * 4, 0, 1.5 * Math.sin(this.t * 0.8)); if (B.z !== null && this.da(B.z)) { const p = this.ort(B.z), v = this.eil(B.z); z = p.clone().addScaledVector(v3(v.x, 0, v.z), 0.5 * this.skill); const l = Math.hypot(z.x - o.x, z.z - o.z); B.nah = l < 0.75 ? (B.nah ?? 0) + dt : 0; if (B.nah > 0.42 - this.skill * 0.32 && (this.cd.biss ?? 0) < this.t && Math.abs(p.z) < UFER) { this._beiss(v3(o.x, 0, o.z)); this.cd.biss += rand(0.3, 1.5) * (1.3 - this.skill); B.nah = 0; } } this.tk.v[0] += ((Math.sin(this.t * 0.45) > 0.1 ? 1 : 0) - this.tk.v[0]) * (1 - Math.exp(-3 * dt)); this._bgeh(i, dt, b, z.setY(GRUND), (this.cd.biss ?? 0) > this.t ? 1.5 : 3.5 - this.tk.v[0] * 0.9);
  }
  weg() { super.weg(); }
}
