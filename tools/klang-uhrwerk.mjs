// Geräusche der Uhrwerk-Kathedrale, selbst gerechnet: node tools/klang-uhrwerk.mjs [Name …] → assets/ton/k_uhrwerk_<Name>.mp3
import fs from 'node:fs'; import path from 'node:path'; import { Mp3Encoder } from '@breezystack/lamejs';
const SR = 22050, out = path.resolve(import.meta.dirname, '../assets/ton'), TAU = Math.PI * 2, { sin, exp, abs, min, max, pow, tanh, PI } = Math;
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 * 2 - 1;
const filter = () => { let l = 0, b = 0; return (x, fc, q, art) => { const f = 2 * sin(PI * min(fc, SR * 0.15) / SR); l += f * b; const h = x - l - b / q; b += f * h; return art === 'lp' ? l : art === 'hp' ? h : b; }; };
const ton = (s, mk) => { const f = mk(), n = Math.round(s * SR), a = new Float32Array(n); let m = 0.001; for (let i = 0; i < n; i++) { a[i] = f(i / SR); m = max(m, abs(a[i])); } const e = Math.round(0.05 * SR); for (let i = 0; i < n; i++) a[i] = tanh(a[i] / m * 2.1) * min(1, (n - i) / e) * 0.94; return a; };
const saw = p => (p % 1) * 2 - 1;
/** Eisen: Teiltöne [Frequenz, Stärke, Abklingen] ab dem Zeitpunkt t0 */
const klang = (P, t, t0 = 0) => { const x = t - t0; return x < 0 ? 0 : P.reduce((s, [f, v, k]) => s + v * sin(TAU * f * x) * exp(-x * k), 0) * min(1, x * 900); };
const T = {
  /** Der Zeiger löst sich: Klinke springt, dann schleift tonnenschweres Eisen */
  ruck: () => ton(1.5, () => { const a = filter(), b = filter(), c = filter(); let p = 0, k = 0; return t => { const f = 14 + 26 * pow(min(1, t / 1.5), 2); p += f / SR; if (p > 1) { p -= 1; k = 1; } k *= 0.985; return klang([[310, 0.8, 16], [517, 0.6, 20], [893, 0.4, 26]], t, 0.01) + a(k * (0.6 + 0.5 * rnd()), 420 + 200 * t, 6, 'bp') * 1.5 * min(1, max(0, t - 0.12) * 5) + b(rnd(), 120, 1, 'lp') * 1.6 * min(1, max(0, t - 0.12) * 2) + c(rnd(), 1900, 3, 'bp') * 0.12 * t; }; }),
  /** Einschlag auf dem Rand: tiefer Stoß mit eisernem Nachklang */
  schlag: () => ton(2.4, () => { const a = filter(), b = filter(); return t => sin(TAU * (44 * t + 5 * (1 - exp(-t * 18)))) * exp(-t * 3.4) * 1.5 + a(rnd(), 300, 0.9, 'lp') * exp(-t * 16) * 2.4 + b(rnd(), 1500, 1.5, 'bp') * exp(-t * 40) * 1.2 + klang([[97, 0.5, 1.8], [163, 0.42, 2.2], [271, 0.3, 3], [433, 0.18, 4.5]], t); }),
  /** Zahnräder legen einen Weg um */
  rad: () => ton(3.0, () => { const a = filter(), b = filter(), c = filter(); let p = 0, k = 0, z = 0; return t => { const h = sin(PI * min(1, t / 3)), f = 4 + 7 * h; p += f / SR; if (p > 1) { p -= 1; k = 1; z++; } k *= 0.9992; const x = p / f; return a((0.4 + 0.6 * rnd()) * exp(-x * 60), z % 2 ? 640 : 520, 5, 'bp') * 3 + klang([[212 + 24 * (z % 3), 0.5, 22], [377, 0.35, 30]], x) + b(rnd(), 90, 1, 'lp') * h * 1.3 + c(saw(t * 37) * 0.4 + rnd() * 0.2, 260, 4, 'bp') * h * 0.4; }; }),
  /** Mitternachtsglocke: groß, leicht verstimmt, langer Schweif */
  glocke: () => ton(6.5, () => { const a = filter(), F = 82, P = [[F, 1.0, 0.42], [F * 2.005, 0.8, 0.6], [F * 2.4, 0.7, 0.75], [F * 2.99, 0.5, 0.95], [F * 4.01, 0.55, 1.2], [F * 5.02, 0.3, 1.9], [F * 6.03, 0.22, 2.6], [F * 8.1, 0.18, 3.8], [F * 10.9, 0.1, 6]]; return t => klang(P, t) * (1 + 0.12 * sin(TAU * 0.9 * t)) + klang([[F * 2.02, 0.35, 0.6]], t) + a(rnd(), 1300, 1.2, 'bp') * exp(-t * 28) * 0.9; }),
  /** Truhe: Deckel knarrt, Münzen klimpern */
  truhe: () => ton(1.5, () => { const a = filter(), b = filter(), M = Array.from({ length: 16 }, () => [0.45 + 0.85 * abs(rnd()), 2300 + 3300 * abs(rnd()), 16 + 18 * abs(rnd())]); let p = 0, k = 0; return t => { p += (22 + 50 * t) / SR; if (p > 1) { p -= 1; k = 1; } k *= 0.98; return a(k * (0.6 + 0.6 * rnd()), 760 + 500 * t, 9, 'bp') * (t < 0.5 ? 1.2 : 0) + b(rnd(), 200, 1, 'lp') * exp(-t * 20) * 1.2 + M.reduce((s, [d, f, q]) => s + (t > d ? sin(TAU * f * (t - d)) * exp(-(t - d) * q) : 0), 0) * 0.2; }; }),
  /** Kette mit Rasseln und Zug */
  kette: () => ton(3.4, () => { const a = filter(), b = filter(), G = Array.from({ length: 40 }, (_, i) => [i * 0.083 + 0.02 * rnd(), 1500 + 1300 * abs(rnd()), 0.4 + 0.6 * abs(rnd())]); return t => { const h = min(1, t * 3) * min(1, (3.4 - t) * 1.6); return h * (G.reduce((s, [d, f, v]) => { const x = t - d; return x > 0 && x < 0.2 ? s + v * (sin(TAU * f * x) + 0.6 * sin(TAU * f * 1.62 * x)) * exp(-x * 46) : s; }, 0) * 0.6 + a(rnd(), 150, 1.2, 'lp') * 0.9 + b(rnd(), 2600, 2, 'bp') * 0.05); }; }),
  /** Rutsche: Reifen quietschen auf glattem Stein */
  rutsche: () => ton(2.4, () => { const a = filter(), b = filter(); let p = 0; return t => { const h = sin(PI * pow(t / 2.4, 0.7)), f = 520 + 260 * t + 30 * sin(t * 31); p += f / SR; return h * (a(rnd(), 700 + 900 * h, 0.9, 'bp') * 0.9 + b(tanh(saw(p) * 2) + 0.4 * rnd(), f * 2, 7, 'bp') * 0.22); }; }),
  /** Die Sense zieht vorbei */
  sense: () => ton(1.3, () => { const a = filter(), b = filter(); return t => { const h = pow(sin(PI * pow(t / 1.3, 0.8)), 2.4); return h * (a(rnd(), 380 + 1500 * h, 1.6, 'bp') * 1.4 + b(rnd(), 3600, 9, 'bp') * 0.25) + klang([[1830, 0.12, 5], [2740, 0.09, 6]], t, 0.55) * h; }; }),
  /** Orgelpfeife auf c mit Anblasgeräusch */
  orgel: () => ton(1.4, () => { const a = filter(), F = 130.8; let v = 0; return t => { v = min(1, t * 16) * min(1, (1.4 - t) * 3.2); let s = 0; for (let k = 1; k < 9; k++) s += sin(TAU * F * k * t * (1 + 0.0006 * k)) / pow(k, k % 2 ? 0.9 : 1.3) + 0.35 * sin(TAU * F * 2 * k * t * 1.002) / (k * 1.4); return v * (s * (1 + 0.05 * sin(TAU * 5.4 * t)) + a(rnd(), 2300, 1.5, 'bp') * (0.12 + exp(-t * 22))); }; }),
};
let summe = 0; const wer = process.argv.slice(2); for (const [n, f] of Object.entries(T)) {
  if (wer.length && !wer.includes(n)) continue; const a = f(), e = new Mp3Encoder(1, SR, n === 'glocke' ? 48 : 56), L = [], q = new Int16Array(a.length).map((_, i) => max(-1, min(1, a[i])) * 32767); for (let i = 0; i < q.length; i += 1152) { const b = e.encodeBuffer(q.subarray(i, i + 1152)); if (b.length) L.push(Buffer.from(b)); } const z = e.flush(); if (z.length) L.push(Buffer.from(z)); const B = Buffer.concat(L); fs.writeFileSync(path.join(out, `k_uhrwerk_${n}.mp3`), B); summe += B.length; let r = 0; for (const v of a) r += v * v; console.log(n, a.length / SR, 's', Math.round(B.length / 1024), 'KB, Pegel', Math.sqrt(r / a.length).toFixed(3));
} console.log('zusammen', Math.round(summe / 1024), 'KB');
