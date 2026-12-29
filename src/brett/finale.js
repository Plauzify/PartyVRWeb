// Siegerehrung: Bonussterne, Treppchen, Rangliste
import * as THREE from 'three';
import { W, v3, rand } from '../kern/welt.js';
import { mood, noShadow, bakeShadow } from '../kern/tusche.js';
import { make, dispose, Batch } from '../kern/modelle.js';
import { sky, plane, cyl } from '../kern/kulisse.js';
import { Board, Label, TITLE } from '../kern/text.js';
import { fx } from '../kern/effekte.js';
import { play, music } from '../kern/ton.js';
import { rig } from '../kern/rig.js';
import { net } from '../netz/netz.js';
import { leute, nameOf } from '../figuren/leute.js';
import { publikum } from '../spiele/spiel.js';

export async function finale(b) {
  const S = b.scope, P = b.P, n = P.length; b.muss = true; await b.riesig(false, false); await rig.iris(S, false, 0.6); b.bahn.root.visible = false; rig.seatOn(null); rig.size(1); noShadow(); mood({ sun: [0.2, 0.8, 0.6], shade: 0.55, fog: [0.25, 14, 60, 1] });
  const g = new THREE.Group(), B = new Batch(60); g.add(sky({ moon: [1024, 300, 130], turn: 0, low: 0.32, top: 0.07, seed: 12 }), plane(70, 70, 'dielen', { tile: 3, tex: { tone: 0.5 }, round: true })); for (let k = -4; k <= 4; k++) B.put('vorhang', k * 2.2, 0, 3.2, 0, [1, 1.9, 1]); B.put('laterne', -5.2, 0, -2, 0.6, 1.2); B.put('laterne', 5.2, 0, -2, 2.4, 1.2); B.put('kerzen', -3.6, 0, -1.6, 0, 1.6); B.put('kerzen', 3.6, 0, -1.6, 1, 1.6); g.add(B.build()); publikum(g, 26, 10, { z: 0 }); W.scene.add(g); S.onStop(() => dispose(g));
  // Alle stehen auf Podesten im flachen Bogen und sehen zueinander und zum Publikum
  const st = b.alle.map((_, k) => { const a = (k - (n - 1) / 2) * 0.62, p = v3(Math.sin(a) * 3.1, 0.3, Math.cos(a) * 3.1 - 2.6), s = cyl(0.52, 1.6, 0.85); s.position.set(p.x, -0.5, p.z); g.add(s); const m = cyl(0.56, 0.07, 0.1); m.position.set(p.x, 0.3 - 0.035, p.z); g.add(m); return { p, s, m, yaw: a * 0.55 }; }); bakeShadow(W.renderer, g, v3(0, 0, 0), 12);
  leute.anchors = []; b.alle.forEach(i => { leute.anchor(i, null); leute.f[i].hidden = false; leute.put(i, st[i].p, st[i].yaw); }); const me = b.me; rig.place(st[me].p, st[me].yaw); music('finale'); let zeile = ['Die Abrechnung', '', '']; let liste = false;
  const t = new Board(2.6, 1.35, t => { if (!liste) { t.text(zeile[0], 1.3, 0.2, { size: 0.24, font: TITLE, align: 'center', fit: 2.3 }); t.text(zeile[1], 1.3, 0.55, { size: 0.075, align: 'center', width: 2.2 }); t.text(zeile[2], 1.3, 0.78, { size: 0.26, font: TITLE, align: 'center', fit: 2.3 }); } else { t.text(`${nameOf(rang[0])} gewinnt`, 1.3, 0.08, { size: 0.22, font: TITLE, align: 'center', fit: 2.3 }); rang.forEach((i, k) => { const y = 0.4 + k * 0.2, p = P[i]; t.text(`${k + 1}.`, 0.2, y, { size: 0.14, font: TITLE }); t.text(nameOf(i), 0.42, y, { size: 0.14, font: TITLE, fit: 0.9 }); t.text(`${p.stars} Sterne   ${p.coins} Münzen   ${p.siege} Minispiele`, 1.42, y + 0.045, { size: 0.062, fit: 1.05 }); }); } }, { res: 400 }); t.position.set(0, 2.35, -5.6); t.enabled = false; g.add(t); S.onStop(() => t.free()); let rang = [];
  await rig.iris(S, true, 0.7); await S.wait(1.8); const bonus = [['Minispielkönig', 'Die meisten Minispiele gewonnen', 'siege'], ['Scharfschütze', 'Den meisten Schaden angerichtet', 'schaden'], ['Kilometerfresser', 'Am weitesten gefahren', 'km']];
  for (const [a, c, k] of bonus) { const max = Math.max(...P.map(p => p[k])); if (!max) continue; const s = b.alle.filter(i => P[i][k] === max); zeile = [a, c, '']; t.redraw(); play('trommel', { vol: 0.8 }); await S.wait(2.4); for (const i of s) P[i].stars++; zeile = [a, c, s.map(nameOf).join(' und ')]; t.redraw(); play('stern'); for (const i of s) fx.fly('stern', v3(0, 3, -5.2), leute.head(i).add(v3(0, 0.3, 0)), 1, 0.5, 1.1, 1); await S.wait(2.6); }
  rang = [...b.alle].sort((x, y) => P[y].stars - P[x].stars || P[y].coins - P[x].coins || x - y); zeile = ['Und gewonnen hat', '', '']; t.redraw(); play('trommel'); const h = rang.reduce((r, i, k) => (r[i] = [1.5, 0.95, 0.55, 0.25][k] ?? 0.25, r), {}); let alt = 0; await S.tween(3.2, e => { const d = e - alt; alt = e; b.alle.forEach(i => { const q = st[i], y = d * h[i]; q.p.y += y; q.s.position.y += y; q.m.position.y += y; if (i === me) { rig.position.y = q.p.y; } if (net.isBot(i)) leute.body[i].pos.y = q.p.y; }); }); liste = true; t.redraw(); play('fanfare'); play('jubel'); leute.gest(rang[0], 'jubel'); leute.gest(rang.at(-1), 'trauer'); const krone = new Label('1.', { size: 0.5, bill: true }); krone.position.copy(st[rang[0]].p).add(v3(0, 2.6, 0)); g.add(krone); const stern = make('stern'); stern.position.copy(krone.position).add(v3(0, 0.55, 0)); stern.scale.setScalar(0.6); g.add(stern);
  let q = 0; S.tick(dt => { if ((q -= dt) <= 0) { q = rand(0.5, 1.1); const p = v3(rand(-9, 9), rand(6, 11), rand(-18, -10)); fx.sparks(p, 40, 0.16, 1, 7); fx.boom(p, 0.9); play('kawumm', { at: p, vol: 0.4, ref: 6 }); } }); await S.wait(net.auto ? 6 : 16); await rig.iris(S, false, 0.6);
}
