/** Gefangener: durch die Gänge laufen, Gitter mit Trittplatten öffnen, auf die Hand schießen. Meister: Ringe ziehen, Kugeln rollen. */
export default async function (g, h) {
  const { rig, v3, hand, knopf, bild, zug, gehe, blick, stick, me, P, V } = h, f = rig.feet;
  if (g.solo === me) {
    blick(0, -0.75); const R = g.ringe.map((r, k) => ({ r, k })).filter(({ k }) => g._stand(k) === 0), L = g.wache.map(j => g.ort(j)); let z = null, b = 3.4; for (const q of R) for (const o of L) { const x = q.r.x; const d = Math.hypot(o.x - x, (o.z - (q.r.z - 2.65)) * 1.5); if (d < b) { b = d; z = q; } } const vor = v3(0, -0.5, -1);
    if (z && Math.abs(z.r.z - f.z) < 15) { stick('L', Math.max(-1, Math.min(1, (z.r.x - f.x) * 0.3)), 0); const s = 'R', p = v3(z.r.x, z.r.y + 1.5, z.r.z); hand(s, p, vor); await bild(); await bild(); knopf(s, 1, 'squeeze'); await V.warte(0.06); await zug(s, p, p.clone().add(v3(0, 2, 0)), 0.16, vor); knopf(s, 0, 'squeeze'); await bild(); stick('L', 0, 0); return; }
    const e = g.kugel.findIndex((k, i) => !k.hand && k.p.distanceTo(g._korb(i)) < 1); if (e >= 0 && L.length) { const k = g.kugel[e], o = L[0], m = Math.round(o.z / 5.25) * 5.25, y = v3(Math.max(-10, Math.min(10, o.x - 7 * Math.sign(o.x || 1))), 4, m); const s = 'L'; hand(s, k.p, vor); await V.warte(0.1); knopf(s, 1, 'squeeze'); await V.warte(0.08); await zug(s, k.p.clone(), y, 0.5, vor); const w = v3(Math.sign(o.x - y.x), -0.1, 0); await zug(s, y, y.clone().addScaledVector(w, 2), 0.2, vor, u => { if (u > 0.7) knopf(s, 0, 'squeeze'); }); knopf(s, 0, 'squeeze'); return; }
    hand('R', rig.head.add(v3(5, -9, -6)), vor); return bild();
  }
  if (!g.da(me)) return bild();  
  // Dieselbe Entscheidung wie ein Bot, aber mit Stick, Blick und Händen ausgeführt
  const z = g._weg(me, f, g.c[me] ??= { w: {}, t: 1, e: v3() }).z; blick(Math.atan2(-(z.x - f.x), -(z.z - f.z)), 0); await bild(); gehe(z.x, z.z); const q = ['L', 'R'].map(e => P.leute.handAt(g.solo, e)).filter(p => p.y < 11).sort((a, c) => a.distanceTo(f) - c.distanceTo(f))[0]; const c = rig.head, ziel = q ?? v3(z.x, 1.4, z.z), d = ziel.clone().sub(c).normalize(), p = c.clone().add(v3(0, -0.15, 0)).addScaledVector(d, 0.4); hand('R', p, d); await bild(); if (q && (g.lad[me] ?? 0) < g.t) { await bild(); knopf('R', 1); await V.warte(0.05); knopf('R', 0); }
}
