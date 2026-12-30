// Beide Hände an den Riemen, im Kreis: hoch nach vorn drücken, tief zurückholen, zum Lenken eine Seite auslassen
export default async function (g, h) {
  const { rig, v3, bild, hand, knopf, me, jetzt } = h, t = g.team(me), k = g.teams[t].indexOf(me), s = g.boote[t], e = k ? 1 : -1, d = v3(0, 0.1, -1).applyQuaternion(s.g.quaternion), S = -s.z; this.s = Math.round(S);
  const soll = g.constructor.kurs(s, g, 6), err = soll - s.a - s.w * 0.5, kraft = Math.max(0.1, Math.min(1, 1 + e * err * 2)); const f = (jetzt() / 1.3) % 1, zieh = f < 0.48, z = zieh ? 0.02 - 0.66 * f / 0.48 : -0.64 + 0.66 * (f - 0.48) / 0.52, y = zieh && kraft > 0.3 ? 1.05 : 0.8;
  const o = s.g.localToWorld(v3(e * 0.37, y, z)), q = v3(0.07, 0, 0).applyQuaternion(s.g.quaternion); hand('L', o.clone().sub(q), d); hand('R', o.clone().add(q), d); await bild();
  for (const x of ['L', 'R']) if (!rig[x].rud) { knopf(x, 0, 'squeeze'); const G = s.g.localToWorld(s.r[k].H.clone()); hand(x, G, d); await bild(); await bild(); knopf(x, 1, 'squeeze'); await bild(); }
}
