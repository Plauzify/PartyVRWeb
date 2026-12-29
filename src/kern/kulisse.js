// Bausteine für Szenen: Böden, Wände, Räume, Himmel und einfache Körper im Tusche-Format.
import * as THREE from 'three';
import { ink, T, U, RAUSCH } from './tusche.js';
import { raw, dress } from './modelle.js';
import { texture } from './texturen.js';
import { W, tick, Rng } from './welt.js';

/** three-Geometrie in das Tusche-Format übersetzen. Umrissnormalen werden über gemeinsame Ecken gemittelt. */
export function solid(g, tone = T.mid, o = {}) {
  if (!g.index) { const n = g.attributes.position.count; g.setIndex([...Array(n).keys()]); } if (o.at) g.translate(...o.at);
  const p = g.attributes.position.array, n = g.attributes.normal.array, r = raw(p, n, Array.from(g.index.array), tone, o.uv ? g.attributes.uv.array : null, o.line ?? 1), map = new Map(), key = i => `${Math.round(p[i * 3] * 2000)},${Math.round(p[i * 3 + 1] * 2000)},${Math.round(p[i * 3 + 2] * 2000)}`, c = p.length / 3;
  for (let i = 0; i < c; i++) { const k = key(i), v = map.get(k) ?? [0, 0, 0]; v[0] += n[i * 3]; v[1] += n[i * 3 + 1]; v[2] += n[i * 3 + 2]; map.set(k, v); }
  const h = r.attributes.aH.array; for (let i = 0; i < c; i++) { const v = map.get(key(i)), l = Math.hypot(...v) || 1; for (let k = 0; k < 3; k++) h[i * 4 + k] = v[k] / l * 127; }
  const a = r.attributes.aC.array; if (o.gloss) for (let i = 0; i < c; i++) a[i * 4 + 2] = o.gloss * 255; if (o.glow) for (let i = 0; i < c; i++) a[i * 4 + 3] = 2; if (o.blood) for (let i = 0; i < c; i++) a[i * 4 + 3] = 3; return r;
}
const own = m => { m.userData.own = true; return m; };
export const body = (g, tone, o = {}) => own(dress(solid(g, tone, o), o.mat ?? {}));
export const box = (w, h, d, tone, o) => body(new THREE.BoxGeometry(w, h, d), tone, o);
export const cyl = (r, h, tone, o = {}) => body(new THREE.CylinderGeometry(o.top ?? r, r, h, o.seg ?? 24), tone, o);
export const ball = (r, tone, o = {}) => body(new THREE.SphereGeometry(r, o.seg ?? 20, (o.seg ?? 20) * 0.6 | 0), tone, o);
export const ring = (R, r, tone, o = {}) => body(new THREE.TorusGeometry(R, r, o.sub ?? 8, o.seg ?? 36, o.arc ?? Math.PI * 2), tone, o);
export const tube = (pts, r, tone, o = {}) => body(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, !!o.closed), o.seg ?? pts.length * 6, r, o.sides ?? 6, !!o.closed), tone, o);

/** Fläche mit gezeichneter Oberfläche. tile: Meter je Kachel */
export function plane(w, d, tex, o = {}) {
  const g = o.round ? new THREE.CircleGeometry(w / 2, 56) : new THREE.PlaneGeometry(w, d, o.seg ?? 1, o.seg ?? 1), uv = g.attributes.uv.array, p = g.attributes.position.array, t = o.tile ?? 4; for (let i = 0; i < uv.length / 2; i++) { uv[i * 2] = p[i * 3] / t + 0.5; uv[i * 2 + 1] = p[i * 3 + 1] / t + 0.5; }
  if (!o.wall) g.rotateX(-Math.PI / 2); const r = solid(g, o.tone ?? 1, { uv: true, line: 0 }), m = new THREE.Mesh(r, ink({ map: typeof tex === 'string' ? texture(tex, o.tex) : tex, double: o.double })); m.userData.own = true; if (!o.wall && o.shadow !== true) m.userData.noShadow = true; m.position.y = o.y ?? 0; return m;
}
/** Wand: Mitte unten bei (x, z), ry dreht sie. Schaut nach +z. */
export function wall(w, h, tex, x, z, ry, o = {}) { const m = plane(w, h, tex, { ...o, wall: true }); m.position.set(x, (o.y ?? 0) + h / 2, z); m.rotation.y = ry; return m; }
/** Quader mit gezeichneter Oberfläche, Kacheln passen auf jeder Seite */
export function block(w, h, d, tex, o = {}) { const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv.array, t = o.tile ?? 2, S = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let i = 0; i < 24; i++) { const [a, b] = S[i >> 2]; uv[i * 2] *= a / t; uv[i * 2 + 1] *= b / t; } return body(g, o.tone ?? 1, { uv: true, mat: { map: texture(tex, o.tex) } }); }
/** Rechteckiger Raum, Boden auf y = 0. Decke und Wände einzeln abwählbar. */
export function room(w, h, d, o = {}) {
  const g = new THREE.Group(), t = o.tile ?? 3; g.add(plane(w, d, o.floor ?? 'dielen', { tile: o.floorTile ?? t, tex: o.floorTex, tone: o.floorTone })); if (o.ceil !== false) { const c = plane(w, d, o.ceil ?? 'dielen', { tile: t, tex: o.ceilTex, tone: o.ceilTone ?? 0.6 }); c.rotation.x = Math.PI; c.position.y = h; g.add(c); }
  for (const [ww, x, z, r, k] of [[w, 0, -d / 2, 0, 'n'], [w, 0, d / 2, Math.PI, 's'], [d, -w / 2, 0, Math.PI / 2, 'w'], [d, w / 2, 0, -Math.PI / 2, 'o']]) { if (o.skip?.includes(k)) continue; g.add(wall(ww, h, o.wall ?? 'tapete', x, z, r, { tile: o.wallTile ?? t, tex: o.wallTex, tone: o.wallTone })); if (o.base !== false) { const b = box(ww, 0.22, 0.06, T.coal); b.position.set(x + Math.sin(r) * 0.03, 0.11, z + Math.cos(r) * 0.03); b.rotation.y = r; g.add(b); const c = box(ww, 0.12, 0.09, T.coal); c.position.set(x + Math.sin(r) * 0.045, h - 0.06, z + Math.cos(r) * 0.045); c.rotation.y = r; g.add(c); } }
  return g;
}
/** Himmel im Rausch: ein Kaleidoskop, und ganz oben schaut ein Auge zurück */
const himmelStoff = t => new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uMap: { value: t }, uTrip: U.uTrip, uTripT: U.uTripT },
  vertexShader: 'varying vec2 vUv; varying vec3 vD; void main(){ vUv = uv; vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `precision highp float; varying vec2 vUv; varying vec3 vD; uniform sampler2D uMap; ${RAUSCH}
  void main(){ vec3 c = texture2D(uMap, vUv).rgb; if (uTrip > 0.0) {
    vec3 d = normalize(vD); float t = uTripT, hoch = acos(clamp(d.y, -1.0, 1.0)), a = atan(d.z, d.x) + hoch * 0.5 * sin(t * 0.07) + t * 0.02, seg = 6.28318 / 12.0; a = abs(mod(a, seg) - seg * 0.5);
    vec2 p = hoch * vec2(cos(a), sin(a)); vec2 q = p * 3.2; for (int i = 0; i < 3; i++) { q = abs(q) - vec2(0.62 + 0.12 * sin(t * 0.11), 0.34); q = mat2(0.82, 0.57, -0.57, 0.82) * q * 1.32; }
    float f = length(q), m = smoothstep(0.42, 0.58, 0.5 + 0.5 * sin(f * 5.5 - t * 0.55)), l = 0.16 + 0.5 * m * smoothstep(2.0, 0.35, hoch);
    vec3 k = mix(regenbogen(hoch * 0.55 - t * 0.03), regenbogen(hoch * 0.55 + f * 0.22 - t * 0.03 + 0.4), m) * l;
    float R = hoch / 0.42; vec2 e = vec2(d.x, d.z) / max(sin(hoch), 0.001) * R; float lid = abs(e.y) - 0.62 * (1.0 - e.x * e.x) , au = smoothstep(0.03, -0.03, lid) * step(abs(e.x), 1.0);
    float ir = length(e), pu = 0.17 + 0.04 * sin(t * 0.4); vec3 iris = regenbogen(ir * 1.1 - t * 0.06) * (0.55 + 0.45 * sin(atan(e.y, e.x) * 26.0 + sin(ir * 18.0 - t * 0.5) * 1.5)); vec3 ae = mix(iris, vec3(0.9), smoothstep(0.47, 0.5, ir)); ae = mix(vec3(0.02), ae, smoothstep(pu, pu + 0.03, ir)); ae *= smoothstep(0.0, -0.09, lid) * 0.85 + 0.15;
    k = mix(k, ae, au); k = mix(k, vec3(0.02), smoothstep(0.035, 0.0, abs(lid)) * step(abs(e.x), 1.02));
    c = mix(c, k + c * 0.45, uTrip); } gl_FragColor = vec4(c, 1.0); }` });
/** Himmel: Verlauf mit Mond, Sternen und gezeichneten Wolkenbänken. Folgt dem Blick, bewegt sich sonst nicht. */
export function sky(o = {}) {
  const c = document.createElement('canvas'); c.width = 3072; c.height = 1536; const g = c.getContext('2d'); g.scale(1.5, 1.5); const r = new Rng(o.seed ?? 3), G = t => `rgb(${t * 255 | 0},${t * 255 | 0},${t * 255 | 0})`, top = o.top ?? 0.07, low = o.low ?? 0.3;
  const l = g.createLinearGradient(0, 0, 0, 1024); l.addColorStop(0, G(top)); l.addColorStop(0.52, G(low)); l.addColorStop(1, G(o.ground ?? low)); g.fillStyle = l; g.fillRect(0, 0, 2048, 1024);
  if (o.stars !== false) for (let i = 0; i < 170; i++) { const x = r.f() * 2048, y = r.f() ** 1.4 * 430, s = 0.5 + r.f() ** 3 * 1.6; g.fillStyle = G(0.55 + r.f() * 0.4); g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); if (r.f() < 0.12) { g.fillRect(x - s * 4, y - 0.6, s * 8, 1.2); g.fillRect(x - 0.6, y - s * 4, 1.2, s * 8); } }
  if (o.moon !== false) { const [mx, my, mr] = o.moon ?? [1300, 250, 78]; for (let i = 3; i > 0; i--) { g.fillStyle = `rgba(255,255,255,${0.05})`; g.beginPath(); g.arc(mx, my, mr * (1 + i * 0.32), 0, 7); g.fill(); } g.fillStyle = G(0.93); g.beginPath(); g.arc(mx, my, mr, 0, 7); g.fill(); g.lineWidth = 5; g.strokeStyle = G(0.05); g.stroke(); g.fillStyle = G(0.74); for (const [a, b, q] of [[-0.35, -0.2, 0.2], [0.3, -0.1, 0.16], [0.05, 0.42, 0.24], [-0.5, 0.35, 0.1], [0.45, 0.4, 0.09]]) { g.beginPath(); g.ellipse(mx + a * mr, my + b * mr, q * mr, q * mr * 0.85, 0, 0, 7); g.fill(); } }
  for (let k = 0; k < (o.clouds ?? 7); k++) { const x = r.f() * 2048, y = 240 + r.f() * 210, w = 120 + r.f() * 190, t = low * (0.55 + r.f() * 0.35); for (const dx of [-2048, 0, 2048]) { g.fillStyle = G(t); g.beginPath(); for (let i = 0; i < 7; i++) { const f = i / 6 - 0.5; g.ellipse(x + dx + f * w * 1.7, y - Math.cos(f * 3) * w * 0.14 * (1 + (i * 37 % 5) / 6), w * 0.24, w * 0.12, 0, 0, 7); } g.fill(); g.fillRect(x + dx - w, y, w * 2, 5); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.wrapS = THREE.RepeatWrapping; const m = new THREE.Mesh(new THREE.SphereGeometry(300, 40, 24), himmelStoff(t)); m.renderOrder = -10; m.frustumCulled = false; m.userData.noShadow = true; m.userData.own = true; m.rotation.y = o.turn ?? 0;
  const off = tick(() => { if (!m.parent) { off(); t.dispose(); return; } m.position.setFromMatrixPosition(W.camera.matrixWorld); if (m.parent) m.parent.worldToLocal(m.position); }); return m;
}
/** Leuchtender Streifen oder Kreis am Boden */
export function mark(R, tone = 0.95, o = {}) { const g = o.fill ? new THREE.CircleGeometry(R, 40) : new THREE.RingGeometry(R - (o.w ?? 0.05), R, 48); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(tone, tone, tone), transparent: o.alpha !== undefined, opacity: o.alpha ?? 1, depthWrite: false })); m.userData.noShadow = true; m.userData.own = true; m.position.y = o.y ?? 0.02; m.renderOrder = 1; return m; }
