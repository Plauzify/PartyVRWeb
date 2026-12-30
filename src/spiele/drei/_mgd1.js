// Gemeinsames für das Paket mgd1 (3 gegen 1): geteilter Vorrat an Leben mit Wiederkehr, Springen und Höhen, Deckung, Seile, stetige Werte im Netz.
import { THREE, W, v3, clamp, rand, rig, net, leute, fx, play, many } from '../spiel.js';
import { Lauf } from '../lauf.js';
import { solid, body } from '../../kern/kulisse.js';
import { texture } from '../../kern/texturen.js';
import { wrap } from '../../kern/welt.js';
import { Figur, GEST } from '../../figuren/figur.js';

export const TAU = Math.PI * 2, OBEN = v3(0, 1, 0);
const A = v3(), B = v3(), C = v3(), D = v3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = v3();

/** Grundlage der zehn Spiele. Die drei laufen, springen und teilen sich einen Vorrat an Leben, der Einzelne steht oder läuft nach eigenen Regeln.
 *  Überschreiben: hoehe(x, z, y, i) Boden unter jemandem, heim(i) Platz zum Wiederkommen {p, yaw}, soloGrenze(n), beiTod(d) */
export class Drei extends Lauf {
  stossAn = false; soloTempo = 0; tief = -7; wieder = 2.6;
  constructor(s, o) {
    super(s, o); this.vor = 0; this.fort = {}; this.schutz = {}; this.fl = {}; this.flk = 0;
    this.on('tod', d => this._tod(d)); this.on('wieder', d => { delete this.fort[d.i]; this.schutz[d.i] = this.t + 1.4; const f = leute.f[d.i]; if (f) { f.hidden = false; f.scale.setScalar(this.gr?.[d.i] ?? 1); } });
    this.on('sprung', d => { if (d.i !== this.mich) play('hover', { at: leute.head(d.i), vol: 0.35, rate: 1.5 }); });
  }
  get dreier() { return this.teams[0]; }
  /** Steht dieser Platz gerade im Spiel? */
  da(i) { return this.alive[i] && !this.fort[i]; }
  get wache() { return this.teams[0].filter(i => this.da(i)); }
  gegner(i) { return super.gegner(i).filter(j => !this.fort?.[j]); }
  /** Füße mit Höhe. ort() liefert nur die Stelle auf dem Plan. */
  fuss(i) { return i === this.mich ? rig.feet.clone() : net.isBot(i) ? leute.body[i].pos.clone() : leute.f[i].position.clone(); }
  // --- Leben ---
  vorrat(n) { this.vor0 = this.vor = n; this.fort = {}; this.schutz = {}; this.fl = {}; this.klein_ = false; }
  /** Einer der drei stirbt. Rufen darf jedes Gerät, das den Treffer rechnet. art: platt, fetzen, sturz, feuer, still */
  tod(i, art = 'fetzen', p = null) { if (!this.running || !this.da(i) || (this.schutz[i] ?? 0) > this.t) return false; const k = '_t' + i; if ((this[k] ?? -9) > W.t - 0.6) return false; this[k] = W.t; this.send('tod', { i, art, p: p ? [p.x, p.y, p.z].map(x => +x.toFixed(2)) : null }); return true; }
  _tod(d) {
    if (this.fort[d.i]) return; this.vor = Math.max(0, this.vor - 1); this.fort[d.i] = this.t + this.wieder; const h = leute.head(d.i), p = d.p ? v3(...d.p) : h.clone().add(v3(0, -0.6, 0)), f = leute.f[d.i], ich = d.i === this.mich, st = 0.8 + (net.slots[d.i]?.who ?? 0) * 0.06;
    if (d.art === 'platt') { if (f) { f.scale.set(1.35, 0.07, 1.35); this.spaeter(1.1, () => { if (this.fort[d.i]) f.hidden = true; }); } fx.blood(p, 30, 0.1, p.y - 0.4); play('platsch', { at: p, vol: 1, rate: 0.6 }); play('knochen', { at: p, vol: 0.9 }); } else if (d.art === 'still') { if (f) f.hidden = true; } else { this.zerfetz(d.i); if (d.art === 'feuer') for (let k = 0; k < 9; k++) fx.flamme(p.clone().add(v3(rand(-0.3, 0.3), rand(-0.5, 0.7), rand(-0.3, 0.3))), v3(0, 1.2, 0), 0.26, 0.8); }
    if (d.art !== 'still' && d.art !== 'sturz') { play('schrei', { at: h, vol: 0.8, rate: st }); this.fleck(p); } if (ich) { for (const x of rig.hands) x.buzz(1, 260); play('treffer', { vol: 0.8 }); this.ruf(this.vor > 0 ? this.wort(d.art) : 'Das war euer letztes Leben', 1.6, 0.17); } this.beiTod?.(d); if (this.chef && this.vor <= 0) this.sieg(this.team(d.i) ? 0 : 1);
  }
  wort(art) { return { platt: 'Platt', sturz: 'Abgestürzt', feuer: 'Verbrannt', fetzen: 'Erwischt' }[art] ?? 'Erwischt'; }
  heim(i) { return { p: this.st[i].position.clone(), yaw: this.st[i].rotation.y }; }
  /** Blutfleck am Boden, der liegen bleibt */
  fleck(p, y = null) { const n = 16, F = this.flecke ??= (() => { const m = many('lache1', n, { line: false }); for (let k = 0; k < n; k++) m.hide(k); this.root.add(m.group); return m; })(); const h = y ?? this.hoehe(p.x, p.z, p.y + 0.5, -1); if (h < -5 || !Number.isFinite(h)) return; F.set(this.flk++ % n, v3(p.x, h + 0.012 + 0.0006 * (this.flk % n), p.z), rand(0, 6), rand(0.32, 0.5)); }
  // --- Laufen, Springen, Höhen ---
  hoehe() { return 0; } soloGrenze() {}
  stellen() { super.stellen(); if (this.mich >= 0 && this.mich === this.solo) rig.walk = this.soloTempo ? { speed: this.soloTempo, frozen: true, limit: (n, f) => this.soloGrenze(n, f) } : null; }
  /** Abspringen, wenn man steht */
  spring(i, v = 3.7) { const s = this.fl[i] ??= { vy: 0, luft: false }; if (s.luft || s.vy > 0) return false; s.vy = v; s.luft = true; this.send('sprung', { i }); return true; }
  /** Wie hoch ist jemand über dem Boden? */
  luft(i) { return this.fl[i]?.h ?? 0; }
  /** Beide Hände schnell hochreißen: Sprung (Tastatur: Leertaste) */
  _hoch(i) { const v = (h) => h.vel.y - (rig.walk ? 0 : 0); if (rig.xr ? v(rig.L) > 1.35 && v(rig.R) > 1.35 : rig.keys.has('Space')) { if (this.spring(i)) for (const h of rig.hands) h.buzz(0.6, 60); } }
  _fall(i, p, dt) {
    const s = this.fl[i] ??= { vy: 0, luft: false }, f = this.hoehe(p.x, p.z, p.y, i), y0 = p.y; if (s.vy <= 0 && p.y - f < (s.luft ? 0.001 : 0.14) && f - p.y < 0.5) { p.y = f - p.y > 0.06 ? p.y + (f - p.y) * (1 - Math.exp(-16 * dt)) : f; s.vy = 0; s.luft = false; } else { s.luft = true; s.vy -= 9.8 * dt; p.y += s.vy * dt; if (p.y <= f && y0 >= f - 0.5) { p.y = f; if (s.vy < -2.5) play('schritt' + ((Math.random() * 6) | 0), { at: p, vol: 0.5 }); s.vy = 0; s.luft = false; } }
    s.h = Math.max(0, p.y - f); if (p.y < this.tief && this.running) this.tod(i, 'sturz');
  }
  _grenze(n, f) { const i = this.mich; if (i === this.solo) return this.soloGrenze(n, f); if (this.fort[i]) return; this._waende(n); this.halt?.(i, n); this._fall(i, n, Math.min(W.dt, 0.05)); }
  _bgeh(i, dt, b, ziel, tempo = 2.5) {
    if (this.fort[i]) return; const v = this.bz[i] ??= v3(), d = A.copy(ziel).sub(b.pos); d.y = 0; const l = d.length(); d.multiplyScalar(l > 0.1 ? Math.min(tempo, l * 6) / l : 0); v.x += (d.x - v.x) * (1 - Math.exp(-8 * dt)); v.z += (d.z - v.z) * (1 - Math.exp(-8 * dt)); const s = this.schub[i] ??= v3(); b.pos.x += (v.x + s.x) * dt; b.pos.z += (v.z + s.z) * dt; s.multiplyScalar(Math.exp(-4 * dt)); this._waende(b.pos); this.halt?.(i, b.pos); this._fall(i, b.pos, dt); if (leute.f[i]) leute.f[i].air = this.luft(i) > 0.12 ? 1 : 0;
    if (v.x * v.x + v.z * v.z > 0.2) b.yaw += wrap(Math.atan2(-v.x, -v.z) - b.yaw) * (1 - Math.exp(-7 * dt));
  }
  /** Maske, Hut oder Kopf auf der Figur eines anderen. Der eigene Kopf bleibt frei. */
  maske(i, m, k = 1) { this.root.add(m); (this.masken ??= []).push([i, m, k]); return m; }
  _masken() { for (const [i, m, k] of this.masken ?? []) { const f = leute.f[i]; m.visible = !!f && i !== this.mich && !f.hidden && !(this.puppe && i === this.solo); if (!m.visible) continue; leute.head(i, m.position); m.quaternion.copy(f.quaternion).multiply(f.head.q); m.scale.setScalar(k * (this.gr?.[i] ?? 1)); } }
  /** Bot dreht sich zu einem Ort */
  _schau(b, p, dt, k = 8) { b.yaw += wrap(Math.atan2(-(p.x - b.pos.x), -(p.z - b.pos.z)) - b.yaw) * (1 - Math.exp(-k * dt)); }
  setzHin(i, p, yaw) { if (!net.runs(i)) return; super.setzHin(i, p, yaw); this.fl[i] = { vy: 0, luft: false, h: 0 }; if (this.bz[i]) this.bz[i].set(0, 0, 0); }
  beiRaus() {}
  /** Anzeigetafel frei im Raum: Ort in Weltkoordinaten, schaut zu meinem Platz. In build() rufen. */
  tafel(x, y, z, s = 1.5, zu = null) { this.rund = false; const me = this.st[net.mySlot()], o = zu ?? me?.position ?? v3(); this.hudAt = [x - (me ? me.position.x * 0.85 : 0), y, z, Math.atan2(o.x - x, o.z - z), s]; }
  /** Tafel wandert mit: immer auf der anderen Seite der Mitte, um w versetzt */
  _tafelMit(R, y, w = 0.4, mitte = null) { const h = rig.head, a = Math.atan2(h.x - (mitte?.x ?? 0), h.z - (mitte?.z ?? 0)) + Math.PI + w, b = this.hud; if (!b) return; this.ta = this.ta === undefined ? a : this.ta + wrap(a - this.ta) * (1 - Math.exp(-3 * W.dt)); b.position.set((mitte?.x ?? 0) + Math.sin(this.ta) * R, y, (mitte?.z ?? 0) + Math.cos(this.ta) * R); b.rotation.y = Math.atan2(h.x - b.position.x, h.z - b.position.z); }
  immer(dt) {
    this._masken(); if (rig.walk) rig.walk.frozen = !this.running || !!this.fort[this.mich] || !!this.starr?.[this.mich]; if (!this.running) return;
    for (const i in this.fort) if (this.t > this.fort[i] && net.runs(+i) && this.vor > 0) { this.fort[i] = 1e9; const h = this.heim(+i); this.setzHin(+i, h.p, h.yaw); this.send('wieder', { i: +i }); } void dt;
  }
  /** Nach der Runde wird ein Riese wieder normal groß und schaut von derselben Stelle zu, sonst sieht er die Siegertafel nicht. Bei den anderen übernimmt eine Puppe seinen Platz. */
  _normal(sieg) {
    if (this.klein_) return; this.klein_ = true; const i = this.solo, f = leute.f[i], k = this.gr?.[i] ?? 1; if (i === this.mich) { const h = rig.head, y = rig.yaw; rig.size(1); rig.walk = null; rig.place(v3(h.x, h.y - 1.6, h.z), y); return; } if (!f) return; const p = this.puppe = new Figur(net.slots[i].who); p.position.copy(f.position); p.rotation.y = f.rotation.y; p.scale.setScalar(k); this.root.add(p); f.hidden = true;
    let t = 0; p.bodyYaw = f.bodyYaw; this.scope.tick(dt => { t += dt; (sieg ? GEST.jubel : GEST.trauer)(p, t * (sieg ? 0.5 : 1)); if (!sieg && this.kippt !== false) { const q = Math.min(1, t / 1.5); p.rotation.x = 1.5 * q * q; } p.update(dt); }); return p;
  }
}

// --- Deckung ---
/** Stößt die Strecke a–b an einen festen Körper? L: Quader {x, y, z, w, h, d, ry} (Mitte) oder Zylinder {x, z, r, y0, y1}. Liefert den Anteil 0…1 oder null */
export function stoesst(L, a, b, r = 0) {
  let best = null; const lx = b.x - a.x, ly = b.y - a.y, lz = b.z - a.z;
  for (const k of L) {
    if (k.aus) continue; if (k.r !== undefined) { const fx_ = a.x - k.x, fz = a.z - k.z, R = k.r + r, q = lx * lx + lz * lz; let t0 = 0, t1 = 1; if (q < 1e-9) { if (fx_ * fx_ + fz * fz > R * R) continue; } else { const h = (fx_ * lx + fz * lz) / q, c = (fx_ * fx_ + fz * fz - R * R) / q, w = h * h - c; if (w < 0) continue; const s = Math.sqrt(w); t0 = Math.max(0, -h - s); t1 = Math.min(1, -h + s); if (t0 > t1) continue; } const y0 = (k.y0 ?? 0) - r, y1 = (k.y1 ?? 3) + r; if (Math.abs(ly) < 1e-9) { if (a.y < y0 || a.y > y1) continue; } else { const p = (y0 - a.y) / ly, s = (y1 - a.y) / ly; t0 = Math.max(t0, Math.min(p, s)); t1 = Math.min(t1, Math.max(p, s)); if (t0 > t1) continue; } if (best === null || t0 < best) best = t0; continue; }
    const c = Math.cos(k.ry ?? 0), s = Math.sin(k.ry ?? 0), ax = a.x - k.x, az = a.z - k.z, P = [ax * c - az * s, a.y - k.y, ax * s + az * c], V = [lx * c - lz * s, ly, lx * s + lz * c], H = [k.w / 2 + r, k.h / 2 + r, k.d / 2 + r]; let t0 = 0, t1 = 1, ok = true;
    for (let e = 0; e < 3 && ok; e++) { if (Math.abs(V[e]) < 1e-9) { if (Math.abs(P[e]) > H[e]) ok = false; continue; } const p = (-H[e] - P[e]) / V[e], q = (H[e] - P[e]) / V[e]; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)); if (t0 > t1) ok = false; } if (ok && (best === null || t0 < best)) best = t0;
  } return best;
}

/** Nächster Punkt auf dem Weg von o nach z um die Hindernisse L ({x,z,w,d} oder {x,z,r}) herum */
export function umgeh(o, z, L, r = 0.42) {
  let W_ = null, bt = 2, hx = 0, hz = 0; const dx = z.x - o.x, dz = z.z - o.z; for (const w of L) { const X = (w.w ?? 2 * w.r) / 2 + r, Z = (w.d ?? 2 * w.r) / 2 + r, ax = o.x - w.x, az = o.z - w.z; let a = 0, b = 1; for (const [p, v, h] of [[ax, dx, X], [az, dz, Z]]) { if (Math.abs(v) < 1e-6) { if (Math.abs(p) >= h) b = -1; continue; } const t0 = (-h - p) / v, t1 = (h - p) / v; a = Math.max(a, Math.min(t0, t1)); b = Math.min(b, Math.max(t0, t1)); } if (a < b - 0.02 && a < bt) { bt = a; W_ = w; hx = X; hz = Z; } } if (!W_) return z;
  let best = z, bl = 1e9; for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const x = W_.x + sx * (hx + 0.24), y = W_.z + sz * (hz + 0.24), l1 = Math.hypot(x - o.x, y - o.z); if (l1 < 0.2) continue; const quer = (Math.abs(o.x - W_.x) < hx - 0.02 && (o.z - W_.z) * sz < 0) || (Math.abs(o.z - W_.z) < hz - 0.02 && (o.x - W_.x) * sx < 0 && Math.abs(o.x - W_.x) > hx - 0.05) ? 9 : 0, l = l1 + Math.hypot(z.x - x, z.z - y) + quer; if (l < bl) { bl = l; best = v3(x, 0, y); } } return best;
}

// --- Netz ---
/** Stetige Werte eines Platzes: Wer ihn rechnet, schreibt in v und sendet höchstens hz-mal je Sekunde, bei den anderen gleitet v hinterher. */
export class Strom {
  constructor(spiel, name, wer, werte, hz = 11, k = 12) {
    this.S = spiel; this.wer = wer; this.v = werte.slice(); this.z = werte.slice(); let w = 0; spiel.on('st' + name, d => { if (!this.mein) this.z = d; });
    spiel.scope.tick(dt => { if (!spiel.running) return; if (this.mein) { if ((w -= dt) <= 0 && net.active) { w = 1 / hz; const d = this.v.map(x => Math.round(x * 1000) / 1000); if (this.alt !== d.join()) { this.alt = d.join(); spiel.send('st' + name, d); } } } else { const e = 1 - Math.exp(-k * dt); for (let i = 0; i < this.v.length; i++) this.v[i] += (this.z[i] - this.v[i]) * e; } });
  }
  get mein() { return this.wer === 'chef' ? net.isHost : net.runs(typeof this.wer === 'function' ? this.wer() : this.wer); }
  /** Auf allen Geräten gleich neu setzen */
  setz(werte) { this.v = werte.slice(); this.z = werte.slice(); this.alt = null; }
}

// --- Seile ---
/** Mehrere Seile in einem Zeichenaufruf: n Seile zu je seg Stücken */
export class Seile {
  constructor(root, n, seg = 8, r = 0.02, ton = 0.62) { this.n = n; this.seg = seg; this.m = many(solid(new THREE.CylinderGeometry(1, 1, 1, 6).translate(0, 0.5, 0), ton, { line: 0.6 }), n * seg); this.r = r; root.add(this.m.group); this.m.group.traverse(o => { o.userData.noShadow = true; }); for (let i = 0; i < n; i++) this.weg(i); }
  weg(i) { if (this['w' + i]) return; this['w' + i] = true; M.makeScale(0, 0, 0); for (let k = 0; k < this.seg; k++) this.m.mesh.setMatrixAt(i * this.seg + k, M); this.m.mesh.instanceMatrix.needsUpdate = true; }
  /** Stück zwischen zwei Punkten */
  stueck(j, a, b, r = this.r) { D.copy(b).sub(a); const l = D.length() || 1e-4; Q.setFromUnitVectors(OBEN, D.divideScalar(l)); M.compose(a, Q, S.set(r, l, r)); this.m.mesh.setMatrixAt(j, M); }
  /** Seil von a nach b mit Durchhang (in m) */
  set(i, a, b, hang = 0, r = this.r) { this['w' + i] = false; A.copy(a); for (let k = 0; k < this.seg; k++) { const u = (k + 1) / this.seg; B.lerpVectors(a, b, u); B.y -= hang * 4 * u * (1 - u); this.stueck(i * this.seg + k, A, B, r); A.copy(B); } this.m.mesh.instanceMatrix.needsUpdate = true; }
  /** Seil durch beliebige Punkte (höchstens seg + 1) */
  durch(i, P, r = this.r) { this['w' + i] = false; for (let k = 0; k < this.seg; k++) { const a = P[Math.min(k, P.length - 1)], b = P[Math.min(k + 1, P.length - 1)]; if (a === b) { M.makeScale(0, 0, 0); this.m.mesh.setMatrixAt(i * this.seg + k, M); } else this.stueck(i * this.seg + k, a, b, r); } this.m.mesh.instanceMatrix.needsUpdate = true; }
}
/** Abstand zweier Strecken a–b und c–d (grob genug für Treffer) */
export function abstand(a, b, c, d) { let m = 1e9; for (let k = 0; k <= 6; k++) { C.lerpVectors(a, b, k / 6); m = Math.min(m, Lauf.strecke(C, c, d)); } return m; }
/** Winkel zwischen zwei Richtungen in der Ebene, −π…π */
export const dreh = (a, b) => wrap(b - a);
// --- Kulisse ---
/** Kreisring als Boden, r0 innen, r1 außen */
export function ringboden(r0, r1, tex, tile = 5, o = {}) { const g = new THREE.RingGeometry(r0, r1, o.seg ?? 56, 1), uv = g.attributes.uv.array, p = g.attributes.position.array; for (let i = 0; i < uv.length / 2; i++) { uv[i * 2] = p[i * 3] / tile + 0.5; uv[i * 2 + 1] = p[i * 3 + 1] / tile + 0.5; } g.rotateX(-Math.PI / 2); const m = body(g, o.tone ?? 1, { uv: true, line: 0, mat: { map: texture(tex, o.tex) } }); m.position.y = o.y ?? 0; m.userData.noShadow = true; return m; }
/** Mantel eines Zylinders, von innen gesehen (innen = true) oder von außen */
export function mantel(r, h, tex, tile = 3, o = {}) { const g = new THREE.CylinderGeometry(o.oben ?? r, r, h, o.seg ?? 40, 1, true), uv = g.attributes.uv.array; for (let i = 0; i < uv.length / 2; i++) { uv[i * 2] *= Math.round(TAU * r / tile); uv[i * 2 + 1] *= h / tile; } if (o.innen !== false) { const n = g.attributes.normal.array, x = g.index.array; for (let i = 0; i < n.length; i++) n[i] = -n[i]; for (let i = 0; i < x.length; i += 3) { const a = x[i + 1]; x[i + 1] = x[i + 2]; x[i + 2] = a; } } const m = body(g, o.tone ?? 1, { uv: true, line: 0, mat: { map: texture(tex, o.tex) } }); m.position.y = (o.y ?? 0) + h / 2; return m; }
/** Kegelförmige Streuung um eine Richtung */
export const streu = (d, e) => d.clone().add(v3(rand(-e, e), rand(-e, e), rand(-e, e))).normalize();
/** Gleitende Zahl */
export const gleit = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export { clamp };
