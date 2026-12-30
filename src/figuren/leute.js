// Alle Mitspieler in der Welt. Die eigene Haltung geht 20-mal je Sekunde an die anderen, ihre kommen geglättet zurück.
// Bots bewegt nur der Gastgeber, ihre Haltungen laufen über denselben Weg.
import * as THREE from 'three';
import { W, tick, v3, damp, wrap, rand } from '../kern/welt.js';
import { rig } from '../kern/rig.js';
import { net } from '../netz/netz.js';
import { voice } from '../netz/stimme.js';
import { belt, cigModel, jointModel, inFinger, lighterModel, breath, entpacke } from '../kern/guertel.js';
import { trip } from '../kern/trip.js';
import { fx } from '../kern/effekte.js';
import { Label } from '../kern/text.js';
import { Figur, GEST, WHO } from './figur.js';

const M = new THREE.Matrix4(), R = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), ORIGIN = new THREE.Vector3(), FWD = new THREE.Vector3(0, 0, 1), ROLL = new THREE.Quaternion();
export const nameOf = i => { const s = net.slots[i]; return !s ? '' : s.bot ? WHO[s.who].name : s.name || WHO[s.who].name; };

class Leute {
  constructor() { this.f = []; this.body = []; this.anchors = []; this.showNames = true; this.root = null; }
  init() { this.root = new THREE.Group(); W.scene.add(this.root); tick(dt => this.update(dt)); }
  /** Figuren an die Plätze anpassen. Unveränderte bleiben stehen. */
  sync() {
    net.slots.forEach((s, i) => {
      if (this.f[i]?.who === s.who) return; this.f[i]?.removeFromParent(); const f = new Figur(s.who); f.tag = new Label(nameOf(i), { size: 0.13, bill: true }); f.tag.position.y = 2.12; f.add(f.tag); this.f[i] = f; this.root.add(f);
      this.body[i] ??= { pos: v3(), yaw: 0, gest: 'ruhe', fn: null, sit: false, t: rand(0, 20) };
    });
    while (this.f.length > net.slots.length) { this.f.pop().removeFromParent(); this.body.length = this.f.length; } this.teams(net.rules.teams ? net.teams() : null);
  }
  /** Platz auf ein bewegtes Ding setzen: Haltungen gelten dann in dessen Raum */
  anchor(i, obj) { this.anchors[i] = obj; const f = this.f[i]; if (f) { (obj ?? this.root).add(f); f.snap = true; } if (this.body[i]) { this.body[i].pos.set(0, 0, 0); this.body[i].yaw = 0; } }
  /** Bot hinstellen (tut nur beim Gastgeber etwas) */
  put(i, pos, yaw = 0, o = {}) { const b = this.body[i]; if (!b) return; b.pos.copy(pos); b.yaw = yaw; b.sit = o.sit ?? false; b.gest = o.gest ?? 'ruhe'; b.fn = o.fn ?? null; b.L = b.R = b.H = null; b.speed = 13; if (this.f[i]) this.f[i].snap = true; }
  /** Namensschilder nach Teams: mein Partner hell, Gegner dunkel mit weißem Rand. null hebt es auf. */
  teams(T, form = 'team') { const me = net.mySlot(), mein = T?.findIndex(t => t.includes(me)); net.slots.forEach((_, i) => { const f = this.f[i]; if (!f?.tag) return; const t = T ? T.findIndex(x => x.includes(i)) : -1, eigen = t === mein, l = f.tag; const neu = t < 0 || eigen ? [0.95, 0.04] : [0.05, 0.96]; if (l.o.tone !== neu[0]) { l.o.tone = neu[0]; l.o.edge = neu[1]; l.text = null; } l.set(nameOf(i) + (t < 0 || i === me ? '' : eigen ? '\nmit dir' : form === 'team' && T.length > 2 ? '\n' + ['Krähen', 'Ratten', 'Wölfe', 'Spinnen'][t] : '\ngegen dich')); }); }
  gest(i, g) { if (this.body[i]) this.body[i].gest = g; }
  all(g) { for (const b of this.body) b.gest = g; }
  /** Kopf und Hände in Weltkoordinaten, egal wer den Platz steuert */
  head(i, out = v3()) { if (i === net.mySlot() && !net.auto) return out.copy(rig.head); const f = this.f[i]; return f ? f.localToWorld(out.copy(f.head.p)) : out; }
  handAt(i, side, out = v3()) { if (i === net.mySlot() && !net.auto) return out.copy(rig[side].palm); const f = this.f[i]; return f.localToWorld(out.set(0, -0.012, -0.062).applyQuaternion(f.hand[side].q).add(f.hand[side].p)); }
  /** Gegenstand in die Hand geben, für mich in die echte Hand */
  hold(i, side, make, pose = 'griff') { if (i === net.mySlot()) rig[side].hold(make ? make() : null, pose); if (this.f[i]) this.f[i].hold(side, make ? make() : null, pose); }
  dropAll() { for (const h of rig.hands) { h.hold(null); h.pose = null; } this.f.forEach(f => { f.hold('L', null); f.hold('R', null); }); }

  update(dt) {
    const me = net.mySlot(), send = (this.wait = (this.wait ?? 0) - dt) <= 0; if (send) this.wait = Math.max(this.wait + 0.05, 0); this.root.updateMatrixWorld();
    this.f.forEach((f, i) => {
      const s = net.slots[i], b = this.body[i], own = i === me && !net.auto; if (!s) return;
      if (own) this._me(f, i); else if (net.isBot(i)) { b.t += dt; (GEST[b.gest] ?? GEST.ruhe)(f, b.t, i * 1.7); if (b.sit) this._sit(f, b); b.fn?.(f, dt, b); this._goal(f, b, dt); f.position.copy(b.pos); f.rotation.y = b.yaw; f.sit = b.sit; f.extra = b.extra ?? null; } else this._net(f, i, dt);
      f.visible = (!own || !!f.showMe) && !f.hidden && !(net.auto && i === me && net.slots.length > 1 && !this.zeigMich); f.tag.visible = this.showNames && !own; f.tag.position.y = f.head.p.y + 0.42;
      if (send && net.active && (own || net.isBot(i))) net.sendPose(i, { pos: f.position, yaw: f.rotation.y, head: f.head.p, headQ: f.head.q, L: f.hand.L.p, LQ: f.hand.L.q, R: f.hand.R.p, RQ: f.hand.R.q, pl: f.hand.L.pose, pr: f.hand.R.pose, sit: f.sit, extra: f.extra });
      if (!s.bot && !own) f.voice = voice.place(s.owner, this.head(i, P)); else if (s.bot) f.voice = b.talk > 0 ? 0.3 + 0.3 * Math.sin((b.talk -= dt) * 31) : 0;
      if (f.visible) { this._smoke(f, dt); f.update(dt); } else { f.last.setFromMatrixPosition(f.matrixWorld); }
    });
  }
  /** Vorgaben für Bots: b.H {x, y, z, yaw, pitch, roll} versetzt den Kopf, b.L/b.R {p, d, pose, up} führt eine Hand zu einem Weltort */
  _goal(f, b, dt) {
    const e = 1 - Math.exp(-(b.speed ?? 13) * dt), H = b.H, s = b.soft ??= { H: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0 }, L: { p: f.hand.L.p.clone(), q: f.hand.L.q.clone() }, R: { p: f.hand.R.p.clone(), q: f.hand.R.q.clone() } };
    for (const k in s.H) s.H[k] += ((H?.[k] ?? 0) - s.H[k]) * e; f.head.p.x += s.H.x; f.head.p.y += s.H.y; f.head.p.z += s.H.z; if (H) f.head.q.setFromEuler(new THREE.Euler(s.H.pitch, s.H.yaw, s.H.roll, 'YXZ'));
    if (b.L || b.R) { const m = 1 / f.scale.x, c = Math.cos(b.yaw), n = Math.sin(b.yaw); for (const k of ['L', 'R']) { const g = b[k], h = f.hand[k], t = s[k]; if (g) { const x = g.p.x - b.pos.x, y = g.p.y - b.pos.y, z = g.p.z - b.pos.z; P.set(x * c - z * n, y, x * n + z * c).multiplyScalar(m); t.p.lerp(P, e); if (g.d) { P.set(g.d.x * c - g.d.z * n, g.d.y, g.d.x * n + g.d.z * c); R.lookAt(ORIGIN, P, g.up ?? UP); Q.setFromRotationMatrix(R); if (g.roll) Q.multiply(ROLL.setFromAxisAngle(FWD, g.roll)); t.q.slerp(Q, e); } if (g.pose) h.pose = g.pose; } else { t.p.lerp(h.p, e); t.q.slerp(h.q, e); } } } else { s.L.p.lerp(f.hand.L.p, e); s.L.q.slerp(f.hand.L.q, e); s.R.p.lerp(f.hand.R.p, e); s.R.q.slerp(f.hand.R.q, e); }
    for (const k of ['L', 'R']) { f.hand[k].p.copy(s[k].p); f.hand[k].q.copy(s[k].q); if (!b[k] && H) f.hand[k].p.y += s.H.y; }
  }
  _sit(f) { f.head.p.y = 1.2 + (f.head.p.y - 1.6); f.hand.L.p.set(-0.2, 0.92, -0.42); f.hand.R.p.set(0.2, 0.92, -0.42); for (const n of ['L', 'R']) { f.hand[n].q.setFromEuler(new THREE.Euler(-0.2, 0, n === 'L' ? 0.2 : -0.2)); f.hand[n].pose = 'griff'; } }
  /** Eigene Haltung aus der Brille in den Raum des Platzes rechnen */
  _me(f, i) {
    const a = this.anchors[i]; M.copy((a ?? this.root).matrixWorld).invert(); const h = P.copy(rig.head), k = 1 / rig.scale.x; let base;
    if (a && rig.seatT) { // Im Wagen zählt die Haltung relativ zum Sitz, auch wenn ich gerade als Riese zuschaue
      M.copy(rig.matrixWorld).invert().premultiply(rig.seatT); Q.setFromRotationMatrix(R.extractRotation(M)); f.position.set(0, 0, 0); f.rotation.y = 0; f.head.p.copy(h).applyMatrix4(M); f.head.q.copy(Q).multiply(rig.headQuat); for (const x of rig.hands) { const t = f.hand[x.side]; t.p.copy(x.pos).applyMatrix4(M); t.q.copy(Q).multiply(x.quat); t.pose = x.model.pose; } f.sit = !f.stehen;
    } else { base = v3(h.x, rig.position.y, h.z); f.position.copy(base); f.rotation.y = 0; f.head.p.copy(h).sub(base).multiplyScalar(k); f.head.q.copy(rig.headQuat); for (const x of rig.hands) { const t = f.hand[x.side]; t.p.copy(x.pos).sub(base).multiplyScalar(k); t.q.copy(x.quat); t.pose = x.model.pose; } f.sit = false; }
    f.extra = this.mehr ? [...belt.extra(), ...this.mehr()] : belt.extra();
  }
  _net(f, i, dt) {
    const p = net.poses.get(i); if (!p) return; const k = f.snap || P.set(...p.pos).distanceTo(f.position) > 3 ? 1e3 : 15; f.snap = false; const e = 1 - Math.exp(-k * dt); P.set(...p.pos); f.position.lerp(P, e); f.rotation.y += wrap(p.yaw - f.rotation.y) * e; f.head.p.lerp(P.set(...p.head), e); f.head.q.slerp(Q.set(...p.headQ), e);
    for (const n of ['L', 'R']) { const h = f.hand[n]; h.p.lerp(P.set(...p[n]), e); h.q.slerp(Q.set(...p[n + 'Q']), e); } f.hand.L.pose = p.pl; f.hand.R.pose = p.pr; f.sit = p.sit; f.extra = p.extra;
  }
  /** Rauchzeug und Augen der anderen: Zustand steckt in den Zusatzwerten der Haltung (belt.extra) */
  _smoke(f, dt) {
    const x = f.extra ?? [0, 1, 0, 0, 0, 1], li = Math.round(x[2] ?? 0), R = f.rauch ??= { L: null, R: null }, wer = this.f.indexOf(f); if (trip.k && wer !== net.mySlot()) trip.koepfe.push(this.head(wer, f.kopfOrt ??= v3())); // im Rausch gehen von den Mitspielern Muster aus
    for (const [n, a, b] of [['L', 0, 1], ['R', 4, 5]]) {
      const st = Math.round(x[a] ?? 0), { rest, asche, zug } = entpacke(x[b] ?? 1), j = st > 3, s = j ? st - 3 : st; let r = R[n];
      if ((r?.st ?? 0) !== st) { if (r && !(st && (r.st > 3) === j)) { f.hold(n, null); r = R[n] = null; } if (st && !r) { const c = inFinger((j ? jointModel : cigModel)(s, s === 3 ? 0 : rest), n, true); c.glimm.netz = true; f.hold(n, c, 'kippe'); r = R[n] = { c }; } if (r) { r.st = st; r.c.brennt(s >= 2); if (s === 3) r.c.glimm.ende(); } }
      if (r) { const g = r.c.glimm; r.c.setLeft(s === 3 ? 0 : rest); r.c.zug = zug; if (s >= 2) { if (asche < g.asche - 0.003) g.fall(); else if (asche > g.asche) g.asche += Math.min(asche - g.asche, dt * 0.004); } } // Glut, Faden und fallende Asche macht glimm.js selbst
    }
    if ((f.lit ?? 0) !== li) { const n = li > 2 ? 'L' : 'R'; if (f.fire && (!li || f.fire.n !== n)) { f.hold(f.fire.n, null); f.fire = null; } if (li && !f.fire) { f.fire = lighterModel(); f.fire.n = n; f.fire.position.set(n === 'L' ? 0.006 : -0.006, 0.002, -0.015); f.fire.rotation.set(-0.5, Math.PI, 0); f.hold(n, f.fire); } if (f.fire) f.fire.flame.visible = li % 2 === 0; f.lit = li; }
    const z = Math.round(x[3] ?? 0); f.rot = Math.floor(z / 2) / 20;
    if (z % 2) { f.puff = (f.puff ?? 0) - dt; if (f.puff <= 0) { f.puff = 0.06; const q = f.getWorldQuaternion(Q).multiply(f.head.q).clone(); breath(this.head(this.f.indexOf(f)).add(v3(0, -0.1, -0.1).applyQuaternion(q)), v3(0, -0.12, -1).applyQuaternion(q)); } }
  }
}
export const leute = new Leute();
void damp;
