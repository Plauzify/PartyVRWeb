// Gerüst aller Minispiele. Jede Brille rechnet den eigenen Platz, der Gastgeber dazu die Bots. Punkte und Ereignisse gehen an alle.
// Ein Spiel überschreibt: build(), neu(runde), ich(i, dt), bot(i, dt, b), immer(dt), fertig(). Zeit im Spiel ist this.t.
import * as THREE from 'three';
import { W, Scope, Rng, v3, clamp, rand } from '../kern/welt.js';
import { mood, bakeShadow, noShadow, lamp, U } from '../kern/tusche.js';
import { make, many, dispose, Batch } from '../kern/modelle.js';
import { Board, Label, TITLE } from '../kern/text.js';
import { fx } from '../kern/effekte.js';
import { play, music } from '../kern/ton.js';
import { rig } from '../kern/rig.js';
import { belt } from '../kern/guertel.js';
import { O } from '../kern/optionen.js';
import { net } from '../netz/netz.js';
import { leute, nameOf } from '../figuren/leute.js';

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3();
export class Spiel {
  static titel = '?'; static art = 'Action'; static runden = 1; static zeit = 60; static musik = 'spiel1'; static aktiv = true; static duell = true; static guertel = true; static nah = 12; static text = {}; static einheit = 'Punkte';
  constructor(scope, o) {
    Object.assign(this, { scope, players: o.players, rng: new Rng(o.seed), root: new THREE.Group(), t: 0, round: 0, running: false, st: [], dinge: [], subs: new Map(), hudAt: [0, 2.7, -5.2, 0, 1], tafelAt: 1.55 });
    const n = net.slots.length; this.points = Array(n).fill(0); this.total = Array(n).fill(0); this.alive = Array(n).fill(true); this.done = new Map(); this.sent = Array(n).fill(0); this.skill = [0.42, 0.66, 0.88][net.rules.skill] ?? 0.66; this.zeit = this.constructor.zeit;
    this.scope.onStop(net.on('sp', (d, from) => { if (d.r !== this.round && d.k !== 'los') return; for (const f of this.subs.get(d.k) ?? []) f(d.d, from); }));
    this.on('pkt', d => { if (!net.runs(d.i)) this.points[d.i] = d.v; }); this.on('raus', d => this._out(d.i, d.v)); this.on('ende', d => { this.done.set(d.i, d.v); });
  }
  // --- Netz ---
  on(k, f) { if (!this.subs.has(k)) this.subs.set(k, []); this.subs.get(k).push(f); }
  send(k, d = null) { net.send('sp', { k, d, r: this.round }); }
  get mich() { const m = net.mySlot(); return this.players.includes(m) && !net.auto ? m : -1; }
  isBot(i) { return net.isBot(i); }
  get H() { return O.hand === 'links' ? rig.L : rig.R; } get N() { return O.hand === 'links' ? rig.R : rig.L; }
  // --- Plätze ---
  /** Alle nebeneinander, Blick nach -z */
  reihe(gap = 2.2, z = 0, y = 0) { const n = this.players.length; this.players.forEach((s, k) => this._st(s, v3((k - (n - 1) / 2) * gap, y, z), 0)); }
  /** Im Kreis, Blick zur Mitte (oder nach außen) */
  kreis(R = 2, o = {}) { this.rund = true; const n = this.players.length, N = Math.max(o.min ?? 1, n); this.players.forEach((s, k) => { const a = (o.turn ?? 0) + (k / N) * Math.PI * 2; this._st(s, v3(Math.sin(a) * R, o.y ?? 0, Math.cos(a) * R), o.out ? a + Math.PI : a); }); }
  _st(s, pos, yaw) { const g = new THREE.Group(); g.position.copy(pos); g.rotation.y = yaw; this.root.add(g); this.st[s] = g; g.updateMatrixWorld(true); }
  /** Ort am Platz i in Weltkoordinaten */
  w(i, x, y, z) { return this.st[i].localToWorld(v3(x, y, z)); }
  l(i, p) { return this.st[i].worldToLocal(p.clone()); }
  stellen() { for (const [k, i] of net.slots.map((_, i) => [this.players.indexOf(i), i])) { let pos, yaw; if (k >= 0) { pos = this.st[i].getWorldPosition(v3()); yaw = this.st[i].rotation.y; } else { const z = this.zuschauer?.(i) ?? { pos: v3((i - 1.5) * 1.1, 0, 3.4), yaw: 0 }; pos = z.pos; yaw = z.yaw; } if (i === net.mySlot()) { rig.walk = null; rig.seatOn(null); rig.place(pos, yaw); } if (net.isBot(i)) leute.put(i, pos, yaw); } }
  /** Gegenstand in die Hand eines Platzes, bei allen sichtbar */
  hand(i, side, id, pose = 'griff', o = {}) { const mk = id ? () => { const m = typeof id === 'string' ? make(id) : id(); if (o.pos) m.position.set(...o.pos); if (o.rot) m.rotation.set(...o.rot); if (o.s) m.scale.setScalar(o.s); return m; } : null; leute.hold(i, side, mk, pose); }
  /** Haupthand eines Platzes: Bots sind Rechtshänder */
  main(i) { return i === net.mySlot() ? this.H.side : 'R'; }
  // --- Punkte ---
  add(i, n, at = null, text = null) { if (!this.running || !net.runs(i) || !this.alive[i]) return; this.points[i] = Math.max(0, this.points[i] + n); if (at) fx.word(text ?? (n > 0 ? '+' + n : String(n)), at, 0.13, { tone: n > 0 ? 0.97 : 0.1, edge: n > 0 ? 0.04 : 0.95 }); }
  set(i, v) { if (this.running && net.runs(i)) this.points[i] = v; }
  raus(i) { if (this.running && net.runs(i) && this.alive[i] && !this._leaving?.has(i)) { (this._leaving ??= new Set()).add(i); this.send('raus', { i, v: this.points[i] || Math.round(this.t * 10) / 10 }); } }
  _out(i, v) { if (!this.alive[i]) return; this.alive[i] = false; this.points[i] = v; if (i === this.mich) this.ruf('Ausgeschieden'); this.beiRaus?.(i); }
  get lebende() { return this.players.filter(i => this.alive[i]); }
  fertig() { return false; }
  /** Letzter Überlebender gewinnt */
  einer() { return this.lebende.length <= (this.players.length > 1 ? 1 : 0); }
  // --- Greifen und Werfen (nur eigene Hände) ---
  /** Ding greifbar machen. o: r, pose, pos/rot (feste Lage in der Hand), can(h), onGrab(h), onDrop(h, v), onHold(h, dt) */
  greif(obj, o = {}) { const d = { obj, r: 0.17, pose: 'griff', ...o, held: null }; this.dinge.push(d); return d; }
  lass(d) { if (d.held) { const h = d.held; d.held = null; h.grab = null; h.pose = null; } }
  ungreif(d) { this.lass(d); this.dinge.splice(this.dinge.indexOf(d), 1); }
  _grab(dt) {
    if (this.mich < 0) return; for (const h of rig.hands) {
      if (!h.grab && h.anyDown && !h.item && !h.gadget && !h.overUi) { let best = null, bd = 9; const p = h.palm; for (const d of this.dinge) { if (d.held || !d.obj.parent || d.can?.(h) === false) continue; const q = d.obj.getWorldPosition(P), l = Math.min(q.distanceTo(p), q.distanceTo(h.tip)); if (l < d.r * (rig.xr ? 1 : 1.6) && l < bd) { bd = l; best = d; } } if (best) { h.grab = best; best.held = h; h.pose = best.pose; h.buzz(0.5, 30); play('klick', { at: p, rate: 0.8, vol: 0.5 }); M.compose(h.pos, h.quat, ONE).invert(); best.obj.updateWorldMatrix(true, false); best.rel = best.pos ? new THREE.Matrix4().compose(v3(...best.pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(best.rot ?? [0, 0, 0]))), ONE) : M.clone().multiply(best.obj.matrixWorld); best.s0 = best.obj.scale.x; best.onGrab?.(h); } }
      const d = h.grab; if (!d) continue; if (d.held !== h) { h.grab = null; h.pose = null; continue; } if (h.any || !h.active) { if (d.free) d.onHold?.(h, dt); else { M.compose(h.pos, h.quat, ONE).multiply(d.rel); const pm = d.obj.parent.matrixWorld; M.premultiply(Q4.copy(pm).invert()); M.decompose(d.obj.position, d.obj.quaternion, P); d.onHold?.(h, dt); } } else { d.held = null; h.grab = null; h.pose = null; d.onDrop?.(h, h.vel.clone()); }
    }
  }
  /** Wurf etwas auf das nächste Ziel in Flugrichtung lenken. targets: Weltorte, max: Winkel im Bogenmaß */
  lenk(from, vel, targets, max = 0.22, g = 9.8, share = 0.75) { const s = Math.max(vel.length(), 4); let best = null, ba = max; for (const t of targets) { const d = t.clone().sub(from), l = d.length(), T = l / s, need = d.divideScalar(T); need.y += g * T / 2; const a = need.angleTo(vel); if (a < ba) { ba = a; best = need; } } return best ? vel.clone().lerp(best, share) : vel; }
  /** Sichtbares Geschoss. o: id, vel, g, life, r, spin, scale, face (Nase in Flugrichtung), hit(p, von, dt) → true beendet, end(p) */
  flug(from, o) {
    const m = o.mesh ?? make(o.id ?? 'patrone'); if (o.scale) m.scale.setScalar(o.scale); m.position.copy(from); W.scene.add(m); const v = o.vel.clone(), a = from.clone(); let t = 0; const aim = () => { if (o.face !== false && v.lengthSq() > 0.01) { M.lookAt(ZERO, v, UP); m.quaternion.setFromRotationMatrix(M); } }; if (!o.spin) aim();
    const off = this.scope.tick(dt => { t += dt; a.copy(m.position); v.y -= (o.g ?? 0) * dt; m.position.addScaledVector(v, dt); if (o.spin) { m.rotation.x += o.spin * dt; m.rotation.y += o.spin * 0.6 * dt; } else aim(); if (o.trail) o.trail(m.position, dt); const hit = o.hit?.(m.position, a, dt); if (hit || t > (o.life ?? 3)) { off(); if (!o.keep || !hit) m.removeFromParent(); o.end?.(m.position, hit, m, v); } }); return { m, v, stop: () => { off(); m.removeFromParent(); } };
  }
  /** Abstand eines Punktes zur Strecke a–b */
  static strecke(p, a, b) { const d = P.copy(b).sub(a), l = d.lengthSq(); const k = l ? clamp((p.x - a.x) * d.x / l + (p.y - a.y) * d.y / l + (p.z - a.z) * d.z / l) : 0; return Math.hypot(p.x - a.x - d.x * k, p.y - a.y - d.y * k, p.z - a.z - d.z * k); }
  /** Anfangstempo, das von a nach b trifft. err: Streuung in m am Ziel */
  static bogen(a, b, speed, g = 9.8, err = 0) { const d = b.clone().sub(a); if (err) d.add(v3(rand(-err, err), rand(-err, err), rand(-err, err))); const T = d.length() / speed; d.divideScalar(T); d.y += g * T / 2; return d; }
  /** Erstes Ereignis gewinnt: Ziel id gehört Platz i. Bei allen läuft danach fn(d). */
  treffer(name, fn) { const tot = this.tot ??= new Set(); this.on(name, d => { const k = name + d.id; if (tot.has(k)) return; tot.add(k); fn(d); }); }
  // --- Anzeige ---
  ruf(text, s = 1.2, size = 0.24) { const y = rig.yaw, p = rig.head.add(v3(-Math.sin(y) * 2.1, 0.16, -Math.cos(y) * 2.1)); fx.word(text, p, size, { life: s }); }
  _hud() { const [x0, y, z0, r0, s] = this.hudAt, me = this.st[net.mySlot()], w0 = this.rund && me ? me.rotation.y : 0, x = z0 * Math.sin(w0) + (this.rund || !me ? x0 : x0 + me.position.x * 0.85), z = z0 * Math.cos(w0), r = r0 + w0, b = this.hud = new Board(2.4, 0.86, b => { const t = Math.max(0, Math.ceil(this.zeit - this.t)), C = this.constructor; b.text(C.titel, 0.1, 0.06, { size: 0.13, font: TITLE, fit: 1.5 }); b.text(this.round ? (C.runden > 1 ? `Runde ${this.round} von ${C.runden}` : '') : '', 1.62, 0.09, { size: 0.05 }); b.text(this.round ? String(t) : '', 2.28, 0.04, { size: 0.17, font: TITLE, align: 'right' }); b.rule(0.1, 0.235, 2.2, 0.004); const n = this.players.length, w = 2.2 / n; this.players.forEach((s, k) => { const X = 0.1 + k * w; b.text(nameOf(s), X + w / 2, 0.28, { size: 0.075, font: TITLE, align: 'center', fit: w - 0.06, tone: this.alive[s] ? undefined : 0.45 }); b.text(this.zeig(this.points[s]), X + w / 2, 0.38, { size: 0.19, font: TITLE, align: 'center', tone: this.alive[s] ? undefined : 0.45 }); if (C.runden > 1) for (let q = 0; q < this.total[s]; q++) b.rect(X + w / 2 - this.total[s] * 0.024 + q * 0.048, 0.66, 0.034, 0.034, 0.93); if (!this.alive[s]) b.text('raus', X + w / 2, 0.6, { size: 0.05, align: 'center', tone: 0.6 }); }); if (C.runden > 1) b.text('Kästchen: Punkte aus den Runden', 1.2, 0.755, { size: 0.036, align: 'center', tone: 0.7 }); }, { res: 420 }); b.position.set(x, y, z); b.rotation.y = r; b.scale.setScalar(s); b.enabled = false; this.root.add(b); }
  zeig(v) { return String(Math.round(v)); }
  // --- Ablauf ---
  build() {} neu() {} ich() {} bot() {} immer() {}
  async erklaeren() {
    const C = this.constructor, t = C.text, me = net.mySlot(), y = this.st[me]?.rotation.y ?? rig.rotation.y, R = [['Ziel', t.ziel], ['Links', t.links], ['Rechts', t.rechts], ['Körper', t.koerper], ['Punkte', t.punkte], ['Tipp', t.tipp]].filter(x => x[1]); let ready = false;
    const b = new Board(1.5, 1.16, b => { b.text(C.titel, 0.09, 0.055, { size: 0.125, font: TITLE, fit: 0.95 }); b.text(`${C.art}\n${C.runden > 1 ? `Best of ${C.runden}, je ${C.zeit} Sek.` : `${C.zeit} Sekunden`}`, 1.41, 0.075, { size: 0.03, align: 'right' }); b.rule(0.09, 0.2, 1.32, 0.004); let Y = 0.235; for (const [k, v] of R) { b.text(k, 0.09, Y - 0.006, { size: 0.05, font: TITLE }); Y = b.text(v, 0.3, Y, { size: 0.0315, width: 1.11, lead: 1.24 }) + 0.02; } b.button('ok', ready ? 'Warte auf die anderen …' : 'Bereit', 0.45, 1.0, 0.6, 0.11, { on: ready, off: ready, size: ready ? 0.045 : 0.075 }); b.text(this.wer ?? '', 0.75, 0.945, { size: 0.026, align: 'center', tone: 0.7 }); });
    const at = this.players.includes(me) ? this.st[me].getWorldPosition(v3()) : rig.feet; b.position.set(at.x - Math.sin(y) * this.tafelAt, rig.position.y + 1.5, at.z - Math.cos(y) * this.tafelAt); b.rotation.y = y; W.scene.add(b); this.scope.onStop(() => b.free()); let key = 'bereit' + (Spiel.nr = (Spiel.nr ?? 0) + 1);
    b.onPress = () => { ready = true; play('glocke', { vol: 0.5 }); net.send('_tor', key); b.redraw(); }; if (net.auto) net.send('_tor', key); let last = ''; await this.scope.until(() => { const w = net.waitingFor(key); const s = w.length && ready ? 'Es fehlt noch: ' + w.map(x => x.name || 'Gast').join(', ') : ''; if (s !== last) { last = this.wer = s; b.redraw(); } return !w.length; }, 90); b.free();
  }
  async start() {
    let t0 = null; const off = net.on('sp', d => { if (d.k === 'los' && d.r === this.round) t0 = d.d; }); await net.barrier(this.scope, `runde${Spiel.nr}-${this.round}`, 12); if (net.isHost) net.send('sp', { k: 'los', d: net.now() + 3.3, r: this.round }); await this.scope.until(() => t0 !== null, 15); off(); if (t0 === null) t0 = net.now() + 3.3; let n = 4;
    await this.scope.until(() => { const l = Math.ceil(t0 - net.now()); if (l < n && l > 0 && l < 4) { n = l; this.ruf(String(l), 0.8, 0.42); play('tock', { vol: 0.7 }); } return net.now() >= t0; }); this.t0 = t0; this.t = 0; this.ruf('Los!', 0.9, 0.42); play('glocke', { vol: 0.8 }); this.running = true;
  }
  async runde(r) {
    this.round = r; this.points.fill(0); this.alive.fill(true); this.done.clear(); this.sent.fill(0); this._leaving = null; this.tot?.clear(); this.t = 0; this.neu(r); await this.start(); let last = -1, hud = 0, tick10 = 99;
    const off = this.scope.tick(dt => {
      if (!this.running) return; this.t = net.now() - this.t0; if (this.mich >= 0 && this.alive[this.mich]) this.ich(this.mich, dt); for (const i of this.players) if (net.isBot(i) && this.alive[i]) this.bot(i, dt, leute.body[i], leute.f[i]);
      const s = Math.floor(this.t * 4); if (s !== last) { last = s; for (const i of this.players) if (net.runs(i) && this.sent[i] !== this.points[i]) { this.sent[i] = this.points[i]; if (net.active) this.send('pkt', { i, v: this.points[i] }); } const l = Math.ceil(this.zeit - this.t); if (l <= 5 && l < tick10 && l > 0) { tick10 = l; play('tick', { vol: 0.6 }); } } if ((hud -= dt) <= 0) { hud = 0.25; this.hud.redraw(); }
    });
    await this.scope.until(() => this.t >= this.zeit || this.fertig()); this.running = false; off(); play('glocke', { vol: 0.9, rate: 0.8 }); this.ruf('Schluss!', 1.1, 0.32); for (const h of rig.hands) h.grab && this.lass(h.grab); this.ende?.(r);
    for (const i of this.players) if (net.runs(i)) this.send('ende', { i, v: this.points[i] }); await this.scope.until(() => this.players.every(i => this.done.has(i) || (!net.isHost && net.slots[i].bot && false)), 6); for (const i of this.players) if (this.done.has(i)) this.points[i] = this.done.get(i); this.hud.redraw(); await this.scope.wait(1.1);
  }
  /** Rangliste [[platz, …]] nach Wert, Gleichstand teilt sich den Rang */
  static rang(ids, val) { const s = [...ids].sort((a, b) => val[b] - val[a] || a - b), r = {}; s.forEach((i, k) => { r[i] = k && val[i] === val[s[k - 1]] ? r[s[k - 1]] : k; }); return { order: s, rank: r }; }
}
const ONE = v3(1, 1, 1), ZERO = v3(), UP = v3(0, 1, 0), Q4 = new THREE.Matrix4();

/** Ein Minispiel komplett durchführen. Ergebnis auf allen Geräten gleich: {order, rank, points} */
export async function runSpiel(parent, C, o) {
  const s = new Scope(parent), g = new C(s, o); W.scene.add(g.root); noShadow(); mood({}); belt.enabled = C.guertel; leute.anchors = []; leute.f.forEach((f, i) => { leute.anchor(i, null); f.hidden = false; }); rig.seatOn(null); rig.size(1);
  s.onStop(() => { g.weg?.(); for (const h of rig.hands) { h.grab = null; h.pose = null; } leute.dropAll(); leute.body.forEach(b => { b.fn = b.L = b.R = b.H = null; }); rig.walk = null; rig.hideHands = false; belt.enabled = true; dispose(g.root); noShadow(); });
  Batch.fern = C.nah; g.build(); Batch.fern = Infinity; g.stellen(); g.root.updateMatrixWorld(true); if (g.schatten !== false) bakeShadow(W.renderer, g.root, v3(...(g.schatten?.at ?? [0, 0, -3])), g.schatten?.r ?? 14); g._hud(); s.tick(dt => { g._grab(dt); g.immer(dt); }); g.werkzeug?.(); music(C.musik);
  await rig.iris(s, true, 0.5); if (!o.schnell) await g.erklaeren(); else { Spiel.nr = (Spiel.nr ?? 0) + 1; }
  for (let r = 1; r <= C.runden; r++) { if (r > 1) { g.stellen(); g.ruf(`Runde ${r} von ${C.runden}`, 1.4); await s.wait(1.3); } await g.runde(r); if (C.runden > 1) { const { rank } = Spiel.rang(g.players, g.points); for (const i of g.players) g.total[i] += Math.max(0, g.players.length - 1 - rank[i]); g.hud.redraw(); } }
  if (C.runden === 1) g.total = g.points.slice(); const res = { ...Spiel.rang(g.players, g.total), points: g.total.slice() }; await siegerehrung(s, g, res, o); await rig.iris(s, false, 0.4); s.stop(); return res;
}
async function siegerehrung(s, g, res, o) {
  const me = net.mySlot(), win = res.order[0], mine = res.rank[me]; play(mine === 0 ? 'fanfare' : mine === undefined ? 'jubel' : 'ohh', { vol: 0.8 }); leute.body.forEach((b, i) => { b.fn = b.L = b.R = b.H = null; if (res.rank[i] !== undefined) b.gest = res.rank[i] === 0 ? 'jubel' : res.rank[i] === res.order.length - 1 ? 'trauer' : 'ruhe'; });
  const b = new Board(1.15, 0.36 + res.order.length * 0.12, b => { b.text(`${nameOf(win)} gewinnt`, b.w / 2, 0.05, { size: 0.115, font: TITLE, align: 'center', fit: 1 }); res.order.forEach((i, k) => { const y = 0.215 + k * 0.12; b.text(`${res.rank[i] + 1}.`, 0.09, y, { size: 0.08, font: TITLE }); b.text(nameOf(i), 0.2, y, { size: 0.08, font: TITLE, fit: 0.42 }); b.text(`${g.zeig(res.points[i])}${g.constructor.runden > 1 ? ' Rundenpunkte' : ' ' + g.constructor.einheit}`, 0.66, y + 0.024, { size: 0.03, fit: 0.24 }); if (o.preise) b.text(`+${o.preise[res.rank[i]] ?? 0}`, 1.07, y, { size: 0.08, font: TITLE, align: 'right' }); if (i === me) b.rule(0.085, y + 0.092, 0.98, 0.003); }); }), y = rig.yaw;
  b.position.copy(rig.head).add(v3(-Math.sin(y) * 1.7, -0.05, -Math.cos(y) * 1.7)); b.position.y = rig.position.y + 1.5; b.rotation.y = y; b.mesh.material.depthTest = false; b.mesh.renderOrder = 40; W.scene.add(b); s.onStop(() => b.free()); await s.wait(o.schnell ? 1.5 : 5.5); b.free();
}
/** Zuschauer im Halbrund, ruhig stehend */
export function publikum(root, n, R, o = {}) { const parts = [0, 1, 2].map(k => many('publikum' + (k + 1), Math.ceil(n / 3))); for (const p of parts) root.add(p.group); for (let i = 0; i < Math.ceil(n / 3) * 3; i++) { const a = (o.from ?? -1.2) + ((o.to ?? 1.2) - (o.from ?? -1.2)) * (i + 0.5) / n + rand(-0.01, 0.01), q = R + (i % 2) * 0.8; parts[i % 3].set((i / 3) | 0, v3(Math.sin(a) * q, (o.y ?? 0) + (i % 2) * 0.35, -Math.cos(a) * q + (o.z ?? 0)), -a, 0.95 + (i * 7 % 5) * 0.03); } return parts; }
export { THREE, W, v3, clamp, rand, rig, net, leute, nameOf, fx, play, make, many, mood, lamp, U, Label, Board, TITLE, belt };
