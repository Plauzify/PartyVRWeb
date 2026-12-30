// Lebensuhr auf der Armatur: ein Rundinstrument aus Email. Den Zeiger bewegt der Knochen zeiger0 (und zeiger1) in wagen-leben.js,
// hier entsteht nur das Zifferblatt mit Leben, Münzen und Sternen. Gemalt wird allein, wenn sich eine Zahl ändert.
import * as THREE from 'three';
import { v3 } from '../kern/welt.js';
import { info } from '../kern/modelle.js';
import { TITLE } from '../kern/text.js';

const R = 0.0704, PX = 384, grau = t => `rgb(${t * 255 | 0},${t * 255 | 0},${t * 255 | 0})`;
/** Winkel des Zeigers bei Anteil k: von links unten (leer) bis rechts unten (voll), im Uhrzeigersinn, 0 zeigt nach oben */
export const winkel = k => (-120 + 240 * k) / 57.3;
export class Uhr {
  /** Ein Netz für alle Insassen: Alle im Wagen teilen sich Leben, Münzen und Sterne */
  constructor(traeger, id) {
    const P = info(id).points ?? {}, pos = [], uv = [], idx = []; this.w = { hp: 100, max: 100, coins: 0, stars: 0 }; this.alt = '';
    for (const k of [0, 1]) { const p = P['uhr' + k], q = P['uhrn' + k]; if (!p || !q) continue;
      const n = v3(...q).sub(v3(...p)).normalize(), x = v3(0, 1, 0).cross(n).normalize(), y = n.clone().cross(x), m = v3(...p).addScaledVector(n, 0.0005), a = pos.length / 3; pos.push(...m); uv.push(0.5, 0.5);
      for (let i = 0; i < 28; i++) { const w = i / 28 * Math.PI * 2, c = Math.cos(w), s = Math.sin(w), v = m.clone().addScaledVector(x, c * R).addScaledVector(y, s * R); pos.push(...v); uv.push(0.5 + c / 2, 0.5 + s / 2); idx.push(a, a + 1 + i, a + 1 + (i + 1) % 28); } }
    if (!idx.length) return;
    this.c = document.createElement('canvas'); this.c.width = this.c.height = PX; this.map = new THREE.CanvasTexture(this.c); this.map.colorSpace = THREE.NoColorSpace; this.map.anisotropy = 4;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    this.netz = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: this.map })); this.netz.userData.noShadow = true; traeger.add(this.netz); this.mal();
  }
  /** Anteil des Lebens, 0 bis 1 */
  get anteil() { return Math.max(0, Math.min(1, this.w.hp / this.w.max)); }
  /** Neue Zahlen. Ergebnis: true, wenn sich etwas geändert hat */
  werte({ hp, max, coins, stars }) { const w = this.w; if (w.hp === hp && w.max === max && w.coins === coins && w.stars === stars) return false; w.hp = hp; w.max = max; w.coins = coins; w.stars = stars; if (this.netz) this.mal(); return true; }
  mal() {
    const { hp, max, coins, stars } = this.w, neu = [Math.ceil(hp), max, coins, stars].join(); if (neu === this.alt) return; this.alt = neu; const g = this.c.getContext('2d'), M = PX / 2;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = grau(0.06); g.fillRect(0, 0, PX, PX); g.translate(M, M); g.lineCap = 'butt'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const A = k => winkel(k) - Math.PI / 2, bogen = (a, b, r, w, f) => { g.beginPath(); g.arc(0, 0, r, A(a), A(b)); g.lineWidth = w; g.strokeStyle = f; g.stroke(); };
    // Skala: unten Blut, darüber heller Ring bis zum Zeiger, damit man den Stand auch aus dem Augenwinkel liest
    bogen(0, 1, 158, 20, grau(0.2)); bogen(0, hp / max, 158, 20, grau(0.86)); bogen(0, 0.15, 158, 20, 'rgb(96,8,8)');
    for (const [x, y, r] of [[-150, 98, 13], [-168, 66, 8], [-128, 112, 7], [-146, 124, 5], [-172, 36, 5]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = 'rgb(96,8,8)'; g.fill(); }
    for (let i = 0; i <= 20; i++) { const w = A(i / 20), l = i % 5 ? 10 : 24; g.beginPath(); g.moveTo(Math.cos(w) * 143, Math.sin(w) * 143); g.lineTo(Math.cos(w) * (143 - l), Math.sin(w) * (143 - l)); g.lineWidth = i % 5 ? 3 : 7; g.strokeStyle = grau(0.92); g.stroke(); }
    g.fillStyle = grau(0.7); g.font = `34px ${TITLE}`; for (const k of [0.25, 0.5, 0.75]) { const w = A(k); g.fillText(String(Math.round(max * k)), Math.cos(w) * 96, Math.sin(w) * 96 + 2); }
    g.fillStyle = grau(0.97); g.font = `98px ${TITLE}`; g.fillText(String(Math.ceil(hp)), 0, 66);
    // Fenster unten: Münzen links, Sterne rechts
    g.font = `50px ${TITLE}`; g.beginPath(); g.arc(-74, 126, 19, 0, 7); g.fillStyle = grau(0.86); g.fill(); g.lineWidth = 4; g.strokeStyle = grau(0.3); g.beginPath(); g.arc(-74, 126, 12, 0, 7); g.stroke(); g.fillStyle = grau(0.95); g.textAlign = 'left'; g.fillText(String(coins), -50, 128);
    g.beginPath(); for (let i = 0; i < 10; i++) { const w = i / 10 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 10 : 23; g.lineTo(38 + Math.cos(w) * r, 126 + Math.sin(w) * r); } g.closePath(); g.fillStyle = grau(0.95); g.fill(); g.fillText(String(stars), 66, 128);
    this.map.needsUpdate = true;
  }
  free() { this.map?.dispose(); this.netz?.material.dispose(); this.netz?.geometry.dispose(); this.netz?.removeFromParent(); }
}
