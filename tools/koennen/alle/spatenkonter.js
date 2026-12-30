// Warten, bis die Granate auf dem Brett liegt, dann mit hochkant gestelltem Blatt nach vorn wegschlagen
export default async function (g, h) {
  const { v3, hand, bild, me, w, zug, V, rig } = h; if (!g.alive[me]) return bild(); const f = v3(-Math.sin(rig.yaw), 0, -Math.cos(rig.yaw)), hoch = f.clone().multiplyScalar(0.25).add(v3(0, 1, 0)).normalize(), G = g.G.filter(G => G.j === me && g.t - G.t0 > G.T * 0.9).sort((a, b) => a.boom - b.boom)[0]; if (!G) { hand('R', w(0.2, 0.7, -0.1), hoch); return bild(); }
  const z = G.p.clone().addScaledVector(hoch, -0.6), a = z.clone().addScaledVector(f, -0.32); hand('R', a, hoch); await bild(); await bild(); await zug('R', a, z.clone().addScaledVector(f, 0.12), 0.14, hoch); await V.warte(0.1); this.n = (this.n ?? 0) + 1;
}
