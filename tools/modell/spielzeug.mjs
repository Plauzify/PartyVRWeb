// Die Monster aus dem Spielzeugpaket, gebaut mit dem Monsterwerkzeug. Namen, Größen und Trefferstellen wie im Spiel verlangt.
import { Wesen, Form, K, V, T, KIND, TAU, BL, GLUT, cos, sin, abs, min, max, PI, st, zf, zw, klemm, weich, noise, rot, blick, mal, haltung, zahn, gebiss, zunge, faden, tropf, auge, lid, kopfform, hautton, maulwerk, runzeln, adern, naht, wunde, glied, hand, handraum, schuh, tuch, flaeche, haare, rippen, darm, knopf, rumpf, knitter, hals, amKopf, klecks, gurt,
  lappen } from './monster.mjs';
const neu = (size, q, dreiecke, o = {}) => { const m = new Wesen(size, q, o); m.max = dreiecke; return m; };
const lippe = (m, Q, n = 13) => m.stroke(Q.f, Array.from({ length: n }, (_, i) => { const a = i / (n - 1) * TAU; return [cos(a) * (Q.mb + 0.003), Q.mitte[1] + sin(a) * (Q.weit + 0.0035), Q.mitte[2] + 0.02]; }), 0.0042, { ...BL, kindBlood: 1, under: 0.1, even: true, seg: 2 });

// --- Geist: ein Leichentuch, darin ein Totenkopf, der schreit ---
function geist() {
  const m = neu(1.1, 0.4, 1900, { ground: false }), ton = p => T.white * (1 - 0.22 * weich(-0.25, -0.65, p[1])) * (1 - 0.12 * weich(0.1, 0.6, noise(p[0] * 9, p[1] * 7, p[2] * 9)));
  tuch(m, [[0, 0.44, -0.03, 0.03, 0.03], [0, 0.4, -0.045, 0.108, 0.095], [0, 0.29, -0.05, 0.128, 0.1], [0, 0.17, -0.055, 0.12, 0.08], [0, 0.07, -0.03, 0.18, 0.12], [0.02, -0.18, -0.02, 0.165, 0.15], [0.05, -0.45, -0.11, 0.13, 0.12], [0.02, -0.7, -0.24, 0.085, 0.075]], { falten: 7, tief: 0.15, zack: 0.55, nu: 24, nv: 15, mat: { lokal: ton } });
  const g = new Form(0.02).mirror(q => q.tube([[0.11, 0.09, 0.0, 0.055], [0.22, 0.02, 0.1, 0.05], [0.245, 0.1, 0.22, 0.045]])); m.add(g, { lokal: ton, h: 0.02, tris: 420 });
  for (const s of [1, -1]) { tuch(m, [[s * 0.225, 0.05, 0.13, 0.05, 0.05], [s * 0.245, 0.09, 0.21, 0.062, 0.07], [s * 0.25, 0.09, 0.255, 0.07, 0.1]], { falten: 5, tief: 0.2, zack: 0.4, nu: 11, nv: 3, seite: [0, 0.4, 1], mat: { lokal: ton } });
    hand(m, s, [s * 0.248, 0.13, 0.255], handraum([-s * 0.1, 0.42, 0.9], [0, 0.9, -0.42]), { l: 1.5, d: 0.8, s: 0.88, kralle: 0.022, g: [-22, 32, 34], tris: 760 }); }
  m.at([0, 0.288, 0.06], [2, 0, 0], 1.14, () => { const Q = kopfform({ auf: 40, dehn: 0.022, hals: 0, mager: 1.2, nase: 'loch', ohr: false }); m.add(Q.f, { h: 0.0075, tris: 1500, lokal: hautton(Q, T.white) }); for (const [au, y] of [[-1, 0], [1, 0]]) void au, void y;
    m.at(Q.O, () => gebiss(m, { n: 11, w: Q.mb * 0.9, d: 0.034, l: 0.016, auf: -1, spitz: 0.6, wirr: 0.8, fehlt: [2, 7], fleisch: 0, seed: 7 })); m.at(Q.kief([0, -0.076, 0.084]), [40, 0, 0], () => gebiss(m, { n: 10, w: Q.mb * 0.82, d: 0.034, l: 0.015, auf: 1, spitz: 0.6, wirr: 0.8, fehlt: [4], fleisch: 0, seed: 9 }));
    for (const s of [1, -1]) { m.add(K.ball(0.0085, 7), GLUT, [s * 0.033, -0.002, 0.072]); m.stroke(Q.f, [[s * 0.04, -0.02, 0.1], [s * 0.046, -0.045, 0.09], [s * 0.043, -0.075, 0.085]], 0.005, st(T.white)); } m.point('kopf', [0, 0, 0]); });
  // Halstuch aus Ketten: er kommt nicht los
  for (let i = 0; i < 9; i++) { const a = -1.5 + i * 0.375; m.at([sin(a) * 0.172, 0.05 - 0.06 * cos(a), cos(a) * 0.155 + 0.012], [90 * (i % 2), a * 57.3, 70], () => m.add(K.torus(0.021, 0.0055, 8, 4), { tone: T.mid, gloss: 0.5, line: 0.6 })); }
  return m;
}

// --- Zombies für die Menge: höchstens 2.000 Dreiecke, Kopf auf 1,53 m, Körper bei 1,15 und 0,6 ---
const zombie = k => () => {
  const m = neu(1.8, 0.2, 2350), s = k ? -1 : 1, H = haltung({ arm: [0.27, 0.27], bein: [0.42, 0.42], sb: 0.155, sy: 0.1, becken: [[0, 0.87, 0], [0, 0, 0]], brust: [[0.0, 1.24, 0.02], [8, s * 6, s * -4]], kopf: [[0.03 * s, 1.525, 0.055], [2, s * 6, s * -13]], hL: k ? [0.17, 1.1, 0.42] : [0.13, 1.33, 0.52], hR: k ? [-0.13, 1.32, 0.52] : [-0.18, 1.08, 0.4], fL: [0.09, 0.075, 0.0],
    fR: [-0.1, 0.075, 0.12], pL: [1, -0.4, 0], pR: [-1, -0.4, 0] }), c = H.C.xf;
  // Anzugjacke, vorn aufgerissen, darunter Rippen und offener Bauch
  const ja = k ? 0.11 : 0.36, f = new Form(0.03); rumpf(f, H, [0.095, 0.082, 0.09, 0.062], 0.05); const L = c([s * -0.03, -0.1, 0.135]); f.ball(L, [0.09, 0.13, 0.085], { cut: true, k: 0.008 });
    for (const e of [1, -1]) { glied(f, { S: H.b[e].S, E: H.b[e].E, W: V.mix(H.b[e].E, H.b[e].W, 0.86) }, [0.08, 0.06, 0.056], { mager: 0.2 }); f.tube([[...H.a[e].S, 0.057], [...H.a[e].E, 0.046], [...V.mix(H.a[e].E, H.a[e].W, 0.62), 0.05]]); } knitter(f, 0.006, 15);
  const inn = p => Math.hypot((p[0] - L[0]) / 0.097, (p[1] - L[1]) / 0.138, (p[2] - L[2]) / 0.094) < 1; m.add(f, { h: 0.02, tris: 5200, lokal: p => inn(p) ? 0.045 : p[1] < 0.9 ? (k ? 0.34 : 0.1) : abs(p[0] - s * 0.01) < 0.036 - 0.1 * (1.32 - p[1]) * 0.3 && p[2] > 0.05 && p[1] > 1.1 ? T.light : ja });
  m.at(H.C.p, H.C.r, () => { for (let i = 0; i < 4; i++) for (const e of [1, -1]) if (!(i === 2 && e === s)) m.add(K.tube([[e * 0.095, 0.02 - i * 0.042, 0.02, 0.01], [e * 0.072, 0.01 - i * 0.043, 0.078, 0.0115], [e * 0.008, -0.012 - i * 0.043, 0.088, 0.0095]], 4, { n: 1 }), { tone: T.white, line: 0.7 });
    m.add(K.ball([0.07, 0.1, 0.03], 7), { ...BL, line: 0 }, [s * -0.02, -0.09, 0.028]); });
  tuch(m, [[...H.B.xf([0, 0.05, 0]), 0.142, 0.112], [...H.B.xf([0, -0.06, 0]), 0.158, 0.128], [...H.B.xf([0, -0.16, -0.01]), 0.166, 0.135]], { von: PI + 0.45 - s * 0.2, bis: TAU + PI - 0.45 - s * 0.2, falten: 5, tief: 0.06, zack: 0.5, nu: 13, nv: 2, innen: true, mat: { tone: ja * 1.15 } });
    darm(m, [V.add(L, [0, -0.02, -0.02]), V.add(L, [s * -0.04, -0.1, 0.045]), V.add(L, [s * 0.02, -0.18, 0.04]), V.add(L, [s * -0.03, -0.3, 0.03])], 0.021);
  const mu = (e, t) => V.mix(H.a[e].E, H.a[e].W, t), g = new Form(0.012); for (const e of [1, -1]) g.tube([[...mu(e, 0.4), 0.029], [...H.a[e].W, 0.021]]); g.tube([[...c([0, 0.08, -0.01]), 0.052], [...H.H.xf([0, -0.07, -0.03]), 0.041]]); m.add(g, { h: 0.013, tris: 900, tone: T.light });
  for (const e of [1, -1]) { tuch(m, [[...mu(e, 0.42), 0.05, 0.05], [...mu(e, 0.74), 0.056, 0.056]], { zack: 0.6, falten: 4, nu: 9, nv: 2, seite: [0, 0.3, 1], mat: { tone: ja } }); hand(m, e, H.a[e].W, handraum([-e * 0.05, e === s ? 0.12 : -0.22, 1], [0, 1, 0.1]), { l: 1.25, kralle: 0.012, g: [2, 24, 26], tris: 1500, ton: T.light }); schuh(m, e, H.b[e].W, [0, e * 9, 0], { s: 1.05 }); }
  klecks(m, f, [[c([s * 0.05, 0.02, 0.3]), 0.07], [[s * -0.07, 0.72, 0.3], 0.06]]); if (!k) m.stroke(f, [c([0.004, 0.12, 0.2]), c([0.012, 0.04, 0.2]), c([0.03, -0.03, 0.2])], 0.026, { tone: 0.06, under: T.light, lift: 0.005 });
  amKopf(m, H, 1.12, () => {
    const Q = kopfform({ auf: k ? 22 : 30, dehn: 0.01, hals: 0, mager: 1, nase: k ? undefined : 'loch' }); m.add(Q.f, { h: 0.0095, tris: 4200, lokal: hautton(Q, T.light) }); m.at(Q.O, () => gebiss(m, { n: 7, w: Q.mb * 0.9, d: 0.034, l: 0.015, auf: -1, spitz: 0.4, wirr: 0.6, fehlt: [k ? 4 : 1], seed: 11 + k }));
      m.at(Q.kief([0, -0.076, 0.084]), [k ? 22 : 30, 0, 0], () => gebiss(m, { n: 6, w: Q.mb * 0.82, d: 0.034, l: 0.013, auf: 1, spitz: 0.4, wirr: 0.6, fehlt: [2], seed: 14 + k }));
    for (const e of [1, -1]) m.add(K.ball(0.0078, 6), GLUT, [e * 0.033, -0.002, 0.077]); klecks(m, Q.f, [[[0.02, -0.105, 0.1], 0.034], [[-0.05, 0.05, 0.09], 0.028]]);
    if (k) { m.at([-0.006, 0.098, -0.02], [-9, 0, 9], () => { m.add(K.lathe([[0.086, 0], [0.142, -0.004], [0.142, 0.003], [0.084, 0.012], [0.079, 0.07], [0.09, 0.135], [0, 0.139]], 13), { tone: 0.07, gloss: 0.3 }); m.add(K.torus(0.083, 0.0075, 12, 3), { tone: T.mid, line: 0.5 }, [0, 0.022, 0]); });
      } else haare(m, { n: 60, l: 0.085, dicke: 0.0085, wo: i => [i * 2.4, zw(i, 0.15, 0.85, 2)], wirr: 1.6 });
  }); return m;
};

// --- Köpfe zum Draufhauen: 0 Leiche, 1 mit Helm, 2 Engelchen ---
const kopf = k => () => {
  const m = neu(0.5, 0.55, k === 2 ? 2900 : 2300, { ground: false }); m.zonen = [[[0, 0, 0], 0.22]];
  const n = new Form(0.02).cone([0, -0.1, -0.03], [0, -0.4, -0.02], 0.052, 0.066).mirror(q => q.tube([[0.03, -0.12, 0.0, 0.014], [0.022, -0.34, 0.05, 0.013]])); m.add(n, { h: 0.014, tris: 420, tone: k === 2 ? T.white : T.light }); klecks(m, n, [[[0.03, -0.27, 0.1], 0.045], [[-0.04, -0.2, 0.08], 0.03]]);
  if (k === 2) return engel(m);
  m.at([0, -0.005, 0], [0, 0, 0], 1.32, () => {
    const Q = kopfform({ auf: k ? 14 : 30, dehn: k ? 0 : 0.014, hals: 0, mager: 0.95, nase: k ? undefined : 'loch', falten: 1 }); m.add(Q.f, { h: 0.0075, tris: 2600, lokal: hautton(Q, k ? T.light : T.paper) }); m.at(Q.O, () => gebiss(m, { n: 9, w: Q.mb * 0.92, d: 0.034, l: 0.0135, auf: -1, spitz: 0.3, wirr: 0.7, fehlt: [k ? 6 : 3], seed: 21 + k }));
      m.at(Q.kief([0, -0.076, 0.084]), [k ? 14 : 30, 0, 0], () => gebiss(m, { n: 8, w: Q.mb * 0.84, d: 0.034, l: 0.0125, auf: 1, spitz: 0.3, wirr: 0.7, fehlt: [4], seed: 25 + k }));
    if (k) { for (const e of [1, -1]) m.add(K.ball(0.0075, 7), GLUT, [e * 0.033, -0.002, 0.078]); const st0 = { tone: T.light, gloss: 0.9 }; m.add(K.lathe([[0.108, -0.004], [0.112, 0.0], [0.11, 0.03], [0.09, 0.078], [0.045, 0.108], [0, 0.114]], 20), st0, [0, 0.022, -0.014]); m.add(K.torus(0.111, 0.0065, 20, 5), { tone: T.grey, gloss: 0.8 }, [0, 0.022, -0.014]);
      m.add(K.box(0.019, 0.085, 0.007, 0.003), st0, [0, -0.008, 0.102], [-4, 0, 0]); m.add(K.lathe([[0.016, 0], [0.012, 0.012], [0, 0.09]], 8), st0, [0, 0.13, -0.014]); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.35; m.add(K.ball(0.0055, 6), { tone: T.mid, gloss: 0.8, line: 0.5 }, [sin(a) * 0.113, 0.034, -0.014 + cos(a) * 0.113]);
      } m.stroke(null, [[-0.05, 0.09, 0.069], [-0.034, 0.066, 0.089], [-0.043, 0.05, 0.095]], 0.005, { n: [0, 0.4, 0.9], under: T.light }); for (const e of [1, -1]) flaeche(m, (u, v) => { const a = e * (1.0 + u * 0.75), r = 0.108; return [sin(a) * r, 0.02 - v * (0.1 - 0.03 * u), -0.014 + cos(a) * r]; }, 4, 2, { innen: true, wende: e < 0, mat: { tone: T.grey, gloss: 0.8 } });
      wunde(m, Q.f, [-0.05, -0.05, 0.085], 0.014, 0.022, { lauf: 2 }); }
    else { m.at([0.033, -0.001, 0.071], () => { auge(m, 0.0188, { iris: 0.42, pupille: 0.13 }); lid(m, 0.0203, 30, 72, { tone: T.light }, -10); }); m.add(K.ball(0.0075, 7), GLUT, [-0.033, -0.002, 0.077]); zunge(m, [[0, -0.08, 0.03, 0.013], [0.004, -0.085, 0.09, 0.0125], [0.014, -0.115, 0.125, 0.01], [0.018, -0.15, 0.12, 0.003]]); runzeln(m, Q, T.paper);
      wunde(m, Q.f, [-0.045, 0.07, 0.07], 0.022, 0.018, { lauf: 3 }); haare(m, { n: 34, l: 0.07, dicke: 0.0042, wo: i => [i * 2.4, zw(i, 0.2, 0.9, 2)], wirr: 1.7 }); klecks(m, Q.f, [[[0.03, -0.1, 0.1], 0.03]]); }
    m.point('maul', Q.mitte);
  }); return m;
};
// Putte mit leerem Blick: Porzellan, ein Riss, schwarze Tränen. Der Ring bleibt das Zeichen
function engel(m) {
  const f = new Form(0.03).ball([0, 0.02, -0.01], [0.128, 0.135, 0.128]).ball([0, -0.055, 0.035], [0.1, 0.075, 0.09]).mirror(q => q.ball([0.066, -0.06, 0.075], [0.046, 0.042, 0.038], { k: 0.024 }).ball([0.128, -0.01, -0.01], [0.014, 0.034, 0.024], { k: 0.01 }).ball([0.049, 0.012, 0.128], [0.028, 0.021, 0.035], { cut: true, k: 0.01 })).ball([0, -0.028, 0.13], [0.016, 0.014, 0.016],
    { k: 0.01 }).ball([0, -0.115, 0.06], [0.032, 0.022, 0.03], { k: 0.02 }); m.add(f, { h: 0.0085, tris: 3200, lokal: p => T.white * (0.06 + 0.94 * weich(0.021, 0.041, Math.hypot(abs(p[0]) - 0.049, p[1] - 0.012, (p[2] - 0.115) * 0.6))) });
  for (const s of [1, -1]) { m.at([s * 0.049, 0.012, 0.094], () => { m.add(K.ball(0.0225, 12), { tone: T.white, gloss: 1, line: 0.7 }); m.add(K.ball([0.0045, 0.0045, 0.002], 7), { tone: T.ink, line: 0 }, [0, 0, 0.022]); lid(m, 0.0248, 40, 80, { tone: T.light }, s * -6); });
    for (const [x, l] of [[0.04, 0.06], [0.055, 0.085]]) m.stroke(f, [[s * x, -0.008, 0.2], [s * (x + 0.003), -0.008 - l * 0.5, 0.2], [s * x, -0.008 - l, 0.2]], 0.005, st(T.white)); m.stroke(f, [[s * 0.026, 0.044, 0.2], [s * 0.05, 0.053, 0.2], [s * 0.076, 0.04, 0.2]], 0.005, st(T.white));
    flaeche(m, (u, v) => { const z = Math.round(u * 6) / 6, l = 0.055 + 0.13 * sin(0.4 + z * 2.1); return [s * (0.07 + u * 0.19), -0.15 + 0.1 * sin(u * 2.4) - v * l * (1 - 0.12 * (Math.round(u * 12) % 2)), -0.075 - u * 0.045 - 0.02 * v]; }, 12, 3, { innen: true, wende: s < 0, dick: 0.009, mat: { tone: T.white } });
      for (let i = 1; i < 6; i++) m.stroke(null, [[s * (0.07 + i * 0.032), -0.165 + 0.1 * sin(i * 0.4), -0.07 - i * 0.0075], [s * (0.074 + i * 0.032), -0.2 + 0.07 * sin(i * 0.4) - 0.05 * sin(0.4 + i * 0.35), -0.08 - i * 0.0075]], 0.005, { n: [0, 0, 1], tone: T.grey, under: T.white }); }
  m.stroke(f, [[-0.026, -0.078, 0.2], [0, -0.088, 0.2], [0.026, -0.078, 0.2]], 0.0065, st(T.white)); m.stroke(f, [[0.02, 0.15, 0.1], [0.034, 0.105, 0.14], [0.02, 0.075, 0.15], [0.036, 0.045, 0.15]], 0.0048, st(T.white, { seg: 1 })); m.stroke(f, [[0.02, 0.075, 0.15], [-0.01, 0.062, 0.15]], 0.004, st(T.white));
  for (let i = 0; i < 13; i++) { const a = i * 2.4 + 0.5, y = 0.06 + 0.095 * zf(i, 2), r = 0.13 * Math.sqrt(max(0.08, 1 - ((y - 0.02) / 0.15) ** 2)); if (cos(a) * r > 0.05 && y < 0.11) continue;
    m.at([sin(a) * r, y, -0.012 + cos(a) * r], blick([sin(a), 0.4, cos(a)]), () => { m.add(K.ball([0.031, 0.031, 0.022], 8), { tone: T.light, line: 0.7 }); m.add(K.torus(0.015, 0.0045, 9, 4), { tone: T.paper, line: 0.4 }, [0, 0, 0.018], [90, 0, 0]); }); }
  m.add(K.torus(0.09, 0.011, 22, 6), { tone: T.white, kind: KIND.glow }, [0, 0.24, 0], [8, 0, 0]); return m;
}

// --- Die große Puppe: Körper 3,45 m hoch, der Kopf ist ein eigenes Modell und dreht sich ---
function sie() {
  const m = neu(5, 0.95, 7900, { ground: true }); m.zonen = [[[0, 2.9, 0.2], 0.6], [[0, 2.15, 0.45], 0.75]];
  const stoff = p => 0.12 + 0.05 * noise(p[0] * 2.4, p[1] * 2, p[2] * 2.4), kl = tuch(m, [[0, 2.55, 0, 0.4, 0.34], [0, 2.35, 0, 0.47, 0.42], [0, 1.6, 0, 0.82, 0.78], [0, 0.95, 0, 1.15, 1.1], [0, 0.46, 0, 1.36, 1.32]], { falten: 13, tief: 0.09, zack: 0.1, nu: 78, nv: 14, mat: { lokal: stoff } });
  for (const [y0, y1, r0, r1] of [[0.66, 0.3, 1.27, 1.42], [1.28, 1.0, 1.0, 1.17]]) tuch(m, [[0, y0, 0, r0, r0 * 0.965], [0, (y0 + y1) / 2, 0, (r0 + r1) / 2 + 0.05, (r0 + r1) * 0.4825 + 0.05], [0, y1, 0, r1 + 0.03, r1 * 0.965 + 0.03]], { falten: 26, tief: 0.05, zack: 0.4, knitter: 0.01, seed: 4 + y0, nu: 88, nv: 3, innen: true, dick: 0.012, mat: { tone: T.paper } });
  // Mieder: geschnürt, die Naht darunter ist frisch
  const f = new Form(0.1).tube([[0, 2.3, 0, 0.37], [0, 2.62, 0, 0.33], [0, 2.95, 0.02, 0.38], [0, 3.2, 0, 0.3]], { n: 5 }).tube([[0, 3.2, 0, 0.17], [0, 3.46, 0, 0.13]], { k: 0.06 }).mirror(q => q.ball([0.36, 3.12, 0], [0.17, 0.15, 0.16], { k: 0.1 })); f.warp((x, y, z, d) => abs(d) > 0.08 ? d : d + 0.008 * noise(x * 5, y * 5, z * 5));
    m.add(f, { h: 0.045, tris: 1100, lokal: p => p[1] > 3.24 ? T.white : stoff(p) });
  gurt(m, f, [0, 2.4, 0], [0, 0, 0], 0.5, 0.5, 0.05, { tone: T.white }, [1.4, 0.5]); for (let i = 0; i < 6; i++) { const y = 2.52 + i * 0.095; m.stroke(f, [[-0.1, y, 0.6], [0.1, y + 0.075, 0.6]], 0.02, st(0.12, { tone: T.paper, even: true, lift: 0.012 })); m.stroke(f, [[0.1, y, 0.6], [-0.1, y + 0.075, 0.6]], 0.02, st(0.12, { tone: T.paper, even: true, lift: 0.01 }));
    for (const s of [1, -1]) { const [p, n] = f.snap([s * 0.112, y, 0.6]); m.at(p, blick(n), () => m.add(K.torus(0.018, 0.006, 9, 4), { tone: T.light, gloss: 0.8, line: 0.5 }, [0, 0, 0.004], [90, 0, 0])); } }
  // Kragen aus Spitze und eine Halskette aus Kinderzähnen
  flaeche(m, (u, v) => { const a = u * TAU, r = 0.17 + v * 0.26, w = 0.035 * abs(sin(a * 9)) * v; return [sin(a) * (r + w), 3.4 - 0.05 * v - 0.17 * v * v, cos(a) * (r + w) * 0.9]; }, 72, 3, { zu: true, innen: true, dick: 0.012, mat: { tone: T.white } });
    for (let i = 0; i < 15; i++) { const a = -1.15 + i * 0.164, [p, n] = f.snap([sin(a) * 0.4, 3.12 - 0.22 * cos(a), 0.45]); m.at(V.add(p, V.mul(n, 0.02)), mal(blick(n), rot([180, 0, 0])), 3.2, () => m.add(zahn(0.014, 0.01, zw(i, 0.014, 0.026), 0.3), { tone: T.white, gloss: 0.4 })); }
  // Arme aus Porzellan mit Kugelgelenken, die Finger viel zu lang
  for (const s of [1, -1]) { const S = [s * 0.44, 3.08, 0], E = [s * 0.74, 2.6, 0.06], W = [s * 0.5, 2.25, 0.42], d = V.norm(V.sub(W, E)), a = new Form(0.03).tube([[...S, 0.09], [...V.mix(S, E, 0.5), 0.082], [...V.mix(S, E, 0.9), 0.062]]).tube([[...V.mix(E, W, 0.1), 0.062], [...V.mix(E, W, 0.45), 0.068], [...V.mix(E, W, 0.92), 0.043]]);
    m.add(a, { h: 0.03, tris: 520, tone: T.white, gloss: 0.4 }); for (const [p, r] of [[E, 0.078], [W, 0.056]]) m.add(K.ball(r, 12), { tone: T.light, gloss: 0.6 }, p); tuch(m, [[...V.mix(S, E, -0.35), 0.06, 0.06], [...V.mix(S, E, 0.05), 0.2, 0.2], [...V.mix(S, E, 0.42), 0.17, 0.17], [...V.mix(S, E, 0.52), 0.105, 0.105], [...V.mix(S, E, 0.68), 0.15, 0.15]],
    { falten: 9, tief: 0.12, zack: 0.12, nu: 26, nv: 9, seite: [0, 0.3, 1], mat: { lokal: stoff } }); m.stroke(a, [V.add(V.mix(E, W, 0.25), [0, 0.08, 0.05]), V.add(V.mix(E, W, 0.45), [0.02, 0.08, 0.05]), V.add(V.mix(E, W, 0.6), [-0.01, 0.08, 0.05])], 0.01, st(T.white, { seg: 1 }));
    hand(m, s, W, handraum(V.norm([d[0] * 0.7, -0.55, 0.55]), [s * 0.4, 0.5, 0.8]), { s: 2.7, l: 1.6, d: 0.8, kralle: 0.03, g: [4, 28, 30], tris: 1100, ton: T.white }); for (const [t, l] of [[0.1, 0.24], [0.22, 0.4]]) tropf(m, V.add(W, V.mul(V.norm([d[0] * 0.7, -0.55, 0.55]), 0.24 + t * 1.2)), l, 0.013); }
  // Beine, Söckchen, Lackschuhe
  for (const s of [1, -1]) { m.add(K.lathe([[0.07, 0], [0.074, 0.12], [0.1, 0.45], [0.1, 0.62]], 14), { tone: T.white, gloss: 0.4 }, [s * 0.3, 0.12, 0]); m.add(K.lathe([[0.085, 0], [0.09, 0.09], [0.108, 0.1], [0.112, 0.15], [0.085, 0.16]], 18), { tone: T.paper }, [s * 0.3, 0.13, 0]);
    const sch = new Form(0.03).ball([s * 0.3, 0.075, 0.13], [0.125, 0.085, 0.235]).ball([s * 0.3, 0.1, -0.03], [0.1, 0.1, 0.12]).box([0, -0.1, 0], [1, 0.1, 1], 0, { cut: true, k: 0.004 }); m.add(sch, { tone: T.ink, gloss: 1, h: 0.03, tris: 300 });
    m.stroke(sch, [[s * 0.3 - 0.12, 0.14, 0.03], [s * 0.3, 0.25, 0.05], [s * 0.3 + 0.12, 0.14, 0.03]], 0.035, st(0.05, { tone: T.dark, even: true, lift: 0.012 })); }
  // Am Rock halten sich Kinderhände fest, eine Naht geht quer über den Bauch
  naht(m, kl, [[-0.42, 2.0, 0.9], [-0.05, 1.86, 1], [0.38, 2.02, 0.9]], 0.022, 0.06, 13, { blut: 1, u: 0.12, faden: T.paper, dick: 0.007 }); [[-0.62, 0.92, 28], [0.55, 1.42, -22], [0.86, 0.86, -50],
    [-0.2, 1.36, 8]].forEach(([x, y, w], i) => { const [p, n] = kl.snap([x, y, 1.4]); m.at(V.add(p, V.mul(n, 0.02)), mal(blick(n), rot([-96, 0, w])), 1.25, () => hand(m, i % 2 ? 1 : -1, [0, 0, 0], handraum([0, 0, 1], [0, 1, 0]), { l: 0.95, g: [6, 34, 30], tris: 340, ton: T.light })); });
  klecks(m, kl, [[[0.2, 2.25, 0.8], 0.17], [[-0.3, 1.75, 1.0], 0.24], [[0.5, 1.15, 1.3], 0.28], [[-0.75, 1.3, 1.2], 0.2]]); klecks(m, f, [[[0.1, 2.95, 0.6], 0.16], [[-0.14, 2.7, 0.6], 0.12]]); return m;
}
function siekopf() {
  const m = neu(2, 0.95, 7900, { ground: false }); m.zonen = [[[0, 0.5, 0.3], 0.62]];
  m.at([0, 0.5, 0], [0, 0, 0], 4.3, () => {
    // Porzellangesicht einer Puppe, der Unterkiefer ist abgesetzt, ein Stück Stirn fehlt
    const f = new Form(0.03).ball([0, 0.018, -0.006], [0.116, 0.126, 0.114]).ball([0, -0.045, 0.024], [0.088, 0.07, 0.078]).mirror(q => q.ball([0.053, -0.044, 0.06], [0.036, 0.032, 0.032], { k: 0.022 }).ball([0.043, 0.008, 0.112], [0.0265, 0.0225, 0.036], { cut: true, k: 0.008 })).ball([0, -0.022, 0.108], [0.0125, 0.012, 0.012], { k: 0.01 }).ball([0, -0.098, 0.055],
      [0.026, 0.02, 0.026], { k: 0.02 }).ball([0, -0.064, 0.115], [0.044, 0.017, 0.045], { cut: true, k: 0.004 });
    const LO = [0.062, 0.082, 0.085], loch = p => Math.hypot((p[0] - LO[0]) / 0.034, (p[1] - LO[1]) / 0.028, (p[2] - LO[2]) / 0.05) - 0.16 * noise(p[0] * 90, p[1] * 90, 4); f.ball(LO, [0.031, 0.026, 0.046], { cut: true, k: 0.002 }); const maul = p => Math.hypot(p[0] / 0.0455, (p[1] + 0.064) / 0.0185, (p[2] - 0.115) / 0.047) < 1.03;
    m.add(f, { gloss: 0.5, h: 0.0068, tris: 3000, lokal: p => maul(p) || loch(p) < 1 ? 0.03 : T.white * (0.12 + 0.88 * weich(0.02, 0.038, Math.hypot(abs(p[0]) - 0.043, p[1] - 0.008, (p[2] - 0.095) * 0.65))) * (1 - 0.3 * weich(0.026, 0.0, Math.hypot(abs(p[0]) - 0.06, p[1] + 0.042))) });
    m.at([0, -0.051, 0.093], () => gebiss(m, { n: 15, w: 0.041, d: 0.034, l: 0.017, auf: -1, spitz: 0.85, wirr: 0.45, seed: 71 })); m.at([0, -0.079, 0.09], () => gebiss(m, { n: 14, w: 0.039, d: 0.034, l: 0.0155, auf: 1, spitz: 0.85, wirr: 0.45, seed: 75 }));
      for (const s of [1, -1]) { m.stroke(f, [[s * 0.036, -0.074, 0.11], [s * 0.037, -0.095, 0.1], [s * 0.034, -0.12, 0.06]], 0.0034, st(T.white, { even: true })); m.stroke(f, [[s * 0.042, -0.06, 0.1], [s * 0.06, -0.044, 0.1], [s * 0.074, -0.022, 0.085]], 0.0036, { ...BL, kindBlood: 1, under: 0.1 }); }
    // Augen: starr, leuchtend, einzelne Wimpern
    for (const s of [1, -1]) { m.at([s * 0.043, 0.008, 0.084], [0, s * 9, 0], () => { m.add(K.ball(0.0232, 20), { ...GLUT }); m.add(K.ball([0.0088, 0.0088, 0.004], 14), { tone: T.ink, line: 0 }, [0, -0.001, 0.0212]); lid(m, 0.0254, 38, 82, { tone: T.white, gloss: 0.5 }, s * -10); lid(m, 0.025, -80, -46, { tone: T.white, gloss: 0.5 }, 0);
      for (let i = 0; i < 7; i++) { const a = -0.95 + i * 0.317, o = [sin(a) * 0.0205, 0.0158 - 0.004 * abs(a), 0.0145 * cos(a) + 0.0035]; m.add(K.tube([[...o, 0.0014], [o[0] * 1.35, o[1] + 0.0085, o[2] + 0.008, 0.0011], [o[0] * 1.6, o[1] + 0.017, o[2] + 0.009, 0.0002]], 4, { n: 1 }), { tone: T.ink, line: 0.3 }); } });
      m.stroke(f, [[s * 0.017, 0.04, 0.14], [s * 0.04, 0.05, 0.13], [s * 0.069, 0.036, 0.11]], 0.0042, st(T.white)); for (const [x, l, w] of [[0.034, 0.07, 0.007], [0.047, 0.045, 0.005], [0.055, 0.085, 0.0055]]) m.stroke(f, [[s * x, -0.013, 0.13], [s * (x + 0.003), -0.013 - l * 0.5, 0.13], [s * x, -0.013 - l, 0.12]], w, { ...BL, under: T.ink, kindBlood: 1 }); }
    // Sprünge im Porzellan, aus dem Loch schaut ein drittes Auge
    for (const P of [[[0.045, 0.065, 0.13], [0.028, 0.05, 0.13], [0.03, 0.03, 0.13], [0.012, 0.012, 0.13]], [[0.05, 0.1, 0.1], [0.02, 0.104, 0.12], [0.004, 0.09, 0.13], [-0.02, 0.096, 0.12]], [[0.085, 0.066, 0.09], [0.096, 0.04, 0.07], [0.092, 0.014, 0.075], [0.102, -0.01, 0.05]], [[-0.09, -0.02, 0.07], [-0.075, -0.045, 0.09], [-0.082, -0.066, 0.07]],
      [[0.028, 0.05, 0.13], [0.012, 0.055, 0.13]]]) m.stroke(f, P, 0.0034, st(T.white, { seg: 1 })); m.at([0.06, 0.078, 0.068], blick([0.12, 0.05, 1]), () => auge(m, 0.0145, { iris: 0.45, pupille: 0.12 }));
    // Haar: glatt gescheitelt, zwei schwere Zöpfe mit Schleifen, Spitzenband
    const h = new Form(0.02).ball([0, 0.034, -0.016], [0.13, 0.13, 0.126]).ball([0, -0.018, 0.1], [0.098, 0.115, 0.095], { cut: true, k: 0.012 }).ball([LO[0], LO[1], 0.12], [0.034, 0.03, 0.05], { cut: true, k: 0.004 }).box([0, -0.15, 0], [0.3, 0.1, 0.3], 0, { cut: true, k: 0.02 }).box([0, 0.16, 0.0], [0.0025, 0.03, 0.12], 0, { cut: true, k: 0.008 });
      h.warp((x, y, z, d) => abs(d) > 0.014 ? d : d + 0.0026 * sin(Math.atan2(abs(x) + 0.02, y + 0.1) * 60 + z * 20)); m.add(h, { tone: 0.05, gloss: 0.35, h: 0.0095, tris: 1300 });
    for (const s of [1, -1]) { const p0 = [s * 0.128, -0.012, -0.03]; for (let i = 0; i < 9; i++) { const y = i * 0.0265, r = 0.0265 - i * 0.0014; for (const e of [1, -1]) m.add(K.ball([r * 0.72, r * 0.62, r * 0.7], 9), { tone: 0.05, gloss: 0.35, line: 0.8 }, [p0[0] + s * 0.012 * sin(i * 0.5) + e * r * 0.42, p0[1] - y - (e > 0 ? 0.012 : 0), p0[2] + 0.012 * sin(i * 0.4)],
      [0, 0, e * 32]); } m.add(K.tube([[p0[0] + s * 0.004, p0[1] - 0.235, p0[2] - 0.004, 0.014], [p0[0] + s * 0.008, p0[1] - 0.285, p0[2] + 0.008, 0.001]], 7, { n: 2 }), { tone: 0.05 });
      for (const [y, sc] of [[0.006, 1], [-0.226, 0.7]]) for (const e of [1, -1]) m.add(new Form(0.004).ball([e * 0.022 * sc, 0.004, 0.022], [0.021 * sc, 0.0145 * sc, 0.007], { rot: [0, 0, e * 20] }).ball([0, 0, 0.023], [0.007 * sc, 0.008 * sc, 0.008]).cone([e * 0.004, -0.004, 0.02], [e * 0.018 * sc, -0.038 * sc, 0.024], 0.004, 0.0065), { tone: T.white, h: 0.0065, tris: 130 },
      [p0[0] + s * 0.004, p0[1] + y, p0[2]], [0, s * 38, 0]); }
    flaeche(m, (u, v) => { const a = -1.45 + u * 2.9, r = 0.1335 + 0.007 * v, w = 0.008 * abs(sin(u * 44)) * v; return [sin(a) * r, 0.034 + cos(a) * (r + w), 0.028 - 0.02 * v + 0.034 * v * v]; }, 60, 2, { innen: true, dick: 0.003, mat: { tone: T.white } }); klecks(m, f, [[[0.01, -0.09, 0.13], 0.03], [[-0.05, 0.075, 0.11], 0.022], [[-0.068, -0.02, 0.1], 0.02]]);
      for (const [x, l] of [[-0.026, 0.04], [0.004, 0.065], [0.024, 0.03]]) tropf(m, [x, -0.112, 0.074], l, 0.0028); m.point('maul', [0, -0.064, 0.1]);
  }); return m;
}

// --- Die Bestie am anderen Ende des Taus: das Seil läuft auf 0,25 m Höhe ins Maul ---
function bestie() {
  const m = neu(1.8, 0.95, 7900, { ground: false }), f = new Form(0.05).ball([0, 0.08, -0.08], [0.84, 0.74, 0.58]).ball([0, -0.38, 0.22], [0.68, 0.36, 0.4]).ball([0, 0.38, 0.2], [0.6, 0.3, 0.4]); m.zonen = [[[0, 0, 0.4], 0.85]];
  f.mirror(q => q.ball([0.3, 0.52, 0.42], [0.2, 0.1, 0.13], { rot: [0, 0, -18], k: 0.08 }).ball([0.66, 0.02, 0.26], [0.14, 0.24, 0.18], { k: 0.09 }).ball([0.31, 0.4, 0.6], [0.135, 0.11, 0.17], { cut: true, k: 0.04 })).ball([0, -0.06, 0.62], [0.55, 0.31, 0.46], { cut: true, k: 0.03 }).ball([0, 0.0, 0.2], [0.36, 0.2, 0.34], { cut: true, k: 0.05 });
    f.mirror(q => q.ball([0.055, 0.3, 0.62], [0.035, 0.028, 0.06], { cut: true, k: 0.02 }));
  const drin = p => Math.hypot(p[0] / 0.56, (p[1] + 0.06) / 0.32, (p[2] - 0.62) / 0.47) < 1.03 || Math.hypot(p[0] / 0.37, p[1] / 0.21, (p[2] - 0.2) / 0.35) < 1.04; f.warp((x, y, z, d) => abs(d) > 0.08 ? d : d + 0.018 * noise(x * 6, y * 6, z * 6) + 0.012 * sin(12 * y + 9 * noise(x * 2.5, y * 2.5, z * 2.5)) * weich(0.2, -0.2, z) - 0.02 * weich(0.72, 0.95,
    1 - abs(noise(x * 4 + 2, y * 4, z * 4)))); m.add(f, { gloss: 0.25, h: 0.044, tris: 3000, lokal: p => drin(p) ? 0.02 : 0.15 + 0.09 * noise(p[0] * 4, p[1] * 4, p[2] * 4) });
  // Zahnkränze: oben und unten je zwei Reihen, dazu Hauer
  const reihe = (y, z0, w, n, l, auf, r) => { m.add(K.tube(Array.from({ length: 9 }, (_, i) => { const x = (i / 8 - 0.5) * 2 * w; return [x, y, z0 + 0.2 * (1 - (x / w) ** 2), r]; }), 7, { n: 2 }), { ...BL, line: 0.7 });
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n * 2 - 1, x = t * w, L = l * zw(i, 0.7, 1.35, n + auf) * (abs(abs(t) - 0.45) < 0.09 ? 1.5 : 1); m.at([x, y, z0 + 0.2 * (1 - t * t) + 0.01], [auf > 0 ? zw(i, -4, 14, 3) : 180 - zw(i, -4, 14, 3), t * 45 * auf, zw(i, -9, 9, 4)],
    () => m.add(zahn(w * 2.15 / n, w * 1.5 / n, L, 0.9), { lokal: p => p[1] < L * 0.16 ? T.mid : T.white - 0.16 * zf(i, 5), gloss: 0.5 })); } };
  reihe(0.25, 0.5, 0.46, 15, 0.16, -1, 0.042); reihe(-0.36, 0.47, 0.46, 14, 0.17, 1, 0.042); reihe(0.2, 0.32, 0.34, 11, 0.11, -1, 0.032); reihe(-0.29, 0.3, 0.34, 11, 0.11, 1, 0.032); for (const s of [1, -1]) m.add(K.tube([[s * 0.44, -0.4, 0.56, 0.055], [s * 0.56, -0.2, 0.68, 0.047], [s * 0.6, 0.06, 0.7, 0.028], [s * 0.54, 0.26, 0.64, 0.003]], 9, { n: 4 }), { tone: T.white, gloss: 0.5 });
  zunge(m, [[0, -0.27, 0.25, 0.1], [0.03, -0.26, 0.6, 0.105], [0.09, -0.38, 0.86, 0.085], [0.13, -0.62, 0.9, 0.06], [0.1, -0.78, 0.84, 0.012]], { h: 0.035, tris: 420 }); for (const [x, y] of [[-0.34, 0.02], [-0.2, 0.05], [-0.06, 0.01], [0.17, 0.03], [0.3, 0.05], [0.4, 0.0]]) { const z = 0.5 + 0.2 * (1 - (x / 0.46) ** 2);
    faden(m, [x, 0.19, z], [x * 0.95, -0.31, z - 0.02], 0.008, x > 0 ? { tone: T.light, kind: 0 } : {}); }
  // Zwei große Augen und vier kleine, alle offen
  for (const s of [1, -1]) { m.at([s * 0.3, 0.4, 0.44], [-4, s * 16, 0], () => { auge(m, 0.118, { iris: 0.42, irisTon: 0.14, pupille: 0.1, adern: 9 }); lid(m, 0.128, 30, 80, { tone: 0.16 }, s * -18); lid(m, 0.127, -80, -42, { tone: 0.16 }, 0); });
    for (const [x, y, z, r] of [[0.52, 0.43, 0.33, 0.052], [0.47, 0.57, 0.3, 0.04]]) { const [p, n] = f.snap([s * x, y, z]); m.at(V.add(p, V.mul(n, -r * 0.25)), blick(V.norm(V.add(n, [0, 0, 0.6]))), () => { auge(m, r, { iris: 0.5, irisTon: 0.12, pupille: 0.2, adern: 0 }); m.add(K.torus(r * 1.02, r * 0.24, 12, 5), { tone: 0.13, line: 0.6 }, [0, 0, r * 0.1], [90, 0, 0]); }); }
    // Geringelte Hörner, eines abgebrochen, zerfetzte Ohren mit Ring
    const P = [[s * 0.42, 0.6, 0.0, 0.135], [s * 0.6, 0.86, -0.06, 0.115], [s * 0.86, 0.96, -0.02, 0.09], [s * 1.02, 0.86, 0.14, 0.06], [s * 1.0, 0.72, 0.28, 0.006]], A = s > 0 ? P : [...P.slice(0, 3), [s * 0.93, 0.95, 0.03, 0.075]], ho = new Form(0.01).tube(A, { n: 6 }); ho.warp((x, y, z, d) => abs(d) > 0.05 ? d : d + 0.011 * sin(Math.atan2(y - 0.62, abs(x) - 0.75) * 24));
      m.add(ho, { h: 0.032, tris: 520, tone: T.grey }); if (s < 0) m.add(K.ball([0.06, 0.06, 0.02], 9), { tone: T.light, line: 0.5 }, [-0.955, 0.945, 0.06], [0, -60, 0]);
    flaeche(m, (u, v) => { const w = (u - 0.5) * 0.3 * sin(PI * (0.25 + 0.7 * v)) ** 0.7 * (1 - (Math.round(u * 6) === 5 && v > 0.4 && v < 0.75 ? 0.45 : 0)); return [s * (0.74 + 0.4 * v), 0.3 + w + 0.06 * v - 0.16 * v * v, -0.02 + 0.1 * (u - 0.5) ** 2 * 4 - 0.1 * v]; }, 6, 6, { innen: true, wende: s > 0, dick: 0.03, mat: { tone: 0.14 } });
      if (s > 0) m.add(K.torus(0.065, 0.013, 14, 5), { tone: T.light, gloss: 0.9 }, [1.02, 0.13, -0.05], [90, 40, 0]); }
  m.add(K.torus(0.075, 0.017, 18, 6), { tone: T.light, gloss: 0.9 }, [0, 0.24, 0.7], [72, 0, 0]); m.add(K.torus(0.07, 0.016, 16, 6), { tone: T.light, gloss: 0.9 }, [0, 0.31, 0.64], [0, 0, 90]);
  // Narben, Bartzotteln, Blut
  naht(m, f, [[-0.62, 0.6, 0.4], [-0.5, 0.3, 0.6], [-0.66, -0.02, 0.5]], 0.024, 0.075, 9, { blut: 1, u: 0.15, faden: T.light, dick: 0.009 }); naht(m, f, [[0.12, 0.8, 0.3], [0.02, 0.62, 0.5]], 0.02, 0.06, 5, { blut: 1, u: 0.15, faden: T.light, dick: 0.008 });
    for (let i = 0; i < 17; i++) { const x = (i / 16 - 0.5) * 1.1, z = 0.36 * Math.sqrt(1 - (x / 0.75) ** 2) + 0.1; m.add(K.tube([[x, -0.62, z, 0.045], [x * 1.06 + 0.02 * sin(i * 3), -0.75, z + 0.04, 0.032], [x * 1.1, -0.82 - 0.12 * zf(i), z + 0.03, 0.002]], 5, { n: 2 }), { tone: 0.07, line: 0.6 }); }
  for (const [x, l] of [[-0.36, 0.2], [-0.12, 0.34], [0.26, 0.24], [0.42, 0.16]]) tropf(m, [x, -0.44, 0.66 - x * x], l, 0.018); klecks(m, f, [[[0.36, -0.5, 0.8], 0.15], [[-0.3, -0.52, 0.8], 0.14], [[-0.12, 0.62, 0.7], 0.11]]); m.point('maul', [0, -0.05, 0.6]); return m;
}

// --- Kopf des Watschenmanns: Lederpuppe, der man schon oft ins Gesicht geschlagen hat ---
function watschekopf() {
  const m = neu(0.6, 0.8, 3000, { ground: false }), f = new Form(0.025).ball([0, 0.01, -0.005], [0.148, 0.18, 0.15]).ball([0, -0.09, 0.045], [0.112, 0.085, 0.1]).ball([0, -0.02, 0.165], [0.034, 0.036, 0.042]).tube([[0, 0.05, 0.14, 0.017], [0, 0.0, 0.165, 0.022]],
    { k: 0.02 }).mirror(q => q.ball([0.153, -0.005, 0], [0.022, 0.05, 0.034], { k: 0.012 }).ball([0.162, -0.003, 0.008], [0.014, 0.034, 0.02], { cut: true, k: 0.006 }).ball([0.074, -0.03, 0.118], [0.036, 0.028, 0.026]).tube([[0.095, 0.085, 0.1, 0.012], [0.055, 0.098, 0.128, 0.017], [0.02, 0.082, 0.142, 0.013]], { k: 0.02 }).ball([0.058, 0.045, 0.158], [0.036, 0.029, 0.045],
    { cut: true, k: 0.012 })).ball([0, -0.112, 0.155], [0.066, 0.024, 0.05], { cut: true, k: 0.006 });
  const maul = p => Math.hypot(p[0] / 0.068, (p[1] + 0.112) / 0.026, (p[2] - 0.155) / 0.052) < 1.04; f.warp((x, y, z, d) => abs(d) > 0.015 ? d : d + 0.0022 * noise(x * 30, y * 30, z * 30));
    m.add(f, { h: 0.0105, tris: 2000, gloss: 0.25, lokal: p => maul(p) ? 0.03 : T.light * (0.35 + 0.65 * weich(0.022, 0.044, Math.hypot(abs(p[0]) - 0.058, p[1] - 0.045, (p[2] - 0.14) * 0.6))) * (1 - 0.2 * weich(0.1, 0.6, noise(p[0] * 11, p[1] * 11, p[2] * 11))) });
  m.at([0.058, 0.045, 0.118], () => { auge(m, 0.029, { iris: 0.42, pupille: 0.16 }); lid(m, 0.0312, 24, 78, { tone: T.light }, -8); }); m.at([-0.05, 0.03, 0.182], [16, -14, 0], () => auge(m, 0.0275, { iris: 0.42, pupille: 0.12 })); m.add(K.tube([[-0.058, 0.045, 0.115, 0.008], [-0.056, 0.042, 0.14, 0.0065], [-0.052, 0.034, 0.162, 0.007]], 6, { n: 2 }), { ...BL }); // eines hängt heraus
  m.at([0, -0.096, 0.137], () => gebiss(m, { n: 9, w: 0.056, d: 0.036, l: 0.019, auf: -1, spitz: 0.1, wirr: 0.6, fehlt: [2, 5], seed: 81 })); m.at([0, -0.131, 0.132], () => gebiss(m, { n: 8, w: 0.052, d: 0.036, l: 0.015, auf: 1, spitz: 0.1, wirr: 0.6, fehlt: [4], seed: 85 }));
  for (const s of [1, -1]) { m.add(K.tube([[s * 0.006, -0.066, 0.176, 0.012], [s * 0.045, -0.077, 0.168, 0.0185], [s * 0.1, -0.062, 0.138, 0.013], [s * 0.148, -0.022, 0.12, 0.007], [s * 0.153, 0.004, 0.125, 0.0015]], 7, { n: 3 }), { tone: T.ink, gloss: 0.4 });
    m.add(K.tube([[s * 0.024, 0.09, 0.15, 0.007], [s * 0.058, 0.107, 0.137, 0.0105], [s * 0.1, 0.092, 0.112, 0.003]], 5, { n: 2 }), { tone: T.ink, line: 0.5 }); naht(m, f, [[s * 0.13, 0.11, 0.08], [s * 0.115, 0.03, 0.12], [s * 0.12, -0.06, 0.1], [s * 0.09, -0.15, 0.1]], 0.005, 0.017, 11, { u: T.light });
    m.stroke(f, [[s * 0.03, 0.014, 0.2], [s * 0.055, 0.007, 0.2], [s * 0.082, 0.018, 0.2]], 0.0045, st(T.light)); }
  naht(m, f, [[-0.03, 0.15, 0.13], [-0.012, 0.12, 0.15], [-0.03, 0.09, 0.15]], 0.006, 0.02, 5, { blut: 1, u: T.light }); wunde(m, f, [0.098, -0.02, 0.12], 0.024, 0.018, { lauf: 2 }); m.at([-0.09, -0.115, 0.108], blick([-0.6, -0.1, 0.8]), () => { for (const w of [45, -45]) m.add(K.box(0.062, 0.02, 0.004, 0.003), { tone: T.white }, [0, 0, w > 0 ? 0.004 : 0.007], [0, 0, w]); });
  m.at([0.02, 0.17, -0.01], [-6, 0, -7], () => { m.add(K.lathe([[0.105, 0.0], [0.158, -0.012], [0.168, -0.002], [0.158, 0.0], [0.104, 0.014], [0.1, 0.07], [0.109, 0.137], [0.104, 0.142], [0.05, 0.136], [0, 0.138]], 26), { tone: 0.06, gloss: 0.4 }); m.add(K.torus(0.104, 0.012, 24, 5), { tone: T.mid }, [0, 0.026, 0]);
    m.add(K.box(0.034, 0.046, 0.003, 0.002), { tone: T.white }, [-0.085, 0.056, 0.066], [0, -52, 12]); m.stroke(null, [[0.03, 0.12, 0.1035], [0.045, 0.085, 0.0985], [0.032, 0.06, 0.1]], 0.008, { n: [0.3, 0, 0.95], tone: T.grey, under: 0.06, seg: 1 }); });
  for (let i = 0; i < 5; i++) m.add(K.torus(0.052, 0.011, 16, 5), { tone: T.light, gloss: 0.7 }, [0, -0.175 - i * 0.034, -0.02], [i % 2 ? 6 : -6, 0, 0]); m.add(K.cyl(0.04, 0.2, 12, 0.006), { tone: T.mid, gloss: 0.6 }, [0, -0.24, -0.02]);
  klecks(m, f, [[[0.02, -0.16, 0.2], 0.045], [[-0.1, 0.12, 0.13], 0.035]]); m.stroke(f, [[0.012, -0.045, 0.3], [0.014, -0.066, 0.3], [0.012, -0.095, 0.3]], 0.011, { ...BL, under: T.ink, kindBlood: 1 }); for (const [x, l] of [[-0.03, 0.05], [0.026, 0.075]]) tropf(m, [x, -0.14, 0.15], l, 0.0045); return m;
}
export default { geist, zombie0: zombie(0), zombie1: zombie(1), kopf0: kopf(0), kopf1: kopf(1), kopf2: kopf(2), sie, siekopf, bestie, watschekopf };
