// Eine Figur in der Welt: folgt Kopf und Händen eines Spielers (oder Bots) und rechnet den Rest des Körpers selbst.
// Figurenraum: Füße im Ursprung, vorn ist -z, Augenhöhe 1,6 m.
import * as THREE from 'three';
import { skinned } from '../kern/modelle.js';
import { Fingers, POSE_LIST } from '../kern/hand.js';
import { W, clamp, damp, wrap, rand, v3 } from '../kern/welt.js';

export const WHO = [
  { id: 'ratte', name: 'Ratzfatz', about: 'Kam aus dem Gully und blieb zum Fressen', voice: 1.05 }, { id: 'metzger', name: 'Metzger Grunz', about: 'Das Beil steckt schon länger im Kopf', voice: 0.62 },
  { id: 'doktor', name: 'Doktor Krähe', about: 'Die Behandlung tut nur ihm nicht weh', voice: 1.3 }, { id: 'karl', name: 'Klapper-Karl', about: 'Seit 1931 tot und immer noch dabei', voice: 0.9 },
  { id: 'baer', name: 'Fetzenbär', about: 'Wurde einmal zu oft gewaschen', voice: 0.75 }, { id: 'clown', name: 'Pippo Pestbeule', about: 'Lacht zuletzt und dann zu lange', voice: 1.5 },
  { id: 'graf', name: 'Graf Reißer', about: 'Beißt erst, bellt dann', voice: 0.55 }, { id: 'glubsch', name: 'Glubsch', about: 'Trägt das Hirn an der frischen Luft', voice: 1.15 },
];
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), FLIP = new THREE.Quaternion().setFromAxisAngle(Y, Math.PI);
const a = v3(), b = v3(), c = v3(), d = v3(), e = v3(), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion();
const basis = (dir, pole, out) => { a.copy(dir).normalize(); b.copy(pole).addScaledVector(a, -pole.dot(a)).normalize(); c.crossVectors(a, b); return out.makeBasis(a, b, c); };
const EYEOFF = v3(0, 0.135, 0.075), S = 0.707107;

export class Figur extends THREE.Group {
  constructor(who, o = {}) {
    super(); this.who = who; const id = typeof who === 'number' ? WHO[who].id : who; this.sk = skinned(id, { shadow: o.shadow ?? true }); this.inner = this.sk.group; this.inner.quaternion.copy(FLIP); this.add(this.inner); this.bn = this.sk.bones;
    this.head = { p: v3(0, 1.6, 0), q: new THREE.Quaternion() }; this.hand = { L: this._hand(-1), R: this._hand(1) }; this.sit = false; this.floor = 0; this.bodyYaw = 0; this.phase = rand(0, 6); this.last = v3(); this.vel = v3(); this.voice = 0; this.jaw = 0; this.blink = rand(1, 4); this.look = null; this.acts = null; this.hips = v3(0, 0.93, 0); this.air = 0; this.dead = 0;
    this.rest = {}; for (const [n, B] of Object.entries(this.bn)) this.rest[n] = B.userData.rest;
    this.len = { arm: this.rest.armL.distanceTo(this.rest.foreL), fore: this.rest.foreL.distanceTo(this.rest.handL), leg: this.rest.legL.distanceTo(this.rest.shinL), shin: this.rest.shinL.distanceTo(this.rest.footL), spine: this.rest.neck.y - this.rest.hips.y };
    this.mats = {}; for (const [n, s, k, l] of [['L', 1, 'arm', 'fore'], ['R', -1, 'arm', 'fore']]) { m1.makeBasis(a.set(s * S, -S, 0).clone(), v3(0, 0, -1), new THREE.Vector3().crossVectors(v3(s * S, -S, 0), v3(0, 0, -1))); this.mats['arm' + n] = m1.clone().invert(); const F = new THREE.Matrix4().makeBasis(v3(0, 0, s), v3(s * S, S, 0), v3(-s * S, S, 0)); this.mats['hand' + n] = new THREE.Quaternion().setFromRotationMatrix(F).invert(); this.hand[n].fingers = new Fingers(this.bn, (i, j) => `f${n}${i}${j ? 'b' : 'a'}`, new THREE.Quaternion().setFromRotationMatrix(F), -s); }
    basis(v3(0, -1, 0), v3(0, 0, 1), m1); this.mats.leg = m1.clone().invert(); this.inv = {}; this.feet = { L: { p: v3(-0.09, 0, 0), t: 1 }, R: { p: v3(0.09, 0, 0), t: 1 } };
  }
  _hand(s) { return { p: v3(0.26 * s, 0.98, -0.16), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.5, 0, 0)), pose: 'offen', item: null }; }
  /** Haltung übernehmen: alles relativ zum Figurenraum */
  setPose(head, hq, L, Lq, R, Rq, pl = 'offen', pr = 'offen') { this.head.p.copy(head); this.head.q.copy(hq); this.hand.L.p.copy(L); this.hand.L.q.copy(Lq); this.hand.R.p.copy(R); this.hand.R.q.copy(Rq); this.hand.L.pose = pl; this.hand.R.pose = pr; }
  /** Gegenstand in die Hand der Figur legen (oder null) */
  hold(side, obj, pose = 'griff') { const h = this.hand[side]; h.item?.removeFromParent(); h.item = obj; h.itemPose = pose; if (obj) { const g = new THREE.Group(); g.quaternion.copy(this.mats['hand' + side]).invert(); obj.position.add(v3(0, -0.004, -0.062)); g.add(obj); this.bn['hand' + side].add(g); h.item = g; } }
  /** Welt-Ort eines Knochens */
  at(name, out = v3()) { return this.bn[name].getWorldPosition(out); }
  get center() { return this.at('chest'); }

  _world(name) { const p = this.bn[name].parent; return this.inv[p.name] ?? new THREE.Quaternion(); }
  _set(name, q) { const B = this.bn[name], pw = B.parent.isBone ? this.wq[B.parent.name] : null; if (pw) B.quaternion.copy(q1.copy(pw).invert()).multiply(q); else B.quaternion.copy(q); (this.wq[name] ??= new THREE.Quaternion()).copy(q); }
  /** Zwei Gelenke von root zum Ziel. rp: Wurzelort, Ergebnis: Drehungen setzen */
  _limb(n1, n2, rp, target, l1, l2, pole, restInv) {
    d.copy(target).sub(rp); let D = d.length(); const max = (l1 + l2) * 0.998; if (D > max) { d.multiplyScalar(max / D); D = max; } if (D < 0.05) D = 0.05; const dir = d.clone().normalize();
    const A = Math.acos(clamp((l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), -1, 1)), po = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize(), k = dir.clone().multiplyScalar(Math.cos(A) * l1).addScaledVector(po, Math.sin(A) * l1), u = k.clone(), f = d.clone().sub(k), back = po.clone().negate();
    basis(u, n1.startsWith('leg') ? po : back, m2).multiply(restInv); this._set(n1, q2.setFromRotationMatrix(m2)); basis(f, n1.startsWith('leg') ? po : back, m2).multiply(restInv); this._set(n2, q2.setFromRotationMatrix(m2)); return rp.clone().add(k).add(f);
  }

  update(dt) {
    if (this.acts) this.acts(dt); this.updateWorldMatrix(true, false); this.wq = this.wq ?? {}; const B = this.bn, fl = p => v3(-p.x, p.y, -p.z);
    // Tempo der Figur in der Welt, daraus der Gang
    a.setFromMatrixPosition(this.matrixWorld); if (dt > 0) { b.copy(a).sub(this.last).divideScalar(dt); if (b.length() < 14) this.vel.lerp(b, 1 - Math.exp(-10 * dt)); } this.last.copy(a);
    const Hq = q1.copy(FLIP).multiply(this.head.q).multiply(FLIP).clone(), eye = fl(this.head.p), headAt = eye.clone().sub(EYEOFF.clone().applyQuaternion(Hq)), fwd = Z.clone().applyQuaternion(Hq); if (Math.abs(fwd.y) > 0.92) fwd.copy(Y).applyQuaternion(Hq).multiplyScalar(-Math.sign(fwd.y));
    const hy = Math.atan2(fwd.x, fwd.z), dy = wrap(hy - this.bodyYaw), slack = this.sit ? 1.0 : 0.35; if (this.sit) this.bodyYaw = clamp(hy, -0.5, 0.5); else if (Math.abs(dy) > slack) this.bodyYaw = wrap(this.bodyYaw + (dy - Math.sign(dy) * slack) * (1 - Math.exp(-9 * dt)));
    const yq = new THREE.Quaternion().setFromAxisAngle(Y, this.bodyYaw), neck = headAt.clone().add(v3(0, -0.08, -0.005).applyQuaternion(Hq.clone().slerp(yq, 0.5)));
    // Hüfte unter dem Hals, bei gebeugter Haltung lehnt der Rücken nach vorn
    const crouch = clamp((1.42 - neck.y) / 0.8), lean = this.sit ? 0.06 : 0.04 + crouch * 0.75, up = v3(0, Math.cos(lean), Math.sin(lean)).applyQuaternion(yq), L = this.len, hip = neck.clone().addScaledVector(up, -L.spine);
    if (this.sit) { hip.set(neck.x * 0.4, Math.min(hip.y, neck.y - 0.44), neck.z * 0.5 - 0.02); up.copy(neck).sub(hip).normalize(); } if (hip.y < 0.2) hip.y = 0.2;
    this.hips.copy(hip); B.hips.position.copy(hip); const tilt = new THREE.Quaternion().setFromUnitVectors(Y, up), full = tilt.clone().multiply(yq); this._set('hips', yq.clone().slerp(full, this.sit ? 0.2 : 0.45)); this._set('spine', full.clone().slerp(yq, 0.15)); 
    const hands = { L: fl(this.hand.L.p), R: fl(this.hand.R.p) }, tw = clamp((hands.L.clone().sub(hands.R).applyQuaternion(yq.clone().invert()).z) * -0.7, -0.5, 0.5); this._set('chest', full.clone().multiply(q2.setFromAxisAngle(Y, tw))); this._set('neck', full.clone().slerp(Hq, 0.5)); this._set('head', Hq);
    // Hals genau treffen: Rest über die Hüfte ausgleichen
    const wp = n => { const p = this.rest[n]; let P = B[n].parent; if (!P.isBone) return B[n].position.clone(); return wp(P.name).add(p.clone().sub(this.rest[P.name]).applyQuaternion(this.wq[P.name])); }; const err = headAt.clone().sub(wp('head')); B.hips.position.add(err); if (this.sit) { /* Kopf bleibt führend */ }
    // Arme
    for (const [n, s] of [['L', 1], ['R', -1]]) { const h = this.hand[n], wq = q1.copy(FLIP).multiply(h.q).multiply(FLIP).clone(), wrist = hands[n], sh = wp('arm' + n), pole = v3(s * 0.55, -0.75, -0.5).applyQuaternion(yq); this._limb('arm' + n, 'fore' + n, sh, wrist, L.arm, L.fore, pole, this.mats['arm' + n]); this._set('hand' + n, q2.copy(FLIP).multiply(h.q).multiply(this.mats['hand' + n]).normalize()); h.fingers.update(h.item ? h.itemPose : h.pose, dt); }
    this._legs(dt, wp, yq);
    // Gesicht
    this.blink -= dt; const bl = this.blink < 0.1 ? 0.08 : 1; if (this.blink < 0) this.blink = rand(1.6, 5); this.jaw = damp(this.jaw, clamp(this.voice * 1.6), 22, dt); B.jaw.quaternion.setFromAxisAngle(X, this.jaw * 0.42 + (this.dead ? 0.5 : 0));
    let ex = 0, ey = 0; if (this.look) { c.copy(this.look).applyMatrix4(m1.copy(this.matrixWorld).invert()); c.set(-c.x, c.y, -c.z).sub(eye).applyQuaternion(q1.copy(Hq).invert()); if (c.z > 0) { ex = clamp(Math.atan2(c.x, c.z), -0.5, 0.5); ey = clamp(Math.atan2(c.y, c.z), -0.35, 0.35); } } for (const n of ['eyeL', 'eyeR']) { B[n].scale.y = damp(B[n].scale.y, bl, 40, dt); B[n].quaternion.setFromEuler(new THREE.Euler(-ey, ex, 0)); }
    if (B.tail0) for (let i = 0; i < 4; i++) B['tail' + i]?.quaternion.setFromEuler(new THREE.Euler(0.08 * Math.sin(W.t * 1.7 + i), 0.16 * Math.sin(W.t * 1.3 + i * 0.8) - clamp(this.vel.x * 0.04, -0.2, 0.2), 0));
    if (this.sk.shadow) { this.sk.shadow.material.uniforms.uFloor.value = this.matrixWorld.elements[13] + this.floor; this.sk.shadow.visible = !this.sit && this.showShadow !== false; }
  }
  _legs(dt, wp, yq) {
    const L = this.len, iq = yq.clone(); if (this.sit) { for (const [n, s] of [['L', 1], ['R', -1]]) { const r = wp('leg' + n); this._limb('leg' + n, 'shin' + n, r, v3(s * 0.12, r.y - 0.34, r.z + 0.52), L.leg, L.shin, v3(s * 0.15, 1, 0.25), this.mats.leg); this._set('foot' + n, new THREE.Quaternion().setFromAxisAngle(X, 0.25)); } return; }
    // Geschwindigkeit in den Figurenraum holen
    const wi = new THREE.Quaternion().setFromRotationMatrix(m1.extractRotation(this.inner.matrixWorld)).invert(), v = this.vel.clone().applyQuaternion(wi); v.y = 0; const sp = v.length(), run = clamp(sp / 3), move = clamp(sp / 0.5); this.phase += dt * (4.2 + sp * 2.3) * (sp > 0.15 ? 1 : 0.0); const dir = sp > 0.05 ? v.clone().divideScalar(sp) : v3(0, 0, 1);
    for (const [n, s] of [['L', 1], ['R', -1]]) {
      const r = wp('leg' + n), ph = this.phase + (s > 0 ? 0 : Math.PI), swing = Math.sin(ph), lift = Math.max(0, Math.cos(ph)), stride = 0.13 + 0.24 * run, f = v3(s * (0.085 - 0.02 * run), 0, 0.01).applyQuaternion(iq); f.x += this.hips.x * 0.92; f.z += this.hips.z * 0.92; f.addScaledVector(dir, swing * stride * move); f.y = 0.085 + lift * (0.05 + 0.15 * run) * move + this.floor; if (this.air) { f.y = r.y - 0.72; f.z += s * 0.12; }
      const pole = v3(s * 0.18, 0, 1).applyQuaternion(iq); this._limb('leg' + n, 'shin' + n, r, f, L.leg, L.shin, pole, this.mats.leg); this._set('foot' + n, iq.clone().multiply(q2.setFromAxisAngle(X, (lift * 0.55 - Math.max(0, swing) * 0.3) * run * move + (this.air ? 0.6 : 0))));
    }
  }
}
/** Gesten für Bots und Zuschauer: schreiben Kopf und Hände. t läuft in Sekunden. */
export const GEST = {
  ruhe(f, t, s = 0) { f.head.p.set(Math.sin(t * 0.7 + s) * 0.02, 1.6 + Math.sin(t * 1.4 + s) * 0.008, 0); f.head.q.setFromEuler(new THREE.Euler(Math.sin(t * 0.5 + s) * 0.06, Math.sin(t * 0.37 + s * 2) * 0.3, 0)); for (const [n, k] of [['L', -1], ['R', 1]]) { const h = f.hand[n]; h.p.set(0.27 * k, 0.96 + 0.015 * Math.sin(t * 1.4 + s + k), -0.12); h.q.setFromEuler(new THREE.Euler(-0.9, -0.15 * k, 0.25 * k)); h.pose = 'offen'; } },
  jubel(f, t, s = 0) { GEST.ruhe(f, t, s); f.head.p.y += 0.06 * Math.abs(Math.sin(t * 7)); for (const [n, k] of [['L', -1], ['R', 1]]) { const h = f.hand[n]; h.p.set(0.3 * k + 0.05 * Math.sin(t * 9), 1.82 + 0.08 * Math.sin(t * 9 + k), -0.12); h.q.setFromEuler(new THREE.Euler(1.35, 0, -0.2 * k)); h.pose = 'faust'; } },
  trauer(f, t, s = 0) { GEST.ruhe(f, t, s); f.head.p.y -= 0.1; f.head.p.z -= 0.08; f.head.q.setFromEuler(new THREE.Euler(-0.65, 0.2 * Math.sin(t * 1.5), 0)); },
  finger(f, t, s = 0) { GEST.ruhe(f, t, s); f.hand.R.p.set(0.24, 1.42 + 0.03 * Math.sin(t * 5), -0.36); f.hand.R.q.setFromEuler(new THREE.Euler(1.35, 0, 0)); f.hand.R.pose = 'finger'; },
  winken(f, t, s = 0) { GEST.ruhe(f, t, s); f.hand.R.p.set(0.34 + 0.08 * Math.sin(t * 9), 1.66, -0.22); f.hand.R.q.setFromEuler(new THREE.Euler(1.4, 0, -0.35 * Math.sin(t * 9))); f.hand.R.pose = 'flach'; },
};
export const poseIndex = p => Math.max(0, POSE_LIST.indexOf(p));
