// Gegenstände fürs Spielbrett. Waffen werden wirklich abgefeuert: auf Steckbriefe, die vor dem Wagen an Pfählen pendeln.
import * as THREE from 'three';
import { W, v3, rand, clamp } from '../kern/welt.js';
import { make, point, dispose } from '../kern/modelle.js';
import { cyl, body } from '../kern/kulisse.js';
import { Board, TITLE } from '../kern/text.js';
import { fx } from '../kern/effekte.js';
import { play } from '../kern/ton.js';
import { rig } from '../kern/rig.js';
import { O } from '../kern/optionen.js';
import { net } from '../netz/netz.js';
import { leute, nameOf } from '../figuren/leute.js';
import { Figur, GEST } from '../figuren/figur.js';

export const DINGE = {
  pistole: { name: 'Revolver', preis: 8, text: '6 Schuss, je 7 Schaden', n: 6, dmg: 7, v: 34, g: 0, ding: 'patrone', s: 5, r: 0.03, pause: 0.26, ton: 'schuss', kick: 1 },
  schrot: { name: 'Schrotflinte', preis: 9, text: '2 Ladungen zu 7 Kugeln, je 4 Schaden', n: 2, dmg: 4, v: 30, g: 0, ding: 'patrone', s: 3.6, r: 0.03, kugeln: 7, streu: 0.055, pause: 0.75, ton: 'schrot', kick: 1.6 },
  tommy: { name: 'Tommy Gun', preis: 11, text: '24 Schuss Dauerfeuer, je 3 Schaden', n: 24, dmg: 3, v: 34, g: 0, ding: 'patrone', s: 4.4, r: 0.03, streu: 0.02, auto: true, pause: 0.085, ton: 'schuss', kick: 0.6 },
  bazooka: { name: 'Bazooka', preis: 15, text: 'Eine Rakete, 38 Schaden', n: 1, dmg: 38, v: 15, g: 0, ding: 'rakete', s: 1.7, r: 0.3, pause: 1, ton: 'rakete', kick: 2, boom: 1.5, spur: true },
  kanone: { name: 'Handkanone', preis: 11, text: '3 Kugeln im Bogen, je 14 Schaden', n: 3, dmg: 14, v: 15, g: 6, ding: 'kugel', s: 0.2, r: 0.12, pause: 0.7, ton: 'kawumm', kick: 1.8, spur: true },
  harpune: { name: 'Harpune', preis: 10, text: '15 Schaden und zieht 10 Münzen heran', n: 1, dmg: 15, v: 22, g: 1.5, ding: 'harpunenpfeil', s: 1.1, r: 0.08, pause: 1, ton: 'pust', kick: 1, beute: 10 },
  beil: { name: 'Drei Beile', preis: 8, text: 'Werfen, je 14 Schaden', n: 3, dmg: 14, wurf: true, v: 15, g: 5, ding: 'beil', s: 1.2, r: 0.12, spin: 15, pause: 0.5, ton: 'wurf' },
  dynamit: { name: 'Dynamit', preis: 12, text: 'Werfen, 32 Schaden, trifft auch den Nachbarn', n: 1, dmg: 32, wurf: true, v: 12, g: 6, ding: 'dynamit', s: 1.6, r: 0.3, spin: 8, pause: 1, ton: 'wurf', boom: 1.8, flaeche: 2.4 },
  voodoo: { name: 'Voodoo-Puppe', preis: 13, text: 'Saugt dem Reichsten 20 Leben ab, du bekommst sie' },
  leim: { name: 'Leimtopf', preis: 6, text: 'Ein Gegner wirft nächstes Mal nur einen Würfel', wahl: true },
  hand: { name: 'Lange Finger', preis: 8, text: 'Klaut einem Gegner einen Gegenstand', wahl: true },
  flachmann: { name: 'Flachmann', preis: 6, text: 'Heilt 40 Leben' },
  falle: { name: 'Bärenfalle', preis: 7, text: 'Bleibt auf deinem Feld liegen, 25 Schaden für den Nächsten' },
  spiegel: { name: 'Handspiegel', preis: 9, text: 'Wirft den nächsten Angriff von selbst zurück', passiv: true },
  wuerfel: { name: 'Dritter Würfel', preis: 7, text: 'Diesmal wirfst du mit drei Würfeln' },
};
export const IDS = Object.keys(DINGE), WAFFEN = IDS.filter(k => DINGE[k].n);

/** Bilder der Mitspieler für die Steckbriefe */
export function portraets() {
  const r = W.renderer, w = 240, h = 260, rt = new THREE.WebGLRenderTarget(w, h, { samples: 4, colorSpace: THREE.NoColorSpace }), xr = r.xr.enabled, old = r.getRenderTarget(), out = []; r.xr.enabled = false;
  for (const s of net.slots) { const sc = new THREE.Scene(); sc.background = new THREE.Color(0.8, 0.8, 0.8); const f = new Figur(s.who), c = new THREE.PerspectiveCamera(24, w / h, 0.1, 9); f.position.set(0, 300, 0); sc.add(f); GEST.ruhe(f, 0, 0); f.head.q.identity(); f.update(0.016); if (f.sk.shadow) f.sk.shadow.visible = false; c.position.set(0.42, 301.62, -1.6); c.lookAt(0, 301.55, 0); r.setRenderTarget(rt); r.render(sc, c); const px = new Uint8Array(w * h * 4); r.readRenderTargetPixels(rt, 0, 0, w, h, px); const k = document.createElement('canvas'); k.width = w; k.height = h; const g = k.getContext('2d'), d = g.createImageData(w, h); for (let y = 0; y < h; y++) d.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); for (let i = 3; i < d.data.length; i += 4) d.data[i] = 255; g.putImageData(d, 0, 0); out.push(k); }
  r.setRenderTarget(old); r.xr.enabled = xr; rt.dispose(); return out;
}
/** Steckbriefe vor einem Wagen. ziele: Plätze */
export class Ziele {
  constructor(brett, i, ziele, o = {}) {
    this.brett = brett; this.root = new THREE.Group(); this.ziele = ziele; this.o = o; W.scene.add(this.root); const w = brett.wagen[i], n = ziele.length, D = o.dist ?? 8.4; this.yaw = w.rotation.y; this.wo = [];
    ziele.forEach((j, k) => {
      const a = (k - (n - 1) / 2) * 0.34, p = w.localToWorld(v3(Math.sin(a) * D, 0, 0.2 - Math.cos(a) * D)), H = brett.bahn.hoehe(p.x, p.z), y = Math.max(w.position.y + 1.62, H + 1.25), g = new THREE.Group(); g.position.set(p.x, y, p.z); g.rotation.y = this.yaw - a; this.root.add(g); const mast = cyl(0.055, y - H + 1.2, 0.2); mast.position.set(0, -(y - H + 1.2) / 2 + 1.1, -0.12); g.add(mast);
      const quer = cyl(0.035, 2.9, 0.2); quer.rotation.z = Math.PI / 2; quer.position.set(0, 1.02, -0.08); g.add(quer); const b = j === null ? this._scheibe() : this._brief(j); g.add(b); this.wo.push({ g, b, ph: k * 2.1 + i, w: j === null ? 1.35 : 1.0, h: j === null ? 1.35 : 1.32, rund: j === null, loch: [] });
    });
  }
  _brief(j) { const P = this.brett.P[j], b = new Board(1.0, 1.32, b => { b.text('GESUCHT', 0.5, 0.06, { size: 0.2, font: TITLE, align: 'center' }); b.rule(0.1, 0.255, 0.8, 0.008); const r = b.res; b.g.drawImage(this.brett.bilder[j], 0.2 * r, 0.29 * r, 0.6 * r, 0.65 * r); b.g.strokeStyle = '#111'; b.g.lineWidth = 0.012 * r; b.g.strokeRect(0.2 * r, 0.29 * r, 0.6 * r, 0.65 * r); b.text(nameOf(j), 0.5, 0.975, { size: 0.13, font: TITLE, align: 'center', fit: 0.84 }); b.text(`${P.hp} Leben    ${P.coins} Münzen`, 0.5, 1.15, { size: 0.06, align: 'center', fit: 0.84 }); }, { paper: true, res: 300 }); b.enabled = false; return b; }
  _scheibe() { const g = new THREE.Group(); [[0.66, 0.9], [0.48, 0.08], [0.31, 0.93], [0.14, 0.05]].forEach(([r, t], k) => { const m = body(new THREE.CylinderGeometry(r, r, 0.03, 32), t, { line: k ? 0 : 1 }); m.rotation.x = Math.PI / 2; m.position.z = k * 0.008; g.add(m); }); return g; }
  /** Pendeln: seitlich auf der Stange, überall gleich */
  zug(t = net.now()) { const s = this.o.tempo ?? 1; for (const w of this.wo) { w.b.position.set(Math.sin(t * 1.15 * s + w.ph) * 0.95, 0.12 * Math.sin(t * 2.3 * s + w.ph), 0); w.b.rotation.z = -0.09 * Math.cos(t * 1.15 * s + w.ph); w.b.updateMatrixWorld(true); } }
  mitte(k) { return this.wo[k].b.getWorldPosition(v3()); }
  /** Trifft die Strecke a→b ein Ziel? Ergebnis {k, p, x, y} */
  treff(a, b, r) { for (let k = 0; k < this.wo.length; k++) { const w = this.wo[k], A = w.b.worldToLocal(a.clone()), B = w.b.worldToLocal(b.clone()); if ((A.z > 0) === (B.z > 0)) continue; const f = A.z / (A.z - B.z), x = A.x + (B.x - A.x) * f, y = A.y + (B.y - A.y) * f; if (w.rund ? Math.hypot(x, y) < 0.66 + r : Math.abs(x) < w.w / 2 + r && Math.abs(y) < w.h / 2 + r) return { k, x, y, p: w.b.localToWorld(v3(x, y, 0.02)) }; } return null; }
  loch(k, x, y, r) { const w = this.wo[k]; if (w.loch.length > 26) return; const m = new THREE.Mesh(LOCH, LOCHM); m.scale.setScalar(clamp(r * 1.2, 0.035, 0.2)); m.rotation.z = x * 40; m.position.set(clamp(x, -w.w / 2 + 0.05, w.w / 2 - 0.05), clamp(y, -w.h / 2 + 0.05, w.h / 2 - 0.05), w.rund ? 0.05 : 0.008); w.b.add(m); w.loch.push(m); }
  weg() { for (const w of this.wo) { fx.puff(this.mitte(this.wo.indexOf(w)), 6, 0.25); w.b.free?.(); } dispose(this.root); }
}
const LOCH = (() => { const s = new THREE.Shape(); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, q = i % 2 ? 0.55 : 1; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } return new THREE.ShapeGeometry(s); })(), LOCHM = new THREE.MeshBasicMaterial({ color: 0x0a0a0a, side: THREE.DoubleSide });

/** Sichtbares Geschoss. ziele: Ziele zum Prüfen, onHit(k) nur beim Schützen */
export function geschoss(scope, ziele, D, p, v, onHit) {
  const m = make(D.ding); m.scale.setScalar(D.s); m.position.copy(p); W.scene.add(m); const V = v.clone(), a = p.clone(), up = v3(0, 1, 0), M = new THREE.Matrix4(); let t = 0, sp = 0; const nase = () => { M.lookAt(v3(), V, up); m.quaternion.setFromRotationMatrix(M); if (D.spin) m.rotateX(-sp); }; nase();
  const off = scope.tick(dt => { t += dt; a.copy(m.position); V.y -= D.g * dt; m.position.addScaledVector(V, dt); sp += (D.spin ?? 0) * dt; nase(); if (D.spur) fx.smoke(a, v3(), 0.1, 0.6, 0.75, 0.5); const h = ziele?.treff(a, m.position, D.r); if (h) { off(); m.removeFromParent(); ziele.loch(h.k, h.x, h.y, D.r); play(D.boom ? 'kawumm' : 'hacken', { at: h.p, vol: D.boom ? 1 : 0.5, rate: rand(0.9, 1.1) }); if (D.boom) fx.boom(h.p, D.boom); else { fx.sparks(h.p, 5, 0.03, 0.1, 2.4); fx.puff(h.p, 2, 0.06); } onHit?.(h.k, h.p); } else if (t > 2.4) { off(); m.removeFromParent(); } }); scope.onStop(() => m.removeFromParent());
}
/** Waffe abfeuern. Der Mensch zielt selbst, Bots nach Können. Ergebnis: Treffer je Ziel. ab: Zeit, ab der geschossen werden darf */
export async function feuern(brett, scope, i, id, ziele, o = {}) {
  const D = DINGE[id], n = o.n ?? D.n, T = ziele.wo.map(() => 0); let rest = n, offen = 0, frueh = false, erste = null; const start = W.t, max = o.max ?? 15;
  const treffer = k => { offen--; if (k !== null) { T[k]++; erste ??= net.now(); if (D.flaeche) ziele.wo.forEach((_, q) => { if (q !== k && ziele.mitte(q).distanceTo(ziele.mitte(k)) < D.flaeche * 1.6) T[q] += 0.5; }); o.onHit?.(k); } };
  const schuss = (p, d, tempo = D.v) => { rest--; const V = []; for (let q = 0; q < (D.kugeln ?? 1); q++) { const v = d.clone().multiplyScalar(tempo), s = (D.streu ?? 0) * tempo; v.add(v3(rand(-s, s), rand(-s, s), rand(-s, s))); V.push(v); offen++; let da = false; geschoss(scope, ziele, D, p, v, k => { da = true; treffer(k); }); scope.wait(2.45).then(() => { if (!da) treffer(null); }, () => {}); } net.send('flug', { i, id, p: p.toArray(), v: V.map(v => v.toArray().map(x => Math.round(x * 100) / 100)) }); if (D.wurf) play('wurf', { at: p }); else { play(D.ton, { at: p, vol: 0.8 }); fx.flash(p, 0.16 + 0.08 * D.kick); fx.puff(p, 3, 0.06, 0.8); } };
  if (net.mine(i) && !net.auto) {
    const H = O.hand === 'links' ? rig.L : rig.R; let wait = 0.35, m = null; const nimm = () => { m = make(id); H.hold(m, 'griff'); m.userData.noBeam = true; }; nimm(); H.any = true; const ende = () => { if (H.item === m) H.hold(null); };
    scope.onStop(ende); await scope.until(() => { wait -= W.dt; const zuFrueh = o.ab && net.now() < o.ab; if (D.wurf) { if (!H.item && rest > 0 && wait <= 0) { nimm(); H.any = true; } if (H.item && rest > 0 && H.anyUp && wait <= 0) { const v = H.vel.clone(), p = H.palm; H.hold(null); wait = 0.45; let d = v.clone().normalize(), s = clamp(v.length() * 2, 9, 17); if (v.length() < 1.2) { d = H.dir; d.y += 0.12; d.normalize(); s = D.v; } let best = null, ba = 0.3; ziele.wo.forEach((_, k) => { const T0 = ziele.mitte(k).sub(p), z = T0.length() / s; T0.divideScalar(z); T0.y += D.g * z / 2; const a = T0.angleTo(d); if (a < ba) { ba = a; best = T0; } }); if (best) d.lerp(best.normalize(), 0.7).normalize(); H.buzz(0.6, 50); schuss(p, d, s); } }
      else if (rest > 0 && wait <= 0 && (D.auto ? H.held : H.down)) { if (zuFrueh) { frueh = true; play('falsch'); return true; } wait = D.pause; const p = m.localToWorld(point(id, 'lauf')); schuss(p, H.dir); H.model.kick = D.kick; H.buzz(0.9, D.auto ? 25 : 70); if (rest <= 0) play('klick', { at: p, delay: 0.3 }); } return (rest <= 0 && offen <= 0) || W.t - start > max || (o.einer && T.some(x => x > 0)); }); ende();
  } else {
    const b = leute.body[i], w = brett.wagen[i], skill = [0.4, 0.62, 0.84][net.rules.skill] ?? 0.62; let wait = rand(0.7, 1.2), z = Math.floor(rand(0, ziele.wo.length)); if (o.ab) wait = Math.max(0.1, o.ab - net.now()) + rand(0.45, 1.15) - skill * 0.28;
    await scope.until(() => { wait -= W.dt; const p = w.localToWorld(v3(0.24, 1.18, -0.28)), c = ziele.mitte(z), d = c.clone().sub(p), t = d.length() / D.v; d.y += D.g * t * t / 2; d.normalize(); const q = w.worldToLocal(p.clone()).sub(w.sitz.position); b.R = { p: q, d: d.clone().applyQuaternion(w.quaternion.clone().invert()), pose: 'griff' }; if (rest > 0 && wait <= 0) { const e = D.auto || D.kugeln ? 0.045 : 0.02 + (1 - skill) * 0.12; d.add(v3(rand(-e, e), rand(-e, e), rand(-e, e))).normalize(); schuss(p.addScaledVector(d, 0.35), d); wait = D.auto ? D.pause : D.pause + rand(0.25, 0.7); if (!D.auto && Math.random() < 0.3) z = Math.floor(rand(0, ziele.wo.length)); } return (rest <= 0 && offen <= 0) || W.t - start > max || (o.einer && T.some(x => x > 0)); }); b.R = null;
  }
  return { T, frueh, erste };
}
