// Eigene Geräusche der Waffen, gerechnet statt aufgenommen: node tools/klang-waffen.mjs [Name …] → assets/ton/w_*.mp3
import fs from 'node:fs'; import path from 'node:path'; import { Mp3Encoder } from '@breezystack/lamejs';
const SR = 22050, out = path.resolve(import.meta.dirname, '../assets/ton'), TAU = Math.PI * 2, { sin, exp, abs, min, max, tanh, round } = Math;
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 * 2 - 1;
/** Filter mit eigenem Gedächtnis: lp, hp oder bp */
const filter = () => { let l = 0, b = 0; return (x, fc, q, art) => { const f = 2 * sin(Math.PI * min(fc, SR * 0.15) / SR); l += f * b; const h = x - l - b / q; b += f * h; return art === 'lp' ? l : art === 'hp' ? h : b; }; };
const ton = (s, mk) => { const f = mk(), n = round(s * SR), a = new Float32Array(n); let m = 0.001; for (let i = 0; i < n; i++) { a[i] = f(i / SR); m = max(m, abs(a[i])); } const e = round(0.02 * SR); for (let i = 0; i < n; i++) a[i] = a[i] / m * min(1, (n - i) / e) * 0.92; return a; };
/** Hüllkurve: setzt bei t0 ein und klingt mit k ab */
const nach = (t, t0, k) => t < t0 ? 0 : exp(-(t - t0) * k);
/** Knall aus Druckstoß, Körper und Hall. tief: Grundton, hell: Schärfe */
const knall = (s, tief, hell, k, hall) => ton(s, () => { const a = filter(), b = filter(), c = filter(), d = filter(); return t => { const r = rnd(), f = tief * (1 + 2.6 * exp(-t * 38)); return tanh(3 * (a(r, hell, 0.7, 'lp') * exp(-t * k) * 1.5 + sin(TAU * f * t) * exp(-t * k * 0.55) * 0.9 + b(rnd(), 3600, 1, 'hp') * exp(-t * 120) * 0.9)) + c(rnd(), hell * 0.32, 0.8, 'lp') * exp(-t * hall) * 0.55 + d(rnd(), 700, 1.4, 'bp') * nach(t, 0.09, hall * 1.4) * 0.3; }; });
/** Metallklang: verstimmte Teiltöne */
const blech = (t, t0, f, k, z = [1, 2.76, 5.4, 8.93]) => t < t0 ? 0 : z.reduce((s, q, i) => s + sin(TAU * f * q * (t - t0)) * exp(-(t - t0) * k * (1 + i * 0.7)) / (1 + i * 0.6), 0);
const T = {
  w_revolver: () => knall(0.62, 92, 5200, 30, 8),
  w_schrot: () => knall(0.95, 58, 3800, 17, 5),
  w_tommy: () => knall(0.24, 120, 4600, 46, 18),
  w_kanone: () => knall(1.15, 42, 2300, 11, 4),
  w_harpune: () => ton(0.62, () => { const a = filter(), b = filter(), c = filter(); return t => a(rnd(), 1500 - 1000 * min(1, t * 3), 0.9, 'bp') * exp(-t * 14) * 1.5 + sin(TAU * (130 + 90 * exp(-t * 26)) * t) * exp(-t * 22) + blech(t, 0.012, 620, 24) * 0.35 + b(rnd(), 2600, 5, 'bp') * (0.5 + 0.5 * sin(TAU * 34 * t)) * nach(t, 0.08, 6) * 0.4 + c(rnd(), 500, 1, 'lp') * exp(-t * 9) * 0.3; }),
  w_armbrust: () => ton(0.5, () => { const a = filter(), b = filter(); return t => sin(TAU * (96 * t + 1.6 * exp(-t * 34)) + 2.6 * sin(TAU * 96 * t) * exp(-t * 16)) * exp(-t * 11) + b(rnd(), 900, 2, 'bp') * exp(-t * 60) * 1.6 + a(rnd(), 3200, 1.2, 'bp') * nach(t, 0.02, 24) * 0.45; }),
  w_nagel: () => ton(0.2, () => { const a = filter(), b = filter(); return t => a(rnd(), 1900, 1.1, 'bp') * exp(-t * 62) * 1.6 + blech(t, 0.004, 1350, 60) * 0.5 + sin(TAU * 150 * t) * exp(-t * 48) * 0.9 + b(rnd(), 4200, 1.2, 'hp') * nach(t, 0.05, 40) * 0.35; }),
  w_saege: () => ton(0.85, () => { const a = filter(); return t => { const f = 520 + 900 * min(1, t * 5) - 420 * t; return (blech(t, 0, f, 3.4, [1, 1.51, 2.32, 3.9]) * (0.7 + 0.3 * sin(TAU * 46 * t)) * 0.5 + a(rnd(), 3400, 1.4, 'bp') * exp(-t * 6) * 0.7) * min(1, t * 60); }; }),
  w_quer: () => ton(0.5, () => { const a = filter(); return t => { const f = 2500 * exp(-t * 2.3) + 420, w = 1 + 0.02 * sin(TAU * 31 * t); return sin(TAU * f * w * t) * exp(-t * 6.5) * min(1, t * 200) * 0.8 + sin(TAU * f * 1.507 * t) * exp(-t * 10) * 0.35 + a(rnd(), 3000, 1, 'hp') * exp(-t * 90) * 1.3; }; }),
  w_huelse: () => ton(0.42, () => t => [[0, 1], [0.09, 0.6], [0.155, 0.4], [0.2, 0.25], [0.232, 0.15]].reduce((s, [z, v], i) => s + blech(t, z, 2350 + i * 130, 44, [1, 1.83, 2.9]) * v, 0)),
  w_mech: () => ton(0.3, () => { const a = filter(), b = filter(); return t => a(rnd(), 2300, 2, 'bp') * (exp(-t * 90) + 1.5 * nach(t, 0.11, 70)) * 1.2 + blech(t, 0, 820, 50) * 0.35 + blech(t, 0.11, 540, 34) * 0.6 + b(rnd(), 300, 1, 'lp') * nach(t, 0.11, 40) * 1.2; }),
  w_spann: () => ton(0.42, () => { const a = filter(); return t => { let s = 0; for (let i = 0; i < 6; i++) { const z = 0.02 + i * 0.05; s += nach(t, z, 130) * (0.6 + i * 0.08); } return a(rnd(), 1700 + 900 * t, 3, 'bp') * s * 1.4 + sin(TAU * (60 + 150 * t) * t * 3) * min(1, t * 6) * (t < 0.32 ? 0.12 : 0) + blech(t, 0.33, 900, 50) * 0.8; }; }),
  w_holz: () => ton(0.42, () => { const a = filter(), b = filter(), c = filter(); return t => a(rnd(), 760, 2.6, 'bp') * exp(-t * 34) * 2 + sin(TAU * 175 * t) * exp(-t * 32) * 0.9 + b(rnd(), 2500, 2.2, 'bp') * (nach(t, 0.018, 60) + 0.6 * nach(t, 0.06, 70) + 0.4 * nach(t, 0.11, 60)) * 0.9 + c(rnd(), 380, 1, 'lp') * exp(-t * 20) * 0.8; }),
  w_fleisch: () => ton(0.46, () => { const a = filter(), b = filter(), c = filter(); return t => a(rnd(), 520 - 700 * min(t, 0.4), 1.2, 'lp') * exp(-t * 19) * 1.9 + sin(TAU * (78 + 60 * exp(-t * 30)) * t) * exp(-t * 20) + b(rnd(), 1500 + 700 * sin(TAU * 17 * t), 4, 'bp') * nach(t, 0.03, 11) * 0.55 + c(rnd(), 2600, 3, 'bp') * (nach(t, 0.075, 60) + nach(t, 0.13, 70)) * 0.4; }),
};
const mp3 = a => { const e = new Mp3Encoder(1, SR, 56), p = Int16Array.from(a, x => round(max(-1, min(1, x)) * 32000)), T = []; for (let i = 0; i < p.length; i += 1152) { const b = e.encodeBuffer(p.subarray(i, i + 1152)); if (b.length) T.push(Buffer.from(b)); } const z = e.flush(); if (z.length) T.push(Buffer.from(z)); return Buffer.concat(T); };
const nur = process.argv.slice(2); let summe = 0; for (const [k, f] of Object.entries(T)) { if (nur.length && !nur.includes(k)) continue; const a = f(), b = mp3(a); let q = 0, laut = 0; for (const x of a) { q += x * x; laut = max(laut, abs(x)); } summe += b.length; fs.writeFileSync(path.join(out, k + '.mp3'), b); console.log(k.padEnd(12), (a.length / SR).toFixed(2) + ' s', (b.length / 1024).toFixed(1) + ' KB', 'Spitze', laut.toFixed(2), 'Mittel', Math.sqrt(q / a.length).toFixed(3), a.some(x => !Number.isFinite(x)) ? 'FEHLER: keine Zahl' : ''); } console.log('zusammen', (summe / 1024).toFixed(1), 'KB');
