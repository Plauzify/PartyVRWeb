// Schrift und Tafeln: Beschriftungen als Bildtafeln, Bedientafeln mit Knöpfen für Laser und Fingerspitze.
import * as THREE from 'three';
import { W } from './welt.js';

export const TITLE = 'Titel', BODY = 'Text';
export async function loadFonts() {
  await Promise.all([[TITLE, 'titel'], [BODY, 'text']].map(async ([n, f]) => { const x = new FontFace(n, `url(assets/schrift/${f}.woff2)`); await x.load(); document.fonts.add(x); }));
}
const gray = t => typeof t === 'number' ? `rgb(${t * 255},${t * 255},${t * 255})` : t;
function tex(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; }
export function wrapText(g, s, w) { const out = []; for (const line of String(s).split('\n')) { let l = ''; for (const word of line.split(' ')) { const n = l ? l + ' ' + word : word; if (l && g.measureText(n).width > w) { out.push(l); l = word; } else l = n; } out.push(l); } return out; }

/** Beschriftung. o: size (Höhe in m), tone, edge (Rand-Ton oder null), font, width (Umbruch in m), bill (dreht sich zum Blick), top (immer sichtbar) */
export class Label extends THREE.Mesh {
  constructor(text, o = {}) {
    super(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, depthTest: !o.top, side: o.double ? THREE.DoubleSide : THREE.FrontSide }));
    this.o = { size: 0.1, tone: 0.95, edge: 0.04, font: TITLE, ...o }; this.text = null; this.renderOrder = o.top ? 50 : 5; this.userData.noShadow = true;
    if (o.bill) this.onBeforeRender = (r, s, cam) => { const p = new THREE.Vector3().setFromMatrixPosition(this.matrixWorld), c = new THREE.Vector3().setFromMatrixPosition(cam.matrixWorld); const q = new THREE.Quaternion(); this.parent?.getWorldQuaternion(q); this.quaternion.setFromEuler(new THREE.Euler(0, Math.atan2(c.x - p.x, c.z - p.z), 0)).premultiply(q.invert()); this.updateMatrixWorld(); this.modelViewMatrix.multiplyMatrices(cam.matrixWorldInverse, this.matrixWorld); };
    this.set(text);
  }
  set(text) {
    text = String(text ?? ''); if (text === this.text) return this; this.text = text; this.visible = text !== '';
    if (!text) return this;
    const o = this.o, px = 72, c = document.createElement('canvas'), g = c.getContext('2d'), font = `${px}px ${o.font}`;
    g.font = font; const lines = o.width ? wrapText(g, text, o.width / o.size * px) : text.split('\n'), w = Math.max(...lines.map(l => g.measureText(l).width)) + 28, h = lines.length * px * 1.08 + 24;
    c.width = Math.ceil(w); c.height = Math.ceil(h); g.font = font; g.textBaseline = 'middle'; g.textAlign = 'center'; g.lineJoin = 'round';
    lines.forEach((l, i) => { const y = 12 + (i + 0.54) * px * 1.08; if (o.edge !== null) { g.strokeStyle = gray(o.edge); g.lineWidth = 15; g.strokeText(l, c.width / 2, y); } g.fillStyle = gray(o.tone); g.fillText(l, c.width / 2, y); });
    this.material.map?.dispose(); this.material.map = tex(c); this.material.needsUpdate = true;
    this.scale.set(c.width / px * o.size, c.height / px * o.size, 1); return this;
  }
  free() { this.material.map?.dispose(); this.material.dispose(); this.geometry.dispose(); this.removeFromParent(); }
}

const MESS = document.createElement('canvas').getContext('2d');
/** Wie viele Zeilen braucht der Text bei dieser Größe und Breite (in m)? */
export const zeilen = (s, size, width) => { MESS.font = `${size * 620}px ${BODY}`; return wrapText(MESS, s, width * 620).length; };
const boards = new Set();
/** Bedientafel. w, h in m. draw(tafel) zeichnet; Knöpfe über tafel.button(). onPress(id) meldet Drücke. vorrang: Der Zeigestrahl geht durch andere Tafeln davor hindurch. */
export class Board extends THREE.Group {
  constructor(w, h, draw, o = {}) {
    super(); this.w = w; this.h = h; this.res = o.res ?? 620; this.draw = draw; this.o = o; this.btns = []; this.hover = null; this.enabled = true; this.onPress = null; this.paper = o.paper ?? false;
    this.c = document.createElement('canvas'); this.c.width = Math.round(w * this.res); this.c.height = Math.round(h * this.res); this.g = this.c.getContext('2d');
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex(this.c), transparent: true, depthTest: !o.top, side: THREE.DoubleSide })); this.mesh.userData.noShadow = true;
    if (o.top) this.mesh.renderOrder = 60; this.add(this.mesh); boards.add(this); this.redraw();
  }
  get ink() { return this.paper ? 0.06 : 0.93; }
  redraw() {
    const g = this.g, W_ = this.c.width, H_ = this.c.height; this.btns = []; g.clearRect(0, 0, W_, H_);
    if (this.o.bare !== true) {
      const cut = 0.035 * this.res, box = i => { g.beginPath(); const c = cut; g.moveTo(i + c, i); g.lineTo(W_ - i - c, i); g.quadraticCurveTo(W_ - i - c, i + c, W_ - i, i + c); g.lineTo(W_ - i, H_ - i - c); g.quadraticCurveTo(W_ - i - c, H_ - i - c, W_ - i - c, H_ - i); g.lineTo(i + c, H_ - i); g.quadraticCurveTo(i + c, H_ - i - c, i, H_ - i - c); g.lineTo(i, i + c); g.quadraticCurveTo(i + c, i + c, i + c, i); g.closePath(); };
      box(2); g.fillStyle = gray(this.paper ? 0.9 : 0.075); g.fill(); g.lineWidth = 4; g.strokeStyle = gray(this.paper ? 0.06 : 0.5); g.stroke();
      box(0.016 * this.res); g.lineWidth = 2.5; g.strokeStyle = gray(this.ink); g.stroke(); box(0.024 * this.res); g.lineWidth = 1; g.stroke();
    }
    this.draw?.(this); this.mesh.material.map.needsUpdate = true; return this;
  }
  /** Text: x, y in m von links oben; o: size, tone, font, align, width. Liefert die nächste Zeile. */
  text(s, x, y, o = {}) {
    const g = this.g, r = this.res, size = (o.size ?? 0.04) * r; g.font = `${size}px ${o.font ?? BODY}`; g.textAlign = o.align ?? 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = gray(o.tone ?? this.ink);
    for (const l of o.width ? wrapText(g, s, o.width * r) : String(s).split('\n')) { g.fillText(l, x * r, y * r + size * 0.78, o.fit ? o.fit * r : undefined); y += (o.size ?? 0.04) * (o.lead ?? 1.28); }
    return y;
  }
  rule(x, y, w, t = 0.003) { this.g.fillStyle = gray(this.ink); this.g.fillRect(x * this.res, y * this.res, w * this.res, t * this.res); }
  rect(x, y, w, h, tone) { this.g.fillStyle = gray(tone); this.g.fillRect(x * this.res, y * this.res, w * this.res, h * this.res); }
  button(id, label, x, y, w, h, o = {}) {
    const g = this.g, r = this.res, hot = this.hover === id && !o.off, on = o.on || hot, p = this.paper;
    g.beginPath(); g.roundRect(x * r, y * r, w * r, h * r, 0.008 * r); g.fillStyle = gray(o.off ? (p ? 0.78 : 0.14) : on ? (p ? 0.08 : 0.92) : (p ? 0.96 : 0.2)); g.fill(); g.lineWidth = hot ? 5 : 2.5; g.strokeStyle = gray(o.off ? 0.4 : this.ink); g.stroke();
    const s = (o.size ?? h * 0.62) * r; g.font = `${s}px ${o.font ?? TITLE}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = gray(o.off ? 0.45 : on ? (p ? 0.95 : 0.05) : this.ink);
    g.fillText(label, (x + w / 2) * r, (y + h / 2) * r + s * 0.05, (w - 0.02) * r);
    if (!o.off) this.btns.push({ id, x, y, w, h });
  }
  at(p) { const x = p.x + this.w / 2, y = this.h / 2 - p.y; return this.btns.find(b => x > b.x - 0.004 && x < b.x + b.w + 0.004 && y > b.y - 0.004 && y < b.y + b.h + 0.004) ?? null; }
  setHover(id) { if (id !== this.hover) { this.hover = id; this.redraw(); } }
  free() { boards.delete(this); this.mesh.material.map.dispose(); this.mesh.material.dispose(); this.mesh.geometry.dispose(); this.removeFromParent(); }
}
export const allBoards = () => [...boards].filter(b => { if (!b.enabled || !b.btns.length) return false; for (let o = b; o; o = o.parent) { if (!o.visible) return false; if (o === W.scene) return true; } return false; });
