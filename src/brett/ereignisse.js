// Was auf den Feldern passiert: Ereignisse, Karten, Duell, Glücksrad, Geheimgang und das Extrablatt.
import * as THREE from 'three';
import { W, v3, rand, clamp } from '../kern/welt.js';
import { make, dispose } from '../kern/modelle.js';
import { Board, TITLE } from '../kern/text.js';
import { fx } from '../kern/effekte.js';
import { play } from '../kern/ton.js';
import { rig } from '../kern/rig.js';
import { net } from '../netz/netz.js';
import { leute, nameOf } from '../figuren/leute.js';
import { body } from '../kern/kulisse.js';
import { einsatz } from './waffen.js';

export const RAD = [2, 0, 3, 0, 2, 0, 5, 0];
const koennen = () => [0.4, 0.62, 0.84][net.rules.skill] ?? 0.62;

// --- Ereignisse ---
/** Münzen für alle verteilen: Jeder fängt für seinen Wagen */
const summe = (b, r, max) => b.gruppen.map(i => [i, clamp(b.team(i).reduce((a, j) => a + (r[j] | 0), 0), 0, max * b.team(i).length)]);
/** Münzen fallen in den Wagen, jeder fängt mit den Händen */
export async function muenzregen(b) {
  await b.riesig(false); await b.ansage('Münzregen', 'Fang die Münzen mit den Händen', 1.8); const r = await b.jeder(async i => {
    const w = b.wagen[i], C = []; let n = 0, t = 0, k = 0; const ray = new THREE.Raycaster(), off = b.scope.onStop(() => C.forEach(c => c.removeFromParent())); await b.scope.until(() => { const dt = W.dt; t += dt; while (k < 26 && t > k * 0.36) { const m = make('muenze~'); m.scale.setScalar(0.13); m.position.set(w.seite(i) + rand(-0.55, 0.55), 2.7, rand(-0.85, -0.2)); m.v = rand(0.75, 1.25); w.add(m); C.push(m); k++; } if (!rig.xr) ray.setFromCamera(new THREE.Vector2(rig.mouse.x, rig.mouse.y), rig.cam); for (let q = C.length - 1; q >= 0; q--) { const m = C[q]; m.position.y -= m.v * dt; m.rotation.y += dt * 4; const p = m.getWorldPosition(v3()), h = rig.xr ? rig.hands.find(h => h.active && Math.min(h.palm.distanceTo(p), h.tip.distanceTo(p)) < 0.13) : ray.ray.distanceToPoint(p) < 0.09 ? rig.R : null; if (h) { n++; h.buzz(0.4, 25); play('muenze', { at: p, vol: 0.6, rate: 1 + n * 0.02 }); fx.sparks(p, 6, 0.02); } if (h || m.position.y < 0.5) { m.removeFromParent(); C.splice(q, 1); } } return k >= 26 && !C.length; }, 16); b.scope.offs.delete(off); C.forEach(c => c.removeFromParent()); return n;
  }, async () => { await b.scope.wait(10); return Math.round(6 + koennen() * 14 + rand(-3, 3)); }); for (const [i, n] of summe(b, r, 26)) b.geld(i, n); await b.scope.wait(1.2);
}
/** Geschosse fliegen auf den Kopf zu: wegducken. id: Modell, s: Größe */
export async function ausweichen(b, id = 'torte', s = 1.6, name = 'Tortenschlacht') {
  await b.riesig(false); await b.ansage(name, 'Weich mit dem Kopf aus. Jeder Treffer kostet 6 Leben.', 2.1); const r = await b.jeder(async i => {
    const w = b.wagen[i], C = []; let n = 0, k = 0, t = 0; const off = b.scope.onStop(() => C.forEach(c => c.removeFromParent())); await b.scope.until(() => { const dt = W.dt; t += dt; while (k < 11 && t > k * 0.78) { const m = make(id), a = rand(-0.5, 0.5), p = w.localToWorld(v3(Math.sin(a) * 15, 2.4 + rand(-0.6, 1.4), -Math.cos(a) * 15)); m.scale.setScalar(s); m.position.copy(p); const T = 1.55 - k * 0.04; m.v = rig.head.add(v3(rand(-0.06, 0.06), 0, 0)).sub(p).divideScalar(T); m.t = 0; m.T = T; W.scene.add(m); C.push(m); play('wurf', { at: p, vol: 0.8, ref: 6 }); k++; } for (let q = C.length - 1; q >= 0; q--) { const m = C[q]; m.t += dt; const a = m.position.clone(); m.position.addScaledVector(m.v, dt); if (id === 'geist') m.lookAt(rig.head); else { m.rotation.x += dt * 6; m.rotation.z += dt * 3; } const h = rig.head, d = m.position.clone().sub(a), l = clamp(h.clone().sub(a).dot(d) / Math.max(d.lengthSq(), 1e-6)), weg = a.addScaledVector(d, l).distanceTo(h); if (weg < 0.21) { n++; play(id === 'torte' ? 'platsch' : 'treffer', { at: h, vol: 0.9 }); for (const x of rig.hands) x.buzz(1, 150); fx.blood(h.clone().add(v3(0, -0.2, 0).addScaledVector(m.v, -0.02)), 10); m.t = 9; } if (m.t > m.T + 0.5) { m.removeFromParent(); C.splice(q, 1); } } return k >= 11 && !C.length; }, 16); b.scope.offs.delete(off); C.forEach(c => c.removeFromParent()); return n;
  }, async () => { await b.scope.wait(10.5); let n = 0; for (let k = 0; k < 11; k++) if (Math.random() > koennen() + 0.08) n++; return Math.min(n, 5); }); for (const [i, n] of summe(b, r, 11)) if (n) await b.leben(i, -6 * n); else b.wort(i, 'Heil geblieben');
}
/** Zielscheiben auf Pfählen vor dem Wagen: je Treffer 3 Münzen */
export async function schiessbude(b, i) {
  const s = b.team(i)[0], w = b.wagen[i], g = new THREE.Group(), geo = new THREE.CylinderGeometry(0.62, 0.62, 0.06, 28).rotateX(Math.PI / 2), S = [-1, 0, 1].map(k => { const o = new THREE.Group(), a = k * 0.36, p = w.localToWorld(v3(Math.sin(a) * 9, 1.7, -Math.cos(a) * 9)); o.position.copy(p); o.rotation.y = w.rotation.y - a; [[0.62, 0.9], [0.46, 0.08], [0.3, 0.93], [0.14, 0.05]].forEach(([r, t], n) => { const m = body(new THREE.CylinderGeometry(r, r, 0.03, 32), t, { line: n ? 0 : 1 }); m.rotation.x = Math.PI / 2; m.position.z = n * 0.012; o.add(m); }); g.add(o); return { o, p, k, ab: b.huelle.dazu(o, geo, { ziel: 'scheibe' }) }; });
  W.scene.add(g); const off = b.scope.tick(() => { const t = net.now(); for (const x of S) { x.o.position.copy(x.p).add(v3(Math.sin(t * 1.7 + x.k * 2.1) * 1.1, 0.15 * Math.sin(t * 3.4 + x.k), 0).applyAxisAngle(v3(0, 1, 0), x.o.rotation.y)); x.o.updateMatrixWorld(true); } }), weg = () => { off(); for (const x of S) x.ab(); dispose(g); b.scope.offs.delete(weg); }; b.scope.onStop(weg);
  await b.ansage('Schießbude', `${nameOf(s)} hat 9 Schuss, jeder Treffer bringt 3 Münzen`, 2); const r = await einsatz(b, s, 'pistole', { n: 9, max: 17, marken: false, ziele: S.map(x => () => x.o.position.clone()) }), n = Math.min(9, r.Z.length); weg(); b.geld(i, 3 * n); await b.ansage(`${n} Treffer`, `${3 * n} Münzen für ${b.name(i)}`, 1.6);
}
/** Ereignisse, die es auf jeder Karte geben kann. Jede Karte hat dazu eigene */
export const ALLGEMEIN = {
  muenzregen: { titel: 'Münzregen', lauf: b => muenzregen(b) }, schiessbude: { titel: 'Schießbude', lauf: schiessbude },
  tausch: { titel: 'Bäumchen, wechsle dich', lauf: async (b, i) => { const j = b.rng.pick(b.andere(i)), a = b.P[i].feld, c = b.P[j].feld; await b.ansage('Bäumchen, wechsle dich', `${b.name(i)} und ${b.name(j)} tauschen die Plätze`, 2.1); await Promise.all([b.sprung(i, c), b.sprung(j, a)]); } },
  dieb: { titel: 'Diebischer Geist', lauf: async (b, i) => { const j = b.andere(i).sort((x, y) => b.P[y].coins - b.P[x].coins || x - y)[0]; await b.ansage('Diebischer Geist', `Er bringt ${b.name(i)} Münzen von ${b.name(j)}`, 1.9); fx.fly('geist', b.wagen[j].mitte(1.6), b.wagen[i].mitte(1.6), 1, 1.4, 1.6, 6); play('engel', { at: b.wagen[j].mitte() }); const n = -b.geld(j, -9); await b.scope.wait(1.6); b.geld(i, n); await b.scope.wait(0.8); } },
};
/** Ereignisfeld: das Ereignis dieses Orts (f.zusatz), sonst eines der Karte oder ein allgemeines */
export async function ereignis(b, i, f) { const alle = { ...ALLGEMEIN, ...b.K.ereignisse }; let k = f?.zusatz; if (!alle[k]) { const L = Object.keys(b.K.ereignisse).length > 3 ? Object.keys(b.K.ereignisse) : Object.keys(alle); k = b.rng.pick(L.filter(x => x !== b.letztes)); } b.letztes = k; play('trommel', { vol: 0.6 }); await alle[k].lauf(b, i, f); }

// --- Karten ---
const GLUECK = [
  ['Fundsache', '10 Münzen', (b, i) => { b.geld(i, 10); }], ['Alte Erbtante', '15 Münzen', (b, i) => { b.geld(i, 15); }], ['Doppelter Boden', 'Ein Gegenstand', (b, i) => b.dinge(i, () => b.tuete.ding())], ['Verbandskasten', '40 Leben zurück', (b, i) => b.leben(i, 40)],
  ['Schutzgeld', 'Jeder zahlt dir 4 Münzen', (b, i) => { let n = 0; for (const j of b.andere(i)) n -= b.geld(j, -4); b.geld(i, n); }], ['Vollgas', 'Du würfelst gleich noch einmal', (b, i) => { b.P[i].nochmal = true; }], ['Abkürzung', 'Du landest kurz vor dem Stern', (b, i) => { const f = b.bahn.felder.filter(f => { const s = b.bahn.schritte(f.i, b.bahn.sternfeld); return s >= 3 && s <= 6; }); return b.sprung(i, b.rng.pick(f).i); }],
];
const PECH = [
  ['Taschendieb', 'Du verlierst 8 Münzen', (b, i) => { b.geld(i, -8, true); }], ['Strafzettel', 'Du verlierst 12 Münzen', (b, i) => { b.geld(i, -12, true); }], ['Reifen geplatzt', 'Nächstes Mal nur ein Würfel', (b, i) => { b.P[i].leim = 1; }], ['Bananenschale', 'Du verlierst 20 Leben', (b, i) => b.leben(i, -20)],
  ['Loch in der Tasche', 'Ein Gegenstand fällt heraus', (b, i) => { for (const j of b.team(i)) if (b.P[j].items.length) b.dingWeg(j, b.rng.int(0, b.P[j].items.length - 1)); else b.geld(j, -5, true); }], ['Runde ausgeben', 'Du zahlst jedem 3 Münzen', (b, i) => { for (const j of b.andere(i)) b.geld(j, -b.geld(i, -3)); }], ['Falsch abgebogen', 'Zurück zum Tor', (b, i) => b.sprung(i, b.bahn.start)],
];
/** Drei verdeckte Karten, eine ziehen */
export async function karte(b, i, gut) {
  const L = b.rng.shuffle(gut ? GLUECK : PECH).slice(0, 3); play(gut ? 'glocke' : 'traurig', { vol: 0.6 }); const mal = (offen, k) => t => { const g = t.g, r = t.res, x = 0.07 + k * 0.42; t.rect(x, 0.2, 0.36, 0.5, offen ? 0.93 : 0.12); g.lineWidth = 5; g.strokeStyle = offen ? '#111' : '#ddd'; g.strokeRect((x + 0.02) * r, 0.22 * r, 0.32 * r, 0.46 * r); if (offen) { t.text(L[k][0], x + 0.18, 0.27, { size: 0.065, font: TITLE, align: 'center', tone: 0.06, fit: 0.29 }); t.text(L[k][1], x + 0.035, 0.42, { size: 0.036, tone: 0.06, width: 0.29 }); } else t.text(gut ? '♣' : '☠', x + 0.18, 0.31, { size: 0.24, align: 'center', tone: 0.9, font: 'serif' }); };
  const zeig = (offen, knopf) => new Board(1.34, knopf ? 0.86 : 0.76, t => { t.text(gut ? 'Glückskarte' : 'Pechkarte', 0.67, 0.05, { size: 0.1, font: TITLE, align: 'center' }); for (let k = 0; k < 3; k++) { mal(offen === k, k)(t); if (knopf) t.button('k' + k, 'Ziehen', 0.07 + k * 0.42, 0.72, 0.36, 0.09, { size: 0.06 }); } });
  const k = await b.entscheid(i, async (_, zu) => { let v = null; const t = zeig(-1, true); t.mesh.material.depthTest = false; t.mesh.renderOrder = 45; b.vorn(t, 0, 1.45, -1.22); t.onPress = id => { v = +id[1]; }; const off = b.scope.onStop(() => t.free()); await b.scope.until(() => v !== null || zu(), net.active ? 25 : Infinity); b.scope.offs.delete(off); t.free(); return v ?? 0; }, async () => { await b.scope.wait(0.8); return Math.floor(rand(0, 3)); });
  const t = zeig(clamp(k | 0, 0, 2), false); t.enabled = false; t.mesh.material.depthTest = false; t.mesh.renderOrder = 45; b.vorn(t, 0, 1.5, -1.5); const off = b.scope.onStop(() => t.free()); play('pop'); await b.scope.wait(2.3); b.scope.offs.delete(off); t.free(); await L[clamp(k | 0, 0, 2)][2](b, i); await b.scope.wait(0.9);
}

// --- Duell: Die Wagen stehen sich auf der Straße gegenüber. Nach dem Glockenschlag zählt der erste Treffer am Mann ---
export async function duell(b, i) {
  const j = await b.waehle(i, 'Duell', 'Wen forderst du heraus? Es geht um bis zu 10 Münzen und 15 Leben.', x => b.P[x].coins), geld = Math.min(10, b.P[i].coins, b.P[j].coins), nr = ++b.nr, S = b.scope, B = b.bahn, dabei = b.mein(i) || b.mein(j), M = [...b.team(i), ...b.team(j)]; if (dabei) { b.muss = true; await b.riesig(false); }
  await b.ansage('Duell', `${b.name(i)} gegen ${b.name(j)}, Einsatz ${geld} Münzen`, 1.9); const f = B.felder[b.P[i].feld], w = b.wagen[i], v = b.wagen[j], L = B.wege[f.weg].L, s = f.s + 11 < L - 2 ? f.s + 11 : f.s - 11; if (dabei) await rig.iris(S, false, 0.25);
  const a = B.ort(f.weg, f.s, 0), c = B.ort(f.weg, clamp(s, 1, L - 1), 0), zu = c.pos.clone().sub(a.pos); w.setz(a.pos, zu); v.setz(c.pos, zu.clone().negate()); for (const k of M) leute.f[k].snap = true; if (dabei) { await rig.iris(S, true, 0.25); b.ruf('Warte auf die Glocke', 'Wer vorher schießt, verliert', 2.2); }
  await net.barrier(S, 'duell' + nr, 10); if (net.isHost) net.send('glocke', { nr, t: net.now() + rand(3.4, 6.5) }); await S.until(() => b.glocken.has(nr), 8); const ab = b.glocken.get(nr) ?? net.now() + 3; S.until(() => net.now() >= ab).then(() => { play('glocke', { vol: 1 }); if (dabei) b.ruf('Feuer!', '', 0.8); }, () => {});
  const R = await Promise.all(M.map(k => einsatz(b, k, 'pistole', { ab, einer: true, n: 6, max: 18, marken: false }))), zeit = T => { const r = T.map(k => R[M.indexOf(k)]); if (r.some(x => x.frueh)) return 1e6; return Math.min(1e5, ...r.filter(x => x.T.length && x.erste).map(x => +(x.erste - ab).toFixed(3))); }, A = zeit(b.team(i)), C = zeit(b.team(j));
  const heim = async () => { if (dabei) await rig.iris(S, false, 0.25); w.stell(b.P[i].feld); v.stell(b.P[j].feld); for (const k of M) leute.f[k].snap = true; if (dabei) await rig.iris(S, true, 0.25); if (!b.mein(i)) b.muss = false; };
  if (A === C) { await b.ansage('Unentschieden', 'Beide stecken die Waffen weg', 1.8); await heim(); return; } const [g, l] = A < C ? [i, j] : [j, i], t = Math.min(A, C); await b.ansage(b.verb(g, 'gewinnt', 'gewinnen'), Math.max(A, C) === 1e6 ? `${b.verb(l, 'hat', 'haben')} zu früh geschossen` : t < 1e5 ? `Treffer nach ${t.toFixed(2).replace('.', ',')} Sekunden` : '', 2); b.geld(g, -b.geld(l, -geld)); await S.wait(0.5); await heim(); await b.leben(l, -15, g);
}
// --- Geheimgang und Glücksrad ---
export async function tunnel(b, i) { const t = b.bahn.felder.filter(f => f.art === 't').map(f => f.i), z = t[(t.indexOf(b.P[i].feld) + 1) % t.length]; await b.ansage('Geheimgang', `${b.verb(i, 'taucht', 'tauchen')} woanders wieder auf`, 1.5); await b.sprung(i, z); }
export async function rad(b, i, f) {
  const E = [5, 10, 20], P = b.P[i], k = await b.wahl(i, 'Glücksrad', `In der Kasse: ${P.coins} Münzen. Das Rad zeigt 0, ×2, ×3 oder ×5.`, [...E.map(e => [`${e} Münzen setzen`, '', e > P.coins]), ['Lieber nicht']], () => P.coins >= 20 ? 1 : P.coins >= 8 ? 0 : 3), s = b.rng.int(0, 7); if (k > 2 || E[k] > P.coins) return; b.geld(i, -E[k], true); const g = f.rad?.r; play('rattern', { vol: 0.7 }); const ziel = s / 8 * 6.283 + 6.283 * 5, a0 = g ? g.rotation.z % 6.283 : 0; let l = 0; await b.scope.tween(4.2, e => { if (g) g.rotation.z = a0 + (ziel - a0) * e; const q = Math.floor(e * 40); if (q !== l) { l = q; play('tick', { vol: 0.35, rate: 1.2 }); } }, t => 1 - (1 - t) ** 3); const n = E[k] * RAD[s]; play(n ? 'fanfare' : 'traurig', { vol: 0.7 }); await b.ansage(n ? `×${RAD[s]}` : 'Niete', n ? `${n} Münzen für ${b.name(i)}` : `${E[k]} Münzen im Sparschwein`, 1.8); if (n) b.geld(i, n); await b.scope.wait(0.6);
}
// --- Extrablatt ---
const BLATT = [
  ['inflation', 'Preise explodieren', 'Im Laden kostet zwei Runden lang alles das Doppelte. Der Händler weint vor Glück.', 2], ['rabatt', 'Sterne im Ausverkauf', 'Zwei Runden lang gibt es den Stern für 10 statt 20 Münzen. Bitte nicht drängeln.', 2], ['western', 'Gesetz abgeschafft', 'Alle Waffen machen zwei Runden lang die Hälfte mehr Schaden.', 2], ['gold', 'Goldrausch', 'Weiße Felder bringen zwei Runden lang doppelte Münzen.', 2], ['doppelt', 'Preisgeld verdoppelt', 'Beim nächsten Minispiel gibt es doppelt so viele Münzen.', 1],
  ['', 'Waffen vom Himmel', 'Ein Flugzeug hat seine Ladung verloren. Jeder bekommt eine Waffe.', 0, b => { for (const i of b.alle) b.ding(i, b.tuete.waffe()); }], ['', 'Grippe geht um', 'Jeder verliert 12 Leben. Der Arzt empfiehlt Tabak.', 0, async b => { for (const i of b.gruppen) if (b.P[i].hp > 12) b.P[i].hp -= 12; b.neu = true; play('traurig', { vol: 0.6 }); }],
  ['', 'Reiche sollen teilen', 'Wer am meisten hat, zahlt dem Letzten 10 Münzen.', 0, b => { const a = b.reichster, z = b.letzter; if (a !== z) b.geld(z, -b.geld(a, -10)); }], ['', 'Stern gestohlen', 'Er ist an einem anderen Ort wieder aufgetaucht.', 0, b => b.sternNeu()],
];
async function blatt(b, kopf, text, s = 5) { const t = new Board(1.15, 0.92, t => { t.text('EXTRABLATT', 0.575, 0.05, { size: 0.16, font: TITLE, align: 'center' }); t.rule(0.06, 0.205, 1.03, 0.006); t.text(`${b.K.name}, Runde ${b.runde}`, 0.575, 0.22, { size: 0.028, align: 'center' }); t.rule(0.06, 0.262, 1.03, 0.003); t.text(kopf, 0.575, 0.31, { size: 0.125, font: TITLE, align: 'center', fit: 1.0 }); t.text(text, 0.09, 0.5, { size: 0.05, width: 0.97 }); const g = t.g, r = t.res; g.fillStyle = '#999'; for (let k = 0; k < 4; k++) for (let c = 0; c < 2; c++) g.fillRect((0.09 + c * 0.5) * r, (0.76 + k * 0.026) * r, (0.47 - (k === 3 ? 0.17 : 0)) * r, 0.007 * r); }, { paper: true }); t.enabled = false; t.mesh.material.depthTest = false; t.mesh.renderOrder = 45; b.vorn(t, 0, 1.5, -1.4); const off = b.scope.onStop(() => t.free()); play('trommel', { vol: 0.8 }); const y = t.rotation.y; await b.scope.tween(0.6, k => { t.scale.setScalar(0.1 + 0.9 * k); t.rotation.z = (1 - k) * 9; }); t.rotation.y = y; await b.scope.wait(s); b.scope.offs.delete(off); t.free(); }
export async function extrablatt(b) { const B = [...BLATT, ...b.K.meldungen, ...b.K.meldungen].filter(x => x[1] !== b.altblatt), x = b.rng.pick(B); b.altblatt = x[1]; await blatt(b, x[1], x[2]); if (x[0]) b.lage = { id: x[0], rest: x[3] }; if (x[4]) await x[4](b); b.neu = true; await b.scope.wait(0.8); }
export async function endspurt(b) { b.endspurt = true; const z = b.letzter; await blatt(b, 'Endspurt', `Noch drei Runden. Weiße und schwarze Felder zählen ab jetzt doppelt. ${b.verb(z, 'liegt hinten und bekommt', 'liegen hinten und bekommen')} eine Waffe und 10 Münzen.`, 5.5); b.geld(z, 10); const w = b.tuete.waffe(); for (const j of b.team(z)) b.ding(j, w); await b.scope.wait(0.8); }
