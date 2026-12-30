// Knappe: Lanze nehmen, reichen, Blech klopfen. Reiter: Schild vor, Lanze auf den Gegner richten
export default async function (g, h) {
  const { v3, bild, hand, knopf, me, jetzt, rig } = h, t = g.team(me), e = t ? -1 : 1, c = g.C[t], o = g.sitz[me], W = (x, y, z) => o.localToWorld(v3(x, y, z)), vor = v3(0, 0, -e);
  if (g.reiter(t) === me) { const j = g.reiter(1 - t), H = W(0.27, 1.12, -0.2), k = P.leute.head(j).add(v3(0, -0.3, 0)); hand('L', W(-0.15, 1.2, -0.38), v3(-e * 0.4, 0, -e).normalize()); hand('R', g.u < 5 ? W(0.5, 1.05, -0.15) : H, g.faehrt && k.distanceTo(H) < 9 ? k.setZ(H.z - e * 1.7).sub(H).normalize() : vor); return bild(); }
  if (g.u > 5) return bild(); if (!c.trag && c.la !== 'ganz') { hand('R', g.lager(t), vor); await bild(); await bild(); knopf('R', 1, 'squeeze'); await bild(); await bild(); knopf('R', 0, 'squeeze'); return h.V.warte(0.1); }
  if (c.trag) { hand('R', P.leute.handAt(g.reiter(t), 'R').add(v3(e * 0.1, -0.05, 0)), vor); return bild(); } const S = g.P[t].s.getWorldPosition(v3()), w = Math.sin(jetzt() * 9); hand('L', S.add(v3(e * (0.42 + 0.14 * w), 0.05, 0)), v3(-e, 0.25 * w, 0).normalize()); void rig; return bild();
}
