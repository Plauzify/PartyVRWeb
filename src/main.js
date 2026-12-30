// Einstieg: lädt alles, zeigt das Menü im Browserfenster und startet VR.
import { initWorld, W, Scope, ABORT } from './kern/welt.js';
import { O, save } from './kern/optionen.js';
import { loadFonts } from './kern/text.js';
import { loadPack } from './kern/modelle.js';
import { initFx } from './kern/effekte.js';
import { initSound, preload, play, music } from './kern/ton.js';
import { rig } from './kern/rig.js';
import { belt, flick } from './kern/guertel.js';
import { trip } from './kern/trip.js';
import { net } from './netz/netz.js';
import { voice } from './netz/stimme.js';
import { leute, nameOf } from './figuren/leute.js';
import { WHO } from './figuren/figur.js';
import { Lobby } from './ablauf/lobby.js';
import { Pause } from './ablauf/pause.js';
import { runMatch } from './ablauf/partie.js';
import * as T from './ablauf/tafeln.js';

const $ = id => document.getElementById(id), q = new URLSearchParams(location.search);
const PACKS = ['hand', 'figuren', 'dinge', 'waffen', 'kulisse', 'spielzeug', 'autos', 'bauten', 'grusel', 'kolosse', 'fern', 'rauch', 'doppel'];
let lobby = null, match = null;

async function boot() {
  initWorld($('bild')); let n = 0; const step = p => p.then(v => { $('fort').value = ++n / (PACKS.length + 1); return v; });
  await Promise.all([step(loadFonts()), ...PACKS.map(p => step(loadPack(p)))]);
  rig.init(); initFx(); belt.init(); trip.init(); leute.init(); T.applyRed(); $('fort').hidden = true;
  if (O.who < 0 || O.who > 7) O.who = 0; net.local(); await openLobby(); menu();
  Object.assign(window, { G: { net, rig, W, leute, belt, voice, O, get lobby() { return lobby; }, get match() { return match; }, start } });
  document.title = 'Gummibande'; if (q.has('probe')) (await import('../tools/probe-hilfe.js')).default(window.G, q);
}
async function openLobby() { lobby = new Lobby(); lobby.onStart = o => net.send('start', { ...o, seed: (Math.random() * 2 ** 31) | 0, rules: net.rules }); lobby.onRefresh = refresh; await lobby.open(); rig.open = 1; }
/** Partie, Minispiel-Abend oder Übung starten. Kommt als Nachricht, damit alle gleichzeitig beginnen. */
async function start(o) {
  if (match) return; net.playing = true; const s = match = new Scope(); s.info = o; net.reset(); await rig.iris(s, false, 0.4).catch(() => {}); lobby?.close(); lobby = null;
  try { await runMatch(s, o); } catch (e) { if (e !== ABORT) console.error(e); }
  s.stop(); match = null; net.playing = false; trip.halten = false; net.reset(); leute.dropAll(); leute.anchors = []; leute.f.forEach((f, i) => leute.anchor(i, null)); rig.seatOn(null); rig.size(1); rig.walk = null; rig.hideHands = false; if (net.isHost && net.active) net.setRules({}); else if (!net.active && !net.slots.some(x => x.owner === net.me)) net.local(); await openLobby();
}
net.on('start', d => start(d)); net.on('schluss', () => match?.stop());
net.onLost = (why, playing) => { note(why); if (playing) match?.stop(); };
// Stummel, die jemand wegschnipst, sehen alle fliegen.
net.on('stummel', (d, from) => { if (from !== net.mySlot()) flick(new W.camera.position.constructor(...d.p), new W.camera.position.constructor(...d.v), d.f); });
belt.onFlick = (p, v) => { net.send('stummel', { p: p.toArray(), v: v.toArray(), f: rig.position.y }); };

// --- Menü im Browserfenster ---
function note(t) { $('info').textContent = t; }
function who() { const w = WHO[O.who]; $('werName').textContent = w.name; $('werText').textContent = w.about; }
function refresh() { const on = net.active; who(); $('raumBox').hidden = on; $('imRaum').hidden = !on; if (on) { $('codeText').textContent = net.code; $('wer-da').textContent = 'Im Raum: ' + net.slots.map((s, i) => s.bot ? `${nameOf(i)} (Bot)` : nameOf(i)).join(', '); } $('mikro').textContent = voice.state === 'verboten' ? 'Mikrofon gesperrt' : voice.muted ? 'Mikrofon aus' : 'Mikrofon an'; rig.setWho(net.slots[net.mySlot()]?.who ?? O.who); }
function me() { net.setMe($('name').value.trim(), O.who); rig.setWho(O.who); save(); who(); }
async function wake() { initSound(); preload(['klick', 'zug', 'pust', 'feuerzeug', 'glut']); music('menue'); if (!voice.muted) await voice.open(); refresh(); }
/** Ton und Mikrofon anstoßen, aber nicht auf die Antwort warten: Die Stimme kommt nach, sobald das Mikrofon erlaubt ist. */
const wecke = () => Promise.race([wake(), new Promise(r => setTimeout(r, 900))]);
const frei = () => voice.muted || voice.mic || voice.state === 'verboten' || voice.recht === 'granted' || voice.recht === 'denied';
const busy = async (txt, f) => { note(txt); for (const b of [$('auf'), $('beitritt').lastElementChild]) b.disabled = true; try { await f(); note(''); } catch (e) { note(e.message); if (!net.active) net.local(); } for (const b of [$('auf'), $('beitritt').lastElementChild]) b.disabled = false; lobby?.refresh(); refresh(); };
async function menu() {
  $('name').value = O.name; who(); refresh(); $('name').addEventListener('change', me); for (const d of [-1, 1]) $(d < 0 ? 'wer-' : 'wer+').onclick = () => { O.who = (O.who + d + 8) % 8; me(); };
  $('mikro').onclick = async () => { voice.mute(voice.state === 'aus' ? false : !voice.muted); await wake(); save(); }; $('auf').onclick = async () => { me(); await wecke(); await busy('Raum wird eröffnet …', () => net.host()); };
  $('beitritt').onsubmit = async e => { e.preventDefault(); const c = $('code').value.trim(); if (!c) return note('Tippe zuerst den Raumcode ein.'); me(); await wecke(); await busy('Verbinde …', () => net.join(c)); }; $('weg').onclick = () => { net.leave(); lobby?.refresh(); refresh(); };
  $('link').onclick = async () => { const u = new URL(location.href); u.search = '?raum=' + net.code; try { await navigator.clipboard.writeText(u.href); note('Link kopiert.'); } catch { note(u.href); } }; if (q.get('raum')) { $('code').value = q.get('raum').toUpperCase().slice(0, 5); note('Einladung gefunden. Namen eintragen und auf „Beitreten“ drücken.'); }
  const vr = $('vr'), flat = $('flach'); flat.disabled = false; let ok = false; try { ok = await navigator.xr?.isSessionSupported('immersive-vr'); } catch { /* kein WebXR */ } vr.disabled = !ok; vr.textContent = ok ? 'In VR spielen' : 'Keine VR-Brille gefunden'; if (!ok) note(isSecureContext ? 'Öffne diese Seite im Browser der Quest, um in VR zu spielen.' : 'VR braucht eine Adresse mit https.');
  let wartet = false; vr.onclick = async () => { // zweiter Druck während der offenen Mikrofonfrage: ohne Mikrofon hinein
    me(); let gefragt = false;
    try {
      if (!frei() && !wartet) { gefragt = wartet = true; note('Beantworte zuerst die Frage nach dem Mikrofon. Ohne Mikrofon geht es mit einem zweiten Druck weiter.'); await wake(); wartet = false; if (rig.xr) return; }
      vr.disabled = true; const s = rig.enterVR(); initSound(); if (voice.recht === 'granted') wake(); else { preload(['klick', 'zug', 'pust', 'feuerzeug', 'glut']); music('menue'); } await s; note('');
    } catch (e) { note(gefragt ? 'Drücke jetzt noch einmal auf „In VR spielen“.' : 'VR ließ sich nicht starten: ' + e.message); } vr.disabled = false;
  };
  $('diagnose').ontoggle = () => { $('befund').textContent = [`Sitzung: ${rig.spur?.join(' | ') || 'noch keine'}`, `Netz: ${net.active ? (net.isHost ? 'Gastgeber' : 'Gast') : 'kein Raum'}, ${net.humans().length} Personen`, `Mikrofon: ${voice.state}, Erlaubnis ${voice.recht ?? 'unbekannt'}`, `Bilder je Sekunde: ${Math.round(W.fps)}`, `Fehler: ${W.fehler.join(' | ') || 'keine'}`].join('\n'); };
  flat.onclick = () => { me(); wake(); $('menue').hidden = true; play('klick'); }; rig.onLeave = () => { $('menue').hidden = false; $('diagnose').open = false; refresh(); };
  const pause = new Pause(); rig.onMenu = () => pause.toggle(); pause.onQuit = () => { if (!match) { $('menue').hidden = false; W.renderer.xr.getSession()?.end(); } else if (net.isHost) net.send('schluss'); else { net.leave(); match.stop(); } }; pause.inMatch = () => !!match; rig.onFit = () => { lobby?.place(); };
}
boot().catch(e => { console.error(e); note('Laden fehlgeschlagen: ' + e.message); });
