/** Sucher: zur nächsten verdächtigen Puppe gehen, Klingen an den Hals, abdrücken. Puppen: schleichen, wenn er wegsieht, sonst stillstehen, blinzeln, stechen */
export default async function (g, h) {
  const { rig, v3, hand, knopf, bild, stick, me, P, jetzt } = h, blick = (y, p) => h.blick(y - rig.rotation.y, p); if (g.t < 3) return bild(); const f = rig.feet, zu = (x, z) => Math.atan2(-(x - f.x), -(z - f.z)), geh = (x, z, k = 1) => { const d = v3(x - f.x, 0, z - f.z).normalize().applyAxisAngle(v3(0, 1, 0), -rig.yaw); stick('L', d.x * k, d.z * k); };
  if (g.solo === me) {
    const Z = g.teams[0].filter(j => !g.aus[j]); if (!Z.length) return bild(); const j = Z.map(j => [j, g.ort(j)]).sort((a, b) => a[1].distanceTo(f) - b[1].distanceTo(f))[0], p = j[1], l = Math.hypot(p.x - f.x, p.z - f.z), d = v3(p.x - f.x, 0, p.z - f.z).normalize(), y = zu(p.x, p.z);
    if (l > 1.5) { blick(y, -0.3); const w = g._weg_(f.clone().setY(0), p); geh(w.x, w.z); hand('R', rig.head.add(v3(0.5, -0.8, -0.8).applyAxisAngle(v3(0, 1, 0), y)), d); return bild(); }
    stick('L', 0, 0); blick(y, -0.6); const o = v3(p.x, 1.27, p.z).addScaledVector(d, -0.62); for (let k = 0; k < 14; k++) { hand('R', o, d); await bild(); } knopf('R', true); await bild(); await bild(); knopf('R', false); for (let k = 0; k < 20; k++) await bild(); return;
  }
  const m = g.ort(g.solo), l = m.distanceTo(f), se = g._sieht(f), y = zu(m.x, m.z); blick(y, 0); hand('R', rig.head.add(v3(0.2, -0.5, -0.15).applyAxisAngle(v3(0, 1, 0), y)), v3(m.x - f.x, 0, m.z - f.z).normalize()); if (g.aus[me]) { stick('L', 0, 0); this.k = (this.k ?? 0) + 1; knopf('L', this.k % 200 < 5, 'squeeze'); return bild(); }
  if (g.t - (g.auge[me] ?? 0) > 4 && !se) { knopf('L', true); await bild(); knopf('L', false); } if (se && l > 1.4) { stick('L', 0, 0); return bild(); }
  if (l < 0.95 && !(g.kalt['n' + me] > g.t)) { stick('L', 0, 0); const d = v3(m.x - f.x, 0, m.z - f.z).normalize(), a = f.clone().setY(1.2).addScaledVector(d, 0.1), b = f.clone().setY(1.0).addScaledVector(d, 0.62), t0 = jetzt(); knopf('R', true); for (;;) { const k = Math.min(1, (jetzt() - t0) / 0.2); hand('R', a.clone().lerp(b, k), d); await bild(); if (k >= 1 || h.aus()) break; } knopf('R', false); return bild(); }
  const s = g._syaw(), q = v3(m.x + Math.sin(s) * 0.7, 0, m.z + Math.cos(s) * 0.7); geh(q.x, q.z); return bild();
}
