// Gemeinsames für das Paket mgd4 (3 gegen 1): baut auf der Grundlage aus _mgd1.js auf. Leben des Einzelnen, Haltungen der Bots, Richtungen von Kopf und Händen, Lichtstrahlen.
import { THREE, v3, rig, net, leute, fx, play } from '../spiel.js';
import { Drei } from './_mgd1.js';
import { figur } from '../../kern/treffer.js';
export * from './_mgd1.js';

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = v3(), D = v3(), OBEN = v3(0, 1, 0);
/** Ort auf Zentimeter gerundet als Liste, fürs Netz */
export const zahl = p => [p.x, p.y, p.z].map(x => +x.toFixed(2));
export class Vier extends Drei {
  constructor(s, o) {
    super(s, o); this.sl = this.sl0 = 0;
    this.on('sl', d => { const p = d.p ? v3(...d.p) : leute.head(this.solo).add(v3(0, -0.3, 0)); this.sl = Math.max(0, this.sl - d.n); fx.blood(p, 18 + 6 * d.n, 0.06); play('blut', { at: p, vol: 0.8 }); leute.f[this.solo]?.zuck(0.8); if (this.mich === this.solo) { play('treffer', { vol: 0.8 }); for (const h of rig.hands) h.buzz(1, 200); } this.beiSolo?.(d, p); if (this.sl <= 0 && this.chef) this.sieg(0); });
  }
  /** Der Einzelne hat n Leben. In neu() rufen, abziehen mit treffSolo auf genau einem Gerät */
  soloLeben(n) { this.sl = this.sl0 = n; }
  treffSolo(n = 1, p = null) { if (this.running) this.send('sl', { n, p: p ? zahl(p) : null }); }
  /** Geschosse treffen die wahre Körperform */
  trifft(a, b, j, r = 0.04) { const t = figur(j, a, b, r); return t ? (t.stelle === 'kopf' ? 'kopf' : 'koerper') : null; }
  // --- Richtungen, egal wer den Platz steuert ---
  kopfQ(i, out = new THREE.Quaternion()) { if (i === this.mich) return out.copy(rig.headQuat); const f = leute.f[i]; return f.getWorldQuaternion(out).multiply(f.head.q); }
  blickR(i) { return v3(0, 0, -1).applyQuaternion(this.kopfQ(i, Q)); }
  handR(i, s) { if (i === this.mich) return rig[s].dir; const f = leute.f[i]; return v3(0, 0, -1).applyQuaternion(f.getWorldQuaternion(Q).multiply(f.hand[s].q)); }
  // --- Bots ---
  /** Ort neben dem Bot in seiner Blickrichtung. k: Größe */
  lok(b, x, y, z, k = 1) { const c = Math.cos(b.yaw), s = Math.sin(b.yaw); return v3(b.pos.x + (x * c + z * s) * k, b.pos.y + y * k, b.pos.z + (z * c - x * s) * k); }
  richt(b, x, y, z) { const c = Math.cos(b.yaw), s = Math.sin(b.yaw); return v3(x * c + z * s, y, z * c - x * s).normalize(); }
  arm(b, s, x, y, z, d, pose = 'griff', k = 1) { b[s] = { p: this.lok(b, s === 'L' ? -x : x, y, z, k), d: d ?? this.richt(b, 0, 0, -1), pose }; }
  /** Zuruf mit Pause, damit er nicht dauernd kommt */
  meld(text, pause = 2.5, s = 1.2, size = 0.14) { if ((this.md ??= {})[text] > this.t) return; this.md[text] = this.t + pause; const k = rig.scale.x, y = rig.yaw; fx.word(text, rig.head.add(v3(-Math.sin(y) * 2.1, 0.16, -Math.cos(y) * 2.1).multiplyScalar(k)), size * k, { life: s }); }
  neu() { super.neu(); this.md = {}; this.cd = {}; this.starr = {}; }
  /** Kurz außer Gefecht: läuft nicht. Nur auf dem Gerät rufen, das i rechnet */
  lahm(i, s) { this.starr[i] = true; (this.bis ??= {})[i] = this.t + s; }
  immer(dt) { super.immer(dt); if (this.running) for (const i in this.bis) if (this.t > this.bis[i]) { delete this.bis[i]; this.starr[i] = false; } }
}
/** Helle Strahlen in einem Zeichenaufruf */
export class Strahlen {
  constructor(root, n, ton = 1, alpha = 0.92) { this.m = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 8, 1, true).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(ton, ton, ton), transparent: true, opacity: alpha, depthWrite: false }), n); this.m.frustumCulled = false; this.m.userData.own = true; this.m.userData.noShadow = true; root.add(this.m); this.n = n; for (let i = 0; i < n; i++) this.weg(i); }
  weg(i) { M.makeScale(0, 0, 0); this.m.setMatrixAt(i, M); this.m.instanceMatrix.needsUpdate = true; }
  set(i, a, b, r = 0.04) { D.copy(b).sub(a); const l = D.length() || 1e-4; Q.setFromUnitVectors(OBEN, D.divideScalar(l)); M.compose(a, Q, S.set(r, l, r)); this.m.setMatrixAt(i, M); this.m.instanceMatrix.needsUpdate = true; }
}
void net;
