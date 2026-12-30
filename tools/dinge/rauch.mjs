// Rauchzeug für ganz nah vor den Augen, die Erscheinungen im Rausch und die Requisiten des Rauchzwangs.
// Glimmstängel: Mundende im Ursprung, brennt nach -z. Das Papier dazwischen rechnet guertel.js selbst (Brennstoff).
import { Model, Form, K, V, T, KIND, noise, klecks } from '../modell/model.mjs';
import { skull } from './dinge.mjs';
const TAU = Math.PI * 2, cos = Math.cos, sin = Math.sin, M = (size, o = {}) => new Model({ size, ...o });
const steel = { tone: T.light, gloss: 0.8 }, iron = { tone: T.coal, gloss: 0.5 }, wood = { tone: T.mid }, bone = { tone: T.paper, gloss: 0.15 }, brass = { tone: T.grey, gloss: 0.7 }, blut = { tone: T.ink, kind: KIND.blood };
const st = (u, o = {}) => ({ tone: u > 0.4 ? T.ink : T.grey, under: u, ...o });

// --- Glimmstängel
/** Filter der Zigarette, 24 mm: Korkpapier mit Sprenkeln, Naht, am Mundende die Faser mit Teerfleck */
const rz_filter = () => {
  const m = M(0.05, { ao: 0.006 }), r = 0.00392; m.add(K.lathe([[0, 0], [r - 0.0009, 0], [r - 0.0004, 0.0003], [r, 0.0009], [r, 0.0232], [r - 0.0002, 0.0238], [0, 0.0238]], 22), { tone: T.grey, line: 0.35 }, [0, 0, 0], [-90, 0, 0]);
  for (let i = 0; i < 46; i++) { const a = i * 2.39996, z = -0.0016 - (i * 0.618 % 1) * 0.0195, n = [cos(a), sin(a), 0]; m.stroke(null, [[n[0] * r - n[1] * 0.0003, n[1] * r + n[0] * 0.0003, z], [n[0] * r + n[1] * 0.0003, n[1] * r - n[0] * 0.0003, z - 0.0005]], 0.00032 + 0.0002 * (i % 3), { tone: i % 4 ? T.dark : T.light, under: T.grey, n, lift: 0.00006, seg: 1 }); }
  for (const z of [-0.0208, -0.0222]) m.add(K.torus(r, 0.00013, 22, 4), { tone: T.ink, line: 0 }, [0, 0, z], [90, 0, 0]);
  m.add(K.cyl(0.0021, 0.0003, 14, 0.0001), { tone: T.dark, line: 0 }, [0.0002, -0.0002, 0.00005], [90, 0, 0]); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, q = 0.0024 + 0.0007 * (i % 3) / 2; m.stroke(null, [[cos(a) * q, sin(a) * q, 0.0001], [cos(a + 0.2) * (q + 0.0004), sin(a + 0.2) * (q + 0.0004), 0.0001]], 0.0002, { tone: T.mid, under: T.light, n: [0, 0, 1], lift: 0.0002, seg: 1 });
    } return m;
};
/** Mundstück des Joints: eng gerollte Pappe, leicht abgegriffen */
const rz_pappe = () => {
  const m = M(0.05, { ao: 0.006 }); m.add(K.tube([[0, 0, 0, 0.00335], [0.0001, 0, -0.007, 0.0034], [0, 0.0001, -0.014, 0.00348], [0, 0, -0.0202, 0.0036]], 20, { n: 2 }), { tone: T.light, line: 0.35 });
  m.stroke(null, Array.from({ length: 34 }, (_, i) => { const a = i * 0.55, r = 0.0031 - i * 0.00008; return [cos(a) * r, sin(a) * r, 0]; }), 0.00034, { tone: T.ink, under: T.light, n: [0, 0, 1], even: true, lift: 0.0001 });
  m.stroke(null, [[0.0009, 0.0033, -0.0005], [0.0010, 0.0033, -0.0195]], 0.00028, { tone: T.dark, under: T.light, n: [0.25, 0.97, 0], lift: 0.0001 }); for (let i = 0; i < 9; i++) { const a = i * 2.4, z = -0.002 - i * 0.0018;
    m.stroke(null, [[cos(a) * 0.0034, sin(a) * 0.0034, z], [cos(a + 0.5) * 0.0034, sin(a + 0.5) * 0.0034, z - 0.0009]], 0.00022, { tone: T.mid, under: T.light, n: [cos(a + 0.2), sin(a + 0.2), 0], lift: 0.00012, seg: 2 }); } return m;
};
/** Gezwirbelte Spitze des kalten Joints, z = 0 sitzt auf dem Papier (Radius 6,2 mm) */
const rz_zwirbel = () => {
  const m = M(0.02, { ao: 0.006 }), f = (u, v) => { const a = u * TAU + v * 5.5, r = 0.0062 * (1 - v) ** 1.7 + 0.0011 + 0.0011 * v * v, w = 1 + 0.16 * sin(a * 6 - v * 14) * Math.min(1, v * 3) * (1 - v * 0.5); return [cos(a) * r * w + 0.0016 * v * v, sin(a) * r * w + 0.001 * v, -0.0155 * v - 0.0008 * sin(a * 3) * v]; };
  m.add(K.sheet(f, 30, 12, 0.0003), { tone: T.white, line: 0.4 }); for (let i = 0; i < 6; i++) m.stroke(null, Array.from({ length: 6 }, (_, j) => { const p = f(i / 6 + 0.04, 0.12 + j * 0.15); return [p[0] * 1.03, p[1] * 1.03, p[2]]; }), 0.0003, { tone: T.dark, under: T.white, n: V.norm([cos(i / 6 * TAU + 2), sin(i / 6 * TAU + 2), -0.2]), lift: 0.0002 }); return m;
};
/** Ascheflocke, dünn und verbogen, rund 1 groß */
const rz_flocke = () => { const m = M(1.2, { ao: 0.1 }); m.add(K.sheet((u, v) => { const a = u * TAU, r = v * (0.42 + 0.1 * sin(a * 3 + 1) + 0.07 * sin(a * 5)); return [cos(a) * r, 0.16 * sin(a * 2) * v + 0.1 * v * v, sin(a) * r * 0.7]; }, 11, 3, 0.05), { tone: T.light, line: 0.5 }); return m; };
/** Abgefallener Aschekegel, 1 lang (z = 0…-1), Radius 1/3: rissig und krumm */
const rz_asche = () => { const m = M(1.2, { ao: 0.15 }), f = new Form(0.05).tube([[0, 0, 0, 0.3], [0.03, 0.02, -0.4, 0.31], [0.1, 0.02, -0.75, 0.26], [0.17, 0.05, -0.98, 0.14]]).warp((x, y, z, d) => d + 0.028 * Math.max(0, sin(z * 26 + 2 * noise(x * 6, y * 6, z * 5))) + 0.05 * noise(x * 8, y * 8, z * 9)); m.add(f, { tone: T.light, h: 0.055, tris: 520, line: 0.6 }); return m; };
/** Hanfsamen, rund 1 groß, mit Naht */
const rz_samen = () => { const m = M(1, { ao: 0.1 }); m.add(K.ball([0.32, 0.36, 0.45], 10), { tone: T.mid, gloss: 0.4, line: 0.6 }); m.stroke(null, [[0, 0.36, 0.2], [0, 0.38, 0], [0, 0.3, -0.3]], 0.06, { tone: T.ink, under: T.mid, n: [0, 1, 0] }); return m; };
/** Weggeschnipster Rest: gequetschter Filter mit verkohltem Rand */
const rz_stummel = () => {
  const m = M(0.05, { ao: 0.006 }); m.add(K.tube([[0, 0, 0, 0.0038], [0.0001, 0.0002, -0.009, 0.0039], [0.0004, 0.0003, -0.018, 0.0037], [0.0009, 0.0002, -0.024, 0.0038]], 16, { n: 3, flat: [1, 0.86] }), { tone: T.grey, line: 0.5 }); m.add(K.torus(0.0038, 0.0002, 16, 4), { tone: T.ink, line: 0 }, [0.0008, 0.0002, -0.0225], [90, 0, 0]);
  m.add(K.tube([[0.0009, 0.0002, -0.024, 0.0038], [0.0013, 0.0005, -0.0275, 0.0037], [0.0017, 0.0004, -0.0305, 0.0034]], 16, { n: 2 }), { tone: T.white, line: 0.5 }); m.add(new Form(0).cone([0.0016, 0.0005, -0.0295], [0.0024, 0.0011, -0.034], 0.0036, 0.0024).rough(0.0011, 620), { tone: T.ink, h: 0.0008, tris: 160, line: 0.4 });
    m.add(K.ball([0.0021, 0.0021, 0.0012], 10), { tone: T.white, kind: KIND.glow, line: 0 }, [0.0022, 0.0009, -0.0338]); return m;
};
// --- Feuerzeug: Gehäuse und Deckel getrennt, das Scharnier sitzt links oben
const rz_zippo = () => {
  const m = M(0.07, { ao: 0.012 }); m.add(K.box(0.036, 0.04, 0.0135, 0.0028, 2), { ...steel, tone: T.grey }); m.add(K.box(0.0325, 0.0036, 0.0112, 0.001), { ...steel, tone: T.light }, [0, 0.0214, 0]); m.add(K.torus(0.0088, 0.0001, 4, 4), { tone: T.ink, line: 0 }, [0, -0.0199, 0]);
  m.add(K.box(0.0205, 0.0165, 0.0095, 0.0024, 2), steel, [-0.003, 0.0305, 0]); for (const z of [1, -1]) for (let i = 0; i < 8; i++) { const x = -0.0099 + (i % 4) * 0.0044 + (i > 3 ? 0.0002 : 0), y = 0.0344 - (i >> 2) * 0.0068; m.add(K.cyl(0.00125, 0.0004, 10, 0.0001), { tone: T.ink, line: 0 }, [x, y, 0.00475 * z], [90, 0, 0]);
    m.add(K.torus(0.00135, 0.0002, 10, 4), { tone: T.paper, line: 0 }, [x, y, 0.0048 * z], [90, 0, 0]); }
  m.at([0.0108, 0.0375, 0], [90, 0, 0], () => { m.add(K.cyl(0.0052, 0.0058, 22, 0.0006), { tone: T.dark, gloss: 0.5 }); for (let i = 0; i < 22; i++) m.add(K.box(0.0007, 0.006, 0.0008, 0.0001), { tone: i % 2 ? T.ink : T.grey, line: 0 }, [cos(i / 22 * TAU) * 0.0052, 0, sin(i / 22 * TAU) * 0.0052], [0, -i / 22 * 360, 0]); m.add(K.cyl(0.0012, 0.0076, 8, 0.0002), steel); });
  for (const z of [1, -1]) m.add(K.prism([[0.0045, 0.026], [0.0158, 0.026], [0.0128, 0.0392], [0.0088, 0.0392]], 0.0008, 0.0002), { ...steel, tone: T.light }, [0, 0, 0.0039 * z]); m.add(K.cyl(0.0013, 0.006, 8, 0.0004), { tone: T.white }, [-0.003, 0.0395, 0]); for (let i = 0; i < 4; i++) m.add(K.torus(0.0013, 0.0002, 8, 4), { tone: T.dark, line: 0 }, [-0.003, 0.0375 + i * 0.0013, 0]);
  m.at([-0.0185, 0.0212, 0], [90, 0, 0], () => { for (const y of [-0.0045, 0.0045]) m.add(K.cyl(0.0017, 0.0036, 10, 0.0003), steel, [0, y, 0]); });
  // Gravur: Totenkopf über gekreuzten Knochen, Ranken in den Ecken
  m.at([0, 0.0005, 0.0064], () => skull(m, 0.0104, { fine: 18, tris: 520 })); for (const s of [1, -1]) { m.add(K.tube([[-0.0138, -0.0125 * s - 0.0025, 0.0066, 0.0011], [0, -0.0008 * s - 0.0025, 0.0068, 0.0009], [0.0138, 0.0105 * s - 0.0045, 0.0066, 0.0011]], 7), { tone: T.paper, line: 0.35 });
    for (const x of [1, -1]) for (const y of [1, -1]) m.add(K.ball(0.0014, 7), { tone: T.paper, line: 0.35 }, [x * 0.0142, (x * s > 0 ? 0.0105 : -0.0125) * s * s - 0.0035 + (x * s > 0 ? 1 : -1) * 0.0004 + y * 0.0009, 0.0067]); }
  for (const x of [1, -1]) for (const y of [1, -1]) m.stroke(null, [[x * 0.0085, y * 0.0168, 0.00675], [x * 0.0128, y * 0.0178, 0.00675], [x * 0.0156, y * 0.0155, 0.00675], [x * 0.0146, y * 0.0125, 0.00675], [x * 0.0128, y * 0.014, 0.00675]], 0.0005, st(T.grey, { n: [0, 0, 1], lift: 0.0001 }));
    for (let i = 0; i < 5; i++) m.stroke(null, [[-0.012 + i * 0.006, 0.012 - i * 0.004, -0.00675], [-0.009 + i * 0.005, 0.0095 - i * 0.004, -0.00675]], 0.0003, st(T.grey, { n: [0, 0, -1], lift: 0.0001 }));
  m.point('flamme', [-0.003, 0.0445, 0]); return m;
};
/** Deckel, Scharnier im Ursprung, geschlossen gezeichnet (liegt über dem Kamin) */
const rz_deckel = () => { const m = M(0.05, { ao: 0.01 }), o = 0.0185; m.add(K.box(0.036, 0.0025, 0.0135, 0.0011), { ...steel, tone: T.grey }, [o, 0.0212, 0]); for (const z of [1, -1]) m.add(K.box(0.036, 0.0215, 0.0012, 0.0004), { ...steel, tone: T.grey }, [o, 0.0106, 0.00615 * z]);
  for (const x of [0.0006, 0.0364]) m.add(K.box(0.0012, 0.0215, 0.0128, 0.0004), { ...steel, tone: T.grey }, [x, 0.0106, 0]); m.add(K.box(0.0336, 0.001, 0.0112, 0.0003), { tone: T.ink, line: 0 }, [o, 0.0198, 0]); m.add(K.box(0.01, 0.012, 0.0016, 0.0004), { ...steel, tone: T.light, line: 0.4 }, [o - 0.004, 0.0135, 0]); m.add(K.cyl(0.0017, 0.0048, 10, 0.0003), steel, [0, 0, 0], [90, 0, 0]);
  m.stroke(null, [[0.004, 0.0165, 0.0068], [0.018, 0.0178, 0.0068], [0.033, 0.0165, 0.0068]], 0.0005, st(T.grey, { n: [0, 0, 1], lift: 0.0001 })); return m; };

// --- Erscheinungen im Rausch
/** Fisch mit Laternenmaul, schwimmt nach -z, rund 1 lang */
const rt_fisch = () => {
  const m = M(1, { ao: 0.1 }), f = new Form(0.04).ball([0, 0, -0.12], [0.13, 0.24, 0.3]).cone([0, 0, 0.1], [0, 0.01, 0.36], 0.14, 0.03).ball([0, -0.05, -0.42], [0.09, 0.05, 0.1], { cut: true, k: 0.03 }); m.add(f, { tone: T.light, gloss: 0.4, h: 0.032, tris: 900 });
  for (const s of [1, -1]) { m.add(K.ball([0.035, 0.07, 0.07], 14), { tone: T.white, gloss: 0.5 }, [0.1 * s, 0.07, -0.25]); m.add(K.ball([0.02, 0.034, 0.034], 10), { tone: T.ink, line: 0 }, [0.128 * s, 0.07, -0.265]); m.add(K.sheet((u, v) => [s * (0.11 + 0.2 * u), -0.05 - 0.05 * u + 0.1 * (v - 0.5) * (0.4 + u), 0.0 + 0.2 * u + 0.09 * v], 5, 4, 0.012), { tone: T.mid });
    for (let i = 0; i < 4; i++) m.stroke(f, [[0.13 * s, 0.13 - i * 0.02, -0.06 + i * 0.075], [0.15 * s, 0.02, -0.03 + i * 0.075], [0.13 * s, -0.12 + i * 0.02, -0.06 + i * 0.075]], 0.012, st(T.light)); }
  m.add(K.prism([[-0.02, 0], [0.16, 0.22], [0.2, 0.1], [0.14, 0.02], [0.21, -0.07], [0.17, -0.2]], 0.02, 0.006), { tone: T.mid }, [0, 0.01, 0.34], [0, -90, 0]); m.add(K.prism([[-0.14, 0], [-0.1, 0.16], [0.0, 0.13], [0.07, 0.17], [0.14, 0.1], [0.2, 0]], 0.018, 0.005), { tone: T.mid }, [0, 0.19, -0.05], [0, -90, 0]);
  for (let i = -3; i <= 3; i++) m.add(K.lathe([[0.012, 0], [0, 0.05]], 5), { tone: T.white, line: 0.4 }, [i * 0.02, -0.075, -0.395 + Math.abs(i) * 0.012]); return m;
};
/** Ein Flügel des Falters, Ansatz im Ursprung, nach +x, 1 weit, mit Augenflecken */
const rt_falter = () => {
  const m = M(1, { ao: 0.05 }), o = [[0, -0.05], [0.35, -0.42], [0.72, -0.62], [0.98, -0.56], [0.94, -0.3], [0.8, -0.05], [0.55, 0.06], [0.72, 0.2], [0.76, 0.42], [0.6, 0.62], [0.45, 0.56], [0.42, 0.82], [0.33, 0.6], [0.14, 0.4], [0, 0.08]];
  m.add(K.prism(o, 0.02, 0.006), { tone: T.light }, [0, 0, 0], [90, 0, 0]); for (const s of [1, -1]) { const n = [0, s, 0], y = 0.011 * s; for (const [x, z, r] of [[0.7, -0.4, 0.13], [0.5, 0.36, 0.11]]) { m.add(K.cyl(r, 0.006, 16, 0.001), { tone: T.ink, line: 0 }, [x, y, z]); m.add(K.cyl(r * 0.68, 0.009, 14, 0.001), { tone: T.white, line: 0 }, [x, y, z]);
    m.add(K.cyl(r * 0.34, 0.012, 10, 0.001), { tone: T.ink, line: 0 }, [x, y, z]); } for (const q of [[0.5, -0.5], [0.9, -0.2], [0.68, 0.0], [0.7, 0.28], [0.42, 0.5]]) m.stroke(null, [[0.03, y, 0], [q[0] * 0.5, y, q[1] * 0.42], [q[0], y, q[1]]], 0.016, st(T.light, { n, lift: 0.002 })); } return m;
};
const rt_leib = () => { const m = M(1, { ao: 0.05 }); m.add(K.tube([[0, 0, -0.28, 0.05], [0, 0.01, -0.1, 0.075], [0, 0, 0.12, 0.06], [0, -0.03, 0.5, 0.022]], 9), { tone: T.dark }); m.at([0, 0.03, -0.34], [0, 180, 0], 1, () => skull(m, 0.085, { fine: 9, tris: 260, line: 0.7 }));
  for (const s of [1, -1]) m.add(K.tube([[0.02 * s, 0.09, -0.38, 0.01], [0.08 * s, 0.2, -0.52, 0.007], [0.16 * s, 0.22, -0.6, 0.014]], 5), { tone: T.ink, line: 0.4 }); return m; };
const rt_qualle = () => { const m = M(1, { ao: 0.1 }); m.add(K.sheet((u, v) => { const a = u * TAU, r = sin(v * 1.75) * 0.42 * (1 + 0.05 * v * cos(a * 8)); return [cos(a) * r, 0.3 * cos(v * 1.75), sin(a) * r]; }, 24, 8, 0.03), { tone: T.light, gloss: 0.5 });
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; m.add(K.tube(Array.from({ length: 7 }, (_, j) => [cos(a + 0.12 * sin(j + i)) * (0.36 - 0.03 * j), -0.05 - j * 0.13, sin(a + 0.12 * sin(j + i)) * (0.36 - 0.03 * j), 0.018 - 0.002 * j]), 4, { n: 1 }), { tone: i % 2 ? T.mid : T.paper, line: 0.5 }); } for (let i = 0; i < 3; i++) { const a = i * 2.1;
  m.add(K.tube(Array.from({ length: 6 }, (_, j) => [cos(a) * 0.1 + 0.05 * sin(j * 1.4 + i), 0.05 - j * 0.12, sin(a) * 0.1 + 0.05 * cos(j * 1.4 + i), 0.05 - 0.007 * j]), 6, { n: 2 }), { tone: T.white, line: 0.6 }); } return m; };
/** Hoher, dürrer Pilz mit Gesicht im Stiel, 1 hoch */
const rt_pilz = () => {
  const m = M(1, { ground: true, ao: 0.1 }), f = new Form(0.03).tube([[0, 0, 0, 0.09], [0.03, 0.2, 0.01, 0.055], [-0.02, 0.45, 0, 0.05], [0.02, 0.76, 0, 0.045]]).ball([0, 0.01, 0], [0.12, 0.05, 0.12]); f.mirror(q => q.ball([0.022, 0.47, 0.05], [0.014, 0.024, 0.03], { cut: true, k: 0.006 })).ball([0, 0.39, 0.055], [0.024, 0.034, 0.03], { cut: true, k: 0.008 });
    m.add(f, { tone: T.paper, h: 0.02, tris: 700 });
  m.add(K.lathe([[0.02, 0.7], [0.1, 0.68], [0.24, 0.69], [0.29, 0.66], [0.31, 0.7], [0.27, 0.82], [0.17, 0.94], [0.06, 1.0], [0, 1.005]], 26), { tone: T.light, gloss: 0.4 }); for (let i = 0; i < 20; i++) { const a = i / 20 * TAU;
    m.stroke(null, [[cos(a) * 0.05, 0.69, sin(a) * 0.05], [cos(a) * 0.17, 0.683, sin(a) * 0.17], [cos(a) * 0.28, 0.664, sin(a) * 0.28]], 0.01, st(T.paper, { n: [0, -1, 0], lift: 0.004 })); }
  for (const [a, y, r] of [[0.4, 0.9, 0.045], [1.7, 0.84, 0.05], [2.9, 0.92, 0.035], [3.9, 0.82, 0.055], [5.2, 0.87, 0.042], [0.9, 0.77, 0.035], [4.6, 0.95, 0.03], [2.3, 0.76, 0.04]]) { const R = Math.sqrt(Math.max(0, 1 - ((y - 0.69) / 0.32) ** 2)) * 0.3; m.add(K.ball([r, r * 0.5, r], 9), { tone: T.white, line: 0.4 }, [cos(a) * R, y, sin(a) * R], [0, -a * 57.3, -50]);
    } m.add(K.sheet((u, v) => { const a = u * TAU, r = 0.05 + 0.06 * v; return [cos(a) * r, 0.62 - 0.07 * v + 0.012 * sin(a * 7) * v, sin(a) * r]; }, 21, 3, 0.008), { tone: T.paper }); return m;
};
// Tanzendes Gerippe, stehend rund 1 hoch: Rumpf mit Kopf (Hüfte im Ursprung), Glied (hängt nach unten, 1 lang)
const rt_rumpf = () => { const m = M(1, { ao: 0.05 }); m.at([0, 0.53, 0.01], () => skull(m, 0.115, { fine: 11, tris: 420 })); m.add(K.tube([[0, 0, 0, 0.022], [0, 0.15, -0.025, 0.02], [0, 0.32, -0.01, 0.018], [0, 0.43, 0, 0.016]], 7), bone);
  m.add(new Form(0.02).ball([0, 0, 0], [0.085, 0.045, 0.05]).ball([0, 0.03, 0.04], [0.05, 0.04, 0.04], { cut: true, k: 0.01 }), { ...bone, h: 0.012, tris: 260 }); for (let i = 0; i < 4; i++) for (const s of [1, -1]) { const y = 0.36 - i * 0.05, r = 0.085 - Math.abs(i - 1) * 0.008;
  m.add(K.tube([[0.005 * s, y + 0.015, -0.02, 0.009], [r * s, y, -0.02, 0.009], [r * 0.85 * s, y - 0.025, 0.045, 0.008], [0.015 * s, y - 0.02, 0.07, 0.007]], 5), { ...bone, line: 0.6 }); } m.add(K.tube([[-0.12, 0.39, 0, 0.012], [0, 0.4, 0.03, 0.01], [0.12, 0.39, 0, 0.012]], 5), bone); return m; };
const rt_glied = () => { const m = M(1, { ao: 0.05 }); m.add(new Form(0.02).cone([0, 0, 0], [0, -1, 0], 0.055, 0.045).warp((x, y, z, d) => d + 0.03 * Math.min(1, Math.min(-y, 1 + y) * 9)).mirror(q => q.ball([0.04, -0.01, 0], 0.055).ball([0.036, -0.99, 0], 0.05)), { ...bone, h: 0.03, tris: 240 }); return m; };

// --- Rauchzwang (src/brett/zwang.js). Gestalten schauen nach +z und stehen auf y = 0. Hände: Pinzettengriff im Ursprung, Handgelenk bei z = 0,16
const leder = { tone: T.coal, gloss: 0.5 }, tuch = { tone: T.dark }, haut = { tone: T.light };
const falten = (m, f, y0, y1, n, r, w = 0.007, u = T.dark) => { for (let i = 0; i < n; i++) { const a = i / n * TAU + 0.2, q = 0.85 + 0.15 * sin(i * 2.7); m.stroke(f, [[cos(a) * r, y1, sin(a) * r], [cos(a + 0.05) * r * 1.1, (y0 + y1) / 2, sin(a + 0.05) * r * 1.1], [cos(a - 0.04) * r * 1.25, y0 + (y1 - y0) * (1 - q), sin(a - 0.04) * r * 1.25]], w, st(u)); } };
const zahnreihe = (m, n, b, y, z, h, o = {}) => { for (let i = 0; i < n; i++) { const t = (i / (n - 1) - 0.5) * 2; m.add(K.box(b / n * 0.94, h * (0.8 + 0.4 * noise(i * 3.3, 1, h * 90)), 0.008, 0.0015), { tone: o.gold === i ? T.grey : T.white, gloss: 0.4, line: 0.35 }, [t * b / 2, y + (o.bogen ?? 0) * t * t, z - 0.02 * t * t], [0, t * 22, 0]); } };
/** Gewand mit flachem Querschnitt. P: [y, halbe Breite, halbe Tiefe, z-Versatz, Faltentiefe] von unten nach oben. Liefert at(Winkel ab vorn, y) -> [Ort, Normale] */
function gewand(m, P, n, mat, o = {}) {
  const q = y => { let i = 0; while (i < P.length - 2 && P[i + 1][0] < y) i++; const A = P[i], B = P[i + 1], t = Math.max(0, Math.min(1, (y - A[0]) / (B[0] - A[0]))), k = t * t * (3 - 2 * t); return A.map((x, j) => x + (B[j] - x) * k); };
  const pt = (w, y) => { const [, a, b, z, d] = q(y), k = 1 + d * (0.6 * sin(w * n + 3 * sin(y * 2)) + 0.4 * sin(w * (n + 4) + 1 + y * 3)); return [sin(w) * a * k, y, cos(w) * b * k + z]; };
  const y0 = P[0][0], y1 = P.at(-1)[0]; m.add(K.sheet((u, v) => pt(-u * TAU, y0 + (y1 - y0) * v), o.nu ?? 44, o.nv ?? 22, 0.012), mat);
  const at = (w, y, h = 0.007) => { const a = pt(w, y), b = pt(w + 0.05, y), c = pt(w, y + 0.02), N = V.norm(V.cross(V.sub(b, a), V.sub(c, a))); return [V.add(a, V.mul(N, h)), N]; }; const u = typeof mat === 'number' ? mat : mat.tone;
  at.strich = (w0, ya, w1, yb, br, ton = u) => { const L = [0, 0.33, 0.66, 1].map(t => at(w0 + (w1 - w0) * t + 0.03 * sin(t * 5 + w0 * 9), ya + (yb - ya) * t)); m.stroke(null, L.map(l => l[0]), br, { ...st(ton), n: L[1][1], lift: 0.002 }); }; return at;
}
/** Hand, die etwas zwischen Daumen und Zeigefinger hält. dick: Fingerstärke, knochig: Gelenke betont */
const greif = (o = {}) => () => {
  const m = M(0.26, { ao: 0.03 }), d = o.dick ?? 0.0085, mat = o.mat ?? bone;
  const F = [[[0.012, -0.018, 0.135], [0.026, -0.022, 0.075], [0.021, -0.012, 0.028], [0.003, -0.002, 0.003]], [[0.018, 0.018, 0.105], [0.018, 0.034, 0.055], [0.012, 0.026, 0.02], [-0.002, 0.004, 0]], [[0.0, 0.02, 0.105], [-0.004, 0.036, 0.052], [-0.008, 0.012, 0.022], [-0.008, -0.012, 0.034]], 
    [[-0.018, 0.016, 0.11], [-0.026, 0.026, 0.062], [-0.028, -0.002, 0.042], [-0.022, -0.02, 0.058]], [[-0.032, 0.008, 0.118], [-0.044, 0.012, 0.08], [-0.044, -0.012, 0.066], [-0.034, -0.024, 0.08]]];
  if (o.knochig) for (const f of F) { m.add(K.tube(f.map(p => [...p, d * 0.62]), 6, { n: 2 }), { ...mat, line: 0.6 }); f.forEach((p, i) => m.add(K.ball(d * (i === 3 ? 0.75 : 1.02), 7), { ...mat, line: 0.6 }, p)); } else for (const f of F) m.add(new Form(0.004).tube(f.map((p, i) => [...p, d * (i === 3 ? 0.88 : i === 1 ? 1.12 : 1)])), { ...mat, h: 0.0036, tris: 220, line: 0.7 });
  if (o.knochig) { for (const f of F.slice(1)) m.add(K.tube([[...f[0], d * 0.7], [f[0][0] * 0.35, f[0][1] * 0.2, 0.158, d * 0.75]], 6, { n: 1 }), { ...mat, line: 0.6 }); for (let i = 0; i < 6; i++) m.add(K.ball(0.0085, 7), { ...mat, line: 0.5 }, [(i % 3 - 1) * 0.012, (i > 2 ? 0.007 : -0.005), 0.16 + (i % 2) * 0.007]); }
  else { const h = new Form(0.02).box([-0.005, 0.006, 0.122], [0.032, 0.014, 0.026], 0.012).cone([0, 0, 0.14], [0, 0, 0.17], 0.024, 0.021).ball([0.016, -0.012, 0.13], 0.016); m.add(h, { ...mat, h: 0.006, tris: 420 }); if (o.stulpe) m.add(K.lathe([[0.03, 0], [0.036, 0.028], [0.033, 0.03], [0.027, 0.004]], 16), { ...mat, tone: o.stulpe }, [0, 0, 0.158], [90, 0, 0]);
    for (const f of F.slice(1)) m.stroke(h, [[f[0][0], 0.03, 0.105], [f[0][0] * 0.6, 0.03, 0.14]], 0.0022, st(mat.tone)); }
  if (o.blut) m.add(K.ball([d * 1.1, d * 0.8, d * 1.4], 8), blut, F[1][3].map((x, i) => x + [0.0, 0.004, 0.008][i])); return m;
};
/** Ärmelstück, 1 lang nach -y, faltig */
const z_aermel = () => { const m = M(1, { ao: 0.08 }), f = new Form(0.02).tube([[0, 0.02, 0, 0.17], [0.01, -0.35, 0.01, 0.155], [-0.01, -0.7, 0, 0.145], [0, -1.02, 0, 0.16]]).warp((x, y, z, d) => d + 0.012 * sin(y * 34 + 2.4 * sin(Math.atan2(z, x) * 1.0))); m.add(f, { ...tuch, h: 0.045, tris: 560 });
  for (let i = 0; i < 6; i++) { const a = i * 1.9; m.stroke(f, [[cos(a) * 0.17, -0.12 - i * 0.13, sin(a) * 0.17], [cos(a + 0.7) * 0.17, -0.17 - i * 0.13, sin(a + 0.7) * 0.17], [cos(a + 1.3) * 0.17, -0.15 - i * 0.13, sin(a + 1.3) * 0.17]], 0.016, st(T.dark)); } return m; };
/** Der Händler: langer Mantel, hochgeschlagener Kragen, Schlapphut, runde schwarze Brille, viel zu viele Zähne */
const z_dealer = () => {
  const m = M(1.9, { ground: true, ao: 0.1 }), W = gewand(m, [[0.03, 0.33, 0.27, -0.03, 0.13], [0.5, 0.235, 0.18, -0.03, 0.07], [0.86, 0.165, 0.125, -0.02, 0.02], [1.08, 0.2, 0.145, -0.01, 0.015], [1.27, 0.215, 0.12, 0.02, 0.01], [1.36, 0.13, 0.095, 0.05, 0], [1.44, 0.07, 0.07, 0.07, 0]], 9, { ...tuch });
  for (let i = 0; i < 13; i++) { const w = i / 13 * TAU + 0.25; W.strich(w, 0.82 - 0.1 * (i % 3), w + 0.12, 0.08 + 0.1 * (i % 2), 0.013); } W.strich(0.06, 0.84, 0.1, 0.05, 0.016); W.strich(0.05, 1.0, 0.06, 0.88, 0.012);
    for (const q of [1, -1]) { m.add(new Form(0.02).ball([0.215 * q, 1.25, 0.015], [0.075, 0.062, 0.075]), { ...tuch, h: 0.016, tris: 260 }); W.strich(0.9 * q, 1.12, 1.25 * q, 0.93, 0.009); W.strich(1.0 * q, 1.2, 0.8 * q, 1.08, 0.008); }
  m.add(K.sheet((u, v) => { const w = -u * TAU, p = W(w, 0.85 + 0.045 * v, 0.012)[0]; return p; }, 30, 2, 0.012), { tone: T.ink, gloss: 0.4 }); { const [p, n] = W(0, 0.873, 0.02); m.add(K.torus(0.024, 0.005, 4, 6), steel, p, [90, 45, 0]); void n; }
  for (const q of [1, -1]) { // Revers und hoher Kragen
    const R = [[0.02, 1.33], [0.42, 1.3], [0.62, 1.14], [0.36, 1.12], [0.05, 0.93]].map(([w, y]) => W(w * q, y, 0.016)[0]), S2 = [[0.02, 1.33], [0.22, 1.3], [0.3, 1.18], [0.18, 1.1], [0.05, 0.93]].map(([w, y]) => W(w * q, y, 0.02)[0]);
      m.add(K.sheet((u, v) => { const g = u * 4, i = Math.min(3, Math.floor(g)), t = g - i, A = V.mix(S2[i], S2[i + 1], t), B = V.mix(R[i], R[i + 1], t); return V.add(q > 0 ? V.mix(A, B, v) : V.mix(B, A, v), [0, 0, 0.012 * sin(v * 3.1)]); }, 12, 4, 0.01), { tone: T.coal });
    m.add(K.sheet((u, v) => { const w = q * (0.45 + 2.7 * u), r = 0.105 + 0.035 * v; return [sin(w) * r * 1.05, 1.36 + (0.13 - 0.03 * u) * v, 0.055 + cos(w) * r * 0.95]; }, 14, 4, 0.012), { tone: T.coal }); }
  for (let i = 0; i < 4; i++) for (const w of [0.2]) m.add(K.cyl(0.0165, 0.012, 12, 0.003), { tone: T.paper, gloss: 0.5 }, W(w, 0.79 - i * 0.115, 0.004)[0], [84, 0, -12]); { const p = W(-0.42, 1.03, 0.004)[0]; m.add(K.prism([[-0.045, 0], [0.045, 0.008], [0.043, -0.014], [-0.045, -0.02]], 0.01, 0.003), { tone: T.coal }, p, [0, -25, 0]);
    for (let i = 0; i < 3; i++) m.add(K.tube([[p[0] - 0.024 + i * 0.022, p[1] - 0.01, p[2] + 0.002, 0.005], [p[0] - 0.025 + i * 0.025, p[1] + 0.045 + 0.008 * (i % 2), p[2] + 0.006, 0.0062], [p[0] - 0.025 + i * 0.026, p[1] + 0.062 + 0.008 * (i % 2), p[2] + 0.007, 0.0022]], 7), { tone: T.white, line: 0.6 }); }
  m.add(K.tube([[0, 1.36, 0.03, 0.052], [0, 1.46, 0.08, 0.043]], 12), haut);
  m.at([0, 1.56, 0.11], [6, 0, 0], () => { // Kopf
    const k = new Form(0.02).ball([0, 0.03, -0.01], [0.082, 0.115, 0.095]).cone([0, -0.06, 0.03], [0, -0.15, 0.055], 0.062, 0.03).tube([[0, 0.03, 0.085, 0.018], [0, 0.0, 0.135, 0.019], [0.002, -0.035, 0.168, 0.015], [0.003, -0.062, 0.165, 0.007]])
      .mirror(q => q.ball([0.06, -0.035, 0.05], [0.026, 0.02, 0.03]).ball([0.085, 0.0, -0.01], [0.014, 0.035, 0.02])).ball([0, -0.088, 0.09], [0.06, 0.02, 0.04], { cut: true, k: 0.01 }); m.add(k, { ...haut, h: 0.0095, tris: 1300 });
    zahnreihe(m, 11, 0.098, -0.08, 0.082, 0.017, { gold: 7, bogen: 0.014 }); zahnreihe(m, 10, 0.086, -0.097, 0.078, 0.013, { bogen: 0.014 }); m.add(K.ball([0.05, 0.02, 0.02], 8), { tone: T.ink, line: 0 }, [0, -0.088, 0.062]);
    for (const s of [1, -1]) { m.add(K.cyl(0.03, 0.01, 20, 0.003), { tone: T.ink, gloss: 0.9 }, [0.036 * s, 0.035, 0.092], [84, 0, 6 * s]); m.add(K.torus(0.031, 0.0032, 20, 6), steel, [0.036 * s, 0.035, 0.097], [84, 0, 6 * s]); m.add(K.tube([[0.066 * s, 0.038, 0.088, 0.0025], [0.092 * s, 0.03, 0.01, 0.0025]], 5), steel);
      for (let i = 0; i < 5; i++) m.add(K.tube([[0.07 * s, 0.03 - i * 0.004, -0.03 - i * 0.012, 0.007], [0.1 * s, -0.08, -0.03 - i * 0.012, 0.005], [0.094 * s + 0.01 * sin(i), -0.17 - 0.02 * (i % 2), -0.01 - i * 0.014, 0.001]], 5), { tone: T.ink, line: 0.4 }); m.stroke(k, [[0.03 * s, -0.03, 0.1], [0.062 * s, -0.06, 0.07], [0.06 * s, -0.11, 0.06]], 0.005, st(T.light));
      } m.add(K.torus(0.0085, 0.0028, 12, 5), steel, [0, 0.038, 0.1], [90, 0, 0]);
    for (let i = 0; i < 16; i++) m.stroke(k, [[(i % 8 - 3.5) * 0.009, -0.125 - (i >> 3) * 0.013, 0.09], [(i % 8 - 3.5) * 0.0095, -0.133 - (i >> 3) * 0.013, 0.09]], 0.0024, st(T.light, { seg: 1 }));
    m.at([0, 0.09, -0.015], [-10, 0, 7], () => { m.add(K.sheet((u, v) => { const a = u * TAU, r = 0.09 + 0.12 * v; return [cos(a) * r, 0.004 + 0.022 * sin(a * 2 + 0.6) * v - 0.02 * v * v, sin(a) * r * 1.05]; }, 30, 5, 0.01), { tone: T.ink, gloss: 0.2 });
      m.add(new Form(0.02).cone([0, 0.0, 0], [0, 0.11, -0.01], 0.092, 0.07).ball([0, 0.15, 0.02], [0.035, 0.03, 0.07], { cut: true, k: 0.03 }), { tone: T.coal, h: 0.014, tris: 500 }); m.add(K.cyl(0.0955, 0.026, 26, 0.003), { tone: T.paper }, [0, 0.022, 0]); });
  }); m.point('schulterL', [0.27, 1.25, 0.02]); m.point('schulterR', [-0.27, 1.25, 0.02]); m.point('mund', [0, 1.47, 0.2]); return m;
};
/** Mantelhälfte von innen, Scharnier im Ursprung, hängt nach unten: acht Joints und ein Preisschild */
const z_mantel = () => { const m = M(0.7, { ao: 0.04 }); m.add(K.sheet((u, v) => [0.34 * u, -0.68 * v, 0.03 * sin(u * 7) * v], 8, 8, 0.012), { tone: T.mid }); for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) { const x = 0.06 + i * 0.07, y = -0.1 - r * 0.24; m.add(K.box(0.034, 0.05, 0.012, 0.003), { tone: T.dark }, [x, y - 0.075, 0.03]);
  m.add(K.tube([[x, y - 0.06, 0.026, 0.004], [x, y + 0.03, 0.026, 0.0068], [x, y + 0.045, 0.026, 0.0035], [x + 0.003, y + 0.056, 0.026, 0.0028]], 8), { tone: T.white, line: 0.7 }); m.add(K.cyl(0.0042, 0.016, 10, 0.0005), { tone: T.mid, line: 0.5 }, [x, y - 0.054, 0.0262]);
  } m.add(K.prism([[0, 0], [0.09, 0.01], [0.09, -0.05], [0, -0.06]], 0.004, 0.001), { tone: T.white }, [0.12, -0.56, 0.03], [0, 0, -6]); for (const x of [0.14, 0.165, 0.19]) m.stroke(null, [[x, -0.575, 0.034], [x + 0.004, -0.605, 0.034]], 0.006, st(T.white, { n: [0, 0, 1] })); return m; };
/** Der Doktor: Gummischürze mit Blut, Kapuze, Gasmaske mit großen Gläsern, Flasche auf dem Rücken */
const z_doktor = () => {
  const m = M(1.9, { ground: true, ao: 0.1 }), P = [[0.03, 0.27, 0.22, 0, 0.08], [0.55, 0.215, 0.165, 0, 0.05], [0.9, 0.17, 0.13, 0, 0.02], [1.1, 0.2, 0.145, 0, 0.012], [1.28, 0.21, 0.115, 0.01, 0.01], [1.37, 0.13, 0.09, 0.02, 0], [1.46, 0.075, 0.075, 0.03, 0]], W = gewand(m, P, 7, { tone: T.grey });
  for (let i = 0; i < 9; i++) { const w = 0.9 + i / 9 * (TAU - 1.8); W.strich(w, 0.86 - 0.1 * (i % 3), w + 0.1, 0.08, 0.011); } for (const q of [1, -1]) { m.add(new Form(0.02).ball([0.21 * q, 1.26, 0.01], [0.072, 0.06, 0.072]), { tone: T.grey, h: 0.016, tris: 260 }); W.strich(1.0 * q, 1.22, 0.85 * q, 1.08, 0.008); }
  // Gummischürze: liegt auf dem Kittel, Latz oben schmal, unten rund
  const br = y => y > 1.0 ? 0.52 : 0.52 + 0.55 * Math.min(1, (1.0 - y) * 5), S = (u, v) => { const y = 1.27 - 1.08 * v + 0.05 * (1 - v) * 0; return W((u - 0.5) * 2 * br(y) * (v > 0.94 ? 0.9 : 1), y, 0.02 + 0.012 * v)[0]; }; m.add(K.sheet((u, v) => S(1 - u, 1 - v), 16, 22, 0.008), { tone: T.paper, gloss: 0.7 });
  const Fl = { snap: p => W(Math.atan2(p[0] / 0.2, 1), p[1], 0.037) }; klecks(m, Fl, [[[0.06, 1.02, 0.2], 0.1], [[-0.09, 0.8, 0.2], 0.075], [[0.1, 0.58, 0.2], 0.06], [[-0.03, 0.42, 0.2], 0.05], [[-0.05, 1.18, 0.2], 0.03]]); m.stroke(null, [[0.15, 0], [0.13, 0.06], [0.16, 0.14]].map(([x, y]) => W(-0.75 + x, 0.62 + y, 0.036)[0]), 0.006, st(T.paper, { n: [-0.5, 0, 0.85] }));
  m.add(K.sheet((u, v) => W(1.05 + u * (TAU - 2.1), 0.93 + 0.022 * v, 0.012)[0], 26, 1, 0.008), leder); for (const q of [1, -1]) m.add(K.tube([[...W(0.45 * q, 1.26, 0.022)[0], 0.007], [0.1 * q, 1.4, 0.03, 0.007], [0.05 * q, 1.42, -0.06, 0.007]], 6), leder);
  m.add(K.cyl(0.075, 0.42, 18, 0.05), { ...steel, tone: T.mid }, [0, 1.1, -0.2]); m.add(K.cyl(0.02, 0.07, 10, 0.004), steel, [0, 1.35, -0.2]); m.add(K.torus(0.035, 0.007, 14, 6), iron, [0, 1.39, -0.2]);
  m.at([0, 1.57, 0.05], () => {
    const k = new Form(0.02).ball([0, 0.02, -0.01], [0.105, 0.135, 0.115]).cone([0, -0.06, 0.04], [0, -0.09, 0.1], 0.07, 0.045).ball([0, -0.12, -0.03], [0.1, 0.06, 0.09]); m.add(k, { ...leder, tone: T.coal, h: 0.012, tris: 1200 });
    for (const q of [1, -1]) { m.add(K.cyl(0.044, 0.03, 26, 0.006), { ...steel, tone: T.grey }, [0.05 * q, 0.028, 0.092], [84, 0, 22 * -q]); m.add(K.ball([0.036, 0.012, 0.036], 18), { tone: T.white, gloss: 0.9, kind: KIND.glow }, [0.055 * q, 0.027, 0.104], [84, 0, 22 * -q]);
      m.stroke(null, [[0.045 * q, 0.045, 0.118], [0.06 * q, 0.035, 0.119], [0.07 * q, 0.015, 0.117]], 0.004, { tone: T.ink, under: T.white, n: [0, 0, 1], lift: 0.002 }); m.add(K.cyl(0.03, 0.03, 16, 0.005), { ...iron }, [0.082 * q, -0.07, 0.075], [60, 0, 50 * -q]);
      m.add(K.tube([[0.08 * q, 0.06, 0.05, 0.009], [0.108 * q, 0.07, -0.03, 0.009], [0.06 * q, 0.08, -0.12, 0.009]], 6, { flat: [1, 0.4] }), { ...leder, tone: T.dark }); }
    m.add(K.cyl(0.036, 0.055, 20, 0.006), { ...steel, tone: T.grey }, [0, -0.085, 0.13], [90, 0, 0]); for (let i = 0; i < 3; i++) m.add(K.torus(0.037, 0.0035, 20, 5), iron, [0, -0.085, 0.115 + i * 0.016], [90, 0, 0]); for (let i = 0; i < 7; i++) m.stroke(k, [[-0.02 + i * 0.007, 0.155, 0.02], [-0.03 + i * 0.01, 0.14, -0.08]], 0.004, st(T.coal));
      m.add(K.torus(0.02, 0.005, 12, 5), { ...leder }, [0, 0.155, -0.02], [90, 0, 0]); m.add(K.cyl(0.055, 0.006, 24, 0.002), { ...steel, tone: T.white, gloss: 0.9 }, [0, 0.125, 0.09], [68, 0, 0]); m.add(K.torus(0.112, 0.007, 24, 5), leder, [0, 0.105, -0.005], [-14, 0, 0]);
  }); m.point('schulterL', [0.26, 1.26, 0.02]); m.point('schulterR', [-0.26, 1.26, 0.02]); m.point('schlauch', [0, 1.485, 0.21]); m.point('mund', [0, 1.5, 0.16]); return m;
};
/** Der Friedensrichter hinter seinem Pult, klein genug für eine Motorhaube: Totenschädel, Lockenperücke, Zwicker */
const z_richter = () => {
  const m = M(1.1, { ground: true, ao: 0.08 }), W = gewand(m, [[0.3, 0.17, 0.1, -0.07, 0.05], [0.5, 0.155, 0.1, -0.06, 0.03], [0.6, 0.16, 0.085, -0.05, 0.02], [0.655, 0.09, 0.065, -0.04, 0], [0.7, 0.045, 0.045, -0.02, 0]], 8, { tone: T.coal }, { nu: 32, nv: 12 });
    for (let i = 0; i < 7; i++) { const w = (i - 3) * 0.42; W.strich(w * 0.6, 0.6, w, 0.38, 0.008); } for (const q of [1, -1]) m.add(new Form(0.02).ball([0.155 * q, 0.585, -0.045], [0.06, 0.05, 0.06]), { tone: T.coal, h: 0.012, tris: 240 });
  m.add(K.tube([[0, 0.66, -0.03, 0.022], [0, 0.72, -0.01, 0.02]], 8), bone); m.add(K.torus(0.05, 0.014, 18, 7), { tone: T.white }, [0, 0.685, -0.015], [12, 0, 0]);
  m.add(K.box(0.46, 0.34, 0.2, 0.01), wood, [0, 0.17, 0.08]); m.add(K.box(0.52, 0.03, 0.26, 0.008), { tone: T.dark }, [0, 0.355, 0.08]); m.add(K.box(0.5, 0.03, 0.23, 0.008), { tone: T.dark }, [0, 0.015, 0.08]); m.add(K.box(0.18, 0.24, 0.012, 0.004), { tone: T.dark }, [0, 0.18, 0.182]);
    for (const s of [1, -1]) { m.add(K.box(0.09, 0.24, 0.01, 0.004), { tone: T.dark }, [0.165 * s, 0.18, 0.182]); for (let i = 0; i < 3; i++) m.stroke(null, [[(0.135 + i * 0.026) * s, 0.28, 0.189], [(0.138 + i * 0.026) * s, 0.18, 0.189], [(0.134 + i * 0.026) * s, 0.08, 0.189]], 0.004, st(T.dark, { n: [0, 0, 1] })); }
  m.at([0, 0.2, 0.19], () => skull(m, 0.05, { fine: 12, tris: 420 })); for (const s of [1, -1]) m.add(K.tube([[-0.07, 0.2 - 0.06 * s - 0.01, 0.19, 0.007], [0.07, 0.2 + 0.05 * s - 0.01, 0.19, 0.007]], 6), bone);
  m.add(K.prism([[-0.05, 0], [0.05, 0], [0.075, -0.15], [0.02, -0.14], [0, -0.05], [-0.02, -0.14], [-0.075, -0.15]], 0.01, 0.003), { tone: T.white }, [0, 0.675, 0.048], [-4, 0, 0]);
  m.at([0, 0.79, 0.0], () => { skull(m, 0.115, { fine: 16, tris: 900 }); const lo = (x, y, z, r, g = 0) => { m.add(K.cyl(r, 0.042, 14, 0.006), { tone: T.white }, [x, y, z], [0, g, 90]);
    m.stroke(null, Array.from({ length: 9 }, (_, i) => { const a = i * 0.8, q = r * 0.8 * (1 - i / 11), sx = Math.sign(x || 1); return [x + sx * 0.0215, y + cos(a) * q, z + sin(a) * q]; }), 0.0035, { tone: T.ink, under: T.white, n: [Math.sign(x || 1), 0, 0], even: true, lift: 0.0015 }); };
    for (const s of [1, -1]) for (let i = 0; i < 6; i++) lo(s * (0.108 + 0.006 * i), 0.055 - i * 0.052, 0.005 - 0.012 * i, 0.027);
    m.add(new Form(0.02).ball([0, 0.085, -0.03], [0.112, 0.085, 0.125]).warp((x, y, z, d) => d + 0.005 * sin(z * 130)), { tone: T.white, h: 0.012, tris: 600 }); m.stroke(null, [[0, 0.176, 0.03], [0, 0.17, -0.07], [0, 0.12, -0.15]], 0.005, st(T.white, { n: [0, 1, 0] }));
      for (let i = 0; i < 5; i++) m.add(K.cyl(0.022, 0.05, 12, 0.005), { tone: T.white }, [(i - 2) * 0.047, 0.118 - Math.abs(i - 2) * 0.012, 0.088 - Math.abs(i - 2) * 0.014], [0, (i - 2) * -14, 90]);
    for (const s of [1, -1]) m.add(K.torus(0.03, 0.0035, 18, 5), steel, [0.038 * s, 0.0, 0.112], [90, 0, 0]); m.add(K.tube([[-0.01, 0.006, 0.113, 0.0028], [0, 0.012, 0.115, 0.0028], [0.01, 0.006, 0.113, 0.0028]], 5), steel); }); m.point('schulterL', [0.17, 0.58, -0.04]); m.point('schulterR', [-0.17, 0.58, -0.04]); m.point('mund', [0, 0.73, 0.1]); return m;
};
const z_hammer = () => { const m = M(0.2, { ao: 0.02 }); m.add(K.cyl(0.0065, 0.15, 10, 0.002), wood, [0, 0, -0.05], [90, 0, 0]); m.add(K.lathe([[0, -0.036], [0.022, -0.036], [0.024, -0.03], [0.02, -0.024], [0.02, 0.024], [0.024, 0.03], [0.022, 0.036], [0, 0.036]], 18), { tone: T.dark, gloss: 0.4 }, [0, 0, -0.13]);
  for (const y of [-0.02, 0.02]) m.add(K.torus(0.0205, 0.0018, 18, 5), steel, [0, y, -0.13]); m.add(K.ball([0.02, 0.006, 0.014], 9), blut, [0.004, -0.036, -0.126]); return m; };
/** Urteil auf Pergament, hängt vom oberen Stab */
const z_rolle = () => { const m = M(0.5, { ao: 0.03 }); m.add(K.sheet((u, v) => [(u - 0.5) * 0.2, -0.36 * v, 0.03 * sin(v * 5) * v], 4, 16, 0.003), { tone: T.paper }); for (const [y, z] of [[0, 0], [-0.36, -0.028]]) { m.add(K.cyl(0.012, 0.22, 12, 0.003), wood, [0, y, z], [0, 0, 90]); for (const s of [1, -1]) m.add(K.ball(0.016, 10), { tone: T.dark, gloss: 0.4 }, [0.12 * s, y, z]);
  } for (let i = 0; i < 12; i++) { const y = -0.05 - i * 0.021, v = -y / 0.36, z = 0.03 * sin(v * 5) * v; m.stroke(null, [[-0.08, y, z + 0.003], [-0.02 + 0.01 * sin(i * 7), y + 0.002, z + 0.003], [0.08 - 0.05 * ((i * 5) % 7) / 7, y, z + 0.003]], 0.0045, st(T.paper, { n: [0, 0, 1] })); } m.add(K.cyl(0.024, 0.008, 16, 0.003), blut, [0.05, -0.325, 0.034], [90, 0, 0]); return m; };
/** Wasserpfeife: Schädel als Kopf, oben offen und voll Glut, bauchiges Glas mit etwas darin */
const z_pfeife = () => {
  const m = M(0.7, { ground: true, ao: 0.06 }); m.add(K.lathe([[0, 0], [0.07, 0], [0.085, 0.012], [0.075, 0.03], [0.105, 0.07], [0.118, 0.12], [0.1, 0.175], [0.055, 0.215], [0.034, 0.235], [0, 0.235]], 28), { tone: T.mid, gloss: 0.9 }); m.add(K.torus(0.1165, 0.0025, 28, 5), { tone: T.white, line: 0 }, [0, 0.125, 0]);
    for (const [x, y, z, r] of [[0.03, 0.09, 0.103, 0.012], [-0.04, 0.07, 0.093, 0.008], [0.0, 0.055, 0.092, 0.006], [0.058, 0.108, 0.094, 0.007]]) m.add(K.torus(r, 0.0016, 12, 4), { tone: T.white, line: 0 }, [x, y, z], [82, 0, 0]);
  m.at([-0.015, 0.1, 0.112], [6, -8, 0], () => { m.add(K.ball([0.02, 0.02, 0.008], 14), { tone: T.white, gloss: 0.8, line: 0.5 }); m.add(K.ball([0.009, 0.009, 0.004], 9), { tone: T.ink, line: 0 }, [0.002, 0, 0.007]); }); // ein Auge schwimmt mit
  m.add(K.lathe([[0, 0.23], [0.04, 0.23], [0.042, 0.245], [0.024, 0.255], [0.019, 0.3], [0.034, 0.315], [0.036, 0.335], [0.02, 0.35], [0.016, 0.4], [0.03, 0.41], [0.06, 0.418], [0.062, 0.426], [0, 0.43]], 22), { ...steel, tone: T.light }); m.ring(3, () => { m.add(K.tube([[0, 0.325, 0.03, 0.009], [0, 0.325, 0.06, 0.0085], [0, 0.332, 0.075, 0.011]], 10), steel); }, 0);
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; m.point('rohr' + i, [sin(a) * 0.078, 0.332, cos(a) * 0.078]); }
  m.at([0, 0.505, 0.0], () => { skull(m, 0.092, { fine: 16, tris: 800 }); m.add(K.lathe([[0.03, 0.084], [0.05, 0.088], [0.054, 0.1], [0.045, 0.104], [0, 0.098]], 18), { tone: T.ink }, [0, 0, -0.01]); m.add(new Form(0.01).ball([0, 0.1, -0.01], [0.042, 0.016, 0.042]).rough(0.007, 90), { tone: T.white, kind: KIND.glow, h: 0.007, tris: 260, line: 0.4 });
    for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.034 * Math.sqrt(i / 9); m.add(K.ball([0.008, 0.005, 0.008], 6), { tone: i % 2 ? T.dark : T.mid, line: 0.3 }, [cos(a) * r, 0.115 - r * 0.15, -0.01 + sin(a) * r]); } m.stroke(null, [[0.02, 0.08, 0.078], [0.03, 0.05, 0.088], [0.022, 0.035, 0.092], [0.034, 0.02, 0.092]], 0.004, st(T.paper, { n: [0.2, 0.3, 1], lift: 0.004 })); });
    m.point('kopf', [0, 0.62, -0.01]); return m;
};
/** Mundstück am Schlauch: Mundende im Ursprung, Schlauch setzt bei z = -0,12 an */
const z_mund = () => { const m = M(0.14, { ao: 0.01 }); m.add(K.lathe([[0, 0], [0.004, 0], [0.0065, 0.004], [0.0055, 0.016], [0.0045, 0.03], [0.0085, 0.04], [0.0095, 0.048], [0.007, 0.056], [0.0075, 0.09], [0.0115, 0.098], [0.0115, 0.108], [0.008, 0.12], [0, 0.12]], 16), { ...steel, tone: T.light }, [0, 0, 0], [-90, 0, 0]);
  for (let i = 0; i < 6; i++) m.add(K.torus(0.0078, 0.0011, 14, 4), { tone: T.dark }, [0, 0, -0.06 - i * 0.0055], [90, 0, 0]); return m; };
/** Kuckucksuhr mit Knochenbirnen, Rückwand z = 0, Tür bei y = 0,3 */
const z_uhr = () => {
  const m = M(0.6, { ao: 0.05 }); m.add(K.prism([[-0.11, 0], [0.11, 0], [0.13, 0.26], [0, 0.4], [-0.13, 0.26]], 0.13, 0.008), wood, [0, 0, 0.065]); for (const s of [1, -1]) { m.add(K.box(0.215, 0.018, 0.19, 0.005), { tone: T.dark }, [0.085 * s, 0.34, 0.075], [0, 0, -47 * s]);
    for (let i = 0; i < 6; i++) m.add(K.lathe([[0.008, 0], [0, 0.03]], 5), { tone: T.paper, line: 0.5 }, [(0.018 + i * 0.027) * s, 0.4 - i * 0.029, 0.168], [180, 0, 0]); m.add(K.tube([[0.02 * s, 0.41, 0.09, 0.01], [0.06 * s, 0.47, 0.09, 0.008], [0.12 * s, 0.49, 0.1, 0.005], [0.15 * s, 0.54, 0.1, 0.002]], 7), bone);
    m.add(K.tube([[0.07 * s, 0.475, 0.09, 0.006], [0.08 * s, 0.53, 0.11, 0.0015]], 6), bone); }
  m.at([0, 0.425, 0.12], () => skull(m, 0.038, { fine: 11, tris: 320 })); m.add(K.cyl(0.075, 0.012, 28, 0.004), { tone: T.white }, [0, 0.125, 0.135], [90, 0, 0]); m.add(K.torus(0.076, 0.007, 28, 6), { tone: T.ink, gloss: 0.4 }, [0, 0.125, 0.138], [90, 0, 0]);
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; m.stroke(null, [[sin(a) * 0.05, 0.125 + cos(a) * 0.05, 0.142], [sin(a) * 0.066, 0.125 + cos(a) * 0.066, 0.142]], i % 3 ? 0.0035 : 0.007, st(T.white, { n: [0, 0, 1], even: true, seg: 1 })); } m.add(K.box(0.085, 0.085, 0.01, 0.003), { tone: T.ink, line: 0 }, [0, 0.27, 0.127]);
    m.add(K.torus(0.05, 0.005, 4, 5), { tone: T.dark }, [0, 0.27, 0.133], [90, 45, 0]);
  for (const s of [1, -1]) { const l = s > 0 ? 0.13 : 0.2; m.add(K.tube([[0.05 * s, 0, 0.07, 0.002], [0.05 * s, -l, 0.07, 0.002]], 4, { n: 1 }), iron); m.at([0.05 * s, -l - 0.02, 0.07], () => skull(m, 0.022, { fine: 9, tris: 200, line: 0.6 })); } return m;
};
const z_zeiger = () => { const m = M(0.1, { ao: 0 }); m.add(K.prism([[-0.0035, -0.012], [0.0035, -0.012], [0.003, 0.042], [0.0085, 0.046], [0, 0.064], [-0.0085, 0.046], [-0.003, 0.042]], 0.003, 0.0008), { tone: T.ink, line: 0.4 }); return m; };
const z_tuer = () => { const m = M(0.1, { ao: 0.01 }); m.add(K.box(0.042, 0.082, 0.008, 0.002), { tone: T.grey }, [0.021, 0, 0]); for (let i = 0; i < 3; i++) m.stroke(null, [[0.01 + i * 0.011, -0.034, 0.0045], [0.0095 + i * 0.011, 0.034, 0.0045]], 0.002, st(T.grey, { n: [0, 0, 1] })); m.add(K.ball(0.004, 7), steel, [0.036, 0, 0.007]); return m; };
/** Kuckuck, halb gerupft: Schnabelspitze im Ursprung, Schnabel nach +z, Feder setzt bei z = -0,17 an */
const z_kuckuck = () => { const m = M(0.2, { ao: 0.03 }), f = new Form(0.012).ball([0, 0.012, -0.075], [0.034, 0.034, 0.038]).ball([0, -0.012, -0.13], [0.042, 0.042, 0.055]); m.add(f, { tone: T.dark, h: 0.007, tris: 700 });
  for (const s of [1, -1]) { m.add(K.lathe([[0, 0], [0.013, 0], [0.009, 0.026], [0, 0.043]], 9), { tone: T.paper }, [0, 0.0035 * s + 0.004, -0.043], [90 - 5 * s, 0, 0]); m.add(K.ball(0.0135, 12), { tone: T.white, gloss: 0.6 }, [0.026 * s, 0.026, -0.06]); m.add(K.ball(0.005, 8), { tone: T.ink, line: 0 }, [0.033 * s, 0.029, -0.0505]);
  m.add(K.sheet((u, v) => [s * (0.038 + 0.05 * u), -0.005 + 0.03 * (v - 0.5) * (1 - u * 0.5) + 0.02 * u, -0.12 - 0.05 * u], 6, 3, 0.005), { tone: T.coal }); for (let i = 0; i < 3; i++) m.add(K.tube([[0.004 * s, 0.044, -0.075 - i * 0.008, 0.003], [0.012 * s * (i + 0.5), 0.068, -0.085 - i * 0.012, 0.001]], 4), { tone: T.ink, line: 0.4 });
  } m.add(K.ball([0.012, 0.01, 0.006], 8), blut, [0.014, -0.02, -0.079]); return m; };
/** Angelhaken, Öse oben im Ursprung, 0,3 hoch */
const z_haken = () => { const m = M(0.34, { ao: 0.02 }); m.add(K.torus(0.012, 0.0036, 14, 6), steel, [0, -0.006, 0], [90, 0, 0]); m.add(K.tube([[0, -0.018, 0, 0.0052], [0, -0.16, 0, 0.0058], [0.008, -0.225, 0, 0.0064], [0.05, -0.262, 0, 0.0066], [0.094, -0.228, 0, 0.006], [0.1, -0.17, 0, 0.0045], [0.1, -0.135, 0, 0.0008]], 9), steel);
  m.add(K.tube([[0.1, -0.15, 0, 0.0032], [0.078, -0.176, 0, 0.0006]], 6), steel); m.add(K.ball([0.0065, 0.02, 0.0065], 8), blut, [0.1005, -0.152, 0]); m.add(K.ball([0.006, 0.01, 0.006], 7), blut, [0.099, -0.18, 0.002]); for (let i = 0; i < 5; i++) m.add(K.torus(0.0066, 0.0014, 10, 4), { tone: T.paper }, [0, -0.03 - i * 0.005, 0]); return m; };
/** Handschuhfach: Rahmen mit schwarzem Loch, und die Klappe mit Scharnier unten im Ursprung */
const z_fach = () => { const m = M(0.4, { ao: 0.03 }); m.add(K.box(0.27, 0.15, 0.012, 0.004), { ...steel, tone: T.grey }, [0, 0, -0.004]); m.add(K.box(0.235, 0.118, 0.014, 0.004), { tone: T.ink, line: 0 }, [0, 0, 0]); for (const x of [-1, 1]) for (const y of [-1, 1]) m.add(K.ball(0.005, 7), steel, [0.126 * x, 0.066 * y, 0.003]); return m; };
const z_klappe = () => { const m = M(0.3, { ao: 0.02 }); m.add(K.box(0.236, 0.12, 0.014, 0.004), wood, [0, 0.06, 0]); for (let i = 0; i < 4; i++) m.stroke(null, [[-0.105, 0.02 + i * 0.027, 0.008], [0, 0.024 + i * 0.027 + 0.004 * sin(i * 3), 0.008], [0.105, 0.021 + i * 0.027, 0.008]], 0.0025, st(T.mid, { n: [0, 0, 1] }));
  m.at([0, 0.088, 0.008], () => skull(m, 0.02, { fine: 10, tris: 240, line: 0.6 })); return m; };
/** Maul in der Armatur: wulstige Lippen und Zähne, Öffnung nach +z */
const z_maul = () => { const m = M(0.4, { ao: 0.03 }), L = (a, r = 0) => [cos(a) * (0.115 + r), sin(a) * (0.058 + r) + 0.012 * cos(a * 2), 0]; m.add(K.tube(Array.from({ length: 25 }, (_, i) => { const a = i / 24 * TAU; return [...L(a), 0.017 + 0.007 * Math.abs(sin(a)) + 0.002 * sin(i * 2.6)]; }), 9, { n: 2 }), { tone: T.mid, gloss: 0.7 });
  m.add(K.ball([0.11, 0.055, 0.012], 18), { tone: T.ink, line: 0 }, [0, 0, -0.008]); for (let i = 0; i < 11; i++) { const t = (i - 5) / 5;
  for (const s of [1, -1]) if ((i * 7 + s) % 6) m.add(K.lathe([[0.0085, 0], [0.007, 0.018], [0.0012, 0.032 + 0.01 * noise(i * 3, s, 1)]], 6), { tone: T.white, gloss: 0.3, line: 0.5 }, [t * 0.092, s * 0.05 * Math.sqrt(1 - t * t * 0.86), 0.004], [s > 0 ? 180 : 0, 0, t * 12 * s]);
  } for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + 0.2; m.stroke(null, [[...L(a, 0.014)].map((q, k) => k === 2 ? 0.014 : q), [...L(a + 0.03, 0.03)].map((q, k) => k === 2 ? 0.004 : q)], 0.003, st(T.mid, { n: [0, 0, 1] })); } return m; };

const Z = { z_khand: greif({ knochig: true }), z_lhand: greif({ mat: { ...leder, tone: T.paper, gloss: 0.1 }, dick: 0.0105, stulpe: T.dark, blut: true }), z_ghand: greif({ mat: { ...leder, tone: T.mid, gloss: 0.8 }, dick: 0.0118, stulpe: T.mid, blut: true }), z_aermel, z_dealer, z_mantel, z_doktor, z_richter, z_hammer, z_rolle, z_pfeife, z_mund, z_uhr, z_zeiger, z_tuer, z_kuckuck, z_haken, z_fach, z_klappe, z_maul };

export default { rz_filter, rz_pappe, rz_zwirbel, rz_flocke, rz_asche, rz_samen, rz_stummel, rz_zippo, rz_deckel, rt_fisch, rt_falter, rt_leib, rt_qualle, rt_pilz, rt_rumpf, rt_glied, ...Z };
