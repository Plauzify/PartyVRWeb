// Hände an den Tischrand, Finger heben, sobald ein Ball über ihnen ist, ab und zu anstoßen
export default async function (g, h) {
  const { v3, hand, knopf, bild, me } = h, F = g.F[me], Z = g.Z[me], f = v3(0, -0.1, -1), an = {}; for (const [s, e] of [['L', -1], ['R', 1]]) { hand(s, F.localToWorld(v3(e * 0.5, 0.03, 0.05)), f); an[s] = Z.b.some(b => b.dv < 0.2 && b.v < 0.235 && b.v > 0.04 && b.u * e > -0.012 && b.u * e < 0.19); }
  for (const s of ['L', 'R']) knopf(s, an[s] ? 1 : 0, 'trigger'); await bild(); if (an.L || an.R) { await h.V.warte(0.13); for (const s of ['L', 'R']) knopf(s, 0, 'trigger'); await bild(); }
}
