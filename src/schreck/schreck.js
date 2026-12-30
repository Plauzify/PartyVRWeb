// Die geheimen Schreckpunkte und wann sie fällig werden. Niemand erfährt davon. Nur zwei Menschen im selben Wagen teilen sie: gleicher Schreck, gleicher Zufall, gleiche Richtung (siehe paar.js).
// schreck.punkt() sammeln, schreck.plan(brett oder darf) laufen lassen, schreck.aus() am Ende der Partie, schreck.jetzt(nr) zum Prüfen.
import { W, Scope, ABORT, rand, tick, melde, wrap, v3 } from '../kern/welt.js';
import { allBoards } from '../kern/text.js';
import { rig } from '../kern/rig.js';
import { net } from '../netz/netz.js';
import { paar } from './paar.js';
import { Buehne, bereiten, vorlegen, tonLaden, saat } from './buehne.js';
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
  if (paar.an >= 0) { const i = stapel.findIndex(n => { const x = liste.find(q => q.name === n); return x && !x.eigen; }); if (i > 0) stapel.unshift(...stapel.splice(i, 1)); } // zu zweit nur, was beide gleich sehen können
  let e = null; while (stapel.length && !(e = liste.find(x => x.name === stapel[0]))) stapel.shift();
  if (!e) { const letzt = naechster.letzt; stapel = liste.map(x => x.name); for (let i = stapel.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [stapel[i], stapel[j]] = [stapel[j], stapel[i]]; } if (stapel[0] === letzt && stapel.length > 1) stapel.push(stapel.shift()); e = liste.find(x => x.name === stapel[0]); if (e.eigen && paar.an >= 0) e = liste.find(x => !x.eigen && x.name !== letzt); }
  return e;
}
function weg(e) { const i = stapel.indexOf(e.name); if (i >= 0) stapel.splice(i, 1); naechster.letzt = e.name; try { localStorage.setItem(KEY, JSON.stringify(stapel)); } catch { /* privater Modus */ } }
/** Wartezeit nach einem Punkt: mal zwanzig Sekunden, mal sechs Minuten, früh etwas häufiger */
const zeit = () => 20 + 340 * Math.random() ** 1.55;
/** Welche Töne ein Ablauf braucht, steht in seinem Text */
const toene = e => [...new Set([...String(e.los).matchAll(/'(s_\w+)'/g)].map(m => m[1]))];
async function lege(e) { await bereiten(); await Promise.all(toene(e).map(tonLaden)); const s = new Scope(); await vorlegen(s, e.teile).catch(() => {}); s.stop(); }

async function spiele(e, o = {}) {
  lauf?.s.stop(); const s = new Scope(), ich = lauf = { s, e }; W.schreck = e.name;
  try { await bereiten(); if (!s.alive) return; saat(o.saat); paar.opfer = o.opfer ?? -1; const b = new Buehne(s, o); ich.b = b; await Promise.race([e.los(b), s.wait(e.max ?? 22)]); } catch (x) { if (x !== ABORT) melde(x); } finally { s.stop(); if (lauf === ich) saat(); if (lauf === ich) { lauf = null; W.schreck = null; ruhe = 0; } }
}
function takt() {
  const dt = W.dt, mein = !!darf?.(), j = paar.an; paar.melde(mein); const ok = mein && paar.bereit; ruhe += dt;
  // Gestört, bevor es so weit war: Der Punkt kommt wieder
  if (lauf) { if (!ok && !lauf.frei && lauf.s.alive) { if (!FINTEN.includes(lauf.e) && !lauf.b?.getroffen && !paar.folgt) offen.push({ t: rand(20, 90), rest: rand(4, 30) }); lauf.s.stop(); } return; }
  if (paar.folgt) return; // den Zeitpunkt bestimmt der Partner
  if (!ok && frei > 0) for (const p of offen) if (p.t < p.rest) p.rest = Math.max(0.5, p.rest * 0.4); // nach jeder Störung kürzer warten, sonst käme in kurzen Lücken nie etwas
  frei = ok ? frei + dt : 0;
  let n = null; for (const p of offen) { p.t = ok ? p.t - dt : Math.max(p.t - dt, p.rest); if (!n || p.t < n.t) n = p; } if (!n) return;
  if (!n.finte && n.t < 14 && !n.e) { n.e = naechster(); weg(n.e); geladen = lege(n.e).catch(melde); if (j >= 0) net.send('sch_vor', n.e.name); if (Math.random() < 0.22) offen.push({ t: Math.max(0.5, n.t - rand(3, 10)), rest: 1, finte: true, vor: true }); }
  if (n.t > 0 || frei < 1.5 || (!n.vor && ruhe < ABSTAND + (n.extra ??= rand(0, 25)))) return;
  // Zu zweit: warten, bis beide ungefähr in dieselbe Richtung schauen, dann steht es für beide am selben Fleck
  let yaw = null; if (j >= 0) { paar.sicht(j, A, B); C.set(0, 0, -1).applyQuaternion(rig.headQuat); const a = paar.yaw(C), d = wrap(paar.yaw(B) - a); if (Math.abs(d) > 0.8 && (n.wart = (n.wart ?? 0) + dt) < 30) return; if (Math.abs(d) <= 1.4) yaw = wrap(a + d / 2); }
  offen.splice(offen.indexOf(n), 1); void geladen; const e = n.finte ? FINTEN[Math.floor(Math.random() * FINTEN.length)] : n.e; if (j < 0) { los(e, n.vor); return; }
  net.send('sch_los', { n: e.name, s: 1 + Math.floor(Math.random() * 1e9), y: yaw, o: Math.random() < 0.5 ? j : net.mySlot(), v: !!n.vor }); frei = 0;
}
/** Anlaufen lassen. vor: eine Finte dicht vor dem echten Schreck, danach zählt die Ruhezeit weiter */
function los(e, vor, o) { const alt = ruhe; return spiele(e, o).then(() => { if (vor) ruhe = alt + 5; }); }
const A = v3(), B = v3(), C = v3(), suche = n => liste.find(x => x.name === n) ?? FINTEN.find(x => x.name === n);
let ab = [];
function hoere() {
  for (const f of ab) f(); const von = (t, f) => net.on(t, (d, wer) => { if (wer === paar.an || (t === 'sch_los' && wer === net.mySlot())) f(d); });
  ab = [von('sch_da', d => paar.hoert(d)), von('sch_vor', n => { const e = suche(n); if (e) { weg(e); lege(e).catch(melde); } }), von('sch_los', d => { const e = suche(d.n); if (e && darf) los(e, d.v, { saat: d.s, yaw: d.y, opfer: d.o }); })];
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
  punkt(n = 1) { if (paar.folgt) return; for (let i = 0; i < n; i++) { offen.push({ t: zeit(), rest: rand(4, 40) }); if (Math.random() < 0.28) offen.push({ t: zeit(), rest: rand(4, 40), finte: true }); } if (n > 0) bereiten().catch(melde); if (darf) lauft(); },
  /** Laufen lassen. x: das Brett oder eine Funktion, die sagt, ob es gerade passt */
  plan(x) {
    ende?.(); darf = typeof x === 'function' ? x : () => x.bahn?.root?.visible !== false && rig.open > 0.95 && !x.offen && !x.riese && !allBoards().length; ruhe = 0; frei = 0; paar.brett = x?.team ? x : null; paar.gehoert = paar.zuletzt = -1e9; hoere(); lauft();
    const s = x?.scope; if (s?.onStop) { const f = s.onStop(() => schreck.aus()); ende = () => { s.offs.delete(f); ende = null; }; }
  },
  /** Alles beenden und vergessen. behalten: Punkte mit in die nächste Runde nehmen */
  aus(behalten = false) { ende?.(); lauf?.s.stop(); darf = null; off?.(); off = null; for (const f of ab) f(); ab = []; paar.brett = null; for (const p of offen) if (p.e) { stapel.push(p.e.name); p.e = null; } if (!behalten) offen = []; },
  /** Einen Schreck sofort zeigen: Nummer, Name oder nichts für den nächsten vom Stapel. Liefert ein Versprechen für das Ende */
  async jetzt(nr) { const e = typeof nr === 'number' ? liste[nr] : typeof nr === 'string' ? liste.find(x => x.name === nr) : naechster(); if (!e) return; if (nr === undefined) weg(e); await lege(e); const p = spiele(e); if (lauf) lauf.frei = true; return p; },
  _pruef: { stapel(n) { stapel.unshift(...stapel.splice(Math.max(0, stapel.indexOf(n)), 1)); }, reif() { ruhe = 999; }, get offen() { return offen; }, get b() { return lauf?.b ?? null; }, spiele, FINTEN, naechster, weg },
};
