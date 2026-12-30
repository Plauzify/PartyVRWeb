// Eine Partie von Anfang bis Ende: Spielbrett, Minispiel-Abend oder ein einzelnes Minispiel zum Üben.
import { W, Rng, v3 } from '../kern/welt.js';
import { Board, TITLE } from '../kern/text.js';
import { play, music } from '../kern/ton.js';
import { rig } from '../kern/rig.js';
import { net } from '../netz/netz.js';
import { nameOf } from '../figuren/leute.js';
import { SPIELE, passend } from '../spiele/liste.js';
import { Spiel, runSpiel, lohnVon, RAUSCHLOHN } from '../spiele/spiel.js';
import { vorstellung } from './vorstellung.js';
import { auslosung } from './auslosung.js';

/** Zieht Art, Teams und Spiel. Jede Art kommt reihum dran, kein Spiel wiederholt sich, bis alle seiner Art dran waren.
 *  Kopfspiele kommen höchstens jedes vierte Mal. */
export class Lostopf {
  constructor(rng, nurAktiv) { this.rng = rng; this.nur = nurAktiv; this.beutel = {}; this.arten = []; this.allein = []; this.n = rng.int(1, 3); this.alt = null; }
  _zieh(key, list) { const B = this.beutel; if (!B[key]?.length) { B[key] = this.rng.shuffle(list.map(S => S.titel)); if (B[key].at(-1) === this.alt) B[key].reverse(); } this.alt = B[key].pop(); return SPIELE.find(S => S.titel === this.alt); }
  /** Art und Teams für die nächste Runde: {form, teams} */
  art() {
    const n = net.slots.length, alle = net.slots.map((_, i) => i); if (net.rules.teams) return { form: 'team', teams: net.teams() };
    if (n !== 4 || !passend('zwei').length || !passend('drei').length) return { form: 'alle', teams: alle.map(i => [i]) }; if (!this.arten.length) this.arten = this.rng.shuffle(['alle', 'zwei', 'drei']); const form = this.arten.pop();
    if (form === 'alle') return { form, teams: alle.map(i => [i]) }; if (form === 'zwei') { const m = this.rng.shuffle(alle); return { form, teams: [m.slice(0, 2).sort(), m.slice(2).sort()] }; }
    if (!this.allein.length) this.allein = this.rng.shuffle(alle); const s = this.allein.pop(); return { form, teams: [alle.filter(i => i !== s), [s]] };
  }
  spiel(art) { const L = passend(art.form), A = L.filter(S => S.aktiv), K = L.filter(S => !S.aktiv); return !this.nur && K.length && ++this.n % 4 === 0 ? this._zieh(art.form + 'k', K) : this._zieh(art.form, A); }
}
export async function runMatch(scope, o) {
  const alle = net.slots.map((_, i) => i), rng = new Rng(o.seed); rig.open = 0; Spiel.nr = 0; vorstellung.nr = 0;
  if (o.mode === 'uebung') { const S = SPIELE.find(S => S.titel === o.game) ?? SPIELE[o.game] ?? SPIELE[0], teams = teamsFuer(S.form, rng); if (teams) await runSpiel(scope, S, { players: alle, teams, seed: o.seed, chaos: net.rules.chaos }); return; }
  if (o.mode === 'abend') return abend(scope, o, alle, rng);
  const { runBrett } = await import('../brett/brett.js'); await runBrett(scope, o, rng);
}
/** Teams für eine Spielform mit den Leuten, die da sind. null, wenn es nicht geht. */
export function teamsFuer(form, rng) { const alle = net.slots.map((_, i) => i); if (net.rules.teams) return form === 'team' || form === 'zwei' ? net.teams() : null; if (form === 'alle') return alle.map(i => [i]); if (alle.length !== 4) return null; const m = rng.shuffle(alle); return form === 'drei' ? [m.slice(1).sort(), [m[0]]] : [m.slice(0, 2).sort(), m.slice(2).sort()]; }
/** Nur Minispiele: Punkte nach Platz, am Ende eine Rangliste */
async function abend(scope, o, alle, rng) {
  const topf = new Lostopf(rng, o.rules.games === 'aktiv'), P = alle.map(() => 0), n = o.rules.rounds;
  for (let k = 1; k <= n; k++) { rig.place(v3(0, 0, 0), 0); W.scene.background.setScalar(0.1); const art = topf.art(), S = topf.spiel(art), seed = rng.int(1, 1e9); await rig.iris(scope, true, 0.3); await auslosung(scope, art, S); await rig.iris(scope, false, 0.3); const r = await runSpiel(scope, S, { players: alle, teams: art.teams, seed, mal: 1, chaos: o.rules.chaos }); for (const i of alle) P[i] += lohnVon(r, i) + (r.high[i] ? RAUSCHLOHN : 0); await stand(scope, P, k === n ? 'Endstand' : `Nach ${k} von ${n}`, k === n); }
}
export async function stand(scope, P, titel, ende) {
  const T = net.teams(), Z = T.map(t => ({ name: t.map(nameOf).join(' + '), p: Math.max(...t.map(i => P[i])) })).sort((a, b) => b.p - a.p); rig.place(v3(0, 0, 0), 0); W.scene.background.setScalar(0.1); if (ende) { music('finale'); play('fanfare'); }
  const b = new Board(1.5, 0.34 + Z.length * 0.16, b => { b.text(ende ? `${Z[0].name} ${T[0].length > 1 ? 'gewinnen' : 'gewinnt'} den Abend` : titel, 0.75, 0.05, { size: 0.13, font: TITLE, align: 'center', fit: 1.3 }); Z.forEach((z, k) => { b.text(`${k + 1}.`, 0.14, 0.24 + k * 0.16, { size: 0.11, font: TITLE }); b.text(z.name, 0.3, 0.24 + k * 0.16, { size: 0.11, font: TITLE, fit: 0.7 }); b.text(String(z.p), 1.36, 0.24 + k * 0.16, { size: 0.11, font: TITLE, align: 'right' }); }); });
  b.position.set(0, 1.5, -1.8); W.scene.add(b); scope.onStop(() => b.free()); await rig.iris(scope, true, 0.4); await scope.wait(ende ? 9 : 3.5); await rig.iris(scope, false, 0.3); b.free();
}
