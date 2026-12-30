// Gemeinsames für das Paket Z1: Hände am gemeinsamen Gerät, Stricke und Ketten, Tafel vor dem Platz.
import { THREE, W, v3, rig, net, leute, many } from '../spiel.js';
import { solid, body } from '../../kern/kulisse.js';

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), A = v3(), B = v3(), C = v3(), D = v3(), UP = v3(0, 1, 0), EINS = v3(1, 1, 1), VORN = v3(0, 0, -1), PALM = v3(0, -0.012, -0.062);
/** Rechnet dieses Gerät die Hände von Platz i aus der Brille? */
export const selbst = i => i === net.mySlot() && !net.auto;
/** Hält Platz i mit dieser Hand etwas fest? Kommt bei anderen aus der Haltung. */
export function haelt(i, side) { if (selbst(i)) return rig[side].active && rig[side].any; const p = leute.f[i]?.hand[side].pose; return p === 'griff' || p === 'faust'; }
/** Eigene Hand sichtbar an einen Griff heften: Nur das Bild der Hand rückt, die gemessene Lage bleibt. */
export function kleb(h, ort, q = null) { const m = h.model; if (q) m.quaternion.copy(q); m.position.copy(PALM).multiplyScalar(-1).applyQuaternion(m.quaternion).add(ort); }
/** Drehung, bei der die Hand in Richtung d zeigt */
export const zeige = (d, up = UP) => new THREE.Quaternion().setFromRotationMatrix(M.lookAt(v3(), d, up));
/** Weich nachziehen, unabhängig von der Bildrate */
export const nach = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

const zylinder = (tone, o) => { const g = new THREE.CylinderGeometry(1, 1, 1, o.eck ?? 6, 1, true); return solid(g, tone, o); };
/** Viele gerade Stücke in einem Aufruf: Stricke, Stangen, Zügel. teil(k, a, b, r) legt Stück k von a nach b. */
export class Strick {
  constructor(root, n, tone = 0.72, o = {}) { this.n = n; this.m = many(zylinder(tone, o), n, { line: o.umriss ?? true }); this.m.group.traverse(x => { x.userData.noShadow = true; }); root.add(this.m.group); for (let k = 0; k < n; k++) this.m.hide(k); }
  teil(k, a, b, r = 0.012) { D.copy(b).sub(a); const l = D.length() || 1e-4; Q.setFromUnitVectors(UP, D.divideScalar(l)); M.compose(C.copy(a).add(b).multiplyScalar(0.5), Q, A.set(r, l, r)); this.m.set(k, M); }
  /** Durchhängende Kurve von a nach b mit Länge L über die Stücke k0…k0+n-1. boden: tiefster Punkt */
  bogen(k0, n, a, b, L, r = 0.012, boden = -1e9) { const d = a.distanceTo(b), h = d < L ? Math.sqrt(Math.max(0, L * L - d * d)) * 0.5 : 0; B.copy(a); for (let i = 1; i <= n; i++) { const t = i / n, p = v3().lerpVectors(a, b, t); p.y = Math.max(p.y - 4 * h * t * (1 - t), Math.min(boden, a.y, b.y)); const q = B.clone(); this.teil(k0 + i - 1, q, p, r); B.copy(p); } }
  weg(k) { this.m.hide(k); }
}
/** Kette aus echten Gliedern (Modell id, Länge je Glied l, längs z) entlang eines Weges aus Punkten */
export class Kette {
  constructor(root, id, n, l) { this.n = n; this.l = l; this.m = many(id, n); root.add(this.m.group); this.m.group.traverse(x => { x.userData.noShadow = true; }); this.quer = new THREE.Quaternion().setFromAxisAngle(v3(0, 0, 1), Math.PI / 2); }
  /** weg(t, out): Ort bei t = 0…1. Es werden so viele Glieder gezeichnet, wie da sind, gleichmäßig verteilt. */
  leg(weg) { const n = this.n; weg(0, A); for (let k = 0; k < n; k++) { weg((k + 1) / n, B); C.copy(A).add(B).multiplyScalar(0.5); D.copy(B).sub(A); if (D.lengthSq() < 1e-8) D.set(0, 0, 1); Q.setFromUnitVectors(VORN, D.normalize()); if (k % 2) Q.multiply(this.quer); M.compose(C, Q, EINS); this.m.set(k, M); A.copy(B); } }
}
/** Anzeigetafel vor den eigenen Platz hängen (in werkzeug() rufen): x, y, z im Raum des Platzes */
export function tafel(S, x, y, z, s = 1, dreh = 0) { const st = S.st[net.mySlot()]; if (!st || !S.hud) return; S.hud.position.copy(st.localToWorld(v3(x, y, z))); S.hud.rotation.y = st.rotation.y + dreh; S.hud.scale.setScalar(s); S.hud.updateMatrixWorld(true); }
/** Höchstens so oft je Sekunde: takt.dran('name', 0.1) */
export class Takt { constructor() { this.z = {}; } dran(k, s) { if ((this.z[k] ?? -1) > W.t) return false; this.z[k] = W.t + s; return true; } }
/** Vorgabe für eine Bothand: Die Handfläche soll am Ort liegen, die Finger zeigen nach d */
export const bhand = (ort, d, pose = 'griff', up) => { const e = d.clone().normalize(); return { p: ort.clone().addScaledVector(e, -0.062).add(v3(0, 0.012, 0)), d: e, pose, up }; };
const QX = new THREE.Quaternion(), UM = new THREE.Quaternion().setFromAxisAngle(UP, Math.PI), XA = v3(1, 0, 0);
/** Figur umlegen, k = 0 steht, 1 liegt auf dem Rücken. Nur das Bild, nicht die Haltung. In weg() mit 0 aufrufen. */
export function umlegen(i, k, hoch = 0.13) { const f = leute.f[i]; if (!f || (!k && !f.gelegt)) return; f.gelegt = k; f.inner.quaternion.setFromAxisAngle(XA, k * Math.PI / 2).multiply(UM); f.inner.position.set(0, hoch * k, 0); }
/** Wasserfläche mit ziehenden Wellen, liegt auf y = 0 */
export function gewaesser(w, d, tone = 0.16, o = {}) { const g = new THREE.PlaneGeometry(w, d, o.seg ?? 1, o.seg ?? 1); g.rotateX(-Math.PI / 2); const m = body(g, tone, { line: 0, blood: o.blut, mat: { line: false, fluss: o.blut ? undefined : 1, wave: o.wave, alpha: o.alpha, own: true } }); m.userData.noShadow = true; return m; }
let schlieren = null;
/** Zeichnung für Blut: längliche Schlieren, helle Säume, kachelt in beide Richtungen */
function blutbild() {
  if (schlieren) return schlieren; const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); let n = 7; const f = () => (n = (n * 16807) % 2147483647) / 2147483647; g.fillStyle = 'rgb(118,118,118)'; g.fillRect(0, 0, S, S);
  for (let k = 0; k < 34; k++) { const x = f() * S, y = f() * S, l = 50 + f() * 130, b = 6 + f() * 17, t = k % 3 === 2 ? 205 : 52, sch = (f() - 0.5) * 40; for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) { g.fillStyle = `rgb(${t},${t},${t})`; g.beginPath(); g.moveTo(x + dx, y + dy - l / 2); g.bezierCurveTo(x + dx + b + sch, y + dy - l / 5, x + dx + b - sch, y + dy + l / 5, x + dx, y + dy + l / 2); g.bezierCurveTo(x + dx - b * 0.4 - sch, y + dy + l / 5, x + dx - b * 0.4 + sch, y + dy - l / 5, x + dx, y + dy - l / 2); g.fill(); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; t.minFilter = THREE.LinearMipmapLinearFilter; return schlieren = t;
}
/** Fluss aus Blut mit Schlieren. tile: Länge einer Kachel in m, um ganze Kacheln verschoben sieht er gleich aus. */
export function blutfluss(w, d, seg = 40, tile = 9) { const g = new THREE.PlaneGeometry(w, d, seg, seg), uv = g.attributes.uv.array; for (let i = 0; i < uv.length / 2; i++) { uv[i * 2] *= w / tile; uv[i * 2 + 1] *= d / tile; } g.rotateX(-Math.PI / 2); const m = body(g, 1, { line: 0, uv: true, blood: true, mat: { line: false, map: blutbild(), wave: true, own: true } }); m.userData.noShadow = true; return m; }
