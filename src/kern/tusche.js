// Tusche: der eine Shader für die ganze Welt. Grautöne aus Eckpunktfarben, eine klare Schattenkante,
// eingebrannte Schattierung und Umrisslinien. Nichts hängt von Zeit oder Blickrichtung ab, das Bild steht ruhig.
import * as THREE from 'three';

/** Töne als empfundene Helligkeit 0…1 */
export const T = { ink: 0.05, coal: 0.15, dark: 0.27, mid: 0.42, grey: 0.56, light: 0.72, paper: 0.88, white: 0.97 };
export const LAMPS = 4;

const v = value => ({ value });
/** Gemeinsame Werte aller Materialien */
export const U = {
  uSun: v(new THREE.Vector3(0.45, 0.8, 0.4).normalize()),
  uShade: v(0.5), uLight: v(1), uDark: v(0),
  uFog: v(new THREE.Vector4(0.2, 0.2, 0.2, 0)), uFogRange: v(new THREE.Vector2(20, 120)),
  uLine: v(0.0021), uBlood: v(new THREE.Color(0.25, 0.007, 0.011)),
  uLampP: v(Array.from({ length: LAMPS }, () => new THREE.Vector4(0, -99, 0, 0))),
  uLampD: v(Array.from({ length: LAMPS }, () => new THREE.Vector4(0, -1, 0, -2))),
  uLampF: v([0, 0, 0, 0]),
  uShadowMap: v(null), uShadowM: v(new THREE.Matrix4()), uShadowOn: v(0),
  uShadowTone: v(0.1), uTime: v(0),
  uTrip: v(0), uTripW: v(0), uTripT: v(0),
  // Der Rausch: Art der Bemalung, Farbtafel (Mitte, Ausschlag, Tempo, Versatz), Zutaten. Alles nur Zahlen, nie ein neuer Shader. Gewürfelt in trip.js.
  uArt: v(0), uTripF: v([[0.5, 0.5, 0.5], [0.5, 0.5, 0.5], [1, 1, 1], [0, 0.36, 0.64]].map(a => new THREE.Vector3(...a))),
  uTripM: v(new THREE.Vector4(1, 1, 0, 0)), // Musterdichte, Sättigung, Zweitmuster, dessen Stärke
  uTripZ: v(new THREE.Vector4(0, 0, 0, 0)), // Alter in s, Kopf x, Kopf z, Spielart
  uTripO: v(Array.from({ length: 4 }, () => new THREE.Vector4(0, -99, 0, 0))), // was sich bewegt: Hände und Köpfe, w Stärke
  uTripB: v(new THREE.Vector4(1, 0, 0, 0)), // Bewegung: Wiegen, Neigen, Schlängeln, Atmen
  uTripL: v(new THREE.Vector4(0, 0, 0, 1)), // Umrisse: fester Ton, Anteil Farbtafel
  uHimmel: v(0), uAuge: v(new THREE.Vector4(0, 1, 0, 0)), uMond: v(new THREE.Vector4(0, 1, 0, 0)), uBlick: v(new THREE.Vector3(0, 0, -1)), // Himmel: Art, Auge und Mond (Richtung, wie weit offen), Blickrichtung
};

/** Was ein eigener Stoff braucht, damit er im Rausch dieselbe Farbtafel zeigt */
export const TRIPU = { uTrip: U.uTrip, uTripT: U.uTripT, uTripF: U.uTripF };
/** Farbtafel des Rauschs: regenbogen(h) läuft in h von 0 bis 1 einmal herum. Ohne uTripF gilt der einfache Regenbogen. */
export const RAUSCH = /* glsl */`
uniform float uTrip, uTripT; uniform vec3 uTripF[4];
vec3 regenbogen(float h) { return uTripF[0].x + uTripF[0].z < 0.001 ? 0.5 + 0.5 * cos(6.28318 * (h + vec3(0.0, 0.36, 0.64))) : clamp(uTripF[0] + uTripF[1] * cos(6.28318 * (uTripF[2] * h + uTripF[3])), 0.0, 1.0); }`;
/** Zufall, Wolken, Zellen, Lichtnetz: für alle Bemalungen und Himmel gemeinsam */
export const BAUSTEINE = /* glsl */`
float zufall(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 zufall2(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float wolke(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return mix(mix(zufall(i), zufall(i + vec2(1.0, 0.0)), f.x), mix(zufall(i + vec2(0.0, 1.0)), zufall(i + vec2(1.0)), f.x), f.y); }
// In der Ferne (fern = 1) sind die Muster ausgeblendet und werden gar nicht erst gerechnet.
// Zellen: x Abstand zur Mitte, y Abstand zum Rand, zw Nummer. zu: von der Mitte zum Punkt
vec4 zellen(vec2 p, float t, out vec2 zu) {
  vec2 i = floor(p), f = p - i, nr = i; float a = 9.0, b = 9.0; zu = f;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(float(x), float(y)), h = zufall2(i + g), s = abs(fract(h + t * 0.159) * 2.0 - 1.0), r = f - g - 0.5 - 0.36 * (s * s * (6.0 - 4.0 * s) - 1.0); float d = dot(r, r);
    if (d < a) { b = a; a = d; zu = r; nr = i + g; } else b = min(b, d);
  }
  a = sqrt(a); return vec4(a, sqrt(b) - a, nr);
}
// Lichtnetz wie auf dem Grund eines Beckens, 0…1
float lichtnetz(vec2 q, float t) { q += 0.9 * sin(q.yx * 1.3 + t * vec2(0.9, 0.7)); q += 0.5 * sin(q.yx * 2.3 - t * vec2(0.6, 0.8) + 1.3); float a = abs(sin(q.x * 1.6)), b = abs(sin(q.y * 1.6 + 0.4 * sin(q.x))); return pow(clamp(1.0 - min(a, b), 0.0, 1.0), 5.0); }`;
/** Bemalung im Rausch. Muster haften am Ding (modelMatrix), damit beim Fahren nichts am Armaturenbrett vorbeiflimmert.
 *  Feine Muster verlaufen in der Ferne, die Helligkeit des Bildes bleibt als Gerüst erhalten. */
const KUNST = /* glsl */`
uniform int uArt; uniform vec4 uTripM, uTripZ, uTripO[4]; uniform mat4 modelMatrix; uniform float uGeist;
float tupfen(vec2 e, float s, float r) { vec2 q = fract(mat2(0.87, 0.5, -0.5, 0.87) * e / s) - 0.5; return smoothstep(r + 0.07, r - 0.07, length(q)); }
// Erscheinungen tragen eigene, kräftige Farben, damit sie sich aus der Bemalung lösen
vec3 geist(vec3 c, float tone, float light, float nv) { vec3 g = regenbogen(uGeist + tone * 0.45 + 0.05 * sin(uTripT * 0.5)); return mix(c, mix(g, vec3(1.0), smoothstep(0.75, 1.0, tone) * 0.55) * (0.25 + 0.85 * light) * smoothstep(0.0, 0.2, tone) + regenbogen(uGeist + 0.5) * pow(1.0 - nv, 3.0) * 0.5, uTrip); }
vec3 kunst(vec3 c, float tone, float light, float ndl, vec3 N, vec3 V, float nebel) {
  float l = dot(c, vec3(0.3333)), t = uTripT, nv = max(dot(N, V), 0.0), D = length(cameraPosition - vW), weit = smoothstep(22.0, 90.0, D), fern = smoothstep(10.0, 42.0, D), hell = l * 1.3 + 0.07, ms = length(modelMatrix[0].xyz);
  mat3 M = mat3(modelMatrix); vec3 p = (vW - modelMatrix[3].xyz) * M / ms * uTripM.x * (abs(modelMatrix[3].x) + abs(modelMatrix[3].z) > 0.001 ? 1.9 : 1.0), n = abs(N * M); bool oben = n.y > max(n.x, n.z), quer = n.x > n.z; vec2 e = oben ? p.xz : quer ? p.zy : p.xy, zu; vec3 o, k;
  if (uArt == 0) { // Farbstrudel
    vec3 q = p * 0.16; q += 0.95 * sin(q.yzx * 1.6 + t * vec3(0.23, 0.17, 0.20)); q += 0.55 * sin(q.zxy * 2.7 - t * vec3(0.13, 0.21, 0.16));
    float f = q.x + q.y + q.z, h = f * 0.16 + l * 0.5 + t * 0.035; k = mix(regenbogen(h), regenbogen(h + 0.42), smoothstep(0.3, 0.7, 0.5 + 0.5 * sin(f * 5.0 + l * 4.0 - t * 0.8))); o = k * hell + pow(l, 3.0) * 0.3;
  } else if (uArt == 1) { // Ölfilm
    vec3 q = p * 0.7; q += 0.8 * sin(q.yzx * 1.7 + t * 0.2); q += 0.5 * sin(q.zxy * 2.9 - t * 0.17); float f = (q.x + q.y + q.z) * 0.22 + (1.0 - nv) * 1.5 + l * 0.3, d = 0.5 + 0.5 * sin(f * 6.283 + 1.0);
    k = regenbogen(f + t * 0.03); o = mix(vec3(l * 0.22), k * (l * 1.05 + 0.1), 0.2 + 0.8 * d * d) + k * pow(1.0 - nv, 3.0) * 0.45 + pow(l, 4.0) * 0.4;
  } else if (uArt == 2) { // Kaleidoskop
    vec2 q = e * 0.55, i = floor(q + 0.5); q -= i; float g = zufall(i), R = length(q); k = regenbogen(g * 0.5 + t * 0.02); if (fern < 0.99) { vec3 fl = k; float sg = 6.28318 / (6.0 + 2.0 * floor(g * 3.0)), a = atan(q.y, q.x) + t * 0.04 * (g > 0.5 ? 1.0 : -1.0), f = 0.0; a = abs(mod(a, sg) - sg * 0.5); q = R * vec2(cos(a), sin(a)) * 2.4; vec2 ab = vec2(0.36 + 0.07 * sin(t * 0.13 + g * 6.0), 0.16 + 0.05 * sin(t * 0.11));
    for (int j = 0; j < 3; j++) { q = abs(q) - ab; q = mat2(0.8, 0.6, -0.6, 0.8) * q * 1.22; f += step(0.0, q.x) * exp2(float(j)); }
    k = regenbogen(f * 0.137 + g * 0.5 + R * 0.5 + t * 0.02); k = mix(k * (0.35 + 0.65 * smoothstep(0.0, 0.05, min(abs(q.x), abs(q.y)))), fl, fern); } o = k * hell;
  } else if (uArt == 3) { // Neonkanten auf Schwarz
    float strich = vC.w > 0.5 && vC.w < 1.5 ? 1.0 : 0.0, kante = 0.0, boden = smoothstep(0.8, 0.95, N.y);
    #ifdef TEX
    kante = smoothstep(0.32, 0.2, tone) * (1.0 - 0.6 * weit); // dunkle Fugen und Risse leuchten, die Flächen nicht
    #endif
    k = regenbogen(dot(p, vec3(0.13, 0.24, 0.11)) + t * 0.05);
    o = k * (pow(1.0 - nv, 2.4) * 1.2 * (1.0 - 0.7 * weit) * (1.0 - 0.94 * boden) + kante * 0.85 + strich * 0.9 + l * l * 0.13) + k * smoothstep(0.8, 1.0, l) * 0.4 + vec3(0.012, 0.008, 0.03);
  } else if (uArt == 4) { // Wasserfarben laufen herunter
    vec2 q = oben ? e * 0.5 : vec2(e.x * 0.8, e.y * 0.2 + t * 0.05); float a = wolke(q * 1.3 + 7.0), b = wolke(q * 3.1 + a * 2.0), z = wolke(q * 0.6 - 3.0), r = smoothstep(0.05, 0.0, abs(a + 0.35 * b - 0.7)) * (1.0 - fern), s = oben ? 0.0 : smoothstep(0.5, 0.85, wolke(vec2(e.x * 8.0, e.y * 0.45 + t * 0.2))) * (1.0 - fern);
    k = regenbogen(z * 1.9 + 0.5 * a); o = mix(vec3(0.97, 0.95, 0.9), k, clamp(0.3 + 0.75 * b + 0.3 * s, 0.0, 1.0)) * (1.0 - 0.2 * r) * (smoothstep(-0.05, 0.7, l) * 0.88 + 0.1);
  } else if (uArt == 5) { // Wärmebild
    float w = l * 0.42 + 0.3 * nv + 0.16 * smoothstep(25.0, 2.0, D) + 0.04 * sin(t * 0.4 + p.x * 0.6); for (int i = 0; i < 4; i++) { vec3 q = vW - uTripO[i].xyz; w += 0.5 * uTripO[i].w * exp(-dot(q, q) * 5.0); } w = clamp(w, 0.0, 1.0);
    k = mix(vec3(0.02, 0.0, 0.14), vec3(0.25, 0.0, 0.6), smoothstep(0.0, 0.25, w)); k = mix(k, vec3(0.88, 0.1, 0.35), smoothstep(0.22, 0.46, w)); k = mix(k, vec3(1.0, 0.55, 0.05), smoothstep(0.42, 0.64, w)); k = mix(k, vec3(1.0, 0.95, 0.35), smoothstep(0.62, 0.82, w)); k = mix(k, vec3(1.0), smoothstep(0.84, 1.0, w));
    k = uTripZ.w < 0.4 ? k : uTripZ.w < 0.7 ? k.bgr : k.grb; float s = abs(fract(w * 7.0 - t * 0.04) - 0.5); o = k * (0.8 + 0.2 * smoothstep(0.0, 0.08, s)) * (0.72 + 0.4 * l);
  } else if (uArt == 6) { // Prisma: graue Welt, alle Kanten zerfallen in Farben
    vec3 s = smoothstep(vec3(-0.34, -0.06, 0.2), vec3(-0.12, 0.12, 0.42), vec3(ndl)), r = smoothstep(vec3(0.38, 0.54, 0.7), vec3(0.56, 0.72, 0.88), vec3(1.0 - nv)); float f = dot(vW, vec3(0.13, 0.1, 0.09)) - t * 0.05, b = fract(f), w = smoothstep(0.62, 0.66, b) * smoothstep(1.0, 0.96, b);
    o = mix(c, tone * mix(vec3(0.42), vec3(1.08), s), 0.7 * (1.0 - nebel)) + vec3(1.0, 0.0, -1.0) * clamp(dFdx(l) * 2.5, -0.4, 0.4) + (r - r.zxy * 0.4) * 0.55 * (1.0 - weit); o = mix(o, clamp(0.5 + 0.6 * cos(6.283 * ((b - 0.62) * 2.2 + vec3(0.0, 0.33, 0.67))), 0.0, 1.0) * (l * 1.35 + 0.16), w * 0.85);
  } else if (uArt == 7) { // Pilzwald: Hüte mit Tupfen, dazwischen Lamellen
    o = regenbogen(l * 0.5) * 0.75; if (fern < 0.99) { vec3 fl = o; vec4 z = zellen(e * 0.85, t * 0.15, zu); float g = zufall(z.zw);
    if (g < 0.55) { vec2 b = zu * 5.5, bi = floor(b); float bh = zufall(bi + z.zw * 7.0); k = mix(regenbogen(g * 1.8), vec3(0.98, 0.95, 0.86), smoothstep(0.36 * bh, 0.36 * bh - 0.09, length(b - bi - 0.5)) * step(0.4, bh) * (1.0 - fern)) * (1.12 - 0.7 * z.x * z.x); }
    else { float s = smoothstep(0.1, 0.6, abs(sin(atan(zu.y, zu.x) * 15.0 + 0.6 * sin(z.x * 9.0 - t * 0.3)))); k = mix(regenbogen(g * 1.8) * 0.4, vec3(0.97, 0.88, 0.72), mix(s, 0.6, fern)) * (0.5 + 0.75 * z.x); k = mix(k, vec3(0.95, 0.9, 0.8), smoothstep(0.17, 0.13, z.x)); }
    o = mix(k * (smoothstep(0.0, 0.1, z.y) * smoothstep(0.64, 0.52, z.x) * 0.88 + 0.12), fl, fern); } o *= l * 1.15 + 0.12;
  } else if (uArt == 8) { // Augen in den Wänden, die Pupillen folgen
    vec2 q = e * 1.1; q.x += 0.5 * mod(floor(q.y), 2.0); vec2 i = floor(q), f = ((q - i - 0.5) * 2.0 + (zufall2(i) - 0.5) * 0.35); float g = zufall(i); f /= 0.6 + 0.35 * g; vec3 s = V * M / ms; vec2 b = oben ? s.xz : quer ? s.zy : s.xy, r = f - b * 0.36;
    float auf = smoothstep(0.2, 0.6, 0.5 + 0.5 * sin(t * (0.22 + 0.2 * g) + g * 40.0)) * step(0.28, zufall(i + 9.0)), lid = abs(f.y) - auf * 0.6 * (1.0 - f.x * f.x), R = length(r);
    vec3 haut = mix(regenbogen(0.08 * g + 0.02 * t + l * 0.25), vec3(l), 0.25) * hell * (0.86 + 0.14 * sin(lid * 22.0) * smoothstep(9.0, 3.0, D)) * (0.6 + 0.4 * smoothstep(0.0, 0.3, abs(lid)));
    o = haut; if (lid < 0.02) { k = mix(vec3(0.97, 0.94, 0.9), regenbogen(g * 3.0 + R) * (0.75 + 0.25 * sin(atan(r.y, r.x) * 20.0)), smoothstep(0.37, 0.34, R)); k = mix(k, vec3(0.02), smoothstep(0.17, 0.14, R)); k += smoothstep(0.07, 0.04, length(r - vec2(-0.09, 0.1))) * 0.9; k *= 0.35 + 0.65 * smoothstep(0.0, -0.28, lid); o = mix(haut, k * (0.42 + 0.7 * l), smoothstep(0.02, -0.02, lid)); } o = mix(o, vec3(0.02), smoothstep(0.06, 0.02, abs(lid)) * auf);
  } else if (uArt == 9) { // Adern wachsen über alles und pulsieren langsam
    k = mix(regenbogen(0.05 + l * 0.2), vec3(l), 0.3) * hell; o = k; if (fern < 0.99) {
      vec2 q = e * 1.05; q += 0.22 * vec2(sin(q.y * 3.1 + 1.0), sin(q.x * 2.7)) + 0.07 * sin(q.yx * 9.0); vec4 z = zellen(q, 0.6, zu); float w = wolke(e * 0.55), da = smoothstep(0.0, 11.0, uTripZ.x - 5.0 * w) * (1.0 - fern), puls = 0.5 + 0.5 * sin(t * 1.25 - w * 9.0);
      float br = (0.045 + 0.05 * puls) * da + 0.001, A = smoothstep(br, br * 0.45, z.y), B = smoothstep(br * 0.75, br * 0.3, abs(wolke(q * 2.3 + 4.0) - 0.5)) * 0.7;
      o = mix(k * (1.0 - 0.35 * smoothstep(br * 3.5, br, z.y) * da), regenbogen(0.5 + 0.12 * puls) * (0.25 + 0.5 * l + 0.35 * smoothstep(br * 0.5, 0.0, z.y) * (0.4 + puls)), max(A, B) * (1.0 - fern)); }
  } else if (uArt == 10) { // Sternenhaut: Alles Dunkle ist ein Fenster ins Weltall
    o = mix(vec3(l), regenbogen(0.35 + 0.18 * sin(p.x * 0.4 + p.y * 0.7 + p.z * 0.5)), 0.4) * 1.08; if (l < 0.6) {
      vec2 s = V.xz * -1.7 / (1.15 + V.y); float st = 0.0, w = wolke(s * 2.6 + t * 0.012), w2 = wolke(s * 6.0 + w * 2.5);
      for (int j = 0; j < 2; j++) { vec2 q = s * (j == 0 ? 15.0 : 31.0), i = floor(q), h = zufall2(i + float(j) * 17.0); st += smoothstep(j == 0 ? 0.13 : 0.16, 0.0, length(q - i - 0.5 - (h - 0.5) * 0.7)) * step(0.5, h.x) * (0.5 + 0.5 * h.y); }
      o = mix(regenbogen(w * 0.9 + 0.1) * w * w2 * 1.3 + vec3(0.012, 0.01, 0.045) + st, o, smoothstep(0.46, 0.6, l)); } o += regenbogen(0.7) * smoothstep(0.07, 0.0, abs(l - 0.52)) * 0.35;
  } else if (uArt == 11) { // Glasmalerei
    o = regenbogen(l * 0.6 + 0.2) * (l + 0.2); if (fern < 0.99) { vec4 z = zellen(e * 1.2, 0.8 + t * 0.06, zu); float g = zufall(z.zw); o = mix(vec3(0.015), mix(regenbogen(g + 0.04 * sin(t * 0.3 + g * 9.0)) * (l + 0.2) * (1.25 - 0.55 * z.x) + 0.12 * smoothstep(0.3, 0.0, z.x) * l, o, fern), smoothstep(0.025, 0.065, z.y + 0.07 * fern)); }
  } else if (uArt == 12) { // Tigerstreifen
    float f = p.y * 5.0 + (oben ? p.x * 3.2 : 0.0) + 1.7 * sin(p.x * 1.3 + p.z * 1.1 + t * 0.25) + 0.9 * sin(p.z * 2.7 - p.y * 1.1), w = sin(f) + 0.9 * wolke(e * 2.3) - 0.45, aa = min(fwidth(f) + 0.04, 1.0); k = regenbogen(0.08 * sin(p.y * 0.7 + t * 0.1) + 0.1 * N.y); k = mix(k, vec3(0.98, 0.93, 0.82), 0.5 * smoothstep(-0.2, -0.9, N.y) + 0.2 * smoothstep(0.7, 1.0, l));
    o = k * (l * 1.25 + 0.1) * mix(0.06 + 0.94 * smoothstep(-aa, aa, w + 0.12), 0.7, smoothstep(0.5, 1.0, aa));
  } else if (uArt == 13) { // Schichtpapier, das atmet
    vec2 q = e * 0.45; float s = (wolke(q + vec2(0.0, t * 0.03)) * 0.65 + 0.35 * wolke(q * 2.3 - t * 0.02) + 0.07 * sin(t * 0.75)) * 8.0, i = floor(s), b = s - i; k = regenbogen(i * 0.13 + t * 0.008);
    o = k * (0.42 + 0.58 * smoothstep(0.0, 0.35, b)) * (l * 1.25 + 0.09) + 0.16 * smoothstep(0.9, 0.97, b) * l;
  } else if (uArt == 14) { // Wellen laufen von deinen Füßen weg über den Boden und die Wände hoch
    float R = length(vW.xz - uTripZ.yz), w = N.y > 0.6 ? R * 2.0 - t * 1.4 + 0.8 * sin(vW.x * 0.6 + t * 0.3) : vW.y * 3.4 + 0.9 * sin(vW.x * 0.9 + vW.z * 0.7 + t * 0.5) - t * 0.8, s = 0.5 + 0.5 * sin(w), ruhe = 1.0 - smoothstep(0.6, 2.0, fwidth(w));
    s = mix(0.5, s, ruhe); k = mix(regenbogen(0.05 + R * 0.02), regenbogen(0.42 + R * 0.02), s); o = k * hell + smoothstep(0.8, 0.98, s) * (l * 0.7 + 0.1);
  } else if (uArt == 15) { // Farbringe um alles, was sich bewegt
    float S = 0.0; for (int i = 0; i < 4; i++) S += uTripO[i].w * exp(-3.0 * distance(vW, uTripO[i].xyz)); float d = -log(S + 1e-20) / 3.0, w = d * 15.0 - t * 1.8, g = exp(-d * 0.1), ruhe = 1.0 - smoothstep(0.7, 2.0, fwidth(w)); // Ringe benachbarter Dinge fließen zusammen
    float ring = mix(0.5, smoothstep(-0.25, 0.25, sin(w)), ruhe); k = mix(regenbogen(d * 0.3 - t * 0.05) * 0.45, regenbogen(d * 0.3 + 0.45) * 1.15, ring) + 0.22 * ruhe * smoothstep(0.8, 1.0, sin(w)); o = mix(mix(vec3(l), regenbogen(0.62) * hell, 0.55) * 0.55, k * (l * 1.2 + 0.1), min(1.0, g * 1.25));
  } else if (uArt == 16) { // Verkehrte Farben: Schwarz leuchtet, Weiß ist Nacht
    float q = 1.0 - l; k = regenbogen(dot(N, vec3(0.25, 0.3, 0.2)) + 0.4 + l * 0.3 + 0.03 * t); o = mix(vec3(q), k, 0.6) * (0.08 + q * q * 1.15) + k * pow(1.0 - nv, 3.0) * 0.25;
  } else if (uArt == 17) { // Zuckerwatte
    vec2 q = e * 1.3; float a = wolke(q * 0.5 + t * 0.02), f = 0.0; if (fern < 0.99) { f = wolke(vec2(q.x * 2.0 + a * 4.0, q.y * 8.0 + a * 7.0)); f *= 0.1 + 0.2 * wolke(q * 7.0 + f * 3.0); } k = mix(vec3(1.0, 0.56, 0.8), vec3(0.55, 0.82, 1.0), smoothstep(0.35, 0.65, a)); k = mix(k, regenbogen(a * 0.8), 0.32);
    o = k * (0.2 + 0.85 * l) + f * (1.0 - fern) * (0.3 + l) ; o = mix(o, vec3(1.0, 0.95, 0.98), pow(1.0 - nv, 2.0) * 0.55 * (0.3 + l));
  } else if (uArt == 18) { // Tiefsee mit Lichtnetzen
    float netz = lichtnetz(vW.xz * 0.75 + vW.y * 0.35, t * 0.8) * (1.0 - fern); k = mix(vec3(0.0, 0.05, 0.13), mix(vec3(0.1, 0.62, 0.66), regenbogen(0.4), 0.25), l); k += netz * mix(vec3(0.55, 1.0, 0.85), regenbogen(0.1), 0.35) * (0.12 + 0.75 * max(N.y, 0.0)) * (0.35 + l); o = mix(k, vec3(0.0, 0.1, 0.2) + l * vec3(0.03, 0.12, 0.16), 1.0 - exp(-D * 0.028));
  } else if (uArt == 19) { // Pop-Art-Punkte, werden in der Ferne gröber statt zu flimmern
    float L = max(log2(max(D, 0.6) * 0.9), 0.0), i = floor(L), s = 0.045 * exp2(i), m = smoothstep(0.75, 1.0, L - i), r = l < 0.42 ? 0.16 + l * 0.6 : l < 0.7 ? 0.62 - l * 0.62 : 0.72 - l * 0.62, d = mix(tupfen(e, s, r), tupfen(e, s * 2.0, r), m); vec3 A = regenbogen(0.02), B = regenbogen(0.36), C = regenbogen(0.7);
    o = l < 0.13 ? vec3(0.02) : l < 0.42 ? mix(vec3(0.03), A * 0.95, d + 0.15) : l < 0.7 ? mix(B, C * 0.8, d) : mix(vec3(0.99, 0.97, 0.9), B, d * smoothstep(1.02, 0.8, l)); o = mix(o, regenbogen(l * 0.7) * hell, weit);
  } else if (uArt == 20) { // Zeichentrick mit Farbfolien: jeder Grauton bekommt seine Farbe, zwei Stufen Licht
    float s = floor(clamp(tone, 0.0, 0.99) * 5.0), g = zufall(floor(modelMatrix[3].xz * 2.0) + s * 3.0); k = N.y > 0.86 && D > 1.6 && uTripZ.w < 0.6 ? vec3(0.42, 0.72, 0.3) * (0.75 + 0.5 * tone) : mix(vec3(0.95), regenbogen(s * 0.21 + g * 0.35), 0.82) * (0.3 + 0.95 * tone);
    k = mix(k, vec3(1.0, 0.95, 0.8), smoothstep(0.8, 0.95, tone) * 0.7); o = k * (light > 0.74 ? 1.08 : 0.6) * (0.6 + 0.4 * vC.g); o = mix(o, vec3(0.45, 0.68, 0.85) * (0.4 + l), nebel * 0.85);
  } else if (uArt == 21) { // Lavalampe
    vec2 q = e * 0.95; q.y -= t * 0.07; q += 0.12 * sin(q.yx * 3.0 + t * 0.3); vec2 i = floor(q); float F = 0.0; if (fern < 0.99) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = i + vec2(float(x), float(y)), h = zufall2(g), s = abs(fract(t * (0.04 + 0.04 * h.x) + h.yx) * 2.0 - 1.0), r = q - g - 0.5 - 0.42 * (s * s * (6.0 - 4.0 * s) - 1.0); F += exp(-dot(r, r) * (9.0 + 9.0 * h.x)); }
    float b = smoothstep(0.42, 0.5, F) * (1.0 - fern); o = mix(regenbogen(0.55 + 0.06 * p.y) * (l * 0.55 + 0.03), mix(regenbogen(0.02), regenbogen(0.2), smoothstep(0.5, 1.1, F)) * (l * 1.1 + 0.22), b) + regenbogen(0.1) * smoothstep(0.2, 0.44, F) * (1.0 - b) * (1.0 - fern) * 0.18;
  } else { // Schuppen
    vec2 q = e * vec2(2.6, 3.4), f; float y = floor(q.y), x = q.x + 0.5 * mod(y, 2.0); f = vec2(fract(x) - 0.5, q.y - y); float d = length(f * vec2(1.0, 0.62)); if (d > 0.5) { y += 1.0; x += 0.5; f = vec2(fract(x) - 0.5, f.y - 1.0); d = length(f * vec2(1.0, 0.62)); }
    float g = zufall(vec2(floor(x), y)); k = regenbogen(y * 0.035 + 0.12 * g + (1.0 - nv) * 0.9 + t * 0.03); o = k * hell * mix(1.15 - 1.1 * d * d * 2.0 + 0.1 * g, 0.8, fern) + 0.35 * smoothstep(0.2, 0.05, length(f - vec2(-0.12, 0.16))) * l * (1.0 - fern);
  }
  // Zutat: ein zweites, leises Muster darüber
  float z2 = uTripM.w; if (z2 > 0.0) { int m = int(uTripM.z + 0.5);
    if (m == 1) { vec2 q = e * 7.0, i = floor(q), h = zufall2(i); o += smoothstep(0.12, 0.0, length(q - i - 0.5 - (h - 0.5) * 0.7)) * step(0.72, h.x) * (0.5 + 0.5 * sin(t * 0.9 + h.y * 40.0)) * z2 * (1.0 - fern); }
    else if (m == 2) o = mix(o, o.gbr, z2 * smoothstep(0.35, 0.8, sin(dot(vW, vec3(0.16, 0.1, 0.2)) - t * 0.45)));
    else if (m == 3) { vec2 q = abs(fract(e * 1.4 + 0.12 * sin(e.yx * 2.0 + t * 0.3)) - 0.5); o += regenbogen(p.y * 0.2 + t * 0.05) * smoothstep(0.035, 0.0, min(q.x, q.y)) * z2 * 0.7 * (1.0 - fern); }
    else if (m == 4) o = mix(o, o.brg, z2 * smoothstep(0.46, 0.54, wolke(vW.xz * 0.14 + t * 0.03)));
    else if (m == 5) { float s = p.y * 26.0 + 3.0 * sin(e.x * 1.7 + t * 0.2); o *= 1.0 - z2 * 0.45 * smoothstep(0.1, 0.9, sin(s)) * (1.0 - smoothstep(0.4, 1.2, fwidth(s))); }
    else o += regenbogen(nv * 1.3 + t * 0.05) * pow(1.0 - nv, 2.5) * z2 * 0.8; }
  if (uArt != 3 && uArt != 5 && uArt != 18 && uArt != 20) o = mix(o, regenbogen(l * 0.6 + vW.y * 0.02 + t * 0.035) * hell, weit * 0.75); // in der Ferne nur noch große Farbflächen, sonst flimmert es
  o = mix(vec3(dot(o, vec3(0.3333))), o, uTripM.y); return mix(c, clamp(o, 0.0, 1.0), uTrip);
}`;
const VERT = /* glsl */`
#include <common>
#include <skinning_pars_vertex>
attribute vec4 aN, aH, aC;
uniform float uLine, uTripW, uTripT;
uniform vec4 uTripB;
varying vec3 vN, vW;
varying vec4 vC;
#ifdef TEX
varying vec2 vUv;
#endif
#ifdef USE_INSTANCING_COLOR
varying float vTint;
#endif
#ifdef FLAT
uniform float uFloor;
uniform vec3 uSun;
#endif
uniform float uTime;
void main() {
  vec3 p = position;
  #ifdef OUTLINE
  vec3 n = aH.xyz;
  #else
  vec3 n = aN.xyz;
  #endif
  #ifdef USE_SKINNING
  #include <skinbase_vertex>
  mat4 sk = skinWeight.x * boneMatX + skinWeight.y * boneMatY + skinWeight.z * boneMatZ + skinWeight.w * boneMatW;
  sk = bindMatrixInverse * sk * bindMatrix;
  p = (sk * vec4(p, 1.0)).xyz; n = mat3(sk) * n;
  #endif
  mat4 m = modelMatrix;
  #ifdef USE_INSTANCING
  m = m * instanceMatrix;
  #endif
  #ifdef USE_INSTANCING_COLOR
  vTint = instanceColor.r;
  #endif
  vec4 w = m * vec4(p, 1.0);
  #ifdef WAVE
  w.y += (sin(w.x * 0.35 + uTime * 0.9) + sin(w.z * 0.28 - uTime * 0.7)) * 0.09;
  #endif
  #ifndef FLAT
  if (uTripW > 0.0) { // Die Welt atmet: in der Ferne deutlich, in Reichweite gar nicht
    vec3 zu = w.xyz - cameraPosition; float weg = length(zu), g = uTripW * clamp((weg - 1.2) * 0.022, 0.0, 0.7), tt = uTripT; // nur seitwärts, sonst stechen Boden und Straße durcheinander
    vec2 s = uTripB.x * vec2(sin(w.y * 0.5 + w.z * 0.1 + tt * 0.7), sin(w.y * 0.45 - w.x * 0.09 + tt * 0.55));
    s += uTripB.y * 0.15 * clamp(w.y, 0.0, 14.0) * vec2(sin(tt * 0.5 + w.x * 0.03), cos(tt * 0.43 + w.z * 0.03));
    s += uTripB.z * 0.6 * vec2(sin(w.y * 1.9 + tt * 1.1), cos(w.y * 1.7 + tt * 0.9));
    s += uTripB.w * zu.xz / max(weg, 1.0) * sin(weg * 0.16 - tt * 0.8);
    w.xz += g * s;
  }
  #endif
  float roh = floor(aC.w * 255.0 + 0.5), weh = floor(roh / 8.0);
  if (weh > 0.5) { // Wind: langsam, je Ort anders, unten fest
    float b = weh * 0.01 * (0.65 + 0.35 * sin(uTime * 0.21 + w.x * 0.04 + w.z * 0.03));
    w.xz += b * vec2(sin(uTime * 0.83 + w.x * 0.13 + w.z * 0.19), 0.7 * sin(uTime * 0.61 + w.x * 0.17 - w.z * 0.11));
  }
  vN = mat3(m) * n;
  vC = aC; vC.w = roh - weh * 8.0;
  #ifdef TEX
  vUv = uv;
  #endif
  #ifdef FLAT
  float up = max(w.y - uFloor, 0.0);
  w.xz -= uSun.xz / max(uSun.y, 0.35) * min(up, 3.0);
  w.y = uFloor + 0.012;
  if (vC.w > 0.5 && vC.w < 1.5) w = vec4(0.0);
  #endif
  vW = w.xyz;
  vec4 mv = viewMatrix * w;
  float d = -mv.z;
  float vDist = length(mv.xyz);
  float scale = length(m[0].xyz);
  // Tuschelinien werden in der Ferne blasser statt zu flimmern.
  if (vC.w > 0.5 && vC.w < 1.5) {
    #ifdef OUTLINE
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return;
    #else
    float px = aN.w * 0.0254 * scale * length(viewMatrix[0].xyz) / (max(vDist, 0.05) * 0.0008);
    vC.r = mix(vC.b, vC.r, smoothstep(0.45, 1.5, px));
    vC.b = 0.0;
    #endif
  }
  #ifdef OUTLINE
  vec3 vn = normalize(mat3(viewMatrix) * vN);
  float far = clamp(vDist, 0.12, 60.0);
  mv.xyz += vn * far * uLine * aH.w * 1.27 * mix(1.0, 0.4, smoothstep(8.0, 45.0, far));
  #endif
  gl_Position = projectionMatrix * mv;
}`;

const FRAG = /* glsl */`
precision highp float;
precision highp sampler2DShadow;
varying vec3 vN, vW;
varying vec4 vC;
uniform vec4 uFog; uniform vec2 uFogRange;
uniform float uDark, uShadowTone;
uniform vec3 uBlood;
uniform float uRot;
#ifdef FLUSS
uniform float uTime;
#endif
${RAUSCH}
#ifdef USE_INSTANCING_COLOR
varying float vTint;
#endif
#ifdef OUTLINE
uniform vec4 uTripL;
#endif
#if !defined(OUTLINE) && !defined(FLAT)
${BAUSTEINE}
${KUNST}
uniform vec3 uSun;
uniform float uShade, uLight, uShadowOn, uTint;
uniform vec4 uLampP[${LAMPS}], uLampD[${LAMPS}];
uniform float uLampF[${LAMPS}];
uniform sampler2DShadow uShadowMap;
uniform mat4 uShadowM;
#endif
#ifdef TEX
varying vec2 vUv;
uniform sampler2D uMap;
#endif
#ifdef ALPHA
uniform float uAlpha;
#endif
// Abstand je Bildpunkt: über große Flächen lässt er sich nicht aus den Ecken mitteln.
float fogAt() { return smoothstep(uFogRange.x, uFogRange.y, length(cameraPosition - vW)) * uFog.w; }
void main() {
  #ifdef OUTLINE
  float lo = 0.03;
  vec3 lc = mix(vec3(lo), uFog.rgb, fogAt() * 0.9);
  if (uTrip > 0.0) lc = mix(lc, uTripL.rgb + regenbogen(dot(vW, vec3(0.21, 0.33, 0.17)) - uTripT * 0.09) * 0.62 * uTripL.w, uTrip * 0.8);
  gl_FragColor = vec4(lc, 1.0);
  #elif defined(FLAT)
  gl_FragColor = vec4(mix(vec3(uShadowTone), uFog.rgb, fogAt()), 1.0);
  #else
  float tone = vC.r;
  float a = 1.0;
  #ifdef TEX
  vec4 tx = texture2D(uMap, vUv);
  tone *= tx.r;
  a = tx.a;
  #ifdef CUT
  if (a < 0.5) discard;
  #endif
  #endif
  #ifdef USE_INSTANCING_COLOR
  tone *= vTint;
  #endif
  tone *= uTint;
  #ifdef FLUSS
  // Ruhig ziehende Linien: Wellenkämme im Wasser, glühende Adern in der Lava. In der Ferne laufen sie sanft aus.
  float ft = uTime * (FLUSS == 1 ? 0.5 : 0.22);
  vec2 fq = vW.xz * (FLUSS == 1 ? 0.62 : 0.5) + vec2(0.35, 0.2) * ft; fq += 0.75 * sin(fq.yx * 1.31 + ft * vec2(0.7, 0.55)); fq += 0.38 * sin(fq.yx * 2.7 - ft * vec2(0.8, 0.65));
  float ff = sin(fq.x * 1.7) + sin(fq.y * 1.9), fb = fwidth(ff), fk = 1.0 - smoothstep(0.35, 1.1, fb);
  #if FLUSS == 1
  float fl = 1.0 - smoothstep(0.05, 0.05 + fb * 1.4 + 0.02, abs(ff - 0.9));
  tone = mix(tone * 1.12, mix(tone * (ff > 0.9 ? 1.7 : 1.0), 0.62, fl), fk);
  #else
  float fl = smoothstep(0.16, 0.24 + fb, abs(ff));
  tone = mix(0.55, mix(0.98, 0.13 + 0.05 * step(0.0, ff), fl), fk);
  #endif
  #endif
  vec3 N = normalize(vN);
  if (!gl_FrontFacing) N = -N;
  float ndl = dot(N, uSun);
  float sh = 1.0;
  if (uShadowOn > 0.5) {
    vec4 s = uShadowM * vec4(vW + N * 0.05, 1.0);
    if (all(greaterThan(s.xyz, vec3(0.002))) && all(lessThan(s.xyz, vec3(0.998)))) sh = smoothstep(0.25, 0.75, texture(uShadowMap, s.xyz));
  }
  float lit = smoothstep(-0.02, 0.07, ndl) * sh;
  float light = mix(uShade, 1.0, lit) + 0.09 * smoothstep(0.5, 0.58, ndl) * sh;
  light *= 0.92 + 0.08 * N.y;
  light *= uLight;
  vec3 V = normalize(cameraPosition - vW);
  for (int i = 0; i < ${LAMPS}; i++) {
    if (uLampF[i] <= 0.0) continue;
    vec3 L = uLampP[i].xyz - vW; float d = length(L); L /= max(d, 0.001);
    float at = 1.0 - smoothstep(uLampP[i].w * 0.35, uLampP[i].w, d);
    if (uLampD[i].w > -1.5) at *= smoothstep(uLampD[i].w, uLampD[i].w + 0.03, dot(-L, uLampD[i].xyz));
    light += at * uLampF[i] * mix(0.25, 1.0, smoothstep(-0.05, 0.12, dot(N, L)));
  }
  light = min(light, 1.12);
  light *= mix(0.32, 1.0, smoothstep(0.02, 0.8, vC.g));
  float c = tone * light;
  bool blood = vC.w > 2.5 && vC.w < 3.5, auge = vC.w > 3.5;
  // Schwarze Körper bekommen einen schmalen Saum, damit ihre Form lesbar bleibt.
  float rim = pow(1.0 - max(dot(N, V), 0.0), 3.0);
  c += rim * 0.13 * (1.0 - smoothstep(0.1, 0.4, tone)) * min(light, 1.0);
  vec3 col = blood ? uBlood * (0.6 + 0.6 * light) : vec3(c);
  #ifdef TEX
  if (blood) col *= 0.55 + 0.9 * tx.r; // rohes Fleisch behält seine Zeichnung
  #endif
  if (auge) col = mix(col, vec3(0.6, 0.045, 0.03) * (0.45 + 0.75 * light), uRot);
  float gloss = blood ? 0.8 : vC.b;
  if (gloss > 0.01) {
    float s = max(dot(N, normalize(uSun + V)), 0.0);
    col += smoothstep(0.93, 0.95, s) * gloss * (blood ? vec3(0.26, 0.07, 0.07) : vec3(0.75)) * lit * min(uLight, 1.0);
  }
  if (vC.w > 1.5 && vC.w < 2.5) col = vec3(tone);
  col = mix(col, uFog.rgb, fogAt());
  if (uTrip > 0.0) { if (uGeist > 0.5) col = geist(col, tone, light, max(dot(N, V), 0.0)); else col = kunst(col, tone, light, ndl, N, V, fogAt()); }
  #ifdef ALPHA
  a *= uAlpha;
  #endif
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), a);
  #endif
}`;

const cache = new Map();
/** Material holen. o: map, outline, flat (Bodenschatten), double, cut, alpha, tint, wave, own (nicht teilen), geist (Erscheinung im Rausch: 1 + Farbton) */
export function ink(o = {}) {
  const key = [o.map?.uuid, o.outline, o.flat, o.double, o.cut, o.alpha !== undefined, o.wave, o.fluss].join('|');
  if (!o.own && o.alpha === undefined && o.tint === undefined && !o.geist && cache.has(key)) return cache.get(key);
  const d = {};
  if (o.map) d.TEX = 1; if (o.outline) d.OUTLINE = 1; if (o.flat) d.FLAT = 1; if (o.cut) d.CUT = 1; if (o.alpha !== undefined) d.ALPHA = 1; if (o.wave) d.WAVE = 1; if (o.fluss) d.FLUSS = o.fluss; // 1 Wasser, 2 Lava
  const m = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, defines: d,
    uniforms: { ...U, uMap: v(o.map ?? null), uTint: v(o.tint ?? 1), uAlpha: v(o.alpha ?? 1), uFloor: v(0), uRot: v(0), uGeist: v(o.geist ?? 0) },
    side: o.outline ? THREE.BackSide : o.double ? THREE.DoubleSide : THREE.FrontSide,
    transparent: o.alpha !== undefined, depthWrite: o.alpha === undefined,
  });
  if (o.flat) { m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; }
  if (!o.own && o.alpha === undefined && o.tint === undefined && !o.geist) cache.set(key, m);
  return m;
}

/** Schatten der festen Kulisse: einmal je Szene in eine Karte gerechnet. */
let rt = null, depthMat = null;
export function bakeShadow(renderer, root, center, half, size = 2048) {
  if (!rt) {
    rt = new THREE.WebGLRenderTarget(size, size, { depthBuffer: true, colorSpace: THREE.NoColorSpace });
    rt.depthTexture = new THREE.DepthTexture(size, size, THREE.UnsignedIntType);
    rt.depthTexture.compareFunction = THREE.LessEqualCompare;
    rt.depthTexture.magFilter = rt.depthTexture.minFilter = THREE.LinearFilter;
    U.uShadowMap.value = rt.depthTexture;
    depthMat = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
  }
  const cam = new THREE.OrthographicCamera(-half, half, half, -half, 0.1, half * 4);
  cam.position.copy(center).addScaledVector(U.uSun.value, half * 2); cam.lookAt(center); cam.updateMatrixWorld();
  const scene = new THREE.Scene(), keep = root.parent, hidden = [];
  root.updateWorldMatrix(true, true);
  root.traverse(o => { if (o.isMesh && (o.userData.noShadow || o.material.defines?.OUTLINE || o.material.transparent)) { if (o.visible) hidden.push(o); o.visible = false; } });
  scene.add(root); scene.overrideMaterial = depthMat;
  const xr = renderer.xr.enabled, old = renderer.getRenderTarget(); renderer.xr.enabled = false;
  U.uShadowOn.value = 0;
  renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(old);
  renderer.xr.enabled = xr;
  if (keep) keep.add(root); else scene.remove(root);
  for (const o of hidden) o.visible = true;
  U.uShadowM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5 - 0.0012, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
  U.uShadowOn.value = 1;
}
export function noShadow() { U.uShadowOn.value = 0; }

/** Stimmung einer Szene */
export function mood(o = {}) {
  U.uSun.value.set(...(o.sun ?? [0.45, 0.8, 0.4])).normalize();
  U.uShade.value = o.shade ?? 0.5; U.uLight.value = o.light ?? 1;
  const f = o.fog ?? null;
  U.uFog.value.set(f ? f[0] : 0, f ? f[0] : 0, f ? f[0] : 0, f ? f[3] ?? 1 : 0);
  if (f) U.uFogRange.value.set(f[1], f[2]);
  U.uShadowTone.value = o.shadow ?? 0.1;
  for (let i = 0; i < LAMPS; i++) lamp(i, null);
}
/** Lampe i setzen: Ort, Reichweite, Stärke, optional Kegel (Richtung, Kosinus). null schaltet aus. */
export function lamp(i, pos, range = 5, power = 1, dir = null, cone = 0.85) {
  if (!pos) { U.uLampF.value[i] = 0; return; }
  U.uLampP.value[i].set(pos.x, pos.y, pos.z, range); U.uLampF.value[i] = power;
  if (dir) U.uLampD.value[i].set(dir.x, dir.y, dir.z, cone); else U.uLampD.value[i].set(0, -1, 0, -2);
}
