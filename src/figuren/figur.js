// Eine Figur in der Welt: folgt Kopf und Händen eines Spielers (oder Bots) und rechnet den Rest des Körpers selbst.
// Figurenraum: Füße im Ursprung, vorn ist -z, Augenhöhe 1,6 m.
import { net } from '../netz/netz.js';
import * as THREE from 'three';
import { skinned } from '../kern/modelle.js';
import { mitStoff } from '../kern/stoff.js';
import { Fingers, POSE_LIST, DREH, INNEN, hebe } from '../kern/hand.js';
import { fx } from '../kern/effekte.js';
import { W, clamp, damp, wrap, rand, v3 } from '../kern/welt.js';

export const WHO = [
  { id: 'ratte', name: 'Ratzfatz', about: 'Kam aus dem Gully und blieb zum Fressen', voice: 1.05 }, { id: 'metzger', name: 'Metzger Grunz', about: 'Das Beil steckt schon länger im Kopf', voice: 0.62 },
  { id: 'doktor', name: 'Doktor Krähe', about: 'Die Behandlung tut nur ihm nicht weh', voice: 1.3 }, { id: 'karl', name: 'Klapper-Karl', about: 'Seit 1931 tot und immer noch dabei', voice: 0.9 },
  { id: 'baer', name: 'Fetzenbär', about: 'Wurde einmal zu oft gewaschen', voice: 0.75 }, { id: 'clown', name: 'Pippo Pestbeule', about: 'Lacht zuletzt und dann zu lange', voice: 1.5 },
  { id: 'graf', name: 'Graf Reißer', about: 'Beißt erst, bellt dann', voice: 0.55 }, { id: 'glubsch', name: 'Glubsch', about: 'Trägt das Hirn an der frischen Luft', voice: 1.15 },
];
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), FLIP = new THREE.Quaternion().setFromAxisAngle(Y, Math.PI);
const eul = new THREE.Euler(), a = v3(), b = v3(), c = v3(), d = v3(), e = v3(), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion();
const basis = (dir, pole, out) => { a.copy(dir).normalize(); b.copy(pole).addScaledVector(a, -pole.dot(a)).normalize(); c.crossVectors(a, b); return out.makeBasis(a, b, c); };
const EYEOFF = v3(0, 0.135, 0.075), S = 0.707107;
// Schwingende Teile (Knochen w… und tail…). steif und dämpf: Feder, lot: hängt senkrecht statt mit dem Körper zu kippen,
// zug: Anteil der Laufbewegung, den das Teil spürt, max: größter Ausschlag in rad, wind: weht beim Laufen nach hinten
const FEDER = [
  [/^tail/, { steif: 42, daempf: 4.6, lot: 0, zug: 0.3, max: 0.75, wind: 0.05 }], [/^wOhr/, { steif: 190, daempf: 9, lot: 0, zug: 0.14, max: 0.45, wind: 0.02 }],
  [/^wHaar|^wFeder/, { steif: 130, daempf: 7, lot: 0, zug: 0.16, max: 0.45, wind: 0.03 }], [/^wHut/, { steif: 80, daempf: 4.5, lot: 0.1, zug: 0.2, max: 0.6, wind: 0.04 }],
  [/^wRock/, { steif: 46, daempf: 6, lot: 0.5, zug: 0.3, max: 1, wind: 0.1 }], [/^wUmhang/, { steif: 48, daempf: 6.5, lot: 0.5, zug: 0.25, max: 0.7, wind: 0.07 }],
  [/^wSaum/, { steif: 34, daempf: 5, lot: 0.6, zug: 0.32, max: 0.8, wind: 0.09 }], [/^wSchild|^wKabel/, { steif: 95, daempf: 6, lot: 0.3, zug: 0.18, max: 0.5, wind: 0.02 }],
  [/^wSpinne/, { steif: 52, daempf: 1.5, lot: 0.95, zug: 0.25, max: 0.5, wind: 0 }], [/^wRiemen/, { steif: 74, daempf: 3, lot: 0.94, zug: 0.3, max: 1.6, wind: 0.02, unten: true }],
  [/./, { steif: 78, daempf: 2.9, lot: 0.8, zug: 0.3, max: 0.8, wind: 0.03 }],
];
const r0 = v3(), zi = v3(), zp = v3(), h1 = v3(), h2 = v3(), ort1 = v3(), wehen = v3(), mw = new THREE.Matrix4(), mi = new THREE.Matrix4(), mD = new THREE.Matrix4(), m3 = new THREE.Matrix3(), q3 = new THREE.Quaternion(), UNTEN = v3(0, -1, 0);

export class Figur extends THREE.Group {
  constructor(who, o = {}) {
    super(); this.who = who; const id = typeof who === 'number' ? WHO[who].id : who; this.sk = skinned(id, { shadow: o.shadow ?? true }); mitStoff(this.sk.mesh.material); this.inner = this.sk.group; this.inner.quaternion.copy(FLIP); this.add(this.inner); this.bn = this.sk.bones;
    this.head = { p: v3(0, 1.6, 0), q: new THREE.Quaternion() }; this.hand = { L: this._hand(-1), R: this._hand(1) }; this.sit = false; this.floor = 0; this.bodyYaw = 0; this.phase = rand(0, 6); this.last = v3(); this.vel = v3(); this.voice = 0; this.jaw = 0; this.blink = rand(1, 4); this.look = null; this.acts = null; this.hips = v3(0, 0.93, 0); this.air = 0; this.dead = 0;
      this.rot = 0; this.atem = rand(0, 6); this.schlag = 0; this.blick = { t: 0, x: 0, y: 0, du: false, ex: 0, ey: 0 }; this.sabber = rand(2, 6);
    this.rest = {}; for (const [n, B] of Object.entries(this.bn)) this.rest[n] = B.userData.rest;
    // Federknochen in der Reihenfolge des Skeletts (Eltern zuerst), Lider mit ihrem Schließwinkel
    this.inner.updateMatrix(); this.federn = this.sk.skeleton.bones.filter(B => /^(w[A-Z]|tail)/.test(B.name)).map((B, i) => { const r = v3().subVectors(B.userData.end, B.userData.rest), l = r.length(), k = FEDER.find(f => f[0].test(B.name))[1]; r.normalize();
      return { n: B.name, von: B.parent.name, ruhe: r, hang: k.unten ? UNTEN : r, l, k, i, p: v3(), v: v3(), neu: true, bein: B.name.startsWith('wRock') ? B.name.at(-1) : null }; });
    this.ohren = this.federn.filter(f => f.n.startsWith('wOhr')); this.tick = { t: rand(2, 8), k: 0, s: 'L' };
    this.lid = this.bn.lidL ? ['L', 'R'].map(n => ({ n, B: this.bn['lid' + n], achse: v3().subVectors(this.bn['lid' + n].userData.end, this.rest['lid' + n]).normalize(), zu: this.rest['lid' + n].distanceTo(this.bn['lid' + n].userData.end) * 100, w: 0 })) : null;
    this.len = { arm: this.rest.armL.distanceTo(this.rest.foreL), fore: this.rest.foreL.distanceTo(this.rest.handL), leg: this.rest.legL.distanceTo(this.rest.shinL), shin: this.rest.shinL.distanceTo(this.rest.footL), spine: this.rest.neck.y - this.rest.hips.y };
    this.mats = {}; for (const [n, s, k, l] of [['L', 1, 'arm', 'fore'], ['R', -1, 'arm', 'fore']]) { m1.makeBasis(a.set(s * S, -S, 0).clone(), v3(0, 0, -1), new THREE.Vector3().crossVectors(v3(s * S, -S, 0), v3(0, 0, -1))); this.mats['arm' + n] = m1.clone().invert();
      const F = new THREE.Matrix4().makeBasis(v3(0, 0, s), v3(s * S, S, 0), v3(-s * S, S, 0)); this.mats['hand' + n] = new THREE.Quaternion().setFromRotationMatrix(F).invert(); this.hand[n].fingers = new Fingers(this.bn, (i, j) => `f${n}${i}${j ? 'b' : 'a'}`, new THREE.Quaternion().setFromRotationMatrix(F), -s); }
    basis(v3(0, -1, 0), v3(0, 0, 1), m1); this.mats.leg = m1.clone().invert(); this.inv = {}; this.feet = { L: { p: v3(-0.09, 0, 0), t: 1 }, R: { p: v3(0.09, 0, 0), t: 1 } };
  }
  _hand(s) { return { p: v3(0.26 * s, 0.98, -0.16), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.5, 0, 0)), pose: 'offen', item: null }; }
  /** Haltung übernehmen: alles relativ zum Figurenraum */
  setPose(head, hq, L, Lq, R, Rq, pl = 'offen', pr = 'offen') { this.head.p.copy(head); this.head.q.copy(hq); this.hand.L.p.copy(L); this.hand.L.q.copy(Lq); this.hand.R.p.copy(R); this.hand.R.q.copy(Rq); this.hand.L.pose = pl; this.hand.R.pose = pr; }
  /** Gegenstand in die Hand der Figur legen (oder null) */
  hold(side, obj, pose = 'griff') { const h = this.hand[side]; h.item?.removeFromParent(); h.item = obj; h.itemPose = pose; if (obj) { const g = new THREE.Group(); g.quaternion.copy(this.mats['hand' + side]).invert(); if (pose !== 'kippe' && pose !== 'faust') g.quaternion.multiply(q1.copy(DREH[side]).invert()); // Werkzeug aufrecht, Zigarette dreht sich mit der Hand
     obj.position.add(v3(pose === 'kippe' || pose === 'faust' ? 0 : side === 'R' ? -INNEN : INNEN, -0.004, -0.062)); g.add(obj); this.bn['hand' + side].add(g); h.item = g; } }
  /** Getroffen: Kopf und Brust fahren zurück, der Kiefer klappt auf */
  zuck(k = 1) { this.schlag = Math.min(1.4, Math.max(this.schlag, k)); this.seite = Math.random() < 0.5 ? -1 : 1; }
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
    this.atem += dt * (1.5 + this.schlag * 3); this.schlag = Math.max(0, this.schlag - dt * 2.2); const ruck = this.schlag ** 2, atem = Math.sin(this.atem); if (ruck > 0.001) Hq.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.4 * ruck, 0.25 * ruck * this.seite, 0.3 * ruck * this.seite)));
    const hy = Math.atan2(fwd.x, fwd.z), dy = wrap(hy - this.bodyYaw), slack = this.sit ? 1.0 : 0.35; if (this.sit) this.bodyYaw = clamp(hy, -0.5, 0.5); else if (Math.abs(dy) > slack) this.bodyYaw = wrap(this.bodyYaw + (dy - Math.sign(dy) * slack) * (1 - Math.exp(-9 * dt)));
    const yq = new THREE.Quaternion().setFromAxisAngle(Y, this.bodyYaw), neck = headAt.clone().add(v3(0, -0.08, -0.005).applyQuaternion(Hq.clone().slerp(yq, 0.5)));
    // Hüfte unter dem Hals, bei gebeugter Haltung lehnt der Rücken nach vorn
    const crouch = clamp((1.42 - neck.y) / 0.8), lean = this.sit ? 0.06 : 0.04 + crouch * 0.75, up = v3(0, Math.cos(lean), Math.sin(lean)).applyQuaternion(yq), L = this.len, hip = neck.clone().addScaledVector(up, -L.spine);
    if (this.sit) { hip.set(neck.x * 0.4, Math.min(hip.y, neck.y - 0.44), neck.z * 0.5 - 0.02); up.copy(neck).sub(hip).normalize(); } if (hip.y < 0.2) hip.y = 0.2;
    this.hips.copy(hip); B.hips.position.copy(hip); const tilt = new THREE.Quaternion().setFromUnitVectors(Y, up), full = tilt.clone().multiply(yq); this._set('hips', yq.clone().slerp(full, this.sit ? 0.2 : 0.45)); this._set('spine', full.clone().slerp(yq, 0.15)); 
    const hands = { L: fl(this.hand.L.p), R: fl(this.hand.R.p) }, tw = clamp((hands.L.clone().sub(hands.R).applyQuaternion(yq.clone().invert()).z) * -0.7, -0.5, 0.5); this._set('chest', full.clone().multiply(q2.setFromAxisAngle(Y, tw)).multiply(q2.setFromAxisAngle(X, -0.022 * atem - 0.3 * ruck))); this._set('neck', full.clone().slerp(Hq, 0.5)); this._set('head', Hq);
    // Hals genau treffen: Rest über die Hüfte ausgleichen
    const wp = n => { const p = this.rest[n]; let P = B[n].parent; if (!P.isBone) return B[n].position.clone(); return wp(P.name).add(p.clone().sub(this.rest[P.name]).applyQuaternion(this.wq[P.name])); }; const err = headAt.clone().sub(wp('head')); B.hips.position.add(err); if (this.sit) { /* Kopf bleibt führend */ }
    // Arme
    for (const [n, s] of [['L', 1], ['R', -1]]) { const h = this.hand[n], wq = q1.copy(FLIP).multiply(h.q).multiply(FLIP).clone(), wrist = hands[n], sh = wp('arm' + n), pole = v3(s * 0.55, -0.75, -0.5).applyQuaternion(yq); this._limb('arm' + n, 'fore' + n, sh, wrist, L.arm, L.fore, pole, this.mats['arm' + n]);
      this._set('hand' + n, q2.copy(FLIP).multiply(h.q).multiply(q1.setFromAxisAngle(X, h.auf = damp(h.auf ?? 0, h.pose === 'finger' && !h.item ? hebe(e.set(0, 0, -1).applyQuaternion(h.q).y) : 0, 14, dt))).multiply(DREH[n]).multiply(this.mats['hand' + n]).normalize()); h.fingers.update(h.item ? h.itemPose : h.pose, dt); }
    this._legs(dt, wp, yq);
    // Gesicht
    this.blink -= dt; const bl = this.blink < 0.1 ? 0.08 : 1 - 0.42 * this.rot; this.sk.mesh.material.uniforms.uRot.value = this.rot; if (this.blink < 0) this.blink = Math.random() < 0.22 ? 0.24 : rand(1.6, 5);
    // Tick: alle paar Sekunden zuckt ein Lid, der Mundwinkel und ein Ohr
    const K = this.tick; if ((K.t -= dt) < 0) { K.t = rand(4, 11); K.k = 1; K.s = Math.random() < 0.5 ? 'L' : 'R'; const o = this.ohren[Math.floor(Math.random() * this.ohren.length)]; if (o) o.v.add(h1.set(rand(-0.3, 0.3), 0, rand(-0.45, 0.45))); } K.k = Math.max(0, K.k - dt * 2.4); const zuck = K.k > 0 ? Math.sin(K.k * 12.6) ** 2 * K.k : 0;
    this.jaw = damp(this.jaw, clamp(this.voice * 1.6), 22, dt); B.jaw.quaternion.setFromAxisAngle(X, this.jaw * 0.42 + 0.035 + 0.03 * atem + 0.45 * ruck + 0.05 * zuck + (this.dead ? 0.5 : 0)).multiply(q2.setFromAxisAngle(Z, 0.07 * this.jaw * Math.sin(this.atem * 3.7) + (K.s === 'L' ? 0.05 : -0.05) * zuck));
    // Blicke springen umher und bleiben immer wieder an dir hängen
    const G = this.blick; if ((G.t -= dt) < 0) { G.t = rand(0.5, 2.6); G.du = Math.random() < 0.5; G.x = rand(-0.42, 0.42); G.y = rand(-0.2, 0.16); } if ((G.mt = (G.mt ?? 0) - dt) < 0) { G.mt = rand(0.18, 0.8); G.mx = rand(-0.035, 0.035); G.my = rand(-0.02, 0.02); } // dazwischen kleine Sprünge, ein Auge hält nie ganz still
    const ziel = this.look ?? (G.du && W.camera ? e.setFromMatrixPosition(W.camera.matrixWorld) : null);
    let ex = G.x, ey = G.y; if (ziel) { ex = ey = 0; c.copy(ziel).applyMatrix4(m1.copy(this.matrixWorld).invert()); c.set(-c.x, c.y, -c.z).sub(eye).applyQuaternion(q1.copy(Hq).invert());
      if (c.z > 0) { ex = clamp(Math.atan2(c.x, c.z), -0.5, 0.5); ey = clamp(Math.atan2(c.y, c.z), -0.35, 0.35); } } G.ex = damp(G.ex, ex + G.mx, 26, dt); G.ey = damp(G.ey, ey + G.my, 26, dt); ex = G.ex; ey = G.ey; for (const n of ['eyeL', 'eyeR']) { if (!this.lid) B[n].scale.y = damp(B[n].scale.y, bl, 40, dt); B[n].quaternion.setFromEuler(eul.set(-ey, ex, 0)); }
    // Lider: folgen dem Blick, fallen beim Blinzeln zu, hängen nach dem Joint und reißen bei einem Treffer auf
    if (this.lid) for (const l of this.lid) { const w = this.blink < 0.1 ? l.zu : clamp(-ey * 0.6 + l.zu * (0.4 * this.rot + (this.dead ? 0.55 : 0) + (K.s === l.n ? 0.45 * zuck : 0)) - 0.35 * ruck, -0.35, l.zu); l.w = damp(l.w, w, this.blink < 0.1 ? 60 : 24, dt); l.B.quaternion.setFromAxisAngle(l.achse, l.w); }
    if (this.federn.length && dt > 0) this._schwung(dt);
    // Fern genügt die grobe Fassung, nah tropft es aus dem Maul
    const weit = W.camera ? Math.hypot(a.setFromMatrixPosition(this.matrixWorld).x - (b.setFromMatrixPosition(W.camera.matrixWorld)).x, a.z - b.z) : 0; const nah = this.sit ? 1.9 : net.rules?.teams > 2 ? 3 : 4.4; this.sk.fein(this.nah = weit < (this.nah ? nah + 0.5 : nah)); // im Wagen nur der Partner fein, mit sechs oder acht Leuten nur die Nächsten
      if (weit < 5 && this.tropft !== false && (this.sabber -= dt) < 0) { this.sabber = rand(2.5, 7); fx.tropfen(this.at('jaw', c).add(v3(0, -0.05, 0)), a.y + this.floor + 0.02); }
    if (this.sk.shadow) { this.sk.shadow.material.uniforms.uFloor.value = this.matrixWorld.elements[13] + this.floor; this.sk.shadow.visible = !this.sit && this.showShadow !== false; }
  }
  /** Ort eines Knochens im Innenraum der Figur, ohne etwas anzulegen */
  _ort(n, out) { const K = this.bn[n], P = K.parent; if (!P.isBone) return out.copy(K.position); this._ort(P.name, out); return out.add(ort1.copy(K.userData.rest).sub(P.userData.rest).applyQuaternion(this.wq[P.name])); }
  /** Schwanz, Ohren, Rockschöße, Ketten: jedes Teil ist ein Pendel mit fester Länge, das seiner Ruhelage träge folgt */
  _schwung(dt) {
    mw.multiplyMatrices(this.matrixWorld, this.inner.matrix); mi.copy(mw).invert(); const alt = !!this.mwAlt; mD.multiplyMatrices(mi, alt ? this.mwAlt : mw); (this.mwAlt ??= new THREE.Matrix4()).copy(mw);
    const E = mD.elements, neu = !alt || dt > 0.25 || Math.hypot(E[12], E[13], E[14]) > 0.7, n = dt > 0.02 ? Math.min(6, Math.ceil(dt / 0.014)) : 1, h = dt / n; wehen.copy(this.vel).applyMatrix3(m3.setFromMatrix4(mi)); wehen.y = 0; if (wehen.length() > 4) wehen.setLength(4);
    for (const f of this.federn) {
      const k = f.k, pq = this.wq[f.von]; this._ort(f.n, r0); zi.copy(f.ruhe).applyQuaternion(pq); if (k.lot) zi.lerp(f.hang, k.lot); zi.addScaledVector(wehen, -k.wind);
      if (f.n.startsWith('tail')) { const t = W.t + this.phase * 0.1; zi.x += 0.13 * Math.sin(t * 1.3 + f.i * 0.8); zi.y += 0.06 * Math.sin(t * 1.7 + f.i); }
      // Ein Rockschoß bleibt immer hinter dem Oberschenkel
      if (f.bein && !this.sit) { h1.subVectors(this.rest['shin' + f.bein], this.rest['leg' + f.bein]).normalize().applyQuaternion(this.wq['leg' + f.bein]); zi.z = Math.min(zi.z, h1.z - 0.16); }
      zi.normalize(); zp.copy(r0).addScaledVector(zi, f.l);
      if (neu || f.neu) { f.neu = false; f.p.copy(zp); f.v.set(0, 0, 0); } else { f.p.lerp(h1.copy(f.p).applyMatrix4(mD), k.zug); for (let i = 0; i < n; i++) { f.v.addScaledVector(h1.subVectors(zp, f.p), k.steif * h).multiplyScalar(Math.exp(-k.daempf * h)); f.p.addScaledVector(f.v, h); } }
      h2.subVectors(f.p, r0); if (h2.lengthSq() < 1e-8) h2.copy(zi); h2.normalize(); const w = Math.acos(clamp(h2.dot(zi), -1, 1)); if (w > k.max) { h2.lerp(zi, 1 - k.max / w).normalize(); f.v.multiplyScalar(0.7); }
      if (r0.y + h2.y * f.l < this.floor + 0.02 && f.l > 0.1) { h2.y = Math.max(h2.y, clamp((this.floor + 0.02 - r0.y) / f.l, -1, 1)); h2.normalize(); }
      f.p.copy(r0).addScaledVector(h2, f.l); this._set(f.n, q3.setFromUnitVectors(h1.copy(f.ruhe).applyQuaternion(pq), h2).multiply(pq));
    }
  }
  _legs(dt, wp, yq) {
    const L = this.len, iq = yq.clone(); if (this.sit) { for (const [n, s] of [['L', 1], ['R', -1]]) { const r = wp('leg' + n); this._limb('leg' + n, 'shin' + n, r, v3(s * 0.12, r.y - 0.34, r.z + 0.52), L.leg, L.shin, v3(s * 0.15, 1, 0.25), this.mats.leg); this._set('foot' + n, new THREE.Quaternion().setFromAxisAngle(X, 0.25)); } return; }
    // Geschwindigkeit in den Figurenraum holen
    const wi = new THREE.Quaternion().setFromRotationMatrix(m1.extractRotation(this.inner.matrixWorld)).invert(), v = this.vel.clone().applyQuaternion(wi); v.y = 0; const sp = v.length(), run = clamp(sp / 3), move = clamp(sp / 0.5); this.phase += dt * (4.2 + sp * 2.3) * (sp > 0.15 ? 1 : 0.0); const dir = sp > 0.05 ? v.clone().divideScalar(sp) : v3(0, 0, 1);
    for (const [n, s] of [['L', 1], ['R', -1]]) {
      const r = wp('leg' + n), ph = this.phase + (s > 0 ? 0 : Math.PI), swing = Math.sin(ph), lift = Math.max(0, Math.cos(ph)), stride = 0.13 + 0.24 * run, f = v3(s * (0.085 - 0.02 * run), 0, 0.01).applyQuaternion(iq); f.x += this.hips.x * 0.92; f.z += this.hips.z * 0.92; f.addScaledVector(dir, swing * stride * move);
        f.y = 0.085 + lift * (0.05 + 0.15 * run) * move + this.floor; if (this.air) { f.y = r.y - 0.72; f.z += s * 0.12; }
      const pole = v3(s * 0.18, 0, 1).applyQuaternion(iq); this._limb('leg' + n, 'shin' + n, r, f, L.leg, L.shin, pole, this.mats.leg); this._set('foot' + n, iq.clone().multiply(q2.setFromAxisAngle(X, (lift * 0.55 - Math.max(0, swing) * 0.3) * run * move + (this.air ? 0.6 : 0))));
    }
  }
}
/** Gesten für Bots und Zuschauer: schreiben Kopf und Hände. t läuft in Sekunden. */
export const GEST = {
  // Ab und zu kippt der Kopf langsam zur Seite und schnappt dann zurück
  ruhe(f, t, s = 0) { const k = (t + s * 3.1) % 12, kipp = k < 2.2 ? Math.sin(Math.min(1, k / 1.7) * 1.571) ** 2 * (k < 1.9 ? 1 : Math.max(0, 1 - (k - 1.9) / 0.16)) * 0.42 * (Math.floor((t + s * 3.1) / 12) % 2 ? 1 : -1) : 0; f.head.p.set(Math.sin(t * 0.7 + s) * 0.02 - kipp * 0.05, 1.6 + Math.sin(t * 1.4 + s) * 0.008 - Math.abs(kipp) * 0.02, 0);
    f.head.q.setFromEuler(new THREE.Euler(Math.sin(t * 0.5 + s) * 0.06, Math.sin(t * 0.37 + s * 2) * 0.3, kipp)); for (const [n, k] of [['L', -1], ['R', 1]]) { const h = f.hand[n]; h.p.set(0.27 * k, 0.96 + 0.015 * Math.sin(t * 1.4 + s + k), -0.12); h.q.setFromEuler(new THREE.Euler(-0.9, -0.15 * k, 0.25 * k)); h.pose = 'offen'; } },
  jubel(f, t, s = 0) { GEST.ruhe(f, t, s); f.head.p.y += 0.06 * Math.abs(Math.sin(t * 7)); for (const [n, k] of [['L', -1], ['R', 1]]) { const h = f.hand[n]; h.p.set(0.3 * k + 0.05 * Math.sin(t * 9), 1.82 + 0.08 * Math.sin(t * 9 + k), -0.12); h.q.setFromEuler(new THREE.Euler(1.35, 0, -0.2 * k)); h.pose = 'faust'; } },
  trauer(f, t, s = 0) { GEST.ruhe(f, t, s); f.head.p.y -= 0.1; f.head.p.z -= 0.08; f.head.q.setFromEuler(new THREE.Euler(-0.65, 0.2 * Math.sin(t * 1.5), 0)); },
  finger(f, t, s = 0) { GEST.ruhe(f, t, s); f.hand.R.p.set(0.24, 1.42 + 0.03 * Math.sin(t * 5), -0.36); f.hand.R.q.setFromEuler(new THREE.Euler(1.35, 1.4, 0, 'YXZ')); f.hand.R.pose = 'finger'; },
  winken(f, t, s = 0) { GEST.ruhe(f, t, s); f.hand.R.p.set(0.34 + 0.08 * Math.sin(t * 9), 1.66, -0.22); f.hand.R.q.setFromEuler(new THREE.Euler(1.4, -1.4, -0.35 * Math.sin(t * 9), 'YXZ')); f.hand.R.pose = 'flach'; },
};
export const poseIndex = p => Math.max(0, POSE_LIST.indexOf(p));
