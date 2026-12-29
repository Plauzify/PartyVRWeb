// Kontaktbogen aus Prüfbildern: node tools/bogen.mjs ziel.png spalten breite bild …
import puppeteer from 'puppeteer-core'; import { readFileSync } from 'node:fs'; import { EDGE } from './probe.mjs';
const [, , out, cols, w, ...files] = process.argv, b = await puppeteer.launch({ executablePath: EDGE, headless: 'new', defaultViewport: { width: cols * w, height: 400 } }), p = await b.newPage();
await p.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${cols},${w}px);background:#a00;gap:0">${files.map(f => `<div style="position:relative"><img style="width:${w}px;display:block" src="data:image/png;base64,${readFileSync(f).toString('base64')}"><b style="position:absolute;left:4px;top:2px;font:14px sans-serif;color:#fff;background:#c00;padding:0 4px">${f.split(/[\\/]/).pop()}</b></div>`).join('')}</body>`);
await p.screenshot({ path: out, fullPage: true }); await b.close();
