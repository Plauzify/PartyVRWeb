// Die Bühne: alles, was ein einzelner Schreck braucht. Liegt am Kopf des Spielers und räumt sich mit dem Ablauf vollständig weg.
// Zwei Ebenen: „oben“ liegt immer vor der Welt (Kuppel setzt die Tiefe zurück), „welt“ steht wirklich in der Landschaft.
import * as THREE from 'three';
import { W, Scope, ease, rand as frei, clamp, lerp, damp, wrap, v3 } from '../kern/welt.js';
import { rig } from '../kern/rig.js';
import { U, T } from '../kern/tusche.js';
import * as MO from '../kern/modelle.js';
import { solid } from '../kern/kulisse.js';
import { Label } from '../kern/text.js';
import { audio, output, panner, move, volumes } from '../kern/ton.js';
import { O } from '../kern/optionen.js';
import { L, stoff, kuppel } from './haut.js';

let zufall = Math.random;
/** Zufall eines Ablaufs: Mit derselben Saat fällt er auf beiden Geräten eines Teams gleich aus. Was je Bild gewürfelt wird, nimmt frei, sonst liefen die Folgen auseinander */
export const rand = (a = 0, b = 1) => a + (b - a) * zufall();
export const saat = s => { if (s === undefined || s === null) { zufall = Math.random; return; } let q = (s >>> 0) || 1; zufall = () => { q = (q + 0x6D2B79F5) >>> 0; let t = q; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export { ease, frei, clamp, lerp, damp, wrap, v3, T, W, rig, THREE };
// Die eigenen Modelle heißen im Paket s_<name>, damit sie keiner Figur und keinem Ding den Namen wegnehmen
const { loadPack, dispose } = MO, ID = id => MO.has('s_' + id) ? 's_' + id : id;
export const has = id => MO.has(ID(id)), info = id => MO.info(ID(id)), geo = id => MO.geo(ID(id)), point = (id, n) => MO.point(ID(id), n);
const make = (id, o) => MO.make(ID(id), o), skinned = (id, o) => MO.skinned(ID(id), o), many = (id, n, o) => MO.many(typeof id === 'string' ? ID(id) : id, n, o);
const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), M = new THREE.Matrix4(), D = new THREE.Object3D(), E = new THREE.Euler(0, 0, 0, 'YXZ');
export const setz = (o, p, r, s) => { if (p) o.position.set(...p); if (r !== undefined && r !== null) { if (typeof r === 'number') o.rotation.set(0, r, 0); else o.rotation.set(...r); } if (s) { if (Array.isArray(s)) o.scale.set(...s); else o.scale.setScalar(s); } return o; };
export const zieh = (von, nach, k) => von + (nach - von) * k;

// --- Töne der Schrecken: eigener Weg, damit die Welt ringsum verstummen kann ---
const puffer = new Map();
export const tonLaden = n => { if (!audio()) return Promise.resolve(null); if (!puffer.has(n)) puffer.set(n, fetch(`assets/ton/${n}.mp3`).then(r => { if (!r.ok) throw Error('Ton fehlt: ' + n); return r.arrayBuffer(); }).then(b => audio().decodeAudioData(b)).catch(e => { console.warn(e.message ?? e); return null; })); return puffer.get(n); };

// --- Blut auf der Sicht ---
let flecke = null;
const fleckBilder = () => flecke ??= [0, 1, 2].map(k => {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#fff'; let s = 11 + k * 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const klecks = (x, y, R) => { g.beginPath(); const n = 26; for (let i = 0; i <= n; i++) { const a = i / n * 6.2832, q = R * (0.74 + 0.34 * r()); g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); };
  klecks(128, 110, 66 + 14 * k); for (let i = 0; i < 26; i++) { const a = r() * 6.283, d = 70 + r() * 56; klecks(128 + Math.cos(a) * d * 0.95, 110 + Math.sin(a) * d * 0.8, 2 + r() * 11); }
  for (let i = 0; i < 4 + k; i++) { const x = 78 + r() * 100, l = 120 + r() * 240, w = 4 + r() * 6; g.fillRect(x - w / 2, 110, w, l); g.beginPath(); g.arc(x, 110 + l, w * 0.95, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t;
});
const still = p => { p.catch(() => {}); return p; };
const FLAECHE = new THREE.PlaneGeometry(1, 1); let TROPFEN = null;

export class Buehne {
  constructor(scope, o = {}) {
    const s = this.s = new Scope(scope); this.t0 = W.t; this.o = o; this.kopf = v3(); this.kq = new THREE.Quaternion(); this.kr = v3(); this.blick = v3(); this.mit = 0; this.leise = 1; this.blitze = 0; this.folger = []; this.toene = new Set(); this.wegwerf = [];
    this.raum = new THREE.Group(); this.augen = new THREE.Group(); this.welt = new THREE.Group(); for (const g of [this.raum, this.augen, this.welt]) g.userData.schreck = true;
    this.kup = kuppel(900, true); this.vor = kuppel(990, false); this.augen.add(this.kup, this.vor); rig.add(this.raum); rig.cam.add(this.augen); W.scene.add(this.welt);
    L.uSchatten.value = 0.26; L.uHell.value = 1; L.uNacht.value.set(0, 0); L.uStrich.value = 0.0017; L.uGlanz.value = 0.93; this.sonne = v3(0.25, -0.5, 0.85); this.lampen = [null, null, null]; for (let i = 0; i < 3; i++) L.uLF.value[i] = 0;
    this.vorn(); s.tick(dt => this._takt(dt)); s.onStop(() => this._raeum());
  }
  get t() { return W.t - this.t0; }
  /** Höhe des Bodens im Bühnenmaß */
  get boden() { return -this.raum.position.y; }
  _lies() { const e = rig.cam.matrixWorld; this.kopf.setFromMatrixPosition(e); this.kq.setFromRotationMatrix(M.extractRotation(e)); this.kr.copy(this.kopf); this.raum.updateWorldMatrix(true, false); this.raum.worldToLocal(this.kr); this.blick.set(0, 0, -1).applyQuaternion(this.kq); }
  _takt(dt) {
    this._lies();
    if (this.mit) { rig.worldToLocal(A.copy(this.kopf)); this.raum.position.lerp(A, 1 - Math.exp(-this.mit * dt)); const y = Math.atan2(-this.blick.x, -this.blick.z) - rig.rotation.y; this.raum.rotation.y += wrap(y - this.raum.rotation.y) * (1 - Math.exp(-this.mit * dt)); this._lies(); }
    this.raum.getWorldQuaternion(Q2); L.uSonne.value.copy(this.sonne).normalize().applyQuaternion(Q2);
    for (let i = 0; i < 3; i++) { const l = this.lampen[i]; if (!l) { L.uLF.value[i] = 0; continue; } if (l.an.isObject3D) l.an.getWorldPosition(A); else { A.set(...l.an); this.raum.localToWorld(A); } L.uLP.value[i].set(A.x, A.y, A.z, l.weite); L.uLF.value[i] = l.kraft; }
    for (const h of this.toene) if (h.folge && h.pan) { h.folge.getWorldPosition(A); move(h.pan, A); }
    if (this.leise < 0.999 || this.gedaempft) { const a = O.sound, m = O.music; O.sound = a * this.leise; O.music = m * this.leise; volumes(); O.sound = a; O.music = m; this.gedaempft = this.leise < 0.999; }
    if (this.tropf) this._tropfen(dt);
  }
  _raeum() {
    for (const h of [...this.toene]) h.stop(0.12); this.toene.clear(); if (this.gedaempft) volumes();
    for (const g of [this.raum, this.augen, this.welt]) { g.traverse(o => { if (o.isSkinnedMesh) o.skeleton.dispose(); if (o.isInstancedMesh) o.dispose(); }); dispose(g); }
    for (const x of this.wegwerf) x.dispose(); this.wegwerf.length = 0; for (const k of [this.kup, this.vor]) { k.geometry.dispose(); k.material.dispose(); }
    for (let i = 0; i < 3; i++) L.uLF.value[i] = 0;
  }
  /** Bühne neu vor den Blick stellen. neig: auch die Neigung des Kopfes übernehmen */
  vorn(o = {}) {
    rig.cam.updateWorldMatrix(true, false); const e = rig.cam.matrixWorld; A.setFromMatrixPosition(e); rig.worldToLocal(A); this.raum.position.copy(A); B.set(0, 0, -1).applyQuaternion(Q.setFromRotationMatrix(M.extractRotation(e)));
    const flach = Math.hypot(B.x, B.z), x = Math.atan2(B.y, flach); let y = flach > 0.12 ? Math.atan2(-B.x, -B.z) : rig.yaw; const g = this.o.yaw; if (g !== undefined && g !== null && Math.abs(wrap(y - g)) < 0.75) y = g; // zu zweit in dieselbe Richtung, damit man sich zeigen kann, was da steht
    this.raum.rotation.order = 'YXZ'; this.raum.rotation.set(o.neig ? x * (o.neig === true ? 1 : o.neig) : 0, y - rig.rotation.y, 0); this._lies(); return this;
  }
  // Nicht jeder wartet auf diese Versprechen, ein Abbruch soll trotzdem still bleiben
  warte(s) { return still(this.s.wait(s)); }
  bis(f, max) { return still(this.s.until(f, max)); }
  tween(s, f, e) { return still(this.s.tween(s, f, e)); }
  immer(f) { return this.s.tick(f); }
  /** Läuft nebenher, Abbruch bleibt still */
  neben(f) { this.s.run(f); }

  // --- Dunkelheit und Licht ---
  /** Welt abdunkeln: v 0…1 in s Sekunden. ton: Grauwert, rot: Anteil Blut */
  dunkel(v, s = 0, o = {}) { const k = this.kup, u = k.material.uniforms, a = u.uAlpha.value; k.visible = true; if (o.ton !== undefined) u.uTon.value = o.ton; u.uRot.value = o.rot ?? 0; if (!s) { u.uAlpha.value = v; return Promise.resolve(); } return this.tween(s, q => { u.uAlpha.value = a + (v - a) * q; }, o.e); }
  /** Nur ein Loch bleibt sichtbar: Halbwinkel w in rad, null schließt es */
  loch(w, weich = 0.25, richtung = null) { const u = this.kup.material.uniforms; u.uLoch.value.w = w ?? -9; u.uWeich.value = weich; if (richtung) u.uLoch.value.set(...richtung, w ?? -9); }
  /** Vorhang vor allem, auch vor dem Schreck selbst */
  vorhang(v, s = 0, o = {}) { const k = this.vor, u = k.material.uniforms, a = u.uAlpha.value; k.visible = true; if (o.ton !== undefined) u.uTon.value = o.ton; if (o.rot !== undefined) u.uRot.value = o.rot; const f = q => { u.uAlpha.value = a + (v - a) * q; k.visible = u.uAlpha.value > 0.001; }; if (!s) { f(1); return Promise.resolve(); } return this.tween(s, f, o.e); }
  /** Der eine helle Schlag: weißer Grund hinter dem Schreck, fällt sofort wieder ab */
  blitz(ton = 0.95, s = 0.28, bis = 1) { if (this.blitze++) return Promise.resolve(); const u = this.kup.material.uniforms; this.kup.visible = true; u.uAlpha.value = 1; return this.tween(s, k => { u.uTon.value = ton * (1 - k); u.uAlpha.value = 1 + (bis - 1) * k; }, ease.out); }
  licht(o = {}) { if (o.sonne) this.sonne.set(...o.sonne); if (o.schatten !== undefined) L.uSchatten.value = o.schatten; if (o.hell !== undefined) L.uHell.value = o.hell; if (o.strich) L.uStrich.value = o.strich; if (o.glanz) L.uGlanz.value = o.glanz; return this; }
  hell(v, s = 0) { const a = L.uHell.value; if (!s) { L.uHell.value = v; return Promise.resolve(); } return this.tween(s, k => { L.uHell.value = a + (v - a) * k; }); }
  /** Lampe i an einem Ort (Bühnenmaß) oder Ding */
  lampe(i, an, weite = 1.2, kraft = 1) { return this.lampen[i] = an ? { an, weite, kraft } : null; }
  /** Ab nah bis fern versinkt alles im Schwarz */
  nacht(nah, fern) { L.uNacht.value.set(nah, fern); }
  /** Alles aus: kurz schwarz, dann ist die Welt wieder da */
  async ende(zu = 0.05, stand = 0.12, auf = 0.35) { await this.vorhang(1, zu); this.raum.visible = this.welt.visible = false; for (const c of this.augen.children) if (c !== this.vor) c.visible = false; this.leise = 1; await this.warte(stand); await this.vorhang(0, auf); }

  // --- Dinge ---
  /** Ein beliebiges Ding (Tusche-Netze) in die obere Ebene heben */
  oben(obj, o = {}) {
    const eig = o.tint !== undefined || o.alpha !== undefined, neu = new Map(); obj.traverse(m => { if (!m.isMesh) return; m.renderOrder = o.ordnung ?? 910; m.userData.noShadow = true; m.userData.eigenstoff = true; const d = m.material.defines, l = !!d?.OUTLINE; if (d?.FLAT) { m.visible = false; return; } if (!m.material.isShaderMaterial) { m.material.transparent = true; return; } const a = { linie: l, knochen: !!m.isSkinnedMesh, viele: !!m.isInstancedMesh, beid: m.material.side === THREE.DoubleSide, bild: o.bild ?? (d?.TEX ? m.material.uniforms.uMap?.value : null) }, key = JSON.stringify([a.linie, a.knochen, a.viele, a.beid, a.bild?.uuid]);
      if (eig || a.bild) { if (!neu.has(key)) { const x = stoff({ ...a, eigen: true, tint: l ? 1 : o.tint, alpha: o.alpha }); this.wegwerf.push(x); neu.set(key, x); } m.material = neu.get(key); } else m.material = stoff(a); if (m.isSkinnedMesh) m.frustumCulled = false; });
    obj.userData.stoffe = [...neu.values()]; return obj;
  }
  /** Modell holen. o: an (raum, augen, welt oder ein Ding), p, r, s, tint, alpha, linie: false, oben: false (Welt-Tusche behalten) */
  ding(id, o = {}) {
    const g = new THREE.Group(), i = info(id); g.id0 = id; if (!i) { console.warn('Schreck: Modell fehlt', id); (o.an ?? this.raum).add(g); g.k = new Proxy({}, { get: () => D }); g.maul = g.lid = g.schau = () => g; return setz(g, o.p, o.r, o.s); }
    if (i.bones) { const k = skinned(id); g.k = k.bones; g.haut = k.mesh; g.add(k.group); if (o.linie === false) k.line.visible = false; } else { const m = make(id, { line: o.linie }); g.haut = m; g.add(m); g.k = {}; }
    (o.an ?? this.raum).add(g); if (o.oben ?? o.an !== this.welt) this.oben(g, o); else if (i.bones) g.traverse(m => { if (m.isSkinnedMesh) this.wegwerf.push(...(m.material.defines?.OUTLINE ? [] : [m.material])); });
    // Gesichter: maul 0 zu, 1 weit offen; lid 0 offen, 1 zu; schau dreht die Augen (x rechts, y hoch, rad)
    g.maul = v => { const b = g.k.gelenk; if (b) { b.rotation.x = -0.2 + 0.72 * v; g.mund = v; } return g; }; g.lid = v => { for (const n of ['lidL', 'lidR']) if (g.k[n]) g.k[n].rotation.x = v * 1.25; return g; };
    g.schau = (x, y) => { for (const n of ['augeL', 'augeR', 'auge']) if (g.k[n]) g.k[n].rotation.set(-y, x, 0); return g; }; return setz(g, o.p, o.r, o.s);
  }
  /** Eigener Körper aus einer three-Geometrie */
  form(g, ton, o = {}) { const q = solid(g, ton, o); g.dispose(); const m = new THREE.Mesh(q, stoff({ beid: o.beid })), r = new THREE.Group(); m.userData.own = true; m.renderOrder = o.ordnung ?? 910; r.add(m); if (o.line !== 0 && o.linie !== false) { const l = new THREE.Mesh(q, stoff({ linie: true })); l.renderOrder = 910; m.add(l); } r.haut = m; (o.an ?? this.raum).add(r); if (o.tint !== undefined || o.alpha !== undefined) this.oben(r, o); return setz(r, o.p, o.r, o.s); }
  /** Bemalte Fläche w × h. malt bekommt (g, Breite, Höhe) in Bildpunkten; Rot im Bild wird zu Blut */
  bild(w, h, malt, o = {}) { const c = document.createElement('canvas'), R = o.res ?? 512; c.width = Math.round(R * Math.min(1, w / h)); c.height = Math.round(R * Math.min(1, h / w)); const x = c.getContext('2d', { willReadFrequently: true }); malt(x, c.width, c.height); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; this.wegwerf.push(t); const g = this.form(o.geo ?? new THREE.PlaneGeometry(w, h, o.seg ?? 1, o.seg ?? 1), 1, { uv: true, line: 0, glow: o.glow, beid: true, ...o }); const s = stoff({ bild: t, beid: true, eigen: true, tint: o.tint, alpha: o.alpha }); this.wegwerf.push(s); g.haut.material = s; g.neu = f => { f(x, c.width, c.height); t.needsUpdate = true; }; g.stoff = s; return g; }
  /** Viele gleiche: set(i, Vektor, Drehung, Größe) */
  viele(id, n, o = {}) { const m = many(typeof id === 'string' ? id : id, n, { line: o.linie }); if (typeof id !== 'string') m.mesh.userData.own = true; (o.an ?? this.raum).add(m.group); this.oben(m.group, o); const N = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < n; i++) m.mesh.setMatrixAt(i, N); return m; }
  schrift(text, o = {}) { const l = new Label(text, { size: 0.05, edge: null, ...o }); l.renderOrder = o.ordnung ?? 915; l.material.depthTest = o.vorn !== true; (o.an ?? this.raum).add(l); this.wegwerf.push({ dispose: () => l.free() }); if (o.p) l.position.set(...o.p); if (o.r) l.rotation.set(...o.r); return l; }
  alpha(g, v) { for (const s of g.userData.stoffe ?? []) s.uniforms.uAlpha.value = v; if (g.stoff) g.stoff.uniforms.uAlpha.value = v; g.visible = v > 0.004; }
  tint(g, v) { for (const s of g.userData.stoffe ?? []) s.uniforms.uTint.value = v; if (g.stoff) g.stoff.uniforms.uTint.value = v; }

  // --- Bewegung ---
  /** Ort im Bühnenmaß, d Meter vor dem jetzigen Blick */
  vorm(d, x = 0, y = 0, out = v3()) { out.set(x, y, -d).applyQuaternion(this.kq).add(this.kopf); return this.raum.worldToLocal(out); }
  /** Ding wendet sein Gesicht dem Spieler zu. roll in rad */
  zu(g, roll = 0) { g.lookAt(this.kopf); if (roll) g.rotateZ(roll); return g; }
  /** Von hier nach p (und Größe s) fahren */
  fahr(g, p, s = 1, e = ease.both, o = {}) { const a = g.position.clone(), z = v3(...p), r0 = g.rotation.clone(), g0 = g.scale.x; return this.tween(s, k => { g.position.lerpVectors(a, z, k); if (o.bogen) g.position.y += Math.sin(Math.PI * Math.min(k, 1)) * o.bogen; if (o.r) g.rotation.set(zieh(r0.x, o.r[0], k), zieh(r0.y, o.r[1], k), zieh(r0.z, o.r[2], k)); if (o.gr) g.scale.setScalar(zieh(g0, o.gr, k)); if (o.zu !== undefined) this.zu(g, o.zu); }, e); }
  /** Auf die Augen zu, egal wohin der Spieler gerade schaut. nah: Abstand am Ende, halt: so lange dort bleiben */
  async sprung(g, o = {}) {
    const s = o.s ?? 0.16, nah = o.nah ?? 0.24, a = g.position.clone(), z = v3(), m0 = g.mund ?? 0, S0 = g.scale.x, S1 = o.gr ?? S0; g.visible = true;
    await this.tween(s, k => { this.vorm(nah, o.x ?? 0, o.y ?? 0, z); g.position.lerpVectors(a, z, k); g.scale.setScalar(zieh(S0, S1, k)); this.zu(g, (o.roll ?? 0) * k); if (o.maul !== undefined) g.maul(zieh(m0, o.maul, k)); }, o.e ?? ease.in);
    if (o.halt) { const t0 = W.t; await this.bis(() => { const k = (W.t - t0) / o.halt; this.vorm(nah - (o.nach ?? 0.03) * k, o.x ?? 0, o.y ?? 0, z); g.position.lerp(z, 1 - Math.exp(-14 * W.dt)); this.zu(g, o.roll ?? 0); o.dabei?.(k); return k >= 1; }); }
  }

  // --- Ton und Gefühl ---
  /** at: null (im Kopf), [x, y, z] im Bühnenmaß, oder ein Ding, dem der Ton folgt */
  ton(name, at = null, vol = 0.8, o = {}) {
    const h = { vol: clamp(vol), stop: (s = 0.05) => { h.tot = true; this.toene.delete(h); if (h.src) { const t = audio().currentTime; h.g.gain.cancelScheduledValues(t); h.g.gain.setTargetAtTime(0, t, Math.max(s, 0.01) / 3); try { h.src.stop(t + s + 0.05); } catch { /* schon still */ } } }, laut: (v, s = 0.05) => { h.vol = clamp(v); if (h.g) h.g.gain.setTargetAtTime(h.vol * O.sound, audio().currentTime, Math.max(s, 0.01) / 3); }, rate: r => { o.rate = r; if (h.src) h.src.playbackRate.value = r; }, ort: p => { if (h.pan) { A.set(...p); this.raum.localToWorld(A); move(h.pan, A); } } };
    if (!audio()) return h; let laut = 0; for (const x of this.toene) if (x.vol > 0.6 && !x.still) laut++; if (laut >= 2 && h.vol > 0.5) h.vol = 0.5; if (o.still) h.still = true; this.toene.add(h);
    if (at?.isObject3D) { h.folge = at; at.getWorldPosition(A); } else if (at) { A.set(...at); this.raum.localToWorld(A); } const ort = at ? A.clone() : null;
    tonLaden(name).then(b => { if (!b || h.tot) return; const c = audio(), s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = o.rate ?? 1; s.loop = !!o.loop; g.gain.value = o.ein ? 0 : h.vol * O.sound; if (o.ein) g.gain.setTargetAtTime(h.vol * O.sound, c.currentTime, o.ein / 3); s.connect(g); if (ort) { h.pan = panner(ort, o.ref ?? 1, o.roll ?? 0.8); g.connect(h.pan); h.pan.connect(output()); } else g.connect(output()); h.src = s; h.g = g; s.start(c.currentTime + (o.nach ?? 0), o.ab ?? 0); s.onended = () => { this.toene.delete(h); g.disconnect(); h.pan?.disconnect(); }; });
    return h;
  }
  /** Musik und Geräusche der Welt auf v zurücknehmen */
  stille(v, s = 0.4) { const a = this.leise; return this.tween(s, k => { this.leise = a + (v - a) * k; }); }
  beben(p = 1, ms = 250) { for (const h of rig.hands) h.buzz(p, ms); }
  /** Beben, das mit f(k) über s Sekunden an- und abschwillt */
  grollen(s, f = k => k) { let n = 0; const t0 = W.t, off = this.immer(() => { const k = (W.t - t0) / s; if (k >= 1) { off(); return; } if (W.t > n) { n = W.t + 0.07; this.beben(clamp(f(k)), 80); } }); }
  /** Herzschlag ab jetzt: schneller werdend von a bis b Sekunden Abstand über s Sekunden */
  herz(s, a = 1.0, b = 0.5, vol = 0.55) { let n = 0; const t0 = W.t, off = this.immer(() => { const k = (W.t - t0) / s; if (k >= 1) { off(); return; } if (W.t > n) { const d = zieh(a, b, k); n = W.t + d; this.ton('s_herz', null, vol * (0.6 + 0.4 * k), { still: true }); this.beben(0.3 + 0.4 * k, 60); } }); return off; }
  schlag(name = 's_stich', at = null, vol = 0.95, o = {}) { this.getroffen = true; this.beben(1, o.ms ?? 320); return this.ton(name, at, vol, o); }

  // --- Blut ---
  /** n Tropfen aus p (Bühnenmaß oder Ding) in Richtung r, kraft in m/s */
  blut(p, n = 26, o = {}) {
    if (!this.tropf) { TROPFEN ??= solid(new THREE.IcosahedronGeometry(1, 1), 0.3, { blood: true, gloss: 0.8 }); const m = this.viele(TROPFEN, 130, { linie: false }); m.mesh.userData.own = false; this.tropf = { m, L: Array.from({ length: 130 }, () => ({ p: v3(), v: v3(), s: 0, t: 9, l: 1 })), i: 0 }; }
    if (p.isObject3D) { p.getWorldPosition(B); this.raum.worldToLocal(B); } else if (p.isVector3) B.copy(p); else B.set(...p); const r = o.r ?? [0, 0.4, 1], kr = o.kraft ?? 1.4, st = o.streu ?? 0.9;
    for (let i = 0; i < n; i++) { const q = this.tropf.L[this.tropf.i++ % 130]; q.p.copy(B); q.v.set(r[0] + frei(-st, st), r[1] + frei(-st, st), r[2] + frei(-st, st)).multiplyScalar(kr * frei(0.4, 1.2)); q.s = (o.gr ?? 0.006) * frei(0.5, 1.6); q.t = 0; q.l = frei(0.6, 1.3); }
  }
  _tropfen(dt) { const { m, L: X } = this.tropf; for (let i = 0; i < X.length; i++) { const q = X[i]; if (q.t > q.l) { if (q.s) { q.s = 0; D.scale.setScalar(0); D.updateMatrix(); m.mesh.setMatrixAt(i, D.matrix); } continue; } q.t += dt; q.v.y -= 5.5 * dt; q.p.addScaledVector(q.v, dt); const v = q.v.length(); D.position.copy(q.p); D.quaternion.setFromUnitVectors(C.set(0, 0, 1), A.copy(q.v).divideScalar(v || 1)); const k = Math.min(1, (q.l - q.t) * 5); D.scale.set(q.s * k, q.s * k, q.s * k * (1 + Math.min(2.2, v * 0.6))); D.updateMatrix(); m.mesh.setMatrixAt(i, D.matrix); } m.mesh.instanceMatrix.needsUpdate = true; }
  /** Blut klatscht auf die Sicht, läuft herunter und verschwindet */
  spritzer(n = 5, o = {}) {
    const B3 = fleckBilder(), dauer = o.dauer ?? 2.4; for (let i = 0; i < n; i++) { const m = new THREE.Mesh(FLAECHE, new THREE.MeshBasicMaterial({ map: B3[i % 3], transparent: true, depthTest: false, depthWrite: false, color: U.uBlood.value.clone().multiplyScalar(frei(0.75, 1.15)) })); this.wegwerf.push(m.material); m.renderOrder = 950 + i; m.frustumCulled = false; const a = frei(0, 6.283), d = o.mitte ? frei(0, 0.08) : frei(0.09, 0.2), g = frei(0.07, 0.17) * (o.gr ?? 1), y0 = Math.sin(a) * d * 0.8; m.position.set(Math.cos(a) * d * 1.25, y0, -0.3); m.rotation.z = frei(-0.25, 0.25); this.augen.add(m);
      const t0 = W.t, off = this.immer(() => { const t = W.t - t0, k = t / dauer, e = Math.min(1, t * 16); m.scale.set(g * (0.6 + 0.4 * e), g * (1.5 + 1.2 * k), 1); m.position.y = y0 - 0.05 * k * k - 0.02 * k; m.material.opacity = 0.94 * (1 - Math.max(0, k - 0.45) / 0.55); if (k >= 1) { off(); m.removeFromParent(); } }); }
  }

  // --- Hände des Spielers ---
  haende(an) { if (this.hand0 === undefined) { this.hand0 = rig.hideHands ?? false; this.s.onStop(() => { rig.hideHands = this.hand0; }); } rig.hideHands = !an; }
}
/** Einmal je Sitzung: Pakete holen und alle Stoffe übersetzen, bevor der erste Schreck kommt */
let bereit = null;
export const bereiten = () => bereit ??= (async () => {
  await loadPack('schreck'); await loadPack('monster').catch(() => {}); const g = new THREE.Group(), q = solid(new THREE.BoxGeometry(1, 1, 1), 0.5, { uv: true }), c = document.createElement('canvas'); c.width = c.height = 4; const t = new THREE.CanvasTexture(c), sk = skinned('nass'), kinder = [];
  for (const linie of [false, true]) { kinder.push(new THREE.Mesh(q, stoff({ linie })), new THREE.InstancedMesh(q, stoff({ linie, viele: true }), 1)); const s = new THREE.SkinnedMesh(sk.mesh.geometry, stoff({ linie, knochen: true })); s.bind(sk.skeleton, new THREE.Matrix4()); s.add(sk.group); kinder.push(s); }
  kinder.push(new THREE.Mesh(q, stoff({ bild: t, beid: true, eigen: true })), new THREE.Mesh(q, stoff({ beid: true })), kuppel(900, true), kuppel(990, false)); g.add(...kinder); warm = g; for (const k of kinder) k.visible = true; await W.renderer.compileAsync?.(g, W.camera, W.scene).catch(() => {});
})();
let warm = null; void warm;
/** Teile eines Schrecks vorab auf die Grafikkarte legen, eins je Bild */
export async function vorlegen(scope, teile = []) { for (const id of teile) { if (!has(id)) continue; geo(id); const m = new THREE.Mesh(geo(id), stoff({ knochen: false })); m.frustumCulled = false; m.scale.setScalar(1e-5); m.renderOrder = 890; rig.add(m); await scope.wait(0.05).finally(() => m.removeFromParent()); } }
