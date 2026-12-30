/** Riese: Blatt über eine Fliege heben und zuschlagen. Fliegen: Arme schlagen, übers Essen beugen */
export default async function (g, h) {
  const { rig, v3, hand, bild, stick, me, P, jetzt } = h, G = 15, blick = (y, p) => h.blick(y - rig.rotation.y, p);
  if (g.solo === me) {
    if (g.nies > g.t) return bild(); const Z = g.teams[0].filter(j => !(g.weg_[j] > g.t)); if (!Z.length) return bild(); const j = Z.find(j => g.fest_[j]) ?? Z[(Math.random() * Z.length) | 0], z = P.leute.head(j).add(v3(0, -0.8, 0)), lage = (c, n) => { const o = v3(-2.2, 0, -10.4), d = v3(c.x - o.x, 0, c.z - o.z).normalize(); d.y = n; d.normalize(); return [c.clone().addScaledVector(d, -0.47 * G - 0.06 * G), d]; };
    const setz = (c, n) => { const [p, d] = lage(c, n); hand('R', p, d); }; hand('L', v3(z.x + 1.5, 6.5, Math.min(-1, z.z)), v3(0, -0.3, 1)); for (let k = 0; k < 16; k++) { const q = P.leute.head(j); setz(v3(q.x, 7, q.z), 0.25); await bild(); } const q = P.leute.head(j), t0 = jetzt(); for (;;) { const k = Math.min(1, (jetzt() - t0) / 0.2); setz(v3(q.x, 7 - 6.8 * k, q.z), 0.25 - 0.25 * k); await bild(); if (k >= 1 || h.aus()) break; } for (let k = 0; k < 5; k++) await bild(); return;
  }
  if (g.weg_[me] > g.t) { blick(0, 0); return bild(); } const y = rig.yaw, an = (e, h) => rig.head.add(v3(e * 0.5, h, -0.15).applyAxisAngle(v3(0, 1, 0), y)), schlag = async (n = 1) => { for (let k = 0; k < n; k++) { const t0 = jetzt(); for (;;) { const u = (jetzt() - t0) / 0.34; if (u > 1) break; const a = u < 0.5 ? 0.25 - 1.5 * u : -0.5 + 1.5 * (u - 0.5); hand('L', an(-1, a - 0.15), v3(-1, 0, 0)); hand('R', an(1, a - 0.15), v3(1, 0, 0)); await bild(); } } };
  if (g.fest_[me]) return schlag(1); const E = [[0, -0.8, 0.62, 2.7, 0], [-6.7, 1.4, 2.0, 1.2, 1], [6.5, 1.6, 1.25, 1.2, 2]].filter(e => g.rest[e[4]] > 0), f = rig.feet, e = E.sort((a, b) => Math.hypot(a[0] - f.x, a[1] - f.z) - Math.hypot(b[0] - f.x, b[1] - f.z))[0]; if (!e) return bild(); const d = v3(e[0] - f.x, 0, e[1] - f.z), l = d.length(); d.normalize(); const zu = Math.atan2(-d.x, -d.z);
  if (l > e[3] + 0.35) { blick(0, -0.05); const c = d.clone().applyAxisAngle(v3(0, 1, 0), -rig.yaw); stick('L', c.x, c.z); if (l > 3.5 || rig.position.y < e[2] - 0.2) return schlag(1); return bild(); }
  stick('L', 0, 0); void zu; blick(zu, -0.8); hand('L', an(-0.6, -0.6), v3(0, 0, -1)); hand('R', an(0.6, -0.6), v3(0, 0, -1)); return bild();
}
