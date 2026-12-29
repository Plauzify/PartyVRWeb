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
  const b = new Board(1.5, 1.02, b => {
    b.text('Gummibande', 0.75, 0.05, { size: 0.15, font: TITLE, align: 'center' }); if (b.keys) return keypad(b);
    b.text(net.code ? 'Raum' : 'Ohne Raum: nur du und die Bots', 0.08, 0.235, { size: 0.036 }); if (net.code) b.text(net.code.split('').join(' '), 0.2, 0.215, { size: 0.085, font: TITLE });
    let y = 0.33; for (let i = 0; i < MAX; i++) { const s = net.slots[i]; b.rule(0.08, y + 0.075, 0.74, 0.0015); if (s) { b.text(nameOf(i), 0.1, y + 0.01, { size: 0.062, font: TITLE, fit: 0.36 }); b.text(s.bot ? 'Bot' : WHO[s.who].name, 0.48, y + 0.022, { size: 0.03, fit: 0.24 }); if (!s.bot && !net.mine(i)) { b.button('stumm' + i, voice.mutedPeers.has(s.owner) ? 'stumm' : 'hörbar', 0.7, y + 0.014, 0.12, 0.045, { size: 0.028, on: !voice.mutedPeers.has(s.owner) }); } } else b.text('frei', 0.1, y + 0.022, { size: 0.032, tone: 0.5 }); y += 0.083; }
    const X = 0.9, w = 0.52; if (!net.active) { b.button('auf', 'Raum eröffnen', X, 0.24, w, 0.1); b.button('bei', 'Raum beitreten', X, 0.36, w, 0.1); } else { b.text('Freunde öffnen dieselbe\nAdresse und tippen den\nRaumcode ein.', X, 0.24, { size: 0.034 }); b.button('weg', 'Raum verlassen', X, 0.4, w, 0.075, { size: 0.045 }); }
    b.text(b.info ?? '', X, 0.49, { size: 0.03, width: w }); if (net.isHost) { b.button('los', net.rules.mode === 'abend' ? 'Minispiel-Abend starten' : 'Partie starten', X, 0.6, w, 0.15, { size: net.rules.mode === 'abend' ? 0.06 : 0.085 }); b.button('ueben', 'Ein Minispiel üben', X, 0.77, w, 0.08, { size: 0.05 }); } else b.text('Der Gastgeber startet\ndie Partie.', X, 0.64, { size: 0.04 });
    b.text('Gürtel: links Zigaretten, rechts Feuerzeug, in der Mitte ein Joint. Greiftaste zieht sie heraus. A oder X zeigt den Mittelfinger, B öffnet das Menü, Y auf dem Spielbrett die Karte. Stick hineindrücken: Sicht nach vorn.', 0.08, 0.9, { size: 0.028, width: 1.34 });
  });
  const keypad = b => { const v = b.typed ?? ''; b.text('Raumcode eintippen', 0.75, 0.215, { size: 0.036, align: 'center' }); b.text((v + '·····').slice(0, 5).split('').join(' '), 0.75, 0.25, { size: 0.12, font: TITLE, align: 'center' }); const A = 'ABDEFGHKLMNPRSTUWXYZ'; [...A].forEach((c, i) => b.button('t' + c, c, 0.14 + (i % 10) * 0.123, 0.43 + Math.floor(i / 10) * 0.125, 0.112, 0.112)); b.button('del', 'Löschen', 0.14, 0.72, 0.28, 0.1); b.button('zu', 'Zurück', 0.61, 0.72, 0.28, 0.1); b.button('geh', 'Beitreten', 1.08, 0.72, 0.28, 0.1, { off: v.length < 5, on: v.length === 5 }); b.text(b.info ?? '', 0.75, 0.86, { size: 0.034, align: 'center' }); };
  return b;
}
export function rules() {
  const R = [5, 8, 10, 12, 15, 20], G = ['alle', 'aktiv'], S = ['zahm', 'normal', 'gemein'];
  const b = new Board(0.86, 0.9, b => {
    const r = net.rules, x = 0.07, w = b.w - 0.14, m = KARTEN[r.map]; b.text('Spielregeln', b.w / 2, 0.05, { size: 0.08, font: TITLE, align: 'center' }); if (!net.isHost) b.text('Bestimmt der Gastgeber', b.w / 2, 0.135, { size: 0.026, align: 'center' }); let y = 0.175;
    b.button('art', r.mode === 'abend' ? 'Nur Minispiele' : 'Spielbrett mit Minispielen', x, y, w, 0.07, { size: 0.045, off: !net.isHost }); y += 0.09; if (r.mode !== 'abend') { b.button('map-', '‹', x, y, 0.07, 0.085, { off: !net.isHost }); b.text(m.name, b.w / 2, y - 0.002, { size: 0.066, font: TITLE, align: 'center', fit: w - 0.18 }); b.button('map+', '›', x + w - 0.07, y, 0.07, 0.085, { off: !net.isHost }); b.text(m.about, b.w / 2, y + 0.07, { size: 0.027, align: 'center', fit: w - 0.16 }); } y += 0.115;
    stepper(b, 'rounds', 'Runden', r.rounds, x, y, w); y += 0.08; stepper(b, 'bots', 'Bots', r.bots, x, y, w); y += 0.08; stepper(b, 'skill', 'Bots spielen', S[r.skill], x, y, w); y += 0.08; stepper(b, 'games', 'Minispiele', r.games === 'aktiv' ? 'nur aktive' : 'alle', x, y, w); y += 0.09; b.text('Nach jeder Runde folgt ein Minispiel. Wer die meisten Sterne hat, gewinnt.', x, y, { size: 0.027, width: w });
  });
  b.onPress = id => { if (!net.isHost) return; const r = net.rules, d = id.endsWith('+') ? 1 : -1, k = id.slice(0, -1); if (id === 'art') net.setRules({ mode: r.mode === 'abend' ? 'brett' : 'abend' }); else if (k === 'map') net.setRules({ map: (r.map + d + KARTEN.length) % KARTEN.length }); else if (k === 'rounds') net.setRules({ rounds: R[Math.min(R.length - 1, Math.max(0, R.indexOf(r.rounds) + d))] }); else if (k === 'bots') net.setRules({ bots: Math.min(MAX - net.humans().length, Math.max(0, r.bots + d)) }); else if (k === 'skill') net.setRules({ skill: Math.min(2, Math.max(0, r.skill + d)) }); else if (k === 'games') net.setRules({ games: G[(G.indexOf(r.games) + 1) % 2] }); b.redraw(); };
  return b;
}
/** Auswahl aller Minispiele zum Üben */
export function gamesBoard(onPick, onClose) {
  const n = SPIELE.length, cols = 4, rows = Math.ceil(n / cols), b = new Board(1.7, 0.36 + rows * 0.105, b => { b.text('Welches Minispiel?', b.w / 2, 0.05, { size: 0.085, font: TITLE, align: 'center' }); SPIELE.forEach((S, i) => b.button('g' + i, S.titel, 0.07 + (i % cols) * 0.395, 0.17 + Math.floor(i / cols) * 0.105, 0.375, 0.09, { size: 0.045 })); b.button('zu', 'Zurück', b.w / 2 - 0.2, b.h - 0.14, 0.4, 0.08); });
  b.onPress = id => id === 'zu' ? onClose() : onPick(+id.slice(1)); return b;
}
