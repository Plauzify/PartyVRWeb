// Eigene Hände mit Unterarm, für jede Figur links und rechts. Die Hand selbst kommt aus figuren.mjs, hier entsteht der Arm dazu. Stand 2
import { Form, K, V, T, fingerJoints } from '../modell/figuren.mjs'; import { noise } from '../modell/form.mjs'; import { klecks } from '../modell/model.mjs';
import { Puppe, hand, st, naht, flicken, reif, zotte, linien, schrift, krause, blut, rot } from './figuren.mjs';
const G = Math.PI / 180, F = { bones: 'fore' }, PF = ['palm', 'fore'];
/** Ort neben dem Arm: 0 Grad ist oben (Handrücken), positiv zum Daumen der rechten Hand weg */
const um = (z, w, r = 0.07) => [Math.sin(w * G) * r, Math.cos(w * G) * r, z];
/** Steht für eine runde Oberfläche um den Arm: Linien liegen dort, wo sie gezeichnet werden, und schauen nach außen */
const RUND = { snap: p => [p, V.norm([p[0], p[1], 0])] };
/** Ärmel mit Falten. ab: Beginn hinter dem Gelenk, r: [vorn, hinten], glatt: ruhig unter dem Umschlag */
function aermel(m, tone, stoff, ab, r, o = {}) {
  const f = new Form(0.01).tube([[0, 0, ab, r[0]], [0, 0.001, (ab + 0.25) / 2, (r[0] + r[1]) / 2 - 0.001], [0, 0, 0.25, r[1]]], { n: 5 }), q = o.falt ?? 0.0026;
  f.warp((x, y, z, d) => d + q * Math.sin(z * 130 + x * 50 + noise(x * 20, y * 20, z * 20) * 2.6) * (0.45 + 0.55 * Math.exp(-(((z - ab - (o.glatt ? 0.06 : 0.02)) / 0.045) ** 2))) * (o.glatt ? Math.min(1, Math.max(0, (z - ab - 0.024) / 0.03)) : 1)); m.add(f, { tone, st: stoff + '.unterarm', ...F, h: 0.0042, tris: o.tris ?? 620, sharp: 6 });
  const l = st(tone, { ...F, tone: tone > 0.4 ? T.ink : T.mid }); linien(m, f, [[[um(ab + 0.03, -70), um(ab + 0.042, -20), um(ab + 0.03, 35)], 0.0022], [[um(ab + 0.044, -60), um(ab + 0.056, -10), um(ab + 0.05, 30)], 0.0016], [[um(ab + 0.07, 80), um(ab + 0.076, 35), um(ab + 0.066, -5)], 0.002],
    [[um(ab + 0.1, -80), um(ab + 0.108, -35), um(ab + 0.1, 10)], 0.0021], [[um(ab + 0.122, 60), um(ab + 0.13, 20), um(ab + 0.12, -20)], 0.0018], [[um(ab + 0.05, 200), um(ab + 0.06, 160), um(ab + 0.052, 120)], 0.002], [[um(ab + 0.1, 210), um(ab + 0.112, 175), um(ab + 0.102, 130)], 0.0018]].filter(([P]) => P[1][2] < 0.235), l);
  if (o.naht !== 0) m.stroke(f, [um(ab + 0.01, 100), um(0.15, 96), um(0.24, 100)], 0.0016, { ...l, even: true }); return f;
}
/** Umschlag am Ärmel mit Hemdrand, Knöpfen, losen Fäden */
function umschlag(m, s, z, r, o) {
  m.add(K.lathe([[r - 0.006, 0.004], [r + 0.0045, 0.003], [r + 0.006, 0], [r + 0.0075, -0.034], [r + 0.0045, -0.038], [r - 0.002, -0.036]], 22), { tone: o.tone, st: o.st + '.rund', ...F }, [0, 0, z], [-90, 0, 0]);
  if (o.hemd) { m.add(K.lathe([[r - 0.003, 0.022], [r + 0.001, 0.02], [r + 0.0022, 0.001], [r - 0.004, 0]], 20), { tone: o.hemd, st: 'leinen.rund', ...F }, [0, 0, z], [-90, 0, 0]); m.stroke(RUND, Array.from({ length: 7 }, (_, i) => um(z - 0.0165, -70 + i * 24, r + 0.0022)), 0.0012, { ...st(o.hemd), ...F, even: true }); }
  for (let i = 0; i < (o.zahl ?? 0); i++) { const c = um(z + 0.008 + i * 0.0115, -34 * s, r + 0.0072), n = V.norm([c[0], c[1], 0]); m.add(K.tube([[...c, 0.0052], [...V.add(c, V.mul(n, 0.0028)), 0.0052], [...V.add(c, V.mul(n, 0.0038)), 0.0036]], 9, { n: 0 }), { tone: o.knopf, gloss: 0.8, ...F, line: 0.6 }); }
  for (let i = 0; i < (o.faden ?? 0); i++) { const a = i * 137 + 20, c = um(z + 0.002, a, r + 0.004); zotte(m, c, [0.004 * Math.sin(i * 3), 0.004 * Math.cos(i * 5), -0.012 - 0.008 * Math.abs(noise(i, 3, s))], 0.0011, { tone: o.tone, ...F, line: 0 }); }
}
/** Riemen um den Arm mit Schnalle oben, das freie Ende steht ab */
function riemen(m, s, z, r, tone, o = {}) {
  m.add(K.lathe([[r - 0.003, 0.0075], [r + 0.0022, 0.0068], [r + 0.0022, -0.0068], [r - 0.003, -0.0075]], 20), { tone, st: 'leder.rund', ...F }, [0, 0, z], [-90, 0, 0]);
  const w = o.w ?? 20 * s, a = (x, y, h = 0.004) => V.add(um(z + y, w, r + h), [Math.cos(w * G) * x, -Math.sin(w * G) * x, 0]), E = [[-0.0085, -0.0095], [0.0085, -0.0095], [0.0085, 0.0095], [-0.0085, 0.0095], [-0.0085, -0.0095]];
  m.add(K.tube(E.map(([x, y]) => [...a(x, y), 0.0016]), 5, { n: 0 }), { tone: T.light, gloss: 1, ...F, line: 0.6 }); m.add(K.tube([[...a(-0.0085, 0), 0.0012], [...a(0.009, 0, 0.0052), 0.0012]], 4, { n: 0 }), { tone: T.paper, gloss: 1, ...F, line: 0.5 });
  m.add(K.tube([[...a(0.008, 0, 0.0035), 0.0062], [...a(0.02, 0.001, 0.0035), 0.0062], [...a(0.032, 0.003, 0.003 + (o.steht ?? 0.004)), 0.0035]], 4, { n: 2, flat: [0.24, 1], up: [0, 0, 1] }), { tone, st: 'leder.rund', ...F });
}
const ARM = {
  // Ratte: Frackärmel mit Fischgrat, aufgeplatzter Rand, Flicken auf dem Arm
  handschuh(m, s) {
    m.add(new Form(0.01).tube([[0, 0, -0.004, 0.0205], [0, 0, 0.03, 0.021], [0, 0, 0.07, 0.024]]), { tone: T.grey, st: 'fell.rund', bones: PF, h: 0.004, tris: 150 }); reif(m, [0, 0, 0.006], [0, 0, 1], 0.0235, i => 0.0042 + 0.0006 * Math.sin(i * 2), { tone: T.paper, st: 'strick.rund', bones: PF }, 18, 6);
      reif(m, [0, 0, 0.013], [0, 0, 1], 0.0232, 0.004, { tone: T.light, st: 'strick.rund', bones: PF }, 18, 6);
    const f = aermel(m, T.coal, 'fischgrat', 0.05, [0.029, 0.037], { glatt: 1 }); umschlag(m, s, 0.044, 0.0312, { tone: T.dark, st: 'tuch', hemd: T.paper, knopf: T.light, zahl: 2, faden: 7 }); flicken(m, f, um(0.135, -26 * s), 0.043, 0.048, 0.25 * s, { tone: T.dark, st: 'kordel.flach', ...F });
      naht(m, f, [um(0.115, -84 * s), um(0.145, -76 * s), um(0.17, -86 * s)], 6, 0.0013, { ...st(T.coal), ...F, tone: T.grey, len: 0.004 }); return f;
  },
  // Metzger: nackter Unterarm mit Haaren, Tätowierung, vernähter Schnitt, darüber der hochgekrempelte Ärmel
  haut(m, s) {
    const f = new Form(0.01).tube([[0, 0, -0.006, 0.0215], [0, 0, 0.04, 0.023], [0, 0, 0.12, 0.031], [0, 0, 0.2, 0.034]]); m.add(f, { tone: T.light, st: 'adern.rund', bones: PF, h: 0.004, tris: 620 });
    for (let i = 0; i < 46; i++) { const w = 95 * noise(i * 1.9, 3, 1) - 14 * s, z = 0.02 + 0.13 * Math.abs(noise(i * 2.3, 7, 4)), [q, n] = f.snap(um(z, w), 6); zotte(m, q, [n[0] * 0.003 + 0.003 * noise(i, 1, 1), n[1] * 0.003, -0.009 - 0.004 * noise(i, 4, 4)], 0.0007, { tone: T.ink, bones: 'fore', line: 0 }); }
    const l = { ...st(T.light), ...F, tone: T.dark }; schrift(m, f, 'SALAMI', um(0.118, -42 * s), 0.0125, l, [0, 0, s > 0 ? -1 : 1], [s > 0 ? -1 : 1, 0, 0]); linien(m, f, [[[um(0.076, -42 * s - 22), um(0.118, -42 * s - 26), um(0.16, -42 * s - 22)], 0.0014], [[um(0.076, -42 * s + 22), um(0.118, -42 * s + 26), um(0.16, -42 * s + 22)], 0.0014]], l);
    linien(m, f, [[[um(0.02, 40 * s), um(0.06, 28 * s), um(0.11, 34 * s), um(0.15, 24 * s)], 0.0022], [[um(0.02, -84 * s), um(0.06, -92 * s), um(0.14, -86 * s)], 0.0016], [[um(0.03, 190), um(0.07, 176), um(0.13, 184)], 0.002]], { ...l, tone: T.mid });
      naht(m, f, [um(0.04, 62 * s), um(0.065, 50 * s), um(0.095, 60 * s)], 7, 0.0022, rot({ ...F, len: 0.005, faden: T.ink, x: true }));
    for (const [i, r] of [0.0385, 0.041, 0.0395].entries()) reif(m, [0, 0, 0.182 + i * 0.012], [0, 0, 1], r, k => 0.0072 + 0.001 * noise(k * 0.9, i, 1), { tone: i === 1 ? T.white : T.paper, st: 'nadel.rund', ...F }, 20, 6);
      m.add(K.tube([[0, 0, 0.196, 0.036], [0, 0, 0.204, 0.041], [0, 0.001, 0.222, 0.0445], [0, 0, 0.24, 0.0432], [0, 0, 0.262, 0.0465], [0, 0, 0.285, 0.044]], 18, { n: 2 }), { tone: T.paper, st: 'nadel.unterarm', ...F });
    linien(m, RUND, [[[um(0.212, -70, 0.0438), um(0.219, -30, 0.0455), um(0.214, 15, 0.0445)], 0.0022], [[um(0.232, -100, 0.045), um(0.24, -60, 0.0447), um(0.234, -25, 0.0452)], 0.002]], { ...st(T.paper), ...F }); return f;
  },
  // Doktor: Stulpenhandschuh aus Leder, zwei Riemen, ein Fieberthermometer steckt im Schaft
  leder(m, s) {
    m.add(K.lathe([[0.021, 0.006], [0.0235, 0.002], [0.0265, -0.03], [0.0345, -0.082], [0.0375, -0.088], [0.0365, -0.092], [0.031, -0.088]], 26), { tone: T.coal, gloss: 0.3, st: 'leder.rund', bones: PF }, [0, 0, 0], [-90, 0, 0]); const l = { ...st(T.coal), ...F, tone: T.light };
    for (let i = 0; i < 20; i++) { const a = um(0.0815, i * 18, 0.0355), b = um(0.0875, i * 18 + 4, 0.0385); m.stroke(RUND, [a, b], 0.0014, { ...l, even: true }); } riemen(m, s, 0.026, 0.0262, T.dark, { w: -28 * s }); riemen(m, s, 0.056, 0.0306, T.dark, { w: -16 * s, steht: 0.008 });
    m.add(K.tube([[...um(0.045, -66 * s, 0.0335), 0.0026], [...um(0.128, -62 * s, 0.045), 0.0026]], 6), { tone: T.white, gloss: 1, ...F, line: 0.7 }); m.add(K.tube([[...um(0.128, -62 * s, 0.045), 0.0034], [...um(0.138, -62 * s, 0.0465), 0.0034], [...um(0.142, -62 * s, 0.047), 0.0012]], 7), { tone: T.ink, gloss: 1, ...F, line: 0.6 });
      for (let i = 0; i < 6; i++) m.stroke(RUND, [um(0.094 + i * 0.005, -60 * s, 0.0428 + i * 0.0006), um(0.094 + i * 0.005, -57 * s, 0.0424 + i * 0.0006)], 0.0009, { ...st(T.white), ...F, even: true });
    return aermel(m, T.coal, 'tuch', 0.086, [0.0315, 0.04]);
  },
  // Karl: Elle und Speiche, Sehnenrest, darüber Nadelstreif, Manschette mit Totenkopfknopf
  knochen(m, s) {
    const kn = { tone: T.white, st: 'knochen.rund', bones: 'fore' }; for (const [x, r] of [[0.0095, 0.0078], [-0.0095, 0.0068]]) m.add(K.tube([[x, 0, 0.008, r * 0.7], [x, 0, 0.013, r * 1.15], [x, 0.001, 0.026, r * 0.86], [x * 1.15, 0.003, 0.07, r * 0.72], [x * 1.1, 0, 0.13, r * 0.8]], 9, { n: 3 }), kn);
    m.add(K.tube([[0.002 * s, 0.006, 0.006, 0.0022], [0.005 * s, 0.008, 0.035, 0.0013], [0.003 * s, 0.006, 0.07, 0.0022]], 5), { ...blut, ...F, line: 0.5 }); const f = aermel(m, T.coal, 'nadel', 0.078, [0.029, 0.038], { glatt: 1 }); umschlag(m, s, 0.072, 0.0312, { tone: T.dark, st: 'damast', hemd: T.white, knopf: T.paper, zahl: 3, faden: 4 });
    const c = um(0.0585, -34 * s, 0.0335); m.add(K.ball([0.0052, 0.0052, 0.0056], 9), { tone: T.paper, gloss: 0.7, ...F, line: 0.6 }, c); for (const k of [1, -1]) m.add(K.ball(0.0015, 5), { tone: T.ink, ...F, line: 0 }, V.add(c, [0.0021 * k * Math.cos(34 * G) - 0.0026 * s, 0.0044, -0.001])); return f;
  },
  // Bär: der ganze Arm ist Plüsch, die Naht geht auf, Füllung quillt heraus, eine Sicherheitsnadel hält sie
  kralle(m, s) {
    const f = new Form(0.01).tube([[0, 0, -0.006, 0.0225], [0, 0, 0.05, 0.026], [0, 0, 0.14, 0.033], [0, 0, 0.25, 0.037]]).rough(0.0022, 60); m.add(f, { tone: T.grey, st: 'fell.unterarm', bones: PF, h: 0.0042, tris: 760 }); const l = { ...st(T.grey), ...F };
    for (let i = 0; i < 34; i++) { const w = i * 137, z = 0.012 + (i * 0.0067) % 0.2, [q, n] = f.snap(um(z, w), 6); zotte(m, V.sub(q, V.mul(n, 0.0012)), [n[0] * 0.0045, n[1] * 0.0045, 0.021 + 0.006 * noise(i, 1, 3)], 0.0034, { tone: i % 3 ? T.grey : T.mid, st: 'fell.rund', ...F, line: 0.5 }, 0); }
    naht(m, f, [um(0.0, 70 * s), um(0.09, 62 * s), um(0.24, 72 * s)], 17, 0.0021, { ...l, len: 0.006 }); flicken(m, f, um(0.165, -38 * s), 0.05, 0.056, -0.3, { tone: T.light, st: 'karo.flach', ...F });
    m.stroke(f, [um(0.055, -30 * s), um(0.078, -22 * s), um(0.104, -28 * s)], 0.013, { ...l, tone: T.ink }); for (let i = 0; i < 6; i++) { const [q, n] = f.snap(um(0.062 + i * 0.0075, (-28 + 5 * noise(i, 2, 2)) * s), 6); m.add(K.ball([0.0058, 0.0052, 0.0062], 6), { tone: T.white, ...F, line: 0.6 }, V.add(q, V.mul(n, 0.0012))); }
    const p = z => V.add(f.snap(um(z, -25 * s), 6)[0], [0, 0.007, 0]); m.add(K.tube([[...V.add(p(0.082), [-0.017, 0, 0]), 0.0011], [...V.add(p(0.081), [0, 0.0035, 0]), 0.0011], [...V.add(p(0.082), [0.016, 0, 0]), 0.0011], [...V.add(p(0.0855), [0.02, 0, 0]), 0.0011], [...V.add(p(0.089), [0.016, 0, 0]), 0.0011], [...V.add(p(0.089), [-0.014, 0.001, 0]), 0.0011]], 5, { n: 2 }),
      { tone: T.light, gloss: 1, ...F, line: 0.6 }); m.add(K.ball([0.005, 0.0032, 0.0062], 7), { tone: T.light, gloss: 1, ...F, line: 0.6 }, V.add(p(0.0855), [-0.018, 0, 0])); return f;
  },
  // Clown: Rautenstoff, steife Halskrause am Gelenk, zwei Glöckchen
  clown(m, s) {
    m.add(new Form(0.01).tube([[0, 0, 0, 0.0205], [0, 0, 0.04, 0.022], [0, 0, 0.08, 0.026]]), { tone: T.white, st: 'leder.rund', bones: PF, h: 0.0045, tris: 130 }); const f = aermel(m, T.white, 'raute', 0.05, [0.0305, 0.039]);
    m.at([0, 0, 0.045], [-90, 0, 0], () => { krause(m, [0, 0, 0], 0.027, 0.058, 14, 0.0065, { tone: T.white, st: 'leinen.flach', ...F }); krause(m, [0, -0.011, 0], 0.027, 0.05, 13, 0.0055, { tone: T.paper, st: 'leinen.flach', ...F }); });
    reif(m, [0, 0, 0.0435], [0, 0, 1], 0.0275, 0.0036, { tone: T.ink, ...F }, 18, 5); for (const w of [-38, 30]) { const c = um(0.0395, w * s, 0.035); m.add(K.ball(0.0072, 9), { tone: T.light, gloss: 1, ...F, line: 0.7 }, c); m.stroke(RUND, [V.add(c, [-0.0045, 0.0058, 0]), V.add(c, [0, 0.0074, 0]), V.add(c, [0.0045, 0.0058, 0])], 0.0016, { ...st(T.light), ...F, even: true }); }
    flicken(m, f, um(0.185, -30 * s), 0.044, 0.044, 0.5, { tone: T.dark, st: 'karo.flach', ...F }); return f;
  },
  // Graf: Frack mit Damastaufschlag, Spitzenrand, zerzaustes Fell am Gelenk
  wolf(m, s) {
    m.add(new Form(0.01).tube([[0, 0, -0.006, 0.0205], [0, 0, 0.04, 0.022], [0, 0, 0.09, 0.027]]).rough(0.0015, 60), { tone: T.dark, st: 'fell.rund', bones: PF, h: 0.004, tris: 190 });
      for (let i = 0; i < 22; i++) { const c = um(0.004 + (i % 5) * 0.009, i * 137, 0.0205); zotte(m, c, [c[0] * 0.32, c[1] * 0.32, 0.02 + 0.006 * noise(i, 2, 1)], 0.0042, { tone: i % 2 ? T.coal : T.mid, bones: PF, line: 0.6 }); }
    const f = aermel(m, T.coal, 'fischgrat', 0.078, [0.03, 0.039], { glatt: 1 }); umschlag(m, s, 0.07, 0.0322, { tone: T.grey, st: 'damast', hemd: T.white, knopf: T.white, zahl: 3, faden: 4 });
    for (let i = 0; i < 14; i++) { const w = i * 25.7; m.add(K.tube([[...um(0.054, w, 0.0325), 0.0066], [...um(0.047, w, 0.0345), 0.0056], [...um(0.0425, w, 0.0355), 0.0022]], 5, { n: 0, flat: [1, 0.24], up: V.norm(um(0, w, 1)) }), { tone: T.white, st: 'leinen.rund', ...F, line: 0.6 }); } return f;
  },
  // Glubsch: Zwangsjacke mit Steppnähten, gerissener Riemen, Klinikband, die Binde löst sich
  binde(m, s) {
    const b = new Form(0.01).tube([[0, 0, -0.004, 0.0212], [0, 0, 0.06, 0.0226], [0, 0, 0.1, 0.027]]); m.add(b, { tone: T.paper, st: 'verband.rund', bones: PF, h: 0.004, tris: 280 }); const l = { ...st(T.paper), bones: PF };
      for (let i = 0; i < 5; i++) reif(m, [0, 0, 0.004 + i * 0.0108], V.norm([0.16 * Math.sin(i * 2.1), 0.2 * Math.cos(i * 1.7), 1]), 0.0215 + i * 0.0006, 0.0021, { tone: i % 3 ? T.white : T.paper, st: 'verband.rund', bones: PF, line: 0.5 }, 16, 4);
    m.add(K.tube([[...um(0.02, 70 * s, 0.0225), 0.0062], [...um(0.028, 95 * s, 0.032), 0.0062], [...um(0.034, 128 * s, 0.054), 0.0058], [...um(0.03, 140 * s, 0.082), 0.0046]], 4, { n: 3, flat: [1.1, 0.2], up: [0, 0, 1] }), { tone: T.paper, st: 'verband.rund', ...F });
    m.add(K.lathe([[0.0275, 0.006], [0.0288, 0.0055], [0.029, -0.0055], [0.0278, -0.006]], 20), { tone: T.white, gloss: 0.6, ...F }, [0, 0, 0.066], [-90, 0, 0]); for (let i = 0; i < 7; i++) m.stroke(RUND, [um(0.0625, (-62 + i * 7) * s, 0.0294), um(0.0695, (-62 + i * 7) * s, 0.0294)], i % 3 ? 0.0009 : 0.0018, { ...st(T.white), ...F, even: true });
    const f = aermel(m, T.white, 'stepp', 0.092, [0.033, 0.041], { falt: 0.0034 }); reif(m, [0, 0, 0.092], [0, 0, 1], 0.033, k => 0.0045 + 0.0008 * noise(k, 1, 1), { tone: T.white, st: 'leinen.rund', ...F }, 20, 5); riemen(m, s, 0.122, 0.037, T.mid, { w: -40 * s, steht: 0.012 });
    m.add(K.tube([[...um(0.12, 178, 0.037), 0.0066], [...um(0.126, 178, 0.075), 0.0064], [...um(0.116, 174, 0.118), 0.0056]], 5, { n: 3, flat: [1.2, 0.3], up: [0, 0, 1] }), { tone: T.mid, st: 'leder.rund', ...F }); return f;
  },
};
/** Blut: am Arm [Winkel, z, Größe], auf dem Handrücken [x, z, Größe]. Sparsam und bei jedem woanders */
const BLUT = {
  handschuh: { arm: [[-40, 0.19, 0.013]], hand: [[0.018, -0.052, 0.007]] }, haut: { arm: [[-95, 0.16, 0.011]], hand: [[-0.012, -0.055, 0.009], [0.004, -0.01, 0.006]] }, leder: { arm: [[30, 0.17, 0.012]], hand: [[-0.014, -0.012, 0.006]] }, knochen: { arm: [[-25, 0.15, 0.013]], hand: [] },
  kralle: { arm: [[-78, 0.08, 0.012]], hand: [[0.004, -0.06, 0.01]] }, clown: { arm: [[-55, 0.145, 0.012]], hand: [[0.022, -0.04, 0.008]] }, wolf: { arm: [], hand: [[-0.006, -0.062, 0.01], [0.016, -0.04, 0.006]] }, binde: { arm: [[40, 0.2, 0.013]], hand: [[0.0, -0.03, 0.012]] },
};
const make = (art, S) => () => {
  const s = S === 'R' ? 1 : -1, b = { palm: [null, [0, 0, 0.01], [0, 0, -0.07]], fore: ['palm', [0, 0, 0.02], [0, 0, 0.25]] };
  fingerJoints(s).forEach(([p, q, r], i) => { b[`f${i}0`] = ['palm', p, q]; b[`f${i}1`] = [`f${i}0`, q, r]; });
  const m = new Puppe({ bones: b, size: 0.18, ao: 0.05 }), h = hand(m, s, art, (i, j) => `f${i}${j}`, 'palm', 1.35), a = ARM[art](m, s);
  for (const [w, z, r] of BLUT[art].arm) klecks(m, a, [[um(z, w * s), r]], ['fore']); if (h) for (const [x, z, r] of BLUT[art].hand) klecks(m, h, [[[x * s, 0.03, z], r]], ['palm']); return m;
};
export default Object.fromEntries(Object.keys(ARM).flatMap(art => ['L', 'R'].map(S => [`hand_${art}_${S}`, make(art, S)])));
