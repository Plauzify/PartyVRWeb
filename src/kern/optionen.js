// Einstellungen des Spielers, im Browser gespeichert
const KEY = 'gummibande';
export const O = Object.assign({ name: '', who: 0, comfort: true, turn: 'stufen', schwarzblut: false, music: 0.5, sound: 0.9, voice: 1, mic: true, hand: 'rechts', shadows: true }, (() => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } })());
export function save() { try { localStorage.setItem(KEY, JSON.stringify(O)); } catch { /* privater Modus */ } }
