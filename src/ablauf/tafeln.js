// Bedientafeln in der Welt: Einstellungen, Raum, Spielregeln, Tastenfeld, Minispiel-Auswahl.
import { Board, TITLE } from '../kern/text.js';
import { O, save } from '../kern/optionen.js';
import { volumes } from '../kern/ton.js';
import { rig } from '../kern/rig.js';
import { U } from '../kern/tusche.js';
import { net, MAX } from '../netz/netz.js';
import { voice } from '../netz/stimme.js';
import { WHO } from '../figuren/figur.js';
import { nameOf } from '../figuren/leute.js';
import { KARTEN } from '../brett/karten.js';
import { SPIELE } from '../spiele/liste.js';
import { FORM, TEAMS } from '../spiele/spiel.js';

export function applyRed() { O.schwarzblut ? U.uBlood.value.setRGB(0.03, 0.03, 0.03) : U.uBlood.value.setRGB(0.25, 0.007, 0.011); }
const step = (v, d) => Math.round(Math.min(1, Math.max(0, v + d)) * 10) / 10;
/** Zeile mit – Wert + */
function stepper(b, id, label, value, x, y, w) { b.text(label, x, y + 0.012, { size: 0.036 }); b.button(id + '-', '–', x + w - 0.30, y, 0.065, 0.058); b.text(value, x + w - 0.15, y + 0.01, { size: 0.036, align: 'center', fit: 0.16 }); b.button(id + '+', '+', x + w - 0.065, y, 0.065, 0.058); }
function toggle(b, id, label, on, x, y, w, yes = 'an', no = 'aus') { b.text(label, x, y + 0.012, { size: 0.036 }); b.button(id, on ? yes : no, x + w - 0.21, y, 0.21, 0.058, { on, size: 0.036 }); }

export function settings(extra = []) {
  const b = new Board(0.86, 0.98 + extra.length * 0.09, b => {
    b.text('Einstellungen', b.w / 2, 0.05, { size: 0.08, font: TITLE, align: 'center' }); let y = 0.16; const x = 0.07, w = b.w - 0.14, L = 0.077;
    toggle(b, 'mic', 'Mikrofon', !voice.muted, x, y, w, voice.state === 'verboten' ? 'gesperrt' : rig.xr && !voice.mic ? 'nicht erlaubt' : 'an', 'stumm'); y += L; stepper(b, 'voice', 'Stimmen', Math.round(O.voice * 100) + ' %', x, y, w); y += L; stepper(b, 'music', 'Musik', Math.round(O.music * 100) + ' %', x, y, w); y += L; stepper(b, 'sound', 'Geräusche', Math.round(O.sound * 100) + ' %', x, y, w); y += L;
    toggle(b, 'turn', 'Drehen', O.turn === 'weich', x, y, w, 'weich', 'in Stufen'); y += L; toggle(b, 'comfort', 'Tunnelblick beim Fahren', O.comfort, x, y, w); y += L; toggle(b, 'hand', 'Haupthand', O.hand === 'links', x, y, w, 'links', 'rechts'); y += L; toggle(b, 'red', 'Blut', !O.schwarzblut, x, y, w, 'dunkelrot', 'schwarz'); y += L;
    b.button('fit', 'Augenhöhe neu messen', x, y + 0.01, w, 0.07, { size: 0.045 }); y += 0.1; for (const [id, t] of extra) { b.button(id, t, x, y, w, 0.075); y += 0.09; }
  });
  const base = id => { const d = id.endsWith('+') ? 0.1 : -0.1, k = id.slice(0, -1); if (['voice', 'music', 'sound'].includes(k)) { O[k] = step(O[k], d); volumes(); } else if (id === 'mic') { voice.mute(!voice.muted); if (!voice.muted) voice.open().then(() => b.redraw()); } else if (id === 'turn') O.turn = O.turn === 'weich' ? 'stufen' : 'weich'; else if (id === 'comfort') O.comfort = !O.comfort; else if (id === 'hand') O.hand = O.hand === 'links' ? 'rechts' : 'links'; else if (id === 'red') { O.schwarzblut = !O.schwarzblut; applyRed(); } else if (id === 'fit') rig.calibrate(); save(); b.redraw(); };
  b.onPress = (id, h) => { if (extra.some(e => e[0] === id)) b.onExtra?.(id, h); else base(id); }; return b;
}

export function room() { // Haupttafel der Lobby
  const b = new Board(1.5, 1.08, b => {
    b.text('Gummibande', 0.75, 0.045, { size: 0.15, font: TITLE, align: 'center' }); if (b.keys) return keypad(b);
    b.text(net.code ? 'Raum' : 'Ohne Raum: nur du und die Bots', 0.08, 0.225, { size: 0.036 }); if (net.code) b.text(net.code.split('').join(' '), 0.2, 0.205, { size: 0.085, font: TITLE });
    const P = net.platz, T = net.rules.teams, Y = 0.31, h = T ? 0.5 / P : 0.083, meins = net.slots[net.mySlot()]; let y = Y; const folge = T ? net.teams().flatMap((M, t) => [M[0], M[1]].map(i => [i, t])) : Array.from({ length: P }, (_, i) => [i, -1]);
    folge.forEach(([i, t], k) => { const s = net.slots[i], x = T ? 0.26 : 0.08, g = Math.min(0.062, h * 0.8); if (T && k % 2 === 0) { if (k) b.rule(0.08, y - 0.004, 0.76, 0.003); b.text(TEAMS[t], 0.08, y + h * 0.18, { size: 0.042, font: TITLE, fit: 0.16 }); if (meins && meins.team !== t) b.button('team' + t, 'Dahin', 0.08, y + h + 0.004, 0.14, h * 0.78, { size: 0.03, off: net.slots.filter(x => x.team === t && !x.bot).length > 1 }); else b.text('dein Team', 0.08, y + h + 0.012, { size: 0.028 }); } if (!T) b.rule(0.08, y + 0.075, 0.76, 0.0015);
      if (s) { b.text(nameOf(i), x + 0.02, y + h * 0.1, { size: g, font: TITLE, fit: T ? 0.26 : 0.36 }); b.text(s.bot ? 'Bot' : WHO[s.who].name, T ? 0.56 : 0.48, y + h * 0.27, { size: 0.028, fit: T ? 0.13 : 0.2 }); if (!s.bot && !net.mine(i)) b.button('stumm' + i, voice.mutedPeers.has(s.owner) ? 'stumm' : 'hörbar', 0.71, y + h * 0.17, 0.13, Math.min(0.045, h * 0.72), { size: 0.028, on: !voice.mutedPeers.has(s.owner) }); } else b.text('frei', x + 0.02, y + h * 0.27, { size: 0.032, tone: 0.5 }); y += h; });
    if (meins) { const y = 0.83; b.button('wer-', '‹', 0.08, y, 0.06, 0.075); b.text(WHO[meins.who].name, 0.36, y + 0.002, { size: 0.058, font: TITLE, align: 'center', fit: 0.4 }); b.text(WHO[meins.who].about, 0.36, y + 0.058, { size: 0.021, align: 'center', fit: 0.42 }); b.button('wer+', '›', 0.58, y, 0.06, 0.075); b.text('deine Figur', 0.66, y + 0.028, { size: 0.026, fit: 0.18 }); }
    const X = 0.9, w = 0.52; if (!net.active) { b.button('auf', 'Raum eröffnen', X, 0.24, w, 0.1); b.button('bei', 'Raum beitreten', X, 0.36, w, 0.1); } else { b.text('Freunde öffnen dieselbe\nAdresse und tippen den\nRaumcode ein.', X, 0.24, { size: 0.034 }); b.button('weg', 'Raum verlassen', X, 0.4, w, 0.075, { size: 0.045 }); }
    b.text(b.info ?? '', X, 0.49, { size: 0.03, width: w }); if (net.isHost) { b.button('los', net.rules.mode === 'abend' ? 'Minispiel-Abend starten' : 'Partie starten', X, 0.6, w, 0.15, { size: net.rules.mode === 'abend' ? 0.06 : 0.085 }); b.button('ueben', 'Ein Minispiel üben', X, 0.77, w, 0.08, { size: 0.05 }); } else b.text('Der Gastgeber startet\ndie Partie.', X, 0.64, { size: 0.04 });
    b.text('Gürtel: links Zigaretten, rechts Feuerzeug, in der Mitte ein Joint. Greiftaste zieht sie heraus. A oder X zeigt den Mittelfinger, B öffnet das Menü, Y auf dem Spielbrett die Karte. Stick hineindrücken: Sicht nach vorn.', 0.08, 0.955, { size: 0.027, width: 1.34 });
  });
  const keypad = b => { const v = b.typed ?? ''; b.text('Raumcode eintippen', 0.75, 0.215, { size: 0.036, align: 'center' }); b.text((v + '·····').slice(0, 5).split('').join(' '), 0.75, 0.25, { size: 0.12, font: TITLE, align: 'center' }); const A = 'ABDEFGHKLMNPRSTUWXYZ'; [...A].forEach((c, i) => b.button('t' + c, c, 0.14 + (i % 10) * 0.123, 0.43 + Math.floor(i / 10) * 0.125, 0.112, 0.112)); b.button('del', 'Löschen', 0.14, 0.72, 0.28, 0.1); b.button('zu', 'Zurück', 0.61, 0.72, 0.28, 0.1); b.button('geh', 'Beitreten', 1.08, 0.72, 0.28, 0.1, { off: v.length < 5, on: v.length === 5 }); b.text(b.info ?? '', 0.75, 0.86, { size: 0.034, align: 'center' }); };
  return b;
}
const ART = [0, 2, 3, 4], ARTNAME = { 0: 'jeder für sich', 2: '2 gegen 2', 3: '2 gegen 2 gegen 2', 4: '2 gegen 2 gegen 2 gegen 2' };
export function rules() {
  const R = [5, 8, 10, 12, 15, 20], G = ['alle', 'aktiv'], S = ['zahm', 'normal', 'gemein'];
  const b = new Board(0.86, 1.04, b => {
    const r = net.rules, x = 0.07, w = b.w - 0.14, m = KARTEN[r.map] ?? KARTEN[0], zu = !net.isHost; b.text('Spielregeln', b.w / 2, 0.05, { size: 0.08, font: TITLE, align: 'center' }); if (zu) b.text('Bestimmt der Gastgeber', b.w / 2, 0.135, { size: 0.026, align: 'center' }); let y = 0.17;
    b.button('art', r.mode === 'abend' ? 'Nur Minispiele' : 'Spielbrett mit Minispielen', x, y, w, 0.065, { size: 0.045, off: zu }); y += 0.078; b.button('team-', '‹', x, y, 0.07, 0.07, { off: zu }); b.text(r.teams ? 'Teams: ' + ARTNAME[r.teams] : 'Jeder für sich, bis vier Leute', b.w / 2, y + 0.012, { size: 0.045, font: TITLE, align: 'center', fit: w - 0.17 }); b.button('team+', '›', x + w - 0.07, y, 0.07, 0.07, { off: zu }); y += 0.085;
    if (r.mode !== 'abend') { b.button('map-', '‹', x, y, 0.07, 0.085, { off: zu }); b.text(m.name, b.w / 2, y - 0.002, { size: 0.066, font: TITLE, align: 'center', fit: w - 0.18 }); b.button('map+', '›', x + w - 0.07, y, 0.07, 0.085, { off: zu }); b.text(m.about, b.w / 2, y + 0.068, { size: 0.027, align: 'center', fit: w - 0.16 }); } y += 0.108;
    stepper(b, 'rounds', 'Runden', r.rounds, x, y, w); y += 0.073; if (r.teams) { b.text('Bots', x, y + 0.012, { size: 0.036 }); b.text('füllen die Teams auf', x + w, y + 0.014, { size: 0.03, align: 'right' }); } else stepper(b, 'bots', 'Bots', r.bots, x, y, w); y += 0.073; stepper(b, 'skill', 'Bots spielen', S[r.skill], x, y, w); y += 0.073; stepper(b, 'games', 'Minispiele', r.games === 'aktiv' ? 'nur aktive' : 'alle', x, y, w); y += 0.073; toggle(b, 'chaos', 'Chaos-Party', r.chaos, x, y, w); y += 0.07;
    b.text(r.chaos ? 'Wer vor einem Minispiel am Joint zieht, spielt es berauscht und bekommt dafür Münzen, Waffen oder Gegenstände extra.' : r.teams ? 'Ihr sitzt zu zweit im Wagen und teilt euch Münzen, Leben und Sterne. Waffen hat jeder selbst.' : 'Vor jeder Runde wird ausgelost, wer im Minispiel mit wem spielt. Die meisten Sterne gewinnen.', x, y, { size: 0.027, width: w });
  });
  b.onPress = id => { if (!net.isHost) return; const r = net.rules, d = id.endsWith('+') ? 1 : -1, k = id.slice(0, -1); if (id === 'art') net.setRules({ mode: r.mode === 'abend' ? 'brett' : 'abend' }); else if (id === 'chaos') net.setRules({ chaos: !r.chaos }); else if (k === 'team') net.setRules({ teams: ART[(ART.indexOf(r.teams) + d + ART.length) % ART.length] }); else if (k === 'map') net.setRules({ map: (r.map + d + KARTEN.length) % KARTEN.length }); else if (k === 'rounds') net.setRules({ rounds: R[Math.min(R.length - 1, Math.max(0, R.indexOf(r.rounds) + d))] }); else if (k === 'bots') net.setRules({ bots: Math.min(net.platz - net.humans().length, Math.max(0, r.bots + d)) }); else if (k === 'skill') net.setRules({ skill: Math.min(2, Math.max(0, r.skill + d)) }); else if (k === 'games') net.setRules({ games: G[(G.indexOf(r.games) + 1) % 2] }); b.redraw(); };
  return b;
}
/** Auswahl aller Minispiele zum Üben: nach Art sortiert, zum Blättern */
export function gamesBoard(onPick, onClose) {
  const JE = 20, geht = f => net.rules.teams ? f === 'team' || f === 'zwei' : f === 'alle' || net.slots.length === 4; let form = net.rules.teams ? 'team' : 'alle', seite = 0; const L = () => SPIELE.filter(S => S.form === form).sort((a, b) => a.titel.localeCompare(b.titel, 'de'));
  const b = new Board(1.75, 1.0, b => {
    const A = L(), n = Math.max(1, Math.ceil(A.length / JE)); seite = Math.min(seite, n - 1); b.text('Welches Minispiel?', b.w / 2, 0.045, { size: 0.08, font: TITLE, align: 'center' }); Object.keys(FORM).forEach((f, k) => b.button('f' + f, `${FORM[f]} (${SPIELE.filter(S => S.form === f).length})`, 0.07 + k * 0.405, 0.145, 0.39, 0.07, { size: 0.038, on: f === form }));
    A.slice(seite * JE, seite * JE + JE).forEach((S, i) => b.button('g' + (seite * JE + i), S.titel, 0.07 + (i % 4) * 0.405, 0.24 + Math.floor(i / 4) * 0.1, 0.39, 0.087, { size: 0.042, off: !geht(form) })); if (!geht(form)) b.text(net.rules.teams ? 'Dafür müsst ihr in den Spielregeln „jeder für sich“ wählen.' : 'Dafür braucht es genau vier Mitspieler. Bots zählen mit.', b.w / 2, 0.75, { size: 0.034, align: 'center' });
    b.button('zu', 'Zurück', 0.07, 0.86, 0.39, 0.08); if (n > 1) { b.button('s-', '‹', 1.0, 0.86, 0.12, 0.08); b.text(`${seite + 1} von ${n}`, 1.26, 0.875, { size: 0.045, align: 'center' }); b.button('s+', '›', 1.4, 0.86, 0.12, 0.08); }
  });
  b.onPress = id => { if (id === 'zu') return onClose(); if (id[0] === 'f') { form = id.slice(1); seite = 0; } else if (id[0] === 's') { const n = Math.max(1, Math.ceil(L().length / JE)); seite = (seite + (id[1] === '+' ? 1 : -1) + n) % n; } else return onPick(L()[+id.slice(1)].titel); b.redraw(); }; return b;
}
