// Vor dem Tor warten, nahe Scheiben von hinten durchschlagen
export default async function (g, h) {
  const { v3, hand, zug, bild, me } = h, y = g.st[me].rotation.y, vor = v3(Math.sin(y), 0, Math.cos(y)), quer = v3(Math.cos(y), 0, -Math.sin(y)), Y = 0.98, ab = vor.clone().multiplyScalar(-1).setY(-0.3), s = g.H.side; hand(s === 'R' ? 'L' : 'R', h.w(-0.4, 1.1, 0.1), ab);
  const K = g.K.filter(k => k.an).sort((a, b) => b.p.dot(vor) - a.p.dot(vor))[0], ruhe = v => vor.clone().multiplyScalar(0.84).addScaledVector(quer, v).setY(Y); if (!K) { hand(s, ruhe(0), ab); return bild(); } const a = K.p.dot(vor), q = K.p.dot(quer);
  if (a > 0.3 && a < 0.9 && Math.abs(q) < 0.6 && K.v.dot(vor) < 1) { const p = K.p.clone().addScaledVector(K.v, 0.1).setY(Y), hin = vor.clone().multiplyScalar(-1).addScaledVector(quer, Math.random() - 0.5).normalize(); await zug(s, p.clone().addScaledVector(hin, -0.24), p.clone().addScaledVector(hin, 0.1), 0.14, ab); await zug(s, p, ruhe(0), 0.12, ab); } else { hand(s, ruhe(Math.max(-0.26, Math.min(0.26, q))), ab); await bild(); }
}
