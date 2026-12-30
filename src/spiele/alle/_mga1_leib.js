// Stellen am Körper eines Spielers, an denen etwas haftet: Egel, Nadeln, Fliegen.
import { rig, leute, v3, clamp } from '../spiel.js';

const UP = v3(0, 1, 0), H = v3(), B = v3(), C = v3(), D = v3(), F = v3(), G = v3();
/** teil: 0 linker Arm, 1 rechter Arm, 2 Brust links, 3 Brust rechts. s läuft vom Handgelenk oder Bauch (0) bis zum Hals (1). out Ort, dir Richtung zum Hals, nor Haut */
export function amLeib(g, i, teil, s, out, dir, nor) {
  leute.head(i, H); const ich = i === g.mich, w = ich ? rig.yaw : g.st[i].rotation.y, k = teil % 2 ? 1 : -1, t = clamp(s);
  if (teil > 1) { out.set(k * (0.09 - 0.03 * t), -0.62 + 0.46 * t, -0.135 - 0.03 * Math.sin(t * 3)).applyAxisAngle(UP, w).add(H); dir.set(-0.15 * k, 1, 0).applyAxisAngle(UP, w).normalize(); nor.set(0, 0.1, -1).applyAxisAngle(UP, w).normalize(); return out; }
  const S = teil ? 'R' : 'L'; if (ich) { B.copy(rig[S].pos); C.set(0, 0, 1).applyQuaternion(rig[S].quat); } else { leute.handAt(i, S, B); C.copy(D.set(k * 0.19, -0.26, 0.02).applyAxisAngle(UP, w).add(H)).sub(B).normalize(); }
  D.copy(B).addScaledVector(C, 0.25); F.set(k * 0.19, -0.25, 0.03).applyAxisAngle(UP, w).add(H); G.set(k * 0.07, -0.17, -0.07).applyAxisAngle(UP, w).add(H);
  if (t < 0.4) { out.lerpVectors(B, D, t / 0.4); dir.copy(C); } else if (t < 0.8) { out.lerpVectors(D, F, (t - 0.4) / 0.4); dir.copy(F).sub(D).normalize(); } else { out.lerpVectors(F, G, (t - 0.8) / 0.2); dir.copy(G).sub(F).normalize(); }
  nor.set(0, 1, 0).addScaledVector(dir, -dir.y); if (nor.lengthSq() < 0.05) nor.set(k, 0, 0); nor.normalize(); return out.addScaledVector(nor, t < 0.4 ? 0.036 : 0.05);
}
