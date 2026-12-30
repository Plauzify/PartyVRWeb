// Karten bauen und fotografieren: node tools/karten.mjs [nr oder Kennung …] [--blick=x,y,z,yaw,pitch;…] [--felder=2,30,62]
// Bilder: tmp/k<karte>-a.png von oben, dann je Feld ein Blick aus dem Wagen, dann die eigenen Blicke
import { start, seite } from './probe.mjs';
const arg = process.argv.slice(2), opt = Object.fromEntries(arg.filter(a => a.startsWith('--')).map(a => { const [k, ...v] = a.slice(2).split('='); return [k, v.join('=')]; })), want = arg.filter(a => !a.startsWith('--')).map(x => /^\d+$/.test(x) ? +x : x), s0 = await start(); let schlecht = 0;
const blicke = (opt.blick ?? '').split(';').filter(Boolean).map(b => b.split(',').map(Number)), felder = (opt.felder ?? '2,30,62').split(',').filter(Boolean).map(Number);
const eine = async n => {
  const s = await start({ port: s0.port }), p = await seite(s, 'index.html?probe'); p.on('console', m => { if (m.type() === 'warn' && !/GPU stall|WebGL/.test(m.text())) console.log('  ' + m.text()); });
  const bild = async (k, f, a) => { const q = await p.evaluate(f, n, a); await p.screenshot({ path: `tmp/k${n}-${k}.png` }); return q; };
  const i = await bild('a', async (n, b) => { const r = await karte(n, b); await new Promise(r => setTimeout(r, 400)); return { ...r, ...P.info() }; }, [0, 118, 46, 0, -1.18]); console.log(n, JSON.stringify(i)); if (i.sackgassen) { schlecht++; console.log('  FEHLER Sackgassen: ' + i.sackgassen); }
  let k = 0; for (const f of felder) { const q = await bild('f' + f, async (n, f) => { const F = bahn.felder[f % bahn.felder.length], y = Math.atan2(-F.dir.x, -F.dir.z); await karte(n, [F.pos.x - F.dir.x * 3, F.pos.y - 0.2, F.pos.z - F.dir.z * 3, y, -0.08, bahn.K.sichtweite ?? 150, 30]); await new Promise(r => setTimeout(r, 300)); return P.info(); }, f); console.log(`   Feld ${f}: ${q.calls} Aufrufe, ${q.tris} Dreiecke`); k++; }
  k = 0; for (const b of blicke) { const q = await bild('v' + k, async (n, b) => { await karte(n, [...b.slice(0, 5), 150, 30]); await new Promise(r => setTimeout(r, 300)); return P.info(); }, b); console.log(`   Blick ${k++}: ${q.calls} Aufrufe, ${q.tris} Dreiecke`); }
  const f = await p.evaluate(() => window.fehler); if (f.length) { schlecht++; console.log('  FEHLER', f.slice(0, 4).join('\n         ')); } await s.stop();
};
const L = want.length ? want : [0]; await Promise.all(L.map(eine)); await s0.stop(); process.exit(schlecht ? 1 : 0);
