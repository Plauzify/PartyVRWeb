// Bügel fassen und stoßen, auf dem Sarg mit dem Besen wischen
export default async function (g, h) {
  const { v3, bild, hand, knopf, me, jetzt, zug } = h, t = g.team(me), s = g.T[t], o = g.sitz[me], d = v3(0, 0.1, -1).applyQuaternion(o.quaternion), w = (x, y, z) => o.localToWorld(v3(x, y, z));
  if (g._faehrt(me)) { const x = Math.sin(jetzt() * 13) * 0.3; hand('R', w(0.12, 1.0, -0.34), v3(x - 0.1, -1.13, -1.05).applyQuaternion(o.quaternion)); this.p = +g.wi[g.players.indexOf(me)].s.p.toFixed(2); return bild(); }
  if (s.ph !== 'schub' || g.t - s.seit < 0.8) { knopf('L', 0, 'squeeze'); knopf('R', 0, 'squeeze'); hand('L', w(-0.17, 1, -0.3), d); hand('R', w(0.17, 1, -0.3), d); return bild(); }
  for (const [x, e] of [['L', -1], ['R', 1]]) hand(x, w(e * 0.17, 0.98, -0.56), d); await bild(); await bild(); knopf('L', 1, 'squeeze'); knopf('R', 1, 'squeeze'); await bild(); await bild();
  hand('L', w(-0.17, 0.98, -0.56), d); await zug('R', w(0.17, 0.98, -0.56), w(0.17, 0.98, -1.16), 0.26, d, k => hand('L', w(-0.17, 0.98, -0.56 - 0.6 * k), d)); await h.V.warte(0.1);
}
