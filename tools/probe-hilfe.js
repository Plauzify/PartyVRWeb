// Prüfhilfe im Browser, geladen mit ?probe. window.P steuert Spiele und Kamera für tools/probe.mjs.
import { SPIELE } from '../src/spiele/liste.js';
import { runSpiel } from '../src/spiele/spiel.js';
import { Scope, ABORT, v3 } from '../src/kern/welt.js';
import { rig } from '../src/kern/rig.js';
import { leute } from '../src/figuren/leute.js';
export default function (G) {
  const { W, net } = G; window.G = G; const fehler = window.fehler = []; const ce = console.error; console.error = (...a) => { fehler.push(a.map(x => x?.stack ?? String(x)).join(' ').slice(0, 700)); ce(...a); }; addEventListener('error', e => fehler.push(e.message)); addEventListener('unhandledrejection', e => { if (e.reason !== ABORT) fehler.push('Promise: ' + (e.reason?.stack ?? e.reason)); });
  document.getElementById('menue').hidden = true;
  const P = window.P = { SPIELE, namen: SPIELE.map(S => S.titel), G, v3, rig, leute, letzte: null, scope: null,
    zu() { G.lobby?.close(); },
    /** Ein Minispiel starten. i: Titel oder Nummer. o: auto (Bots spielen auch meinen Platz), teams (Zahl der Teams bei Team-Spielen), chaos, allein (bei 3 gegen 1 bin ich der Einzelne) */
    async spiel(i, o = {}) {
      const S = typeof i === 'string' ? SPIELE.find(S => S.titel === i) : SPIELE[i]; if (!o.netz) { net.rules.bots = 3; net.rules.teams = S.form === 'team' || (S.form === 'zwei' && o.teams > 2) ? o.teams || 2 : 0; net.local(); G.leute.sync(); } net.auto = o.auto ?? true; net.playing = true; net.reset(); W.tempo = o.tempo ?? 1; P.res = null; P.g = null; P.dauer = []; const s = P.scope = new Scope(), n = net.slots.map((_, k) => k);
      const T = net.rules.teams ? net.teams() : S.form === 'zwei' ? [[0, 1], [2, 3]] : S.form === 'drei' ? (o.allein ? [[1, 2, 3], [0]] : [[0, 1, 2], [3]]) : n.map(k => [k]); rig.open = 0;
      try { const C = await S.lade(), alt = C.prototype.build, run = C.prototype.runde; C.prototype.build = function () { P.g = this; alt.call(this); C.prototype.build = alt; }; const r0 = C.prototype.ende; C.prototype.ende = function (r) { P.dauer.push(this.t); r0?.call(this, r); }; void run; runSpiel(s, C, { players: n, teams: T, seed: o.seed ?? 77, schnell: o.schnell ?? true, chaos: o.chaos, mal: 1 }).then(r => { P.res = r; s.stop(); }, e => { P.res = { fehler: String(e?.stack ?? e) }; s.stop(); }); } catch (e) { P.res = { fehler: String(e?.stack ?? e) }; }
    },
    /** Ganze Partie mit Bots: o {rules: {map, karte, rounds, teams}, tempo, mode, auto, seed, ohne: ohne Minispiele, netz: Plätze stehen schon} */
    partie(o = {}) { net.auto = o.auto ?? true; W.tempo = o.tempo ?? 1; Object.assign(net.rules, { map: 0, rounds: 3 }, o.rules); if (!o.netz && (net.rules.teams || o.rules?.teams !== undefined)) { net.local(); G.leute.sync(); } P.ende = false; if (o.ohne) { const i = setInterval(() => { const b = window.brett; if (!b) return; clearInterval(i); b.minispiel = async () => { b.topf.spiel(b.art); b.geld(b.rng.pick(b.gruppen), 10); await b.scope.wait(0.5); }; }, 20); } G.start({ mode: o.mode ?? 'brett', seed: o.seed ?? 4711, rules: { ...net.rules } }).then(() => { P.ende = true; }); },
    /** Kamera: 'ich' lässt die eigene Figur weg, sonst fester Ort [x,y,z, yaw, pitch] */
    blick(k) { const f = leute.f[net.mySlot()]; if (k === 'ich') { f.hidden = true; rig.hideHands = false; rig.look.x = -0.1; return; } f.hidden = false; rig.hideHands = true; rig.seatOn(null); rig.place(v3(k[0], k[1], k[2]), k[3] ?? 0); rig.look.x = k[4] ?? -0.2; },
    info() { const i = W.renderer.info.render; return { calls: i.calls, tris: i.triangles, t: P.g?.t, points: P.g?.points, total: P.g?.total, round: P.g?.round, alive: P.g?.alive, fps: Math.round(W.fps), dauer: P.dauer }; } };
  document.title = 'fertig';
}
/** Karte zum Ansehen aufbauen: window.karte(nr oder Kennung, [x,y,z,yaw,pitch, Sicht, Feinheit]) */
window.karte = async (n, blick) => {
  const { Bahn } = await import('../src/brett/bahn.js'), { ladeKarte } = await import('../src/brett/karten.js'), { tick } = await import('../src/kern/welt.js'), { U } = await import('../src/kern/tusche.js'); P.zu(); const t0 = performance.now();
  if (!window.bahn || window.bahn.nr !== n) { window.bahn?.root.removeFromParent(); const K = await ladeKarte(n), b = window.bahn = new Bahn(K); b.nr = n; G.W.scene.add(b.bau()); b.schatten(); b.sternAuf(b.sternplatz[0]); if (!window.lebtakt) { window.lebtakt = 1; tick(dt => { if (window.bahn.root.visible) { window.bahn.leben.tick(dt); window.bahn.K.takt(dt, G.net.now()); } }); } }
  const K = bahn.K, D = bahn.stuecke; leute.root.visible = false; rig.hideHands = true; G.belt.enabled = false; P.blick('ich'); rig.place(v3(blick[0], blick[1], blick[2]), blick[3] ?? 0); rig.look.x = blick[4] ?? -0.3; rig.lean.set(0, 0, 0); if (blick[5] === undefined) U.uFogRange.value.set(300, 900); else U.uFogRange.value.set(...K.licht.fog.slice(1, 3)); bahn.sicht(blick[5] ?? 400, blick[6] ? 1 : 0, blick[6] ? undefined : 0);
  return { name: K.name, ms: Math.round(performance.now() - t0), felder: bahn.felder.length, wege: bahn.wege.map(w => `${w.id}:${w.felder.length}`).join(' '), arten: Object.entries(bahn.felder.reduce((a, f) => (a[f.art] = (a[f.art] ?? 0) + 1, a), {})).map(x => x.join('')).join(' '), sterne: bahn.sternplatz.length, sackgassen: bahn.felder.filter(f => bahn.ziele(f.i, 1).length === 0 || bahn.schritte(f.i, bahn.start) > 98).map(f => f.i).join(' ') };
};
