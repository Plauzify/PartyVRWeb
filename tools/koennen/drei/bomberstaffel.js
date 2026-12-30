/** Bomber: Knüppel, Bombe nehmen, hinaushalten, über dem Ziel loslassen. Flak: Granate laden, Leine ziehen (die Bots richten) */
export default async function (g, h) {
  const { rig, v3, hand, knopf, bild, zug, gehe, stick, me, V, P } = h, warte = async n => { for (let k = 0; k < n; k++) await bild(); };
  if (g.solo === me) {
    const f = g.flieger, L = p => f.localToWorld(v3(...p)), Z = () => v3(0, -0.2, -1).applyQuaternion(f.quaternion), v = g.sf.v, z = P.leute.head(g.wache[0] ?? g.teams[0][0]), a = Math.atan2(f.position.x - z.x, f.position.z - z.z) - v[2], w = Math.atan2(Math.sin(a), Math.cos(a)), l = Math.hypot(f.position.x - z.x, f.position.z - z.z); stick('L', l > 9 ? Math.max(-1, Math.min(1, -w * 1.5)) : 0, v[3] > 13 ? 0.6 : 0);
    if (!rig.R.bom) { knopf('R', 0, 'squeeze'); hand('R', L([0.44, 0.72, -0.55]), Z()); await warte(2); hand('R', L([0.44, 0.72, -0.55]), Z()); knopf('R', 1, 'squeeze'); return warte(2); }
    hand('R', L([0.85, 0.7, -0.6]), Z()); await bild(); const r = g.zielr.position; if (g.zielr.visible && g.wache.some(j => Math.hypot(P.leute.head(j).x - r.x, P.leute.head(j).z - r.z) < 1.4)) { knopf('R', 0, 'squeeze'); V.log.push('Abwurf'); await warte(4); } return;
  }
  if (!g.da(me)) return bild(); const Z = v3(0, 0, -1), hin = async (x, z) => { const t0 = h.jetzt(); while (Math.hypot(rig.feet.x - x, rig.feet.z - z) > 0.2 && h.jetzt() - t0 < 3 && !h.aus()) { gehe(x, z); await bild(); } stick('L', 0, 0); };
  if (!g.geladen) { await hin(1.75, 1.35); hand('R', v3(1.75, 0.85, 0.72), Z); await warte(3); knopf('R', 1, 'squeeze'); await warte(4); const q = g._verschluss(), a = Math.atan2(q.x, q.z); await hin(Math.sin(a) * 1.35, Math.cos(a) * 1.35); for (let k = 0; k < 12 && g.traegt[me]; k++) { hand('R', g._verschluss(), Z); await bild(); } V.log.push('lädt'); knopf('R', 0, 'squeeze'); return warte(3); }
  await hin(0.6, 2.05); const f = g.flieger.position, d = f.clone().addScaledVector(g._tempo(), f.length() / 40).setY(f.y - 1).normalize(), s = g._dir(...g.sr.v); if (d.angleTo(s) > 0.09) return bild(); const a = v3(0.55, 1.5, 1.68); hand('R', a, Z); await warte(2); knopf('R', 1, 'squeeze'); await warte(2); await zug('R', a, a.clone().add(v3(0, -0.3, 0)), 0.12, Z); V.log.push('zieht ab'); knopf('R', 0, 'squeeze'); return warte(3);
}
