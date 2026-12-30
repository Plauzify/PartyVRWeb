// Pumpen: beide Hände am Griff auf und ab. Spritzen: Rohr mit beiden Händen halten, Bogen aufs Fass
export default async function (g, h) {
  const { v3, bild, hand, knopf, me, jetzt } = h, t = g.team(me), r = t ? -1 : 1, d = v3(0, 0, -r);
  if (g._pumper(t) === me) { const M = g.schw[t], y = 1.18 + Math.sin(jetzt() * 7) * 0.26, da = rigDa(h); for (const [s, e] of [['L', -1], ['R', 1]]) { const p = M.localToWorld(v3(e * 0.2, 0, 0.62)); if (da) p.y = y; hand(s, p, d); } await bild(); knopf('L', 1, 'squeeze'); knopf('R', 1, 'squeeze'); this.druck = +g.pu[t].s.d.toFixed(2); return bild(); }
  const v = 7.2 + 5.6 * g.pu[t].s.d, H = g._o(t, 0.92, 1.12, -0.3), z = g.weg_[1 - t] ? g._kerze((1 - t) * 4 + 2) : g._fassOrt(1 - t).setY(1.42), q = z.sub(H), x = Math.hypot(q.x, q.z) - 0.5, w = v ** 4 - 9.8 * (9.8 * x * x + 2 * q.y * v * v), a = w > 0 ? Math.atan((v * v - Math.sqrt(w)) / (9.8 * x)) : 0.75, D = q.setY(0).normalize().multiplyScalar(Math.cos(a)).setY(Math.sin(a));
  hand('R', H, D); hand('L', H.clone().addScaledVector(D, 0.28), D); knopf('L', 1, 'squeeze'); knopf('R', g.pu[t].s.d > 0.2 ? 1 : 0); return bild();
}
const rigDa = h => h.rig.L.bg && h.rig.R.bg;
