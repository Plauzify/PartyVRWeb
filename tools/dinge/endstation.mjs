// Modelle der Karte „Endstation“: der lebende Nachtexpress, Halle, Schuppen, Viadukt, Stellwerk und alles, was an Gleisen steht.
// Fahrzeuge schauen nach +z, Schienenoberkante auf y = 0. Namen mit ~ sind die Fassungen für die Ferne.
import { MeshoptSimplifier as S } from 'meshoptimizer';
import { Model, Form, K, V, T, KIND, noise, klecks } from '../modell/model.mjs';
import { skull } from './dinge.mjs';
const TAU = Math.PI * 2, { cos, sin, abs, max, min, PI } = Math, M = (size, o = {}) => new Model({ size, ground: true, ao: size * 0.12, ...o });
const eisen = { tone: T.coal, gloss: 0.35 }, stahl = { tone: T.dark, gloss: 0.4 }, blank = { tone: T.light, gloss: 0.6 }, holz = { tone: T.mid }, morsch = { tone: T.dark }, licht = { tone: T.white, kind: KIND.glow, line: 0.4 }, blut = { tone: T.ink, gloss: 0.8, kind: KIND.blood, line: 0 }, nacht = { tone: T.ink, line: 0 };
const st = (u, o = {}) => ({ tone: u > 0.4 ? T.ink : T.grey, under: u, ...o }), rohr = (m, a, b, r, w = eisen, seg = 6) => m.add(K.tube([[...a, r], [...b, r]], seg, { n: 0 }), w), lauf = (m, P, r, w = eisen, seg = 8) => m.add(K.tube(P.map(p => p.length > 3 ? p : [...p, r]), seg), w);
const kasten = (m, w, h, d, x, y, z, mat, rot_ = null, b = 0.02) => m.add(K.box(w, h, d, b), mat, [x, y, z], rot_ ?? [0, 0, 0]);
/** Nietreihe von a nach b */
const NIET = K.lathe([[0.03, 0], [0.022, 0.018], [0, 0.026]], 5), nieten = (m, a, b, n, r = 0.03, w = { tone: T.light, line: 0 }, dreh = [0, 0, a[0] > 0 ? -90 : 90]) => { for (let i = 0; i < n; i++) m.at(V.mix(a, b, n > 1 ? i / (n - 1) : 0.5), dreh, r / 0.03, () => m.add(NIET, w)); };
/** Spitzer Zahn an p, zeigt in Richtung r (Grad), etwas gebogen */
const zahn = (m, p, r, l, d, tone = T.white) => m.at(p, r, () => m.add(K.tube([[0, -l * 0.12, 0, d], [0, l * 0.3, d * 0.16, d * 0.86], [0, l * 0.72, d * 0.1, d * 0.48], [0, l, -d * 0.3, d * 0.05]], 6, { n: 1 }), { tone, gloss: 0.5, line: 0.7 }));
/** Bohlenwand in der xy-Ebene, Mitte unten im Ursprung, beidseitig gezeichnet */
const bohlen = (m, w, h, tone, n, d = 0.1, luecke = null) => { for (let i = 0; i < n; i++) { if (luecke?.(i)) continue; const x = -w / 2 + (i + 0.5) * w / n, q = noise(i * 3.1, w, h) * 0.5; m.add(K.box(w / n - 0.03, h * (1 + q * 0.03), d, 0.012), { tone: tone + q * 0.09 }, [x, h / 2 * (1 + q * 0.03), 0], [0, 0, q * 0.8]); } };
/** Fenster mit Rundbogen: leuchtend oder blind, mit Sprossen und Sims */
const fenster = (m, x, y, z, ry, w, h, o = {}) => m.at([x, y, z], [0, ry, 0], () => { const P = [[-w / 2, 0], [w / 2, 0], ...Array.from({ length: 7 }, (_, i) => { const a = i / 6 * PI; return [cos(a) * w / 2, h - w / 2 + sin(a) * w / 2]; })];
  m.add(K.prism(P.map(([a, b]) => [a * 1.24, b * 1.07 - 0.05]), 0.14, 0.02), { tone: o.rahmen ?? T.coal }); m.add(K.prism(P, 0.05, 0.004), o.dunkel ? nacht : { ...licht, line: 0 }, [0, 0, 0.06]);
  for (let i = 1; i < (o.n ?? 2); i++) m.add(K.box(0.045, h * 0.94, 0.05, 0.005), { tone: T.ink }, [-w / 2 + i * w / (o.n ?? 2), h * 0.47, 0.1]); for (const q of [0.33, 0.62]) m.add(K.box(w * 0.98, 0.045, 0.05, 0.005), { tone: T.ink }, [0, h * q, 0.1]); m.add(K.box(w * 1.4, 0.1, 0.28, 0.015), { tone: T.grey }, [0, -0.08, 0.08]); });
/** Mauerfugen auf einer Fläche: w × h, Mitte unten bei x, y, z, Blick nach +z */
const fugen = (m, w, h, x, y, z, tone, n, seed = 1, weg = null) => { for (let i = 0; i < n; i++) { const a = noise(i, seed, 1.3) * 0.5 * w * 0.94, b = h * (0.5 + noise(i, seed, 2.7) * 0.47); if (weg?.(a, b)) continue;
  m.stroke(null, [[x + a - 0.32, y + b, z], [x + a + 0.32, y + b, z]], 0.035, st(tone, { n: [0, 0, 1], seg: 1 })); if (i % 2) m.stroke(null, [[x + a + 0.1, y + b, z], [x + a + 0.1, y + b - 0.26, z]], 0.03, st(tone, { n: [0, 0, 1], seg: 1 })); } };
/** Vereinfachte Fassung für die Ferne: gleiche Punkte, weniger Dreiecke */
const weit = (fn, teil = 0.15) => { const w = () => ({ pack() {
  const r = fn().pack(), H = r.head, b = r.data; let o = 0; const nimm = (C, k) => { const n = k * C.BYTES_PER_ELEMENT, a = new C(b.buffer.slice(b.byteOffset + o, b.byteOffset + o + n)); o += n + (4 - n % 4) % 4; return a; }, q = nimm(Uint16Array, H.v * 3), nr = nimm(Int8Array, H.v * 4),
    hu = nimm(Int8Array, H.v * 4), co = nimm(Uint8Array, H.v * 4), ix = Uint32Array.from(nimm(H.wide ? Uint32Array : Uint16Array, H.i)), P = new Float32Array(H.v * 3), A = new Float32Array(H.v * 4);
  for (let i = 0; i < P.length; i++) P[i] = q[i] / 65535 * H.span[i % 3] + H.lo[i % 3]; for (let i = 0; i < H.v; i++) { for (let k = 0; k < 3; k++) A[i * 4 + k] = nr[i * 4 + k] / 127; A[i * 4 + 3] = co[i * 4] / 255; } const ziel = max(60, Math.round(H.i / 3 * teil)) * 3;
    let [aus] = S.simplifyWithAttributes(ix, P, 3, A, 4, [0.1, 0.1, 0.1, 0.35], null, ziel, 0.05, ['Prune']); if (aus.length > ziel * 1.3) { const [o2] = S.simplifySloppy(ix, P, 3, null, ziel, 0.05); if (o2.length > ziel * 0.4) aus = o2; }
  const map = new Map(), idx = []; for (const i of aus) { if (!map.has(i)) map.set(i, map.size); idx.push(map.get(i)); } const n = map.size, Q = new Uint16Array(n * 3), N = new Int8Array(n * 4), U = new Int8Array(n * 4), C = new Uint8Array(n * 4);
    for (const [i, j] of map) { for (let k = 0; k < 3; k++) Q[j * 3 + k] = q[i * 3 + k]; for (let k = 0; k < 4; k++) { N[j * 4 + k] = nr[i * 4 + k]; U[j * 4 + k] = hu[i * 4 + k]; C[j * 4 + k] = co[i * 4 + k]; } }
  const teile = [Q, N, U, C, new Uint16Array(idx)].map(a => { const d = Buffer.from(a.buffer); return Buffer.concat([d, Buffer.alloc((4 - d.length % 4) % 4)]); }); return { data: Buffer.concat(teile), head: { v: n, i: idx.length, wide: false, lo: H.lo, span: H.span, points: {} } }; } });
    w.toString = () => 'weit ' + teil + fn; return w; };

// --- Der Nachtexpress ---
/** Speichenrad um x, Mitte im Ursprung, Außenseite nach +x */
const radform = (m, r, n, w = stahl, dick = 0.16) => m.at([0, 0, 0], [0, 0, -90], () => { const g = r > 0.6;
  m.add(K.lathe(g ? [[r * 0.84, -dick / 2], [r * 0.99, -dick / 2], [r, dick * 0.3], [r * 0.95, dick / 2], [r * 0.84, dick / 2], [r * 0.84, -dick / 2]] : [[r * 0.8, -dick / 2], [r, -dick / 2], [r, dick / 2], [r * 0.8, dick / 2], [r * 0.8, -dick / 2]], g ? 24 : 14), { tone: T.mid, gloss: 0.6 });
  m.add(K.cyl(r * 0.2, dick * 1.3, g ? 12 : 7, 0.02), w); for (let i = 0; i < n; i++) { const a = i / n * TAU; m.add(K.tube([[cos(a) * r * 0.16, 0, sin(a) * r * 0.16, r * 0.075], [cos(a) * r * 0.88, 0, sin(a) * r * 0.88, r * 0.05]], g ? 5 : 4, { n: 0, open: true }), w); } });
const es_rad = () => { const m = new Model({ size: 1.7, ao: 0.25 }); radform(m, 0.8, 12); m.add(K.prism([[-0.55, -0.42], [0.55, -0.42], [0.36, -0.68], [0, -0.74], [-0.36, -0.68]], 0.1, 0.02), stahl, [0.03, 0, 0], [0, 90, 0]); m.add(K.cyl(0.1, 0.3, 10, 0.02), blank, [0.14, 0.34, 0], [0, 0, 90]); return m; };
const es_stange = () => { const m = new Model({ size: 4, ao: 0.2 }); m.add(K.box(0.07, 0.15, 4.0, 0.02), blank); for (const z of [-1.9, 0, 1.9]) { m.add(K.cyl(0.17, 0.11, 14, 0.02), blank, [0, 0, z], [0, 0, 90]); m.add(K.cyl(0.07, 0.17, 10, 0.01), eisen, [0, 0, z], [0, 0, 90]); } return m; };
/** Lebende Lok: ein Kessel mit Schädelgesicht. Augen, Lider, Kiefer und Räder kommen einzeln dazu */
const es_lok = () => {
  const m = M(9, { ao: 0.7 }), Y = 2.35, ruß = (p, n) => (n[1] > 0.7 ? T.dark : T.coal) + 0.05 * noise(p[0] * 1.6, p[1] * 1.6, p[2] * 1.2), kes = { tone: ruß, gloss: 0.42 };
  m.at([0, Y, 0.9], [90, 0, 0], () => m.add(K.lathe([[0, -2.7], [1.12, -2.7], [1.12, -1.1], [1.02, -0.7], [1.0, 2.9], [0, 2.9]], 30), kes)); // Kessel mit dickem Stehkessel
  for (const z of [-1.7, -0.75, 0.2, 1.15, 2.1, 3.0]) { m.at([0, Y, z], [90, 0, 0], () => m.add(K.torus(z < -0.1 ? 1.13 : 1.03, 0.035, 26, 4), { tone: T.dark, gloss: 0.5 }));
    for (let i = 0; i < 11; i++) { const a = -0.35 + i / 10 * 3.84, R = z < -0.1 ? 1.13 : 1.02; m.add(NIET, { tone: T.light, line: 0 }, [cos(a) * R, Y + sin(a) * R, z + 0.09], [0, 0, a * 57.3 - 90]); } }
  kasten(m, 1.3, 0.5, 9, 0, 0.98, -0.2, eisen, null, 0.04); for (const s of [1, -1]) { kasten(m, 0.62, 0.07, 6.3, s * 1.06, 1.5, 0.7, stahl); kasten(m, 0.05, 0.22, 6.3, s * 1.35, 1.4, 0.7, eisen); for (let i = 0; i < 4; i++) rohr(m, [s * 1.3, 1.42, -1.6 + i * 1.5], [s * 0.7, 0.95, -1.6 + i * 1.5], 0.035);
    m.at([s * 1.12, 0.82, 3.2], [90, 0, 0], () => { m.add(K.cyl(0.38, 1.25, 18, 0.05), kes); m.add(K.cyl(0.24, 1.42, 14, 0.03), blank); }); kasten(m, 0.44, 0.42, 1.0, s * 1.14, 1.3, 3.2, kes); rohr(m, [s * 1.2, 0.82, 2.6], [s * 1.2, 0.82, 1.7], 0.05, blank);
    lauf(m, [[s * 0.8, 2.9, 3.0, 0.15], [s * 1.12, 2.5, 3.1, 0.16], [s * 1.22, 1.9, 3.2, 0.16], [s * 1.18, 1.45, 3.2, 0.17]], 0, { tone: T.mid, gloss: 0.4 }, 10);
      lauf(m, [[s * 1.16, 3.0, -1.6, 0.05], [s * 1.08, 2.95, 0, 0.05], [s * 1.14, 2.7, 0.9, 0.06], [s * 1.1, 2.95, 1.7, 0.05], [s * 1.02, 2.8, 2.8, 0.05]], 0, blank); // Dampfrohre wie Adern
    for (const [z, r] of [[3.95, 0.44], [-3.4, 0.52]]) m.at([s * 0.86, r, z], [0, s > 0 ? 0 : 180, 0], () => radform(m, r, 6, eisen, 0.12)); lauf(m, [[s * 1.05, 2.55, -1.4], [s * 1.09, 2.35, 1], [s * 1.06, 2.45, 2.9]], 0.022, blank, 5); }
  // Gesicht: Schädel aus Eisen, der vorn aus dem Kessel wächst
  const f = new Form(0.16).ball([0, Y + 0.12, 3.95], [1.14, 1.2, 0.8]).ball([0, Y - 0.35, 4.3], [0.95, 0.62, 0.66]).ball([0, Y + 0.72, 4.12], [0.98, 0.56, 0.66]);
    f.mirror(q => q.tube([[0.1, Y + 0.82, 4.88, 0.13], [0.48, Y + 1.02, 4.8, 0.2], [0.98, Y + 0.84, 4.42, 0.17]]).ball([0.78, Y - 0.12, 4.52], [0.3, 0.26, 0.3]).tube([[0.84, Y - 0.2, 4.4, 0.13], [0.98, Y - 0.62, 4.1, 0.12], [0.98, Y - 0.95, 3.7, 0.13]]).ball([0.48, Y + 0.5, 4.86],
    [0.37, 0.36, 0.4], { cut: true, k: 0.08 }).cone([0.13, Y + 0.12, 5.1], [0.2, Y - 0.16, 5.0], 0.05, 0.13, { cut: true, k: 0.05 })); f.ball([0, Y + 0.2, 4.82], [0.16, 0.34, 0.2]).box([0, Y - 0.98, 4.5], [0.82, 0.36, 0.95], 0.2, { cut: true, k: 0.12 }).rough(0.03, 3);
  m.add(f, { tone: (p, n) => (n[1] > 0.5 ? T.mid : T.dark + 0.06) + 0.06 * noise(p[0] * 2, p[1] * 2, p[2] * 2), gloss: 0.35, h: 0.075, tris: 2600, err: 0.012 }); m.add(K.box(1.5, 0.7, 1.0, 0.1), nacht, [0, Y - 0.85, 4.0]);
  for (let i = 0; i < 11; i++) { const a = (i - 5) / 5, x = a * 0.82, z = 4.98 - a * a * 0.62; zahn(m, [x, Y - 0.62 + 0.04 * a * a, z], [180, -a * 38, a * 6], 0.44 - 0.1 * abs(a) + 0.09 * (i % 2), 0.092, i % 4 === 1 ? T.light : T.white);
    } m.add(K.tube([[-0.92, Y - 0.62, 4.36, 0.1], [-0.55, Y - 0.6, 4.8, 0.115], [0, Y - 0.58, 4.98, 0.12], [0.55, Y - 0.6, 4.8, 0.115], [0.92, Y - 0.62, 4.36, 0.1]], 8), { tone: T.mid, gloss: 0.6 });
  for (const s of [1, -1]) for (const [x, y, x1, y1] of [[0.34, 1.12, 0.3, 1.38], [0.62, 1.1, 0.68, 1.34], [0.2, -0.02, 0.5, -0.1], [0.26, -0.24, 0.6, -0.36]]) m.stroke(f, [[s * x, Y + y, 4.8], [s * x1, Y + y1, 4.6]], 0.04, st(T.mid));
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; m.add(K.ball(0.045, 6), blank, [cos(a) * 1.11, Y + 0.05 + sin(a) * 1.13, 3.92 + 0.05 * abs(sin(a))]); }
  klecks(m, f, [[[0.5, Y - 0.5, 4.9], 0.26], [[-0.7, Y - 0.35, 4.8], 0.2], [[0.05, Y + 1.1, 4.7], 0.17], [[-0.3, Y - 0.45, 5], 0.16]]);
  // Schornstein mit aufgerissener Krone, Dome, Glocke, Pfeifen
  m.add(K.tube([[0, 3.2, 3.05, 0.4], [0, 3.42, 3.05, 0.3], [0, 4.05, 3.02, 0.25], [0.02, 4.42, 3.0, 0.32], [0.04, 4.62, 2.98, 0.46]], 16), { tone: T.coal, gloss: 0.3 });
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; m.at([0.04 + cos(a) * 0.43, 4.62, 2.98 + sin(a) * 0.43], [0, -a * 57.3 + 90, 0], () => m.add(K.tube([[0, -0.05, 0, 0.12], [0, 0.12 + 0.1 * (i % 3), 0.05, 0.07], [0, 0.26 + 0.12 * (i % 3), 0.12, 0.01]], 5, { flat: [1, 0.3], n: 2 }), eisen));
    } m.add(K.cyl(0.36, 0.03, 16, 0), nacht, [0.04, 4.63, 2.98]); m.point('schlot', [0.04, 4.8, 2.98]);
  for (const [z, r, h] of [[1.55, 0.38, 0.62], [-0.35, 0.34, 0.5]]) m.add(K.lathe([[0, 0], [r * 1.25, 0], [r * 1.05, 0.12], [r, h * 0.6], [r * 0.7, h], [r * 0.25, h * 1.18], [0, h * 1.2]], 18), { tone: T.mid, gloss: 0.7 }, [0, 3.26, z]);
    m.at([0, 3.32, 0.6], () => { for (const s of [1, -1]) rohr(m, [s * 0.24, 0, 0], [s * 0.2, 0.52, 0], 0.03); rohr(m, [-0.22, 0.52, 0], [0.22, 0.52, 0], 0.03); m.add(K.lathe([[0, 0.5], [0.09, 0.46], [0.13, 0.28], [0.2, 0.1], [0.19, 0.08], [0, 0.14]], 14), blank); });
  for (const x of [-0.14, 0.06, 0.22]) m.add(K.lathe([[0, 0], [0.04, 0], [0.04, 0.2], [0.07, 0.24], [0.07, 0.44], [0, 0.5]], 8), blank, [x, 3.42, -1.5]);
  // Führerhaus: Wände mit Bogenfenster, gewölbtes Dach, darin der Heizer
  for (const s of [1, -1]) m.at([s * 1.32, 1.35, -3.35], [0, 90, 0], () => m.add(K.prism([[-1.1, 0], [1.2, 0], [1.2, 2.55], [-1.1, 2.55]], 0.09, 0.015, [[[-0.62, 1.2], [0.3, 1.2], [0.3, 1.82], [0.16, 2.08], [-0.16, 2.2], [-0.48, 2.08], [-0.62, 1.82]]]), kes));
    kasten(m, 2.6, 1.3, 0.1, 0, 2.1, -2.25, kes); for (const s of [1, -1]) kasten(m, 0.7, 1.3, 0.1, s * 0.97, 3.3, -2.25, kes); kasten(m, 2.7, 0.12, 2.4, 0, 1.36, -3.4, eisen);
  m.add(K.sheet((u, v) => { const a = (u - 0.5) * 2.0; return [sin(a) * 1.72, 3.5 + cos(a) * 0.72 - 0.06 * (v > 0.8 ? (v - 0.8) * 5 : 0), -2.0 - v * 2.95]; }, 12, 4, 0.08), { tone: T.ink, gloss: 0.2 });
    m.at([0.86, 3.02, -3.2], [0, 90, 0], () => { skull(m, 0.2, { fine: 11, tris: 260 }); m.add(K.cyl(0.24, 0.12, 12, 0.03), { tone: T.ink }, [0, 0.2, -0.02]);
    m.add(new Form(0.05).ball([0, -0.5, -0.05], [0.24, 0.3, 0.17]).tube([[0.2, -0.36, 0, 0.07], [0.36, -0.55, 0.16, 0.06], [0.2, -0.62, 0.36, 0.05]]), { tone: T.ink, h: 0.05, tris: 160 }); });
  for (const s of [1, -1]) { for (let i = 0; i < 3; i++) kasten(m, 0.3, 0.05, 0.5, s * 1.32, 0.45 + i * 0.35, -4.2, stahl); rohr(m, [s * 1.42, 0.7, -4.52], [s * 1.42, 3.1, -4.52], 0.025, blank);
    m.at([s * 1.375, 2.0, -3.3], [0, s * 90, 0], () => { m.add(K.box(0.8, 0.3, 0.03, 0.01), { tone: T.paper }); m.stroke(null, [[-0.16, 0.08, 0.016], [-0.1, 0.12, 0.016], [-0.1, -0.1, 0.016]], 0.05, { n: [0, 0, 1], even: true, seg: 1 });
    m.stroke(null, [[0.02, 0.1, 0.016], [0.18, 0.08, 0.016], [0.08, 0.01, 0.016], [0.2, -0.05, 0.016], [0.02, -0.1, 0.016]], 0.045, { n: [0, 0, 1], even: true, seg: 2 }); }); }
  m.point('kiefer', [0, 1.52, 3.82]); m.point('augeL', [0.47, Y + 0.5, 4.6]); m.point('augeR', [-0.47, Y + 0.5, 4.6]); return m;
};
/** Unterkiefer, zugleich Bahnräumer. Gelenk im Ursprung */
const es_lok_kiefer = () => { const m = new Model({ size: 2, ao: 0.4 }), f = new Form(0.1).tube([[-0.95, 0.02, 0.0, 0.17], [-0.92, -0.42, 0.55, 0.17], [-0.55, -0.6, 1.16, 0.17], [0, -0.64, 1.4, 0.18], [0.55, -0.6, 1.16, 0.17], [0.92, -0.42, 0.55, 0.17], [0.95, 0.02, 0.0, 0.17]]).box([0, -0.72,
  0.62], [0.7, 0.07, 0.55], 0.06); m.add(f, { tone: (p, n) => (n[1] > 0.4 ? T.mid : T.dark), gloss: 0.4, h: 0.07, tris: 900 });
  for (let i = 0; i < 9; i++) { const a = (i - 4) / 4, x = a * 0.8, z = 1.42 - a * a * 0.78; zahn(m, [x, -0.5 + 0.1 * a * a, z], [8, -a * 42, a * -8], 0.42 + 0.1 * (i % 2) - 0.1 * abs(a), 0.095, i % 3 === 2 ? T.light : T.white); }
  for (let i = 0; i < 11; i++) { const a = (i - 5) / 5; m.add(K.tube([[a * 0.78, -0.62, 1.32 - a * a * 0.7, 0.05], [a * 1.05, -1.28, 1.9 - a * a * 1.0, 0.045]], 6, { n: 0 }), eisen); } m.add(K.tube([[-1.08, -1.28, 0.88, 0.05], [-0.6, -1.3, 1.58, 0.05], [0, -1.3, 1.94, 0.05], [0.6, -1.3, 1.58, 0.05], [1.08, -1.28, 0.88, 0.05]], 6), stahl);
  const z = new Form(0.05).tube([[0, -0.42, 0.1, 0.26], [0.02, -0.34, 0.6, 0.27], [0.06, -0.38, 1.05, 0.23], [0.14, -0.52, 1.5, 0.17], [0.2, -0.8, 1.72, 0.1]], { n: 4 }); m.add(z, { tone: T.grey, gloss: 0.9, h: 0.06, tris: 420 });
    m.stroke(z, [[0.0, -0.05, 0.3], [0.03, -0.1, 0.8], [0.1, -0.2, 1.3]], 0.045, st(T.grey)); klecks(m, f, [[[0.5, -0.55, 1.3], 0.2], [[-0.35, -0.6, 1.5], 0.22], [[-0.9, -0.4, 0.7], 0.16]]); return m; };
const es_lok_auge = () => { const m = new Model({ size: 0.7, ao: 0 }); m.add(K.ball(0.34, 20), { tone: T.white, kind: KIND.glow, line: 0.5 });
  for (const [r, z, t] of [[0.17, 0.318, T.ink], [0.115, 0.334, T.mid], [0.062, 0.342, T.ink]]) m.add(K.cyl(r, 0.02, 18, 0), { tone: t, line: 0, gloss: 0.8 }, [0, 0, z], [90, 0, 0]); m.add(K.ball(0.035, 8), licht, [0.07, 0.09, 0.335]);
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.4; m.stroke(null, [[cos(a) * 0.3, sin(a) * 0.3, 0.17], [cos(a + 0.12) * 0.25, sin(a + 0.12) * 0.25, 0.24], [cos(a - 0.06) * 0.2, sin(a - 0.06) * 0.2, 0.285]], 0.014, { n: [cos(a) * 0.6, sin(a) * 0.6, 0.6], tone: T.mid, under: T.white, lift: 0.01 }); } return m; };
/** Oberlid: Halbschale, klappt um x nach vorn herunter */
const es_lok_lid = () => { const m = new Model({ size: 0.8, ao: 0.1 }); m.add(K.sheet((u, v) => { const a = (u - 0.5) * PI, b = PI * 0.5 + v * PI * 0.5 - 0.1; return [sin(a) * 0.39 * 1, sin(b) * cos(a) * 0.39, cos(b) * cos(a) * -0.39 * -1]; }, 14, 8, 0.05), { tone: T.dark, gloss: 0.4 }); return m; };
const drehgestell = (m, z, r = 0.42) => { for (const q of [-0.72, 0.72]) { for (const s of [1, -1]) m.at([s * 0.86, r, z + q], [0, s > 0 ? 0 : 180, 0], () => radform(m, r, 5, eisen, 0.12)); rohr(m, [-0.86, r, z + q], [0.86, r, z + q], 0.06);
  } for (const s of [1, -1]) { kasten(m, 0.1, 0.24, 2.1, s * 1.04, r + 0.12, z, eisen); m.add(K.cyl(0.11, 0.26, 8, 0.02), blank, [s * 1.12, r + 0.24, z]); } };
const puffer = (m, z, s0) => { for (const s of [1, -1]) { m.add(K.cyl(0.09, 0.4, 10, 0.02), stahl, [s * 0.8, 0.95, z + s0 * 0.18], [90, 0, 0]); m.add(K.cyl(0.21, 0.06, 16, 0.02), blank, [s * 0.8, 0.95, z + s0 * 0.38], [90, 0, 0]); } lauf(m, [[0, 0.95, z], [0, 0.82, z + s0 * 0.2], [0, 0.9, z + s0 * 0.42]], 0.05, stahl); };
/** Tender: Kohle, dazwischen Knochen und eine Hand */
const es_tender = () => { const m = M(5, { ao: 0.5 }), w = { tone: (p, n) => T.coal + 0.05 * noise(p[0], p[1] * 2, p[2]), gloss: 0.4 }; drehgestell(m, 1.35); drehgestell(m, -1.35); kasten(m, 2.3, 0.3, 5.0, 0, 0.98, 0, eisen); kasten(m, 2.5, 1.35, 4.9, 0, 1.75, 0, w, null, 0.05);
  for (const s of [1, -1]) { m.add(K.sheet((u, v) => [s * (1.25 + 0.22 * v * v), 2.4 + 0.42 * v, (u - 0.5) * 4.9], 6, 3, 0.05), eisen); nieten(m, [s * 1.27, 1.2, -2.3], [s * 1.27, 1.2, 2.3], 15); nieten(m, [s * 1.27, 2.3, -2.3], [s * 1.27, 2.3, 2.3], 15);
  m.at([s * 1.27, 1.75, 0.2], [0, s * 90, 0], () => { m.add(K.box(2.5, 0.62, 0.03, 0.01), { tone: T.paper }); m.at([0, 0, 0.03], () => skull(m, 0.22, { fine: 10, tris: 220 }));
  for (const q of [-1, 1]) for (let i = 0; i < 3; i++) m.stroke(null, [[q * 0.45, 0.14 - i * 0.14, 0.02], [q * 1.1, 0.14 - i * 0.14, 0.02]], 0.05, { n: [0, 0, 1], even: true, seg: 1 }); }); }
  m.add(new Form(0.14).box([0, 2.3, 0], [1.1, 0.3, 2.3], 0.2).ball([0.2, 2.6, -0.5], [0.95, 0.5, 1.3]).ball([-0.3, 2.55, 1.2], [0.75, 0.4, 0.9]).rough(0.17, 4.2), { tone: T.ink, gloss: 0.7, h: 0.12, tris: 900 }); m.at([0.35, 3.0, -0.2], [20, 40, 24], () => skull(m, 0.19, { fine: 11, tris: 240 }));
    m.at([-0.45, 2.95, -0.9], [0, 30, 0], () => { m.add(K.tube([[0, -0.2, 0, 0.055], [0.03, 0.22, 0, 0.045], [0, 0.42, 0.03, 0.05]], 7), { tone: T.paper });
    for (let i = 0; i < 4; i++) m.add(K.tube([[-0.06 + i * 0.04, 0.42, 0.03, 0.02], [-0.1 + i * 0.065, 0.58, 0.06, 0.018], [-0.1 + i * 0.07, 0.68, 0.14, 0.01]], 5, { n: 2 }), { tone: T.paper }); }); lauf(m, [[0.7, 2.86, 0.7, 0.05], [0.2, 2.98, 1.0, 0.035], [-0.2, 2.9, 1.3, 0.05]], 0, { tone: T.paper }); puffer(m, -2.45, -1); return m; };
/** Flachwagen: Hier fährt ein Wagen mit. Punkt deck: Oberkante */
const es_flachwagen = () => { const m = M(8, { ao: 0.5 }); drehgestell(m, 2.5); drehgestell(m, -2.5); kasten(m, 1.9, 0.26, 7.5, 0, 0.86, 0, eisen);
  for (let i = 0; i < 17; i++) { const q = noise(i, 3, 1); if (i !== 12) kasten(m, 2.7, 0.1, 0.42, q * 0.05, 1.04 + q * 0.012, -3.52 + i * 0.44, { tone: T.mid + q * 0.08 }, [0, q * 1.2, 0]); } for (const s of [1, -1]) { kasten(m, 0.09, 0.26, 7.5, s * 1.34, 0.92, 0, stahl);
  for (let i = 0; i < 5; i++) { const z = -3.2 + i * 1.6; if (i === 2 && s > 0) continue; kasten(m, 0.09, 0.62, 0.09, s * 1.34, 1.36, z, eisen);  } for (let i = 0; i < 4; i++) { if (i === 1 && s > 0) continue; const z = -3.2 + i * 1.6;
  m.add(K.tube([[s * 1.34, 1.64, z, 0.025], [s * 1.36, 1.4, z + 0.8, 0.025], [s * 1.34, 1.64, z + 1.6, 0.025]], 4, { n: 2 }), blank); } }
  puffer(m, 3.7, 1); puffer(m, -3.7, -1); m.point('deck', [0, 1.09, 0]); return m; };
/** Postwagen: Bretterkasten auf Rippen, offene Schiebetür mit Zähnen, dahinter Postsäcke */
const es_postwagen = () => { const m = M(8, { ao: 0.6 }); drehgestell(m, 2.6); drehgestell(m, -2.6); kasten(m, 2.2, 0.3, 7.7, 0, 0.92, 0, eisen);
  for (const s of [1, -1]) m.at([s * 1.3, 1.05, 0], [0, 90, 0], () => { bohlen(m, 7.7, 2.35, T.dark, 16, 0.08, i => i > 5 && i < 10);
  for (let i = 0; i < 7; i++) if (i !== 3) m.add(K.tube([[-3.75 + i * 1.25, -0.05, s * 0.08, 0.06], [-3.75 + i * 1.25, 1.2, s * 0.17, 0.075], [-3.75 + i * 1.25, 2.35, s * 0.05, 0.06]], 6), { tone: T.light }); kasten(m, 7.75, 0.13, 0.12, 0, 0.12, s * 0.04, eisen);
  kasten(m, 7.75, 0.13, 0.12, 0, 2.32, s * 0.04, eisen); kasten(m, 2.1, 2.2, 0.06, s * 2.2, 1.14, s * 0.12, { tone: T.mid }); for (const q of [38, -38]) kasten(m, 2.5, 0.09, 0.04, s * 2.2, 1.14, s * 0.17, eisen, [0, 0, q]);
  for (let i = 0; i < 6; i++) { zahn(m, [-0.8 + i * 0.32, 2.3, s * 0.02], [180, 0, 0], 0.32, 0.075); zahn(m, [-0.8 + i * 0.32, 0.02, s * 0.02], [0, 0, 0], 0.26, 0.07); } for (const x of [-2.6]) fenster(m, x, 0.95, s * 0.06, s > 0 ? 0 : 180, 0.6, 0.9); });
  kasten(m, 2.5, 2.2, 0.1, 0, 2.2, 3.82, { tone: T.dark }); kasten(m, 2.5, 2.2, 0.1, 0, 2.2, -3.82, { tone: T.dark }); kasten(m, 2.3, 2.1, 3.2, 0, 2.15, -2.2, nacht); kasten(m, 2.3, 2.1, 1.6, 0, 2.15, 2.9, nacht);
    m.add(K.sheet((u, v) => { const a = (u - 0.5) * 2.1; return [sin(a) * 1.72, 2.82 + cos(a) * 0.86, (v - 0.5) * 8.1]; }, 12, 4, 0.09), { tone: T.ink, gloss: 0.15 }); m.add(K.box(0.9, 0.34, 5.6, 0.05), eisen, [0, 3.78, 0]);
    for (let i = 0; i < 6; i++) for (const s of [1, -1]) kasten(m, 0.02, 0.18, 0.6, s * 0.46, 3.8, -2.3 + i * 0.92, licht);
  for (const [x, z, q] of [[0.3, 0.1, 1], [-0.4, 0.4, 0.9], [0.1, -0.4, 1.1]]) m.add(new Form(0.06).ball([x, 1.42, z], [0.42 * q, 0.4 * q, 0.38 * q]).ball([x, 1.85, z], [0.14, 0.16, 0.14]), { tone: T.light, h: 0.09, tris: 180 });
    m.at([0, 2.45, -3.9], [0, 180, 0], () => { m.add(K.torus(0.34, 0.06, 20, 7), blank, [0, 0, 0], [90, 0, 0]); lauf(m, [[0.3, 0.12, 0.04, 0.05], [0.6, 0.3, 0.04, 0.09], [0.7, 0.38, 0.04, 0.16]], 0, blank); });
    for (const s of [1, -1]) { m.add(K.cyl(0.13, 0.18, 12, 0.02), eisen, [s * 0.9, 1.35, -3.95], [90, 0, 0]); m.add(K.cyl(0.1, 0.05, 12, 0), licht, [s * 0.9, 1.35, -4.05], [90, 0, 0]); } puffer(m, 3.85, 1); puffer(m, -3.85, -1); return m; };


// --- Bahnhofshalle ---
/** Gewölbe der Halle: Halbmesser waagrecht, Kämpfer, Stich */
const HB = 13.1, HK = 6.6, HS = 9.6, bogenP = (a, d = 0) => [cos(a) * (HB - d), HK + sin(a) * (HS - d)];
/** Ein Joch: Fachwerkbogen, Pfetten, Sprossen, Reste der Scheiben, Seitenwände. 5,7 m lang */
const es_halle_joch = () => { const m = M(22, { ao: 1.6 }), n = 14, L = 5.7; for (const d of [0, 1.15]) { const P = Array.from({ length: n + 1 }, (_, i) => { const [x, y] = bogenP(i / n * PI, d); return [x, y, 0, d ? 0.1 : 0.14]; }); m.add(K.tube(P, 5, { n: 0 }), eisen); } for (let i = 0; i < n;
  i++) { const a = bogenP(i / n * PI), b = bogenP((i + 0.5) / n * PI, 1.15), c = bogenP((i + 1) / n * PI); m.add(K.tube([[...a, 0, 0.055], [...b, 0, 0.055]], 4, { n: 0, open: true }), eisen); m.add(K.tube([[...b, 0, 0.055], [...c, 0, 0.055]], 4, { n: 0, open: true }), eisen); }
  for (let i = 1; i < 10; i++) { const [x, y] = bogenP(i / 10 * PI, -0.12); m.add(K.tube([[x, y, -L / 2, 0.075], [x, y, L / 2, 0.075]], 4, { n: 0, open: true }), eisen);
    } for (const z of [-1.9, -0.95, 0.95, 1.9]) m.add(K.tube(Array.from({ length: 11 }, (_, i) => { const [x, y] = bogenP(i / 10 * PI, -0.16); return [x, y, z, 0.035]; }), 3, { n: 0, open: true }), { ...eisen, line: 0.4 });
  for (let i = 0; i < 10; i++) for (let k = 0; k < 6; k++) { const q = noise(i * 2.7, k * 3.1, 4); if (q < 0.12) continue;
    const a0 = (i + 0.04) / 10 * PI, a1 = (i + 0.96) / 10 * PI, z0 = -L / 2 + k * 0.95 + 0.04, z1 = z0 + 0.87, A = bogenP(a0, -0.2), B = bogenP(a1, -0.2), e = q > 0.42 ? 1 : 0.35 + 0.5 * q;
    m.add(K.sheet((u, v) => { const t = v * (e < 1 ? e * (0.8 + 0.5 * noise(u * 5, i, k)) : 1); return [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, z0 + (z1 - z0) * u]; }, e < 1 ? 3 : 1, 1, 0.02), { tone: T.grey + 0.1 * noise(i, k, 9), gloss: 0.9, line: 0.5 }); }
  for (const s of [1, -1]) { m.add(K.lathe([[0, 0], [0.42, 0], [0.42, 0.5], [0.26, 0.7], [0.19, 1.1], [0.17, HK - 1.2], [0.24, HK - 0.9], [0.4, HK - 0.4], [0.4, HK], [0, HK]], 9), { tone: T.mid, gloss: 0.3 }, [s * HB, 0, 0]);
    lauf(m, [[s * (HB - 0.1), HK - 1.6, 0, 0.07], [s * (HB - 0.9), HK - 0.5, 0, 0.07], [s * (HB - 1.5), HK + 0.6, 0, 0.06]], 0, eisen, 5); m.add(K.torus(0.5, 0.05, 14, 5), eisen, [s * (HB - 0.55), HK - 0.35, 0], [90, 0, 0]);
    m.at([s * (HB + 0.35), 0, 0], [0, s * -90, 0], () => { m.add(K.prism([[-L / 2, 0], [L / 2, 0], [L / 2, HK], [-L / 2, HK]], 0.4, 0.02, [[[-1.9, 1.5], [1.9, 1.5], [1.9, 4.2], [1.34, 5.4], [0, 5.95], [-1.34, 5.4], [-1.9, 4.2]]]), { tone: T.mid }); fugen(m, L, 1.4, 0, 0.05, 0.21, T.mid, 9, s);
      kasten(m, 4.3, 0.18, 0.7, 0, 1.45, 0, { tone: T.grey }); for (const x of [-0.95, 0, 0.95]) rohr(m, [x, 1.5, 0], [x, 5.7 - 0.5 * abs(x), 0], 0.05); for (const y of [2.6, 3.7, 4.7]) rohr(m, [-1.8, y, 0], [1.8, y, 0], 0.04); }); }
  return m; };
/** Portalwand: links die Straße, rechts das Gleis. Schaut nach +z, dahinter beginnt die Halle */
const torbogen = (x, w, h, n = 8) => [[x - w / 2, 0], [x + w / 2, 0], ...Array.from({ length: n + 1 }, (_, i) => { const a = i / n * PI; return [x + cos(a) * w / 2, h - w / 2 + sin(a) * w / 2]; })];
const es_halle_front = () => { const m = M(30, { ao: 1.8 }), R = [torbogen(-5.5, 7.6, 8.4), torbogen(6.1, 6.6, 7.4)], tone = T.grey,
  gie = [[-14.6, 0], [14.6, 0], [14.6, 10.6], [12.4, 10.6], [11.6, 13], [9, 15.4], [5.6, 17.4], [0, 18.6], [-5.6, 17.4], [-9, 15.4], [-11.6, 13], [-12.4, 10.6], [-14.6, 10.6]]; const innen = R.map(q => q.slice(2).reverse());
  m.add(K.prism([[-14.6, 0], [-9.3, 0], ...innen[0], [-1.7, 0], [2.8, 0], ...innen[1], [9.4, 0], ...gie.slice(1)], 1.5, 0.05), { tone });
  const loch = (a, b) => (abs(a + 5.5) < 4.9 && b < 9.6) || (abs(a - 6.1) < 4.4 && b < 8.6) || Math.hypot(a, b - 13.1) < 3.9; fugen(m, 28, 10.4, 0, 0.1, 0.76, tone, 90, 3, loch); fugen(m, 17, 6, 0, 10.4, 0.76, tone, 26, 5, (a, b) => loch(a, b + 10.4) || b > 6.6 - abs(a) * 0.5);
  for (const [x, w, h] of [[-5.5, 7.6, 8.4], [6.1, 6.6, 7.4]]) { for (let i = 0; i <= 10; i++) { const a = i / 10 * PI, r = w / 2 + 0.36; m.add(K.box(0.74, 1.02, 0.5, 0.05), { tone: i % 2 ? T.light : T.mid }, [x + cos(a) * r, h - w / 2 + sin(a) * r, 0.72], [0, 0, a * 57.3]);
    } for (const s of [1, -1]) { kasten(m, 0.8, h - w / 2, 0.55, x + s * (w / 2 + 0.38), (h - w / 2) / 2, 0.75, { tone: T.light }, null, 0.05); kasten(m, 1.1, 0.4, 0.8, x + s * (w / 2 + 0.38), h - w / 2 - 0.15, 0.75, { tone: T.mid }, null, 0.05);
    } m.at([x, h + 0.75, 1.15], [8, 0, 0], () => skull(m, 0.95, { fine: 15, tris: 520, tone: T.paper })); }
  for (const y of [9.95]) { kasten(m, 30, 0.42, 2.2, 0, y, 0.1, { tone: T.light }, null, 0.05); kasten(m, 29.4, 0.3, 1.9, 0, y - 0.4, 0.1, { tone: T.mid }, null, 0.04); for (let i = 0; i < 26; i++) kasten(m, 0.42, 0.42, 0.4, -14 + i * 1.12, y - 0.68, 0.95, { tone: T.light }, null, 0.04);
    } m.add(K.tube(gie.slice(3, 12).map(([x, y]) => [x * 1.02, y + 0.12, 0.1, 0.42]), 6, { n: 2 }), { tone: T.light });
  for (const s of [1, -1]) { kasten(m, 3.8, 15.5, 3.8, s * 14.6, 7.75, -0.2, { tone: T.mid }, null, 0.08); m.at([s * 14.6, 0, 1.72], () => fugen(m, 3.5, 15, 0, 0.2, 0, T.mid, 34, 7 + s, (a, b) => abs(a) < 0.9 && b > 8 && b < 13));
    fenster(m, s * 14.6, 8.4, 1.72, 0, 1.3, 3.8, { dunkel: s > 0, n: 3 }); fenster(m, s * 14.6, 3, 1.72, 0, 1.0, 2.6, { n: 3 }); kasten(m, 4.4, 0.5, 4.4, s * 14.6, 15.6, -0.2, { tone: T.light }, null, 0.06);
    for (const a of [-1, 1]) for (const b of [-1, 1]) m.add(K.lathe([[0, 0], [0.24, 0], [0.12, 0.3], [0.2, 0.5], [0, 1.3]], 7), eisen, [s * 14.6 + a * 1.95, 15.8, -0.2 + b * 1.95]);
    m.add(K.lathe([[0, 0], [2.95, 0], [2.4, 0.7], [1.1, 2.6], [0.35, 5.6], [0.1, 8.2], [0, 8.2]], 4), { tone: T.coal }, [s * 14.6, 15.8, -0.2], [0, 45, 0]); m.add(K.ball(0.26, 10), blank, [s * 14.6, 24, -0.2]); rohr(m, [s * 14.6, 24, -0.2], [s * 14.6, 25.4, -0.2], 0.05); }
  // Hüterin der Uhr: zwei Gerippe aus Stein lehnen an der Uhr
  m.at([0, 13.1, 0.75], () => { for (const s of [1, -1]) { const f = new Form(0.14).tube([[s * 3.9, -3.0, 0.3, 0.3], [s * 4.5, -1.6, 0.35, 0.4], [s * 4.3, 0.2, 0.4, 0.5], [s * 3.9, 1.3, 0.4, 0.42]]).tube([[s * 4.1, 1.2, 0.5, 0.2], [s * 3.4, 2.3, 0.7, 0.17],
    [s * 2.4, 2.9, 0.6, 0.14]]).tube([[s * 4.4, 0.9, 0.5, 0.2], [s * 5.4, 0.2, 0.6, 0.16], [s * 5.0, -0.9, 0.7, 0.13]]).tube([[s * 4.1, -2.8, 0.4, 0.34], [s * 5.4, -2.6, 0.7, 0.26], [s * 6.1, -3.1, 0.5, 0.2], [s * 7.2, -3.05, 0.4, 0.16]]); m.add(f, { tone: T.light, h: 0.17, tris: 620 });
    for (let i = 0; i < 4; i++) m.stroke(f, [[s * 3.7, -0.5 + i * 0.4, 0.95], [s * 4.3, -0.62 + i * 0.4, 1.0], [s * 4.8, -0.45 + i * 0.4, 0.8]], 0.07, st(T.light)); m.at([s * 3.75, 2.15, 0.75], [10, -s * 30, s * 16], () => skull(m, 0.62, { fine: 13, tris: 420, tone: T.light })); } });
  klecks(m, new Form(0).box([0, 9, 0], [15, 9, 0.75], 0.05), [[[-9.6, 9.0, 0.8], 0.7], [[1.2, 8.8, 0.8], 0.5]]); m.point('uhr', [0, 13.1, 0.95]); m.point('schild', [0, 10.9, 1.0]); return m; };
/** Hinteres Ende: Die Wand hat er vor Jahren durchgebissen */
const es_halle_heck = () => { const m = M(28, { ao: 1.4 }), aus = [[-14, 0], [14, 0], ...Array.from({ length: 13 }, (_, i) => { const [x, y] = bogenP(i / 12 * PI, -0.6); return [x, y]; })], n = 34,
  loch = Array.from({ length: n + 1 }, (_, i) => { const a = i / n * PI, r = 1 + 0.09 * (i % 2 ? 1 : -1) + 0.05 * noise(i, 3, 7); return [-0.6 + cos(a) * 11.3 * r, max(0.05, sin(a) * 11.6 * r)]; });
  m.add(K.prism([...aus.slice(0, 1), loch[n], ...loch.slice().reverse().slice(1), ...aus.slice(1)], 0.9, 0.06), { tone: T.mid });
  for (let i = 1; i < n; i += 2) { const [x, y] = loch[i]; m.add(K.box(0.9, 0.42, 0.95, 0.05), { tone: i % 4 === 1 ? T.light : T.grey }, [x * 1.02, y * 1.02, 0.03 * (i % 3)], [0, 0, i / n * 180]);
  } for (const [x, y, r] of [[-12.4, 0.3, 0.9], [-11.2, 0.2, 0.5], [12.6, 0.3, 1.0], [11.4, 0.15, 0.55], [12.0, 0.9, 0.5]]) m.add(new Form(0.05).box([x, y, 0.8], [r * 0.7, r * 0.45, r * 0.6], 0.06, { rot: [20 * r, 40 * x, 14] }).rough(0.05, 3), { tone: T.grey, h: 0.2, tris: 120 }); return m; };
/** Zifferblatt. Die Mitte bleibt frei für das Auge */
const es_uhr = () => { const m = new Model({ size: 7, ao: 0.6 }); m.at([0, 0, 0], [90, 0, 0], () => { m.add(K.lathe([[3.0, -0.35], [3.75, -0.35], [3.75, 0.1], [3.5, 0.32], [3.2, 0.32], [3.0, 0.12], [3.0, -0.35]], 40), { tone: T.coal, gloss: 0.5 });
  m.add(K.cyl(3.05, 0.1, 40, 0.01), { tone: T.white, kind: KIND.glow, line: 0 }, [0, -0.02, 0]); });
  for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, g = i % 5 === 0; if (!g) m.stroke(null, [[sin(a) * 2.72, cos(a) * 2.72, 0.05], [sin(a) * 2.9, cos(a) * 2.9, 0.05]], 0.05, { n: [0, 0, 1], even: true, seg: 1, under: T.white });
  else { m.at([sin(a) * 2.36, cos(a) * 2.36, 0.05], [0, 0, -a * 57.3], () => { const k = i / 5 || 12, q = [k >= 10 ? 1 : 0, k % 10]; void q;
  for (let e = 0; e < (k % 3 ? 1 : 2); e++) m.stroke(null, [[(e - (k % 3 ? 0 : 0.5)) * 0.24, -0.3, 0], [(e - (k % 3 ? 0 : 0.5)) * 0.24, 0.42, 0]], k % 3 ? 0.13 : 0.15, { n: [0, 0, 1], even: true, seg: 1, under: T.white }); }); } } m.add(K.torus(1.0, 0.13, 28, 6), { tone: T.coal, gloss: 0.6 },
  [0, 0, 0.12], [90, 0, 0]); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; m.add(K.ball(0.13, 7), blank, [cos(a) * 3.48, sin(a) * 3.48, 0.32]);
  } for (const [a, b, c] of [[1.9, -1.4, 0.9], [-2.3, 0.4, 0.6]]) m.stroke(null, [[a, b, 0.05], [a * 0.8, b * 0.7 + 0.1, 0.05], [a * 0.72, b * 0.3, 0.05], [a * 0.5 + 0.1, b * 0.2 + 0.2 * c, 0.05]], 0.045, { n: [0, 0, 1], under: T.white }); return m; };
const zeiger = (l, w) => () => { const m = new Model({ size: l, ao: 0 }); m.add(K.prism([[-w * 0.5, 0.75], [w * 0.5, 0.75], [w, l * 0.62], [w * 2.1, l * 0.7], [0, l], [-w * 2.1, l * 0.7], [-w, l * 0.62]], 0.09, 0.02), { tone: T.ink, gloss: 0.4 });
  m.add(K.prism([[-w * 0.7, -0.75], [w * 0.7, -0.75], [w * 1.6, -1.3], [-w * 1.6, -1.3]], 0.09, 0.02), { tone: T.ink }); return m; }, es_zeiger_g = zeiger(2.7, 0.13), es_zeiger_k = zeiger(1.95, 0.17);
/** Bahnsteig, 5,7 m lang, 3 m breit, Oberkante 0,85 m, unten Mauer mit Nischen */
const es_bahnsteig = () => { const m = M(6, { ao: 0.6 }), L = 5.7; kasten(m, 2.8, 0.7, L, 0, 0.35, 0, { tone: T.mid });
  for (let i = 0; i < 4; i++) for (const s of [1, -1]) kasten(m, 1.52, 0.17, L / 4 - 0.02, s * 0.77, 0.79 + 0.015 * noise(i, s, 3), -L / 2 + (i + 0.5) * L / 4, { tone: T.light + 0.05 * noise(i, s, 1) }, [0, 0, 0.6 * noise(i, s, 5)]);
  for (const s of [1, -1]) { m.stroke(null, [[s * 1.3, 0.885, -L / 2 + 0.05], [s * 1.3, 0.885, L / 2 - 0.05]], 0.13, { n: [0, 1, 0], even: true, seg: 1, tone: T.white, under: T.ink, lift: 0.004 });
  for (let i = 0; i < 3; i++) m.add(K.box(0.03, 0.42, 1.2, 0.005), nacht, [s * 1.4, 0.34, -1.9 + i * 1.9]); } m.stroke(null, [[-0.9, 0.885, 1.2], [-0.2, 0.885, 0.8], [0.1, 0.885, -0.1], [0.8, 0.885, -0.4]], 0.05, { n: [0, 1, 0], under: T.light }); return m; };
/** Dach über dem Bahnsteig: zwei Säulen, Schmetterlingsdach mit fehlenden Brettern */
const es_dach = () => { const m = M(6, { ao: 0.8 }), L = 5.9; for (const z of [-1.7, 1.7]) { m.add(K.lathe([[0, 0], [0.26, 0], [0.24, 0.35], [0.12, 0.5], [0.1, 2.4], [0.16, 2.6], [0.1, 2.75], [0, 2.75]], 9), { tone: T.mid, gloss: 0.4 }, [0, 0, z]);
  for (const s of [1, -1]) { lauf(m, [[0, 2.2, z, 0.06], [s * 0.7, 2.75, z, 0.055], [s * 1.7, 3.1, z, 0.05]], 0, eisen, 5); rohr(m, [0, 2.7, z], [s * 1.95, 3.22, z], 0.06, eisen, 5); m.add(K.torus(0.24, 0.035, 12, 4), eisen, [s * 0.45, 2.62, z], [90, 0, 0]);
  } } for (const s of [1, -1]) for (let i = 0; i < 9; i++) { if (noise(i, s, 6) > 0.38) continue; m.add(K.box(2.05, 0.06, L / 9 - 0.03, 0.01), { tone: T.dark + 0.06 * noise(i, s, 2) }, [s * 1.0, 3.02 + 0.02 * noise(i, s, 8), -L / 2 + (i + 0.5) * L / 9], [0, 0, s * 15]);
  } for (const s of [1, -1]) { rohr(m, [s * 1.98, 3.26, -L / 2], [s * 1.98, 3.26, L / 2], 0.05, eisen, 5);
  for (let i = 0; i < 8; i++) if ((i * 5 + (s > 0 ? 1 : 0)) % 4) m.add(K.prism([[-0.3, 0], [0.3, 0], [0.2, -0.24], [0, -0.42], [-0.2, -0.24]], 0.04, 0.008), { tone: T.light }, [s * 2.0, 3.2, -L / 2 + 0.42 + i * 0.72], [0, 90, 0]);
  } m.add(K.lathe([[0, 0], [0.26, -0.02], [0.3, -0.12], [0.08, -0.26], [0, -0.26]], 12), licht, [0, 2.66, 0]); rohr(m, [0, 2.7, -1.7], [0, 2.7, 1.7], 0.04); return m; };

// --- Betriebswerk ---
/** Ein Stand des Rundschuppens, 26 Grad breit, Mitte der Drehscheibe im Ursprung, Stand nach +z. offen: Die Straße führt hindurch */
const stand = offen => () => { const m = M(20, { ao: 1.4 }), g = 13 * PI / 180, ecke = (r, s) => [s * Math.tan(g) * r, r], pf = (r, s, h, w = 0.42) => { const [x, z] = ecke(r, s); kasten(m, w, h, w, x, h / 2, z, { tone: T.dark }, [0, s * 13, 0]); };
  for (const s of [1, -1]) { pf(14, s, 6.6, 0.55); pf(20, s, 8.4); pf(27, s, 5.6, 0.5); const [x0, z0] = ecke(14, s), [x1, z1] = ecke(27, s); rohr(m, [x0, 6.5, z0], [ecke(19, s)[0], 8.6, 19], 0.13, eisen, 5); rohr(m, [ecke(19, s)[0], 8.6, 19], [x1, 5.6, z1], 0.13, eisen, 5);
  rohr(m, [ecke(16, s)[0], 5, 16], [ecke(19, s)[0], 8.4, 19], 0.07, eisen, 4); rohr(m, [ecke(23, s)[0], 4.6, 23], [ecke(20, s)[0], 8.1, 20], 0.07, eisen, 4); }
  const dach = (r0, y0, r1, y1, n, seed) => { for (let i = 0; i < n; i++) { if (noise(i, seed, 5) > 0.44) continue; const u0 = i / n * 2 - 1, u1 = (i + 1) / n * 2 - 1;
    m.add(K.sheet((u, v) => { const r = r0 + (r1 - r0) * v, t = Math.tan(g) * r * 1.02; return [(u0 + (u1 - u0) * u * 0.97) * t, y0 + (y1 - y0) * v + 0.05 * noise(i, seed, 1), r]; }, 1, 2, 0.09), { tone: T.coal + 0.05 * noise(i, seed, 2) }); } }; dach(13.4, 6.5, 19, 8.85, 7, 1); dach(19, 8.85, 27.5, 5.5, 9, 2);
  m.at([0, 0, 18], () => { m.add(K.lathe([[0.9, 6.6], [0.45, 8.3], [0.36, 11.2], [0.55, 11.5], [0.55, 11.9], [0.3, 11.9], [0.3, 8.4], [0.8, 6.6]], 12), eisen); m.add(K.lathe([[0, 12.7], [0.75, 12.2], [0.7, 12.1], [0, 12.4]], 10), eisen);
    for (let i = 0; i < 3; i++) rohr(m, [cos(i * 2.1) * 0.5, 11.8, sin(i * 2.1) * 0.5], [cos(i * 2.1) * 0.5, 12.3, sin(i * 2.1) * 0.5], 0.03); });
  const b = Math.tan(g) * 14; m.at([0, 0, 14], [0, 180, 0], () => { const w = b * 2 - 0.4, h = 5.9;
    m.add(K.prism([[-b, 0], [-b + 0.25, 0], [-b + 0.25, 3.4], ...Array.from({ length: 7 }, (_, i) => { const a = PI - i / 6 * PI; return [cos(a) * w / 2 * 0.97, 3.4 + sin(a) * 1.9]; }), [b - 0.25, 3.4], [b - 0.25, 0], [b, 0], [b, 6.6], [-b, 6.6]], 0.45, 0.04), { tone: T.mid }); void h;
    m.at([0, 5.95, 0.24], () => { m.add(K.cyl(0.42, 0.1, 18, 0.02), { tone: T.paper }, [0, 0, 0], [90, 0, 0]); skull(m, 0.24, { fine: 10, tris: 220 }); });
    for (const s of [1, -1]) m.at([s * (b - 0.2), 0, 0.25], [0, s * (offen ? 82 : 62), 0], () => { m.at([-s * 1.35, 0, 0], () => { bohlen(m, 2.6, 4.4, T.dark, 7, 0.12, i => !offen && s > 0 && i === 3); for (const y of [0.6, 2.2, 3.8]) kasten(m, 2.6, 0.2, 0.18, 0, y, 0.02, eisen);
    kasten(m, 3.0, 0.14, 0.16, 0, 2.2, 0.04, eisen, [0, 0, s * 48]); }); }); });
  const B2 = Math.tan(g) * 27; m.at([0, 0, 27], () => { if (offen) { for (const s of [1, -1]) kasten(m, B2 - 3.9, 5.4, 0.45, s * (B2 + 3.9) / 2, 2.7, 0, { tone: T.mid }, null, 0.05); kasten(m, 8, 1.0, 0.45, 0, 5.1, 0, { tone: T.mid }, null, 0.05);
    for (let i = 0; i < 9; i++) kasten(m, 0.5, 0.24, 0.55, (i % 2 ? 1 : -1) * 3.95, 0.4 + i * 0.5, 0, { tone: T.grey }, null, 0.04); } else { m.add(K.prism([[-B2, 0], [B2, 0], [B2, 5.5], [-B2, 5.5]], 0.45, 0.05), { tone: T.mid });
    for (const x of [-3.6, 0, 3.6]) fenster(m, x, 1.6, -0.2, 180, 1.7, 3.1, { dunkel: x === 0, n: 4 }); fugen(m, B2 * 2, 5, 0, 0.1, 0.24, T.mid, 24, 4); } });
  if (!offen) { for (const s of [1, -1]) kasten(m, 0.12, 0.14, 12, s * 0.95, 0.1, 20.5, stahl);
    m.at([0, 0, 17.6], [0, 180, 0], () => { m.at([0, 2.2, 0], [90, 0, 0], () => m.add(K.lathe([[0, -8], [1.05, -8], [1.05, 0.6], [0.7, 0.95], [0, 1.0]], 18), { tone: T.ink, gloss: 0.4 })); kasten(m, 2.2, 0.5, 8.4, 0, 0.95, -3.6, nacht); }); m.point('augen', [0, 2.6, 16.6]); } return m; },
    es_schuppen_box = stand(false), es_schuppen_tor = stand(true);
/** Seitenwand am Ende des Rundschuppens, von r = 14 bis 27 nach +z */
const es_schuppen_wand = () => { const m = M(14, { ao: 1 }); m.at([0, 0, 20.5], [0, 90, 0], () => { m.add(K.prism([[-6.5, 0], [6.5, 0], [6.5, 6.5], [1.5, 8.7], [-6.5, 5.5]], 0.45, 0.05), { tone: T.mid });
  for (const s of [1, -1]) m.at([0, 0, 0], [0, s > 0 ? 0 : 180, 0], () => { fugen(m, 12.4, 5.2, 0, 0.1, 0.24, T.mid, 34, 11 + s, (a, b) => abs(abs(a) - 3.2) < 1.2 && b > 1); for (const x of [-3.2, 3.2]) fenster(m, x, 1.6, 0.21, 0, 1.6, 3, { dunkel: x * s > 0, n: 4 }); }); }); return m; };
const es_drehscheibe = () => { const m = new Model({ size: 9, ao: 0.4 }), R = 4.72; m.add(K.lathe([[0, -0.4], [R, -0.4], [R, 0], [R - 0.3, 0.05], [0, 0.05]], 44), { tone: T.dark });
  for (let i = 0; i < 25; i++) { const x = -R + 0.45 + i * 0.355, h = Math.sqrt(max(0, (R - 0.32) ** 2 - x * x)); if (abs(x) < 2.0) m.add(K.box(0.325, 0.05, h * 2, 0.01), { tone: T.mid + 0.09 * noise(i, 2, 2) }, [x, 0.06, 0]);
  } for (const s of [1, -1]) { m.add(K.box(0.12, 0.13, R * 1.94, 0.02), { tone: T.grey, gloss: 0.6 }, [s * 0.95, 0.13, 0]);
  for (let i = 0; i < 7; i++) m.add(K.box(0.05, 0.02, 0.9, 0.004), { tone: T.grey, gloss: 0.5 }, [s * (2.4 + (i % 2) * 0.6), 0.06, -2.7 + i * 0.9], [0, s * 45 * (i % 2 ? 1 : -1), 0]); } for (let i = 0; i < 28; i++) { const a = i / 28 * TAU;
  m.add(NIET, { tone: T.light, line: 0 }, [cos(a) * (R - 0.16), 0.045, sin(a) * (R - 0.16)]); } m.add(K.prism([[-0.55, -1.2], [0.55, -1.2], [0.55, 0.5], [1.15, 0.5], [0, 1.9], [-1.15, 0.5], [-0.55, 0.5]], 0.03, 0.005), { tone: T.white, line: 0.6 }, [0, 0.105, 2.2], [90, 0, 0]); return m; };
const es_grube = () => { const m = M(11, { ao: 0.4 }); m.add(K.lathe([[4.78, -0.5], [5.3, -0.5], [5.3, 0.02], [4.78, 0.02], [4.78, -0.5]], 44), { tone: T.light });
  for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; m.stroke(null, [[cos(a) * 4.8, 0.022, sin(a) * 4.8], [cos(a) * 5.28, 0.022, sin(a) * 5.28]], 0.04, { n: [0, 1, 0], even: true, seg: 1, under: T.light }); } return m; };
/** Riesige Eisenhand, zeigt nach +z. Hängt über der Drehscheibe */
const es_zeigehand = () => { const m = new Model({ size: 4, ao: 0.5 }), f = new Form(0.1).box([0, 0, 0.1], [0.46, 0.2, 0.6],
  0.16).tube([[0, 0, -0.4, 0.3], [0, 0.03, -1.0, 0.27], [0, 0.05, -1.6, 0.32]]).tube([[0.26, 0.02, 0.6, 0.16], [0.28, 0.06, 1.2, 0.14], [0.28, 0.04, 1.75, 0.12], [0.28, 0, 2.2, 0.06]]);
  for (let i = 0; i < 3; i++) f.tube([[0.02 - i * 0.22, 0.02, 0.6, 0.14], [0.0 - i * 0.23, 0.0, 1.0, 0.135], [0.0 - i * 0.22, -0.26, 1.02, 0.12], [0.02 - i * 0.2, -0.36, 0.62, 0.09]]); f.tube([[0.42, -0.04, 0.0, 0.16], [0.62, -0.2, 0.36, 0.13], [0.42, -0.3, 0.7, 0.1]]);
  m.add(f, { tone: T.light, gloss: 0.4, h: 0.07, tris: 1300 }); for (const z of [1.2, 1.72]) m.add(K.torus(0.15, 0.03, 12, 5), eisen, [0.28, 0.05, z], [90, 0, 0]); m.at([0, 0.05, -1.7], [90, 0, 0], () => m.add(K.lathe([[0.3, -0.5], [0.46, -0.45], [0.42, 0.3], [0.3, 0.36]], 14), eisen));
  for (const y of [0.4, 0.9, 1.4]) m.add(K.torus(0.13, 0.04, 10, 5), eisen, [0, y - 0.1, -0.2], [90, y * 100, 0]); rohr(m, [0, 0.1, -0.2], [0, 1.6, -0.2], 0.05); return m; };
/** Mast mit Ausleger, trägt die Zeigehand 8 m vor sich (+z) */
const es_mast = () => { const m = M(9, { ao: 0.6 }); kasten(m, 1.1, 0.5, 1.1, 0, 0.25, 0, { tone: T.mid }, null, 0.05); for (const x of [-0.3, 0.3]) for (const z of [-0.3, 0.3]) rohr(m, [x, 0.4, z], [x * 0.5, 7.2, z * 0.5], 0.06, eisen, 5);
  for (let i = 0; i < 7; i++) for (const s of [1, -1]) { const y = 0.7 + i * 0.92, k = 0.29 - i * 0.02; rohr(m, [-k, y, s * k], [k, y + 0.9, s * k], 0.03, eisen, 4); rohr(m, [s * k, y, -k], [s * k, y + 0.9, k], 0.03, eisen, 4); } rohr(m, [0, 7.1, -1.6], [0, 7.1, 7.4], 0.1);
  rohr(m, [0, 8.3, 0], [0, 7.2, 7.3], 0.05); rohr(m, [0, 7.1, 0], [0, 8.3, 0], 0.07); rohr(m, [0, 8.3, 0], [0, 7.15, -1.5], 0.05); kasten(m, 0.8, 0.8, 0.8, 0, 6.6, -1.6, { tone: T.ink }, null, 0.05); m.at([0, 8.6, 0], () => skull(m, 0.3, { fine: 10, tris: 220 })); return m; };
/** Bekohlung: Turm mit Schlund über dem Gleis (Gleis längs z, frei 3,6 m breit und 5,6 m hoch) */
const es_bekohlung = () => { const m = M(16, { ao: 1.4 }); for (const x of [-2.9, 2.9]) for (const z of [-3.2, 3.2]) { kasten(m, 0.5, 6.4, 0.5, x, 3.2, z, { tone: T.dark }, null, 0.04); kasten(m, 0.9, 0.5, 0.9, x, 0.25, z, { tone: T.mid }, null, 0.05);
  } for (const x of [-2.9, 2.9]) for (const q of [1, -1]) rohr(m, [x, 0.6, q * 3.2], [x, 6.2, -q * 3.2], 0.09, eisen, 5); for (const z of [-3.2, 3.2]) kasten(m, 6.4, 0.5, 0.5, 0, 6.3, z, eisen);
  m.at([0, 6.3, 0], () => { m.add(K.lathe([[0, 0], [1.4, 0], [1.6, 0.4], [4.6, 2.6], [4.7, 6.2], [0, 6.2]], 4), { tone: T.dark }, [0, 0, 0], [0, 45, 0]);
    for (const [ry, w] of [[0, 1], [90, 1], [180, 1], [270, 1]]) m.at([0, 0, 0], [0, ry, 0], () => { for (let i = 0; i < 8; i++) m.stroke(null, [[-3.0 + i * 0.86, 2.7, 3.31], [-3.0 + i * 0.86, 6.1, 3.33]], 0.05, st(T.dark, { n: [0, 0, 1], even: true, seg: 1 }));
    kasten(m, 6.9 * w, 0.24, 0.2, 0, 4.3, 3.34, eisen); kasten(m, 6.9 * w, 0.24, 0.2, 0, 2.75, 3.3, eisen); }); });
  // Schlund: Lefzen und Zähne, daraus hängt die Kohle
  const f = new Form(0.12).torus?.([0, 5.9, 0], 1.25, 0.3) ?? new Form(0.12).tube(Array.from({ length: 13 }, (_, i) => { const a = i / 12 * TAU; return [cos(a) * 1.25, 5.95, sin(a) * 1.25, 0.3]; })); m.add(f, { tone: T.mid, gloss: 0.5, h: 0.14, tris: 420 });
    for (let i = 0; i < 11; i++) { const a = i / 11 * TAU; zahn(m, [cos(a) * 1.12, 5.82, sin(a) * 1.12], [180, -a * 57.3, 0], 0.62 + 0.16 * (i % 2), 0.13); } m.add(K.cyl(1.05, 0.3, 14, 0.03), nacht, [0, 6.05, 0]);
  m.add(K.box(6.4, 3.0, 4.6, 0.05), { tone: T.mid }, [0, 14, 0]); m.add(K.prism([[-3.8, 0], [3.8, 0], [0, 2.7]], 5.4, 0.05), { tone: T.coal }, [0, 15.5, 0]);
    for (const s of [1, -1]) m.at([0, 12.5, s * 2.3], [0, s > 0 ? 0 : 180, 0], () => { fenster(m, -1.7, 0.7, 0, 0, 1.1, 1.8); fenster(m, 1.7, 0.7, 0, 0, 1.1, 1.8, { dunkel: true }); for (let i = 0; i < 9; i++) m.stroke(null, [[-3.1 + i * 0.77, 0.06, 0.01], [-3.1 + i * 0.77, 2.9, 0.01]], 0.035, st(T.mid, { n: [0, 0, 1], seg: 1 })); });
  // Schrägaufzug und Leiter
  for (const x of [-0.7, 0.7]) rohr(m, [x + 4.6, 0.2, 9.5], [x + 3.2, 13.2, 1.6], 0.13, eisen, 5);
    for (let i = 0; i < 9; i++) { const t = (i + 0.5) / 9; rohr(m, [3.9 - 1.4 * t, 0.2 + 13 * t, 9.5 - 7.9 * t], [5.3 - 1.4 * t, 0.2 + 13 * t, 9.5 - 7.9 * t], 0.06, eisen, 4); } for (const s of [1, -1]) rohr(m, [-3.4, 0.3, s * 0.25], [-3.6, 12.6, s * 0.25], 0.045, eisen, 4);
    for (let i = 0; i < 20; i++) rohr(m, [-3.42, 0.7 + i * 0.6, -0.25], [-3.42, 0.7 + i * 0.6, 0.25], 0.03, eisen, 4); m.add(new Form(0.06).ball([-4.6, 0.1, 1.4], [1.5, 0.8, 2.0]).ball([-4.9, 0.1, -1.6], [1.4, 1.0, 1.7]).rough(0.16, 3.4), { tone: T.ink, gloss: 0.7, h: 0.2, tris: 320 }); return m; };
const es_kohlenberg = () => { const m = M(8, { ao: 0.8 }); m.add(new Form(0.4).ball([0, -0.3, 0], [4.2, 2.9, 3.4]).ball([2.4, -0.3, 0.9], [2.6, 1.8, 2.4]).ball([-2.2, -0.3, -0.7], [2.6, 2.0, 2.3]).rough(0.3, 2.2).box([0, -3, 0], [9, 3, 9], 0, { cut: true, k: 0.05 }),
  { tone: (p, n) => (n[1] > 0.7 ? T.coal : T.ink), gloss: 0.7, h: 0.22, tris: 1300 }); for (const [x, y, z, r, k] of [[1.6, 1.7, 2.2, 30, 1.2], [-2.8, 1.1, 1.6, -40, 1], [0.4, 2.5, 0.6, 10, 1.1]]) m.at([x, y, z], [16, r, r * 0.4], k,
  () => { m.add(K.tube([[0, -0.5, 0, 0.08], [0.02, 0.1, 0, 0.065], [0, 0.4, 0.02, 0.06], [0, 0.52, 0.03, 0.09]], 7), { tone: T.light });
  for (let i = 0; i < 5; i++) { const a = -0.8 + i * 0.4; m.add(K.tube([[sin(a) * 0.07, 0.52, 0.03, 0.028], [sin(a) * 0.17, 0.52 + cos(a) * 0.17, 0.06, 0.024], [sin(a) * 0.2, 0.52 + cos(a) * 0.26, 0.17, 0.012]], 5, { n: 2 }), { tone: T.light }); } });
  m.at([-0.9, 2.2, 1.6], [70, 20, 30], () => { rohr(m, [0, 0, 0], [0, 1.7, 0], 0.04, holz); m.add(K.sheet((u, v) => [(u - 0.5) * 0.44, -0.55 * v, 0.09 * sin(u * PI)], 5, 3, 0.03), blank); }); return m; };
/** Kesselofen mit Gesicht: offenes Maul, darin Glut */
const es_ofen = () => { const m = M(4, { ao: 0.6 }); m.add(K.lathe([[0, 0], [1.55, 0], [1.6, 0.25], [1.4, 0.45], [1.45, 2.4], [1.2, 3.1], [0.6, 3.5], [0.42, 3.7], [0.4, 5.0], [0.55, 5.1], [0.55, 5.35], [0, 5.35]], 22), { tone: T.coal, gloss: 0.35 });
  for (const y of [0.9, 1.9, 2.7]) m.add(K.torus(y > 2.5 ? 1.36 : 1.45, 0.05, 24, 5), stahl, [0, y, 0]);
  m.at([0, 1.35, 1.32], () => { const P = Array.from({ length: 14 }, (_, i) => { const a = i / 14 * TAU; return [cos(a) * 0.82, sin(a) * 0.6]; }); m.add(K.prism(P.map(([x, y]) => [x * 1.25, y * 1.28]), 0.3, 0.05), { tone: T.mid, gloss: 0.5 });
  m.add(K.prism(P, 0.05, 0.01), { ...licht, line: 0 }, [0, 0, 0.14]); m.add(new Form(0.05).ball([0, -0.4, 0.1], [0.62, 0.2, 0.2]).rough(0.1, 6), { tone: T.ink, h: 0.08, tris: 160 });
  for (let i = 0; i < 7; i++) { const a = (i - 3) / 3; zahn(m, [a * 0.66, 0.56 - 0.24 * a * a, 0.2], [180, 0, a * 16], 0.36, 0.09); if (i % 2) zahn(m, [a * 0.62, -0.56 + 0.22 * a * a, 0.2], [0, 0, 0], 0.26, 0.08); } });
  for (const s of [1, -1]) { m.at([s * 0.55, 2.45, 1.16], [-14, s * 22, 0], () => { m.add(K.torus(0.27, 0.07, 16, 6), stahl, [0, 0, 0], [90, 0, 0]); m.add(K.ball(0.23, 12), licht); m.add(K.cyl(0.08, 0.03, 10, 0), nacht, [0, 0, 0.22], [90, 0, 0]);
  m.add(K.sheet((u, v) => [(u - 0.5) * 0.66, 0.05 + 0.3 * v + s * (u - 0.5) * 0.2, 0.16 + 0.1 * sin(v * PI)], 5, 3, 0.05), stahl); }); lauf(m, [[s * 1.3, 2.2, 0.4, 0.11], [s * 1.9, 2.5, 0.2, 0.11], [s * 1.95, 1.0, 0.1, 0.11], [s * 1.95, 0, 0.1, 0.12]], 0, stahl); } return m; };

// --- Viadukt und Steg ---
/** Ein Bogen des Viadukts: Fahrbahnunterkante auf y = 0, längs z 10 m, 6,3 m breit */
const es_bogen = () => { const m = new Model({ size: 14, ao: 1.6 }), H = 12, P = [[-5, 0], [5, 0], [5, -H], [3.75, -H], [3.75, -5.0], ...Array.from({ length: 9 }, (_, i) => { const a = (i + 1) / 10 * PI; return [cos(a) * 3.75, -5.0 + sin(a) * 3.85]; }), [-3.75, -5.0], [-3.75, -H], [-5, -H]];
  m.add(K.prism(P, 6.0, 0.06), { tone: T.grey }, [0, 0, 0], [0, 90, 0]); for (const s of [1, -1]) m.at([s * 3.02, 0, 0], [0, s * 90, 0],
  () => { for (let i = 0; i <= 12; i++) { const a = i / 12 * PI; m.add(K.box(0.62, 0.8, 0.28, 0.04), { tone: i % 2 ? T.light : T.mid }, [cos(a) * 4.05, -5.0 + sin(a) * 4.15, 0.05], [0, 0, a * 57.3]); } kasten(m, 10, 0.34, 0.5, 0, -0.2, 0.1, { tone: T.light }, null, 0.05);
  for (const q of [1, -1]) { kasten(m, 1.5, 0.4, 0.5, q * 4.5, -5.1, 0.08, { tone: T.light }, null, 0.05); m.add(K.prism([[-0.55, -H], [0.55, -H], [0.42, -5.4], [-0.42, -5.4]], 0.7, 0.05), { tone: T.mid }, [q * 5, 0, 0.1]); } for (let i = 0; i < 16;
  i++) { const q = i % 2 ? 1 : -1, y = -5.8 - (i >> 1) * 0.72; m.stroke(null, [[q * 3.95, y, 0.01], [q * 4.4, y, 0.01]], 0.05, st(T.grey, { n: [0, 0, 1], seg: 1 })); } for (let i = 0; i < 10; i++) { const q = i % 2 ? 1 : -1;
  m.stroke(null, [[q * (2.9 + 0.2 * (i % 3)), -0.8 - (i >> 1) * 0.34, 0.01], [q * (4.4 + 0.1 * (i % 3)), -0.8 - (i >> 1) * 0.34, 0.01]], 0.05, st(T.grey, { n: [0, 0, 1], seg: 1 })); } m.at([0, -0.95, 0.3], [0, 0, 0], () => skull(m, 0.42, { fine: 11, tris: 260, tone: T.light }));
  for (const q of [1, -1]) for (let i = 0; i < 7; i++) m.stroke(null, [[q * 5 - 0.46, -6 - i * 0.86, 0.47], [q * 5 + 0.46, -6 - i * 0.86, 0.47]], 0.05, st(T.mid, { n: [0, 0, 1], seg: 1 })); });
  // Fugen in der Laibung und Moderstreifen, die von oben herunterlaufen
  for (let i = 0; i < 13; i++) { const a = (i + 0.5) / 13 * PI, z = -cos(a) * 3.74, y = -5 + sin(a) * 3.84, n = [0, -sin(a), cos(a)]; m.stroke(null, [[-2.9, y, z], [2.9, y, z]], 0.05, st(T.grey, { n, seg: 2 }));
    for (const x of [-1.9, -0.4, 1.2, 2.3]) { const b = a + PI / 13; if (noise(i, x, 3) > -0.3) m.stroke(null, [[x + (i % 2) * 0.7 - 0.3, y, z], [x + (i % 2) * 0.7 - 0.3, -5 + sin(b) * 3.84, -cos(b) * 3.74]], 0.045, st(T.grey, { n, seg: 1 })); } } for (const q of [1, -1]) for (let i = 0; i < 9;
    i++) { const y = -5.4 - i * 0.74; m.stroke(null, [[-2.9, y, q * 3.74], [2.9, y, q * 3.74]], 0.05, st(T.grey, { n: [0, 0, -q], seg: 1 })); for (const x of [-1.6, 0.5, 2.1]) m.stroke(null, [[x + (i % 2) * 0.8 - 0.3, y, q * 3.74], [x + (i % 2) * 0.8 - 0.3, y - 0.74, q * 3.74]], 0.045, st(T.grey, { n: [0, 0, -q], seg: 1 })); }
  return m; };
/** Brüstungsstein für den Rand des Viadukts, 1,4 m lang (x), Innenseite nach -z */
const es_bruestung = () => { const m = M(1.4, { ao: 0.3 }); kasten(m, 1.44, 0.62, 0.34, 0, 0.3, 0.1, { tone: T.grey }, null, 0.03); kasten(m, 1.5, 0.14, 0.5, 0, 0.68, 0.1, { tone: T.light }, null, 0.03); m.add(K.prism([[-0.1, 0.12], [0.1, 0.12], [0.1, 0.5], [-0.1, 0.5]], 0.36, 0.01), nacht, [0, 0, 0.1]); return m; };
const es_gelaender = () => { const m = M(1.4, { ao: 0.2 }); rohr(m, [0, 0, 0.05], [0, 1.02, 0.05], 0.035, eisen, 6); m.add(K.ball(0.065, 7), blank, [0, 1.06, 0.05]); for (const y of [0.98, 0.18]) rohr(m, [-0.74, y, 0.05], [0.74, y, 0.05], 0.025, eisen, 4);
  for (const s of [1, -1]) m.add(K.torus(0.24, 0.018, 12, 4), eisen, [s * 0.36, 0.58, 0.05], [90, 0, 0]); return m; };
/** Stütze des Stegs, wird auf die Höhe gezogen: Oberkante y = 0, Fuß y = -1 */
const es_stegpfeiler = () => { const m = new Model({ size: 5, ao: 0.6 }); for (const x of [-1, 1]) for (const z of [-1, 1]) m.add(K.tube([[x * 2.2, 0, z * 0.5, 0.09], [x * 2.7, -1, z * 0.9, 0.11]], 5, { n: 0 }), eisen);
  for (const z of [-1, 1]) for (const q of [1, -1]) for (const [a, b] of [[0.02, 0.5], [0.5, 0.98]]) m.add(K.tube([[q * (2.2 + a * 0.5), -a, z * (0.5 + 0.4 * a), 0.04], [-q * (2.2 + b * 0.5), -b, z * (0.5 + 0.4 * b), 0.04]], 4, { n: 0, open: true }), eisen);
  for (const y of [0.01, 0.5]) for (const z of [-1, 1]) m.add(K.tube([[-2.4, -y, z * (0.5 + 0.4 * y), 0.05], [2.4, -y, z * (0.5 + 0.4 * y), 0.05]], 4, { n: 0 }), eisen); return m; };

// --- Gerippe, Bahnpersonal, Reisende ---
/** Gerippe aus Röhren. Gelenke als Punkte, Ellbogen und Knie knicken in die angegebene Richtung */
const gerippe = (m, o) => { const w = { tone: o.tone ?? T.light, gloss: 0.3, line: 0.8 }, { huefte: H, brust: B, kopf: C } = o,
  glied = (a, b, kn, r) => { const c = V.mix(a, b, 0.5).map((x, i) => x + kn[i]); m.add(K.tube([[...a, r * 1.25], [...V.mix(a, c, 0.5), r * 0.8], [...c, r * 1.3], [...V.mix(c, b, 0.5), r * 0.75], [...b, r * 1.1]], 5, { n: 1 }), w); };
  m.add(K.tube([[...H, 0.075], [...V.mix(H, B, 0.5), 0.05], [...B, 0.06], [...V.mix(B, C, 0.8), 0.045]], 6, { n: 2 }), w); m.add(K.ball(0.14, 7), w, H, [0, 0, 0]);
    for (let i = 0; i < 4; i++) { const q = V.mix(H, B, 0.42 + i * 0.19), e = 0.17 - 0.012 * abs(i - 1.5) * 2; m.add(K.tube(Array.from({ length: 7 }, (_, k) => { const a = -0.9 + k / 6 * (PI + 1.8); return [q[0] + cos(a) * e, q[1] - 0.05 * sin(a), q[2] + sin(a) * e * 0.85, 0.02]; }), 4, { n: 1 }), w); }
  m.add(K.tube([[B[0] - 0.22, B[1] + 0.02, B[2], 0.035], [B[0], B[1] + 0.05, B[2], 0.03], [B[0] + 0.22, B[1] + 0.02, B[2], 0.035]], 5, { n: 1 }), w);
    for (const s of [1, -1]) { const h = s > 0 ? o.hl : o.hr, f = s > 0 ? o.fl : o.fr; if (h) { glied([B[0] + s * 0.22, B[1], B[2]], h, o.ell ?? [s * 0.1, -0.08, -0.08], 0.032);
    for (let i = 0; i < 3; i++) m.add(K.tube([[...h, 0.022], [h[0] + (i - 1) * 0.035, h[1] - 0.05, h[2] + 0.05, 0.016], [h[0] + (i - 1) * 0.04, h[1] - 0.12, h[2] + 0.04, 0.008]], 4, { n: 1 }), w); } if (f) { glied([H[0] + s * 0.1, H[1], H[2]], f, o.knie ?? [0, 0.05, 0.16], 0.042);
    m.add(K.box(0.09, 0.05, 0.22, 0.02), w, [f[0], f[1] + 0.02, f[2] + 0.06]); } }
  m.at(C, o.kd ?? [0, 0, 0], () => { skull(m, 0.17, { fine: 11, tris: 300, tone: o.tone ?? T.paper });
    if (o.muetze) { m.at([0, 0.14, -0.01], [-8, 0, 4], () => { m.add(K.lathe([[0, 0.13], [0.2, 0.12], [0.21, 0.07], [0.165, 0.03], [0.165, -0.04], [0, -0.04]], 12), { tone: T.coal });
    m.add(K.prism([[-0.14, 0], [0.14, 0], [0.1, 0.12], [-0.1, 0.12]], 0.02, 0.005), { tone: T.ink, gloss: 0.6 }, [0, -0.02, 0.12], [68, 0, 0]); m.add(K.ball(0.03, 6), blank, [0, 0.03, 0.17]); }); } }); };
/** Schaffner, drei Meter lang. Kopf und rechter Arm kommen einzeln dazu */
const es_schaffner = () => { const m = M(3, { ao: 0.4 }), f = new Form(0.1).tube([[0.17, 0.05, 0.02, 0.1], [0.16, 0.7, 0.02, 0.1], [0.12, 1.4, 0, 0.13]]).tube([[-0.17, 0.05, -0.03, 0.1], [-0.16, 0.7, 0, 0.1], [-0.12, 1.4, 0, 0.13]]).tube([[0, 0.72, -0.03, 0.3], [0, 1.25, -0.02, 0.2],
  [0, 1.7, 0, 0.17], [0, 2.2, 0.02, 0.25], [0, 2.42, 0.02, 0.2]]).box([0, 0.5, 0.35], [0.1, 0.42, 0.24], 0.04, { cut: true, k: 0.04 }); m.add(f, { tone: (q, n) => T.coal + (n[1] > 0.6 ? 0.08 : 0), gloss: 0.12, h: 0.06, tris: 1500 });
  for (const s of [1, -1]) { m.add(new Form(0.05).ball([s * 0.17, 0.06, 0.12], [0.1, 0.07, 0.25]), { tone: T.ink, gloss: 0.7, h: 0.05, tris: 160 }); m.add(K.ball(0.1, 9), { tone: T.dark }, [s * 0.27, 2.36, 0.02]);
    for (let i = 0; i < 6; i++) m.add(K.ball(0.026, 6), blank, [s * 0.085, 1.35 + i * 0.16, 0.19 + 0.035 * sin(i * 0.6)]); for (let i = 0; i < 4; i++) m.add(K.box(0.02, 0.05, 0.16, 0.004), blank, [s * (0.21 + i * 0.035), 2.46 - i * 0.012, 0.02]);
    } m.add(K.torus(0.19, 0.022, 14, 5), blank, [0, 1.62, 0.0]); m.stroke(f, [[-0.2, 2.3, 0.3], [0, 1.95, 0.35], [0.17, 1.6, 0.3]], 0.045, { tone: T.grey, under: T.coal }); m.add(new Form(0.05).box([0.24, 1.32, 0.1], [0.06, 0.15, 0.17], 0.03, { rot: [0, 0, 6] }), { tone: T.mid, h: 0.05, tris: 180 });
  m.add(K.tube([[0.27, 2.34, 0.02, 0.085], [0.42, 1.85, -0.06, 0.07], [0.44, 1.45, 0.04, 0.062], [0.42, 1.18, 0.12, 0.05]], 8), { tone: T.coal });
    m.at([0.42, 1.1, 0.13], () => { m.add(new Form(0.03).ball([0, 0, 0], [0.05, 0.07, 0.05]).tube([[0, -0.03, 0.02, 0.022], [0.0, -0.13, 0.06, 0.016], [0, -0.2, 0.03, 0.008]]).tube([[0.03, -0.03, 0, 0.022], [0.04, -0.15, 0.03, 0.016], [0.03, -0.22, 0, 0.008]]),
    { tone: T.light, h: 0.022, tris: 220 }); m.add(K.torus(0.09, 0.012, 12, 4), eisen, [0, -0.12, 0.03], [0, 0, 90]); m.add(K.lathe([[0, -0.2], [0.09, -0.2], [0.1, -0.24], [0.07, -0.27], [0.07, -0.44], [0.1, -0.47], [0.1, -0.52], [0, -0.52]], 9), licht, [0, 0.03, 0.03]); });
    m.point('hals', [0, 2.5, 0.05]); m.point('schulter', [-0.27, 2.36, 0.04]); m.point('laterne', [0.42, 0.75, 0.16]); return m; };
const es_schaffner_kopf = () => { const m = new Model({ size: 0.8, ao: 0.1 }), f = new Form(0.05).tube([[0, -0.12, -0.02, 0.075], [0, 0.05, 0.01, 0.07], [0, 0.18, 0.03, 0.08]]).ball([0, 0.36, 0.03], [0.145, 0.19, 0.17]).ball([0, 0.16, 0.1],
  [0.1, 0.12, 0.1]).tube([[0, 0.34, 0.18, 0.04], [0, 0.25, 0.27, 0.045], [0, 0.2, 0.24, 0.03]]); for (const s of [1, -1]) f.ball([s * 0.066, 0.35, 0.18], [0.05, 0.055, 0.05], { cut: true, k: 0.03 }).ball([s * 0.1, 0.25, 0.15], [0.035, 0.05, 0.05], { cut: true, k: 0.03 });
  m.add(f, { tone: T.light, gloss: 0.15, h: 0.03, tris: 1000 }); for (const s of [1, -1]) { m.add(K.ball(0.034, 9), licht, [s * 0.062, 0.35, 0.155]); m.add(K.ball(0.011, 6), nacht, [s * 0.06, 0.348, 0.188]);
  m.add(K.sheet((u, v) => [s * (0.05 + 0.15 * v + 0.0 * u), 0.17 - 0.03 * v + 0.05 * sin(v * 3) + (u - 0.5) * 0.05 * (1 - v), 0.24 - 0.09 * v * v], 3, 7, 0.02), { tone: T.ink }); } m.stroke(f, [[-0.075, 0.1, 0.2], [0, 0.085, 0.22], [0.075, 0.1, 0.2]], 0.02, st(T.light));
  for (let i = 0; i < 6; i++) m.stroke(f, [[-0.06 + i * 0.024, 0.115, 0.21], [-0.06 + i * 0.024, 0.07, 0.21]], 0.01, st(T.light));
  m.at([0, 0.47, 0.0], [-7, 0, 5], () => { m.add(K.lathe([[0, 0.24], [0.25, 0.22], [0.27, 0.16], [0.17, 0.06], [0.17, -0.02], [0, -0.02]], 18), { tone: T.coal }); m.add(K.torus(0.172, 0.018, 18, 5), blank, [0, 0.04, 0]);
    m.add(K.sheet((u, v) => { const a = (u - 0.5) * 2.2, q = 0.16 + 0.13 * v * cos(a * 0.6); return [sin(a) * q, -0.01 - 0.07 * v, cos(a) * q]; }, 9, 3, 0.018), { tone: T.ink, gloss: 0.8 }); m.at([0, 0.13, 0.215], [-14, 0, 0], () => { m.add(K.cyl(0.05, 0.02, 12, 0.005), blank, [0, 0, 0], [90, 0, 0]); }); }); return m; };
/** Rechter Arm mit Lochzange, Schulter im Ursprung, hängt nach unten und greift nach vorn */
const es_schaffner_arm = () => { const m = new Model({ size: 1.4, ao: 0.1 }); m.add(K.tube([[0, 0, 0, 0.085], [-0.08, -0.42, 0.06, 0.072], [-0.04, -0.72, 0.28, 0.062], [0, -0.8, 0.66, 0.05]], 8), { tone: T.coal }); m.add(K.torus(0.058, 0.02, 10, 5), blank, [0, -0.8, 0.6], [90, 0, 0]);
  m.add(new Form(0.03).ball([0, -0.8, 0.74], [0.05, 0.045, 0.075]).tube([[0.03, -0.8, 0.78, 0.024], [0.05, -0.86, 0.88, 0.018], [0.01, -0.9, 0.86, 0.012]]).tube([[-0.03, -0.8, 0.78, 0.024], [-0.05, -0.86, 0.9, 0.018], [0, -0.91, 0.88, 0.012]]), { tone: T.light, h: 0.024, tris: 260 });
  for (const s of [1, -1]) { m.add(K.tube([[0, -0.86 + s * 0.05, 0.78, 0.016], [0, -0.86 + s * 0.035, 0.94, 0.018], [0, -0.86 - s * 0.03, 1.08, 0.026], [0, -0.86 - s * 0.012, 1.22, 0.02]], 6), blank);
  for (let i = 0; i < 3; i++) zahn(m, [0, -0.86 - s * 0.02, 1.1 + i * 0.05], [s > 0 ? 0 : 180, 0, 0], 0.045, 0.011); } m.add(K.cyl(0.03, 0.06, 9, 0.005), eisen, [0, -0.86, 1.02], [0, 0, 90]); m.point('zange', [0, -0.86, 1.16]); return m; };
/** Blinder Passagier: klammert sich von hinten an den Wagen */
const es_passagier = () => { const m = new Model({ size: 1.4, ao: 0.2 }), f = new Form(0.06).tube([[0, 0.05, -0.16, 0.13], [0, 0.3, -0.22, 0.15], [0, 0.55, -0.1, 0.17], [0, 0.66, 0.02, 0.09]]).ball([0, 0.78, 0.14], [0.17, 0.2, 0.19]).ball([0, 0.68, 0.24], [0.13, 0.09, 0.1]);
  for (const s of [1, -1]) f.tube([[s * 0.15, 0.56, -0.08, 0.06], [s * 0.42, 0.42, 0.02, 0.045], [s * 0.36, 0.3, 0.3, 0.04], [s * 0.33, 0.3, 0.42, 0.055]]).tube([[s * 0.1, 0.06, -0.14, 0.075], [s * 0.3, 0.12, 0.1, 0.055], [s * 0.22, -0.22, 0.12, 0.045],
  [s * 0.22, -0.28, 0.24, 0.05]]).ball([s * 0.07, 0.82, 0.3], [0.05, 0.055, 0.05], { cut: true, k: 0.03 }); f.ball([0, 0.67, 0.35], [0.1, 0.045, 0.08], { cut: true, k: 0.02 }); m.add(f, { tone: (q) => (q[1] < 0.6 && q[2] < 0.1 ? T.dark : T.light), h: 0.036, tris: 1500 });
  for (const s of [1, -1]) { m.add(K.ball(0.04, 9), licht, [s * 0.066, 0.82, 0.285]); m.add(K.ball(0.014, 6), nacht, [s * 0.064, 0.818, 0.323]);
  for (let i = 0; i < 4; i++) m.add(K.tube([[s * (0.3 + i * 0.024), 0.31, 0.44, 0.015], [s * (0.3 + i * 0.026), 0.28, 0.53, 0.013], [s * (0.3 + i * 0.026), 0.2, 0.54, 0.006]], 4, { n: 1 }), { tone: T.light }); } for (let i = 0; i < 9; i++) { const a = (i - 4) / 4;
  zahn(m, [a * 0.085, 0.7, 0.335 - 0.03 * a * a], [180, 0, 0], 0.045, 0.012); if (i % 2) zahn(m, [a * 0.08, 0.635, 0.33 - 0.03 * a * a], [0, 0, 0], 0.035, 0.011); } m.at([0, 0.95, 0.1], [-14, 0, 12], () => m.add(K.lathe([[0, 0.24], [0.12, 0.23], [0.13, 0.03], [0.21, 0.01], [0.21, -0.01], [0, -0.01]], 12), { tone: T.coal })); return m; };

// --- Stellwerk: ein Haus, das auf vier Beinen steht und jeden Zug beobachtet ---
/** Haus, Boden auf y = 0, Gesicht nach +z */
const es_stellwerk = () => { const m = new Model({ size: 11, ao: 1.1 }), W = 7, D = 5.4, H = 4.5; kasten(m, W + 1.1, 0.35, D + 0.9, 0, -0.1, 0, { tone: T.dark }, null, 0.05); for (const x of [-2.6, 0, 2.6]) kasten(m, 0.4, 0.5, D + 0.6, x, -0.5, 0, eisen, null, 0.04); kasten(m, 3.4, 1.0, 3.0, 0, -0.95, 0, eisen, null, 0.1);
  m.add(K.box(W, H, D, 0.06), { tone: T.mid }, [0, H / 2, 0]); for (let i = 0; i < 11; i++) for (const s of [1, -1]) { m.stroke(null, [[s * (W / 2 + 0.01), 0.35 + i * 0.4, -D / 2 + 0.1], [s * (W / 2 + 0.01), 0.35 + i * 0.4 + 0.03 * noise(i, s, 2), D / 2 - 0.1]], 0.035,
    st(T.mid, { n: [s, 0, 0], seg: 2 })); if (i < 3 || i > 9) m.stroke(null, [[-W / 2 + 0.1, 0.35 + i * 0.4, s * (D / 2 + 0.01)], [W / 2 - 0.1, 0.35 + i * 0.4, s * (D / 2 + 0.01)]], 0.035, st(T.mid, { n: [0, 0, s], seg: 2 }));
    } for (const x of [-1, 1]) for (const z of [-1, 1]) kasten(m, 0.34, H, 0.34, x * W / 2, H / 2, z * D / 2, { tone: T.dark }, null, 0.03);
  // Augen: zwei große Rundbogenfenster
  for (const s of [1, -1]) m.at([s * 1.62, 1.75, D / 2], [0, 0, 0], () => { m.add(K.torus(1.06, 0.17, 26, 7), { tone: T.coal, gloss: 0.4 }, [0, 0.95, 0.1], [90, 0, 0]); m.add(K.cyl(1.0, 0.08, 26, 0.01), { ...licht, line: 0 }, [0, 0.95, 0.06], [90, 0, 0]);
    for (let i = 0; i < 5; i++) { const a = 0.7 + i * 0.42; lauf(m, [[cos(a) * s * 1.2, 0.95 - sin(a) * 1.15, 0.05, 0.03], [cos(a) * s * 1.5, 0.95 - sin(a) * 1.4 - 0.15, 0.04, 0.012]], 0, { tone: T.ink }, 4); } });
  // Nase: Laterne an einem Haken, darunter der Balkon als Unterkiefer, sein Geländer sind Zähne
  m.at([0, 2.05, D / 2], () => { lauf(m, [[0, 0.7, 0, 0.09], [0, 0.75, 0.5, 0.08], [0, 0.45, 0.66, 0.05]], 0, eisen); m.add(K.lathe([[0, 0.45], [0.2, 0.38], [0.28, 0.1], [0.22, -0.2], [0.1, -0.3], [0, -0.3]], 12), { tone: T.light, gloss: 0.6 }, [0, 0, 0.66]); });
  m.add(K.prism([[-2.5, 0], [2.5, 0], [2.3, 1.25], [1.2, 1.5], [-1.2, 1.5], [-2.3, 1.25]], 0.1, 0.01), nacht, [0, 0.18, D / 2 + 0.02]);
    for (let i = 0; i < 10; i++) { const x = -2.05 + i * 0.455; zahn(m, [x, 1.52 - 0.12 * abs(x) * 0.8 + 0.06, D / 2 + 0.14], [180, 0, 3 * x], 0.52 + 0.14 * (i % 3 === 1 ? 1 : 0), 0.15); } kasten(m, 6.0, 0.2, 1.3, 0, 0.05, D / 2 + 0.7, { tone: T.dark }, null, 0.04);
    for (let i = 0; i < 11; i++) { if (i === 7) continue; const x = -2.8 + i * 0.56; zahn(m, [x, 0.12, D / 2 + 1.22], [0, 0, 4 * noise(i, 1, 1)], 0.62 + 0.12 * (i % 2), 0.13); } for (const s of [1, -1]) rohr(m, [s * 2.9, -0.05, D / 2 + 1.1], [s * 2.6, -1.0, D / 2 - 0.4], 0.07);
    m.add(new Form(0.08).tube([[0.5, 0.2, D / 2 + 0.2, 0.34], [0.55, 0.22, D / 2 + 1.1, 0.36], [0.62, -0.2, D / 2 + 1.6, 0.32], [0.62, -0.95, D / 2 + 1.62, 0.2]]), { tone: T.grey, gloss: 0.8, h: 0.13, tris: 380 });
  for (const s of [1, -1]) { fenster(m, s * (W / 2), 1.5, -0.9, s * 90, 1.2, 2.2, { dunkel: s < 0, n: 3 }); fenster(m, s * (W / 2), 1.5, 1.1, s * 90, 1.2, 2.2, { n: 3 }); } fenster(m, 0, 1.4, -D / 2, 180, 1.8, 2.4, { n: 4 }); kasten(m, 1.1, 2.3, 0.1, -2.2, 1.2, -D / 2 - 0.02, { tone: T.dark });
    lauf(m, [[-2.8, -0.2, -D / 2 - 0.3, 0.05], [-3.4, -3, -D / 2 - 0.5, 0.05], [-3.0, -5.6, -D / 2 - 0.2, 0.05]], 0); lauf(m, [[-2.2, -0.2, -D / 2 - 0.3, 0.05], [-2.8, -3, -D / 2 - 0.5, 0.05], [-2.4, -5.6, -D / 2 - 0.2, 0.05]], 0);
    for (let i = 0; i < 10; i++) { const y = -0.5 - i * 0.55, q = -2.5 - 0.6 * sin((-y) / 5.6 * PI * 0.9); rohr(m, [q - 0.3, y, -D / 2 - 0.42], [q + 0.3, y, -D / 2 - 0.42], 0.035, eisen, 4); }
  // Krummes Schieferdach
  for (const s of [1, -1]) for (let r_ = 0; r_ < 5; r_++) for (let i = 0; i < 9; i++) { if (noise(i, r_, s + 5) > 0.72) continue; const u = -4.2 + (i + 0.5 + (r_ % 2) * 0.4) * 0.93, t = r_ / 5, z = s * (3.5 - 3.3 * t), y = H - 0.15 + 3.3 * t ** 1.15;
    m.add(K.box(0.92, 0.09, 1.02, 0.02), { tone: T.coal + 0.09 * noise(i, r_, s) }, [u + 0.25 * sin(t * 3), y + 0.28, z], [s * 44, 0, 3 * noise(i, r_, 2)]); } m.add(K.tube([[-4.3, 7.75, 0, 0.16], [-1, 7.62, 0, 0.18], [2, 7.72, 0, 0.18], [4.3, 8.0, 0, 0.16]], 7), eisen);
    for (const s of [1, -1]) m.add(K.prism([[-2.75, 0], [2.75, 0], [0.1, 3.05], [-0.1, 3.05]], 0.2, 0.02), { tone: T.mid }, [s * 3.42, H - 0.05, 0], [0, 90, 0]);
    for (const s of [1, -1]) { m.at([s * 3.55, H + 1.1, 0], [0, s * 90, 0], () => { m.add(K.torus(0.42, 0.08, 16, 5), eisen, [0, 0, 0], [90, 0, 0]); m.add(K.cyl(0.4, 0.05, 16, 0.01), s > 0 ? { ...licht, line: 0 } : nacht, [0, 0, 0], [90, 0, 0]); }); }
  m.at([2.3, H + 1.5, -1.0], [4, 0, -7], () => { m.add(K.lathe([[0.42, 0], [0.36, 2.6], [0.5, 2.7], [0.5, 2.95], [0.3, 2.95], [0.28, 2.4], [0, 2.4]], 9), { tone: T.mid }); m.add(K.lathe([[0, 3.6], [0.55, 3.25], [0.5, 3.2], [0, 3.3]], 9), eisen); });
    m.at([-3.0, 7.8, 0], () => { rohr(m, [0, 0, 0], [0, 2.6, 0], 0.05); m.at([0, 2.2, 0], [0, 35, 0], () => { rohr(m, [-0.8, 0, 0], [0.8, 0, 0], 0.03, eisen, 4); m.add(K.prism([[0.7, -0.16], [1.2, 0], [0.7, 0.16]], 0.04, 0.005), eisen);
    m.add(new Form(0.03).ball([-0.05, 0.28, 0], [0.24, 0.17, 0.07]).ball([0.2, 0.45, 0], [0.11, 0.1, 0.07]).tube([[0.28, 0.45, 0, 0.04], [0.46, 0.42, 0, 0.012]]).tube([[-0.2, 0.3, 0, 0.06], [-0.55, 0.42, 0, 0.02]]), { tone: T.ink, h: 0.05, tris: 200 }); }); });
  m.point('augeL', [1.62, 2.7, D / 2 + 0.12]); m.point('augeR', [-1.62, 2.7, D / 2 + 0.12]); m.point('rauch', [1.95, 9.0, -0.8]); m.point('nase', [0, 2.1, D / 2 + 0.7]); return m; };
const es_stellwerk_lid = () => { const m = new Model({ size: 2.4, ao: 0 }); m.add(K.sheet((u, v) => { const a = u * PI, b = v * 1.35; return [cos(a) * 1.14 * cos(b * 0.35), sin(a) * 1.14 * (0.35 + 0.65 * v) + 0.0, 0.16 + 0.24 * sin(v * PI)]; }, 16, 3, 0.07), { tone: T.dark, gloss: 0.3 }); return m; };
/** Oberschenkel, 6 m, und Unterschenkel, 11,5 m, beide längs +z */
const traeger = (m, l, a, b) => { for (const x of [-1, 1]) for (const y of [-1, 1]) rohr(m, [x * a, y * a, 0], [x * b, y * b, l], 0.085, eisen, 4); const n = Math.round(l / 1.5);
  for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, r0 = a + (b - a) * t0, r1 = a + (b - a) * t1;
  for (const s of [1, -1]) { rohr(m, [-r0 * (i % 2 ? 1 : -1), s * r0, l * t0], [r1 * (i % 2 ? 1 : -1), s * r1, l * t1], 0.045, eisen, 3); rohr(m, [s * r0, -r0 * (i % 2 ? 1 : -1), l * t0], [s * r1, r1 * (i % 2 ? 1 : -1), l * t1], 0.045, eisen, 3); } } };
const es_bein_o = () => { const m = new Model({ size: 6, ao: 0.4 }); traeger(m, 6, 0.42, 0.34); for (const z of [0, 6]) { m.add(K.cyl(z ? 0.62 : 0.55, 1.1, 14, 0.06), { tone: T.dark, gloss: 0.4 }, [0, 0, z], [0, 0, 90]); m.add(K.cyl(0.26, 1.34, 10, 0.03), blank, [0, 0, z], [0, 0, 90]); } return m; };
const es_bein_u = () => { const m = new Model({ size: 11.5, ao: 0.4 }); traeger(m, 9.6, 0.34, 0.2); m.add(K.tube([[0, 0, 9.4, 0.32], [0, 0, 10.3, 0.26], [0, 0.05, 11.1, 0.14], [0, 0, 11.6, 0.03]], 8), { tone: T.dark, gloss: 0.4 });
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.5; m.add(K.tube([[cos(a) * 0.2, sin(a) * 0.2, 9.9, 0.14], [cos(a) * 0.75, sin(a) * 0.75, 10.5, 0.11], [cos(a) * 0.9, sin(a) * 0.9, 11.45, 0.03]], 6), { tone: T.dark, gloss: 0.4 });
  } lauf(m, [[0.3, 0.32, 0.3, 0.05], [0.42, 0.42, 4, 0.05], [0.24, 0.24, 9.2, 0.05]], 0, blank, 5); return m; };

// --- Signale, Schranken, Hebel ---
const es_signal = () => { const m = M(6, { ao: 0.4 }); kasten(m, 0.8, 0.35, 0.8, 0, 0.17, 0, { tone: T.mid }, null, 0.04); for (const x of [-1, 1]) for (const z of [-1, 1]) rohr(m, [x * 0.24, 0.3, z * 0.24], [x * 0.1, 5.7, z * 0.1], 0.04, eisen, 5);
  for (let i = 0; i < 8; i++) for (const s of [1, -1]) { const y = 0.5 + i * 0.64, k = 0.235 - i * 0.017, q = i % 2 ? 1 : -1; rohr(m, [-k * q, y, s * k], [k * q, y + 0.64, s * k], 0.022, eisen, 4); rohr(m, [s * k, y, k * q], [s * k, y + 0.64, -k * q], 0.022, eisen, 4);
  } m.add(K.lathe([[0, 5.65], [0.2, 5.65], [0.16, 5.85], [0.07, 5.95], [0.05, 6.3], [0, 6.5]], 9), eisen); for (const s of [1, -1]) rohr(m, [s * 0.3 - 0.3, 0.3, -0.34], [s * 0.18 - 0.18, 5.3, -0.2], 0.02, blank, 4); m.add(K.cyl(0.16, 0.3, 12, 0.02), blank, [0, 5.35, 0.1], [90, 0, 0]);
  m.at([-0.02, 4.55, 0.26], () => { m.add(K.box(0.52, 0.52, 0.34, 0.06), eisen); m.add(K.cyl(0.19, 0.1, 14, 0.01), { ...licht, line: 0 }, [0, 0, 0.17], [90, 0, 0]); m.add(K.torus(0.21, 0.04, 14, 5), eisen, [0, 0, 0.2], [90, 0, 0]); m.add(K.ball(0.07, 7), nacht, [0, 0, 0.2]); }); m.point('arm', [0, 5.35, 0.3]); return m; };
/** Signalflügel, Drehpunkt im Ursprung, zeigt nach +x: ein Knochenarm in Blech mit weisender Hand */
const es_signalarm = () => { const m = new Model({ size: 2, ao: 0 }); m.add(K.prism([[-0.35, -0.13], [1.5, -0.17], [1.5, 0.17], [-0.35, 0.13]], 0.05, 0.01), { tone: T.white }); for (const x of [0.35, 1.05]) m.add(K.box(0.26, 0.335, 0.06, 0.005), { tone: T.ink, line: 0 }, [x, 0, 0]);
  m.add(K.cyl(0.13, 0.1, 12, 0.01), blank, [0, 0, 0], [90, 0, 0]); m.add(new Form(0.03).box([1.62, 0, 0], [0.13, 0.13, 0.05],
  0.03).tube([[1.7, 0.09, 0, 0.045], [1.92, 0.1, 0, 0.04], [2.14, 0.1, 0, 0.02]]).tube([[1.68, -0.02, 0, 0.042], [1.82, -0.02, 0.03, 0.04], [1.74, -0.05, 0.08, 0.03]]).tube([[1.66, -0.1, 0, 0.04], [1.78, -0.1, 0.03, 0.036], [1.7, -0.12, 0.08, 0.028]]), { tone: T.white, h: 0.035, tris: 420 }); return m; };
const es_schrankenbock = () => { const m = M(1.8, { ao: 0.3 }); kasten(m, 0.9, 0.22, 0.9, 0, 0.11, 0, { tone: T.mid }, null, 0.03); m.add(K.prism([[-0.34, 0.2], [0.34, 0.2], [0.2, 1.25], [-0.2, 1.25]], 0.5, 0.05), eisen);
  for (const s of [1, -1]) m.add(K.cyl(0.24, 0.08, 14, 0.02), stahl, [0, 1.1, s * 0.3], [90, 0, 0]); m.add(K.cyl(0.09, 0.8, 9, 0.01), blank, [0, 1.1, 0], [90, 0, 0]); rohr(m, [0, 1.2, 0], [0, 1.95, 0], 0.05);
  m.add(K.lathe([[0, 0.34], [0.12, 0.3], [0.2, 0.12], [0.28, 0], [0.24, -0.02], [0, 0.0]], 12), { tone: T.light, gloss: 0.7 }, [0, 1.95, 0]); m.add(K.torus(0.34, 0.03, 16, 4), eisen, [0.0, 0.62, 0.34], [90, 0, 0]); return m; };
/** Schrankenbaum, Drehpunkt im Ursprung, 6,2 m nach +x: ein gestreifter Arm mit Knochenhand, hinten das Gewicht */
const es_schranke = () => { const m = new Model({ size: 6, ao: 0 }); for (let i = 0; i < 11; i++) m.add(K.tube([[-0.5 + i * 0.52, 0, 0, 0.1 - i * 0.0035], [0.02 + i * 0.52, 0, 0, 0.0965 - i * 0.0035]], 5, { n: 0, open: true }), { tone: i % 2 ? T.ink : T.white, line: 0.8 });
  kasten(m, 0.68, 0.6, 0.4, -0.95, -0.05, 0, eisen, null, 0.05);  m.at([5.3, 0, 0], () => { m.add(K.tube([[0, 0, 0, 0.075], [0.16, 0.0, 0, 0.09], [0.3, 0, 0, 0.1]], 7), { tone: T.light });
  for (let i = 0; i < 4; i++) m.add(K.tube([[0.3, 0.09 - i * 0.06, 0, 0.032], [0.55, 0.13 - i * 0.087, 0, 0.027], [0.82, 0.06 - i * 0.08, 0.05, 0.008]], 3, { n: 1 }), { tone: T.light }); }); for (let i = 0; i < 5; i++) rohr(m, [0.8 + i * 1.04, 0, 0], [0.8 + i * 1.04, -0.62, 0], 0.016, eisen, 3);
  rohr(m, [0.7, -0.62, 0], [5.0, -0.62, 0], 0.02, eisen, 4); return m; };
const es_hebelbock = () => { const m = M(2, { ao: 0.3 }); kasten(m, 1.5, 0.2, 2.0, 0, 0.1, 0, { tone: T.mid }, null, 0.03);
  for (const s of [1, -1]) { m.add(K.prism([[-0.75, 0], [0.75, 0], ...Array.from({ length: 9 }, (_, i) => { const a = i / 8 * PI; return [cos(a) * 0.75, 0.42 + sin(a) * 0.62]; })], 0.08, 0.015), eisen, [s * 0.24, 0.2, 0], [0, 90, 0]);
  for (let i = 0; i < 7; i++) { const a = 0.35 + i / 6 * 2.4; m.add(K.box(0.1, 0.1, 0.1, 0.01), blank, [s * 0.24, 0.62 + sin(a) * 0.64, cos(a) * 0.77], [a * 57.3, 0, 0]); } } m.add(K.cyl(0.1, 0.9, 10, 0.02), blank, [0, 0.45, 0], [0, 0, 90]);
  kasten(m, 0.34, 0.6, 0.5, 0.65, 0.5, 0.4, eisen, null, 0.05); m.at([0.65, 0.95, 0.4], () => m.add(K.lathe([[0, 0.3], [0.1, 0.28], [0.13, 0.05], [0.1, 0], [0, 0]], 9), licht)); return m; };
/** Stellhebel, Drehpunkt im Ursprung, 2,1 m nach oben, Knauf ein Schädel */
const es_hebel = () => { const m = new Model({ size: 2.2, ao: 0.1 }); m.add(K.tube([[0, -0.2, 0, 0.075], [0, 0.9, 0, 0.055], [0, 1.75, 0, 0.045]], 8), blank); lauf(m, [[0, 0.7, 0.09, 0.018], [0, 1.45, 0.13, 0.018], [0, 1.62, 0.2, 0.018], [0, 1.78, 0.12, 0.018]], 0, eisen, 4);
  m.at([0, 1.92, 0], () => skull(m, 0.21, { fine: 12, tris: 360, tone: T.white })); m.add(K.torus(0.07, 0.025, 10, 5), eisen, [0, 1.72, 0]); return m; };
const es_prellbock = () => { const m = M(3, { ao: 0.5 }); for (const s of [1, -1]) { m.add(K.prism([[-1.5, 0], [0.9, 0], [0.9, 0.25], [0.35, 1.5], [0.05, 1.5], [-1.5, 0.25]], 0.2, 0.03), eisen, [s * 0.95, 0, 0], [0, -90, 0]);
  m.add(K.cyl(0.13, 0.5, 9, 0.02), stahl, [s * 0.8, 1.15, 0.75], [90, 0, 0]); m.add(K.lathe([[0, 0.06], [0.2, 0.04], [0.27, 0], [0.27, -0.05], [0, -0.05]], 14), blank, [s * 0.8, 1.15, 1.02], [90, 0, 0]); } kasten(m, 2.9, 0.62, 0.3, 0, 1.15, 0.45, { tone: T.dark }, null, 0.04);
  for (let i = 0; i < 5; i++) m.add(K.prism([[-0.12, -0.3], [0.12, -0.3], [0.34, 0.3], [0.1, 0.3]], 0.02, 0.002), { tone: T.white, line: 0 }, [-1.15 + i * 0.52, 1.15, 0.605]); m.at([0, 1.72, 0.45], () => skull(m, 0.26, { fine: 11, tris: 300 })); return m; };
/** Wasserkran: eiserner Hals, der in einem Rüssel endet. Drehpunkt in der Säule, Ausleger nach +z */
const es_wasserkran = () => { const m = M(4, { ao: 0.4 }); m.add(K.lathe([[0, 0], [0.5, 0], [0.5, 0.2], [0.3, 0.35], [0.22, 0.6], [0.19, 2.9], [0.3, 3.05], [0.3, 3.3], [0.18, 3.5], [0, 3.8]], 12), eisen);
  lauf(m, [[0, 3.1, 0, 0.16], [0, 3.5, 0.8, 0.17], [0, 3.62, 1.7, 0.16], [0, 3.35, 2.4, 0.17]], 0, eisen, 10);
  for (let i = 0; i < 7; i++) { const t = i / 6; m.add(K.torus(0.17 + 0.05 * sin(t * 2.6), 0.055, 12, 5), { tone: T.mid }, [0, 3.2 - t * 1.25, 2.52 + 0.16 * sin(t * 2.2)], [6, 0, 0]);
  } lauf(m, [[0, 3.3, 2.44, 0.17], [0, 2.8, 2.66, 0.18], [0, 2.3, 2.62, 0.17], [0, 1.9, 2.62, 0.16]], 0, { tone: T.dark }, 9); m.add(K.lathe([[0.12, 0], [0.2, -0.2], [0.24, -0.34], [0.16, -0.34], [0.1, 0]], 12), { tone: T.mid }, [0, 1.96, 2.64]);
  m.add(K.torus(0.42, 0.045, 16, 5), blank, [0.0, 1.5, 0.35], [90, 0, 0]); for (let i = 0; i < 4; i++) rohr(m, [0, 1.5, 0.35], [cos(i * PI / 2) * 0.42, 1.5 + sin(i * PI / 2) * 0.42, 0.35], 0.03, blank, 4); rohr(m, [0, 1.5, 0], [0, 1.5, 0.4], 0.05, eisen, 5); m.point('tropf', [0, 1.6, 2.64]); return m; };
const es_wasserturm = () => { const m = M(15, { ao: 1.6 }); m.add(K.lathe([[0, 0], [3.4, 0], [3.4, 0.5], [3.1, 0.8], [2.55, 7.4], [2.9, 7.9], [3.5, 8.5], [0, 8.5]], 12), { tone: T.mid });
  for (let i = 0; i < 46; i++) { const a = noise(i, 1, 1) * 3.14, y = 0.9 + (0.5 + 0.5 * noise(i, 5, 3)) * 6.2, r_ = 3.12 - (y - 0.8) * 0.084; m.stroke(null, [[cos(a) * r_, y, sin(a) * r_], [cos(a + 0.2) * r_, y, sin(a + 0.2) * r_]], 0.05, st(T.mid, { n: [cos(a + 0.1), 0, sin(a + 0.1)], seg: 1 }));
  } for (const a of [0, 120, 240]) { m.at([0, 0, 0], [0, a, 0], () => fenster(m, 0, 4.4, 2.75, 0, 0.8, 1.7, { dunkel: a === 120 }));
  } m.at([0, 0, 3.12], () => { m.add(K.prism([[-0.75, 0], [0.75, 0], [0.75, 1.9], [0, 2.6], [-0.75, 1.9]], 0.3, 0.03), { tone: T.dark }); m.add(K.prism([[-0.5, 0], [0.5, 0], [0.5, 1.75], [0, 2.25], [-0.5, 1.75]], 0.34, 0.01), nacht); });
  m.add(K.lathe([[0, 8.3], [3.9, 8.3], [4.15, 8.6], [4.15, 12.2], [4.35, 12.3], [4.35, 12.5], [0, 12.5]], 26), { tone: T.dark, gloss: 0.35 }); for (const y of [8.75, 9.9, 11.05, 12.1]) m.add(K.torus(4.17, 0.06, 26, 4), eisen, [0, y, 0]);
    for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; for (const y of [9.1, 11.75]) m.add(NIET, { tone: T.light, line: 0 }, [cos(a) * 4.16, y, sin(a) * 4.16], [0, -a * 57.3, -90], [2, 2, 2]);
    } m.add(K.lathe([[0, 15.4], [0.35, 14.7], [2.3, 13.2], [4.6, 12.45], [4.5, 12.4], [0, 12.6]], 13), { tone: T.coal }); m.add(K.ball(0.24, 8), blank, [0, 15.5, 0]);
  // Eine Platte fehlt, dahinter schaut etwas heraus
  m.at([0, 10.45, 4.08], () => { const P = Array.from({ length: 13 }, (_, i) => { const a = i / 13 * TAU, q = 1.05 + 0.24 * noise(i * 1.7, 2, 8); return [cos(a) * q * 1.15, sin(a) * q * 0.85]; }); m.add(K.prism(P, 0.24, 0.02), nacht, [0, 0, 0]);
    m.add(K.ball(0.7, 18), { tone: T.paper, gloss: 0.9 }, [0, -0.02, -0.18]); m.add(K.cyl(0.32, 0.06, 16, 0.02), { tone: T.grey }, [0.1, 0.02, 0.5], [84, 8, 0]); m.add(K.cyl(0.16, 0.08, 12, 0.02), nacht, [0.11, 0.02, 0.52], [84, 8, 0]);
    for (let i = 0; i < 5; i++) m.stroke(null, [[-0.6 + 0.1 * i, 0.4 - 0.2 * i, 0.12 + 0.05 * i], [-0.3, 0.2 - 0.1 * i, 0.44]], 0.02, { n: [0, 0, 1], seg: 2 });
    for (const s of [1, -1]) lauf(m, [[s * 1.0, -0.5 - 0.1 * s, 0.02, 0.05], [s * 1.12, -1.3, 0.14, 0.05], [s * 1.06, -2.4, 0.06, 0.02]], 0, { tone: T.grey, gloss: 0.9 }, 5); }); lauf(m, [[2.4, 8.4, 2.4, 0.15], [2.6, 5, 2.5, 0.15], [2.9, 0.4, 2.6, 0.15], [4.2, 0.2, 3.2, 0.15]], 0, eisen); m.point('tropf', [1.1, 8.0, 4.2]); return m; };

// --- Bahnhofsmöbel ---
/** Laterne: Eine eiserne Hand wächst aus dem Pflaster und hält eine Bahnerlampe */
const es_laterne = () => { const m = M(3, { ao: 0.3 }); m.add(K.lathe([[0, 0], [0.26, 0], [0.24, 0.12], [0.13, 0.22], [0.1, 0.5], [0.085, 1.5], [0.11, 1.55], [0.075, 1.65], [0.07, 2.35], [0, 2.35]], 8), eisen);
  lauf(m, [[0, 2.3, 0, 0.075], [0.02, 2.75, 0, 0.07], [0.16, 3.0, 0, 0.085]], 0, eisen, 7);
  m.add(new Form(0.03).ball([0.26, 3.06, 0], [0.12, 0.09, 0.08]).tube([[0.32, 3.1, 0.05, 0.035], [0.48, 3.06, 0.05, 0.03], [0.5, 2.95, 0.02, 0.022]]).tube([[0.33, 3.11, 0, 0.035], [0.5, 3.07, 0, 0.03], [0.51, 2.94, 0, 0.022]]).tube([[0.32, 3.1, -0.05, 0.035], [0.48, 3.05, -0.05, 0.03],
  [0.49, 2.95, -0.02, 0.022]]), { tone: T.dark, h: 0.034, tris: 260 }); m.add(K.torus(0.11, 0.014, 12, 4), eisen, [0.46, 2.87, 0], [90, 90, 0]);
  m.at([0.46, 2.45, 0], () => { m.add(K.lathe([[0, 0.34], [0.1, 0.3], [0.17, 0.2], [0.14, 0.18], [0, 0.18]], 8), eisen); m.add(K.lathe([[0, 0.18], [0.115, 0.18], [0.13, 0.02], [0.115, -0.12], [0, -0.12]], 8), licht); m.add(K.lathe([[0, -0.11], [0.15, -0.11], [0.15, -0.18], [0, -0.18]], 8), eisen);
  for (let i = 0; i < 4; i++) rohr(m, [cos(i * PI / 2) * 0.14, -0.12, sin(i * PI / 2) * 0.14], [cos(i * PI / 2) * 0.15, 0.2, sin(i * PI / 2) * 0.15], 0.012, eisen, 3); }); return m; };
/** Fundsache: ein aufgeklappter Riesenkoffer mit Gebiss. Wer hindurchfährt, kommt woanders heraus */
const es_schacht = () => { const m = M(7, { ao: 0.6 }), leder = { tone: T.mid }, aus = [[-3.9, 0], [-2.95, 0], [-2.95, 3.9], [-2.5, 4.75], [-1.6, 5.1], [1.6, 5.1], [2.5, 4.75], [2.95, 3.9], [2.95, 0], [3.9, 0], [3.9, 5.5], [3.5, 6.0], [-3.5, 6.0], [-3.9, 5.5]];
  m.add(K.prism(aus, 1.5, 0.12), leder); for (const s of [1, -1]) { m.at([s * 3.6, 5.72, 0], [0, 0, 0], () => m.add(K.box(0.95, 0.75, 1.62, 0.12), { tone: T.dark, gloss: 0.5 })); m.add(K.box(0.7, 0.8, 1.6, 0.08), { tone: T.dark, gloss: 0.5 }, [s * 3.6, 0.42, 0]);
  for (const z of [0.79, -0.79]) { m.stroke(null, [[s * 3.72, 0.9, z], [s * 3.72, 5.2, z]], 0.05, { n: [0, 0, z], seg: 1, dash: 1, under: T.mid }); m.stroke(null, [[s * 3.14, 0.4, z], [s * 3.14, 3.9, z]], 0.05, { n: [0, 0, z], seg: 1, under: T.mid });
  for (let i = 0; i < 4; i++) m.add(K.ball(0.05, 6), blank, [s * (3.4 + 0.3 * (i % 2)), 5.5 + 0.4 * (i >> 1), z * 1.04]); m.add(K.box(0.62, 0.86, 0.06, 0.04), { tone: T.light, gloss: 0.5 }, [s * 2.0, 5.55, z]);
  m.at([s * 2.0, 5.55, z], [0, z > 0 ? 0 : 180, 0], () => { m.add(K.cyl(0.26, 0.09, 16, 0.02), { ...licht, line: 0.4 }, [0, 0.05, 0.05], [90, 0, 0]); m.add(K.cyl(0.1, 0.1, 10, 0.01), nacht, [-0.04, 0.0, 0.08], [90, 0, 0]);
  m.add(K.box(0.7, 0.16, 0.16, 0.03), { tone: T.dark, gloss: 0.5 }, [0, 0.3, 0.06], [0, 0, (z > 0 ? 1 : -1) * s * -14]); }); }
    for (const [y, r_, q] of [[1.5, 14, 0], [2.8, -9, 1]]) m.at([s * 3.45, y, 0.77], [0, 0, r_], () => { m.add(q ? K.cyl(0.32, 0.03, 14, 0.005) : K.box(0.62, 0.46, 0.03, 0.01), { tone: T.paper }, [0, 0, 0], q ? [90, 0, 0] : [0, 0, 0]);
      m.stroke(null, [[-0.2, 0.05, 0.02], [0.2, 0.05, 0.02]], 0.05, { n: [0, 0, 1], seg: 1 }); m.stroke(null, [[-0.14, -0.08, 0.02], [0.14, -0.08, 0.02]], 0.04, { n: [0, 0, 1], seg: 1 }); }); }
  for (let i = 0; i < 11; i++) { const a = (i - 5) / 5, x = a * 2.55; zahn(m, [x, 5.05 - 0.95 * abs(a) ** 3, 0.3 * (i % 2 ? 1 : -1)], [180, 0, a * 26], 0.72 + 0.2 * (i % 2), 0.17); } for (const s of [1, -1]) for (let i = 0; i < 4;
    i++) zahn(m, [s * 2.98, 0.9 + i * 0.85, 0.35 * (i % 2 ? 1 : -1)], [0, 0, s * 96], 0.36, 0.13); lauf(m, [[-1.0, 6.0, 0, 0.13], [-0.95, 6.5, 0, 0.14], [0, 6.68, 0, 0.16], [0.95, 6.5, 0, 0.14], [1.0, 6.0, 0, 0.13]], 0, { tone: T.coal, gloss: 0.4 });
    for (const x of [-1, 1]) m.add(K.box(0.5, 0.16, 0.5, 0.04), blank, [x, 6.04, 0]); for (const x of [-0.7, 0.7]) lauf(m, [[x, 5.1, 0.55, 0.06], [x * 1.1, 4.5, 0.6, 0.07], [x * 0.95, 4.1, 0.5, 0.05]], 0, { tone: T.dark }, 5); return m; };
const es_kiosk = () => { const m = M(3.6, { ao: 0.5 }), n = 8, P = (r_) => Array.from({ length: n }, (_, i) => { const a = (i + 0.5) / n * TAU; return [cos(a) * r_, sin(a) * r_]; }); m.add(K.prism(P(1.62), 0.22, 0.03), { tone: T.mid }, [0, 0.11, 0], [90, 0, 0]);
  m.add(K.prism(P(1.4), 1.0, 0.03), { tone: T.dark }, [0, 0.7, 0], [90, 0, 0]); m.add(K.prism(P(1.62), 0.12, 0.03), { tone: T.light }, [0, 1.25, 0.05], [90, 0, 0]); for (const [x, y] of P(1.36)) rohr(m, [x, 1.2, y], [x, 2.55, y], 0.055, eisen, 6);
  for (let i = 3; i < 6; i++) { const a = -(i + 1) / n * TAU; m.at([cos(a) * 1.2, 1.9, sin(a) * 1.2], [0, 90 - a * 57.3, 0], () => m.add(K.box(1.02, 1.3, 0.06, 0.01), { tone: T.coal })); }
  m.add(K.prism(P(1.75), 0.2, 0.03), { tone: T.dark }, [0, 2.62, 0], [90, 0, 0]); m.add(K.lathe([[0, 3.75], [0.16, 3.7], [0.2, 3.5], [0.7, 3.3], [1.35, 2.95], [1.85, 2.7], [1.8, 2.66], [0, 2.7]], 8), { tone: T.coal, gloss: 0.3 }, [0, 0, 0], [0, 22.5, 0]);
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU; m.add(K.prism([[-0.55, 0], [0.55, 0], [0.4, -0.2], [0.18, -0.1], [0, -0.26], [-0.18, -0.1], [-0.4, -0.2]], 0.04, 0.005), { tone: i % 2 ? T.white : T.ink }, [cos(a) * 1.68, 2.62, sin(a) * 1.68], [0, 90 - a * 57.3, 0]);
    } m.at([0, 3.95, 0], () => skull(m, 0.26, { fine: 11, tris: 300 }));
  gerippe(m, { huefte: [0, 0.95, 0], brust: [0, 1.62, 0.12], kopf: [0.02, 2.02, 0.24], kd: [6, 8, -6], hl: [0.5, 1.36, 0.95], hr: [-0.42, 1.36, 0.95], ell: [0, -0.14, -0.05], muetze: true });
    for (let i = 0; i < 5; i++) kasten(m, 0.42, 0.1 + 0.05 * (i % 3), 0.32, -0.95 + i * 0.47, 1.36 + 0.02 * (i % 3), 1.22 - 0.12 * abs(i - 2), { tone: i % 2 ? T.paper : T.light }, [0, 14 * noise(i, 1, 4), 0], 0.01);
    m.at([0, 0.72, 1.36], () => { for (let i = 0; i < 3; i++) m.at([-0.34 + i * 0.34, 0, 0], [-6, 0, 4 * (i - 1)], () => { m.add(K.box(0.28, 0.42, 0.03, 0.004), { tone: T.paper }); m.stroke(null, [[-0.1, 0.13, 0.02], [0.1, 0.13, 0.02]], 0.05, { n: [0, 0, 1], seg: 1 });
    m.add(K.box(0.17, 0.14, 0.01, 0.002), { tone: T.dark, line: 0 }, [0, -0.03, 0.02]); }); }); m.at([1.05, 2.3, 1.05], () => m.add(K.lathe([[0, 0.12], [0.1, 0.1], [0.12, -0.05], [0.06, -0.14], [0, -0.14]], 8), licht)); return m; };
/** Bahnhofsmission: Unterstand mit Pritsche, weißem Kreuz und einer Schwester aus Knochen */
const es_mission = () => { const m = M(5, { ao: 0.6 }); kasten(m, 4.4, 0.16, 3.2, 0, 0.08, 0, { tone: T.mid }, null, 0.03); m.at([0, 0.1, -1.4], () => bohlen(m, 4.2, 2.9, T.grey, 9, 0.1));
  for (const s of [1, -1]) { m.at([s * 2.05, 0.1, -0.35], [0, 90, 0], () => bohlen(m, 2.1, 2.7, T.grey, 5, 0.1)); rohr(m, [s * 2.0, 0.1, 1.4], [s * 2.0, 3.0, 1.4], 0.08, eisen, 6);
  } m.add(K.sheet((u, v) => [(u - 0.5) * 5, 3.55 - 0.7 * v + 0.12 * sin(u * PI * 4) * v - 0.12 * sin(u * PI), -1.8 + 3.9 * v], 14, 5, 0.06), { tone: T.light });
  for (let i = 0; i < 9; i++) m.add(K.prism([[-0.26, 0], [0.26, 0], [0, -0.34]], 0.04, 0.006), { tone: i % 2 ? T.dark : T.white }, [-2.1 + i * 0.52, 2.86, 2.12]);
  m.at([0, 3.55, 1.6], [0, 0, 3], () => { m.add(K.cyl(0.62, 0.16, 20, 0.03), eisen, [0, 0, 0], [90, 0, 0]); for (const q of [0, 90]) m.add(K.box(0.84, 0.28, 0.1, 0.01), { ...licht, line: 0 }, [0, 0, 0.08], [0, 0, q]); });
  kasten(m, 2.1, 0.1, 0.8, -0.75, 0.62, -0.7, { tone: T.dark }); for (const x of [-1.7, 0.2]) for (const z of [-1.0, -0.4]) rohr(m, [x, 0.1, z], [x, 0.62, z], 0.035, eisen, 4);
    m.add(new Form(0.06).box([-0.75, 0.75, -0.7], [1.0, 0.09, 0.36], 0.07).ball([-1.5, 0.88, -0.7], [0.24, 0.11, 0.3]).rough(0.02, 4), { tone: T.paper, h: 0.09, tris: 320 });
    m.add(K.sheet((u, v) => [-0.4 + u * 1.1, 0.86 - 0.35 * v, -0.32 + 0.05 * v + 0.03 * sin(u * 9)], 8, 3, 0.03), { tone: T.light }); klecks(m, new Form(0).box([-0.75, 0.85, -0.7], [1, 0.06, 0.36], 0.05), [[[-0.4, 0.91, -0.6], 0.2]]);
  gerippe(m, { huefte: [1.15, 0.95, 0.1], brust: [1.1, 1.5, 0.16], kopf: [1.06, 1.86, 0.26], kd: [4, -10, 5], hl: [1.5, 1.16, 0.7], hr: [0.72, 1.18, 0.66], fl: [1.28, 0.16, 0.12], fr: [1.02, 0.16, 0.16], knie: [0, 0, 0.05] });
    m.add(new Form(0.05).tube([[1.14, 0.32, 0.12, 0.34], [1.14, 0.75, 0.1, 0.25], [1.13, 1.0, 0.1, 0.17]]), { tone: T.white, h: 0.09, tris: 360 });
    m.at([1.06, 2.02, 0.22], [-10, -10, 5], () => { m.add(K.lathe([[0, 0.16], [0.17, 0.13], [0.18, 0], [0, 0]], 10), { tone: T.white }); m.add(K.box(0.1, 0.03, 0.02, 0.002), nacht, [0, 0.08, 0.17]); m.add(K.box(0.03, 0.1, 0.02, 0.002), nacht, [0, 0.08, 0.17]); });
    m.add(K.tube([[1.5, 1.05, 0.8, 0.05], [1.5, 1.34, 0.86, 0.05]], 8, { n: 0 }), { tone: T.light, gloss: 0.8 }); rohr(m, [1.5, 1.34, 0.86], [1.5, 1.62, 0.92], 0.008, blank, 4); m.point('licht', [0, 3.55, 1.75]); return m; };
const koffer = (m, w, h, d, tone, i = 0) => { m.add(K.box(w, h, d, min(0.05, d * 0.2)), { tone }, [0, h / 2, 0]); for (const x of [-1, 1]) for (const y of [0, 1]) m.add(K.box(0.13, 0.13, d + 0.03, 0.03), { tone: T.coal, gloss: 0.5 }, [x * (w / 2 - 0.05), y ? h - 0.05 : 0.05, 0]);
  m.add(K.tube([[-0.11, h, 0, 0.018], [-0.09, h + 0.07, 0, 0.02], [0.09, h + 0.07, 0, 0.02], [0.11, h, 0, 0.018]], 5), eisen);
  for (const x of [-0.27, 0.27]) { m.add(K.box(0.07, h + 0.02, d + 0.02, 0.01), { tone: tone > 0.4 ? T.dark : T.grey }, [x * w * 1.05, h / 2, 0]); m.add(K.box(0.1, 0.07, d + 0.05, 0.01), blank, [x * w * 1.05, h * 0.72, 0]);
  } if (i % 2) { m.add(K.box(0.24, 0.17, d + 0.012, 0.003), { tone: T.paper, line: 0.4 }, [w * 0.08, h * 0.4, 0], [0, 0, 12]); } };
const es_koffer0 = () => { const m = M(0.9, { ao: 0.1 }); koffer(m, 0.88, 0.6, 0.27, T.mid, 1); return m; },
  es_koffer1 = () => { const m = M(1.2, { ao: 0.15 }); koffer(m, 1.15, 0.66, 0.62, T.dark, 0); lauf(m, [[0.3, 0.66, 0.2, 0.025], [0.45, 0.8, 0.34, 0.025], [0.5, 0.62, 0.42, 0.028], [0.48, 0.46, 0.38, 0.02]], 0, { tone: T.light }, 5);
  for (let i = 0; i < 3; i++) m.add(K.tube([[0.48, 0.48, 0.38, 0.014], [0.45 + i * 0.035, 0.36, 0.4, 0.011], [0.45 + i * 0.035, 0.27, 0.37, 0.005]], 4, { n: 1 }), { tone: T.light }); return m; };
const es_kofferberg = () => { const m = M(4, { ao: 0.6 }); for (const [x, y, z, w, h, d, r_, k, t, i] of [[-1.3, 0, 0.3, 1.3, 0.8, 0.55, 12, 0, T.dark, 0], [0.2, 0, 0.5, 1.4, 0.7, 0.6, -8, 0, T.mid, 1], [1.5, 0, 0.1, 1.1, 0.9, 0.5, 30, 0, T.coal, 0], [-0.6, 0, -0.6, 1.5, 1.0, 0.7, 4, 0, T.mid, 0],
  [0.9, 0, -0.7, 1.3, 1.1, 0.6, -20, 0, T.dark, 1], [-0.9, 0.82, 0.1, 1.2, 0.7, 0.42, -14, 5, T.grey, 1], [0.4, 0.74, 0.35, 1.0, 0.62, 0.36, 22, -6, T.dark, 0], [1.2, 0.95, -0.2, 1.05, 0.66, 0.36, -30, 8, T.light, 1], [-0.2, 1.5, -0.1, 1.15, 0.7, 0.4, 8, -9, T.mid, 0],
  [0.75, 1.62, -0.05, 0.85, 0.55, 0.28, -24, 11, T.dark, 1], [0.15, 2.2, -0.05, 0.9, 0.6, 0.3, 30, -14, T.light, 0], [-1.9, 0, -0.5, 0.9, 1.2, 0.4, 50, 14, T.dark, 1]]) m.at([x, y, z], [0, r_, k], () => koffer(m, w, h, d, t, i)); m.at([0.2, 2.98, -0.02], [-12, 20, 6], () => skull(m, 0.24, { fine: 11, tris: 280 })); return m; };
const es_anzeige = () => { const m = M(5, { ao: 0.4 }); for (const s of [1, -1]) { rohr(m, [s * 2.3, 0, 0], [s * 2.3, 5.2, 0], 0.1, eisen, 7); m.add(K.ball(0.17, 8), blank, [s * 2.3, 5.3, 0]); m.add(K.lathe([[0, 0], [0.3, 0], [0.26, 0.2], [0.12, 0.35], [0, 0.35]], 9), eisen, [s * 2.3, 0, 0]);
  lauf(m, [[s * 2.3, 2.5, 0, 0.04], [s * 1.9, 2.55, 0, 0.04], [s * 1.75, 2.75, 0, 0.04]], 0, eisen, 5); } kasten(m, 4.7, 2.35, 0.34, 0, 3.95, 0, eisen, null, 0.06); kasten(m, 5.0, 0.18, 0.6, 0, 5.18, 0, { tone: T.mid }, null, 0.04); m.at([0, 5.5, 0.1], () => skull(m, 0.3, { fine: 11, tris: 300 }));
  for (const s of [1, -1]) lauf(m, [[s * 0.3, 5.35, 0.1, 0.05], [s * 0.9, 5.7, 0.1, 0.045], [s * 1.7, 5.45, 0.1, 0.05], [s * 2.1, 5.6, 0.1, 0.02]], 0, eisen, 6); m.point('tafel', [0, 3.95, 0.18]); return m; };

// --- Kran, Lokfriedhof, Kleinkram am Gleis ---
const es_kran_turm = () => { const m = M(9, { ao: 0.7 }); for (const x of [-1, 1]) for (const z of [-1, 1]) { rohr(m, [x * 1.9, 0, z * 1.9], [x * 1.0, 7.4, z * 1.0], 0.15, eisen, 6); kasten(m, 0.9, 0.4, 0.9, x * 1.9, 0.2, z * 1.9, { tone: T.mid }, null, 0.05); } for (let i = 0; i < 4;
  i++) for (const s of [1, -1]) { const y0 = i * 1.85, y1 = y0 + 1.85, a = 1.9 - y0 * 0.1216, b = 1.9 - y1 * 0.1216, q = i % 2 ? 1 : -1; rohr(m, [-a * q, y0, s * a], [b * q, y1, s * b], 0.06, eisen, 4); rohr(m, [s * a, y0, -a * q], [s * b, y1, b * q], 0.06, eisen, 4);
  rohr(m, [-b, y1, s * b], [b, y1, s * b], 0.06, eisen, 4); rohr(m, [s * b, y1, -b], [s * b, y1, b], 0.06, eisen, 4); } m.add(K.cyl(1.5, 0.4, 20, 0.05), stahl, [0, 7.55, 0]); return m; };
/** Oberwagen: Führerhaus als Kopf, Ausleger nach +z. Drehpunkt unten in der Mitte */
const es_kran_arm = () => { const m = new Model({ size: 12, ao: 0.8 }); m.add(new Form(0.2).box([0, 1.5, -0.6], [1.15, 1.35, 1.5], 0.3).box([0, 2.75, -0.7], [1.3, 0.12, 1.7], 0.08).box([0, 1.0, -2.2], [0.95, 0.85, 0.6], 0.15), { tone: T.dark, gloss: 0.25, h: 0.2, tris: 900 });
  for (const s of [1, -1]) { m.add(K.cyl(0.38, 0.14, 18, 0.02), { ...licht, line: 0.5 }, [s * 0.52, 2.0, 0.92], [90, 0, 0]); m.add(K.cyl(0.13, 0.16, 12, 0.01), nacht, [s * 0.5, 1.92, 0.95], [90, 0, 0]); m.add(K.box(0.95, 0.2, 0.26, 0.04), eisen, [s * 0.52, 2.42, 0.98], [0, 0, s * 15]);
  } for (let i = 0; i < 7; i++) zahn(m, [-0.75 + i * 0.25, 1.15, 0.92], [160, 0, 0], 0.34, 0.09); m.add(K.box(1.9, 0.5, 0.2, 0.05), nacht, [0, 0.98, 0.86]);
  const F = (z, s, y) => [s * (0.75 - 0.5 * z / 10.5), 1.0 + z * 0.62 + y, 0.9 + z]; for (const s of [1, -1]) { rohr(m, F(0, s, 0), F(10.5, s, 0), 0.09, eisen, 5); rohr(m, F(0.3, s, 0.75), F(10, s, 0.45), 0.07, eisen, 5);
    for (let i = 0; i < 9; i++) rohr(m, F(i * 1.15, s, i % 2 ? 0 : 0.7 - 0.03 * i), F((i + 1) * 1.15, s, i % 2 ? 0.66 - 0.03 * i : 0), 0.04, eisen, 4); } for (let i = 0; i < 10; i++) rohr(m, F(i * 1.1, 1, 0), F(i * 1.1 + 0.55, -1, 0), 0.035, eisen, 4);
    m.add(K.cyl(0.42, 0.3, 16, 0.04), stahl, F(10.6, 0, 0.2), [0, 0, 90]); rohr(m, [0, 2.9, -1.6], F(10.4, 0, 0.5), 0.035, blank, 4); rohr(m, [0, 1.0, -2.4], [0, 3.6, -1.6], 0.09, eisen, 5); m.point('seil', F(10.75, 0, -0.1)); return m; };
/** Halber Greifer, Drehpunkt im Ursprung, Finger nach +x gebogen */
const es_greifer = () => { const m = new Model({ size: 2, ao: 0.2 }); for (const z of [-0.45, 0, 0.45]) { m.add(K.tube([[0, 0, z * 0.5, 0.1], [0.62, -0.35, z, 0.12], [0.72, -1.05, z, 0.1], [0.3, -1.62, z * 0.9, 0.03]], 7), { tone: T.grey, gloss: 0.6 });
  m.add(K.torus(0.12, 0.04, 9, 4), eisen, [0.66, -0.5, z], [12, 0, 0]); } m.add(K.box(0.3, 0.3, 0.7, 0.06), eisen); return m; };
/** Totes Gesicht einer Lok: leere Augen, offener Mund */
const totkopf = (m, r_, tone = T.grey) => { const f = new Form(0.14).ball([0, 0, 0], [r_, r_, r_ * 0.5]).tube([[-r_ * 0.8, r_ * 0.55, 0.32, 0.18], [0, r_ * 0.42, 0.5, 0.17], [r_ * 0.8, r_ * 0.55, 0.32, 0.18]]).ball([0, 0.0, r_ * 0.5], [0.16, 0.3, 0.2]);
  for (const s of [1, -1]) f.ball([s * r_ * 0.45, r_ * 0.12, r_ * 0.5], [r_ * 0.3, r_ * 0.28, 0.34], { cut: true, k: 0.06 }); f.ball([0, -r_ * 0.62, r_ * 0.38], [r_ * 0.6, r_ * 0.24, 0.5], { cut: true, k: 0.06 }); m.add(f, { tone, gloss: 0.3, h: 0.13, tris: 900 });
  for (const s of [1, -1]) m.add(K.ball(r_ * 0.24, 8), nacht, [s * r_ * 0.45, r_ * 0.12, r_ * 0.24]); for (let i = 0; i < 6; i++) if (i !== 2) zahn(m, [(-0.4 + i * 0.16) * r_, -r_ * 0.44, r_ * 0.44], [180, 0, 6 * noise(i, 2, 2)], 0.26, 0.08); };
/** Gerippe einer Lok: Die Bleche sind weg, darunter waren Rippen */
const es_totlok0 = () => { const m = M(8, { ao: 0.7 }), Y = 1.75; kasten(m, 1.3, 0.4, 8, 0, 0.62, 0, { tone: T.dark }, [1.5, 0, 2], 0.04);
  for (let i = 0; i < 9; i++) { const z = -2.2 + i * 0.68, k = i === 4 || i === 7 ? 0.62 : 1, a0 = -0.6, a1 = a0 + (PI + 1.2) * k;
  m.add(K.tube(Array.from({ length: 10 }, (_, j) => { const a = a0 + (a1 - a0) * j / 9; return [cos(a) * 1.05, Y + sin(a) * 1.05, z + 0.1 * sin(j), 0.085 - 0.03 * (j / 9) * (k < 1)]; }), 6), { tone: T.light }); } rohr(m, [0, Y + 1.1, -2.4], [0, Y + 1.08, 3.4], 0.13, { tone: T.light });
  m.at([0, Y, -2.0], [90, 0, 0], () => m.add(K.lathe([[0.9, -1.2], [1.14, -1.2], [1.14, 0.2], [1.0, 0.4], [0.9, 0.2], [0.9, -1.2]], 18), { tone: T.dark }));
  m.add(K.sheet((u, v) => { const a = 0.2 + u * 1.5; return [cos(a) * 1.13, Y + sin(a) * 1.13, 0.3 + v * 1.9 + 0.2 * noise(u * 4, 1, 1)]; }, 9, 3, 0.05), { tone: T.dark }); m.at([0, Y, 3.45], [8, 0, 0], () => totkopf(m, 1.05));
  m.at([0, 0, -3.4], () => { for (const s of [1, -1]) kasten(m, 0.1, s > 0 ? 2.4 : 1.5, 1.5, s * 1.2, 1.8, 0, { tone: T.dark }, [0, 0, s * 5]); m.add(K.sheet((u, v) => [(u - 0.5) * 3.0, 3.1 + 0.22 * sin(u * PI) - 0.4 * u, -0.9 + v * 1.9], 8, 2, 0.07), { tone: T.coal }); });
  for (const [x, z, k] of [[0.95, 1.7, 0], [0.95, -0.2, 0], [-0.95, 1.7, 0], [-0.95, -1.6, 14]]) m.at([x, 0.72, z], [0, x > 0 ? 0 : 180, k], () => radform(m, 0.72, 7, stahl)); m.at([1.9, 0.12, 0.8], [0, 0, 84], () => radform(m, 0.72, 7, stahl));
  m.add(K.lathe([[0.36, 0], [0.25, 0.3], [0.25, 1.0], [0.42, 1.25], [0.32, 1.25], [0.2, 0.9], [0.2, 0], [0.36, 0]], 10), eisen, [0.1, Y + 0.95, 2.4], [10, 0, -22]); return m; };
/** Umgekippte Lok, halb im Schotter versunken, der Bauch ist offen */
const es_totlok1 = () => { const m = M(8, { ao: 0.7 }); m.at([0, 1.25, 0], [-13, 0, 24], () => { m.at([0, 0, 0], [90, 0, 0],
  () => m.add(K.lathe([[0, -3.4], [1.15, -3.4], [1.15, -1.0], [1.02, -0.7], [1.0, 3.0], [0, 3.0]], 20), { tone: (p) => T.dark + 0.07 * noise(p[0] * 2, p[1] * 2, p[2]), gloss: 0.15 }));
  for (const z of [-2.6, -1.5, -0.3, 0.8, 1.9]) m.at([0, 0, z], [90, 0, 0], () => m.add(K.torus(z < -0.9 ? 1.16 : 1.05, 0.04, 20, 4), eisen)); m.at([0, 0, 3.0], [0, 0, 0], () => totkopf(m, 1.05, T.mid));
  m.add(K.prism(Array.from({ length: 11 }, (_, i) => { const a = i / 11 * TAU, q = 1 + 0.3 * noise(i * 2, 4, 4); return [cos(a) * 1.05 * q, sin(a) * 0.62 * q]; }), 0.1, 0.01), nacht, [0.98, 0.35, 0.1], [0, 80, 20]);
  for (let i = 0; i < 4; i++) lauf(m, [[0.95, 0.35, -0.6 + i * 0.4, 0.07], [1.5, 0.1 - 0.1 * i, -0.5 + i * 0.45, 0.08], [1.75, -0.7, -0.6 + i * 0.5, 0.07], [2.1, -0.95, -0.4 + i * 0.55, 0.05]], 0, { tone: T.light, gloss: 0.5 }, 5);
  m.add(K.lathe([[0.3, 0], [0.24, 0.9], [0.4, 1.2], [0.3, 1.2], [0.18, 0.9], [0.18, 0]], 9), eisen, [0, 0.9, 2.1]); m.add(K.ball(0.42, 9), eisen, [0, 0.95, 0.4]);
  m.at([0, 0.2, -3.0], () => { kasten(m, 0.1, 2.2, 1.6, 1.15, 0.6, 0, { tone: T.dark }); kasten(m, 0.1, 2.2, 1.6, -1.15, 0.6, 0, { tone: T.dark }); m.add(K.sheet((u, v) => [(u - 0.5) * 2.9, 1.8 + 0.25 * sin(u * PI), -0.9 + v * 1.9], 8, 2, 0.07), { tone: T.coal }); });
  for (const z of [1.6, 0, -1.6]) m.at([-1.0, -0.75, z], [0, 180, 0], () => radform(m, 0.72, 7, stahl)); for (const z of [1.6, -1.6]) m.at([1.0, -0.75, z], () => radform(m, 0.72, 7, stahl)); });
  m.add(new Form(0.2).ball([-0.6, -0.2, -2.2], [2.3, 0.8, 2.0]).ball([0.7, -0.3, 0.4], [1.8, 0.65, 2.4]).rough(0.12, 3), { tone: T.dark, h: 0.3, tris: 420 }); return m; };
/** Ausgebrannter Reisezugwagen, die Fahrgäste sitzen noch */
const es_totwagen = () => { const m = M(9, { ao: 0.9 }), L = 9; kasten(m, 2.5, 0.35, L, 0, 0.95, 0, eisen, null, 0.04); for (const z of [-3, 3]) drehgestell(m, z, 0.42);
  const wand = (s) => m.at([s * 1.25, 1.1, 0], [0, s * 90, 0], () => { m.add(K.prism([[-L / 2, 0], [L / 2, 0], [L / 2, 2.2], [-L / 2, 2.2]], 0.1, 0.01,
  Array.from({ length: 5 }, (_, i) => { const x = -3.5 + i * 1.75; return [[x - 0.55, 0.9], [x + 0.55, 0.9], [x + 0.55, 1.85], [x - 0.55, 1.85]]; })), { tone: T.mid });
  for (let i = 0; i < 5; i++) { const x = -3.5 + i * 1.75; if (noise(i, s, 3) > -0.2) m.add(K.prism([[x - 0.52, 0.92], [x + 0.1, 0.92], [x - 0.12, 1.25], [x - 0.3, 1.2], [x - 0.52, 1.6]], 0.03, 0.002), { tone: T.light, gloss: 1, line: 0.5 });
  m.stroke(null, [[x - 0.6, 0.7, 0.06], [x + 0.6, 0.7, 0.06]], 0.05, st(T.mid, { n: [0, 0, 1], seg: 1 })); } }); wand(1); wand(-1);
  for (let i = 0; i < 9; i++) { if (i === 3 || i === 4 || i === 7) { m.add(K.tube(Array.from({ length: 7 }, (_, k) => { const a = k / 6 * PI; return [cos(a) * 1.3, 3.25 + sin(a) * 0.55, -4 + i, 0.045]; }), 4), eisen); continue;
  } m.add(K.sheet((u, v) => { const a = u * PI; return [cos(a) * 1.42, 3.25 + sin(a) * 0.6, -4.5 + i + v]; }, 9, 1, 0.06), { tone: T.coal + 0.05 * noise(i, 1, 1) });
  } for (const s of [1, -1]) m.at([0, 1.1, s * L / 2], [0, s > 0 ? 0 : 180, 0], () => { m.add(K.prism([[-1.25, 0], [1.25, 0], [1.25, 2.2], [0.7, 2.65], [-0.7, 2.65], [-1.25, 2.2]], 0.12, 0.02), { tone: T.dark });
  m.add(K.prism([[-0.42, 0.05], [0.42, 0.05], [0.42, 1.95], [-0.42, 1.95]], 0.14, 0.01), nacht); }); puffer(m, 4.5, 1); puffer(m, -4.5, -1);
  for (const [x, z, r_] of [[0.75, 2.6, 6], [-0.75, 0.85, -14], [0.72, -0.9, 20], [-0.7, -2.6, 4]]) { m.at([x, 1.1, z], [0, x > 0 ? 90 : -90, r_], () => { m.add(K.tube([[0, 0.4, -0.1, 0.12], [0, 0.95, -0.05, 0.17], [0, 1.15, 0, 0.06]], 7), { tone: T.coal });
    m.at([0, 1.36, 0.06], [0, r_ * 2, r_], () => skull(m, 0.17, { fine: 9, tris: 180 })); }); } return m; };
const es_radsatz = () => { const m = M(1.8, { ao: 0.2 }); for (const s of [1, -1]) m.at([s * 0.86, 0.46, 0], [0, s > 0 ? 0 : 180, 0], () => radform(m, 0.5, 6, stahl, 0.14)); rohr(m, [-1.05, 0.46, 0], [1.05, 0.46, 0], 0.075, blank, 7); return m; };
const es_schwellen = () => { const m = M(2.4, { ao: 0.2 }); for (let i = 0; i < 3; i++) for (let k = 0; k < 4 - i; k++) m.add(K.box(2.4, 0.17, 0.25, 0.02), { tone: T.dark + 0.08 * noise(i, k, 1) }, [0.1 * noise(i, k, 2), 0.09 + i * 0.18, -0.5 + k * 0.31 + i * 0.16], [0, 5 * noise(i, k, 3), 0]); return m; };
const es_kohle = () => { const m = M(0.9, { ao: 0.1 }); m.add(new Form(0.04).ball([0, 0.05, 0], [0.34, 0.2, 0.3]).box([0.32, 0.08, 0.2], [0.12, 0.09, 0.1], 0.02, { rot: [20, 30, 10] }).box([-0.36, 0.06, 0.12], [0.1, 0.07, 0.12], 0.02, { rot: [10, 50, 20] }).rough(0.06, 6), { tone: T.ink, gloss: 0.8, h: 0.07, tris: 180 }); return m; };
const es_postsack = () => { const m = M(0.9, { ao: 0.12 }), f = new Form(0.06).ball([0, 0.3, 0], [0.3, 0.32, 0.26]).ball([0.05, 0.12, 0.02], [0.32, 0.16, 0.28]).tube([[0, 0.55, 0, 0.13], [0.02, 0.68, 0, 0.06], [0.05, 0.82, 0.02, 0.13]]); m.add(f, { tone: T.light, h: 0.06, tris: 620 });
  m.add(K.torus(0.075, 0.022, 9, 5), eisen, [0.02, 0.68, 0]); m.stroke(f, [[-0.16, 0.42, 0.3], [0.16, 0.42, 0.3], [0.16, 0.22, 0.3], [-0.16, 0.22, 0.3], [-0.16, 0.42, 0.3]], 0.025, st(T.light)); m.stroke(f, [[-0.16, 0.42, 0.3], [0, 0.31, 0.32], [0.16, 0.42, 0.3]], 0.02, st(T.light)); return m; };
const es_schaufel = () => { const m = new Model({ size: 1.2, ao: 0.1 }); rohr(m, [0, 0, -0.45], [0, 0, 0.35], 0.018, holz, 6); m.add(K.tube([[-0.07, 0, -0.52, 0.016], [0.07, 0, -0.52, 0.016]], 6, { n: 0 }), holz);
  for (const s of [1, -1]) rohr(m, [s * 0.065, 0, -0.52], [0, 0, -0.42], 0.013, holz, 5); m.add(K.sheet((u, v) => { const a = (u - 0.5) * 2; return [a * 0.15, 0.05 * a * a + 0.02 * (1 - v), 0.33 + 0.36 * v - 0.03 * a * a * v]; }, 8, 4, 0.012), blank); m.point('blatt', [0, 0.03, 0.52]); return m; };
const es_notbremse = () => { const m = new Model({ size: 0.7, ao: 0.1 }); m.add(K.box(0.5, 0.36, 0.1, 0.03), { tone: T.light, gloss: 0.4 }); m.add(K.box(0.42, 0.28, 0.04, 0.01), { tone: T.coal }, [0, 0, 0.045]);
  for (const x of [-0.2, 0.2]) for (const y of [-0.13, 0.13]) m.add(K.ball(0.016, 6), blank, [x, y, 0.06]); rohr(m, [0, 0.18, 0], [0, 0.55, -0.02], 0.022, blank, 6); return m; },
  es_bremsgriff = () => { const m = new Model({ size: 0.4, ao: 0.05 }); m.add(K.tube([[-0.13, 0, 0.06, 0.022], [-0.14, -0.09, 0.07, 0.022], [0, -0.13, 0.07, 0.026], [0.14, -0.09, 0.07, 0.022], [0.13, 0, 0.06, 0.022]], 7), { tone: T.white, gloss: 0.6 }); m.add(K.cyl(0.03, 0.34, 8, 0.01), blank, [0, 0, 0.06], [0, 0, 90]); return m; };
const es_manometer = () => { const m = new Model({ size: 0.6, ao: 0.05 }); m.at([0, 0, 0], [90, 0, 0], () => { m.add(K.lathe([[0, -0.05], [0.27, -0.05], [0.29, 0], [0.27, 0.05], [0.235, 0.05], [0.235, 0.02], [0, 0.02]], 26), { tone: T.coal, gloss: 0.6 });
  m.add(K.cyl(0.235, 0.01, 26, 0), { tone: T.white, line: 0 }, [0, 0.022, 0]); }); for (let i = 0; i <= 10; i++) { const a = 2.4 - i / 10 * 4.8, r0 = i > 7 ? 0.15 : 0.18;
  m.stroke(null, [[sin(-a) * r0, cos(a) * r0, 0.029], [sin(-a) * 0.215, cos(a) * 0.215, 0.029]], i > 7 ? 0.026 : 0.012, { n: [0, 0, 1], even: true, seg: 1, under: T.white }); } m.add(K.cyl(0.03, 0.04, 10, 0.005), eisen, [0, 0, 0.04], [90, 0, 0]); return m; };
const es_draisine = () => { const m = M(2.4, { ao: 0.3 }); for (const z of [-0.75, 0.75]) for (const s of [1, -1]) m.at([s * 0.86, 0.34, z], [0, s > 0 ? 0 : 180, 0], () => radform(m, 0.34, 6, stahl, 0.1)); for (const z of [-0.75, 0.75]) rohr(m, [-0.86, 0.34, z], [0.86, 0.34, z], 0.05, eisen, 5);
  for (let i = 0; i < 6; i++) m.add(K.box(1.7, 0.07, 0.36, 0.01), { tone: T.mid + 0.07 * noise(i, 1, 1) }, [0, 0.58, -0.98 + i * 0.39]); for (const s of [1, -1]) kasten(m, 0.12, 0.14, 2.3, s * 0.7, 0.48, 0, eisen); m.add(K.prism([[-0.42, 0], [0.42, 0], [0.1, 0.85], [-0.1, 0.85]], 0.3, 0.02), eisen, [0, 0.6, 0], [0, 90, 0]); return m; };
/** Wippe der Draisine, Drehpunkt im Ursprung, Griffe bei z = ±1,05 */
const es_wippe = () => { const m = new Model({ size: 2.2, ao: 0.1 }); rohr(m, [0, 0, -1.05], [0, 0, 1.05], 0.045, blank, 6);
  for (const s of [1, -1]) { rohr(m, [-0.42, 0, s * 1.05], [0.42, 0, s * 1.05], 0.03, holz, 6); for (const x of [-0.42, 0.42]) m.add(K.ball(0.045, 6), eisen, [x, 0, s * 1.05]); } m.add(K.cyl(0.08, 0.36, 10, 0.02), eisen, [0, 0, 0], [0, 0, 90]); return m; };
const es_pumper = () => { const m = M(1.8, { ao: 0.2 }); gerippe(m, { huefte: [0, 0.86, -0.12], brust: [0, 1.36, 0.02], kopf: [0, 1.7, 0.14], kd: [8, 0, 0], hl: [0.3, 1.0, 0.48], hr: [-0.3, 1.0, 0.48], ell: [0, 0.02, -0.12], fl: [0.14, 0, 0.02], fr: [-0.14, 0, -0.08], muetze: true }); return m; };
// --- Einfache Fassungen von Hand, wo viele Stücke zugleich im Bild stehen ---
const latte = (m, w, h, d, x, y, z, mat = eisen) => m.add(K.box(w, h, d, 0), mat, [x, y, z]);
const fern_gelaender = () => { const m = M(1.4, { ao: 0.2 }); rohr(m, [0, 0, 0.05], [0, 1.06, 0.05], 0.045, eisen, 4); for (const y of [0.98, 0.18]) rohr(m, [-0.74, y, 0.05], [0.74, y, 0.05], 0.03, eisen, 3);
  for (const s of [1, -1]) for (const q of [1, -1]) rohr(m, [s * 0.36 - 0.24, 0.58, 0.05], [s * 0.36, 0.58 + q * 0.26, 0.05], 0.018, { ...eisen, line: 0 }, 3), rohr(m, [s * 0.36 + 0.24, 0.58, 0.05], [s * 0.36, 0.58 + q * 0.26, 0.05], 0.018, { ...eisen, line: 0 }, 3); return m; };
const fern_bruestung = () => { const m = M(1.4, { ao: 0.3 }); m.add(K.prism([[-0.27, 0], [0.07, 0], [0.07, 0.61], [0.15, 0.61], [0.15, 0.75], [-0.35, 0.75], [-0.35, 0.61], [-0.27, 0.61]], 1.5, 0), { tone: T.grey }, [0, 0, 0], [0, 90, 0]); return m; };
const fern_kohle = () => { const m = M(0.9, { ao: 0.1 }); m.add(K.ball(0.3, 6), { tone: T.ink, gloss: 0.8 }, [0, 0.03, 0], [8, 0, 6], [1.15, 0.55, 0.95]); m.add(K.box(0.24, 0.16, 0.22, 0), { tone: T.ink, gloss: 0.8 }, [0.33, 0.06, 0.16], [20, 30, 10]); return m; };
const fern_anzeige = () => { const m = M(5, { ao: 0.4 }); for (const s of [1, -1]) { rohr(m, [s * 2.3, 0, 0], [s * 2.3, 5.3, 0], 0.1, eisen, 5); latte(m, 0.5, 0.3, 0.5, s * 2.3, 0.15, 0); } latte(m, 4.7, 2.35, 0.34, 0, 3.95, 0); latte(m, 5, 0.18, 0.6, 0, 5.18, 0, { tone: T.mid });
  m.add(K.ball(0.28, 6), { tone: T.light }, [0, 5.55, 0.1]); return m; };
const fern_laterne = () => { const m = M(3, { ao: 0.3 }); m.add(K.lathe([[0, 0], [0.25, 0], [0.12, 0.25], [0.08, 2.4], [0.08, 2.9], [0, 2.95]], 5), eisen); latte(m, 0.5, 0.12, 0.1, 0.24, 3.03, 0, { tone: T.dark }); m.add(K.cyl(0.13, 0.3, 6, 0), { ...licht, line: 0.6 }, [0.46, 2.48, 0]);
  m.add(K.lathe([[0.18, 0], [0, 0.18]], 6), eisen, [0.46, 2.63, 0]); return m; };
const fern_schrankenbock = () => { const m = M(1.8, { ao: 0.3 }); latte(m, 0.9, 0.22, 0.9, 0, 0.11, 0, { tone: T.mid }); m.add(K.prism([[-0.34, 0.2], [0.34, 0.2], [0.2, 1.25], [-0.2, 1.25]], 0.5, 0), eisen); m.add(K.cyl(0.24, 0.68, 8, 0), stahl, [0, 1.1, 0], [90, 0, 0]);
  rohr(m, [0, 1.2, 0], [0, 1.95, 0], 0.05, eisen, 4); m.add(K.lathe([[0, 0.34], [0.16, 0.24], [0.28, 0]], 7), { tone: T.light, gloss: 0.7 }, [0, 1.95, 0]); return m; };

// --- Weg in die Ferne ---
const es_telegraf = () => { const m = M(7, { ao: 0.3 }); m.add(K.tube([[0, -0.4, 0, 0.13], [0.03, 3, 0, 0.115], [0, 6.75, 0.02, 0.09]], 7, { n: 1 }), { tone: T.dark });
  for (const [y, w] of [[6.15, 1.15], [5.45, 0.85]]) { m.add(K.box(w * 2, 0.12, 0.1, 0.015), { tone: T.dark }, [0, y, 0.09]);
  for (const s of [1, -1]) { m.add(K.lathe([[0, 0.17], [0.045, 0.15], [0.06, 0.03], [0.04, 0], [0, 0]], 6), { tone: T.white, gloss: 0.8 }, [s * (w - 0.2), y + 0.06, 0.09]); rohr(m, [s * (w - 0.35), y, 0.09], [0, y - 0.5, 0.04], 0.022, eisen, 4); } } return m; };
/** Stadt am Horizont: flache Kulisse, Blick nach +z */
const stadt = (F) => () => { const m = new Model({ size: 30, ao: 3 }); F(m, (x, w, h, d = 4, t = T.dark) => m.add(K.box(w, h, d, 0.05), { tone: t }, [x, h / 2, 0]), (x, z, y, w, h) => m.add(K.box(w, h, 0.1, 0), { tone: T.white, kind: KIND.glow, line: 0 }, [x, y, z])); return m; };
const dreieck = (m, x, y, w, h, d = 4) => m.add(K.prism([[-w / 2, 0], [w / 2, 0], [0, h]], d, 0.05), { tone: T.coal }, [x, y, 0]), schlot = (m, x, h, r_ = 1) => { m.add(K.lathe([[r_ * 1.3, 0], [r_ * 0.8, h * 0.9], [r_ * 1.05, h * 0.94], [r_ * 1.05, h], [0, h]], 9), { tone: T.coal }, [x, 0, 0]); };
const es_stadt0 = stadt((m, haus, licht_) => { haus(-9, 13, 6); for (let i = 0; i < 4; i++) m.add(K.prism([[-1.7, 0], [1.7, 0], [1.7, 2.6]], 4, 0.05), { tone: T.coal }, [-13.8 + i * 3.25, 6, 0]); schlot(m, 0.5, 21, 1.2); schlot(m, 4.2, 16, 1); haus(9.5, 9, 9); dreieck(m, 9.5, 9, 9.6, 3.6);
  for (const [x, y] of [[-12, 3], [-7, 3], [7.4, 5], [11, 5], [11, 2.4]]) licht_(x, 2.06, y, 0.9, 1.3); });
const es_stadt1 = stadt((m, haus, licht_) => { m.add(K.cyl(5.4, 9, 16, 0.05), { tone: T.dark }, [-7, 4.5, -3]);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; rohr(m, [-7 + cos(a) * 5.9, 0, -3 + sin(a) * 5.9], [-7 + cos(a) * 5.9, 14, -3 + sin(a) * 5.9], 0.18, eisen, 4); } m.add(K.torus(5.9, 0.18, 16, 4), eisen, [-7, 14, -3]); m.add(K.torus(5.9, 0.14, 16, 4), eisen, [-7, 10.5, -3]); haus(5, 8, 7);
  dreieck(m, 5, 7, 8.6, 5); haus(11.5, 4.4, 15, 4, T.coal); dreieck(m, 11.5, 15, 5, 7.5, 4.4); for (const [x, y] of [[3.4, 4], [6.8, 4], [11.5, 11], [11.5, 7]]) licht_(x, 2.06, y, 0.9, 1.4); });
const es_stadt2 = stadt((m, haus, licht_) => { for (const [x, w, h_, d] of [[-12, 5, 8, 3.4], [-7.4, 4.2, 11, 4.4], [-2.6, 5.4, 7, 3], [2.8, 4.8, 9.6, 5], [8, 5.4, 6.6, 3.6]]) { haus(x, w, h_); dreieck(m, x, h_, w * 1.08, d); } schlot(m, 12.6, 18, 0.9);
  for (const [x, y] of [[-12, 5], [-7.4, 8], [-7.4, 4.6], [2.2, 6.4], [7, 4], [9.4, 4]]) licht_(x, 2.06, y, 0.8, 1.2); });
export default {
  es_telegraf, 'es_telegraf~': weit(es_telegraf, 0.3), es_stadt0: weit(es_stadt0, 0.5), es_stadt1: weit(es_stadt1, 0.5), es_stadt2: weit(es_stadt2, 0.5),
  es_schaffner, es_schaffner_kopf, es_schaffner_arm, es_passagier, 'es_passagier~': weit(es_passagier, 0.24), es_stellwerk, es_stellwerk_lid, es_bein_o, es_bein_u, es_signal, es_signalarm: weit(es_signalarm, 0.6), es_schrankenbock, es_schranke, es_hebelbock, es_hebel: weit(es_hebel, 0.6),
    es_prellbock, es_wasserkran: weit(es_wasserkran, 0.6), es_wasserturm, es_laterne, es_schacht, es_kiosk, es_mission, es_koffer0, es_koffer1, es_kofferberg, es_anzeige, es_kran_turm, es_kran_arm, es_greifer, es_totlok0, es_totlok1, es_totwagen, es_radsatz, es_schwellen, es_kohle, es_postsack,
    es_schaufel, es_notbremse, es_bremsgriff, es_manometer, es_draisine, es_wippe, es_pumper,
  'es_stellwerk~': weit(es_stellwerk, 0.36), 'es_prellbock~': weit(es_prellbock), 'es_wasserturm~': weit(es_wasserturm), 'es_laterne~': fern_laterne, 'es_schacht~': weit(es_schacht), 'es_kiosk~': weit(es_kiosk), 'es_mission~': weit(es_mission), 'es_kofferberg~': weit(es_kofferberg),
    'es_kran_turm~': weit(es_kran_turm), 'es_totlok0~': weit(es_totlok0), 'es_totlok1~': weit(es_totlok1), 'es_totwagen~': weit(es_totwagen), 'es_radsatz~': weit(es_radsatz), 'es_schwellen~': weit(es_schwellen), 'es_koffer0~': weit(es_koffer0), 'es_koffer1~': weit(es_koffer1),
    'es_signal~': weit(es_signal), 'es_schrankenbock~': fern_schrankenbock, 'es_hebelbock~': weit(es_hebelbock),
  es_halle_joch: weit(es_halle_joch, 0.8), 'es_halle_joch~': weit(es_halle_joch, 0.4), es_halle_front: weit(es_halle_front, 0.7), 'es_halle_front~': weit(es_halle_front), es_halle_heck, 'es_halle_heck~': weit(es_halle_heck, 0.35), es_uhr, 'es_gelaender~': fern_gelaender, 'es_kohle~': fern_kohle,
    'es_anzeige~': fern_anzeige, es_zeiger_g, es_zeiger_k, es_bahnsteig, 'es_bahnsteig~': weit(es_bahnsteig, 0.15), es_dach, 'es_dach~': weit(es_dach), es_schuppen_box: weit(es_schuppen_box, 0.6), 'es_schuppen_box~': weit(es_schuppen_box), es_schuppen_tor, 'es_schuppen_tor~': weit(es_schuppen_tor),
    es_schuppen_wand, 'es_schuppen_wand~': weit(es_schuppen_wand), es_drehscheibe, es_grube, es_zeigehand, es_mast, 'es_mast~': weit(es_mast), es_bekohlung, 'es_bekohlung~': weit(es_bekohlung), es_kohlenberg, 'es_kohlenberg~': weit(es_kohlenberg), es_ofen, 'es_ofen~': weit(es_ofen), es_bogen,
    'es_bogen~': weit(es_bogen), es_bruestung, 'es_bruestung~': fern_bruestung, es_gelaender, es_stegpfeiler, es_rad, es_stange, es_lok, 'es_lok~': weit(es_lok, 0.24), es_lok_kiefer, es_lok_auge, es_lok_lid, es_tender, 'es_tender~': weit(es_tender), es_flachwagen, es_postwagen, 'es_postwagen~': weit(es_postwagen) };
