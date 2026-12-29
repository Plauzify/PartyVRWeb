// Die acht Figuren: schlanke, abgerissene Gestalten aus einem alten Gruselheft.
import { Model, Form, K, V, T, KIND, curve, noise, skeleton, hands, sleeves, legs, shoes, torso, TORSO, skirt, buttons, seam, eye, teeth, tuft, drip, SIDES } from '../modell/figuren.mjs';
import { klecks, spritzer } from '../modell/model.mjs';

const H = 'head', J = 'jaw';
const st = (under, o = {}) => ({ tone: under > 0.4 ? T.ink : T.grey, under, bones: H, ...o });
const model = (o = {}) => new Model({ bones: skeleton(o), size: 1.7, ground: true, ao: 0.22 });

// --- Wunden, Blut und Eingeweide ---
const blut = { tone: T.ink, gloss: 0.8, kind: KIND.blood }, rot = (o = {}) => ({ tone: T.ink, under: T.ink, kindBlood: 1, bones: H, ...o });
/** Aufgerissene Stelle: rohes Fleisch, zerfetzter Rand, auf Wunsch Rippen darin. p Mitte auf der Form, w × h Maße */
export function wunde(m, f, p, w, h, bones, o = {}) {
  const [a, n] = f.snap(p, 10), t = V.norm(V.cross(Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], n)), b = V.cross(n, t), k = 18, ort = (x, y, e) => V.add(f.snap(V.add(a, V.add(V.mul(t, x), V.mul(b, y))), 8)[0], V.mul(n, e)), R = i => 0.86 + 0.26 * noise(i * 1.3, p[0] * 90, p[1] * 40), pos = [...V.add(a, V.mul(n, 0.0012))], nrm = [...n], idx = [];
  for (const q of [0.5, 1]) for (let i = 0; i < k; i++) { const g = i / k * 6.2832; pos.push(...ort(Math.cos(g) * w * R(i % k) * q, Math.sin(g) * h * R(i % k) * q, 0.0016)); nrm.push(...n); } for (let i = 0; i < k; i++) { const j = (i + 1) % k; idx.push(0, 1 + i, 1 + j, 1 + i, 1 + k + i, 1 + k + j, 1 + i, 1 + k + j, 1 + j); }
  m.add({ pos, nrm, idx }, { ...blut, bones, line: 0 });
  for (let i = 0; i < k; i += o.fetzen === 0 ? 99 : 2) { const g = i / k * 6.2832, g2 = (i + 1.7) / k * 6.2832, A = ort(Math.cos(g) * w * R(i), Math.sin(g) * h * R(i), 0.001), B = ort(Math.cos(g2) * w * R((i + 1) % k), Math.sin(g2) * h * R((i + 1) % k), 0.001), e = 0.45 + 0.4 * Math.abs(noise(i, 7, p[1] * 9)), C = V.add(ort(Math.cos(g + 0.15) * w * (1 + e * 0.75), Math.sin(g + 0.15) * h * (1 + e * 0.5), 0.004 + 0.3 * e * Math.min(w, h)), [0, -0.12 * h, 0]); m.add(K.sheet((u, v) => V.mix(V.mix(A, B, u), C, v * 0.98), 1, 2, 0.0024), { tone: o.rand ?? T.light, bones, line: 0.7 }); }
  for (let i = 0; i < (o.rippen ?? 0); i++) { const y = ((i + 0.5) / o.rippen - 0.5) * h * 1.65, q = w * Math.sqrt(Math.max(0.1, 1 - (y / h) ** 2)) * 0.96; m.add(K.tube([-1, -0.5, 0, 0.5, 1].map(x => [...ort(x * q, y - 0.12 * h * x * x, 0.002 + 0.0035 * (1 - x * x)), 0.0042]), 6), { tone: T.white, bones, line: 0.6, gloss: 0.3 }); }
}
/** Zähe Fäden, die von einer Stelle herabhängen */
export const faeden = (m, P, bones) => { for (const [x, y, z, l] of P) m.add(K.tube([[x, y, z, 0.0032], [x + 0.002, y - l * 0.6, z + 0.002, 0.0016], [x, y - l * 0.93, z + 0.002, 0.003], [x, y - l, z + 0.002, 0.0008]], 5), { ...blut, bones, line: 0 }); };
/** Eingeweide, die an einem Weg entlang quellen */
export const darm = (m, P, r, bones) => m.add(K.tube(P.map((p, i) => [...p, r * (1 + 0.16 * Math.sin(i * 2.7))]), 8, { n: 4 }), { ...blut, bones, line: 0.8 });
/** Nagel im Fleisch: p Ort, d Richtung nach außen */
export const nagel = (m, p, d, l, bones = H) => { const e = V.add(p, V.mul(V.norm(d), l)); m.add(K.tube([[...p, 0.0021], [...e, 0.0021]], 6), { tone: T.light, gloss: 0.8, bones, line: 0.6 }); m.add(K.tube([[...e, 0.0052], [...V.add(e, V.mul(V.norm(d), 0.0026)), 0.005]], 8), { tone: T.mid, gloss: 0.6, bones, line: 0.6 }); };
/** Kratzer dreier Krallen */
const kratzer = (m, f, a, b, w, d, bones) => { for (let i = -1; i < 2; i++) { const o = V.mul(d, i); m.stroke(f, [V.add(a, o), V.add(V.mix(a, b, 0.5), V.add(o, [0.003, 0, 0])), V.add(b, V.mul(o, 0.8))], w * (i ? 0.8 : 1.1), rot({ bones })); } };
/** Abgetrennte Hand, Stumpf oben im Ursprung */
const stummelhand = (m, tone, bones) => { const g = new Form(0.008).tube([[0, 0.012, 0, 0.0145], [0, -0.012, 0, 0.016]]).box([0, -0.036, 0], [0.021, 0.022, 0.009], 0.008); [[-0.017, 0.042], [-0.006, 0.05], [0.006, 0.047], [0.017, 0.038]].forEach(([x, l], i) => g.tube([[x, -0.052, 0, 0.0066], [x * 1.15, -0.052 - l * 0.55, 0.006 + 0.002 * i, 0.006], [x * 1.1, -0.052 - l, 0.019, 0.0045]])); g.tube([[0.02, -0.024, 0.002, 0.0075], [0.038, -0.045, 0.01, 0.0065], [0.036, -0.062, 0.017, 0.0045]]); m.add(g, { tone, bones, h: 0.0036, tris: 420 }); m.add(new Form(0).ball([0, 0.012, 0], [0.0148, 0.006, 0.0148]), { ...blut, bones, h: 0.004, tris: 60, line: 0 }); m.add(K.tube([[-0.003, 0.008, 0, 0.0042], [-0.003, 0.026, 0, 0.0048]], 7), { tone: T.white, bones, line: 0.6 }); klecks(m, g, [[[0.005, -0.03, 0.05], 0.009]], bones); };

/** Fliege, Kragen und Hemdbrust für die feinen Herren */
function shirt(m, l = 0, o = {}) {
  const f = torso([[1.02, 0.076, 0.056, l * 0.1], [1.12, 0.085, 0.062, l * 0.3], [1.25, 0.1, 0.07, l * 0.6], [1.35, 0.098, 0.062, l * 0.8]], { lean: l });
  m.add(f, { tone: o.tone ?? T.paper, bones: TORSO, h: 0.007, tris: 420 });
  buttons(m, f, [1.3, 1.24, 1.18, 1.12, 1.06].map(y => [0, y, 0.1]), 0.0055, { tone: T.ink, bones: TORSO, line: 0.4 });
  return f;
}

function ratte() {
  const l = 0.035, m = model({ lean: l, eyes: [[0.034, 1.628, 0.112], [-0.034, 1.628, 0.112]], tail: [[0, 0.95, -0.08], [0.02, 0.72, -0.2], [0.05, 0.4, -0.3], [0.02, 0.12, -0.48], [-0.12, 0.05, -0.68]] });
  // Schädel mit langer Schnauze
  const f = new Form(0.03);
  f.ball([0, 1.635, 0.045], [0.066, 0.072, 0.084]).ball([0, 1.6, 0.09], [0.054, 0.05, 0.06]).tube([[0, 1.598, 0.12, 0.045], [0, 1.588, 0.18, 0.031], [0, 1.576, 0.245, 0.02]], { k: 0.03 });
  f.mirror(q => q.ball([0.04, 1.585, 0.1], [0.026, 0.024, 0.036], { k: 0.02 }).cone([0.014, 1.66, 0.118], [0.056, 1.648, 0.1], 0.012, 0.008, { k: 0.012 }).ball([0.036, 1.628, 0.122], 0.0225, { cut: true, k: 0.008 }).ball([0.013, 1.572, 0.225], [0.016, 0.014, 0.024], { k: 0.012 }));
  f.tube([[0, 1.44, l - 0.01, 0.034], [0, 1.52, l, 0.036], [0, 1.59, 0.04, 0.045]], { k: 0.03 }).rough(0.0016, 60);
  m.add(f, { tone: T.grey, bones: [H, 'neck', 'chest'], h: 0.0042, tris: 1500 });
  const jaw = new Form(0.02).tube([[0, 1.565, 0.055, 0.03], [0, 1.545, 0.13, 0.022], [0, 1.543, 0.195, 0.012]]);
  m.add(jaw, { tone: T.mid, bones: J, h: 0.004, tris: 260 });
  m.add(new Form(0.01).tube([[0, 1.562, 0.09, 0.016], [0, 1.558, 0.16, 0.012], [0, 1.557, 0.19, 0.006]]), { tone: T.ink, bones: J, h: 0.004, tris: 90, line: 0 });
  m.add(new Form(0.004).ball([0, 1.584, 0.262], [0.0145, 0.012, 0.011]).ball([0.007, 1.582, 0.272], 0.0035, { cut: true }).ball([-0.007, 1.582, 0.272], 0.0035, { cut: true }), { tone: T.ink, gloss: 0.8, bones: H, h: 0.0025, tris: 140 });
  for (const s of [1, -1]) {
    m.add(K.tube([[0.005 * s, 1.566, 0.243, 0.0055], [0.005 * s, 1.545, 0.247, 0.005], [0.0055 * s, 1.522, 0.243, 0.0018]], 6, { flat: [1, 0.6] }), { tone: T.paper, gloss: 0.3, bones: H, line: 0.6 });
    m.add(K.tube([[0.004 * s, 1.55, 0.196, 0.004], [0.004 * s, 1.566, 0.21, 0.0012]], 5), { tone: T.paper, bones: J, line: 0.5 });
    teeth(m, [[0.012 * s, 1.572, 0.225], [0.021 * s, 1.575, 0.18], [0.028 * s, 1.575, 0.14]], 6, 0.012, 0.0032, { dir: [0, -1, 0] });
    teeth(m, [[0.007 * s, 1.552, 0.19], [0.015 * s, 1.555, 0.15], [0.019 * s, 1.558, 0.12]], 5, 0.01, 0.0028, { dir: [0, 1, 0], bones: J });
    // Ohr: dünn, eingerissen
    const poly = Array.from({ length: 22 }, (_, i) => { const a = i / 22 * 6.283 - 1.9, r = 0.054 * (1 + 0.1 * Math.sin(a * 2)) * (i === 9 ? 0.55 : i === 14 ? 0.72 : i === 10 ? 0.86 : 1); return [Math.cos(a) * r * 0.86, Math.sin(a) * r + 0.034]; });
    m.at([0.052 * s, 1.678, 0.025], [-8, 28 * s, -30 * s], () => { m.add(K.prism(poly, 0.008, 0.003), { tone: T.grey, bones: H }); m.add(K.prism(poly.map(p => [p[0] * 0.72, p[1] * 0.74 + 0.006]), 0.004, 0.001), { tone: T.dark, bones: H, line: 0 }, [0, 0, 0.0035]); for (let i = 0; i < 3; i++) m.stroke(null, [[(i - 1) * 0.008, 0.005, 0.006], [(i - 1) * 0.016, 0.035, 0.006], [(i - 1) * 0.02, 0.06, 0.006]], 0.0016, st(T.dark, { tone: T.ink })); });
    eye(m, s > 0 ? 'eyeL' : 'eyeR', [0.034 * s, 1.628, 0.112], 0.0172, { dir: [0.25 * s, 0, 1], pupil: 0.36, lid: T.mid, open: 0.3, tilt: 16 });
    for (let i = 0; i < 4; i++) m.add(K.tube([[0.018 * s, 1.58 + i * 0.004, 0.222 - i * 0.007, 0.0011], [(0.06 + i * 0.008) * s, 1.586 + i * 0.013, 0.236, 0.0009], [(0.115 + i * 0.006) * s, 1.565 + i * 0.024, 0.218, 0.0003]], 4), { tone: T.ink, bones: H, line: 0 });
    m.stroke(f, [[0.012 * s, 1.606, 0.24], [0.022 * s, 1.612, 0.19], [0.03 * s, 1.606, 0.155]], 0.0022, st(T.grey));
    m.stroke(f, [[0.02 * s, 1.6, 0.15], [0.04 * s, 1.594, 0.14], [0.058 * s, 1.604, 0.11]], 0.0026, st(T.grey));
    for (let i = 0; i < 5; i++) tuft(m, [(0.05 + i * 0.003) * s, 1.6 - i * 0.017, 0.06 - i * 0.012], [0.03 * s, -0.026, -0.012], 0.0085, { tone: i % 2 ? T.grey : T.mid, bones: H, line: 0.8 });
  }
  for (let i = 0; i < 5; i++) { m.stroke(f, [[-0.012, 1.613 + i * 0.004, 0.2 - i * 0.012], [0, 1.625 + i * 0.004, 0.2 - i * 0.012], [0.012, 1.613 + i * 0.004, 0.2 - i * 0.012]], 0.0018, st(T.grey)); tuft(m, [(i - 2) * 0.012, 1.7, 0.03 - Math.abs(i - 2) * 0.006], [(i - 2) * 0.012, 0.035 - Math.abs(i - 2) * 0.006, -0.03], 0.0075, { tone: T.mid, bones: H, line: 0.8 }); }
  // Zerlumpter Frack, Weste, Schal
  const v = torso([[1.0, 0.078, 0.06], [1.1, 0.083, 0.064, l * 0.3], [1.23, 0.1, 0.073, l * 0.6], [1.36, 0.1, 0.062, l]], { lean: l });
  m.add(v, { tone: T.light, bones: TORSO, h: 0.007, tris: 420 });
  for (let i = -3; i <= 3; i++) if (i) m.stroke(v, [[i * 0.017, 1.0, 0.1], [i * 0.019, 1.12, 0.12], [i * 0.02, 1.3, 0.14]], 0.0028, st(T.light, { bones: TORSO }));
  buttons(m, v, [1.27, 1.21, 1.15, 1.09, 1.03].map(y => [0, y, 0.12]), 0.0065, { tone: T.ink, gloss: 0.5, bones: TORSO, line: 0.4 });
  const c = torso([[1.0, 0.092, 0.072], [1.1, 0.096, 0.077, l * 0.3], [1.23, 0.115, 0.086, l * 0.6], [1.37, 0.115, 0.072, l]], { shoulder: [0.115, 1.378, 0.044], lean: l, fold: 0.0025 });
  c.prism([[0, 0.93], [0.075, 0.96], [0.042, 1.13], [0.058, 1.24], [0.034, 1.43], [-0.034, 1.43], [-0.058, 1.24], [-0.042, 1.13], [-0.075, 0.96]], 0.12, { p: [0, 0, 0.15], cut: true, k: 0.004 });
  m.add(c, { tone: T.coal, bones: TORSO, h: 0.006, tris: 900 });
  for (const s of [1, -1]) {
    m.add(K.sheet((u, w) => { const y = 1.39 - w * 0.25, q = c.snap([(0.036 + 0.03 * Math.sin(w * 3) + u * 0.035 * Math.sin(Math.min(1, w * 1.6) * 2.4 + 0.5)) * s, y, 0.13])[0]; return V.add(q, [0, 0, 0.006 + u * 0.004]); }, 3, 8, 0.005), { tone: T.dark, bones: TORSO });
    seam(m, c, [[0.075 * s, 1.18, 0.1], [0.088 * s, 1.16, 0.09], [0.1 * s, 1.17, 0.05]], 3, 0.0018, st(T.coal, { tone: T.light, bones: TORSO, len: 0.006 }));
  }
  skirt(m, 42, 178, [[1.03, 0.097, 0.077, 0], [0.9, 0.112, 0.1, -0.012], [0.7, 0.115, 0.14, -0.035], [0.52, 0.09, 0.15, -0.06]], { tone: T.coal, bones: ['hips', 'legL'] }, { rag: 0.035, nu: 16, waves: 2.5 });
  skirt(m, -178, -42, [[1.03, 0.097, 0.077, 0], [0.9, 0.112, 0.1, -0.012], [0.7, 0.115, 0.14, -0.035], [0.47, 0.09, 0.15, -0.06]], { tone: T.coal, bones: ['hips', 'legR'] }, { rag: 0.04, nu: 16, waves: 2.5 });
  for (let i = 0; i < 2; i++) m.add(K.tube([[-0.05, 1.45 - i * 0.02, l + 0.02, 0.018], [0, 1.43 - i * 0.022, l + 0.058, 0.019], [0.05, 1.45 - i * 0.02, l + 0.02, 0.018], [0.03, 1.46, l - 0.045, 0.017], [-0.03, 1.46, l - 0.045, 0.017], [-0.05, 1.45 - i * 0.02, l + 0.02, 0.018]], 8), { tone: i ? T.paper : T.light, bones: ['neck', 'chest'] });
  m.add(K.sheet((u, w) => [0.028 + (u - 0.5) * 0.05 + 0.012 * Math.sin(w * 5), 1.42 - w * 0.27 + (w > 0.99 ? 0.012 * Math.sin(u * 22) : 0), l + 0.076 + 0.022 * Math.sin(w * 3) + 0.004 * Math.sin(u * 9)], 6, 9, 0.006), { tone: T.paper, bones: ['chest', 'spine'] });
  for (const w of [0.35, 0.45, 0.8, 0.88]) m.stroke(null, [[0.006 + 0.012 * Math.sin(w * 5), 1.42 - w * 0.27, l + 0.081 + 0.022 * Math.sin(w * 3)], [0.05 + 0.012 * Math.sin(w * 5), 1.42 - w * 0.27, l + 0.081 + 0.022 * Math.sin(w * 3)]], 0.006, st(T.paper, { bones: ['chest', 'spine'] }));
  sleeves(m, T.coal, [0.041, 0.03, 0.028], { lean: l, cuff: { tone: T.dark, button: T.light, shirt: T.paper } });
  hands(m, 'handschuh', l);
  legs(m, T.dark, [0.054, 0.037, 0.034], { stripes: T.coal, end: 0.13 });
  shoes(m, T.coal, 'spitz', { long: 0.17, tip: 0.017 });
  // Nackter Schwanz mit Ringen
  const t = [[0, 0.95, -0.07, 0.021], [0.02, 0.72, -0.2, 0.017], [0.05, 0.4, -0.3, 0.013], [0.02, 0.12, -0.48, 0.0095], [-0.12, 0.05, -0.68, 0.005], [-0.2, 0.06, -0.76, 0.0015]];
  const tf = new Form(0.01).tube(t, { n: 6 }); m.add(tf, { tone: T.light, bones: ['hips', 'tail0', 'tail1', 'tail2', 'tail3'], h: 0.005, tris: 460 });
  const tc = curve(t, 9); for (let i = 4; i < tc.length - 4; i += 2) { const [x, y, z, r] = tc[i]; m.stroke(tf, [[x - r, y + r * 0.3, z], [x, y + r, z + r], [x + r, y + r * 0.3, z]], 0.0018, st(T.light, { bones: ['tail0', 'tail1', 'tail2', 'tail3'], seg: 2 })); }
  // Aas am Maul, Bissloch in der Seite, Kratzer, Beute in der Tasche
  klecks(m, f, [[[0.022, 1.575, 0.24], 0.012], [[-0.02, 1.57, 0.2], 0.014], [[0.03, 1.59, 0.16], 0.009]], [H]); klecks(m, jaw, [[[0, 1.54, 0.21], 0.011], [[0.012, 1.542, 0.15], 0.012]], [J]); faeden(m, [[0.012, 1.538, 0.195, 0.045], [-0.008, 1.535, 0.18, 0.03], [0.004, 1.52, 0.245, 0.025]], J);
  kratzer(m, f, [-0.02, 1.688, 0.09], [-0.058, 1.612, 0.09], 0.0034, [0.0085, 0.002, 0], [H]); wunde(m, c, [-0.11, 1.17, 0.045], 0.032, 0.056, TORSO, { rippen: 4, rand: T.dark }); klecks(m, c, [[[-0.115, 1.09, 0.03], 0.024], [[0.09, 1.3, 0.09], 0.017]], TORSO); klecks(m, v, [[[0.02, 1.17, 0.13], 0.019], [[-0.022, 1.06, 0.13], 0.014]], TORSO);
  for (const [x, y, r] of [[0.02, 1.33, 0.014], [0.036, 1.25, 0.019], [0.03, 1.19, 0.012]]) m.add(K.prism(Array.from({ length: 11 }, (_, i) => { const a = i / 11 * 6.283, q = r * (0.75 + 0.4 * Math.abs(noise(i, x * 99, y))); return [Math.cos(a) * q * 0.8, Math.sin(a) * q]; }), 0.0012, 0.0004), { ...blut, bones: ['chest', 'spine'], line: 0 }, [x + 0.012 * Math.sin((1.42 - y) / 0.27 * 5) - 0.006, y, l + 0.0825 + 0.022 * Math.sin((1.42 - y) / 0.27 * 3)]);
  m.at([0.112, 0.975, 0.062], [0, 30, 14], () => stummelhand(m, T.paper, ['hips'])); m.at([-0.045, 1.72, 0.01], [0, 0, 0], () => nagel(m, [0, -0.01, 0], [-0.4, 1, 0.1], 0.03));
  return m;
}

function metzger() {
  const m = model({ eyes: [[0.04, 1.642, 0.083], [-0.04, 1.642, 0.083]] });
  const f = new Form(0.03);
  f.ball([0, 1.65, 0.02], [0.077, 0.088, 0.088]).ball([0, 1.585, 0.04], [0.07, 0.058, 0.066]).tube([[0, 1.608, 0.07, 0.05], [0, 1.6, 0.13, 0.037], [0, 1.598, 0.158, 0.036]], { k: 0.025 });
  f.mirror(q => q.ball([0.054, 1.563, 0.04], [0.028, 0.04, 0.042], { k: 0.025 }).cone([0.016, 1.672, 0.1], [0.066, 1.682, 0.066], 0.013, 0.01, { k: 0.014 }).ball([0.042, 1.642, 0.098], 0.022, { cut: true, k: 0.009 }).ball([0.055, 1.608, 0.075], [0.02, 0.014, 0.02], { k: 0.016 }));
  f.tube([[0, 1.42, 0, 0.043], [0, 1.5, 0.002, 0.042], [0, 1.58, 0.01, 0.05]], { k: 0.03 }).ball([0, 1.602, 0.194], [0.05, 0.05, 0.022], { cut: true, k: 0.004 }).rough(0.0012, 45);
  m.add(f, { tone: T.light, bones: [H, 'neck', 'chest'], h: 0.0045, tris: 1500 });
  const sn = new Form(0.006).cyl([0, 1.6, 0.172], 0.036, 0.009, 0.006, { rot: [82, 0, 0] }).ball([0.0135, 1.602, 0.187], [0.0065, 0.011, 0.012], { cut: true }).ball([-0.0135, 1.602, 0.187], [0.0065, 0.011, 0.012], { cut: true });
  m.add(sn, { tone: T.grey, gloss: 0.25, bones: H, h: 0.003, tris: 300 });
  for (const s of [1, -1]) m.add(new Form(0).ball([0.0135 * s, 1.602, 0.176], [0.0062, 0.0105, 0.004]), { tone: T.ink, bones: H, h: 0.002, tris: 40, line: 0 });
  const jaw = new Form(0.02).tube([[0.045, 1.55, 0.03, 0.022], [0.028, 1.532, 0.09, 0.021], [0, 1.528, 0.115, 0.021], [-0.028, 1.532, 0.09, 0.021], [-0.045, 1.55, 0.03, 0.022]]).ball([0, 1.535, 0.06], [0.036, 0.018, 0.045]);
  m.add(jaw, { tone: T.light, bones: J, h: 0.0045, tris: 380 });
  m.add(new Form(0).ball([0, 1.552, 0.082], [0.036, 0.008, 0.038]), { tone: T.ink, bones: J, h: 0.004, tris: 60, line: 0 });
  teeth(m, [[0.038, 1.566, 0.085], [0.02, 1.567, 0.122], [0, 1.567, 0.13], [-0.02, 1.567, 0.122], [-0.038, 1.566, 0.085]], 10, 0.013, 0.0052, { flat: true });
  for (const s of [1, -1]) {
    m.add(K.tube([[0.031 * s, 1.545, 0.1, 0.0075], [0.045 * s, 1.562, 0.124, 0.006], [0.048 * s, 1.592, 0.126, 0.0006]], 7), { tone: T.paper, gloss: 0.4, bones: J });
    eye(m, s > 0 ? 'eyeL' : 'eyeR', [0.04 * s, 1.642, 0.083], s > 0 ? 0.0175 : 0.0145, { dir: [0.1 * s, 0, 1], pupil: s > 0 ? 0.28 : 0.38, veins: s > 0 ? 5 : 0, lid: T.grey, open: s > 0 ? 0.42 : 0.12, tilt: 18 });
    // Schlappohr mit Kerbe
    m.add(K.sheet((u, v) => { const w = 0.042 * Math.sin(Math.min(1, v * 1.25 + 0.2) * 2.3) * (1 - v * v * 0.65), x = (u - 0.5) * 2 * w; return [(0.055 + v * 0.055 + (v > 0.6 ? (v - 0.6) * 0.02 : 0)) * s, 1.71 + 0.05 * Math.sin(v * 2.6) - v * v * 0.05 + (u > 0.8 && Math.abs(v - 0.62) < 0.08 ? -0.01 : 0), 0.02 + x + v * 0.03 - 0.015 * Math.cos(u * 3.1)]; }, 7, 9, 0.007), { tone: T.light, bones: H });
    m.stroke(f, [[0.062 * s, 1.66, 0.1], [0.04 * s, 1.669, 0.11], [0.014 * s, 1.658, 0.12]], 0.0042, st(T.light));
    for (let i = 0; i < 2; i++) m.stroke(f, [[0.024 * s, 1.622 - i * 0.007, 0.11], [0.042 * s, 1.615 - i * 0.008, 0.1], [0.06 * s, 1.625 - i * 0.008, 0.085]], 0.0022, st(T.light));
    m.stroke(f, [[0.03 * s, 1.608, 0.13], [0.052 * s, 1.59, 0.1], [0.062 * s, 1.56, 0.08]], 0.003, st(T.light));
  }
  for (let i = 0; i < 4; i++) m.stroke(f, [[-0.03 + i * 0.003, 1.698 + i * 0.01, 0.1], [0, 1.692 + i * 0.011, 0.11], [0.03 - i * 0.003, 1.7 + i * 0.01, 0.1]], 0.002, st(T.light));
  for (let i = 0; i < 3; i++) m.stroke(f, [[-0.02, 1.632 - i * 0.008, 0.14 + i * 0.006], [0, 1.638 - i * 0.008, 0.15 + i * 0.006], [0.02, 1.632 - i * 0.008, 0.14 + i * 0.006]], 0.0022, st(T.light));
  // Beil im Schädel
  m.at([0.022, 1.742, -0.006], [0, 78, 24], () => {
    m.add(K.prism([[-0.055, -0.035], [0.055, -0.03], [0.062, 0.0], [0.05, 0.04], [-0.05, 0.045]], 0.008, 0.003), { tone: T.paper, gloss: 0.8, bones: H });
    m.stroke(null, [[-0.05, -0.016, 0.0045], [0.055, -0.012, 0.0045]], 0.0024, st(T.paper));
    m.add(K.tube([[-0.05, 0.02, 0, 0.0095], [-0.1, 0.03, 0, 0.008], [-0.17, 0.028, 0, 0.0095], [-0.18, 0.027, 0, 0.007]], 8), { tone: T.mid, bones: H }); for (const x of [-0.07, -0.12, -0.15]) m.add(K.ball(0.0035, 6), { tone: T.paper, bones: H, line: 0 }, [x, 0.027, 0.0085]);
  });
  for (const [x, z, l] of [[0.01, 0.075, 0.05], [0.026, 0.07, 0.085], [0.04, 0.055, 0.04]]) m.stroke(f, [[x, 1.728, z], [x + 0.004, 1.728 - l * 0.5, z + 0.03], [x + 0.002, 1.728 - l, z + 0.035]], 0.0075, { tone: T.ink, under: T.ink, kindBlood: 1, bones: H });
  // Hemd, blutige Schürze, Gürtel mit Werkzeug
  const b = torso([[0.98, 0.09, 0.075, 0.006], [1.07, 0.1, 0.09, 0.012], [1.18, 0.108, 0.085, 0.006], [1.3, 0.12, 0.078], [1.38, 0.11, 0.06]], { shoulder: [0.125, 1.378, 0.05], fold: 0.003 });
  m.add(b, { tone: T.paper, bones: TORSO, h: 0.0065, tris: 850 });
  for (let i = -5; i <= 5; i++) m.stroke(b, [[i * 0.021, 1.4, 0.1], [i * 0.022, 1.3, 0.12], [i * 0.02, 1.2, 0.13]], 0.0034, st(T.paper, { tone: T.mid, bones: TORSO }));
  const ap = K.sheet((u, v) => { const a = (u - 0.5) * (1.7 + 0.9 * Math.min(1, v * 1.6)), y = 1.3 - v * 0.62, r = v < 0.45 ? 0.1 + 0.018 * Math.sin(v * 6) : 0.112 + (v - 0.45) * 0.05, w = v < 0.3 ? 0.55 + v * 1.5 : 1; return [Math.sin(a * w) * (r + 0.012), y + (v > 0.99 ? 0.01 * Math.sin(u * 26) : 0), Math.cos(a * w) * (r - 0.004) + 0.012 + 0.008 * v * Math.sin(u * 17)]; }, 16, 14, 0.006);
  m.add(ap, { tone: T.white, bones: ['chest', 'spine', 'hips', 'legL', 'legR'] });
  for (const s of [1, -1]) m.add(K.tube([[0.05 * s, 1.3, 0.1, 0.0065], [0.055 * s, 1.4, 0.052, 0.0065], [0.03 * s, 1.44, -0.03, 0.0065], [0, 1.44, -0.05, 0.0065]], 5, { flat: [1, 0.5] }), { tone: T.paper, bones: ['chest', 'neck'] });
  m.add(K.torus(0.116, 0.011, 28, 6), { tone: T.coal, gloss: 0.4, bones: ['hips', 'spine'] }, [0, 1.02, 0.008]); m.add(K.box(0.042, 0.032, 0.012, 0.004), { tone: T.light, gloss: 0.7, bones: 'hips' }, [0, 1.02, 0.128]);
  m.add(K.tube([[0.1, 1.01, 0.06, 0.003], [0.112, 0.97, 0.065, 0.003], [0.108, 0.94, 0.075, 0.003], [0.112, 0.925, 0.092, 0.003], [0.12, 0.94, 0.1, 0.001]], 6), { tone: T.paper, gloss: 0.6, bones: 'hips' });
  m.at([-0.115, 0.93, 0.05], [0, -60, 4], () => { m.add(K.box(0.034, 0.13, 0.014, 0.005), { tone: T.dark, bones: ['hips', 'legR'] }); m.add(K.tube([[0, 0.065, 0, 0.0085], [0, 0.13, 0, 0.0095]], 8), { tone: T.mid, bones: ['hips'] }); });
  sleeves(m, T.paper, [0.047, 0.038, 0.031], { cuff: { tone: T.light } });
  hands(m, 'haut');
  legs(m, T.coal, [0.062, 0.046, 0.04], { end: 0.27 });
  shoes(m, T.coal, 'stiefel', { long: 0.14, tip: 0.027, laces: false, gloss: 0.6 });
  // Frisch von der Schicht: Schürze durchtränkt, Darm um den Hals, Beute am Gürtel, Klammern in der Wange
  const schuerze = (a, y) => { const v = (1.3 - y) / 0.62, r = v < 0.45 ? 0.1 + 0.018 * Math.sin(v * 6) : 0.112 + (v - 0.45) * 0.05, W_ = (1.7 + 0.9 * Math.min(1, v * 1.6)) * (v < 0.3 ? 0.55 + v * 1.5 : 1), u = Math.max(0, Math.min(1, 0.5 + a / W_)); return [Math.sin(a) * (r + 0.0165), y, Math.cos(a) * (r + 0.0005) + 0.0125 + 0.008 * v * Math.sin(u * 17)]; };
  [[-0.02, 1.24, 0.04], [0.05, 1.1, 0.05], [-0.055, 0.93, 0.042], [0.005, 0.81, 0.055], [0.066, 0.87, 0.026], [-0.05, 1.13, 0.022], [0.035, 0.75, 0.03], [-0.045, 0.74, 0.026], [0.012, 0.98, 0.03]].forEach(([x, y, r], q) => { const S = spritzer(q * 2.9 + 1), pos = [], nrm = []; for (const [X, Y] of S.P) { const a = (x + X * r) / 0.125; pos.push(...schuerze(a, Math.max(0.693, y + Y * r))); nrm.push(Math.sin(a), 0, Math.cos(a)); } m.add({ pos, nrm, idx: S.I }, { ...blut, bones: ['chest', 'spine', 'hips', 'legL', 'legR'], line: 0 }); });
  darm(m, [[0.075, 1.415, -0.02], [0.092, 1.36, 0.062], [0.06, 1.3, 0.106], [0.082, 1.24, 0.108], [0.052, 1.2, 0.122], [0.078, 1.165, 0.118], [0.06, 1.13, 0.124]], 0.0125, ['chest', 'spine']); darm(m, [[0.075, 1.415, -0.02], [0, 1.435, -0.062], [-0.075, 1.415, -0.02], [-0.094, 1.355, 0.062], [-0.07, 1.295, 0.1], [-0.088, 1.25, 0.1]], 0.0125, ['chest', 'neck']);
  m.at([0.118, 0.928, 0.088], [0, 20, 8], () => stummelhand(m, T.white, ['hips'])); seam(m, f, [[0.05, 1.6, 0.11], [0.066, 1.6, 0.075], [0.076, 1.612, 0.04]], 5, 0.0034, rot({ len: 0.009 })); klecks(m, f, [[[0.03, 1.72, 0.09], 0.02], [[-0.05, 1.58, 0.08], 0.014], [[0.022, 1.56, 0.14], 0.012]], [H]); klecks(m, jaw, [[[0.01, 1.53, 0.14], 0.015], [[-0.03, 1.54, 0.12], 0.01]], [J]); klecks(m, b, [[[0.1, 1.34, 0.05], 0.022], [[-0.1, 1.28, 0.05], 0.018], [[0, 1.25, -0.1], 0.03]], TORSO); faeden(m, [[0.02, 1.52, 0.125, 0.04], [-0.012, 1.518, 0.13, 0.028]], J); for (const x of [-0.03, -0.015]) nagel(m, [x, 1.725, 0.045], [x * 6, 1, 0.5], 0.022);
  return m;
}

function doktor() {
  const m = model({ eyes: [[0.036, 1.632, 0.082], [-0.036, 1.632, 0.082]] });
  // Ledermaske mit langem Schnabel
  const f = new Form(0.03);
  f.ball([0, 1.635, 0.02], [0.074, 0.094, 0.084]).ball([0, 1.57, 0.035], [0.052, 0.05, 0.055]);
  f.tube([[0, 1.612, 0.075, 0.041], [0, 1.6, 0.135, 0.034], [0, 1.572, 0.21, 0.024], [0, 1.522, 0.285, 0.012], [0, 1.49, 0.318, 0.004]], { k: 0.03, n: 6 }).rough(0.0011, 38);
  m.add(f, { tone: T.light, bones: H, h: 0.0042, tris: 1500 });
  for (const s of [1, -1]) {
    m.stroke(f, [[0.036 * s, 1.597, 0.1], [0.034 * s, 1.58, 0.15], [0.026 * s, 1.548, 0.22], [0.01 * s, 1.5, 0.3]], 0.0034, st(T.light));
    seam(m, f, [[0.012 * s, 1.655, 0.12], [0.017 * s, 1.632, 0.16], [0.013 * s, 1.594, 0.225], [0.006 * s, 1.54, 0.285]], 11, 0.002, st(T.light, { len: 0.0055 }));
    seam(m, f, [[0.062 * s, 1.7, 0.06], [0.075 * s, 1.65, 0.05], [0.07 * s, 1.59, 0.06], [0.045 * s, 1.545, 0.08]], 8, 0.002, st(T.light, { len: 0.006 }));
    for (let i = 0; i < 3; i++) m.add(K.cyl(0.0042, 0.006, 8, 0.001), { tone: T.ink, bones: H, line: 0 }, [0.03 * s, 1.594 - i * 0.011, 0.142 + i * 0.022], [90, 65 * s, 0]);
    // Brille mit Messingrand
    m.at([0.036 * s, 1.632, 0.086], [90 - 4, 0, 0], () => { m.at([0, 0, 0], [0, 0, -16 * s], () => { m.add(K.lathe([[0.024, -0.014], [0.031, -0.012], [0.0325, 0.006], [0.029, 0.013], [0.0235, 0.011], [0.0235, -0.002]], 22), { tone: T.dark, gloss: 0.8, bones: H }); m.add(K.lathe([[0, 0.004], [0.0235, 0.002], [0.0235, 0]].reverse(), 18), { tone: T.ink, gloss: 1, bones: H, line: 0 }); for (let i = 0; i < 6; i++) m.add(K.ball(0.0024, 6), { tone: T.light, bones: H, line: 0 }, [Math.cos(i * 1.047) * 0.0285, 0.0125, Math.sin(i * 1.047) * 0.0285]); }); });
    eye(m, s > 0 ? 'eyeL' : 'eyeR', [0.0385 * s, 1.632, 0.0925], 0.0092, { dir: [0.1 * s, 0, 1], pupil: 0.34, lid: T.ink, open: 0.2, tilt: 20 });
    m.add(K.tube([[0.066 * s, 1.638, 0.075, 0.005], [0.082 * s, 1.645, 0.02, 0.005], [0.06 * s, 1.65, -0.055, 0.005], [0, 1.652, -0.08, 0.005]], 5, { flat: [0.5, 1.6] }), { tone: T.coal, bones: H });
  }
  m.add(K.tube([[0.012, 1.632, 0.1, 0.0045], [0, 1.638, 0.108, 0.0045], [-0.012, 1.632, 0.1, 0.0045]], 6), { tone: T.dark, bones: H });
  // Kapuze, Hut, Schulterkragen
  const hood = new Form(0.03).ball([0, 1.625, -0.012], [0.09, 0.105, 0.09]).tube([[0, 1.54, -0.005, 0.078], [0, 1.46, 0, 0.066], [0, 1.4, 0, 0.09]], { k: 0.04 }).ball([0, 1.615, 0.09], [0.071, 0.088, 0.09], { cut: true, k: 0.008 });
  hood.warp((x, y, z, d) => d + 0.0028 * Math.sin(y * 90 + Math.abs(x) * 80) * Math.exp(-(((y - 1.47) / 0.06) ** 2)));
  m.add(hood, { tone: T.coal, bones: [H, 'neck', 'chest'], h: 0.0055, tris: 900 });
  m.at([0, 1.7, -0.008], [-7, 0, 3], () => {
    m.add(K.lathe([[0.072, -0.004], [0.13, -0.006], [0.186, 0.012], [0.19, 0.018], [0.135, 0.004], [0.086, 0.01], [0.08, 0.02], [0.074, 0.088], [0.066, 0.104], [0.04, 0.108], [0, 0.1]], 30), { tone: T.coal, bones: H });
    m.add(K.lathe([[0.0835, 0.01], [0.0835, 0.032], [0.08, 0.034], [0.078, 0.01]], 24), { tone: T.light, bones: H }); m.add(K.box(0.026, 0.03, 0.006, 0.002), { tone: T.paper, gloss: 0.7, bones: H }, [0.02, 0.021, 0.083], [0, 13, 0]);
    for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.3; m.stroke(null, [[Math.cos(a) * 0.1, 0.0055, Math.sin(a) * 0.1], [Math.cos(a + 0.05) * 0.15, 0.0095, Math.sin(a + 0.05) * 0.15]], 0.002, st(T.coal, { n: [0, 1, 0], tone: T.mid })); }
  });
  const coat = torso([[0.98, 0.094, 0.078], [1.08, 0.088, 0.072], [1.2, 0.104, 0.08], [1.33, 0.115, 0.078], [1.39, 0.1, 0.066]], { shoulder: [0.12, 1.375, 0.046], fold: 0.003 });
  m.add(coat, { tone: T.coal, bones: TORSO, h: 0.0065, tris: 750 });
  skirt(m, -174, 174, [[1.05, 0.093, 0.077], [0.9, 0.115, 0.1], [0.62, 0.15, 0.135, -0.01], [0.3, 0.185, 0.175, -0.02], [0.17, 0.2, 0.19, -0.025]], { tone: T.coal, bones: ['hips', 'legL', 'legR', 'shinL', 'shinR'], sharp: 3 }, { nu: 40, nv: 10, waves: 8, lines: 12, rag: 0.012, fold: 0.055 });
  m.stroke(coat, [[0.006, 1.37, 0.12], [0.006, 1.2, 0.12], [0.006, 1.03, 0.12]], 0.003, st(T.coal, { bones: TORSO, even: true }));
  for (let i = 0; i < 7; i++) for (const s of [1, -1]) buttons(m, coat, [[0.028 * s, 1.31 - i * 0.045, 0.12]], 0.0068, { tone: T.light, gloss: 0.7, bones: TORSO, line: 0.5 });
  for (const [r, y0, y1, t] of [[0.165, 1.41, 1.2, T.dark], [0.135, 1.44, 1.29, T.coal]]) skirt(m, 12, 348, [[y0, 0.062, 0.056], [y0 - 0.045, r * 0.85, 0.078], [(y0 + y1) / 2 - 0.02, r * 1.08, 0.1], [y1, r * 1.17, 0.112]], { tone: t, bones: ['chest', 'neck', 'armL', 'armR'], sharp: 3 }, { nu: 34, nv: 6, waves: 9, fold: 0.03, lines: 11, rag: 0.012 });
  m.add(K.torus(0.012, 0.0035, 14, 6), { tone: T.paper, gloss: 0.8, bones: 'chest' }, [0, 1.392, 0.082], [70, 0, 0]); m.add(K.tube([[0.03, 1.4, 0.075, 0.003], [0, 1.385, 0.086, 0.003], [-0.03, 1.4, 0.075, 0.003]], 5), { tone: T.paper, bones: 'chest' });
  // Gurt mit Tasche und Fläschchen
  m.add(K.tube([[0.11, 1.38, 0.03, 0.008], [0.05, 1.24, 0.103, 0.008], [-0.05, 1.08, 0.098, 0.008], [-0.11, 0.98, 0.03, 0.008], [-0.06, 1.05, -0.085, 0.008], [0.07, 1.28, -0.095, 0.008], [0.11, 1.38, 0.03, 0.008]], 6, { flat: [0.35, 1.5], up: [0, 0, 1] }), { tone: T.mid, bones: TORSO });
  m.at([-0.155, 0.9, 0.02], [0, -78, 0], () => { m.add(K.box(0.13, 0.095, 0.045, 0.012), { tone: T.mid, bones: ['hips', 'legR'] }); m.add(K.prism([[-0.068, 0.05], [0.068, 0.05], [0.062, -0.005], [0, -0.03], [-0.062, -0.005]], 0.008, 0.003), { tone: T.dark, bones: ['hips', 'legR'] }, [0, 0, 0.025]); m.add(K.box(0.02, 0.02, 0.008, 0.002), { tone: T.paper, gloss: 0.8, bones: ['hips', 'legR'] }, [0, -0.02, 0.031]); });
  for (let i = 0; i < 3; i++) m.at([0.098 + i * 0.012, 1.0, 0.055 - i * 0.034], () => { m.add(K.lathe([[0, -0.045], [0.0105, -0.045], [0.0115, -0.04], [0.0115, -0.012], [0.005, -0.002], [0.005, 0.01], [0, 0.01]], 12), { tone: [T.paper, T.grey, T.light][i], gloss: 0.9, bones: ['hips'] }); m.add(K.cyl(0.006, 0.01, 8, 0.002), { tone: T.mid, bones: 'hips' }, [0, 0.013, 0]); });
  sleeves(m, T.coal, [0.045, 0.036, 0.036], { cuff: { tone: T.dark, button: T.light } });
  hands(m, 'leder');
  legs(m, T.dark, [0.055, 0.038, 0.034], { tris: 360 });
  shoes(m, T.dark, 'stiefel', { long: 0.15, tip: 0.02 });
  // Schnabel bis zum Ansatz im Blut, Kette aus Zähnen, Auge im Glas, Skalpelle
  klecks(m, f, [[[0.012, 1.5, 0.31], 0.012], [[0.02, 1.54, 0.25], 0.018], [[-0.022, 1.55, 0.24], 0.018], [[0.03, 1.585, 0.17], 0.015], [[-0.028, 1.6, 0.16], 0.012]], [H]); m.add(new Form(0.004).tube([[0, 1.545, 0.255, 0.0185], [0, 1.52, 0.288, 0.0128], [0, 1.489, 0.3195, 0.0052]]), { ...blut, bones: H, h: 0.0035, tris: 220, line: 0.4 }); faeden(m, [[0, 1.488, 0.318, 0.06], [0.006, 1.505, 0.292, 0.035], [-0.005, 1.515, 0.28, 0.028]], H);
  for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2.1, x = Math.sin(a) * 0.098, y = 1.375 - 0.045 * Math.cos(a) ** 2, z = 0.052 + 0.062 * Math.cos(a); m.add(K.tube([[x, y, z, 0.0052], [x * 1.02, y - 0.012, z + 0.002, 0.0048], [x * 1.03 + 0.002, y - 0.022, z, 0.0008]], 6), { tone: T.white, bones: ['chest'], gloss: 0.4, line: 0.6 }); if (i % 3 === 1) m.add(K.ball(0.0052, 6), { ...blut, bones: ['chest'], line: 0 }, [x, y + 0.002, z]); }
  klecks(m, coat, [[[-0.03, 1.15, 0.12], 0.03], [[0.05, 1.1, 0.11], 0.022], [[0.02, 1.25, 0.12], 0.018], [[-0.05, 1.02, 0.1], 0.024]], TORSO); m.at([-0.09, 0.96, 0.115], [0, -30, 0], () => { m.add(K.lathe([[0, -0.036], [0.022, -0.036], [0.024, -0.03], [0.024, 0.016], [0.018, 0.022], [0, 0.022]], 16), { tone: T.light, gloss: 1, bones: ['hips'] }); m.add(K.cyl(0.02, 0.01, 14, 0.002), { tone: T.ink, bones: ['hips'] }, [0, 0.027, 0]); m.add(K.ball(0.0165, 14), { tone: T.white, gloss: 1, bones: ['hips'], line: 0.5 }, [0, -0.008, 0.0125]); m.add(K.ball(0.0075, 9), { tone: T.ink, bones: ['hips'], line: 0 }, [0.002, -0.007, 0.0245]); m.add(K.tube([[0, -0.022, 0.02, 0.0025], [0.004, -0.034, 0.022, 0.0015]], 5), { ...blut, bones: ['hips'], line: 0 }); });
  for (let i = 0; i < 3; i++) m.at([0.045 + i * 0.013, 1.225 - i * 0.004, 0.104 - i * 0.006], [8, i * 12, -10 + i * 8], () => { m.add(K.prism([[-0.003, 0], [0.003, 0], [0.0045, 0.026], [-0.002, 0.036]], 0.0016, 0.0005), { tone: T.white, gloss: 1, bones: ['chest'], line: 0.7 }); m.add(K.tube([[0, 0, 0, 0.0032], [0, -0.03, 0, 0.0028]], 6), { tone: T.mid, gloss: 0.7, bones: ['chest'], line: 0.7 }); });
  return m;
}

function karl() {
  const m = model({ eyes: [[0.031, 1.63, 0.066], [-0.031, 1.63, 0.066]] });
  // Schädel: Augenhöhlen, Nasenloch, Jochbögen, Schläfen
  const f = new Form(0.02);
  f.ball([0, 1.665, 0.0], [0.074, 0.075, 0.09]).ball([0, 1.66, 0.045], [0.06, 0.056, 0.05]).ball([0, 1.592, 0.062], [0.034, 0.034, 0.034], { k: 0.026 }).ball([0, 1.6, -0.02], [0.046, 0.034, 0.05], { k: 0.02 });
  f.mirror(q => q.tube([[0.03, 1.605, 0.088, 0.0095], [0.056, 1.608, 0.062, 0.0085], [0.066, 1.615, 0.02, 0.0065]], { k: 0.012 }).cone([0.01, 1.655, 0.092], [0.054, 1.656, 0.07], 0.01, 0.009, { k: 0.012 }).ball([0.068, 1.645, 0.03], [0.018, 0.032, 0.03], { cut: true, k: 0.016 }).ball([0.031, 1.629, 0.088], [0.021, 0.02, 0.032], { cut: true, k: 0.006, rot: [0, 0, -12] }).cone([0.0055, 1.606, 0.1], [0.0055, 1.592, 0.1], 0.0058, 0.0072, { cut: true, k: 0.002 }).ball([0.042, 1.582, 0.055], [0.014, 0.018, 0.02], { cut: true, k: 0.012 }));
  f.cone([0, 1.625, 0.09], [0, 1.61, 0.1], 0.0055, 0.004, { k: 0.008 }).rough(0.0007, 55);
  m.add(f, { tone: T.white, bones: H, h: 0.0036, tris: 2000 });
  m.add(new Form(0).ball([0.031, 1.629, 0.052], [0.0215, 0.0205, 0.012]).ball([-0.031, 1.629, 0.052], [0.0215, 0.0205, 0.012]).ball([0, 1.6, 0.08], [0.012, 0.012, 0.008]), { tone: T.ink, bones: H, h: 0.004, tris: 160, line: 0 });
  const jaw = new Form(0.012).tube([[0.05, 1.608, -0.002, 0.0085], [0.049, 1.566, 0.012, 0.0115], [0.034, 1.545, 0.055, 0.0115], [0, 1.538, 0.083, 0.0135], [-0.034, 1.545, 0.055, 0.0115], [-0.049, 1.566, 0.012, 0.0115], [-0.05, 1.608, -0.002, 0.0085]], { n: 5 });
  m.add(jaw, { tone: T.white, bones: J, h: 0.0036, tris: 520 });
  const tu = [[0.031, 1.57, 0.066], [0.018, 1.568, 0.088], [0, 1.567, 0.0935], [-0.018, 1.568, 0.088], [-0.031, 1.57, 0.066]], td = [[0.03, 1.553, 0.063], [0.017, 1.552, 0.084], [0, 1.551, 0.0895], [-0.017, 1.552, 0.084], [-0.03, 1.553, 0.063]];
  teeth(m, tu.map(p => V.add(p, [0, 0.006, 0])), 11, 0.0145, 0.0036, { flat: true, vary: 0.15, dir: [0, -1, 0] }); teeth(m, td.map(p => V.add(p, [0, -0.003, 0])), 10, 0.013, 0.0034, { flat: true, vary: 0.2, dir: [0, 1, 0], bones: J });
  m.add(new Form(0.01).tube([[0.026, 1.562, 0.05, 0.011], [0, 1.56, 0.072, 0.013], [-0.026, 1.562, 0.05, 0.011]]), { tone: T.ink, bones: H, h: 0.004, tris: 80, line: 0 });
  for (const s of [1, -1]) {
    eye(m, s > 0 ? 'eyeL' : 'eyeR', [0.031 * s, 1.629, 0.069], s > 0 ? 0.0095 : 0.0075, { pupil: 0.45 });
    m.stroke(f, [[0.05 * s, 1.7, 0.07], [0.056 * s, 1.68, 0.06], [0.052 * s, 1.67, 0.066]], 0.0014, st(T.white));
  }
  for (const c of [[[0.02, 1.735, 0.05], [0.026, 1.715, 0.07], [0.016, 1.7, 0.08], [0.024, 1.682, 0.09]], [[0.026, 1.715, 0.07], [0.04, 1.71, 0.062]], [[0.016, 1.7, 0.08], [0.004, 1.694, 0.09]], [[-0.05, 1.72, 0.03], [-0.055, 1.69, 0.04], [-0.046, 1.68, 0.06]]]) m.stroke(f, c, 0.0024, st(T.white, { seg: 2 }));
  // Zylinder, leicht zerdrückt
  m.at([0.006, 1.722, -0.006], [-6, 0, -9], () => {
    m.add(K.lathe([[0.066, -0.004], [0.104, 0.001], [0.112, 0.01], [0.109, 0.013], [0.1, 0.006], [0.07, 0.006], [0.067, 0.012], [0.065, 0.08], [0.073, 0.168], [0.07, 0.174], [0, 0.174]], 28), { tone: T.coal, gloss: 0.35, bones: H });
    m.add(K.lathe([[0.0685, 0.007], [0.0675, 0.036], [0.066, 0.037], [0.064, 0.007]], 26), { tone: T.light, bones: H });
    m.at([0.045, 0.03, 0.052], [0, 40, 10], () => { m.add(K.prism([[-0.017, -0.013], [0.017, -0.013], [0.017, 0.045], [-0.017, 0.045]], 0.0016, 0.0004), { tone: T.white, bones: H }); m.add(K.prism([[0, 0.014], [0.0085, 0.024], [0.004, 0.028], [0, 0.026], [-0.004, 0.028], [-0.0085, 0.024]].map(p => [p[0], p[1] - 0.002]), 0.001, 0.0002), { tone: T.ink, bones: H, line: 0 }, [0, 0, 0.0012]); });
    for (let i = 0; i < 5; i++) { const a = 0.6 + i * 0.35; m.stroke(null, [[Math.cos(a) * 0.0665, 0.05, Math.sin(a) * 0.0665], [Math.cos(a + 0.05) * 0.069, 0.1, Math.sin(a + 0.05) * 0.069], [Math.cos(a) * 0.073, 0.15, Math.sin(a) * 0.073]], 0.0024, st(T.coal, { tone: T.mid, n: [Math.cos(a), 0, Math.sin(a)] })); }
  });
  // Wirbelsäule, Rippen, Becken unter offenem Frack
  for (let i = 0; i < 15; i++) { const y = 1.0 + i * 0.037, z = y < 1.2 ? -0.004 : y > 1.44 ? 0 : -0.026 - 0.014 * Math.sin((y - 1.2) * 11); m.add(new Form(0.005).ball([0, y, z], [0.0155, 0.0125, 0.0145]).cone([0, y, z - 0.01], [0, y - 0.006, z - 0.032], 0.006, 0.003).cone([-0.026, y, z - 0.006], [0.026, y, z - 0.006], 0.0045), { tone: T.paper, bones: y > 1.42 ? ['neck', H] : TORSO, h: 0.0042, tris: 90, line: 0.7 }); }
  for (let i = 0; i < 7; i++) {
    const y = 1.375 - i * 0.032, w = 0.062 + 0.034 * Math.sin((i + 1.2) / 8 * 2.7), d = 0.056 + 0.016 * Math.sin((i + 1) / 8 * 2.8), dr = 0.012 + i * 0.0075;
    for (const s of [1, -1]) m.add(K.tube([[0.012 * s, y + 0.008, -0.036, 0.0058], [w * 0.75 * s, y + 0.006, -d * 0.62, 0.006], [w * s, y - dr * 0.4, 0, 0.0062], [w * 0.72 * s, y - dr, d * 0.76, 0.0058], [(i > 4 ? 0.036 : 0.012) * s, y - dr * (i > 4 ? 1.1 : 0.85), d * 0.98, 0.0048]], 5, { flat: [0.75, 1.25], n: 3 }), { tone: T.paper, bones: ['chest', 'spine'], line: 0.7 });
  }
  m.add(new Form(0.008).tube([[0, 1.385, 0.052, 0.012], [0, 1.32, 0.069, 0.0095], [0, 1.24, 0.074, 0.0095], [0, 1.2, 0.071, 0.004]]), { tone: T.paper, bones: 'chest', h: 0.004, tris: 120 });
  for (const s of [1, -1]) m.add(K.tube([[0.01 * s, 1.392, 0.052, 0.0075], [0.06 * s, 1.402, 0.048, 0.0062], [0.12 * s, 1.392, 0.012, 0.0075]], 7), { tone: T.paper, bones: 'chest' });
  const c = torso([[1.02, 0.09, 0.07], [1.12, 0.094, 0.074], [1.25, 0.112, 0.084], [1.37, 0.116, 0.075]], { shoulder: [0.122, 1.375, 0.044], fold: 0.0025 });
  c.ball([0, 1.2, 0.02], [0.1, 0.3, 0.078], { cut: true, k: 0.004 }).prism([[0, 0.9], [0.09, 0.9], [0.066, 1.1], [0.072, 1.25], [0.05, 1.45], [-0.05, 1.45], [-0.072, 1.25], [-0.066, 1.1], [-0.09, 0.9]], 0.14, { p: [0, 0, 0.14], cut: true, k: 0.004 });
  m.add(c, { tone: T.coal, bones: TORSO, h: 0.0055, tris: 1100 });
  for (const s of [1, -1]) { m.add(K.sheet((u, w) => { const y = 1.42 - w * 0.36, x = 0.052 + 0.016 * Math.sin(w * 3.2) + u * 0.04 * Math.sin(Math.min(1, w * 1.3) * 2.6 + 0.35) * (w > 0.42 && w < 0.5 ? 0.5 : 1); const q = c.snap([x * s, y, 0.12])[0]; return [x * s, y, Math.max(q[2], 0.05) + 0.008]; }, 4, 14, 0.005), { tone: T.dark, gloss: 0.4, bones: TORSO }); buttons(m, c, [[0.083 * s, 1.09, 0.1], [0.085 * s, 1.05, 0.1]], 0.008, { tone: T.light, gloss: 0.7, bones: TORSO }); }
  skirt(m, 50, 176, [[1.05, 0.096, 0.076], [0.9, 0.11, 0.1, -0.015], [0.7, 0.105, 0.14, -0.04], [0.48, 0.065, 0.15, -0.06]], { tone: T.coal, bones: ['hips', 'legL'] }, { nu: 14, waves: 2 });
  skirt(m, -176, -50, [[1.05, 0.096, 0.076], [0.9, 0.11, 0.1, -0.015], [0.7, 0.105, 0.14, -0.04], [0.48, 0.065, 0.15, -0.06]], { tone: T.coal, bones: ['hips', 'legR'] }, { nu: 14, waves: 2 });
  m.add(K.lathe([[0.04, -0.02], [0.044, 0.024], [0.041, 0.026], [0.036, -0.02]], 18), { tone: T.white, bones: ['neck'] }, [0, 1.44, 0.0]);
  for (const s of [1, -1]) m.add(new Form(0.006).cone([0.006 * s, 1.425, 0.05], [0.044 * s, 1.43, 0.048], 0.007, 0.02, { k: 0.004 }).box([0.03 * s, 1.427, 0.075], [0.05, 0.05, 0.019], 0.004, { cut: true }), { tone: T.ink, gloss: 0.4, bones: 'neck', h: 0.004, tris: 160 }); m.add(K.ball(0.0095, 8), { tone: T.ink, gloss: 0.5, bones: 'neck' }, [0, 1.426, 0.052]);
  sleeves(m, T.coal, [0.04, 0.029, 0.027], { cuff: { tone: T.dark, button: T.paper, shirt: T.white } });
  hands(m, 'knochen');
  legs(m, T.coal, [0.05, 0.034, 0.031], { stripes: T.dark, end: 0.12 });
  shoes(m, T.paper, 'spitz', { long: 0.17, tip: 0.016 });
  // Sein Herz hängt noch drin, Fleischreste am Schädel, Einschussloch, Nägel
  m.add(new Form(0.014).ball([0.012, 1.285, 0.012], [0.03, 0.036, 0.028]).ball([-0.008, 1.3, 0.008], [0.02, 0.022, 0.02]).tube([[0.018, 1.315, 0.004, 0.009], [0.022, 1.345, -0.004, 0.008], [0.004, 1.362, -0.012, 0.007]]).tube([[-0.004, 1.318, 0.006, 0.007], [-0.018, 1.345, 0, 0.006]]), { ...blut, bones: ['chest'], h: 0.0042, tris: 420 }); faeden(m, [[0.012, 1.25, 0.018, 0.09], [-0.004, 1.262, 0.012, 0.05]], ['chest', 'spine']); darm(m, [[0.03, 1.13, 0.03], [-0.03, 1.115, 0.045], [0.028, 1.095, 0.052], [-0.026, 1.075, 0.05], [0.024, 1.055, 0.056], [-0.01, 1.03, 0.06]], 0.0115, ['spine', 'hips']);
  klecks(m, f, [[[-0.055, 1.6, 0.05], 0.015], [[0.05, 1.71, 0.05], 0.014], [[0.0, 1.585, 0.1], 0.009]], [H]); klecks(m, jaw, [[[0.03, 1.545, 0.07], 0.012], [[-0.045, 1.56, 0.03], 0.013]], [J]); for (const [a, b] of [[[0.052, 1.6, 0.02], [0.05, 1.572, 0.018]], [[-0.054, 1.602, 0.016], [-0.051, 1.57, 0.02]], [[-0.05, 1.6, 0.034], [-0.046, 1.566, 0.036]]]) m.add(K.tube([[...a, 0.0042], [...V.add(V.mix(a, b, 0.5), [a[0] * 0.05, 0, 0.002]), 0.0028], [...b, 0.0042]], 6), { ...blut, bones: [H, J], line: 0.5 });
  m.at([-0.03, 1.7, 0.068], [-32, -24, 0], () => { m.add(K.cyl(0.0078, 0.0016, 12, 0.0003), { tone: T.ink, bones: H, line: 0 }, [0, 0, 0.003], [90, 0, 0]); for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3, l = 0.022 + 0.008 * (i % 2); m.stroke(null, [[Math.cos(a) * 0.007, Math.sin(a) * 0.007, 0.0035], [Math.cos(a + 0.25) * l * 0.6, Math.sin(a + 0.25) * l * 0.6, 0.0024], [Math.cos(a) * l, Math.sin(a) * l, -0.0005]], 0.0026, st(T.white, { n: [0, 0, 1], seg: 2 })); } }); nagel(m, [0.062, 1.69, 0.0], [1, 0.3, 0.1], 0.02); nagel(m, [0.06, 1.672, -0.03], [1, 0.1, -0.3], 0.024); klecks(m, c, [[[0.105, 1.3, 0.05], 0.018], [[-0.11, 1.28, 0.03], 0.02]], TORSO);
  return m;
}

function baer() {
  const m = model({ eyes: [[0.036, 1.642, 0.075], [-0.036, 1.642, 0.075]] }), fur = T.grey;
  const f = new Form(0.03);
  f.ball([0, 1.645, 0.012], [0.079, 0.083, 0.08]).ball([0, 1.6, 0.075], [0.044, 0.038, 0.046], { k: 0.025 }).tube([[0, 1.42, 0, 0.036], [0, 1.5, 0, 0.034], [0, 1.58, 0.005, 0.046]], { k: 0.03 });
  f.mirror(q => q.cone([0.014, 1.668, 0.092], [0.056, 1.678, 0.066], 0.011, 0.01, { k: 0.014 }).ball([0.05, 1.59, 0.03], [0.026, 0.03, 0.034], { k: 0.02 }));
  f.ball([-0.036, 1.642, 0.088], 0.021, { cut: true, k: 0.006 }).rough(0.0026, 34).rough(0.0011, 95);
  m.add(f, { tone: fur, bones: [H, 'neck', 'chest'], h: 0.0043, tris: 1500 });
  m.add(new Form(0).ball([0, 1.609, 0.09], [0.034, 0.028, 0.034]).rough(0.0014, 50), { tone: T.light, bones: H, h: 0.004, tris: 300 });
  m.add(new Form(0.004).ball([0, 1.623, 0.122], [0.015, 0.0105, 0.009]), { tone: T.ink, gloss: 0.8, bones: H, h: 0.003, tris: 90 });
  const jaw = new Form(0.02).tube([[0.034, 1.572, 0.04, 0.017], [0.02, 1.563, 0.085, 0.016], [0, 1.56, 0.1, 0.016], [-0.02, 1.563, 0.085, 0.016], [-0.034, 1.572, 0.04, 0.017]]).ball([0, 1.565, 0.05], [0.03, 0.017, 0.04]).rough(0.0015, 50);
  m.add(jaw, { tone: T.light, bones: J, h: 0.0043, tris: 300 });
  m.add(new Form(0).ball([0, 1.58, 0.07], [0.034, 0.007, 0.042]), { tone: T.ink, bones: J, h: 0.004, tris: 60, line: 0 });
  teeth(m, [[0.032, 1.589, 0.078], [0.017, 1.587, 0.108], [0, 1.586, 0.116], [-0.017, 1.587, 0.108], [-0.032, 1.589, 0.078]], 9, 0.013, 0.0038, { fang: 2, vary: 0.5 });
  teeth(m, [[0.028, 1.574, 0.074], [0.015, 1.573, 0.1], [-0.015, 1.573, 0.1], [-0.028, 1.574, 0.074]], 7, 0.01, 0.0034, { dir: [0, 1, 0], bones: J });
  // Knopfauge links, leere Höhle mit glimmender Pupille rechts
  m.at([0.036, 1.642, 0.087], [90, 0, 0], () => { m.at([0, 0, 0], [-8, 0, -18], () => { m.add(K.lathe([[0, -0.004], [0.021, -0.004], [0.0225, 0.001], [0.021, 0.005], [0.0165, 0.004], [0.015, 0.0015], [0, 0.0015]], 20), { tone: T.ink, gloss: 0.9, bones: H }); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.78; m.add(K.cyl(0.0024, 0.003, 7, 0.0005), { tone: T.light, bones: H, line: 0 }, [Math.cos(a) * 0.0068, 0.0025, Math.sin(a) * 0.0068]); } m.add(K.tube([[0.005, 0.004, 0.005, 0.001], [-0.005, 0.004, -0.005, 0.001]], 4), { tone: T.paper, bones: H, line: 0 }); m.add(K.tube([[-0.005, 0.0045, 0.005, 0.001], [0.005, 0.0045, -0.005, 0.001]], 4), { tone: T.paper, bones: H, line: 0 }); }); });
  m.add(new Form(0).ball([-0.036, 1.642, 0.068], 0.0205), { tone: T.ink, bones: H, h: 0.004, tris: 90, line: 0 }); eye(m, 'eyeR', [-0.036, 1.641, 0.081], 0.0085, { pupil: 0.4 });
  for (const s of [1, -1]) {
    const poly = Array.from({ length: 18 }, (_, i) => { const a = i / 18 * 6.283, r = 0.033 * (s < 0 && (i === 4 || i === 5) ? 0.5 : 1) * (1 + 0.05 * noise(i, s, 2)); return [Math.cos(a) * r, Math.sin(a) * r]; });
    m.at([0.064 * s, 1.718, 0.002], [0, 18 * s, -25 * s], () => { m.add(K.prism(poly, 0.02, 0.008), { tone: fur, bones: H }); m.add(K.prism(poly.map(p => [p[0] * 0.62, p[1] * 0.62 - 0.002]), 0.004, 0.001), { tone: T.dark, bones: H, line: 0 }, [0, 0, 0.0095]); });
    m.stroke(f, [[0.016 * s, 1.662, 0.1], [0.036 * s, 1.678, 0.09], [0.056 * s, 1.674, 0.07]], 0.0034, st(fur));
  }
  seam(m, f, [[0, 1.635, 0.13], [0.002, 1.68, 0.1], [0, 1.72, 0.05], [0, 1.73, 0]], 7, 0.0022, st(fur)); seam(m, f, [[-0.058, 1.7, 0.05], [-0.04, 1.715, 0.05], [-0.022, 1.7, 0.08]], 4, 0.002, st(fur, { len: 0.007 })); seam(m, f, [[0.055, 1.61, 0.07], [0.07, 1.59, 0.03]], 4, 0.002, st(fur, { len: 0.007 }));
  // Körper: Flicken, Bauchnaht mit herausquellender Füllung, Halstuch
  const b = torso([[0.96, 0.088, 0.07], [1.06, 0.088, 0.075, 0.004], [1.17, 0.094, 0.077, 0.004], [1.3, 0.1, 0.073], [1.38, 0.088, 0.058]], { shoulder: [0.112, 1.376, 0.043] }).rough(0.0028, 30).rough(0.001, 90);
  b.ball([0.018, 1.13, 0.085], [0.02, 0.042, 0.03], { cut: true, k: 0.006 }); m.add(b, { tone: fur, bones: TORSO, h: 0.006, tris: 1000 });
  m.add(new Form(0.01).ball([0.018, 1.13, 0.068], [0.02, 0.04, 0.014]).ball([0.022, 1.11, 0.082], 0.012).ball([0.012, 1.135, 0.083], 0.013).ball([0.024, 1.152, 0.078], 0.01).rough(0.004, 80), { tone: T.white, bones: TORSO, h: 0.004, tris: 260 });
  m.add(K.tube([[0.02, 1.1, 0.09, 0.006], [0.026, 1.06, 0.098, 0.005], [0.018, 1.03, 0.094, 0.002]], 6), { tone: T.white, bones: TORSO });
  seam(m, b, [[-0.004, 1.35, 0.1], [0, 1.26, 0.12], [0.01, 1.175, 0.12]], 6, 0.0026, st(fur, { bones: TORSO, len: 0.011 })); seam(m, b, [[0.022, 1.085, 0.12], [0.014, 1.03, 0.12], [0, 0.97, 0.12]], 5, 0.0026, st(fur, { bones: TORSO, len: 0.011 }));
  const patch = (x, y, w, h, t, a) => { const g = K.sheet((u, v) => { const q = [x + (u - 0.5) * w * Math.cos(a) - (v - 0.5) * h * Math.sin(a), y + (u - 0.5) * w * Math.sin(a) + (v - 0.5) * h * Math.cos(a), 0.12], [p, n] = b.snap(q); return V.add(p, V.mul(n, 0.003)); }, 5, 5, 0.003); m.add(g, { tone: t, bones: TORSO }); for (const [c, d] of [[[-0.5, -0.5], [0.5, -0.5]], [[0.5, -0.5], [0.5, 0.5]], [[0.5, 0.5], [-0.5, 0.5]], [[-0.5, 0.5], [-0.5, -0.5]]]) for (let i = 0; i < 4; i++) { const t2 = (i + 0.5) / 4, e = V.mix([...c, 0], [...d, 0], t2), at = k => [x + e[0] * w * k * Math.cos(a) - e[1] * h * k * Math.sin(a), y + e[0] * w * k * Math.sin(a) + e[1] * h * k * Math.cos(a), 0.12]; m.stroke(b, [at(0.78), at(1.22)], 0.0024, { ...st(t), bones: TORSO, lift: 0.0065 }); } };
  patch(-0.05, 1.23, 0.05, 0.055, T.dark, 0.2); patch(0.058, 1.03, 0.046, 0.05, T.paper, -0.25);
  for (let i = 0; i < 3; i++) m.stroke(b, [[-0.06 + i * 0.012, 1.25, 0.12], [-0.056 + i * 0.012, 1.215, 0.12]], 0.0035, { ...st(T.dark), tone: T.light, bones: TORSO, lift: 0.006 });
  m.add(K.torus(0.05, 0.013, 20, 7), { tone: T.coal, bones: ['neck', 'chest'] }, [0, 1.43, 0.004], [8, 0, 0]);
  m.add(K.sheet((u, v) => { const x = (u - 0.5) * 0.12 * (1 - v) ; return [x + 0.012 * v, 1.435 - v * 0.105 - Math.abs(x) * 0.1, 0.058 + 0.02 * Math.sin(v * 2.4) - x * x * 4]; }, 6, 6, 0.004), { tone: T.coal, bones: ['chest'] });
  const old = m.parts.length; sleeves(m, fur, [0.042, 0.032, 0.03], { fold: 0.0014 });
  for (const [S, s] of SIDES) for (const t of [0.12, 0.86]) { const x = 0.145 + t * 0.38, y = 1.375 - t * 0.38; m.at([x * s, y, 0], [0, 0, 45 * s], () => { m.add(K.torus(t < 0.5 ? 0.0425 : 0.0315, 0.0035, 18, 5), { tone: T.ink, bones: [(t < 0.5 ? 'arm' : 'fore') + S], line: 0 }); }); }
  hands(m, 'kralle');
  legs(m, fur, [0.056, 0.04, 0.036], { fold: 0.0012, end: 0.07 });
  for (const [S, s] of SIDES) { m.add(K.torus(0.053, 0.0035, 20, 5), { tone: T.ink, bones: 'leg' + S, line: 0 }, [0.075 * s, 0.83, 0.004]); const q = new Form(0.02).ball([0.088 * s, 0.05, 0.02], [0.044, 0.05, 0.062]).ball([0.096 * s, 0.035, 0.085], [0.04, 0.034, 0.05]).box([0.09 * s, -0.05, 0.05], [0.2, 0.054, 0.3], 0.001, { cut: true, k: 0.004 }).rough(0.0022, 40); m.add(q, { tone: fur, bones: 'foot' + S, h: 0.005, tris: 380 }); for (let i = -1; i <= 1; i++) m.add(K.tube([[(0.098 + i * 0.021) * s, 0.036, 0.122, 0.0075], [(0.1 + i * 0.024) * s, 0.032, 0.142, 0.005], [(0.101 + i * 0.026) * s, 0.012, 0.158, 0.0006]], 6), { tone: T.paper, gloss: 0.4, bones: 'foot' + S }); }
  // Unter dem Fell steckt jemand: Rippen im Bauch, Gedärm in der Naht, menschliches Auge, Maul voll Blut
  wunde(m, b, [-0.045, 1.09, 0.085], 0.028, 0.044, TORSO, { rippen: 3, rand: fur }); wunde(m, b, [0.05, 1.28, 0.08], 0.022, 0.03, TORSO, { rippen: 2, rand: fur }); darm(m, [[0.018, 1.145, 0.082], [0.034, 1.11, 0.1], [0.012, 1.085, 0.108], [0.036, 1.055, 0.106], [0.016, 1.02, 0.108], [0.03, 0.985, 0.104], [0.022, 0.95, 0.1]], 0.0115, ['spine', 'hips']); klecks(m, b, [[[0.02, 1.2, 0.12], 0.024], [[-0.02, 1.02, 0.12], 0.028], [[0.07, 1.12, 0.07], 0.018]], TORSO);
  klecks(m, f, [[[0.028, 1.6, 0.12], 0.014], [[-0.03, 1.59, 0.1], 0.016], [[-0.04, 1.615, 0.1], 0.012], [[0.03, 1.7, 0.07], 0.013]], [H]); klecks(m, jaw, [[[0, 1.555, 0.13], 0.017], [[0.026, 1.565, 0.09], 0.012]], [J]); faeden(m, [[0.012, 1.548, 0.112, 0.05], [-0.014, 1.55, 0.108, 0.034], [0.024, 1.555, 0.095, 0.02]], J); kratzer(m, f, [0.012, 1.71, 0.08], [0.066, 1.66, 0.05], 0.0036, [0.004, 0.01, 0], [H]);
  m.at([-0.062, 1.735, 0.0], [0, 0, 24], () => { m.add(K.tube([[0, -0.02, 0, 0.0012], [0, 0.05, 0, 0.0014]], 5), { tone: T.white, gloss: 1, bones: H, line: 0.6 }); m.add(K.tube([[0, 0.046, 0, 0.0012], [0.02, 0.02, 0.012, 0.0012], [0.012, -0.03, 0.03, 0.0012]], 4), { tone: T.ink, bones: H, line: 0 }); }); nagel(m, [0.03, 1.72, 0.03], [0.3, 1, 0.2], 0.024);
  return m;
}

function clown() {
  const m = model({ eyes: [[0.032, 1.642, 0.07], [-0.032, 1.642, 0.07]] });
  const f = new Form(0.03);
  f.ball([0, 1.66, 0.0], [0.068, 0.08, 0.08]).ball([0, 1.6, 0.03], [0.054, 0.06, 0.055]).tube([[0, 1.56, 0.052, 0.024], [0, 1.53, 0.07, 0.016], [0, 1.517, 0.088, 0.009]], { k: 0.03 }).tube([[0, 1.42, 0, 0.033], [0, 1.5, 0, 0.031], [0, 1.58, 0, 0.042]], { k: 0.03 });
  f.mirror(q => q.ball([0.046, 1.614, 0.048], [0.02, 0.015, 0.019], { k: 0.016 }).ball([0.05, 1.583, 0.045], [0.018, 0.024, 0.02], { cut: true, k: 0.02 }).cone([0.012, 1.667, 0.077], [0.05, 1.68, 0.056], 0.0095, 0.007, { k: 0.012 }).ball([0.032, 1.642, 0.083], [0.0185, 0.017, 0.018], { cut: true, k: 0.007 }));
  f.ball([0, 1.573, 0.088], [0.044, 0.014, 0.03], { cut: true, k: 0.004 });
  m.add(f, { tone: T.white, bones: [H, 'neck', 'chest'], h: 0.004, tris: 1700 });
  m.add(new Form(0).ball([0, 1.574, 0.062], [0.045, 0.017, 0.018]), { tone: T.ink, bones: H, h: 0.004, tris: 90, line: 0 });
  teeth(m, [[0.037, 1.588, 0.062], [0.02, 1.583, 0.079], [0, 1.581, 0.083], [-0.02, 1.583, 0.079], [-0.037, 1.588, 0.062]], 12, 0.0135, 0.0032, { vary: 0.5 });
  teeth(m, [[0.036, 1.571, 0.06], [0.018, 1.561, 0.077], [0, 1.559, 0.081], [-0.018, 1.561, 0.077], [-0.036, 1.571, 0.06]], 11, 0.011, 0.003, { dir: [0, 1, 0], vary: 0.5, bones: J });
  // Aufgemaltes Grinsen und Rauten über den Augen
  for (const [a, w] of [[[[0.066, 1.612, 0.04], [0.042, 1.594, 0.068], [0, 1.588, 0.09], [-0.042, 1.594, 0.068], [-0.066, 1.612, 0.04]], 0.007], [[[0.066, 1.612, 0.04], [0.044, 1.565, 0.064], [0, 1.546, 0.085], [-0.044, 1.565, 0.064], [-0.066, 1.612, 0.04]], 0.008]]) m.stroke(f, a, w, st(T.white));
  for (const s of [1, -1]) {
    m.stroke(f, [[0.033 * s, 1.708, 0.07], [0.034 * s, 1.68, 0.075], [0.0345 * s, 1.662, 0.08]], 0.017, st(T.white)); m.stroke(f, [[0.034 * s, 1.626, 0.08], [0.036 * s, 1.61, 0.075], [0.037 * s, 1.585, 0.07]], 0.0085, st(T.white));
    eye(m, s > 0 ? 'eyeL' : 'eyeR', [0.032 * s, 1.642, 0.07], s > 0 ? 0.0155 : 0.012, { pupil: s > 0 ? 0.24 : 0.36, veins: 6, lid: T.light, open: s > 0 ? 0.55 : 0.05, low: 0.6, tilt: -12 });
    for (let i = 0; i < 9; i++) { const a = i / 9 * 3 - 1.2; tuft(m, [0.062 * s, 1.655 + Math.sin(a) * 0.03, -0.012 + Math.cos(a) * 0.026], [(0.05 + 0.02 * noise(i, s, 1)) * s, Math.sin(a) * 0.05 + 0.006, Math.cos(a) * 0.035 - 0.012], 0.0125, { tone: i % 3 ? T.coal : T.dark, bones: H, line: 0.9 }); }
  }
  m.add(K.ball(0.0165, 14), { tone: T.ink, gloss: 1, bones: H }, [0, 1.618, 0.1]);
  // Spitzhut
  m.at([0.012, 1.735, -0.008], [-10, 0, -13], () => { m.add(K.lathe([[0.05, -0.004], [0.052, 0.0], [0.047, 0.01], [0.027, 0.09], [0.004, 0.178], [0, 0.18]], 20), { tone: T.white, bones: H }); for (let i = 0; i < 3; i++) m.add(K.lathe([[0.0425 - i * 0.0125, 0.029 + i * 0.045], [0.0385 - i * 0.0125, 0.043 + i * 0.045], [0.037 - i * 0.0125, 0.043 + i * 0.045]], 20), { tone: T.ink, bones: H, line: 0 }); for (const [y, r] of [[0.185, 0.014], [0.095, 0.0115], [0.045, 0.013]]) m.add(new Form(0).ball([0, y, y > 0.15 ? 0 : 0.044 - y * 0.2], r).rough(0.003, 160), { tone: T.coal, bones: H, h: 0.0035, tris: 110 }); m.add(K.torus(0.051, 0.0042, 24, 6), { tone: T.coal, bones: H }); });
  // Halskrause: zwei Lagen Plissee
  for (const [y, r, w] of [[1.435, 0.135, 0.013], [1.418, 0.158, 0.015]]) m.add(K.sheet((u, v) => { const a = u * 6.2832, q = 0.042 + v * (r - 0.042); return [Math.sin(a) * q, y - v * 0.018 + w * v * Math.sin(u * 6.2832 * 17), Math.cos(a) * q * 0.92 + 0.004]; }, 102, 3, 0.003), { tone: T.white, bones: ['neck', 'chest'], line: 0.7 });
  // Zweifarbiger, schmaler Anzug mit Bommeln
  const half = (s, t) => { const b = torso([[0.97, 0.09, 0.07], [1.07, 0.082, 0.067], [1.2, 0.095, 0.074], [1.34, 0.102, 0.07], [1.39, 0.09, 0.058]], { shoulder: [0.116, 1.376, 0.043], fold: 0.003 }); b.box([-0.25 * s, 1.2, 0], [0.25, 0.4, 0.3], 0.0005, { cut: true, k: 0.0005 }); m.add(b, { tone: t, bones: TORSO, h: 0.006, tris: 460 }); return b; };
  const bl = half(1, T.white), br = half(-1, T.coal);
  for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) { const y = 1.28 - i * 0.095, x = 0.032 + k * 0.036; m.stroke(bl, [[x, y + 0.026, 0.12], [x, y, 0.12], [x, y - 0.026, 0.12]], 0.018, st(T.white, { bones: TORSO })); m.stroke(br, [[-x, y - 0.02, 0.12], [-x, y - 0.046, 0.12], [-x, y - 0.072, 0.12]], 0.018, { ...st(T.coal), tone: T.paper, bones: TORSO }); }
  for (let i = 0; i < 4; i++) m.add(new Form(0).ball([0, 1.33 - i * 0.082, 0.077 - (i === 2 ? 0.004 : 0)], 0.0155).rough(0.0035, 150), { tone: i % 2 ? T.paper : T.grey, bones: TORSO, h: 0.0036, tris: 130 });
  skirt(m, 4, 356, [[1.0, 0.087, 0.068], [0.965, 0.112, 0.09], [0.925, 0.132, 0.11]], { tone: T.light, bones: ['hips', 'legL', 'legR'] }, { nu: 40, nv: 3, waves: 12, fold: 0.09, lines: 0 });
  sleeves(m, T.coal, [0.04, 0.032, 0.03]);
  for (const [S, s] of SIDES) m.at([0.5 * s, 1.02, 0], [0, 0, 45 * s], () => m.add(K.sheet((u, v) => { const a = u * 6.2832, q = 0.027 + v * 0.034; return [Math.sin(a) * q, 0.012 - v * 0.012 + 0.006 * v * Math.sin(a * 11), Math.cos(a) * q]; }, 44, 2, 0.0025), { tone: T.white, bones: 'fore' + S, line: 0.7 }));
  hands(m, 'handschuh');
  legs(m, T.white, [0.055, 0.04, 0.032], { tones: [T.coal, T.white], end: 0.12 });
  for (const [S, s] of SIDES) m.add(K.sheet((u, v) => { const a = u * 6.2832, q = 0.033 + v * 0.028; return [0.085 * s + Math.sin(a) * q, 0.14 - v * 0.012 + 0.005 * v * Math.sin(a * 10), -0.008 + Math.cos(a) * q]; }, 40, 2, 0.0025), { tone: T.white, bones: 'shin' + S, line: 0.7 });
  shoes(m, T.coal, 'spitz', { long: 0.19, tip: 0.02, curl: true, gloss: 0.9, laces: false });
  // Das Grinsen ist aufgeschnitten und zugeklammert, blutige Tränen, Nägel als Haarschmuck, Messer im Bauch
  for (const s of [1, -1]) { seam(m, f, [[0.042 * s, 1.594, 0.068], [0.058 * s, 1.606, 0.05], [0.064 * s, 1.626, 0.03], [0.066 * s, 1.645, 0.012]], 6, 0.0052, rot({ len: 0.0085 })); m.stroke(f, [[0.03 * s, 1.626, 0.08], [0.031 * s, 1.6, 0.075], [0.03 * s, 1.55, 0.07]], 0.0062, rot()); m.stroke(f, [[0.04 * s, 1.627, 0.08], [0.0425 * s, 1.61, 0.075], [0.0415 * s, 1.588, 0.07]], 0.0044, rot()); nagel(m, [0.03 * s, 1.725, 0.045], [0.5 * s, 1, 0.45], 0.026); nagel(m, [0.012 * s, 1.722, 0.062], [0.2 * s, 0.8, 0.8], 0.02); }
  klecks(m, f, [[[0.008, 1.55, 0.1], 0.015], [[-0.03, 1.57, 0.08], 0.012], [[0.02, 1.7, 0.08], 0.011]], [H]); faeden(m, [[0.012, 1.545, 0.08, 0.042], [-0.02, 1.553, 0.072, 0.028]], J); klecks(m, bl, [[[0.05, 1.33, 0.1], 0.026], [[0.075, 1.16, 0.09], 0.03], [[0.03, 1.05, 0.1], 0.024], [[0.09, 1.24, 0.05], 0.014]], TORSO); klecks(m, br, [[[-0.05, 1.3, 0.1], 0.02], [[-0.07, 1.1, 0.09], 0.022]], TORSO);
  wunde(m, bl, [0.055, 1.1, 0.075], 0.017, 0.012, TORSO, { fetzen: 0 }); m.at([0.058, 1.102, 0.072], [96, 14, 0], () => { m.add(K.prism([[-0.0085, -0.02], [0.0085, -0.02], [0.0085, 0.034], [-0.0085, 0.034]], 0.003, 0.001), { tone: T.white, gloss: 1, bones: ['spine', 'hips'] }); m.add(K.box(0.03, 0.006, 0.011, 0.002), { tone: T.mid, gloss: 0.7, bones: ['spine', 'hips'] }, [0, 0.036, 0]); m.add(K.tube([[0, 0.038, 0, 0.0085], [0, 0.066, 0, 0.0075], [0, 0.092, 0, 0.0092]], 8), { tone: T.ink, bones: ['spine', 'hips'] }); });
  return m;
}

function graf() {
  const m = model({ lean: 0.02, eyes: [[0.031, 1.652, 0.094], [-0.031, 1.652, 0.094]] }), fur = T.dark;
  const f = new Form(0.03);
  f.ball([0, 1.655, 0.02], [0.068, 0.07, 0.082]).tube([[0, 1.622, 0.08, 0.043], [0, 1.612, 0.14, 0.031], [0, 1.602, 0.198, 0.0225]], { k: 0.03 }).tube([[0, 1.42, 0.01, 0.046], [0, 1.52, 0.012, 0.045], [0, 1.6, 0.02, 0.052]], { k: 0.03 });
  f.mirror(q => q.cone([0.011, 1.674, 0.108], [0.054, 1.69, 0.078], 0.012, 0.0085, { k: 0.012 }).ball([0.032, 1.652, 0.108], [0.02, 0.016, 0.02], { cut: true, k: 0.007 }).ball([0.046, 1.622, 0.07], [0.024, 0.024, 0.034], { k: 0.018 }).cone([0.0135, 1.634, 0.12], [0.009, 1.62, 0.185], 0.012, 0.009, { k: 0.01 })).rough(0.0022, 45);
  m.add(f, { tone: fur, bones: [H, 'neck', 'chest'], h: 0.0043, tris: 1500 });
  const jaw = new Form(0.02).tube([[0.034, 1.583, 0.05, 0.018], [0.021, 1.572, 0.12, 0.014], [0, 1.57, 0.172, 0.0125], [-0.021, 1.572, 0.12, 0.014], [-0.034, 1.583, 0.05, 0.018]]).ball([0, 1.575, 0.09], [0.025, 0.014, 0.06]);
  m.add(jaw, { tone: fur, bones: J, h: 0.0043, tris: 300 });
  m.add(new Form(0).ball([0, 1.587, 0.11], [0.024, 0.006, 0.062]), { tone: T.ink, bones: J, h: 0.004, tris: 60, line: 0 });
  m.add(new Form(0.01).tube([[0.0, 1.588, 0.09, 0.011], [0.004, 1.589, 0.16, 0.01], [0.012, 1.58, 0.196, 0.0095], [0.014, 1.555, 0.204, 0.007]]), { tone: T.light, gloss: 0.4, bones: J, h: 0.004, tris: 130 });
  m.add(new Form(0.004).ball([0, 1.616, 0.22], [0.0175, 0.0125, 0.0125]).ball([0.009, 1.614, 0.232], 0.004, { cut: true }).ball([-0.009, 1.614, 0.232], 0.004, { cut: true }), { tone: T.ink, gloss: 0.9, bones: H, h: 0.003, tris: 150 });
  for (const s of [1, -1]) {
    teeth(m, [[0.013 * s, 1.586, 0.203], [0.024 * s, 1.589, 0.16], [0.033 * s, 1.594, 0.1]], 8, 0.014, 0.0035, { fang: 1, vary: 0.4, dir: [0, -1, 0] }); teeth(m, [[0.01 * s, 1.58, 0.172], [0.02 * s, 1.582, 0.13], [0.027 * s, 1.587, 0.09]], 7, 0.012, 0.0032, { fang: 1, dir: [0, 1, 0], bones: J });
    eye(m, s > 0 ? 'eyeL' : 'eyeR', [0.031 * s, 1.652, 0.094], 0.0142, { dir: [0.2 * s, 0, 1], pupil: 0.27, lid: T.coal, open: 0.12, low: 0.35, tilt: 24 });
    const ear = [[-0.026, 0], [-0.03, 0.03], [-0.018, 0.075], [0.002, 0.118], [0.01, 0.09], ...(s > 0 ? [[0.024, 0.074], [0.013, 0.064]] : []), [0.027, 0.045], [0.028, 0]];
    m.at([0.043 * s, 1.698, 0.018], [-6, 14 * s, -17 * s], () => { m.add(K.prism(ear, 0.013, 0.005), { tone: fur, bones: H }); m.add(K.prism(ear.map(p => [p[0] * 0.6, p[1] * 0.72 + 0.008]), 0.003, 0.001), { tone: T.grey, bones: H, line: 0 }, [0, 0, 0.006]); });
    for (let i = 0; i < 7; i++) tuft(m, [(0.05 + i * 0.002) * s, 1.655 - i * 0.022, 0.05 - i * 0.009], [(0.044 - i * 0.002) * s, -0.036, -0.022], 0.0125, { tone: i % 2 ? fur : T.mid, bones: i > 4 ? 'neck' : H, line: 0.85 });
    for (let i = 0; i < 3; i++) m.stroke(f, [[0.012 * s, 1.64 - i * 0.004, 0.13 + i * 0.016], [0.022 * s, 1.63 - i * 0.004, 0.135 + i * 0.016]], 0.0022, { ...st(fur), tone: T.ink });
  }
  for (let i = 0; i < 11; i++) { const y = 1.72 - i * 0.028; tuft(m, [0.016 * Math.sin(i * 2.4), y, i < 3 ? 0.0 - i * 0.02 : -0.05 - Math.min(i, 5) * 0.001], [0.02 * Math.sin(i * 1.7), i < 3 ? 0.035 : -0.028, -0.055], 0.017, { tone: i % 2 ? fur : T.coal, bones: i > 6 ? 'neck' : H }); }
  // Weste, Jabot, hoher Kragen, Umhang
  const v = torso([[0.98, 0.09, 0.07], [1.08, 0.084, 0.068], [1.2, 0.099, 0.078, 0.006], [1.34, 0.112, 0.078, 0.012], [1.39, 0.095, 0.06, 0.014]], { shoulder: [0.118, 1.376, 0.044], lean: 0.014, fold: 0.002 });
  m.add(v, { tone: T.grey, bones: TORSO, h: 0.006, tris: 750 });
  for (let i = 0; i < 5; i++) for (let k = -2; k <= 2; k++) if (k) m.stroke(v, [[k * 0.024, 1.3 - i * 0.058, 0.13], [k * 0.024 + 0.008, 1.285 - i * 0.058, 0.13], [k * 0.024, 1.27 - i * 0.058, 0.13], [k * 0.024 - 0.008, 1.285 - i * 0.058, 0.13], [k * 0.024, 1.3 - i * 0.058, 0.13]], 0.002, st(T.grey, { bones: TORSO, even: true, seg: 1 }));
  buttons(m, v, [1.25, 1.2, 1.15, 1.1, 1.05].map(y => [0, y, 0.13]), 0.0065, { tone: T.paper, gloss: 0.8, bones: TORSO, line: 0.5 });
  m.add(K.tube([[0.004, 1.15, 0.092, 0.0022], [0.034, 1.115, 0.088, 0.0022], [0.066, 1.125, 0.065, 0.0022]], 5), { tone: T.white, gloss: 0.8, bones: TORSO, line: 0.5 });
  for (let i = 0; i < 4; i++) m.add(K.sheet((u, w) => [(u - 0.5) * (0.05 + i * 0.008) * (0.7 + w * 0.5), 1.425 - i * 0.03 - w * 0.045, 0.084 + i * 0.0085 + 0.012 * w + 0.007 * Math.sin(u * 15 + i) * w], 10, 3, 0.003), { tone: T.white, bones: ['chest', 'neck'] });
  m.add(K.ball(0.0085, 10), { tone: T.ink, gloss: 1, bones: 'chest' }, [0, 1.425, 0.072]);
  m.add(K.sheet((u, w) => { const a = (48 + 264 * u) * Math.PI / 180, r = 0.068 + w * 0.052 + 0.012 * Math.cos(a) * w, up = 0.13 + 0.035 * Math.cos((u - 0.5) * 6.28 * 1.0) - (Math.abs(u - 0.5) > 0.42 ? 0.0 : 0.02); return [Math.sin(a) * r * 1.12, 1.4 + w * up, Math.cos(a) * r + 0.004]; }, 26, 5, 0.006), { tone: T.coal, bones: ['chest', 'neck'], sharp: 3 });
  const cape = [[1.405, 0.095, 0.07, 0.004], [1.33, 0.178, 0.092, -0.01], [1.05, 0.205, 0.13, -0.03], [0.65, 0.24, 0.17, -0.045], [0.24, 0.285, 0.21, -0.055]];
  skirt(m, 72, 288, cape, { tone: T.coal, bones: ['chest', 'spine', 'hips', 'legL', 'legR'], sharp: 2 }, { nu: 44, nv: 12, waves: 7, fold: 0.05, lines: 9, rag: 0.03 });
  skirt(m, 74, 286, cape.map(([y, a, b, z]) => [y - 0.004, a - 0.007, b - 0.007, z]), { tone: T.light, bones: ['chest', 'spine', 'hips', 'legL', 'legR'], sharp: 2, line: 0 }, { nu: 40, nv: 9, waves: 7, fold: 0.05, lines: 0, rag: 0.01 });
  m.add(K.tube([[0.07, 1.392, 0.052, 0.004], [0, 1.366, 0.1, 0.004], [-0.07, 1.392, 0.052, 0.004]], 6), { tone: T.paper, gloss: 0.8, bones: 'chest' });
  sleeves(m, T.coal, [0.043, 0.032, 0.031], { lean: 0.02, cuff: { tone: T.grey, button: T.white, shirt: T.white } });
  hands(m, 'kralle', 0.02);
  legs(m, T.coal, [0.055, 0.037, 0.034], { end: 0.13, tris: 480 });
  shoes(m, T.ink, 'spitz', { long: 0.17, tip: 0.017, gloss: 0.9 });
  // Frisch gespeist: Lefzen, Jabot und Weste voll, am Kiefer fehlt das Fell, Kette aus Fingern
  klecks(m, f, [[[0.022, 1.6, 0.19], 0.015], [[-0.024, 1.605, 0.17], 0.017], [[0.03, 1.61, 0.13], 0.014], [[0.0, 1.63, 0.2], 0.009]], [H]); klecks(m, jaw, [[[0.01, 1.565, 0.19], 0.014], [[-0.02, 1.57, 0.14], 0.016], [[0.02, 1.57, 0.12], 0.013]], [J]); faeden(m, [[0.012, 1.562, 0.178, 0.055], [-0.012, 1.562, 0.165, 0.036], [0.02, 1.566, 0.14, 0.024], [-0.018, 1.57, 0.2, 0.03]], J);
  wunde(m, f, [-0.058, 1.612, 0.062], 0.016, 0.02, [H], { rand: fur }); for (let i = 0; i < 5; i++) m.add(K.tube([[-0.0665 - 0.001 * i, 1.614, 0.05 + i * 0.0062, 0.0026], [-0.0665 - 0.001 * i, 1.604, 0.05 + i * 0.0062, 0.0022]], 5), { tone: T.white, bones: H, line: 0.5 }); kratzer(m, f, [0.014, 1.7, 0.07], [0.056, 1.66, 0.085], 0.0034, [0.002, 0.009, 0], [H]);
  for (const [x, y, z, r] of [[0.004, 1.4, 0.1, 0.017], [-0.016, 1.365, 0.114, 0.02], [0.018, 1.345, 0.12, 0.015], [0, 1.315, 0.127, 0.017]]) m.add(new Form(0.002).ball([x, y, z], [r, r * 1.15, 0.0045]).tube([[x + r * 0.3, y, z, 0.004], [x + r * 0.3, y - r * 2, z + 0.004, 0.0022]]).rough(0.002, 160), { ...blut, bones: ['chest', 'neck'], h: 0.0032, tris: 130, line: 0 }); klecks(m, v, [[[0.03, 1.23, 0.13], 0.024], [[-0.03, 1.16, 0.13], 0.028], [[0.05, 1.08, 0.12], 0.018]], TORSO);
  for (let i = 0; i < 5; i++) { const a = (i / 4 - 0.5) * 1.5, x = Math.sin(a) * 0.105, y = 1.3 - 0.05 * Math.cos(a), z = 0.05 + 0.07 * Math.cos(a); m.add(K.tube([[x, y + 0.004, z, 0.0056], [x * 1.02, y - 0.018, z + 0.004, 0.0058], [x * 1.03, y - 0.036, z + 0.001, 0.0044]], 7), { tone: T.white, bones: ['chest', 'spine'], line: 0.7 }); m.add(K.ball(0.0058, 7), { ...blut, bones: ['chest', 'spine'], line: 0 }, [x, y + 0.005, z]); }
  return m;
}

function glubsch() {
  const m = model({ lean: 0.02, eyes: [[0.036, 1.636, 0.082], [-0.034, 1.632, 0.074]] }), skin = T.paper;
  const f = new Form(0.03);
  f.ball([0, 1.638, 0.01], [0.07, 0.066, 0.08]).ball([0, 1.583, 0.032], [0.049, 0.055, 0.052]).tube([[0, 1.42, 0.012, 0.03], [0, 1.5, 0.014, 0.027], [0, 1.57, 0.006, 0.037]], { k: 0.03 }).cone([0, 1.63, 0.082], [0, 1.6, 0.098], 0.007, 0.0095, { k: 0.012 });
  f.mirror(q => q.ball([0.046, 1.598, 0.052], [0.016, 0.012, 0.016], { k: 0.014 }).ball([0.046, 1.573, 0.045], [0.018, 0.022, 0.02], { cut: true, k: 0.02 }).ball([0.07, 1.622, -0.004], [0.009, 0.024, 0.017], { k: 0.006 }).tube([[0.011, 1.41, 0.03, 0.006], [0.019, 1.48, 0.032, 0.005], [0.03, 1.55, 0.025, 0.004]], { k: 0.01 }));
  f.box([0, 1.8, 0], [0.2, 0.121, 0.2], 0.001, { cut: true, k: 0.002 }).ball([0, 1.552, 0.082], [0.026, 0.012, 0.03], { cut: true, k: 0.005 });
  m.add(f, { tone: skin, bones: [H, 'neck', 'chest'], h: 0.0043, tris: 1500 });
  m.add(new Form(0).ball([0, 1.553, 0.064], [0.027, 0.014, 0.014]), { tone: T.ink, bones: H, h: 0.004, tris: 70, line: 0 });
  for (const [x, l, b] of [[0.014, 0.012, 0], [-0.004, 0.008, 0], [-0.016, 0.013, 0], [0.004, 0.011, 1], [-0.012, 0.008, 1]]) m.add(K.tube([[x, b ? 1.542 : 1.564, 0.077 - Math.abs(x) * 0.3, 0.0042], [x * 1.05, b ? 1.542 + l : 1.564 - l, 0.079 - Math.abs(x) * 0.3, 0.003]], 6, { flat: [1, 0.6] }), { tone: T.light, bones: b ? J : H, line: 0.6 });
  // Freiliegendes Hirn im aufgesägten Schädel
  const br = new Form(0.012).mirror(q => q.ball([0.027, 1.692, 0.004], [0.037, 0.04, 0.066], { k: 0.004 }));
  br.warp((x, y, z, d) => { const u = Math.abs(x) * 70 + 2.6 * noise(x * 38 + 5, y * 38, z * 38), v = z * 62 + 2.6 * noise(x * 38, y * 38 + 9, z * 38); return d + 0.0045 * (1 - Math.min(1, Math.abs(Math.sin(u + 1.4 * Math.sin(v))) * 1.7)); });
  m.add(br, { tone: T.light, gloss: 0.5, bones: H, h: 0.003, tris: 1900 });
  m.add(K.tube(Array.from({ length: 17 }, (_, i) => { const a = i / 16 * 6.283; return [Math.sin(a) * 0.0685, 1.68 + 0.002 * Math.sin(a * 5), Math.cos(a) * 0.078 + 0.01, 0.0042 + 0.001 * Math.sin(a * 7)]; }), 6, { n: 1 }), { tone: T.white, bones: H });
  for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.3; m.stroke(f, [[Math.sin(a) * 0.07, 1.672, Math.cos(a) * 0.08 + 0.01], [Math.sin(a) * 0.075, 1.662, Math.cos(a) * 0.085 + 0.01]], 0.0022, st(skin)); }
  for (const [x, l] of [[0.03, 0.05], [-0.045, 0.075], [0.052, 0.03]]) m.stroke(f, [[x, 1.676, 0.08], [x * 1.06, 1.676 - l * 0.5, 0.09], [x * 1.04, 1.676 - l, 0.09]], 0.0055, { tone: T.ink, under: T.ink, kindBlood: 1, bones: H });
  eye(m, 'eyeL', [0.036, 1.636, 0.082], 0.0265, { dir: [0.12, 0.04, 1], pupil: 0.21, veins: 9, lid: T.light, open: 0.62, low: 0.68, tilt: -8 }); eye(m, 'eyeR', [-0.034, 1.632, 0.074], 0.0165, { dir: [-0.15, -0.08, 1], pupil: 0.33, veins: 6, lid: T.light, open: 0.2, tilt: -14 });
  for (const s of [1, -1]) for (let i = 0; i < 3; i++) m.stroke(f, [[0.018 * s, 1.604 - i * 0.005, 0.09], [0.036 * s, 1.601 - i * 0.007, 0.08], [0.054 * s, 1.609 - i * 0.007, 0.06]], 0.002, st(skin));
  m.stroke(f, [[0.026, 1.575, 0.08], [0.033, 1.555, 0.07], [0.028, 1.535, 0.065]], 0.002, st(skin)); m.stroke(f, [[-0.026, 1.575, 0.08], [-0.033, 1.555, 0.07], [-0.028, 1.535, 0.065]], 0.002, st(skin));
  // Zwangsjacke mit Riemen
  const b = torso([[0.97, 0.096, 0.076], [1.07, 0.094, 0.074, 0.004], [1.2, 0.102, 0.08, 0.008], [1.33, 0.108, 0.075, 0.012], [1.395, 0.08, 0.056, 0.014]], { shoulder: [0.112, 1.374, 0.043], lean: 0.014, fold: 0.0035 });
  m.add(b, { tone: T.white, bones: TORSO, h: 0.006, tris: 900 });
  m.stroke(b, [[0, 1.4, 0.12], [0.002, 1.2, 0.13], [0, 0.98, 0.12]], 0.0028, st(T.white, { bones: TORSO }));
  for (const y of [1.31, 1.2, 1.09, 0.995]) { const q = Array.from({ length: 13 }, (_, i) => { const a = i / 12 * 6.283, p = b.snap([Math.sin(a) * 0.13, y, Math.cos(a) * 0.12])[0]; return [p[0] * 1.02, y + 0.003 * Math.sin(a * 2 + y * 9), p[2] * 1.02, 0.0085]; }); m.add(K.tube(q, 6, { flat: [0.3, 1.2], up: [0, 1, 0], n: 1 }), { tone: T.mid, bones: TORSO }); m.at([0.022, y, b.snap([0.022, y, 0.12])[0][2] + 0.004], () => { m.add(K.prism([[-0.012, -0.013], [0.012, -0.013], [0.012, 0.013], [-0.012, 0.013]], 0.004, 0.001, [[[-0.007, -0.008], [0.007, -0.008], [0.007, 0.008], [-0.007, 0.008]]]), { tone: T.ink, gloss: 0.8, bones: TORSO }); }); }
  m.add(K.lathe([[0.041, -0.02], [0.044, 0.016], [0.04, 0.018], [0.035, -0.018]], 18), { tone: T.white, bones: ['neck', 'chest'] }, [0, 1.418, 0.012]);
  skirt(m, 6, 354, [[1.0, 0.093, 0.075], [0.92, 0.106, 0.088], [0.8, 0.12, 0.1]], { tone: T.white, bones: ['hips', 'legL', 'legR'] }, { nu: 34, nv: 5, waves: 7, lines: 9, rag: 0.02 });
  sleeves(m, T.white, [0.044, 0.036, 0.036], { lean: 0.02, fold: 0.0045 });
  for (const [S, s] of SIDES) { m.at([0.5 * s, 1.02, 0.014], [0, 0, 45 * s], () => { m.add(K.torus(0.0365, 0.0055, 18, 6), { tone: T.mid, bones: 'fore' + S }); m.add(K.tube([[0.0, 0, 0.038, 0.0065], [0.012, -0.06, 0.05, 0.0065], [-0.004, -0.13, 0.042, 0.006]], 5, { flat: [1.2, 0.3], up: [0, 0, 1] }), { tone: T.mid, bones: 'fore' + S }); m.add(K.torus(0.011, 0.0026, 12, 5), { tone: T.ink, gloss: 0.8, bones: 'fore' + S }, [-0.004, -0.14, 0.042], [90, 0, 0]); }); }
  hands(m, 'binde', 0.02);
  legs(m, skin, [0.044, 0.031, 0.024], { fold: 0, end: 0.05, flare: 1, tris: 460, shape: (q, s) => q.ball([0.08 * s, 0.5, 0.022], [0.032, 0.036, 0.034], { k: 0.02 }) });
  for (const [S, s] of SIDES) { const q = new Form(0.02).cone([0.085 * s, 0.05, -0.025], [0.09 * s, 0.045, 0.05], 0.03, 0.03).cone([0.09 * s, 0.04, 0.05], [0.1 * s, 0.028, 0.135], 0.031, 0.022).box([0.09 * s, -0.05, 0.05], [0.2, 0.051, 0.3], 0.001, { cut: true, k: 0.003 }); m.add(q, { tone: T.light, bones: 'foot' + S, h: 0.005, tris: 300 }); for (let i = 0; i < 8; i++) m.stroke(q, [[0.05 * s, 0.03, -0.03 + i * 0.022], [0.092 * s, 0.11, -0.02 + i * 0.022 + (i % 2 ? 0.01 : -0.006)], [0.135 * s, 0.03, -0.03 + i * 0.022]], 0.0018, st(T.light, { bones: 'foot' + S })); for (let i = 0; i < 3; i++) m.stroke(new Form(0).tube([[0.083 * s, 0.32, -0.002, 0.031], [0.085 * s, 0.06, -0.01, 0.026]]), [[0.05 * s, 0.1 + i * 0.02, 0.04], [0.085 * s, 0.108 + i * 0.022, 0.05], [0.12 * s, 0.1 + i * 0.024, 0.04]], 0.0022, st(skin, { bones: 'shin' + S })); }
  // Elektroden und Blut am Hirn, zugenähter Mundwinkel, Nasenbluten, Bissloch in der Jacke
  for (const [x, z] of [[0.028, 0.035], [-0.03, 0.02], [0.024, -0.02]]) { m.add(K.tube([[x, 1.722, z, 0.0022], [x * 1.25, 1.758, z, 0.0022]], 6), { tone: T.light, gloss: 0.9, bones: H, line: 0.6 }); m.add(K.ball(0.0052, 8), { tone: T.ink, gloss: 0.8, bones: H }, [x * 1.25, 1.76, z]); m.add(K.tube([[x * 1.25, 1.762, z, 0.0016], [x * 2.2, 1.775, z - 0.03, 0.0016], [x * 2.3, 1.7, z - 0.09, 0.0016], [x * 1.2, 1.56, -0.075, 0.0016], [x * 0.8, 1.43, -0.05, 0.0016]], 5, { n: 5 }), { tone: T.ink, bones: [H, 'neck'], line: 0 }); }
  klecks(m, br, [[[0.03, 1.74, 0.03], 0.016], [[-0.03, 1.73, 0.03], 0.018], [[0.01, 1.73, -0.04], 0.018], [[-0.02, 1.7, 0.09], 0.013]], [H]); klecks(m, f, [[[0.045, 1.665, 0.08], 0.014], [[-0.05, 1.655, 0.07], 0.018], [[0.0, 1.535, 0.09], 0.013]], [H]); for (const s of [1, -1]) m.stroke(f, [[0.0055 * s, 1.594, 0.12], [0.007 * s, 1.58, 0.12], [0.009 * s, 1.545, 0.11]], 0.0046, rot()); seam(m, f, [[0.024, 1.553, 0.08], [0.036, 1.558, 0.07], [0.046, 1.572, 0.05]], 5, 0.0032, rot({ len: 0.007 }));
  wunde(m, b, [-0.055, 1.255, 0.08], 0.026, 0.027, TORSO, { rippen: 2, rand: T.white }); wunde(m, b, [0.05, 1.04, 0.075], 0.02, 0.018, TORSO, { rand: T.white }); klecks(m, b, [[[0.0, 1.36, 0.1], 0.03], [[0.03, 1.25, 0.12], 0.02], [[-0.05, 1.15, 0.11], 0.028], [[0.06, 1.15, 0.1], 0.016], [[0, 1.2, -0.12], 0.03]], TORSO);
  return m;
}

export default { ratte, metzger, doktor, karl, baer, clown, graf, glubsch };
