// Hinter die Blutkrone gehen, vordere Hand unter den Queue, gerade zustoßen
export default async function (g, h) {
  const { v3, bild, hand, me, zug, gehe, V, stick } = h, t = g.team(me); if (!g._dran(me)) { stick('L', 0, 0); this.wartet = (this.wartet ?? 0) + 1; return bild(); }
  const P = g._plan(t); if (!P) return bild(); const b = g._ort(t, 0, v3()), d = v3(-Math.sin(P.a), 0, -Math.cos(P.a)), H = b.clone().addScaledVector(d, -1.36 - 0.065 - 0.16), z = H.clone().addScaledVector(d, -0.18).add(v3(d.z * 0.24, 0, -d.x * 0.24)).setY(0); H.y = 0.885 + 0.13;
  await gehe(z, 2.5, 0.2); stick('L', 0, 0); const D = d.clone().setY(-0.09).normalize(), L = H.clone().addScaledVector(D, 0.52); hand('L', L, D); await zug('R', H, H.clone().addScaledVector(D, -0.12), 0.2, D); await zug('R', H.clone().addScaledVector(D, -0.12), H.clone().addScaledVector(D, 0.24), 0.16, D); this.stoesse = (this.stoesse ?? 0) + 1; await V.warte(0.3);
}
