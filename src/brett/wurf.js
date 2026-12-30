// Der Würfelwurf: echte Kästen, die aus der Hand fliegen, aufschlagen, sich überschlagen und auf der Karte liegen bleiben.
// Die ganze Bahn wird beim Loslassen in festen Schritten vorausgerechnet. Weil Ort und Schwung über das Netz kommen,
// sehen alle denselben Wurf. Danach wird jeder Würfel so gedreht, dass die gezogene Zahl oben landet.
import * as THREE from 'three';
import { W, v3, clamp, lerp } from '../kern/welt.js';
import { make } from '../kern/modelle.js';
import { play } from '../kern/ton.js';
import { fx } from '../kern/effekte.js';
import { rig } from '../kern/rig.js';
import { net } from '../netz/netz.js';

/** Würfelseiten: Richtung der Augenzahl im Modell */
const SEITE = { 1: v3(0, 1, 0), 6: v3(0, -1, 0), 2: v3(0, 0, 1), 5: v3(0, 0, -1), 3: v3(1, 0, 0), 4: v3(-1, 0, 0) };
const FUSS = v3(), OBEN = v3(0, 1, 0), ACHSEN = Object.values(SEITE), KLEIN = 0.075, GROSS = 0.62, H = 1 / 120, WACHS = 0.55;
const ECKEN = [-1, 1].flatMap(x => [-1, 1].flatMap(y => [-1, 1].map(z => v3(x, y, z))));

/** fremd: Würfel des Partners, die schon rollen oder liegen, als Funktionen t → [Ort, Drehung, Größe]. An ihnen prallt der Wurf ab.
 * Bahnen aller Würfel ausrechnen: {bild: [[p, q]…] je 1/60 s, knall: [{t, k, p, s}], C: Drehung der Zahl nach oben} */
export function bahnen(bahn, zahlen, p0, v0, S, fremd = []) {
  const n = zahlen.length, w0 = v3(v0.z, 0, -v0.x), l0 = Math.max(0.5, w0.length()), D = zahlen.map((z, k) => ({
    p: p0.clone().add(v3((k - (n - 1) / 2) * 0.07, k * 0.02, 0)), v: v0.clone().applyAxisAngle(v3(0, 1, 0), (k - (n - 1) / 2) * -0.17).multiplyScalar(1 + 0.07 * k), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(k * 1.1 + p0.x * 3, k * 2.3 + v0.z, k * 0.7)),
    w: w0.clone().multiplyScalar(9 / l0 * (1 - k * 0.13)).add(v3(2 - k * 3, 4 * Math.sin(v0.x * 7 + k * 2), 3 - k * 2.5)), still: 0, bild: [], h: 0, gx: 0, gz: 0,
  })), knall = [], e = v3(), r = v3(), c = v3(), N = v3(), vt = v3(), J = v3(), dq = new THREE.Quaternion(), nass = bahn.K.nass;
  const boden = (x, z, y = p0.y + 0.4) => { const h = bahn.flaeche(x, z, y); return nass === undefined ? h : Math.max(h, nass - 0.12); };
  let t = 0; for (let i = 0; i < 4.6 / H; i++, t += H) {
    const s = lerp(KLEIN, S, clamp(t / WACHS) ** 1.5), m2 = 6 / (s * s); if (i % 2 === 0) for (const d of D) d.bild.push([d.p.clone(), d.q.clone(), s]);
    if (D.every(d => d.still > 14)) break;
    D.forEach((d, k) => {
      if (d.still > 14) return; if (i % 5 === 0) { d.h = boden(d.p.x, d.p.z, d.p.y); d.gx = (boden(d.p.x + 0.4, d.p.z, d.p.y) - d.h) / 0.4; d.gz = (boden(d.p.x, d.p.z + 0.4, d.p.y) - d.h) / 0.4; d.bx = d.p.x; d.bz = d.p.z; if (Math.hypot(d.gx, d.gz) > 0.8) { const g = 0.8 / Math.hypot(d.gx, d.gz); d.gx *= g; d.gz *= g; } }
      d.v.y -= 9.8 * H; d.p.addScaledVector(d.v, H); const l = d.w.length(); if (l > 0.001) d.q.premultiply(dq.setFromAxisAngle(e.copy(d.w).divideScalar(l), l * H)).normalize();
      N.set(-d.gx, 1, -d.gz).normalize(); let tief = 0, hart = 0; for (const E of ECKEN) {
        r.copy(E).multiplyScalar(s / 2).applyQuaternion(d.q); const y = d.h + d.gx * (d.p.x + r.x - d.bx) + d.gz * (d.p.z + r.z - d.bz), pen = y - d.p.y - r.y; if (pen <= 0) continue; tief = Math.max(tief, pen);
        c.crossVectors(d.w, r).add(d.v); const vn = c.dot(N); if (vn >= 0) continue; hart = Math.max(hart, -vn); const k1 = 1 + m2 * (r.lengthSq() - r.dot(N) ** 2), j = -(1 + (vn < -0.9 ? 0.46 : 0)) * vn / k1; vt.copy(c).addScaledVector(N, -vn); const T = vt.length(); J.copy(N).multiplyScalar(j);
        if (T > 0.001) { vt.divideScalar(T); J.addScaledVector(vt, -Math.min(0.55 * j, T / (1 + m2 * (r.lengthSq() - r.dot(vt) ** 2)))); } d.v.add(J); d.w.addScaledVector(e.crossVectors(r, J), m2);
      }
      if (tief) { d.p.y += tief * 0.6; const br = clamp(t - 1.1, 0, 1.4) * 0.012; d.w.multiplyScalar(0.986 - br); d.v.x *= 1 - br; d.v.z *= 1 - br; if (hart > 0.9 && t - (d.kn ?? -1) > 0.09) { d.kn = t; knall.push({ t, k, p: d.p.clone(), s: clamp(hart / 6) }); } }
      if (d.p.y - d.h < 3 + s) for (const [x, z, R] of bahn.belegt) { const dx = d.p.x - x, dz = d.p.z - z, q = R * 0.75 + s * 0.4, l2 = dx * dx + dz * dz; if (l2 > q * q || l2 < 1e-4) continue; const L = Math.sqrt(l2), nx = dx / L, nz = dz / L, vn = d.v.x * nx + d.v.z * nz; d.p.x = x + nx * q; d.p.z = z + nz * q; if (vn < 0) { d.v.x -= 1.45 * vn * nx; d.v.z -= 1.45 * vn * nz; if (vn < -1) knall.push({ t, k, p: d.p.clone(), s: clamp(-vn / 7) }); } }
      if (nass !== undefined && d.h <= nass) { d.v.multiplyScalar(0.985); d.w.multiplyScalar(0.97); if (tief && !d.nass) { d.nass = true; knall.push({ t, k, p: d.p.clone(), s: 1, nass: true }); } }
      d.still = tief && d.v.lengthSq() < 0.02 && d.w.lengthSq() < 0.16 ? d.still + 1 : 0;
    });
    for (const F of fremd) { const [fp, , fs] = F(t); for (const A of D) { e.copy(A.p).sub(fp); const l = e.length(), q = (s + fs) * 0.6; if (l > q || l < 1e-4) continue; e.divideScalar(l); if (Math.abs(e.y) < 0.75) e.setY(0).normalize(); A.p.addScaledVector(e, (q - l) * 0.6); const v = A.v.dot(e); if (v < 0) { A.v.addScaledVector(e, -1.4 * v); if (v < -1) knall.push({ t, k: D.indexOf(A), p: A.p.clone(), s: 0.5 }); } A.still = 0; } }
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) { const A = D[a], B = D[b]; e.copy(B.p).sub(A.p); const l = e.length(), q = s * 1.12; if (l > q || l < 1e-4) continue; e.divideScalar(l); const v = c.copy(B.v).sub(A.v).dot(e); A.p.addScaledVector(e, (l - q) * 0.25); B.p.addScaledVector(e, (q - l) * 0.25); if (v < 0) { A.v.addScaledVector(e, v * 0.7); B.v.addScaledVector(e, -v * 0.7); A.still = B.still = 0; if (v < -1) knall.push({ t, k: a, p: A.p.clone(), s: 0.5 }); } }
  }
  return D.map((d, k) => { let oben = null, m = -2; for (const A of ACHSEN) { const y = e.copy(A).applyQuaternion(d.q).y; if (y > m) { m = y; oben = A; } } const auf = new THREE.Quaternion().setFromUnitVectors(e.copy(oben).applyQuaternion(d.q).normalize(), v3(-d.gx, 1, -d.gz).normalize()); return { bild: d.bild, C: new THREE.Quaternion().setFromUnitVectors(SEITE[zahlen[k]], oben), ende: auf.multiply(d.q), knall: knall.filter(x => x.k === k) }; });
}

/** Beim Vorzeigen strahlt die Fläche weiß, auch wenn sie im Schatten liegt */
const hell = (m, k) => { m.material.uniforms.uTint.value = k; };
/** Der Tisch eines Zuges: Alle Würfel eines Wagens rollen für sich, bleiben liegen, bis jeder im Wagen geworfen hat, und stellen sich dann nebeneinander auf.
 *  Wer weit weg steht, sieht größere Würfel, damit der Wurf über die ganze Karte zu erkennen ist. weg() räumt immer alles ab. */
export class Tisch {
  constructor(scope, bahn, wagen) { this.scope = scope; this.bahn = bahn; this.wagen = wagen; this.G = []; this.mein = wagen.leute.includes(net.mySlot()); this.f = this.mein ? 1 : clamp(rig.head.distanceTo(wagen.position) / 13, 1, 5); this.off = scope.onStop(() => this.weg()); }
  /** Spieler auf Platz platz wirft zahlen. Fertig, wenn alles liegt */
  async wirf(platz, zahlen, p0, v0) {
    const { f, scope } = this, S = GROSS * f, t0 = W.t, B = bahnen(this.bahn, zahlen, p0, v0.clone().multiplyScalar(Math.sqrt(f)), S, this.G.map(g => t => g.b.bild[Math.min(Math.floor((t + t0 - g.t0) * 60), g.b.bild.length - 1)])); play('wurf', { at: p0 });
    const G = B.map((b, k) => { const m = make('wuerfel', { tint: 1 }); m.scale.setScalar(KLEIN); m.position.copy(p0); W.scene.add(m); return { m, b, t0, platz, k, z: zahlen[k] }; }), dauer = Math.max(...B.map(b => b.bild.length)) / 60; this.G.push(...G); let t = 0;
    await scope.until(() => {
      t += W.dt; if (!this.G.length) return true; G.forEach(({ m, b }, k) => {
        const x = Math.min(t * 60, b.bild.length - 1), i = Math.floor(x), u = b.bild[i], w = b.bild[Math.min(i + 1, b.bild.length - 1)], a = x - i; m.position.lerpVectors(u[0], w[0], a); m.quaternion.slerpQuaternions(u[1], w[1], a); if (i > b.bild.length - 12) m.quaternion.slerp(b.ende, clamp((x - b.bild.length + 12) / 11)); m.quaternion.multiply(b.C); m.scale.setScalar(lerp(u[2], w[2], a));
        while (b.knall.length && b.knall[0].t <= t) { const c = b.knall.shift(); play(c.nass ? 'platsch' : 'wuerfel', { at: c.p, vol: 0.25 + 0.6 * c.s, rate: (c.nass ? 1 : 0.95 - 0.12 * c.s + k * 0.07) / Math.sqrt(Math.sqrt(f)), ref: 3 * f }); if (c.s > 0.6 && !c.nass) { fx.ring(FUSS.copy(c.p).setY(c.p.y - S * 0.4), S * 0.9, 0.32, true, 0.95); fx.splitter(FUSS, OBEN, 3, 0.03 * f, 0.6, FUSS.y, 1.6); } fx.puff(v3(c.p.x, c.p.y - S * 0.4, c.p.z), 2 + Math.round(5 * c.s), 0.1 * f + 0.12 * c.s * f); }
      }); return t > dauer + 0.25;
    });
  }
  /** Alle Würfel springen hoch und stellen sich in einer Reihe auf, die Zahl zum Betrachter: links die des linken Sitzes, mit einer Lücke zwischen den Spielern. Danach sind sie weg */
  async zeig() {
    const { scope, f, wagen } = this, G = this.G.sort((a, b) => a.platz - b.platz || a.k - b.k), n = G.length; if (!n) return this.weg(); const eng = Math.min(1, 4.4 / n), S = GROSS * f * eng; let x = 0; const X = G.map((g, i) => { if (i) x += S * (g.platz === G[i - 1].platz ? 1.28 : 1.75); return x; }).map(q => q - x / 2);
    const mitte = v3(), rechts = v3(); if (this.mein) { mitte.set(0, 1.85, -3.7); wagen.localToWorld(mitte); mitte.y = Math.max(mitte.y, this.bahn.flaeche(mitte.x, mitte.z, mitte.y + 1) + 1.15); rechts.set(1, 0, 0).applyQuaternion(wagen.quaternion).setY(0).normalize(); } else { for (const g of G) mitte.addScaledVector(g.m.position, 1 / n); mitte.y = Math.max(...G.map(g => g.m.position.y)) + S * 1.6; rechts.copy(rig.head).sub(mitte).setY(0).normalize(); rechts.set(rechts.z, 0, -rechts.x); }
    const nach = G.map((g, i) => { const p = mitte.clone().addScaledVector(rechts, X[i]), a = v3().copy(rig.head).sub(p).normalize(), s = SEITE[g.z], q = new THREE.Quaternion().setFromUnitVectors(s, a), o = [v3(1, 0, 0), v3(0, 1, 0), v3(0, 0, 1)].find(d => Math.abs(d.dot(s)) < 0.5).applyQuaternion(q), r = v3(0, 1, 0).addScaledVector(a, -a.y).normalize(); q.premultiply(new THREE.Quaternion().setFromAxisAngle(a, Math.atan2(v3().crossVectors(o, r).dot(a), o.dot(r)))); return { p, q, p0: g.m.position.clone(), q0: g.m.quaternion.clone(), s0: g.m.scale.x }; }), T = 0.5, V = 0.09; let t = 0;
    const da = G.map(() => false); await scope.until(() => { t += W.dt; G.forEach(({ m }, i) => { const e = clamp((t - i * V) / T), k = e * e * (3 - 2 * e), z = nach[i]; m.position.lerpVectors(z.p0, z.p, k); m.position.y += Math.sin(e * Math.PI) * 0.7 * f; m.quaternion.slerpQuaternions(z.q0, z.q, k); m.scale.setScalar(lerp(z.s0, S, k)); hell(m, 1 + 0.75 * k); if (e >= 1 && !da[i]) { da[i] = true; play('pop', { at: z.p, ref: 2 * f, rate: 0.9 + 0.1 * i }); fx.glanz(z.p, 0.5 * S / GROSS, 4, 0.1 * f); } }); return t > T + V * (n - 1); });
    if (n > 1 && G.every(g => g.z === G[0].z)) for (const g of G) fx.ring(g.m.position, 0.9 * S, 0.4);
    await scope.wait(1.1); for (const g of G) fx.puff(g.m.position, 5, 0.16 * f); this.weg();
  }
  weg() { for (const g of this.G) { g.m.removeFromParent(); g.m.traverse(x => x.material?.dispose()); } this.G.length = 0; this.scope.offs.delete(this.off); }
}
/** Würfel in der Hand: n Stück, die beim Schütteln klappern */
export function handvoll(n) { const g = new THREE.Group(); for (let k = 0; k < n; k++) { const m = make('wuerfel'); m.scale.setScalar(KLEIN); m.position.set((k - (n - 1) / 2) * 0.086, k === 2 ? 0.08 : 0, 0); m.rotation.y = k * 0.5; g.add(m); } return g; }
