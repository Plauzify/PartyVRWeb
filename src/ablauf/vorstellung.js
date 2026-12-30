// Vor jedem Minispiel: das Lichtspielhaus. Auf der Leinwand läuft ein kurzer Film des Spiels, links steht, worum es geht,
// rechts liegen beide Controller mit den Tasten, die man braucht. Erst wenn alle bereit sind, geht es hinein.
import * as THREE from 'three';
import { W, Scope, v3 } from '../kern/welt.js';
import { mood, bakeShadow, noShadow, lamp } from '../kern/tusche.js';
import { Batch, dispose } from '../kern/modelle.js';
import { room, body, box, plane } from '../kern/kulisse.js';
import { Board, TITLE, zeilen } from '../kern/text.js';
import { play, music } from '../kern/ton.js';
import { rig } from '../kern/rig.js';
import { belt } from '../kern/guertel.js';
import { net } from '../netz/netz.js';
import { leute, nameOf } from '../figuren/leute.js';
import { trip } from '../kern/trip.js';
import { FORM } from '../spiele/spiel.js';

/** Dateiname des Films zu einem Spiel */
export const filmName = t => t.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-');
/** Belegung: [Hand L/R/B, Taste, Text]. greif: Greiftaste oder Trigger, hand: nur Bewegung */
const TASTEN = {
  'Sägewerk': [['L', 'stick', 'Laufen'], ['R', 'stick', 'Drehen'], ['B', 'hand', 'Zustoßen schubst weg']],
  'Dünnes Eis': [['L', 'stick', 'Laufen'], ['R', 'stick', 'Drehen'], ['L', 'trigger', 'Schneeklumpen, loslassen wirft'], ['R', 'hand', 'Hammer tief aufs Eis hauen']],
  'Autoscooter': [['B', 'greif', 'Lenkrad halten und drehen'], ['R', 'trigger', 'Gas'], ['L', 'trigger', 'Rückwärts']],
  'Tauziehen': [['B', 'greif', 'Seil festhalten'], ['B', 'hand', 'Zu dir ziehen, abwechselnd']],
  'Der Schlund': [['B', 'greif', 'Griff festhalten'], ['B', 'hand', 'Nach unten ziehen']],
  'Sargfahrt': [['B', 'hand', 'Münzen und Sterne berühren']],
  'Höllenflug': [['B', 'hand', 'Hände hinstrecken, dahin fliegst du']],
  'Drahtseilakt': [['B', 'hand', 'Stange halten und kippen'], ['B', 'trigger', 'Doppelt so schnell laufen']],
  'Wenn sie guckt': [['B', 'hand', 'Arme schwingen wie beim Rennen']],
  'Rollstuhlrennen': [['B', 'greif', 'Rad packen'], ['B', 'hand', 'Nach vorn schieben, loslassen']],
  'Endkontrolle': [['B', 'greif', 'Teil packen'], ['B', 'hand', 'Werfen: schwingen, loslassen']],
  'Heißer Draht': [['R', 'hand', 'Ring ruhig am Draht führen']],
  'Tellertanz': [['B', 'hand', 'Hand an die Stange, dann rühren']],
  'Raucherpause': [['R', 'hand', 'Zigarette an den Mund, wieder weg']],
  'Spiegelgeist': [['B', 'hand', 'Haltung nachmachen']],
  'Friedhofsschicht': [['B', 'trigger', 'Schießen'], ['B', 'hand', 'Lauf nach unten: nachladen']],
  'Watschenmann': [['B', 'hand', 'Mit Schwung zuschlagen']],
  'Hau den Toten': [['B', 'hand', 'Von oben zuhauen']],
  'Schlachttakt': [['L', 'hand', 'Beil für helle Teile'], ['R', 'hand', 'Beil für dunkle Teile']],
  'Kanonendonner': [['B', 'greif', 'Stange halten und schwenken'], ['B', 'trigger', 'Feuern']],
  'Knochenxylophon': [['B', 'hand', 'Von oben anschlagen']],
  'Falltür-Quiz': [['L', 'stick', 'Laufen'], ['R', 'stick', 'Drehen']],
  'Blinder Griff': [['B', 'greif', 'Zugreifen, wenn es stark brummt'], ['B', 'hand', 'Unter dem Tuch tasten']],
  'Schierlingsbecher': [['B', 'greif', 'Becher packen']],
  'Apfelschuss': [['L', 'hand', 'Bogen richten'], ['R', 'greif', 'Sehne greifen, ziehen, loslassen']],
  'Säulenheilige': [['B', 'greif', 'Torte aus dem Korb nehmen'], ['B', 'hand', 'Werfen: ausholen, loslassen']],
  'Messerwerfer': [['B', 'greif', 'Messer vom Tisch nehmen'], ['B', 'hand', 'Werfen: ausholen, loslassen']],
  'Tickt bei dir': [['B', 'greif', 'Bombe fangen'], ['B', 'hand', 'Werfen: schwingen, loslassen']],
};
/** Einen Controller zeichnen. s: -1 links, 1 rechts; an: Menge der hervorgehobenen Tasten */
function controller(b, X, Y, k, s, an) {
  const g = b.g, r = b.res * k, x = q => (X * b.res + s * q * r), y = q => Y * b.res + q * r, hell = '#f2f2f2', matt = '#6a6a6a', L = (n, w) => { g.lineWidth = w * r; g.strokeStyle = n; }; g.lineJoin = g.lineCap = 'round';
  const form = P => { g.beginPath(); P.forEach(([c, ...a], i) => { const q = a.map((v, j) => j % 2 ? y(v) : x(v)); g[c](...q); void i; }); };
  // Trigger vorn oben, Greiftaste innen am Griff
  const an1 = n => an.has(n); form([['moveTo', -0.05, -0.33], ['quadraticCurveTo', -0.24, -0.36, -0.27, -0.2], ['quadraticCurveTo', -0.27, -0.1, -0.18, -0.09], ['lineTo', -0.02, -0.16], ['closePath']]); g.fillStyle = an1('trigger') ? hell : '#2a2a2a'; g.fill(); L(an1('trigger') ? hell : matt, 0.012); g.stroke();
  form([['moveTo', -0.17, 0.06], ['quadraticCurveTo', -0.27, 0.08, -0.25, 0.2], ['quadraticCurveTo', -0.22, 0.3, -0.12, 0.3], ['lineTo', -0.09, 0.1], ['closePath']]); g.fillStyle = an1('greif') ? hell : '#2a2a2a'; g.fill(); L(an1('greif') ? hell : matt, 0.012); g.stroke();
  form([['moveTo', -0.17, -0.12], ['bezierCurveTo', -0.16, -0.34, 0.24, -0.34, 0.25, -0.1], ['bezierCurveTo', 0.26, 0.06, 0.13, 0.08, 0.12, 0.2], ['lineTo', 0.13, 0.52], ['quadraticCurveTo', 0.03, 0.62, -0.09, 0.52], ['lineTo', -0.12, 0.2], ['bezierCurveTo', -0.14, 0.05, -0.18, 0.02, -0.17, -0.12], ['closePath']]); g.fillStyle = '#1c1c1c'; g.fill(); L('#cfcfcf', 0.016); g.stroke();
  const kreis = (cx, cy, R, n) => { g.beginPath(); g.arc(x(cx), y(cy), R * r, 0, 7); g.fillStyle = an1(n) ? hell : '#2f2f2f'; g.fill(); L(an1(n) ? hell : matt, 0.01); g.stroke(); }; kreis(0.115, -0.11, 0.075, 'stick'); g.beginPath(); g.arc(x(0.115), y(-0.11), 0.04 * r, 0, 7); L(an1('stick') ? '#111' : '#777', 0.01); g.stroke(); kreis(-0.075, -0.09, 0.036, 'b'); kreis(-0.01, 0.0, 0.036, 'a');
  if (an1('hand')) { L(hell, 0.02); for (const d of [0, 0.075]) { g.beginPath(); g.arc(x(0.08), y(0.1), (0.36 + d) * r, s > 0 ? -0.5 : Math.PI - 0.5 + 0.0, s > 0 ? 0.5 : Math.PI + 0.5); g.stroke(); } }
}
/** Tasten und Text je Rolle: Der Einzelne bei 3 gegen 1 hat oft andere Aufgaben (tastenSolo, textSolo) */
function tastenTafel(C, solo) {
  const T = (solo && C.tastenSolo) || C.tasten || TASTEN[C.titel] || [['L', 'hand', C.text.links ?? ''], ['R', 'hand', C.text.rechts ?? '']];
  return new Board(1.5, 1.42, b => {
    b.text('So steuerst du', 0.75, 0.05, { size: 0.105, font: TITLE, align: 'center' }); b.rule(0.09, 0.185, 1.32, 0.004);
    for (const [S, x, s] of [['L', 0.4, -1], ['R', 1.1, 1]]) {
      const an = T.filter(t => t[0] === S || t[0] === 'B'), M = new Set(an.map(t => t[1])); if (M.has('greif')) M.add('trigger'); controller(b, x, 0.55, 0.78, s, M); b.text(S === 'L' ? 'links' : 'rechts', x, 0.205, { size: 0.05, font: TITLE, align: 'center', tone: an.length ? undefined : 0.45 });
    }
    let y = 0.985; const Z = { L: 'Links', R: 'Rechts', B: 'Beide' }, N = { greif: 'Greiftaste oder Trigger', trigger: 'Trigger', stick: 'Stick', hand: 'Hand bewegen' }, h = Math.min(0.13, 0.39 / T.length); for (const [S, t, text] of T) { b.text(Z[S], 0.09, y, { size: 0.058, font: TITLE }); b.text(N[t], 0.29, y + 0.014, { size: 0.034, tone: 0.72, fit: 0.36 }); b.text(text, 0.67, y + 0.006, { size: 0.047, fit: 0.75 }); y += h; }
  });
}
function zielTafel(C, solo) {
  const t = (solo && C.textSolo) || C.text, R = [['Ziel', t.ziel], ['Körper', t.koerper], ['Punkte', t.punkte], ['Tipp', t.tipp]].filter(x => x[1]);
  return new Board(1.5, 1.42, b => { b.text('Darum geht es', 0.75, 0.05, { size: 0.105, font: TITLE, align: 'center' }); b.rule(0.09, 0.185, 1.32, 0.004); let s = 0.064; const hoch = () => R.reduce((a, x) => a + zeilen(x[1], s, 1.1) * s * 1.22 + 0.034, 0.235); while (s > 0.036 && hoch() > 1.36) s -= 0.002; let y = 0.235; for (const [k, v] of R) { b.text(k, 0.09, y, { size: 0.062, font: TITLE }); y = b.text(v, 0.31, y + 0.004, { size: s, width: 1.1, lead: 1.22 }) + 0.034; } });
}
/** Die Leinwand: Film als Schleife. Kommt er nicht, bleibt das Titelbild stehen. */
function leinwand(s, C, w) {
  const h = w * 9 / 16, bild = document.createElement('canvas'); bild.width = 640; bild.height = 360; const g = bild.getContext('2d'); g.fillStyle = '#161616'; g.fillRect(0, 0, 640, 360); g.fillStyle = '#eee'; g.font = '84px Titel'; g.textAlign = 'center'; g.fillText(C.titel, 320, 205, 600);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(bild) })); m.material.map.colorSpace = THREE.NoColorSpace; m.userData.noShadow = true; m.userData.own = true;
  const v = document.createElement('video'); v.muted = true; v.loop = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto'; v.crossOrigin = 'anonymous'; v.src = `assets/filme/${filmName(C.titel)}.webm`; v.play().catch(() => {}); let t = null, zuletzt = -1, wait = 0;
  // Von Hand nachladen: In der VR-Sitzung meldet der Browser neue Filmbilder nicht zuverlässig.
  s.tick(dt => { if (v.readyState < 2) return; if (!t) { t = new THREE.VideoTexture(v); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; m.material.map.dispose(); m.material.map = t; m.material.needsUpdate = true; } if (v.currentTime !== zuletzt) { zuletzt = v.currentTime; t.needsUpdate = true; wait = 0; } else if ((wait += dt) > 1) { wait = 0; v.play().catch(() => {}); } });
  s.onStop(() => { v.pause(); v.removeAttribute('src'); v.load(); t?.dispose(); }); m.film = v; return m;
}
/** Faltenvorhang */
function vorhang(w, h, ton, n = 9) { const g = new THREE.PlaneGeometry(w, h, n * 6, 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / w + 0.5, y = p.getY(i) / h + 0.5; p.setZ(i, Math.sin(x * n * 6.283) * 0.075 * (1.15 - 0.5 * y)); p.setY(i, p.getY(i) + (y < 0.01 ? 0.03 * Math.cos(x * n * 6.283) : 0)); } g.computeVertexNormals(); return body(g, ton, { line: 1, mat: { double: true } }); }

export async function vorstellung(parent, C, o, lade = null) {
  if (lade) C = await lade;
  const key = 'bereit' + (vorstellung.nr = (vorstellung.nr ?? 0) + 1); if (net.auto) { net.send('_tor', key); await net.barrier(parent, key, 60); return; }
  const s = new Scope(parent), g = new THREE.Group(), me = net.mySlot(), alle = net.slots.map((_, i) => i), T = o.teams ?? alle.map(i => [i]), solo = C.form === 'drei' && T[1]?.[0] === me, art = C.form === 'team' && T.length === 2 ? 'zwei' : C.form; W.scene.add(g); noShadow(); mood({ sun: [0.25, 0.85, 0.5], shade: 0.5, light: 0.62, fog: [0.05, 7, 17, 0.8] });
  g.add(room(9.6, 5, 9.4, { wall: 'tapete', wallTex: { tone: 0.3 }, floor: 'dielen', floorTex: { tone: 0.4 }, ceilTone: 0.25 })); g.children[0].position.z = 0.4;
  const Y = 2.38, Z = -3.5, B = 3.0, H = B * 9 / 16, lw = leinwand(s, C, B); lw.position.set(0, Y, Z); g.add(lw); const rahmen = (w, h, x, y, z, t) => { const q = box(w, h, 0.14, t); q.position.set(x, y, z); g.add(q); }; for (const e of [1, -1]) { rahmen(B + 0.36, 0.17, 0, Y + e * (H / 2 + 0.085), Z + 0.02, 0.13); rahmen(0.17, H + 0.05, e * (B / 2 + 0.085), Y, Z + 0.02, 0.13); }
  for (const e of [1, -1]) { const v = vorhang(1.15, 4.5, 0.19, 6); v.position.set(e * 2.3, 2.28, Z + 0.1); g.add(v); } const falle = vorhang(5.8, 0.8, 0.24, 15); falle.position.set(0, 4.5, Z + 0.22); g.add(falle); const buehne = plane(6.4, 1.3, 'dielen', { tile: 2, tex: { tone: 0.55 }, y: 0.3 }); buehne.position.z = -3.6; g.add(buehne); const kante = box(6.4, 0.3, 0.1, 0.12); kante.position.set(0, 0.15, -2.95); g.add(kante);
  const b = new Batch(30); for (const x of [-2.75, -1.65, 1.65, 2.75]) b.put('kerzen', x, 0.3, -3.05, x * 3, 1.05); b.put('schaedelhaufen', -3.5, 0, -2.6, 0.5, 1.1); b.put('schaedelhaufen', 3.5, 0, -2.6, -0.5, 1.1); for (let i = 0; i < 10; i++) b.put('publikum' + (1 + i % 3), -4.0 + i * 0.89, i % 2 ? 0.25 : 0, 3.2 + (i % 2) * 0.75, 0, 1); for (const x of [-4.2, 4.2]) b.put('fackel', x, 0, -0.6, 0, 1.1); g.add(b.build());
  const titel = new Board(3.0, 0.52, b => { b.text(C.titel, 1.5, 0.05, { size: 0.27, font: TITLE, align: 'center', fit: 2.8 }); b.text(`${FORM[art]}, ${C.art}, ${C.runden > 1 ? `Best of ${C.runden}, je ${C.zeit} Sekunden` : `${C.zeit} Sekunden`}`, 1.5, 0.365, { size: 0.072, align: 'center', fit: 2.7 }); }, { res: 420 }); titel.position.set(0, Y + H / 2 + 0.47, Z + 0.32); titel.enabled = false; g.add(titel);
  const li = zielTafel(C, solo), re = tastenTafel(C, solo); li.enabled = re.enabled = false;
  // Bereitschaft: groß und mittig, unter der Leinwand, nichts steht davor
  let fertig = false; const chaos = !!o.chaos, bh = chaos ? 0.6 : 0.52, reihe = T.flat(), je = Math.min(0.35, 1.4 / reihe.length); const br = new Board(1.5, bh, b => { const fehlt = new Set(net.waitingFor(key)), n = reihe.length; if (T.some(M => M.length > 1)) { let k = 0; for (const M of T) { const x0 = 0.75 + (k - (n - 1) / 2 - 0.46) * je, w = (M.length - 0.08) * je; k += M.length; b.g.lineWidth = M.includes(me) ? 5 : 2; b.g.strokeStyle = M.includes(me) ? '#fff' : '#777'; b.g.strokeRect(x0 * b.res, 0.034 * b.res, w * b.res, 0.192 * b.res); } } reihe.forEach((i, k) => { const p = net.slots[i], x = 0.75 + (k - (n - 1) / 2) * je, ok = p.bot || !fehlt.has(p); b.text(nameOf(i), x, 0.045, { size: 0.05, font: TITLE, align: 'center', fit: je - 0.04 }); b.text(p.bot ? 'Bot' : ok ? 'bereit' : 'wartet', x, 0.108, { size: 0.036, align: 'center', tone: ok ? 0.93 : 0.5 }); const G = b.g, r = b.res; G.lineWidth = 0.011 * r; G.lineCap = 'round'; G.strokeStyle = ok ? '#fff' : '#555'; G.beginPath(); if (ok) { G.moveTo((x - 0.024) * r, 0.183 * r); G.lineTo((x - 0.006) * r, 0.203 * r); G.lineTo((x + 0.03) * r, 0.16 * r); } else G.arc(x * r, 0.183 * r, 0.018 * r, 0, 7); G.stroke(); }); if (chaos) b.text(trip.rest > 0 ? 'Der Rausch hält das ganze Spiel. Das gibt extra Beute.' : 'Chaos-Party: Zieh jetzt am Joint und spiel berauscht um extra Beute.', 0.75, 0.24, { size: 0.036, align: 'center', fit: 1.4 }); b.button('ok', fertig ? 'Warte auf die anderen' : 'Bereit', 0.35, bh - 0.27, 0.8, 0.21, { on: fertig, off: fertig, size: fertig ? 0.07 : 0.15 }); }); br.mesh.renderOrder = 41; br.mesh.material.depthTest = false; br.vorrang = true;
  // Alle stehen im Bogen um die Leinwand. So sieht jeder gerade darauf und kein Nachbar steht vor einer Tafel.
  const R = 4.1, blick = i => (alle.indexOf(i) - (alle.length - 1) / 2) * (alle.length > 4 ? 0.2 : 0.25), platz = i => v3(Math.sin(blick(i)) * R, 0, Z + Math.cos(blick(i)) * R);
  leute.anchors = []; leute.f.forEach((f, i) => { leute.anchor(i, null); f.hidden = false; if (net.isBot(i)) leute.put(i, platz(i), blick(i)); }); leute.showNames = true; rig.walk = null; rig.seatOn(null); rig.size(1); rig.place(platz(me), blick(me)); belt.enabled = true; g.updateMatrixWorld(true); bakeShadow(W.renderer, g, v3(0, 1, -0.5), 7, 1024); lamp(0, v3(0, 2.4, -2.4), 7, 0.5); lamp(1, v3(-4, 1.8, -0.6), 4, 0.35); lamp(2, v3(4, 1.8, -0.6), 4, 0.35);
  const mein = new THREE.Group(); mein.position.copy(platz(me)); mein.rotation.y = blick(me); g.add(mein); for (const [x, e] of [[li, -1], [re, 1]]) { x.position.set(e * 1.62, 1.55, -1.5); x.rotation.y = -e * 0.82; mein.add(x); } br.position.set(0, 0.93, -1.3); br.rotation.x = -0.5; mein.add(br); s.onStop(() => { trip.halten = trip.halten && chaos; for (const x of [titel, li, re, br]) x.free(); dispose(g); noShadow(); leute.dropAll(); });
  br.onPress = () => { if (fertig) return; fertig = true; play('glocke', { vol: 0.5 }); net.send('_tor', key); br.redraw(); }; music('spiel2'); play('trommel', { vol: 0.5 }); await rig.iris(s, true, 0.5); let war = '', high = trip.rest > 0; if (chaos && high) trip.halten = true; await s.until(() => { if (chaos && trip.rest > 0 !== high) { high = !high; if (high) trip.halten = true; br.redraw(); } const w = net.waitingFor(key), t = w.map(x => x.owner).join(); if (t !== war) { war = t; br.redraw(); if (w.length) play('klick', { vol: 0.4 }); } return !w.length; }, 170); play('fanfare', { vol: 0.35 }); await s.wait(0.35); await rig.iris(s, false, 0.45); s.stop();
}
