// Was hinter dir steht. Monster, die nur näher kommen, solange du nicht hinsiehst. Jedes Gerät rechnet nur seine eigenen. Sitzen zwei Menschen in einem Wagen, rechnet einer für beide, und der andere sieht dieselben Monster am selben Fleck (siehe paar.js).
// Dann rücken sie nur vor, solange keiner von beiden hinsieht.
// new Schleicher(scope, { hoehe(x, z), frei(x, z, r), an(), monster, anzahl, wurzel, punkt() }). Kommt eines ungesehen ganz nah, gibt es einen verdeckten Schreckpunkt.
import * as THREE from 'three';
import { W, rand, clamp, damp, wrap, v3, melde } from '../kern/welt.js';
import { rig } from '../kern/rig.js';
import { make, many, has, info, loadPack } from '../kern/modelle.js';
import { audio, output, panner } from '../kern/ton.js';
import { O } from '../kern/optionen.js';
import { net } from '../netz/netz.js';
import { schreck } from './schreck.js';
import { paar } from './paar.js';
import { tonLaden } from './buehne.js';

const { sin, cos, PI, hypot, min, max, atan2 } = Math, A = v3(), B = v3(), V = v3(), M = new THREE.Matrix4(), D = new THREE.Object3D();
const IDS = ['duenner', 'hasenkind', 'schwester', 'spinnenfrau', 'priester', 'sichelmann', 'torso', 'zwillinge', 'schwein', 'baby', 'braut', 'laterner'], ERSATZ = ['vogelscheuche', 'zombie0', 'zombie1', 'sie', 'bestie', 'kaefigmensch'];
const NAH = 2.2, SICHT = 1.22, MITTE = cos(0.2), WEIT = 58; // Sicht: 70 Grad um die Blickmitte, mehr als die Brille zeigt
/** Ein Geräusch in der Welt, leise und von der richtigen Seite */
function laut(name, p, vol, o = {}) { const c = audio(); if (!c) return; const x = p.x, y = p.y, z = p.z; tonLaden(name).then(b => { if (!b) return; const s = c.createBufferSource(), g = c.createGain(), q = panner({ x, y, z }, o.ref ?? 2, 1); s.buffer = b; s.playbackRate.value = o.rate ?? 1; g.gain.value = vol * O.sound; s.connect(g); g.connect(q); q.connect(output()); s.start(c.currentTime, o.ab ?? 0); if (o.s) { g.gain.setTargetAtTime(0, c.currentTime + o.s, 0.12); s.stop(c.currentTime + o.s + 0.6); } s.onended = () => { g.disconnect(); q.disconnect(); }; }).catch(melde); }

export class Schleicher {
  constructor(scope, o = {}) {
    this.o = o; this.t = 0; this.punkte = 0; this.L = []; this.ruhe = 0; this.knack = rand(8, 20); this.atem = 0; this.kopf = v3().copy(rig.head); this.tempo = 0; this.blick = v3(0, 0, -1); this.zahl = clamp(o.anzahl ?? 2 + Math.floor(rand(0, 2.99)), 1, 5);
    this.root = new THREE.Group(); this.root.name = 'schleicher'; (o.wurzel ?? W.scene).add(this.root); this.lebt = true;
    /** Wer schaut: ich und, wenn einer mitfährt, mein Partner */
    this.S = [0, 1].map(() => ({ h: v3().copy(rig.head), b: v3(0, 0, -1), dreh: 0, zeigt: false })); this.n = 1; this.mitte = v3().copy(rig.head); this.soll = []; this.post = 0; this.alt = '';
    const von = (t, f) => scope.onStop(net.on(t, (d, wer) => { if (wer === paar.an && this.lebt) f(d); })); von('sch_mon', d => { if (paar.folgt) this.soll = d; }); von('sch_laut', d => laut(d[0], v3(...d[1]), d[2], d[3])); von('sch_kra', d => this._schwarm(d));
    scope.onStop(() => this.weg()); scope.tick(dt => this._takt(dt)); this._lade().catch(melde);
  }
  async _lade() {
    if (!this.o.monster) await loadPack('monster').catch(() => {}); if (!this.lebt) return;
    const alle = (this.o.monster ?? IDS).map(x => x.replace(/_(steh|geh|pack)$/, '')).filter(x => has(x + '_steh') || has(x)), L = alle.length ? alle : ERSATZ.filter(has); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; }
    for (const id of L.slice(0, this.zahl)) this._neu(id);
    if (has('kraeheRumpf') && has('kraeheFluegel')) { const K = this.K = { r: many('kraeheRumpf', 5), f: many('kraeheFluegel', 10), t: 99, pause: rand(20, 60), V: Array.from({ length: 5 }, () => ({ p: v3(), v: v3(), o: 0 })) }; for (const m of [K.r, K.f]) { m.group.visible = false; m.mesh.userData.noShadow = true; this.root.add(m.group); } }
  }
  /** Ein Monster aus dem Paket holen, unsichtbar */
  _neu(id) {
    const g = new THREE.Group(), H = []; for (const n of has(id + '_steh') ? [id + '_steh', id + '_geh'] : [id]) { if (!has(n) || info(n).bones) continue; const m = make(n); m.visible = false; m.userData.noShadow = true; g.add(m); H.push(m); } if (!H.length) return null; g.visible = false; this.root.add(g); const L = { id, g, H, h: H[0], hoch: info(has(id + '_steh') ? id + '_steh' : id).span[1], p: v3(), art: 'fort', t: rand(3, 40), blind: 0, starr: 0, v: 0, um: 0, pose: 0, da: 0 }; this.L.push(L); return L;
  }
  weg() { if (!this.lebt) return; this.lebt = false; if (this.K) for (const m of [this.K.r, this.K.f]) m.group.traverse(x => x.isInstancedMesh && x.dispose()); this.root.removeFromParent(); this.L.length = 0; this.K = null; }
  _hoehe(x, z) { const h = this.o.hoehe?.(x, z); return this.o.hoehe ? h : rig.position.y; }
  _frei(x, z, r) { try { return this.o.frei ? !!this.o.frei(x, z, r) : true; } catch { return true; } }
  /** Könnte der Spieler hier etwas sehen? Rand für Breite und schnelle Kopfbewegung */
  _imBlick(x, y, z, r = 0.7) { for (let k = 0; k < this.n; k++) { const s = this.S[k]; V.set(x, y, z).sub(s.h); const d = V.length(); if (d < 0.4 || V.dot(s.b) / d > cos(min(PI, SICHT + Math.atan(r / d) + min(0.5, s.dreh * 0.12)))) return true; } return false; }
  /** Abstand zum Nächsten im Wagen */
  _weit(L) { let d = 1e9; for (let k = 0; k < this.n; k++) d = min(d, hypot(L.p.x - this.S[k].h.x, L.p.z - this.S[k].h.z)); return d; }
  /** Ein Geräusch, das der Partner mithört */
  _laut(name, p, vol, o = {}) { laut(name, p, vol, o); if (this.duo >= 0) net.send('sch_laut', [name, [p.x, p.y, p.z].map(x => +x.toFixed(1)), vol, o]); }
  /** Neuer Platz, 18 bis 45 m entfernt, nicht im Blick, möglichst an einem Baum oder hinter einem Ding */
  _platz(L, von = 18, bis = 45) {
    let best = null, wert = -1e9; const h = rig.head, vor = this.tempo > 1.5 ? atan2(this.fahrt.x, this.fahrt.z) : null;
    for (let i = 0; i < 26; i++) {
      const w = rand(-PI, PI), d = von + (bis - von) * Math.random(), x = h.x + sin(w) * d, z = h.z + cos(w) * d, y = this._hoehe(x, z); if (!Number.isFinite(y) || Math.abs(y - h.y) > 9 || !this._frei(x, z, 0.6)) continue; if (this._imBlick(x, y + 1, z, 1.5)) continue;
      let n = 0; for (let k = 0; k < 6; k++) { const a = k * PI / 3; if (!this._frei(x + sin(a) * 1.9, z + cos(a) * 1.9, 0.4)) n++; } let e = 99; for (const q of this.L) if (q !== L && q.art !== 'fort') e = min(e, hypot(q.p.x - x, q.p.z - z));
      const s = (n ? 3 - 0.3 * n : 0) + min(e, 12) * 0.15 + rand(0, 1.6) + (vor === null ? 0 : 2.5 * cos(wrap(w - vor))); if (s > wert) { wert = s; best = [x, y, z]; } // bei Fahrt lieber dort, wo es hingeht
    }
    return best;
  }
  _haltung(L, art) { let i = art ?? Math.floor(rand(0, L.H.length)); if (L.H.length > 1 && art === undefined && L.H[i] === L.h && Math.random() < 0.6) i = (i + 1) % L.H.length; L.h = L.H[Math.min(i, L.H.length - 1)]; for (const m of L.H) m.visible = m === L.h; L.schief = rand(-0.09, 0.09); L.beug = rand(-0.02, 0.1); L.dreh = rand(-0.22, 0.22); }
  _stell(L, w) { L.g.position.copy(L.p); L.g.rotation.set(L.beug ?? 0, (w ?? atan2(this.mitte.x - L.p.x, this.mitte.z - L.p.z)) + (L.dreh ?? 0), L.schief ?? 0, 'YXZ'); }
  _fort(L, s) { L.art = 'fort'; L.t = s; L.g.visible = false; L.g.scale.setScalar(1); L.starr = 0; }
  _takt(dt) {
    if (!this.L.length || !this.lebt) return; this.t += dt; const h = rig.head; B.set(0, 0, -1).applyQuaternion(rig.headQuat); this.dreh = damp(this.dreh ?? 0, B.angleTo(this.blick) / max(dt, 1e-3), 6, dt); this.blick.copy(B); this.fahrt = (this.fahrt ?? v3()).lerp(A.copy(h).sub(this.kopf).divideScalar(max(dt, 1e-3)).setY(0), 1 - Math.exp(-3 * dt)); this.kopf.copy(h); this.tempo = this.fahrt.length(); if (this.K) this._kraehen(dt);
    const [S0, S1] = this.S, j = this.duo = paar.an; S0.h.copy(h); S0.b.copy(this.blick); S0.dreh = this.dreh; S0.zeigt = rig.hands.some(q => q.a || q.model?.pose === 'finger'); this.n = 1; this.mitte.copy(h);
    if (j >= 0) { A.copy(S1.b); paar.sicht(j, S1.h, S1.b); S1.dreh = damp(S1.dreh, A.angleTo(S1.b) / max(dt, 1e-3), 6, dt); S1.zeigt = paar.finger(j); if (S1.h.distanceTo(h) < 8) { this.n = 2; this.mitte.add(S1.h).multiplyScalar(0.5); } if (paar.folgt) { this._folge(dt); return; } }
    const darf = (this.o.an ? !!this.o.an() : true) && paar.bereit; if (darf) { this.knack -= dt; this.atem -= dt; this.ruhe -= dt; }
    for (const L of this.L) {
      if (L.art === 'fort') { if (!darf || this.ruhe > 0) continue; if ((L.t -= dt) > 0) continue; const p = this._platz(L); if (!p) { L.t = 1.5; continue; } L.p.set(...p); L.art = 'steh'; L.blind = 0; L.starr = 0; L.da = 0; L.um = rand(1, 5); L.g.visible = true; this._haltung(L); this._stell(L); continue; }
      const d = this._weit(L), blick = this._imBlick(L.p.x, L.p.y + L.hoch * 0.55, L.p.z, 0.75); L.da += dt;
      if (L.art === 'flieh') { this._flieh(L, dt, blick, d); continue; }
      if (blick) {
        L.blind = 0; if (L.sah === false) { L.sah = true; } let eng = false, frech = false; for (let k = 0; k < this.n; k++) { const s = this.S[k], m = V.set(L.p.x, L.p.y + L.hoch * 0.7, L.p.z).sub(s.h).normalize().dot(s.b); if (m > min(MITTE, cos(Math.atan(1.1 / max(d, 0.5))))) eng = true; if (s.zeigt && m > 0.86 && d < 40) frech = true; }
        if (eng && d < 48) L.starr += dt; else L.starr = max(0, L.starr - dt * 0.5); if (darf && (L.starr > (this.n > 1 ? 6 : 2) || frech)) this._verscheucht(L, frech); continue; // solange jemand hinsieht, steht es still. Zu zweit bleibt es länger, damit man es dem anderen zeigen kann
      }
      L.starr = 0; L.sah = false; L.blind += dt; if (!darf || L.blind < 0.3) continue;
      if (d > WEIT) { this._fort(L, rand(0.5, 4)); continue; }
      if (d < NAH) { this._hab(L); continue; }
      // Schübe und Pausen: rückt vor, wartet, und lauert kurz vor dem Ziel
      if ((L.um -= dt) < 0) { L.geht = !L.geht; const lauer = d < 5; L.um = L.geht ? rand(1.5, 5) * (lauer ? 0.35 : 1) : rand(2, 9) * (lauer ? 1.7 : 1); L.v = L.geht ? rand(0.45, 1.3) * (d > 22 ? 1.8 : 1) * (this.tempo > 1.5 ? 2.6 : 1) : 0; this._haltung(L, L.geht && Math.random() < 0.7 ? 1 : undefined); if (L.geht) this._zeichen(L, d); }
      if (L.geht) { const w = atan2(h.x - L.p.x, h.z - L.p.z), s = L.v * dt; let ok = false; L.seite ??= Math.random() < 0.5 ? 1 : -1; for (const a of [0, 0.5, -0.5, 1, -1, 1.6, -1.6]) { const x = L.p.x + sin(w + a * L.seite) * 0.5, z = L.p.z + cos(w + a * L.seite) * 0.5; if (d > 4 && !this._frei(x, z, 0.35)) continue; const y = this._hoehe(x, z); if (!Number.isFinite(y) || Math.abs(y - L.p.y) > 1.6) continue; L.p.x += sin(w + a * L.seite) * s; L.p.z += cos(w + a * L.seite) * s; ok = true; break; } if (!ok) L.seite *= -1; const y = this._hoehe(L.p.x, L.p.z); if (Number.isFinite(y)) L.p.y = y; if (ok) L.fest = 0; else if ((L.fest = (L.fest ?? 0) + dt) > 4) { L.fest = 0; this._fort(L, rand(3, 10)); continue; } }
      this._stell(L); if (d < 6 && this.atem < 0) { this.atem = rand(14, 40); this._laut('s_atem', A.set(L.p.x, h.y, L.p.z), 0.4, { rate: rand(0.75, 0.95), ref: 1.2 }); }
    }
    if (j >= 0) this._sende(dt);
  }
  /** Ungesehen nah genug: Punkt, und alle sind erst einmal verschwunden */
  _hab(L) { this.punkte++; (this.o.punkt ?? (() => schreck.punkt(1)))(); this._fort(L, rand(25, 70)); this.ruhe = rand(45, 110); for (const q of this.L) if (q !== L && q.art !== 'fort' && !this._imBlick(q.p.x, q.p.y + 1, q.p.z, 1.5) && Math.random() < 0.6) this._fort(q, rand(8, 40)); }
  /** Weicher Rückzug hinter das nächste Ding, das im Weg steht */
  _verscheucht(L, frech) {
    L.art = 'flieh'; L.t = 0; L.v = 0; const h = rig.head; let z = null, bw = 1e9; for (let i = 0; i < 70; i++) { const w = i * 2.4, r = 1.2 + i * 0.17, x = L.p.x + sin(w) * r, y = L.p.z + cos(w) * r; if (this._frei(x, y, 0.2)) continue; A.set(x - h.x, 0, y - h.z); const e = A.length(); if (e < 4) continue; A.divideScalar(e); let q = 0.6; while (q < 5 && !this._frei(x + A.x * q, y + A.z * q, 0.3)) q += 0.4; if (q >= 5) continue; const X = x + A.x * (q + 0.3), Z = y + A.z * (q + 0.3), c = hypot(X - L.p.x, Z - L.p.z); if (c < bw && hypot(X - h.x, Z - h.z) > hypot(L.p.x - h.x, L.p.z - h.z) + 0.5 && (X - L.p.x) * (L.p.x - h.x) + (Z - L.p.z) * (L.p.z - h.z) > 0) { bw = c; z = [X, Z]; } }
    if (!z || bw > 14) { A.set(L.p.x - h.x, 0, L.p.z - h.z).normalize(); z = [L.p.x + A.x * 9, L.p.z + A.z * 9]; L.sink = true; } else L.sink = false; L.ziel = z; L.wd = L.g.rotation.y; if (frech) this._laut('s_fauch', A.set(L.p.x, L.p.y + 1.4, L.p.z), 0.45, { rate: 0.8, ref: 3 });
  }
  _flieh(L, dt, blick, d) {
    L.t += dt; const X = L.ziel[0] - L.p.x, Z = L.ziel[1] - L.p.z, e = hypot(X, Z); L.v = damp(L.v, L.t < 0.35 ? 0 : 3.1 * min(1, 0.25 + e / 2), 3, dt); if (e > 0.05) { L.p.x += X / e * min(e, L.v * dt); L.p.z += Z / e * min(e, L.v * dt); } const y = this._hoehe(L.p.x, L.p.z); if (Number.isFinite(y)) L.p.y = y;
    const f = L.sink ? clamp((L.t - 1.2) / 1.6) : 0; L.g.position.copy(L.p); L.g.position.y -= f * f * (L.hoch + 0.3); L.g.position.y += 0.03 * Math.abs(sin(L.t * 7)) * min(1, L.v); // rückwärts, den Blick auf dich
    L.g.rotation.set(L.beug, atan2(this.mitte.x - L.p.x, this.mitte.z - L.p.z) + L.dreh, L.schief + 0.05 * sin(L.t * 7) * min(1, L.v), 'YXZ'); if ((!blick && L.t > 0.6) || e < 0.12 || f >= 1 || L.t > 9) this._fort(L, rand(12, 45)); void d;
  }
  /** Leise Hinweise, die man auch überhören kann */
  _zeichen(L, d) {
    if (this.knack < 0 && d < 24 && d > 3) { this.knack = rand(16, 48); const w = Math.random(); if (w < 0.55) this._laut('s_knack', L.p, 0.55, { rate: rand(0.8, 1.2), ref: 3 }); else if (w < 0.75) this._laut('s_kratz', L.p, 0.4, { rate: 0.6, ref: 3, s: 0.8 }); else if (w < 0.85) this._laut('s_kind', L.p, 0.3, { rate: 0.9, ref: 3 }); else this._laut('s_holz', L.p, 0.35, { rate: 0.8, ref: 3 }); }
    const K = this.K; if (K && K.t > 6 && K.pause < 0 && d > 9 && d < 34) { const V = K.V.map(() => { const w = rand(-PI, PI); return [L.p.x + rand(-1.2, 1.2), L.p.y + rand(0.3, 1.8), L.p.z + rand(-1.2, 1.2), sin(w) * rand(1, 2.4), rand(2.6, 4), cos(w) * rand(1, 2.4), rand(0, 6)].map(x => +x.toFixed(2)); }); this._schwarm(V); if (this.duo >= 0) net.send('sch_kra', V); this._laut('kraehe', L.p, 0.5, { ref: 5, rate: rand(0.9, 1.1) }); this._laut('flattern', L.p, 0.5, { ref: 4, s: 1.6 }); }
  }
  /** Krähen fliegen auf: je Tier Ort, Schwung, Takt */
  _schwarm(V) { const K = this.K; if (!K) return; K.pause = rand(60, 170); K.t = 0; K.r.group.visible = K.f.group.visible = true; K.V.forEach((q, i) => { const d = V[i]; q.p.set(d[0], d[1], d[2]); q.v.set(d[3], d[4], d[5]); q.o = d[6]; }); }
  /** Dem Partner sagen, was wo steht. Nur bei Änderung, höchstens achtmal je Sekunde */
  _sende(dt) {
    if ((this.post -= dt) > 0) return; const D = this.L.filter(L => L.art !== 'fort' && L.g.visible).map(L => [L.id, L.H.indexOf(L.h), ...[L.g.position.x, L.g.position.y, L.g.position.z, L.g.rotation.x, L.g.rotation.y, L.g.rotation.z].map(x => +x.toFixed(2))]), s = JSON.stringify(D); this.post = 0.125; if (s === this.alt && this.t - this.da < 3) return; this.alt = s; this.da = this.t; net.send('sch_mon', D);
  }
  /** Als Partner: genau das zeigen, was der andere rechnet */
  _folge(dt) {
    const e = 1 - Math.exp(-10 * dt), da = new Set(); for (const [id, k, x, y, z, a, b, c] of this.soll) {
      const L = this.L.find(q => q.id === id) ?? this._neu(id); if (!L) continue; da.add(L); const neu = !L.g.visible || L.art === 'fort' || hypot(L.g.position.x - x, L.g.position.z - z) > 4; L.art = 'steh'; L.blind = L.starr = 0; L.g.visible = true; L.h = L.H[k] ?? L.H[0]; for (const m of L.H) m.visible = m === L.h;
      if (neu) { L.g.position.set(x, y, z); L.g.rotation.set(a, b, c, 'YXZ'); } else { L.g.position.lerp(A.set(x, y, z), e); L.g.rotation.set(L.g.rotation.x + (a - L.g.rotation.x) * e, L.g.rotation.y + wrap(b - L.g.rotation.y) * e, L.g.rotation.z + (c - L.g.rotation.z) * e, 'YXZ'); } L.p.copy(L.g.position); L.beug = a; L.schief = c; L.dreh = 0;
    }
    for (const L of this.L) if (!da.has(L) && L.art !== 'fort') this._fort(L, rand(5, 40));
  }
  _kraehen(dt) {
    const K = this.K; K.pause -= dt; if (K.t > 6) return; K.t += dt; if (K.t > 6) { K.r.group.visible = K.f.group.visible = false; return; } K.V.forEach((q, i) => { q.v.x *= 1 + 0.35 * dt; q.v.z *= 1 + 0.35 * dt; q.v.y += (1.5 - q.v.y) * dt * 0.5; q.p.addScaledVector(q.v, dt); D.position.copy(q.p); D.lookAt(A.copy(q.p).add(q.v)); D.scale.setScalar(max(0.001, 0.9 * min(1, (6 - K.t) * 1.5))); D.updateMatrix(); K.r.set(i, D.matrix); const f = sin(this.t * 17 + q.o) * 0.85; M.makeRotationZ(f).premultiply(D.matrix); K.f.set(i * 2, M); M.makeRotationZ(PI - f).premultiply(D.matrix); K.f.set(i * 2 + 1, M); });
  }
}
