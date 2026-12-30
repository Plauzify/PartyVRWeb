// Bausteine, die mehrere Schrecken brauchen: Klauen, der Kriecher, Figuren, Tafeln, Gelände.
import * as THREE from 'three';
import { W, rand, clamp, wrap, v3 } from '../kern/welt.js';
import { rig } from '../kern/rig.js';
import { net } from '../netz/netz.js';
import { leute, nameOf } from '../figuren/leute.js';
import { Figur, GEST, WHO } from '../figuren/figur.js';
import { setz } from './buehne.js';
import { paar } from './paar.js';

const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M = new THREE.Matrix4(), P = new THREE.Vector3();
/** Hand ausrichten: f Richtung der Finger, r Richtung des Handrückens (im Raum des Elternteils) */
export const richte = (g, f, r) => { Z.set(...f).normalize().negate(); Y.set(...r).addScaledVector(Z, -Z.dot(Y.set(...r))).normalize(); X.crossVectors(Y, Z); g.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z)); return g; };
/** Klauenhand. o wie ding, dazu links, f und r (siehe richte). greif(k, spreiz): 0 gestreckt, 1 Faust */
export function klaue(b, o = {}) {
  const h = b.ding('hand_alt', o), k = h.k; if (o.links) h.scale.x *= -1; if (o.f) richte(h, o.f, o.r ?? [0, 1, 0]);
  h.greif = (v, spreiz = 0, welle = 0) => { for (let i = 0; i < 5; i++) { const w = clamp(v + welle * Math.sin(W.t * 6 + i * 1.1) * 0.12, -0.25, 1.1), a = k['f' + i + 0], c = k['f' + i + 1], d = k['f' + i + 2]; if (!a) return h; if (i) { a.rotation.set(-1.15 * w, -(i - 2.5) * 0.16 * spreiz, 0); c.rotation.x = -1.35 * w - 0.12; d.rotation.x = -0.95 * w - 0.12; } else { a.rotation.set(-0.5 * w, -0.7 * w, 0.4 * w); c.rotation.x = -0.6 * w; d.rotation.x = -0.6 * w; } } return h; };
  h.greif(o.greif ?? 0.15, o.spreiz ?? 0.4); return h;
}
/** Kriecher: Galopp mit Takt p (rad) und Weite w */
export function galopp(g, p, w = 1) { const k = g.k; if (!k.huefte) return g; const s = Math.sin, c = Math.cos, m = Math.max; for (const [n, o] of [['L', 0], ['R', 0.7]]) { k['arm' + n].rotation.x = 0.62 * w * s(p + o); k['elle' + n].rotation.x = -0.75 * w * m(0, c(p + o)); k['pfote' + n].rotation.x = 0.5 * w * m(0, c(p + o)); k['bein' + n].rotation.x = 0.6 * w * s(p + o + 2.9); k['schiene' + n].rotation.x = 0.7 * w * m(0, c(p + o + 2.9)); } k.huefte.position.y = 0.5 + 0.09 * w * s(p + 0.6); k.huefte.rotation.x = 0.16 * w * c(p + 0.6); k.kopf.rotation.x = -0.2 * w * c(p + 0.6); return g; }
/** Kriecher kriecht langsam, jedes Glied für sich */
export function kriech(g, p, w = 1) { const k = g.k; if (!k.huefte) return g; const s = Math.sin, m = Math.max; for (const [n, o, q] of [['L', 0, 1], ['R', Math.PI, -1]]) { k['arm' + n].rotation.x = 0.4 * w * s(p + o); k['elle' + n].rotation.x = -0.5 * w * m(0, Math.cos(p + o)); k['bein' + n].rotation.x = 0.36 * w * s(p + o + 3.4); k['schiene' + n].rotation.x = 0.45 * w * m(0, Math.cos(p + o + 3.4)); k['arm' + n].rotation.z = 0.1 * q * s(p); } k.brust.rotation.set(0, 0.14 * w * s(p), 0.1 * w * s(p + 1)); return g; }
/** Höhe der Landschaft an einem Weltort, sonst der Boden unter dem Spieler */
export const bahn = () => { const b = globalThis.brett?.bahn ?? globalThis.bahn; return b?.root?.visible !== false && b?.hoehe ? b : null; };
export const grund = (x, z) => { const h = bahn()?.hoehe(x, z); return Number.isFinite(h) ? h : rig.position.y; };
/** Eine zweite Figur, die niemand sonst sieht. tun(f, t) stellt Kopf und Hände, nach(f) darf danach Knochen verbiegen. Blickt nach −z */
export function gestalt(b, who, o = {}) {
  const f = new Figur(who, { shadow: false }); f.tropft = f.tropf = false; f.showShadow = false; const g = new THREE.Group(); g.add(f); (o.an ?? b.raum).add(g); g.f = f; g.k = f.bn; setz(g, o.p, o.r, o.s); if (o.sitz) f.sit = true;
  if (o.oben !== false) b.oben(g, o); else b.wegwerf.push(f.sk.mesh.material); const t0 = W.t; g.tun = o.tun ?? null; g.nach = o.nach ?? null; g.maul = v => { g.mund = v; return g; };
  const takt = dt => { const t = W.t - t0; if (!g.visible) return; GEST[o.gest ?? 'ruhe'](f, t, 0); if (o.sitz) { f.head.p.y -= 0.4; f.hand.L.p.set(-0.2, 0.9, -0.4); f.hand.R.p.set(0.2, 0.9, -0.4); } g.tun?.(f, t); f.update(dt); if (g.mund !== undefined) f.bn.jaw.rotation.x = 0.03 + 0.85 * g.mund; g.nach?.(f, t); }; b.immer(takt); g.visible = true; takt(0.016); return g;
}
export const ichWer = () => net.slots[net.mySlot()]?.who ?? 0;
/** Um wen es geht: allein immer du selbst, zu zweit im Wagen einer von beiden, auf beiden Geräten derselbe */
const opfer = () => paar.an >= 0 && paar.opfer >= 0 ? paar.opfer : net.mySlot();
export const opferWer = () => net.slots[opfer()]?.who ?? 0;
export const meinName = () => nameOf(opfer()) || 'Du';
/** Der Mitspieler, der dir am nächsten sitzt und zu sehen ist: {f, i, d} oder null */
export function nachbar(max = 4.5) { let n = null; leute.f.forEach((f, i) => { if (i === net.mySlot() || !f.visible) return; const d = leute.head(i, P).distanceTo(rig.head); if (d < max && d > 0.35 && (!n || d < n.d)) n = { f, i, d }; }); return n; }
export const andere = () => leute.f.map((f, i) => ({ f, i })).filter(x => x.i !== net.mySlot() && x.f.visible);
export { WHO, leute, net, nameOf, rand, wrap, v3 };
/** Tafel im Stil des Spiels zeichnen */
export const rahmen = (g, w, h, papier = false) => { g.fillStyle = papier ? '#e6e6e6' : '#131313'; g.fillRect(0, 0, w, h); g.strokeStyle = papier ? '#111' : '#808080'; g.lineWidth = w * 0.006; g.strokeRect(w * 0.006, w * 0.006, w * 0.988, h - w * 0.012); g.strokeStyle = papier ? '#111' : '#eee'; g.lineWidth = w * 0.004; g.strokeRect(w * 0.022, w * 0.022, w * 0.956, h - w * 0.044); };
export const schreib = (g, s, x, y, px, o = {}) => { g.font = `${px}px ${o.font ?? 'Text'}`; g.textAlign = o.mitte === false ? 'left' : 'center'; g.textBaseline = 'middle'; g.fillStyle = o.ton ?? '#eee'; g.fillText(s, x, y); };
/** Handabdruck als Zeichnung, Mitte (x, y), Größe s in Bildpunkten: Ballen, einzelne Fingerglieder, Schlieren nach unten */
export function abdruck(g, x, y, s, dreh = 0, links = false, farbe = '#ff0000') {
  g.save(); g.translate(x, y); g.rotate(dreh); if (links) g.scale(-1, 1); g.fillStyle = g.strokeStyle = farbe; g.lineCap = 'round'; const z = (i, k = 1) => Math.abs(Math.sin(i * 12.9 + x * 0.37 + k * 3.1)), fleck = (X, Y, a, b, w = 0) => { g.beginPath(); for (let i = 0; i <= 18; i++) { const q = i / 18 * 6.2832, e = 0.88 + 0.2 * z(i, X); const u = Math.cos(q) * a * e, v = Math.sin(q) * b * e; g[i ? 'lineTo' : 'moveTo'](X + u * Math.cos(w) - v * Math.sin(w), Y + u * Math.sin(w) + v * Math.cos(w)); } g.fill(); };
  fleck(s * 0.17, s * 0.06, s * 0.15, s * 0.3, 0.15); fleck(-s * 0.18, s * 0.12, s * 0.16, s * 0.24, -0.5); fleck(0, -s * 0.2, s * 0.32, s * 0.12, 0.08); fleck(0, s * 0.3, s * 0.2, s * 0.09);
  for (let i = 0; i < 5; i++) { const a = i ? -0.36 + (i - 1) * 0.24 : -1.05, L = [0.78, 0.94, 1.06, 0.98, 0.78][i] * s, r0 = i ? 0.42 * s : 0.36 * s; for (let k = 0; k < (i ? 3 : 2); k++) { const q = r0 + (L - r0) * (i ? [0.1, 0.48, 0.86][k] : [0.2, 0.8][k]); fleck(Math.sin(a) * q, -Math.cos(a) * q, s * (i ? 0.062 : 0.075), s * 0.095, a); } }
  for (let i = 0; i < 6; i++) { const u = (i - 2.5) * s * 0.11, l = s * (0.25 + 0.75 * z(i)); g.lineWidth = s * (0.02 + 0.035 * z(i, 2)); g.beginPath(); g.moveTo(u, s * 0.15); g.lineTo(u + s * 0.02, s * 0.2 + l); g.stroke(); } g.restore();
}
