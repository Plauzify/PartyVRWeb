// Lädt die gebackenen Modelle (assets/*.pak) und baut daraus Netze, Gruppen und zusammengefasste Kulissen.
import * as THREE from 'three';
import { ink } from './tusche.js';

const packs = new Map(), models = new Map(), geos = new Map();

export async function loadPack(name, base = 'assets/') {
  if (packs.has(name)) return packs.get(name);
  const job = (async () => {
    const r = await fetch(`${base}${name}.pak`);
    if (!r.ok) throw Error(`Modellpaket ${name} fehlt (${r.status})`);
    const b = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const n = new DataView(b).getUint32(0, true), heads = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n)));
    for (const [id, h] of Object.entries(heads)) models.set(id, { ...h, buf: b, off: 4 + n + h.at });
    return Object.keys(heads);
  })();
  packs.set(name, job);
  return job;
}
export const has = id => models.has(id);
/** Name der einfachen Fassung, falls es eine gibt */
export const fern = id => models.has(id + '~') ? id + '~' : id;
export const names = () => [...models.keys()];
export const point = (id, name) => new THREE.Vector3(...(models.get(id).points[name] ?? [0, 0, 0]));
export const info = id => models.get(id);

export function geo(id) {
  if (geos.has(id)) return geos.get(id);
  const m = models.get(id);
  if (!m) throw Error('Modell unbekannt: ' + id);
  if (m.nur) { const b = geo(id.slice(0, -1)), g = new THREE.BufferGeometry(); for (const k in b.attributes) g.setAttribute(k, b.attributes[k]); g.setIndex(new THREE.BufferAttribute(new (m.wide ? Uint32Array : Uint16Array)(m.buf, m.off, m.i), 1)); g.boundingSphere = b.boundingSphere; g.boundingBox = b.boundingBox; geos.set(id, g); return g; }
  let at = m.off;
  const take = (C, n) => { const a = new C(m.buf, at, n), l = a.byteLength; at += l + ((4 - (l % 4)) % 4); return a; };
  const q = take(Uint16Array, m.v * 3), nr = take(Int8Array, m.v * 4), hu = take(Int8Array, m.v * 4), co = take(Uint8Array, m.v * 4);
  const pos = new Float32Array(m.v * 3);
  for (let i = 0; i < pos.length; i++) pos[i] = q[i] / 65535 * m.span[i % 3] + m.lo[i % 3];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aN', new THREE.BufferAttribute(nr, 4, true));
  g.setAttribute('aH', new THREE.BufferAttribute(hu, 4, true));
  g.setAttribute('aC', new THREE.BufferAttribute(co, 4, true));
  if (m.bones) {
    g.setAttribute('skinIndex', new THREE.BufferAttribute(take(Uint8Array, m.v * 4), 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(take(Uint8Array, m.v * 4), 4, true));
  }
  g.setIndex(new THREE.BufferAttribute(m.wide ? take(Uint32Array, m.i) : take(Uint16Array, m.i), 1));
  const c = m.lo.map((v, i) => v + m.span[i] / 2);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(...c), Math.hypot(...m.span) / 2);
  g.boundingBox = new THREE.Box3(new THREE.Vector3(...m.lo), new THREE.Vector3(...m.lo.map((v, i) => v + m.span[i])));
  geos.set(id, g);
  return g;
}

/** Netz mit Umriss. o: tint, line (false = ohne Umriss) */
export function make(id, o = {}) { return dress(geo(id), o); }

export function dress(g, o = {}) {
  const mat = ink(o), m = new THREE.Mesh(g, mat);
  if (o.line !== false) {
    const l = new THREE.Mesh(g, ink({ outline: true }));
    l.matrixAutoUpdate = false; m.add(l); m.userData.line = l;
  }
  return m;
}

/** Figur mit Knochen: {group, bones, mesh, setTint} */
export function skinned(id, o = {}) {
  const h = models.get(id), g = geo(id), bones = {}, list = [];
  const root = new THREE.Group();
  for (const b of h.bones) {
    const B = new THREE.Bone(); B.name = b.n; B.userData.rest = new THREE.Vector3(...b.at); B.userData.end = new THREE.Vector3(...b.end);
    const p = b.p ? bones[b.p] : null;
    B.position.copy(B.userData.rest); if (p) { B.position.sub(p.userData.rest); p.add(B); } else root.add(B);
    bones[b.n] = B; list.push(B);
  }
  root.updateMatrixWorld(true);
  const sk = new THREE.Skeleton(list), meshes = [];
  const mats = [ink({ ...o, own: true }), ink({ outline: true })];
  if (o.shadow) mats.push(ink({ flat: true, own: true }));
  for (const mat of mats) { const m = new THREE.SkinnedMesh(g, mat); m.bind(sk, new THREE.Matrix4()); m.frustumCulled = false; m.userData.noShadow = true; root.add(m); meshes.push(m); }
  const fein = g, grob = geo(fern(id)); if (meshes[2]) meshes[2].geometry = grob;
  return { fein: an => { if (meshes[0].geometry !== (an ? fein : grob)) meshes[0].geometry = meshes[1].geometry = an ? fein : grob; }, group: root, bones, skeleton: sk, mesh: meshes[0], line: meshes[1], shadow: meshes[2] ?? null };
}

/** Viele gleiche Dinge in einem Aufruf. id: Modellname oder Geometrie im Tusche-Format (solid) */
export function many(id, n, o = {}) {
  const g = typeof id === 'string' ? geo(id) : id, root = new THREE.Group(), a = new THREE.InstancedMesh(g, ink(o), n);
  a.frustumCulled = false; root.add(a);
  let l = null;
  if (o.line !== false) { l = new THREE.InstancedMesh(g, ink({ outline: true }), n); l.instanceMatrix = a.instanceMatrix; l.frustumCulled = false; root.add(l); }
  const D = new THREE.Object3D();
  return { group: root, mesh: a, count: n,
    set(i, p, ry = 0, s = 1) { if (p.isMatrix4) a.setMatrixAt(i, p); else { D.position.copy(p); if (typeof ry === 'number') D.rotation.set(0, ry, 0); else D.quaternion.copy(ry); D.scale.setScalar(s); D.updateMatrix(); a.setMatrixAt(i, D.matrix); } a.instanceMatrix.needsUpdate = true; },
    /** Nur die ersten k zeichnen, der Rest kostet dann nichts */
    nur(k) { a.count = Math.min(k, n); if (l) l.count = a.count; },
    hide(i) { a.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0)); a.instanceMatrix.needsUpdate = true; } };
}

/** Feste Kulisse: beliebig viele Modelle, zu wenigen großen Netzen verschmolzen (Raster cell in m). */
export class Batch {
  /** Weiter als so viele Meter von der Mitte entfernt genügt die einfache Fassung (name~). Setzt runSpiel. */
  static fern = Infinity;
  /** Was sich im Wind wiegt: Ausschlag an der Spitze in cm (höchstens 31) */
  static wind = null;
  constructor(cell = 40) { this.cell = cell; this.items = []; }
  /** Modell oder Geometrie setzen. rot: Zahl (um y) oder Euler [x,y,z] in Bogenmaß; s: Zahl oder [x,y,z]; tint dunkelt ab */
  put(id, x, y, z, rot = 0, s = 1, tint = 1) {
    if (typeof id === 'string' && Math.hypot(x, z) > Batch.fern && models.has(id + '~')) id += '~';
    const m = new THREE.Matrix4(), e = Array.isArray(rot) ? new THREE.Euler(rot[0], rot[1], rot[2], 'YXZ') : new THREE.Euler(0, rot, 0);
    m.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(e), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s));
    this.items.push([id, m, tint]); return this;
  }
  mat(id, m, tint = 1) { this.items.push([id, m.clone(), tint]); return this; }
  build(o = {}) {
    const root = new THREE.Group(), cells = new Map();
    for (const it of this.items) {
      const e = it[1].elements, k = Math.floor(e[12] / this.cell) + ',' + Math.floor(e[14] / this.cell);
      if (!cells.has(k)) cells.set(k, []);
      cells.get(k).push(it);
    }
    for (const [zelle, list] of cells) { const g = mische(list).g; g.computeBoundingSphere(); const mesh = dress(g, o); mesh.matrixAutoUpdate = false; mesh.userData.own = true; mesh.userData.zelle = zelle; root.add(mesh); }
    this.items = [];
    return root;
  }
  /** Wie build, aber jedes Stück wählt seine Feinheit selbst: nah fein, dann einfach, Kleinkram verschwindet. klein: Muster der Namen */
  lod(klein) {
    const cells = new Map(); for (const it of this.items) { const e = it[1].elements, k = Math.floor(e[12] / this.cell) + ',' + Math.floor(e[14] / this.cell); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(it); } this.items = [];
    const root = new THREE.Group(), zellen = [];
    for (const [zelle, list] of cells) {
      const alle = [...list], eins = list.map(([id, m, t]) => { if (typeof id !== 'string' || !models.has(id + '~')) return -1; alle.push([id + '~', m, t]); return alle.length - 1; }), { g, teile } = mische(alle), ix = g.index.array; g.computeBoundingSphere();
      const st = list.map(([id, m], q) => { const i = typeof id === 'string' ? models.get(id) : null, s = Math.cbrt(Math.abs(m.determinant())) * (i ? Math.max(...i.span) : 2), c = new THREE.Vector3(...(i ? i.lo.map((l, k) => l + i.span[k] / 2) : [0, 0, 0])).applyMatrix4(m); return { id, laub: /^(palme|baum)/.test(id) ? 0.7 : 1, x: c.x, y: c.y, z: c.z, s, a: teile[q], b: teile[eins[q]] ?? teile[q], w: typeof id === 'string' && klein?.test(id) ? 14 + 16 * s : 1e9, l: -1 }; });
      const max = teile.slice(0, list.length).reduce((n, t) => n + t[1], 0), form = () => { const q = new THREE.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); const a = new THREE.BufferAttribute(new ix.constructor(max), 1); a.setUsage(THREE.DynamicDrawUsage); q.setIndex(a); q.boundingSphere = g.boundingSphere; q.setDrawRange(0, 0); return q; };
      const f = new THREE.Mesh(form(), ink()), l = new THREE.Mesh(form(), ink({ outline: true })); for (const m of [f, l]) { m.matrixAutoUpdate = false; m.userData.own = true; m.userData.zelle = zelle; root.add(m); } l.userData.noShadow = true; zellen.push({ st, ix, f, l, c: g.boundingSphere.center, r: g.boundingSphere.radius });
    }
    const schreib = (z) => { for (const [m, bis] of [[z.f, 3], [z.l, 2]]) { const a = m.geometry.index; let n = 0; for (const o of z.st) { if (o.l >= bis) continue; const [von, zahl] = o.l === 0 ? o.a : o.b; a.array.set(z.ix.subarray(von, von + zahl), n); n += zahl; } a.clearUpdateRanges(); a.addUpdateRange(0, n); a.needsUpdate = true; m.geometry.setDrawRange(0, n); m.userData.leer = !n; } };
    // Stufen: 0 fein mit Umriss, 1 einfach mit Umriss, 2 einfach, 3 weg
    return { group: root, zellen,
      sicht(p, weit, fein = 1, linie = 42) { for (const z of zellen) { const D = Math.hypot(z.c.x - p.x, z.c.z - p.z) - z.r, an = D < weit; if (an) { let neu = false; for (const o of z.st) { const d = Math.hypot(o.x - p.x, o.y - p.y, o.z - p.z), t = o.l, h = 1.08, g0 = fein * (5 + 1.45 * o.s) * o.laub, g1 = Math.max(linie, linie ? o.s * 3.2 : 0), l = d < g0 * (t === 0 ? h : 1) ? 0 : d > o.w * (t === 3 ? 1 : h) ? 3 : d < g1 * (t === 1 ? h : 1) ? 1 : 2; if (l !== t) { o.l = l; neu = true; } } if (neu) schreib(z); } z.f.visible = an && !z.f.userData.leer; z.l.visible = an && !z.l.userData.leer; } },
      voll() { for (const z of zellen) { for (const o of z.st) o.l = 0; schreib(z); z.f.visible = true; } } };
  }
}
/** Modelle und Geometrien [Name, Matrix, Abdunklung] zu einer Geometrie verschmelzen. teile: [Beginn, Anzahl] im Index */
function mische(list) {
    const P = new THREE.Vector3(), M3 = new THREE.Matrix3(), teile = [];
    {
      let nv = 0, ni = 0;
      const gs = list.map(([id]) => typeof id === 'string' ? geo(id) : id);
      for (const g of gs) { nv += g.attributes.position.count; ni += g.index.count; }
      const pos = new Float32Array(nv * 3), nr = new Int8Array(nv * 4), hu = new Int8Array(nv * 4), co = new Uint8Array(nv * 4), idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
      let v = 0, i = 0;
      list.forEach(([, m, tint], q) => {
        const g = gs[q], id = list[q][0], wi = typeof id === 'string' ? Math.min(31, Batch.wind?.[id.replace('~', '')] ?? 0) : 0, mo = wi ? models.get(id) : null, lo = mo?.lo[1] ?? 0, hoch = mo?.span[1] ?? 1, p = g.attributes.position.array, n = g.attributes.aN.array, h = g.attributes.aH.array, c = g.attributes.aC.array, cnt = g.attributes.position.count, ix = g.index.array;
        M3.getNormalMatrix(m); const flip = m.determinant() < 0, sc = Math.cbrt(Math.abs(m.determinant()));
        for (let k = 0; k < cnt; k++) {
          P.set(p[k * 3], p[k * 3 + 1], p[k * 3 + 2]).applyMatrix4(m); pos[(v + k) * 3] = P.x; pos[(v + k) * 3 + 1] = P.y; pos[(v + k) * 3 + 2] = P.z;
          P.set(n[k * 4], n[k * 4 + 1], n[k * 4 + 2]).applyMatrix3(M3).normalize().multiplyScalar(127); nr[(v + k) * 4] = P.x; nr[(v + k) * 4 + 1] = P.y; nr[(v + k) * 4 + 2] = P.z; nr[(v + k) * 4 + 3] = Math.min(127, n[k * 4 + 3] * sc);
          P.set(h[k * 4], h[k * 4 + 1], h[k * 4 + 2]).applyMatrix3(M3).normalize().multiplyScalar(127); hu[(v + k) * 4] = P.x; hu[(v + k) * 4 + 1] = P.y; hu[(v + k) * 4 + 2] = P.z; hu[(v + k) * 4 + 3] = h[k * 4 + 3];
          const stroke = c[k * 4 + 3] === 1, weh = wi ? Math.round(wi * Math.min(1, Math.max(0, (p[k * 3 + 1] - lo) / hoch)) ** 1.6) : 0;
          co[(v + k) * 4] = Math.min(255, c[k * 4] * tint); co[(v + k) * 4 + 1] = c[k * 4 + 1]; co[(v + k) * 4 + 2] = stroke ? Math.min(255, c[k * 4 + 2] * tint) : c[k * 4 + 2]; co[(v + k) * 4 + 3] = c[k * 4 + 3] + 8 * weh;
        }
        teile.push([i, ix.length]); for (let k = 0; k < ix.length; k += 3) { idx[i++] = v + ix[k]; idx[i++] = v + ix[k + (flip ? 2 : 1)]; idx[i++] = v + ix[k + (flip ? 1 : 2)]; }
        v += cnt;
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aN', new THREE.BufferAttribute(nr, 4, true)); g.setAttribute('aH', new THREE.BufferAttribute(hu, 4, true)); g.setAttribute('aC', new THREE.BufferAttribute(co, 4, true));
      g.setIndex(new THREE.BufferAttribute(idx, 1)); return { g, teile };
    }
}

/** Geometrie aus Rohdaten im selben Format: pos, nrm (xyz), tone (Zahl oder je Punkt), uv */
export function raw(pos, nrm, idx, tone = 1, uv = null, line = 1) {
  const n = pos.length / 3, g = new THREE.BufferGeometry(), nr = new Int8Array(n * 4), co = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) nr[i * 4 + k] = Math.round(nrm[i * 3 + k] * 127); co[i * 4] = Math.round((typeof tone === 'number' ? tone : tone[i]) * 255); co[i * 4 + 1] = 255; }
  const hu = nr.slice(); for (let i = 0; i < n; i++) hu[i * 4 + 3] = line * 100;
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('aN', new THREE.BufferAttribute(nr, 4, true)); g.setAttribute('aH', new THREE.BufferAttribute(hu, 4, true)); g.setAttribute('aC', new THREE.BufferAttribute(co, 4, true));
  if (uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(idx.length && n > 65535 ? new THREE.BufferAttribute(new Uint32Array(idx), 1) : new THREE.BufferAttribute(new Uint16Array(idx), 1));
  g.computeBoundingSphere();
  return g;
}
/** Eigene Geometrien einer Szene freigeben */
export function dispose(root) { root.traverse(o => { if (o.isMesh && o.userData.own) o.geometry.dispose(); }); root.removeFromParent(); }
