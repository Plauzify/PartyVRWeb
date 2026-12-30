// Verzeichnis der einzeln liegenden Minispiele: node tools/katalog.mjs schreibt src/spiele/katalog.json
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'; import { join } from 'node:path';
const wurzel = join(import.meta.dirname, '../src/spiele'), FORMEN = ['alle', 'zwei', 'drei', 'team'];
export function katalog() {
  const L = []; for (const f of FORMEN) { const d = join(wurzel, f); if (!existsSync(d)) continue; for (const n of readdirSync(d).filter(n => n.endsWith('.js') && n[0] !== '_').sort()) {
    const t = readFileSync(join(d, n), 'utf8'), str = k => t.match(new RegExp(`static ${k} = (['"\`])(.*?)\\1`))?.[2], titel = str('titel'); if (!titel) continue;
    L.push({ datei: `${f}/${n.slice(0, -3)}`, titel, form: str('form') ?? 'alle', art: str('art') ?? 'Action', aktiv: !/static aktiv = false/.test(t), max: +(t.match(/static maxTeams = (\d)/)?.[1] ?? 0) }); } } return L;
}
if (process.argv[1]?.endsWith('katalog.mjs')) { const L = katalog(), T = new Set(); for (const x of L) { if (T.has(x.titel)) console.log('Doppelter Titel:', x.titel); T.add(x.titel); } writeFileSync(join(wurzel, 'katalog.json'), JSON.stringify(L).replaceAll('},{', '},\n{') + '\n'); console.log(FORMEN.map(f => `${f}: ${L.filter(x => x.form === f).length}`).join(', ')); }
