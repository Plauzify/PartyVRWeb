// Drachen auf die nächste Krähe oder über eine fremde Schnur lenken, bei Funken beide Hände zurückreißen
export default async function (g, h) {
  const { v3, hand, bild, me, w } = h, z = g.dr[me], Z = v3(0, 0.25, -1), stell = (d, k = 0) => { hand('L', w(-0.2, 1.25, -0.42 - d * 0.14 + k), Z); hand('R', w(0.2, 1.25, -0.42 + d * 0.14 + k), Z); }; if (!z.da) { stell(0); return bild(); }
  if (g.gegner(me).some(j => g._kreuz(me, j) && g._reib(me, j) > 0.35)) { const t0 = h.jetzt(); for (;;) { const k = Math.min(1, (h.jetzt() - t0) / 0.13); stell(0, k * 0.34); await bild(); if (k >= 1) break; } this.ruck = (this.ruck ?? 0) + 1; await h.V.warte(0.1); return; }
  let x = 0, y = 6, bd = 99; for (const k of g.plan) { if (g.kaputt.has(k.id)) continue; const p = g._kraehe(k, g.t + 0.5, v3()); if (p) { const l = Math.hypot(p.x - z.x, p.y - z.y); if (l < bd) { bd = l; x = p.x; y = p.y; } } } if (z.y < 2.2 && Math.cos(z.w) < 0.2) { x = z.x + Math.sign(Math.sin(z.w) || 1); y = z.y + 5; } let a = Math.atan2(x - z.x, y - z.y) - z.w; a = Math.atan2(Math.sin(a), Math.cos(a)); stell(Math.max(-1, Math.min(1, a * 1.5))); await bild();
}
