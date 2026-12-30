// Vier Doppelsitzer, je Team einer, aus dem Baukasten der Einsitzer (autos.mjs). Gefahren wird nach -z, links sitzt der Fahrer.
// Punkte: sitz0, sitz1, rad0 bis rad3 (vorn links, vorn rechts, hinten links, hinten rechts), auspuff0, auspuff1, uhr0, uhr1.
import { Form, V, T, KIND, noise, klecks } from '../modell/model.mjs';
import { skull } from './dinge.mjs';
import { wagen, fern, K, TAU, richt, bahn, chrome, iron, blut, knochen, holz, PFAD, kette, stachel, faden, hand, auge, kranz, schalter, schluessel, figur, stange, flasche, knopf, kaese, kraehe, rattenkopf, flicken, schnabel } from './autos.mjs';
const { cos, sin, abs } = Math, misch = (a, b, t) => a + (b - a) * t, lack = (tone, gloss = 0.7) => ({ tone, gloss }), PL = { snap: p => [[p[0], p[1], 0], [0, 0, 1]] };
const RAEDER = [[-0.9, 0.36, -1.15], [0.9, 0.36, -1.15], [-0.9, 0.36, 0.95], [0.9, 0.36, 0.95]];
const ZWEI = {
  x: 0.915, z: [-1.7, -0.6, -0.33, 0.54, 1.68], sitze: [-0.45, 0.45], raeder: RAEDER, pfad: PFAD.map(([z, y, b, k]) => [z < -0.2 ? z - 0.2 : z > 0.2 ? z + 0.23 : z * 1.8, y, b, k]), kf: { tritt: [-0.42, 0.4], nu: 29 },
  form: [[-1.7, 0.4, 0.795, 0.415, 3.6], [-1.2, 0.5, 0.835, 0.4, 3.4], [-0.6, 0.66, 0.872, 0.38, 3.4], [-0.33, 0.775, 0.9, 0.36, 5], [0.1, 0.8, 0.925, 0.35, 5.6], [0.54, 0.76, 0.835, 0.35, 4.6], [1.05, 0.62, 0.79, 0.37, 3.6], [1.68, 0.4, 0.65, 0.45, 2.8]],
  rand: [[-0.33, 0.86], [-0.2, 0.795], [0, 0.745], [0.3, 0.745], [0.46, 0.785], [0.54, 0.8]], lang: z => z < -0.6 ? -0.6 + (z + 0.6) * 1.42 : z > 0.54 ? 0.54 + (z - 0.54) * 1.5 : z,
  fahr: { x: 0.9, xh: 0.9, holm: 0.42, z0: -1.76, z1: 1.56, vorn: -1.15, hinten: 0.95 }, lampe: [0.56, 0.745, -1.6], lr: 0.1, stoss: [-1.84, 0.84, 0.42], heck: [1.7, 0.46], aus: { x: 0.5, hx: 0.63, y: 0.54, z: [-1.28, -1.08, -0.88] }, ende: [0.5, 0.37, 1.66], brett: [0.745, 0.7], kot: [-0.94, -1.6],
  bau: { size: 3, fest: (x, y, z) => abs(x) < 0.78 && y > 0.66 && y < 1.06 && z > -0.47 && z < 0 },
};
const doppel = o => wagen({ nq: 26, ...o }, ZWEI);
/** Schild, Uhren und Schalter sitzen je Sitz an festen Stellen der Armatur. f: Fahrer, b: Beifahrer, Ursprung ist die Mitte vor dem Sitz */
const tafel = (f, b) => m => { m.at([-0.45, 0, 0], () => f(m)); m.at([0.45, 0, 0], () => b(m)); };
/** Landkarte mit Weg, Kreuz und Eselsohren, liegt in der xy-Ebene */
const karte = (m, w, h, saat = 1) => {
  m.add(K.sheet((u, v) => [(u - 0.5) * w, (v - 0.5) * h, 0.004 + 0.003 * sin(u * 9.4) + 0.006 * (abs(u - 0.5) * 2) ** 6], 8, 2, 0.002), { tone: T.paper }); const L = 0.0085, N = { n: [0, 0, 1], under: T.paper, lift: L };
  m.stroke(null, Array.from({ length: 9 }, (_, i) => [(i / 8 - 0.5) * w * 0.8, h * 0.28 * noise(i * 0.8, saat, 2), 0]), 0.0032, { ...N, tone: T.ink });
    for (const [x, y, r] of [[-0.3, 0.26, 0.1], [0.12, -0.26, 0.13], [0.33, 0.24, 0.09]]) m.stroke(null, Array.from({ length: 9 }, (_, i) => { const a = i / 8 * TAU; return [x * w + cos(a) * r * h * (1 + 0.3 * noise(i % 8, x * 9, 1)), y * h + sin(a) * r * h, 0]; }), 0.0022, { ...N, tone: T.dark });
  for (const s of [1, -1]) m.stroke(null, [[w * 0.3 - 0.008, -h * 0.2 - s * 0.008, 0], [w * 0.3 + 0.008, -h * 0.2 + s * 0.008, 0]], 0.0045, { ...N, tone: T.ink, even: true, seg: 1 }); m.at([0, 0, L - 0.002], () => m.fleck(PL, [-w * 0.36, -h * 0.28, 0], h * 0.17, { ...blut }, saat));
    for (const x of [-1, 1]) m.add(K.ball(0.0055, 6), chrome, [x * w * 0.45, h * 0.42, 0.012]);
};
/** Kompass im Messingtopf mit Nadel */
const kompass = (m, r) => { m.add(K.lathe([[0, 0], [r * 1.05, 0.002], [r * 1.15, 0.016], [r, 0.022], [r * 0.9, 0.014]], 18), chrome, [0, 0, 0], [90, 0, 0]); m.add(K.cyl(r * 0.92, 0.003, 16, 0), { tone: T.light, line: 0, kind: KIND.glow }, [0, 0, 0.012], [90, 0, 0]);
  m.at([0, 0, 0.0137], () => { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; m.stroke(null, [[cos(a) * r * 0.66, sin(a) * r * 0.66, 0], [cos(a) * r * 0.84, sin(a) * r * 0.84, 0]], i % 2 ? 0.0022 : 0.004, { n: [0, 0, 1], under: T.light, even: true, seg: 1 }); } m.at([0, r * 0.44, 0],
  () => m.schrift('N', r * 0.26, { under: T.light })); m.at([0, 0, 0.004], [0, 0, 24], () => { m.add(K.prism([[-r * 0.11, 0], [0, r * 0.68], [r * 0.11, 0]], 0.002, 0.0002), { ...blut, line: 0.4 }); m.add(K.prism([[-r * 0.11, 0], [r * 0.11, 0], [0, -r * 0.68]], 0.002, 0.0002), { tone: T.ink, line: 0.4 }); });
  m.add(K.ball(r * 0.09, 6), chrome, [0, 0, 0.005]); }); };
/** Feder: flacher Kiel mit Fahne von a nach b */
const feder = (m, a, b, w, mat) => m.add(K.tube([[...a, w * 0.45], [...V.add(V.mix(a, b, 0.45), [0, 0.008, 0]), w], [...V.mix(a, b, 0.85), w * 0.75], [...b, 0.001]], 5, { flat: [1, 0.16], n: 1, up: [0, 1, 0] }), mat);
/** Vogelkäfig mit Krähe, steht auf dem Ursprung */
const kaefig = (m, k = 1) => { m.add(K.cyl(0.11 * k, 0.018 * k, 16, 0.003), iron, [0, 0.01 * k, 0]); for (let i = 0; i < 11; i++) { const a = i / 11 * TAU, c = cos(a), s = sin(a);
  m.add(K.tube([[c * 0.1 * k, 0.015 * k, s * 0.1 * k, 0.0035], [c * 0.105 * k, 0.17 * k, s * 0.105 * k, 0.0035], [c * 0.07 * k, 0.24 * k, s * 0.07 * k, 0.0035], [0, 0.275 * k, 0, 0.003]], 4, { n: 1 }), iron); } m.add(K.torus(0.104 * k, 0.004, 18, 4), iron, [0, 0.12 * k, 0]);
  m.add(K.torus(0.018 * k, 0.004, 10, 4), iron, [0, 0.295 * k, 0], [90, 0, 0]); m.add(K.tube([[0, 0.045 * k, -0.02 * k, 0.018 * k], [0, 0.08 * k, 0, 0.036 * k], [0, 0.125 * k, 0.02 * k, 0.02 * k]], 7), { tone: T.coal, gloss: 0.6 });
  m.add(K.tube([[0, 0.06 * k, -0.02 * k, 0.018 * k], [0, 0.03 * k, -0.075 * k, 0.004]], 5, { flat: [1, 0.4] }), { tone: T.coal }); m.at([0, 0.15 * k, 0.03 * k], [0, 0, 0], () => kraehe(m, 0.72 * k)); stange(m, [-0.09 * k, 0.045 * k, 0], [0.09 * k, 0.045 * k, 0], 0.005, holz); };
/** Spinnennetz in der xy-Ebene zwischen Winkeln a0 und a1 */
const netz = (m, r, n, a0, a1, ringe = 3, mat = {}) => { mat = { tone: T.paper, line: 0.4, fest: true, ...mat }; const P = (i, q) => { const a = misch(a0, a1, i / (n - 1)) / 57.3; return [cos(a) * r * q, sin(a) * r * q, 0]; };
  for (let i = 0; i < n; i++) m.add(K.tube([[...P(i, 0), 0.0028], [...P(i, 1), 0.0022]], 3, { n: 1 }), mat); for (let k = 1; k <= ringe; k++) { const q = k / (ringe + 0.4), L = [];
  for (let i = 0; i < n; i++) { L.push([...P(i, q), 0.0018]); if (i < n - 1) { const a = P(i, q), b = P(i + 1, q); L.push([(a[0] + b[0]) * 0.465, (a[1] + b[1]) * 0.465, 0, 0.0016]); } } m.add(K.tube(L, 3, { n: 1 }), mat); } };
/** Kleine Spinne auf der xy-Ebene */
const spinne = (m, k = 1, mat = { tone: T.ink, gloss: 0.8 }) => { m.add(K.ball([0.02 * k, 0.026 * k, 0.017 * k], 9), mat, [0, -0.02 * k, 0.014 * k]); m.add(K.ball([0.013 * k, 0.013 * k, 0.011 * k], 8), mat, [0, 0.012 * k, 0.012 * k]);
  for (const s of [1, -1]) { for (let i = 0; i < 4; i++) { const w = (i - 1.4) * 0.5; m.add(K.tube([[s * 0.008 * k, 0.008 * k, 0.012 * k, 0.0034 * k], [s * 0.038 * k, (0.008 - w * 0.032) * k, 0.03 * k, 0.003 * k], [s * 0.062 * k, (0.008 - w * 0.075) * k, 0.001 * k, 0.0012 * k]], 4, { n: 1 }), mat); } m.add(K.ball(0.0034 * k, 5),
  { tone: T.white, line: 0.3 }, [s * 0.005 * k, 0.021 * k, 0.0175 * k]); } };
/** Fell: Lappen mit gezackten Zotteln auf einer Haut. P: vier Ecken */
const fell = (m, X, P, ton, o = {}) => {
  flicken(m, X, P, ton, { ...o, blech: true, n: 0 }); const c = V.mul(P.reduce((a, p) => V.add(a, p)), 0.25), G = [0, 1].map(() => ({ pos: [], nrm: [], idx: [] })), ecke = [...P, P[0]]; let nr = 0;
  // Zotteln in Ringen von außen nach innen, jede liegt über der äußeren
  for (const [g, l] of [[1, 0.1], [0.84, 0.1], [0.68, 0.1], [0.52, 0.09], [0.36, 0.08], [0.2, 0.07]]) for (let e = 0; e < 4; e++) { const n = Math.round(7 * g + 1); for (let i = 0; i < n; i++) {
    const { pos, nrm, idx } = G[nr++ % 2], p = V.mix(c, V.mix(ecke[e], ecke[e + 1], (i + 0.5 + 0.3 * noise(i, e, g * 5)) / n), g * 0.97), [q, N] = X.snap(p), d0 = V.sub(p, c), d = V.norm(V.sub(d0, V.mul(N, V.dot(d0, N)))), t = V.cross(N, d), L = l * (0.85 + 0.6 * noise(i, e, g * 9)), a = pos.length / 3, w = 0.036,
      h = 0.008 + (1 - g) * 0.006, at = (x, y, z) => V.add(q, V.add(V.add(V.mul(t, x), V.mul(d, y)), V.mul(N, z)));
    pos.push(...at(-w, 0, h), ...at(w, 0, h), ...at(w * 0.4 * noise(i, g * 7, e), L, h * 0.6), ...at(0, L * 0.35, h + 0.022)); nrm.push(...V.norm(V.add(N, V.mul(t, -0.7))), ...V.norm(V.add(N, V.mul(t, 0.7))), ...V.norm(V.add(N, d)), ...N); idx.push(a, a + 3, a + 1, a, a + 2, a + 3, a + 3, a + 2, a + 1); } }
  m.an(o.kn ?? m.kn, () => G.forEach((g, i) => m.add(g, { tone: ton * (i ? 1.22 : 0.74), gloss: 0.1, line: 0, fest: true })));
};
/** Bärenfalle, offen, liegt in der xy-Ebene */
const falle = (m, r) => { m.add(K.torus(r, r * 0.07, 18, 4), iron, [0, 0, 0.008], [90, 0, 0]); for (let i = 0; i < 14; i++) { const a = (i + 0.5) / 14 * TAU; m.add(K.lathe([[r * 0.09, 0], [0, r * 0.3]], 4), chrome, [cos(a) * r, sin(a) * r, 0.01], [90, 0, 0]); } m.add(K.cyl(r * 0.36, 0.006, 10, 0.001), iron, [0, 0, 0.012],
  [90, 0, 0]); m.add(K.klotz(r * 2.3, r * 0.14, 0.006), iron, [0, 0, 0.006]); for (const s of [1, -1]) m.add(K.klotz(r * 0.3, r * 0.42, 0.012), chrome, [s * r * 1.12, 0, 0.01]); };

const E = {
  // Krähen: Leichenwagen mit Schnabel, Schwingen auf den Kotflügeln, Käfig und Sarg im Heck
  kraehen: doppel({ lack: lack(T.ink, 1), leib: lack(T.ink, 1), fluegel: lack(T.coal, 0.9), name: 'KRÄHEN', heck: { y: 0.53 }, faden: T.paper, boese: 16, lid: { tone: T.coal, gloss: 0.8 }, sitz: [{ mat: { tone: T.dark }, pfeifen: 6 }, { mat: { tone: T.dark }, pfeifen: 6 }],
    kuehler: { staebe: 15, rahmen: { tone: T.light, gloss: 1 } }, brett: { tone: T.dark, gloss: 0.12 },
    rad: (m, R) => { kranz(m, R, { mat: { tone: T.coal, gloss: 0.5 }, r: 0.011, speichen: 0, n: 38 }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.52; feder(m, [cos(a) * 0.02, 0.004, sin(a) * 0.02], [cos(a) * (R - 0.004), 0.002, sin(a) * (R - 0.004)], 0.0135, { tone: i % 2 ? T.light : T.paper, gloss: 0.4 });
      } m.at([0, 0.014, 0], [-52, 0, 0], () => kraehe(m, 0.72, { tone: T.coal, gloss: 0.6 })); }, knauf: m => m.at([0, 0.02, 0], [0, 190, 0], () => skull(m, 0.022, { fine: 8, tris: 150 })),
    tafel: tafel(m => { m.at([-0.235, 0.034, 0], () => m.zier(0.04, 70, { text: 'RUHE' })); m.at([-0.24, -0.06, 0], () => m.ranke(PL, [0, 0, 0], 0.055, 0, T.light, T.dark, 1)); m.at([0.24, 0.03, 0], () => m.schild('KRÄHEN', 0.13, 0.034, { h: 0.019 })); for (let i = 0; i < 3; i++) schalter(m, 0.18 + i * 0.028, 0.08, i !== 1);
      schluessel(m, 'pendel2', 0.2, -0.02, q => { for (const s of [-1, 0, 1]) q.at([0, -0.006, 0], [0, 0, s * 17], () => feder(q, [0, 0, 0], [0, -0.058, 0.002], 0.0085, { tone: s ? T.coal : T.paper, gloss: 0.4 })); }); },
      m => { m.at([-0.06, -0.012, 0], [0, 0, 2], () => karte(m, 0.26, 0.17, 3)); m.at([0.165, 0.034, 0], () => kompass(m, 0.038)); m.at([0.165, -0.062, 0], () => m.schild('LINKS', 0.09, 0.03, { h: 0.017 })); m.at([-0.24, -0.05, 0.012], () => flasche(m, 1.05)); m.add(K.klotz(0.05, 0.008, 0.03), holz, [-0.24, -0.056, 0.014]); }),
      ablage: { mat: { tone: T.coal, gloss: 0.9 }, rund: 0.05, leiste: { tone: T.light, gloss: 1 }, mulde: { tone: T.dark } },
    extra: (w, m) => {
      const { Q, seite, L, H } = w, F = { tone: T.coal, gloss: 0.5 }, F2 = { tone: T.dark, gloss: 0.5 }; const [S] = schnabel(m, [[-1.69, 0.63, 0.19], [-1.75, 0.66, 0.16], [-1.83, 0.64, 0.11], [-1.9, 0.57, 0.06], [-1.945, 0.48, 0.004]], 1.2, 0.86); klecks(m, S, [[[0.03, 0.62, -1.88], 0.05]], 'rumpf');
        faden(m, 0.004, 0.485, -1.935, 0.15, 1.2);
      m.an('haube', () => { for (const s of [1, -1]) { m.ranke(H, seite(s, -0.95, 0.8), 0.14, 0, T.light, T.ink, s);
        for (let i = 0; i < 6; i++) { const p = Q(-1.5 + i * 0.14, s * 0.42), n = V.norm([p[0], (p[1] - 0.6) * 1.3, 0]); feder(m, V.add(p, V.mul(n, 0.004)), V.add(Q(-1.24 + i * 0.14, s * 0.56), V.mul(n, 0.028)), 0.034, i % 2 ? F2 : F); } } });
      for (const s of [1, -1]) { m.ranke(s > 0 ? w.rechts : w.links, seite(s, 0.08, 0.57), 0.13, 0, T.light, T.ink, s); m.ranke(L, seite(s, 0.95, 0.66), 0.15, 0, T.light, T.ink, s);
        m.teil(s > 0 ? 'pendel0' : 'pendel1', [s * 0.86, 0.84, 0.72], [s * 0.86, 1.0, 1.3], () => { for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) { const k = i / 5;
        feder(m, [s * (0.84 + 0.03 * r), 0.845 + 0.02 * k, 0.7 + k * 0.1], [s * misch(0.8, 0.99, r * 0.4 + 0.3 * (1 - k)), misch(0.86, 1.16, k) - r * 0.045, misch(1.46, 1.24, k) - r * 0.16], 0.04 - r * 0.006, (i + r) % 2 ? F2 : F);
        } m.add(K.tube([[s * 0.85, 0.83, 0.62, 0.012], [s * 0.86, 0.87, 0.74, 0.03], [s * 0.87, 0.93, 0.86, 0.02], [s * 0.87, 0.99, 0.95, 0.006]], 7, { n: 2 }), F); }); }
      m.at([0, w.oben(1.0) - 0.02, 1.02], [-9, 0, 0], () => kaefig(m, 1.15)); for (const s of [1, -1]) m.at([s * 0.34, w.oben(1.1) - 0.045, 1.08], [-8, s * -6, 0],
        () => { const P = [[-0.05, -0.23], [0.05, -0.23], [0.085, 0.09], [0.045, 0.22], [-0.045, 0.22], [-0.085, 0.09]]; m.add(K.prism(P, 0.075, 0.008), { tone: T.dark, gloss: 0.6 }, [0, 0.03, 0], [-90, 0, 0]); m.add(K.klotz(0.012, 0.006, 0.2), chrome, [0, 0.071, 0.0]); m.add(K.klotz(0.07, 0.006, 0.012), chrome, [0, 0.071, -0.04]); });
      figur(w, -1.42, m => { m.add(K.tube([[0, 0.012, 0, 0.018], [0, 0.036, -0.006, 0.03], [0, 0.07, 0, 0.027], [0, 0.098, 0.008, 0.016]], 8, { n: 2 }), { tone: T.light, gloss: 0.9 });
        for (const s of [1, -1]) { const F = [[0.008, 0.044], [0.014, 0.088], [0.06, 0.128], [0.115, 0.152], [0.15, 0.156], [0.128, 0.128], [0.136, 0.118], [0.106, 0.1], [0.112, 0.088], [0.082, 0.076], [0.085, 0.062], [0.056, 0.056], [0.052, 0.042], [0.03, 0.044]].map(([x, y]) => [s * x, y]);
        m.add(K.prism(s > 0 ? F.reverse() : F, 0.009, 0.002), { tone: T.light, gloss: 0.9, fest: true }, [0, 0, 0.002], [0, s * 16, 0]);
        for (const [x, y, u, v] of [[0.04, 0.092, 0.122, 0.134], [0.034, 0.078, 0.1, 0.106], [0.03, 0.064, 0.078, 0.08]]) for (const z of [-0.0065, 0.0105]) m.add(K.tube([[s * x * 0.965, y, z - s * 0 - x * 0.27, 0.0016], [s * u * 0.965, v, z - u * 0.27, 0.001]], 3, { n: 1 }), { tone: T.ink, line: 0 }); } m.teil('kopf',
        [0, 0.098, 0.008], [0, 0.13, 0.03], () => m.at([0, 0.118, 0.014], () => kraehe(m, 0.72, { tone: T.light, gloss: 0.9 }))); });
    } }),
  // Ratten: aus dem Kanal zusammengeflickt, Rohre, Käse, Schwanz
  ratten: doppel({ lack: lack(T.mid, 0.5), leib: lack(T.mid, 0.5), fluegel: lack(T.grey, 0.5), zug: 0.1, name: 'KANAL 4', polster: { tone: T.coal, gloss: 0.3 }, boese: 10, sitz: [{ mat: { tone: T.coal } }, { mat: { tone: T.mid }, pfeifen: 4, knopf: { tone: T.ink } }], werk: { kiemen: 5, gurte: [-0.72, -1.25] },
    kuehler: { maul: { n: 12, l: 0.05, nager: true, lippe: T.dark, g: 0.05 }, rahmen: { tone: T.grey, gloss: 0.6 } }, brett: { tone: T.grey, gloss: 0.12 },
    rad: (m, R) => { m.add(K.torus(R, 0.013, 28, 6), { tone: T.grey, gloss: 0.6 }); for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU; m.add(K.ball([0.02, 0.0155, 0.02], 7), { tone: T.grey, gloss: 0.6 }, [cos(a) * R, 0, sin(a) * R]); } for (const a of [0, 90, 180, 270]) { const c = cos(a / 57.3), s = sin(a / 57.3);
      m.add(K.tube([[c * 0.02, 0, s * 0.02, 0.0115], [c * R, 0, s * R, 0.0085]], 6, { flat: [1, 0.6], up: [0, 1, 0], n: 1 }), { tone: T.grey, gloss: 0.6 }); } m.at([0, 0.016, 0], [-90, 0, 0], () => rattenkopf(m, 0.66)); }, knauf: m => m.at([0, 0.02, 0], [0, 90, 0], () => kaese(m, 0.5)),
    tafel: tafel(m => { m.at([-0.235, 0.034, 0], () => m.zier(0.04, -60, { text: 'DRUCK' })); m.at([-0.16, 0.075, 0], () => m.zier(0.022, 30, { hell: false }));
      m.at([-0.232, -0.06, 0], () => { m.add(K.prism([[-0.06, -0.028], [0.056, -0.034], [0.062, 0.026], [-0.052, 0.031]], 0.004, 0.001), { tone: T.mid, gloss: 0.4 }, [0, 0, 0.002]); m.at([0, 0, 0.004], () => m.schrift('NUR MIST', 0.0148, { under: T.mid })); }); m.at([0.24, 0.04, 0], () => m.schild('RATTEN', 0.13, 0.034, { h: 0.02 }));
      schluessel(m, 'pendel2', 0.2, 0.0, q => q.at([0, -0.02, 0], [0, 40, 90], () => kaese(q, 0.42))); m.add(K.tube([[0.27, -0.1, 0.01, 0.011], [0.27, -0.03, 0.014, 0.011], [0.33, -0.02, 0.014, 0.011], [0.4, -0.02, 0.012, 0.011]], 7, { n: 3 }), { tone: T.grey, gloss: 0.6 });
      for (const p of [[0.27, -0.06, 0.013], [0.345, -0.02, 0.014]]) m.add(K.torus(0.0125, 0.004, 9, 4), chrome, p, p[0] < 0.3 ? [0, 0, 0] : [0, 0, 90]); },
      m => { m.at([-0.1, 0.02, 0.018], [0, 0, 12], () => { m.add(K.tube([[-0.13, 0, 0, 0.0125], [-0.05, 0, 0, 0.0115], [0.04, 0.002, 0, 0.016], [0.1, 0.004, 0, 0.0235], [0.135, 0.004, 0, 0.019]], 9, { n: 3 }), { tone: T.ink, gloss: 0.7 });
        for (let i = 0; i < 5; i++) m.add(K.torus(0.0125, 0.0022, 9, 3), { tone: T.light }, [-0.115 + i * 0.013, 0, 0], [0, 0, 90]); m.add(K.torus(0.018, 0.0025, 12, 4), { tone: T.light }, [-0.146, -0.006, 0], [90, 0, 0]); m.add(K.ball([0.02, 0.014, 0.02], 7), { ...blut, line: 0 }, [0.122, 0.008, 0.009]); });
        for (const x of [-0.19, -0.02]) m.add(K.klotz(0.016, 0.05, 0.012), iron, [x, x * 0.2 + 0.03, 0.006]); m.at([-0.1, -0.065, 0], () => m.schild('SCHLAF GUT', 0.15, 0.032, { h: 0.0165 }));
        m.at([0.12, -0.05, 0.004], () => { m.add(K.box(0.13, 0.062, 0.008, 0.002), { tone: T.light }); m.add(K.tube([[-0.052, -0.024, 0.008, 0.002], [-0.052, 0.024, 0.008, 0.002], [0, 0.024, 0.01, 0.002], [0, -0.024, 0.01, 0.002]], 5, { n: 1 }), chrome); m.at([0.036, 0, 0.012], [0, 0, 20], () => kaese(m, 0.36)); });
        m.at([0.16, 0.045, 0.02], () => { m.add(K.torus(0.032, 0.0065, 16, 5), { tone: T.light, gloss: 0.6 }, [0, 0, 0], [90, 0, 0]); for (let i = 0; i < 3; i++) m.add(K.tube([[0, 0, 0, 0.0055], [cos(i * 2.09) * 0.031, sin(i * 2.09) * 0.031, 0, 0.0045]], 5, { n: 1 }), { tone: T.light, gloss: 0.6 });
        m.add(K.cyl(0.008, 0.03, 8, 0), iron, [0, 0, -0.008], [90, 0, 0]); }); }), ablage: { mat: { tone: T.light, gloss: 0.6 }, rund: 0.045, leiste: { tone: T.paper, gloss: 0.8 }, mulde: { tone: T.dark } },
    extra: (w, m) => {
      const { Q, seite, L, H } = w, B = { blech: true }; flicken(m, H, [Q(-1.55, -0.4), Q(-1.52, -0.08), Q(-1.3, -0.1), Q(-1.28, -0.46)], T.light, { ...B, kn: 'haube' }); flicken(m, H, [Q(-1.12, 0.14), Q(-1.14, 0.5), Q(-0.86, 0.46), Q(-0.84, 0.12)], T.dark, { ...B, kn: 'haube' });
        flicken(m, w.heck, [Q(0.72, -0.42), Q(0.74, -0.1), Q(1.02, -0.12), Q(1.04, -0.46)], T.dark, B); flicken(m, w.heck, [Q(0.98, 0.2), Q(0.95, 0.6), Q(1.28, 0.55), Q(1.26, 0.16)], T.light, B); flicken(m, w.rechts, [seite(1, -0.04, 0.7), seite(1, 0.14, 0.7), seite(1, 0.17, 0.5), seite(1, -0.02, 0.48)], T.light, B);
        flicken(m, w.links, [seite(-1, 0.08, 0.68), seite(-1, 0.26, 0.7), seite(-1, 0.25, 0.48), seite(-1, 0.1, 0.5)], T.dark, B);
      // Kanalrohre laufen über die Flanken und enden als Schlote hinter den Sitzen, der Platz hinter den Köpfen bleibt frei
      const R = { tone: T.grey, gloss: 0.7 }; for (const s of [1, -1]) { const P = [[s * 0.76, 0.62, 0.58, 0.04], [s * 0.8, 0.8, 0.66, 0.04], [s * 0.78, 0.98, 0.78, 0.04], [s * 0.79, 1.2, 0.84, 0.042]]; m.add(K.tube(P, 9, { n: 3 }), R);
        for (const p of [P[1], P[2]]) m.add(K.torus(0.045, 0.011, 12, 4), R, p.slice(0, 3), [12, 0, 0]); m.add(K.lathe([[0.043, 0], [0.062, 0.02], [0.062, 0.05], [0.05, 0.05]], 12), R, [s * 0.79, 1.19, 0.838], [8, 0, 0]); m.add(K.cyl(0.05, 0.004, 12, 0), { tone: T.ink, line: 0 }, [s * 0.793, 1.236, 0.846], [8, 0, 0]); }
      m.add(K.tube([[0, 0.66, 1.6, 0.05], [0.09, 0.62, 1.72, 0.042], [0.02, 0.66, 1.8, 0.035], [-0.12, 0.8, 1.8, 0.027], [-0.06, 0.98, 1.78, 0.018], [0.08, 1.08, 1.8, 0.006]], 8, { n: 4 }), { tone: T.light, gloss: 0.3 }); m.at([0.0, w.oben(1.05) + 0.055, 1.05], [-9, 58, 0], () => kaese(m, 2.5));
        m.at([-0.33, w.oben(0.95) - 0.015, 0.98], [-6, 160, 0], () => { m.add(new Form(0.03).ball([0, 0.05, -0.03], [0.06, 0.055, 0.09]), { tone: T.dark, h: 0.018, tris: 130 }); m.at([0, 0.09, 0.075], () => rattenkopf(m, 1.05, { tone: T.dark }));
        m.add(K.tube([[0, 0.03, -0.11, 0.011], [0.08, 0.02, -0.17, 0.008], [0.16, 0.025, -0.13, 0.002]], 5), { tone: T.light }); });
      m.an('haube', () => { for (const s of [1, -1]) { m.add(K.ball([0.1, 0.105, 0.014], 14), { tone: T.mid, gloss: 0.4 }, [s * 0.33, 0.855, -1.62], [-12, s * -14, s * -24]); m.add(K.ball([0.072, 0.077, 0.004], 12), { tone: T.dark, line: 0 }, [s * 0.332, 0.853, -1.637], [-12, s * -14, s * -24]);
        for (const a of [-0.06, 0, 0.065]) m.add(K.tube([[s * 0.24, 0.68 + a, -1.77, 0.0036], [s * 0.42, 0.69 + a * 2, -1.83, 0.003], [s * 0.62, 0.66 + a * 3.2, -1.79, 0.001]], 4), { tone: T.ink, line: 0.4 }); } });
      m.teil('pendel0', [0.36, 0.66, 1.5], [0.36, 0.5, 1.52], () => { stange(m, [0.36, 0.66, 1.46], [0.36, 0.66, 1.56], 0.008, iron); m.at([0.36, 0.55, 1.55], [0, 20, 0], () => hand(m, 0.95)); }); m.kratzer(L, seite(1, 1.2, 0.62), 0.15, 20, 4, T.mid); m.beule(w.links, seite(-1, -0.05, 0.56), 0.05, T.mid);
      figur(w, -1.42, m => { m.add(new Form(0.014).ball([0, 0.046, -0.014], [0.038, 0.042, 0.044]).tube([[0, 0.06, -0.008, 0.032], [0, 0.108, 0.014, 0.022]]), { tone: T.light, gloss: 0.7, h: 0.009, tris: 170 });
        for (const s of [1, -1]) m.add(K.tube([[s * 0.022, 0.09, 0.01, 0.0105], [s * 0.03, 0.076, 0.036, 0.008], [s * 0.012, 0.078, 0.05, 0.006]], 6), { tone: T.light, gloss: 0.7 }); m.at([0, 0.08, 0.056], [0, 90, 0], () => kaese(m, 0.4));
        m.teil('kopf', [0, 0.108, 0.014], [0, 0.13, 0.05], () => m.at([0, 0.128, 0.016], () => rattenkopf(m, 0.66, { tone: T.light, gloss: 0.7 }))); });
    } }),
  // Wölfe: Jagdwagen mit Wolfsschädel am Kühler, Fellen, Ketten und Fangeisen
  woelfe: doppel({ lack: lack(T.dark, 0.4), leib: lack(T.dark, 0.4), fluegel: lack(T.coal, 0.4), name: 'RUDEL 9', polster: { tone: T.mid, gloss: 0.1 }, boese: 26, lid: { tone: T.coal, gloss: 0.3 },
    sitz: [{ mat: { tone: T.mid, gloss: 0.2 }, pfeifen: 5, knopf: iron }, { mat: { tone: T.mid, gloss: 0.2 }, pfeifen: 5, knopf: iron }], kuehler: { staebe: 13, krumm: [0, 0.01, 0, -0.012, 0, 0, 0, 0, 0.01, 0, -0.01, 0, 0], rahmen: { tone: T.grey, gloss: 0.5 } }, brett: holz, brettO: { maser: 9 }, stoss: { mat: iron },
    rad: (m, R) => { kranz(m, R, { mat: { tone: T.grey, gloss: 0.1 }, r: 0.0135, speichen: 0, n: 30 }); for (const s of [1, -1]) { m.add(K.tube([[s * 0.018, 0.0, -0.01, 0.011], [s * 0.07, 0.004, -0.03, 0.0095], [s * 0.1, 0.002, -0.07, 0.008], [s * R * 0.72, 0, -R * 0.7, 0.005]], 6, { n: 3 }), knochen);
      m.add(K.tube([[s * 0.07, 0.004, -0.03, 0.008], [s * R * 0.98, 0, 0.012, 0.005]], 5, { n: 2 }), knochen); } m.add(K.tube([[0, 0, 0.018, 0.0115], [0.006, 0.0, 0.08, 0.0085], [0, 0, R, 0.0095]], 6), knochen); m.at([0, 0.012, 0], [-90, 0, 0], () => wolf(m, 0.62, { tone: T.dark, gloss: 0.2 })); },
      knauf: m => m.add(K.tube([[0, -0.01, 0, 0.012], [0.004, 0.03, 0, 0.011], [-0.01, 0.07, 0, 0.0015]], 7), knochen),
    tafel: tafel(m => { m.at([-0.235, 0.034, 0], () => m.zier(0.04, 100, { text: 'HUNGER' })); m.at([-0.23, -0.06, 0.012],
      () => { m.add(K.tube([[-0.06, 0.006, 0, 0.0095], [-0.01, 0.0, 0, 0.0085]], 7), knochen); m.add(K.klotz(0.007, 0.034, 0.014), chrome, [-0.008, 0, 0]); m.add(K.prism([[-0.006, -0.011], [0.06, -0.011], [0.085, 0.01], [-0.006, 0.01]], 0.004, 0.001), chrome);
      m.add(K.prism([[0.02, -0.0112], [0.06, -0.0112], [0.0855, 0.01], [0.055, 0.0]], 0.0046, 0.0002), { ...blut, line: 0 }); }); m.at([0.24, 0.04, 0], () => m.schild('WÖLFE', 0.12, 0.034, { h: 0.019 }));
      schluessel(m, 'pendel2', 0.2, 0.0, q => { q.add(K.tube([[0, -0.002, 0, 0.0095], [0.003, -0.03, 0, 0.008], [-0.009, -0.056, 0, 0.001]], 6), knochen); }); for (let i = 0; i < 4; i++) m.stroke(null, [[0.235 + i * 0.017, -0.03, 0], [0.225 + i * 0.017, -0.085, 0]], 0.0055, { n: [0, 0, 1], under: T.mid });
      m.stroke(null, [[0.22, -0.068, 0], [0.3, -0.046, 0]], 0.0055, { n: [0, 0, 1], under: T.mid }); },
      m => { m.at([-0.15, 0.022, 0], () => kompass(m, 0.05)); m.at([0.05, 0.0, 0], [0, 0, -3], () => karte(m, 0.19, 0.16, 6)); m.at([-0.15, -0.075, 0], () => m.schild('BEUTE', 0.1, 0.03, { h: 0.017 }));
        for (let i = 0; i < 4; i++) m.at([0.17 + i * 0.022, -0.035, 0.012], () => { m.add(K.cyl(0.0085, 0.046, 8, 0), { tone: T.light, gloss: 0.8 }); m.add(K.cyl(0.0088, 0.014, 8, 0), { ...(i === 2 ? blut : { tone: T.ink }) }, [0, 0.026, 0]); }); m.add(K.klotz(0.1, 0.018, 0.024), { tone: T.ink, gloss: 0.3 }, [0.203, -0.045, 0.012]);
        m.at([0.2, 0.05, 0], [0, 0, 0], () => { for (let i = 0; i < 5; i++) m.stroke(null, [[-0.036 + i * 0.016, -0.022, 0], [-0.03 + i * 0.016, 0.022, 0]], 0.0045, { n: [0, 0, 1], under: T.mid }); m.stroke(null, [[-0.045, -0.014, 0], [0.036, 0.016, 0]], 0.005, { n: [0, 0, 1], under: T.mid }); }); }),
        ablage: { mat: holz, rund: 0.02, leiste: iron, mulde: { tone: T.grey } },
    extra: (w, m) => {
      const { Q, seite, L, H } = w; m.at([0, 0.75, -1.76], [14, 180, 0], () => wolfsschaedel(m, 1.18)); for (const [x, l] of [[-0.12, 0.13], [0.03, 0.18], [0.13, 0.1]]) faden(m, x, 0.52, -1.95, l);
      fell(m, w.heck, [Q(0.66, -0.52), Q(0.64, 0.5), Q(1.24, 0.42), Q(1.3, -0.46)], T.grey); fell(m, H, [Q(-0.98, 0.2), Q(-1.0, 0.8), Q(-0.68, 0.74), Q(-0.7, 0.16)], T.mid, { kn: 'haube' });
        for (const s of [1, -1]) { kette(m, seite(s, -0.3, 0.52), V.add(seite(s, 0.58, 0.56), [s * 0.012, 0, 0]), 16, 0.026, 0.07); kette(m, [s * 0.42, 0.42, -1.86], [s * 0.1, 0.44, -1.86], 7, 0.022, 0.07); const [p, n] = L.snap(seite(s, 1.12, 0.61)); m.at(p, richt(n), 1, () => falle(m, 0.105));
        for (let i = 0; i < 3; i++) stachel(m, [s * (0.94), 0.79 - i * 0.012, -1.32 + i * 0.17 + 0.0], [s * 0.35, 1, 0], 0.07, 0.013, knochen); }
      // Geweih als Überrollbügel, in der Mitte und außen: Köpfe und Schultern bleiben von allen Seiten frei
      for (const s of [1, -1]) { m.add(K.tube([[s * 0.05, 0.78, 0.66, 0.026], [s * 0.1, 0.96, 0.7, 0.022], [s * 0.06, 1.16, 0.76, 0.017], [s * 0.12, 1.36, 0.78, 0.004]], 7, { n: 4 }), knochen); m.add(K.tube([[s * 0.09, 0.95, 0.7, 0.017], [s * 0.17, 1.06, 0.78, 0.012], [s * 0.18, 1.18, 0.82, 0.003]], 6), knochen);
        } m.at([0, 0.8, 0.68], () => skull(m, 0.055, { fine: 10, tris: 220 })); m.teil('pendel0', [0.06, 1.16, 0.76], [0.06, 1.0, 0.78],
        () => { kette(m, [0.06, 1.15, 0.79], [0.06, 1.04, 0.79], 5, 0.013, 0); m.at([0.06, 1.0, 0.79], [0, 0, 0], 1, () => m.add(K.tube([[0, 0.035, 0, 0.012], [0.006, 0, 0, 0.01], [-0.012, -0.04, 0, 0.001]], 6), knochen)); });
      m.teil('pendel1', [-0.62, 0.72, 1.3], [-0.62, 0.5, 1.36], () => { m.add(K.tube([[-0.5, 0.74, 1.3, 0.024], [-0.56, 0.7, 1.36, 0.042], [-0.6, 0.56, 1.42, 0.05], [-0.62, 0.42, 1.44, 0.03], [-0.61, 0.34, 1.45, 0.002]], 8, { n: 3 }), { tone: T.grey, gloss: 0.1 });
        for (let i = 0; i < 7; i++) { const y = 0.66 - i * 0.045; m.add(K.lathe([[0.02, 0], [0, 0.06]], 4), { tone: T.grey, gloss: 0.1 }, [-0.585 - 0.028 * sin(i * 2.1), y, 1.4 + 0.035 * cos(i * 2.1)], [180 - 24 * cos(i * 2.1), 0, 24 * sin(i * 2.1)]); } });
      m.kratzer(w.rechts, seite(1, 0.1, 0.58), 0.2, 66, 4, T.dark); m.kratzer(w.links, seite(-1, 0.02, 0.6), 0.2, 110, 4, T.dark); m.an('haube', () => m.kratzer(H, Q(-1.3, -0.4), 0.22, 40, 4, T.dark));
      figur(w, -1.36, m => { const F = { tone: T.light, gloss: 0.8 }; m.add(new Form(0.014).ball([0, 0.04, -0.018], [0.03, 0.034, 0.042]).tube([[0, 0.05, 0, 0.028], [0, 0.1, 0.018, 0.018]]).tube([[0.017, 0.05, 0.014, 0.011], [0.018, 0.006, 0.026, 0.0085]]).tube([[-0.017, 0.05, 0.014, 0.011], [-0.018, 0.006, 0.026, 0.0085]]),
        { ...F, h: 0.009, tris: 230 }); m.add(K.tube([[0, 0.02, -0.05, 0.009], [0.03, 0.018, -0.08, 0.013], [0.055, 0.03, -0.06, 0.002]], 6), F); m.teil('kopf', [0, 0.1, 0.018], [0, 0.13, 0.04], () => m.at([0, 0.122, 0.024], [-26, 0, 0], () => wolf(m, 0.66, F))); });
    } }),
  // Spinnen: acht Beine statt Kotflügel, acht Augen, Netze zwischen allem
  spinnen: doppel({ lack: lack(T.coal, 0.9), leib: lack(T.coal, 0.9), fluegel: lack(T.ink, 0.9), form: ZWEI.form.map((r, i) => i === 6 ? [1.05, 0.68, 0.835, 0.37, 2.6] : i === 7 ? [1.68, 0.42, 0.66, 0.45, 2.3] : [...r.slice(0, 4), r[4] - 0.7]), name: 'NETZ 8', zierlinie: false, faden: T.paper, boese: 6,
    lid: { tone: T.ink, gloss: 0.8 }, kf: false, sitz: [{ mat: { tone: T.dark }, pfeifen: 7 }, { mat: { tone: T.dark }, pfeifen: 7 }], werk: { kiemen: 0, gurte: [-0.72] }, kuehler: { maul: { n: 13, l: 0.045, lippe: T.dark, g: 0.02, zunge: false }, rahmen: { tone: T.dark, gloss: 0.8 } }, brett: { tone: T.coal, gloss: 0.12 },
    rad: (m, R) => { kranz(m, R, { mat: { tone: T.coal, gloss: 0.5 }, r: 0.011, naht: false, speichen: 0 }); m.at([0, 0, 0], [-90, 0, 0], () => netz(m, R, 11, 0, 360, 4, { tone: T.paper, line: 0.5 })); m.at([0, 0.006, 0], [-90, 0, 0], () => spinne(m, 1.15, { tone: T.dark, gloss: 0.9 })); },
      knauf: m => m.at([0, 0.022, 0], [-50, 0, 0], () => auge(m, 0.024, { adern: 4 })),
    tafel: tafel(m => { m.at([-0.235, 0.034, 0], () => m.zier(0.04, 20, { text: 'ACHT' })); m.at([-0.3, -0.112, 0.003], () => netz(m, 0.15, 5, 0, 90, 4)); m.at([0.24, 0.04, 0], () => m.schild('SPINNEN', 0.13, 0.034, { h: 0.0175 }));
      schluessel(m, 'pendel2', 0.2, 0.0, q => { q.add(K.tube([[0, 0, 0, 0.0014], [0, -0.03, 0, 0.0014]], 3), { tone: T.paper }); q.at([0, -0.05, 0], () => spinne(q, 0.6)); });
      m.at([0.26, -0.055, 0], () => { for (let i = 0; i < 4; i++) m.at([(i % 2) * 0.034 - 0.017, (i >> 1) * 0.03 - 0.014, 0.004], () => auge(m, 0.0135 - i * 0.0012, { adern: 2 })); }); },
      m => { m.at([-0.17, -0.004, 0.014], () => { m.add(K.cyl(0.045, 0.1, 14, 0.004), { tone: T.paper, gloss: 1 }); m.add(K.cyl(0.048, 0.016, 14, 0.002), iron, [0, 0.056, 0]); m.add(K.cyl(0.048, 0.012, 14, 0.002), iron, [0, -0.054, 0]); m.at([0.002, -0.004, 0.036], [0, 0, 12], () => spinne(m, 0.85)); });
        m.at([0.03, 0.03, 0], () => { m.add(K.box(0.17, 0.085, 0.01, 0.002), { tone: T.dark, gloss: 0.6 }, [0, 0, 0.004]);
        for (let i = 0; i < 5; i++) m.at([-0.062 + i * 0.031, 0, 0.012], [0, 0, 8 * noise(i, 3, 1)], () => { m.add(K.tube([[0, -0.03, 0, 0.006], [0, 0.0, 0, 0.0095], [0, 0.03, 0, 0.005]], 7, { n: 2 }), { tone: T.white, gloss: 0.2 });
        for (const y of [-0.014, 0.004, 0.018]) m.stroke(null, [[-0.007, y, 0.009], [0.007, y + 0.005, 0.009]], 0.0022, { n: [0, 0, 1], under: T.white }); }); }); m.at([0.03, -0.055, 0], () => m.schild('VORRAT', 0.12, 0.032, { h: 0.0185 }));
        m.at([0.19, 0.02, 0], () => { m.add(K.cyl(0.026, 0.012, 14, 0.002), chrome, [0, 0, 0.006], [90, 0, 0]); m.add(K.tube([[0, 0, 0.012, 0.007], [0, 0, 0.03, 0.007], [0.034, -0.03, 0.034, 0.006], [0.036, -0.032, 0.06, 0.0085]], 6, { n: 2 }), chrome); }); m.at([0.3, -0.112, 0.003], () => netz(m, 0.13, 5, 90, 180, 4)); }),
        ablage: { mat: { tone: T.dark, gloss: 0.8 }, rund: 0.06, leiste: { tone: T.light, gloss: 1 }, mulde: { tone: T.mid } },
    extra: (w, m) => {
      const { Q, seite, L, H } = w, F = { tone: T.coal, gloss: 0.8 }, ring = { tone: T.light, gloss: 0.4, line: 0.6 }; m.kf = {};
      // Je Rad zwei Beine: aus dem Leib über das Rad und mit der Kralle außen herunter
      for (const s of [1, -1]) for (const [z0, z1, z2] of [[-1.0, -1.42, -1.58], [-0.72, -0.86, -0.72], [0.66, 0.68, 0.5], [0.98, 1.2, 1.38]]) {
        const P = [[s * 0.5, 0.62, z0, 0.05], [s * 0.66, 0.84, misch(z0, z1, 0.5), 0.045], [s * 0.86, 0.92, z1, 0.034], [s * 0.965, 0.8, misch(z1, z2, 0.4), 0.036], [s * 1.0, 0.5, misch(z1, z2, 0.85), 0.024], [s * 0.985, 0.2, z2, 0.004]];
          m.an(s > 0 && z0 === -1.0 ? 'kot1' : 'rumpf', () => { m.add(K.tube(P, 8, { n: 3 }), F); const B = bahn(P, 4); for (const t of [0.42, 0.62, 0.78]) { const p = B(t), q = B(t + 0.02), d = V.norm(V.sub(q.slice(0, 3), p.slice(0, 3)));
          m.add(K.tube([[...p.slice(0, 3), p[3] * 1.1], [...V.add(p.slice(0, 3), V.mul(d, 0.03)), p[3] * 1.08]], 8, { n: 1 }), ring); } for (let i = 0; i < 6; i++) { const p = B(0.28 + i * 0.1); stachel(m, p.slice(0, 3), [s * 0.4, 1, 0.5 * noise(i, z0, 3)], 0.05, 0.005, { tone: T.ink, line: 0.4 }); } });
      }
      for (const s of [1, -1]) { m.add(K.box(0.2, 0.018, 0.62, 0.006), iron, [s * 0.88, 0.3, 0.0]); for (const z of [-0.22, 0.22]) stange(m, [s * 0.42, 0.34, z], [s * 0.86, 0.3, z], 0.013, iron); for (let i = -2; i <= 2; i++) m.add(K.klotz(0.008, 0.006, 0.56), chrome, [s * 0.88 + i * 0.034, 0.311, 0]); }
      // Netze: zwischen den Beinen, am Heck, an der Scheibe
      for (const s of [1, -1]) { m.at([s * 0.7, 0.86, -1.14], [-90, 0, s > 0 ? 0 : 180], () => netz(m, 0.24, 6, -70, 70, 3)); m.at([s * 0.68, 0.84, 0.93], [-90, 0, s > 0 ? 0 : 180], () => netz(m, 0.27, 6, -70, 70, 3)); }
      const o = w.oben(1.06); m.at([0, o + 0.012, 1.06], [-84, 0, 0], () => { netz(m, 0.3, 12, 0, 360, 4); m.at([0.06, 0.05, 0.0], [0, 0, 30], () => spinne(m, 2.3, { tone: T.ink, gloss: 0.9 })); });
        for (const [x, z, a, l] of [[-0.33, 0.98, 30, 0.13], [0.36, 1.16, -40, 0.1]]) m.at([x, w.oben(z) - 0.0, z], [0, a, 0],
        () => { m.add(K.tube([[0, 0, -l, 0.012], [0, 0.03, -l * 0.5, 0.044], [0, 0.034, l * 0.3, 0.05], [0, 0.014, l, 0.02]], 9, { n: 3 }), { tone: T.white, gloss: 0.2 });
        for (let i = 0; i < 6; i++) m.add(K.torus(0.045 - abs(i - 3) * 0.005, 0.0035, 12, 3), { tone: T.paper, line: 0.5 }, [0, 0.028, -l * 0.7 + i * l * 0.27], [90 + 14 * noise(i, 2, 2), 12 * noise(i, 5, 2), 0]); });
      // Sechs Augen über dem Maul, zwei sind die Scheinwerfer. Darunter die Kieferklauen
      m.an('haube', () => { for (const s of [1, -1]) for (const [x, y, z, r] of [[0.075, 0.845, -1.6, 0.05], [0.2, 0.825, -1.62, 0.038], [0.3, 0.78, -1.64, 0.028]]) m.at([s * x, y, z], [-14, 180 - s * x * 60, 0], () => auge(m, r, { adern: 4, lid: T.dark })); });
        for (const s of [1, -1]) { m.add(K.tube([[s * 0.24, 0.5, -1.7, 0.05], [s * 0.25, 0.43, -1.8, 0.045], [s * 0.18, 0.33, -1.86, 0.03], [s * 0.07, 0.29, -1.86, 0.002]], 8, { n: 4 }), F); klecks(m, L, [], 'rumpf'); faden(m, s * 0.075, 0.29, -1.86, 0.09); }
      for (const s of [1, -1]) m.teil(s > 0 ? 'pendel0' : 'pendel1', [s * 0.29, 0.62, 1.62], [s * 0.29, 0.44, 1.66], () => { m.add(K.tube([[s * 0.29, 0.64, 1.64, 0.0022], [s * 0.29, 0.47, 1.7, 0.0022]], 3), { tone: T.paper }); m.at([s * 0.29, 0.44, 1.71], () => spinne(m, 1.1)); });
        m.kratzer(L, seite(1, 1.1, 0.62), 0.14, 14, 3, T.coal);
      figur(w, -1.3, m => { m.at([0, 0.05, 0], [-62, 0, 0], () => spinne(m, 1.35, { tone: T.light, gloss: 0.9 })); m.add(K.lathe([[0.02, 0.01], [0.012, 0.03], [0.016, 0.05]], 8), chrome); });
    } }),
};
/** Wolfskopf mit Fell, schaut nach +z */
function wolf(m, k, mat) { m.add(new Form(0.012 * k).ball([0, 0, 0], [0.048 * k, 0.045 * k, 0.046 * k]).tube([[0, -0.01 * k, 0.03 * k, 0.029 * k], [0, -0.018 * k, 0.092 * k, 0.017 * k]]), { ...mat, h: 0.009 * k, tris: 230 });
  for (const s of [1, -1]) { m.add(K.lathe([[0.02 * k, 0], [0.013 * k, 0.032 * k], [0, 0.062 * k]], 6), mat, [s * 0.03 * k, 0.03 * k, -0.008 * k], [0, 0, s * -16]); m.add(K.ball([0.0095 * k, 0.0065 * k, 0.006 * k], 6), { tone: T.white, kind: KIND.glow, line: 0.5 }, [s * 0.021 * k, 0.012 * k, 0.039 * k], [0, 0, s * 24]);
  m.add(K.lathe([[0.0045 * k, 0], [0.003 * k, -0.013 * k], [0, -0.024 * k]], 5), { tone: T.white, line: 0.5 }, [s * 0.0105 * k, -0.026 * k, 0.09 * k]); for (const [y, l] of [[0.0, 0.034], [-0.022, 0.03]]) m.add(K.lathe([[0.014 * k, 0], [0, l * k]], 4), mat, [s * 0.04 * k, y * k, -0.006 * k], [0, 0, s * -112]);
  } m.add(K.ball(0.0085 * k, 6), { tone: T.ink, gloss: 1 }, [0, -0.012 * k, 0.108 * k]); }
/** Großer Wolfsschädel für den Kühler, schaut nach +z, Maul weit offen */
function wolfsschaedel(m, k) {
  const g = new Form(0.03 * k).ball([0, 0.05 * k, -0.02 * k], [0.13 * k, 0.1 * k, 0.13 * k]).tube([[0, 0.03 * k, 0.05 * k, 0.085 * k], [0, -0.01 * k, 0.19 * k, 0.045 * k]]);
    g.mirror(q => q.ball([0.075 * k, 0.055 * k, 0.09 * k], [0.04 * k, 0.034 * k, 0.05 * k], { cut: true, k: 0.01 * k }).ball([0.12 * k, 0.0, 0.03 * k], [0.03 * k, 0.03 * k, 0.07 * k]).ball([0.017 * k, 0.012 * k, 0.232 * k], [0.013 * k, 0.018 * k, 0.03 * k], { cut: true, k: 0.004 * k }));
    m.add(g, { ...knochen, h: 0.013 * k, tris: 900 });
  for (const s of [1, -1]) { m.add(K.ball(0.02 * k, 8), { tone: T.white, kind: KIND.glow }, [s * 0.074 * k, 0.052 * k, 0.082 * k]); m.add(K.lathe([[0.007 * k, 0], [0, 0.002]], 6), { tone: T.ink, line: 0 }, [s * 0.074 * k, 0.052 * k, 0.1025 * k], [90, 0, 0]);
    m.add(K.tube([[s * 0.1 * k, -0.02 * k, 0.0, 0.026 * k], [s * 0.095 * k, -0.15 * k, 0.06 * k, 0.022 * k], [s * 0.04 * k, -0.19 * k, 0.17 * k, 0.018 * k], [0, -0.185 * k, 0.2 * k, 0.018 * k]], 7, { n: 3 }), knochen);
    for (const [z, l, r, y] of [[0.205, 0.075, 0.013, -0.035], [0.165, 0.035, 0.009, -0.04], [0.13, 0.04, 0.011, -0.045], [0.09, 0.035, 0.012, -0.045]]) m.add(K.lathe([[r * k, 0], [r * 0.7 * k, -l * 0.5 * k], [0, -l * k]], 6), { tone: T.white, gloss: 0.4 }, [s * (0.032 + (0.205 - z) * 0.3) * k, y * k, z * k], [6, 0, 0]);
    for (const [x, z, l, y] of [[0.03, 0.188, 0.07, -0.18], [0.052, 0.15, 0.035, -0.175], [0.068, 0.115, 0.035, -0.165]]) m.add(K.lathe([[0.012 * k, 0], [0.008 * k, l * 0.5 * k], [0, l * k]], 6), { tone: T.white, gloss: 0.4 }, [s * x * k, y * k, z * k], [6, 0, 0]);
    m.stroke(g, [[s * 0.03 * k, 0.15 * k, -0.02 * k], [s * 0.05 * k, 0.14 * k, 0.03 * k], [s * 0.035 * k, 0.12 * k, 0.07 * k]], 0.006, { tone: T.ink, under: T.paper }); }
  klecks(m, g, [[[0.03 * k, -0.02 * k, 0.24 * k], 0.06 * k]], 'rumpf'); m.add(new Form(0.01).tube([[0, -0.15 * k, 0.06 * k, 0.034 * k], [0.01 * k, -0.15 * k, 0.17 * k, 0.03 * k], [0.03 * k, -0.18 * k, 0.24 * k, 0.018 * k]]), { ...blut, h: 0.015, tris: 90, line: 0.5 }); faden(m, 0.03 * k, -0.19 * k, 0.24 * k, 0.09);
}
/** Was auch in der Fernfassung ganz bleibt: Käfig der Krähen, Flicken der Ratten */
const WEIT = { kraehen: (x, y, z) => abs(x) < 0.14 && y > 0.74 && abs(z - 1.02) < 0.15, ratten: (x, y, z) => y > 0.5 && ((x > 0.14 && x < 0.64 && z > 0.92 && z < 1.31) || (x < -0.06 && x > -0.5 && z > 0.68 && z < 1.08)) };
export default Object.fromEntries(Object.entries(E).flatMap(([k, f]) => [['doppel_' + k, f], ['doppel_' + k + '~', fern(f, 8000, WEIT[k])]]));
