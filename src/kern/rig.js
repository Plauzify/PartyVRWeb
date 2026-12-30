// Der Spieler: Quest-Brille mit zwei Controllern, ohne Brille Maus und Tastatur.
// rig ist der Boden unter den Füßen. Beim Start der VR-Sitzung wird die Augenhöhe auf 1,6 m gebracht, egal ob man sitzt oder steht.
import * as THREE from 'three';
import { W, tick, clamp, damp, wrap, v3, sicher } from './welt.js';
import { O } from './optionen.js';
import { HandModel } from './hand.js';
import { allBoards, Board, Label, TITLE } from './text.js';
import { play } from './ton.js';

export const EYE = 1.6;
const Q = new THREE.Quaternion(), M = new THREE.Matrix4(), A = new THREE.Vector3(), B = new THREE.Vector3(), Q4 = new THREE.Matrix4();
const ray = new THREE.Raycaster(), LA = new THREE.Matrix4(), LQ = new THREE.Quaternion();

class HandState {
  constructor(side) {
    this.side = side; this.i = side === 'R' ? 1 : 0; this.s = this.i ? 1 : -1; this.pos = v3(); this.quat = new THREE.Quaternion(); this.vel = v3(); this.spin = v3(); this.trigger = 0; this.grip = 0; this.stick = { x: 0, y: 0 }; this.a = false; this.b = false;
    this.down = false; this.up = false; this.held = false; this.gripDown = false; this.gripUp = false; this.gripHeld = false; this.any = false; this.anyDown = false; this.anyUp = false; this.active = true; this.hist = []; this.pad = null; this.item = null; this.gadget = null; this.pose = null; this.busy = false; this.k = 1;
  }
  get tip() { return v3(0, 0, -0.17 * this.k).applyQuaternion(this.quat).add(this.pos); }
  get palm() { return v3(0, -0.012 * this.k, -0.062 * this.k).applyQuaternion(this.quat).add(this.pos); }
  get dir() { return v3(0, 0, -1).applyQuaternion(this.quat); }
  get back() { return v3(0, 1, 0).applyQuaternion(this.quat); }
  buzz(p = 0.5, ms = 40) { try { const h = this.pad?.hapticActuators?.[0]; if (h?.pulse) h.pulse(clamp(p), ms); else this.pad?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: clamp(p) }); } catch { /* ohne Vibration */ } }
  /** Werkzeug in die Hand geben, null räumt es weg. pose: Fingerhaltung dazu */
  hold(obj, pose = 'griff') { if (this.item) this.item.removeFromParent(); this.item = obj; this.itemPose = pose; if (obj) (pose === 'faust' ? this.model.innen : this.model.mount).add(obj); return obj; }
  _keys(trigger, grip, dt) {
    this.trigger = trigger; this.grip = grip; const t = trigger > (this.held ? 0.35 : 0.6), g = grip > (this.gripHeld ? 0.35 : 0.6), any = t || g;
    this.down = t && !this.held; this.up = !t && this.held; this.held = t; this.gripDown = g && !this.gripHeld; this.gripUp = !g && this.gripHeld; this.gripHeld = g; this.anyDown = any && !this.any; this.anyUp = !any && this.any; this.any = any;
    // Tempo über die letzten Bilder, damit Würfe sauber fliegen
    const h = this.hist; h.push([this.pos.x, this.pos.y, this.pos.z, W.t]); while (h.length > 6) h.shift(); const f = h[0], l = h[h.length - 1], d = l[3] - f[3]; if (d > 0.004) this.vel.set((l[0] - f[0]) / d, (l[1] - f[1]) / d, (l[2] - f[2]) / d);
    if (this.vel.length() > 25) this.vel.setLength(25);
  }
}

class Rig extends THREE.Group {
  init() {
    this.rotation.order = 'YXZ'; this.cam = W.camera; this.off = new THREE.Group(); this.add(this.off); this.off.add(this.cam); W.scene.add(this); this.xr = false; this.L = new HandState('L'); this.R = new HandState('R'); this.hands = [this.L, this.R];
    this.lift = 0; this.look = { x: -0.12, y: 0 }; this.lean = v3(); this.reach = 0.55; this.keys = new Set(); this.mouse = { x: 0, y: 0, l: false, r: false }; this.walk = null; this.speed = 0; this.uiOn = true; this.menu = false; this.onMenu = null; this.drive = 0; this.tunnel = 0; this.moved = v3(); this.quietKeys = false;
    for (const h of this.hands) { h.model = new HandModel(h.side, O.who); W.scene.add(h.model); h.model.visible = false; h.beam = beam(); W.scene.add(h.beam); }
    this.veil = veil(); this.cam.add(this.veil); this.open = 1; this.center = new THREE.Vector3(0, -0.1, -1);
    const el = W.renderer.domElement;
    addEventListener('keydown', e => { if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) return; this.keys.add(e.code); if (e.code === 'Escape' || e.code === 'KeyP') this.onMenu?.(); if (e.code === 'Tab' && !e.repeat) this.onKarte?.(); if (/Space|Arrow|Tab/.test(e.code)) e.preventDefault(); });
    addEventListener('keyup', e => this.keys.delete(e.code)); addEventListener('blur', () => { this.keys.clear(); this.mouse.l = this.mouse.r = false; });
    el.addEventListener('pointermove', e => { this.mouse.x = e.clientX / innerWidth * 2 - 1; this.mouse.y = 1 - e.clientY / innerHeight * 2; if (this.mouse.r) { this.look.y -= e.movementX * 0.004; this.look.x = clamp(this.look.x - e.movementY * 0.004, -1.4, 1.3); } });
    el.addEventListener('pointerdown', e => { if (e.button === 2) this.mouse.r = true; else this.mouse.l = true; document.activeElement?.blur?.(); }); addEventListener('pointerup', e => { if (e.button === 2) this.mouse.r = false; else this.mouse.l = false; });
    el.addEventListener('contextmenu', e => e.preventDefault()); el.addEventListener('wheel', e => { this.reach = clamp(this.reach - Math.sign(e.deltaY) * 0.05, 0.25, 1.1); }, { passive: true });
    tick(dt => this.update(dt)); W.late = () => this.late();
  }
  setWho(i) { for (const h of this.hands) h.model.setWho(i); }

  async enterVR() {
    const s = await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'], optionalFeatures: ['bounded-floor', 'layers', 'hand-tracking'].slice(0, 2) });
    await this.useSession(s); return s;
  }
  async useSession(s) {
    // Druck ohne Gamepad: Handerkennung und manche Controller melden sich nur über Ereignisse
    this.session = s; this.druck = new Map(); this.stumm = 0; this.spur = []; this.gesehen = false; this._notiz('Start');
    for (const [ev, k, v] of [['selectstart', 't', 1], ['selectend', 't', 0], ['squeezestart', 'g', 1], ['squeezeend', 'g', 0]]) s.addEventListener(ev, e => { const d = this.druck.get(e.inputSource) ?? { t: 0, g: 0 }; d[k] = v; this.druck.set(e.inputSource, d); });
    s.addEventListener('inputsourceschange', () => this._notiz('Wechsel')); s.addEventListener('visibilitychange', () => this._notiz('Sicht ' + s.visibilityState));
    s.addEventListener('end', () => { this._notiz('Ende'); this.xr = false; this.hinweis?.removeFromParent(); this.off.position.set(0, 0, 0); this.cam.fov = 75; this.cam.updateProjectionMatrix(); dispatchEvent(new Event('resize')); this.onLeave?.(); });
    await W.renderer.xr.setSession(s); this.xr = true; this.fit = 0.7; // kurz warten, bis die Kopflage stimmt
    // Meta-Taste lange gedrückt: Die Brille hat vorn neu festgelegt. Sitz und Blick ziehen nach.
    W.renderer.xr.getReferenceSpace()?.addEventListener?.('reset', () => { this._notiz('Neu ausgerichtet'); this.nachReset = 3; });
    // Nicht darauf warten: Manche Brillen antworten hier nie.
    try { const r = [...(s.supportedFrameRates ?? [])].filter(f => f <= 72.5), m = Math.max(...r); /* ruhige 72 statt wackliger 90 Bilder */ if (r.length && s.frameRate !== m) s.updateTargetFrameRate(m)?.catch?.(() => {}); } catch { /* bleibt beim Standard */ }
  }
  /** Ablauf der Sitzung für die Diagnose */
  _notiz(t) { const q = [...(this.session?.inputSources ?? [])].map(x => `${x.handedness}:${x.profiles?.[0] ?? '?'}${x.gamepad ? '' : ' ohne Tasten'}${x.gripSpace ? '' : ' ohne Griff'}`); this.t0 = t === 'Start' ? performance.now() : this.t0 ?? 0; this.spur.push(`${((performance.now() - this.t0) / 1000).toFixed(1)}s ${t} [${q.join(', ')}]`); if (this.spur.length > 14) this.spur.splice(1, 1); }
  /** Kommen keine Hände an, sagt eine Schrift vor den Augen, was hilft */
  _hinweis(dt) {
    const da = this.hands.some(h => h.active); if (da) { if (!this.gesehen) { this.gesehen = true; this._notiz('Hände da'); } this.stumm = 0; } else if (this.session?.visibilityState === 'visible') this.stumm += dt / (W.tempo || 1);
    const an = this.stumm > 3, n = this.session.inputSources?.length ?? 0;
    if (!an) { this.hinweis?.removeFromParent(); return; }
    const h = this.hinweis ??= (() => { const t = new Board(0.92, 0.46, t => { t.text('Keine Controller erkannt', 0.46, 0.035, { size: 0.085, font: TITLE, align: 'center', fit: 0.84 }); t.text(`Nimm beide Controller in die Hand und drücke eine Taste. Hilft das nicht: Meta-Taste drücken und oben im Browser auf „Fortsetzen“ gehen.\n(${t.n} gemeldet)`, 0.07, 0.155, { size: 0.04, width: 0.78 }); }); t.position.set(0, -0.08, -1.05); t.mesh.renderOrder = 90; t.mesh.material.depthTest = false; return t; })();
    if (h.n !== n) { h.n = n; h.redraw(); } if (h.parent !== this.cam) { this.cam.add(h); this._notiz('Keine Hände'); }
  }
  /** Augenhöhe neu auf 1,6 m bringen */
  calibrate() { if (this.xr) { this.cam.updateMatrixWorld(); this.lift = EYE - this.cam.position.y; this.off.position.y = this.lift; } }

  get head() { return A.setFromMatrixPosition(this.cam.matrixWorld).clone(); }
  get headQuat() { return new THREE.Quaternion().setFromRotationMatrix(M.extractRotation(this.cam.matrixWorld)); }
  /** Blickrichtung um die Hochachse, 0 = -z */
  get yaw() { const e = this.cam.matrixWorld.elements; return Math.atan2(e[8], e[10]); }
  /** Boden unter dem Kopf */
  get feet() { const h = this.head; h.y = this.position.y; return h; }

  /** Den Spieler so hinstellen, dass der Kopf über p steht. yaw: Blickrichtung (null = behalten) */
  place(p, yaw = null) {
    if (yaw !== null) { if (this.xr) { this.cam.updateMatrix(); const l = Math.atan2(this.cam.matrix.elements[8], this.cam.matrix.elements[10]); this.rotation.set(0, yaw - l, 0); } else { this.rotation.set(0, yaw, 0); this.look.y = 0; this.look.x = -0.12; } }
    if (yaw !== null) { this.stand = { p: v3(p.x, p.y, p.z), yaw }; this.neu = true; }
    this.position.set(p.x, p.y, p.z); this.updateMatrixWorld(true);
    const h = A.setFromMatrixPosition(this.cam.matrixWorld); this.position.x += p.x - h.x; this.position.z += p.z - h.z; this.updateMatrixWorld(true); for (const x of this.hands) x.hist.length = 0;
  }
  /** Maßstab: 1 normal, größer = Riese über der Welt */
  size(k) { this.scale.setScalar(k); this.updateMatrixWorld(true); for (const h of this.hands) { h.hist.length = 0; h.k = k; } }
  /** Auf einen Sitz setzen, der sich bewegt. Die jetzige Blickrichtung zeigt danach nach vorn. lift: Boden unter dem Sitzraum */
  seatOn(obj, lift = -0.4) {
    if (!obj) { this.seatObj = null; this.seatT = null; return; } this.neu = true; this.sitzT = lift;
    this.cam.updateMatrix(); const e = this.cam.matrix.elements, y = this.xr ? Math.atan2(e[8], e[10]) : 0; if (!this.xr) { this.look.y = 0; this.look.x = -0.16; }
    this.seatT = new THREE.Matrix4().makeRotationY(-y).multiply(new THREE.Matrix4().makeTranslation(-this.cam.position.x, 0, -this.cam.position.z)); this.seatT.elements[13] += lift; this.seatObj = obj; this.riding = true;
  }
  /** Die jetzige Blickrichtung wird wieder zu vorn: im Wagen die Fahrtrichtung, sonst die Richtung des Platzes */
  ausrichten() {
    if (!this.xr) return; const n = this.neu; if (this.seatObj && this.riding) { this.seatOn(this.seatObj, this.sitzT); this._ride(); this.updateMatrixWorld(true); } else if (this.stand && this.neu) this.place(this.stand.p, this.stand.yaw); else if (this.stand) this.turnBy(wrap(this.stand.yaw - this.yaw)); this.neu = n;
  }
  /** Blick im Sitz um a drehen (Stick beim Zielen). Der Kopf bleibt, wo er ist */
  drehSitz(a) { if (!this.seatT) return; if (!this.xr) { this.look.y += a; return; } M.copy(this.seatT).multiply(this.cam.matrix); const x = M.elements[12], z = M.elements[14]; this.seatT.premultiply(new THREE.Matrix4().makeTranslation(-x, 0, -z)).premultiply(new THREE.Matrix4().makeRotationY(a)).premultiply(new THREE.Matrix4().makeTranslation(x, 0, z)); this._ride(); this.updateMatrixWorld(true); for (const h of this.hands) h.hist.length = 0; }
  _ride() { const e = this.seatObj.matrixWorld.elements, y = Math.atan2(e[8], e[10]); M.makeRotationY(y); M.setPosition(e[12], e[13], e[14]); M.multiply(this.seatT); M.decompose(this.position, this.quaternion, B); }
  /** Kurz vor dem Zeichnen: Ist der Sitz in diesem Bild weitergefahren, kommen Kopf und Hände mit */
  late() {
    if (!this.seatObj || !this.riding) return; this.seatObj.updateWorldMatrix(true, false); LA.copy(this.matrixWorld).invert(); this._ride(); this.updateMatrixWorld(true); LA.premultiply(this.matrixWorld); LQ.setFromRotationMatrix(LA);
    for (const h of this.hands) { h.pos.applyMatrix4(LA); h.quat.premultiply(LQ); h.model.position.copy(h.pos); h.model.quaternion.copy(h.quat); for (const q of h.hist) { A.set(q[0], q[1], q[2]).applyMatrix4(LA); q[0] = A.x; q[1] = A.y; q[2] = A.z; } if (h.beam.visible) { h.beam.position.applyMatrix4(LA); h.beam.quaternion.premultiply(LQ); } }
  }
  /** Den Spieler samt Händen in diesem Bild verschieben (Klettern, Rückstoß) */
  shift(d) { this.position.add(d); this.updateMatrixWorld(true); for (const h of this.hands) { h.pos.add(d); h.model.position.add(d); for (const q of h.hist) { q[0] += d.x; q[1] += d.y; q[2] += d.z; } } }
  turnBy(a) { const p = this.feet; if (!this.xr) { this.look.y += a; return; } this.rotation.y += a; this.updateMatrixWorld(true); const h = A.setFromMatrixPosition(this.cam.matrixWorld); this.position.x += p.x - h.x; this.position.z += p.z - h.z; this.updateMatrixWorld(true); }

  update(dt) {
    sicher(() => { if (this.xr) { this._xr(dt); this._hinweis(dt); } else this._desk(dt); });
    if (this.walk) sicher(() => this._walk(dt));
    if (this.seatObj && this.riding) this._ride();
    this.updateMatrixWorld(true); sicher(() => W.onListener?.()); sicher(() => this._ui()); this._veil(dt); // Fehler in Ton oder Tafeln dürfen die Hände nicht abschalten
    for (const h of this.hands) { const m = h.model; m.visible = h.active && !this.hideHands; m.scale.setScalar(this.scale.x); m.position.copy(h.pos); m.quaternion.copy(h.quat); m.pose = h.pose ?? (h.a ? 'finger' : h.gadget ? h.gadget.pose : h.item ? h.itemPose : h.any ? 'faust' : h.beam.visible ? 'zeigen' : 'offen'); m.update(dt, !this.xr); }
  }
  _xr(dt) {
    if (this.nachReset > 0 && --this.nachReset === 0) { this.calibrate(); this.ausrichten(); }
    if (this.fit > 0) { this.fit -= dt; if (this.fit <= 0) { this.calibrate(); this.onFit?.(); } }
    const f = W.renderer.xr.getFrame(), ref = W.renderer.xr.getReferenceSpace(); for (const h of this.hands) h.active = false; if (!f || !ref) return;
    // Jedes Bild frisch nachsehen: Der Quest-Browser meldet Controller manchmal spät und ohne Ereignis. Echte Tasten gehen vor.
    for (const src of [...(this.session?.inputSources ?? [])].sort((a, b) => (b.gamepad ? 1 : 0) - (a.gamepad ? 1 : 0))) {
      if (src.targetRayMode && src.targetRayMode !== 'tracked-pointer') continue; const h = src.handedness === 'left' ? this.L : src.handedness === 'right' ? this.R : this.R.active ? this.L : this.R; if (h.active) continue;
      let g = null, t = null; try { t = f.getPose(src.targetRaySpace, ref); g = src.gripSpace ? f.getPose(src.gripSpace, ref) : null; } catch { continue; } g ??= t; t ??= g; if (!g) continue;
      h.active = true; h.pad = src.gamepad ?? null; const p = g.transform.position, o = t.transform.orientation;
      // Zeigerichtung vom Strahl, Lage vom Griff. Das Handgelenk liegt ein Stück hinter der Griffmitte.
      Q.set(o.x, o.y, o.z, o.w); B.set(0, 0.0, 0.055).applyQuaternion(Q); h.k = this.scale.x; A.set(p.x + B.x, p.y + B.y, p.z + B.z).applyMatrix4(this.off.matrixWorld); h.pos.copy(A); this.off.getWorldQuaternion(h.quat); h.quat.multiply(Q);
      const b = src.gamepad?.buttons ?? [], x = src.gamepad?.axes ?? [], d = b.length ? null : this.druck.get(src); h.stick.x = Math.abs(x[2] ?? 0) > 0.12 ? x[2] : 0; h.stick.y = Math.abs(x[3] ?? 0) > 0.12 ? x[3] : 0; const pb = h.b, ps = h.stab; h.a = !!b[4]?.pressed; h.b = !!b[5]?.pressed; h.stab = !!b[3]?.pressed; if (h.b && !pb) h === this.L && this.onKarte ? this.onKarte() : this.onMenu?.(); if (h.stab && !ps) { this.ausrichten(); h.buzz(0.4, 40); }
      const zieh = b[0]?.value ?? d?.t ?? 0; h._keys(zieh, b.length > 1 ? b[1].value : Math.max(d?.g ?? 0, zieh), dt); // Nur eine Taste (Finger zusammen): Sie greift auch
    }
    for (const h of this.hands) if (!h.active) h._keys(0, 0, dt);
  }
  _desk(dt) {
    const k = c => this.keys.has(c) ? 1 : 0, c = this.cam;
    if (this.walk) { this.L.stick.x = k('KeyD') - k('KeyA'); this.L.stick.y = k('KeyS') - k('KeyW'); if (k('KeyQ') || k('KeyE')) this.look.y += (k('KeyQ') - k('KeyE')) * dt * 2.4; B.set(0, -0.75 * k('KeyC'), 0); }
    else { B.set((k('KeyD') - k('KeyA')) * 0.45, -0.75 * (k('KeyS') || k('KeyC')) + 0.12 * k('KeyW'), 0); this.L.stick.x = k('ArrowRight') - k('ArrowLeft'); this.L.stick.y = k('ArrowDown') - k('ArrowUp'); if (k('KeyQ') || k('KeyE')) this.look.y += (k('KeyQ') - k('KeyE')) * dt * 2; }
    this.lean.lerp(B, 1 - Math.exp(-9 * dt)); c.rotation.set(this.look.x, this.look.y, 0, 'YXZ'); A.copy(this.lean).applyAxisAngle(THREE.Object3D.DEFAULT_UP, this.look.y); c.position.set(A.x, EYE + A.y, A.z); this.updateMatrixWorld(true);
    ray.setFromCamera(this.mouse, c); const R = this.R, L = this.L, o = ray.ray.origin, d = ray.ray.direction;
    let reach = this.reach; const S = this.scale.x; R.k = L.k = S; if (this.plane) { const t = ray.ray.distanceToPlane?.(this.plane); if (t && t < 3) reach = t; }
    const aim = (h, dx) => { A.copy(o).addScaledVector(d, reach * S); B.set((dx + 0.07) * S, -0.1 * S, 0).applyQuaternion(c.quaternion).applyQuaternion(this.quaternion); A.add(B); M.lookAt(o, B.copy(o).addScaledVector(d, 6 * S), THREE.Object3D.DEFAULT_UP); h.quat.setFromRotationMatrix(M); h.pos.copy(A).add(B.set(0, 0.012, 0.062).multiplyScalar(S).applyQuaternion(h.quat)); };
    aim(R, 0.0); if (k('KeyF') || this.bothHands) aim(L, this.bothHands ? -0.32 : 0); else { this.cam.getWorldQuaternion(L.quat); L.pos.copy(this.head).add(B.set(-0.26, -0.36, -0.34).multiplyScalar(S).applyQuaternion(L.quat)); }
    R.active = L.active = true; R.a = !!k('KeyM'); L.a = false; const l = this.mouse.l ? 1 : 0; R._keys(l, l, dt); const fl = k('KeyF') || k('KeyG') || (this.bothHands ? l : 0); L._keys(fl, fl, dt);
  }
  _walk(dt) {
    const w = this.walk, s = this.L.stick, y = this.yaw, sp = (w.speed ?? 2.6) * (w.factor ?? 1); let dx = s.x * Math.cos(y) + s.y * Math.sin(y), dz = -s.x * Math.sin(y) + s.y * Math.cos(y); const l = Math.hypot(dx, dz); if (l > 1) { dx /= l; dz /= l; }
    w.vx = damp(w.vx ?? 0, dx * sp, w.grip ?? 12, dt); w.vz = damp(w.vz ?? 0, dz * sp, w.grip ?? 12, dt); const px = w.push?.x ?? 0, pz = w.push?.z ?? 0; if (w.push) w.push.multiplyScalar(Math.exp(-4 * dt));
    const f = this.feet, n = f.clone(); if (!w.frozen) { n.x += w.vx * dt; n.z += w.vz * dt; } n.x += px * dt; n.z += pz * dt; w.limit?.(n, f); this.position.x += n.x - f.x; this.position.z += n.z - f.z; this.position.y = n.y; this.speed = Math.hypot(w.vx, w.vz); this.drive = Math.max(this.drive, this.speed * 0.8);
    if (this.xr) { const r = this.R.stick.x; if (O.turn === 'weich') { if (r) this.turnBy(-r * dt * 2.3); } else if (Math.abs(r) > 0.6) { if (!this.snapped) { this.turnBy(-Math.sign(r) * Math.PI / 6); this.snapped = true; } } else if (Math.abs(r) < 0.3) this.snapped = false; }
  }
  // --- Tafeln mit Laser oder Fingerspitze bedienen ---
  _ui() {
    const list = this.uiOn ? allBoards() : [], seen = new Map();
    for (const h of this.hands) {
      h.beam.visible = false; h.overUi = false; if (!h.active || !list.length || (!this.xr && h === this.L)) continue; const tip = this.xr ? h.tip : ray.ray.origin.clone(), dir = this.xr ? h.dir : ray.ray.direction.clone(); let best = null, dist = 9 * h.k, end = null, poke = false;
      for (const b of list) {
        const p = b.worldToLocal(tip.clone()), d = b.worldToLocal(tip.clone().add(dir)).sub(p); if (this.xr && Math.abs(p.z) < 0.025 && b.at(p)) { best = b.at(p); best.board = b; poke = true; end = tip; break; }
        if (d.z > -0.02 || p.z < 0) continue; const q = p.clone().addScaledVector(d, -p.z / d.z); if (Math.abs(q.x) > b.w / 2 || Math.abs(q.y) > b.h / 2) continue; const l = -p.z / d.z - (b.vorrang ? 1000 : 0); if (l < dist) { dist = l; const hit = b.at(q); best = { board: b, id: hit?.id ?? null }; end = b.localToWorld(q); }
      }
      if (best) { h.beam.visible = !poke && !h.item?.userData.noBeam; setBeam(h.beam, h.tip, end, !!best.id); if (best.id) seen.set(best.board, best.id); if (best.id && best.id !== h.lastUi) { h.buzz(0.15, 12); } }
      h.lastUi = best?.id ?? null; const press = best?.id && (poke ? !h.poked : h.down); h.poked = poke; h.overUi = !!best; if (press) { h.buzz(0.5, 35); play('klick', { vol: 0.5 }); best.board.onPress?.(best.id, h); }
    }
    for (const b of list) b.setHover?.(seen.get(b) ?? null);
  }
  // --- Blende: Lochblende für Szenenwechsel, weicher Tunnel beim Fahren ---
  _veil(dt) { this.tunnel = damp(this.tunnel, O.comfort && this.xr ? clamp(this.drive / 5) : 0, 4, dt); this.drive = 0; const u = this.veil.material.uniforms, on = this.open < 0.999; this.veil.visible = on || this.tunnel > 0.03; u.uOpen.value = on ? this.open * 1.9 : 1.05 - 0.42 * this.tunnel; u.uSoft.value = on ? 0.02 : 0.28; }
  /** Geht die Blende nach einem Ortswechsel auf, zeigt vorn genau dorthin, wo man jetzt hinsieht. Laden kann ruckeln und im Dunkeln sieht man sich um, darum wird bis zum letzten Augenblick nachgeführt. */
  async iris(scope, open, s = 0.5) {
    if (open && this.neu && this.xr && this.open < 0.05) {
      let n = 0; const t = this.seatObj && this.riding ? new Label('Schau geradeaus', { size: 0.075, top: true }) : null, weg = () => t?.free(); if (t) { t.position.set(0, -0.06, -1.1); t.renderOrder = 1001; this.cam.add(t); } const off = scope.onStop(weg), t0 = W.t; await scope.until(() => { this.ausrichten(); return ++n > 4 && W.t - t0 > (t ? 0.9 : 0.05); }); scope.offs.delete(off); weg();
    }
    const a = this.open, b = open ? 1 : 0; await scope.tween(s, k => { this.open = a + (b - a) * k; if (open && this.neu && this.open < 0.2) this.ausrichten(); }); this.open = b; if (open) this.neu = false; }
}
function beam() { const g = new THREE.CylinderGeometry(0.0012, 0.0022, 1, 6, 1, true); g.translate(0, 0.5, 0); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xf0f0f0, transparent: true, opacity: 0.75 })); const d = new THREE.Mesh(new THREE.SphereGeometry(0.007, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })); m.add(d); m.dot = d; m.visible = false; m.frustumCulled = false; return m; }
function setBeam(b, from, to, hit) { b.position.copy(from); b.lookAt(to); b.rotateY(Math.PI); const l = from.distanceTo(to); b.scale.set(1, 1, l); b.dot.position.z = -1; b.dot.scale.set(hit ? 1.4 : 0.7, hit ? 1.4 : 0.7, (hit ? 1.4 : 0.7) / Math.max(l, 0.01)); }
function veil() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.4, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false, uniforms: { uOpen: { value: 1 }, uSoft: { value: 0.02 } }, vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec3 p; uniform float uOpen, uSoft; void main(){ float a = acos(clamp(dot(normalize(p), normalize(vec3(0.0,-0.06,-1.0))), -1.0, 1.0)); gl_FragColor = vec4(vec3(0.03), smoothstep(uOpen - uSoft, uOpen + uSoft, a)); }' }));
  m.renderOrder = 999; m.frustumCulled = false; return m;
}
export const rig = new Rig();
