// Verzeichnis der Karten. Jede liegt mit ihren Regeln in einer eigenen Datei und wird erst geladen, wenn sie gewählt ist.
import { loadPack } from '../kern/modelle.js';
/** id, Name und Zeile für die Auswahl, paket: eigene Modelle */
export const KARTEN = [
  { id: 'riese', datei: 'riese', name: 'Im Bauch des Riesen', about: 'Rein durch den Mund, raus durch die Wunde. Die Säure steigt.', paket: 'riese' },
  { id: 'pest', datei: 'pest', name: 'Pestwinkel', about: 'Das Wasser steigt, und einer hustet.', paket: 'pest' },
  { id: 'endstation', datei: 'endstation', name: 'Endstation', about: 'Kopfbahnhof bei Nacht. Der Nachtexpress hält für niemanden.', paket: 'endstation' },
  { id: 'walfriedhof', datei: 'walfriedhof', name: 'Der Walfriedhof', about: 'Dünnes Eis, das beim dritten Wagen bricht, und darunter etwas Altes.', paket: 'walfriedhof' },
  { id: 'uhrwerk', datei: 'uhrwerk', name: 'Die Uhrwerk-Kathedrale', about: 'Der Stundenzeiger ist die Brücke. Um zwölf kommt der Tod.', paket: 'uhrwerk' },
  { id: 'marionette', name: 'Das Marionettentheater', about: 'Drei Akte, drei Wegenetze. Und jemand hält die Fäden.', paket: 'marionette' },
];
const hol = async d => { for (let n = 0; ; n++) { try { return await import(`./karten/${d}.js${n ? '?n=' + n : ''}`); } catch (e) { if (n > 3 || !/fetch|load|network/i.test(String(e))) throw e; await new Promise(r => setTimeout(r, 400 * 2 ** n)); } } };
/** Karte laden: Nummer aus den Regeln oder Kennung */
export async function ladeKarte(k) { const E = typeof k === 'string' ? KARTEN.find(x => x.id === k) ?? { id: k, datei: k } : KARTEN[k] ?? KARTEN[0], M = await hol(E.datei ?? E.id); for (const p of [E.paket ?? M.paket ?? []].flat()) await loadPack(p); const K = new M.default(); K.name ||= E.name; K.about ||= E.about; return K; }
