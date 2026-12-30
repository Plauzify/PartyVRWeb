// Geräusche der Karte „Endstation“, selbst gerechnet: node tools/klang-endstation.mjs [Name …]
import fs from 'node:fs'; import path from 'node:path'; import { Mp3Encoder } from '@breezystack/lamejs';
const SR = 22050, out = path.resolve(import.meta.dirname, '../assets/ton'), TAU = Math.PI * 2, { sin, exp, abs, min, max, pow, tanh, PI, floor } = Math;
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 * 2 - 1, von = (a, b) => a + (b - a) * abs(rnd()), saw = p => (p % 1) * 2 - 1;
/** Filter mit eigenem Gedächtnis, doppelt gerechnet, damit er auch oben sauber bleibt */
const bp = () => { let l = 0, b = 0; return (x, fc, q, art = 'bp') => { const f = 2 * sin(PI * min(fc, SR * 0.29) / (2 * SR)); let h; for (let i = 0; i < 2; i++) { l += f * b; h = x - l - b / q; b += f * h; } return art === 'lp' ? l : art === 'hp' ? h : b; }; };
const ton = (s, mk) => { const f = mk(), n = Math.round(s * SR), a = new Float32Array(n); let m = 0.001; for (let i = 0; i < n; i++) { a[i] = f(i / SR); m = max(m, abs(a[i])); } const e = Math.round(0.02 * SR); for (let i = 0; i < n; i++) a[i] = a[i] / m * min(1, (n - i) / e) * 0.92; return a; };
const schleife = (s, mk) => { const u = 0.5, a = ton(s + u, mk), n = Math.round(s * SR), k = Math.round(u * SR), r = a.slice(0, n); for (let i = 0; i < k; i++) { const w = i / k; r[i] = a[i] * Math.sqrt(w) + a[n + i] * Math.sqrt(1 - w); } return r; };
const bumm = (f, k, t) => t < 0 ? 0 : sin(TAU * (f * t + f * 0.11 * (1 - exp(-t * 22)))) * exp(-t * k);
/** Eisen: ungerade Obertöne mit eigenem Abklingen */
const eisen = (F, k) => t => t < 0 ? 0 : F.reduce((s, f, i) => s + sin(TAU * f * t) * exp(-t * (k + i * k * 0.4)) / (1 + i * 0.35), 0);
const T = {
  // Die Lok beißt zu: Eisen auf Eisen, darin splittert Holz, danach mahlt der Kiefer
  biss: () => ton(1.7, () => { const a = bp(), b = bp(), c = bp(), E = eisen([212, 347, 561, 918, 1486], 6);
    return t => tanh((bumm(44, 6, t) * 1.8 + E(t) * 0.8 + a(rnd(), 1900, 1.2) * exp(-t * 26) * 2 + (t > 0.13 ? b(rnd(), 2600, 1.6) * exp(-(t - 0.13) * 15) * 1.5 + bumm(66, 12, t - 0.13) : 0) + c(rnd(), 340 + 140 * sin(t * 31),
    4) * (t > 0.4 ? pow(sin(PI * min(1, (t - 0.4) / 1.3)), 1.2) * (0.6 + 0.4 * sin(TAU * 11 * t)) * 1.6 : 0)) * 1.5); }),
  // Drehscheibe: schweres Rumpeln auf dem Laufkranz, Achse quietscht, am Ende rastet der Riegel ein
  dreh: () => ton(3.2, () => { const a = bp(), b = bp(), c = bp(); let p = 0; const R = eisen([390, 655, 1130], 9);
    return t => { const h = min(1, t * 2.5) * min(1, max(0, 2.75 - t) * 4), x = (t * 5.2) % 1; p += (610 + 90 * sin(t * 2.1) + 30 * sin(t * 17)) / SR;
    return tanh(a(rnd(), 95, 1, 'lp') * h * 2.6 + b(rnd(), 420, 2) * exp(-x * 9) * h * 0.9 + c(saw(p) * 0.6 + rnd() * 0.2, 1500, 9) * h * 0.34 * pow(max(0, sin(t * 2.9)), 2) + (t > 2.72 ? bumm(58, 9, t - 2.72) * 1.7 + R(t - 2.72) * 0.7 : 0)); }; }),
  // Stellhebel: Klinke löst, Seilzug läuft, Hebel schlägt an
  hebel: () => ton(1.15, () => { const a = bp(), b = bp(), K = eisen([1240, 2010, 3170], 34), S = eisen([176, 291, 470, 760], 9);
    return t => tanh(K(t) * 0.7 + a(rnd(), 900 + 900 * t, 3) * pow(sin(PI * min(1, t / 0.46)), 1.5) * (t < 0.46 ? 0.8 : 0) + (t > 0.44 ? S(t - 0.44) + bumm(62, 13, t - 0.44) * 1.5 + b(rnd(), 2100, 1.2) * exp(-(t - 0.44) * 50) * 1.4 : 0)); }),
  // Schranke: Läutewerk schlägt fünfmal, dazu läuft die Kette
  schranke: () => ton(2.9, () => { const a = bp(), G = eisen([1046, 2093 * 1.19, 3140, 4400], 5);
    return t => { let s = 0; for (let i = 0; i < 5; i++) s += G(t - i * 0.42) * (i % 2 ? 0.8 : 1); const x = (t * 15) % 1; return s * 0.5 + a(rnd(), 2600, 2) * exp(-x * 9) * min(1, t * 5) * (t < 2.3 ? 0.4 : 0) + (t > 2.3 ? bumm(92, 16, t - 2.3) * 0.7 : 0); }; }),
  // Pfiff des Nachtexpress: verstimmter Dampfakkord, der in ein Heulen kippt
  pfiff: () => ton(3.1, () => { const F = [311, 370, 466, 554, 622.5], a = bp(), b = bp(), P = F.map(() => abs(rnd())); let p = 0;
    return t => { const h = min(1, t * 9) * min(1, (3.1 - t) * 2.2), k = 0.94 + 0.06 * min(1, t * 7) - 0.16 * pow(max(0, (t - 1.9) / 1.2), 1.6), z = 1 + 0.006 * sin(TAU * 6.1 * t); let s = 0;
    F.forEach((f, i) => { P[i] += f * k * z * (1 + 0.003 * i) / SR; s += sin(TAU * P[i]) + 0.4 * sin(TAU * 2 * P[i]) + 0.18 * sin(TAU * 3 * P[i]); }); p += 58 * k / SR; const kehle = 0.72 + 0.28 * sin(TAU * p) * min(1, max(0, t - 0.6) * 1.6);
    return tanh((s / 4 * kehle + a(rnd(), 2300, 1.4) * 0.55 + b(rnd(), 5200, 1) * 0.2) * 1.25) * h; }; }),
  // Fahrt: vier Dampfstöße je Umdrehung mit Grollen aus der Kehle, Räder auf Schienenstößen
  fahrt: () => schleife(2.4, () => { const a = bp(), b = bp(), c = bp(), d = bp(); return t => { const n = t / 0.3, i = floor(n), x = (n - i) * 0.3, v = i % 4 === 0 ? 1.25 : i % 2 ? 0.8 : 1, st = min(1, x * 60) * exp(-x * 11) * v, y = t % 1.2,
    r = q => q < 0 ? 0 : bumm(118, 30, q) + d(rnd(), 2700, 2) * exp(-q * 70) * 0.5; return tanh((a(rnd(), 720, 0.9) * 2.1 + b(rnd(), 2600, 0.9) * 0.8) * st + c(rnd() + saw(t * 41) * 1.4, 130, 1.4, 'lp') * 0.75 + (r(y - 0.1) + r(y - 0.24)) * 0.6); }; }),
  // Schritt des Stellwerks: Fuß setzt auf, Gestänge ächzt nach
  schritt: () => ton(1.5, () => { const a = bp(), b = bp(), E = eisen([143, 233, 377, 611], 5); let p = 0;
    return t => { p += (230 + 130 * sin(t * 3.4)) / SR; return tanh(bumm(38, 6, t) * 2 + a(rnd(), 260, 1, 'lp') * exp(-t * 9) * 1.8 + E(t - 0.03) * 0.42 + b(saw(p), 900, 8) * pow(sin(PI * min(1, max(0, t - 0.35) / 1.1)), 2) * 0.45); }; }),
  // Bahnhofsansage: dreifacher Gong, danach unverständliches Schnarren aus dem Trichter
  gong: () => ton(4.2, () => { const G = [523, 659, 392].map(f => eisen([f, f * 2.01, f * 3.02], 2.4)), a = bp(), b = bp(), c = bp(), V = Array.from({ length: 11 }, () => [von(380, 720), von(1000, 2100), von(0.5, 1)]); let p = 0;
    return t => { const g = G[0](t) + G[1](t - 0.42) + G[2](t - 0.84), u = t - 1.75, i = floor(u / 0.2), x = u / 0.2 - i, v = u > 0 && i < 11 ? V[i] : null; p += (104 + 22 * sin(t * 5.3)) / SR; const q = saw(p) + rnd() * 0.25;
    return g * 0.5 + (v ? tanh((a(q, v[0], 5) + b(q, v[1], 7)) * 2.4) * pow(sin(PI * min(1, x * 1.15)), 0.7) * v[2] * 0.5 + c(rnd(), 3000, 2) * 0.05 : 0); }; }),
};
const want = process.argv.slice(2);
for (const [n, f] of Object.entries(T)) { if (want.length && !want.includes(n)) continue; seed = 7 + n.length * 131; const s = f(), i16 = Int16Array.from(s, v => max(-1, min(1, v)) * 32000), e = new Mp3Encoder(1, SR, 56), P = [];
  for (let i = 0; i < i16.length; i += 1152) P.push(Buffer.from(e.encodeBuffer(i16.subarray(i, i + 1152)))); P.push(Buffer.from(e.flush())); const B = Buffer.concat(P); fs.writeFileSync(path.join(out, `k_endstation_${n}.mp3`), B); let r = 0; for (const v of s) r += v * v;
  console.log(n, (s.length / SR).toFixed(2) + ' s', (B.length / 1024).toFixed(0) + ' KB', 'Pegel', Math.sqrt(r / s.length).toFixed(3), Number.isFinite(r) ? '' : 'KAPUTT'); }
