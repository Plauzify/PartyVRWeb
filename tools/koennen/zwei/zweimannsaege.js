// Beide Hände an den Griff, lang ziehen, am Ende nachgeben und mitgehen
export default async function (g, h) {
  const { rig, v3, bild, hand, knopf, me } = h, t = g.team(me), k = g.teams[t].indexOf(me), r = k ? 1 : -1, s = g.S[t], G = g._griff(t, k), d = v3(-r, 0.1, 0); this.z ??= -1; this.x ??= 0;
  if (s.o > 2) return bild(); if (s.s * r > 0.21) this.z = -1; else if (s.s * r < -0.21) this.z = 1; if (Math.abs(s.v) < 0.1) this.still = (this.still ?? 0) + 1; else this.still = 0; if (this.still > 45) { this.z = 1; this.still = 0; }
  const soll = s.kl || this.z > 0 ? 0.08 : s.v * r * 0.03; this.x += (soll - this.x) * 0.25; const o = G.clone().add(v3(r * this.x, 0, 0)); hand('R', o.clone().add(v3(0, -0.035, 0)), d); hand('L', o.clone().add(v3(0, 0.035, 0)), d); await bild();
  for (const q of ['L', 'R']) if (!rig[q].saege) { knopf(q, 0, 'squeeze'); await bild(); await bild(); knopf(q, 1, 'squeeze'); await bild(); }
}
