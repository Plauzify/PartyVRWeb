// Bei Musik im Kreis laufen, bei Stille zum nächsten heilen Stuhl und in die Knie
export default async function (g, h) {
  const { v3, bild, gehe, stick, kopfHoch, L0, rig, me } = h, f = rig.feet; if (g._sitzt(me) >= 0) { stick('L', 0, 0); return bild(); } if (g.ph !== 1) { kopfHoch(L0); const a = Math.atan2(f.x, f.z) + 0.5; gehe(Math.sin(a) * 3, Math.cos(a) * 3); return bild(); }
  const P = g.plan[g.zy]; let z = null, w = 99; for (let k = 0; k < g.players.length; k++) { if (g.sitz.has(k) || P.falsch.has(k)) continue; const o = g._ort(k, v3()), l = o.distanceTo(f.clone().setY(0)); if (l < w) { w = l; z = o; } } if (!z) return bild(); gehe(z.x, z.z); kopfHoch(w < 0.6 ? L0 - 0.45 : L0); await bild();
}
