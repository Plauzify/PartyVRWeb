// Bausteine für Szenen: Böden, Wände, Räume, Himmel und einfache Körper im Tusche-Format.
import * as THREE from 'three';
import { ink, T, U, TRIPU, RAUSCH, BAUSTEINE } from './tusche.js';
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
/** Himmel im Rausch: zehn Arten (uHimmel), dazu ein Auge, das deinem Blick folgt, und ein Mond, der zwinkert. Nüchtern kostet er nur die Abfrage. */
const himmelStoff = t => new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uMap: { value: t }, ...TRIPU, uHimmel: U.uHimmel, uAuge: U.uAuge, uMond: U.uMond, uBlick: U.uBlick },
  vertexShader: 'varying vec2 vUv; varying vec3 vD; void main(){ vUv = uv; vD = mat3(modelMatrix) * position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `precision highp float; varying vec2 vUv; varying vec3 vD; uniform sampler2D uMap; uniform int uHimmel; uniform vec4 uAuge, uMond; uniform vec3 uBlick; ${RAUSCH}
  ${BAUSTEINE}
  /** Ein Auge in der Ebene f (Lidspalte von -1 bis 1), offen 0…1, b: wohin es schaut. a: wie deckend */
  vec4 auge(vec2 f, float offen, vec2 b, float h) {
    float lid = abs(f.y) - 0.62 * offen * (1.0 - f.x * f.x); vec2 r = f - b * 0.34; float R = length(r);
    vec3 k = mix(vec3(0.94, 0.92, 0.88), regenbogen(h + R * 1.2) * (0.6 + 0.4 * sin(atan(r.y, r.x) * 26.0 + sin(R * 18.0) * 1.5)), smoothstep(0.42, 0.39, R)); k = mix(k, vec3(0.02), smoothstep(0.2, 0.17, R)); k += 0.9 * smoothstep(0.07, 0.04, length(r - vec2(-0.11, 0.12)));
    k *= 0.2 + 0.8 * smoothstep(0.0, -0.2, lid); float rand = smoothstep(0.075, 0.03, abs(lid)) * step(abs(f.x), 1.06); return vec4(mix(k, vec3(0.02), rand), max(smoothstep(0.015, -0.015, lid) * step(abs(f.x), 1.0), rand) * smoothstep(0.0, 0.08, offen));
  }
  void main(){ vec3 c = texture2D(uMap, vUv).rgb; if (uTrip > 0.0) {
    vec3 d = normalize(vD), k; float t = uTripT, hoch = acos(clamp(d.y, -1.0, 1.0)), az = atan(d.z, d.x), l = dot(c, vec3(0.3333)); vec2 p = hoch * vec2(cos(az), sin(az));
    if (uHimmel == 0) { // Kaleidoskop
      float a = az + hoch * 0.5 * sin(t * 0.07) + t * 0.02, sg = 6.28318 / 12.0; a = abs(mod(a, sg) - sg * 0.5); vec2 q = hoch * vec2(cos(a), sin(a)) * 3.2; for (int i = 0; i < 3; i++) { q = abs(q) - vec2(0.62 + 0.12 * sin(t * 0.11), 0.34); q = mat2(0.82, 0.57, -0.57, 0.82) * q * 1.32; }
      float f = length(q), m = smoothstep(0.42, 0.58, 0.5 + 0.5 * sin(f * 5.5 - t * 0.55)); k = mix(regenbogen(hoch * 0.55 - t * 0.03), regenbogen(hoch * 0.55 + f * 0.22 - t * 0.03 + 0.4), m) * (0.16 + 0.5 * m * smoothstep(2.0, 0.35, hoch));
    } else if (uHimmel == 1) { // Nordlicht
      k = regenbogen(0.6) * 0.07; for (int j = 0; j < 3; j++) { float J = float(j), u = 0.16 + 0.17 * J + 0.07 * sin(az * 3.0 + t * 0.09 + J * 2.0) + 0.05 * sin(az * 5.0 - t * 0.13 + J), y = d.y - u; k += regenbogen(0.12 + J * 0.22 + y * 0.9) * smoothstep(0.0, 0.03, y) * exp(-max(y, 0.0) * 5.0) * (0.42 + 0.2 * sin(az * 46.0 + 6.0 * sin(az * 4.0 + t * 0.1) + J)); }
    } else if (uHimmel == 2) { // Sternwirbel, dicke Pinselstriche
      vec2 q = p; float g = 0.0; for (int j = 0; j < 5; j++) { float J = float(j), w = J * 1.257 + 0.4; vec2 z = q - vec2(cos(w), sin(w)) * (0.75 + 0.3 * mod(J, 2.0)); float r = length(z), s = exp(-r * r * 9.0); float x = s * (2.4 + 0.3 * sin(t * 0.12 + J)); q = q - z + mat2(cos(x), sin(x), -sin(x), cos(x)) * z; g += exp(-r * r * 60.0); }
      float s = 0.5 + 0.5 * sin(q.x * 26.0 + 5.0 * wolke(q * 3.0) + t * 0.2); k = mix(regenbogen(0.55 + 0.12 * s) * 0.32, regenbogen(0.62 + q.y * 0.15) * 0.62, smoothstep(0.3, 0.9, s)); k = mix(k, regenbogen(0.05) * 1.05 + 0.08, clamp(g, 0.0, 1.0) * (0.55 + 0.45 * s));
    } else if (uHimmel == 3) { // breite Bogen rund um einen Punkt am Horizont
      float R = acos(clamp(dot(d, normalize(vec3(uAuge.x, 0.05, uAuge.z) + vec3(0.001))), -1.0, 1.0)), s = R * 4.2 - t * 0.1, i = floor(s), b = s - i; k = mix(regenbogen(i * 0.19), regenbogen(i * 0.19 + 0.19), smoothstep(0.86, 1.0, b)) * (0.5 - 0.1 * b);
    } else if (uHimmel == 4) { // unter Wasser: das Licht der Oberfläche
      vec2 q = d.xz / max(d.y + 0.16, 0.08); float n = lichtnetz(q * 1.6, t * 0.7) + 0.5 * lichtnetz(q * 0.7 + 4.0, t * 0.5), a = smoothstep(-0.05, 0.5, d.y); k = mix(vec3(0.0, 0.1, 0.2), vec3(0.04, 0.42, 0.5), a) + n * a * mix(vec3(0.4, 0.8, 0.7), regenbogen(0.1), 0.3) * 0.6;
    } else if (uHimmel == 5) { // Zuckerwolken
      vec2 q = d.xz / (0.35 + max(d.y, 0.0)) * 2.4 + vec2(t * 0.02, 0.0); float a = wolke(q + wolke(q * 2.0)) * 0.6 + 0.4 * wolke(q * 2.7 - t * 0.01), s = smoothstep(0.42, 0.62, a); k = mix(mix(vec3(0.5, 0.76, 0.95), vec3(0.98, 0.7, 0.6), smoothstep(0.45, 0.0, d.y)), mix(vec3(1.0, 0.66, 0.85), vec3(1.0, 0.94, 0.96), smoothstep(0.5, 0.8, a)), s) * 0.72; k = mix(k, k * regenbogen(a) * 1.5, 0.3);
    } else if (uHimmel == 6) { // Kuppel aus Glas
      float r = hoch * 3.3, i = floor(r), n = 6.0 + 5.0 * i, a = (az / 6.28318 + 0.5 + 0.013 * i) * n, j = mod(floor(a), n), f = min(min(r - i, i + 1.0 - r), min(fract(a), 1.0 - fract(a)) * max(hoch, 0.1) * 6.0 / n * 3.3); k = regenbogen(zufall(vec2(i, j)) + 0.05 * sin(t * 0.3 + i + j)) * (0.4 + 0.25 * sin(t * 0.2 + i * 2.0 + j)) * smoothstep(0.02, 0.05, f);
    } else if (uHimmel == 7) { // Strahlen von einer Sonne, die sich kaum merklich dreht
      vec3 s = normalize(vec3(uAuge.x, 0.45, uAuge.z) + vec3(0.001)), x = normalize(cross(s, vec3(0.0, 1.0, 0.0))), y = cross(x, s); float R = acos(clamp(dot(d, s), -1.0, 1.0)), w = atan(dot(d, y), dot(d, x)) + t * 0.012, b = sin(w * 14.0) * min(R, 0.8) * 9.0; k = mix(regenbogen(0.1 + R * 0.12), regenbogen(0.5 + R * 0.1), smoothstep(-0.12, 0.12, b)) * 0.52; k = mix(k, regenbogen(0.05) * 0.7 + 0.3, smoothstep(0.2, 0.19, R)); k = mix(k, vec3(0.03), smoothstep(0.012, 0.004, abs(R - 0.2)));
    } else if (uHimmel == 8) { // viele Augen
      vec2 q = vec2(az * 3.1831, (1.5708 - hoch) * 3.4); q.x += 0.5 * mod(floor(q.y), 2.0) ; vec2 i = floor(q), f = (q - i - 0.5) * vec2(2.3, 2.6); i.x = mod(i.x + 10.0, 20.0); float g = zufall(i); k = mix(regenbogen(0.55 + 0.1 * d.y) * 0.2, regenbogen(0.8) * 0.3, wolke(q * 0.8 + t * 0.03)); vec2 b = vec2(dot(uBlick - d, normalize(vec3(-d.z, 0.0, d.x) + 0.001)), uBlick.y - d.y);
      vec4 a = auge(f, smoothstep(0.35, 0.7, 0.5 + 0.5 * sin(t * (0.2 + 0.2 * g) + g * 50.0)) * step(0.35, g) * 0.9, clamp(b, -0.8, 0.8), g); k = mix(k, a.rgb * 0.75, a.a);
    } else { // Tinte im Wasser
      vec2 q = p * 1.5; float a = wolke(q + t * 0.02), b = wolke(q * 1.7 + a * 3.0 - t * 0.03), e = wolke(q * 3.0 + b * 3.5); k = mix(regenbogen(b * 0.9 + 0.1), regenbogen(e * 0.7 + 0.55), smoothstep(0.3, 0.7, a)) * (0.14 + 0.62 * e * b + 0.2 * smoothstep(0.55, 0.75, e));
    }
    k = mix(k, k * 0.5, smoothstep(0.03, -0.12, d.y)) + c * 0.28;
    if (uMond.w > 0.0) { // Mond mit Gesicht, ab und zu fällt ein Lid zu
      vec3 x = normalize(cross(uMond.xyz, vec3(0.0, 1.0, 0.0))), y = cross(x, uMond.xyz); vec2 f = vec2(dot(d, x), dot(d, y)) / 0.2; float R = length(f) / uMond.w, vorn = step(0.0, dot(d, uMond.xyz));
      if (R < 1.25 && vorn > 0.5) { f /= uMond.w; float g = zufall(floor(f * 3.0 + 20.0)), zw = 1.0 - smoothstep(0.86, 0.95, sin(t * 0.7)); vec3 m = mix(vec3(0.98, 0.95, 0.82), regenbogen(0.1 + 0.2 * f.y), 0.25) * (0.8 + 0.2 * f.x - 0.08 * smoothstep(0.24, 0.2, length(f - vec2(0.55, 0.45))) - 0.1 * smoothstep(0.17, 0.13, length(f - vec2(-0.62, -0.3))));
        vec2 b = vec2(dot(uBlick, x), dot(uBlick, y)); vec4 aL = auge((f - vec2(-0.34, 0.2)) / 0.24, 0.95, b, 0.55), aR = auge((f - vec2(0.34, 0.2)) / 0.24, 0.06 + 0.89 * zw, b, 0.55); m = mix(m, aL.rgb, aL.a); m = mix(m, aR.rgb, aR.a);
        float mu = f.y + 0.42 - 0.35 * f.x * f.x, ma = smoothstep(0.02, 0.0, abs(mu) - 0.13 * sqrt(max(0.0, 1.0 - f.x * f.x * 4.0)) ) * step(abs(f.x), 0.5); m = mix(m, mix(vec3(0.03), vec3(0.97), step(0.18, fract(f.x * 7.0)) * step(0.25, abs(mu) * 12.0)), ma); m = mix(m, vec3(0.03), smoothstep(0.03, 0.01, length(vec2(f.x, max(abs(f.y + 0.03) - 0.09, 0.0)) - vec2(0.03 * f.y, 0.0))));
        m = mix(m, vec3(0.03), smoothstep(0.93, 0.955, R)); k = mix(k, m, smoothstep(1.0, 0.985, R)); k += regenbogen(0.1) * 0.25 * smoothstep(1.25, 1.0, R) * step(1.0, R); } }
    if (uAuge.w > 0.0) { vec3 x = normalize(cross(uAuge.xyz, vec3(0.0, 1.0, 0.0))), y = cross(x, uAuge.xyz); vec4 a = auge(vec2(dot(d, x), dot(d, y)) / 0.42, uAuge.w, clamp(vec2(dot(uBlick, x), dot(uBlick, y)) * 1.4, -0.8, 0.8), 0.1 - t * 0.03); k = mix(k, a.rgb * 0.95, a.a * step(0.0, dot(d, uAuge.xyz))); }
    c = mix(c, clamp(k, 0.0, 1.0), uTrip); } gl_FragColor = vec4(c, 1.0); }` });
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
/** Viele kleine feste Körper (box, cyl, ring, plane …) einer Gruppe zu wenigen Netzen verschmelzen. Spart Zeichenaufrufe.
 *  Nur für Teile, die sich nie einzeln bewegen. Modelle aus Paketen, Instanzen und bewegte Gruppen bleiben, wie sie sind. */
export function fest(g) {
  g.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), M = new THREE.Matrix4(), N = new THREE.Matrix3(), V = new THREE.Vector3(), T_ = new Map();
  g.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && o.userData.own && o.geometry.index && o.geometry.attributes.aH && o.visible && o.children.every(c => c === o.userData.line)) { const k = o.material.uuid + (o.userData.noShadow ? 's' : '') + (o.userData.line ? 'l' : '') + (o.geometry.attributes.uv ? 'u' : ''); if (!T_.has(k)) T_.set(k, []); T_.get(k).push(o); } });
  for (const L of T_.values()) {
    if (L.length < 2) continue; const namen = Object.keys(L[0].geometry.attributes).filter(n => L.every(o => o.geometry.attributes[n])), r = new THREE.BufferGeometry(), I = []; let v0 = 0;
    for (const o of L) { const n = o.geometry.attributes.position.count; M.multiplyMatrices(inv, o.matrixWorld); const kehr = M.determinant() < 0, x = o.geometry.index.array; for (let i = 0; i < x.length; i += 3) I.push(x[i] + v0, x[i + (kehr ? 2 : 1)] + v0, x[i + (kehr ? 1 : 2)] + v0); v0 += n; }
    for (const n of namen) {
      const a0 = L[0].geometry.attributes[n], s = a0.itemSize, A = new a0.array.constructor(v0 * s); let p = 0;
      for (const o of L) { const a = o.geometry.attributes[n], c = a.count; if (n === 'position' || n === 'aN' || n === 'aH') { M.multiplyMatrices(inv, o.matrixWorld); N.getNormalMatrix(M); const ganz = !(a.array instanceof Float32Array), l0 = ganz ? 127 : 1; for (let i = 0; i < c; i++) { const q = i * a.itemSize; V.set(a.array[q], a.array[q + 1], a.array[q + 2]); if (n === 'position') V.applyMatrix4(M); else if (V.lengthSq() > 0) V.applyMatrix3(N).normalize().multiplyScalar(l0); A[p + q] = V.x; A[p + q + 1] = V.y; A[p + q + 2] = V.z; for (let e = 3; e < s; e++) A[p + q + e] = a.array[q + e]; } } else A.set(a.array.subarray(0, c * s), p); p += c * s; }
      r.setAttribute(n, new THREE.BufferAttribute(A, s, a0.normalized));
    }
    r.setIndex(I); r.computeBoundingSphere(); const m = new THREE.Mesh(r, L[0].material), l = L[0].userData.line; if (l) { const u = new THREE.Mesh(r, l.material); u.matrixAutoUpdate = false; m.add(u); m.userData.line = u; } Object.assign(m.userData, { own: true, noShadow: L[0].userData.noShadow }); m.renderOrder = L[0].renderOrder; for (const o of L) { o.geometry.dispose(); o.removeFromParent(); } g.add(m);
  }
  return g;
}
