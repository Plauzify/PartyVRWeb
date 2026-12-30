// Trigger halten, Hand im senkrechten Kreis führen, loslassen, wenn der Kopf nach vorn oben fliegt
export default async function (g, h) {
  const { v3, hand, knopf, bild, w, me, jetzt } = h, s = g.S[me], m = w(0.4, 1.4, -0.15), d = w(0, 0, -1).sub(w(0, 0, 0)); hand('L', w(-0.3, 1, -0.2), d); if (!s.an) { hand('R', m, d); return bild(); } knopf('R', 1); const t0 = jetzt(); let a = -Math.PI / 2, tl = t0;
  for (;;) { const t = jetzt(), dt = t - tl; tl = t; if (!s.an || h.aus()) break; const H = g.S[me].a ?? m, r = s.p.clone().sub(H), ph = Math.atan2(r.y, r.z); a = ph - 1.1; hand('R', v3(0, Math.sin(a) * 0.14, Math.cos(a) * 0.14).add(m), d); void dt; const v = s.v, el = Math.atan2(v.y, -v.z); if (t - t0 > 1.1 && v.length() > 5 && v.z < 0 && el > 0.45 && el < 1.1 || t - t0 > 6) { knopf('R', 0); break; } await bild(); } for (let k = 0; k < 8; k++) await bild();
}
