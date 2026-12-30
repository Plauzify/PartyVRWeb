// Waffen und Gegenstände fürs Spielbrett. Geschossen und geworfen wird auf die Gegner selbst: Wer trifft, trifft den Körper.
// Der Schütze rechnet seine Geschosse, die anderen sehen dieselben Bahnen. Häuser, Bäume, Wagen und Gelände halten sie auf.
import * as THREE from 'three';
import { W, v3, rand, clamp, damp, wrap, tick } from '../kern/welt.js';
import { make } from '../kern/modelle.js';
import { figur } from '../kern/treffer.js';
import { Label } from '../kern/text.js';
import { fx, FORM } from '../kern/effekte.js';
import { play, preload } from '../kern/ton.js';
import { rig } from '../kern/rig.js';
import { O } from '../kern/optionen.js';
import { net } from '../netz/netz.js';
import { leute, nameOf } from '../figuren/leute.js';
import { belebt, lebt, NACH, RUCK } from './waffen-leben.js';
import { hol, seil, SPUR, einschlag, wunde, brandfleck } from './waffen-treffer.js';
export { trinken, dazuwerfen, spiegeln } from './waffen-sachen.js';

/** So weit reichen alle Waffen, in Metern */
export const WEIT = 45;
/** n Schuss, dmg Schaden je Treffer in den Rumpf (Kopf ×1,5, Arme und Beine ×0,7, Blech ×0,35), v Tempo, g Fall, ding Geschoss, s Größe, r Dicke, flaeche Wirkung im Umkreis.
 *  wurf: aus der Hand. sache: keine Waffe. wirkt: Folge eines Treffers ohne Schaden. marke: es zählt der Ort des Aufschlags */
export const DINGE = {
  pistole: { name: 'Revolver', preis: 8, text: '6 Schuss, je 12 Schaden', n: 6, dmg: 12, v: 60, g: 0, ding: 'patrone', s: 5, r: 0.02, pause: 0.26, ton: 'w_revolver', kick: 1 },
  schrot: { name: 'Schrotflinte', preis: 9, text: '2 Ladungen zu 8 Kugeln, je 6 Schaden. Nah ran', n: 2, dmg: 6, v: 48, g: 0, ding: 'patrone', s: 3.6, r: 0.02, kugeln: 8, streu: 0.04, pause: 0.75, ton: 'w_schrot', kick: 1.6 },
  tommy: { name: 'Tommy Gun', preis: 11, text: '24 Schuss Dauerfeuer, je 4 Schaden', n: 24, dmg: 4, v: 55, g: 0, ding: 'patrone', s: 4.4, r: 0.02, streu: 0.014, auto: true, pause: 0.085, ton: 'w_tommy', kick: 0.6 },
  bazooka: { name: 'Bazooka', preis: 15, text: 'Eine Rakete, 45 Schaden, reißt auch den Nachbarn mit', n: 1, dmg: 45, v: 22, g: 0, ding: 'rakete', s: 1.7, r: 0.1, pause: 1, ton: 'rakete', kick: 2, boom: 1.5, flaeche: 3.2, spur: true },
  kanone: { name: 'Handkanone', preis: 11, text: '3 Kugeln im Bogen, je 22 Schaden', n: 3, dmg: 22, v: 26, g: 7, ding: 'kugel', s: 0.2, r: 0.1, pause: 0.7, ton: 'w_kanone', kick: 1.8, spur: true },
  harpune: { name: 'Harpune', preis: 10, text: '2 Pfeile, je 18 Schaden und 6 Münzen Beute', n: 2, dmg: 18, v: 36, g: 2, ding: 'harpunenpfeil', s: 1.1, r: 0.05, pause: 1, ton: 'w_harpune', kick: 1, beute: 6, steckt: true },
  beil: { name: 'Drei Beile', preis: 8, text: 'Werfen, je 22 Schaden', n: 3, dmg: 22, wurf: true, v: 17, g: 6, ding: 'beil', s: 1.2, r: 0.14, spin: 15, pause: 0.5, ton: 'wurf', steckt: true },
  dynamit: { name: 'Dynamit', preis: 12, text: 'Werfen, bis 40 Schaden im Umkreis', n: 1, dmg: 40, wurf: true, v: 14, g: 7, ding: 'dynamit', s: 1.6, r: 0.12, spin: 8, pause: 1, ton: 'wurf', boom: 1.8, flaeche: 5 },
  armbrust: { name: 'Knochenarmbrust', preis: 9, text: '3 Bolzen, je 20 Schaden', n: 3, dmg: 20, v: 42, g: 2.5, ding: 'bolzen', s: 1.7, r: 0.03, pause: 0.85, ton: 'w_armbrust', kick: 0.7, steckt: true },
  wurfmesser: { name: 'Wurfmesser', preis: 8, text: '6 Messer werfen, je 12 Schaden', n: 6, dmg: 12, wurf: true, v: 20, g: 5, ding: 'wurfmesser', s: 1.5, r: 0.09, spin: 17, pause: 0.3, ton: 'wurf', steckt: true },
  flammenwerfer: { name: 'Flammenwerfer', preis: 12, text: '3 Sekunden Feuer, reicht 14 Meter', n: 45, dmg: 1.6, v: 15, g: -0.8, ding: 'flamme', s: 1, r: 0.28, streu: 0.05, auto: true, pause: 0.066, ton: 'feuer', kick: 0.15, feuer: true, zeit: 0.95 },
  saegewerfer: { name: 'Sägewerfer', preis: 11, text: '4 Sägeblätter, je 15 Schaden, gehen durch Fleisch hindurch', n: 4, dmg: 15, v: 26, g: 0.8, ding: 'saegeblatt', s: 1.9, r: 0.18, spin: 30, flach: true, durch: true, pause: 0.7, ton: 'w_saege', klang: 'metall', kick: 1.1 },
  molotow: { name: 'Zwei Molotows', preis: 10, text: 'Werfen, bis 22 Schaden, wo es brennt', n: 2, dmg: 22, wurf: true, v: 14.5, g: 7, ding: 'molotow', s: 1.3, r: 0.1, spin: 7, pause: 0.7, ton: 'wurf', klang: 'klirr', lappen: true, flaeche: 3.6 },
  nagler: { name: 'Nagelpistole', preis: 9, text: '18 Nägel Dauerfeuer, je 5 Schaden', n: 18, dmg: 5, v: 44, g: 0.8, ding: 'nagel', s: 1.6, r: 0.02, streu: 0.01, auto: true, pause: 0.13, ton: 'w_nagel', kick: 0.5, steckt: true },
  hirnblitzer: { name: 'Hirnblitzer', preis: 13, text: '3 Blitze zu 18 Schaden, springen halb auf den Nächsten über', n: 3, dmg: 18, v: 55, g: 0, ding: 'funke', s: 1.4, r: 0.1, pause: 0.9, ton: 'blitz', klang: 'blitz', kick: 1.2, kette: 0.5 },
  kraehenkaefig: { name: 'Krähenkäfig', preis: 11, text: '3 Krähen, je 14 Schaden, fliegen dem nach, auf den du zeigst', n: 3, dmg: 14, v: 9, g: 0, ding: 'kraeheRumpf', s: 1.5, r: 0.14, pause: 0.7, ton: 'kraehe', klang: 'kraehe', kick: 0.3, lenkt: true, zeit: 6 },
  blutspritze: { name: 'Blutspritze', preis: 12, text: '3 Spritzen, je 14 Schaden, die Hälfte heilt dich', n: 3, dmg: 14, v: 38, g: 1.5, ding: 'spritze', s: 2, r: 0.04, pause: 0.8, ton: 'pust', klang: 'blut', kick: 0.6, steckt: true, saugt: 0.5 },
  voodoo: { name: 'Voodoo-Puppe', preis: 13, sache: true, text: 'Schleudert ihre Nadel: 25 Leben von ihm zu dir', n: 1, dmg: 25, v: 34, g: 0.5, ding: 'nagel', s: 4, r: 0.08, pause: 1, ton: 'pfeil', klang: 'ohh', kick: 0.4, steckt: true, saugt: 1 },
  leim: { name: 'Leimtopf', preis: 6, sache: true, text: 'Werfen: Beim Getroffenen klebt nächstes Mal ein Würfel fest', n: 1, dmg: 0, wurf: true, v: 13, g: 7, ding: 'leim', s: 1, r: 0.2, spin: 5, pause: 1, ton: 'wurf', klang: 'platsch', flaeche: 1.8, wirkt: 'leim' },
  hand: { name: 'Lange Finger', preis: 8, sache: true, text: 'Abfeuern: Die Hand klaut dem Getroffenen einen Gegenstand', n: 1, dmg: 0, v: 24, g: 0, ding: 'hand', s: 1.6, r: 0.16, pause: 1, ton: 'pust', klang: 'flattern', kick: 0.8, wirkt: 'klau' },
  amboss: { name: 'Amboss', preis: 10, sache: true, text: 'Wirf den kleinen, der große fällt genau dorthin. 34 Schaden', n: 1, dmg: 34, wurf: true, v: 15, g: 7, ding: 'amboss', s: 0.22, r: 0.1, spin: 6, pause: 1, ton: 'wurf', klang: 'metall', marke: true, wirkt: 'amboss' },
  falle: { name: 'Bärenfalle', preis: 7, sache: true, text: 'Wirf sie auf ein Feld in der Nähe. 25 Schaden für den, der hineinfährt', n: 1, dmg: 0, wurf: true, v: 12, g: 7, ding: 'falle', s: 1, r: 0.1, spin: 4, flach: true, pause: 1, ton: 'wurf', klang: 'metall', marke: true, wirkt: 'falle', immer: true },
  magnet: { name: 'Münzmagnet', preis: 10, sache: true, text: 'Abzug halten und draufhalten: zieht 3 Sekunden lang Münzen heraus', n: 6, dmg: 0, strahl: 0.16, auto: true, pause: 0.5, ton: 'hover', wirkt: 'magnet' },
  flachmann: { name: 'Flachmann', preis: 6, sache: true, text: 'Heilt 40 Leben' },
  spiegel: { name: 'Handspiegel', preis: 9, sache: true, text: 'Wirft den nächsten Angriff von selbst zurück', passiv: true },
  wuerfel: { name: 'Bonuswürfel', preis: 7, sache: true, text: 'Diesmal wirfst du einen Würfel mehr' },
};
export const IDS = Object.keys(DINGE), WAFFEN = IDS.filter(k => !DINGE[k].sache), SACHEN = IDS.filter(k => DINGE[k].sache);
/** Braucht es einen Gegner in Reichweite? */
export const zielt = id => !!DINGE[id].n && !DINGE[id].immer;
/** Wundertüte: Jedes Ding kommt einmal dran, bevor sich etwas wiederholt. rng läuft überall gleich mit. */
export class Tuete {
  constructor(rng) { this.rng = rng; this.a = []; this.w = []; }
  _aus(k, list) { if (!this[k].length) this[k] = this.rng.shuffle(list); return this[k].pop(); }
  waffe() { return this._aus('w', WAFFEN); }
  /** Beliebiges Ding, zur Hälfte Waffen */
  ding() { return this.rng.f() < 0.5 ? this.waffe() : this._aus('a', SACHEN); }
  /** Auslage im Laden: zwei Waffen, zwei Sachen */
  auslage() { const o = [this.waffe(), this.waffe()]; while (o.length < 4) { const x = this._aus('a', SACHEN); if (!o.includes(x)) o.push(x); } return o; }
}
/** Ort der Brust eines Spielers in der Welt */
export const brust = (i, out = v3()) => leute.f[i] ? leute.f[i].at('chest', out) : out;
/** Gegner in Reichweite von i, der nächste zuerst: [{j, d, frei}] */
export function inReichweite(b, i, weit = WEIT) { const a = leute.head(i), ohne = e => e.wer === b.tv[i]; return b.gegner(i).map(j => { const c = brust(j), d = a.distanceTo(c); return { j, d, frei: d < weit && b.huelle.frei(a, c, { ohne: e => ohne(e) || e.wer === b.tv[j] }) }; }).filter(x => x.d < weit).sort((x, y) => x.d - y.d); }
/** Schilder über den Gegnern, solange gezielt wird: Name, Leben, Entfernung. Verdeckte sind dunkler. Stehen zwei hintereinander, rückt das hintere Schild höher */
export function zielmarken(b, i) {
  const L = b.gegner(i).map(j => { const l = new Label('', { size: 0.4, bill: true, top: true }); l.visible = false; W.scene.add(l); return { j, l, p: v3(), hub: 0, an: false }; }), auge = v3(), nah = (x, y) => x.d - y.d;
  let t = 0; const off = b.scope.tick(dt => {
    t -= dt; const R = t <= 0 ? inReichweite(b, i) : null; if (R) t = 0.25; auge.copy(rig.head);
    for (const m of L) {
      const { l } = m; leute.head(m.j, m.p); m.d = Math.max(1, auge.distanceTo(m.p)); m.p.y += 0.66 + m.d * 0.026; const r = R?.find(x => x.j === m.j);
      if (R) l.visible = !!r;
      if (r) { const s = 0.13 + r.d * 0.012, ton = r.frei ? 0.95 : 0.45; if (l.o.tone !== ton || Math.abs(l.o.size / s - 1) > 0.08) { l.o.tone = ton; l.o.size = s; l.text = null; } l.set(`${nameOf(m.j)}\n${b.P[m.j].hp} Leben, ${Math.round(r.d)} m${r.frei ? '' : ', verdeckt'}`); }
      // Lage und halbe Größe im Blickfeld
      m.x = Math.atan2(m.p.x - auge.x, auge.z - m.p.z); m.y = (m.p.y - auge.y) / m.d; m.w = l.scale.x / 2 / m.d; m.h = l.scale.y / 2 / m.d;
    }
    L.sort(nah); for (let a = 0; a < L.length; a++) {
      const m = L[a]; let y = m.y; if (m.l.visible) for (let n = 0; n < L.length; n++) for (let c = 0; c < a; c++) { const q = L[c]; if (q.l.visible && Math.abs(wrap(m.x - q.x)) < m.w + q.w && Math.abs(y - q.oben) < (m.h + q.h) * 0.98) y = q.oben + m.h + q.h; }
      m.oben = y; const hub = (y - m.y) * m.d; m.hub = m.an ? damp(m.hub, hub, 7, dt) : hub; m.an = m.l.visible; m.l.position.copy(m.p); m.l.position.y += m.hub;
    }
  }), weg = () => { off(); for (const { l } of L) l.free(); b.scope.offs.delete(weg); }; b.scope.onStop(weg); return weg;
}

/** Fliegende Krähe: Rumpf mit zwei schlagenden Flügeln, die beim Gleiten kurz ruhen */
export function kraehe() { const g = new THREE.Group(), l = make('kraeheFluegel'), r = make('kraeheFluegel'); g.add(make('kraeheRumpf'), l, r); l.scale.x = -1; l.position.set(-0.03, 0.03, -0.03); r.position.set(0.03, 0.03, -0.03); g.schlag = t => { const k = 0.35 + 0.65 * Math.min(1, Math.max(0, 0.5 + Math.sin(t * 2.6) * 1.4)), a = Math.sin(t * 17) * 0.75 * k + 0.15; r.rotation.z = a; l.rotation.z = -a; r.rotation.y = l.rotation.y = 0; r.rotation.x = l.rotation.x = Math.cos(t * 17) * 0.22 * k; }; g.schlag(0); return g; }
/** So steckt es: Drehung um die Querachse und der Punkt des Modells, der in der Wunde sitzt */
const STECK = { beil: [-Math.PI / 2, v3(0, -0.06, -0.2)], wurfmesser: [0, v3(0, 0, -0.19)], bolzen: [0, v3(0, 0, -0.09)], nagel: [0, v3(0, 0, -0.03)], harpunenpfeil: [0, v3(0, 0, -0.24)], spritze: [0, v3(0, 0, -0.08)], saegeblatt: [0, v3(0, 0, -0.06)] };
const KNOCHEN = { kopf: 'head', bauch: 'hips' };
const NULL = v3(), HOCH = v3(0, 1, 0), M4 = new THREE.Matrix4(), X = v3(), Z = v3(), gast = { ohne: e => e.wer !== undefined };
/** Sichtbares Geschoss von Spieler von. o.ziel: Platz, dem ein lenkendes folgt. onHit({j, k, stelle, p, ziel}) je Treffer (k Anteil am Schaden), onOrt(p) am Ende, onEnd() */
export function geschoss(b, von, D, p, v, o = {}) {
  const scope = b.scope, m = D.feuer ? hol('leer', () => new THREE.Group()) : D.lenkt ? hol('kraehe', kraehe) : hol(D.ding), seilt = D.beute && D.steckt ? seil(von) : null, blitz = D.kette ? zickzack() : null; m.scale.setScalar(D.s); m.position.copy(p); W.scene.add(m);
  const V = v.clone(), a = p.clone(), tempo = V.length(), schon = new Set(), start = p.clone(), mein = b.tv[von], ohne = { ohne: e => e.wer === mein || (e.wer !== undefined && schon.has('w' + e.wer)) }, S = { n: 0, boden: boden(b, p), dick: D.kugeln ? 0.014 : D.auto ? 0.016 : 0.022, lang: D.kugeln ? 0.1 : D.auto ? 0.12 : 0.17 }, zieht = SPUR[D.ding]; let t = 0, sp = 0, rauch = 0, weg = 0;
  const nase = () => { M4.lookAt(NULL, V, HOCH); m.quaternion.setFromRotationMatrix(M4); if (D.spin) (D.flach ? m.rotateY(sp) : m.rotateX(-sp)); }; nase(); lebt(von)?.los(v);
  const aus = q => { off(); blitz?.weg(0.14); seilt?.los(); o.onOrt?.(q); o.onEnd?.(); }, fort = q => { q ??= m.position.clone(); m.removeFromParent(); aus(q); };
  /** Stecken bleiben, s Sekunden lang: in einem Knochen, einem Wagen oder in der Welt */
  const steck = (q, an, s) => { const [w, P] = STECK[D.ding] ?? [0, NULL]; if (!D.flach) sp = w; nase(); m.position.copy(q).sub(X.copy(P).multiplyScalar(D.s).applyQuaternion(m.quaternion)); if (an) { an.updateWorldMatrix(true, false); an.attach(m); } const los = () => m.removeFromParent(); scope.wait(s).then(los, los); aus(q); };
  const umkreis = (q, auf) => { for (const j of b.gegner(von)) { if (j === auf) continue; const c = brust(j), d = c.distanceTo(q); if (d < D.flaeche && b.huelle.frei(q, c, gast)) { o.onHit?.({ j, k: clamp(1.15 - d / D.flaeche, 0.25, 1), stelle: 'druck', p: c }); if (D.dmg) fx.schwall(c, X.copy(c).sub(q).normalize(), 12, 0.055, boden(b, c), 4, 0.5); } } };
  const off = scope.tick(dt => {
    t += dt; S.n -= dt; a.copy(m.position); V.y -= (D.g ?? 0) * dt;
    if (D.lenkt && o.ziel !== undefined) { brust(o.ziel, X).sub(m.position).normalize().multiplyScalar(tempo * (0.8 + Math.min(0.9, t * 0.5))); X.y += Math.sin(t * 5 + p.x * 9) * 1.2; X.x += Math.cos(t * 4 + p.z * 9) * 1.2; V.lerp(X, 1 - Math.exp(-(1.2 + t * 2) * dt)); }
    m.position.addScaledVector(V, dt); weg += V.length() * dt; sp += (D.spin ?? 0) * dt; nase(); if (D.lenkt) m.schlag(t);
    if (D.feuer) { if ((rauch -= dt) <= 0) { rauch = 0.035; fx.flamme(m.position, X.copy(V).multiplyScalar(0.35), 0.1 + t * 0.55, 0.32); } } else if (zieht && dt > 0) zieht(m, a, m.position, V, S); blitz?.zieh(start, m.position); seilt?.zieh(Z.set(0, 0, 0.4 * D.s).applyQuaternion(m.quaternion).add(m.position));
    let H = b.huelle.strahl(a, m.position, ohne), F = null; for (const j of b.gegner(von)) { if (schon.has(j)) continue; const h = figur(j, a, m.position, D.r); if (h && (!F || h.t < F.t)) F = { ...h, j }; } if (F && H && H.t < F.t && !(H.art === 'wagen' && H.teil.wer === b.tv[F.j] && F.stelle === 'kopf')) F = null; if (F) H = null;
    if (F) {
      const q = a.clone().lerp(m.position, F.t), bn = leute.f[F.j]?.bn, K = bn?.[KNOCHEN[F.stelle] ?? 'chest'] ?? bn?.chest; schon.add(F.j); schon.add('w' + b.tv[F.j]); o.onHit?.({ j: F.j, k: F.stelle === 'kopf' ? 1.5 : F.stelle === 'arm' || F.stelle === 'bein' ? 0.7 : 1, stelle: F.stelle, p: q });
      if (D.boom) knallt(b, D, q); else if (D.feuer) fx.flamme(q, HOCH, 0.25, 0.5); else if (D.wirkt === 'leim') einschlag(D, q, { art: 'ding', n: X.copy(V).normalize().negate() }, V); else if (D.dmg || D.wirkt === 'klau' || D.marke) wunde(b, D, q, V, F.stelle, boden(b, q), F.stelle === 'arm' || F.stelle === 'bein' ? null : K); if (D.lappen) brand(b, D, q); if (D.flaeche) umkreis(q, F.j);
      if (blitz) { const n = b.gegner(von).filter(j => j !== F.j).map(j => [j, brust(j)]).filter(([, c]) => c.distanceTo(q) < 9 && b.huelle.frei(q, c, gast)).sort((x, y) => x[1].distanceTo(q) - y[1].distanceTo(q))[0]; if (n) { const z = zickzack(); z.zieh(q, n[1]); z.weg(0.3); fx.sparks(n[1], 12, 0.03, 1, 2.4); fx.ring(n[1], 0.35, 0.2); o.onHit?.({ j: n[0], k: D.kette, stelle: 'blitz', p: n[1] }); } }
      if (D.durch) return; if (D.steckt) { if (K) { steck(q, K, 5); return; } } fort(q); return;
    }
    if (H) {
      const q = H.p.clone().addScaledVector(H.n, 0.02); if (H.teil.ziel !== undefined) o.onHit?.({ ziel: H.teil.ziel, p: q }); else if (H.art === 'wagen' && !D.flaeche) { schon.add('w' + H.teil.wer); const T = b.T[H.teil.wer], j = T.length > 1 && brust(T[1]).distanceTo(q) < brust(T[0]).distanceTo(q) ? T[1] : T[0]; if (!D.feuer || !schon.has(j)) o.onHit?.({ j, k: D.durch ? 0.6 : 0.35, stelle: 'blech', p: q }); }
      if (D.boom) knallt(b, D, q); else if (D.feuer) { fx.flamme(q, HOCH, 0.25, 0.5); if (W.t > russ) { russ = W.t + 0.12; if (H.art !== 'wagen') fx.fleck(q, H.n, 0.6, { form: FORM.brand, ton: 0.04, leben: 6 }); } } else einschlag(D, q, H, V); if (D.lappen) brand(b, D, q); if (D.flaeche) umkreis(q); if (D.durch && H.art === 'wagen') return;
      if ((D.steckt || D.durch) && !D.feuer) steck(q, H.teil.obj, 6); else fort(q); return;
    }
    if (t > (D.zeit ?? 5) || weg > 70) fort();
  }); scope.onStop(() => { m.removeFromParent(); blitz?.weg(0); seilt?.fort(); });
}
let russ = 0; const boden = (b, p) => b.bahn?.flaeche(p.x, p.z, p.y + 0.3) ?? p.y - 1.6;
/** Explosion samt Brandstelle */
function knallt(b, D, q) { fx.boom(q, D.boom); brandfleck(b, q, D.boom); play('kawumm', { at: q, ref: 6 }); if (b.me !== undefined && rig.head.distanceTo(q) < 14) for (const h of rig.hands) h.buzz(0.6, 160); }
/** Brennende Lache: drei Sekunden Flammen, die in der Mitte am höchsten schlagen */
function brand(b, D, q) { const e = W.t + 3, y = boden(b, q), r0 = D.flaeche * 0.6; let n = 0; brandfleck(b, q, 1.4); fx.ring(q, 0.7, 0.25); const off = tick(dt => { if (W.t > e) { off(); return; } if ((n -= dt) > 0) return; n = 0.022; const w = rand(0, 6.28), k = Math.sqrt(Math.random()), z = Math.min(1, (e - W.t) * 1.2); fx.flamme(X.set(q.x + Math.cos(w) * r0 * k, Math.min(q.y, y + 0.9) + 0.05, q.z + Math.sin(w) * r0 * k), Z.set(0, rand(1, 2.4) * (1.3 - k * 0.6), 0), rand(0.18, 0.42) * z * (1.25 - k * 0.5), 0.55); }); play('feuer', { at: q, ref: 5 }); }
/** Blitz als Zickzackband mit Seitenästen, das alle paar Hundertstel seinen Weg wechselt. Netze aus dem Vorrat */
const BN = 11, BA = 6;
function zickzack() {
  const m = hol('blitz', () => { const q = new THREE.InstancedMesh(STAB, new THREE.MeshBasicMaterial({ color: 0xffffff }), BN + BA); q.frustumCulled = false; q.k = Array.from({ length: BN + 1 }, () => v3()); q.q = Array.from({ length: BN + 1 }, () => v3()); q.a = Array.from({ length: BA }, () => v3()); q.d = new THREE.Object3D(); return q; }), { d: D, k: K, q: Q, a: N } = m; W.scene.add(m); let neu = 0, dick = 1; const e = v3(), f = v3();
  const stab = (i, a, b, s) => { D.position.copy(a).lerp(b, 0.5); D.lookAt(b); D.scale.set(s, s, a.distanceTo(b) + 0.01); D.updateMatrix(); m.setMatrixAt(i, D.matrix); }, bau = () => { const L = e.distanceTo(f); if (W.t > neu) { neu = W.t + 0.07; const z = L * 0.09; for (let i = 0; i <= BN; i++) { const k = i && i < BN ? Math.min(0.5, 0.05 + z) : 0; K[i].set(rand(-k, k), rand(-k, k), rand(-k, k)); } for (const n of N) { const k = Math.min(1.1, 0.1 + z * 2.4); n.set(rand(-k, k), rand(-k, k * 0.6), rand(-k, k)); } } for (let i = 0; i <= BN; i++) Q[i].lerpVectors(e, f, i / BN).add(K[i]); for (let i = 0; i < BN; i++) stab(i, Q[i], Q[i + 1], (0.026 - 0.008 * i / BN) * dick); for (let i = 0; i < BA; i++) { const u = Q[1 + ((i * 2) % (BN - 1))]; stab(BN + i, u, X.copy(u).add(N[i]), 0.009 * dick); } m.instanceMatrix.needsUpdate = true; };
  return { zieh(a, b) { e.copy(a); f.copy(b); bau(); }, weg(s) { if (!s) { m.removeFromParent(); return; } const t = W.t, off = tick(() => { dick = 1 - (W.t - t) / s; if (dick <= 0) { off(); m.removeFromParent(); } else bau(); }); } };
}
const STAB = new THREE.BoxGeometry(1, 1, 1), FEUER = new Set(['w_revolver', 'w_schrot', 'w_tommy', 'w_kanone', 'rakete']);
/** Mündungsfeuer und Geräusch */
export function knall(D, p) {
  if (D.wurf) { play('wurf', { at: p, rate: D.spin > 12 ? 1.25 : 0.9 }); return; } if (D.feuer) { if (W.t > (knall.t ?? 0)) { knall.t = W.t + 0.3; play(D.ton, { at: p, vol: 0.7 }); } return; }
  play(D.ton, { at: p, vol: 0.85, rate: rand(0.95, 1.05) }); if (D.boom) play('w_schrot', { at: p, vol: 0.6, rate: 0.7 }); if (!FEUER.has(D.ton)) { fx.puff(p, D.lenkt ? 2 : 3, 0.045, D.lenkt ? 0.2 : 0.7); return; } fx.flash(p, (D.auto ? 0.06 : 0.08) + 0.04 * D.kick); fx.puff(p, D.auto ? 1 : 3, 0.05 + 0.02 * D.kick, 0.8);
}
/** Wen sieht ein Strahl von p in Richtung d an? Platz oder undefined, höchstens w Bogenmaß daneben */
function angepeilt(b, i, p, d, w) { let best, a = w; for (const j of b.gegner(i)) { const c = brust(j).sub(p); if (c.length() > WEIT) continue; const q = c.angleTo(d); if (q < a) { a = q; best = j; } } return best; }
/** Ding einsetzen, mit dem man zielt. Läuft auf allen Geräten, gerechnet wird bei i. Ergebnis überall gleich:
 *  {T: [[Platz, Summe der Anteile, Kopftreffer]], ort: [x, y, z] des letzten Einschlags, Z: [getroffene Zielkennungen], erste: Uhrzeit des ersten Treffers, frueh}
 *  o: n (Schuss), max (Sekunden), ab (erst ab dieser Uhrzeit), einer (ein Treffer genügt), marken: false */
export async function einsatz(b, i, id, o = {}) {
  const D = DINGE[id], fremd = i !== b.me || net.auto, weg = o.marken === false || b.tv[i] !== b.tv[b.me] ? null : zielmarken(b, i); preload([D.ton, D.klang, 'w_fleisch', 'w_quer', 'w_holz', 'w_huelse', 'w_mech', 'hacken'].filter(Boolean)); if (fremd) leute.f[i].hold('R', belebt(i, id, o.n ?? D.n, { boden: (x, z, y) => b.bahn.flaeche(x, z, y) }).g, 'griff');
  const f = () => feuern(b, i, id, o), r = await net.ask(b.scope, i, f, f); weg?.(); if (fremd) leute.f[i].hold('R', null); return r;
}
async function feuern(b, i, id, o) {
  const scope = b.scope, D = DINGE[id], S = new Map(), Z = [], start = W.t, max = o.max ?? 16, nach = NACH[id] ?? 0.25; let rest = o.n ?? D.n, offen = 0, frueh = false, erste = null, ort = null, letzt = 0;
  /** Treffer allen melden. Eine Schrotladung oder ein Feuerstoß wird je Gegner zu einer Meldung gebündelt, sonst türmen sich die Schilder */
  const schub = new Map(), RANG = ['blech', 'druck', 'bein', 'arm', 'bauch', 'brust', 'kopf'], sende = (j, k, s, p) => net.send('getroffen', { von: i, an: j, id, k: +k.toFixed(2), s, p: p.toArray().map(x => +x.toFixed(2)) }), melde = h => {
    if (!D.kugeln && !D.auto) { sende(h.j, h.k, h.stelle, h.p); return; } const e = schub.get(h.j) ?? schub.set(h.j, { k: 0, s: 'blech', p: h.p, an: false }).get(h.j); if (!e.k || RANG.indexOf(h.stelle) > RANG.indexOf(e.s)) e.s = h.stelle; e.k += h.k; e.p = h.p; if (e.an) return;
    const los = () => { e.an = e.k > 0; if (!e.an) return; sende(h.j, e.k, e.s, e.p); e.k = 0; scope.wait(D.auto ? 0.26 : 0.1).then(los, () => {}); }; e.an = true; if (D.auto) los(); else scope.wait(0.05).then(los, () => {});
  };
  const treffer = h => { erste ??= net.now(); if (h.ziel !== undefined) { Z.push(h.ziel); net.send('getroffen', { von: i, ziel: h.ziel, p: h.p.toArray().map(x => +x.toFixed(2)) }); return; } const e = S.get(h.j) ?? S.set(h.j, [0, 0]).get(h.j); e[0] += h.k; if (h.stelle === 'kopf') e[1]++; melde(h); };
  const schuss = (p, d, tempo = D.v) => { rest--; letzt = W.t; const V = [], ziel = D.lenkt ? angepeilt(b, i, p, d, 0.6) : undefined; for (let q = 0; q < (D.kugeln ?? 1); q++) { const v = d.clone().multiplyScalar(tempo), s = (D.streu ?? 0) * tempo; v.add(v3(rand(-s, s), rand(-s, s), rand(-s, s))); V.push(v); offen++; geschoss(b, i, D, p, v, { ziel, onHit: treffer, onOrt: q => { ort = q; }, onEnd: () => { offen--; } }); } net.send('flug', { i, id, z: ziel, p: p.toArray().map(x => +x.toFixed(3)), v: V.map(v => v.toArray().map(x => +x.toFixed(2))) }); knall(D, p); };
  /** Magnet: wer im Strahl liegt, verliert Münzen. Ringe zeigen, wohin er zieht */
  const zieh = (p, d) => { rest--; letzt = W.t; lebt(i)?.los(d); const j = angepeilt(b, i, p, d, D.strahl); play(D.ton, { at: p, vol: 0.4, rate: 1.3 }); for (let k = 1; k < 5; k++) fx.ring(X.copy(p).addScaledVector(d, 0.35 * k * k * 0.5 + 0.2), 0.05 + 0.05 * k, 0.28 + 0.05 * (5 - k)); if (j !== undefined && b.huelle.frei(p, brust(j), gast)) { treffer({ j, k: 1, stelle: 'muenze', p: brust(j) }); fx.fly('muenze', brust(j), p, 2, 0.24, 0.5, 0.6); } };
  const fertig = () => (rest <= 0 && offen <= 0 && W.t - letzt > nach) || W.t - start > max || (o.einer && (S.size || Z.length));
  if (net.mine(i) && !net.auto) {
    const H = O.hand === 'links' ? rig.L : rig.R, w = belebt(i, id, rest, { hand: H, boden: (x, z, y) => b.bahn.flaeche(x, z, y) }), m = w.g; let wait = 0.35, dreh = 0, war = false, zu = false, schwung = 0; const V = v3(); H.hold(m, 'griff'); if (!D.wurf) H.any = true; const ende = () => { if (H.item === m) H.hold(null); if (dreh) rig.drehSitz?.(-dreh); dreh = 0; };
    scope.onStop(ende); await scope.until(() => {
      wait -= W.dt; const zuFrueh = o.ab && net.now() < o.ab, x = rig.xr ? rig.R.stick.x : 0; if (Math.abs(x) > 0.6 && !war && rig.drehSitz) { const a = -Math.sign(x) * Math.PI / 6; rig.drehSitz(a); dreh += a; } war = Math.abs(x) > 0.4; // mit dem Stick zur Seite drehen
      if (D.wurf) { // erst zugreifen, dann loslassen: Wer die Hand schon offen hat, wirft nichts versehentlich
        if (H.anyDown || (rig.xr && H.any)) zu = true; schwung -= 12 * W.dt; const l = H.vel.length(); if (l >= schwung || (l > 0.8 && V.dot(H.vel) < 0)) { V.copy(H.vel); schwung = V.length(); } // der stärkste Augenblick zählt, auch wenn man einen Hauch zu spät loslässt. Das Ausholen nach hinten zählt nicht mit
        if (rest > 0 && zu && H.anyUp && wait <= 0) { const v = V.clone(), p = H.palm; let d = v.clone().normalize(), s = clamp(v.length() * 2.4, 5, D.v * 1.35); if (v.length() < 1) { if (rig.xr) return fertig(); d = H.dir; d.y += 0.12; d.normalize(); s = D.v; } H.buzz(0.6, 50); schuss(p, d, s); wait = 0.45; zu = false; if (rest <= 0) H.hold(null); }
      } else if (rest > 0 && wait <= 0 && (D.auto ? H.held : H.down)) { if (zuFrueh) { frueh = true; play('falsch'); return true; } wait = D.pause; const [k, ms] = RUCK[id] ?? [0.5, 120]; if (D.strahl) { zieh(H.palm, H.dir); H.buzz(k, ms); } else { w.lage(); const p = w.welt(w.lauf, v3()); schuss(p, H.dir); H.model.kick = D.kick; H.buzz(k, ms); if (rest <= 0 && FEUER.has(D.ton)) play('klick', { at: p, delay: 0.3 }); } } return fertig();
    }); ende();
  } else {
    const w = b.wagen[i], sitz = w.sitze[w.platz(i)], B = leute.body[i], skill = [0.4, 0.62, 0.84][net.rules.skill] ?? 0.62, L = o.ziele ? null : inReichweite(b, i), Q = o.ziele ?? (L.some(x => x.frei) ? L.filter(x => x.frei) : L).map(x => x.j); let wait = rand(0.7, 1.2), z = Q[0]; if (o.ab) wait = Math.max(0.1, o.ab - net.now()) + rand(0.45, 1.15) - skill * 0.28; const wo = z => typeof z === 'function' ? z() : brust(z);
    if (Q.length) await scope.until(() => { wait -= W.dt; const p = sitz.localToWorld(v3(0.24, 1.18, -0.28)), c = wo(z), d = c.clone().sub(p), t = d.length() / (D.v ?? 30); if (D.marke) c.y -= 1; d.y += (D.g ?? 0) * t * t / 2; d.normalize(); B.R = { p: sitz.worldToLocal(p.clone()), d: d.clone().applyQuaternion(w.quaternion.clone().invert()), pose: 'griff' }; if (rest > 0 && wait <= 0) { const e = (1 - skill) * (D.auto || D.kugeln ? 0.045 : 0.05) + 0.004; d.add(v3(rand(-e, e), rand(-e, e), rand(-e, e))).normalize(); if (D.strahl) zieh(p, d); else schuss(p.addScaledVector(d, 0.35), d); wait = D.auto ? D.pause : D.pause + rand(0.25, 0.7); if (!D.auto && Math.random() < 0.3) z = Q[Math.floor(rand(0, Q.length))]; } return fertig(); }); B.R = null;
  }
  return { T: [...S].map(([j, [k, n]]) => [j, +k.toFixed(2), n]), ort: ort?.toArray().map(x => +x.toFixed(2)) ?? null, Z, erste, frueh };
}
