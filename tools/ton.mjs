// Wandelt die Töne des Godot-Projekts in kleine MP3-Dateien: node tools/ton.mjs [Quellordner]
import fs from 'node:fs';
import path from 'node:path';
import { Mp3Encoder } from '@breezystack/lamejs';
const root = path.resolve(import.meta.dirname, '..'), src = process.argv[2] ?? path.join(root, '../audio'), out = path.join(root, 'assets/ton');
fs.mkdirSync(out, { recursive: true });
const takt = JSON.parse(fs.readFileSync(path.join(src, 'takt.json')));
for (const f of fs.readdirSync(src).filter(f => f.endsWith('.wav'))) {
  const b = fs.readFileSync(path.join(src, f)), sr = b.readUInt32LE(24); let o = 12; while (b.toString('latin1', o, o + 4) !== 'data') o += 8 + b.readUInt32LE(o + 4);
  const n = b.readUInt32LE(o + 4) >> 1, s = new Int16Array(n); for (let i = 0; i < n; i++) s[i] = b.readInt16LE(o + 8 + i * 2);
  const e = new Mp3Encoder(1, sr, f.startsWith('musik') ? 64 : 56), parts = []; for (let i = 0; i < n; i += 1152) parts.push(Buffer.from(e.encodeBuffer(s.subarray(i, i + 1152)))); parts.push(Buffer.from(e.flush()));
  fs.writeFileSync(path.join(out, f.replace('.wav', '.mp3')), Buffer.concat(parts));
}
// Der Encoder stellt Stille voran. Damit Schleifen auf den Schlag passen, steht der Start mit in der Taktliste.
for (const k of Object.values(takt)) k.start = 1105 / 22050;
fs.writeFileSync(path.join(out, 'takt.json'), JSON.stringify(takt));
