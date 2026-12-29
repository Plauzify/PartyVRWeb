// Aus einer Karte wird eine Welt: Wege mit Feldern, Gelände, Kulisse und Minikarte.
import * as THREE from 'three';
import { W, Rng, v3, clamp, lerp } from '../kern/welt.js';
import { ink, mood, bakeShadow } from '../kern/tusche.js';
import { Batch, make, has } from '../kern/modelle.js';
import { solid, body, plane, sky, mark } from '../kern/kulisse.js';
import { texture } from '../kern/texturen.js';

const ABST = 5.6, RAND = 6.2, B = 6.2, KN = 4.4; // Feldabstand, Abstand zur Kreuzung, Wegbreite, Kreuzungsradius
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Feldarten: Kürzel, Name, Erklärung */
export const ART = { b: ['Weißes Feld', '+3 Münzen'], r: ['Schwarzes Feld', '−3 Münzen, −5 Leben'], e: ['Ereignis', 'Hier passiert etwas'], g: ['Glück', 'Eine gute Karte'], p: ['Pech', 'Eine schlechte Karte'], k: ['Kiste', 'Ein Gegenstand'], d: ['Duell', 'Minispiel zu zweit um Münzen'], s: ['Laden', 'Einkaufen'], m: ['Sparschwein', 'Wer hier landet, bekommt alles'], t: ['Geheimgang', 'Springt zum nächsten Geheimgang'], w: ['Glücksrad', 'Setzen und drehen'] };
const REIHE = Object.keys(ART);
const KLEIN = /^(grasbueschel|knochen|schaedel|pilz|fleisch0|glied1|kerzen|kiste|fass|bank|schaedelhaufen|ballon)$/; // in der Ferne nicht zu erkennen

export class Bahn {
  constructor(K) {
    this.K = K; const r = this.rng = new Rng(K.seed); this.kn = {}; for (const [k, [x, z]] of Object.entries(K.knoten)) this.kn[k] = { p: v3(x, K.weg(x, z), z), raus: [] };
    this.felder = []; this.wege = K.wege.map(([von, nach, zw, name], i) => {
      const P = [this.kn[von].p, ...zw.map(([x, z]) => v3(x, 0, z)), this.kn[nach].p].map(p => v3(p.x, 0, p.z)), c = new THREE.CatmullRomCurve3(P, false, 'centripetal'), L = c.getLength(), n = Math.ceil(L / 1.4), pts = c.getSpacedPoints(n); for (const p of pts) p.y = K.weg(p.x, p.z);
      const w = { i, von, nach, name, L, n, pts, felder: [] }, m = Math.max(1, Math.round((L - 2 * RAND) / ABST)); for (let k = 0; k <= m; k++) { const s = RAND + (L - 2 * RAND) * k / m, f = { i: this.felder.length, weg: i, s, art: 'b' }; const o = this.ort(w, s); f.pos = o.pos.clone(); f.dir = o.dir.clone(); w.felder.push(f.i); this.felder.push(f); } this.kn[von].raus.push(i); return w;
    });
    // Feldarten: gleich gemischte Beutel, Sonderfelder mit festem Abstand
    const N = this.felder.length, bag = []; const fill = () => { bag.push(...r.shuffle([...'bbbbbbbrrreeegpkkdg'])); }; for (const f of this.felder) { if (!bag.length) fill(); f.art = bag.pop(); }
    const frei = r.shuffle([...Array(N).keys()]), gesetzt = [], setz = (art, n, d) => { let k = 0; for (const i of frei) { if (k >= n) break; if (gesetzt.some(j => this.felder[j].pos.distanceTo(this.felder[i].pos) < d)) continue; this.felder[i].art = art; gesetzt.push(i); k++; } };
    this.start = this.wege[this.kn[K.start].raus[0]].felder[0]; this.felder[this.start].art = 'b'; gesetzt.push(this.start); setz('s', 4, 20); setz('t', 4, 15); setz('m', 2, 13); setz('w', 2, 13); setz('p', 3, 8);
    // Sternplätze: weit verteilt, nie auf Sonderfeldern und nicht am Start
    this.sternplatz = []; for (const i of frei) { const f = this.felder[i]; if (gesetzt.includes(i) || f.pos.distanceTo(this.felder[this.start].pos) < 26) continue; if (this.sternplatz.every(j => this.felder[j].pos.distanceTo(f.pos) > 24)) { this.sternplatz.push(i); f.art = 'b'; } if (this.sternplatz.length >= 7) break; }
    this.raster = new Map(); for (const w of this.wege) for (const p of w.pts) { const k = Math.floor(p.x / 12) + ',' + Math.floor(p.z / 12); if (!this.raster.has(k)) this.raster.set(k, []); this.raster.get(k).push(p, w.i); }
  }
  /** Ort auf einem Weg: s in m, quer nach rechts */
  ort(w, s, quer = 0) { if (typeof w === 'number') w = this.wege[w]; const f = clamp(s / w.L, 0, 1) * w.n, k = Math.min(w.n - 1, Math.floor(f)), a = w.pts[k], b = w.pts[k + 1], t = f - k, a0 = w.pts[Math.max(0, k - 1)], b1 = w.pts[Math.min(w.n, k + 2)]; const dir = b.clone().sub(a0).normalize().lerp(b1.clone().sub(a).normalize(), t).normalize(), pos = a.clone().lerp(b, t); if (quer) { const l = Math.hypot(dir.x, dir.z) || 1; pos.x += -dir.z / l * quer; pos.z += dir.x / l * quer; pos.y = this.K.weg(pos.x, pos.z); } return { pos, dir }; }
  /** Folgefelder: [{feld}] oder an der Kreuzung mehrere {feld, weg} */
  weiter(i) { const f = this.felder[i], w = this.wege[f.weg], k = w.felder.indexOf(i); if (k < w.felder.length - 1) return [{ feld: i + 1, weg: f.weg }]; return this.kn[w.nach].raus.map(j => ({ feld: this.wege[j].felder[0], weg: j, knoten: w.nach })); }
  /** Schritte von Feld a bis Feld z (kürzester Weg) */
  schritte(a, z) { if (a === z) return 0; const d = new Map([[a, 0]]), q = [a]; while (q.length) { const i = q.shift(); for (const n of this.weiter(i)) if (!d.has(n.feld)) { d.set(n.feld, d.get(i) + 1); if (n.feld === z) return d.get(z); q.push(n.feld); } } return 99; }
  abstand(x, z, ohne = -1) { let m = 99; const X = Math.floor(x / 12), Y = Math.floor(z / 12); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const l = this.raster.get((X + i) + ',' + (Y + j)); if (l) for (let k = 0; k < l.length; k += 2) { if (l[k + 1] === ohne) continue; const d = Math.hypot(l[k].x - x, l[k].z - z); if (d < m) m = d; } } return m; }
  hoehe(x, z) { const K = this.K, d = this.abstand(x, z), n = K.land(x, z), w = K.weg(x, z) - 0.16; if (K.nass !== undefined && n < K.nass - 0.4) return lerp(Math.min(n, w), n, sm(2, 5, d)); return lerp(w, n, sm(B / 2 + 0.6, B / 2 + 5.5, d)); }

  bau() {
    const K = this.K, g = this.root = new THREE.Group(), r = new Rng(K.seed + 5); mood(K.licht); g.add(sky(K.himmel)); this._gelaende(g); this._strassen(g); this._felder(g);
    const b = new Batch(34), belegt = []; const setz = (id, x, z, ry = 0, s = 1, y = null) => { b.put(id, x, y ?? this.hoehe(x, z), z, ry, s); };
    const fuss = { riesenrad: 6, karussell: 4.2, geisterbahn: 5, zelt: 3, villa: 8, halle: 7, schiff: 7, bude: 2, kessel: 2, kapelle: 3 };
    for (const [id, x, z, ry, s, y] of K.bauten) { if (/^(grab|hecke)/.test(id) && this.abstand(x, z) < B / 2 + 1.3) continue; setz(id, x, z, ry, s, y ?? null); const f = (fuss[id] ?? 1) * s; belegt.push([x, z, f + 0.6]); const d = this.abstand(x, z); if (d < B / 2 + f * 0.62 && !/tor$|tentakel|schiff|kaefig/.test(id)) console.warn('Steht im Weg:', K.id, id, x, z, d.toFixed(1)); }
    const seite = (f, m, ab, ry) => { for (const e of [1, -1]) { const l = Math.hypot(f.dir.x, f.dir.z), rx = -f.dir.z / l * e, rz = f.dir.x / l * e, x = f.pos.x + rx * ab, z = f.pos.z + rz * ab; if (this.abstand(x, z, f.weg) < B / 2 + 2.4 || belegt.some(([a, c, q]) => Math.hypot(a - x, c - z) < q + 2)) continue; belegt.push([x, z, 3]); if (m !== 'rad') setz(m, x, z, Math.atan2(-rx, -rz) + ry, 1.1); return { x, z, rx: -rx, rz: -rz }; } return null; };
    for (const f of this.felder) { if (f.art === 's') f.haus = seite(f, 'laden', B / 2 + 2.2, 0); else if (f.art === 'm') f.haus = seite(f, 'sternaltar', B / 2 + 1.7, 0); else if (f.art === 't') { const y = Math.atan2(f.dir.x, f.dir.z); setz(K.id === 'vulkan' ? 'feuertor' : 'tor', f.pos.x, f.pos.z, y, [1.12, 1.05, 1], f.pos.y - 0.1); } else if (f.art === 'w') f.haus = seite(f, 'rad', B / 2 + 1.6, 0); }
    // Laternen am Wegrand
    for (const w of this.wege) for (let s = 7, k = 0; s < w.L - 7; s += 13.5, k++) { const e = k % 2 ? 1 : -1, o = this.ort(w, s, e * (B / 2 + 0.75)); if (this.abstand(o.pos.x, o.pos.z, w.i) < B / 2 + 0.7) continue; setz(K.id === 'vulkan' ? 'fackel' : 'laterne', o.pos.x, o.pos.z, Math.atan2(o.dir.z, -o.dir.x) + (e > 0 ? 0 : Math.PI) + Math.PI / 2 * 0, K.id === 'vulkan' ? 1.5 : 1.25, K.nass !== undefined ? K.weg() : null); }
    // Streugut
    const sum = K.streu.reduce((a, s) => a + s[1], 0); for (let i = 0, n = 0; n < K.dichte && i < K.dichte * 6; i++) { const a = r.range(0, 6.283), R = 94 * Math.sqrt(r.f()), x = Math.cos(a) * R, z = Math.sin(a) * R; let q = r.f() * sum, s; for (s of K.streu) { q -= s[1]; if (q <= 0) break; } const d = this.abstand(x, z); if (d < B / 2 + s[4] + 0.4 || (K.lava && Math.hypot(x, z + 4) < 21)) continue; if (d > 26 && r.f() < 0.45) continue; const y = this.hoehe(x, z); if (K.nass !== undefined && y < K.nass + 0.35) continue; const gr = r.range(s[2], s[3]); if (belegt.some(([A, C, q]) => Math.hypot(A - x, C - z) < q + 0.5)) continue; if (s[4] > 1.4) belegt.push([x, z, 1]); setz(s[0], x, z, r.range(0, 6.28), gr, y - 0.04 + (s[0] === 'rohr' ? 0.2 : s[0] === 'schaedel' ? 0.2 : 0)); n++; }
    // Berge am Rand
    for (let i = 0; i < 34; i++) { const a = i / 34 * 6.283 + r.range(-0.05, 0.05), R = r.range(99, 112), x = Math.cos(a) * R, z = Math.sin(a) * R; if (K.nass !== undefined ? i % 3 : false) continue; b.put('fels' + r.int(1, 3), x, (K.nass ?? 0) - 1, z, r.range(0, 6), [r.range(7, 12), r.range(6, 14), r.range(7, 12)], 0.8); }
    const fern = new Batch(34); for (const [id, m, t] of b.items) if (!KLEIN.test(id)) fern.mat(has(id + '~') ? id + '~' : id, m, t); const nah = b.items.length; const paar = [b.build(), fern.build({ line: false })]; g.add(...paar); void nah;
    this.zellen = paar.flatMap((G, k) => G.children.map(m => { const s = m.geometry.boundingSphere; if (k) m.userData.noShadow = true; return { m, c: s.center, r: s.radius, fern: !!k, key: m.userData.zelle }; }));
    if (K.nass !== undefined) { const s = plane(420, 420, 'erde', { tile: 38, tex: { tone: 0.2 }, y: K.nass }); g.add(s); } if (K.lava) { const s = plane(39, 39, 'erde', { tile: 9, round: true, tex: { tone: 0.93 }, y: K.lava }); s.position.z = -4; this.lava = s; g.add(s); }
    this.stern = make('stern'); this.stern.scale.setScalar(1.5); g.add(this.stern); this.sternring = mark(2.3, 0.97, { w: 0.34 }); g.add(this.sternring); return g;
  }
  schatten() { for (const z of this.zellen) z.m.visible = !z.fern; bakeShadow(W.renderer, this.root, v3(0, 0, 0), 92, 2048); }
  _gelaende(g) {
    const K = this.K, S = 236, N = 132, geo = new THREE.PlaneGeometry(S, S, N, N); geo.rotateX(-Math.PI / 2); const p = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, this.hoehe(x, z)); uv.setXY(i, x / 7, z / 7); } geo.computeVertexNormals(); const m = body(geo, 1, { uv: true, line: 0, mat: { map: texture(K.boden[0], { tone: K.boden[1] }), line: false } }); m.userData.noShadow = true; g.add(m); this.gelaende = m;
  }
  _strassen(g) {
    const K = this.K, P = [], I = [], add = (a, b) => { const o = P.length / 3; for (const p of a) P.push(p.x, K.weg(p.x, p.z) + 0.03, p.z); for (const [i, j, k] of b) I.push(o + i, o + j, o + k); };
    for (const w of this.wege) { const a = [], b = []; for (let k = 0; k <= w.n; k++) { const s = w.L * k / w.n; for (const q of [-B / 2, -B / 6, B / 6, B / 2]) a.push(this.ort(w, s, q || 0.001).pos); if (k) { const o = k * 4; for (let e = 0; e < 3; e++) b.push([o - 4 + e, o + 1 + e, o + e], [o - 4 + e, o - 3 + e, o + 1 + e]); } } add(a, b); }
    for (const { p } of Object.values(this.kn)) { const a = [p], b = []; for (let i = 0; i < 28; i++) { const t = i / 28 * 6.283; a.push(v3(p.x + Math.cos(t) * KN, 0, p.z + Math.sin(t) * KN)); b.push([0, 1 + (i + 1) % 28, 1 + i]); } add(a, b); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setIndex(I); const uv = new Float32Array(P.length / 3 * 2); for (let i = 0; i < uv.length / 2; i++) { uv[i * 2] = P[i * 3] / 3.6; uv[i * 2 + 1] = P[i * 3 + 2] / 3.6; } geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.computeVertexNormals(); const n = geo.attributes.normal; for (let i = 0; i < n.count; i++) if (n.getY(i) < 0) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
    const m = body(geo, 1, { uv: true, line: 0, mat: { map: texture(K.strasse[0], { tone: K.strasse[1] }), line: false, double: true } }); m.userData.noShadow = true; g.add(m); this.strasse = m;
    // Randsteine, an Einmündungen unterbrochen
    const box = new THREE.BoxGeometry(1.3, 0.24, 0.3), st = solid(box, K.nass !== undefined ? 0.36 : 0.86), b = new Batch(60), pf = solid(new THREE.CylinderGeometry(0.13, 0.13, 4.4, 8), 0.3); for (const w of this.wege) for (let k = 0; k <= w.n; k++) for (const e of [1, -1]) { const s = w.L * k / w.n, o = this.ort(w, s, e * (B / 2 + 0.05)); if (this.abstand(o.pos.x, o.pos.z, w.i) < B / 2 + 0.1 || Object.values(this.kn).some(q => Math.hypot(q.p.x - o.pos.x, q.p.z - o.pos.z) < KN - 0.2)) continue; b.put(st, o.pos.x, o.pos.y + 0.07, o.pos.z, [Math.asin(clamp(0, -1, 1)), Math.atan2(-o.dir.z, o.dir.x), 0], [1, 1, 1], k % 2 ? 0.55 : 1); if (K.nass !== undefined && k % 3 === 0) b.put(pf, o.pos.x, o.pos.y - 1.35, o.pos.z, 0, 1); } const q = b.build(); this.raender = q; g.add(q);
  }
  _felder(g) {
    const P = [], I = [], UV = [], R = 1.55, n = 26; for (const f of this.felder) { const a = REIHE.indexOf(f.art), ux = (a % 4 + 0.5) / 4, uy = 1 - (Math.floor(a / 4) + 0.5) / 4, o = P.length / 3, l = Math.hypot(f.dir.x, f.dir.z), dx = f.dir.x / l, dz = f.dir.z / l, set = (u, v) => { const x = f.pos.x + (-dz * u + dx * v) * R, z = f.pos.z + (dx * u + dz * v) * R; P.push(x, this.K.weg(x, z) + 0.075, z); UV.push(ux + u * 0.122, uy + v * 0.122); }; set(0, 0); for (let i = 0; i < n; i++) { const t = i / n * 6.283; set(Math.cos(t), Math.sin(t)); I.push(o, o + 1 + i, o + 1 + (i + 1) % n); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); geo.setIndex(I); geo.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); const m = body(geo, 1, { uv: true, line: 0, mat: { map: atlas(), line: false, double: true } }); m.userData.noShadow = true; g.add(m); this.scheiben = m;
  }
  /** Nur zeichnen, was zu sehen ist. weit: Sichtweite, linie: bis hier mit Umriss */
  sicht(weit, nah, linie = nah) { const c = v3().setFromMatrixPosition(W.camera.matrixWorld), D = {}; for (const z of this.zellen) if (!z.fern) D[z.key] = Math.hypot(z.c.x - c.x, z.c.z - c.z) - Math.min(z.r, 24); for (const z of this.zellen) { const d = D[z.key] ?? z.c.distanceTo(c) - z.r; z.m.visible = z.fern ? d >= nah && d < weit : d < nah; const l = z.m.userData.line; if (l) l.visible = d < linie; } }
  sternAuf(i) { const f = this.felder[i]; this.sternfeld = i; this.stern.position.set(f.pos.x, f.pos.y + 3.6, f.pos.z); this.sternring.position.set(f.pos.x, f.pos.y + 0.12, f.pos.z); }
  /** Minikarte zeichnen. t: Tafel, Rechteck x, y, w; marken: [{feld, text, ton}] */
  karte(t, x, y, w, marken = [], stern = true) { const s = w / 172, X = p => x + w / 2 + p.x * s, Y = p => y + w / 2 + p.z * s, g = t.g, r = t.res; g.lineCap = 'round'; g.strokeStyle = '#8a8a8a'; g.lineWidth = 5 * s * r; for (const q of this.wege) { g.beginPath(); q.pts.forEach((p, i) => { if (i % 3 && i < q.n) return; g[i ? 'lineTo' : 'moveTo'](X(p) * r, Y(p) * r); }); g.stroke(); } for (const f of this.felder) { const F = { b: '#fff', r: '#111', s: '#fff', e: '#555' }[f.art] ?? '#c4c4c4'; g.fillStyle = F; g.beginPath(); g.arc(X(f.pos) * r, Y(f.pos) * r, 1.7 * s * r, 0, 7); g.fill(); } if (stern && this.sternfeld !== undefined) { const p = this.felder[this.sternfeld].pos; stern5(g, X(p) * r, Y(p) * r, 7.5 * s * r, '#fff', '#000', 2 * s * r); } for (const m of marken) { const p = m.pos ?? this.felder[m.feld].pos; g.fillStyle = m.ich ? '#fff' : '#111'; g.strokeStyle = m.ich ? '#111' : '#fff'; g.lineWidth = 1.5 * s * r; g.beginPath(); g.arc((X(p) + (m.dx ?? 0) * s) * r, (Y(p) + (m.dy ?? 0) * s) * r, 5.6 * s * r, 0, 7); g.fill(); g.stroke(); g.fillStyle = m.ich ? '#111' : '#fff'; g.font = `${8.5 * s * r}px Titel`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(m.text, (X(p) + (m.dx ?? 0) * s) * r, (Y(p) + (m.dy ?? 0) * s + 0.3 * s) * r); } }
}
export function stern5(g, x, y, r, fill, rand, w) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 - 1.571, q = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.lineJoin = 'round'; g.lineWidth = w; g.strokeStyle = rand; g.stroke(); g.fillStyle = fill; g.fill(); }
let at = null;
/** Zeichnungen der Felder: 4 × 4 Kacheln, von Hand mit dickem Strich */
export function atlas() {
  if (at) return at; const S = 256, c = document.createElement('canvas'); c.width = c.height = S * 4; const g = c.getContext('2d'); g.lineCap = g.lineJoin = 'round';
  const hell = { b: 1, e: 0, g: 1, p: 0, k: 1, d: 0, s: 1, m: 1, t: 0, w: 1, r: 0 }, I = {
    b: f => { txt('+3', 104, 0); }, r: f => { txt('−3', 104, 0); }, e: f => { txt('!', 170, 0); },
    g: f => { for (const [x, y] of [[-26, -22], [26, -22], [-26, 24], [26, 24]]) { g.beginPath(); g.arc(x, y, 27, 0, 7); g.fill(); } g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(6, 46, 30, 74); g.stroke(); },
    p: f => { g.beginPath(); g.arc(0, -14, 50, 0, 7); g.fill(); g.fillRect(-27, 20, 54, 38); g.fillStyle = f.g; for (const x of [-20, 20]) { g.beginPath(); g.ellipse(x, -10, 14, 17, 0, 0, 7); g.fill(); } g.beginPath(); g.moveTo(0, 12); g.lineTo(-8, 26); g.lineTo(8, 26); g.fill(); g.strokeStyle = f.g; g.lineWidth = 5; for (const x of [-12, 0, 12]) { g.beginPath(); g.moveTo(x, 38); g.lineTo(x, 58); g.stroke(); } },
    k: f => { g.strokeRect(-50, -44, 100, 88); g.beginPath(); g.moveTo(-50, -44); g.lineTo(50, 44); g.moveTo(-50, 44); g.lineTo(50, -44); g.stroke(); }, d: f => { for (const s of [1, -1]) { g.save(); g.rotate(s * 0.75); g.fillRect(-7, -70, 14, 104); g.beginPath(); g.moveTo(-7, -70); g.lineTo(0, -86); g.lineTo(7, -70); g.fill(); g.fillRect(-26, 30, 52, 12); g.fillRect(-6, 42, 12, 26); g.restore(); } },
    s: f => { g.beginPath(); g.moveTo(-46, -16); g.lineTo(46, -16); g.lineTo(56, 62); g.lineTo(-56, 62); g.closePath(); g.fill(); g.beginPath(); g.arc(0, -18, 28, Math.PI, 0); g.stroke(); }, m: f => { g.beginPath(); g.ellipse(0, 4, 58, 40, 0, 0, 7); g.fill(); for (const x of [-34, 26]) g.fillRect(x, 34, 16, 30); g.beginPath(); g.moveTo(-46, -20); g.lineTo(-40, -58); g.lineTo(-16, -30); g.fill(); g.fillRect(-72, -6, 20, 26); g.fillStyle = f.g; g.fillRect(-14, -28, 40, 8); g.beginPath(); g.arc(-34, -4, 6, 0, 7); g.fill(); },
    t: f => { g.beginPath(); g.arc(0, 10, 50, Math.PI, 0); g.lineTo(50, 60); g.lineTo(-50, 60); g.closePath(); g.stroke(); g.beginPath(); g.moveTo(0, 48); g.lineTo(0, -4); g.moveTo(-20, 14); g.lineTo(0, -8); g.lineTo(20, 14); g.stroke(); }, w: f => { g.beginPath(); g.arc(0, 6, 56, 0, 7); g.stroke(); for (let i = 0; i < 4; i++) { const a = i * 1.571; g.beginPath(); g.moveTo(0, 6); g.arc(0, 6, 54, a, a + 0.785); g.closePath(); g.fill(); } g.beginPath(); g.moveTo(-12, -78); g.lineTo(12, -78); g.lineTo(0, -52); g.fill(); },
  };
  const txt = (s, q, y) => { g.font = `${q}px Titel`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 0, y + q * 0.04); };
  REIHE.forEach((k, i) => { const x = (i % 4 + 0.5) * S, y = (Math.floor(i / 4) + 0.5) * S, h = hell[k], v = h ? '#0c0c0c' : '#f4f4f4', bg = h ? '#f4f4f4' : '#121212'; g.fillStyle = v; g.beginPath(); g.arc(x, y, 128, 0, 7); g.fill(); g.fillStyle = bg; g.beginPath(); g.arc(x, y, 114, 0, 7); g.fill(); g.strokeStyle = v; g.lineWidth = 4; g.beginPath(); g.arc(x, y, 104, 0, 7); g.stroke(); g.save(); g.translate(x, y); g.fillStyle = g.strokeStyle = v; g.lineWidth = 11; I[k]({ v, g: bg }); g.restore(); });
  at = new THREE.CanvasTexture(c); at.colorSpace = THREE.NoColorSpace; at.anisotropy = 8; return at;
}
void ink; void has;
