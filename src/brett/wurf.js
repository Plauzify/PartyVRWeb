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

/** Bahnen aller Würfel ausrechnen: {bild: [[p, q]…] je 1/60 s, knall: [{t, k, p, s}], C: Drehung der Zahl nach oben} */
export function bahnen(bahn, zahlen, p0, v0, S) {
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
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) { const A = D[a], B = D[b]; e.copy(B.p).sub(A.p); const l = e.length(), q = s * 1.12; if (l > q || l < 1e-4) continue; e.divideScalar(l); const v = c.copy(B.v).sub(A.v).dot(e); A.p.addScaledVector(e, (l - q) * 0.25); B.p.addScaledVector(e, (q - l) * 0.25); if (v < 0) { A.v.addScaledVector(e, v * 0.7); B.v.addScaledVector(e, -v * 0.7); A.still = B.still = 0; if (v < -1) knall.push({ t, k: a, p: A.p.clone(), s: 0.5 }); } }
  }
  return D.map((d, k) => { let oben = null, m = -2; for (const A of ACHSEN) { const y = e.copy(A).applyQuaternion(d.q).y; if (y > m) { m = y; oben = A; } } const auf = new THREE.Quaternion().setFromUnitVectors(e.copy(oben).applyQuaternion(d.q).normalize(), v3(-d.gx, 1, -d.gz).normalize()); return { bild: d.bild, C: new THREE.Quaternion().setFromUnitVectors(SEITE[zahlen[k]], oben), ende: auf.multiply(d.q), knall: knall.filter(x => x.k === k) }; });
}

/** Würfe zeigen. Wer weit weg steht, sieht größere Würfel, damit der Wurf über die ganze Karte zu erkennen ist. */
export async function wuerfeln(scope, bahn, wagen, zahlen, p0, v0) {
  const n = zahlen.length, mein = wagen.i === net.mySlot(), weit = rig.head.distanceTo(wagen.position), f = mein ? 1 : clamp(weit / 13, 1, 5), S = GROSS * f, B = bahnen(bahn, zahlen, p0, v0.clone().multiplyScalar(Math.sqrt(f)), S);
  play('wurf', { at: p0 }); const G = B.map(() => { const m = make('wuerfel~'); m.scale.setScalar(KLEIN); m.position.copy(p0); W.scene.add(m); return m; }), off = scope.onStop(() => G.forEach(m => m.removeFromParent())), dauer = Math.max(...B.map(b => b.bild.length)) / 60; let t = 0;
  await scope.until(() => { t += W.dt; G.forEach((m, k) => { const b = B[k], x = Math.min(t * 60, b.bild.length - 1), i = Math.floor(x), u = b.bild[i], w = b.bild[Math.min(i + 1, b.bild.length - 1)], a = x - i; m.position.lerpVectors(u[0], w[0], a); m.quaternion.slerpQuaternions(u[1], w[1], a); if (i > b.bild.length - 12) m.quaternion.slerp(b.ende, clamp((x - b.bild.length + 12) / 11)); m.quaternion.multiply(b.C); m.scale.setScalar(lerp(u[2], w[2], a)); while (b.knall.length && b.knall[0].t <= t) { const c = b.knall.shift(); play(c.nass ? 'platsch' : 'wuerfel', { at: c.p, vol: 0.25 + 0.6 * c.s, rate: (c.nass ? 1 : 0.95 - 0.12 * c.s + k * 0.07) / Math.sqrt(Math.sqrt(f)), ref: 3 * f }); if (c.s > 0.6 && !c.nass) { fx.ring(FUSS.copy(c.p).setY(c.p.y - S * 0.4), S * 0.9, 0.32, true, 0.95); fx.splitter(FUSS, OBEN, 3, 0.03 * f, 0.6, FUSS.y, 1.6); } fx.puff(v3(c.p.x, c.p.y - S * 0.4, c.p.z), 2 + Math.round(5 * c.s), 0.1 * f + 0.12 * c.s * f); } }); return t > dauer + 0.45; });
  // Liegen geblieben: hochspringen und die Zahl herzeigen. Vor dem eigenen Wagen, bei den anderen über der Stelle.
  const von = G.map(m => ({ p: m.position.clone(), q: m.quaternion.clone() })), auge = () => rig.head, nach = G.map((m, k) => { let p; if (mein) { p = wagen.localToWorld(v3((k - (n - 1) / 2) * 0.86, 1.75, -3.6)); const y = bahn.flaeche(p.x, p.z, p.y + 1) + 1.1; if (p.y < y) p.y = y; } else { p = m.position.clone(); p.y += S * 1.5; } return { p, q: new THREE.Quaternion().setFromUnitVectors(SEITE[zahlen[k]], auge().sub(p).normalize()) }; });
  // aufrecht stellen, damit die Seite nicht verdreht steht
  nach.forEach((x, k) => { const a = auge().sub(x.p).normalize(), o = [v3(1, 0, 0), v3(0, 1, 0), v3(0, 0, 1)].find(d => Math.abs(d.dot(SEITE[zahlen[k]])) < 0.5).applyQuaternion(x.q), r = v3(0, 1, 0).addScaledVector(a, -a.y).normalize(), w = Math.atan2(v3().crossVectors(o, r).dot(a), o.dot(r)); x.q.premultiply(new THREE.Quaternion().setFromAxisAngle(a, w)); });
  await scope.tween(0.5, e => G.forEach((m, k) => { m.position.lerpVectors(von[k].p, nach[k].p, e); m.position.y += Math.sin(e * 3.14) * 0.8 * f; m.quaternion.slerpQuaternions(von[k].q, nach[k].q, e); })); play('pop', { at: nach[0].p, ref: 2 * f }); G.forEach(m => fx.glanz(m.position, 0.5 * f, 4, 0.1 * f)); if (n > 1 && zahlen.every(z => z === zahlen[0])) G.forEach(m => fx.ring(m.position, 0.55 * f, 0.4)); // Pasch await scope.wait(0.95); scope.offs.delete(off); G.forEach(m => { fx.puff(m.position, 5, 0.16 * f); m.removeFromParent(); });
}
/** Würfel in der Hand: n Stück, die beim Schütteln klappern */
export function handvoll(n) { const g = new THREE.Group(); for (let k = 0; k < n; k++) { const m = make('wuerfel~'); m.scale.setScalar(KLEIN); m.position.set((k - (n - 1) / 2) * 0.086, k === 2 ? 0.08 : 0, 0); m.rotation.y = k * 0.5; g.add(m); } return g; }
