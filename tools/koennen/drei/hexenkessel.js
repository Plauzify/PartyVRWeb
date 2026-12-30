/** Hexe: fischen, schleudern, rühren. Die drei: werfen, Deckel hoch, Frösche abschütteln */
export default async function (g, h) {
  const { rig, v3, hand, knopf, bild, zug, w, me, P, jetzt, V } = h, KZ = -3.35, SUD = 0.55 + 0.82, RAND = 0.55 + 0.98;
  if (g.solo === me) {
    if (g.dus > g.t) return bild(); /** Hand so halten, dass die Schale bei p liegt */
    const kelle = (p, von = v3(0.12, 0.55 + 1.35, -4.05)) => { const d = p.clone().sub(von).normalize(), q = p.clone().addScaledVector(d, -0.78); return [q, d]; }, fahr = async (a, b, dauer) => { const t0 = jetzt(); for (;;) { const k = Math.min(1, (jetzt() - t0) / dauer), [q, d] = kelle(a.clone().lerp(b, k)); hand('R', q, d); await bild(); if (k >= 1 || h.aus()) return; } }, K = g._kelle();
    if (g.voll || g.sch >= 1) { const z = P.leute.head(g.teams[0][(Math.random() * 3) | 0]).add(v3(0, -0.35, 0)), r = z.clone().setY(0).sub(v3(0, 0, -4.3)).normalize(), a = v3(0, SUD + 0.55, -4.0); await fahr(K, a, 0.25); const T = z.distanceTo(a) / 7.2, v = z.clone().sub(a).divideScalar(T); v.y += 3.75 * T; const e = v.normalize(), t0 = jetzt(); void r; for (;;) { const k = Math.min(1, (jetzt() - t0) / 0.13), [q, d] = kelle(a); hand('R', q.addScaledVector(e, 0.7 * k), d); await bild(); if (k >= 1) break; } for (let k = 0; k < 5; k++) await bild(); return; }
    const s = [...g.schw].sort((a, b) => (b.a[0] === 's') - (a.a[0] === 's') || b.u - a.u)[0]; if (s) { await fahr(K, s.m.position.clone().add(v3(0, 0.02, 0)), 0.25); if (g.schw.includes(s)) await fahr(g._kelle(), s.m.position.clone(), 0.05); return bild(); }
    const t0 = jetzt(); while (jetzt() - t0 < 0.8 && !g.schw.length && !h.aus()) { const a = (this.a = (this.a ?? 0) + 0.09), [q, d] = kelle(v3(Math.sin(a) * 0.38, SUD, KZ + Math.cos(a) * 0.38)); hand('R', q, d); await bild(); } return;
  }
  if (g.starr[me] > g.t) return bild(); if (g.froh[me] > 0) { const a = Math.sin(jetzt() * 20) * 0.16; hand('L', w(-0.3, 1.2 + a, -0.35), v3(0, 0, -1)); hand('R', w(0.3, 1.2 - a, -0.35), v3(0, 0, -1)); return bild(); }
  hand('L', w(-0.22, 1.2, -0.42), v3(0, 0, -1)); const o = g.ding[me].find(o => !o.weg); if (!o) return bild(); hand('R', o.p.clone().add(v3(0, 0.02, 0.05)), v3(0, -0.5, -1)); for (let k = 0; k < 4; k++) await bild(); knopf('R', 1, 'squeeze'); for (let k = 0; k < 4; k++) await bild();
  const S = w(0.24, 1.5, 0.05); await zug('R', rig.R.pos.clone(), S, 0.2, v3(0, 0.2, -1)); const z = v3(0, RAND + 0.05, KZ + 0.05), v = 5.4, d = z.sub(S), T = d.length() / v; d.y += 3.75 * T * T; d.normalize(); const T2 = 0.5; await zug('R', S, S.clone().addScaledVector(d, T2), T2 / (v / 1.5), d, k => { if (k > 0.75) knopf('R', 0, 'squeeze'); }); knopf('R', 0, 'squeeze'); await V.warte(0.15);
}
