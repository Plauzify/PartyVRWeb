// Bild einer Seite: node tools/bild.mjs "<Pfad mit Parametern>" ziel.png [Breite] [Höhe] [Wartezeit ms]
import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';
const [, , url, out, w = 1400, h = 800, wait = 300] = process.argv;
const port = 8200 + Math.floor(Math.random() * 700), srv = spawn(process.execPath, [import.meta.dirname + '/server.mjs', port]);
await new Promise(r => srv.stdout.once('data', r));
const b = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: 'new', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars'], defaultViewport: { width: +w, height: +h } });
const p = await b.newPage();
p.on('console', m => { if (!/GPU stall|DevTools/.test(m.text())) console.log('[' + m.type() + ']', m.text().slice(0, 900)); });
p.on('pageerror', e => console.log('[Fehler]', e.stack ?? e.message));
await p.goto(`http://localhost:${port}/${url}`);
await p.waitForFunction(() => document.title === 'fertig', { timeout: 30000 }).catch(() => console.log('Seite wurde nicht fertig'));
await new Promise(r => setTimeout(r, +wait));
await p.screenshot({ path: out });
await b.close(); srv.kill();
