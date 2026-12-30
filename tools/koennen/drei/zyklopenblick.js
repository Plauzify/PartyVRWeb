/** Spiegelträger: Spiegel zwischen Auge und Schloss ausrichten. Zyklop: hinschauen, Trigger halten, loslassen, wenn umgelenkt wird. */
export default async function (g, h) {
  const { rig, v3, hand, knopf, bild, me, P, Z, blick, V } = h;
  if (g.solo === me) { const j = g.wache[0]; if (j === undefined) return bild(); const d = P.leute.head(j).setY(0.6).sub(rig.head); blick(Math.atan2(-d.x, -d.z) - Math.PI, Math.atan2(d.y, Math.hypot(d.x, d.z))); hand('L', rig.head.add(v3(0.6, -1, 0.6)), Z); knopf('R', g.gang?.art === 'schloss' ? 0 : 1); return bild(); }
  if (!g.da(me)) return bild(); const e = P.leute.head(g.solo), S = [[-8.2, 4.4, -2.6], [0, 4.3, 9.4], [8.2, 4.4, -2.6]], k = [0, 2, 1].find(k => !g.lose[k]) ?? 0, G = g.gang; const f = rig.feet; let y = 1.15; if (G) { const a = G.P[0], q = G.P[1], u = Math.min(1, a.distanceTo(f) / a.distanceTo(q)); y = Math.max(0.6, Math.min(1.5, a.y + (q.y - a.y) * u)); } const m = v3(f.x, y, f.z), n = e.clone().sub(m).setY(0).normalize(); m.addScaledVector(n, 0.4); const N = e.clone().sub(m).normalize().add(v3(...S[k]).sub(m).normalize()).normalize(); hand('R', m.addScaledVector(N, -0.05), N); V.log.push(G?.art ?? 'aus'); return bild();
}
