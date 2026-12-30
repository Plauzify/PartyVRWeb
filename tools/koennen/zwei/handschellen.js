// Schlüssel fischen, einstecken, drehen, oder den Riegel halten; freie Hand schlägt Ratten
export default async function (g, h) {
  const { v3, bild, hand, knopf, me, V } = h, t = g.team(me), s = g.T[t], z = g._ziel(t), k = g._ks(me), f = k === 'R' ? 'L' : 'R', vor = v3(0, 0, -1), nr = k === 'R' ? 'right' : 'left'; this.n = s.n;
  const r = g.R.find(r => r.t === t && r.tot === undefined && g.t - r.seit > 0.8 && g.t - r.seit < 3.4 && r.p); if (r) { const p = r.p.clone(); hand(f, p.clone().add(v3(0, 0.3, 0)), vor); await bild(); hand(f, p, vor); await bild(); }
  if (s.wer === me && z.dreher === me) { this.r = (this.r ?? 0) + 0.12; V.hand(nr, z.loch.clone(), z.loch.clone().add(vor)); const q0 = g.root.quaternion, c = xr.controllers[nr].quaternion, q = new q0.constructor().setFromAxisAngle(v3(0, 0, 1), Math.min(1.3, this.r)).multiply(new q0.constructor(c.x, c.y, c.z, c.w)); c.set(q.x, q.y, q.z, q.w); return bild(); }
  this.r = 0; if (s.wer < 0 && z.dreher === me) { knopf(k, 0, 'squeeze'); hand(k, g.key[t].position.clone(), vor); await bild(); await bild(); knopf(k, 1, 'squeeze'); await bild(); await bild(); return bild(); }
  if (s.wer === me) { knopf(k, 0, 'squeeze'); return bild(); } hand(k, z.rieg, vor); knopf(k, 1, 'squeeze'); return bild();
}
