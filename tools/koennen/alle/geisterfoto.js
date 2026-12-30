// Kamera mit beiden Händen vor das Auge, dem nächsten Geist folgen, auslösen, sobald er groß im Bild ist
export default async function (g, h) {
  const { v3, hand, knopf, bild, me, rig } = h, k = rig.head, L = g.plan.filter(z => !g.hab[me].has(z.id)).map(z => [z, g._geist(z, g.t, v3())]).filter(q => q[1]).map(([z, o]) => [z, v3(o.x, o.m, o.z)]).sort((a, b) => a[1].distanceTo(k) - b[1].distanceTo(k)), z = L[0]?.[1] ?? h.w(0, 1.3, -3), d = z.clone().sub(k).normalize(), y = Math.atan2(-d.x, -d.z);
  h.blick(y - rig.rotation.y, Math.asin(d.y)); const q = v3(Math.cos(y), 0, -Math.sin(y)), p = k.clone().addScaledVector(d, 0.34).add(v3(0, -0.06, 0)), s = g.H.side, e = s === 'R' ? 1 : -1; hand(s, p.clone().addScaledVector(q, 0.1 * e), d); hand(s === 'R' ? 'L' : 'R', p.clone().addScaledVector(q, -0.12 * e), d); await bild(); await bild();
  if (L[0] && g.lad[me] < g.t) { const w = g._wert(L[0][0], g.H.palm, g.H.dir); if (w && (w.n > 3 || g.t > L[0][0].t + 2)) { knopf(s, 1, 'trigger'); await bild(); await bild(); knopf(s, 0, 'trigger'); await bild(); } }
}
