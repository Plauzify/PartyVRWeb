// Renderer, Spielschleife und Zeit. Abläufe laufen in einem Ablauf-Objekt, das sich jederzeit sauber abbrechen lässt.
import * as THREE from 'three';
import { U } from './tusche.js';

export const W = { renderer: null, scene: null, camera: null, t: 0, dt: 0, fps: 72, tempo: 1 };
const ticks = new Set();
/** Fehler je Meldung nur einmal in die Konsole, die letzten bleiben für die Diagnose im Menü */
W.fehler = [];
export function melde(e) { const t = e?.message ?? String(e); if (W.fehler.includes(t)) return; W.fehler.push(t); if (W.fehler.length > 12) W.fehler.shift(); console.error(e); }
/** Einen Teil des Bildes rechnen, ohne dass sein Fehler die anderen mitreißt */
export function sicher(f) { try { return f(); } catch (e) { melde(e); } }
addEventListener('error', e => { const t = e.message; if (t && !W.fehler.includes(t)) W.fehler.push(t); });

export function initWorld(canvas) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  r.outputColorSpace = THREE.LinearSRGBColorSpace; // Der Tusche-Shader rechnet direkt in Bildschirmtönen.
  r.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  r.xr.enabled = true; r.xr.setReferenceSpaceType('local-floor'); r.xr.setFoveation(1);
  W.renderer = r; W.scene = new THREE.Scene(); W.scene.background = new THREE.Color(0.1, 0.1, 0.1);
  W.camera = new THREE.PerspectiveCamera(75, 1, 0.05, 600);
  const size = () => { if (!r.xr.isPresenting) { r.setSize(innerWidth, innerHeight, false); W.camera.aspect = innerWidth / innerHeight; W.camera.updateProjectionMatrix(); } };
  addEventListener('resize', size); size();
  let last = performance.now(), slow = 0;
  const step = draw => {
    const now = performance.now(), raw = (now - last) / 1000; last = now;
    W.dt = Math.min(raw, 0.1) * W.tempo; W.t += W.dt; U.uTime.value = W.t; W.fps += (1 / Math.max(raw, 0.001) - W.fps) * 0.03;
    for (const f of [...ticks]) { try { f(W.dt, W.t); } catch (e) { melde(e); } }
    try { W.late?.(); } catch (e) { melde(e); }
    if (draw) r.render(W.scene, W.camera);
  };
  r.setAnimationLoop(() => step(true));
  // Im Hintergrund steht die Bildschleife. Der Gastgeber muss trotzdem weiterlaufen.
  setInterval(() => { if (document.hidden && !r.xr.isPresenting && performance.now() - last > 90) step(false); }, 100);
}
export const tick = f => { ticks.add(f); return () => ticks.delete(f); };

export const ABORT = Symbol('abgebrochen');
export const ease = { in: t => t * t, out: t => 1 - (1 - t) ** 2, both: t => t * t * (3 - 2 * t), back: t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2, line: t => t };

/** Ein abbrechbarer Ablauf: Warten, Übergänge, Bildschritte. stop() beendet alles, offene await werfen ABORT. */
export class Scope {
  constructor(parent = null) { this.alive = true; this.offs = new Set(); this.rejects = new Set(); if (parent) parent.sub(this); }
  sub(s) { const f = () => s.stop(); this.offs.add(f); s.parentOff = () => this.offs.delete(f); return s; }
  tick(f) { const off = tick(f); this.offs.add(off); return () => { off(); this.offs.delete(off); }; }
  onStop(f) { this.offs.add(f); return f; }
  until(test, max = Infinity) {
    return new Promise((res, rej) => {
      if (!this.alive) return rej(ABORT);
      const t0 = W.t; this.rejects.add(rej);
      const off = this.tick(() => { const v = test(); if (v || W.t - t0 > max) { off(); this.rejects.delete(rej); res(v); } });
    });
  }
  wait(s) { const t0 = W.t; return this.until(() => W.t - t0 >= s); }
  async tween(s, f, e = ease.both) { const t0 = W.t; await this.until(() => { const k = Math.min(1, (W.t - t0) / Math.max(s, 0.001)); f(e(k)); return k >= 1; }); }
  /** Ablauf starten, Abbruch still schlucken */
  run(fn) { return fn().catch(e => { if (e !== ABORT) { console.error(e); throw e; } }); }
  stop() { if (!this.alive) return; this.alive = false; this.parentOff?.(); for (const f of [...this.offs]) f(); this.offs.clear(); for (const r of [...this.rejects]) r(ABORT); this.rejects.clear(); }
}

// Zufall mit Startwert: überall gleich, wenn der Startwert gleich ist
export class Rng {
  constructor(seed) { this.s = seed >>> 0 || 1; }
  f() { this.s = (this.s + 0x6D2B79F5) >>> 0; let t = this.s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  range(a, b) { return a + (b - a) * this.f(); }
  int(a, b) { return a + Math.floor(this.f() * (b - a + 1)); }
  pick(a) { return a[Math.floor(this.f() * a.length)]; }
  shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.f() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
}
export const rand = (a = 0, b = 1) => a + (b - a) * Math.random();
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const wrap = a => { a = (a + Math.PI) % (2 * Math.PI); return (a < 0 ? a + 2 * Math.PI : a) - Math.PI; };
export const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
