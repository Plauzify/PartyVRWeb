// Rauch, Funken, Spritzer, Worte und Geschosse. Alles liegt in wenigen Sammelnetzen und räumt sich selbst weg.
import * as THREE from 'three';
import { W, tick, rand, v3 } from './welt.js';
import { ink, U, RAUSCH } from './tusche.js';
import { make, many, has } from './modelle.js';
import { Label } from './text.js';

const N = 420, parts = []; let mesh = null, free = [];
const D = new THREE.Object3D(), C = new THREE.Color();
/** Weiche Scheiben für Rauch, harte für Funken und Blut */
export function initFx() {
  const c = document.createElement('canvas'); c.width = 320; c.height = 64; const g = c.getContext('2d');
  const r = g.createRadialGradient(32, 32, 2, 32, 32, 30); r.addColorStop(0, 'rgba(255,255,255,.95)'); r.addColorStop(0.55, 'rgba(255,255,255,.6)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  g.fillStyle = '#fff'; g.beginPath(); g.arc(96, 32, 27, 0, 7); g.fill();
  g.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, q = i % 2 ? 9 : 30; g.lineTo(160 + Math.cos(a) * q, 32 + Math.sin(a) * q); } g.fill();
  g.beginPath(); for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283, q = i % 2 ? 17 : 29 - (i * 7 % 9); g.lineTo(224 + Math.cos(a) * q, 32 + Math.sin(a) * q); } g.fill();
  // Fünfte Form: Flammenzunge mit Tuscherand, hell gefüllt
  const zunge = k => { g.beginPath(); g.moveTo(288 + 4 * k, 32 - 30 * k); g.bezierCurveTo(288 + 8 * k, 32 - 12 * k, 288 + 24 * k, 32 - 4 * k, 288 + 21 * k, 32 + 13 * k); g.bezierCurveTo(288 + 18 * k, 32 + 32 * k, 288 - 18 * k, 32 + 32 * k, 288 - 21 * k, 32 + 13 * k); g.bezierCurveTo(288 - 23 * k, 32 + 1 * k, 288 - 9 * k, 32 - 2 * k, 288 - 9 * k, 32 - 16 * k); g.bezierCurveTo(288 - 3 * k, 32 - 14 * k, 288 + 3 * k, 32 - 20 * k, 288 + 4 * k, 32 - 30 * k); g.fill(); };
  g.fillStyle = '#000'; zunge(1); g.fillStyle = '#fff'; g.save(); g.translate(0, 2); zunge(0.8); g.restore(); g.fillStyle = '#999'; g.save(); g.translate(0, 9); zunge(0.42); g.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; const geo = new THREE.PlaneGeometry(1, 1), kind = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3); geo.setAttribute('k', kind);
  mesh = new THREE.InstancedMesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { map: { value: t }, uFog: U.uFog, uFogRange: U.uFogRange, uBlood: U.uBlood, uTrip: U.uTrip, uTripT: U.uTripT }, vertexShader: 'attribute vec3 k; varying vec3 vk; varying vec2 vu; void main(){ vk = k; vu = vec2((uv.x + floor(k.x + 0.5)) / 5.0, uv.y); vec4 c = viewMatrix * modelMatrix * vec4(instanceMatrix[3].xyz, 1.0); float s = length(instanceMatrix[0].xyz) * length(viewMatrix[0].xyz), a = instanceMatrix[1].w; vec2 p = position.xy * s; float r = k.x > 3.5 ? 0.0 : k.x * 2.0 + instanceMatrix[3].x * 9.0; p = mat2(cos(r), sin(r), -sin(r), cos(r)) * p; c.xy += p; gl_Position = projectionMatrix * c; }', fragmentShader: `precision highp float; uniform sampler2D map; varying vec3 vk; varying vec2 vu; uniform vec3 uBlood; ${RAUSCH} void main(){ float a = texture2D(map, vu).a * vk.z; if (a < 0.01) discard; vec3 c = vk.x > 3.5 ? texture2D(map, vu).rgb * vk.y : vk.y < 0.0 ? uBlood : vec3(vk.y); if (uTrip > 0.0) c = mix(c, regenbogen(vk.z * 0.8 + uTripT * 0.12) * (vk.y + 0.1) * 1.1, uTrip * 0.85); gl_FragColor = vec4(c, a); }` }), N);
  mesh.frustumCulled = false; mesh.renderOrder = 20; mesh.count = 0; W.scene.add(mesh);
  tick(dt => {
    let n = 0; for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.t += dt; if (p.t >= p.life) { parts[i] = parts[parts.length - 1]; parts.pop(); continue; } p.v.y -= p.fall * dt; p.v.multiplyScalar(Math.exp(-p.drag * dt)); p.p.addScaledVector(p.v, dt); if (p.floor !== undefined && p.p.y < p.floor) { p.p.y = p.floor; p.v.set(0, 0, 0); } }
    for (const p of parts) { if (n >= N) break; const f = p.t / p.life; D.position.copy(p.p); D.scale.setScalar(p.s0 + (p.s1 - p.s0) * Math.sqrt(f)); D.updateMatrix(); mesh.setMatrixAt(n, D.matrix); kind.setXYZ(n, p.kind, p.tone, p.alpha * (p.kind === 0 ? (1 - f) * Math.min(1, f * 8) : f > 0.75 ? (1 - f) * 4 : 1)); n++; }
    mesh.count = n; mesh.instanceMatrix.needsUpdate = true; kind.needsUpdate = true;
  });
}
const add = (kind, p, v, o) => { if (parts.length < N) parts.push({ kind, p: p.clone(), v: v.clone(), t: 0, life: 1, s0: 0.05, s1: 0.1, tone: 0.9, alpha: 1, fall: 0, drag: 0, ...o }); };
const dir = s => v3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize().multiplyScalar(s);
export const fx = {
  smoke(p, v, size = 0.1, life = 1.4, tone = 0.85, alpha = 0.5) { add(0, p, v, { s0: size * 0.5, s1: size * 2.4, life, tone, alpha, drag: 1.1 }); },
  puff(p, n = 10, size = 0.25, tone = 0.85) { for (let i = 0; i < n; i++) add(0, p, dir(rand(0.4, 1.4) * size * 5), { s0: size * 0.6, s1: size * 2, life: rand(0.5, 1.1), tone, alpha: 0.75, drag: 3 }); },
  sparks(p, n = 10, size = 0.03, tone = 1, speed = 3) { for (let i = 0; i < n; i++) add(2, p, dir(rand(0.3, 1) * speed), { s0: size, s1: size * 0.4, life: rand(0.25, 0.6), tone, fall: 7 }); },
  blood(p, n = 14, size = 0.045, floor) { for (let i = 0; i < n; i++) add(1, p, dir(rand(0.6, 2.6)).add(v3(0, 1.3, 0)), { s0: size * rand(0.4, 1.3), s1: size * rand(0.4, 1.3), life: rand(0.6, 1.6), tone: -1, fall: 9, floor }); },
  boom(p, r = 2) { add(3, p, v3(), { s0: r * 0.6, s1: r * 2.1, life: 0.16, tone: 1 }); add(3, p, v3(), { s0: r * 0.3, s1: r * 1.5, life: 0.28, tone: 0.05 }); for (let i = 0; i < 16; i++) add(0, p, dir(rand(0.5, 1.6) * r), { s0: r * 0.4, s1: r * 1.3, life: rand(0.7, 1.5), tone: i % 3 ? 0.2 : 0.8, alpha: 0.85, drag: 2.2 }); fx.sparks(p, 14, r * 0.05, 1, r * 3.2); },
  /** Flamme: heller Kern, der dunkel verraucht */
  flamme(p, v, size = 0.12, life = 0.4) { add(4, p, v.clone().add(dir(0.22)), { s0: size * rand(1.7, 2.6), s1: size * 0.5, life: life * rand(0.65, 1.1), tone: 1, drag: 1.5, fall: -1.4 }); if (Math.random() < 0.3) add(0, p, v.clone().multiplyScalar(0.7).add(v3(0, 0.6, 0)), { s0: size, s1: size * 3, life: life * 2.4, tone: 0.12, alpha: 0.4, drag: 1.4, fall: -0.8 }); },
  /** Blutstropfen, der fällt und liegen bleibt */
  tropfen(p, boden) { add(1, p, v3(), { s0: 0.05, s1: 0.07, life: 2.4, tone: -1, fall: 9, floor: boden }); },
  /** Schornsteinrauch: große, träge Ballen */
  qualm(p, s = 1) { add(0, p, v3(rand(0.4, 1.0), rand(1.5, 2.2), rand(-0.3, 0.3)), { s0: s * 0.9, s1: s * 5.5, life: rand(5, 7), tone: rand(0.1, 0.22), alpha: 0.6, drag: 0.12 }); },
  /** Funkenflug aus der Lava */
  glut(p, v, s) { add(1, p, v, { s0: s, s1: s * 0.2, life: rand(1.8, 3.4), tone: 1, drag: 0.25, fall: -0.2 }); },
  flash(p, s = 0.25) { add(3, p, v3(), { s0: s, s1: s * 1.6, life: 0.06, tone: 1 }); },
  /** Wort, das hochsteigt und verschwindet */
  word(text, p, size = 0.12, o = {}) { const l = new Label(text, { size, bill: true, top: true, ...o }); l.position.copy(p); W.scene.add(l); let t = 0; const life = o.life ?? 1.2, off = tick(dt => { t += dt; l.position.y += dt * size * 2.4 * (1 - t / life); const k = Math.min(1, t * 9); l.scale.multiplyScalar(1); l.material.opacity = Math.min(1, (life - t) * 4) * k; if (t > life) { off(); l.free(); } }); return l; },
  /** Modell von a nach b fliegen lassen */
  fly(id, a, b, n = 1, s = 0.1, time = 0.7, arc = 0.6) { for (let i = 0; i < n; i++) { const m = make(id); m.scale.setScalar(s); W.scene.add(m); const j = dir(0.12 * n ** 0.4), t0 = W.t + i * 0.05; m.visible = false; const off = tick(() => { const k = (W.t - t0) / time; if (k < 0) return; m.visible = true; if (k >= 1) { off(); m.removeFromParent(); return; } m.position.lerpVectors(a, b, k * k * (3 - 2 * k)).addScaledVector(j, Math.sin(k * 3.14)); m.position.y += Math.sin(k * 3.14) * arc; m.rotation.set(k * 5 + i, k * 9 + i, 0); }); } },
};
