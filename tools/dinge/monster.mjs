// Zwölf Monster, die am Weg lauern. Jedes gibt es in drei Haltungen: <id>_steh (lauert, halb abgewandt), <id>_geh (mitten im Schritt), <id>_pack (greift nach vorn, Maul offen).
// Füße im Ursprung, Blick nach +z, Punkte kopf und maul. Liste der ids:
// duenner     Dünner Mann, zweieinhalb Meter hoch, Anzug, viel zu lange Arme, kein Gesicht. Beim Zupacken reißt das Gesicht senkrecht auf.
// hasenkind   Kind im Nachthemd mit Kaninchenmaske, schleift eine Puppe ohne Kopf mit. Beim Zupacken reißt die Maske auf.
// schwester   Krankenschwester mit zugenähten Augen und einer großen Spritze.
// spinnenfrau Frau, die rückwärts auf vier Händen läuft, Kopf verdreht, langes schwarzes Haar, acht Augen. Niedrig: Kopf auf etwa 0,6 m, beim Zupacken bäumt sie sich auf.
// priester    Priester in Soutane. Sein Kopf hat eine Naht und klappt beim Zupacken wie eine Blüte in vier Lappen voller Zähne auf.
// sichelmann  Vogelscheuche mit Sacktuchkopf, Schlapphut und Sicheln statt Händen, eine Krähe auf der Schulter.
// torso       Oberkörper ohne Beine, zieht sich mit den Armen über den Boden, Wirbelsäule und Darm schleifen nach. Niedrig: Kopf auf etwa 0,4 m, beim Zupacken 0,8 m.
// zwillinge   Zwei Mädchen, an der Hüfte verwachsen, ein Kleid, drei Beine. kopf und maul liegen zwischen beiden, dazu kopf1, kopf2, maul1, maul2.
// schwein     Riesiges Schwein im Nadelstreifenanzug mit Serviette, Gabel und Messer.
// baby        Riesenbaby mit doppelten Zahnreihen, Strampler, Häubchen, Rassel aus einem Schädel.
// braut       Verweste Braut, halbes Gesicht aus Knochen, offene Rippen, zerfetzter Schleier, Strauß aus Knochenfingern.
// laterner    Kapuzenmann mit einer Laterne aus einem Schädel (Punkt licht). Unter der Kapuze nur zwei Lichtpunkte, beim Zupacken ein rundes Maul voller Zahnkränze.
import { Wesen, Form, K, V, T, KIND, TAU, BL, GLUT, cos, sin, abs, min, max, PI, st, zf, zw, klemm, weich, noise, rot, turn, blick, mal, haltung, zahn, gebiss, zunge, faden, tropf, auge, lid, kopfform, hautton, maulwerk, runzeln, adern, naht, wunde, glied, hand, handraum, fuss, schuh, tuch, flaeche, haare, rippen, wirbel, darm, knopf, dreimal, rumpf, knitter, hals, amKopf, klecks,
  gurt, lappen, beine } from '../modell/monster.mjs';

/** Hände an beide Arme: o.R(s) gibt [Fingerrichtung, Handrücken] */
const haende = (m, H, o = {}) => { for (const s of [1, -1]) { if (!H.a[s] || o.nur && o.nur !== s) continue; const [d, r] = o.R?.(s) ?? [H.a[s].d, [0, 1, 0]]; hand(m, s, H.a[s].W, handraum(d, r), { ...o, ...(o[s] ?? {}) }); } };

// --- Dünner Mann ---
function duenner(h, q) {
  const m = new Wesen(2.8, q), P = h === 'pack', dr = h === 'steh' ? -58 : 0;
  m.at([0, 0, 0], [0, dr, 0], () => {
    const H = haltung({ arm: [0.74, 0.8], bein: [0.74, 0.74], sb: 0.16, sy: 0.12, hb: 0.075, ...{
      steh: { becken: [[0, 1.42, -0.06], [6, 0, 0]], brust: [[0, 1.95, 0.02], [24, 0, 0]], kopf: [[0.03, 2.4, 0.22], [10, 50, 24]], hL: [0.3, 0.6, 0.22], hR: [-0.27, 0.55, 0.02], fL: [0.1, 0.09, 0.06], fR: [-0.1, 0.09, -0.12], pL: [0.5, 0, -1], pR: [-0.5, 0, -1] },
      geh: { becken: [[0, 1.33, 0], [10, 0, 0]], brust: [[0, 1.84, 0.14], [30, 6, 0]], kopf: [[0, 2.24, 0.42], [14, 0, -12]], hL: [0.32, 0.62, -0.2], hR: [-0.3, 0.95, 0.85], fL: [0.09, 0.09, 0.5], fR: [-0.09, 0.17, -0.55], pL: [0.5, 0, -1], pR: [-1, -0.2, -0.4] },
      pack: { becken: [[0, 1.3, -0.35], [22, 0, 0]], brust: [[0, 1.76, -0.05], [44, 0, 0]], kopf: [[0, 2.02, 0.42], [4, 0, 8]], hL: [0.42, 1.72, 1.02], hR: [-0.4, 1.92, 0.98], fL: [0.14, 0.09, 0.15], fR: [-0.14, 0.09, -0.55], pL: [1, 0.3, -0.2], pR: [-1, 0.4, -0.2] } }[h] });
    const f = new Form(0.03); rumpf(f, H, [0.075, 0.062, 0.078, 0.062], 0.05); for (const s of [1, -1]) { const a = H.a[s], b = H.b[s]; glied(f, { S: a.S, E: a.E, W: V.mix(a.E, a.W, 0.82) }, [0.056, 0.036, 0.034], { mager: 0.3, knochen: 1 }); glied(f, b, [0.07, 0.046, 0.042], { mager: 0.4, knochen: 1 }); }
    knitter(f, 0.008, 17); m.add(f, { tone: 0.105, gloss: 0.12, h: 0.015, tris: 3300 });
    // Weste, Hemd, schmale Binde, Knöpfe, geflickte Stellen
    const c = p => H.C.xf(p); if (m.fein) for (const s of [1, -1]) { m.stroke(f, [c([s * 0.09, 0.19, 0.3]), c([s * 0.055, 0.05, 0.3]), c([0.008, -0.12, 0.3])], 0.008, st(0.1)); m.stroke(f, [c([s * 0.09, 0.14, 0.3]), c([s * 0.1, 0.09, 0.3]), c([s * 0.06, 0.05, 0.3])], 0.006, st(0.1)); }
    m.add(K.sheet((u, v) => { const [q2, n] = f.snap(c([(u - 0.5) * 0.085 * (1 - v), 0.19 - v * 0.21, 0.3])); return V.add(q2, V.mul(n, 0.004)); }, 4, 4, 0.003), { tone: T.light, line: 0.5 });
      m.add(K.tube([0.17, 0.1, 0.03, -0.1].map((y, i) => { const [q2, n] = f.snap(c([0.006 * i, y, 0.3])); return [...V.add(q2, V.mul(n, 0.008)), [0.009, 0.014, 0.017, 0.004][i]]; }), 5, { n: 2, up: [1, 0, 0], flat: [0.35, 1] }), { tone: 0.04, line: 0.6 });
    for (let i = 0; i < 3; i++) knopf(m, f, c([0.012, -0.05 - i * 0.06, 0.3]), 0.009); naht(m, f, [V.add(H.a[1].E, [0.05, 0.05, 0.02]), V.add(H.a[1].E, [0.06, -0.05, 0.03])], 0.005, 0.014, 5, { u: 0.1, faden: T.grey, flach: !m.fein });
    // Frackschöße, zerfasert
    for (const s of [1, -1]) flaeche(m, (u, v) => { const t = v * (1 - 0.2 * zf(Math.round(u * 8), s + 3)); return V.add(H.B.xf([s * (0.012 + u * 0.085 * (1 - t * 0.35)), 0.06, -0.075 - 0.02 * sin(u * PI)]), [s * 0.02 * t, -0.62 * t, -0.05 * t - 0.03 * sin(t * 4 + u * 3) + (h === 'geh' ? -0.2 * t * t : 0)]); }, m.nr(9, 5), m.nr(9, 4),
      { wende: s < 0, innen: true, mat: { tone: 0.09, line: 0.8 } });
    // Unterarme und Hände wie Äste
    const g = new Form(0.02); for (const s of [1, -1]) { const a = H.a[s]; g.tube([[...V.mix(a.E, a.W, 0.76), 0.021], [...V.mix(a.E, a.W, 0.9), 0.0185], [...a.W, 0.021]]); } hals(g, H, 0.034); m.add(g, { tone: T.paper, h: 0.01, tris: 520 });
      for (const s of [1, -1]) { const a = H.a[s], w = V.mix(a.E, a.W, 0.8); m.at(w, blick(a.d), () => m.add(K.torus(0.036, 0.009, m.nr(14, 8), 5), { tone: T.light, line: 0.7 }, [0, 0, 0], [90, 0, 0])); if (m.fein) adern(m, g, [[V.mix(a.E, a.W, 0.82), a.d, 0.13], [V.add(V.mix(a.E, a.W, 0.8), [0.01, 0.01, 0]), a.d, 0.12]], T.mid); }
    const griff = P ? { g: [-26, 30, 34], R: s => [[s * 0.12, 0.5, 0.85], [0, 0.85, -0.5]] } : { g: [6, 22, 24], R: s => [V.norm(V.add(H.a[s].d, h === 'geh' && s < 0 ? [0, -0.1, 0.5] : [0, -0.6, 0.1])), h === 'geh' && s < 0 ? [0, 1, 0.2] : [s, 0, 0.35]] };
    haende(m, H, { l: 2.35, s: 1.15, d: 0.82, kralle: 0.026, tris: 1050, ...griff });
    for (const s of [1, -1]) { const b = H.b[s], vor = h === 'geh' && s < 0 ? 38 : 0; schuh(m, s, b.W, [vor, s * 8, 0], { lang: 1.35, s: 1.12 }); }
    amKopf(m, H, 1.12, () => {
      const k = new Form(0.02).ball([0, 0.045, -0.012], [0.083, 0.112, 0.1]).ball([0, -0.055, 0.018], [0.06, 0.088, 0.066]).tube([[0, -0.08, -0.03, 0.036], [0, -0.15, -0.045, 0.032]]).mirror(z => z.ball([0.047, -0.026, 0.06], [0.02, 0.018, 0.02], { k: 0.02 }).ball([0.035, 0.0, 0.115], [0.024, 0.02, 0.036], { cut: true, k: 0.022 }).ball([0.085, -0.06, 0.05], [0.026, 0.05, 0.04],
        { cut: true, k: 0.02 }).ball([0.081, -0.002, -0.015], [0.006, 0.02, 0.013], { k: 0.01 }));
      if (P) k.ball([0, -0.018, 0.105], [0.043, 0.116, 0.085], { cut: true, k: 0.008 }).ball([0, -0.02, 0.02], [0.026, 0.07, 0.05], { cut: true, k: 0.01 }); else k.ball([0, -0.075, 0.092], [0.034, 0.005, 0.02], { cut: true, k: 0.014 });
      k.warp((x, y, z, d) => abs(d) > 0.01 ? d : d + 0.0013 * noise(x * 50, y * 40, z * 50)); const drin = p => P && (Math.hypot(p[0] / 0.044, (p[1] + 0.018) / 0.118, (p[2] - 0.105) / 0.088) < 1.02 || Math.hypot(p[0] / 0.028, (p[1] + 0.02) / 0.073, (p[2] - 0.02) / 0.053) < 1.05);
      m.add(k, { h: 0.0068, tris: 2300, lokal: p => drin(p) ? 0.035 : (T.white - 0.5 * (1 - weich(0.008, 0.042, Math.hypot(abs(p[0]) - 0.036, p[1], (p[2] - 0.09) * 0.8)))) * (1 - 0.16 * weich(0, 0.6, noise(p[0] * 20, p[1] * 14 + 3, p[2] * 20))) });
      if (P) { // Das Gesicht klappt senkrecht auf: Zahnreihen links und rechts, eine zweite Reihe tiefer, Hautfäden
        for (const s of [1, -1]) { m.at([s * 0.035, -0.018, 0.078], [0, 0, 90], () => gebiss(m, { n: 15, w: 0.094, d: 0.045, l: 0.021, auf: s, spitz: 0.9, wirr: 0.55, seed: 4 + s, b: 0.0125 })); m.at([s * 0.03, -0.02, 0.05], [0, 0, 90], () => gebiss(m, { n: 10, w: 0.07, d: 0.035, l: 0.016, auf: s, spitz: 1, wirr: 0.7, seed: 8 + s, b: 0.011, fleisch: 0.004 })); }
        zunge(m, [[0, -0.05, 0.02, 0.013], [0.004, -0.06, 0.09, 0.0125], [0.012, -0.12, 0.135, 0.01], [-0.004, -0.19, 0.13, 0.006], [0.012, -0.235, 0.15, 0.002]], { tris: 320 });
          for (let i = 0; i < 7; i++) { const y = -0.1 + i * 0.027; faden(m, [-0.034, y + 0.012 * zf(i, 1), 0.082 + 0.012 * cos(y * 14)], [0.034, y - 0.014 * zf(i, 2), 0.084 + 0.012 * cos(y * 14)], 0.0011 + 0.0008 * zf(i, 3), i % 2 ? {} : { tone: T.light, kind: 0 }); }
        m.stroke(k, Array.from({ length: 17 }, (_, i) => { const a = i / 16 * TAU; return [cos(a) * 0.046, -0.018 + sin(a) * 0.121, 0.12]; }), 0.0052, { ...BL, kindBlood: 1, under: 0.1, even: true, seg: 2, lift: 0.0012 });
          for (const s of [1, -1]) for (let i = 0; i < 9; i++) { const y = -0.12 + i * 0.026; m.stroke(k, [[s * 0.048, y, 0.12], [s * (0.062 + 0.012 * zf(i, 4)), y + (y + 0.02) * 0.25, 0.08]], 0.0024, st(T.paper)); } for (const [x, l] of [[-0.02, 0.05], [0.012, 0.08], [0.028, 0.04]]) tropf(m, [x, -0.132, 0.085], l, 0.0022); m.point('maul', [0, -0.02, 0.1]);
      } else { m.stroke(k, [[0, 0.1, 0.2], [0.002, 0.03, 0.2], [-0.001, -0.04, 0.2], [0.001, -0.12, 0.2]], 0.0034, st(T.paper)); if (m.fein) for (let i = 0; i < 6; i++) m.stroke(k, [[-0.007, 0.08 - i * 0.035, 0.2], [0.007, 0.076 - i * 0.035, 0.2]], 0.002, st(T.paper));
        for (const s of [1, -1]) for (let i = 0; i < (m.fein ? 5 : 3); i++) { const y = 0.05 - i * 0.034; m.stroke(k, [[s * 0.008, y, 0.2], [s * 0.022, y + 0.006 - i * 0.003, 0.2], [s * zw(i, 0.036, 0.055, s + 2), y + 0.004 - i * 0.005, 0.2]], 0.0024, st(T.paper)); } m.point('maul', [0, -0.07, 0.09]); }
      adern(m, k, [[[0.07, 0.03, 0.05], [0, 1, -0.2], 0.1], [[-0.07, 0.02, 0.05], [0, 1, 0], 0.11], [[0.05, -0.05, 0.06], [0.2, -1, 0], 0.07], [[-0.04, 0.09, 0.08], [0.3, 1, -0.5], 0.08]], T.grey, { w: 0.0026 });
      haare(m, { n: 16, l: 0.2, dicke: 0.0022, c: [0, 0.045, -0.012], r: [0.084, 0.113, 0.101], wo: i => [zw(i, 1.4, TAU - 1.4, 1), zw(i, 0.1, 0.85, 2)], wirr: 1.6 });
    });
    if (P) klecks(m, f, [[c([0.02, 0.06, 0.3]), 0.05], [c([-0.05, -0.05, 0.3]), 0.035]]); else klecks(m, f, [[c([0.03, 0.02, 0.3]), 0.045]]);
  });
  return m;
}

// --- Kind mit Kaninchenmaske ---
function hasenkind(h, q) {
  const m = new Wesen(1.4, q), P = h === 'pack', dr = h === 'steh' ? 52 : 0, stoff = p => 0.8 - 0.42 * weich(0.42, 0.1, p[1]) - 0.12 * weich(0, 0.5, noise(p[0] * 14, p[1] * 9, p[2] * 14));
  m.at([0, 0, 0], [0, dr, 0], () => {
    const H = haltung({ arm: [0.19, 0.19], bein: [0.25, 0.25], sb: 0.095, sy: 0.055, hb: 0.05, ...{
      steh: { becken: [[0, 0.55, 0], [0, 0, 0]], brust: [[0, 0.76, 0.01], [6, 0, 0]], kopf: [[-0.01, 0.98, 0.05], [8, -46, -14]], hL: [0.16, 0.44, 0.02], hR: [-0.17, 0.42, 0.03], fL: [0.055, 0.06, 0.02], fR: [-0.05, 0.06, -0.02] },
      geh: { becken: [[0, 0.53, 0], [6, 0, 0]], brust: [[0, 0.74, 0.04], [14, -8, 0]], kopf: [[0.01, 0.95, 0.11], [10, 6, 17]], hL: [0.17, 0.6, 0.27], hR: [-0.17, 0.44, -0.12], fL: [0.05, 0.075, -0.2], fR: [-0.05, 0.06, 0.18] },
      pack: { becken: [[0, 0.52, -0.16], [18, 0, 0]], brust: [[0, 0.72, -0.05], [30, 0, 0]], kopf: [[0, 0.9, 0.1], [-6, 0, 9]], hL: [0.19, 0.76, 0.3], hR: [-0.18, 0.86, 0.3], fL: [0.08, 0.06, 0.02], fR: [-0.08, 0.06, -0.24], pL: [1, -0.4, 0], pR: [-1, -0.3, 0] } }[h] });
    // Nachthemd mit Rüschen, Schmutzrand und Blut
    const B = H.B.p, C = H.C, zug = h === 'geh' ? 0.06 : h === 'pack' ? -0.04 : 0, kl = tuch(m, [[...C.xf([0, 0.1, -0.004]), 0.055, 0.045], [...C.xf([0, 0.05, 0]), 0.1, 0.072], [...V.mix(C.p, B, 0.5), 0.1, 0.085], [B[0], B[1], B[2] - zug * 0.3, 0.13, 0.115], [B[0], B[1] - 0.2, B[2] - zug * 0.7, 0.165, 0.15], [B[0], B[1] - 0.36, B[2] - zug, 0.185, 0.17]],
      { um: beine(H, 0.052), falten: 9, tief: 0.17, zack: 0.2, knitter: 0.05, nu: m.nr(40, 20), nv: m.nr(15, 8), mat: { lokal: stoff } });
    for (const s of [1, -1]) { const a = H.a[s]; tuch(m, [[...V.mix(a.S, a.E, -0.3), 0.012, 0.012], [...V.mix(a.S, a.E, -0.05), 0.046, 0.046], [...V.mix(a.S, a.E, 0.5), 0.045, 0.045], [...a.E, 0.036, 0.036], [...V.mix(a.E, a.W, 0.45), 0.05, 0.05]], { falten: 5, tief: 0.2, zack: 0.25, nu: m.nr(16, 9), nv: m.nr(7, 4), seite: [0, 0.3, 1], mat: { tone: T.light } }); }
    m.at(C.xf([0, 0.095, 0]), C.r, () => { for (const [R, y] of [[0.062, 0.0], [0.075, -0.012]]) flaeche(m, (u, v) => { const a = u * TAU - PI / 2, w = R + v * 0.035 + 0.008 * sin(u * TAU * 11) * v; return [cos(a) * w, y + v * -0.012 + 0.008 * cos(u * TAU * 11) * v, sin(a) * w * 0.85]; }, m.fein ? 44 : 22, m.fein ? 2 : 1,
      { zu: true, wende: true, innen: true, dick: 0.002, mat: { tone: T.paper, line: 0.5 } }); });
    for (let i = 0; i < 3; i++) knopf(m, kl, C.xf([0, 0.04 - i * 0.045, 0.2]), 0.0075, { tone: T.coal });
    if (m.fein) { naht(m, kl, [V.add(B, [0.07, -0.02, 0.3]), V.add(B, [0.11, -0.12, 0.3])], 0.004, 0.009, 6, {}); for (let i = 0; i < 5; i++) m.stroke(kl, [V.add(B, [-0.09 + i * 0.045, -0.05, 0.3]), V.add(B, [-0.1 + i * 0.05, -0.2, 0.3])], 0.003, st(T.light)); }
    klecks(m, kl, [[C.xf([0.01, 0.03, 0.2]), 0.045], [V.add(B, [-0.05, -0.1, 0.3]), 0.055], [V.add(B, [0.07, -0.26, 0.3]), 0.05]]);
    // Dünne Glieder
    const f = new Form(0.012); for (const s of [1, -1]) { glied(f, H.a[s], [0.026, 0.021, 0.0165], { knochen: 1 }); glied(f, H.b[s], [0.036, 0.029, 0.022], { knochen: 1 }); } hals(f, H, 0.026); m.add(f, { h: 0.0085, tris: 900, lokal: p => T.paper * (0.55 + 0.45 * weich(0.03, 0.3, p[1])) });
    for (const s of [1, -1]) { const b = H.b[s]; fuss(m, s, b.W, [h === 'geh' && s > 0 ? 34 : 0, s * 6, 0], { s: 0.82, ton: T.light, tris: 420 }); if (m.fein) { m.stroke(f, [V.add(b.E, [-0.02, 0.006, 0.1]), V.add(b.E, [0.02, 0.002, 0.1])], 0.003, st(T.paper)); klecks(m, f, [[V.add(b.E, [0.004, -0.02, 0.1]), 0.016]]); } }
    haende(m, H, { s: 0.66, l: 1.12, kralle: 0.012, tris: 620, ...(P ? { g: [-22, 34, 34], R: s => [[s * 0.15, 0.45, 0.88], [0, 0.88, -0.45]] } : { g: [10, 42, 40], R: s => h === 'geh' && s > 0 ? [[0, 0.1, 1], [0, 1, 0]] : [H.a[s].d, [s, 0, 0.2]] }) });
    // Puppe ohne Kopf, am Bein gehalten
    if (!P) { const w = H.a[-1].W; m.at(V.add(w, [-0.005, -0.06, 0.015]), [h === 'geh' ? 50 : 8, 20, 0], () => { const p = new Form(0.012).tube([[0, 0, 0, 0.014], [0.004, -0.09, 0, 0.016], [0.018, -0.13, 0, 0.022]]).tube([[0.02, -0.12, 0, 0.032], [0.022, -0.2, 0, 0.036], [0.022, -0.265, 0, 0.026]]).tube([[0.036, -0.13, 0, 0.018], [0.075, -0.09, 0.03, 0.015],
      [0.1, -0.13, 0.05, 0.013]]).tube([[0.05, -0.245, 0, 0.014], [0.085, -0.29, 0.01, 0.011], [0.09, -0.34, 0.02, 0.01]]).tube([[-0.006, -0.245, 0, 0.014], [-0.03, -0.3, 0.02, 0.011], [-0.026, -0.345, 0.01, 0.01]]); m.add(p, { tone: T.grey, h: 0.008, tris: 620 }); m.add(K.ball([0.022, 0.008, 0.022], 8), { ...BL, line: 0.3 }, [0.022, -0.292, 0]);
      for (let i = 0; i < 5; i++) { const a = i * 1.3; m.add(K.tube([[0.022 + cos(a) * 0.012, -0.29, sin(a) * 0.012, 0.004], [0.022 + cos(a) * 0.024, -0.32 - 0.02 * zf(i), sin(a) * 0.02, 0.001]], 4, { n: 1 }), { tone: T.light, line: 0.3 }); } naht(m, p, [[0.02, -0.15, 0.1], [0.024, -0.24, 0.1]], 0.003, 0.008, 5, { u: T.grey, flach: !m.fein }); klecks(m, p, [[[0.018, -0.25, 0.1], 0.02]]);
      }); }
    // Maske aus Pappe: rissig, bemalt, ein Ohr geknickt
    amKopf(m, H, 1.05, () => {
      haare(m, { n: 46, l: 0.24, c: [0, 0.02, -0.045], r: [0.085, 0.092, 0.08], wo: i => [zw(i, 1.3, TAU - 1.3, 1), zw(i, -0.1, 0.9, 2)] }); m.add(new Form(0.02).ball([0, 0.02, -0.045], [0.083, 0.09, 0.078]).ball([0, -0.04, -0.03], [0.055, 0.05, 0.05]), { tone: T.ink, h: 0.014, tris: 220, line: 0 });
      const k = new Form(0.022).ball([0, 0.02, 0.0], [0.104, 0.112, 0.082]).ball([0, -0.045, 0.036], [0.07, 0.058, 0.062]).mirror(z => z.ball([0.036, -0.044, 0.066], [0.036, 0.03, 0.034], { k: 0.014 })).ball([0, -0.014, 0.1], [0.018, 0.013, 0.014], { k: 0.01 });
      k.tube([[0.05, 0.11, -0.005, 0.026], [0.062, 0.2, -0.012, 0.034], [0.07, 0.29, -0.02, 0.029], [0.074, 0.35, -0.02, 0.008]], { k: 0.02 }).tube([[-0.05, 0.11, -0.005, 0.026], [-0.066, 0.19, -0.01, 0.034], [-0.098, 0.245, 0.012, 0.03], [-0.135, 0.215, 0.05, 0.026], [-0.15, 0.17, 0.07, 0.007]],
        { k: 0.02 }).tube([[0.052, 0.13, 0.024, 0.008], [0.064, 0.2, 0.026, 0.017], [0.071, 0.28, 0.012, 0.012], [0.073, 0.32, 0.004, 0.003]], { cut: true, k: 0.008 }).tube([[-0.052, 0.13, 0.024, 0.008], [-0.066, 0.185, 0.03, 0.016], [-0.09, 0.225, 0.044, 0.012]], { cut: true, k: 0.008 });
      k.mirror(z => z.ball([0.043, 0.036, 0.09], [0.026, 0.03, 0.05], { cut: true, k: 0.005 })); k.box([0, 0, -0.16], [0.3, 0.6, 0.1], 0, { cut: true, k: 0.006 });
      if (P) k.ball([0, -0.112, 0.035], [0.071, 0.05, 0.062], { k: 0.03 }).ball([0, -0.075, 0.088], [0.058, 0.052, 0.076], { cut: true, k: 0.006 }); else k.ball([0, -0.086, 0.088], [0.034, 0.008, 0.05], { cut: true, k: 0.005 }); k.warp((x, y, z, d) => abs(d) > 0.01 ? d : d + 0.0016 * noise(x * 40, y * 40, z * 40));
      const inA = p => Math.hypot((abs(p[0]) - 0.043) / 0.027, (p[1] - 0.036) / 0.031) < 1 && p[2] < 0.088, inM = p => P && Math.hypot(p[0] / 0.059, (p[1] + 0.075) / 0.053, (p[2] - 0.088) / 0.078) < 1.02;
      m.add(k, { h: 0.0075, tris: 2100, lokal: p => inA(p) || inM(p) ? 0.03 : p[1] > 0.13 && Math.hypot(p[0] - (p[0] > 0 ? 0.064 : -0.07), 0) < 0.016 && p[2] > 0.008 ? T.grey : Math.hypot(abs(p[0]) - 0.066, p[1] + 0.03) < 0.021 && p[2] > 0.02 ? T.grey : Math.hypot(p[0],
        p[1] + 0.012) < 0.016 && p[2] > 0.095 ? T.ink : T.white * (1 - 0.2 * weich(0.1, 0.6, noise(p[0] * 20, p[1] * 20 + 8, p[2] * 20))) });
      for (const s of [1, -1]) { if (P) m.at([s * 0.043, 0.034, 0.052], [0, 0, 0], () => auge(m, 0.0175, { iris: 0.3, irisTon: 0.1, pupille: 0.1 })); else m.add(K.ball(0.0055, 7), GLUT, [s * 0.043, 0.032, 0.056]); }
      // Risse, Schnurrhaare, gemalte Naht am Mund
      for (const R of [[[0.02, 0.13, 0.2], [0.03, 0.095, 0.2], [0.022, 0.075, 0.2], [0.036, 0.066, 0.2]], [[-0.075, 0.03, 0.2], [-0.088, 0.0, 0.15], [-0.078, -0.02, 0.15], [-0.09, -0.045, 0.12]], [[0.03, 0.095, 0.2], [0.05, 0.1, 0.2], [0.062, 0.09, 0.2]]]) m.stroke(k, R, 0.0034, st(T.paper, { seg: 1 }));
      if (!P) { m.stroke(k, [[-0.062, -0.062, 0.2], [-0.036, -0.085, 0.2], [0, -0.078, 0.2], [0.036, -0.085, 0.2], [0.062, -0.062, 0.2]], 0.0042, st(T.paper)); for (let i = 0; i < 9; i++) { const x = -0.052 + i * 0.013, y = -0.08 + 9 * max(0, abs(x) - 0.03) ** 1.7; m.stroke(k, [[x - 0.002, y + 0.009, 0.2], [x + 0.002, y - 0.009, 0.2]], 0.0026, st(T.paper, { even: true }));
        } } for (const s of [1, -1]) for (let i = 0; i < 3; i++) m.add(K.tube([[s * 0.05, -0.036 - i * 0.012, 0.09, 0.0013], [s * 0.095, -0.03 - i * 0.019, 0.1, 0.001], [s * 0.14, -0.038 - i * 0.026, 0.085, 0.0003]], 3, { n: 1 }), { tone: T.ink, line: 0 });
      if (P) { for (const [z, l, n, w] of [[0.092, 0.02, 13, 0.054], [0.066, 0.014, 11, 0.045]]) { m.at([0, -0.03, z], [0, 0, 0], () => gebiss(m, { n, w, d: 0.03, l, auf: -1, spitz: 0.85, wirr: 0.6, seed: n, reiss: z > 0.08 ? 0.1 : 0 })); m.at([0, -0.116, z - 0.008], [0, 0, 0], () => gebiss(m, { n, w: w * 0.86, d: 0.03, l, auf: 1, spitz: 0.85, wirr: 0.6, seed: n + 5 }));
        } zunge(m, [[0, -0.09, 0.03, 0.014], [0.004, -0.092, 0.075, 0.014], [0.012, -0.115, 0.118, 0.011], [0.02, -0.165, 0.128, 0.004]]); for (let i = 0; i < 5; i++) faden(m, [-0.042 + i * 0.021, -0.045, 0.086 - 0.02 * abs(i - 2) / 2], [-0.038 + i * 0.019, -0.112, 0.076 - 0.02 * abs(i - 2) / 2], 0.001, i % 2 ? {} : { tone: T.light, kind: 0 });
        m.stroke(k, Array.from({ length: 15 }, (_, i) => { const a = i / 14 * TAU; return [cos(a) * 0.062, -0.075 + sin(a) * 0.056, 0.12]; }), 0.005, { ...BL, kindBlood: 1, under: 0.1, even: true, seg: 2, lift: 0.0012 }); for (const x of [-0.035, 0.01, 0.03]) tropf(m, [x, -0.134, 0.07], 0.03 + 0.03 * zf(x * 999), 0.002); }
      klecks(m, k, P ? [[[0.06, 0.09, 0.2], 0.02], [[-0.07, -0.05, 0.2], 0.022]] : [[[0.01, -0.095, 0.2], 0.02], [[-0.055, 0.085, 0.2], 0.022]]); m.point('maul', [0, -0.076, 0.085]);
    });
  });
  return m;
}

// --- Krankenschwester ---
function schwester(h, q) {
  const m = new Wesen(1.9, q), P = h === 'pack', dr = h === 'steh' ? -50 : 0;
  m.at([0, 0, 0], [0, dr, 0], () => {
    const H = haltung({ arm: [0.3, 0.28], bein: [0.46, 0.45], sb: 0.15, sy: 0.1, hb: 0.08, ...{
      steh: { becken: [[0, 0.95, 0], [0, 0, 0]], brust: [[0, 1.3, 0.0], [10, 0, 3]], kopf: [[0.02, 1.6, 0.07], [16, 44, 15]], hL: [0.22, 0.82, 0.12], hR: [-0.17, 0.98, 0.24], fL: [0.08, 0.075, 0.02], fR: [-0.08, 0.075, -0.05] },
      geh: { becken: [[0, 0.92, 0], [5, 0, 0]], brust: [[0, 1.27, 0.05], [16, -8, 4]], kopf: [[-0.02, 1.56, 0.15], [4, 4, -19]], hL: [0.2, 1.22, 0.55], hR: [-0.25, 0.86, -0.1], fL: [0.07, 0.11, -0.3], fR: [-0.07, 0.075, 0.28] },
      pack: { becken: [[0, 0.9, -0.22], [16, 0, 0]], brust: [[0, 1.22, -0.06], [30, 0, 0]], kopf: [[0, 1.46, 0.16], [-10, 0, -9]], hL: [0.24, 1.3, 0.52], hR: [-0.27, 1.5, 0.46], fL: [0.12, 0.075, 0.1], fR: [-0.12, 0.075, -0.4], pL: [1, -0.3, 0], pR: [-1, -0.1, 0] } }[h] });
    const B = H.B.p, C = H.C, zg = h === 'geh' ? 0.08 : 0, weiss = p => T.paper * (1 - 0.3 * weich(0.75, 0.4, p[1]) - 0.1 * weich(0, 0.5, noise(p[0] * 9, p[1] * 7, p[2] * 9)));
    const f = new Form(0.03); rumpf(f, H, [0.095, 0.062, 0.082, 0.062], 0.05); for (const s of [1, -1]) f.tube([[...H.a[s].S, 0.062], [...V.mix(H.a[s].S, H.a[s].E, 0.55), 0.056]], { k: 0.03 }); knitter(f, 0.0055, 20); m.add(f, { h: 0.0125, tris: 1500, lokal: weiss });
    const kl = tuch(m, [[...H.B.xf([0, 0.07, 0]), 0.108, 0.082], [...H.B.xf([0, -0.02, 0]), 0.15, 0.12], [B[0], B[1] - 0.2, B[2] - zg * 0.4, 0.185, 0.155], [B[0], B[1] - 0.42, B[2] - zg, 0.21, 0.185]], { um: beine(H, 0.066), falten: 8, tief: 0.12, zack: 0.13, nu: m.nr(38, 18), nv: m.nr(10, 5), mat: { lokal: weiss } });
    // Schürze mit Taschen und Trägern
    const sch = lappen(m, kl, [0.35, 0.65], [0.1, 0.94], 0.014, { mat: { tone: T.white } }); const latz = flaeche(m, (u, v) => { const [q2, n] = f.snap(C.xf([(u - 0.5) * (0.14 + 0.03 * v), 0.09 - v * 0.24, 0.3])); return V.add(q2, V.mul(n, 0.009)); }, m.nr(6, 4), m.nr(6, 4), { mat: { tone: T.white } });
    gurt(m, f, H.B.xf([0, 0.075, 0]), H.B.r, 0.14, 0.11, 0.013, {}, [1.7, 0.6]); for (const s of [1, -1]) m.stroke(f, [C.xf([s * 0.065, 0.085, 0.3]), C.xf([s * 0.075, 0.18, 0.1]), C.xf([s * 0.06, 0.12, -0.3])], 0.018, { tone: T.white, under: T.paper, even: true, lift: 0.0025, seg: 4 });
    if (m.fein) { for (const s of [1, -1]) { m.stroke(sch, [[B[0] + s * 0.03, B[1] - 0.1, B[2] + 0.4], [B[0] + s * 0.032, B[1] - 0.17, B[2] + 0.4], [B[0] + s * 0.09, B[1] - 0.17, B[2] + 0.4], [B[0] + s * 0.09, B[1] - 0.1, B[2] + 0.4], [B[0] + s * 0.03, B[1] - 0.1, B[2] + 0.4]], 0.003, st(T.paper, { even: true, seg: 1 }));
      } naht(m, latz, [C.xf([-0.04, 0.03, 0.3]), C.xf([0.03, -0.03, 0.3])], 0.003, 0.009, 6, {}); }
    klecks(m, sch, [[V.add(B, [0.03, -0.04, 0.4]), 0.075], [V.add(B, [-0.07, -0.2, 0.4]), 0.06], [V.add(B, [0.08, -0.26, 0.4]), 0.05]]); klecks(m, f, [[C.xf([-0.02, 0.04, 0.3]), 0.05]]);
    // Handabdruck auf der Schürze
    if (m.fein) { const p = V.add(B, [-0.045, 0.0, 0.4]); m.stroke(sch, [p, V.add(p, [0.004, -0.02, 0])], 0.024, { ...BL, kindBlood: 1, under: 0.1, even: true, lift: 0.003 }); for (let i = 0; i < 4; i++) m.stroke(sch, [V.add(p, [-0.012 + i * 0.009, 0.008, 0]), V.add(p, [-0.024 + i * 0.017, 0.045 - abs(i - 1.5) * 0.005, 0])], 0.007, { ...BL, kindBlood: 1, under: 0.1, lift: 0.003 }); }
    const g = new Form(0.014); for (const s of [1, -1]) { const a = H.a[s]; g.tube([[...V.mix(a.S, a.E, 0.45), 0.034], [...a.E, 0.028], [...V.mix(a.E, a.W, 0.3), 0.029], [...a.W, 0.02]]); g.ball(a.E, 0.03, { k: 0.012 }); glied(g, H.b[s], [0.06, 0.045, 0.034], { knochen: 1 });
      m.at(V.mix(a.S, a.E, 0.56), blick(V.sub(a.E, a.S)), () => m.add(K.torus(0.056, 0.011, m.nr(16, 9), 5), { tone: T.white }, [0, 0, 0], [90, 0, 0])); } hals(g, H, 0.034); const haut = p => p[1] < 0.62 ? (T.light - 0.22 * weich(0.1, 0.5, noise(p[0] * 30, p[1] * 12, p[2] * 30))) : T.paper; m.add(g, { h: 0.0105, tris: 1150, lokal: haut });
    for (const s of [1, -1]) { const b = H.b[s], a = H.a[s]; schuh(m, s, b.W, [h === 'geh' && s > 0 ? 30 : 0, s * 5, 0], { ton: T.paper, sohle: T.mid, s: 0.95 }); if (m.fein) { adern(m, g, [[V.mix(a.E, a.W, 0.2), a.d, 0.16], [V.add(V.mix(a.E, a.W, 0.1), [0, 0.02, 0.02]), a.d, 0.15]], T.mid);
      for (const [t, d] of [[0.3, 0.02], [0.55, -0.01]]) naht(m, g, [V.add(V.mix(a.E, a.W, t), [d, 0.05, 0.03]), V.add(V.mix(a.E, a.W, t + 0.14), [d * 0.4, 0.05, 0.03])], 0.0035, 0.009, 4, { blut: 1 }); } }
    const L = P ? [[0.12, 0.45, 0.88], [0, 0.88, -0.45]] : h === 'geh' ? [[0, 0.12, 1], [0, 1, 0]] : [H.a[1].d, [1, 0, 0.2]]; hand(m, 1, H.a[1].W, handraum(...L), { g: P ? [-24, 32, 34] : [2, 20, 20], l: 1.35, kralle: 0.02, tris: 850 });
    // Die andere Hand hält eine Spritze so groß wie ein Unterarm
    const rd = P ? [[-0.25, 0.72, 0.62], [-0.7, 0.35, -0.55]] : h === 'geh' ? [[-0.1, -0.9, 0.35], [-1, 0, 0]] : [[0.35, 0.5, 0.75], [-0.8, 0.5, 0]], RR = handraum(...rd); hand(m, -1, H.a[-1].W, RR, { g: [28, 62, 52], sp: 0.4, l: 1.2, kralle: 0.016, tris: 700 });
    m.at(H.a[-1].W, RR, () => m.at([0, -0.034, 0.085], P ? [0, -62, 0] : [0, 82, 0], () => { const gl = { tone: T.light, gloss: 1 }; m.add(K.cyl(0.024, 0.17, m.nr(14, 8), 0.004), gl, [0, 0, 0.0], [90, 0, 0]); m.add(K.cyl(0.0205, 0.1, m.nr(12, 7), 0.002), { ...BL, line: 0 }, [0, 0.0042, 0.03], [90, 0, 0]);
      for (const z of [-0.085, 0.085]) m.add(K.cyl(0.029, 0.014, m.nr(14, 8), 0.004), { tone: T.mid, gloss: 0.7 }, [0, 0, z], [90, 0, 0]); m.add(K.cyl(0.006, 0.11, 7, 0.001), { tone: T.mid, gloss: 0.7 }, [0, 0, -0.14], [90, 0, 0]); m.add(K.cyl(0.024, 0.008, m.nr(12, 7), 0.002), { tone: T.mid, gloss: 0.7 }, [0, 0, -0.195], [90, 0, 0]);
      m.add(K.lathe([[0.012, 0], [0.006, 0.03], [0.0022, 0.04], [0.0016, 0.17], [0.0002, 0.19]], 6), { tone: T.light, gloss: 1 }, [0, 0, 0.092], [90, 0, 0]); if (m.fein) for (let i = 0; i < 6; i++) m.add(K.box(0.014, 0.002, 0.0024, 0.0005), { tone: T.ink, line: 0 }, [0, 0.0243, -0.05 + i * 0.02]); tropf(m, [0, 0, 0.28], 0.05, 0.002); }));
    amKopf(m, H, 1, () => {
      const Q = kopfform({ auf: P ? 40 : 6, dehn: P ? 0.022 : 0, hals: 0, mager: 0.9, extra: (k, kief) => { k.mirror(z => z.ball([0.033, 0.0, 0.079], [0.0205, 0.0165, 0.0145], { k: 0.004 })); } });
      m.add(Q.f, { h: 0.0066, tris: 2500, lokal: hautton(Q, T.paper, { schmutz: 0.3, lider: true }) }); maulwerk(m, Q, { n: 14, spitz: x => abs(x) > 0.3 ? 0.55 : 0.1, wirr: 0.7, l: P ? 0.015 : 0.011, zunge: 0.05, fehltO: [4], fehltU: [8] }); runzeln(m, Q, T.paper);
      for (const s of [1, -1]) { naht(m, Q.f, [[s * 0.0145, 0.001, 0.094], [s * 0.024, -0.004, 0.097], [s * 0.034, -0.005, 0.097], [s * 0.044, -0.003, 0.093], [s * 0.052, 0.002, 0.084]], 0.004, 0.0085, 7, { blut: 1, dick: 0.0013 });
        for (let i = 0; i < (m.fein ? 4 : 2); i++) { const x = s * (0.02 + i * (m.fein ? 0.01 : 0.02)), l = zw(i, 0.02, 0.07, s + 3); m.stroke(Q.f, [[x, -0.007, 0.096], [x + s * 0.002, -0.007 - l * 0.5, 0.098], [x, -0.007 - l, 0.095]], m.fein ? 0.0032 : 0.005, { ...BL, kindBlood: 1, under: 0.1 }); } }
      if (P) for (const x of [-0.032, -0.012, 0.011, 0.03]) faden(m, [x, Q.O[1] + 0.012, 0.098 - abs(x) * 0.5], V.add(Q.kief([x, -0.088, 0.094 - abs(x) * 0.5]), [0, 0, 0]), 0.0015, { tone: T.ink, kind: 0 });
      adern(m, Q.f, [[[0.062, 0.045, 0.06], [0, 1, -0.3], 0.07], [[-0.062, 0.03, 0.05], [0, 1, 0], 0.08], [[0.05, -0.05, 0.06], [0.2, -1, 0], 0.05]], T.mid, { w: 0.002 });
      const hr = new Form(0.02).ball([0, 0.056, -0.026], [0.086, 0.094, 0.1]).ball([0, 0.02, 0.09], [0.066, 0.082, 0.07], { cut: true, k: 0.02 }).ball([0, 0.075, -0.12], [0.045, 0.045, 0.036]).box([0, -0.1, 0], [0.2, 0.08, 0.2], 0, { cut: true, k: 0.01 }).warp((x, y, z, d) => abs(d) > 0.012 ? d : d + 0.0022 * sin(Math.atan2(x, z + 0.03) * 34));
        m.add(hr, { tone: T.ink, h: 0.0095, tris: 620 }); haare(m, { n: 22, l: 0.15, dicke: 0.0022, wo: i => [(i % 2 ? 1 : -1) * zw(i, 0.55, 1.5, 1), zw(i, 0.05, 0.7, 2)], wirr: 1.7 });
      // Haube mit Kreuz
      m.at([0, 0.12, -0.012], [-14, 0, 5], () => { m.add(K.sheet((u, v) => { const a = (u - 0.5) * 3.5, r = 0.075 + 0.014 * v; return [sin(a) * r, v * 0.062 * (1 - 0.25 * abs(u - 0.5)) - 0.004, cos(a) * r]; }, m.nr(18, 14), 2, 0.011), { tone: T.white }); m.add(K.lathe([[0.062, 0], [0.056, 0.03], [0.03, 0.045], [0, 0.047]], m.nr(16, 9)), { tone: T.paper });
        for (const [w2, h2] of [[0.032, 0.01], [0.01, 0.032]]) m.add(K.box(w2, h2, 0.004, 0.001), { ...BL, line: 0.4 }, [0, 0.03, 0.0915], [-8, 0, 0]); });
      if (P) for (const [x, l] of [[-0.016, 0.06], [0.01, 0.09], [0.024, 0.045]]) tropf(m, Q.kief([x, -0.108, 0.09]), l, 0.0024); m.point('maul', Q.mitte);
    });
  });
  return m;
}


// --- Spinnenfrau ---
function spinnenfrau(h, q) {
  const m = new Wesen(1.8, q), P = h === 'pack', dr = h === 'steh' ? 38 : 0, RK = [-1, 0, 0, 0, 0, 1, 0, 1, 0], nei = w => mal(RK, rot([w, 0, 0]));
  m.at([0, 0, 0], [0, dr, 0], () => {
    // Bauch nach oben: x ist gespiegelt, deshalb liegen die Ziele der Seite L bei negativem x
    const H = haltung({ arm: [0.42, 0.46], bein: [0.5, 0.52], sb: 0.16, sy: 0.08, hb: 0.1, ...{
      steh: { becken: [[0, 0.66, -0.3], nei(8)], brust: [[0, 0.62, 0.12], nei(-6)], kopf: [[0.01, 0.47, 0.42], [10, -30, 172]], hL: [-0.55, 0.035, 0.36], hR: [0.5, 0.035, 0.5], fL: [-0.52, 0.035, -0.5], fR: [0.55, 0.035, -0.42], pL: [-0.5, 1, -0.2], pR: [0.5, 1, -0.2], qL: [-0.4, 1, 0.1], qR: [0.4, 1, 0.1] },
      geh: { becken: [[0, 0.62, -0.28], nei(-4)], brust: [[0.02, 0.66, 0.14], nei(6)], kopf: [[0.03, 0.56, 0.46], [6, 4, 142]], hL: [-0.48, 0.035, 0.7], hR: [0.56, 0.035, 0.16], fL: [-0.58, 0.035, -0.26], fR: [0.44, 0.035, -0.78], pL: [-0.4, 1, -0.3], pR: [0.6, 1, 0], qL: [-0.5, 1, 0.1], qR: [0.3, 1, 0.2] },
      pack: { becken: [[0, 0.58, -0.52], nei(-24)], brust: [[0, 0.93, -0.2], nei(-42)], kopf: [[0, 1.12, 0.12], [0, 0, 24]], hL: [-0.36, 1.02, 0.55], hR: [0.34, 1.26, 0.5], fL: [-0.5, 0.035, -0.12], fR: [0.52, 0.035, -0.5], pL: [-1, 0.5, -0.2], pR: [1, 0.3, -0.2], qL: [-0.4, 1, 0.1], qR: [0.4, 1, 0.1] } }[h] });
    // Unterkleid, eng am Leib, darunter Rippen
    const f = new Form(0.03); rumpf(f, H, [0.088, 0.05, 0.078, 0.052], 0.05); f.warp((x, y, z, d) => abs(d) > 0.03 ? d : d + 0.0045 * sin(z * 150) * weich(-0.16, -0.05, z - H.C.p[2] + 0.1) + 0.004 * noise(x * 24, y * 24, z * 12)); m.add(f, { h: 0.0125, tris: 1500, lokal: p => T.light * (0.62 + 0.38 * weich(-0.05, 0.6, noise(p[0] * 9 + 3, p[1] * 9, p[2] * 7))) });
    const c = p => H.C.xf(p), bz = p => H.B.xf(p); if (m.fein) for (const s of [1, -1]) for (let i = 0; i < 5; i++) m.stroke(f, [c([s * 0.02, 0.05 - i * 0.034, 0.13]), c([s * 0.08, 0.04 - i * 0.036, 0.11]), c([s * 0.13, 0.055 - i * 0.034, 0.03])], 0.0042, st(T.light));
      naht(m, f, [c([0.004, 0.07, 0.2]), c([-0.004, -0.02, 0.2]), c([0.006, -0.12, 0.2]), c([0, -0.24, 0.2])], 0.007, 0.02, m.fein ? 11 : 6, { blut: 1, u: T.light, dick: 0.0022 });
    // Röcke: zerfetzte Bahnen, die nach unten hängen
    for (let i = 0; i < m.nr(9, 6); i++) { const n = m.nr(9, 6), a = i / n * TAU + 0.3, w0 = bz([cos(a) * 0.125, 0.0, sin(a) * 0.09]), u0 = bz([cos(a + 0.75) * 0.125, 0.0, sin(a + 0.75) * 0.09]), l = zw(i, 0.22, 0.42, 2), sp = [(w0[0] + u0[0]) * 0.55, 0, -0.1 + (w0[1] + u0[1] - 1.24) * 0.6];
      flaeche(m, (u, v) => { const e = l * (1 - 0.5 * zf(Math.round(u * 4) + i * 7, 3)), t = v * e, k = V.mix(w0, u0, u * (1 - 0.35 * v)), hoch = max(0, k[1] - H.B.p[1]) * (1 - v); return [k[0] + sp[0] * weich(0, 0.7, v) * 0.7 + 0.015 * sin(v * 5 + i), max(0.02, k[1] - t + hoch * 0.4), k[2] + sp[2] * weich(0, 1, v) * 0.8]; }, m.fein ? 4 : 2, m.fein ? 6 : 3,
      { innen: true, mat: { tone: i % 2 ? T.grey : T.mid, line: 0.8 } }); }
    klecks(m, f, [[c([0.05, -0.05, 0.2]), 0.05], [c([-0.04, -0.17, 0.2]), 0.04]]);
    // Vier Glieder mit hervorstehenden Gelenken, alle enden in Händen
    const g = new Form(0.014); for (const s of [1, -1]) { glied(g, H.a[s], [0.036, 0.027, 0.019], { knochen: 1, mager: 1 }); glied(g, H.b[s], [0.05, 0.034, 0.022], { knochen: 1, mager: 1 }); } g.tube([[...c([0, 0.08, 0.01]), 0.045], [...V.mix(c([0, 0.16, 0.01]), H.H.p, 0.4), 0.032], [...H.H.xf([0, -0.09, -0.04]), 0.036]], { n: 4 });
      m.add(g, { h: 0.0098, tris: 1900, lokal: p => T.paper * (0.68 + 0.32 * weich(0.02, 0.2, p[1])) * (1 - 0.2 * weich(0.1, 0.6, noise(p[0] * 25, p[1] * 18, p[2] * 25))) });
    for (const s of [1, -1]) for (const [G2, vorn] of [[H.a[s], 1], [H.b[s], 0]]) { const frei = P && vorn, x = Math.sign(G2.W[0]); hand(m, vorn ? -x : x, G2.W, frei ? handraum([x * 0.1, 0.5, 0.86], [0, 0.86, -0.5]) : handraum([x * 0.62, -0.06, vorn ? 0.78 : -0.55], [0, 1, 0]),
      { l: 1.55, s: 1.02, d: 0.85, kralle: 0.022, g: frei ? [-26, 32, 36] : [-16, 34, 22], tris: vorn ? 780 : 480 }); if (m.fein) { adern(m, g, [[V.mix(G2.E, G2.W, 0.1), G2.d, 0.25]], T.mid); m.stroke(g, [V.add(G2.E, [x * 0.02, 0.02, 0.03]), V.add(G2.E, [x * 0.03, 0, 0.04]), V.add(G2.E, [x * 0.02, -0.02, 0.03])], 0.003, st(T.paper)); } }
    wunde(m, g, V.add(V.mix(H.b[1].S, H.b[1].E, 0.55), [0, 0.08, 0.02]), 0.018, 0.04, { lauf: 2, fetzen: m.fein ? 1 : 0 });
    amKopf(m, H, 1.02, () => {
      const Q = kopfform({ auf: P ? 46 : 12, dehn: P ? 0.026 : 0, hals: 0, mager: 1, nase: 'loch' }); m.add(Q.f, { h: 0.0066, tris: 2300, lokal: hautton(Q) }); maulwerk(m, Q, { n: 13, spitz: 0.75, wirr: 0.8, l: 0.016, zunge: 0.09, seed: 3 }); runzeln(m, Q, T.paper);
      for (const s of [1, -1]) { if (P) m.at([s * 0.033, -0.001, 0.071], [0, s * -6, 0], () => { auge(m, 0.0185, { iris: 0, pupille: 0.16 }); }); else m.add(K.ball(0.0062, 7), GLUT, [s * 0.033, -0.002, 0.079]);
        for (const [x, y, r] of [[0.022, 0.042, 0.0085], [0.045, 0.05, 0.007], [0.031, 0.068, 0.0062]]) { const [p, n] = Q.f.snap([s * x, y, 0.1]); m.at(V.add(p, V.mul(n, -r * 0.2)), blick(n), () => { m.add(K.ball(r, m.fein ? 9 : 6), { tone: 0.02, gloss: 1, line: 0.6 }); if (m.fein) m.add(K.torus(r * 1.05, r * 0.24, 10, 4), { tone: T.light, line: 0.4 }, [0, 0, r * 0.05], [90, 0, 0]); });
        } }
      m.add(new Form(0.02).ball([0, 0.05, -0.03], [0.085, 0.096, 0.1]).ball([0, 0.005, 0.085], [0.068, 0.094, 0.075], { cut: true, k: 0.02 }).box([0, -0.12, 0], [0.2, 0.08, 0.2], 0, { cut: true, k: 0.02 }).warp((x, y, z, d) => abs(d) > 0.012 ? d : d + 0.0025 * sin(Math.atan2(x, z + 0.03) * 30)), { tone: T.ink, h: 0.0105, tris: 480 });
      haare(m, { n: 58, l: P ? 0.62 : h === 'steh' ? 0.42 : 0.46, dicke: 0.0052, wo: i => [(i % 2 ? 1 : -1) * zw(i, 0.5, 3.1, 1), zw(i, -0.15, 0.95, 2)], wirr: 0.7 });
      if (P) for (const [x, l] of [[-0.02, 0.07], [0.012, 0.11], [0.03, 0.05]]) tropf(m, Q.kief([x, -0.108, 0.09]), l, 0.0024); klecks(m, Q.f, [[[0.045, -0.055, 0.1], 0.018]]); m.point('maul', Q.mitte);
    });
  });
  return m;
}

// --- Priester mit aufgeklapptem Kopf ---
function priester(h, q) {
  const m = new Wesen(2.1, q), P = h === 'pack', dr = h === 'steh' ? -48 : 0;
  m.at([0, 0, 0], [0, dr, 0], () => {
    const H = haltung({ arm: [0.31, 0.29], sb: 0.165, sy: 0.1, ...{
      steh: { becken: [[0, 0.98, 0], [0, 0, 0]], brust: [[0, 1.36, 0.0], [8, 0, 0]], kopf: [[0.01, 1.67, 0.06], [18, 42, 10]], hL: [0.045, 1.12, 0.27], hR: [-0.04, 1.08, 0.28], pL: [1, -0.4, -0.2], pR: [-1, -0.4, -0.2] },
      geh: { becken: [[0, 0.97, 0.02], [4, 0, 0]], brust: [[0, 1.34, 0.07], [12, 6, 0]], kopf: [[0.0, 1.64, 0.15], [6, -4, -13]], hL: [0.24, 1.4, 0.44], hR: [-0.2, 0.95, 0.16], pL: [1, -0.7, 0], pR: [-1, 0, -0.6] },
      pack: { becken: [[0, 0.95, -0.2], [12, 0, 0]], brust: [[0, 1.3, -0.08], [22, 0, 0]], kopf: [[0, 1.58, 0.06], [8, 0, 6]], hL: [0.33, 1.42, 0.45], hR: [-0.34, 1.24, 0.44], pL: [1, -0.4, -0.2], pR: [-1, -0.5, -0.2] } }[h] });
    const B = H.B.p, C = H.C, zg = { steh: 0, geh: 0.12, pack: 0.05 }[h];
    const kl = tuch(m, [[...C.xf([0, 0.155, -0.01]), 0.052, 0.05], [...C.xf([0, 0.115, -0.005]), 0.14, 0.08], [...C.xf([0, 0.02, 0.005]), 0.155, 0.112], [...V.mix(C.p, B, 0.6), 0.128, 0.1], [B[0], B[1] - 0.05, B[2], 0.15, 0.125], [B[0], B[1] - 0.5, B[2] - zg * 0.4, 0.2, 0.18], [B[0], 0.012, B[2] - zg, 0.265, 0.25]],
      { falten: 8, tief: 0.13, zack: 0.05, nu: m.nr(44, 22), nv: m.nr(22, 11), mat: { tone: 0.095, gloss: 0.1 } });
    // Knopfleiste, Zingulum mit Fransen, Kragen, Stola
    for (let i = 0; i < m.nr(15, 6); i++) { const t = i / (m.nr(15, 6) - 1), p = V.mix(C.xf([0, 0.09, 0.2]), [B[0], 0.3, B[2] + 0.4], t); knopf(m, kl, p, 0.0085, { tone: T.mid }); } if (m.fein) m.stroke(kl, [C.xf([0.018, 0.1, 0.2]), V.add(B, [0.02, 0, 0.3]), [B[0] + 0.02, 0.12, B[2] + 0.5]], 0.005, st(0.1, { seg: 6 }));
    gurt(m, kl, V.mix(C.p, B, 0.72), [4, 0, 0], 0.22, 0.2, 0.028, { tone: 0.05, gloss: 0.3 }, [1.5, 0.35]); lappen(m, kl, [0.4, 0.45], [0.34, 0.68], 0.016, { nu: 3, nv: m.nr(7, 4), zack: 0.2, mat: { tone: 0.05 } });
    for (const u of [0.405, 0.555]) { const e = lappen(m, kl, [u, u + 0.045], [0.05, 0.62], 0.021, { nu: 2, nv: m.nr(12, 6), zack: 0.03, mat: { tone: T.paper } }); const L = e.F(0.5, 0.88), X = V.add(L, [0, 0.03, 0]); m.stroke(e, [V.add(X, [0, 0.03, 0]), V.add(X, [0, -0.03, 0])], 0.009, st(T.paper, { even: true, seg: 1, lift: 0.004 }));
      m.stroke(e, [V.add(X, [-0.016, 0.01, 0]), V.add(X, [0.016, 0.01, 0])], 0.009, st(T.paper, { even: true, seg: 1, lift: 0.004 })); klecks(m, e, [[e.F(0.5, 0.45), 0.028]]); }
    m.at(C.xf([0, 0.17, -0.006]), C.r, () => { m.add(K.lathe([[0.05, -0.016], [0.053, -0.012], [0.05, 0.016], [0.046, 0.016]], m.nr(18, 10)), { tone: 0.06 }); m.add(K.box(0.04, 0.026, 0.008, 0.003), { tone: T.white }, [0, 0.0, 0.05]); });
    // Kette mit Kreuz
    { const K0 = [[-0.07, 0.11], [-0.05, -0.02], [0, -0.075], [0.05, -0.02], [0.07, 0.11]].map(([x, y]) => { const [q2, n] = kl.snap(C.xf([x, y, 0.2])); return [...V.add(q2, V.mul(n, 0.012)), 0.0035]; }); m.add(K.tube(K0, 4, { n: 2, open: true }), { tone: T.light, gloss: 0.8, line: 0.5 }); const [x, n] = kl.snap(C.xf([0, -0.11, 0.2]));
      m.at(V.add(x, V.mul(n, 0.016)), blick(n), () => { m.add(K.box(0.012, 0.075, 0.008, 0.002), { tone: T.light, gloss: 0.8 }); m.add(K.box(0.045, 0.012, 0.008, 0.002), { tone: T.light, gloss: 0.8 }, [0, 0.014, 0]); }); }
    for (const s of [1, -1]) { const a = H.a[s]; tuch(m, [[...V.mix(a.S, a.E, -0.32), 0.02, 0.02], [...V.mix(a.S, a.E, -0.02), 0.06, 0.06], [...a.E, 0.052, 0.052], [...V.mix(a.E, a.W, 0.5), 0.066, 0.066], [...V.mix(a.E, a.W, 0.93), 0.088, 0.088]], { falten: 6, tief: 0.14, zack: 0.06, nu: m.nr(18, 10), nv: m.nr(10, 6), seite: [0, 0.4, 1], mat: { tone: 0.095, gloss: 0.1 } }); }
    const g = new Form(0.012); for (const s of [1, -1]) { const a = H.a[s]; g.tube([[...V.mix(a.E, a.W, 0.4), 0.024], [...a.W, 0.0205]]); } g.tube([[...C.xf([0, 0.13, -0.005]), 0.042], [...H.H.xf([0, -0.12, -0.04]), 0.036], [...H.H.xf([0, -0.07, -0.025]), 0.046]], { n: 4 }); m.add(g, { tone: T.paper, h: 0.0095, tris: 420 });
    haende(m, H, { l: 1.4, kralle: 0.016, tris: 820, ...(P ? { g: [-24, 30, 34], R: s => [[s * 0.2, 0.42, 0.88], [s * 0.15, 0.88, -0.42]] } : { g: h === 'geh' ? [-10, 26, 26] : [6, 16, 14], sp: h === 'steh' ? 0.35 : 1, R: s => h === 'steh' ? [[-s * 0.35, 0.72, 0.4], [s, 0.2, 0.4]] : s > 0 ? [[0, 0.5, 0.86], [0, 0.86, -0.5]] : [H.a[s].d, [s, 0, 0.3]] }) });
    klecks(m, kl, [[C.xf([0.05, 0.03, 0.2]), 0.07], [C.xf([-0.06, -0.08, 0.2]), 0.055], [V.add(B, [0.02, -0.12, 0.3]), 0.07]]);
    amKopf(m, H, 1, () => {
      if (!P) { // Geschlossen: ein altes Gesicht mit einer Kreuznaht, die nicht hält
        const Q = kopfform({ auf: h === 'geh' ? 8 : 2, hals: 0, mager: 1, b: 0.96 }); Q.f.box([0, 0.06, 0.1], [0.0016, 0.075, 0.03], 0, { cut: true, k: 0.004 }); m.add(Q.f, { h: 0.0066, tris: 2600, lokal: hautton(Q) }); maulwerk(m, Q, { n: 12, spitz: 0.1, l: 0.011, wirr: 0.4 }); runzeln(m, Q, T.paper);
        naht(m, Q.f, [[0, 0.128, 0.04], [0, 0.09, 0.09], [0.001, 0.05, 0.1], [-0.001, 0.022, 0.1], [0, 0, 0.105], [0, -0.03, 0.12]], 0.0075, 0.013, 10, { blut: 1 }); for (const s of [1, -1]) { naht(m, Q.f, [[s * 0.004, 0.018, 0.1], [s * 0.04, 0.034, 0.09], [s * 0.074, 0.03, 0.045], [s * 0.085, 0.02, 0.0]], 0.006, 0.011, 6, { blut: 1 });
          m.add(K.ball(0.0062, 7), GLUT, [s * 0.032, -0.002, 0.079]); for (const [x, l] of [[0.012, 0.045], [0.03, 0.03]]) m.stroke(Q.f, [[s * x, 0.028, 0.1], [s * x, 0.028 - l, 0.1]], 0.004, { ...BL, kindBlood: 1, under: 0.1 }); }
        haare(m, { n: 26, l: 0.09, dicke: 0.0036, ton: T.grey, wo: i => [zw(i, 1.35, TAU - 1.35, 1), zw(i, -0.1, 0.35, 2)], wirr: 1.4 }); m.point('maul', Q.mitte); return;
      }
      // Offen: vier Lappen wie eine Blüte, innen Fleisch, an den Rändern Zähne, in der Mitte Schlund, Zungen und ein Auge
      const lap = (w, neig, l, br, teil) => m.at([0, -0.045, -0.005], [0, 0, w], () => {
        const F = (d, k = 1) => (u, v) => { const x = (u - 0.5) * 2, b = br * sin(PI * (0.17 + 0.83 * v) ** 0.8) ** 0.7 * k, a = neig * (0.35 + 0.65 * v) / 57.3, wol = 0.026 * (1 - x * x) * sin(v * PI); return [x * b, 0.03 + l * v * cos(a) + d * sin(a) * 0.6 - wol * sin(a), 0.045 + l * v * sin(a) - d + wol * -cos(a) * 0.5 + 0.004 * noise(x * 3, v * 5, w)]; };
        const nu = 8, nv = 10, au = flaeche(m, F(0.011, 1.03), nu, nv, { mat: { lokal: p => T.paper * (0.8 + 0.2 * noise(p[0] * 30, p[1] * 30, 1)) } }), inn = flaeche(m, F(0), nu, nv, { wende: true, mat: { ...BL, line: 0 } }), R = F(0.005), n = 8;
        for (const s of [0, 1]) for (let i = 0; i < n; i++) { const v = 0.12 + i / n * 0.8, p = R(s, v), z = R(0.5, v), t = V.norm(V.sub(z, p)), nr = V.norm(V.add(V.mul(t, 0.75), [0, 0.1 * sin(i * 3), 0.75]));
          m.at(p, mal(blick(nr), rot([90, 0, 0])), () => m.add(zahn(0.0105, 0.007, zw(i, 0.013, 0.026, s + teil), 0.85), { lokal: p => p[1] < 0.006 ? 0.5 : T.white, gloss: 0.4, line: 0.4 })); } { const p = R(0.5, 1); m.at(V.add(p, [0, -0.004, 0]), [70, 0, 0], () => m.add(zahn(0.012, 0.008, 0.03, 0.9), { tone: T.white, gloss: 0.4, line: 0.5 })); }
        for (let i = 0; i < 3; i++) m.stroke(inn, [F(0)(0.25 + i * 0.25, 0.1), F(0)(0.3 + i * 0.2, 0.5), F(0)(0.42 + i * 0.08, 0.88)], 0.0035, { tone: 0.02, under: 0.1, lift: 0.0012 }); void au;
      });
      lap(43, 40, 0.215, 0.077, 0); lap(-45, 46, 0.205, 0.077, 1); lap(134, 34, 0.15, 0.068, 2); lap(-132, 40, 0.158, 0.068, 3);
      const k = new Form(0.02).ball([0, -0.03, -0.035], [0.075, 0.08, 0.06]).ball([0, -0.04, 0.045], [0.052, 0.055, 0.075], { cut: true, k: 0.012 }); m.add(k, { h: 0.0085, tris: 620, lokal: p => p[2] > -0.05 && Math.hypot(p[0], p[1] + 0.04) < 0.068 ? 0.035 : T.paper });
      for (const [r, z, n, l] of [[0.05, 0.03, 13, 0.02], [0.038, 0.0, 10, 0.016]]) for (let i = 0; i < n; i++) { const a = i / n * TAU + r * 30; m.at([cos(a) * r, -0.04 + sin(a) * r, z], [0, 0, a * 57.3 + 90], () => m.at([0, 0, 0], [28, 0, 0], () => m.add(zahn(0.011, 0.007, l * zw(i, 0.7, 1.3, n), 0.95), { tone: T.white, gloss: 0.4, line: 0.4 })));
        } m.add(K.torus(0.053, 0.0075, 20, 5), { ...BL, line: 0.4 }, [0, -0.04, 0.032], [90, 0, 0]);
      for (const [x, y, w] of [[0.01, -0.02, 1], [-0.012, -0.05, -1], [0.004, -0.065, 0.4]]) zunge(m, [[x * 0.4, y - 0.01, -0.02, 0.009], [x, y, 0.06, 0.0085], [x + 0.02 * w, y + 0.012, 0.12, 0.0065], [x + 0.045 * w, y - 0.02, 0.165, 0.0045], [x + 0.03 * w, y - 0.045, 0.2, 0.0014]], { tris: 170 });
        m.at([0, -0.038, -0.012], [0, 0, 0], () => auge(m, 0.021, { iris: 0.45, irisTon: 0.12, pupille: 0.15 }));
      for (const [a, b] of [[[0.05, 0.08, 0.1], [0.02, 0.0, 0.03]], [[-0.055, 0.075, 0.1], [-0.03, -0.01, 0.03]], [[0.06, -0.1, 0.08], [0.02, -0.07, 0.03]], [[-0.06, -0.1, 0.08], [-0.02, -0.07, 0.03]]]) faden(m, a, b, 0.0014, zf(a[0] * 99) < 0.4 ? { tone: T.light, kind: 0 } : {});
        for (const [x, l] of [[-0.05, 0.08], [0.0, 0.12], [0.055, 0.06]]) tropf(m, [x, -0.1, 0.07], l, 0.0026); m.point('maul', [0, -0.04, 0.03]);
    });
  });
  return m;
}

// --- Vogelscheuche mit Sicheln ---
const sichel = (m, r = 0.17) => { const A = [], n = m.fein ? 14 : 8; for (let i = 0; i <= n; i++) { const a = -0.5 + i / n * 3.5; A.push([-cos(a) * r + r, sin(a) * r * 1.12]); } for (let i = n; i >= 0; i--) { const a = -0.5 + i / n * 3.5, d = 0.036 * sin(PI * (0.04 + 0.72 * (1 - i / n) + 0.16)) * (i === n ? 0 : 1); A.push([-cos(a) * (r - d) + r, sin(a) * (r - d) * 1.12]);
  } m.add(K.prism(A, 0.0065, 0.002), { tone: T.light, gloss: 1 }); for (let i = 0; i < 3; i++) { const a = 1.5 + i * 0.55; m.stroke(null, [[-cos(a) * (r - 0.008) + r, sin(a) * (r - 0.008) * 1.12, 0.004], [-cos(a + 0.3) * (r - 0.012) + r, sin(a + 0.3) * (r - 0.012) * 1.12, 0.004]], 0.018, { ...BL, kindBlood: 1, under: 0.1 });
  tropf(m, [-cos(a) * (r - 0.01) + r, sin(a) * (r - 0.01) * 1.12, 0], zw(i, 0.03, 0.08, 1), 0.0024); } };
function sichelmann(h, q) {
  const m = new Wesen(2.1, q), P = h === 'pack', dr = h === 'steh' ? 50 : 0;
  m.at([0, 0, 0], [0, dr, 0], () => {
    const H = haltung({ arm: [0.34, 0.33], bein: [0.47, 0.46], sb: 0.18, sy: 0.1, hb: 0.085, ...{
      steh: { becken: [[0, 0.96, 0], [0, 0, 0]], brust: [[0.02, 1.35, 0], [4, 0, -5]], kopf: [[0.03, 1.64, 0.05], [14, -44, -17]], hL: [0.5, 0.86, 0.06], hR: [-0.62, 1.12, 0.02], fL: [0.1, 0.075, 0.03], fR: [-0.1, 0.075, -0.03], pL: [1, 0.5, -0.4], pR: [-0.4, 1, -0.3] },
      geh: { becken: [[0, 0.92, 0], [6, 0, 0]], brust: [[0.02, 1.3, 0.08], [16, -10, 7]], kopf: [[0.03, 1.58, 0.18], [8, 6, 20]], hL: [0.36, 1.1, 0.48], hR: [-0.5, 0.96, -0.28], fL: [0.08, 0.14, -0.38], fR: [-0.09, 0.075, 0.3], pL: [1, 0.2, -0.4], pR: [-1, 0.5, 0] },
      pack: { becken: [[0, 0.9, -0.26], [14, 0, 0]], brust: [[0, 1.24, -0.12], [26, 0, 0]], kopf: [[0, 1.5, 0.08], [0, 0, 12]], hL: [0.42, 1.62, 0.22], hR: [-0.4, 1.32, 0.42], fL: [0.13, 0.075, 0.12], fR: [-0.13, 0.075, -0.42], pL: [1, 0.4, -0.3], pR: [-1, -0.2, -0.2] } }[h] });
    const c = H.C.xf, B = H.B.p; m.add(K.box(0.07, 0.62, 0.07, 0.01), { tone: T.mid }, c([0, 0.02, -0.14]), [4, 0, 3]); const quer = [c([0.34, 0.13, -0.12]), c([-0.36, 0.1, -0.12])]; m.add(K.tube([[...quer[0], 0.024], [...quer[1], 0.026]], 6, { n: 0 }), { tone: T.mid });
    const f = new Form(0.035); rumpf(f, H, [0.1, 0.085, 0.092, 0.066], 0.055); for (const s of [1, -1]) { glied(f, { S: H.a[s].S, E: H.a[s].E, W: V.mix(H.a[s].E, H.a[s].W, 0.86) }, [0.062, 0.05, 0.056], { mager: 0.1 }); glied(f, { S: H.b[s].S, E: H.b[s].E, W: V.mix(H.b[s].E, H.b[s].W, 0.8) }, [0.085, 0.066, 0.07], { mager: 0.1 }); } knitter(f, 0.012, 15);
    m.add(f, { h: 0.0145, tris: 2900, lokal: p => { const flick = noise(p[0] * 7 + 2, p[1] * 6, p[2] * 7); return (p[1] < B[1] - 0.02 ? T.mid : T.dark) * (flick > 0.28 ? 1.5 : flick < -0.35 ? 0.7 : 1); } });
    // Mantelschöße in Fetzen
    const kl = tuch(m, [[...H.B.xf([0, 0.06, 0]), 0.135, 0.115], [B[0], B[1] - 0.12, B[2] - 0.01, 0.18, 0.16], [B[0], B[1] - 0.4, B[2] - (h === 'steh' ? 0.02 : 0.1), 0.22, 0.2]], { von: 0.9 + PI, bis: TAU + PI - 0.9, falten: 7, tief: 0.12, zack: 0.4, nu: m.nr(26, 14), nv: m.nr(9, 5), innen: true, mat: { tone: T.dark } }); void kl;
      gurt(m, f, H.B.xf([0, 0.05, 0]), H.B.r, 0.17, 0.14, 0.012, { tone: T.light }, [1, 0.9]); for (const s of [0.05, 0.075]) m.add(K.tube([[...H.B.xf([s, 0.05, 0.12]), 0.009], [...H.B.xf([s + 0.01, -0.06, 0.15]), 0.008], [...H.B.xf([s + 0.03, -0.15, 0.13]), 0.003]], 4, { n: 1 }), { tone: T.light });
    for (let i = 0; i < 3; i++) knopf(m, f, c([0.012 * i, 0.05 - i * 0.085, 0.3]), 0.014, { tone: T.light }); if (m.fein) { naht(m, f, [c([-0.1, 0.02, 0.3]), c([-0.03, 0.04, 0.3])], 0.005, 0.012, 6, { u: 0.2, faden: T.light }); naht(m, f, [c([0.05, -0.1, 0.3]), c([0.11, -0.16, 0.3])], 0.005, 0.012, 6, { u: 0.2, faden: T.light });
      for (const s of [1, -1]) naht(m, f, [V.add(H.b[s].E, [-0.04, 0.06, 0.2]), V.add(H.b[s].E, [0.03, 0.05, 0.2]), V.add(H.b[s].E, [0.035, -0.02, 0.2])], 0.005, 0.012, 8, { u: T.mid, faden: T.ink }); }
    klecks(m, f, [[c([0.05, -0.02, 0.3]), 0.07], [c([-0.06, -0.14, 0.3]), 0.055]]);
    // Stroh aus allen Öffnungen
    const stroh = (p, d, n, r, l) => { const R = blick(d); m.at(p, R, () => { for (let i = 0; i < m.n(n, 5); i++) { const a = i * 2.4, w = zw(i, 0.25, 0.75, 2), L = l * zw(i, 0.6, 1.3, 3);
      m.add(K.tube([[cos(a) * r * 0.6, sin(a) * r * 0.6, -0.03, 0.0042], [cos(a) * r * (1 + w * 0.3), sin(a) * r * (1 + w * 0.3), L * 0.45, 0.0036], [cos(a) * r * (1 + w), sin(a) * r * (1 + w) - 0.02, L, 0.0008]], 3, { n: 1 }), { tone: i % 3 ? T.light : T.grey, line: 0.4 }); } }); };
    for (const s of [1, -1]) { const a = H.a[s], b = H.b[s], w = V.mix(a.E, a.W, 0.85); stroh(w, a.d, 20, 0.05, 0.13); stroh(V.mix(b.E, b.W, 0.78), b.d, 14, 0.055, 0.12); m.at(V.mix(a.E, a.W, 0.84), blick(a.d), () => m.add(K.torus(0.052, 0.009, m.nr(14, 8), 4), { tone: T.light }, [0, 0, 0], [90, 0, 0]));
      schuh(m, s, b.W, [h === 'geh' && s > 0 ? 32 : 0, s * 9, 0], { ton: 0.12, s: 1.1, lang: 1.15 });
      // Holzstiel, dann die Sichel: Schneide nach vorn und innen
      const sp = V.add(a.W, V.mul(a.d, 0.1)); m.add(K.tube([[...V.mix(a.E, a.W, 0.7), 0.017], [...sp, 0.019]], 7, { n: 0 }), { tone: T.coal }); m.at(sp, P ? handraum(V.norm([s * 0.05, 0.86, 0.5]), [0, 0.5, -0.86]) : handraum(V.norm(V.add(a.d, [0, h === 'geh' && s > 0 ? 0.2 : -0.5, 0.2])), [s, 0, 0.1]),
        () => m.at([0, 0, 0], [90, 0, 0], () => m.at([0, 0, 0], [0, P ? (s > 0 ? 180 : 0) : 90, 0], () => m.at([0, 0, 0], [0, 0, -8], () => sichel(m, P ? 0.18 : 0.17))))); }
    stroh(c([0, 0.15, 0.0]), [0, 1, 0.15], 26, 0.075, 0.1);
    if (h !== 'pack') m.at(c([-0.17, 0.165, -0.02]), [0, h === 'steh' ? -70 : -20, 0], () => { const v = new Form(0.012).tube([[0, 0.05, -0.02, 0.034], [0, 0.07, 0.025, 0.032], [0, 0.115, 0.055, 0.022]]).tube([[0, 0.045, -0.05, 0.022], [0, 0.03, -0.12, 0.012]]).mirror(z => z.ball([0.026, 0.062, -0.02], [0.012, 0.03, 0.06], { rot: [14, 0, 0] }));
      m.add(v, { tone: 0.05, gloss: 0.4, h: 0.0095, tris: 520 }); m.add(K.tube([[0, 0.118, 0.07, 0.009], [0, 0.114, 0.095, 0.006], [0, 0.104, 0.118, 0.0008]], 5, { n: 1 }), { tone: T.grey });
      for (const s of [1, -1]) { m.add(K.ball(0.0042, 6), GLUT, [s * 0.0175, 0.121, 0.063]); m.add(K.tube([[s * 0.014, 0.03, 0.005, 0.0045], [s * 0.016, 0.0, 0.012, 0.0035], [s * 0.016, -0.008, 0.035, 0.002]], 4, { n: 1 }), { tone: T.mid, line: 0.4 }); } });
    amKopf(m, H, 1.08, () => {
      const k = new Form(0.03).ball([0, 0.04, -0.005], [0.105, 0.12, 0.108]).ball([0, -0.05, 0.015], [0.082, 0.075, 0.08]).tube([[0, -0.1, -0.005, 0.05], [0, -0.15, -0.01, 0.06]], { k: 0.02 }).mirror(z => z.ball([0.041, 0.02, 0.112], [0.028, 0.026, 0.045], { cut: true, k: 0.01 })); if (P) k.ball([0, -0.075, 0.1], [0.072, 0.048, 0.085], { cut: true, k: 0.008 });
        else k.ball([0, -0.062, 0.105], [0.06, 0.006, 0.02], { cut: true, k: 0.01 });
      k.warp((x, y, z, d) => abs(d) > 0.016 ? d : d + 0.0028 * sin(x * 55 + 6 * noise(x * 14, y * 14, z * 14)) * weich(0.0, -0.09, y) + 0.003 * noise(x * 26, y * 26, z * 26)); const inA = p => Math.hypot((abs(p[0]) - 0.041) / 0.03, (p[1] - 0.02) / 0.028) < 1 && p[2] > 0.03, inM = p => P && Math.hypot(p[0] / 0.073, (p[1] + 0.075) / 0.049, (p[2] - 0.1) / 0.088) < 1.03;
      m.add(k, { h: 0.0078, tris: 2100, lokal: p => inA(p) || inM(p) ? 0.03 : T.light * (0.78 + 0.3 * noise(p[0] * 18, p[1] * 18, p[2] * 18 + 4)) * (p[0] > 0.01 && p[1] > 0.055 && p[1] < 0.12 && p[2] > 0 ? 0.62 : 1) });
      m.add(K.torus(0.056, 0.0075, m.nr(18, 9), 4), { tone: T.coal }, [0, -0.118, -0.006], [6, 0, 0]); for (const s of [1, -1]) { m.add(K.ball(P ? 0.0095 : 0.0068, 8), GLUT, [s * 0.041, 0.018, 0.08]);
        if (m.fein) for (let i = 0; i < 5; i++) { const a = 0.3 + i * 1.26, p = k.snap([s * 0.041 + cos(a) * 0.03, 0.02 + sin(a) * 0.03, 0.1])[0]; m.add(K.tube([[...p, 0.0018], [...V.add(p, [cos(a) * 0.012, sin(a) * 0.012, 0.008]), 0.0004]], 3, { n: 0 }), { tone: T.grey, line: 0 }); } }
      naht(m, k, [[-0.003, 0.15, 0.04], [0.004, 0.11, 0.08], [0.0, 0.06, 0.11], [0.003, -0.01, 0.11]], 0.004, 0.009, m.fein ? 8 : 5, { u: T.light }); if (!P) naht(m, k, [[-0.074, -0.03, 0.06], [-0.045, -0.058, 0.1], [0, -0.066, 0.11], [0.045, -0.058, 0.1], [0.074, -0.03, 0.06]], 0.006, 0.016, m.fein ? 13 : 9, { u: T.light, dick: 0.002, blut: 1 });
        if (m.fein) naht(m, k, [[0.012, 0.055, 0.11], [0.06, 0.06, 0.09], [0.09, 0.075, 0.04]], 0.0035, 0.008, 7, { u: T.light });
      if (P) { m.at([0, -0.044, 0.088], [0, 0, 0], () => gebiss(m, { n: 13, w: 0.062, d: 0.035, l: 0.027, auf: -1, spitz: 0.9, wirr: 0.8, seed: 21 })); m.at([0, -0.112, 0.078], [0, 0, 0], () => gebiss(m, { n: 12, w: 0.056, d: 0.035, l: 0.024, auf: 1, spitz: 0.9, wirr: 0.8, seed: 25 }));
        m.at([0, -0.05, 0.05], [0, 0, 0], () => gebiss(m, { n: 9, w: 0.045, d: 0.03, l: 0.018, auf: -1, spitz: 0.9, wirr: 0.9, seed: 29, fleisch: 0 })); zunge(m, [[0, -0.09, 0.02, 0.016], [-0.006, -0.09, 0.085, 0.015], [-0.014, -0.125, 0.13, 0.011], [-0.01, -0.18, 0.13, 0.004]]);
        for (const x of [-0.05, -0.028, 0.004, 0.03, 0.052]) faden(m, [x, -0.05, 0.098 - abs(x) * 0.4], [x * 0.9, -0.108, 0.09 - abs(x) * 0.4], 0.0016, { tone: T.coal, kind: 0 }); for (const [x, l] of [[-0.03, 0.06], [0.016, 0.09]]) tropf(m, [x, -0.118, 0.085], l, 0.0025);
        m.stroke(k, Array.from({ length: 15 }, (_, i) => { const a = i / 14 * TAU; return [cos(a) * 0.077, -0.075 + sin(a) * 0.052, 0.1]; }), 0.0055, { ...BL, kindBlood: 1, under: 0.1, even: true, seg: 2 }); }
      klecks(m, k, [[[0.055, -0.03, 0.1], 0.022]]);
      // Hut: Krempe wellig und eingerissen, Krone eingeknickt, mit Band
      m.at([0.004, 0.105, -0.012], [-12, 0, 7], () => { m.add(K.sheet((u, v) => { const a = u * TAU, z = 1 - 0.16 * zf(Math.round(u * m.nr(26, 14)) % m.nr(26, 14), 2) * v, r = 0.098 + 0.13 * v * z; return [sin(a) * r, 0.012 - 0.045 * v * v + 0.022 * sin(a * 2 + 1) * v + 0.012 * sin(a * 5) * v, cos(a) * r]; }, m.nr(26, 14), 3, 0.006), { tone: 0.13 });
        const kr = new Form(0.02).cone([0, 0.0, 0], [0.01, 0.11, -0.02], 0.1, 0.058).tube([[0.01, 0.11, -0.02, 0.05], [0.045, 0.165, -0.05, 0.03], [0.1, 0.17, -0.06, 0.012]], { k: 0.03 }).box([0, -0.09, 0], [0.2, 0.09, 0.2], 0, { cut: true, k: 0.004 }).rough(0.006, 22); m.add(kr, { tone: 0.13, h: 0.0115, tris: 520 });
        m.add(K.torus(0.1, 0.008, m.nr(22, 12), 4), { tone: T.mid }, [0.001, 0.022, 0]); });
      m.point('maul', [0, P ? -0.075 : -0.062, 0.09]);
    });
  });
  return m;
}

// --- Kriechender Oberkörper ---
function torso(h, q) {
  const m = new Wesen(1.7, q), P = h === 'pack', dr = h === 'steh' ? 46 : 0, LG = [1, 0, 0, 0, 0, 1, 0, -1, 0], nei = (w, r = 0) => mal(LG, rot([w, r, 0])); // Bauch nach unten, Scheitel nach vorn
  m.at([0, 0, 0], [0, dr, 0], () => {
    const H = haltung({ arm: [0.31, 0.3], sb: 0.18, sy: 0.1, ...{
      steh: { becken: [[0.03, 0.15, -0.32], nei(4)], brust: [[0, 0.27, 0.05], nei(-26, 6)], kopf: [[-0.02, 0.44, 0.36], [6, -40, -20]], hL: [0.33, 0.035, 0.33], hR: [-0.24, 0.035, 0.42], pL: [0.6, 0.8, -0.6], pR: [-0.8, 0.6, -0.5] },
      geh: { becken: [[-0.03, 0.14, -0.36], nei(2)], brust: [[0, 0.24, 0.02], nei(-20, -14)], kopf: [[0.02, 0.41, 0.33], [-4, 4, 14]], hL: [0.21, 0.04, 0.68], hR: [-0.38, 0.035, 0.0], pL: [0.6, 0.9, 0], pR: [-0.5, 1, -0.5] },
      pack: { becken: [[0, 0.17, -0.38], nei(-22)], brust: [[0, 0.5, -0.1], nei(-58, 0)], kopf: [[0, 0.77, 0.14], [-6, 0, -11]], hL: [0.3, 0.84, 0.5], hR: [-0.33, 0.035, 0.3], pL: [1, 0.1, -0.2], pR: [-1, 0.5, -0.5] } }[h] });
    const c = H.C.xf, b = H.B.xf;
    // Zerrissenes Hemd mit Hosenträgern, auf dem Rücken offen: dort liegen Rippen und Wirbel frei
    const f = new Form(0.03); rumpf(f, H, [0.09, 0.08, 0.1, 0.07], 0.058); for (const s of [1, -1]) f.tube([[...H.a[s].S, 0.066], [...V.mix(H.a[s].S, H.a[s].E, 0.6), 0.055]], { k: 0.03 }); f.ball(c([0.01, -0.03, -0.125]), 0.088, { cut: true, k: 0.014 }); knitter(f, 0.007, 18); const nah = p => V.len(V.sub(p, c([0.01, -0.03, -0.125]))) < 0.1;
    m.add(f, { h: 0.0125, tris: 1900, lokal: p => nah(p) ? 0.05 : T.grey * (0.75 + 0.4 * noise(p[0] * 8, p[1] * 8, p[2] * 8)) }); m.at(c([0, 0, 0]), H.C.r, () => { rippen(m, { k: 6, y: 0.075, dy: 0.034, b: 0.1, t: 0.074, brustbein: false, w: 0.013 }); m.add(new Form(0.01).ball([0.012, -0.03, -0.045], [0.055, 0.07, 0.03]), { ...BL, line: 0, h: 0.014, tris: 160 }); });
    wunde(m, f, c([-0.09, -0.08, -0.12]), 0.03, 0.022, { haut: T.grey }); for (const s of [1, -1]) m.stroke(f, [c([s * 0.07, 0.13, 0.05]), c([s * 0.075, 0.12, -0.08]), c([s * 0.105, -0.04, -0.11]), c([s * 0.08, -0.17, -0.09])], 0.017, { tone: 0.06, under: T.grey, even: true, lift: 0.003, seg: 4 });
      if (m.fein) naht(m, f, [c([0.12, 0.06, 0.05]), c([0.14, -0.05, 0.03])], 0.004, 0.011, 7, { u: T.grey });
    // Unterkante: Stofffetzen, Darm, Wirbelsäule und ein Beckenrest
    const kl = tuch(m, [[...b([0, 0.06, 0]), 0.128, 0.094], [...b([0, -0.05, 0]), 0.142, 0.105], [...V.add(b([0, -0.17, 0]), [0, -0.05, 0]), 0.16, 0.085]], { falten: 7, tief: 0.12, zack: 0.7, nu: m.nr(24, 13), nv: m.nr(6, 4), innen: true, mat: { tone: T.grey } }); klecks(m, kl, [[b([0.05, -0.03, -0.2]), 0.055], [b([-0.08, 0.0, -0.1]), 0.04]]);
    const E = b([0, -0.06, 0]), Z = E[2]; m.add(new Form(0.02).ball(E, [0.1, 0.075, 0.05]).rough(0.012, 40), { ...BL, h: 0.014, tris: 220 }); wirbel(m, [b([0, 0.02, -0.03]), [0.02, 0.08, Z - 0.12], [-0.03, 0.05, Z - 0.28], [0.04, 0.035, Z - 0.42]], 0.0165);
      m.at([0.045, 0.045, Z - 0.46], [0, 24, 20], () => m.add(new Form(0.012).mirror(z => z.ball([0.036, 0, 0], [0.03, 0.02, 0.04]).ball([0.04, 0.01, 0], [0.014, 0.03, 0.018], { cut: true })), { tone: T.light, h: 0.01, tris: 180 }));
    darm(m, [E, [0.07, 0.05, Z - 0.1], [0.14, 0.025, Z - 0.2], [0.07, 0.03, Z - 0.3], [0.15, 0.026, Z - 0.42], [0.22, 0.02, Z - 0.38]], 0.021); darm(m, [E, [-0.06, 0.05, Z - 0.09], [-0.12, 0.024, Z - 0.17], [-0.06, 0.026, Z - 0.24], [-0.13, 0.02, Z - 0.34], [-0.1, 0.02, Z - 0.5], [-0.16, 0.016, Z - 0.6]], 0.0165, { duenn: 1 });
      for (let i = 0; i < 4; i++) m.add(K.tube([[...E, 0.008], [(i - 1.5) * 0.07, 0.03, Z - 0.1, 0.005], [(i - 1.5) * 0.1, 0.008, Z - 0.2 - 0.1 * zf(i), 0.0015]], 4, { n: 1 }), { ...BL, line: 0.4 });
    const g = new Form(0.014); for (const s of [1, -1]) { const a = H.a[s]; g.tube([[...V.mix(a.S, a.E, 0.5), 0.036], [...a.E, 0.03], [...V.mix(a.E, a.W, 0.3), 0.031], [...a.W, 0.0215]]); g.ball(a.E, 0.032, { k: 0.012 }); } g.tube([[...c([0, 0.09, 0.0]), 0.05], [...V.mix(c([0, 0.16, 0]), H.H.p, 0.45), 0.039], [...H.H.xf([0, -0.07, -0.035]), 0.042]], { n: 4 });
      m.add(g, { h: 0.0098, tris: 900, lokal: p => T.paper * (0.7 + 0.3 * weich(0.02, 0.16, p[1])) });
    for (const s of [1, -1]) { const a = H.a[s], frei = P && s > 0; tuch(m, [[...V.mix(a.S, a.E, 0.42), 0.056, 0.056], [...V.mix(a.S, a.E, 0.66), 0.055, 0.055]], { zack: 0.6, falten: 4, nu: m.nr(14, 9), nv: 2, seite: [0, 0.3, 1], mat: { tone: T.grey } });
      hand(m, s, a.W, frei ? handraum([s * 0.1, 0.42, 0.9], [0, 0.9, -0.42]) : handraum([s * 0.15, -0.05, 1], [0, 1, 0]), { l: 1.4, kralle: 0.013, g: frei ? [-26, 32, 34] : h === 'geh' && s > 0 ? [-20, 46, 30] : [-12, 30, 20], tris: 820 });
      if (m.fein) { adern(m, g, [[V.mix(a.E, a.W, 0.15), a.d, 0.17], [V.add(V.mix(a.E, a.W, 0.1), [0.01, 0.02, 0]), a.d, 0.15]], T.mid); naht(m, g, [V.add(V.mix(a.E, a.W, 0.35), [0, 0.05, 0]), V.add(V.mix(a.E, a.W, 0.6), [0, 0.05, 0])], 0.004, 0.01, 5, { blut: 1 }); } }
    amKopf(m, H, 1.04, () => {
      const Q = kopfform({ auf: P ? 48 : 22, dehn: P ? 0.03 : 0.008, hals: 0, mager: 1, nase: 'loch', b: 1.03 }); Q.f.ball([0.05, 0.115, 0.03], [0.04, 0.03, 0.045], { cut: true, k: 0.006 }); const loch = p => Math.hypot((p[0] - 0.05) / 0.042, (p[1] - 0.115) / 0.034, (p[2] - 0.03) / 0.047) < 1.04, hh = hautton(Q);
      m.add(Q.f, { h: 0.0066, tris: 2600, lokal: p => loch(p) ? 0.06 : hh(p) }); maulwerk(m, Q, { n: 14, spitz: x => 0.15 + 0.3 * abs(x), wirr: 0.9, l: 0.013, zunge: 0.07, seed: 5, fehltO: [3, 9], fehltU: [5, 6, 10] }); runzeln(m, Q, T.paper);
      // Schädeldach eingeschlagen: Hirnwindungen
      m.add(new Form(0.008).ball([0.045, 0.098, 0.024], [0.036, 0.022, 0.041]).warp((x, y, z, d) => d + 0.003 * sin(x * 260 + 3 * sin(z * 130)) * sin(z * 200)), { ...BL, h: 0.0065, tris: 280 });
        m.stroke(Q.f, Array.from({ length: 10 }, (_, i) => { const a = i / 9 * TAU, k = 1 + 0.12 * sin(i * 2.7); return [0.05 + cos(a) * 0.041 * k, 0.145, 0.032 + sin(a) * 0.046 * k]; }), 0.005, { ...BL, kindBlood: 1, under: 0.1, even: true });
        for (const [x, l] of [[0.03, 0.07], [0.055, 0.1], [0.07, 0.05]]) m.stroke(Q.f, [[x, 0.09, 0.09], [x + 0.004, 0.09 - l * 0.5, 0.1], [x, 0.09 - l, 0.1]], 0.0046, { ...BL, kindBlood: 1, under: 0.1 });
      m.at([0.033, -0.001, 0.071], [0, 4, 0], () => { auge(m, 0.0188, P ? { iris: 0.42, pupille: 0.12 } : { iris: 0.45 }); lid(m, 0.0202, 34, 72, { tone: T.light }, -10); });
        if (P) { m.at([-0.036, -0.066, 0.1], [36, -20, 0], () => auge(m, 0.0178, { iris: 0.42, pupille: 0.14 })); m.add(K.tube([[-0.033, 0.0, 0.062, 0.0048], [-0.037, -0.012, 0.1, 0.0042], [-0.036, -0.05, 0.094, 0.0045]], 5, { n: 2 }), { ...BL, line: 0.4 }); } else m.add(K.ball(0.006, 7), GLUT, [-0.033, -0.002, 0.078]);
      adern(m, Q.f, [[[-0.062, 0.05, 0.06], [0, 1, -0.3], 0.08], [[0.055, -0.05, 0.06], [0.2, -1, 0], 0.05]], T.mid, { w: 0.0022 }); haare(m, { n: 20, l: 0.13, dicke: 0.0026, wo: i => [zw(i, 1.2, TAU - 1.2, 1), zw(i, -0.15, 0.75, 2)], wirr: 1.7 }); if (P) for (const [x, l] of [[-0.02, 0.09], [0.01, 0.06], [0.028, 0.12]]) tropf(m, Q.kief([x, -0.108, 0.09]), l, 0.0025);
        m.point('maul', Q.mitte);
    });
  });
  return m;
}

// --- Zwillinge ---
function zwillinge(h, q) {
  const m = new Wesen(1.5, q), P = h === 'pack', dr = h === 'steh' ? 44 : 0; let K1 = [], M1 = [];
  m.at([0, 0, 0], [0, dr, 0], () => {
    const S0 = { steh: 0, geh: 0.03, pack: -0.12 }[h], hoch = P ? 0.62 : 0.66, B = [0, hoch, S0];
    const Z = [1, -1].map(s => haltung({ arm: [0.2, 0.2], bein: [0.3, 0.3], sb: 0.095, sy: 0.055, hb: 0.0, sz: 0, becken: [[s * 0.05, hoch, S0], [0, 0, 0]], ...{
      steh: { brust: [[s * 0.115, 0.89, 0.0], [5, 0, -s * 13]], kopf: [[s * 0.165, 1.1, 0.05], [8, s > 0 ? -34 : -52, -s * (s > 0 ? 26 : 8)]], [s > 0 ? 'hL' : 'hR']: [s * 0.27, 0.6, 0.05], [s > 0 ? 'hR' : 'hL']: [s * 0.03, 0.78, 0.2] },
      geh: { brust: [[s * 0.115, 0.88, 0.06], [14, 0, -s * 13]], kopf: [[s * 0.17, 1.08, 0.13], [6, -s * 5, s > 0 ? 9 : 24]], [s > 0 ? 'hL' : 'hR']: s > 0 ? [0.27, 0.8, 0.32] : [-0.3, 0.64, -0.08], [s > 0 ? 'hR' : 'hL']: [s * 0.03, 0.75, 0.27] },
      pack: { brust: [[s * 0.12, 0.83, -0.02], [28, 0, -s * 14]], kopf: [[s * 0.135, 1.0, 0.13], [-6, -s * 4, -s * 14]], [s > 0 ? 'hL' : 'hR']: [s * 0.34, s > 0 ? 0.92 : 1.06, 0.34], [s > 0 ? 'hR' : 'hL']: [s * 0.1, s > 0 ? 0.76 : 0.72, 0.42], [s > 0 ? 'pL' : 'pR']: [s, -0.3, 0], [s > 0 ? 'pR' : 'pL']: [0, -1, 0] } }[h] }));
    // Ein Kleid für beide, in der Mitte mit groben Stichen verbunden
    const stoff = p => T.light * (1 - 0.35 * weich(0.45, 0.2, p[1])) * (0.86 + 0.2 * noise(p[0] * 9, p[1] * 7, p[2] * 9)), f = new Form(0.025); for (const H of Z) { rumpf(f, H, [0.066, 0.05, 0.06, 0.042], 0.036); } knitter(f, 0.004, 24); m.add(f, { h: 0.0098, tris: 1500, lokal: stoff });
    const bein = { steh: [[0.1, 0.02, 0], [0, -0.03, 0], [-0.1, 0.04, 0]], geh: [[0.11, 0.22, 0], [0, -0.26, 34], [-0.11, 0.08, 0]], pack: [[0.14, 0.02, 0], [0, -0.3, 20], [-0.14, -0.12, 0]] }[h], gl = bein.map(([x, z, w]) => { const S = [x * 0.75, hoch - 0.03, S0]; return [S, ...knie(S, [x, w ? 0.11 : 0.062, S0 + z])]; });
    const kl = tuch(m, [[0, hoch + 0.075, S0 + 0.002, 0.145, 0.078], [0, hoch - 0.0, S0, 0.185, 0.115], [0, hoch - 0.2, S0 - 0.02, 0.235, 0.17], [0, hoch - 0.31, S0 - 0.04, 0.26, 0.2]], { um: gl.flatMap(([S, E, W]) => [[S, E, 0.052], [E, W, 0.044]]), heben: 0.006, falten: 12, tief: 0.1, zack: 0.14, nu: m.nr(46, 22), nv: m.nr(9, 5), mat: { lokal: stoff } });
      naht(m, f, [[0.0, hoch + 0.15, S0 + 0.12], [0.002, hoch + 0.1, S0 + 0.12], [-0.002, hoch + 0.05, S0 + 0.12]], 0.008, 0.02, 6, { blut: 1, u: T.light, dick: 0.0024 }); naht(m, kl, [[0, hoch + 0.03, S0 + 0.2], [0.004, hoch - 0.1, S0 + 0.24], [-0.004, hoch - 0.24, S0 + 0.28]], 0.008, 0.022, 9, { blut: 1, u: T.light, dick: 0.0024 });
      klecks(m, kl, [[[0.09, hoch - 0.1, S0 + 0.3], 0.05], [[-0.11, hoch - 0.2, S0 + 0.3], 0.055]]);
    const g = new Form(0.011); Z.forEach((H, k) => { const s = k ? -1 : 1; for (const e of [1, -1]) if (H.a[e]) { const a = H.a[e]; glied(g, a, [0.025, 0.02, 0.0155], { knochen: 1 });
      tuch(m, [[...V.mix(a.S, a.E, -0.35), 0.014, 0.014], [...V.mix(a.S, a.E, 0.1), 0.05, 0.05], [...V.mix(a.S, a.E, 0.5), 0.043, 0.043], [...V.mix(a.S, a.E, 0.66), 0.03, 0.03]], { falten: 7, tief: 0.1, zack: 0, nu: m.nr(14, 8), nv: m.nr(6, 4), seite: [0, 0.3, 1], mat: { tone: T.light } }); const frei = P || (h === 'geh' && s > 0 && e > 0);
      hand(m, e, a.W, frei ? handraum([a.W[0] * 0.3, 0.42, 0.9], [0, 0.9, -0.42]) : e === s ? handraum(V.norm(V.add(a.d, [0, -0.4, 0.1])), [e, 0, 0.2]) : handraum(V.norm([-s * 0.75, -0.1, 0.45]), [0, 1, 0.2]), { s: 0.66, l: 1.2, kralle: 0.011, tris: 480, g: frei ? [-24, 32, 34] : e === s ? [4, 20, 20] : [6, 30, 30] }); } hals(g, H, 0.024);
      m.at(H.C.xf([0, 0.095, 0]), H.C.r, () => { flaeche(m, (u, v) => { const a = u * TAU - PI / 2, w = 0.045 + v * 0.055, r = 0.012 * abs(sin(u * PI * 7)) * v; return [cos(a) * (w + r), -0.014 * v - 0.03 * v * v, sin(a) * (w + r) * 0.82]; }, m.fein ? 28 : 14, 2, { zu: true, wende: true, innen: m.fein, dick: 0.002, mat: { tone: T.white } });
        for (const e of [1, -1]) m.add(K.ball([0.024, 0.015, 0.008], m.fein ? 8 : 5), { tone: 0.06 }, [e * 0.024, -0.022, 0.062], [0, 0, e * 16]); }); if (m.fein) for (let i = 0; i < 2; i++) knopf(m, f, H.C.xf([0, 0.0 - i * 0.04, 0.2]), 0.007, { tone: T.ink }); });
    // Drei Beine: das mittlere gehört beiden
    bein.forEach(([x, z, w], i) => { const [S, E, W2] = gl[i]; glied(g, { S, E, W: W2 }, [0.038, 0.027, 0.021], { knochen: 1 }); schuh(m, i === 2 ? -1 : 1, W2, [w, (1 - i) * 8, 0], { s: 0.72 }); m.add(K.lathe([[0.026, 0.0], [0.031, 0.02], [0.028, 0.085], [0.03, 0.098], [0.026, 0.1]], m.nr(12, 8)), { tone: T.white }, W2, w ? [w * 0.6, 0, 0] : [0, 0, 0]); });
      m.add(g, { h: 0.0085, tris: 1200, tone: T.paper });
    Z.forEach((H, k) => { const s = k ? -1 : 1; m.at(H.H.p, H.H.r, 0.9, () => {
      const wein = k === 1, Q = kopfform({ auf: P ? (wein ? 42 : 47) : wein ? 14 : 4, dehn: P ? 0.018 : 0, hals: 0, mager: 0.45, b: 1.04, falten: 0.4, mund: 0.038 }); m.add(Q.f, { h: 0.0068, tris: 1750, lokal: hautton(Q, T.white, { schmutz: 0.12 }) }); maulwerk(m, Q, { n: 12, spitz: wein ? 0.8 : 0.35, wirr: 0.6, l: 0.0125, zunge: wein ? 0.03 : 0.08, seed: 31 + k, faeden: 3 });
      if (P || wein) m.stroke(Q.f, Array.from({ length: 11 }, (_, i) => { const a = i / 10 * TAU; return [cos(a) * (Q.mb + 0.003), Q.mitte[1] + sin(a) * (Q.weit + 0.0035), Q.mitte[2] + 0.02]; }), 0.004, { ...BL, kindBlood: 1, under: 0.1, even: true, seg: 2 });
        else for (const e of [1, -1]) naht(m, Q.f, [[e * 0.034, -0.06, 0.1], [e * 0.05, -0.05, 0.085], [e * 0.066, -0.028, 0.065]], 0.0045, 0.009, 5, { blut: 1 }); // die eine lacht aufgeschlitzt, die andere weint schwarz
      for (const e of [1, -1]) { if (P) m.at([e * 0.034, -0.001, 0.071], [0, 0, 0], () => auge(m, 0.019, { iris: 0.3, irisTon: 0.08, pupille: 0.1, adern: 4 })); else m.add(K.ball(0.0062, 7), GLUT, [e * 0.034, -0.002, 0.079]);
        if (wein) for (let i = 0; i < (m.fein ? 3 : 2); i++) { const x = e * (0.022 + i * 0.011), l = zw(i, 0.035, 0.075, e + 4); m.stroke(Q.f, [[x, -0.012, 0.1], [x + e * 0.003, -0.012 - l * 0.5, 0.1], [x, -0.012 - l, 0.095]], 0.0042, st(T.paper)); } }
      const hr = new Form(0.02).ball([0, 0.052, -0.022], [0.088, 0.097, 0.103]).ball([0, -0.012, 0.09], [0.07, 0.085, 0.075], { cut: true, k: 0.02 }).box([0, -0.12, 0], [0.2, 0.08, 0.2], 0, { cut: true, k: 0.02 }).warp((x, y, z, d) => abs(d) > 0.012 ? d : d + 0.0024 * sin(x * 190 + 20 * z)); m.add(hr, { tone: 0.045, h: 0.0095, tris: 560 }); const u = m.hin([0, -1, 0]);
        for (const e of [1, -1]) { const p0 = [e * 0.088, -0.005, -0.03]; for (let i = 0; i < m.nr(8, 5); i++) { const p = V.add(p0, V.add(V.mul(u, i * 0.026 * 8 / m.nr(8, 5)), [e * 0.012 * sin(i * 0.5), 0, 0]));
        m.at(p, blick(u, [0, 0, 1]), () => m.add(K.ball([0.0165 - i * 0.0009, 0.013 - i * 0.0007, 0.019 * 8 / m.nr(8, 5)], m.fein ? 7 : 5), { tone: 0.045, line: 0.6 }, [(i % 2 ? 1 : -1) * 0.0045, 0, 0], [0, (i % 2 ? 1 : -1) * 22, 0])); } const w = V.add(p0, V.mul(u, 0.008));
        for (const z of [1, -1]) m.add(K.ball([0.022, 0.013, 0.008], m.fein ? 8 : 5), { tone: T.white }, V.add(w, [e * 0.01, z * 0.012, 0.012]), [0, e * 40, z * 26]); }
      if (P) for (const [x, l] of [[-0.016, 0.06], [0.02, 0.09]]) tropf(m, Q.kief([x, -0.108, 0.09]), l, 0.0022); m.point('kopf' + (k + 1), [0, 0, 0.05]); m.point('maul' + (k + 1), Q.mitte); K1.push(m.points['kopf' + (k + 1)]); M1.push(m.points['maul' + (k + 1)]); }); });
  });
  m.points.kopf = V.mix(K1[0], K1[1], 0.5).map(v => +v.toFixed(4)); m.points.maul = V.mix(M1[0], M1[1], 0.5).map(v => +v.toFixed(4)); return m;
}
function knie(S, W) { const H = haltung({ becken: [S, [0, 0, 0]], brust: [S, [0, 0, 0]], kopf: [S, [0, 0, 0]], hb: 0, bein: [0.31, 0.31], fL: W, qL: [0, 0, 1] }); return [H.b[1].E, H.b[1].W]; }

// --- Schwein im Anzug ---
function schwein(h, q) {
  const m = new Wesen(2, q), P = h === 'pack', dr = h === 'steh' ? -46 : 0;
  m.at([0, 0, 0], [0, dr, 0], () => {
    const H = haltung({ arm: [0.31, 0.27], bein: [0.42, 0.4], sb: 0.24, sy: 0.1, hb: 0.12, ...{
      steh: { becken: [[0, 0.86, 0], [0, 0, 0]], brust: [[0, 1.27, 0.0], [6, 0, 0]], kopf: [[0.01, 1.58, 0.15], [8, 38, 12]], hL: [0.36, 0.92, 0.26], hR: [-0.32, 1.02, 0.3], fL: [0.13, 0.08, 0.03], fR: [-0.13, 0.08, -0.03], pL: [1, -0.2, -0.5], pR: [-1, -0.2, -0.5] },
      geh: { becken: [[0, 0.85, 0], [4, 0, 0]], brust: [[0, 1.25, 0.06], [12, 8, 0]], kopf: [[0, 1.54, 0.24], [2, -4, -12]], hL: [0.36, 1.18, 0.42], hR: [-0.36, 0.92, -0.02], fL: [0.12, 0.14, -0.3], fR: [-0.12, 0.08, 0.28], pL: [1, -0.3, 0], pR: [-1, 0, -0.6] },
      pack: { becken: [[0, 0.83, -0.24], [12, 0, 0]], brust: [[0, 1.2, -0.1], [22, 0, 0]], kopf: [[0, 1.46, 0.12], [-12, 0, 8]], hL: [0.42, 1.44, 0.36], hR: [-0.4, 1.22, 0.42], fL: [0.17, 0.08, 0.1], fR: [-0.17, 0.08, -0.36], pL: [1, 0, -0.1], pR: [-1, -0.4, 0] } }[h] });
    const c = H.C.xf, B = H.B.p, b = H.B.xf, bauch = V.add(V.mix(H.C.p, B, 0.55), [0, 0, 0.075]);
    // Hemd und Bauch, aus dem die Knöpfe springen
    const f = new Form(0.05); rumpf(f, H, [0.135, 0.15, 0.135, 0.095], 0.075); f.ball(bauch, [0.2, 0.21, 0.19], { k: 0.09 }); for (const s of [1, -1]) glied(f, { S: H.b[s].S, E: H.b[s].E, W: V.mix(H.b[s].E, H.b[s].W, 0.88) }, [0.115, 0.085, 0.072], { mager: 0 }); knitter(f, 0.0075, 13); const hose = p => p[1] < B[1] + 0.02;
      m.add(f, { h: 0.0155, tris: 2600, lokal: p => hose(p) || p[2] - bauch[2] + 0.1 < 0.62 * abs(p[0]) ? 0.12 : T.paper });
    // Jacke mit Nadelstreifen, vorn offen, Revers, Taschentuch
    const jk = tuch(m, [[...c([0, 0.165, -0.02]), 0.1, 0.075], [...c([0, 0.12, -0.012]), 0.225, 0.125], [...c([0, 0.0, 0.0]), 0.232, 0.17], [bauch[0], bauch[1], bauch[2] - 0.05, 0.245, 0.235], [B[0], B[1] - 0.02, B[2], 0.235, 0.2], [B[0], B[1] - 0.24, B[2] - 0.05, 0.255, 0.215]],
      { von: PI + 0.62, bis: TAU + PI - 0.62, falten: 6, tief: 0.05, zack: 0.1, knitter: 0.03, nu: m.nr(38, 20), nv: m.nr(16, 8), innen: true, mat: { tone: 0.12 } });
    if (m.fein) for (let i = 0; i < 9; i++) { const u = 0.05 + i * 0.112; m.stroke(jk, [0.12, 0.35, 0.6, 0.9].map(v => jk.F(u, v)), 0.0032, { tone: T.mid, under: 0.12, even: true, seg: 3, lift: 0.002 }); } for (const s of [1, -1]) { const u0 = s > 0 ? 0.985 : 0.015;
      flaeche(m, (u, v) => { const p = jk.F(u0, 0.05 + v * 0.42), bw = 0.075 * sin(PI * (0.1 + 0.9 * v)) ** 0.8; return V.add(p, [s * bw * u, 0.012 * u, 0.014 + 0.012 * sin(u * PI)]); }, 3, m.nr(6, 4), { wende: s < 0, innen: true, mat: { tone: 0.06 } }); }
    for (const s of [1, -1]) { const a = H.a[s]; tuch(m, [[...V.mix(a.S, a.E, -0.3), 0.03, 0.03], [...V.mix(a.S, a.E, 0.04), 0.092, 0.092], [...a.E, 0.08, 0.08], [...V.mix(a.E, a.W, 0.5), 0.076, 0.076], [...V.mix(a.E, a.W, 0.86), 0.068, 0.068]], { falten: 5, tief: 0.09, zack: 0.04, nu: m.nr(18, 10), nv: m.nr(9, 5), seite: [0, 0.4, 1], mat: { tone: 0.12 } });
      m.at(V.mix(a.E, a.W, 0.87), blick(a.d), () => m.add(K.torus(0.052, 0.014, m.nr(16, 9), 5), { tone: T.white }, [0, 0, 0], [90, 0, 0])); }
    const yB = i => bauch[1] + 0.13 - i * 0.085; for (let i = 0; i < 4; i++) { if (i === 1 || i === 2) { const [p, n] = f.snap([0.0, yB(i), 0.6]); m.at(p, blick(n), () => { m.add(K.ball([0.012, 0.034, 0.006], 7), { tone: T.grey, line: 0.5 }); }); m.stroke(f, [[0.0, yB(i), 0.6], [0.07, yB(i) + 0.008, 0.5]], 0.004, st(T.paper));
      m.stroke(f, [[0.0, yB(i), 0.6], [-0.07, yB(i) - 0.008, 0.5]], 0.004, st(T.paper)); } else knopf(m, f, [0, yB(i), 0.6], 0.0105, { tone: T.coal }); }
    // Serviette um den Hals, voller Blut
    const sv = flaeche(m, (u, v) => { const [p, n] = f.snap(c([(u - 0.5) * (0.12 + 0.14 * v) * (1 - 0.55 * max(0, v - 0.65) / 0.35), 0.15 - v * 0.27, 0.35])); return V.add(p, V.mul(n, 0.014 + 0.008 * sin(u * 16) * v)); }, m.nr(9, 5), m.nr(8, 5), { innen: true, mat: { tone: T.white } }); klecks(m, sv, [[c([0.02, 0.05, 0.4]), 0.07], [c([-0.05, -0.02, 0.4]), 0.05]]);
      klecks(m, f, [[[0.09, bauch[1] - 0.05, 0.6], 0.05]]); if (m.fein) naht(m, sv, [c([-0.05, 0.1, 0.4]), c([-0.02, 0.06, 0.4])], 0.003, 0.008, 4, {});
    // Pfoten: Hand mit zwei dicken Klauen, darin Gabel und Messer
    for (const s of [1, -1]) { const a = H.a[s], R = P ? handraum([-s * 0.1, 0.75, 0.62], [s * 0.2, 0.6, -0.75]) : handraum(V.norm(V.add(a.d, [0, 0.35, 0.35])), [s, 0.2, 0]); hand(m, s, a.W, R, { l: 0.72, d: 1.5, g: [34, 58, 44], sp: 0.5, kralle: 0.022, nagel: 0.08, tris: 700, ton: T.light, s: 1.08 });
      m.at(a.W, R, () => m.at([0, -0.034, 0.09], [0, s > 0 ? -90 : 90, 0], () => { const me = { tone: T.light, gloss: 1 }; if (s > 0) { m.add(K.box(0.022, 0.012, 0.2, 0.005), { tone: 0.06, gloss: 0.4 }, [0, 0, -0.04]); m.add(K.prism([[-0.014, 0], [0.018, 0], [0.024, 0.14], [0.014, 0.21], [-0.014, 0.25]], 0.005, 0.002), me, [0, 0, 0.06], [90, 0, 0]);
        m.stroke(null, [[0.012, 0.0035, 0.1], [0.016, 0.0035, 0.2], [0.002, 0.0035, 0.28]], 0.016, { ...BL, kindBlood: 1, under: 0.1, n: [0, 1, 0] }); } else { m.add(K.tube([[0, 0, -0.14, 0.009], [0, 0, 0.0, 0.0065], [0, 0, 0.1, 0.0055], [0, 0.004, 0.14, 0.008]], 6, { n: 2 }), me); m.add(K.box(0.05, 0.007, 0.022, 0.003), me, [0, 0.005, 0.15]);
        for (let i = 0; i < 4; i++) m.add(K.tube([[(i - 1.5) * 0.0145, 0.005, 0.155, 0.0036], [(i - 1.5) * 0.0145, -0.002, 0.2, 0.0032], [(i - 1.5) * 0.0145, 0.006, 0.245, 0.0006]], 4, { n: 1 }), me); if (h !== 'geh') { m.at([0.004, 0.004, 0.215], [20, 0, 90], () => auge(m, 0.019, { iris: 0.45 })); tropf(m, [0, -0.012, 0.215], 0.07, 0.0028); } } })); }
    for (const s of [1, -1]) schuh(m, s, H.b[s].W, [h === 'geh' && s > 0 ? 32 : 0, s * 10, 0], { s: 1.18, lang: 0.92 });
    amKopf(m, H, 1.18, () => {
      const kf = P ? 38 : h === 'geh' ? 9 : 4, a = kf / 57.3, G = [0, -0.04, -0.01], kief = p => { const y = p[1] - G[1], z = p[2] - G[2]; return [p[0], G[1] + y * cos(a) - z * sin(a), G[2] + z * cos(a) + y * sin(a)]; }, kt = (p, r) => [...kief(p), r];
      const k = new Form(0.03).ball([0, 0.045, -0.02], [0.105, 0.105, 0.11]).ball([0, -0.05, -0.02], [0.115, 0.08, 0.09]).tube([[0, 0.02, 0.06, 0.07], [0, -0.005, 0.12, 0.056], [0, -0.01, 0.165, 0.047]]).ball([0, -0.008, 0.18], [0.056, 0.048, 0.022], { rot: [-10, 0, 0], k: 0.008 });
        k.mirror(z => z.ball([0.075, -0.045, 0.055], [0.046, 0.05, 0.05], { k: 0.03 }).ball([0.045, 0.045, 0.075], [0.03, 0.016, 0.03], { k: 0.02 }).ball([0.02, -0.006, 0.205], [0.011, 0.015, 0.02], { cut: true, k: 0.004, rot: [0, 0, 12] }).ball([0.052, 0.026, 0.104], [0.024, 0.019, 0.032], { cut: true, k: 0.01 }));
      k.tube([kt([0, -0.07, 0.0], 0.055), kt([0, -0.078, 0.07], 0.044), kt([0, -0.074, 0.135], 0.032)], { k: 0.025 }); k.mirror(z => z.tube([[0.07, -0.05, 0.0, 0.03], kt([0.055, -0.08, 0.05], 0.022), kt([0.028, -0.078, 0.12], 0.02)], { k: 0.02 })); const u = kief([0, -0.062, 0.12]), mi = V.mix([0, -0.048, 0.13], u, 0.5),
        w = max(0.004, V.len(V.sub([0, -0.048, 0.13], u)) / 2 - 0.006); k.ball([0, mi[1], mi[2] - 0.012], [0.058, w, 0.115], { cut: true, k: 0.007, rot: [kf / 2, 0, 0] });
      k.warp((x, y, z, d) => abs(d) > 0.02 ? d : d + 0.0026 * sin(z * 190 + 3 * noise(x * 20, y * 20, 3)) * weich(0.05, 0.09, z) * weich(0.17, 0.15, z) * weich(-0.01, 0.03, y) + 0.0022 * noise(x * 34, y * 30, z * 34)); const inM = p => Math.hypot(p[0] / 0.06, (p[1] - mi[1]) / (w + 0.004), (p[2] - mi[2] + 0.012) / 0.12) < 1.05 && p[2] < 0.15, ohr = [];
      m.add(k, { h: 0.0085, tris: 3000, lokal: p => { if (P && inM(p)) return 0.04; const e = Math.hypot(abs(p[0]) - 0.052, p[1] - 0.026, (p[2] - 0.09) * 0.7), n = Math.hypot(abs(p[0]) - 0.02, p[1] + 0.006); if (p[2] > 0.17 && n < 0.013) return 0.05; return T.light * (0.2 + 0.8 * weich(0.018, 0.042, e)) * (1 - 0.25 * weich(0.0, 0.6, noise(p[0] * 15 + 2, p[1] * 13, p[2] * 15))); } });
      for (const s of [1, -1]) { m.at([s * 0.078, 0.115, -0.03], [18, s * 22, s * -34], () => { const o = new Form(0.01).ball([0, 0.045, 0], [0.046, 0.07, 0.012]).ball([0, 0.105, 0.016], [0.026, 0.034, 0.012], { rot: [40, 0, 0] }).ball([0, 0.048, 0.014], [0.032, 0.054, 0.01], { cut: true, k: 0.006 });
        if (s < 0) o.ball([-0.044, 0.085, 0], [0.024, 0.02, 0.03], { cut: true, k: 0.003 }); m.add(o, { h: 0.0078, tris: 360, lokal: p => p[2] > 0.0 && Math.hypot(p[0] / 0.032, (p[1] - 0.048) / 0.054) < 0.95 ? T.mid : T.light });
        if (s > 0) { m.add(K.box(0.03, 0.036, 0.004, 0.002), { tone: T.white }, [0.03, 0.05, 0.014], [0, 10, 12]); m.stroke(null, [[0.022, 0.056, 0.0185], [0.038, 0.058, 0.0185]], 0.004, { n: [0, 0, 1], under: T.white }); m.stroke(null, [[0.022, 0.046, 0.0185], [0.036, 0.047, 0.0185]], 0.004, { n: [0, 0, 1], under: T.white }); } ohr.push(0); });
        m.at([s * 0.052, 0.025, 0.085], [0, s * 10, 0], () => { auge(m, 0.0172, { iris: P ? 0.35 : 0.5, irisTon: 0.12, pupille: 0.17, adern: 4 }); lid(m, 0.0188, P ? 40 : 14, 74, { tone: T.light }, s * -18); });
        m.at(kief([s * 0.036, -0.058, 0.115]), [kf, 0, 0], () => m.add(K.tube([[0, -0.012, 0, 0.0095], [s * 0.022, 0.012, 0.014, 0.0085], [s * 0.032, 0.05, 0.012, 0.005], [s * 0.026, 0.078, 0.0, 0.0008]], m.fein ? 7 : 5, { n: m.fein ? 3 : 1 }), { tone: T.white, gloss: 0.5 }));
          if (m.fein) for (let i = 0; i < 4; i++) { m.stroke(k, [[s * 0.02, 0.022 + i * 0.012, 0.15 - i * 0.012], [s * 0.034, 0.01 + i * 0.01, 0.15 - i * 0.013], [s * 0.05, -0.012 + i * 0.004, 0.14 - i * 0.01]], 0.0026, st(T.light)); m.stroke(k, [[s * (0.09 + i * 0.004), -0.02 - i * 0.02, 0.09], [s * (0.115), -0.03 - i * 0.02, 0.05]], 0.0028, st(T.light)); } }
      if (P || h === 'geh') { m.at([0, -0.05, 0.146], [0, 0, 0], () => gebiss(m, { n: 14, w: 0.043, d: 0.085, l: P ? 0.022 : 0.012, auf: -1, spitz: x => abs(x) > 0.25 && abs(x) < 0.5 ? 0.9 : 0.3, wirr: 0.7, seed: 41, b: 0.011 }));
        m.at(kief([0, -0.066, 0.135]), [kf, 0, 0], () => gebiss(m, { n: 13, w: 0.038, d: 0.08, l: P ? 0.02 : 0.01, auf: 1, spitz: 0.4, wirr: 0.7, seed: 45, b: 0.0105 })); } if (P) {
        zunge(m, [[0, -0.07, 0.03, 0.019], [...kief([0, -0.052, 0.08]), 0.021], [...kief([0.008, -0.045, 0.14]), 0.018], [...V.add(kief([0.022, -0.06, 0.18]), [0, -0.02, 0]), 0.012], [...V.add(kief([0.03, -0.07, 0.19]), [0, -0.06, 0]), 0.004]], { h: 0.008, tris: 320 });
        for (const x of [-0.034, -0.016, 0.014, 0.034]) faden(m, [x, -0.06, 0.138 - abs(x)], V.add(kief([x * 0.9, -0.06, 0.13 - abs(x)]), [0, 0.01, 0]), 0.0014, x > 0 ? { tone: T.light, kind: 0 } : {}); for (const [x, l] of [[-0.02, 0.07], [0.012, 0.1]]) tropf(m, kief([x, -0.1, 0.14]), l, 0.0028); }
      if (!P) klecks(m, k, [[[0.02, -0.045, 0.2], 0.022], [[-0.05, -0.08, 0.12], 0.026]]); else klecks(m, k, [[[-0.03, 0.02, 0.2], 0.022], [[0.085, -0.05, 0.1], 0.026]]); wunde(m, k, [-0.1, -0.04, 0.09], 0.026, 0.036, { haut: T.light, lauf: 3 });
        for (let i = 0; i < 4; i++) { const [p, n] = k.snap([-0.1, -0.018 - i * 0.0125, 0.105 - i * 0.004]); m.at(p, mal(blick(n), rot([90, 0, 0])), () => m.add(zahn(0.011, 0.01, 0.009, 0.1), { tone: T.white, gloss: 0.4, line: 0.4 })); } naht(m, k, [[-0.02, 0.15, 0.03], [-0.035, 0.11, 0.075], [-0.028, 0.075, 0.09]], 0.004, 0.0095, 7, { blut: 1, u: T.light });
        haare(m, { n: 24, l: 0.035, c: [0, 0.045, -0.02], r: [0.107, 0.107, 0.112], dicke: 0.0016, ton: T.ink, wo: i => [zw(i, -0.5, 0.5, 1) + PI * (i % 2), zw(i, 0.75, 1, 2)], fall: [0, 1, -0.4], bausch: 0.012 });
      m.point('maul', P ? mi : [0, -0.055, 0.15]);
    });
  });
  return m;
}

// --- Riesenbaby ---
function baby(h, q) {
  const m = new Wesen(1.7, q), P = h === 'pack', dr = h === 'steh' ? -42 : 0, LG = [1, 0, 0, 0, 0, 1, 0, -1, 0], nei = w => mal(LG, rot([w, 0, 0]));
  m.at([0, 0, 0], [0, dr, 0], () => {
    // steh: sitzt, geh: krabbelt, pack: wirft sich nach vorn
    const H = haltung({ arm: [0.27, 0.24], bein: [0.3, 0.28], sb: 0.21, sy: 0.08, hb: 0.13, ...{
      steh: { becken: [[0, 0.22, -0.1], [0, 0, 0]], brust: [[0, 0.56, -0.05], [8, 0, 0]], kopf: [[0.02, 0.99, 0.06], [10, 34, 13]], hL: [0.36, 0.42, 0.28], hR: [-0.4, 0.05, 0.16], fL: [0.32, 0.1, 0.42], fR: [-0.36, 0.1, 0.36], qL: [0.8, 0.7, 0], qR: [-0.8, 0.7, 0], pL: [1, -0.2, -0.3], pR: [-1, 0.2, -0.4] },
      geh: { becken: [[0, 0.44, -0.42], nei(-6)], brust: [[0, 0.52, 0.0], nei(-20)], kopf: [[0, 0.76, 0.34], [2, 0, -14]], hL: [0.24, 0.05, 0.42], hR: [-0.28, 0.05, 0.08], fL: [0.16, 0.08, -0.62], fR: [-0.17, 0.08, -0.36], qL: [0.3, -1, 0.7], qR: [-0.3, -1, 0.7], pL: [1, 0.2, -0.4], pR: [-1, 0.2, -0.4] },
      pack: { becken: [[0, 0.44, -0.42], nei(-40)], brust: [[0, 0.72, -0.14], nei(-58)], kopf: [[0, 1.04, 0.14], [-10, 0, 9]], hL: [0.4, 0.92, 0.42], hR: [-0.42, 1.06, 0.38], fL: [0.2, 0.08, -0.72], fR: [-0.2, 0.08, -0.6], qL: [0.3, -1, 0.7], qR: [-0.3, -1, 0.7], pL: [1, 0, -0.1], pR: [-1, 0.1, -0.1] } }[h] });
    const c = H.C.xf, b = H.B.xf, stoff = p => T.light * (0.88 + 0.16 * noise(p[0] * 7, p[1] * 7, p[2] * 7));
    // Strampler, prall und schmutzig, mit Latz und Sicherheitsnadel
    const f = new Form(0.05); rumpf(f, H, [0.17, 0.15, 0.145, 0.1], 0.085); f.ball(V.add(V.mix(H.C.p, H.B.p, 0.55), H.C.dir([0, 0, 0.05])), [0.2, 0.2, 0.2], { k: 0.09 }); for (const s of [1, -1]) { const a = H.a[s], e = H.b[s];
      f.tube([[...a.S, 0.1], [...V.mix(a.S, a.E, 0.5), 0.092], [...V.mix(a.S, a.E, 0.86), 0.078]], { k: 0.05 }).tube([[...e.S, 0.125], [...V.mix(e.S, e.E, 0.5), 0.12], [...e.E, 0.1], [...V.mix(e.E, e.W, 0.55), 0.086]], { k: 0.05 }); } knitter(f, 0.007, 14); m.add(f, { h: 0.0155, tris: 2300, lokal: stoff });
    const g = new Form(0.02); for (const s of [1, -1]) { const a = H.a[s], e = H.b[s]; g.tube([[...V.mix(a.S, a.E, 0.8), 0.07], [...a.E, 0.062], [...V.mix(a.E, a.W, 0.4), 0.066], [...V.mix(a.E, a.W, 0.8), 0.048], [...a.W, 0.036]]); g.tube([[...V.mix(e.E, e.W, 0.45), 0.078], [...V.mix(e.E, e.W, 0.75), 0.066], [...e.W, 0.046]]);
      m.at(V.mix(a.S, a.E, 0.84), blick(V.sub(a.E, a.S)), () => m.add(K.torus(0.077, 0.013, m.nr(18, 10), 5), { tone: T.white }, [0, 0, 0], [90, 0, 0])); m.at(V.mix(e.E, e.W, 0.55), blick(e.d), () => m.add(K.torus(0.082, 0.014, m.nr(18, 10), 5), { tone: T.white }, [0, 0, 0], [90, 0, 0])); } g.tube([[...c([0, 0.09, 0]), 0.09], [...H.H.xf([0, -0.17, -0.06]), 0.085]]);
      g.warp((x, y, z, d) => abs(d) > 0.02 ? d : d + 0.002 * noise(x * 30, y * 30, z * 30)); m.add(g, { h: 0.0125, tris: 1100, tone: T.paper });
    for (let i = 0; i < 4; i++) knopf(m, f, c([0, 0.02 - i * 0.075, 0.4]), 0.013, { tone: T.coal }); if (m.fein) naht(m, f, [c([0.1, -0.06, 0.35]), c([0.17, -0.12, 0.3])], 0.005, 0.013, 6, { u: T.light }); klecks(m, f, [[c([-0.09, -0.12, 0.35]), 0.07], [c([0.12, -0.2, 0.3]), 0.055]]);
    const la = flaeche(m, (u, v) => { const w = (u - 0.5) * 2, r = 0.12 * sin(PI * (0.2 + 0.72 * v)) ** 0.6, wl = 0.008 * sin(u * 40), [p, n] = f.snap(c([w * r, 0.13 - v * 0.23 + wl * v, 0.4])); return V.add(p, V.mul(n, 0.012 + 0.006 * abs(w))); }, m.nr(12, 7), m.nr(8, 5), { innen: true, mat: { tone: T.white } });
      klecks(m, la, [[c([0.01, 0.05, 0.4]), 0.085], [c([-0.04, 0.0, 0.4]), 0.05]]);
    for (const s of [1, -1]) { const e = H.b[s], a = H.a[s], hoch = h === 'steh'; if (hoch) m.at(e.W, [-62, s * 24, 0], () => fuss(m, s, [0, 0, 0], [0, 0, 0], { s: 1.12, tris: 460 })); else m.at(e.W, [118, 0, 0], () => fuss(m, s, [0, 0, 0], [0, 0, 0], { s: 1.05, tris: 420 }));
      const frei = P, R = frei ? handraum([s * 0.12, 0.45, 0.88], [0, 0.88, -0.45]) : h === 'steh' ? (s > 0 ? handraum([-0.2, 0.55, 0.8], [0.9, 0.2, 0]) : handraum([-0.3, -0.1, 0.9], [0, 1, 0.1])) : handraum([s * 0.12, -0.02, 1], [0, 1, 0]); const rassel = h === 'steh' && s > 0;
        hand(m, s, a.W, R, { s: 1.12, l: 0.92, d: 1.35, kralle: 0.013, nagel: T.grey, tris: 860, g: rassel ? [32, 58, 46] : frei ? [-24, 30, 32] : [-8, 26, 16], sp: rassel ? 0.5 : 1.15 });
      if (rassel) m.at(a.W, R, () => m.at([0, -0.036, 0.1], [0, -88, 0], () => { m.add(K.cyl(0.0125, 0.24, 8, 0.004), { tone: T.white }, [0, 0, 0.03], [90, 0, 0]); m.add(K.torus(0.03, 0.007, m.nr(14, 8), 4), { tone: T.white }, [0, 0, -0.12], [0, 0, 90]);
        m.at([0, 0.0, 0.2], [80, 0, 180], () => { const k = new Form(0.014).ball([0, 0.012, 0], [0.056, 0.058, 0.064]).ball([0, -0.036, 0.024], [0.034, 0.03, 0.034]).mirror(z => z.ball([0.022, -0.002, 0.058], [0.0155, 0.015, 0.024], { cut: true, k: 0.005 })).ball([0, -0.024, 0.06], [0.006, 0.01, 0.014], { cut: true, k: 0.003 });
        m.add(k, { h: 0.0075, tris: 460, lokal: p => Math.hypot(abs(p[0]) - 0.022, p[1] + 0.002) < 0.015 && p[2] > 0 ? 0.04 : T.paper }); m.at([0, -0.05, 0.048], () => gebiss(m, { n: 7, w: 0.022, d: 0.016, l: 0.011, auf: -1, fleisch: 0, seed: 2 })); }); })); }
    amKopf(m, H, 1.62, () => {
      const kf = P ? 44 : h === 'geh' ? 16 : 6, a = kf / 57.3, G = [0, -0.045, 0], kief = p => { const y = p[1] - G[1], z = p[2] - G[2]; return [p[0], G[1] + y * cos(a) - z * sin(a) - (P ? 0.012 : 0), G[2] + z * cos(a) + y * sin(a)]; }, kt = (p, r) => [...kief(p), r];
      const k = new Form(0.03).ball([0, 0.055, -0.025], [0.116, 0.112, 0.122]).ball([0, -0.03, 0.03], [0.086, 0.07, 0.075]).mirror(z => z.ball([0.058, -0.045, 0.055], [0.042, 0.038, 0.036], { k: 0.024 }).ball([0.11, 0.0, -0.02], [0.012, 0.03, 0.021], { k: 0.01, rot: [0, 20, -8] }).tube([[0.075, -0.05, 0, 0.024], kt([0.052, -0.085, 0.04], 0.022), kt([0, -0.1, 0.066], 0.024)],
        { k: 0.022 }));
      k.ball([0, -0.012, 0.105], [0.014, 0.011, 0.012], { k: 0.01 }).mirror(z => z.ball([0.0065, -0.019, 0.113], [0.0036, 0.0036, 0.006], { cut: true, k: 0.002 }).ball([0.041, 0.012, 0.108], [0.0245, 0.0195, 0.034], { cut: true, k: 0.01 })); if (kf < 20) k.ball([0, -0.06, 0.04], [0.06, 0.045, 0.045]);
      const u = kief([0, -0.062, 0.092]), O = [0, -0.046, 0.094], mi = V.mix(O, u, 0.5), w = max(0.005, V.len(V.sub(O, u)) / 2); k.ball([0, mi[1], mi[2] - 0.004], [0.045 + w * 0.28, w, 0.07], { cut: true, k: 0.007, rot: [kf / 2, 0, 0] }); if (P) k.ball([0, mi[1], 0.02], [0.034, w * 0.65, 0.045], { cut: true, k: 0.01 });
      k.warp((x, y, z, d) => abs(d) > 0.016 ? d : d + 0.0018 * noise(x * 26, y * 26, z * 26) - 0.0022 * weich(0.75, 0.98, 1 - abs(noise(x * 13 + 3, y * 13, z * 13))) * weich(0.02, 0.06, y));
        const inM = p => (Math.hypot(p[0] / (0.047 + w * 0.28), (p[1] - mi[1]) / (w + 0.003), (p[2] - mi[2] + 0.004) / 0.075) < 1.04 && p[2] < 0.1) || (P && Math.hypot(p[0] / 0.037, (p[1] - mi[1]) / (w * 0.65 + 0.004), (p[2] - 0.02) / 0.048) < 1.06);
      m.add(k, { h: 0.0074, tris: 3000, lokal: p => inM(p) ? 0.035 : T.white * (0.22 + 0.78 * weich(0.016, 0.036, Math.hypot(abs(p[0]) - 0.041, p[1] - 0.012, (p[2] - 0.09) * 0.7))) * (1 - 0.14 * weich(0.1, 0.6, noise(p[0] * 14, p[1] * 14, p[2] * 14))) });
      for (const s of [1, -1]) { m.at([s * 0.041, 0.012, 0.079], [0, 0, 0], () => { m.add(K.ball(0.0195, m.fein ? 14 : 8), { tone: 0.025, gloss: 1, line: 0.5 }); m.add(K.ball(P ? 0.0052 : 0.0042, 7), GLUT, [0.0, 0.0, 0.0178]); lid(m, 0.0212, P ? 38 : 20, 76, { tone: T.paper }, s * -14); });
        if (m.fein) { m.stroke(k, [[s * 0.018, 0.034, 0.12], [s * 0.042, 0.042, 0.11], [s * 0.068, 0.03, 0.09]], 0.0028, st(T.paper)); m.stroke(k, [[s * 0.022, -0.014, 0.12], [s * 0.044, -0.017, 0.11], [s * 0.062, -0.006, 0.095]], 0.0024, st(T.paper)); m.stroke(k, [[s * 0.018, -0.028, 0.12], [s * 0.045, -0.032, 0.11], [s * 0.066, mi[1], 0.08]], 0.003, st(T.paper));
        } klecks(m, k, [[[s * 0.06, -0.06, 0.12], 0.02]]); }
      adern(m, k, [[[0.07, 0.07, 0.07], [0.1, 1, -0.4], 0.12], [[-0.075, 0.06, 0.07], [0, 1, -0.3], 0.13], [[0.03, 0.09, 0.09], [-0.2, 1, -0.4], 0.1], [[-0.03, 0.08, 0.1], [0.3, 1, -0.2], 0.1], [[0.1, 0.03, 0.03], [0, 1, -0.6], 0.1], [[0.07, -0.05, 0.08], [0.5, -0.6, 0], 0.06]], T.mid, { w: 0.0032 });
      const ro = 0.042 + w * 0.26; for (const [z, l, sp, n] of [[0.0, P ? 0.021 : 0.014, 0.25, 12], [-0.02, 0.016, 0.7, 10]]) { if (z < 0 && !P) continue; m.at(V.add(O, [0, 0.003, z - 0.008]), () => gebiss(m, { n, w: ro + z * 0.4, d: 0.035, l, auf: -1, spitz: sp, wirr: 0.55, seed: 51 + n }));
        m.at(kief([0, -0.066, 0.084 + z]), [kf, 0, 0], () => gebiss(m, { n: n - 1, w: (ro + z * 0.4) * 0.92, d: 0.035, l: l * 0.9, auf: 1, spitz: sp, wirr: 0.55, seed: 57 + n })); }
      if (P) { zunge(m, [[0, -0.075, 0.0, 0.018], [...kief([0, -0.05, 0.045]), 0.019], [...kief([0.004, -0.045, 0.085]), 0.017], [...V.add(kief([0.012, -0.05, 0.11]), [0, -0.012, 0]), 0.011], [...V.add(kief([0.016, -0.06, 0.112]), [0, -0.045, 0]), 0.004]], { tris: 300 });
        for (const x of [-0.045, -0.026, -0.006, 0.02, 0.042]) faden(m, [x, O[1] - 0.008, 0.088 - abs(x) * 0.5], V.add(kief([x * 0.88, -0.056, 0.082 - abs(x) * 0.5]), [0, 0, 0]), 0.0011, zf(x * 99) < 0.6 ? { tone: T.light, kind: 0 } : {}); for (const [x, l] of [[-0.02, 0.05], [0.006, 0.08], [0.026, 0.04]]) tropf(m, kief([x, -0.112, 0.07]), l, 0.0022); }
      if (kf > 10) m.stroke(k, Array.from({ length: 13 }, (_, i) => { const e = i / 12 * TAU; return [cos(e) * (0.048 + w * 0.28), mi[1] + sin(e) * (w + 0.003), mi[2] + 0.012]; }), 0.0044, { ...BL, kindBlood: 1, under: 0.1, even: true, seg: 2 });
      // Häubchen mit Rüsche und Schleife, dazu eine Locke
      m.at([0, 0.03, -0.02], [-16, 0, 0], () => { m.add(new Form(0.01).ball([0, 0.03, -0.004], [0.127, 0.124, 0.132]).ball([0, 0.02, 0.09], [0.112, 0.115, 0.1], { cut: true, k: 0.006 }).box([0, -0.125, 0], [0.2, 0.06, 0.2], 0, { cut: true, k: 0.01 }).warp((x, y, z, d) => abs(d) > 0.015 ? d : d + 0.0035 * sin(Math.atan2(x, y - 0.03) * 16) * weich(-0.13, 0.03, z)),
        { tone: T.light, h: 0.0105, tris: 760 }); flaeche(m, (u, v) => { const e = -0.62 + u * (PI + 1.24), r = 0.113 + v * 0.03, z = 0.033 + v * 0.018 + 0.011 * sin(u * 95) * v; return [cos(e) * r, 0.026 + sin(e) * r, z]; }, m.fein ? 40 : 18, m.fein ? 2 : 1, { innen: true, dick: 0.002, mat: { tone: T.white, line: 0.6 } }); });
      m.add(K.tube(Array.from({ length: 12 }, (_, i) => { const t = i / 11, e = t * 10; return [sin(e) * 0.014 * (1 - t), 0.158 - t * 0.012 + cos(e) * 0.014 * (1 - t), 0.055 + t * 0.022, 0.0042 * (1 - t * 0.7)]; }), 4, { n: 1 }), { tone: T.ink, line: 0.4 }); m.point('maul', P ? mi : [0, -0.055, 0.095]);
    });
  });
  return m;
}

// --- Verweste Braut ---
function braut(h, q) {
  const m = new Wesen(2.1, q), P = h === 'pack', dr = h === 'steh' ? 54 : 0;
  m.at([0, 0, 0], [0, dr, 0], () => {
    const H = haltung({ arm: [0.3, 0.28], sb: 0.155, sy: 0.1, ...{
      steh: { becken: [[0, 0.99, 0], [0, 0, 0]], brust: [[0, 1.36, 0], [8, 0, 4]], kopf: [[-0.02, 1.68, 0.06], [16, -46, -13]], hL: [0.06, 1.1, 0.27], hR: [-0.07, 1.12, 0.26], pL: [1, -0.5, -0.2], pR: [-1, -0.5, -0.2] },
      geh: { becken: [[0, 0.98, 0.02], [4, 0, 0]], brust: [[0, 1.34, 0.07], [13, -7, 0]], kopf: [[0.01, 1.65, 0.16], [4, 4, 15]], hL: [0.1, 1.08, 0.33], hR: [-0.26, 1.24, 0.48], pL: [1, -0.4, 0], pR: [-1, -0.6, 0] },
      pack: { becken: [[0, 0.95, -0.2], [12, 0, 0]], brust: [[0, 1.29, -0.07], [24, 0, 0]], kopf: [[0, 1.57, 0.12], [-8, 0, -10]], hL: [0.3, 1.5, 0.43], hR: [-0.32, 1.3, 0.46], pL: [1, -0.2, -0.1], pR: [-1, -0.5, -0.1] } }[h] });
    const c = H.C.xf, B = H.B.p, zg = { steh: 0.02, geh: 0.16, pack: 0.08 }[h], stoff = p => T.paper * (1 - 0.42 * weich(0.65, 0.0, p[1])) * (0.88 + 0.16 * noise(p[0] * 7, p[1] * 5, p[2] * 7));
    // Mieder, links aufgerissen: Rippen und Lunge liegen frei
    const LO = c([0.055, -0.02, 0.085]), f = new Form(0.03); rumpf(f, H, [0.09, 0.055, 0.078, 0.05], 0.05); f.ball(LO, 0.078, { cut: true, k: 0.008 }); knitter(f, 0.004, 22); m.add(f, { h: 0.0115, tris: 1500, lokal: p => V.len(V.sub(p, LO)) < 0.085 ? 0.05 : p[1] > c([0, 0.075, 0])[1] ? T.white : stoff(p) });
    m.at(H.C.p, H.C.r, () => { for (let i = 0; i < 6; i++) { const y = 0.045 - i * 0.026; m.add(K.tube([[0.115, y + 0.012, 0.02, 0.0068], [0.1, y, 0.075, 0.0072], [0.055, y - 0.012, 0.1, 0.007], [0.004, y - 0.004, 0.096, 0.006]], m.fein ? 6 : 4, { n: m.fein ? 3 : 1 }), { tone: i === 3 ? T.light : T.white, line: 0.6 });
      } m.add(new Form(0.01).ball([0.05, -0.02, 0.045], [0.052, 0.07, 0.035]).warp((x, y, z, d) => d + 0.003 * noise(x * 70, y * 70, z * 70)), { ...BL, line: 0, h: 0.012, tris: 220 });
      if (m.fein) for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, [p, n] = f.snap([0, 0, 0]); void p; void n; const r = 0.074 + 0.012 * zf(i, 1); m.add(K.tube([[0.055 + cos(a) * r, -0.02 + sin(a) * r, 0.098 - abs(cos(a)) * 0.022, 0.0058], [0.055 + cos(a) * r * 0.82, -0.02 + sin(a) * r * 0.82, 0.12 - abs(cos(a)) * 0.02, 0.002]], 4, { n: 1, flat: [2, 0.6] }),
      { tone: T.light, line: 0.5 }); } });
    for (let i = 0; i < 4; i++) { const y = -0.1 - i * 0.032; m.stroke(f, [c([-0.045, y, 0.2]), c([0.035, y - 0.022, 0.2])], 0.005, st(T.paper, { even: true })); m.stroke(f, [c([0.035, y, 0.2]), c([-0.045, y - 0.022, 0.2])], 0.005, st(T.paper, { even: true })); }
    // Rock in Stufen mit zerfressener Spitze und Schleppe
    const ro = [[...H.B.xf([0, 0.08, 0]), 0.1, 0.078], [B[0], B[1] - 0.06, B[2], 0.16, 0.13], [B[0], B[1] - 0.45, B[2] - zg * 0.6, 0.27, 0.25], [B[0], 0.02, B[2] - zg - 0.04, 0.39, 0.4]], kl = tuch(m, ro, { falten: 11, tief: 0.12, zack: 0.07, nu: m.nr(56, 26), nv: m.nr(16, 8), mat: { lokal: stoff } });
    for (const [v0, v1] of [[0.18, 0.5], [0.5, 0.8]]) tuch(m, [0, 0.5, 1].map(t => { const v = v0 + (v1 - v0) * t, i = min(2, Math.floor(v * 3)), w = v * 3 - i, r = V.mix(ro[i], ro[i + 1], w), y = [0, 1, 2].map(k => ro[i][k] + (ro[i + 1][k] - ro[i][k]) * w), rx = ro[i][3] + (ro[i + 1][3] - ro[i][3]) * w, rz = ro[i][4] + (ro[i + 1][4] - ro[i][4]) * w; void r;
      return [...y, rx + 0.012 + 0.022 * t, rz + 0.012 + 0.022 * t]; }), { falten: 15, tief: 0.1, zack: 0.42, seed: 5 + v0 * 10, nu: m.nr(52, 24), nv: m.nr(4, 2), mat: { lokal: p => stoff(p) * 1.08 } });
    klecks(m, kl, [[[B[0] + 0.06, B[1] - 0.1, B[2] + 0.4], 0.09], [[B[0] - 0.1, 0.34, B[2] + 0.5], 0.09]]); klecks(m, f, [[c([-0.05, 0.02, 0.2]), 0.05], [c([0.03, -0.12, 0.2]), 0.045]]);
    // Arme: links Fleischreste auf Knochen, rechts mit langem Spitzenhandschuh
    const g = new Form(0.013); { const a = H.a[-1]; glied(g, a, [0.036, 0.027, 0.0195], { knochen: 1, mager: 1 }); } hals(g, H, 0.031); { const a = H.a[1]; g.tube([[...a.S, 0.036], [...V.mix(a.S, a.E, 0.55), 0.031], [...V.mix(a.S, a.E, 0.7), 0.012]]); g.cone(V.mix(a.S, a.E, 0.55), a.E, 0.0125, 0.012); g.ball(a.E, [0.021, 0.021, 0.021]);
      const sn = V.mul(V.norm(V.cross(a.d, [0, 1, 0])), 0.0095); g.cone(V.add(a.E, sn), V.add(a.W, sn), 0.0085, 0.0075).cone(V.sub(a.E, sn), V.sub(a.W, sn), 0.0085, 0.0075); } m.add(g, { h: 0.0088, tris: 1150, tone: T.paper });
      { const a = H.a[1]; m.at(V.mix(a.S, a.E, 0.58), blick(V.sub(a.E, a.S)), () => { m.add(K.torus(0.026, 0.0085, m.nr(14, 8), 5), { ...BL }, [0, 0, 0], [90, 0, 0]); for (let i = 0; i < m.nr(7, 4); i++) { const w = i * 0.9;
      m.add(K.tube([[cos(w) * 0.024, sin(w) * 0.024, 0, 0.006], [cos(w) * 0.022, sin(w) * 0.022, 0.04, 0.0045], [cos(w) * 0.03, sin(w) * 0.03, zw(i, 0.06, 0.11), 0.001]], 4, { n: 1 }), i % 2 ? BL : { tone: T.light, line: 0.5 }); } }); }
    { const a = H.a[-1]; tuch(m, [[...V.mix(a.S, a.E, 0.78), 0.034, 0.034], [...a.E, 0.033, 0.033], [...V.mix(a.E, a.W, 0.6), 0.031, 0.031], [...V.mix(a.E, a.W, 0.98), 0.025, 0.025]], { falten: 5, tief: 0.08, zack: 0.3, nu: m.nr(14, 8), nv: m.nr(8, 4), seite: [0, 0.3, 1], mat: { tone: T.white } }); }
    const halt = h !== 'pack', RL = halt ? handraum([-0.5, 0.1, 0.75], [0.55, 0.4, 0.45]) : handraum([0.15, 0.45, 0.88], [0, 0.88, -0.45]), RR = halt && h === 'steh' ? handraum([0.5, 0.12, 0.7], [-0.55, 0.35, 0.5]) : handraum([-0.12, 0.42, 0.9], [0, 0.9, -0.42]); hand(m, 1, H.a[1].W, RL, { l: 1.5, d: 0.72, kralle: 0.024, tris: 880, g: halt ? [22, 44, 34] : [-26, 32, 34] });
      hand(m, -1, H.a[-1].W, RR, { l: 1.35, kralle: 0.022, tris: 820, ton: T.white, g: halt && h === 'steh' ? [22, 44, 34] : [-22, 32, 34] });
    // Strauß: tote Rosen und Knochenfinger
    if (halt) { const S = V.add(H.a[1].W, [-0.06, 0.0, 0.075]); m.at(S, [18, 0, 0], () => { m.add(K.cyl(0.018, 0.15, 7, 0.004, 0.026), { tone: T.white }, [0, -0.07, 0]); for (let i = 0; i < 7; i++) { const a = i * 0.9, r = i ? 0.055 : 0, x = cos(a) * r, z = sin(a) * r, y = 0.075 - (i ? 0.018 : 0);
      if (i % 3 === 1) m.at([x, y - 0.04, z], [z * 500, 0, -x * 500], () => { for (const [y0, l, w] of [[0, 0.036, 0.0072], [0.038, 0.028, 0.0062], [0.067, 0.02, 0.005]]) m.add(K.tube([[0, y0, 0, w], [0, y0 + l * 0.5, 0, w * 0.66], [0, y0 + l, 0, w * 0.9]], 5, { n: 1 }), { tone: T.white, line: 0.6 }); });
      else m.at([x, y, z], [z * 520, i * 40, -x * 520], () => { for (let k = 0; k < (m.fein ? 7 : 5); k++) { const b = k * 2.2, s = 1 - k * 0.09; flaeche(m, (u, v) => { const w = (u - 0.5) * 1.9, R = (0.012 + 0.017 * sin(v * 1.9)) * s; return [cos(b + w) * R, v * 0.036 * (1 - 0.12 * k * 0.4) - 0.01, sin(b + w) * R]; }, 3, 2,
      { innen: true, wende: true, dick: 0.0015, mat: { tone: k % 2 ? 0.1 : 0.2, line: 0.6 } }); } }); } tropf(m, [0.01, -0.13, 0], 0.09, 0.003); }); }
    amKopf(m, H, 1, () => {
      // Linke Gesichtshälfte Haut, rechte blanker Knochen mit bloßen Zähnen
      const Q = kopfform({ auf: P ? 50 : h === 'geh' ? 14 : 5, dehn: P ? 0.028 : 0, hals: 0, mager: 1, nase: 'loch' }), kn = p => p[0] < -0.004 + 0.012 * noise(p[1] * 40, p[2] * 40, 2) && p[1] < 0.062 + 0.01 * noise(p[0] * 60, 3, p[2] * 40); Q.f.ball([-0.048, Q.mitte[1], 0.055], [0.036, 0.03 + Q.weit * 0.9, 0.04], { cut: true, k: 0.01 });
        Q.f.warp((x, y, z, d) => abs(d) < 0.02 && z > 0 && kn([x, y, z]) ? d + 0.0032 : d); const hh = hautton(Q, T.light, { schmutz: 0.3 }), hk = hautton(Q, T.white, { schmutz: 0.1 }), wa = p => Math.hypot((p[0] + 0.048) / 0.037, (p[1] - Q.mitte[1]) / (0.032 + Q.weit * 0.9), (p[2] - 0.055) / 0.042) < 1.03;
      m.add(Q.f, { h: 0.0064, tris: 2600, lokal: p => wa(p) ? 0.05 : kn(p) ? hk(p) : hh(p) }); maulwerk(m, Q, { n: 15, spitz: 0.25, wirr: 0.5, l: P ? 0.016 : 0.0125, zunge: 0.09, seed: 61 }); runzeln(m, Q, T.paper);
      m.stroke(Q.f, [[-0.004, 0.09, 0.1], [0.002, 0.055, 0.12], [-0.006, 0.02, 0.12], [0.004, -0.01, 0.12], [-0.002, -0.042, 0.115]], 0.0052, { ...BL, kindBlood: 1, under: 0.1 }); m.stroke(Q.f, [[-0.006, 0.066, 0.12], [-0.045, 0.062, 0.09], [-0.08, 0.055, 0.04]], 0.005, { ...BL, kindBlood: 1, under: 0.1 });
        if (m.fein) for (let i = 0; i < 4; i++) faden(m, [-0.052, -0.03 + 0.002 * i, 0.066 - i * 0.012], V.add(Q.kief([-0.05, -0.082, 0.05 - i * 0.01]), [0, 0.004, 0]), 0.0024, i % 2 ? {} : { tone: T.light, kind: 0 });
      m.at([0.033, -0.001, 0.071], [0, 0, 0], () => { auge(m, 0.0188, { trueb: P ? 0 : 1, iris: 0.4, pupille: 0.11 }); lid(m, 0.0204, P ? 36 : 22, 74, { tone: T.light }, -10); }); m.add(K.ball(P ? 0.0078 : 0.0062, 7), GLUT, [-0.033, -0.002, 0.074]); adern(m, Q.f, [[[0.06, 0.05, 0.06], [0, 1, -0.3], 0.08], [[0.05, -0.05, 0.07], [0.2, -1, 0], 0.06]], T.mid, { w: 0.0022 });
      m.add(new Form(0.02).ball([0, 0.056, -0.028], [0.086, 0.095, 0.102]).ball([0, 0.0, 0.09], [0.072, 0.1, 0.075], { cut: true, k: 0.02 }).box([0, -0.12, 0], [0.2, 0.08, 0.2], 0, { cut: true, k: 0.02 }).warp((x, y, z, d) => abs(d) > 0.012 ? d : d + 0.0024 * sin(Math.atan2(x, z + 0.03) * 32)), { tone: 0.05, h: 0.0105, tris: 460 });
        haare(m, { n: 44, l: 0.4, dicke: 0.0048, wo: i => [(i % 2 ? 1 : -1) * zw(i, 0.75, 2.9, 1), zw(i, -0.1, 0.75, 2)], wirr: 0.8 });
      // Dornenkranz und Schleierbahnen
      m.add(K.tube(Array.from({ length: m.nr(20, 11) + 1 }, (_, i, n = m.nr(20, 11)) => { const a = i / n * TAU; return [sin(a) * 0.09, 0.105 + 0.007 * sin(i * 2.4) + cos(a) * 0.012, -0.02 + cos(a) * 0.1, 0.0052]; }), 5, { n: 1, open: true }), { tone: T.coal });
        for (let i = 0; i < m.nr(15, 8); i++) { const a = i / m.nr(15, 8) * TAU, p = [sin(a) * 0.092, 0.106 + cos(a) * 0.012, -0.02 + cos(a) * 0.102]; if (i % 3) m.add(K.tube([[...p, 0.003], [p[0] + sin(a + i) * 0.02, p[1] + 0.018 * (i % 2 ? 1 : 0.3), p[2] + cos(a + i) * 0.02, 0.0004]], 3, { n: 0 }), { tone: T.coal, line: 0.4 });
        else m.at(p, blick([sin(a), 0.25, cos(a)]), () => { m.add(K.ball([0.018, 0.018, 0.011], m.fein ? 8 : 5), { tone: 0.13 }); if (m.fein) m.add(K.torus(0.012, 0.004, 8, 4), { tone: 0.22 }, [0, 0, 0.008], [90, 0, 0]); }); }
      const u = m.hin([0, -1, 0]), bk = m.hin([0, 0, -1]); for (let i = 0; i < m.nr(7, 5); i++) { const n = m.nr(7, 5), a0 = 1.05 + i / n * (TAU - 2.1), a1 = a0 + (TAU - 2.1) / n * 1.08, L = zw(i, 0.55, 0.95, 5), O2 = a => [sin(a) * 0.097, 0.105, -0.02 + cos(a) * 0.106];
        flaeche(m, (x, v) => { const a = a0 + (a1 - a0) * x, z = v * (1 - 0.35 * zf(Math.round(x * 4) + i * 5, 2)), p = O2(a), r = 1 + 0.55 * sin(min(1, z * 2.2) * PI / 2) * 0.5; return V.add([p[0] * r, p[1] - 0.0, (p[2] + 0.02) * r - 0.02], V.add(V.mul(u, L * z), V.add(V.mul(bk, (0.09 + zg) * z * z), [0.014 * sin(v * 8 + i * 2), 0, 0.012 * cos(v * 7 + i)]))); }, m.fein ? 4 : 2,
        m.fein ? 7 : 4, { innen: true, wende: true, mat: { tone: T.light, line: 0.6 } }); }
      if (P) for (const [x, l] of [[-0.016, 0.08], [0.014, 0.12]]) tropf(m, Q.kief([x, -0.108, 0.09]), l, 0.0024); m.point('maul', Q.mitte);
    });
  });
  return m;
}

// --- Kapuzenmann mit Schädellaterne ---
function laterner(h, q) {
  const m = new Wesen(2.3, q), P = h === 'pack', dr = h === 'steh' ? -52 : 0;
  m.at([0, 0, 0], [0, dr, 0], () => {
    const H = haltung({ arm: [0.33, 0.31], sb: 0.18, sy: 0.1, ...{
      steh: { becken: [[0, 1.02, 0], [0, 0, 0]], brust: [[0, 1.42, 0.0], [14, 0, 0]], kopf: [[0, 1.74, 0.13], [16, 40, 8]], hL: [0.33, 1.3, 0.38], hR: [-0.2, 0.92, 0.18], pL: [1, -0.7, 0], pR: [-1, 0, -0.5] },
      geh: { becken: [[0, 1.0, 0.02], [5, 0, 0]], brust: [[0, 1.39, 0.09], [20, 5, 0]], kopf: [[0, 1.69, 0.25], [12, -3, -7]], hL: [0.27, 1.5, 0.5], hR: [-0.23, 1.02, 0.3], pL: [1, -0.6, 0], pR: [-1, -0.2, -0.3] },
      pack: { becken: [[0, 0.98, -0.24], [12, 0, 0]], brust: [[0, 1.34, -0.1], [26, 0, 0]], kopf: [[0, 1.62, 0.1], [0, 0, -5]], hL: [0.42, 1.72, 0.34], hR: [-0.33, 1.36, 0.48], pL: [1, 0, -0.2], pR: [-1, -0.5, -0.1] } }[h] });
    const c = H.C.xf, B = H.B.p, zg = { steh: 0.02, geh: 0.16, pack: 0.1 }[h], ro = p => 0.17 - 0.05 * weich(0.9, 0.1, p[1]) + 0.05 * noise(p[0] * 6, p[1] * 4, p[2] * 6);
    const kl = tuch(m, [[...c([0, 0.16, -0.02]), 0.07, 0.07], [...c([0, 0.115, -0.01]), 0.18, 0.105], [...c([0, 0.0, 0.0]), 0.19, 0.14], [...V.mix(H.C.p, B, 0.75), 0.155, 0.13], [B[0], B[1] - 0.45, B[2] - zg * 0.5, 0.235, 0.21], [B[0], 0.02, B[2] - zg, 0.33, 0.33]], { falten: 9, tief: 0.17, zack: 0.16, nu: m.nr(52, 26), nv: m.nr(22, 11), mat: { lokal: ro } });
    // Schulterkragen, Strick, Flicken
    const kr = tuch(m, [[...c([0, 0.185, -0.015]), 0.085, 0.085], [...c([0, 0.125, -0.01]), 0.215, 0.14], [...c([0, -0.02, 0.0]), 0.255, 0.19]], { falten: 10, tief: 0.12, zack: 0.45, seed: 3, nu: m.nr(38, 20), nv: m.nr(6, 4), innen: true, mat: { tone: 0.11 } }); gurt(m, kl, V.mix(H.C.p, B, 0.82), [4, 0, 0], 0.24, 0.22, 0.0125, { tone: T.grey }, [1, 1]);
      for (const [x, l] of [[0.03, 0.34], [0.055, 0.26]]) { const [p] = kl.snap(V.add(V.mix(H.C.p, B, 0.84), [x, 0, 0.3])); m.add(K.tube([[...V.add(p, [0, 0, 0.012]), 0.011], [...V.add(p, [0.01, -l * 0.5, 0.045]), 0.0105], [...V.add(p, [0.004, -l, 0.075]), 0.011]], 5, { n: 2 }), { tone: T.grey }); m.add(K.ball([0.019, 0.022, 0.019], 7), { tone: T.grey }, V.add(p, [0.004, -l, 0.075])); }
    naht(m, kl, [[B[0] - 0.08, B[1] - 0.12, B[2] + 0.4], [B[0] - 0.06, B[1] - 0.3, B[2] + 0.4]], 0.006, 0.016, 7, { u: 0.12, faden: T.grey, flach: 1 }); klecks(m, kl, [[[B[0] + 0.07, B[1] - 0.16, B[2] + 0.4], 0.08], [[B[0] - 0.05, 0.42, B[2] + 0.5], 0.08]]);
    for (const s of [1, -1]) { const a = H.a[s]; tuch(m, [[...V.mix(a.S, a.E, -0.3), 0.03, 0.03], [...V.mix(a.S, a.E, 0.0), 0.08, 0.08], [...a.E, 0.072, 0.072], [...V.mix(a.E, a.W, 0.5), 0.092, 0.092], [...V.add(V.mix(a.E, a.W, 0.86), [0, -0.03, 0]), 0.12, 0.13]], { falten: 6, tief: 0.17, zack: 0.22, nu: m.nr(22, 12), nv: m.nr(10, 6), seite: [0, 0.4, 1], mat: { tone: 0.13 } }); }
    // Knochenhände
    const g = new Form(0.01); for (const s of [1, -1]) { const a = H.a[s], n = V.mul(V.norm(V.cross(a.d, [0.1, 1, 0])), 0.0095); g.cone(V.add(V.mix(a.E, a.W, 0.3), n), V.add(a.W, n), 0.009, 0.0085).cone(V.sub(V.mix(a.E, a.W, 0.3), n), V.sub(a.W, n), 0.009, 0.0085); } m.add(g, { tone: T.white, h: 0.0085, tris: 300 });
      const RL = handraum(P ? [0.1, 0.35, 0.9] : [0.05, 0.1, 1], [0, 1, -0.1]), RR = P ? handraum([-0.12, 0.42, 0.9], [0, 0.9, -0.42]) : handraum(V.norm(V.add(H.a[-1].d, [0, -0.2, 0.2])), [-1, 0, 0.2]); hand(m, 1, H.a[1].W, RL, { l: 1.45, d: 0.78, kralle: 0.018, ton: T.white, g: [40, 64, 48], sp: 0.5, tris: 820 });
      hand(m, -1, H.a[-1].W, RR, { l: 1.75, d: 0.78, s: 1.06, kralle: 0.026, ton: T.white, g: P ? [-26, 32, 36] : [-2, 30, 28], tris: 860 });
    // Laterne: Kette, Bügel, Schädel mit Kerze darin
    const G = V.add(H.a[1].W, turn(RL, [0, -0.045, 0.085])), pend = h === 'geh' ? [0.02, -0.21, 0.05] : P ? [0.1, -0.19, 0.03] : [0, -0.21, 0]; const La = V.add(G, pend); for (let i = 0, n = m.fein ? 6 : 4; i < n; i++) m.at(V.mix(G, V.add(La, [0, 0.11, 0]), i / (n - 1) * 0.92), [90, i % 2 ? 90 : 0, 0],
      () => m.add(K.torus(0.0125, 0.0032, m.fein ? 9 : 6, 4), { tone: T.mid, gloss: 0.6, line: 0.6 }));
    m.at(La, [P ? -8 : 4, P ? 14 : 0, P ? -20 : h === 'geh' ? -6 : 0], 1.12, () => { const k = new Form(0.016).ball([0, 0.025, -0.008], [0.07, 0.072, 0.08]).ball([0, -0.03, 0.03], [0.044, 0.04, 0.042]).mirror(z => z.ball([0.044, -0.02, 0.046], [0.017, 0.012, 0.02], { k: 0.01 }).ball([0.028, 0.002, 0.076], [0.02, 0.0185, 0.032], { cut: true, k: 0.006 }).ball([0.006, -0.028, 0.076],
      [0.0065, 0.012, 0.018], { cut: true, k: 0.003, rot: [0, 0, 12] }).tube([[0.05, -0.025, 0.0, 0.012], [0.044, -0.064, 0.022, 0.012], [0.02, -0.084, 0.058, 0.011], [0, -0.086, 0.063, 0.011]], { k: 0.01 })).ball([0, 0.1, -0.008], [0.036, 0.022, 0.036], { cut: true, k: 0.004 }).box([0, -0.062, 0.05], [0.03, 0.0045, 0.03], 0, { cut: true, k: 0.002 });
      const offen = p => (Math.hypot(abs(p[0]) - 0.028, p[1] - 0.002) < 0.021 && p[2] > 0.02) || (Math.hypot(abs(p[0]) - 0.006, p[1] + 0.028) < 0.012 && p[2] > 0.05); m.add(k, { h: 0.0072, tris: 1050, lokal: p => offen(p) ? T.white : T.paper * (0.85 + 0.15 * noise(p[0] * 30, p[1] * 30, p[2] * 30)) });
      m.add(new Form(0).mirror(z => z.ball([0.028, 0.002, 0.056], [0.0165, 0.0155, 0.0095])).mirror(z => z.ball([0.006, -0.027, 0.062], [0.0045, 0.0085, 0.006], { k: 0.001 })), { ...GLUT, h: 0.0055, tris: 150 });
      for (const [y, n, l, au] of [[-0.047, 9, 0.012, -1], [-0.079, 8, 0.012, 1]]) m.at([0, y, 0.066], () => gebiss(m, { n, w: 0.028, d: 0.022, l, auf: au, fleisch: 0, seed: n, wirr: 0.3 })); m.add(K.lathe([[0.036, 0], [0.041, 0.004], [0.041, 0.012], [0.03, 0.022], [0.012, 0.03], [0, 0.031]], m.nr(16, 9)), { tone: T.coal, gloss: 0.5 }, [0, 0.082, -0.008]);
        m.add(K.torus(0.014, 0.0035, m.fein ? 10 : 6, 4), { tone: T.mid, gloss: 0.6 }, [0, 0.122, -0.008], [90, 0, 0]); if (m.fein) for (const s of [1, -1]) { m.stroke(k, [[s * 0.03, 0.08, 0.06], [s * 0.038, 0.055, 0.07], [s * 0.03, 0.04, 0.08]], 0.0024, st(T.paper, { seg: 1 }));
        m.add(K.tube([[s * 0.045, 0.085, -0.008, 0.0035], [s * 0.078, 0.03, -0.004, 0.0035], [s * 0.056, -0.03, 0.004, 0.0035]], 4, { n: 2 }), { tone: T.coal, gloss: 0.5 }); } for (const [x, z, l] of [[0.02, 0.064, 0.05], [-0.022, 0.058, 0.035]]) m.add(K.tube([[x, -0.092, z, 0.005], [x, -0.092 - l * 0.6, z, 0.0034], [x, -0.092 - l, z, 0.004]], 5, { n: 1 }), { tone: T.white, line: 0.4 });
        m.point('licht', [0, 0, 0.03]); });
    amKopf(m, H, 1.1, () => {
      // Kapuze: außen Stoff, innen Nacht
      const k = new Form(0.03).ball([0, 0.04, -0.03], [0.135, 0.165, 0.145]).ball([0, -0.06, -0.02], [0.13, 0.12, 0.13]).tube([[0, 0.14, -0.08, 0.075], [0, 0.17, -0.16, 0.045], [0.015, 0.13, -0.23, 0.02], [0.02, 0.08, -0.25, 0.008]], { k: 0.05 }).tube([[0, 0.17, 0.02, 0.04], [0, 0.155, 0.09, 0.022]], { k: 0.04 }).ball([0, -0.015, 0.1],
        P ? [0.112, 0.148, 0.135] : [0.088, 0.128, 0.12], { cut: true, k: 0.012 }).box([0, -0.24, 0], [0.3, 0.08, 0.3], 0, { cut: true, k: 0.02 }).warp((x, y, z, d) => abs(d) > 0.03 ? d : d + 0.0065 * sin(Math.atan2(x, y + 0.02) * 9 + z * 25) * weich(0.1, -0.05, z) + 0.004 * noise(x * 16, y * 16, z * 16)), rr = P ? [0.112, 0.148, 0.135] : [0.088, 0.128, 0.12],
        drin = p => Math.hypot(p[0] / rr[0], (p[1] + 0.015) / rr[1], (p[2] - 0.1) / rr[2]) < 1.015;
      m.add(k, { h: 0.0105, tris: 1900, lokal: p => drin(p) ? 0.018 : 0.15 + 0.04 * noise(p[0] * 12, p[1] * 12, p[2] * 12) }); m.stroke(k, Array.from({ length: 13 }, (_, i) => { const a = -0.9 + i / 12 * (PI + 1.8); return [cos(a) * (rr[0] + 0.008), -0.015 + sin(a) * (rr[1] + 0.008), 0.06]; }), 0.007, st(0.15, { even: true, seg: 2, lift: 0.002 }));
        if (m.fein) for (let i = 0; i < 15; i++) { const a = -0.8 + i / 14 * (PI + 1.6); m.stroke(k, [[cos(a) * (rr[0] + 0.004), -0.015 + sin(a) * (rr[1] + 0.004), 0.07], [cos(a) * (rr[0] + 0.022), -0.015 + sin(a) * (rr[1] + 0.022), 0.05]], 0.0036, st(0.15, { even: true, lift: 0.002 })); }
      if (!P) { for (const s of [1, -1]) m.add(K.ball([0.0095, 0.0068, 0.006], 8), GLUT, [s * 0.034, 0.014, 0.03], [0, 0, s * 14]); m.add(new Form(0.01).ball([0, -0.075, 0.015], [0.034, 0.03, 0.03]).ball([0, -0.05, 0.03], [0.03, 0.013, 0.03], { cut: true }), { tone: 0.24, h: 0.0095, tris: 160, line: 0.4 });
        m.at([0, -0.052, 0.038], () => gebiss(m, { n: 9, w: 0.026, d: 0.02, l: 0.014, auf: 1, spitz: 0.8, fleisch: 0, seed: 3 })); m.point('maul', [0, -0.05, 0.04]); return; }
      // Rundes Maul: vier Zahnkränze, die nach hinten enger werden, Wülste dazwischen, eine Zunge mit eigenem kleinen Maul
      const ring = (r, z, n, l, w) => { m.add(K.torus(r, 0.0125, 26, 6), { ...BL, line: 0.6 }, [0, -0.02, z], [90, 0, 0]); for (let i = 0; i < n; i++) { const a = i / n * TAU + z * 40;
        m.at([cos(a) * (r - 0.004), -0.02 + sin(a) * (r - 0.004), z + 0.008], [0, 0, a * 57.3 + 90], () => m.at([0, 0, 0], [w, 0, zw(i, -10, 10, n)], () => m.add(zahn(0.0145 * r / 0.1 + 0.003, 0.0095, l * zw(i, 0.75, 1.35, n + 1), 0.92), { lokal: p => p[1] < l * 0.2 ? 0.5 : T.white - 0.12 * zf(i, 3), gloss: 0.5, line: 0.5 }))); } };
      ring(0.102, 0.062, 19, 0.044, 34); ring(0.08, 0.028, 15, 0.034, 28); ring(0.058, -0.006, 11, 0.026, 24); ring(0.036, -0.036, 8, 0.018, 20); m.add(K.cyl(0.03, 0.01, 12, 0.002), { tone: 0.01, line: 0 }, [0, -0.02, -0.048], [90, 0, 0]);
      const z0 = [[0, -0.03, -0.04, 0.0145], [0.004, -0.05, 0.04, 0.0145], [0.018, -0.082, 0.115, 0.0135], [0.034, -0.075, 0.185, 0.013], [0.038, -0.05, 0.215, 0.0155]]; const zf0 = zunge(m, z0, { tris: 420 }); void zf0;
        m.at([0.0385, -0.044, 0.225], [-28, 8, 0], () => { m.add(K.torus(0.0125, 0.0048, 14, 5), { ...BL, line: 0.6 }, [0, 0, 0.003], [90, 0, 0]); m.add(K.ball([0.0105, 0.0105, 0.003], 9), { tone: 0.02, line: 0 }, [0, 0, 0.004]);
        for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; m.at([cos(a) * 0.011, sin(a) * 0.011, 0.006], [0, 0, a * 57.3 + 90], () => m.at([0, 0, 0], [42, 0, 0], () => m.add(zahn(0.0055, 0.004, 0.011, 0.9), { tone: T.white, line: 0.3 }))); } });
      for (const [a, b] of [[1.9, 1.1], [2.6, 5.6], [0.5, 4.2], [1.4, 4.9], [3.4, 0.1]]) faden(m, [cos(a) * 0.094, -0.02 + sin(a) * 0.094, 0.075], [cos(b) * 0.094, -0.02 + sin(b) * 0.094, 0.072], 0.0014, a > 2 ? { tone: T.light, kind: 0 } : {});
        for (const s of [1, -1]) for (const [x, y, r] of [[0.062, 0.108, 0.0085], [0.034, 0.124, 0.0065], [0.085, 0.082, 0.006]]) m.add(K.ball(r, 7), GLUT, [s * x, y - 0.005, 0.048]); for (const [x, l] of [[-0.03, 0.07], [0.0, 0.1], [0.036, 0.055]]) tropf(m, [x, -0.125, 0.07], l, 0.003); void kr; m.point('maul', [0, -0.02, 0.06]);
    });
  });
  return m;
}
export default { ...dreimal('duenner', duenner), ...dreimal('hasenkind', hasenkind, { q: .27, qp: .62 }), ...dreimal('schwester', schwester, { q: .27, qp: .62 }), ...dreimal('spinnenfrau', spinnenfrau, { q: .24, qp: .58 }), ...dreimal('priester', priester), ...dreimal('sichelmann', sichelmann, { q: .26, qp: .68 }), ...dreimal('torso', torso, { q: .2, qp: .54 }),
  ...dreimal('zwillinge', zwillinge, { q: .14, qp: .51, ms: 5100, mp: 10600 }), ...dreimal('schwein', schwein, { q: .24, qp: .58 }), ...dreimal('baby', baby, { q: .16, qp: .56 }), ...dreimal('braut', braut, { q: .16, qp: .52 }), ...dreimal('laterner', laterner, { q: .24, qp: .62 }) };
