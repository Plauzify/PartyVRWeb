// Hinter das Herz gleiten und die Sense quer hindurchziehen
export default async function (g, h) {
  const { v3, bild, hand, me, gehe, L0, V, stick } = h, t = g.team(me), r = t ? -1 : 1, k = g.ball; void L0; void stick;
  const vor = v3(0, 0, -r * 6.4).sub(k.p).setY(0).normalize(), z = k.p.clone().addScaledVector(k.v, 0.2).setY(0).addScaledVector(vor, -1.0); await gehe(z, 0.5, 0.3); const c = g.ort(me), a = k.p.clone().sub(c).setY(0); if (a.length() > 1.8) return bild();
  const w = Math.atan2(-a.x, -a.z), H = v3(0.17, 1.0, -0.3).applyAxisAngle(v3(0, 1, 0), w).add(c), n = 14; for (let q = 0; q <= n; q++) { const u = w - 1.3 + 2.4 * q / n; hand('R', H, v3(-Math.sin(u), -0.72, -Math.cos(u))); await bild(); } this.hiebe = (this.hiebe ?? 0) + 1; await V.warte(0.15);
}
