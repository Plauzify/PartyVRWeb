// Meißel auf eine schwarze Stelle setzen und mit dem Fäustel auf sein Ende schlagen
export default async function (g, h) {
  const { v3, hand, bild, w, me, zug, rig } = h, S = g.S[me], f = w(0, 0, -1).sub(w(0, 0, 0)), r = w(1, 0, 0).sub(w(0, 0, 0)); let b = null, bw = 0; for (let e = 0; e < 60; e++) { const k = Math.random() * S.d.length | 0, u = k % 44, v = k / 44 | 0; if (u < 2 || v < 2 || u > 41 || v > 51) continue; let q = 0; for (const [a, c] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]]) { const j = (v + c) * 44 + u + a, n = g.Zi[j] - S.d[j]; q += n > 0.4 ? n : -2; } if (q > bw) { bw = q; b = [u, v]; } } if (!b) return bild();
  const p = S.G.localToWorld(v3(((b[0] + 0.5) / 44 - 0.5) * 0.46, 0.565 * (1 - (b[1] + 0.5) / 54), 0.005)); hand('L', p.clone().addScaledVector(f, -0.165), f); await bild(); await bild(); const E = p.clone().addScaledVector(f, -0.277), d = r.clone().negate(); // Stiel zeigt nach links, Kopf trifft das Ende von hinten
  const Z = E.clone().addScaledVector(r, 0.2), a = Z.clone().addScaledVector(f, -0.3); await zug('R', a, Z.clone().addScaledVector(f, -0.03), 0.14, d); await zug('R', Z.clone().addScaledVector(f, -0.03), a, 0.13, d); void rig;
}
