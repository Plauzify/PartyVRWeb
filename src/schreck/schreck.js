// Die geheimen Schreckpunkte und wann sie fällig werden. Niemand erfährt davon, nichts davon geht ins Netz.
// schreck.punkt() sammeln, schreck.plan(brett oder darf) laufen lassen, schreck.aus() am Ende der Partie, schreck.jetzt(nr) zum Prüfen.
import { W, Scope, ABORT, rand, tick, melde } from '../kern/welt.js';
import { allBoards } from '../kern/text.js';
import { rig } from '../kern/rig.js';
import { Buehne, bereiten, vorlegen, tonLaden } from './buehne.js';
import A1 from './arten-1.js';
import A2 from './arten-2.js';
import A3 from './arten-3.js';
import A4 from './arten-4.js';
import { FINTEN } from './finten.js';

const liste = [...A1, ...A2, ...A3, ...A4], KEY = 'gummibande-schreck', ABSTAND = 45;
let offen = [], darf = null, lauf = null, ruhe = 0, frei = 0, geladen = null, ende = null, stapel = lies();
function lies() { try { const j = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(j) ? j : []; } catch { return []; } }
/** Gemischter Stapel über alle Partien hinweg: keiner kommt zweimal, bevor alle dran waren */
function naechster() {
  let e = null; while (stapel.length && !(e = liste.find(x => x.name === stapel[0]))) stapel.shift();
  if (!e) { const letzt = naechster.letzt; stapel = liste.map(x => x.name); for (let i = stapel.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [stapel[i], stapel[j]] = [stapel[j], stapel[i]]; } if (stapel[0] === letzt && stapel.length > 1) stapel.push(stapel.shift()); e = liste.find(x => x.name === stapel[0]); }
  return e;
}
function weg(e) { const i = stapel.indexOf(e.name); if (i >= 0) stapel.splice(i, 1); naechster.letzt = e.name; try { localStorage.setItem(KEY, JSON.stringify(stapel)); } catch { /* privater Modus */ } }
/** Wartezeit nach einem Punkt: mal zwanzig Sekunden, mal sechs Minuten, früh etwas häufiger */
const zeit = () => 20 + 340 * Math.random() ** 1.55;
/** Welche Töne ein Ablauf braucht, steht in seinem Text */
const toene = e => [...new Set([...String(e.los).matchAll(/'(s_\w+)'/g)].map(m => m[1]))];
async function lege(e) { await bereiten(); await Promise.all(toene(e).map(tonLaden)); const s = new Scope(); await vorlegen(s, e.teile).catch(() => {}); s.stop(); }

async function spiele(e) {
  lauf?.s.stop(); const s = new Scope(), ich = lauf = { s, e }; W.schreck = e.name;
  try { await bereiten(); if (!s.alive) return; const b = new Buehne(s); ich.b = b; await Promise.race([e.los(b), s.wait(e.max ?? 22)]); } catch (x) { if (x !== ABORT) melde(x); } finally { s.stop(); if (lauf === ich) { lauf = null; W.schreck = null; ruhe = 0; } }
}
function takt() {
  const dt = W.dt, ok = !!darf?.(); ruhe += dt;
  // Gestört, bevor es so weit war: Der Punkt kommt wieder
  if (lauf) { if (!ok && !lauf.frei && lauf.s.alive) { if (!FINTEN.includes(lauf.e) && !lauf.b?.getroffen) offen.push({ t: rand(20, 90), rest: rand(4, 30) }); lauf.s.stop(); } return; }
  if (!ok && frei > 0) for (const p of offen) if (p.t < p.rest) p.rest = Math.max(0.5, p.rest * 0.4); // nach jeder Störung kürzer warten, sonst käme in kurzen Lücken nie etwas
  frei = ok ? frei + dt : 0;
  let n = null; for (const p of offen) { p.t = ok ? p.t - dt : Math.max(p.t - dt, p.rest); if (!n || p.t < n.t) n = p; } if (!n) return;
  if (!n.finte && n.t < 14 && !n.e) { n.e = naechster(); weg(n.e); geladen = lege(n.e).catch(melde); if (Math.random() < 0.22) offen.push({ t: Math.max(0.5, n.t - rand(3, 10)), rest: 1, finte: true, vor: true }); }
  if (n.t > 0 || frei < 1.5 || (!n.vor && ruhe < ABSTAND + (n.extra ??= rand(0, 25)))) return;
  offen.splice(offen.indexOf(n), 1); if (n.finte) { const f = FINTEN[Math.floor(Math.random() * FINTEN.length)], alt = ruhe; spiele(f).then(() => { if (n.vor) ruhe = alt + 5; }); } else { void geladen; spiele(n.e); }
}
let off = null;
const lauft = () => { off ??= tick(takt); };
export const schreck = {
  liste,
  /** Geheime Punkte, die noch ausstehen */
  get punkte() { return offen.filter(p => !p.finte).length; },
  /** Läuft gerade etwas? Name oder null */
  get laeuft() { return lauf?.e.name ?? null; },
  /** Punkte gutschreiben. Jeder wird irgendwann genau ein Schreck, dazu kommt ab und zu eine Finte */
  punkt(n = 1) { for (let i = 0; i < n; i++) { offen.push({ t: zeit(), rest: rand(4, 40) }); if (Math.random() < 0.28) offen.push({ t: zeit(), rest: rand(4, 40), finte: true }); } if (n > 0) bereiten().catch(melde); if (darf) lauft(); },
  /** Laufen lassen. x: das Brett oder eine Funktion, die sagt, ob es gerade passt */
  plan(x) {
    ende?.(); darf = typeof x === 'function' ? x : () => x.bahn?.root?.visible !== false && rig.open > 0.95 && !x.offen && !x.riese && !allBoards().length; ruhe = 0; frei = 0; lauft();
    const s = x?.scope; if (s?.onStop) { const f = s.onStop(() => schreck.aus()); ende = () => { s.offs.delete(f); ende = null; }; }
  },
  /** Alles beenden und vergessen. behalten: Punkte mit in die nächste Runde nehmen */
  aus(behalten = false) { ende?.(); lauf?.s.stop(); darf = null; off?.(); off = null; for (const p of offen) if (p.e) { stapel.push(p.e.name); p.e = null; } if (!behalten) offen = []; },
  /** Einen Schreck sofort zeigen: Nummer, Name oder nichts für den nächsten vom Stapel. Liefert ein Versprechen für das Ende */
  async jetzt(nr) { const e = typeof nr === 'number' ? liste[nr] : typeof nr === 'string' ? liste.find(x => x.name === nr) : naechster(); if (!e) return; if (nr === undefined) weg(e); await lege(e); const p = spiele(e); if (lauf) lauf.frei = true; return p; },
  _pruef: { get offen() { return offen; }, get b() { return lauf?.b ?? null; }, spiele, FINTEN, naechster, weg },
};
