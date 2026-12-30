// Beide Griffe halten und die Kugel mit kleinen Neigungen den Weg entlang führen
export default async function (g, h) {
  const { v3, hand, knopf, bild, me, w, rig } = h, Z = g.Z[me], c = Math.cos(rig.yaw), s = Math.sin(rig.yaw), setz = (ax, az) => { const ro = Math.max(-0.2, Math.min(0.2, ax)), pi = Math.max(-0.2, Math.min(0.2, az)), d = v3(-s, pi, -c); hand('L', w(-0.33, 1.1 + ro * 0.33, -0.38), d); hand('R', w(0.33, 1.1 - ro * 0.33, -0.38), d); };
  if (!Z.halt) { setz(0, 0); await bild(); await bild(); knopf('L', 1, 'squeeze'); knopf('R', 1, 'squeeze'); await bild(); await bild(); return; } const W = g.L[Math.min(4, Z.k)].weg; if (Z.ab > 0 || this.k !== Z.k) { this.k = Z.k; this.n = 0; } while (this.n < W.length - 1 && Math.hypot(W[this.n][0] - Z.x, W[this.n][1] - Z.z) < 0.018) this.n++; const p = W[this.n], dx = p[0] - Z.x, dz = p[1] - Z.z, l = Math.hypot(dx, dz) || 1, v = Math.min(0.09, l * 2.5 + 0.02); setz((dx / l * v - Z.vx) * 0.9, (dz / l * v - Z.vz) * 0.9); await bild();
}
