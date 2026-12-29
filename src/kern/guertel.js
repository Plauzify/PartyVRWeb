// Der Gürtel: Links hängt die Zigarettenschachtel, rechts das Feuerzeug. Mit der Greiftaste herausziehen,
// Zigarette an den Mund, Feuerzeug davor. Ziehen, absetzen, ausatmen. Loslassen mit Schwung schnipst den Stummel weg.
import * as THREE from 'three';
import { W, tick, rand, clamp, damp, v3 } from './welt.js';
import { make } from './modelle.js';
import { fx } from './effekte.js';
import { play } from './ton.js';
import { rig } from './rig.js';

const PUFFS = 6, LONG = 0.062;
/** Zigarette als Gruppe. stage: 1 kalt, 2 brennt, 3 Stummel; left 0…1 Restlänge */
export function cigModel(stage, left = 1) {
  const g = new THREE.Group(); g.add(make('zigarette')); const p = make('papier'), e = make('glut'); g.add(p, e); g.paper = p; g.ember = e; g.pose = 'kippe';
  g.setLeft = l => { const len = Math.max(0.006, LONG * l); p.position.z = -0.024; p.scale.z = len; e.position.z = -0.024 - len; }; g.setLeft(left); e.visible = stage >= 2; return g;
}
export function lighterModel() { const g = new THREE.Group(); g.add(make('feuerzeug')); const f = make('flamme'); f.position.set(-0.003, 0.043, 0); f.visible = false; g.add(f); g.flame = f; g.pose = 'griff'; return g; }

class Belt {
  constructor() { this.enabled = false; this.stage = 0; this.puffs = PUFFS; this.cig = null; this.lighter = null; this.drag = 0; this.exhale = 0; this.waitOut = -1; this.near = false; this.onFlick = null; this.onShow = null; this.curl = 0; }
  init() { this.model = make('guertel'); this.model.visible = false; W.scene.add(this.model); this.pack = null; tick(dt => this.update(dt)); }
  get mouth() { return v3(0, -0.085, -0.085).applyMatrix4(rig.cam.matrixWorld); }
  /** Gürtelplatz: side L oder R */
  spot(side) { return v3(side === 'L' ? -0.185 : 0.185, 0, -0.05).applyMatrix4(this.model.matrixWorld); }
  update(dt) {
    const m = this.model; m.visible = this.enabled; if (!this.enabled) { if (this.cig || this.lighter) this.clear(); return; }
    // Der Gürtel sitzt gut 62 cm unter den Augen und dreht sich träge mit dem Körper.
    const h = rig.head, y = rig.yaw; this.yaw = this.yaw === undefined ? y : this.yaw + Math.atan2(Math.sin(y - this.yaw), Math.cos(y - this.yaw)) * (1 - Math.exp(-5 * dt)); const back = v3(Math.sin(this.yaw), 0, Math.cos(this.yaw)); m.position.copy(h).addScaledVector(back, 0.09); m.position.y = h.y - 0.63; m.rotation.y = this.yaw; m.updateMatrixWorld(true);
    for (const hand of [rig.L, rig.R]) {
      const left = hand.side === 'L', dist = hand.palm.distanceTo(this.spot(hand.side)); if (hand.active && dist < 0.15 && !hand.gadget && !hand.item && !hand.wasNear) hand.buzz(0.12, 15); hand.wasNear = dist < 0.15;
      const key = !rig.xr && rig.keys.has(left ? 'Digit1' : 'Digit2'), grab = rig.xr ? hand.gripDown : key && !hand.keyWas, drop = rig.xr ? hand.gripUp : key && !hand.keyWas; hand.keyWas = key;
      if (!hand.gadget && grab && !hand.item && !hand.busy && (dist < 0.19 || !rig.xr)) { play('klick', { at: hand.pos, rate: 1.4, vol: 0.5 }); hand.buzz(0.5, 40); if (left) this.takeCig(hand); else this.takeLighter(hand); }
      else if (hand.gadget && drop) left ? this.dropCig(hand) : this.dropLighter(hand);
    }
    if (this.cig) this.smoke(dt); this.breathe(dt);
    if (this.lighter) { const hand = rig.R, tip = this.cig?.ember.getWorldPosition(v3()), fl = this.lighter.flame.getWorldPosition(v3()), auto = this.cig && this.stage === 1 && tip.distanceTo(fl) < 0.13, on = hand.trigger > 0.5 || auto || (!rig.xr); if (on && !this.fire) { play('feuerzeug', { at: hand.pos, vol: 0.7 }); hand.buzz(0.3, 30); fx.sparks(fl, 5, 0.006, 1, 0.5); } this.fire = on; this.lighter.flame.visible = on; const s = 1 + 0.16 * Math.sin(W.t * 27) + 0.09 * Math.sin(W.t * 43); this.lighter.flame.scale.set(1, s, 1); this.lighter.flame.rotation.z = clamp(-hand.vel.x * 0.25, -0.7, 0.7); }
    else this.fire = false;
  }
  takeCig(hand) { if (this.stage === 0) { this.stage = 1; this.puffs = PUFFS; } const c = cigModel(this.stage, this.stage === 3 ? 0 : this.puffs / PUFFS); c.position.set(0.0, 0.012, -0.135); c.rotation.set(1.05, 0, 0); hand.gadget = c; hand.model.add(c); this.cig = c; this.show(); }
  takeLighter(hand) { const l = lighterModel(); l.position.set(-0.006, 0.002, -0.075); l.rotation.set(-0.5, Math.PI, 0); hand.gadget = l; hand.model.add(l); this.lighter = l; this.onShow?.('feuerzeug', 1); }
  dropLighter(hand) { this.lighter.removeFromParent(); this.lighter = null; hand.gadget = null; this.onShow?.('feuerzeug', 0); }
  dropCig(hand) {
    const from = this.cig.getWorldPosition(v3()), burnt = this.stage === 3; this.cig.removeFromParent(); this.cig = null; hand.gadget = null; this.drag = 0; this.near = false;
    if (burnt) { this.stage = 0; const v = hand.vel.clone().multiplyScalar(2.4); if (v.length() < 1.6) v.copy(v3(0, 0.25, -1).applyQuaternion(rig.headQuat)).multiplyScalar(4.5); flick(from, v); this.onFlick?.(from, v); }
    else if (this.stage === 2) this.stage = 1; // angeraucht zurück in die Schachtel
    this.show(0);
  }
  /** Zustand für die Mitspieler: [Stufe, Restlänge, Feuerzeug 0/1/2, atmet aus] */
  extra() { return [this.cig ? this.stage : 0, this.puffs / PUFFS, this.lighter ? (this.fire ? 2 : 1) : 0, this.exhale > 0 && !(this.waitOut > 0) ? 1 : 0]; }
  clear() { for (const h of rig.hands) if (h.gadget) { h.gadget.removeFromParent(); h.gadget = null; } this.cig = this.lighter = null; this.drag = 0; if (this.stage === 2) this.stage = 1; if (this.stage === 3) this.stage = 0; this.show(0); }
  show(s = this.stage) { this.onShow?.('kippe', s, this.puffs / PUFFS); }
  smoke(dt) {
    const c = this.cig, hand = rig.L, m = this.mouth, end = c.getWorldPosition(v3()), tip = c.ember.getWorldPosition(v3()), near = rig.xr ? end.distanceTo(m) < (this.near ? 0.115 : 0.085) : rig.keys.has('Digit3');
    // Am Mund richtet sich die Zigarette nach vorn aus.
    if (this.stage === 1 && this.lighter && this.fire && tip.distanceTo(this.lighter.flame.getWorldPosition(v3())) < (rig.xr ? 0.085 : 9)) { this.stage = 2; c.ember.visible = true; play('glut', { at: tip }); hand.buzz(0.4, 90); fx.flash(tip, 0.04); fx.smoke(tip, v3(0, 0.15, 0), 0.03, 1.2); this.show(); }
    if (this.stage === 2) {
      if (near) { if (!this.drag) play('zug', { at: m, vol: 0.7 }); this.drag += dt; hand.buzz(0.06, 15); c.ember.scale.setScalar(1.25 + 0.15 * Math.sin(this.drag * 26)); }
      else { c.ember.scale.setScalar(1); if (this.drag > 0.3) { this.exhale = clamp(this.drag, 0.6, 1.7); this.waitOut = 0.35; this.puffs--; if (this.puffs <= 0) this.stage = 3; const a = (this.puffs + 1) / PUFFS, b = this.puffs / PUFFS; let t = 0; const off = tick(d => { t += d * 3; c.setLeft(a + (b - a) * Math.min(1, t)); if (t >= 1) off(); }); if (this.stage === 3) play('glut', { at: tip, rate: 0.7, vol: 0.5 }); this.show(); } this.drag = 0; }
    }
    this.near = near; if (this.stage >= 2) { this.curl -= dt; if (this.curl <= 0) { this.curl = 0.16; fx.smoke(tip, v3(rand(-0.02, 0.02), 0.13, rand(-0.02, 0.02)), 0.016, 2, 0.88, 0.42); } }
  }
  breathe(dt) {
    if (this.waitOut > 0) { this.waitOut -= dt; if (this.waitOut <= 0) { play('pust', { at: this.mouth, vol: 0.6 }); this.onShow?.('pust', this.exhale); } return; }
    if (this.exhale > 0) { this.exhale -= dt; this.puffT = (this.puffT ?? 0) - dt; if (this.puffT <= 0) { this.puffT = 0.045; breath(this.mouth, v3(0, -0.12, -1).applyQuaternion(rig.headQuat)); } }
  }
}
export function breath(p, d, s = 1) { fx.smoke(p, d.clone().add(v3(rand(-0.14, 0.14), rand(-0.1, 0.12), rand(-0.14, 0.14))).multiplyScalar(rand(0.55, 0.95) * s), 0.075 * s, 1.7, 0.93, 0.5); }
/** Glühender Stummel im Flug */
export function flick(from, v, floor = 0, onEnd = null) { const m = make('stummel'); m.position.copy(from); W.scene.add(m); const p = v.clone(); let t = 0; const off = tick(dt => { t += dt; p.y -= 9.8 * dt; m.position.addScaledVector(p, dt); m.rotation.x += dt * 22; m.rotation.y += dt * 9; if (Math.random() < 0.5) fx.smoke(m.position, v3(0, 0.05, 0), 0.02, 0.6, 0.85, 0.4); const done = onEnd?.step?.(m.position, dt); if (done || m.position.y < floor || t > 5) { off(); fx.sparks(m.position, 7, 0.016, 1, 0.9); m.removeFromParent(); } }); }
export const belt = new Belt();
