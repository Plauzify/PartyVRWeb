// Beide Seile greifen und auf der guten Spur bleiben
export default async function (g, h) {
  const { v3, hand, knopf, bild, me, V } = h, w = g.W_[me], z = g.S[me], d = () => w.localToWorld(v3(0, 0.86, -1.2)).sub(w.localToWorld(v3(0, 0.86, -0.2))), an = (s, dz) => hand(s, w.localToWorld(v3(s === 'L' ? -0.22 : 0.22, 0.86, -0.17 + dz)), d()); if (!z.hL || !z.hR) { knopf('L', 0); knopf('R', 0); for (let k = 0; k < 4; k++) { an('L', 0); an('R', 0); await bild(); } knopf('L', 1); knopf('R', 1); for (let k = 0; k < 4; k++) { an('L', 0); an('R', 0); await bild(); } this.griff = (this.griff ?? 0) + 1; return; }
  this.c ??= { mut: 1, eng: true }; if (!(this.t > g.t)) { this.t = g.t + 0.25; this.tq = g._spur(me, this.c); } const st = g._lenk(me, this.tq); an('L', st * 0.1); an('R', -st * 0.1); this.s = Math.round(z.s); void V; await bild();
}
