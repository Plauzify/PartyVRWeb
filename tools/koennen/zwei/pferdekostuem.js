// Arme im Takt des Partners schlagen, vor Hürden hochreißen, Grabsteinen ausweichen, Wölfe schlagen
export default async function (g, h) {
  const { v3, bild, hand, me, rig, jetzt, V } = h, t = g.team(me), k = g.teams[t].indexOf(me), P = g.P[t], S = P.S.s, Z = v3(0, 0, -1), G = (x, y, z) => P.O[k].localToWorld(v3(x, y, z)), beide = (y, z = -0.4) => { hand('L', G(-0.22, y, z), Z); hand('R', G(0.22, y, z), Z); }; this.s = 's' + (-S.z).toFixed(0) + ' v' + S.v.toFixed(1) + ' gut ' + g.gut[t];
  const nx = g.plan.find(o => o.s > -S.z + 0.6 && !g.weg_.has(o.k * 2 + t)), d = nx ? nx.s + S.z : 99; if (!k) xr.position.x = nx?.a === 'g' && d < 9 ? Math.max(-0.22, Math.min(0.22, ((nx.x > 0 ? nx.x - 1.02 : nx.x + 1.02) - S.x) * 0.5)) : 0;
  if (nx?.a === 'h' && d < S.v * 0.32 + 1.7 && this.sp !== nx.k) { this.sp = nx.k; beide(1.95, -0.2); await V.warte(0.35); return; }
  const w = g.W_[t]; if (k && w?.da) { const s = w.s < 0 ? 'L' : 'R', a = () => G(w.s * 0.25, 1.25, -0.4), b = () => G(w.s * 0.6, 1.0, -0.25), t0 = jetzt(); while (jetzt() - t0 < 0.14) { hand(s, a().lerp(b(), (jetzt() - t0) / 0.14), Z); await bild(); } return; }
  const t0 = jetzt(); while (jetzt() - t0 < 0.62) { const u = (jetzt() - t0) / 0.62; beide(u < 0.7 ? 1.0 + 0.4 * u / 0.7 : 1.4 - 0.4 * (u - 0.7) / 0.3); await bild(); } void rig;
}
