// Geht durch die Gänge auf den Nächsten zu, dreht sich zu ihm und hält den Strahl auf seine Brust. Sieht nur, wer eine offene Laterne hat.
export default async function (g, h) {
  const { v3, hand, bild, me, rig, blick, gehe, knopf, stick } = h, H = rig.head, yaw0 = rig.yaw, von = v => v3(v.x, 0, v.z), UP = v3(0, 1, 0); void yaw0;
  if (!g.L[me].an && g.t > g.L[me].tot && g.t - g.L[me].seit > 0.5) { knopf('R', 1); await bild(); await bild(); knopf('R', 0); await bild(); }
  const da = g.gegner(me).filter(j => g.t > g.L[j].tot + 1 && g.L[j].an && g._frei(H, g.ort(j)) && g.ort(j).distanceTo(H) < 8).sort((a, b) => g.ort(a).distanceTo(H) - g.ort(b).distanceTo(H))[0]; let d;
  if (da !== undefined) { const z = h.P.leute.head(da).add(v3(0, -0.3, 0)); d = z.clone().sub(H); blick(Math.atan2(-d.x, -d.z)); await bild(); const S = H.clone().add(v3(0.18, -0.3, -0.25).applyAxisAngle(UP, rig.yaw)); hand('R', S, z.sub(S).add(v3(0, 0.1, 0)).normalize()); stick('L', d.length() > 3 ? 0 : 0.4, d.length() > 3 ? -0.8 : 0); return bild(); }
  const hier = g._feld(H), Z = g.gegner(me).map(j => g.ort(j)).sort((a, b) => a.distanceTo(H) - b.distanceTo(H))[0]; if (!Z) return bild(); const m = g._mitte(g._pfad(hier, g._feld(Z))); d = von(m.clone().sub(H)); blick(Math.atan2(-d.x, -d.z)); gehe(m.x, m.z); hand('R', H.clone().add(v3(0.18, -0.3, -0.25).applyAxisAngle(UP, rig.yaw)), v3(0, -0.05, -1).applyAxisAngle(UP, rig.yaw)); await bild();
}
