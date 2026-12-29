// Voicechat: Jede Brille ruft jede andere direkt an. Die Stimmen kommen im Raum von dort, wo die Figur steht.
import { audio, output, panner, move } from '../kern/ton.js';
import { O } from '../kern/optionen.js';
import { W } from '../kern/welt.js';

class Voice {
  constructor() { this.mic = null; this.calls = new Map(); this.muted = !O.mic; this.state = 'aus'; this.mutedPeers = new Set(); this.near = 5; this.pending = null; this.recht = null; this._recht(); }
  /** Hat der Browser das Mikrofon schon erlaubt? 'granted', 'prompt', 'denied' oder null (sagt er nicht) */
  async _recht() { try { const r = await navigator.permissions.query({ name: 'microphone' }); this.recht = r.state; r.onchange = () => { this.recht = r.state; }; } catch { /* unbekannt */ } }
  /** Mikrofon holen. Muss aus einem Klick kommen, der Browser fragt nach. In VR nie fragen: Solange die Frage offen ist, gibt die Brille keine Controller frei. */
  async open() {
    if (this.mic) return true; if (W.renderer?.xr.isPresenting && this.recht !== 'granted') return false; if (this.pending) return this.pending;
    this.pending = (async () => { try { this.mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } }); this.state = 'an'; this.recht = 'granted'; this.mute(this.muted); this._meter(); this._nachreichen(); return true; } catch (e) { this.state = e.name === 'NotAllowedError' ? 'verboten' : 'fehlt'; return false; } finally { this.pending = null; } })(); return this.pending;
  }
  /** Mikrofon kam erst nach dem Anruf (oder neu nach dem Aufwachen der Brille): stummen Ersatz in laufenden Gesprächen austauschen */
  _nachreichen() {
    const t = this.mic.getAudioTracks()[0]; if (!t) return; t.onended = () => { this.mic = null; this.an = null; this.state = 'aus'; if (!this.muted) this.open(); };
    for (const v of this.calls.values()) this._tausch(v.c, t);
  }
  _tausch(c, t) { const s = c.peerConnection?.getSenders().find(s => s.track?.kind === 'audio' || !s.track); if (s && s.track !== t) s.replaceTrack(t).catch(() => {}); }
  mute(m) { this.muted = m; O.mic = !m; if (this.mic) for (const t of this.mic.getAudioTracks()) t.enabled = !m; }
  _meter() { const c = audio(); if (!c || this.an) return; this.an = c.createAnalyser(); this.an.fftSize = 512; c.createMediaStreamSource(this.mic).connect(this.an); this.buf = new Float32Array(512); }
  _rms(an) { an.getFloatTimeDomainData(this.buf ??= new Float32Array(512)); let s = 0; for (const v of this.buf) s += v * v; return Math.min(1, Math.max(0, Math.sqrt(s / this.buf.length) * 9 - 0.06)); }
  myLevel() { return this.an && !this.muted ? this._rms(this.an) : 0; }
  attach(peer, net) { this.peer = peer; this.net = net; peer.on('call', c => { if (!net.isHost && !net.active) return; c.answer(this.mic ?? this._silence()); this._take(c); }); }
  /** Ohne Mikrofon trotzdem hören: stummen Strom schicken */
  _silence() { const c = audio(); return c.createMediaStreamDestination().stream; }
  call(id) { if (!this.peer || this.calls.has(id)) return; const c = this.peer.call(id, this.mic ?? this._silence()); if (c) this._take(c); }
  _take(c) {
    this.calls.get(c.peer)?.c.close(); const v = { c, level: 0 }; this.calls.set(c.peer, v); if (this.mic) this._tausch(c, this.mic.getAudioTracks()[0]);
    c.on('stream', s => { if (v.src) return; const x = audio(); // Chrome liefert ferne Ströme nur an Web Audio, wenn sie auch an einem Audio-Element hängen.
      v.el = new Audio(); v.el.muted = true; v.el.srcObject = s; v.el.play().catch(() => {}); v.src = x.createMediaStreamSource(s); v.an = x.createAnalyser(); v.an.fftSize = 512; v.gain = x.createGain(); v.pan = panner({ x: 0, y: 1.5, z: -1 }, this.near, 0.6); v.src.connect(v.an); v.src.connect(v.gain); v.gain.connect(v.pan); v.pan.connect(output()); });
    c.on('close', () => { if (this.calls.get(c.peer) === v) this.drop(c.peer); }); c.on('error', () => {});
  }
  /** Jedes Bild: Ort des Sprechers setzen, Lautstärke für den Mund liefern */
  place(id, pos) { const v = this.calls.get(id); if (!v?.pan) return 0; if (pos) move(v.pan, pos); v.gain.gain.value = this.mutedPeers.has(id) ? 0 : O.voice * 1.6; v.level = this._rms(v.an); return v.level; }
  toggle(id) { if (!this.mutedPeers.delete(id)) this.mutedPeers.add(id); }
  connected(id) { return !!this.calls.get(id)?.src; }
  drop(id) { const v = this.calls.get(id); if (!v) return; this.calls.delete(id); try { v.c.close(); } catch { /* schon zu */ } v.src?.disconnect(); v.gain?.disconnect(); v.pan?.disconnect(); if (v.el) v.el.srcObject = null; }
  stop() { for (const id of [...this.calls.keys()]) this.drop(id); this.peer = null; }
}
export const voice = new Voice();
