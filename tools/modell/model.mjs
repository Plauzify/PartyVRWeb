// Sammelt Teile zu einem Modell: Formen, Bauteile aus Polygonen, Tuschelinien, Knochen. Backt Schattierung ein und packt alles.
import * as THREE from 'three';
import { Form, V, rot, turn, curve, noise } from './form.mjs';
export { Form, V, rot, turn, curve, noise };

/** Tuschetöne, empfundene Helligkeit */
export const T = { ink: 0.05, coal: 0.15, dark: 0.27, mid: 0.42, grey: 0.56, light: 0.72, paper: 0.88, white: 0.97 };
export const KIND = { normal: 0, stroke: 1, glow: 2, blood: 3, eye: 4 };

const TAU = Math.PI * 2;

// --- Bauteile aus Polygonen: liefern {pos, nrm, idx} ---
export const K = {
  /** Kasten mit gefasten Kanten, Maße voll */
  box(w, h, d, b = 0.01, seg = 1) {
    b = Math.min(b, w * 0.45, h * 0.45, d * 0.45);
    const H = [w / 2, h / 2, d / 2], pos = [], nrm = [], idx = [], id = {};
    for (let a = 0; a < 3; a++) for (const s of [-1, 1]) {
      const u = (a + 1) % 3, v = (a + 2) % 3, base = pos.length / 3;
      const nu = Math.max(1, Math.round(seg)), nv = nu;
      for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
        const p = [0, 0, 0], n = [0, 0, 0];
        p[a] = s * H[a]; p[u] = (i / nu * 2 - 1) * (H[u] - b); p[v] = (j / nv * 2 - 1) * (H[v] - b); n[a] = s;
        if ((i === 0 || i === nu) && (j === 0 || j === nv)) id[[a, s, i ? 1 : -1, j ? 1 : -1]] = pos.length / 3;
        pos.push(...p); nrm.push(...n);
      }
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
        const q = base + i * (nv + 1) + j, r = q + nv + 1;
        if (s > 0) idx.push(q, r, r + 1, q, r + 1, q + 1); else idx.push(q, r + 1, r, q, q + 1, r + 1);
      }
    }
    const c = (a, s, x) => { const u = (a + 1) % 3, v = (a + 2) % 3; return id[[a, s, x[u], x[v]]]; };
    const tri = (p, q, r) => {
      const A = pos.slice(p * 3, p * 3 + 3), B = pos.slice(q * 3, q * 3 + 3), C = pos.slice(r * 3, r * 3 + 3);
      const n = V.cross(V.sub(B, A), V.sub(C, A));
      if (V.dot(n, V.add(A, V.add(B, C))) > 0) idx.push(p, q, r); else idx.push(p, r, q);
    };
    for (let a = 0; a < 3; a++) {
      const u = (a + 1) % 3, v = (a + 2) % 3;
      for (const su of [-1, 1]) for (const sv of [-1, 1]) {
        const x = [0, 0, 0], y = [0, 0, 0];
        x[u] = y[u] = su; x[v] = y[v] = sv; x[a] = -1; y[a] = 1;
        const p = c(u, su, x), q = c(u, su, y), r = c(v, sv, x), s = c(v, sv, y);
        tri(p, q, r); tri(q, s, r);
      }
    }
    for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) tri(c(0, x, [x, y, z]), c(1, y, [x, y, z]), c(2, z, [x, y, z]));
    return { pos, nrm, idx };
  },
  /** Drehkörper um y aus [[r,y],…]; harte Kanten ab 38 Grad. arc in Umdrehungen */
  lathe(prof, seg = 20, arc = 1) {
    // Profil immer so herum, dass die Flächen nach außen zeigen
    let area = 0; prof.forEach((a, i) => { const b = prof[(i + 1) % prof.length]; area += a[0] * b[1] - b[0] * a[1]; });
    const pos = [], nrm = [], idx = [], P = area < 0 ? prof.slice().reverse() : prof;
    const seen = [];
    for (let i = 0; i < P.length - 1; i++) {
      const dx = P[i + 1][0] - P[i][0], dy = P[i + 1][1] - P[i][1], l = Math.hypot(dx, dy) || 1;
      seen.push([dy / l, -dx / l]);
    }
    const nAt = (i, s) => { const a = seen[i], b = seen[i + s]; if (!b || a[0] * b[0] + a[1] * b[1] < 0.79) return a; const n = [a[0] + b[0], a[1] + b[1]], l = Math.hypot(...n); return [n[0] / l, n[1] / l]; };
    for (let i = 0; i < P.length - 1; i++) {
      if (Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]) < 1e-6) continue;
      const base = pos.length / 3, na = nAt(i, -1), nb = nAt(i, 1);
      for (let j = 0; j <= seg; j++) {
        const a = j / seg * TAU * arc, c = Math.cos(a), s = Math.sin(a);
        pos.push(P[i][0] * c, P[i][1], P[i][0] * s, P[i + 1][0] * c, P[i + 1][1], P[i + 1][0] * s);
        nrm.push(na[0] * c, na[1], na[0] * s, nb[0] * c, nb[1], nb[0] * s);
      }
      for (let j = 0; j < seg; j++) {
        const q = base + j * 2;
        if (P[i][0] > 1e-6) idx.push(q, q + 1, q + 2);
        if (P[i + 1][0] > 1e-6) idx.push(q + 1, q + 3, q + 2);
      }
    }
    return { pos, nrm, idx };
  },
  cyl(r, h, seg = 16, bevel = 0.006, r2 = r) {
    const b = Math.min(bevel, h * 0.4, r * 0.4, Math.max(r2, 0.001) * 0.4);
    return K.lathe([[0, -h / 2], [r - b, -h / 2], [r, -h / 2 + b], [r2, h / 2 - b], [Math.max(0, r2 - b), h / 2], [0, h / 2]], seg);
  },
  ball(r, seg = 14) {
    if (Array.isArray(r)) { const g = K.ball(1, seg); for (let i = 0; i < g.pos.length; i += 3) { const n = [g.nrm[i] / r[0], g.nrm[i + 1] / r[1], g.nrm[i + 2] / r[2]], l = Math.hypot(...n) || 1; for (let k = 0; k < 3; k++) { g.pos[i + k] *= r[k]; g.nrm[i + k] = n[k] / l; } } return g; }
    const n = Math.max(6, seg >> 1), p = []; for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + Math.PI * i / n; p.push([Math.max(0, Math.cos(a) * r), Math.sin(a) * r]); } return K.lathe(p, seg); },
  torus(R, r, seg = 24, sub = 8) { const p = []; for (let i = 0; i <= sub; i++) { const a = -TAU * i / sub; p.push([R + Math.cos(a) * r, -Math.sin(a) * r]); } return K.lathe(p, seg); },
  /** Schlauch durch [x,y,z,r]; flat: Querschnitt [breit, dick] */
  tube(pts, seg = 8, o = {}) {
    const c = o.n === 0 ? pts : curve(pts, o.n ?? 4), pos = [], nrm = [], idx = [], n = c.length;
    let up = o.up ?? [0, 1, 0];
    const fl = o.flat ?? [1, 1];
    for (let i = 0; i < n; i++) {
      const t = V.norm(V.sub(c[Math.min(n - 1, i + 1)], c[Math.max(0, i - 1)]));
      if (Math.abs(V.dot(t, up)) > 0.98) up = Math.abs(t[0]) < 0.8 ? [1, 0, 0] : [0, 0, 1];
      const x = V.norm(V.cross(t, up)), y = V.cross(x, t); up = y;
      for (let j = 0; j <= seg; j++) {
        const a = j / seg * TAU, cs = Math.cos(a), sn = Math.sin(a), r = c[i][3];
        const d = V.add(V.mul(x, cs * fl[0]), V.mul(y, sn * fl[1]));
        pos.push(c[i][0] + d[0] * r, c[i][1] + d[1] * r, c[i][2] + d[2] * r);
        nrm.push(...V.norm(V.add(V.mul(x, cs / fl[0]), V.mul(y, sn / fl[1]))));
      }
      if (i) for (let j = 0; j < seg; j++) { const q = (i - 1) * (seg + 1) + j, r = q + seg + 1; idx.push(q, r, q + 1, q + 1, r, r + 1); }
    }
    for (const e of [0, n - 1]) if (c[e][3] > 0.0008 && !o.open) {
      const t = V.mul(V.norm(V.sub(c[Math.min(n - 1, e + 1)], c[Math.max(0, e - 1)])), e ? 1 : -1), b = pos.length / 3;
      pos.push(c[e][0], c[e][1], c[e][2]); nrm.push(...t);
      for (let j = 0; j <= seg; j++) { const q = (e * (seg + 1) + j) * 3; pos.push(pos[q], pos[q + 1], pos[q + 2]); nrm.push(...t); }
      for (let j = 0; j < seg; j++) if (e) idx.push(b, b + 2 + j, b + 1 + j); else idx.push(b, b + 1 + j, b + 2 + j);
    }
    return { pos, nrm, idx };
  },
  /** Tuch aus fn(u,v) -> [x,y,z], u und v von 0 bis 1, dick in m */
  sheet(fn, nu = 12, nv = 8, thick = 0.006) {
    const pos = [], nrm = [], idx = [], P = [], Nn = [], w = nv + 1;
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) P.push(fn(i / nu, j / nv));
    const at = (i, j) => P[Math.max(0, Math.min(nu, i)) * w + Math.max(0, Math.min(nv, j))];
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) Nn.push(V.norm(V.cross(V.sub(at(i + 1, j), at(i - 1, j)), V.sub(at(i, j + 1), at(i, j - 1)))));
    for (const s of [1, -1]) {
      const b = pos.length / 3;
      P.forEach((p, k) => { const edge = k % w === 0 || k % w === nv || k < w || k >= nu * w; pos.push(...V.add(p, V.mul(Nn[k], s * thick * (edge ? 0.2 : 0.5)))); nrm.push(...V.mul(Nn[k], s)); });
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const q = b + i * w + j, r = q + w; if (s > 0) idx.push(q, r, r + 1, q, r + 1, q + 1); else idx.push(q, r + 1, r, q, q + 1, r + 1); }
    }
    const n = P.length, rim = []; for (let i = 0; i <= nu; i++) rim.push(i * w); for (let j = 1; j <= nv; j++) rim.push(nu * w + j); for (let i = nu - 1; i >= 0; i--) rim.push(i * w + nv); for (let j = nv - 1; j >= 0; j--) rim.push(j);
    for (let k = 0; k < rim.length - 1; k++) { const a = rim[k], b = rim[k + 1]; idx.push(a, a + n, b, b, a + n, b + n); }
    return { pos, nrm, idx };
  },
  /** Ausgestanzte Fläche in xy, Dicke d in z, gefaste Kante. holes: Löcher */
  prism(poly, d, bevel = 0.004, holes = []) {
    const area = p => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0);
    const O = area(poly) < 0 ? poly.slice().reverse() : poly, Hs = holes.map(h => area(h) > 0 ? h.slice().reverse() : h);
    const pos = [], nrm = [], idx = [], b = Math.min(bevel, d * 0.4);
    const inset = p => p.map((a, i) => {
      const q = p[(i + p.length - 1) % p.length], r = p[(i + 1) % p.length];
      const n1 = V.norm([-(a[1] - q[1]), a[0] - q[0], 0]), n2 = V.norm([-(r[1] - a[1]), r[0] - a[0], 0]);
      const m = V.norm(V.add(n1, n2)), k = b / Math.max(0.4, V.dot(m, n1));
      return [a[0] + m[0] * k, a[1] + m[1] * k];
    });
    const rings = [O, ...Hs], ins = rings.map(inset);
    const tr = THREE.ShapeUtils.triangulateShape(ins[0].map(p => new THREE.Vector2(...p)), ins.slice(1).map(h => h.map(p => new THREE.Vector2(...p))));
    const all = ins.flat();
    for (const s of [1, -1]) { const q = pos.length / 3; for (const p of all) { pos.push(p[0], p[1], s * d / 2); nrm.push(0, 0, s); } for (const t of tr) s > 0 ? idx.push(q + t[0], q + t[1], q + t[2]) : idx.push(q + t[0], q + t[2], q + t[1]); }
    rings.forEach((R, k) => {
      for (let i = 0; i < R.length; i++) {
        const j = (i + 1) % R.length, a = R[i], c = R[j], a2 = ins[k][i], c2 = ins[k][j], n = V.norm([c[1] - a[1], -(c[0] - a[0]), 0]);
        const q = pos.length / 3, z = d / 2 - b;
        pos.push(a2[0], a2[1], d / 2, c2[0], c2[1], d / 2, a[0], a[1], z, c[0], c[1], z, a[0], a[1], -z, c[0], c[1], -z, a2[0], a2[1], -d / 2, c2[0], c2[1], -d / 2);
        nrm.push(0, 0, 1, 0, 0, 1, ...n, ...n, ...n, ...n, 0, 0, -1, 0, 0, -1);
        for (const [x, y, u, v] of [[0, 1, 2, 3], [2, 3, 4, 5], [4, 5, 6, 7]]) idx.push(q + x, q + u, q + y, q + y, q + u, q + v);
      }
    });
    return { pos, nrm, idx };
  },
};

function weld(m) {
  const key = i => Math.round(m.pos[i * 3] * 2e4) + ',' + Math.round(m.pos[i * 3 + 1] * 2e4) + ',' + Math.round(m.pos[i * 3 + 2] * 2e4);
  const map = new Map(), n = m.pos.length / 3;
  for (let i = 0; i < n; i++) { const k = key(i); let a = map.get(k); if (!a) map.set(k, a = []); const v = [m.nrm[i * 3], m.nrm[i * 3 + 1], m.nrm[i * 3 + 2]]; if (!a.some(b => V.dot(b, v) > 0.98)) a.push(v); }
  const hull = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const s = V.norm(map.get(key(i)).reduce(V.add, [0, 0, 0])); hull.set(s, i * 3); }
  return hull;
}

export class Model {
  /** o.bones: {name:[parent, [x,y,z], [endx,endy,endz]?]}, o.ground: steht auf y=0, o.ao: Reichweite der Schattierung */
  constructor(o = {}) {
    this.o = o; this.parts = []; this.points = {}; this.st = []; this.m = { p: [0, 0, 0], r: rot(), s: 1 };
    this.bones = o.bones ? Object.entries(o.bones).map(([name, b]) => ({ name, parent: b[0], pos: b[1], end: b[2] ?? null })) : null;
    if (this.bones) for (const b of this.bones) if (!b.end) { const c = this.bones.find(x => x.parent === b.name); b.end = c ? c.pos : V.add(b.pos, [0, 0.05, 0]); }
  }
  /** Alles in fn verschoben, gedreht (Grad) und skaliert */
  at(p, r, s, fn) {
    if (typeof r === 'function') { fn = r; r = [0, 0, 0]; s = 1; } else if (typeof s === 'function') { fn = s; s = 1; }
    const a = this.m, R = r.length === 9 ? r : rot(r);
    this.st.push(a);
    const mm = []; for (let i = 0; i < 3; i++) mm.push(...turn(a.r, R.slice(i * 3, i * 3 + 3)));
    this.m = { p: V.add(a.p, V.mul(turn(a.r, p), a.s)), r: mm, s: a.s * s };
    fn(this); this.m = this.st.pop(); return this;
  }
  /** n-mal rund um y */
  ring(n, fn, from = 0, arc = 360) { for (let i = 0; i < n; i++) this.at([0, 0, 0], [0, from + arc * i / n, 0], () => fn(i)); return this; }
  mirrorX(fn) { fn(1); fn(-1); return this; }
  xf(p) { return V.add(this.m.p, V.mul(turn(this.m.r, p), this.m.s)); }
  point(name, p) { this.points[name] = this.xf(p).map(v => +v.toFixed(4)); return this; }

  /** Bauteil aus K.* oder Form. mat: Ton oder {tone, gloss, kind, bones, line, h, tris} */
  add(g, mat = {}, p, r) {
    if (p) return this.at(p, r ?? [0, 0, 0], () => this.add(g, mat));
    if (typeof mat === 'number') mat = { tone: mat };
    if (g instanceof Form) g = g.mesh(mat.h ?? 0.006, mat.tris ?? 1200, mat.err ?? 0.012);
    const n = g.pos.length / 3, pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { pos.set(this.xf(g.pos.slice(i * 3, i * 3 + 3)), i * 3); nrm.set(turn(this.m.r, g.nrm.slice(i * 3, i * 3 + 3)), i * 3); }
    for (let i = 0; i < pos.length; i++) if (!Number.isFinite(pos[i]) || !Number.isFinite(nrm[i])) throw Error('Ungültige Zahl in einem Bauteil');
    this.parts.push({ pos, nrm, idx: Array.from(g.idx), mat: { tone: T.grey, gloss: 0, kind: 0, line: 1, ...mat }, w: g.w });
    return this;
  }
  /** Tuschelinie auf einer Form (oder frei mit o.n als Normale). pts: Punkte, w: Breite in m */
  stroke(form, pts, w = 0.004, o = {}) {
    let c = curve(pts, o.seg ?? 3);
    const nr = [];
    c = c.map(p => { if (!form) { nr.push(o.n ?? [0, 0, 1]); return p; } const [q, n] = form.snap(p); nr.push(n); return V.add(q, V.mul(n, o.lift ?? 0.0008)); });
    if (!form) c = c.map(p => V.add(p, V.mul(V.norm(o.n ?? [0, 0, 1]), o.lift ?? 0.0008)));
    const pos = [], nrm = [], idx = [], ws = [], n = c.length;
    for (let i = 0; i < n; i++) {
      const t = V.norm(V.sub(c[Math.min(n - 1, i + 1)], c[Math.max(0, i - 1)])), s = V.norm(V.cross(t, nr[i])), f = i / (n - 1);
      const k = o.even ? 1 : Math.max(0.12, Math.min(1, Math.min(f, 1 - f) * 3.2) ** 0.6) * (0.85 + 0.3 * noise(i * 0.7, w * 999, pts[0][1] * 50));
      const h = V.mul(s, w * 0.5 * k);
      pos.push(...V.sub(c[i], h), ...V.add(c[i], h)); nrm.push(...nr[i], ...nr[i]); ws.push(w * k, w * k);
      if (i) { const q = i * 2; idx.push(q - 2, q - 1, q, q, q - 1, q + 1); }
    }
    return this.add({ pos, nrm, idx, w: ws }, { tone: T.ink, under: T.paper, ...o, kind: o.kindBlood ? KIND.blood : KIND.stroke, line: 0 });
  }
  /** Mehrere kurze Linien nebeneinander zwischen zwei Kurven a und b (Schraffur, Nähte, Falten) */
  hatch(form, a, b, n, w, o = {}) {
    for (let i = 0; i < n; i++) { const t = n === 1 ? 0.5 : i / (n - 1), at = c => { const f = t * (c.length - 1), j = Math.min(c.length - 2, Math.floor(f)); return V.mix(c[j], c[j + 1], f - j); }; const p = at(a), q = at(b); this.stroke(form, [p, V.mix(p, q, 0.5), q], w, o); }
    return this;
  }

  bake() {
    const P = [], N = [], H = [], C = [], W = [], S = [], SW = [], I = [];
    const names = this.bones?.map(b => b.name);
    for (const p of this.parts) {
      const base = P.length / 3, n = p.pos.length / 3, hull = weld(p), m = p.mat;
      let allow = null;
      if (this.bones) { const l = m.bones ? [].concat(m.bones) : names; allow = l.map(x => { const i = names.indexOf(x); if (i < 0) throw Error('Knochen fehlt: ' + x); return i; }); }
      for (let i = 0; i < n; i++) {
        const v = [p.pos[i * 3], p.pos[i * 3 + 1], p.pos[i * 3 + 2]];
        P.push(...v); N.push(p.nrm[i * 3], p.nrm[i * 3 + 1], p.nrm[i * 3 + 2]); H.push(hull[i * 3], hull[i * 3 + 1], hull[i * 3 + 2]);
        const f = 3.2 / (this.o.size ?? 0.5);
        W.push(p.w ? p.w[i] * (this.m.s) : 0, m.line * (0.8 + 0.45 * noise(v[0] * f, v[1] * f, v[2] * f)));
        const tone = typeof m.tone === 'function' ? m.tone(v, [p.nrm[i * 3], p.nrm[i * 3 + 1], p.nrm[i * 3 + 2]]) : m.tone;
        C.push(tone, 1, m.kind === 1 ? m.under : m.gloss, m.kind);
        if (allow) {
          let l = allow.map(b => { const B = this.bones[b], ab = V.sub(B.end, B.pos), t = Math.max(0, Math.min(1, V.dot(V.sub(v, B.pos), ab) / (V.dot(ab, ab) || 1e-9))); return [b, 1 / (V.len(V.sub(v, V.add(B.pos, V.mul(ab, t)))) + 0.004) ** (m.sharp ?? 5)]; });
          l.sort((a, b) => b[1] - a[1]); l = l.slice(0, 4);
          const s = l.reduce((a, b) => a + b[1], 0); l = l.map(([b, w]) => [b, w / s]).filter(x => x[1] > 0.04);
          const s2 = l.reduce((a, b) => a + b[1], 0);
          for (let k = 0; k < 4; k++) { S.push(l[k]?.[0] ?? 0); SW.push(l[k] ? l[k][1] / s2 : 0); }
        }
      }
      for (const i of p.idx) I.push(base + i);
    }
    this._ao(P, N, C, I);
    return { P, N, H, C, W, S, SW, I };
  }

  _ao(P, N, C, I) {
    if (this.o.ao === 0) return;
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (let i = 0; i < P.length; i++) { lo[i % 3] = Math.min(lo[i % 3], P[i]); hi[i % 3] = Math.max(hi[i % 3], P[i]); }
    const size = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]), far = this.o.ao ?? Math.min(1.2, size * 0.28), eps = Math.max(0.0015, size * 0.0008);
    // Dreiecke und Baum liegen flach in Zahlenfeldern, sonst dauert das Minuten.
    const list = []; for (let i = 0; i < I.length; i += 3) if (C[I[i] * 4 + 3] !== 1) list.push(i);
    const nt = list.length, G = new Float64Array(nt * 9), cx = [new Float64Array(nt), new Float64Array(nt), new Float64Array(nt)], tb = new Float64Array(nt * 6);
    list.forEach((i, t) => {
      const A = I[i] * 3, B = I[i + 1] * 3, D = I[i + 2] * 3;
      for (let k = 0; k < 3; k++) {
        G[t * 9 + k] = P[A + k]; G[t * 9 + 3 + k] = P[B + k] - P[A + k]; G[t * 9 + 6 + k] = P[D + k] - P[A + k];
        cx[k][t] = (P[A + k] + P[B + k] + P[D + k]) / 3; tb[t * 6 + k] = Math.min(P[A + k], P[B + k], P[D + k]); tb[t * 6 + 3 + k] = Math.max(P[A + k], P[B + k], P[D + k]);
      }
    });
    const ord = new Uint32Array(nt).map((_, i) => i), box = [], meta = []; // meta: [erstes Dreieck, Anzahl, Sprungziel]
    const build = (from, to) => {
      const n = meta.length / 3; meta.push(from, to - from, 0);
      const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9];
      for (let j = from; j < to; j++) for (let k = 0; k < 3; k++) { a[k] = Math.min(a[k], tb[ord[j] * 6 + k]); b[k] = Math.max(b[k], tb[ord[j] * 6 + 3 + k]); }
      box.push(...a, ...b);
      if (to - from > 5) {
        const d = b.map((v, k) => v - a[k]), c = cx[d[0] > d[1] ? (d[0] > d[2] ? 0 : 2) : (d[1] > d[2] ? 1 : 2)], mid = (from + to) >> 1;
        ord.subarray(from, to).sort((x, y) => c[x] - c[y]);
        meta[n * 3 + 1] = 0; build(from, mid); build(mid, to);
      }
      meta[n * 3 + 2] = meta.length / 3;
    };
    if (nt) build(0, nt);
    const Bx = new Float64Array(box), Me = new Int32Array(meta), nn = Me.length / 3;
    const hit = (o, d, max) => {
      const ox = o[0], oy = o[1], oz = o[2], dx = d[0], dy = d[1], dz = d[2], ix = 1 / (dx || 1e-9), iy = 1 / (dy || 1e-9), iz = 1 / (dz || 1e-9);
      let best = max, n = 0;
      while (n < nn) {
        const q = n * 6;
        let a = (Bx[q] - ox) * ix, b = (Bx[q + 3] - ox) * ix, t0 = a < b ? a : b, t1 = a < b ? b : a;
        a = (Bx[q + 1] - oy) * iy; b = (Bx[q + 4] - oy) * iy; if (a > b) { const c = a; a = b; b = c; } if (a > t0) t0 = a; if (b < t1) t1 = b;
        a = (Bx[q + 2] - oz) * iz; b = (Bx[q + 5] - oz) * iz; if (a > b) { const c = a; a = b; b = c; } if (a > t0) t0 = a; if (b < t1) t1 = b;
        if (t1 < 0 || t0 > t1 || t0 > best) { n = Me[n * 3 + 2]; continue; }
        for (let j = Me[n * 3], e = j + Me[n * 3 + 1]; j < e; j++) {
          const g = ord[j] * 9, e1x = G[g + 3], e1y = G[g + 4], e1z = G[g + 5], e2x = G[g + 6], e2y = G[g + 7], e2z = G[g + 8];
          const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz;
          if (det < 1e-13 && det > -1e-13) continue;
          const f = 1 / det, sx = ox - G[g], sy = oy - G[g + 1], sz = oz - G[g + 2], u = f * (sx * px + sy * py + sz * pz);
          if (u < 0 || u > 1) continue;
          const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = f * (dx * qx + dy * qy + dz * qz);
          if (v < 0 || u + v > 1) continue;
          const t = f * (e2x * qx + e2y * qy + e2z * qz);
          if (t > 0 && t < best) best = t;
        }
        n++;
      }
      return best;
    };
    const R = 30, dirs = [];
    for (let i = 0; i < R; i++) { const z = Math.sqrt(1 - (i + 0.5) / R), a = i * 2.399963, s = Math.sqrt(1 - z * z); dirs.push([Math.cos(a) * s, Math.sin(a) * s, z]); }
    const memo = new Map();
    for (let i = 0; i < P.length / 3; i++) {
      const p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], n = V.norm([N[i * 3], N[i * 3 + 1], N[i * 3 + 2]]);
      const key = p.map(v => Math.round(v * 5000)).join() + n.map(v => Math.round(v * 6)).join();
      let ao = memo.get(key);
      if (ao === undefined) {
        const t = V.norm(V.cross(n, Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), b = V.cross(n, t), o = V.add(p, V.mul(n, eps));
        let s = 0;
        for (const d of dirs) {
          const w = [t[0] * d[0] + b[0] * d[1] + n[0] * d[2], t[1] * d[0] + b[1] * d[1] + n[1] * d[2], t[2] * d[0] + b[2] * d[1] + n[2] * d[2]];
          let h = hit(o, w, far);
          if (this.o.ground && w[1] < -0.001) h = Math.min(h, Math.max(0, -o[1] / w[1]));
          s += Math.min(1, h / far);
        }
        ao = s / R; memo.set(key, ao);
      }
      C[i * 4 + 1] = Math.min(1, ao * 1.12);
    }
  }

  /** Binärblock und Verzeichniseintrag */
  pack() {
    const g = this.bake(), n = g.P.length / 3, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (let i = 0; i < g.P.length; i++) { lo[i % 3] = Math.min(lo[i % 3], g.P[i]); hi[i % 3] = Math.max(hi[i % 3], g.P[i]); }
    const span = lo.map((v, i) => Math.max(1e-6, hi[i] - v)), wide = n > 65535, parts = [];
    const p16 = new Uint16Array(n * 3), nr = new Int8Array(n * 4), hu = new Int8Array(n * 4), co = new Uint8Array(n * 4);
    const q = v => Math.max(-127, Math.min(127, Math.round(v * 127)));
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 3; k++) { p16[i * 3 + k] = Math.round((g.P[i * 3 + k] - lo[k]) / span[k] * 65535); nr[i * 4 + k] = q(g.N[i * 3 + k]); hu[i * 4 + k] = q(g.H[i * 3 + k]); }
      nr[i * 4 + 3] = Math.min(127, Math.round(g.W[i * 2] * 5000)); hu[i * 4 + 3] = Math.max(0, Math.min(127, Math.round(g.W[i * 2 + 1] * 100)));
      for (let k = 0; k < 3; k++) co[i * 4 + k] = Math.max(0, Math.min(255, Math.round(g.C[i * 4 + k] * 255)));
      co[i * 4 + 3] = g.C[i * 4 + 3];
    }
    parts.push(p16, nr, hu, co);
    if (this.bones) {
      const w = new Uint8Array(n * 4);
      for (let i = 0; i < n; i++) { let s = 0; for (let k = 1; k < 4; k++) { w[i * 4 + k] = Math.round(g.SW[i * 4 + k] * 255); s += w[i * 4 + k]; } w[i * 4] = 255 - s; }
      parts.push(new Uint8Array(g.S), w);
    }
    parts.push(wide ? new Uint32Array(g.I) : new Uint16Array(g.I));
    const bufs = []; let len = 0;
    for (const a of parts) { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = (4 - (b.length % 4)) % 4; bufs.push(b, Buffer.alloc(pad)); len += b.length + pad; }
    return { data: Buffer.concat(bufs, len), head: { v: n, i: g.I.length, wide, lo: lo.map(v => +v.toFixed(5)), span: span.map(v => +v.toFixed(5)), points: this.points, bones: this.bones?.map(b => ({ n: b.name, p: b.parent, at: b.pos.map(v => +v.toFixed(4)), end: b.end.map(v => +v.toFixed(4)) })) } };
  }
}
/** Ein Blutspritzer als flache Form (Größe 1, Laufnasen nach -y): unregelmäßiger Fleck, Nasen mit Tropfen, Sprenkel ringsum */
export function spritzer(seed, flach = false) {
  const P = [], I = [], N = (a, b) => noise(a * 1.7 + 0.3, seed * 2.31 + b, 5.5), fan = (cx, cy, pts) => { const o = P.length; P.push([cx, cy], ...pts); for (let i = 0; i < pts.length; i++) I.push(o, o + 1 + i, o + 1 + (i + 1) % pts.length); };
  const f = [N(1, 1) * 3, N(2, 1) * 3, N(3, 1) * 3], g = 1 + 0.35 * N(4, 1); fan(0, 0, Array.from({ length: 20 }, (_, i) => { const w = i / 20 * TAU, r = 0.6 + 0.13 * Math.sin(w * 2 + f[0]) + 0.1 * Math.sin(w * 3 + f[1]) + 0.08 * Math.sin(w * 5 + f[2]); return [Math.cos(w) * r * g, Math.sin(w) * r / g]; }));
  const n = flach ? 0 : 2 + Math.round(1.2 + 1.4 * N(5, 2)); for (let i = 0; i < n; i++) { const x = (n > 1 ? i / (n - 1) - 0.5 : 0) * 0.85 * g + 0.12 * N(i, 3), l = 0.75 + 1.5 * Math.abs(N(i * 3, 4)), b = 0.065 + 0.03 * Math.abs(N(i, 6)), y0 = -0.25; fan(x, y0 - l * 0.5, [[x - b * 1.7, y0], [x - b, y0 - 0.35], [x - b * 0.62, y0 - l * 0.7], [x - b * 1.15, y0 - l], [x - b * 0.6, y0 - l - b * 1.3], [x + b * 0.6, y0 - l - b * 1.3], [x + b * 1.15, y0 - l], [x + b * 0.62, y0 - l * 0.7], [x + b, y0 - 0.35], [x + b * 1.7, y0]]); }
  for (let i = 0; i < (flach ? 7 : 5); i++) { const w = i * 2.4 + N(i, 7) * 1.5, d = 0.95 + 0.6 * Math.abs(N(i, 8)), r = 0.05 + 0.09 * Math.abs(N(i, 9)), c = Math.cos(w), s_ = Math.sin(w); fan(c * d, s_ * d, Array.from({ length: 7 }, (_, k) => { const a = k / 7 * TAU, q = r * (k === 0 ? 1.7 : 1); return [c * d + (c * Math.cos(a) - s_ * Math.sin(a)) * q, s_ * d + (s_ * Math.cos(a) + c * Math.sin(a)) * q]; })); } return { P, I };
}
/** Blutflecke auf eine Form setzen: [[Ort, Größe], …] */
export function klecks(m, f, pts, bones) { pts.forEach(([p, r], q) => { const [a, n] = f.snap(p, 10), flach = Math.abs(n[1]) > 0.75, t = V.norm(V.cross(Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], n)), b = V.cross(n, t), S = spritzer(q * 1.37 + p[0] * 53 + p[1] * 31 + r * 97, flach), pos = [], nrm = []; for (const [x, y] of S.P) { const z = V.add(a, V.add(V.mul(t, x * r), V.mul(b, y * r))); let c = f.snap(z, 8)[0]; if (V.len(V.sub(c, z)) > r * 1.4) c = z; pos.push(...V.add(c, V.mul(n, r * 0.035))); nrm.push(...n); } m.add({ pos, nrm, idx: S.I.slice() }, { tone: T.ink, gloss: 0.8, kind: KIND.blood, bones, line: 0 }); }); }
