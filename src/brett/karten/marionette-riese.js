// Der Puppenspieler über der Bühne: sein Gesicht hinter der Rückwand, zwei Hände so groß wie Häuser, Spielkreuze, Fäden und die zwei großen Puppen.
import * as THREE from 'three';
import { W, v3, clamp, lerp, damp, rand } from '../../kern/welt.js';
import { make, many, geo } from '../../kern/modelle.js';
import { play } from '../../kern/ton.js';
import { Hand, Kopf, still } from '../leben.js';
const { sin, cos, PI, min, max, sqrt, atan2, hypot } = Math, A = v3(), B = v3(), C = v3(), Y = v3(0, 1, 0), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), S = v3();
export const GR = 4.6, SCHULTER = [[-30, 50, -84], [30, 50, -84]], HEIM = [[-14, 29, -29], [15, 29, -30]], OESEN = [[-2.7, -0.3, 1.1], [2.7, -0.3, 1.1], [-1.7, -0.3, -1.9], [1.7, -0.3, -1.9], [0, -0.3, 3.1], [0, -0.3, -3.1]];

/** Viele Fäden in einem Aufruf: dünne Stäbe zwischen zwei Punkten */
export class Faeden {
  constructor(root, n) { const g = new THREE.CylinderGeometry(1, 1, 1, 5, 1, true); g.translate(0, 0.5, 0); g.setAttribute('tone', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(0.8), 1)); this.n = n; const m = this.m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0xb4b4b4 }), n); m.frustumCulled = false; m.userData.noShadow = true; m.userData.own = true; root.add(m); this.i = 0; }
  los() { this.i = 0; }
  zieh(a, b, d = 0.035) { if (this.i >= this.n) return; A.copy(b).sub(a); const l = A.length(); Q.setFromUnitVectors(Y, A.divideScalar(l || 1)); M.compose(a, Q, S.set(d, l, d)); this.m.setMatrixAt(this.i++, M); }
  ende() { this.m.count = this.i; this.m.instanceMatrix.needsUpdate = true; this.m.visible = this.i > 0 && this.an !== false; }
}

/** Eine große Gliederpuppe, 9 m hoch. Hängt an Fäden oder läuft von selbst */
export class Puppe {
  constructor(root, k, glied, hand, fuss, g0) {
    this.k = k; this.g = new THREE.Group(); this.g.rotation.order = 'YXZ'; root.add(this.g); this.rumpf = make('mt_prumpf' + k); this.g.add(this.rumpf); this.kopf = new THREE.Group(); this.kopf.rotation.order = 'YXZ'; this.kopf.add(make('mt_pkopf' + k)); this.kopf.position.set(0, 2.85, 0); this.rumpf.add(this.kopf); still(this.g);
    this.m = 1; Object.assign(this, { gl: glied, ha: hand, fu: fuss, nr: g0, p: v3(), ry: 0, gang: 0, lauf: 0, frei: 0, blick: v3(0, 3, 40), arm: [v3(), v3()], griff: [null, null], ph: rand(0, 6), an: true, nick: 0 }); this.gelenk = Array.from({ length: 4 }, () => v3());
  }
  /** Zwei Glieder von a nach b mit den Längen l, geknickt in Richtung pol */
  _zwei(n, a, b, l, pol, dick) { const d = B.copy(b).sub(a); let L = d.length(); const f = min(1, l * 1.998 / (L || 1)); d.multiplyScalar(f); L *= f; const e = v3().copy(a).add(d), h = sqrt(max(0, l * l - L * L / 4)), q = C.copy(pol).addScaledVector(d, -pol.dot(d) / (L * L || 1)).normalize(), k = v3().copy(a).addScaledVector(d, 0.5).addScaledVector(q, h); this._stab(n, a, k, dick); this._stab(n + 1, k, e, dick); return e; }
  _stab(n, a, b, d) { A.copy(b).sub(a); const l = A.length(); Q.setFromUnitVectors(Y, A.divideScalar(l || 1)); M.compose(a, Q, S.set(d, l, d)); this.gl.set(this.nr * 8 + n, M); }
  /** Aus der Welt nehmen (nur für Puppen, die ein Ereignis dazuholt) */
  fort() { this.an = false; this.tick(0, 0); this.g.removeFromParent(); }
  /** wo: Ort der Hüfte. Danach stehen in gelenk Hände, Kopf und Knie für die Fäden */
  tick(dt, t) {
    const g = this.g, w = t * 0.5 + this.ph, L = this.lauf; g.visible = this.an; if (!this.an) { for (let i = 0; i < 8; i++) this.gl.hide(this.nr * 8 + i); for (let i = 0; i < 2; i++) { this.ha.hide(this.nr * 2 + i); this.fu.hide(this.nr * 2 + i); } return; }
    this.gang += dt * L * 2.4; const auf = L * 0.16 * Math.abs(sin(this.gang)); g.position.copy(this.p); g.scale.setScalar(this.m); g.position.y += 3.65 * this.m + (1 - L) * (0.55 + 0.16 * sin(w * 0.9)) + auf; g.rotation.set(L * 0.1 + this.nick, this.ry + (1 - L) * 0.22 * sin(w * 0.43), (1 - L) * 0.05 * sin(w * 0.7) + L * 0.07 * sin(this.gang)); g.updateMatrixWorld(true);
    const zi = B.copy(this.blick); this.rumpf.worldToLocal(zi).sub(this.kopf.position); const y = clamp(atan2(zi.x, zi.z), -1.1, 1.1), n = clamp(-atan2(zi.y, hypot(zi.x, zi.z)), -0.5, 0.6); this.kopf.rotation.y = damp(this.kopf.rotation.y, y, 1.6, dt); this.kopf.rotation.x = damp(this.kopf.rotation.x, n, 1.6, dt); this.kopf.rotation.z = 0.12 * sin(w * 0.37); g.updateMatrixWorld(true);
    const welt = (x, yy, z) => g.localToWorld(v3(x, yy, z)), vorn = v3(sin(g.rotation.y), 0, cos(g.rotation.y)), hinten = vorn.clone().negate();
    for (let s = 0; s < 2; s++) {
      const e = s ? 1 : -1, sch = welt(e * 1.02, 2.2, 0), ziel = this.griff[s] ?? (L > 0.5 ? welt(e * 1.5, 2.6 + 0.5 * sin(this.gang + s * PI), 2.6) : welt(e * (2.0 + 0.35 * sin(w * 0.8 + s)), 1.6 + 1.1 * sin(w * 0.62 + s * 2.1), 1.1 + 0.5 * cos(w * 0.5 + s))); this.arm[s].lerp(ziel, 1 - Math.exp(-3.2 * dt)); if (this.arm[s].distanceTo(ziel) > 9) this.arm[s].copy(ziel);
      const mm = this.m, h = this._zwei(s * 2, sch, this.arm[s], 1.55 * mm, v3(e * 0.5, -1, -0.4).applyQuaternion(g.quaternion), 1.25 * mm); M.compose(h, Q.setFromEuler(new THREE.Euler(L ? -1.2 : 0.2, g.rotation.y, e * 0.25, 'YXZ')), S.setScalar(1.05 * mm)); this.ha.set(this.nr * 2 + s, M); this.gelenk[s].copy(h);
      const hu = welt(e * 0.45, -0.35, 0), ph = this.gang + s * PI, bo = L > 0.05 ? v3().copy(this.p).addScaledVector(vorn, 1.5 * mm * sin(ph) * L).add(v3(e * 0.55 * cos(g.rotation.y), 0.62 + max(0, cos(ph)) * 0.95 * L, -e * 0.55 * sin(g.rotation.y)).multiplyScalar(mm)) : welt(e * 0.6, -3.35 + 0.18 * sin(w * 0.7 + s * 2), 0.25 + 0.3 * sin(w * 0.55 + s * 1.7)), fu = this._zwei(4 + s * 2, hu, bo, 1.62 * mm, vorn, 1.45 * mm); M.compose(fu, Q.setFromEuler(new THREE.Euler(0.15 + (L ? 0 : 0.35), g.rotation.y, 0, 'YXZ')), S.setScalar(1.15 * mm)); this.fu.set(this.nr * 2 + s, M); this.gelenk[2 + s].lerpVectors(hu, fu, 0.5).addScaledVector(vorn, 0.4); void hinten;
    }
    this.scheitel = this.kopf.localToWorld(v3(0, 2.4, 0));
  }
}

export class Riese {
  constructor(root) {
    const g = this.g = new THREE.Group(); root.add(g); this.aermel = many('mt_aermel', 2); this.kreuze = many('mt_kreuz', 2); g.add(this.aermel.group, this.kreuze.group); this.haende = [0, 1].map(k => { const h = new Hand(g, 'mt_hand', GR), arm = new THREE.Object3D(), kr = new THREE.Object3D(); if (k) h.g.scale.x = -GR; return { h, arm, kr, p: v3(...HEIM[k]), ziel: null, k, griff: 0.62, halt: true, neig: 0 }; });
    this.kopf = new Kopf(g, { id: 'mt_gesicht', at: [0, 42, -80], kiefer: 'mt_kiefer', kieferAt: [0, -1.4, 0], augen: [[1.65, 0.95, 2.35, 0.78, 'lid'], [-1.65, 0.95, 2.35, 0.78, 'lid']], weit: 0.55, gross: 1.55, nick: [-0.1, 0.62], tempo: 0.16, ton: 'kichern', rate: 0.42, laut: 0.4, maul: 0.34, schief: 0.06 });
    this.kopf.g.scale.setScalar(1.55); for (const a of this.kopf.augen) { const neu = (o, id) => o.traverse(x => { if (x.isMesh) { x.geometry = geo(id); if (x.userData.line) { x.userData.line.visible = false; } } }); neu(a.e, 'mt_auge'); a.l?.forEach(q => neu(q, 'mt_lid')); a.e.traverse(x => { if (x.isMesh && x.material.defines?.OUTLINE) x.visible = false; }); a.l?.forEach(q => q.traverse(x => { if (x.isMesh && x.material.defines?.OUTLINE) x.visible = false; })); }
    this.gl = many('mt_pglied', 48, { line: false }); this.ha = many('mt_phand', 12, { line: false }); this.fu = many('mt_pfuss', 12, { line: false }); this.zahl(2); g.add(this.gl.group, this.ha.group, this.fu.group); this.puppen = [0, 1].map(k => new Puppe(g, k, this.gl, this.ha, this.fu, k)); this.puppen[0].p.set(-14, 0, -21); this.puppen[1].p.set(15, 0, -22); this.puppen[0].ry = 0.25; this.puppen[1].ry = -0.25; this.faden = new Faeden(g, 34); still(g); this.last = null; this.blick = v3(0, 0, 0); this.weg = 0;
  }
  /** So viele Puppen werden gezeichnet */
  zahl(n) { this.mehr = n > 2; this.gl.nur(n * 8); this.ha.nur(n * 2); this.fu.nur(n * 2); }
  /** Nur zeichnen, was im Blick liegt. unten: Puppen auf der Bühne, oben: Hände und Gesicht */
  sicht(unten, oben) { for (const o of [this.aermel.group, this.kreuze.group, this.kopf.g, ...this.haende.map(h => h.h.g)]) o.visible = oben; for (const p of this.puppen) p.g.visible = unten; for (const m of [this.gl, this.ha, this.fu]) m.group.visible = unten || this.mehr; this.faden.an = unten || oben; }
  /** Hand k an einen Ort bitten. null: zurück an ihren Platz */
  hole(k, p, halt = false) { const h = this.haende[k]; h.ziel = p; h.halt = p ? halt : true; }
  tick(dt, t, blick, riese) {
    this.blick.lerp(blick, 1 - Math.exp(-1.2 * dt)); this.kopf.tick(dt, t, this.blick); this.weg = damp(this.weg, riese ? 1 : 0, 2.5, dt); this.faden.los(); const kam = v3().setFromMatrixPosition(W.camera.matrixWorld);
    for (const H of this.haende) {
      const s = H.k ? 1 : -1, z = H.ziel ?? v3(...HEIM[H.k]).add(v3(1.1 * sin(t * 0.31 + H.k * 2), 0.9 * sin(t * 0.47 + H.k * 1.3), 0.8 * sin(t * 0.23 + H.k))); if (!H.ziel && this.weg > 0.01) { z.y += this.weg * 9; z.x += s * this.weg * 15; } H.v ??= v3(); A.copy(z).sub(H.p); const l = A.length(), v = min(H.tempo ?? 9, l * 1.5); H.v.lerp(A.multiplyScalar(l ? v / l : 0), 1 - Math.exp(-2.6 * dt)); H.p.addScaledVector(H.v, dt);
      const sch = v3(...SCHULTER[H.k]), d = H.p.clone().sub(sch), L = d.length(); d.divideScalar(L); H.arm.position.copy(H.p).addScaledVector(d, -0.4); H.arm.quaternion.setFromUnitVectors(v3(0, 0, 1), d); H.arm.scale.set(GR * 1.02, GR * 1.02, L / 8.8); H.arm.updateMatrix(); this.aermel.set(H.k, H.arm.matrix);
      const gi = H.h.g; gi.position.copy(H.p); gi.rotation.set(0.32 + 0.05 * sin(t * 0.4 + H.k) + (H.neig ?? 0), atan2(d.x, d.z) * 0.7, s * 0.06 * sin(t * 0.33)); H.kr_ = damp(H.kr_ ?? H.griff, H.halt ? 0.62 : H.griff, 3, dt); H.h.krumm(i => i === 4 ? H.kr_ * 0.75 : H.kr_ * (0.92 + 0.08 * sin(t * 0.6 + i * 1.1 + H.k * 2)));
      if (!H.halt) this.kreuze.hide(H.k); const pu = this.puppen[H.k]; if (H.halt) { H.kr.position.copy(H.p).add(v3(0, -4.2, 6.6)); H.kr.rotation.set(0.1 * sin(t * 0.47 + H.k), pu.ry * 0.6, 0.09 * sin(t * 0.62 + H.k * 2), 'YXZ'); H.kr.updateMatrixWorld(true); this.kreuze.set(H.k, H.kr.matrixWorld); if (pu.an && !pu.frei) { const o = i => H.kr.localToWorld(v3(...OESEN[i])); this.faden.zieh(o(0), pu.gelenk[0]); this.faden.zieh(o(1), pu.gelenk[1]); this.faden.zieh(o(2), pu.gelenk[2]); this.faden.zieh(o(3), pu.gelenk[3]); if (pu.scheitel) this.faden.zieh(o(4), pu.scheitel); for (let i = 0; i < 3; i++) this.faden.zieh(H.kr.localToWorld(v3((i - 1) * 0.6, 0, 0)), gi.localToWorld(v3((i - 1) * 0.35, -0.35, 1.5)), 0.05); } } void kam;
    }
    for (const p of this.puppen) p.tick(dt, t); if (this.last) { const H = this.haende[this.last.k], o = this.last.o; for (const [x, z] of [[-0.8, -1.4], [0.8, -1.4], [-0.8, 1.2], [0.8, 1.2]]) this.faden.zieh(o.localToWorld(v3(x, 0.9, z)), H.h.g.localToWorld(v3(x * 0.45, -0.4, 1.7)), 0.04); } this.faden.ende();
  }
  knarz() { play('k_marionette_hand', { at: v3(0, 26, -26), vol: 0.9, ref: 26 }); }
}
void lerp; void cos;
