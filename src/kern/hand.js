// Fingerhaltungen und die eigenen Hände. Handraum: Handgelenk im Ursprung, Finger nach -z, Handrücken nach +y.
import * as THREE from 'three';
import { skinned, has } from './modelle.js';
import { clamp, damp } from './welt.js';

// je Finger [Grundgelenk, Endglied] in Grad, dazu Spreizung. Finger 0 ist der Daumen.
export const POSES = {
  offen: [[8, 6], [12, 16], [10, 14], [14, 18], [20, 24]],
  faust: [[46, 52], [84, 98], [86, 100], [86, 100], [84, 98]],
  zeigen: [[44, 50], [2, 4], [84, 98], [86, 100], [84, 98]],
  finger: [[48, 56], [86, 100], [0, 2], [86, 100], [86, 100]],
  griff: [[30, 34], [58, 70], [62, 74], [64, 76], [64, 76]],
  pistole: [[24, 22], [34, 44], [74, 86], [76, 88], [76, 88]],
  kippe: [[14, 12], [16, 10], [18, 12], [62, 76], [70, 84]],
  flach: [[0, 0], [2, 4], [2, 4], [2, 4], [4, 6]],
  daumen: [[-26, -14], [84, 98], [86, 100], [86, 100], [84, 98]],
};
export const POSE_LIST = Object.keys(POSES);
const D = Math.PI / 180, q = new THREE.Quaternion(), ax = new THREE.Vector3();

/** Finger setzen. bones: Knochenliste, key(finger, glied) -> Name, frame: Handraum im Knochenraum, s: 1 rechts */
export class Fingers {
  constructor(bones, key, frame, s) { this.b = Array.from({ length: 5 }, (_, i) => [bones[key(i, 0)], bones[key(i, 1)]]); this.x = new THREE.Vector3(1, 0, 0).applyQuaternion(frame); this.y = new THREE.Vector3(0, 1, 0).applyQuaternion(frame); this.z = new THREE.Vector3(0, 0, 1).applyQuaternion(frame); this.s = s; this.now = POSES.offen.map(p => p.slice()); }
  update(pose, dt, squeeze = null) {
    const p = POSES[pose] ?? POSES.offen;
    for (let i = 0; i < 5; i++) for (let k = 0; k < 2; k++) {
      this.now[i][k] = damp(this.now[i][k], p[i][k], 18, dt); const a = this.now[i][k] * D, B = this.b[i][k]; if (!B) continue;
      if (i === 0) { ax.copy(this.y).multiplyScalar(-this.s * 0.8).addScaledVector(this.x, -0.35).addScaledVector(this.z, -0.45 * this.s).normalize(); B.quaternion.setFromAxisAngle(ax, a); }
      else B.quaternion.setFromAxisAngle(this.x, -a);
    }
  }
}

const STYLE = ['handschuh', 'haut', 'leder', 'knochen', 'kralle', 'handschuh', 'kralle', 'binde'];
export const handStyle = who => STYLE[who] ?? 'handschuh';

/** Eigene Hand mit Halterung für Werkzeug (hold) und Raucherzeug (gadget) */
export class HandModel extends THREE.Group {
  constructor(side, who) { super(); this.side = side; this.s = side === 'R' ? 1 : -1; this.mount = new THREE.Group(); this.mount.position.set(0, -0.004, -0.062); this.add(this.mount); this.pose = 'offen'; this.kick = 0; this.setWho(who); }
  setWho(who) {
    const id = `hand_${handStyle(who)}_${this.side}`; if (this.modell === id || !has(id)) return; this.modell = id;
    this.model?.group.removeFromParent(); this.model = skinned(id, {}); this.add(this.model.group); this.fingers = new Fingers(this.model.bones, (i, k) => `f${i}${k}`, new THREE.Quaternion(), this.s);
  }
  /** flach: am Bildschirm knickt der Unterarm nach unten weg, sonst verdeckt der Ärmel die Mitte */
  update(dt, flach = false) { this.model?.bones.fore?.rotation.set(flach ? 0.8 : 0, flach ? 0.4 * this.s : 0, 0); this.kick = damp(this.kick, 0, 9, dt); this.model?.group.position.set(0, 0.01 * this.kick, 0.05 * this.kick); this.mount.position.set(0, -0.004 + 0.012 * this.kick, -0.062 + 0.06 * this.kick); this.mount.rotation.x = 0.35 * this.kick; this.fingers?.update(this.pose, dt); }
}
