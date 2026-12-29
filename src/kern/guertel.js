// Der Gürtel: Links hängt die Zigarettenschachtel, rechts das Feuerzeug, vorn in der Mitte steckt ein Joint. Mit der Greiftaste
// herausziehen, an den Mund, Feuerzeug davor. Ziehen, absetzen, ausatmen. Loslassen mit Schwung schnipst den Stummel weg.
import * as THREE from 'three';
import { W, tick, rand, clamp, v3 } from './welt.js';
import { make } from './modelle.js';
import { fx } from './effekte.js';
import { play } from './ton.js';
import { rig } from './rig.js';
import { trip } from './trip.js';

const PUFFS = 6, LONG = 0.062, JZUG = 3, JLANG = 0.078;
/** Zigarette als Gruppe. stage: 1 kalt, 2 brennt, 3 Stummel; left 0…1 Restlänge */
export function cigModel(stage, left = 1) {
  const g = new THREE.Group(); g.add(make('zigarette')); const p = make('papier'), e = make('glut'); g.add(p, e); g.paper = p; g.ember = e; g.pose = 'kippe';
  g.setLeft = l => { const len = Math.max(0.006, LONG * l); p.position.z = -0.024; p.scale.z = len; e.position.z = -0.024 - len; }; g.setLeft(left); g.brennt = b => { e.visible = b; }; g.brennt(stage >= 2); return g;
}
/** Joint, genauso zu bedienen */
export function jointModel(stage, left = 1) {
  const g = new THREE.Group(); g.add(make('jointfilter')); const p = make('tuete'), e = make('glut'), z = make('zwirbel'); g.add(p, e, z); g.paper = p; g.ember = e; g.pose = 'kippe'; g.joint = true;
  g.setLeft = l => { const len = Math.max(0.008, JLANG * l), r = 0.72 + 0.28 * l; p.position.z = z.position.z = -0.02; p.scale.set(r, r, len); z.position.z -= len; e.position.z = -0.02 - len; e.scale.setScalar(1.6 * r); }; g.setLeft(left); g.brennt = b => { e.visible = b; z.visible = !b; }; g.brennt(stage >= 2); return g;
}
export function lighterModel() { const g = new THREE.Group(); g.add(make('feuerzeug')); const f = make('flamme'); f.position.set(-0.003, 0.043, 0); f.visible = false; g.add(f); g.flame = f; g.pose = 'griff'; return g; }
/** Rauchzeug in den Fingern: Ort und Neigung im Handraum */
export const inFinger = (g, tief = -0.135) => { g.position.set(0, 0.012, tief); g.rotation.set(1.05, 0, 0); return g; };

const ORTE = { kippe: [-0.185, 0, -0.05], feuer: [0.185, 0, -0.05], joint: [0, 0.03, -0.165] };
class Belt {
  constructor() {
    this.enabled = false; this.stage = 0; this.puffs = PUFFS; this.lighter = null; this.exhale = 0; this.waitOut = -1; this.onFlick = null; this.onShow = null; this.pick = {};
    /** Was gerade geraucht wird, je Hand: {art, obj, hand, stage, puffs, max, drag, near, curl} */
    this.rauch = { L: null, R: null };
  }
  init() { this.model = make('guertel'); this.model.visible = false; W.scene.add(this.model); this.halter = make('jointhalter'); this.halter.position.set(0.058, 0.002, -0.148); this.halter.rotation.set(-0.12, Math.PI - 0.35, 0); this.model.add(this.halter); this.vorrat = jointModel(1); this.vorrat.rotation.x = Math.PI / 2; this.vorrat.position.set(0, 0.024, 0); this.vorrat.scale.setScalar(1); this.halter.add(this.vorrat); tick(dt => this.update(dt)); }
  get mouth() { return v3(0, -0.085, -0.085).applyMatrix4(rig.cam.matrixWorld); }
  /** Zigarette, falls eine in der Hand ist */
  get cig() { return this.rauch.L?.obj ?? this.rauch.R?.obj ?? null; }
  /** Gürtelplatz */
  spot(was) { return v3(...ORTE[was]).applyMatrix4(this.model.matrixWorld); }
  frei(was) { return was === 'kippe' ? !this._hat('kippe') : was === 'feuer' ? !this.lighter : trip.bereit && !this._hat('joint'); }
  _hat(art) { return this.rauch.L?.art === art || this.rauch.R?.art === art; }
  update(dt) {
    const m = this.model; m.visible = this.enabled; trip.ruhig = !this.enabled; if (!this.enabled) { if (this.rauch.L || this.rauch.R || this.lighter) this.clear(); return; }
    // Der Gürtel sitzt gut 62 cm unter den Augen und dreht sich träge mit dem Körper.
    const h = rig.head, y = rig.yaw; this.yaw = this.yaw === undefined ? y : this.yaw + Math.atan2(Math.sin(y - this.yaw), Math.cos(y - this.yaw)) * (1 - Math.exp(-5 * dt)); const back = v3(Math.sin(this.yaw), 0, Math.cos(this.yaw)); m.position.copy(h).addScaledVector(back, 0.09); m.position.y = h.y - 0.63; m.rotation.y = this.yaw; m.updateMatrixWorld(true);
    this.vorrat.visible = this.frei('joint');
    for (const hand of [rig.L, rig.R]) {
      const left = hand.side === 'L'; let was = null, dist = 9; for (const o in ORTE) if (this.frei(o)) { const d = hand.palm.distanceTo(this.spot(o)); if (d < dist) { dist = d; was = o; } } if (hand.active && dist < 0.15 && !hand.gadget && !hand.item && hand.wasNear !== was) hand.buzz(0.12, 15); hand.wasNear = dist < 0.15 ? was : null;
      if (!rig.xr) { was = null; for (const [c, o, s] of [['Digit1', 'kippe', true], ['Digit2', 'feuer', false], ['Digit4', 'joint', true]]) { const k = rig.keys.has(c), neu = k && !this.pick[c]; if (s !== left) continue; this.pick[c] = k; if (neu) { if (hand.gadget) this.weg(hand); else if (this.frei(o)) was = o; } } dist = 0; }
      const grab = rig.xr ? hand.gripDown : !!was;
      if (!hand.gadget && grab && !hand.item && !hand.busy && was && dist < (was === 'joint' ? 0.16 : 0.19)) { play('klick', { at: hand.pos, rate: was === 'joint' ? 1.1 : 1.4, vol: 0.5 }); hand.buzz(0.5, 40); if (was === 'feuer') this.takeLighter(hand); else this.nimm(hand, was); }
      else if (hand.gadget && rig.xr && hand.gripUp) this.weg(hand);
    }
    for (const s of ['L', 'R']) if (this.rauch[s]) this.smoke(this.rauch[s], dt); this.breathe(dt);
    if (this.lighter) { const hand = this.lighter.hand, k = Object.values(this.rauch).find(r => r?.stage === 1), tip = k?.obj.ember.getWorldPosition(v3()), fl = this.lighter.flame.getWorldPosition(v3()), auto = k && tip.distanceTo(fl) < 0.13, on = hand.trigger > 0.5 || auto || (!rig.xr); if (on && !this.fire) { play('feuerzeug', { at: hand.pos, vol: 0.7 }); hand.buzz(0.3, 30); fx.sparks(fl, 5, 0.006, 1, 0.5); } this.fire = on; this.lighter.flame.visible = on; const s = 1 + 0.16 * Math.sin(W.t * 27) + 0.09 * Math.sin(W.t * 43); this.lighter.flame.scale.set(1, s, 1); this.lighter.flame.rotation.z = clamp(-hand.vel.x * 0.25, -0.7, 0.7); }
    else this.fire = false;
  }
  weg(hand) { if (this.lighter?.hand === hand) this.dropLighter(hand); else if (this.rauch[hand.side]) this.lass(hand); }
  takeCig(hand) { this.nimm(hand, 'kippe'); }
  nimm(hand, art) {
    const j = art === 'joint'; if (!j && this.stage === 0) { this.stage = 1; this.puffs = PUFFS; }
    const r = { art, hand, stage: j ? 1 : this.stage, puffs: j ? JZUG : this.puffs, max: j ? JZUG : PUFFS, drag: 0, near: false, curl: 0 }; r.obj = inFinger((j ? jointModel : cigModel)(r.stage, r.stage === 3 ? 0 : r.puffs / r.max)); hand.gadget = r.obj; hand.model.haut.add(r.obj); this.rauch[hand.side] = r; this.show(r);
  }
  takeLighter(hand) { const l = lighterModel(), k = hand.side === 'L' ? 1 : -1; l.position.set(0.006 * k, 0.002, -0.013); l.rotation.set(-0.5, Math.PI, 0); l.hand = hand; hand.gadget = l; hand.model.mount.add(l); this.lighter = l; this.onShow?.('feuerzeug', 1); }
  dropLighter(hand) { this.lighter.removeFromParent(); this.lighter = null; hand.gadget = null; this.onShow?.('feuerzeug', 0); }
  lass(hand) {
    const r = this.rauch[hand.side], from = r.obj.getWorldPosition(v3()), weg = r.stage === 3 || (r.art === 'joint' && r.puffs < r.max); r.obj.removeFromParent(); this.rauch[hand.side] = null; hand.gadget = null;
    if (weg) { const v = hand.vel.clone().multiplyScalar(2.4); if (v.length() < 1.6) v.copy(v3(0, 0.25, -1).applyQuaternion(rig.headQuat)).multiplyScalar(4.5); flick(from, v); if (r.art === 'kippe') { this.stage = 0; this.onFlick?.(from, v); } }
    else if (r.art === 'kippe') { this.stage = 1; this.puffs = r.puffs; } // angeraucht zurück in die Schachtel
    this.show(r, 0);
  }
  /** Zustand für die Mitspieler: [links: Stufe (Joint +3), Restlänge, Feuerzeug (1/2 rechts, 3/4 links), Ausatmen + 2 × Augenröte, rechts: Stufe, Restlänge] */
  extra() { const s = r => r ? r.stage + (r.art === 'joint' ? 3 : 0) : 0, l = r => r ? r.puffs / r.max : 1, { L, R } = this.rauch; return [s(L), l(L), this.lighter ? (this.fire ? 2 : 1) + (this.lighter.hand.side === 'L' ? 2 : 0) : 0, (this.exhale > 0 && !(this.waitOut > 0) ? 1 : 0) + 2 * Math.round(trip.rot * 20), s(R), l(R)]; }
  clear() { for (const h of rig.hands) if (h.gadget) { h.gadget.removeFromParent(); h.gadget = null; } for (const r of Object.values(this.rauch)) if (r?.art === 'kippe') { this.stage = r.stage === 3 ? 0 : 1; this.puffs = r.puffs; } this.rauch.L = this.rauch.R = this.lighter = null; this.onShow?.('kippe', 0); }
  show(r, s = r.stage) { this.onShow?.(r.art, s, r.puffs / r.max); }
  smoke(r, dt) {
    const c = r.obj, hand = r.hand, m = this.mouth, j = r.art === 'joint', end = c.getWorldPosition(v3()), tip = c.ember.getWorldPosition(v3()), near = rig.xr ? end.distanceTo(m) < (r.near ? 0.115 : 0.085) : rig.keys.has('Digit3'), g = c.ember.userData.g ??= c.ember.scale.x;
    if (r.stage === 1 && this.lighter && this.fire && tip.distanceTo(this.lighter.flame.getWorldPosition(v3())) < (rig.xr ? 0.085 : 9)) { r.stage = 2; c.brennt(true); play('glut', { at: tip }); hand.buzz(0.4, 90); fx.flash(tip, 0.04); fx.smoke(tip, v3(0, 0.15, 0), 0.03, 1.2); this.show(r); }
    if (r.stage === 2) {
      if (near) { if (!r.drag) play('zug', { at: m, vol: 0.7, rate: j ? 0.8 : 1 }); r.drag += dt; hand.buzz(0.06, 15); c.ember.scale.setScalar(g * (1.25 + 0.15 * Math.sin(r.drag * 26))); }
      else {
        c.ember.scale.setScalar(g);
        if (r.drag > 0.3) {
          this.exhale = clamp(r.drag * (j ? 1.5 : 1), 0.6, j ? 2.6 : 1.7); this.waitOut = j ? 0.8 : 0.35; r.puffs--; if (r.puffs <= 0) r.stage = 3; if (j) trip.zug([1, 0.8, 0.5][Math.max(0, r.puffs)]);
          const a = (r.puffs + 1) / r.max, b = r.puffs / r.max; let t = 0; const off = tick(d => { t += d * 3; c.setLeft(a + (b - a) * Math.min(1, t)); c.ember.userData.g = null; if (t >= 1) off(); }); if (r.stage === 3) play('glut', { at: tip, rate: 0.7, vol: 0.5 }); this.show(r);
        }
        r.drag = 0;
      }
    }
    r.near = near; if (r.stage >= 2) { r.curl -= dt; if (r.curl <= 0) { r.curl = j ? 0.1 : 0.16; fx.smoke(tip, v3(rand(-0.02, 0.02), 0.13, rand(-0.02, 0.02)), j ? 0.024 : 0.016, j ? 2.6 : 2, 0.88, 0.42); } }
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
