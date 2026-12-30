// Profile für Prüfbrowser: Ein frischer Browser übersetzt jedes Mal alle Shader neu (rund 30 s Rechenzeit). Mit einem behaltenen Profil liegen sie im Speicher der Grafikkarte bereit.
// Jeder Browser bekommt sein eigenes Profil in tmp/profil/<nr>, solange er läuft. Gespeicherte Einstellungen des Spiels werden vor jedem Start gelöscht, damit jede Prüfung gleich beginnt.
import { mkdirSync, openSync, writeSync, closeSync, readFileSync, unlinkSync, rmSync, existsSync } from 'node:fs'; import { join } from 'node:path';
const ORT = join(import.meta.dirname, '../tmp/profil'), VIELE = 16, meine = new Set(); mkdirSync(ORT, { recursive: true });
const lebt = pid => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } }, frei = f => { try { unlinkSync(f); } catch { /* schon weg */ } meine.delete(f); };
/** { dir, frei } oder null, wenn alle Profile belegt sind (dann eben mit leerem Profil). */
export function profil() {
  for (let k = 0; k < VIELE; k++) {
    const f = join(ORT, k + '.belegt'), dir = join(ORT, String(k));
    try { const h = openSync(f, 'wx'); writeSync(h, String(process.pid)); closeSync(h); } catch { try { const p = +readFileSync(f, 'utf8'); if (p && !lebt(p)) { unlinkSync(f); k--; } } catch { /* gerade frei geworden */ } continue; }
    meine.add(f); const schloss = join(dir, 'lockfile'); if (existsSync(schloss)) try { unlinkSync(schloss); } catch { frei(f); continue; } // ein übrig gebliebener Browser hält es noch fest
    try { for (const n of ['Local Storage', 'Session Storage', 'IndexedDB']) rmSync(join(dir, 'Default', n), { recursive: true, force: true }); } catch { frei(f); continue; }
    return { dir, frei: () => frei(f) };
  }
  return null;
}
process.on('exit', () => { for (const f of [...meine]) frei(f); });
