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
    spiel(i, o = {}) { net.auto = o.auto ?? true; net.playing = true; net.reset(); W.tempo = o.tempo ?? 1; P.res = null; const s = P.scope = new Scope(), C = SPIELE[i]; const alt = C.prototype.build; P.g = null; C.prototype.build = function () { P.g = this; alt.call(this); C.prototype.build = alt; }; rig.open = 0; runSpiel(s, C, { players: net.slots.map((_, k) => k), seed: o.seed ?? 77, schnell: o.schnell ?? true, preise: [10, 6, 3, 1] }).then(r => { P.res = r; s.stop(); }, e => { P.res = { fehler: String(e?.stack ?? e) }; s.stop(); }); },
    /** Ganze Partie mit Bots: o {map, rounds, tempo, mode, auto, seed} */
    partie(o = {}) { net.auto = o.auto ?? true; W.tempo = o.tempo ?? 1; Object.assign(net.rules, { map: 0, rounds: 3 }, o.rules); P.ende = false; G.start({ mode: o.mode ?? 'brett', seed: o.seed ?? 4711, rules: { ...net.rules } }).then(() => { P.ende = true; }); },
    /** Kamera: 'ich' lässt die eigene Figur weg, sonst fester Ort [x,y,z, yaw, pitch] */
    blick(k) { const f = leute.f[net.mySlot()]; if (k === 'ich') { f.hidden = true; rig.look.x = -0.1; return; } f.hidden = false; rig.seatOn(null); rig.place(v3(k[0], k[1], k[2]), k[3] ?? 0); rig.look.x = k[4] ?? -0.2; },
    info() { const i = W.renderer.info.render; return { calls: i.calls, tris: i.triangles, t: P.g?.t, points: P.g?.points, total: P.g?.total, round: P.g?.round, alive: P.g?.alive, fps: Math.round(W.fps) }; } };
  document.title = 'fertig';
}
/** Karte zum Ansehen aufbauen: window.karte(nr, [x,y,z,yaw,pitch]) */
window.karte = async (n, blick) => { const { Bahn } = await import('../src/brett/bahn.js'), { KARTEN } = await import('../src/brett/karten.js'); P.zu(); const t0 = performance.now(); if (!window.bahn || window.bahn.K !== KARTEN[n]) { window.bahn?.root.removeFromParent(); const b = window.bahn = new Bahn(KARTEN[n]); G.W.scene.add(b.bau()); b.schatten(); b.sternAuf(b.sternplatz[0]); if (!window.lebtakt) { window.lebtakt = 1; (await import('../src/kern/welt.js')).tick(dt => window.bahn.root.visible && window.bahn.leben.tick(dt)); } } leute.root.visible = false; rig.hideHands = true; G.belt.enabled = false; P.blick('ich'); rig.place(v3(blick[0], blick[1], blick[2]), blick[3] ?? 0); rig.look.x = blick[4] ?? -0.3; rig.lean.set(0, 0, 0); G.U ??= (await import('../src/kern/tusche.js')).U; if (blick[5] === undefined) G.U.uFogRange.value.set(300, 900); else G.U.uFogRange.value.set(...KARTEN[n].licht.fog.slice(1, 3)); bahn.sicht(blick[5] ?? 400, blick[6] ? 1 : 0, blick[6] ? undefined : 0); return { ms: Math.round(performance.now() - t0), felder: bahn.felder.length, wege: bahn.wege.map(w => Math.round(w.L)).join(' '), arten: Object.entries(bahn.felder.reduce((a, f) => (a[f.art] = (a[f.art] ?? 0) + 1, a), {})).map(x => x.join('')).join(' '), sterne: bahn.sternplatz.length }; };
