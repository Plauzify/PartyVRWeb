export default async function (g, h) {
  const { rig, v3, bild, zug, gehe, me } = h, k = g.ball, L = g._lande(1.75), s = g.team(me) ? -1 : 1, darf = !(k.letzter === me && g.seite === g.team(me)) && (k.frei || g.warteAuf === me); if (!darf || L.p.z * s < 0.1) { gehe(g.st[me].position.x, g.st[me].position.z); return bild(); }
  gehe(L.p.x, L.p.z + s * 0.5); const f = rig.feet, d = k.p.clone().sub(f).setY(0).length(); if (d > 0.85 || k.p.y > 2 || (k.frei && k.v.y > 0.5) || g.t < g.frei_) return bild(); const a = k.p.clone().add(v3(0, -0.3, s * 0.35)); await zug('R', a, k.p.clone().add(v3(0, 0.12, -s * 0.2)), 0.12, v3(0, 0.5, -s)); await h.V.warte(0.15);
}
