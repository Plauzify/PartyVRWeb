// Gemeinsames der zehn Spiele des Pakets T3. Der Gastgeber rechnet das ganze Spiel aus Händen und Tasten aller Plätze (rechne),
// alle anderen gleiten seinem Zustand hinterher (gleich). plan(i) beschreibt für Bots und Prüfprogramm, was die Hände tun sollen.
import { THREE, W, v3, clamp, rand, rig, net, leute, fx, play, make, many, mood, lamp, Label } from '../spiel.js';
import { Lauf } from '../lauf.js';
import { mitTeam, TAU, UP, Schar, Seil, blick, euler } from './_mgt2.js';
import { Handtempo, Strahl, naehe, still, grobe } from './_mgt1.js';
import { box, cyl, ball, ring, tube, plane, wall, block, room, sky, mark, fest, body } from '../../kern/kulisse.js';
import { Batch } from '../../kern/modelle.js';
import { damp, wrap } from '../../kern/welt.js';
import { figur as fig } from '../../kern/treffer.js';

const fetzen = (p, n = 6, boden = 0.02, kraft = 1) => fx.fetzen(p, n, boden, kraft);
const A = v3(), Q = new THREE.Quaternion(), r2 = x => Math.round(x * 100) / 100;
export const bin = i => i === net.mySlot() && !net.auto, LR = ['L', 'R'], andere = s => s === 'L' ? 'R' : 'L';
export class T3 extends mitTeam(Lauf) {
  stossAn = false;
  constructor(s, o) {
    super(s, o); this.druck = this.points.map(() => ({ L: false, R: false })); this.abz = this.points.map(() => ({ L: false, R: false })); this.syn = []; this.ht = new Handtempo(); this.taub = {}; this.bereit = false;
    this.on('dr', d => { if (!net.runs(d.i)) { this.druck[d.i][d.s] = !!d.a; this.abz[d.i][d.s] = !!d.b; } });
    this.on('zs', d => { if (this.chef) return; d.forEach((L, k) => { const S = this.syn[k], E = S?.f(); if (!E) return; const w = S.c.length + S.d.length; E.forEach((e, j) => { const z = L.slice(j * w, j * w + w); if (z.length < w) return; e.zz = z.slice(0, S.c.length); S.d.forEach((n, q) => { e[n] = z[S.c.length + q]; }); }); }); });
    this.on('aua', d => this._aua(d.i, d.s, v3(...d.p), d.n));
  }
  /** Zustand, den der Gastgeber 12-mal je Sekunde verteilt. f liefert die Liste, c: gleitende, d: springende Werte */
  gleich(f, c, d = '') { this.syn.push({ f, c: c.split(' ').filter(Boolean), d: d.split(' ').filter(Boolean) }); }
  setz(i, s, a, b) { const D = this.druck[i], B = this.abz[i]; a = !!a; b = !!b; if (D[s] === a && B[s] === b) return; D[s] = a; B[s] = b; if (net.active) this.send('dr', { i, s, a: +a, b: +b }); }
  /** Benommen: sieht jeder. Läuft beim Gastgeber an. */
  aua(i, s = 1.5, p = null, n = 14) { if ((this.taub[i] ?? 0) > this.t + 0.3) return; const q = p ?? leute.head(i); this.taub[i] = this.t + s; this.send('aua', { i, s, p: [q.x, q.y, q.z].map(r2), n }); }
  _aua(i, s, p, n) { this.taub[i] = this.t + s; if (n) { fx.blood(p, n, 0.05, 0.02); play('blut', { at: p, vol: 0.8 }); } play('schrei', { at: p, vol: 0.5, rate: 0.9 + i * 0.06 }); leute.f[i]?.zuck(1.1); if (i === this.mich) for (const h of rig.hands) h.buzz(1, 260); }
  hin(i) { return (this.taub[i] ?? 0) > this.t; }
  /** Drückt Platz i mit der Hand s zu? Benommene halten nichts */
  zu_(i, s) { return this.druck[i][s] && !this.hin(i) && this.alive[i]; }
  /** Weltort eines Punktes am Werkzeug in der Hand */
  am(i, s, x, y, z, out = v3()) { const m = bin(i) ? rig[s].item : null; if (m) { m.updateWorldMatrix(true, false); return m.localToWorld(out.set(x, y, z)); } const l = this.lage(i, s, this._a ??= {}); return out.set(x, y, z).applyQuaternion(l.q).add(l.p); }
  richt(i, s, out = v3()) { const l = this.lage(i, s, this._l ??= {}); return out.set(0, 0, -1).applyQuaternion(l.q); }
  buzz(i, k = 0.5, ms = 50, s = null) { if (bin(i)) for (const h of rig.hands) if (!s || h.side === s) h.buzz(k, ms); }
  /** Teams im Ring, Blick zur Mitte */
  ringstand(R) { this.rund = true; const n = this.teams.length; this.teams.forEach((_, t) => { const a = t / n * TAU; this.stand(t, Math.sin(a) * R, Math.cos(a) * R, a); }); }
  neu(r) { super.neu(r); this.leer(); this.taub = {}; for (const i of this.players) { this.druck[i] = { L: false, R: false }; this.abz[i] = { L: false, R: false }; } this.auf(r); this.bereit = true; }
  /** neue Runde: alles zurücksetzen */
  auf() {} rechne() {} zeige() {} mensch() {} plan() { return {}; }
  immer(dt) {
    super.immer(dt); if (!this.bereit) return; if (this.running) { this.ht.tick(this.players, dt); if (this.chef) { if (!this._sg) this.rechne(dt); if (net.active && this.syn.length && this.jede('zs', 12, dt)) this.send('zs', this.syn.map(S => S.f().flatMap(e => [...S.c.map(n => r2(e[n])), ...S.d.map(n => typeof e[n] === 'boolean' ? +e[n] : e[n])]))); } else for (const S of this.syn) for (const e of S.f()) if (e.zz) S.c.forEach((n, k) => { const w = Math.abs(e[n] - e.zz[k]) > 2.5 ? 1 : 1 - Math.exp(-13 * dt); e[n] += (e.zz[k] - e[n]) * w; }); }
    for (const i of this.players) if (this.running && this.hin(i) && Math.random() < dt * 9) fx.sparks(leute.head(i).add(v3(rand(-0.2, 0.2), 0.25, rand(-0.2, 0.2))), 1, 0.03, 1, 0.5);
    this.zeige(dt);
  }
  ich(i, dt) { for (const h of rig.hands) this.setz(i, h.side, h.any, h.held); if (rig.walk) rig.walk.factor = this.hin(i) ? 0.15 : this.eilig?.(i) ?? 1; this.mensch(i, dt); }
  bot(i, dt, b) {
    const q = this.plan(i, dt) ?? {}, L = this.sitz?.[i], hin = this.hin(i); b.H = hin ? { y: -0.12, pitch: 0.5 } : q.H ?? null; b.speed = q.speed ?? 13;
    for (const s of LR) { const h = hin ? null : q[s]; if (!h) { b[s] = null; this.setz(i, s, false, false); continue; } b[s] = { p: h.p, d: h.d ?? A.set(0, 0, -1).clone(), pose: h.pose ?? (h.zu || this.tr[i][s] ? 'griff' : 'offen'), up: h.up }; const w = L ? L.localToWorld(A.copy(h.p)) : h.p, da = h.frei || leute.handAt(i, s, v3()).distanceTo(w) < (h.r ?? 0.13); this.setz(i, s, h.zu && da, h.ab && da); }
    if (!L && rig.walk !== undefined && !this.ruhig) { this._bgeh(i, dt, b, q.geh && !hin ? q.geh : b.pos, (q.tempo ?? 2.1) * (this.eilig?.(i) ?? 1)); if (q.schau) b.yaw += wrap(Math.atan2(b.pos.x - q.schau.x, b.pos.z - q.schau.z) - b.yaw) * (1 - Math.exp(-9 * dt)); }
  }
  stellen() { super.stellen(); if (this.ruhig) rig.walk = null; }
  /** Zusehen und Sieger: Namen je Team über dem Stand */
  namen(y, z) { this.teams.forEach((_, t) => { if (this.teams.length > 2) this.schild(t, 0, y, z, 0.2); }); }
}
/** Viele Kästen und Zylinder sammeln und zu einem Netz verschmelzen */
export class Bau {
  constructor() { this.g = new THREE.Group(); }
  k(w, h, d, x, y, z, ton = 0.3, ry = 0, rx = 0, rz = 0) { const m = box(w, h, d, ton); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); this.g.add(m); return this; }
  z(r, h, x, y, z, ton = 0.3, o = {}) { const m = cyl(r, h, ton, { seg: 12, ...o }); m.position.set(x, y, z); if (o.rot) m.rotation.set(...o.rot); this.g.add(m); return this; }
  dazu(m) { this.g.add(m); return this; }
  fertig(root) { fest(this.g); root.add(this.g); return this.g; }
}
export { THREE, W, v3, clamp, rand, rig, net, leute, fx, play, make, many, mood, lamp, Label, TAU, UP, Schar, Seil, blick, euler, Strahl, naehe, still, grobe, fetzen, box, cyl, ball, ring, tube, plane, wall, block, room, sky, mark, fest, body, Batch, damp, wrap, r2, fig };
