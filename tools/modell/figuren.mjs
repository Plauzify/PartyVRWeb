// Gemeinsames für alle Figuren: Skelett, Hände, Gliedmaßen, Kleidung. Eine Figur ist rund 1,75 m groß und schlank.
import { Model, Form, K, V, T, KIND, curve, noise } from './model.mjs';

const D = Math.SQRT1_2;
const FING = [[-0.036, -0.012, -0.012, 0.030, 0.026], [-0.027, 0, -0.082, 0.042, 0.036], [-0.009, 0.002, -0.088, 0.048, 0.040], [0.009, 0.001, -0.085, 0.044, 0.037], [0.026, -0.003, -0.077, 0.034, 0.029]];
/** Fingergelenke im Handraum: rechte Hand, Finger nach -z, Handrücken nach +y, Daumen bei -x */
export const fingerJoints = s => FING.map(([x, y, z, a, b], i) => {
  const dir = i === 0 ? V.norm([-0.62, -0.1, -0.78]) : V.norm([x * 1.6, -0.02, -1]);
  const p = [x, y, z], q = V.add(p, V.mul(dir, a)), r = V.add(q, V.mul(i === 0 ? V.norm([-0.35, -0.12, -0.93]) : V.norm([x * 0.8, -0.1, -1]), b));
  return [p, q, r].map(v => [v[0] * s, v[1], v[2]]);
});

/** Hand in den Handraum bauen. s: 1 rechts, -1 links. bone(finger, glied) liefert den Knochennamen. */
export function buildHand(m, s, style, bone, palm, detail = 1) {
  const J = fingerJoints(s), all = [palm, ...J.flatMap((_, i) => [bone(i, 0), bone(i, 1)])];
  const h = 0.0032 / Math.sqrt(detail);
  if (style === 'knochen') {
    const h = 0.0022;
    const f = new Form(0.004);
    for (let i = 1; i < 5; i++) { const [p] = J[i]; f.cone([p[0] * 0.55, 0, -0.014], p, 0.0058, 0.0066, { k: 0.002 }); f.cone([p[0] * 0.78, 0.0005, -0.045], [p[0] * 0.8, 0.0005, -0.05], 0.0042, 0.0042); }
    for (const x of [-0.016, -0.004, 0.009]) f.ball([x * s, 0, -0.006], [0.0095, 0.007, 0.009], { k: 0.003 });
    f.ball([-0.022 * s, -0.004, -0.006], [0.01, 0.008, 0.009], { k: 0.003 });
    m.add(f, { tone: T.paper, bones: palm, h, tris: 700 * detail });
    J.forEach(([p, q, r], i) => {
      const a = new Form(0.003), b = new Form(0.003), d1 = V.norm(V.sub(q, p)), d2 = V.norm(V.sub(r, q));
      a.cone(V.add(p, V.mul(d1, 0.004)), V.sub(q, V.mul(d1, 0.004)), 0.0046, 0.0038).ball(V.add(p, V.mul(d1, 0.005)), 0.0072).ball(V.sub(q, V.mul(d1, 0.004)), 0.0062);
      const mid = V.mix(q, r, 0.52);
      b.cone(V.add(q, V.mul(d2, 0.004)), mid, 0.0042, 0.0034).ball(V.add(q, V.mul(d2, 0.004)), 0.006).ball(mid, 0.0052, { k: 0.001 }).cone(V.mix(q, r, 0.6), r, 0.0042, 0.0014, { k: 0.001 });
      m.add(a, { tone: T.paper, bones: bone(i, 0), h, tris: 130 * detail }); m.add(b, { tone: T.paper, bones: bone(i, 1), h, tris: 150 * detail });
    });
    return;
  }
  const claw = style === 'kralle', wrap = style === 'binde', R = claw ? 0.0098 : style === 'leder' ? 0.0092 : 0.0088;
  const f = new Form(0.012);
  f.box([0, -0.002, -0.045], [0.031, 0.0115, 0.036], 0.011, { k: 0.01 }).ball([-0.018 * s, -0.009, -0.03], [0.018, 0.013, 0.026], { k: 0.012 }).cone([0, 0, 0.012], [0, 0, -0.02], 0.0195, 0.022, { k: 0.016 });
  J.forEach(([p, q, r], i) => {
    const k = i ? (i === 4 ? 0.88 : 1) : 1.12, d2 = V.norm(V.sub(r, q));
    f.cone(p, q, R * k * 1.06, R * k * 0.92, { k: i ? 0.006 : 0.012 }).cone(q, r, R * k * 0.95, R * k * 0.74, { k: 0.002 }).ball(q, R * k * 1.03, { k: 0.004 });
    if (i) f.ball(V.add(p, [0, 0.0055, 0]), [0.0085, 0.006, 0.009], { k: 0.006 });
    if (claw) m.add(K.tube([[...V.add(r, V.mul(d2, -0.004)), 0.0062], [...V.add(r, V.add(V.mul(d2, 0.012), [0, 0.001, 0])), 0.0045], [...V.add(r, V.add(V.mul(d2, 0.03), [0, -0.008, 0])), 0.0006]], 6), { tone: T.paper, gloss: 0.4, bones: bone(i, 1) });
  });
  const tone = { handschuh: T.white, kralle: T.coal, leder: T.coal, binde: T.paper, haut: T.light, fell: T.grey }[style] ?? T.white;
  m.add(f, { tone, bones: all, h, tris: 1500 * detail, sharp: 6, gloss: style === 'leder' ? 0.35 : 0 });
  const dark = tone > 0.4, st = { tone: dark ? T.ink : T.grey, under: tone, bones: palm };
  if (style === 'handschuh') {
    for (const x of [-0.016, 0, 0.016]) m.stroke(f, [[x * s, 0.03, -0.068], [x * s * 0.95, 0.03, -0.05], [x * s * 0.8, 0.03, -0.026]], 0.0028, st);
  } else if (style === 'binde') {
    for (let i = 0; i < 7; i++) { const z = 0.004 - i * 0.013; m.stroke(f, [[-0.045, 0.004, z - 0.006], [0, 0.03, z], [0.045, 0.004, z - 0.009 * (i % 2 ? 1 : -1)]], 0.0016, st); }
    J.forEach(([p, q, r], i) => [0.3, 0.7].forEach(t => { const c = V.mix(p, q, t); m.stroke(f, [V.add(c, [-0.01, 0.004, 0.002]), V.add(c, [0, 0.012, 0]), V.add(c, [0.01, 0.004, -0.003])], 0.0013, { ...st, bones: bone(i, 0) }); }));
  } else for (const x of [-0.017, 0, 0.017]) m.stroke(f, [[x * s, 0.03, -0.066], [x * s * 0.8, 0.03, -0.038]], 0.0017, st);
  // Falten an den Gelenken
  J.forEach(([p, q], i) => { if (i && style !== 'binde') m.stroke(f, [V.add(q, [-0.006, 0.008, 0]), V.add(q, [0, 0.012, 0.001]), V.add(q, [0.006, 0.008, 0])], 0.0014, { ...st, bones: bone(i, 0) }); });
}

/** Skelett. Rechte Seite liegt bei -x, die Figur schaut nach +z. */
export function skeleton(o = {}) {
  const lean = o.lean ?? 0, b = {
    hips: [null, [0, 0.93, 0]], spine: ['hips', [0, 1.05, 0]], chest: ['spine', [0, 1.2, lean * 0.4]], neck: ['chest', [0, 1.42, lean]], head: ['neck', [0, 1.5, lean + 0.005], [0, 1.72, lean + 0.02]],
    jaw: ['head', [0, 1.565, lean + 0.02], [0, 1.53, lean + 0.1]],
  };
  const e = o.eyes ?? [[0.036, 1.625, 0.075], [-0.036, 1.625, 0.075]];
  b.eyeL = ['head', e[0], V.add(e[0], [0, 0, 0.02])]; b.eyeR = ['head', e[1], V.add(e[1], [0, 0, 0.02])];
  for (const [S, s] of [['L', 1], ['R', -1]]) {
    b['arm' + S] = ['chest', [0.145 * s, 1.375, lean * 0.7]]; b['fore' + S] = ['arm' + S, [0.337 * s, 1.183, lean * 0.7]]; b['hand' + S] = ['fore' + S, [0.525 * s, 0.995, lean * 0.7], [0.58 * s, 0.94, lean * 0.7]];
    fingerJoints(-s).forEach(([p, q, r], i) => { const w = v => handToBody(v, s, lean); b[`f${S}${i}a`] = ['hand' + S, w(p), w(q)]; b[`f${S}${i}b`] = [`f${S}${i}a`, w(q), w(r)]; });
    b['leg' + S] = ['hips', [0.072 * s, 0.92, 0]]; b['shin' + S] = ['leg' + S, [0.08 * s, 0.5, 0.008]]; b['foot' + S] = ['shin' + S, [0.085 * s, 0.085, -0.012], [0.1 * s, 0.03, 0.12]];
  }
  if (o.tail) o.tail.forEach((p, i) => { if (i < o.tail.length - 1) b['tail' + i] = [i ? 'tail' + (i - 1) : 'hips', p, o.tail[i + 1]]; });
  return b;
}
/** Handraum -> Körperraum in Ruhehaltung (s: 1 links am Körper) */
export const handFrame = s => [0, 0, s, D * s, D, 0, -D * s, D, 0];
export function handToBody(v, s, lean = 0) { const r = handFrame(s); return [0.525 * s + r[0] * v[0] + r[3] * v[1] + r[6] * v[2], 0.995 + r[1] * v[0] + r[4] * v[1] + r[7] * v[2], lean * 0.7 + r[2] * v[0] + r[5] * v[1] + r[8] * v[2]]; }
export const SIDES = [['L', 1], ['R', -1]];

export function hands(m, style, lean = 0) {
  for (const [S, s] of SIDES) m.at([0.525 * s, 0.995, lean * 0.7], handFrame(s), 1, () => buildHand(m, -s, style, (i, j) => `f${S}${i}${j ? 'b' : 'a'}`, 'hand' + S, 0.62));
}

/** Ärmel mit Falten. r: [Schulter, Ellbogen, Handgelenk] */
export function sleeves(m, tone, r = [0.043, 0.032, 0.029], o = {}) {
  const l = o.lean ?? 0, z = l * 0.7;
  for (const [S, s] of SIDES) {
    const f = new Form(0.02);
    f.tube([[0.115 * s, 1.385, z, r[0] * 0.95], [0.165 * s, 1.355, z, r[0]], [0.25 * s, 1.27, z - 0.004, (r[0] + r[1]) / 2], [0.337 * s, 1.183, z - 0.006, r[1]], [0.43 * s, 1.09, z, (r[1] + r[2]) / 2], [0.51 * s, 1.01, z, r[2]]], { n: 4 });
    f.warp((x, y, q, d) => { const t = (Math.abs(x) - 0.145) / 0.38, w = Math.exp(-(((t - 0.5) / 0.13) ** 2)) + 0.5 * Math.exp(-(((t - 0.08) / 0.1) ** 2)) + 0.6 * Math.exp(-(((t - 0.93) / 0.1) ** 2)); return d + (o.fold ?? 0.0032) * w * Math.sin(t * 95 + q * 60 + noise(x * 20, y * 20, q * 20) * 2); });
    m.add(f, { tone, bones: ['chest', 'arm' + S, 'fore' + S], h: 0.0055, tris: o.tris ?? 620, sharp: 6 });
    const st = { tone: tone > 0.4 ? T.ink : T.mid, under: tone };
    for (const [t, w] of [[0.44, 0.03], [0.5, 0.034], [0.55, 0.026]]) { const x = 0.145 + t * 0.38, y = 1.375 - t * 0.38; m.stroke(f, [[x * s, y, z + 0.05], [(x + 0.012) * s, y + 0.016, z + 0.04], [(x + w) * s, y + w * 0.4, z + 0.02]], 0.0022, { ...st, bones: ['arm' + S, 'fore' + S] }); }
    if (o.cuff) {
      const c = o.cuff;
      m.at([0.5 * s, 1.02, z], [0, 0, 45 * s], () => {
        m.add(K.lathe([[r[2] + 0.002, 0.022], [r[2] + 0.009, 0.02], [r[2] + 0.012, -0.018], [r[2] + 0.008, -0.022], [r[2] - 0.004, -0.02], [r[2] - 0.006, 0.0]], 16), { tone: c.tone ?? T.paper, bones: 'fore' + S });
        if (c.button) m.add(K.ball(0.006, 8), { tone: c.button, bones: 'fore' + S }, [0, 0, r[2] + 0.013]);
        if (c.shirt) m.add(K.lathe([[r[2] + 0.004, -0.018], [r[2] + 0.005, -0.034], [r[2] - 0.004, -0.034]], 16), { tone: c.shirt, bones: 'fore' + S });
      });
    }
  }
}

/** Beine. r: [Hüfte, Knie, Knöchel] */
export function legs(m, tone, r = [0.058, 0.041, 0.036], o = {}) {
  const f0 = new Form(0.04).ball([0, 1.0, 0], [0.083, 0.06, 0.062]).ball([0, 0.94, -0.004], [0.088, 0.055, 0.064]);
  m.add(f0, { tone, bones: ['hips', 'spine', 'legL', 'legR'], h: 0.007, tris: 260 });
  for (const [S, s] of SIDES) {
    const f = new Form(0.02), e = o.end ?? 0.09;
    f.tube([[0.055 * s, 0.94, 0, r[0]], [0.072 * s, 0.84, 0.004, r[0] * 0.95], [0.08 * s, 0.66, 0.012, (r[0] + r[1]) / 2], [0.08 * s, 0.5, 0.012, r[1]], [0.083 * s, 0.32, -0.004, (r[1] + r[2]) / 2 * 1.06], [0.085 * s, e + 0.02, -0.01, r[2]], [0.085 * s, e, -0.008, r[2] * (o.flare ?? 1.05)]], { n: 4 });
    f.warp((x, y, z, d) => { const w = Math.exp(-(((y - 0.5) / 0.06) ** 2)) + 0.9 * Math.exp(-(((y - e - 0.04) / 0.05) ** 2)) + 0.5 * Math.exp(-(((y - 0.9) / 0.05) ** 2)); return d + (o.fold ?? 0.0036) * w * Math.sin(y * 170 + z * 40 + x * 30 + noise(x * 15, y * 15, z * 15) * 2.2); });
    if (o.shape) o.shape(f, s);
    m.add(f, { tone: o.tones ? o.tones[s > 0 ? 0 : 1] : tone, bones: ['hips', 'leg' + S, 'shin' + S], h: 0.006, tris: o.tris ?? 620, sharp: 6 });
    const tn = o.tones ? o.tones[s > 0 ? 0 : 1] : tone, st = { tone: tn > 0.4 ? T.ink : T.mid, under: tn, bones: ['leg' + S, 'shin' + S] };
    m.stroke(f, [[0.075 * s, 0.86, 0.09], [0.082 * s, 0.7, 0.09], [0.082 * s, 0.53, 0.09]], 0.002, st);
    m.stroke(f, [[0.082 * s, 0.46, 0.09], [0.084 * s, 0.3, 0.09], [0.086 * s, e + 0.05, 0.09]], 0.002, st);
    for (const y of [0.52, 0.485, 0.455]) m.stroke(f, [[(0.05) * s, y + 0.008, 0.07], [0.075 * s, y, 0.09], [0.105 * s, y + 0.012, 0.07]], 0.0022, st);
    for (const y of [e + 0.055, e + 0.032]) m.stroke(f, [[(0.055) * s, y + 0.006, 0.05], [0.085 * s, y - 0.004, 0.07], [0.115 * s, y + 0.007, 0.05]], 0.0022, st);
    if (o.stripes) for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, c = Math.cos(a) * 0.09, d = Math.sin(a) * 0.09; m.stroke(f, [[0.07 * s + c, 0.88, d], [0.08 * s + c, 0.68, 0.01 + d], [0.08 * s + c, 0.5, 0.012 + d], [0.083 * s + c, 0.3, d], [0.085 * s + c, e + 0.02, -0.01 + d]], 0.004, { tone: o.stripes, under: tn, even: true, bones: ['leg' + S, 'shin' + S], seg: 4 }); }
  }
}

/** Schuhe: 'spitz' lang und schmal, 'stiefel' mit Schaft */
export function shoes(m, tone, kind = 'spitz', o = {}) {
  for (const [S, s] of SIDES) {
    const B = 'foot' + S, x = 0.087 * s, f = new Form(0.02), t = 0.018 * s;
    if (kind === 'stiefel') f.tube([[x, 0.3, -0.008, 0.047], [x, 0.2, -0.012, 0.044], [x, 0.1, -0.014, 0.043]], { n: 3 });
    else f.tube([[x, 0.115, -0.012, 0.036], [x, 0.075, -0.012, 0.037]], { n: 2 });
    f.cone([x, 0.045, -0.03], [x + t * 0.5, 0.05, 0.05], 0.037, 0.036).cone([x + t * 0.5, 0.045, 0.05], [x + t, 0.034, o.long ?? 0.15], 0.036, o.tip ?? 0.021);
    if (o.curl) f.tube([[x + t, 0.034, 0.14, 0.022], [x + t * 1.1, 0.045, 0.19, 0.016], [x + t * 1.2, 0.09, 0.205, 0.009], [x + t * 1.1, 0.105, 0.18, 0.005]], { n: 4 });
    f.box([x, -0.05, 0.05], [0.2, 0.062, 0.3], 0.001, { cut: true, k: 0.003 });
    m.add(f, { tone, gloss: o.gloss ?? 0.45, bones: kind === 'stiefel' ? [B, 'shin' + S] : B, h: 0.0055, tris: 520 });
    const sole = [[-0.034, -0.062], [-0.036, 0.0], [-0.028, 0.04], [-0.036, 0.075], [-0.03, 0.12], [-0.012, (o.long ?? 0.15) + 0.014], [0.012, (o.long ?? 0.15) + 0.014], [0.034, 0.115], [0.038, 0.07], [0.03, 0.03], [0.036, -0.01], [0.032, -0.062], [0, -0.076]].map(([a, b]) => [a * s, -b]);
    m.at([x + t * 0.4, 0.007, 0], [90, 0, 0], () => m.add(K.prism(sole.map(p => [p[0], -p[1]]), 0.013, 0.003), { tone: T.ink, bones: B }));
    if (kind !== 'stiefel') m.add(K.box(0.055, 0.02, 0.05, 0.004), { tone: T.ink, bones: B }, [x, 0.012, -0.04]);
    const st = { tone: tone > 0.4 ? T.ink : T.grey, under: tone, bones: B };
    m.stroke(f, [[x - 0.05, 0.05, 0.075], [x + t, 0.1, 0.085], [x + 0.055, 0.05, 0.075]], 0.0022, st);
    if (o.laces !== false) for (let i = 0; i < 4; i++) { const z = 0.018 + i * 0.013; m.stroke(f, [[x - 0.016 + t * 0.4, 0.14 - i * 0.012, z], [x + 0.016 + t * 0.4, 0.14 - i * 0.012, z + 0.008]], 0.0026, { ...st, tone: T.paper }); }
  }
}

/** Oberkörper als Schlauch: rows [[y, Breite, Tiefe, z], …] */
export function torso(rows, o = {}) {
  const f = new Form(0.03), c = curve(rows, 3);
  for (const [y, a, b, z = 0] of c) f.ball([0, y, z], [a, 0.045, b], { k: 0.05 });
  if (o.shoulder) for (const s of [1, -1]) f.ball([o.shoulder[0] * s, o.shoulder[1], o.lean ?? 0], o.shoulder[2], { k: 0.05 });
  if (o.fold) f.warp((x, y, z, d) => d + o.fold * Math.sin(y * 120 + Math.abs(x) * 70 + noise(x * 14, y * 14, z * 14) * 2.5) * Math.exp(-(((y - (o.foldY ?? 1.07)) / 0.07) ** 2)));
  return f;
}
export const TORSO = ['hips', 'spine', 'chest'];

/** Rock, Mantel oder Umhang um den Körper. a0…a1 in Grad (0 = vorn, positiv zur linken Körperseite), rows [[y, Breite, Tiefe, z?], …] */
export function skirt(m, a0, a1, rows, mat, o = {}) {
  const c = curve(rows.map(r => [r[0], r[1], r[2], r[3] ?? 0]), 4), at = v => { const f = v * (c.length - 1), i = Math.min(c.length - 2, Math.floor(f)); return V.mix(c[i].slice(1), c[i + 1].slice(1), f - i).concat(c[i][0] + (c[i + 1][0] - c[i][0]) * (f - i)); };
  const fn = (u, v) => {
    const a = (a0 + (a1 - a0) * u) * Math.PI / 180, [w, d, z, y] = at(v);
    const fo = 1 + (o.fold ?? 0.06) * v * Math.sin(u * (o.waves ?? 7) * Math.PI * 2 + v * 2) ;
    const rag = o.rag && v > 0.99 ? o.rag * (Math.sin(u * 47) * 0.5 + Math.sin(u * 83 + 1) * 0.5) : 0;
    return [Math.sin(a) * w * fo, y + rag, Math.cos(a) * d * fo + z];
  };
  const g = K.sheet(fn, o.nu ?? Math.max(8, Math.round(Math.abs(a1 - a0) / 9)), o.nv ?? 8, o.thick ?? 0.007);
  m.add(g, mat);
  const st = { tone: mat.tone > 0.4 ? T.ink : T.mid, under: mat.tone, bones: mat.bones, lift: 0.0045 };
  if (o.lines !== 0) for (let i = 0; i < (o.lines ?? 5); i++) {
    const u = (i + 0.5) / (o.lines ?? 5), v0 = 0.25 + 0.3 * Math.abs(noise(i * 3.1, 1, 0)), e = 0.01;
    const n = V.norm(V.cross(V.sub(fn(u + e, 0.6), fn(u - e, 0.6)), V.sub(fn(u, 0.61), fn(u, 0.59))));
    m.stroke(null, [fn(u, v0), fn(u, (v0 + 0.95) / 2), fn(u, 0.95)], 0.0028, { ...st, n: V.dot(n, [fn(u, 0.6)[0], 0, fn(u, 0.6)[2]]) < 0 ? V.mul(n, -1) : n });
  }
  return fn;
}

/** Knopfleiste */
export function buttons(m, form, pts, r, mat) { for (const p of pts) { const [q, n] = form.snap(p); m.add(K.ball(r, 8), mat, V.add(q, V.mul(n, r * 0.2))); } }
/** Naht: Linie mit Querstichen */
export function seam(m, form, pts, n, w, o = {}) {
  m.stroke(form, pts, w, o); const c = curve(pts, 8);
  for (let i = 0; i < n; i++) { const p = c[Math.round((i + 0.5) / n * (c.length - 1))], q = c[Math.min(c.length - 1, Math.round((i + 0.5) / n * (c.length - 1)) + 1)], t = V.norm(V.sub(q, p)), g = form.snap(p)[1], s = V.mul(V.norm(V.cross(t, g)), o.len ?? 0.009); m.stroke(form, [V.sub(p, s), V.add(p, s)], w * 1.15, o); }
}
/** Auge: Kugel mit Ringpupille am Knochen */
export function eye(m, B, p, r, o = {}) {
  m.add(new Form(0).ball(p, r), { tone: o.tone ?? T.white, kind: KIND.eye, gloss: 0.7, bones: B, h: r / 6, tris: 150, line: 0.5 });
  const d = V.norm(o.dir ?? [0, 0, 1]), pr = o.pupil ?? 0.4, back = new Form(0).ball(p, r * 1.012);
  back.ball(V.add(p, V.mul(d, r)), r * pr * 1.25, { and: true, k: 0 });
  m.add(back, { tone: T.ink, gloss: 0.6, bones: B, h: r / 8, tris: 60, line: 0 });
  // Schweres Lid: eine Kappe, schräg nach innen gezogen
  if (o.lid !== undefined) {
    const sd = Math.sign(p[0]) || 1, cut = (y, tilt) => ({ and: true, k: 0.001, rot: [0, 0, tilt] });
    const up = new Form(0).ball(p, r * 1.13); up.box(V.add(p, [0, r * (1.0 + (o.open ?? 0.3)), 0]), [r * 3, r, r * 3], 0.0005, cut(0, (o.tilt ?? 14) * sd));
    m.add(up, { tone: o.lid, bones: 'head', h: r / 7, tris: 130, line: 0.7 });
    const lo = new Form(0).ball(p, r * 1.1); lo.box(V.add(p, [0, -r * (1.0 + (o.low ?? 0.5)), 0]), [r * 3, r, r * 3], 0.0005, cut(0, -6 * sd));
    m.add(lo, { tone: o.lid, bones: 'head', h: r / 7, tris: 90, line: 0.5 });
  }
  if (o.veins) for (let i = 0; i < o.veins; i++) { const a = i / o.veins * 6.28 + 0.4, s = [Math.cos(a), Math.sin(a), 0]; m.stroke(back0(p, r), [V.add(p, V.add(V.mul(s, r * 0.98), [0, 0, r * 0.3])), V.add(p, V.add(V.mul([Math.cos(a + 0.2), Math.sin(a + 0.2), 0], r * 0.8), [0, 0, r * 0.6]))], r * 0.05, { tone: T.dark, under: T.white, bones: B, seg: 3 }); }
}
const back0 = (p, r) => new Form(0).ball(p, r * 1.01);
/** Zähne entlang eines Bogens: pts Kurve, dir Richtung, n Anzahl, l Länge */
export function teeth(m, pts, n, l, r, o = {}) {
  const c = curve(pts, 8);
  for (let i = 0; i < n; i++) {
    const f = (i + 0.5) / n, p = c[Math.round(f * (c.length - 1))], len = l * (1 + (o.vary ?? 0.35) * noise(i * 2.3, l * 900, 1)) * (o.fang && (i === o.fang || i === n - 1 - o.fang) ? 1.9 : 1), d = V.mul(V.norm(o.dir ?? [0, -1, 0.12]), len);
    if (o.flat) m.add(K.tube([[...p, r], [...V.add(p, V.mul(d, 0.6)), r * 1.05], [...V.add(p, d), r * 0.72]], 6, { flat: [1, 0.6] }), { tone: o.tone ?? T.paper, gloss: 0.3, bones: o.bones ?? 'head', line: 0.55 });
    else m.add(K.tube([[...p, r], [...V.add(p, V.mul(d, 0.55)), r * 0.62], [...V.add(p, d), 0.0004]], 5), { tone: o.tone ?? T.white, gloss: 0.3, bones: o.bones ?? 'head', line: 0.55 });
  }
}
/** Haarsträhne, Zottel oder Fellspitze */
export function tuft(m, p, d, r, mat) { m.add(K.tube([[...p, r], [...V.add(p, V.add(V.mul(d, 0.5), [0, 0.12 * V.len(d), 0])), r * 0.7], [...V.add(p, d), 0.0005]], 5, { flat: [1, 0.55] }), mat); }
/** Blutspur, die herunterläuft */
export function drip(m, form, p, len, w, bones) { m.stroke(form, [p, V.add(p, [0.002, -len * 0.5, 0]), V.add(p, [0, -len, 0])], w, { bones, kindBlood: 1, tone: T.ink, under: T.ink }); }
export { Model, Form, K, V, T, KIND, curve, noise };
