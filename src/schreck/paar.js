// Zwei Menschen in einem Wagen sehen dieselben Monster und dieselben Schrecken zur selben Zeit. Wer den niedrigeren Platz hat, rechnet, der andere zeigt dasselbe.
// Alle anderen im Raum erfahren davon nichts: Die Nachrichten gelten nur, wenn sie vom eigenen Partner kommen.
import * as THREE from 'three';
import { W, v3 } from '../kern/welt.js';
import { net } from '../netz/netz.js';
import { leute } from '../figuren/leute.js';

const Q = new THREE.Quaternion();
export const paar = {
  brett: null, ok: true, gehoert: -1e9, war: null, zuletzt: -1e9,
  /** Platz, dessen Name und Figur gerade dran sind. Auf beiden Geräten derselbe */
  opfer: -1,
  /** Platz des Menschen, der mit mir im Wagen sitzt, sonst −1 */
  get an() { const m = net.mySlot(), B = this.brett; if (!net.active || net.auto || !B?.imTeam) return -1; return B.team(m)?.find(j => j !== m && net.slots[j] && !net.slots[j].bot) ?? -1; },
  /** Rechnet mein Partner für uns beide? */
  get folgt() { const a = this.an; return a >= 0 && a < net.mySlot(); },
  /** Passt es beim Partner gerade? Wer sich acht Sekunden lang nicht meldet, hält den anderen nicht auf */
  get bereit() { return this.an < 0 || W.t - this.gehoert > 8 || this.ok; },
  melde(ok) { if (this.an < 0 || (ok === this.war && W.t - this.zuletzt < 2.5)) return; this.war = ok; this.zuletzt = W.t; net.send('sch_da', ok); },
  hoert(ok) { this.ok = ok; this.gehoert = W.t; },
  /** Kopf und Blickrichtung von Platz j in der Welt */
  sicht(j, kopf, blick) { const f = leute.f[j]; leute.head(j, kopf); blick.set(0, 0, -1).applyQuaternion(f.getWorldQuaternion(Q).multiply(f.head.q)); },
  finger(j) { const h = leute.f[j]?.hand; return h?.L.pose === 'finger' || h?.R.pose === 'finger'; },
  /** Blick waagerecht als Winkel */
  yaw(b) { return Math.atan2(-b.x, -b.z); }, v: v3,
};
