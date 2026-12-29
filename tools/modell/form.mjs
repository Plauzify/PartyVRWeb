// Organische Formen als Distanzfeld: Grundkörper weich verschmelzen, ausschneiden, danach vernetzen.
// Alle Maße in Metern, y zeigt nach oben, Figuren schauen nach +z.
import { MeshoptSimplifier } from 'meshoptimizer';
await MeshoptSimplifier.ready;

export const V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: a => Math.hypot(a[0], a[1], a[2]),
  norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  mix: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
};

/** Drehmatrix aus Grad, Reihenfolge Y·X·Z, spaltenweise */
export function rot(r = [0, 0, 0]) {
  const [x, y, z] = r.map(v => v * Math.PI / 180);
  const cx = Math.cos(x), sx = Math.sin(x), cy = Math.cos(y), sy = Math.sin(y), cz = Math.cos(z), sz = Math.sin(z);
  return [
    cy * cz + sy * sx * sz, cx * sz, -sy * cz + cy * sx * sz,
    -cy * sz + sy * sx * cz, cx * cz, sy * sz + cy * sx * cz,
    sy * cx, -sx, cy * cx,
  ];
}
export const turn = (m, p) => [m[0] * p[0] + m[3] * p[1] + m[6] * p[2], m[1] * p[0] + m[4] * p[1] + m[7] * p[2], m[2] * p[0] + m[5] * p[1] + m[8] * p[2]];

/** Weiche Kurve durch Punkte, n Zwischenschritte je Abschnitt. Punkte dürfen beliebig viele Werte tragen. */
export function curve(pts, n = 6) {
  const w = Math.max(...pts.map(p => p.length));
  if (pts.some(p => p.length < w)) pts = pts.map(p => [...p, ...Array(w - p.length).fill(0)]);
  if (pts.length < 3) return pts.map(p => p.slice());
  const out = [];
  const at = i => pts[Math.max(0, Math.min(pts.length - 1, i))];
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let j = 0; j < n; j++) {
      const t = j / n, t2 = t * t, t3 = t2 * t;
      out.push(b.map((_, k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3)));
    }
  }
  out.push(at(pts.length - 1).slice());
  return out;
}

const hash = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  let fx = x - xi, fy = y - yi, fz = z - zi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  const l = (a, b, t) => a + (b - a) * t;
  return l(l(l(hash(xi, yi, zi), hash(xi + 1, yi, zi), fx), l(hash(xi, yi + 1, zi), hash(xi + 1, yi + 1, zi), fx), fy),
    l(l(hash(xi, yi, zi + 1), hash(xi + 1, yi, zi + 1), fx), l(hash(xi, yi + 1, zi + 1), hash(xi + 1, yi + 1, zi + 1), fx), fy), fz) * 2 - 1;
}

function poly2(pts) {
  const n = pts.length;
  return (x, y) => {
    let d = 1e18, s = 1;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const ax = pts[i][0], ay = pts[i][1], ex = pts[j][0] - ax, ey = pts[j][1] - ay, wx = x - ax, wy = y - ay;
      const t = Math.max(0, Math.min(1, (wx * ex + wy * ey) / (ex * ex + ey * ey || 1e-12)));
      const bx = wx - ex * t, by = wy - ey * t;
      d = Math.min(d, bx * bx + by * by);
      const c1 = y >= ay, c2 = y < pts[j][1], c3 = ex * wy > ey * wx;
      if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s = -s;
    }
    return s * Math.sqrt(d);
  };
}

export class Form {
  constructor(k = 0.01) { this.ops = []; this.k0 = k; this.skin = []; this._mir = false; }

  /** Alles, was fn anlegt, entsteht zusätzlich an x = 0 gespiegelt. */
  mirror(fn) { this._mir = true; fn(this); this._mir = false; return this; }

  _push(fn, c, r, o = {}) {
    const op = { fn, c, r, k: o.k ?? this.k0, type: o.cut ? 1 : o.and ? 2 : 0 };
    this.ops.push(op);
    if (this._mir) this.ops.push({ ...op, fn: (x, y, z) => fn(-x, y, z), c: [-c[0], c[1], c[2]] });
    return this;
  }
  _local(fn, p, r, o) {
    if (!r) return fn2 => fn2;
    return null;
  }
  _place(fn, p, o) {
    const [px, py, pz] = p;
    if (!o.rot) return (x, y, z) => fn(x - px, y - py, z - pz);
    const m = rot(o.rot);
    return (x, y, z) => { x -= px; y -= py; z -= pz; return fn(m[0] * x + m[1] * y + m[2] * z, m[3] * x + m[4] * y + m[5] * z, m[6] * x + m[7] * y + m[8] * z); };
  }
  ball(p, r, o = {}) {
    if (typeof r === 'number') return this._push((x, y, z) => Math.hypot(x - p[0], y - p[1], z - p[2]) - r, p, r, o);
    const [a, b, c] = r;
    const f = (x, y, z) => { const k0 = Math.hypot(x / a, y / b, z / c), k1 = Math.hypot(x / (a * a), y / (b * b), z / (c * c)); return k1 < 1e-9 ? -Math.min(a, b, c) : k0 * (k0 - 1) / k1; };
    return this._push(this._place(f, p, o), p, Math.max(a, b, c), o);
  }
  /** Rundkegel von a nach b */
  cone(a, b, ra, rb = ra, o = {}) {
    const ba = V.sub(b, a), l2 = V.dot(ba, ba) || 1e-12, rr = ra - rb, a2 = l2 - rr * rr, il2 = 1 / l2;
    const [bx, by, bz] = ba, [ax, ay, az] = a;
    const f = a2 <= 0 ? (ra > rb ? (x, y, z) => Math.hypot(x - a[0], y - a[1], z - a[2]) - ra : (x, y, z) => Math.hypot(x - b[0], y - b[1], z - b[2]) - rb) : (x, y, z) => {
      const px = x - ax, py = y - ay, pz = z - az, yy = px * bx + py * by + pz * bz, zz = yy - l2;
      const qx = px * l2 - bx * yy, qy = py * l2 - by * yy, qz = pz * l2 - bz * yy, x2 = qx * qx + qy * qy + qz * qz, y2 = yy * yy * l2, z2 = zz * zz * l2;
      const k = Math.sign(rr) * rr * rr * x2;
      if (Math.sign(zz) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - rb;
      if (Math.sign(yy) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - ra;
      return (Math.sqrt(x2 * a2 * il2) + yy * rr) * il2 - ra;
    };
    const l = Math.sqrt(l2);
    return this._push(f, V.mix(a, b, 0.5), l / 2 + Math.max(ra, rb), o);
  }
  /** Schlauch durch Punkte [x,y,z,r]; flat drückt ihn in z-Richtung zusammen */
  tube(pts, o = {}) {
    const c = curve(pts, o.n ?? 5), k = o.k, ks = Math.min(...pts.map(p => p[3])) * 0.5;
    for (let i = 0; i < c.length - 1; i++) this.cone(c[i], c[i + 1], Math.max(0.0004, c[i][3]), Math.max(0.0004, c[i + 1][3]), { ...o, k: i === 0 && !o.cut ? k : o.cut ? (k ?? 0.004) : Math.max(ks, 0.002) });
    return this;
  }
  box(p, h, r = 0.005, o = {}) {
    const a = h[0] - r, b = h[1] - r, c = h[2] - r;
    const f = (x, y, z) => { const qx = Math.abs(x) - a, qy = Math.abs(y) - b, qz = Math.abs(z) - c; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r; };
    return this._push(this._place(f, p, o), p, Math.hypot(...h), o);
  }
  cyl(p, r, h, e = 0.004, o = {}) {
    const f = (x, y, z) => { const dx = Math.hypot(x, z) - r + e, dy = Math.abs(y) - h + e; return Math.min(Math.max(dx, dy), 0) + Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) - e; };
    return this._push(this._place(f, p, o), p, Math.hypot(r, h), o);
  }
  torus(p, R, r, o = {}) {
    const s = o.oval ?? 1;
    return this._push(this._place((x, y, z) => Math.hypot(Math.hypot(x, z / s) - R, y) - r, p, o), p, R * Math.max(1, s) + r, o);
  }
  /** Drehkörper aus Profil [[r,y],…] */
  lathe(prof, o = {}) {
    const g = poly2(prof), e = o.round ?? 0, p = o.p ?? [0, 0, 0], sx = o.oval ?? 1;
    const f = (x, y, z) => g(Math.hypot(x / sx, z), y) - e;
    const m = Math.max(...prof.map(q => Math.hypot(q[0] * Math.max(1, sx), q[1]))) + e;
    return this._push(this._place(f, p, o), p, m, o);
  }
  /** Ausgestanzte Fläche in xy mit Dicke in z */
  prism(poly, h, o = {}) {
    const g = poly2(poly), e = o.round ?? 0.003, p = o.p ?? [0, 0, 0];
    const f = (x, y, z) => { const a = g(x, y) + e, b = Math.abs(z) - h + e; return Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)) - e; };
    return this._push(this._place(f, p, o), p, Math.hypot(Math.max(...poly.map(q => Math.hypot(...q))), h), o);
  }
  /** Freie Änderung des Abstands: fn(x,y,z,d) -> d */
  warp(fn) { this.ops.push({ type: 3, fn }); return this; }
  rough(amp, freq) { return this.warp((x, y, z, d) => d + amp * noise(x * freq, y * freq, z * freq)); }

  eval(x, y, z) {
    let d = 1e9;
    for (const o of this.ops) {
      if (o.type === 3) { d = o.fn(x, y, z, d); continue; }
      const lb = Math.hypot(x - o.c[0], y - o.c[1], z - o.c[2]) - o.r, k = o.k;
      if (o.type === 0) {
        if (lb > d + k && d < 1e8) continue;
        const b = o.fn(x, y, z);
        if (k > 0) { const h = Math.max(k - Math.abs(d - b), 0); d = Math.min(d, b) - h * h / k * 0.25; } else d = Math.min(d, b);
      } else if (o.type === 1) {
        if (lb > k - d) continue;
        const b = -o.fn(x, y, z);
        if (k > 0) { const h = Math.max(k - Math.abs(d - b), 0); d = Math.max(d, b) + h * h / k * 0.25; } else d = Math.max(d, b);
      } else {
        const b = o.fn(x, y, z);
        if (k > 0) { const h = Math.max(k - Math.abs(d - b), 0); d = Math.max(d, b) + h * h / k * 0.25; } else d = Math.max(d, b);
      }
    }
    return d;
  }
  grad(x, y, z, e = 0.0012) {
    return V.norm([this.eval(x + e, y, z) - this.eval(x - e, y, z), this.eval(x, y + e, z) - this.eval(x, y - e, z), this.eval(x, y, z + e) - this.eval(x, y, z - e)]);
  }
  /** Punkt auf die Oberfläche ziehen */
  snap(p, n = 6) {
    let q = p.slice(), g = [0, 1, 0];
    for (let i = 0; i < n; i++) { g = this.grad(...q); const d = this.eval(...q); q = V.sub(q, V.mul(g, d)); }
    return [q, this.grad(...q)];
  }
  bounds() {
    const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9];
    for (const o of this.ops) if (o.type === 0) for (let i = 0; i < 3; i++) { a[i] = Math.min(a[i], o.c[i] - o.r); b[i] = Math.max(b[i], o.c[i] + o.r); }
    return [a, b];
  }

  /** Vernetzen: Raster h, danach auf rund tris Dreiecke ausdünnen */
  mesh(h = 0.006, tris = 1500, err = 0.012) {
    const [lo, hi] = this.bounds(), B = 8;
    for (let i = 0; i < 3; i++) { lo[i] -= h * 2.3; hi[i] += h * 2.3; }
    const N = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / h / B) * B + 1);
    const [nx, ny, nz] = N, grid = new Float32Array(nx * ny * nz).fill(1);
    const id = (x, y, z) => x + nx * (y + ny * z), half = B * h * 0.5, diag = half * Math.sqrt(3) * 1.25 + h;
    const live = [];
    for (let bz = 0; bz < nz - 1; bz += B) for (let by = 0; by < ny - 1; by += B) for (let bx = 0; bx < nx - 1; bx += B) {
      const d = this.eval(lo[0] + bx * h + half, lo[1] + by * h + half, lo[2] + bz * h + half);
      if (Math.abs(d) > diag) {
        if (d < 0) for (let z = bz; z <= bz + B; z++) for (let y = by; y <= by + B; y++) for (let x = bx; x <= bx + B; x++) if (grid[id(x, y, z)] === 1) grid[id(x, y, z)] = -1;
        continue;
      }
      live.push([bx, by, bz]);
    }
    for (const [bx, by, bz] of live) for (let z = bz; z <= bz + B; z++) for (let y = by; y <= by + B; y++) for (let x = bx; x <= bx + B; x++) grid[id(x, y, z)] = this.eval(lo[0] + x * h, lo[1] + y * h, lo[2] + z * h);
    const vid = new Map(), pos = [], idx = [];
    const E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
    const v = new Float32Array(8);
    const cell = (x, y, z) => {
      const key = id(x, y, z);
      let i = vid.get(key);
      if (i !== undefined) return i;
      for (let c = 0; c < 8; c++) v[c] = grid[id(x + (c & 1), y + ((c >> 1) & 1), z + (c >> 2))];
      let sx = 0, sy = 0, sz = 0, n = 0;
      for (const [a, b] of E) if ((v[a] < 0) !== (v[b] < 0)) {
        const t = v[a] / (v[a] - v[b]);
        sx += (a & 1) + t * ((b & 1) - (a & 1)); sy += ((a >> 1) & 1) + t * (((b >> 1) & 1) - ((a >> 1) & 1)); sz += (a >> 2) + t * ((b >> 2) - (a >> 2)); n++;
      }
      i = pos.length / 3;
      let p = [lo[0] + (x + sx / n) * h, lo[1] + (y + sy / n) * h, lo[2] + (z + sz / n) * h];
      for (let j = 0; j < 2; j++) { const d = this.eval(...p); if (Math.abs(d) > h) break; p = V.sub(p, V.mul(this.grad(...p, h * 0.2), d * 0.9)); }
      pos.push(...p); vid.set(key, i);
      return i;
    };
    const seen = new Set();
    for (const [bx, by, bz] of live) for (let z = bz; z < bz + B; z++) for (let y = by; y < by + B; y++) for (let x = bx; x < bx + B; x++) {
      if (x === 0 || y === 0 || z === 0) continue;
      const a = grid[id(x, y, z)] < 0, key = id(x, y, z);
      if (seen.has(key)) continue;
      seen.add(key);
      const quad = (p, q, r, s, f) => { if (f) idx.push(p, q, r, p, r, s); else idx.push(p, r, q, p, s, r); };
      if (a !== grid[id(x + 1, y, z)] < 0) quad(cell(x, y - 1, z - 1), cell(x, y, z - 1), cell(x, y, z), cell(x, y - 1, z), a);
      if (a !== grid[id(x, y + 1, z)] < 0) quad(cell(x - 1, y, z - 1), cell(x - 1, y, z), cell(x, y, z), cell(x, y, z - 1), a);
      if (a !== grid[id(x, y, z + 1)] < 0) quad(cell(x - 1, y - 1, z), cell(x, y - 1, z), cell(x, y, z), cell(x - 1, y, z), a);
    }
    if (!idx.length) throw Error(`Form ist leer oder feiner als das Raster (${h} m)`);
    const P = new Float32Array(pos), n = P.length / 3, A = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) A.set(this.grad(P[i * 3], P[i * 3 + 1], P[i * 3 + 2], h * 0.35), i * 3);
    const I = new Uint32Array(idx);
    const [out] = MeshoptSimplifier.simplifyWithAttributes(I, P, 3, A, 3, [0.35, 0.35, 0.35], null, Math.min(I.length, Math.round(tris) * 3), err, ['LockBorder'].slice(1));
    const map = new Map(), rp = [], rn = [], ri = [];
    for (const i of out) {
      let j = map.get(i);
      if (j === undefined) { j = rp.length / 3; map.set(i, j); rp.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); rn.push(A[i * 3], A[i * 3 + 1], A[i * 3 + 2]); }
      ri.push(j);
    }
    return { pos: rp, nrm: rn, idx: ri };
  }
}
