// Kette straff halten, seitlich am Gegner vorbeilaufen, damit sie ihn trifft, und unter fremden Ketten wegducken
export default async function (g, h) {
  const { rig, v3, bild, hand, knopf, me, gehe, kopfHoch, L0, stick } = h, t = g.team(me), s = g.K[t], er = g.ort(g.partner(me)), f = rig.feet.setY(0); if (g.liegt(me)) { stick('L', 0, 0); return bild(); }
  const zu = er.clone().sub(f).setY(0).normalize(), q = this.q = v3(Math.cos(rig.yaw), 0, -Math.sin(rig.yaw)).dot(zu) > 0 ? 'R' : 'L', o = q === 'R' ? 'L' : 'R'; hand(q, f.clone().addScaledVector(zu, 0.4).setY(1.1), zu); knopf(q, 1, 'squeeze'); knopf(o, 0, 'squeeze');
  const gef = g.K.some(k => k !== s && k.zug > 0.3 && Math.abs(k.w[me]?.th ?? 0) > 1.9 && k.w[me].ab < 1.2); kopfHoch(gef ? L0 - 0.68 : L0);
  const z = g.lebende.filter(j => g.team(j) !== t && !g.liegt(j) && (g.schutz[j] ?? 0) < g.t).map(j => g.ort(j)).sort((a, b) => a.distanceTo(f) - b.distanceTo(f))[0]; if (!z) { gehe(0, 0); return bild(); }
  const d = z.clone().sub(f).setY(0).normalize(), n = v3(-d.z, 0, d.x), e = Math.sign(n.dot(f.clone().sub(er))) || 1, p = z.clone().addScaledVector(n, e * 1.35).addScaledVector(d, 1.3); gehe(p.x, p.z); this.zug = +s.zug.toFixed(1); await bild();
}
