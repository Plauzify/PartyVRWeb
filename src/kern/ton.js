// Geräusche, Musik und das gemeinsame Audiogerät, auf dem auch die Stimmen der Mitspieler laufen
import { O } from './optionen.js';
import { W } from './welt.js';
import * as THREE from 'three';

let ctx = null, wet = null, dumpf = null, nass = 0, master, sfx, mus, takt = {}, cur = null;
const bufs = new Map(), P = new THREE.Vector3(), F = new THREE.Vector3(), Uv = new THREE.Vector3();
export const audio = () => ctx;
export const output = () => master;
/** Erst nach einem Klick des Spielers erlaubt */
export function initSound() {
  if (ctx) { ctx.resume(); return; }
  ctx = new AudioContext({ latencyHint: 'interactive' });
  setInterval(() => { if (ctx.state !== 'running' && !document.hidden) ctx.resume(); }, 2500); // nach dem Absetzen der Brille bleibt der Ton sonst weg
  master = ctx.createDynamicsCompressor(); master.threshold.value = -14; master.ratio.value = 5; master.connect(ctx.destination);
  sfx = ctx.createGain(); sfx.connect(master); mus = ctx.createGain(); mus.connect(master); volumes();
  fetch('assets/ton/takt.json').then(r => r.json()).then(j => takt = j).catch(() => {});
  W.onListener = () => {
    const l = ctx.listener, c = W.camera; P.setFromMatrixPosition(c.matrixWorld); F.set(0, 0, -1).transformDirection(c.matrixWorld); Uv.set(0, 1, 0).transformDirection(c.matrixWorld);
    if (l.positionX) { const t = ctx.currentTime + 0.03; for (const [k, v] of [['positionX', P.x], ['positionY', P.y], ['positionZ', P.z], ['forwardX', F.x], ['forwardY', F.y], ['forwardZ', F.z], ['upX', Uv.x], ['upY', Uv.y], ['upZ', Uv.z]]) if (Number.isFinite(v)) l[k].linearRampToValueAtTime(v, t); }
    else { l.setPosition(P.x, P.y, P.z); l.setOrientation(F.x, F.y, F.z, Uv.x, Uv.y, Uv.z); }
  };
}
export function volumes() { if (!ctx) return; sfx.gain.value = O.sound; mus.gain.value = O.music * 0.5; }
async function buffer(name) { if (!bufs.has(name)) bufs.set(name, fetch(`assets/ton/${name}.mp3`).then(r => { if (!r.ok) throw Error('Ton fehlt: ' + name); return r.arrayBuffer(); }).then(b => ctx.decodeAudioData(b)).catch(e => { console.warn(e.message ?? e); return null; })); return bufs.get(name); }
export const preload = list => ctx && Promise.all(list.map(buffer));

/** Der Rausch im Ohr: Musik wird dumpfer und zieht einen Nachhall hinter sich her. k 0…1 */
export function hall(k) {
  if (!ctx || (!k && !nass)) return;
  if (!wet) {
    const d = ctx.createDelay(1), f = ctx.createGain(), t = ctx.createBiquadFilter(); dumpf = ctx.createBiquadFilter(); dumpf.type = t.type = 'lowpass'; dumpf.frequency.value = 20000; t.frequency.value = 1900; d.delayTime.value = 0.37; f.gain.value = 0.52; wet = ctx.createGain(); wet.gain.value = 0;
    mus.disconnect(); mus.connect(dumpf); dumpf.connect(master); dumpf.connect(wet); sfx.connect(wet); wet.connect(d); d.connect(t); t.connect(f); f.connect(d); t.connect(master);
  }
  if (Math.abs(k - nass) < 0.01 && k) return; nass = k; const at = ctx.currentTime; wet.gain.setTargetAtTime(k * 0.5, at, 0.3); dumpf.frequency.setTargetAtTime(20000 * (0.055 ** k), at, 0.5);
}
/** Raumklang an einem Ort */
export function panner(pos, ref = 2.2, roll = 1) { const p = ctx.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = ref; p.rolloffFactor = roll; move(p, pos); return p; }
export function move(p, pos) { if (p.positionX) { p.positionX.value = pos.x; p.positionY.value = pos.y; p.positionZ.value = pos.z; } else p.setPosition(pos.x, pos.y, pos.z); }
/** Geräusch abspielen. o: at (Ort), vol, rate, loop. Liefert {stop, rate, vol, move} */
export function play(name, o = {}) {
  const h = { dead: false, stop() { this.dead = true; try { this.src?.stop(); } catch { /* schon still */ } }, rate(v) { o.rate = v; if (this.src) this.src.playbackRate.value = v; }, vol(v) { o.vol = v; if (this.gain) this.gain.gain.value = v; }, move(p) { if (this.pan) move(this.pan, p); } };
  if (!ctx) return h;
  buffer(name).then(b => {
    if (!b || h.dead) return;
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = o.rate ?? 1; s.loop = !!o.loop; g.gain.value = o.vol ?? 1; s.connect(g);
    if (o.at) { h.pan = panner(o.at, o.ref ?? 2.2, o.roll ?? 1); g.connect(h.pan); h.pan.connect(sfx); } else g.connect(sfx);
    h.src = s; h.gain = g; s.start(ctx.currentTime + (o.delay ?? 0)); s.onended = () => { g.disconnect(); h.pan?.disconnect(); };
  });
  return h;
}
/** Musik wechseln, '' = still. Liefert ein Versprechen, das mit dem Start erfüllt ist. */
export async function music(name, o = {}) {
  if (!ctx || cur?.name === name) return;
  const old = cur; cur = { name }; const me = cur;
  if (old?.gain) { old.gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.6); old.src.stop(ctx.currentTime + 0.7); }
  if (!name) return;
  const b = await buffer('musik_' + name); if (!b || cur !== me) return;
  const s = ctx.createBufferSource(), g = ctx.createGain(), k = takt[name]; s.buffer = b; s.loop = !o.once;
  if (k) { s.loopStart = k.start; s.loopEnd = k.start + k.beats * 60 / k.bpm; }
  s.connect(g); g.connect(mus); const at = ctx.currentTime + 0.06; s.start(at, k?.start ?? 0); Object.assign(me, { src: s, gain: g, at, bpm: k?.bpm ?? 120, beats: k?.beats ?? 64 });
}
/** Laufender Schlag der Musik als Kommazahl, für Rhythmusspiele */
export const beat = () => cur?.at ? Math.max(0, (ctx.currentTime - cur.at) * cur.bpm / 60) : W.t * 2;
export const bpm = () => cur?.bpm ?? 120;
