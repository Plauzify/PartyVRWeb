// Alle Minispiele in fester Reihenfolge
import * as werfen from './werfen.js';
import * as kampf from './kampf.js';
import * as bewegung from './bewegung.js';
import * as arena from './arena.js';
import * as fummeln from './fummeln.js';
import * as kopf from './kopf.js';
export const SPIELE = [...Object.values(werfen), ...Object.values(kampf), ...Object.values(bewegung), ...Object.values(arena), ...Object.values(fummeln), ...Object.values(kopf)].filter(x => typeof x === 'function' && x.titel);
