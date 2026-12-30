/** Krokodil: unter den Schatten schwimmen, Arme zusammenklatschen. Läufer: Huhn nehmen, springen, drüben loslassen */
export default async function (g, h) {
  const { rig, v3, hand, knopf, bild, gehe, blick, stick, me, V } = h, f = rig.feet, ry = (x, y, z) => v3(x, y, z).applyAxisAngle(v3(0, 1, 0), rig.yaw), K = rig.head;
  if (g.solo === me) {
    const L = g.wache.map(j => g.ort(j)).filter(p => Math.abs(p.z) < 6.5).sort((a, b) => a.distanceTo(f.clone().setY(0)) - b.distanceTo(f.clone().setY(0))), z = L[0]; blick(Math.PI, 0.5); hand('L', K.clone().add(ry(-0.4, -0.2, -0.35)), ry(0, 0.3, -1)); hand('R', K.clone().add(ry(0.4, -0.2, -0.35)), ry(0, 0.3, -1)); await bild(); if (!z) { stick('L', 0, 0); return bild(); } gehe(z.x, z.z);
    if (Math.hypot(z.x - f.x, z.z - f.z) < 0.7 && (g.cd.biss ?? 0) < g.t) { for (let k = 0; k < 6; k++) { const q = 0.4 - k * 0.06; hand('L', K.clone().add(ry(-q, -0.2, -0.35)), ry(0, 0.3, -1)); hand('R', K.clone().add(ry(q, -0.2, -0.35)), ry(0, 0.3, -1)); await bild(); } V.log.push('beißt'); await V.warte(0.15); } return;
  }
  if (!g.da(me)) { knopf('R', 0, 'squeeze'); stick('L', 0, 0); return bild(); } if (g.luft(me) > 0.05) return bild(); const p = g.plan(me, f.clone(), f.y); blick(g.T.von(me) ? 0 : f.z > 6 ? Math.PI : Math.PI, -0.3); const RU = K.clone().add(ry(0.25, -0.45, -0.35)), LU = K.clone().add(ry(-0.25, -0.45, -0.35)); hand('L', LU, ry(0, 0, -1)); if (p.nimm == null) hand('R', RU, ry(0, 0, -1)); await bild();
  if (p.nimm != null) { stick('L', 0, 0); hand('R', g.T.F[p.nimm].p.clone(), ry(0, -0.6, -1)); await V.warte(0.08); knopf('R', 1, 'squeeze'); await V.warte(0.25); V.log.push('Huhn'); return; } if (p.leg) { stick('L', 0, 0); knopf('R', 0, 'squeeze'); await V.warte(0.3); V.log.push('abgesetzt'); return; }
  gehe(p.z.x, p.z.z); if (p.sprung) { for (let k = 0; k < 7; k++) { const y = v3(0, k * 0.07, 0); hand('L', LU.clone().add(y), ry(0, 0, -1)); hand('R', RU.clone().add(y), ry(0, 0, -1)); await bild(); } V.log.push('springt'); }
}
