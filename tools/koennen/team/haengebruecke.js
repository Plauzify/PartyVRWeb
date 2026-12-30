// Ein gewöhnlicher Mensch: pumpt ungefähr im Takt, sieht Wellen spät und verpasst jede vierte
export default async function (g, h) {
  const i = h.me, a = g.sitz[i], t = g.team(i), T = performance.now() / 1000; this.f ??= 5 + Math.random() * 1.6; let w = 0; for (let k = 5; k <= 10; k++) w = Math.max(w, Math.abs(g.hub(t, k * 0.45, t)));
  if (w > 0.15) { if (!this.seh) { this.seh = T; this.merkt = Math.random() < 0.75; } } else if (this.seh && T - this.seh > 0.7) this.seh = 0; const tief = this.seh && this.merkt && T - this.seh > 0.45; this.duck = tief ? T + 0.5 : this.duck ?? 0; const u = T < this.duck; h.kopfHoch(h.L0 - (u ? 0.4 : 0));
  const y = u ? 0.95 : 1.1 + 0.19 * Math.sin(T * this.f + 0.4 * Math.sin(T * 0.7)); for (const s of ['L', 'R']) { const p = a.localToWorld(h.v3(s === 'L' ? -0.13 : 0.13, y, -0.42)), d = h.v3(0, 0.1, -1).normalize().transformDirection(a.matrixWorld); h.hand(s, p.addScaledVector(d, -0.062), d); h.knopf(s, 1, 'squeeze'); } this.r = g.kurz(i); return h.bild();
}
