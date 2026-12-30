// Fingerfertigkeit: Endkontrolle, Heißer Draht, Tellertanz, Raucherpause, Spiegelgeist
import { Spiel, THREE, W, v3, clamp, rand, rig, net, leute, nameOf, fx, play, make, many, mood, lamp, Label, belt } from './spiel.js';
import { plane, wall, sky, box, block, cyl, tube, room, fest } from '../kern/kulisse.js';
import { Batch, fern } from '../kern/modelle.js';
import { damp } from '../kern/welt.js';
import { figur } from '../kern/treffer.js';
import { cigModel, flick } from '../kern/guertel.js';
import { Figur } from '../figuren/figur.js';

const Z = v3(0, 0, -1), QE = (x, y = 0, z = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ')), TIEF = v3(0, -50, 0), TEILE = ['Köpfe', 'Arme', 'Beine'], rd = v => [v.x, v.y, v.z].map(q => +q.toFixed(2));
const KX = [-0.8, 0, 0.8], KZ = -1.72, BZ = -0.86, GLIEDER = ['mgr3_kopf0', 'mgr3_arm', 'mgr3_bein', 'bombe'], HOCH = [1.1, 1.01, 1.03, 1.06];

/** Leichenfabrik: Teile vom Band in die Körbe werfen, Bomben zum Nachbarn, Reste holt der Fleischwolf */
export class Endkontrolle extends Spiel {
  static titel = 'Endkontrolle'; static art = 'Sortieren'; static zeit = 75; static musik = 'fabrik'; static guertel = false; static paket = 'mgr3';
  static text = {
    ziel: 'Aus der Rutsche fallen Leichenteile auf dein Band. Wirf jedes Teil in den richtigen Korb dahinter, bevor es im Fleischwolf landet.', links: 'Greifen und werfen. Über jedem Korb hängt ein Muster: links Köpfe, in der Mitte Arme, rechts Beine.', rechts: 'Greift und wirft genauso, auch gleichzeitig.',
    punkte: 'Richtig 1, falscher Korb kostet 1. Die Schrift an der Wand sagt, was gerade doppelt zählt. In den letzten 18 Sekunden läuft das Band schneller und alles zählt noch einmal doppelt.',
    tipp: 'Eine Bombe zündet, sobald du sie packst. Wirf sie sofort zu einem Nachbarn, das kostet ihn 4. Rollt sie in deinen Wolf, verlierst du 2. Auch falsche Teile dürfen in fremde Körbe.' };
  static tasten = [['B', 'greif', 'Teil oder Bombe packen'], ['B', 'hand', 'Werfen: schwingen, loslassen']];

  build() {
    const g = this.root, G = 3.2, n = this.players.length, Bw = n * G + 3.4, b = new Batch(60), t = new THREE.Group(); mood({ sun: [0.25, 0.85, 0.45], shade: 0.46, light: 0.9, fog: [0.08, 7, 26, 1] }); this.reihe(G);
    const r0 = room(Bw, 5, 12, { floor: 'fliesen', wall: 'fliesen', ceil: 'beton', floorTex: { n: 6, a: 0.62, b: 0.42 }, wallTex: { a: 0.6, b: 0.5, n: 6 }, ceilTex: { tone: 0.24 } }); r0.position.z = -2.2; g.add(r0);
    for (const i of this.players) {
      const x = this.st[i].position.x; b.put('mgr3_band', x, 0, BZ); b.put('mgr3_wolf', x + 1.5, 0, BZ); b.put('mgr3_rutsche', x - 1.32, 0, BZ); b.put('lache' + (i % 3), x + 1.5, 0.004, -0.15, i, 0.55); b.put('schleif', x + 0.4, 0.005, -2.9, 0.3 + i, 0.6);
      const st = box(2.7, 0.05, 0.05, 0.18); st.position.set(x, 2.2, KZ - 0.42); t.add(st); for (const e of [-1.33, 1.33]) { const q = cyl(0.02, 2.8, 0.15, { seg: 6 }); q.position.set(x + e, 3.6, KZ - 0.42); t.add(q); }
      for (let k = 0; k < 3; k++) {
        b.put('korb~', x + KX[k], 0.52, KZ, k, 1.2); const s = box(0.66, 0.52, 0.6, 0.24); s.position.set(x + KX[k], 0.26, KZ); t.add(s); const q = cyl(0.012, 0.42, 0.15, { seg: 6 }); q.position.set(x + KX[k], 1.99, KZ - 0.42); t.add(q);
        b.put(GLIEDER[k], x + KX[k], [1.72, 1.8, 1.6][k], KZ - 0.42, k === 1 ? [0, 0.25, 0.2] : [0, 0.15, 0], k ? 0.7 : 1.1);
      }
    }
    const steg = box(Bw - 0.4, 0.08, 1.1, 0.2); steg.position.set(0, 0.92, -4.85); t.add(steg); for (let k = 0; k <= n * 2; k++) { const x = (k / (n * 2) - 0.5) * (Bw - 0.6), s = cyl(0.022, 0.95, 0.18, { seg: 7 }); s.position.set(x, 1.4, -4.34); t.add(s); const f = box(0.09, 0.9, 0.09, 0.16); f.position.set(x, 0.45, -4.4); t.add(f); }
    for (const y of [1.42, 1.86]) { const s = box(Bw - 0.5, 0.045, 0.045, 0.2); s.position.set(0, y, -4.34); t.add(s); } const schiene = box(Bw, 0.12, 0.12, 0.14); schiene.position.set(0, 4.72, -7.1); t.add(schiene); g.add(t); fest(t);
    this.pr = [-1, 1].map(s => { const x = s * (Bw / 2 - 2.1); b.put('mgr3_presse', x, 0, -6.6); const m = make('mgr3_stempel'); m.position.set(x, 2.2, -6.55); g.add(m); return { m, x, s, unten: false }; });
    for (const s of [-1, 1]) { b.put('leichenhaufen~', s * 2.4, 0, -6.7, s, 0.62); b.put('fass', s * (Bw / 2 - 0.6), 0, -3.4, s); b.put('fass', s * (Bw / 2 - 0.6), 0, -2.5, 2 * s); }
    g.add(b.build()); this.bahn = ['leichensack', 'halbschwein', 'hakenleib'].map(id => many(fern(id), 5)); for (const m of this.bahn) g.add(m.group); this.bw = Bw; this.chefs = make('mgr3_aufseher'); this.chefs.position.set(0, 0.96, -4.85); g.add(this.chefs); this.schau = 0;
    this.m = GLIEDER.map((id, k) => many(k > 2 ? id : fern(id), n * (k > 2 ? 2 : 3))); this.voll_ = [0, 1, 2].map(k => many(fern(GLIEDER[k]), n * 3)); for (const m of [...this.m, ...this.voll_]) g.add(m.group);
    this.schild = new Label(' ', { size: 0.25 }); this.schild.position.set((this.st[net.mySlot()]?.position.x ?? 0) * 0.85, 3.42, -5.3); g.add(this.schild); this.hudAt = [0, 4.12, -5.35, 0, 1.1]; this.schatten = { r: 9, at: [0, 0, -1.8] };
    const r = this.rng, E = this.constructor.zeit; this.akk = E - 18; this.plan = []; let s = 0.2, id = 0, zu = 9;
    while (s < E - 3) { const eil = s > this.akk, bomb = s > zu; if (bomb) zu = s + r.range(8, 12); this.plan.push({ id: id++, t: s, a: bomb ? 3 : r.int(0, 2), z: r.range(-0.1, 0.1), w: r.range(0, 6), v: (0.42 + s * 0.003) * (eil ? 1.45 : 1) }); s += Math.max(0.72, 1.5 - s * 0.012) * r.range(0.85, 1.15) * (eil ? 0.8 : 1); }
    this.dp = Array.from({ length: 9 }, () => r.int(0, 2));
    this.on('weg', d => { this.weg_[d.i].add(d.id); if (d.b && !net.runs(d.i)) play('w_spann', { at: this.w(d.i, 0, 1.1, -0.8), vol: 0.5 }); }); this.on('wirf', d => { if (!net.runs(d.i)) this._flieg(d.i, d.a, v3(...d.p), v3(...d.v), null, d.r); });
    this.on('rein', d => this._rein(d)); this.on('klatsch', d => this._klatsch(d)); this.on('bumm', d => this._bumm(d));
  }
  neu() { this.weg_ = this.points.map(() => new Set()); this.mein = new Map(); this.cd = {}; this.kk = this.points.map(() => [0, 0, 0]); for (const m of this.voll_) m.nur(0); this.liegt = [[], [], []]; }
  _dopp() { return this.dp[Math.floor(this.t / 12)] ?? 0; }
  _korb(j, k) { return this.w(j, KX[k], 0.86, KZ); }
  /** Weg eines Teils: aus der Rutsche, über das Band, in den Wolf. null: noch nicht da oder schon vorbei */
  _ort(i, z, t = this.t) { const a = t - z.t; if (a < 0) return null; const x = -1.2 + Math.max(0, a - 0.22) * z.v, y = HOCH[z.a]; if (x > 1.55) return null; return this.w(i, x, a < 0.22 ? y + 0.32 * (1 - (a / 0.22) ** 2) : x > 1.27 ? y - (x - 1.27) * 1.1 : y, BZ + z.z); }
  _lage(z) { return z.a === 2 ? QE(1.57, z.w, 0) : z.a === 0 ? QE(-0.5, z.w, 0.5) : QE(0, z.w, 0); }
  immer() {
    const t = W.t; this.bahn.forEach((m, a) => { for (let k = 0; k < 5; k++) { const u = ((k * 3 + a) / 15 + t * 0.012) % 1; m.set(k, v3((u - 0.5) * (this.bw - 1), 4.66, -7.1), 0.5 * Math.sin(t * 0.6 + k * 2 + a), 0.95); } });
    for (const p of this.pr) {
      const a = ((t + (p.s > 0 ? 1.9 : 0)) % 3.8) / 3.8, h = a < 0.07 ? 1 - (a / 0.07) ** 3 : a < 0.2 ? 0 : a < 0.8 ? (a - 0.2) / 0.6 : 1; p.m.position.y = 0.82 + 1.25 * h;
      if (a > 0.07 && a < 0.2 && !p.unten) { p.unten = true; const q = v3(p.x, 0.9, -6.1); play('kawumm', { at: q, vol: 0.3, rate: 0.7 }); fx.schwall(q, v3(0, 0.2, 1), 8, 0.06, 0.02, 2.4, 0.9); } else if (a > 0.3) p.unten = false;
    }
    this.schau = damp(this.schau, clamp(((this.fehl ?? 0) - this.chefs.position.x) * 0.16, -1.1, 1.1), 3, W.dt); this.chefs.rotation.set(0.06 + 0.02 * Math.sin(t * 0.9), this.schau, 0); lamp(0, v3(0, 4.2, -5), 8, 0.5);
    if (!this.running || !this.weg_) { this.m.forEach(m => m.nur(0)); return; } const u = [0, 0, 0, 0], d = this._dopp(), eil = this.t > this.akk;
    if (d !== this.ld || eil !== this.le) { if (eil && !this.le) { play('hupe', { vol: 0.6, rate: 0.7 }); this.ruf('Akkord!', 1.2); } this.ld = d; this.le = eil; this.schild.set(eil ? `Akkord: ${TEILE[d]} 4, alles andere 2` : `Jetzt doppelt: ${TEILE[d]}`); play('glocke', { vol: 0.5, rate: 1.3 }); }
    for (const i of this.players) for (const z of this.plan) {
      if (z.t > this.t) break; if (this.weg_[i].has(z.id)) continue; const p = this._ort(i, z), ich = i === this.mich; let m = ich ? this.mein.get(z.id) : null;
      if (!p) { if (m?.d.held) continue; if (m) { this.ungreif(m.d); m.o.removeFromParent(); this.mein.delete(z.id); } this.weg_[i].add(z.id); this._mahl(i, z); continue; }
      if (ich) { m ??= this._neuTeil(i, z); if (!m.d.held) m.o.position.copy(p); } else if (u[z.a] < this.m[z.a].count) this.m[z.a].set(u[z.a]++, p, this._lage(z), z.a === 3 ? 0.72 : 1);
    }
    this.m.forEach((m, k) => m.nur(u[k]));
  }
  /** Der Wolf frisst, was liegen blieb */
  _mahl(i, z) { const p = this.w(i, 1.5, 0.95, BZ); if (z.a === 3) { if (net.runs(i)) this.send('bumm', { i, w: i, p: rd(p) }); return; } fx.blood(p, 10, 0.05, 0.02); fx.schwall(this.w(i, 1.5, 0.45, BZ + 0.5), v3(0, -0.2, 1), 7, 0.045, 0.02, 1.8); play('s_fleisch', { at: p, vol: 0.55, rate: 0.7 }); play('knochen', { at: p, vol: 0.4, rate: 0.6 }); }
  _neuTeil(i, z) {
    const o = make(GLIEDER[z.a]); if (z.a === 3) o.scale.setScalar(0.72); o.quaternion.copy(this._lage(z)); this.root.add(o); const m = { o };
    m.d = this.greif(o, {
      r: 0.21, onGrab: () => { this.weg_[i].add(z.id); this.send('weg', { i, id: z.id, b: z.a === 3 ? 1 : 0 }); if (z.a === 3) { m.ab = this.t + 2.6; play('w_spann', { at: o.position, vol: 0.7 }); } else play('platsch', { at: o.position, vol: 0.3, rate: 1.6 }); },
      onHold: (h, dt) => {
        if (z.a !== 3) return; const q = o.localToWorld(v3(0, 0.3, 0)); fx.sparks(q, 1, 0.012, 1, 0.9); m.tk = (m.tk ?? 0) - dt; if (m.tk < 0) { m.tk = Math.max(0.07, (m.ab - this.t) * 0.16); play('tick', { at: q, vol: 0.7, rate: 1.5 }); h.buzz(0.5, 25); }
        if (this.t > m.ab) { this.ungreif(m.d); this.mein.delete(z.id); o.removeFromParent(); this.send('bumm', { i, w: i, h: 1, p: rd(h.palm) }); }
      },
      onDrop: (h, v) => {
        this.ungreif(m.d); this.mein.delete(z.id); const q = o.getWorldPosition(v3()), bo = z.a === 3; if (!rig.xr) v = h.dir.clone().multiplyScalar(bo ? 6 : 4.4).add(v3(0, bo ? 2 : 1.2, 0)); v.multiplyScalar(1.2); let w = v;
        if (!bo) { const K = []; for (const j of this.players) for (let k = 0; k < 3; k++) K.push(this._korb(j, k)); w = this.lenk(q, v, K, 0.3, 9.8, 0.7); } if (w === v) w = this.lenk(q, v, this.gegner(i).map(j => leute.head(j).add(v3(0, -0.35, 0))), 0.12, 9.8, 0.7); this._wirf(i, z.a, q, w, o, bo ? m.ab - this.t : 0);
      } }); this.mein.set(z.id, m); return m;
  }
  _wirf(i, a, p, v, mesh, r = 0) { this.send('wirf', { i, a, p: rd(p), v: rd(v), r: +r.toFixed(2) }); this._flieg(i, a, p, v, mesh, r); }
  _flieg(i, a, p, v, mesh, r) {
    play('wurf', { at: p, vol: 0.5, rate: a === 3 ? 0.8 : 1 }); const mein = net.runs(i); let tropf = 0; if (!mesh) { mesh = make(GLIEDER[a]); if (a === 3) mesh.scale.setScalar(0.72); }
    this.flug(p, { mesh, vel: v, g: 9.8, spin: a === 3 ? 5 : 7, life: a === 3 ? Math.max(0.1, r) : 2.4, trail: (q, dt) => { if ((tropf -= dt) < 0) { tropf = 0.045; if (a === 3) fx.sparks(q, 1, 0.012, 1, 0.8); else fx.tropfen(q, 0.02); } },
      end: (q, hit) => { if (a === 3 && !hit && mein) this.send('bumm', { i, p: rd(q) }); },
      hit: (q, alt) => {
        for (const j of this.players) if (j !== i && figur(j, alt, q, 0.08)) { if (mein) this.send(a === 3 ? 'bumm' : 'klatsch', { i, j, p: rd(q) }); return true; }
        if (a < 3) for (const j of this.players) for (let k = 0; k < 3; k++) { const c = this._korb(j, k); if (q.y < 0.98 && alt.y >= 0.6 && Math.hypot(q.x - c.x, q.z - c.z) < 0.4) { if (mein) this.send('rein', { i, j, a, k }); return true; } }
        if (q.y > 0.06) return q.z < -8; if (a === 3) { if (mein) this.send('bumm', { i, p: rd(q) }); } else { fx.blood(q, 8, 0.045, 0.02); play('platsch', { at: q, vol: 0.4 }); } return true;
      } });
  }
  _rein({ i, j, a, k }) {
    const c = this._korb(j, k), ok = a === k, n = ok ? (this._dopp() === a ? 2 : 1) * (this.t > this.akk ? 2 : 1) : -1; fx.blood(c, ok ? 7 : 14, 0.04, 0.52); play('platsch', { at: c, vol: 0.5, rate: 1.1 }); play(ok ? 'richtig' : 'falsch', { at: c, vol: ok ? 0.35 : 0.5 });
    if (net.runs(j)) this.add(j, n, c.clone().add(v3(0, 0.45, 0)), i !== j && !ok ? 'Untergeschoben −1' : null); if (!ok) this.fehl = this.st[j].position.x; const L = this.liegt[a], m = this.voll_[a];
    L.push([c.add(v3(rand(-0.11, 0.11), -0.04 + Math.min(0.08, this.kk[j][k]++ * 0.02), rand(-0.11, 0.11))), QE(rand(-0.6, 0.6) + (a === 2 ? 0.5 : 0), rand(0, 6), a === 1 ? 1.2 : rand(-0.5, 0.5))]); if (L.length > m.count) L.shift(); m.nur(L.length); L.forEach(([p, q], e) => m.set(e, p, q, a === 2 ? 0.7 : 0.85));
  }
  _klatsch(d) { const p = v3(...d.p); fx.blood(p, 26, 0.055, 0.02); play('treffer', { at: p, vol: 0.8 }); play('blut', { at: p, vol: 0.8 }); leute.f[d.j]?.zuck(0.9); if (net.runs(d.j)) { this.add(d.j, -1, p.clone().add(v3(0, 0.35, 0)), 'Getroffen −1'); if (d.j === this.mich) for (const h of rig.hands) h.buzz(0.9, 150); } }
  _bumm(d) {
    const p = v3(...d.p); fx.boom(p, d.w !== undefined && !d.h ? 0.7 : 1); fx.fetzen(p, 7, 0.02); play('kawumm', { at: p, vol: 0.9 });
    for (const j of this.players) {
      for (const z of this.plan) { if (z.t > this.t) break; if (this.weg_[j].has(z.id)) continue; const q = this._ort(j, z); if (!q || q.distanceTo(p) > 0.95) continue; const m = j === this.mich ? this.mein.get(z.id) : null; if (m) { this.ungreif(m.d); m.o.removeFromParent(); this.mein.delete(z.id); } this.weg_[j].add(z.id); fx.blood(q, 8, 0.05, 0.02); }
      if (!net.runs(j)) continue; const h = leute.head(j), wolf = d.w === j && !d.h; if (wolf || d.w === j || Math.hypot(h.x - p.x, (h.y - 0.5 - p.y) * 0.7, h.z - p.z) < 1.35) { this.add(j, wolf ? -2 : -4, h.clone().add(v3(0, 0.1, -0.9))); if (!wolf) this.wunde(j, 1, d.i, h.clone().lerp(p, 0.25)); }
    }
  }
  bot(i, dt, b) {
    const s = this.cd[i] ??= { t: 0.5 }; s.t -= dt; b.H = { pitch: -0.35 };
    if (s.g) {
      const bo = s.g.a === 3, p = leute.handAt(i, 'R'), aus = s.t < 0.15; b.R = { p: this.w(i, 0.12, aus ? 1.5 : 1.2, aus ? -0.72 : -0.25), d: Z, pose: 'griff' }; if (bo) { b.H.yaw = Math.sign(this.st[i].position.x - this.st[s.k].position.x) * 0.8; fx.sparks(p, 1, 0.012, 1, 0.8); } if (s.t > 0) return;
      const z = bo ? leute.head(s.k).add(v3(0, -0.4, 0)) : this._korb(i, s.k); this._wirf(i, s.g.a, p, Spiel.bogen(p, z, bo ? 6.5 : 5, 9.8, bo ? 0.75 - this.skill * 0.5 : 0.17), null, bo ? 1.6 : 0); this.hand(i, 'R', null); s.g = null; s.t = rand(0.15, 0.45) + (1 - this.skill) * 0.95; return;
    }
    if (s.t > 0) return; const N = this.gegner(i), o = this.plan.filter(z => z.t < this.t && !this.weg_[i].has(z.id)).map(z => [z, this._ort(i, z)]).filter(([, p]) => p && Math.abs(this.l(i, p).x) < 1.05), best = (N.length && o.find(([z, p]) => z.a === 3 && this.l(i, p).x > -0.6)) || (o.find(([z]) => z.a === this._dopp()) ?? o.find(([z]) => z.a < 3)); if (!best) return;
    b.R = { p: best[1].clone().add(v3(0, 0.06, 0.06)), d: v3(0, -0.5, -1).normalize(), pose: 'offen' }; if ((s.w = (s.w ?? 0) + dt) < 0.32) return; s.w = 0; const z = best[0], bo = z.a === 3; this.weg_[i].add(z.id); this.send('weg', { i, id: z.id, b: bo ? 1 : 0 }); this.hand(i, 'R', GLIEDER[z.a], 'griff', bo ? { s: 0.72 } : {}); s.g = z; s.t = rand(0.3, 0.5) + (1 - this.skill) * 0.4;
    if (bo) { const nah = N.filter(j => Math.abs(this.st[j].position.x - this.st[i].position.x) < 7).sort((x, y) => this.points[y] - this.points[x]); s.k = nah[Math.random() < 0.6 ? 0 : (Math.random() * nah.length) | 0] ?? N[0]; } else s.k = Math.random() < 0.62 + this.skill * 0.35 ? z.a : (Math.random() * 3) | 0;
  }
}

/** Nervenlabor: Jeder Schlag geht in den Kopf in der Klemme, Schaltpunkte lassen fremde Drähte schwingen */
export class HeisserDraht extends Spiel {
  static titel = 'Heißer Draht'; static art = 'Ruhige Hand'; static runden = 3; static zeit = 45; static musik = 'spuk'; static guertel = false; static einheit = 'Prozent'; static paket = 'mgr3';
  static text = {
    ziel: 'Führ den Ring am Draht entlang vom linken zum rechten Pfosten, ohne den Draht zu berühren. Hinter dem Draht hängt ein Kopf am Strom, der jede Berührung abbekommt.', links: 'Frei. Stütz damit die andere Hand.', rechts: 'Hält den Ring. Fädle ihn am hellen Punkt ein und fahr los.',
    punkte: 'Der weiteste Punkt zählt in Prozent. Wer ankommt, bekommt für jede übrige Sekunde einen dazu. Beim vierten Schlag platzt dein Kopf in der Klemme, das kostet 10.', tipp: 'Bei einem Viertel, der Hälfte und drei Vierteln sitzt je ein Schalter. Wer ihn als Erster erreicht, bringt die Drähte aller anderen fünf Sekunden lang zum Schwingen.' };
  build() {
    const g = this.root, n = this.players.length, b = new Batch(50), Bw = Math.max(9, n * 2.3 + 3.4), t = new THREE.Group(); mood({ sun: [0.2, 0.85, 0.5], shade: 0.48, light: 0.92, fog: [0.06, 6, 20, 1] }); this.reihe(2.3);
    const r0 = room(Bw, 4.4, 11, { floor: 'fliesen', wall: 'ziegel', ceil: 'beton', floorTex: { n: 5, a: 0.5, b: 0.3 }, wallTex: { tone: 0.36 }, ceilTex: { tone: 0.2 } }); r0.position.z = -1.8; g.add(r0); this.ko = {};
    for (const i of this.players) {
      const x = this.st[i].position.x; b.put('tisch', x, 0, -0.62, 0, [1.12, 0.92, 0.9]); const s = box(0.5, 0.98, 0.42, 0.22); s.position.set(x, 0.49, -1.5); t.add(s); b.put('lache' + (i % 3), x + 0.05, 0.985, -1.5, i, 0.22); const k = make('mgr3_klemme'); k.position.set(x, 0.98, -1.5); k.scale.setScalar(1.2); g.add(k); this.ko[i] = k;
      for (const e of [-1, 1]) { b.put('kerzen', x + e * 0.56, 0.74, -0.9, e, 0.6); const q = tube([v3(x + e * 0.2, 1.1, -1.6), v3(x + e * 0.5, 0.5, -2), v3(x + e * 0.9, 0.05, -3), v3(x * 0.6 + e, 0.05, -4.6)], 0.018, 0.12, { seg: 26, sides: 5 }); t.add(q); }
    }
    this.sp_ = [-1, 1].map(e => { const x = e * 2.5; b.put('mgr3_spule', x, 0, -5.4, e); return v3(x, 2.16, -5.4); }); b.put('mgr3_stuhl', 0, 0, -5.6, 0, 1.12); for (const e of [-1, 1]) { b.put('mgr3_spule', e * (Bw / 2 - 0.8), 0, -3.4, e, 0.8); b.put('fass', e * (Bw / 2 - 0.7), 0, -1.6, e, 0.9); b.put('leichensack', e * (Bw / 2 - 1.5), 3.9, -6, e); }
    b.put('schaedelhaufen', -4, 0, -6.4, 0.3, 0.8); b.put('schaedelhaufen', 4, 0, -6.4, -0.6, 0.8); g.add(t, b.build()); fest(t); this.pk = many('auge_klein', n * 5); g.add(this.pk.group); this.hudAt = [0, 3.35, -5, 0, 1.1]; this.schatten = { r: 8, at: [0, 0, -1.6] };
    this.on('schlag', d => this._zap(d)); this.treffer('schalt', d => { for (const j of this.players) if (j !== d.i) this.sw[j] = this.t + 5; const p = this._p(d.i, (d.id + 1) / 4); play('hupe', { at: p, vol: 0.45, rate: 1.5 }); fx.ring(p, 0.3); fx.word(d.i === this.mich ? 'Geschaltet' : `${nameOf(d.i)} schaltet`, p.add(v3(0, 0.25, 0)), 0.09); if (d.i !== this.mich && this.mich >= 0) this.ruf('Dein Draht schwingt', 1.1, 0.15); });
  }
  werkzeug() { for (const i of this.players) this.hand(i, this.main(i), 'drahtring', 'griff'); }
  neu(r) {
    const q = this.rng, P = [v3(-0.62, 0.98, -0.52)], k = 5 + r; for (let i = 0; i < k; i++) P.push(v3(-0.5 + i / (k - 1), q.range(1.02, 1.5), q.range(-0.6, -0.4))); P.push(v3(0.62, 0.98, -0.52)); this.C = new THREE.CatmullRomCurve3([v3(-0.62, 0.76, -0.52), ...P, v3(0.62, 0.76, -0.52)], false, 'catmullrom', 0.42); this.S = this.C.getSpacedPoints(240).slice(18, -18);
    for (const m of this.D ?? []) { m.geometry.dispose(); m.removeFromParent(); } this.D = this.players.map(i => { const m = tube(this.C.getSpacedPoints(60), 0.0075, 0.93, { gloss: 0.7, seg: 200, sides: 8 }); m.position.copy(this.st[i].position); this.root.add(m); return m; });
    this.f = this.points.map(() => 0); this.an = this.points.map(() => false); this.sw = this.points.map(() => 0); this.tot_ = this.points.map(() => 0); this.zuck_ = this.points.map(() => -9); this.cd = {}; this.sperr = 0; for (const i of this.players) this.ko[i].visible = true;
  }
  /** Ausschlag des schwingenden Drahts */
  _schw(i) { const r = clamp((this.sw?.[i] ?? 0) - this.t, 0, 5); return r <= 0 ? 0 : 0.045 * Math.min(1, r, (5 - r) * 2) * Math.sin(this.t * 4.4 + i); }
  _p(i, f) { const p = this.S[Math.round(clamp(f) * (this.S.length - 1))].clone().add(this.st[i].position); p.y += this._schw(i); return p; }
  _start(f) { return Math.floor(f * 12) / 12; }
  _wert(i, f) {
    if (f <= this.f[i]) return; for (let k = 0; k < 3; k++) { const e = (k + 1) / 4; if (this.f[i] < e && f >= e && !this.tot?.has('schalt' + k)) this.send('schalt', { id: k, i }); }
    this.f[i] = f; const z = f >= 0.995, ab = this.tot_[i] > 3 ? 10 : 0; this.set(i, Math.max(0, (z ? 100 + Math.ceil(this.zeit - this.t) : Math.floor(f * 100)) - ab)); if (z) { this.an[i] = false; play('fanfare', { at: this._p(i, 1) }); if (i === this.mich) this.ruf('Geschafft!', 1.2); }
  }
  fertig() { return this.players.every(i => net.runs(i) ? this.f[i] >= 0.995 : this.points[i] >= 90); }
  /** Stromschlag: Der Kopf in der Klemme zuckt und raucht, beim vierten platzt er */
  _zap({ i, f }) {
    const p = this._p(i, f), k = this.w(i, 0, 1.28, -1.5); fx.sparks(p, 16, 0.022, 1, 3); fx.flash(p, 0.14); play('s_strom', { at: p, vol: 0.8 }); leute.f[i]?.zuck(0.6); const n = ++this.tot_[i]; this.zuck_[i] = this.t; if (n > 4) return;
    for (let q = 0; q < 3; q++) fx.strich(this.w(i, rand(-0.5, 0.5), 0.8, -0.9), k, 0.02, 0.18); fx.puff(k.clone().add(v3(0, 0.12, 0)), 4 + n * 2, 0.1, 0.3); if (n < 4) { play('s_kreisch', { at: k, vol: 0.5, rate: 0.9 + n * 0.12 }); fx.blood(k, 5 * n, 0.03, 1); return; }
    this.ko[i].visible = false; fx.fetzen(k, 6, 0.02); fx.schwall(k, v3(0, 1, 0.6), 26, 0.06, 0.02, 3.6, 0.7); play('kawumm', { at: k, vol: 0.5, rate: 1.5 }); play('platsch', { at: k, vol: 0.9 }); if (net.runs(i)) this.add(i, -10, k.add(v3(0, 0.3, 0)), 'Kopf geplatzt −10');
  }
  immer(dt) {
    if ((this.bl = (this.bl ?? 1) - dt) < 0) { this.bl = rand(2.2, 4); const [a, c] = this.sp_, o = v3(0, 1.75, -5.55), q = Math.random() < 0.5 ? a : c, m = q.clone().lerp(o, 0.5).add(v3(0, rand(0, 0.4), 0)); fx.strich(q, m, 0.035, 0.22); fx.strich(m, o, 0.035, 0.22); play('s_strom', { at: q, vol: 0.18, rate: 0.7 }); }
    if (!this.S) { this.pk.nur(0); return; } let u = 0; this.players.forEach((i, k) => {
      const f = net.runs(i) ? this.f[i] : Math.min(1, this.points[i] / 100), z = f >= 0.995; this.D[k].position.y = this.st[i].position.y + this._schw(i); this.pk.set(u++, z ? TIEF : this._p(i, this._start(f)), 0, this.an[i] ? 0.45 : 0.72 + 0.1 * Math.sin(W.t * 5)); this.pk.set(u++, this._p(i, 1), 0, 0.6); for (let e = 0; e < 3; e++) this.pk.set(u++, this.tot?.has('schalt' + e) ? TIEF : this._p(i, (e + 1) / 4).add(v3(0, 0.075, 0)), 0, 0.5);
      const a = this.t - this.zuck_[i], o = this.ko[i]; o.rotation.set(0, 0.12 * Math.sin(W.t * 0.7 + i), a < 0.7 && this.running ? 0.16 * Math.sin(a * 60) * (1 - a / 0.7) : 0); });
  }
  ich(i) {
    const h = this.H; if (!h.item || this.f[i] >= 0.995) return; const q = h.item.localToWorld(v3(0, 0, -0.2)); if (!this.an[i]) { if (this.t < this.sperr) return; if (q.distanceTo(this._p(i, this._start(this.f[i]))) < 0.05) { this.an[i] = true; this.cur = this._start(this.f[i]); h.buzz(0.4, 60); play('klick', { at: q }); } return; }
    const N = this.S.length - 1, c = Math.round(this.cur * N); let bd = 9, bi = c; for (let k = Math.max(0, c - 10); k <= Math.min(N, c + 10); k++) { const d = q.distanceTo(this._p(i, k / N)); if (d < bd) { bd = d; bi = k; } } this.cur = bi / N;
    if (bd > (rig.xr ? 0.041 : 0.08)) { this.an[i] = false; this.sperr = this.t + 0.6; h.buzz(1, 350); this.send('schlag', { i, f: +this.cur.toFixed(3) }); return; } if (bd > 0.024) h.buzz((bd - 0.024) * 30, 12); this._wert(i, this.cur);
  }
  bot(i, dt, b) {
    const s = this.cd[i] ??= { f: 0, w: rand(0.4, 1), n: rand(0.12, 0.5) }; if (this.f[i] >= 0.995) { b.gest = 'jubel'; b.R = null; return; } const sw = this.sw[i] > this.t; b.gest = 'ruhe'; if (s.w > 0) s.w -= dt; else {
      s.f += dt * (0.038 + this.skill * 0.022) * (0.7 + 0.3 * Math.sin(this.t * 3 + i)); this.an[i] = true; if ((s.n -= dt * (sw ? 0.14 : 0.05) * (1.5 - this.skill)) < 0) { s.n = rand(0.1, 0.55); this.send('schlag', { i, f: +this.f[i].toFixed(3) }); s.f = this._start(this.f[i]); this.an[i] = false; s.w = rand(0.8, 1.6); } this._wert(i, Math.min(1, s.f)); }
    const p = this._p(i, s.f), d = v3(0, -0.1, -1).normalize(); b.R = { p: p.clone().addScaledVector(d, -0.14), d, pose: 'griff' }; b.speed = 9; b.H = { pitch: -0.25, yaw: -(p.x - this.st[i].position.x) * 0.5 };
  }
}

/** Manege: Köpfe auf drehenden Tellern, dazu eine Schale Augen zum Bewerfen der anderen */
export class Tellertanz extends Spiel {
  static titel = 'Tellertanz'; static art = 'Jonglieren'; static zeit = 75; static musik = 'kirmes'; static guertel = false; static paket = 'mgr3';
  static text = {
    ziel: 'Auf deinen Stangen drehen sich Teller mit abgeschlagenen Köpfen. Halt sie in Bewegung. Wird einer zu langsam, stürzt er ab und der Kopf platzt.', links: 'Fass eine Stange unter dem Teller an und rühr mit der Hand, dann dreht er schneller.', rechts: 'Rührt genauso. Rechts neben dir steht eine Schale mit Augen: Nimm eines und wirf es auf einen fremden Teller.',
    punkte: 'Jeder Teller bringt pro Sekunde einen Punkt, solange er sich dreht. Ein zerplatzter Kopf kostet 5, ein Auge an deinen eigenen Kopf 2.', tipp: 'Fang mit zwei Tellern an, alle zehn Sekunden kommt einer dazu. Ein Auge nimmt einem Teller fast die Hälfte seines Schwungs. Wirf auf Teller, die schon wackeln.' };
  static tasten = [['B', 'greif', 'Stange rühren oder Auge nehmen'], ['B', 'hand', 'Auge werfen: schwingen, loslassen']];
  build() {
    const g = this.root, n = this.players.length, b = new Batch(60); mood({ sun: [0.25, 0.85, 0.5], shade: 0.5, light: 0.95, fog: [0.1, 10, 30, 1] }); this.kreis(2.5, { min: 4 }); g.add(plane(26, 26, 'erde', { tile: 4, tex: { tone: 0.42 } }));
    const t = new THREE.Group(); for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2, s = box(1.36, 0.42, 0.34, k % 2 ? 0.8 : 0.14); s.position.set(Math.sin(a) * 5.1, 0.21, Math.cos(a) * 5.1); s.rotation.y = a; t.add(s); }
    for (let k = 0; k < 16; k++) { const a = (k + 0.5) / 16 * Math.PI * 2, w = wall(4.1, 6.4, 'zelt', Math.sin(a) * 10, Math.cos(a) * 10, a + Math.PI, { tile: 4.1 }); g.add(w); } const d = new THREE.Mesh(new THREE.ConeGeometry(10.6, 4.6, 16, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.035, 0.035, 0.035), side: THREE.BackSide })); d.position.y = 8.6; g.add(d);
    for (let k = 0; k < 4; k++) { const a = (k + 0.5) / 4 * Math.PI * 2, s = cyl(0.12, 9, 0.3, { seg: 10 }); s.position.set(Math.sin(a) * 5.9, 4.5, Math.cos(a) * 5.9); t.add(s); b.put('fackel', Math.sin(a) * 5.6, 0.9, Math.cos(a) * 5.6, a + Math.PI, 1); } b.put('kronleuchter', 0, 7.2, 0, 0, 1.8); b.put('lache1', 0, 0.004, 0, 1, 1.2); b.put('schaedelhaufen', 0, 0, 0, 0.4, 0.55);
    this.P = [[-0.86, -0.4], [-0.46, -0.72], [0, -0.82], [0.46, -0.72], [0.86, -0.4]]; for (const i of this.players) { const y = this.st[i].rotation.y; for (const [x, z] of this.P) { const p = this.w(i, x, 0, z); b.put('mgr3_stab', p.x, 0, p.z, y); } const p = this.w(i, 0.6, 0, 0.12); b.put('mgr3_schale', p.x, 0, p.z, y); }
    g.add(t, b.build()); fest(t); this.zu = many('publikum1', 24); this.zv = many('publikum2', 24); g.add(this.zu.group, this.zv.group); this.T = many('teller', n * 5); this.K = [0, 1, 2, 3].map(k => many(k < 2 ? 'mgr3_kopf' + k : fern('mgr3_kopf' + (k - 2)), k < 2 ? 4 : n * 3)); this.kt = (i, k) => (i + k) % 2 + (i === this.mich ? 0 : 2); g.add(this.T.group, ...this.K.map(m => m.group)); this.fl_ = many('mgr3_wurfauge', n); g.add(this.fl_.group);
    this.hudAt = [0, 3.7, -4.6, 0, 1.05]; this.schatten = { r: 6, at: [0, 0, 0] }; this.fall_ = [];
    this.on('klirr', d => { const [x, z] = this.P[d.k], p = this.w(d.i, x, 1.4, z); this.fall_.push({ i: d.i, k: d.k, t: this.t, p }); play('s_kreisch', { at: p, vol: 0.4, rate: 1.4 }); }); this.on('dr', d => { if (!net.runs(d.i)) this.sp[d.i] = d.s; });
    this.on('augw', d => { if (!net.runs(d.i)) this._augflug(d.i, v3(...d.p), v3(...d.v)); this.nach_[d.i] = this.t + 2; });
    this.on('augt', d => { const p = v3(...d.p); fx.blood(p, 12, 0.035, 0.02); fx.schwall(p, v3(0, 1, 0), 8, 0.03, 0.02, 1.8); play('platsch', { at: p, vol: 0.6, rate: 1.3 }); if (!net.runs(d.j)) return; if (d.k >= 0) { this.sp[d.j][d.k] = Math.max(0.06, this.sp[d.j][d.k] - 0.42); if (d.j === this.mich) this.ruf('Ein Auge auf deinem Teller', 0.9, 0.13); } else { this.acc[d.j] = Math.max(0, this.acc[d.j] - 2); this.wunde(d.j, 1, d.i, p); } });
  }
  neu() { this.sp = this.points.map(() => [0.6, 0.6, 0.6, 0.6, 0.6]); this.tot_ = this.points.map(() => [0, 0, 0, 0, 0]); this.acc = this.points.map(() => 0); this.dreh = this.points.map(() => [0, 0, 0, 0, 0]); this.cd = {}; this.sy = 0; this.nach_ = this.points.map(() => 0); this.fall_.length = 0; }
  _an(k) { return this.t > [0, 10, 20, 32, 46][[2, 1, 3, 0, 4].indexOf(k)] - (k === 1 ? 10 : 0); }
  immer(dt) {
    let q = 0; const u = [0, 0, 0, 0]; for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2, y = 0.05 * Math.max(0, Math.sin(W.t * 1.7 + k * 2.3)); this.zu.set(k, v3(Math.sin(a) * 7, 0.35 + y, Math.cos(a) * 7), a + Math.PI, 1); this.zv.set(k, v3(Math.sin(a + 0.13) * 8.5, 0.95 + y, Math.cos(a + 0.13) * 8.5), a + 0.13 + Math.PI, 1); }
    for (const i of this.players) for (let k = 0; k < 5; k++) {
      const [x, z] = this.P[k], s = this.sp?.[i][k] ?? 0.6, on = this.running ? this._an(k) && s > 0 : k === 1 || k === 2; if (this.dreh) this.dreh[i][k] += dt * (2 + 11 * s); const a = this.dreh?.[i][k] ?? 0, w = (1 - clamp(s)) ** 2 * 0.5, r = QE(Math.sin(a * 0.55) * w, 0, Math.cos(a * 0.55) * w).multiply(QE(0, a, 0)), p = on ? this.w(i, x, 1.415, z) : TIEF; this.T.set(q++, p, r, 1.1);
      const f = this.kt(i, k), m = this.K[f], e = u[f]; if (on && e < m.count) { m.set(e, p.clone().add(v3(0, 0.17, 0).applyQuaternion(r)), r, 0.9); u[f]++; }
    }
    this.fall_ = this.fall_.filter(f => { const a = this.t - f.t, p = f.p.clone(); p.y = 1.5 - 4.9 * a * a; if (p.y > 0.12) { const e = this.kt(f.i, f.k), m = this.K[e]; if (u[e] < m.count) m.set(u[e]++, p, QE(a * 6, a * 3, 0), 0.9); return true; } fx.fetzen(p, 4, 0.02); fx.schwall(p, v3(0, 1, 0), 22, 0.055, 0.02, 3, 0.9); fx.splitter(p, v3(0, 1, 0), 12, 0.05, 0.95, 0.02, 3); play('s_glas', { at: p, vol: 0.7 }); play('platsch', { at: p, vol: 0.8 }); return false; });
    this.K.forEach((m, e) => m.nur(u[e])); this.players.forEach((i, e) => this.fl_.set(e, i !== this.mich && this.t > (this.nach_?.[i] ?? 0) ? this.w(i, 0.6, 0.9, 0.12) : TIEF, QE(-0.9, i, 0), 1.2));
    if (this.mich >= 0 && this.running && !this.au && this.t > this.nach_[this.mich]) this._neuauge(this.mich); if (this.running && net.active && (this.sy -= dt) < 0) { this.sy = 0.5; for (const i of this.players) if (net.runs(i)) this.send('dr', { i, s: this.sp[i].map(x => Math.round(x * 100) / 100) }); }
  }
  _neuauge(i) {
    const o = make('mgr3_wurfauge'); o.scale.setScalar(1.2); o.position.copy(this.w(i, 0.6, 0.9, 0.12)); o.rotation.set(-0.9, 0, 0); this.root.add(o); this.au = this.greif(o, { r: 0.17, onGrab: () => play('platsch', { at: o.position, vol: 0.4, rate: 1.8 }), onDrop: (h, v) => {
      const p = o.getWorldPosition(v3()); this.ungreif(this.au); this.au = null; o.removeFromParent(); if (!rig.xr) v = h.dir.clone().multiplyScalar(6).add(v3(0, 1.6, 0)); v.multiplyScalar(1.25); const N = []; for (const j of this.gegner(i)) { N.push(leute.head(j)); for (let k = 0; k < 5; k++) if (this._an(k) && this.sp[j][k] > 0) N.push(this._tell(j, k)); } v = this.lenk(p, v, N, 0.28, 9.8, 0.8); this.nach_[i] = this.t + 2; this.send('augw', { i, p: rd(p), v: rd(v) }); this._augflug(i, p, v); } });
  }
  _tell(j, k) { const [x, z] = this.P[k]; return this.w(j, x, 1.5, z); }
  _augflug(i, p, v) {
    const mein = net.runs(i); play('wurf', { at: p, vol: 0.4, rate: 1.5 }); this.flug(p, { id: 'mgr3_wurfauge', scale: 1.2, vel: v, g: 9.8, spin: 9, life: 2, hit: (q, alt) => {
      for (const j of this.players) { if (j === i) continue; for (let k = 0; k < 5; k++) if (this._an(k) && this.sp[j][k] > 0 && Spiel.strecke(this._tell(j, k), alt, q) < 0.23) { if (mein) this.send('augt', { i, j, k, p: rd(q) }); return true; } if (figur(j, alt, q, 0.04)) { if (mein) this.send('augt', { i, j, k: -1, p: rd(q) }); return true; } }
      if (q.y > 0.03) return false; fx.blood(q, 5, 0.03, 0.02); play('platsch', { at: q, vol: 0.3, rate: 1.6 }); return true; } });
  }
  _lauf(i, dt) {
    let n = 0; for (let k = 0; k < 5; k++) { if (!this._an(k)) continue; if (this.sp[i][k] <= 0) { if (this.t > this.tot_[i][k]) this.sp[i][k] = 0.7; continue; } n++; this.sp[i][k] -= dt * (0.08 + this.t * 0.001); if (this.sp[i][k] <= 0) { this.sp[i][k] = 0; this.tot_[i][k] = this.t + 3; this.send('klirr', { i, k }); this.acc[i] = Math.max(0, this.acc[i] - 5); fx.word('−5', this._tell(i, k).add(v3(0, 0.3, 0)), 0.13, { tone: 0.1, edge: 0.95 }); } }
    this.acc[i] += n * dt; this.set(i, Math.floor(this.acc[i]));
  }
  ich(i, dt) {
    this._lauf(i, dt); for (const h of rig.hands) { if (h.grab) continue; h.pose = null; if (!h.any) continue; const p = this.l(i, h.palm); for (let k = 0; k < 5; k++) { const [x, z] = this.P[k]; if (Math.hypot(p.x - x, p.z - z) < (rig.xr ? 0.17 : 0.24) && p.y > 0.75 && p.y < 1.5 && this._an(k) && this.sp[i][k] > 0) { const v = rig.xr ? Math.min(h.vel.length(), 3) : 1.6; this.sp[i][k] = Math.min(1.15, this.sp[i][k] + v * dt * 0.36); h.pose = 'griff'; h.buzz(0.1 + v * 0.14, 14); } } }
  }
  bot(i, dt, b) {
    this._lauf(i, dt); const c = this.cd[i] ??= { L: { k: 1, t: 0 }, R: { k: 2, t: 0 }, w: rand(6, 11) }, vor = v => v.applyAxisAngle(v3(0, 1, 0), this.st[i].rotation.y);
    for (const s of ['L', 'R']) {
      const o = c[s], S = this.sp[i]; o.t -= dt; if (o.t <= 0) { const no = c[s === 'L' ? 'R' : 'L'].k; let best = -1, bv = 9; for (let k = 0; k < 5; k++) if (k !== no && this._an(k) && S[k] > 0) { const v = S[k] + rand(0, 0.55) * (1.2 - this.skill); if (v < bv) { bv = v; best = k; } } o.k = best; o.t = rand(1, 1.9) + (1 - this.skill) * 0.7; o.r = 0.35; } if (o.k < 0) { b[s] = null; continue; }
      o.r -= dt; const [x, z] = this.P[o.k], a = this.t * 13; b[s] = { p: this.w(i, x + Math.sin(a) * 0.04, 1.12, z + 0.05 + Math.cos(a) * 0.04), d: vor(v3(0, 0.2, -1)).normalize(), pose: 'griff' }; if (o.r < 0 && S[o.k] > 0) S[o.k] = Math.min(1.1, S[o.k] + dt * (0.27 + this.skill * 0.16));
    }
    b.H = { pitch: 0.02 }; if ((c.w -= dt) > 0.6) return; b.R = { p: c.w > 0.25 ? this.w(i, 0.6, 0.95, 0.1) : this.w(i, 0.25, 1.6, -0.35), d: vor(v3(0, 0, -1)), pose: 'griff' }; c.R.r = 0.3; if (c.w > 0) return; c.w = rand(7, 12) + (1 - this.skill) * 4;
    const N = this.gegner(i), j = N[(Math.random() * N.length) | 0]; if (j === undefined) return; const K = [0, 1, 2, 3, 4].filter(k => this._an(k) && this.sp[j][k] > 0); if (!K.length) return; const p = leute.handAt(i, 'R'), v = Spiel.bogen(p, this._tell(j, K[(Math.random() * K.length) | 0]), 6.5, 9.8, 0.42 - this.skill * 0.25); this.send('augw', { i, p: rd(p), v: rd(v) }); this._augflug(i, p, v);
  }
}

/** Hinterhof der Lungenklinik: Rauch vertreibt die Geister der Patienten. Die Zigarette brennt wirklich herunter */
export class Raucherpause extends Spiel {
  static titel = 'Raucherpause'; static art = 'Zielen mit Atem'; static zeit = 75; static musik = 'spuk'; static guertel = false; static paket = 'mgr3';
  static text = {
    ziel: 'Hinter der Lungenklinik kommen die Geister der Patienten aus dem Nebel. Sie hassen Qualm. Blas sie weg, bevor sie dich erreichen.', links: 'Frei.', rechts: 'Die Zigarette. Halt sie an den Mund, bis die Hand kräftig brummt. Ist sie abgebrannt, schnippst du sie weg und bekommst eine neue.', koerper: 'Nimm die Zigarette vom Mund, dann atmest du aus, dorthin, wohin du schaust. Schwenk den Kopf, um mehrere zu treffen.',
    punkte: 'Der erste Geist eines Zuges bringt 1, der zweite 2, der dritte 3, höchstens 5. Berührt dich einer, hustest du Blut und verlierst 2. Der große Geist am Ende bringt 8.', tipp: 'Wer mit einem Zug drei Geister erwischt, schickt allen anderen zwei neue. Der große Geist braucht drei volle Züge.' };
  build() {
    const g = this.root, n = this.players.length, b = new Batch(60), r = this.rng; g.add(sky({ low: 0.38, top: 0.09, seed: 60, moon: [1024, 240, 85], turn: 1.57 }), plane(70, 70, 'gras', { tile: 5, tex: { tone: 0.3 } })); mood({ sun: [0.2, 0.7, 0.5], shade: 0.46, fog: [0.3, 8, 30, 1] }); this.reihe(3.2); const hof = plane(n * 3.2 + 3, 5, 'pflaster', { tile: 3, tex: { tone: 0.42 }, y: 0.01 }); hof.position.z = 0.4; g.add(hof);
    b.put('mgr3_klinik', 0, 0, -19, 0, 1.15); for (const i of this.players) { const x = this.st[i].position.x; b.put('bank', x + 1.6, 0, -0.5, 0, 1); b.put('mgr3_raucher', x + 1.6, 0, -0.44, 0.1, 1); b.put('laterne', x - 1.6, 0, -1.2, 0, 0.95); b.put('mgr3_tropf', x + 0.95, 0, -0.9, i, 0.95); b.put('lache' + (i % 3), x + 1.1, 0.014, -0.6, i, 0.3); }
    for (let i = 0; i < 26; i++) { const a = (i % 2 ? 1 : -1) * r.range(0.42, 1.7), d = r.range(8, 14); b.put(['grab1', 'grab2', 'grab3', 'baum1', 'baum3', 'statue'][i % 6], Math.sin(a) * d * 1.35, 0, -Math.cos(a) * d, r.range(-0.4, 0.4), 1.15); } for (const s of [-1, 1]) { b.put('sarg_offen', s * 5.5, 0, -6.4, s * 0.5, 1); b.put('mgr3_tropf', s * 3.4, 0, -7.5, s, 1); } g.add(b.build());
    this.G = [0, 1].map(k => many('mgr3_geist' + k, n * 5, { tint: 1.1 })); this.GR = many('mgr3_geist1', n, { tint: 1.1 }); g.add(this.GR.group, ...this.G.map(m => m.group)); this.hudAt = [0, 4.1, -8, 0, 1.5]; this.schatten = { r: 11, at: [0, 0, -3] };
    const E = this.constructor.zeit; this.plan0 = []; let t = 1, id = 0; while (t < E - 17) { const k = r.f() < 0.35 + t * 0.005 ? r.int(2, 3) : 1, w = r.range(-1.05, 1.05); for (let q = 0; q < k; q++) this.plan0.push({ id: id++, t: t + q * 0.12, w: w + (q - (k - 1) / 2) * 0.3, v: r.range(0.85, 1.15) * (1 + t * 0.008), h: r.range(1.1, 1.75), s: r.range(0, 6) }); t += Math.max(0.95, 2.6 - t * 0.026) * r.range(0.8, 1.2); }
    this.plan0.push({ id: 900, t: E - 16, w: 0, v: 0.62, h: 1.9, s: 1, gross: 1 }); for (let q = 0; q < 6; q++) this.plan0.push({ id: 901 + q, t: E - 14 + q * 1.5, w: (q % 2 ? 1 : -1) * r.range(0.4, 0.95), v: 1.35, h: r.range(1.2, 1.7), s: q });
    this.on('husch', d => { this.weg_[d.i].set(d.id, this.t); const p = v3(...d.p); fx.puff(p, 8, 0.2, 0.95); fx.fetzen(p, 2, 0.02, 0.6); play('s_kreisch', { at: p, vol: 0.4, rate: 1.5 }); }); this.on('gst', d => { this.stoss[d.i] = d.n * 1.9; const p = v3(...d.p); fx.schwall(p, v3(0, 0.6, 0.5), 16, 0.06, 0.02, 2.6); play('s_kreisch', { at: p, vol: 0.8, rate: 0.6 }); });
    this.on('buh', d => { this.weg_[d.i].set(d.id, -9); const h = leute.head(d.i), v = Z.clone().applyQuaternion(leute.f[d.i]?.head.q ?? QE(0)); fx.schwall(h.clone().add(v3(0, -0.1, 0)).addScaledVector(v, 0.14), v, 18, 0.03, 0.02, 2.8, 0.5); play('platsch', { at: h, vol: 0.5, rate: 1.4 }); if (d.i !== this.mich) return; for (const q of rig.hands) q.buzz(1, 220); play('s_fluester', { vol: 0.8 }); this.ruf('Erwischt', 0.8, 0.18); });
    this.on('nach', d => { for (let q = 0; q < 2; q++) this.plan.push({ id: 1000 + d.n * 2 + q, t: d.t + q * 0.3, w: d.w + (q - 0.5) * 0.4, v: 1.5, h: 1.45, s: q * 3, ohne: d.i }); if (this.mich >= 0 && d.i !== this.mich) this.ruf(`${nameOf(d.i)} schickt dir zwei`, 1, 0.13); }); this.on('neuk', d => this._kippe(d.i));
  }
  _kippe(i) { this.hand(i, this.main(i), () => { const c = cigModel(2, 1); c.position.set(0, 0.012, -0.075); c.rotation.set(1.05, 0, 0); (this.zig ??= {})[i] = c; return c; }, 'kippe'); }
  werkzeug() { for (const i of this.players) this._kippe(i); }
  neu() { this.plan = [...this.plan0]; this.weg_ = this.points.map(() => new Map()); this.lu = this.points.map(() => 0); this.aus = this.points.map(() => 0); this.zahl = this.points.map(() => 0); this.kr = []; this.rest = this.points.map(() => 1); this.stoss = this.points.map(() => 0); this.gt = this.points.map(() => 0); this.nn = 0; this.nz = this.points.map(() => 0); this.cd = {}; }
  _ort(i, z) { const a = this.t - z.t; if (a < 0 || z.ohne === i) return null; const d = 8.4 - a * z.v + (z.gross ? this.stoss[i] : 0); return this.w(i, Math.sin(z.w) * d + Math.sin(a * 1.7 + z.s) * 0.22, z.h + Math.sin(a * 2.3 + z.s) * 0.12, -Math.cos(z.w) * d); }
  immer() {
    const u = [0, 0]; let gr = 0; if (this.weg_ && this.running) for (const i of this.players) for (const z of this.plan) {
      const p = this._ort(i, z); if (!p) continue; const w = this.weg_[i].get(z.id), c = this.st[i].position; let s = 1; if (w !== undefined) { const k = (this.t - w) * 2.6; if (k > 1 || w < 0) continue; s = 1 - k; p.add(v3(p.x - c.x, 0, p.z - c.z).normalize().multiplyScalar(k * 2.4)); } else if (this.t - z.t > 22) continue; const y = Math.atan2(c.x - p.x, c.z - p.z);
      if (z.gross) { if (gr < this.GR.count) this.GR.set(gr++, p, y, s * 2.1); } else { const e = z.id % 2, m = this.G[e]; if (u[e] < m.count) m.set(u[e]++, p, y, s * 0.95); }
    } this.G.forEach((m, e) => m.nur(u[e])); this.GR.nur(gr);
  }
  _nah(i) { const h = leute.head(i); for (const z of this.plan) { if (this.weg_[i].has(z.id)) continue; const p = this._ort(i, z); if (p && Math.hypot(p.x - h.x, p.z - h.z) < 0.55) { this.weg_[i].set(z.id, -9); this.send('buh', { i, id: z.id }); this.add(i, z.gross ? -5 : -2, h.clone().add(v3(0, 0.15, -0.9))); } } }
  _blas(i, kopf, d, kraft) {
    const R = 1.3 + 3.2 * kraft; for (const z of this.plan) {
      if (this.weg_[i].has(z.id)) continue; const p = this._ort(i, z); if (!p) continue; const q = p.clone().sub(kopf), l = q.length(); if (l > R + (z.gross ? 1.6 : 0) || q.angleTo(d) > 0.3 + 0.12 / Math.max(l, 0.4)) continue;
      if (z.gross) { if (kraft < 0.75 || this.gz?.[i] === this.zug_?.[i]) continue; (this.gz ??= {})[i] = this.zug_[i]; const n = ++this.gt[i]; if (n < 3) { this.stoss[i] = n * 1.9; this.send('gst', { i, n, p: rd(p) }); fx.word(`Noch ${3 - n}`, p.clone().add(v3(0, 0.9, 0)), 0.2); continue; } }
      this.weg_[i].set(z.id, this.t); this.send('husch', { i, id: z.id, p: rd(p) }); this.add(i, z.gross ? 8 : Math.min(5, ++this.zahl[i]), p); if (i === this.mich) rig.hands.forEach(h => h.buzz(0.6, 50)); if (this.zahl[i] === 3 && !z.gross && z.ohne === undefined && this.t > this.nz[i] && this.gegner(i).length) { this.nz[i] = this.t + 9; this.send('nach', { i, n: i * 50 + this.nn++, t: +(this.t + 0.4).toFixed(2), w: +rand(-0.8, 0.8).toFixed(2) }); }
    }
  }
  _atem(i, dt, zieht, kopf, d) {
    const c = this.zig?.[i]; c?.brennt?.(zieht); if (c?.zug !== undefined) c.zug = zieht ? 0.4 + 0.6 * this.lu[i] : 0; c?.ember?.scale.setScalar(zieht ? 1.3 + 0.5 * this.lu[i] : 1);
    if (zieht) { if (!this.lu[i]) play('glut', { at: kopf, vol: 0.5 }); this.lu[i] = Math.min(1, this.lu[i] + dt / 1.05); this.aus[i] = 0; this.rest[i] = Math.max(0.08, this.rest[i] - dt * 0.15); c?.setLeft?.(this.rest[i]); return; }
    if (this.lu[i] > 0.12) { this.aus[i] = 0.35 + this.lu[i] * 0.95; this.kr[i] = this.lu[i]; this.lu[i] = 0; this.zahl[i] = 0; (this.zug_ ??= {})[i] = (this.zug_[i] ?? 0) + 1; play('dampf', { at: kopf, vol: 0.3 }); if (this.rest[i] < 0.16 && c) { flick(c.getWorldPosition(v3()), d.clone().multiplyScalar(4).add(v3(0, 1.6, 0))); this.rest[i] = 1; this.send('neuk', { i }); } } else this.lu[i] = 0;
    if (this.aus[i] > 0) { this.aus[i] -= dt; const k = this.kr[i], m = kopf.clone().add(v3(0, -0.09, 0)).addScaledVector(d, 0.1); for (let q = 0; q < 2; q++) fx.smoke(m, d.clone().add(v3(rand(-0.14, 0.14), rand(-0.12, 0.12), rand(-0.14, 0.14))).multiplyScalar(3.2 + 3.4 * k), 0.1 + 0.1 * k, 0.75, 0.93, 0.5); this._blas(i, kopf, d, k); }
  }
  ich(i, dt) { this._nah(i); const h = this.H, e = h.item; if (!e) return; const z = rig.xr ? e.getWorldPosition(v3()).distanceTo(belt.mouth) < 0.115 : h.held; this._atem(i, dt, z, rig.head, Z.clone().applyQuaternion(rig.headQuat)); if (z) h.buzz(0.15 + this.lu[i] * 0.65, 14); }
  bot(i, dt, b) {
    this._nah(i); const s = this.cd[i] ??= { t: rand(0.2, 0.8), y: 0, x: 0 }, o = this.plan.filter(z => !this.weg_[i].has(z.id)).map(z => [z, this._ort(i, z)]).filter(q => q[1]).sort((a, c) => a[1].distanceTo(this.st[i].position) - c[1].distanceTo(this.st[i].position)), kopf = leute.head(i), zieht = s.z > 0;
    if (o.length) { const q = o[0][1].clone().sub(kopf); s.y = damp(s.y, Math.atan2(-q.x, -q.z), 3 + this.skill * 5, dt); s.x = damp(s.x, Math.atan2(q.y, Math.hypot(q.x, q.z)), 5, dt); } if (zieht) { s.z -= dt; if (s.z <= 0) s.t = rand(1.2, 1.9) + (1 - this.skill) * 1.7; } else if ((s.t -= dt) <= 0 && o.length) s.z = 0.55 + this.skill * 0.55;
    b.H = { yaw: s.y, pitch: s.x }; const d = Z.clone().applyEuler(new THREE.Euler(s.x, s.y, 0, 'YXZ')); this._atem(i, dt, zieht, kopf, d); const m = kopf.clone().add(v3(0, -0.1, 0)).addScaledVector(d, 0.14); b.R = zieht ? { p: m.add(v3(0.05, -0.06, 0)), d: v3(-0.35, 0.9, 0.1), pose: 'kippe' } : { p: this.w(i, 0.3, 1.15, -0.3), d: v3(0, 0.5, -0.9).normalize(), pose: 'kippe' };
  }
}

/** Messerwerferbühne: Der Knochenmann im Spiegel gibt die Haltung vor, beim Gong fliegen Dolche rings um sie herum */
export class Spiegelgeist extends Spiel {
  static titel = 'Spiegelgeist'; static art = 'Körperhaltung'; static zeit = 72; static musik = 'spiel3'; static guertel = false; static paket = 'mgr3';
  static text = {
    ziel: 'Du stehst vor einer Bretterwand. Der Knochenmann im Spiegel macht dir eine Haltung vor. Steh beim Gong genauso da, denn dann fliegen Dolche rings um diese Haltung.', links: 'Deine linke Hand gehört dorthin, wo seine Hand auf der linken Seite ist.', rechts: 'Gehört ebenso auf die rechte Seite.', koerper: 'Achte auf den Kopf: Manchmal hockt er oder lehnt sich zur Seite.',
    punkte: 'Bis zu 5 je Haltung. Eine Hand am falschen Platz wird durchbohrt und kostet 1.', tipp: 'Jede vierte Haltung macht einer von euch vor. Steht dein Name am Spiegel, denk dir etwas Schwieriges aus: Für jeden, der daran scheitert, bekommst du 2.' };
  build() {
    const g = this.root; mood({ sun: [0.1, 0.7, 0.8], shade: 0.46, light: 0.95, fog: [0.05, 8, 24, 1] }); this.reihe(2.1); const n = this.players.length, b = new Batch(60), Bw = Math.max(9, n * 2.1 + 3); g.add(plane(Bw + 6, 16, 'dielen', { tile: 3, tex: { tone: 0.46 } })); const s = block(7.4, 0.5, 3, 'dielen', { tile: 2.4, tex: { tone: 0.66 } }); s.position.set(0, 0.25, -5.2); g.add(s);
    for (const e of [1, -1]) g.add(wall(16, 6, 'tapete', e * (Bw / 2 + 2.4), 0, -e * Math.PI / 2, { tile: 4, tex: { a: 0.32, b: 0.22 } })); g.add(wall(Bw + 6, 6, 'tapete', 0, -7.2, 0, { tile: 4, tex: { a: 0.3, b: 0.2 } })); const c = plane(Bw + 6, 16, 'dielen', { tile: 4, tex: { tone: 0.2 } }); c.rotation.x = Math.PI; c.position.y = 6; g.add(c);
    for (const x of [-4.9, 4.9]) { b.put('vorhang', x, 0.4, -5.4, x > 0 ? -0.2 : 0.2, 1.45); b.put('zuschauer' + (x > 0 ? 1 : 2), x * 0.9, 0, -3.6, x > 0 ? -0.9 : 0.9, 1); } for (const x of [-3.2, -2.1, 2.1, 3.2]) b.put('kerzen', x, 0.5, -3.95, x, 0.9); b.put('kronleuchter', -3, 5.7, 0.6, 0, 1.3); b.put('kronleuchter', 3, 5.7, 0.6, 0, 1.3); b.put('mgr3_rahmen', 0, 0.5, -4.7, 0, 1); b.put('schaedelhaufen', -2.6, 0.5, -5.8, 0.5, 0.7); b.put('schaedelhaufen', 2.6, 0.5, -5.8, -0.5, 0.7);
    for (const i of this.players) { const x = this.st[i].position.x; b.put('mgr3_wand', x, 0, 0.42); b.put('lache' + (i % 3), x + 0.3, 0.004, 0.1, i, 0.35); } g.add(b.build()); this.f = new Figur('karl', { shadow: false }); this.f.position.set(0, 0.5, -5); this.f.rotation.y = Math.PI; this.f.scale.setScalar(1.35); g.add(this.f); this.gong = v3(0, 2, -5); this.schatten = { r: 9, at: [0, 0, -3] };
    this.DO = many('mgr3_dolch', n * 9); g.add(this.DO.group); this.schild = new Label(' ', { size: 0.2 }); this.schild.position.set(0, 0.3, -3.62); g.add(this.schild);
    const r = this.rng, P = r.shuffle(POSEN), pl = r.shuffle([...this.players]); this.plan = []; let t = 0.6; for (let k = 0; t < this.constructor.zeit - 1; k++) { const v = k % 4 === 3 ? pl[(k >> 2) % pl.length] : -1, d = v >= 0 ? 6 : Math.max(2.6, 4.7 - k * 0.2), p = P[k % P.length], q = r.f() < 0.5 ? { H: [-p.H[0], p.H[1]], L: [-p.R[0], p.R[1], p.R[2]], R: [-p.L[0], p.L[1], p.L[2]] } : p; this.plan.push({ k, t, d, p: q, v, blind: k >= 5 && v < 0 }); t += d + 0.95; } if (this.plan.at(-1).t + this.plan.at(-1).d > this.constructor.zeit - 0.4) this.plan.pop();
    this.on('vor', d => { const c = this.plan[d.k]; c.p = d.p; c.fest = true; play('klick', { at: this.gong, ref: 5 }); }); this.on('schad', d => { if (net.runs(d.v)) this.add(d.v, 2, leute.head(d.v).add(v3(0, 0.35, -0.9))); }); this.on('stich', d => { const p = v3(...d.p); fx.schwall(p, v3(0, 0.3, -1), 14, 0.035, 0.02, 2.4); play('s_messer', { at: p, vol: 0.7 }); this._steck(d.i, p, 8); });
  }
  neu() { this.k = -1; this.cd = {}; this.lc = this.gg = this.ff = null; this.ds = Array(this.DO.count).fill(null); this.DO.nur(0); }
  _jetzt() { let c = null; for (const p of this.plan) if (p.t <= this.t) c = p; return c; }
  /** Tafel neben dem Spiegel, auf der eigenen Seite */
  _hud() { this.hudAt = [0, 3.5, -6.9, 0, 0.9]; super._hud(); this.hud.position.x = (this.st[net.mySlot()]?.position.x ?? 0) > 0 ? 2.62 : -2.62; }
  /** Haltung eines Platzes im eigenen Raum */
  _pose(i) { const ich = i === this.mich, H = this.l(i, ich ? rig.head : leute.head(i)), L = this.l(i, ich ? rig.L.palm : leute.handAt(i, 'L')), R = this.l(i, ich ? rig.R.palm : leute.handAt(i, 'R')); return { H, L, R }; }
  /** Dolch e im Brett hinter Platz i */
  _steck(i, p, e) { const k = this.players.indexOf(i) * 9 + e; this.ds[k] = [p.clone(), QE(rand(-0.2, 0.2) + Math.PI, rand(-0.2, 0.2), 0)]; this.DO.nur(this.DO.count); this.ds.forEach((d, q) => d ? this.DO.set(q, d[0], d[1], 1.15) : this.DO.set(q, TIEF, 0, 1)); }
  /** Gong: Acht Dolche umreißen die richtige Haltung */
  _werfen(i, c) {
    const p = c.p, Q = [[p.H[0] - 0.24, 1.66 + p.H[1]], [p.H[0] + 0.24, 1.66 + p.H[1]], [p.H[0], 1.94 + p.H[1]], [p.L[0] - 0.17, p.L[1]], [p.L[0], p.L[1] + 0.2], [p.R[0] + 0.17, p.R[1]], [p.R[0], p.R[1] + 0.2], [p.H[0] - 0.3, 1.05]];
    Q.forEach(([x, y], e) => { const a = this.gong.clone().add(v3(rand(-0.9, 0.9), rand(-0.3, 0.9), 0.4)), z = this.w(i, clamp(x, -0.9, 0.9), clamp(y, 0.3, 2.2), 0.4), T = 0.24 + e * 0.022; this.flug(a, { id: 'mgr3_dolch', scale: 1.15, vel: z.clone().sub(a).divideScalar(T), life: T, end: () => { this._steck(i, z, e); if (e % 3 === 0) play('s_messer', { at: z, vol: 0.4, rate: 1 + e * 0.05 }); fx.splitter(z, v3(0, 0, -1), 3, 0.02, 0.5, 0.02, 1.4); } }); });
  }
  immer(dt) {
    const f = this.f, c = this.running ? this._jetzt() : null, e = 1 - Math.exp(-9 * dt); if (c && c !== this.lc) { this.lc = c; play('wurf', { at: this.gong, vol: 0.6 }); this.schild.set(c.v < 0 ? ' ' : c.v === this.mich ? 'Du machst vor' : `${nameOf(c.v)} macht vor`); if (c.v >= 0) { this.ruf(c.v === this.mich ? 'Du machst vor!' : `${nameOf(c.v)} macht vor`, 1.4, 0.17); play('trommel', { vol: 0.5 }); } }
    let p = c?.p ?? POSEN[0]; if (c?.v >= 0 && !c.fest) { const q = this._pose(c.v); p = { H: [q.H.x, q.H.y - 1.6], L: q.L.toArray(), R: q.R.toArray() }; if (net.runs(c.v) && this.t > c.t + c.d * 0.45 && this.ff !== c) { this.ff = c; const z = (o, x) => +clamp(o, -x, x).toFixed(2); this.send('vor', { k: c.k, p: { H: [z(p.H[0], 0.35), z(clamp(p.H[1], -0.6, 0.1), 1)], L: rd(q.L), R: rd(q.R) } }); } }
    f.head.p.lerp(v3(-p.H[0], 1.6 + p.H[1], 0), e); f.head.q.slerp(QE(0, 0, p.H[0] * 0.7), e); for (const [mein, sein] of [['L', 'R'], ['R', 'L']]) { const q = p[mein], h = f.hand[sein]; h.p.lerp(v3(-q[0], q[1], q[2]), e); const d = v3(-q[0] * 0.8, q[1] - 1.35, q[2] - 0.15).normalize(), M = new THREE.Matrix4().lookAt(v3(), d, Math.abs(d.y) > 0.9 ? v3(0, 0, 1) : v3(0, 1, 0)); h.q.slerp(new THREE.Quaternion().setFromRotationMatrix(M), e); h.pose = 'offen'; }
    const weg = !!c?.blind && this.t > c.t + c.d - 1.1 && this.t < c.t + c.d + 0.1; if (weg && f.visible) fx.puff(this.gong, 14, 0.5, 0.9); f.visible = !weg; f.update(dt);
    if (c && this.t > c.t + c.d && this.gg !== c) { this.gg = c; play('glocke', { at: this.gong, ref: 6 }); play('wurf', { at: this.gong, vol: 0.7, ref: 5 }); for (const i of this.players) { if (i === c.v) continue; this._werfen(i, c); if (net.runs(i) && this.alive[i]) this._werte(i, c); } }
  }
  _werte(i, c) {
    const { H, L, R } = this._pose(i), p = c.p, dx = clamp(H.x - p.H[0], -0.5, 0.5), eh = Math.hypot(H.x - p.H[0], H.y - 1.6 - p.H[1]), a = v3(...p.L).add(v3(dx * 0.6, 0, 0)).sub(L), b = v3(...p.R).add(v3(dx * 0.6, 0, 0)).sub(R); a.z *= 0.6; b.z *= 0.6; const e = (a.length() + b.length() + eh * 0.9) / 2.9, k = e < 0.12 ? 5 : e < 0.19 ? 4 : e < 0.27 ? 3 : e < 0.37 ? 2 : e < 0.5 ? 1 : 0, o = leute.head(i).add(v3(0, 0.12, -0.9));
    this.add(i, k, o, ['Daneben', 'Mäßig +1', 'Geht so +2', 'Gut +3', 'Stark +4', 'Perfekt +5'][k]); if (!k) fx.word('Daneben', o, 0.12, { tone: 0.1, edge: 0.95 }); if (i === this.mich) for (const h of rig.hands) h.buzz(0.2 * k, 60 + 30 * k); if (k < 3 && c.v >= 0) this.send('schad', { v: c.v });
    const s = a.length() > b.length() ? 'L' : 'R'; if (Math.max(a.length(), b.length()) > 0.42) this.spaeter(0.26, () => { const q = i === this.mich ? rig[s].palm.clone() : leute.handAt(i, s); this.wunde(i, 1, null, q); this.send('stich', { i, p: rd(q) }); this.add(i, -1, q.clone().add(v3(0, 0.25, -0.2)), 'Durchbohrt −1'); });
  }
  bot(i, dt, b) {
    const c = this._jetzt(); if (!c) return; const s = this.cd[i] ??= {}; if (s.c !== c) { s.c = c; const f = (1.15 - this.skill) * 0.42; s.w = rand(0.4, 1.1); s.e = Array.from({ length: 7 }, () => rand(-f, f)); if (Math.random() < 0.12) s.e[(Math.random() * 6) | 0] += 0.55; } if (this.t < c.t + s.w || (c.v >= 0 && !c.fest && c.v !== i)) return; const p = c.p, e = s.e; b.speed = 6; b.H = { x: p.H[0] + e[6] * 0.4, y: p.H[1], roll: -p.H[0] * 0.7 };
    for (const [k, o] of [['L', 0], ['R', 3]]) { const q = p[k]; b[k] = { p: this.w(i, q[0] + e[o], q[1] + e[o + 1], q[2] + e[o + 2]), d: v3(q[0] * 0.8, q[1] - 1.35, q[2] - 0.15).normalize(), pose: 'offen' }; }
  }
}
const POSEN = [
  { H: [0, 0], L: [-0.68, 1.42, -0.1], R: [0.68, 1.42, -0.1] }, { H: [0, 0], L: [-0.3, 2.02, -0.08], R: [0.3, 2.02, -0.08] }, { H: [0, 0], L: [-0.6, 1.9, -0.1], R: [0.6, 0.95, -0.1] }, { H: [0, -0.42], L: [-0.55, 1.35, -0.2], R: [0.55, 1.35, -0.2] }, { H: [0.22, -0.05], L: [-0.45, 1.75, -0.15], R: [0.55, 1.0, -0.15] },
  { H: [0, 0], L: [0.2, 1.3, -0.35], R: [-0.2, 1.42, -0.42] }, { H: [0, 0], L: [-0.16, 1.62, -0.42], R: [0.16, 1.62, -0.42] }, { H: [0, -0.35], L: [-0.2, 1.75, -0.1], R: [0.2, 1.75, -0.1] }, { H: [-0.2, -0.08], L: [-0.7, 1.05, -0.1], R: [0.05, 1.95, -0.1] }, { H: [0, 0], L: [-0.3, 0.92, -0.12], R: [0.66, 1.72, -0.1] },
  { H: [0, 0], L: [0.02, 1.86, -0.2], R: [0.5, 1.12, -0.3] }, { H: [0.18, -0.25], L: [-0.2, 0.95, -0.4], R: [0.7, 1.6, -0.1] }, { H: [0, -0.2], L: [-0.62, 1.15, -0.2], R: [0.2, 1.05, -0.5] }, { H: [0, 0], L: [-0.55, 1.5, -0.35], R: [0.12, 1.2, -0.5] },
];
