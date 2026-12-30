// Sucht die nächste sitzende Fliege in Reichweite und schlägt mit der passenden Hand aus dem Handgelenk zu.
export default async function (g, h) {
  const { v3, hand, bild, w, me, rig, V } = h, vor = w(0, 0, -1).sub(w(0, 0, 0)), M = w(0, 1.36, 0), hoch = v3(0, 1, 0).addScaledVector(vor, 0.2).normalize(); for (const [S, k] of [['L', -1], ['R', 1]]) hand(S, w(0.3 * k, 1.16, -0.2), hoch); await bild();
  const f = g.F.filter(f => f.wo === 'sitzt' && !(f.i === me && f.teil === 4) && f.p.distanceTo(M) < 1.15 && g.t - f.seit > 0.3).sort((a, b) => (b.i >= 0 && b.i !== me) - (a.i >= 0 && a.i !== me) || a.p.distanceTo(M) - b.p.distanceTo(M))[0]; if (!f) return bild();
  const x = g.l(me, f.p).x, S = f.i === me && f.teil < 2 ? (f.teil ? 'L' : 'R') : x > 0 ? 'R' : 'L', s = S === 'R' ? 1 : -1, A = f.i === me ? w(s * 0.44, 1.32, -0.34) : w(s * 0.24, 1.42, -0.12), it = rig[S].item; if (!it) return bild();
  const D = f.p.clone().sub(A).normalize(), t0 = h.jetzt(); for (;;) { const u = (h.jetzt() - t0) / 0.3, k = Math.min(1.12, Math.max(0, (u - 0.45) / 0.5)), d = hoch.clone().lerp(D, k).normalize(), B = it.localToWorld(v3(0, 0, 0)).sub(rig[S].pos); hand(S, f.p.clone().addScaledVector(D, -0.445).sub(B.multiplyScalar(0.5)), d); await bild(); if (u > 1.15) break; } await V.warte(0.1);
}
