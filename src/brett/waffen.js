// Gegenstände fürs Spielbrett. Waffen werden wirklich abgefeuert: auf Steckbriefe, die vor dem Wagen an Pfählen pendeln.
import * as THREE from 'three';
import { W, v3, rand, clamp, tick } from '../kern/welt.js';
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
  armbrust: { name: 'Knochenarmbrust', preis: 9, text: '3 Bolzen, je 13 Schaden', n: 3, dmg: 13, v: 28, g: 2, ding: 'bolzen', s: 1.7, r: 0.05, pause: 0.85, ton: 'pfeil', kick: 0.7, steckt: true, flug: 3 },
  wurfmesser: { name: 'Wurfmesser', preis: 8, text: '6 Messer werfen, je 7 Schaden', n: 6, dmg: 7, wurf: true, v: 17, g: 4, ding: 'wurfmesser', s: 1.5, r: 0.09, spin: 17, pause: 0.3, ton: 'wurf', steckt: true, flug: 5 },
  flammenwerfer: { name: 'Flammenwerfer', preis: 12, text: '3 Sekunden Feuer, je Flamme 1 Schaden', n: 45, dmg: 1, v: 13, g: -0.8, ding: 'flamme', s: 1, r: 0.2, streu: 0.04, auto: true, pause: 0.066, ton: 'feuer', kick: 0.15, feuer: true, zeit: 1.1, flug: 26 },
  saegewerfer: { name: 'Sägewerfer', preis: 11, text: '4 Sägeblätter, je 9 Schaden, gehen durch alle hindurch', n: 4, dmg: 9, v: 17, g: 0.8, ding: 'saegeblatt', s: 1.9, r: 0.16, spin: 30, flach: true, durch: true, pause: 0.7, ton: 'saege', klang: 'metall', kick: 1.1, flug: 5 },
  molotow: { name: 'Zwei Molotows', preis: 10, text: 'Werfen, je 16 Schaden, das Feuer springt über', n: 2, dmg: 16, wurf: true, v: 12.5, g: 6, ding: 'molotow', s: 1.3, r: 0.25, spin: 7, pause: 0.7, ton: 'wurf', klang: 'klirr', lappen: true, flaeche: 1.9, flug: 5 },
  nagler: { name: 'Nagelpistole', preis: 9, text: '18 Nägel Dauerfeuer, je 3 Schaden', n: 18, dmg: 3, v: 30, g: 0.6, ding: 'nagel', s: 1.6, r: 0.03, streu: 0.012, auto: true, pause: 0.13, ton: 'nagel', kick: 0.5, steckt: true, flug: 9 },
  hirnblitzer: { name: 'Hirnblitzer', preis: 13, text: '3 Blitze zu 12 Schaden, springen halb auf den Nächsten über', n: 3, dmg: 12, v: 30, g: 0, ding: 'funke', s: 1.4, r: 0.13, pause: 0.9, ton: 'blitz', klang: 'blitz', kick: 1.2, kette: 0.5, flug: 8 },
  kraehenkaefig: { name: 'Krähenkäfig', preis: 11, text: '3 Krähen, je 11 Schaden, finden ihr Opfer selbst', n: 3, dmg: 11, v: 7, g: 0, ding: 'kraeheRumpf', s: 1.5, r: 0.12, pause: 0.7, ton: 'kraehe', klang: 'kraehe', kick: 0.3, lenkt: true, zeit: 3.4, flug: 5 },
  blutspritze: { name: 'Blutspritze', preis: 12, text: '3 Spritzen, je 10 Schaden, die Hälfte heilt dich', n: 3, dmg: 10, v: 25, g: 1.5, ding: 'spritze', s: 2, r: 0.06, pause: 0.8, ton: 'pust', klang: 'blut', kick: 0.6, steckt: true, saugt: 0.5, flug: 7 },
  voodoo: { name: 'Voodoo-Puppe', preis: 13, text: 'Saugt dem Reichsten 20 Leben ab, du bekommst sie' },
  leim: { name: 'Leimtopf', preis: 6, text: 'Ein Gegner wirft nächstes Mal nur einen Würfel', wahl: true },
  hand: { name: 'Lange Finger', preis: 8, text: 'Klaut einem Gegner einen Gegenstand', wahl: true },
  flachmann: { name: 'Flachmann', preis: 6, text: 'Heilt 40 Leben' },
  falle: { name: 'Bärenfalle', preis: 7, text: 'Bleibt auf deinem Feld liegen, 25 Schaden für den Nächsten' },
  amboss: { name: 'Amboss', preis: 10, text: 'Fällt einem Gegner auf den Kopf, 24 Schaden', wahl: true },
  magnet: { name: 'Münzmagnet', preis: 10, text: 'Zieht jedem Gegner 5 Münzen aus der Tasche' },
  spiegel: { name: 'Handspiegel', preis: 9, text: 'Wirft den nächsten Angriff von selbst zurück', passiv: true },
  wuerfel: { name: 'Dritter Würfel', preis: 7, text: 'Diesmal wirfst du mit drei Würfeln' },
};
export const IDS = Object.keys(DINGE), WAFFEN = IDS.filter(k => DINGE[k].n);
/** Wundertüte: Jedes Ding kommt einmal dran, bevor sich etwas wiederholt. rng läuft überall gleich mit. */
export class Tuete {
  constructor(rng) { this.rng = rng; this.a = []; this.w = []; }
  _aus(k, list) { if (!this[k].length) this[k] = this.rng.shuffle(list); return this[k].pop(); }
  waffe() { return this._aus('w', WAFFEN); }
  /** Beliebiges Ding, zur Hälfte Waffen */
  ding() { return this.rng.f() < 0.5 ? this.waffe() : this._aus('a', IDS.filter(k => !DINGE[k].n)); }
  /** Auslage im Laden: zwei Waffen, zwei Sachen */
  auslage() { const o = [this.waffe(), this.waffe()]; while (o.length < 4) { const x = this._aus('a', IDS.filter(k => !DINGE[k].n)); if (!o.includes(x)) o.push(x); } return o; }
}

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
  /** Nachbar, auf den ein Blitz überspringt */
  naechster(k) { let b = 4.2, n = -1; const p = this.mitte(k); this.wo.forEach((_, q) => { if (q === k) return; const d = this.mitte(q).distanceTo(p); if (d < b) { b = d; n = q; } }); return n; }
  /** Geschoss bleibt im Brief stecken und pendelt mit */
  steck(k, m, p, v) { const w = this.wo[k]; if ((w.steck ??= []).length > 22) w.steck.shift().removeFromParent(); m.position.copy(p).addScaledVector(v.clone().normalize(), -0.03); w.b.attach(m); w.steck.push(m); }
  /** Brennt s Sekunden an dieser Stelle, breit = mehrere Flammenzungen */
  brenn(k, x, y, s, breit = 0) { const w = this.wo[k]; if (!breit && (w.feuer ?? 0) > W.t) { w.feuer = W.t + s; return; } w.feuer = W.t + s; const e = W.t + s; let n = 0; const off = tick(dt => { if (!this.root.parent || W.t > (breit ? e : w.feuer)) { off(); return; } n -= dt; if (n > 0) return; n = breit ? 0.03 : 0.05; const p = w.b.localToWorld(v3(clamp(x + rand(-0.4, 0.4) * (breit ? 1 : 0.5), -0.5, 0.5), clamp(y + rand(-0.3, 0.2), -0.6, 0.6), 0.05)); fx.flamme(p, v3(0, rand(0.8, 1.6), 0), rand(0.1, 0.2), 0.45); }); }
  weg() { for (const w of this.wo) { fx.puff(this.mitte(this.wo.indexOf(w)), 6, 0.25); w.b.free?.(); } dispose(this.root); }
}
const LOCH = (() => { const s = new THREE.Shape(); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, q = i % 2 ? 0.55 : 1; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } return new THREE.ShapeGeometry(s); })(), LOCHM = new THREE.MeshBasicMaterial({ color: 0x0a0a0a, side: THREE.DoubleSide });

/** Sichtbares Geschoss. ziele: Ziele zum Prüfen, onHit(k) je Treffer, onEnd(), wenn es fort ist.
 *  Eigenheiten stehen im Ding: steckt (bleibt im Brief), durch (fliegt weiter), lenkt (sucht sein Ziel), feuer (nur Flammen), kette (Blitz springt über). */
export function geschoss(scope, ziele, D, p, v, onHit, onEnd) {
  const m = D.feuer ? new THREE.Group() : D.lenkt ? kraehe() : make(D.ding); if (!D.feuer) m.scale.setScalar(D.s); m.position.copy(p); W.scene.add(m);
  const V = v.clone(), a = p.clone(), up = v3(0, 1, 0), M = new THREE.Matrix4(), tempo = V.length(), schon = new Set(), start = p.clone(); let t = 0, sp = 0, rauch = 0, blitz = D.kette ? zickzack() : null, ziel = -1;
  const nase = () => { M.lookAt(v3(), V, up); m.quaternion.setFromRotationMatrix(M); if (D.spin) (D.flach ? m.rotateY(sp) : m.rotateX(-sp)); }; nase();
  if (D.lenkt && ziele) { let b = 9; ziele.wo.forEach((_, k) => { const w = ziele.mitte(k).sub(p).angleTo(V); if (w < b) { b = w; ziel = k; } }); }
  const fort = () => { off(); m.removeFromParent(); blitz?.weg(0.12); onEnd?.(); };
  const off = scope.tick(dt => {
    t += dt; a.copy(m.position); V.y -= (D.g ?? 0) * dt; if (D.zaeh) V.multiplyScalar(Math.exp(-D.zaeh * dt));
    if (ziel >= 0) { const c = ziele.mitte(ziel).sub(m.position).normalize().multiplyScalar(tempo * (0.8 + Math.min(0.9, t * 0.7))); c.y += Math.sin(t * 5 + p.x * 9) * 1.2; c.x += Math.cos(t * 4 + p.z * 9) * 1.2; V.lerp(c, 1 - Math.exp(-(1.2 + t * 3) * dt)); }
    m.position.addScaledVector(V, dt); sp += (D.spin ?? 0) * dt; nase(); if (D.lenkt) m.schlag(t);
    if (D.spur) fx.smoke(a, v3(), 0.1, 0.6, 0.75, 0.5); if (D.feuer) { rauch -= dt; if (rauch <= 0) { rauch = 0.035; fx.flamme(m.position, V.clone().multiplyScalar(0.35), 0.1 + t * 0.55, 0.32); } } if (blitz) blitz.zieh(start, m.position); if (D.lappen) fx.flamme(m.position, v3(0, 0.6, 0), 0.07, 0.25);
    const h = ziele?.treff(a, m.position, D.r);
    if (h && !schon.has(h.k)) {
      schon.add(h.k); if (!D.feuer) ziele.loch(h.k, h.x, h.y, D.r); onHit?.(h.k, h.p);
      if (D.feuer) { ziele.brenn(h.k, h.x, h.y, 0.5); fort(); return; }
      play(D.boom ? 'kawumm' : D.klang ?? 'hacken', { at: h.p, vol: D.boom ? 1 : 0.5, rate: rand(0.9, 1.1) }); if (D.boom) fx.boom(h.p, D.boom); else { fx.sparks(h.p, D.kette ? 16 : 5, 0.03, D.kette ? 1 : 0.1, 2.4); fx.puff(h.p, 2, 0.06); } if (D.lappen) ziele.brenn(h.k, h.x, h.y, 2.2, 1);
      if (D.lenkt) for (let i = 0; i < 6; i++) fx.smoke(h.p, v3(rand(-1, 1), rand(-0.5, 1), rand(-1, 1)), 0.05, 0.9, 0.05, 0.9);
      if (blitz) { const q = ziele.naechster(h.k); if (q >= 0) { const z = zickzack(); z.zieh(h.p, ziele.mitte(q)); z.weg(0.25); fx.sparks(ziele.mitte(q), 10, 0.03, 1, 2); onHit?.(q, h.p, D.kette); } }
      if (D.steckt) ziele.steck(h.k, m, h.p, V); if (!D.durch) { if (D.steckt) { off(); onEnd?.(); } else fort(); return; }
    }
    if (t > (D.zeit ?? 2.4)) fort();
  }); scope.onStop(() => { if (m.parent === W.scene) m.removeFromParent(); blitz?.weg(0); });
}
/** Fliegende Krähe: Rumpf mit zwei schlagenden Flügeln */
export function kraehe() { const g = new THREE.Group(), l = make('kraeheFluegel'), r = make('kraeheFluegel'); g.add(make('kraeheRumpf'), l, r); l.scale.x = -1; l.position.set(-0.03, 0.03, -0.03); r.position.set(0.03, 0.03, -0.03); g.schlag = t => { const a = Math.sin(t * 17) * 0.75 + 0.15; r.rotation.z = a; l.rotation.z = -a; }; g.schlag(0); return g; }
/** Blitz als Zickzackband, das alle paar Hundertstel seinen Weg wechselt */
function zickzack() {
  const N = 11, m = new THREE.InstancedMesh(STAB, new THREE.MeshBasicMaterial({ color: 0xffffff }), N), D = new THREE.Object3D(), P = Array.from({ length: N + 1 }, () => v3()); m.frustumCulled = false; W.scene.add(m); let neu = 0;
  return { zieh(a, b) { const L = a.distanceTo(b); if (W.t > neu) { neu = W.t + 0.07; P.forEach((p, i) => { const k = i && i < N ? Math.min(0.5, 0.05 + L * 0.09) : 0; p.set(rand(-k, k), rand(-k, k), rand(-k, k)); }); } const q = P.map((p, i) => a.clone().lerp(b, i / N).add(p)); for (let i = 0; i < N; i++) { D.position.copy(q[i]).lerp(q[i + 1], 0.5); D.lookAt(q[i + 1]); D.scale.set(0.022, 0.022, q[i].distanceTo(q[i + 1]) + 0.01); D.updateMatrix(); m.setMatrixAt(i, D.matrix); } m.instanceMatrix.needsUpdate = true; },
    weg(s) { if (!s) { m.removeFromParent(); return; } const t = W.t, off = tick(() => { if (W.t - t > s) { off(); m.removeFromParent(); m.dispose(); } }); } };
}
const STAB = new THREE.BoxGeometry(1, 1, 1);
/** Mündungsfeuer und Geräusch */
export function knall(D, p) { if (D.wurf) { play('wurf', { at: p }); return; } if (D.feuer) { if (W.t > (knall.t ?? 0)) { knall.t = W.t + 0.3; play(D.ton, { at: p, vol: 0.7 }); } return; } play(D.ton, { at: p, vol: 0.8, rate: rand(0.94, 1.06) }); if (D.lenkt || D.ton === 'pfeil' || D.ton === 'pust') { fx.puff(p, 3, 0.05, 0.5); return; } fx.flash(p, 0.16 + 0.08 * D.kick); fx.puff(p, 3, 0.06, 0.8); }
/** Waffe abfeuern. Der Mensch zielt selbst, Bots nach Können. Ergebnis: Treffer je Ziel. ab: Zeit, ab der geschossen werden darf */
export async function feuern(brett, scope, i, id, ziele, o = {}) {
  const D = DINGE[id], n = o.n ?? D.n, T = ziele.wo.map(() => 0); let rest = n, offen = 0, frueh = false, erste = null; const start = W.t, max = o.max ?? 15;
  const treffer = (k, teil = 1) => { { T[k] += teil; erste ??= net.now(); if (D.flaeche) ziele.wo.forEach((_, q) => { if (q !== k && ziele.mitte(q).distanceTo(ziele.mitte(k)) < D.flaeche * 1.6) T[q] += 0.5; }); o.onHit?.(k); } };
  const schuss = (p, d, tempo = D.v) => { rest--; const V = []; for (let q = 0; q < (D.kugeln ?? 1); q++) { const v = d.clone().multiplyScalar(tempo), s = (D.streu ?? 0) * tempo; v.add(v3(rand(-s, s), rand(-s, s), rand(-s, s))); V.push(v); offen++; geschoss(scope, ziele, D, p, v, (k, _, teil) => treffer(k, teil), () => { offen--; }); } net.send('flug', { i, id, p: p.toArray(), v: V.map(v => v.toArray().map(x => Math.round(x * 100) / 100)) }); knall(D, p); };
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
