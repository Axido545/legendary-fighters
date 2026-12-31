// Bruitages synthétisés avec Web Audio et lecture des musiques (aucun fichier son).
import { songBuffer } from './music.js';
let ctx, out, noiseBuf, muted = false, musicOn = true, song = null, cur = null;
try { muted = localStorage.getItem('lf-muted') === '1'; musicOn = localStorage.getItem('lf-music') !== '0'; } catch { /* stockage indisponible */ }

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ctx = new AC(); const comp = ctx.createDynamicsCompressor(); out = ctx.createGain(); out.gain.value = muted ? 0 : 0.5; out.connect(comp).connect(ctx.destination);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  document.addEventListener('visibilitychange', () => { if (document.hidden) ctx.suspend().catch(() => {}); else ctx.resume().catch(() => {}); }); playSong();
}
// ---------- musique : une boucle à la fois, avec fondu entre les deux thèmes ----------
function fade() { if (!cur) return; const { s, g } = cur, t = ctx.currentTime; cur = null; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.25); s.stop(t + 1.6); }
async function playSong() {
  if (!ctx) return; const want = musicOn ? song : null; if (cur?.name === want) return; if (!want) { fade(); return; }
  let r; try { r = await songBuffer(ctx, want); } catch (e) { console.warn('Musique indisponible', e); return; }
  if ((musicOn ? song : null) !== want || cur?.name === want) return; fade();
  const s = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime; s.buffer = r; s.loop = true; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(want === 'menu' ? 1.2 : 0.95, t + 0.5); s.connect(g).connect(out); s.start(t); cur = { name: want, s, g };
}
export function setSong(name) { song = name; playSong(); }
export const isMusicOn = () => musicOn;
export function setMusicOn(v) { musicOn = v; try { localStorage.setItem('lf-music', v ? '1' : '0'); } catch { /* idem */ } playSong(); }
export const isMuted = () => muted;
export function toggleMute() { muted = !muted; if (out) out.gain.value = muted ? 0 : 0.5; try { localStorage.setItem('lf-muted', muted ? '1' : '0'); } catch { /* idem */ } return muted; }

function tone(type, f0, f1, dur, vol = 0.3, delay = 0, vib = 0) {
  const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type;
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  if (vib) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 9; lg.gain.value = vib; l.connect(lg).connect(o.frequency); l.start(t); l.stop(t + dur); }
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, f0, f1, vol = 0.3, q = 1, delay = 0, type = 'bandpass') {
  const t = ctx.currentTime + delay, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; s.loop = true;
  f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
}
const r = (a, b) => a + Math.random() * (b - a);
const S = {
  swing: () => noise(0.16, r(500, 800), r(1800, 2600), 0.16, 1.4),
  hit: () => { tone('sine', r(170, 210), 55, 0.16, 0.7); noise(0.09, 2400, 700, 0.5, 0.7); },
  heavy: () => { tone('sine', 150, 34, 0.34, 0.95); tone('square', 95, 40, 0.14, 0.2); noise(0.2, 1700, 200, 0.6, 0.6); },
  slap: () => { noise(0.07, 3200, 1500, 0.8, 0.8); tone('triangle', 420, 120, 0.09, 0.4); },
  clang: () => { for (const f of [523, 811, 1290]) tone('triangle', f, f * 0.98, 0.35, 0.16); noise(0.07, 4000, 2000, 0.3); },
  jump: () => tone('triangle', 260, 560, 0.15, 0.22),
  dodge: () => { noise(0.22, 900, 3600, 0.24, 2); },
  shoot: () => { tone('sawtooth', 220, 900, 0.22, 0.18); tone('sine', 700, 180, 0.35, 0.3); },
  toast: () => { tone('square', 880, 880, 0.05, 0.15); tone('sine', 1320, 1320, 0.4, 0.3, 0.05); },
  ink: () => { tone('sine', 240, 70, 0.25, 0.5, 0, 30); noise(0.2, 500, 200, 0.4, 3); },
  boom: () => { tone('sine', 120, 26, 0.75, 1); noise(0.7, 900, 60, 0.8, 0.5, 0, 'lowpass'); },
  charge: () => { tone('sawtooth', 90, 640, 0.95, 0.14); tone('sine', 180, 1280, 0.95, 0.2); },
  dragon: () => { tone('sawtooth', 70, 210, 1.1, 0.35, 0, 24); noise(1.1, 300, 1100, 0.45, 2); },
  cry: () => { for (let i = 0; i < 3; i++) tone('sawtooth', 640, 440, 0.3, 0.2, i * 0.32, 45); },
  laser: () => { tone('sawtooth', 320, 300, 1.8, 0.2, 0, 60); tone('square', 80, 76, 1.8, 0.14); },
  ko: () => { gong(0.8, 98); },
  gong: () => gong(1, 130),
  ui: () => tone('triangle', 620, 930, 0.08, 0.25),
  swap: () => { tone('triangle', 500, 760, 0.08, 0.25); tone('triangle', 760, 1140, 0.1, 0.25, 0.07); },
  ready: () => { [660, 880, 1175].forEach((f, i) => tone('triangle', f, f, 0.16, 0.2, i * 0.07)); },
  win: () => { [392, 523, 659, 784, 1046].forEach((f, i) => tone('triangle', f, f, 0.35, 0.28, i * 0.12)); },
  zap: () => { noise(0.22, 5200, 900, 0.6, 0.8); tone('sawtooth', 1400, 90, 0.2, 0.28); tone('sine', 110, 34, 0.35, 0.6); },
  shatter: () => { for (let i = 0; i < 5; i++) tone('triangle', r(1700, 3600), r(1200, 2000), 0.13, 0.15, i * 0.03); noise(0.14, 5200, 2600, 0.35, 0.9); },
  coins: () => { for (let i = 0; i < 9; i++) tone('triangle', r(1500, 2500), r(1500, 2500), 0.12, 0.16, i * 0.07); },
  rattle: () => { for (let i = 0; i < 4; i++) { noise(0.06, 900, 400, 0.35, 1.2, i * 0.12); tone('triangle', 190, 120, 0.06, 0.25, i * 0.12); } },
  jackpot: () => { [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => tone('triangle', f, f, 0.4, 0.26, i * 0.09)); },
  prestige: () => { tone('sine', 130, 30, 0.8, 0.9); noise(0.5, 3000, 300, 0.5, 0.6); [392, 523, 659, 784, 1046, 1318].forEach((f, i) => { tone('triangle', f, f, 0.45, 0.26, 0.05 + i * 0.08); tone('triangle', f * 2, f * 2, 0.3, 0.08, 0.05 + i * 0.08); }); for (const f of [523, 659, 784, 1046]) tone('triangle', f, f, 1.3, 0.16, 0.6); },
  lose: () => { [392, 349, 294, 220].forEach((f, i) => tone('triangle', f, f * 0.97, 0.45, 0.28, i * 0.2)); },
};
function gong(v, f) { for (const [k, a, d] of [[1, 0.5, 2.4], [1.48, 0.3, 1.9], [2.09, 0.24, 1.5], [2.74, 0.16, 1.1], [3.9, 0.1, 0.8]]) tone('sine', f * k, f * k * 0.985, d, a * v); noise(0.25, 1200, 300, 0.35 * v, 0.7); }
const last = {};
export function sfx(name) {
  if (!ctx || muted || ctx.state !== 'running') return;
  const n = performance.now(); if (n - (last[name] || 0) < 45) return; last[name] = n; S[name]();
}
