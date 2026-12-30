/** Bombenleger: legen, falsch ticken, tauschen. Sucher: hingehen, hochreißen, Drähte ziehen */
export default async function (g, h) {
  const { rig, v3, hand, knopf, bild, gehe, blick, stick, me, V, zug } = h, f = rig.feet.setY(0), ry = (x, y, z) => v3(x, y, z).applyAxisAngle(v3(0, 1, 0), rig.yaw), K = rig.head;
  if (g.solo === me) {
    blick(Math.PI, -0.25); const zeig = async (s, p) => { const o = K.clone().add(v3(s === 'R' ? -0.2 : 0.2, -0.15, 0.4)), d = p.o.clone().setY(p.h * 0.5).sub(o).normalize(); hand(s, o, d); await bild(); await bild(); };
    if (g.B_.length < 3) { const p = g.P.find(p => !g.B_.some(b => b.k === p.k) && (p.k * 5 + g.B_.length * 3) % 4 === 0) ?? g.P[g.B_.length * 3]; await zeig('R', p); knopf('R', 1); await V.warte(0.06); knopf('R', 0); V.log.push('legt'); return V.warte(0.3); }
    if ((g.cd.tausch ?? 0) < g.t) { const a = g.P[g.B_[0].k], b = g.P.find(p => p !== a && g._frei(p) && p.o.distanceTo(a.o) > 4); if (b) { await zeig('L', a); knopf('L', 1, 'squeeze'); await V.warte(0.1); await zeig('L', b); knopf('L', 0, 'squeeze'); V.log.push('tauscht'); await V.warte(0.2); } } if ((g.cd.schein ?? 0) < g.t) { await zeig('R', g.P[(g.t | 0) % 13]); knopf('R', 1); await V.warte(0.06); knopf('R', 0); V.log.push('Schein'); } return bild();
  }
  if (g.starr[me]) return bild(); const p = g.plan(me, f), z = g.offen && f.z > 4.6 ? v3(0, 0, 3.6) : p.z, d = z.clone().sub(f).setY(0); if (d.length() > 0.2) blick(Math.atan2(-d.x, -d.z), -0.35); const nah = (p.p || p.b) && Math.hypot(p.z.x - f.x, p.z.z - f.z) < 0.85; if (!nah) { hand('R', K.clone().add(ry(0.25, -0.5, -0.3)), ry(0, 0, -1)); gehe(z.x, z.z); return bild(); } stick('L', 0, 0); const D = ry(0, -0.2, -1), greif = async (o, w) => { hand('R', o, D); await V.warte(0.12); knopf('R', 1, 'squeeze'); await V.warte(0.08); await zug('R', o, o.clone().add(w), 0.2, D); await V.warte(0.05); knopf('R', 0, 'squeeze'); await V.warte(0.15); };
  if (p.b) { await greif(g._dr(p.b, p.b.dr & 1 ? 2 : 1), ry(0, 0.15, 0.25)); V.log.push('Draht ' + p.b.dr); return; } await greif(p.z.clone().setY(0.6).add(ry(0, 0, 0.25)), v3(0, 0.35, 0)); V.log.push('öffnet'); (g.c[me] ?? {}).z = null;
}
