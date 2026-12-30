// Klappen öffnen, zusehen, halten, Lebendiges sofort loslassen
export default async function (g, h) {
  this.l0 ??= 'erster Aufruf ' + g.t.toFixed(1);
  const { rig, v3, hand, knopf, bild, gehe, me } = h, t = g.team(me), a = g.auf[me]; this.auf ??= 0;
  if (a) { const c = g.C[a.c], q = g._cw(c, -0.31 + 0.54 * Math.cos(1.4), 1.52, 0.235 + 0.54 * Math.sin(1.4)); gehe(g._vor(c).x, g._vor(c).z); hand('R', q, v3(-1, 0, -0.2).applyAxisAngle(v3(0, 1, 0), c.yaw)); if (g.art[a.c] === 'vampir' || g.t - a.t > 3.5) { knopf('R', 0, 'squeeze'); this.z = undefined; } return bild(); }
  if (this.z === undefined || !g._frei(g.C[this.z])) { this.n = (this.n ?? -1) + 1; const L = g.C.filter(c => g._frei(c)).sort((p, q) => Math.hypot(p.x - rig.feet.x, p.z - rig.feet.z) - Math.hypot(q.x - rig.feet.x, q.z - rig.feet.z)); this.z = L[this.n % 4].id; }
  const c = g.C[this.z], w = g._vor(c), d = Math.hypot(w.x - rig.feet.x, w.z - rig.feet.z); if (d > 0.4) { const u = g._weg_(rig.feet, w); gehe(u.x, u.z); if (d < 2 && u === w) h.blick(c.yaw); return bild(); } h.stick('L', 0, 0); h.blick(c.yaw); const vor = v3(0, 0, -1).applyAxisAngle(v3(0, 1, 0), c.yaw); hand('R', c.kn.clone().addScaledVector(vor, -0.02), vor); await bild(); await bild(); knopf('R', 1, 'squeeze'); await bild(); await bild();
  for (let k = 0; k <= 12; k++) { const u = 1.4 * k / 12; hand('R', g._cw(c, -0.31 + 0.54 * Math.cos(u), 1.52, 0.235 + 0.54 * Math.sin(u)), v3(-Math.sin(u), 0, -Math.cos(u) - 0.1).applyAxisAngle(v3(0, 1, 0), c.yaw)); await bild(); await bild(); } await bild(); if (g.auf[me]) this.auf++; else { knopf('R', 0, 'squeeze'); this.z = undefined; } this.r = 'geöffnet ' + this.auf; await bild(); void t;
}
