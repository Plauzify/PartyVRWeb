// Erscheinungen im Rausch: Fische in der Luft, Pilze am Wegrand, winkende Hände, Falter, ein tanzendes Gerippe, Quallen, Farbspuren an den
// Händen, ein Auge am Himmel und ein Mond, der zwinkert. Nur der Raucher sieht sie. Höchstens fünf auf einmal, keine kommt näher als zwei Meter
// oder stellt sich in die Blickmitte. Alles wächst weich aus dem Nichts und schrumpft wieder dorthin.
import * as THREE from 'three';
import { U, TRIPU, RAUSCH } from './tusche.js';
import { W, rand, clamp, damp, wrap, v3 } from './welt.js';
import { make, info } from './modelle.js';
import { rig } from './rig.js';

const TAU = Math.PI * 2, P = v3(), Q = new THREE.Quaternion(), eins = a => a[Math.floor(rand(0, a.length))];
/** Wie viele Plätze eine Art belegt und wie viele Dinge sie zeigt */
const WAS = { fische: [2, 2], quallen: [2, 2], pilze: [2, 2], haende: [2, 2], falter: [2, 2], gerippe: [1, 1], spur: [1, 0], auge: [1, 0], mond: [1, 0] };
const neu = (id, h, o = {}) => make(id, { own: true, geist: 1 + h, ...o });

/** Bau und Bewegung je Art. g.userData: eigene Werte. t läuft im Tempo des Rauschs */
const BAU = {
  fische(i) { const g = neu('rt_fisch', rand()); return { g, gr: rand(0.35, 0.6), r: rand(2.8, 4.6), w: rand(0, TAU), y: rand(0.1, 1.3), tempo: (i % 2 ? -1 : 1) * rand(0.16, 0.3), geh(d, t, dt, M) { this.w += this.tempo * dt; const y = M.y + (this.y + 0.25 * Math.sin(t * 0.5 + this.r * 9)) * M.k; P.set(M.x + Math.cos(this.w) * this.r * M.k, y, M.z + Math.sin(this.w) * this.r * M.k);
    this.g.position.copy(P); this.g.rotation.set(0.12 * Math.cos(t * 0.5 + this.r * 9), -this.w + (this.tempo > 0 ? Math.PI : 0) + 0.22 * Math.sin(t * 4.2 + this.r), 0.1 * Math.sin(t * 1.1)); } }; },
  quallen() { const g = neu('rt_qualle', rand()); return { g, gr: rand(0.5, 0.9), r: rand(3, 5.5), w: rand(0, TAU), y: rand(0.4, 1.8), geh(d, t, dt, M) { this.w += 0.05 * dt; const z = t * 1.3 + this.r * 5, s = Math.sin(z);
    this.g.position.set(M.x + Math.cos(this.w) * this.r * M.k, M.y + (this.y + 0.35 * Math.sin(z - 0.9) * 0.4 + 0.3 * Math.sin(t * 0.23 + this.r)) * M.k, M.z + Math.sin(this.w) * this.r * M.k); this.streck = [1 + 0.13 * s, 1 - 0.15 * s, 1 + 0.13 * s]; this.g.rotation.set(0.14 * Math.sin(t * 0.4 + this.r), t * 0.1, 0.12 * Math.cos(t * 0.33)); } }; },
  pilze() { const g = neu('rt_pilz', rand()); return { g, gr: rand(0.9, 1.8), boden: true, geh(d, t) { this.streck = [1 + 0.03 * Math.sin(t * 1.4 + d), 1 + 0.05 * Math.sin(t * 1.4 + d + 2), 1 + 0.03 * Math.sin(t * 1.4 + d)]; this.g.rotation.set(0.06 * Math.sin(t * 0.7 + d), this.dreh, 0.08 * Math.sin(t * 0.9 + d * 2)); } }; },
  haende() { const g = neu('graphand', rand()), s = info('graphand').span[1]; return { g, gr: rand(0.7, 1.1) / s, boden: true, geh(d, t) { this.g.rotation.set(0.05 * Math.sin(t * 0.8), this.dreh, 0.42 * Math.sin(t * 2.1 + d * 3) * (0.6 + 0.4 * Math.sin(t * 0.4 + d))); } }; },
  falter() {
    const g = new THREE.Group(), h = rand(), l = neu('rt_leib', h + 0.4), a = new THREE.Group(), b = new THREE.Group(); a.add(neu('rt_falter', h)); const s = neu('rt_falter', h); b.add(s); b.rotation.y = 0; s.rotation.z = Math.PI; g.add(l, a, b); // der zweite Flügel ist der erste, umgeklappt: beide Seiten sind bemalt
    return { g, gr: rand(0.16, 0.28), w: rand(0, 50), r: rand(2.1, 3.4), vor: v3(), geh(d, t, dt, M) { const q = t * 0.33 + this.w; P.set(M.x + (Math.sin(q) * 0.75 + Math.sin(q * 2.3) * 0.35) * this.r * M.k, M.y + (0.25 + 0.35 * Math.sin(q * 1.7) + 0.06 * Math.sin(t * 5 + this.w)) * M.k, M.z + (Math.cos(q * 0.9) * 0.75 + Math.cos(q * 2.1 + 1) * 0.35) * this.r * M.k);
      const zx = P.x - M.x, zz = P.z - M.z, l = Math.hypot(zx, zz) || 1, m = 1.9 * M.k; if (l < m) { P.x = M.x + zx / l * m; P.z = M.z + zz / l * m; } const dx = P.x - this.g.position.x, dz = P.z - this.g.position.z; if (dx * dx + dz * dz > 1e-7) this.g.rotation.y += wrap(Math.atan2(-dx, -dz) - this.g.rotation.y) * (1 - Math.exp(-3 * dt)); this.g.position.copy(P); this.g.rotation.x = 0.3;
      const f = 0.25 + 0.85 * Math.sin(t * 6.5 + this.w); a.rotation.z = f; b.rotation.z = -f; } };
  },
  gerippe() {
    const g = new THREE.Group(), h = rand(), R = neu('rt_rumpf', h), GL = (l, o, p) => { const q = new THREE.Group(), m = neu('rt_glied', h); m.scale.set(0.42, l, 0.42); q.add(m); q.position.set(...o); p.add(q); return q; }; g.add(R);
    const A = [1, -1].map(s => { const o = GL(0.2, [0.12 * s, 0.39, 0], R), u = GL(0.19, [0, -0.2, 0], o); return [o, u, s]; }), B = [1, -1].map(s => { const o = GL(0.24, [0.055 * s, -0.01, 0], R), u = GL(0.24, [0, -0.24, 0], o); return [o, u, s]; });
    return { g, gr: rand(0.8, 1.2), boden: true, geh(d, t) { const z = t * 2.6 + d, s = Math.sin(z), c = Math.cos(z); this.g.rotation.y = this.dreh + 0.5 * Math.sin(t * 0.6); R.position.set(0.05 * s, 0.47 + 0.025 * Math.cos(z * 2), 0); R.rotation.set(0.08 * c, 0.3 * s, 0.14 * s);
      for (const [o, u, q] of A) { o.rotation.set(0.5 * Math.sin(z + q), 0, q * (1.5 + 0.7 * Math.sin(z + (q > 0 ? 0 : 2)))); u.rotation.set(-0.4, 0, q * (0.9 + 0.7 * Math.sin(z * 1 + q * 1.4))); } for (const [o, u, q] of B) { const k = Math.max(0, q * s); o.rotation.set(-1.0 * k, 0, 0.12 * q - 0.14 * s); u.rotation.x = 1.25 * k; } } };
  },
};

const SN = 26; let spur = null;
/** Farbbänder, die den eigenen Händen nachziehen */
function spurBau() {
  const n = SN * 2 * 2, g = new THREE.BufferGeometry(), ix = []; for (let h = 0; h < 2; h++) for (let i = 0; i < SN - 1; i++) { const q = (h * SN + i) * 2; ix.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); } g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); const w = new Float32Array(n * 3);
    for (let h = 0; h < 2; h++) for (let i = 0; i < SN; i++) for (let s = 0; s < 2; s++) w.set([s * 2 - 1, i / (SN - 1), h], ((h * SN + i) * 2 + s) * 3); g.setAttribute('w', new THREE.BufferAttribute(w, 3)); g.setIndex(ix);
  spur = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...TRIPU },
    vertexShader: 'attribute vec3 w; varying vec3 vw; void main(){ vw = w; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: `precision highp float; varying vec3 vw; ${RAUSCH} void main(){ float a = 1.0 - vw.y, b = 1.0 - abs(vw.x); gl_FragColor = vec4(regenbogen(vw.x * 0.45 + vw.y * 0.7 + vw.z * 0.4 - uTripT * 0.15) * (0.7 + 0.5 * b), uTrip * a * a * smoothstep(0.0, 0.35, b) * 0.75); }` }));
  spur.frustumCulled = false; spur.visible = false; spur.renderOrder = 18; spur.userData.noShadow = true; spur.punkte = [0, 1].map(() => Array.from({ length: SN }, () => v3())); W.scene.add(spur);
}
function spurLauf(dt, k, frisch) {
  const pos = spur.geometry.attributes.position, K = W.camera.getWorldPosition(v3()); spur.takt = (spur.takt ?? 0) + dt; const schieb = spur.takt > 0.024; if (schieb) spur.takt = 0;
  rig.hands.forEach((h, i) => { const L = spur.punkte[i], q = h.active ? h.palm : null; if (frisch || !q) { for (const p of L) p.copy(q ?? K); } else { if (schieb) { L.unshift(L.pop()); } L[0].copy(q); }
    for (let j = 0; j < SN; j++) { const p = L[j], a = L[Math.max(0, j - 1)], b = L[Math.min(SN - 1, j + 1)]; if (j) p.y += 0.05 * dt; P.subVectors(b, a).cross(Q_.subVectors(K, p)); const l = P.length(); P.multiplyScalar(l > 1e-7 ? 0.035 * k * Math.sin(Math.PI * Math.min(1, 0.25 + j / SN * 0.75)) / l : 0); const o = (i * SN + j) * 2; pos.setXYZ(o, p.x - P.x, p.y - P.y, p.z - P.z);
      pos.setXYZ(o + 1, p.x + P.x, p.y + P.y, p.z + P.z); } }); pos.needsUpdate = true;
}
const Q_ = v3();

class Spuk {
  constructor() { this.dinge = []; this.art = []; this.an = true; this.M = { x: 0, y: 1.6, z: 0, k: 1 }; }
  init(trip) { this.trip = trip; spurBau(); try { W.renderer.compile(spur, W.camera, W.scene); } catch { /* dann eben beim ersten Auftritt */ } this.root = new THREE.Group(); W.scene.add(this.root); }
  /** Zwei bis vier Arten, zusammen höchstens fünf Plätze */
  waehle(zuerst) { const alle = Object.keys(WAS), L = []; let frei = 5; const nimm = a => { if (!L.includes(a) && WAS[a][0] <= frei) { L.push(a); frei -= WAS[a][0]; } }; if (zuerst) nimm(eins(zuerst)); for (let i = 0; i < 9 && frei > 0 && L.length < 4; i++) nimm(eins(alle)); return L; }
  los(arten) { this.weg(true); this.art = this.an ? arten : []; this.neu = true; this.t = rand(0, 100); for (const a of this.art) for (let i = 0; i < WAS[a][1]; i++) { const x = BAU[a](i); x.art = a; x.i = i; x.da = 0; x.warte = 1.2 + this.dinge.length * 0.9 + rand(0, 1); x.g.visible = false; x.g.traverse(o => { o.userData.noShadow = true; }); this.dinge.push(x); this.root.add(x.g); } }
  weg(hart) { for (const x of this.dinge) x.g.removeFromParent(); this.dinge.length = 0; this.art = []; U.uAuge.value.w = U.uMond.value.w = 0; if (spur) spur.visible = false; void hart; }
  /** Neuer Fleck am Boden: seitlich vorn, wo gerade niemand hinschaut stört es am wenigsten */
  fleck(x) { const M = this.M, s = x.i % 2 ? 1 : -1, w = rig.yaw + s * rand(0.35, 1.0) + (x.art === 'gerippe' ? 0 : rand(-0.1, 0.1)), r = rand(3.2, 6.5) * M.k; x.g.position.set(M.x - Math.sin(w) * r, M.boden, M.z - Math.cos(w) * r); x.dreh = Math.atan2(M.x - x.g.position.x, M.z - x.g.position.z); }
  lauf(dt, k) {
    if (!k || !this.art.length) { if (spur) spur.visible = false; return; }
    const M = this.M, h = rig.head, e = this.neu ? 1 : 1 - Math.exp(-2.2 * dt), kr = rig.scale.x || 1; M.k = kr; M.x += (h.x - M.x) * e; M.y += (h.y - M.y) * e; M.z += (h.z - M.z) * e; const seat = rig.seatT ? 1.32 : 1.62; M.boden = Math.min(h.y - 0.9 * kr, rig.seatT ? h.y - seat * kr : rig.position.y); this.t += dt * this.trip.tempo; const t = this.t;
    for (const x of this.dinge) {
      if ((x.warte -= dt) > 0) continue; if (x.boden) { const w = x.g.visible ? Math.hypot(x.g.position.x - M.x, x.g.position.z - M.z) : 99; if (w > 11 * kr) x.fort = true; if (!x.g.visible || (x.fort && x.da < 0.02)) { x.fort = false; this.fleck(x); } } x.g.visible = true;
      x.da = damp(x.da, x.fort ? 0 : 1, 1.6, dt); x.geh(x.i * 2.3 + x.gr * 5, t, dt, M); const s = Math.max(1e-4, x.gr * kr * x.da * clamp(k * 1.3)); if (x.streck) x.g.scale.set(s * x.streck[0], s * x.streck[1], s * x.streck[2]); else x.g.scale.setScalar(s);
    }
    const auf = a => this.art.includes(a) ? 1 : 0, A = this.trip.alter; U.uAuge.value.w = auf('auge') * clamp((A - 3) * 0.4) * (0.72 + 0.28 * Math.sin(t * 0.5)) * (1 - 0.95 * clamp((Math.sin(t * 0.83) - 0.965) * 60)); U.uMond.value.w = auf('mond') * clamp((A - 2) * 0.4);
    if (auf('spur') && !rig.hideHands) { spurLauf(dt, k, this.neu || !spur.visible); spur.visible = true; } else spur.visible = false; this.neu = false;
  }
}
export const spuk = new Spuk();
