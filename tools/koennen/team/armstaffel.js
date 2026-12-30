// Armstaffel: laufen und Arme schwingen, ohne Arm die Bahn räumen, bei wenig Puste des Partners den Arm übernehmen
export default async function (g, h) {
  const { v3, rig, me } = h, t = g.team(me), o = g.partner(me), K = g.arme[t], tr = g.traeger(t) === me, f = rig.feet, x0 = g.bahn(t), jetzt = h.jetzt(), s = Math.sin(jetzt * 9), kopf = rig.head, geh = (x, z) => { const d = v3(x - f.x, 0, z - f.z); const l = d.length() || 1; d.divideScalar(l).applyAxisAngle(v3(0, 1, 0), -rig.yaw); h.stick('L', d.x, d.z); }, schwing = nur => { for (const [k, e] of [['L', -1], ['R', 1]]) if (nur !== k) h.hand(k, kopf.clone().add(v3(e * 0.27, -0.45 + 0.05 * e * s, -0.28 - e * s * 0.28)), v3(0, 0.1, -1)); };
  this.n = this.n ?? 0; if (!this.r) this.r = '';
  if (tr) { const b = g._huerde(f, x0), x = b ? g._luecke(f, b, x0) : x0; geh(x, f.z - 3); schwing(); h.knopf('L', 0); h.knopf('R', 0); return h.bild(); }
  const p = K.mesh.localToWorld(v3(0, 0, 0)), fern = Math.hypot(p.x - f.x, p.z - f.z), los = !K.hand;
  if (los || g.puste[o] < 0.6) { geh(p.x + (los ? 0 : f.x > p.x ? 0.65 : -0.65), p.z - (los ? 0.1 : fern < 1.2 ? 1.2 : 0.4)); if (fern < 1.0) { h.hand('R', p, v3(0, 0, -1)); await h.bild(); await h.bild(); h.knopf('R', 1); await h.bild(); await h.bild(); await h.bild(); h.knopf('R', 0); this.n++; this.r = 'gegriffen ' + this.n; } else schwing(); return h.bild(); }
  const b = g._huerde(K.p, x0, 12); if (b) { const e = b.p.x > x0 ? -1 : 1, d = Math.hypot(b.p.x + e * (b.r + 0.4) - f.x, b.p.z + 0.3 - f.z); geh(b.p.x + e * (b.r + 0.4), b.p.z + 0.3); if (d < 0.5) { const a = b.p.clone().setY(1.0).add(v3(e * (b.r + 0.35), 0, 0)); h.stick('L', 0, 0); await h.zug('R', a, a.clone().add(v3(-e * 0.5, 0, 0)), 0.14, v3(-e, 0, -0.3)); this.r = 'stoesst ' + (this.m = (this.m ?? 0) + 1); } else schwing(); return h.bild(); }
  geh(x0 + 0.8, p.z - 3); schwing(); return h.bild();
}
