// Eine Partie von Anfang bis Ende: Spielbrett, Minispiel-Abend oder ein einzelnes Minispiel zum Üben.
import { W, Rng, v3 } from '../kern/welt.js';
import { Board, TITLE } from '../kern/text.js';
import { play, music } from '../kern/ton.js';
import { rig } from '../kern/rig.js';
import { net } from '../netz/netz.js';
import { nameOf } from '../figuren/leute.js';
import { SPIELE } from '../spiele/liste.js';
import { Spiel, runSpiel } from '../spiele/spiel.js';
import { vorstellung } from './vorstellung.js';

/** Reihenfolge ohne Wiederholung, bis alle dran waren. Kopfspiele kommen höchstens jedes vierte Mal. */
export class Lostopf {
  constructor(rng, nurAktiv) { this.rng = rng; this.nur = nurAktiv; this.a = []; this.k = []; this.n = rng.int(1, 3); this.alt = null; }
  _zieh(key, list) { if (!this[key].length) { this[key] = this.rng.shuffle(list); if (this[key].at(-1) === this.alt) this[key].reverse(); } return this.alt = this[key].pop(); }
  next() { const A = SPIELE.filter(S => S.aktiv !== false), K = SPIELE.filter(S => S.aktiv === false); return !this.nur && ++this.n % 4 === 0 ? this._zieh('k', K) : this._zieh('a', A); }
}
export async function runMatch(scope, o) {
  const alle = net.slots.map((_, i) => i), rng = new Rng(o.seed); rig.open = 0; Spiel.nr = 0; vorstellung.nr = 0;
  if (o.mode === 'uebung') { await runSpiel(scope, SPIELE[o.game] ?? SPIELE[0], { players: alle, seed: o.seed }); return; }
  if (o.mode === 'abend') return abend(scope, o, alle, rng);
  const { runBrett } = await import('../brett/brett.js'); await runBrett(scope, o, rng);
}
/** Nur Minispiele: Punkte nach Platz, am Ende eine Rangliste */
async function abend(scope, o, alle, rng) {
  const topf = new Lostopf(rng, o.rules.games === 'aktiv'), P = alle.map(() => 0), n = o.rules.rounds, lohn = [10, 6, 3, 1];
  for (let k = 1; k <= n; k++) { const S = topf.next(), r = await runSpiel(scope, S, { players: alle, seed: rng.int(1, 1e9), preise: lohn }); for (const i of alle) P[i] += lohn[r.rank[i]] ?? 0; await stand(scope, P, k === n ? 'Endstand' : `Nach ${k} von ${n}`, k === n); }
}
export async function stand(scope, P, titel, ende) {
  const ids = P.map((_, i) => i).sort((a, b) => P[b] - P[a]); rig.place(v3(0, 0, 0), 0); W.scene.background.setScalar(0.1); if (ende) { music('finale'); play('fanfare'); }
  const b = new Board(1.5, 0.34 + ids.length * 0.16, b => { b.text(ende ? `${nameOf(ids[0])} gewinnt den Abend` : titel, 0.75, 0.05, { size: 0.13, font: TITLE, align: 'center', fit: 1.3 }); ids.forEach((i, k) => { b.text(`${k + 1}.`, 0.14, 0.24 + k * 0.16, { size: 0.11, font: TITLE }); b.text(nameOf(i), 0.3, 0.24 + k * 0.16, { size: 0.11, font: TITLE, fit: 0.7 }); b.text(String(P[i]), 1.36, 0.24 + k * 0.16, { size: 0.11, font: TITLE, align: 'right' }); }); });
  b.position.set(0, 1.5, -1.8); W.scene.add(b); scope.onStop(() => b.free()); await rig.iris(scope, true, 0.4); await scope.wait(ende ? 9 : 3.5); await rig.iris(scope, false, 0.3); b.free();
}
