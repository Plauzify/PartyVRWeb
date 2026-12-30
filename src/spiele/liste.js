// Verzeichnis aller Minispiele. Die ersten 28 liegen fest im Programm, jedes weitere hat eine eigene Datei und wird erst geladen, wenn es drankommt.
// Das Verzeichnis katalog.json schreibt tools/katalog.mjs.
import * as werfen from './werfen.js';
import * as kampf from './kampf.js';
import * as bewegung from './bewegung.js';
import * as arena from './arena.js';
import * as fummeln from './fummeln.js';
import * as kopf from './kopf.js';
import { loadPack } from '../kern/modelle.js';
import { net } from '../netz/netz.js';

/** Modellpakete eines Spiels laden */
const pakete = async C => { for (const p of [C.paket].flat()) if (p) await loadPack(p); };
const fest = C => ({ titel: C.titel, form: C.form, art: C.art, aktiv: C.aktiv !== false, max: 0, lade: async () => { await pakete(C); return C; } });
/** Datei nachladen, bei schlechtem Netz mehrmals versuchen */
async function hol(pfad) { for (let n = 0; ; n++) { try { return await import(`./${pfad}.js${n ? '?n=' + n : ''}`); } catch (e) { if (n > 3 || !/fetch|load|network/i.test(String(e))) throw e; await new Promise(r => setTimeout(r, 400 * 2 ** n)); } } }
const lose = e => ({ ...e, lade: async () => { const C = Object.values(await hol(e.datei)).find(x => typeof x === 'function' && x.titel); await pakete(C); return C; } });
const katalog = await fetch(new URL('./katalog.json', import.meta.url)).then(r => r.ok ? r.json() : [], () => []);
export const SPIELE = [...[werfen, kampf, bewegung, arena, fummeln, kopf].flatMap(m => Object.values(m)).filter(x => typeof x === 'function' && x.titel).map(fest), ...katalog.map(lose)];
/** Welche Spiele passen gerade? Im Teammodus nur solche für Zweierteams, die mit so vielen Teams gehen. */
export function passend(form, teams = net.rules.teams) { if (form === 'team' && teams) return SPIELE.filter(S => S.form === 'team' || (S.form === 'zwei' && teams <= Math.max(2, S.max))); if (form === 'zwei') return SPIELE.filter(S => S.form === 'zwei' || S.form === 'team'); return SPIELE.filter(S => S.form === form); }
