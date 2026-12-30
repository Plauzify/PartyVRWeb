// Im richtigen Augenblick in die Knie, zu schnell: stehen bleiben
export default async function (g, h) {
  const { v3, hand, bild, me, kopfHoch, L0 } = h, t = g.team(me), s = g.T[t], k = g.teams[t].indexOf(me), o = g.sitz[me], W = (x, y, z) => o.localToWorld(v3(x, y, z)); this.y ??= 0; const ziel = g._dran(t, 0.15) === k && Math.abs(s.v) < 4 && s.bruch < g.t ? -0.36 : 0; this.y += (ziel - this.y) * 0.18; kopfHoch(L0 + this.y); hand('L', W(-0.42, 0.98, -0.12), v3(0, 0, -1)); hand('R', W(0.42, 0.98, -0.12), v3(0, 0, -1)); this.rum = s.rum; await bild();
}
