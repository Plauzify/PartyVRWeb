// Der Tod: hängt an einer Schiene im Turm, sieht dir nach und fährt um Mitternacht heraus, um mit der Sense über den Ring zu mähen.
import * as THREE from 'three';
import { v3, clamp, lerp, ease } from '../../kern/welt.js';
import { make, many } from '../../kern/modelle.js';
import { solid } from '../../kern/kulisse.js';
import { play } from '../../kern/ton.js';
import { fx } from '../../kern/effekte.js';
import { Kopf, Arm, still } from '../leben.js';
import { Fein } from './uhrwerk-form.js';
const { sin, cos, PI, atan2, max } = Math, TAU = PI * 2, HEIM = -80.5, M = new THREE.Matrix4();
export const SCHIENE = 37.5;

export class Tod {
  constructor(root) {
    const G = this.g = new THREE.Group(); root.add(G); this.leib = new Fein(G, 'uw_todleib', 48);
    this.kopf = new Kopf(G, { id: 'uw_todkopf', at: [0, 16.1, 0.35], kiefer: 'uw_todkiefer', kieferAt: [0, 1.2, 0.1], augen: [[0.72, 2.12, 1.28, 0.95, 'glut'], [-0.72, 2.12, 1.28, 0.95, 'glut']], weit: 1.0, tempo: 0.3, nick: [-0.2, 0.75], ton: 's_atem', rate: 0.45, laut: 0.7, maul: 0.42 });
    this.sense = new Fein(G, 'uw_sense', 48); const kf = this.kopf.g; this.kopffern = make('uw_todkopf~', { line: false }); this.kopfnah = kf.children[0]; kf.add(this.kopffern); this.arme = [1, -1].map(s => ({ s, a: new Arm(G, 'uw_aermel', 2.7, 5.4, 5.4, v3(s * 0.9, -0.5, -0.4)), von: v3(s * 3.7, 13.2, 0.3) }));
    this.kette = many(solid(new THREE.CylinderGeometry(0.11, 0.11, 1, 6).translate(0, 0.5, 0), 0.14), 2, { line: false }); root.add(this.kette.group); still(G); still(this.kette.group);
    /** f: Fahrt vom Turm zur Nabe, k: Haltung (0 Sense aufrecht, 1 Mähen), phi: Blickrichtung */
    this.f = 0; this.k = 0; this.phi = 0; this.heim = null; this.q0 = new THREE.Quaternion().setFromEuler(new THREE.Euler(-PI / 2 + 0.06, 0, 0.1)); this.q1 = new THREE.Quaternion(); this.auge = v3(); this._stell(0);
  }
  _stell(t) {
    const G = this.g, f = this.f, oy = 10.5 + 3.4 * sin(PI * clamp(f * 1.15)) - 0.6 * f, k = this.k; G.position.set(0.25 * sin(t * 0.23) * (1 - f), oy + 0.22 * sin(t * 0.37), lerp(HEIM, 0, f)); G.rotation.y = this.phi + 0.05 * sin(t * 0.19) * (1 - k);
    const p1 = v3(1.5, 3.5, 4.5), z = v3(0, 2.6 - oy, 26).sub(p1).normalize(), x = v3(1, 0, 0).addScaledVector(z, -z.x).normalize(), y = z.clone().cross(x); this.q1.setFromRotationMatrix(M.makeBasis(x, y, z)); const S = this.sense.g; S.position.set(4.7, 5.4 + 0.15 * sin(t * 0.4), 3.7).lerp(p1, k); S.quaternion.copy(this.q0).slerp(this.q1, k); S.scale.setScalar(lerp(1, 1.13, k)); S.updateMatrix();
    for (const { s, a, von } of this.arme) a.setz(von, v3(0, 0.3, s > 0 ? 0 : 5.6).applyMatrix4(S.matrix)); for (const s of [1, -1]) this.kette.set(s > 0 ? 0 : 1, M.compose(v3(G.position.x + s * 1.5, oy + 13.6, G.position.z - 0.4), new THREE.Quaternion(), v3(1, max(0.1, SCHIENE - oy - 13.6), 1)));
  }
  tick(dt, t, auge) { if (this.heim) { const h = this.heim; h.t += dt; const x = clamp(h.t / 5); this.f = lerp(h.f, 0, ease.both(x)); this.k = lerp(h.k, 0, ease.both(clamp(h.t / 1.8))); this.phi = lerp(h.phi, 0, ease.both(clamp(h.t / 3))); if (x >= 1) this.heim = null; } this._stell(t); const d = auge.distanceTo(this.g.position), nah = d < 48; this.leib.zeig(d); this.sense.zeig(d); this.kopfnah.visible = nah; this.kopffern.visible = !nah; for (const m of [this.kopf.kiefer, ...this.arme.flatMap(q => [q.a.o, q.a.u])]) m.userData.line.visible = nah; this.leib.g.scale.z = 1 + 0.03 * sin(t * 0.55); this.kopf.tick(dt, t, auge); }
  zurueck() { this.phi = atan2(sin(this.phi), cos(this.phi)); this.heim = { t: 0, f: this.f, k: this.k, phi: this.phi }; }
  /** Herausfahren, einmal rundum mähen, zurück. hin, rund: Sekunden. hieb(w) je getroffenem Wagen */
  async maehen(S, wagen = [], hieb = () => {}, hin = 3.4, rund = 6.4) {
    this.heim = null; const f0 = this.f, off = S.onStop(() => this.zurueck()); play('k_uhrwerk_kette', { at: v3(0, 18, -60), vol: 1, ref: 40, rate: 0.7 }); await S.tween(hin, x => { this.f = lerp(f0, 1, ease.both(x)); this.k = ease.both(clamp((x - 0.45) / 0.55)); }, ease.line);
    const offen = new Set(wagen), W = wagen.map(w => { const a = atan2(w.position.x, w.position.z); return [w, a > 0 ? a - TAU : a]; }); let n = 0; await S.tween(rund, x => { this.phi = -TAU * x; if (this.phi < -n * 1.25) { n++; const a = this.phi - 0.3; play('k_uhrwerk_sense', { at: v3(sin(a) * 25, 2.5, cos(a) * 25), vol: 1, ref: 14, rate: 0.9 + 0.05 * (n % 3) }); } const a = this.phi - 0.35, p = v3(sin(a) * 24.5, 1.6, cos(a) * 24.5); fx.strich(p, v3(sin(a + 0.09) * 25.5, 1.5, cos(a + 0.09) * 25.5), 0.05, 0.3, 1, 0.5); for (const [w, q] of W) if (offen.has(w) && a <= q) { offen.delete(w); hieb(w); } }, x => x * x * (3 - 2 * x) * 0.6 + x * 0.4);
    for (const w of offen) hieb(w); S.offs?.delete?.(off); this.phi = 0; this.zurueck();
  }
}
