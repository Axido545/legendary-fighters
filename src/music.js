// Musiques originales du jeu, composées ici et calculées une seule fois sur l'appareil, puis jouées en boucle.
const hz = m => 440 * 2 ** ((m - 69) / 12), RATE = 32000;
const N = { L: 64, M: 67, a: 69, c: 72, d: 74, e: 76, g: 79, A: 81, C: 84, D: 86, E: 88 }; // gamme pentatonique
const CH = { Am: [45, [57, 60, 64]], F: [41, [57, 60, 65]], G: [43, [55, 59, 62]], C: [48, [55, 60, 64]], Dm: [38, [57, 62, 65]] };
// une lettre = une croche, « . » tient la note, « - » fait silence
const SONGS = {
  fight: {
    bpm: 138, chords: ['Am', 'Am', 'F', 'G', 'Am', 'C', 'Dm', 'Am', 'F', 'Am', 'C', 'G', 'Am', 'C', 'F', 'G'],
    tune: ['a.cde.dc', 'a...M.a.', 'c.degA.g', 'e...d.--', 'a.cde.gA', 'A...g.e.', 'd.edc.d.', 'a.....--', 'A.A.gAC.', 'A..ge...', 'g.g.egA.', 'g..ed...', 'c.deg.ed', 'e.gAC.A.', 'g.e.d.c.', 'd.d.e.--'],
  },
  menu: {
    bpm: 98, soft: true, chords: ['C', 'Am', 'F', 'G', 'C', 'Am', 'Dm', 'G', 'F', 'G', 'Am', 'Am', 'F', 'G', 'C', 'C'],
    tune: ['e.g.A...', 'g.e.c...', 'd.e.c.a.', 'd.....--', 'e.g.A.C.', 'A.g.e...', 'd.e.g.e.', 'd.....--', 'A...g.A.', 'g...d...', 'c.d.e.g.', 'e.....--', 'A.g.e.d.', 'e.d.c.a.', 'c.....--', '--g.e.d.'],
  },
};
// Synthèse directe dans un tableau d'échantillons, par petits paquets pour ne pas figer l'image.
// Tout s'écrit « en rond » (modulo la longueur) : la fin d'une note déborde sur le début, la boucle est sans couture.
export async function compose(name, pause = () => new Promise(r => setTimeout(r))) {
  const S = SONGS[name], beat = 60 / S.bpm, e8 = beat / 2, bar = beat * 4, n = Math.round(bar * S.chords.length * RATE), l = new Float32Array(n), r = new Float32Array(n), send = new Float32Array(n), J = [];
  const note = (t, m, d, v, type, cut, atk = 0.006, pan = 0, echo = 0, det = 0) => J.push(() => {
    const N = Math.floor(d * RATE), dp = hz(m + det) / RATE, a = Math.max(1, Math.floor(atk * RATE)), fall = 1e-3 ** (1 / N), shut = 0.35 ** (1 / N), gl = Math.cos((pan + 1) * Math.PI / 4), gr = Math.sin((pan + 1) * Math.PI / 4);
    let p = 0, y1 = 0, y2 = 0, env = v, c = Math.min(0.9, 6.283 * cut / RATE), k = Math.floor(t * RATE) % n;
    const blep = x => x < dp ? (x /= dp, x + x - x * x - 1) : x > 1 - dp ? (x = (x - 1) / dp, x * x + x + x + 1) : 0; // adoucit les angles de l'onde
    for (let i = 0; i < N; i++) {
      let x; if (type === 'saw') x = 2 * p - 1 - blep(p); else if (type === 'square') { const q = (p + 0.5) % 1; x = (p < 0.5 ? 1 : -1) + blep(p) - blep(q); } else if (type === 'sine') x = Math.sin(p * 6.28318); else x = 4 * Math.abs(p - 0.5) - 1;
      if ((p += dp) >= 1) p -= 1; y1 += (x - y1) * c; y2 += (y1 - y2) * c; c *= shut; env *= fall; const o = y2 * env * (i < a ? i / a : 1) * Math.min(1, (N - i) / 200);
      l[k] += o * gl; r[k] += o * gr; if (echo) send[k] += o * echo; if (++k === n) k = 0;
    }
  });
  const drum = (t, f0, f1, d, v) => J.push(() => { const N = Math.floor(d * RATE), fall = 1e-3 ** (1 / N), g = (f1 / f0) ** (1 / (N * 0.6)); let f = f0, p = 0, env = v, k = Math.floor(t * RATE) % n; for (let i = 0; i < N; i++) { p += f / RATE; if (f > f1) f *= g; env *= fall; const o = Math.sin(p * 6.28318) * env * Math.min(1, i / 40); l[k] += o; r[k] += o; if (++k === n) k = 0; } });
  // souffle filtré : « high » garde l'aigu (cymbales), sinon le médium (caisse claire)
  const hiss = (t, d, v, high) => J.push(() => { const N = Math.floor(d * RATE), fall = 1e-3 ** (1 / N); let env = v, a = 0, b = 0, k = Math.floor(t * RATE) % n; for (let i = 0; i < N; i++) { const x = Math.random() * 2 - 1; a += (x - a) * (high ? 0.7 : 0.4); b += (a - b) * (high ? 0.6 : 0.12); env *= fall; const o = (high ? x - b : a - b) * env; l[k] += o; r[k] += o * 0.9; if (++k === n) k = 0; } });
  S.chords.forEach((ch2, b) => {
    const t0 = b * bar, [root, tri] = CH[ch2], T = S.tune[b];
    for (let i = 0; i < 8; i++) {
      const t = t0 + i * e8, ch = T[i];
      if (N[ch]) { let q = 1; while (T[i + q] === '.') q++; const d = Math.min(1.5, q * e8 + 0.16); note(t, N[ch], d, S.soft ? 0.34 : 0.3, S.soft ? 'tri' : 'saw', S.soft ? 5000 : 5200, 0.006, 0.15, 0.4); note(t, N[ch], d * 0.8, S.soft ? 0.14 : 0.11, S.soft ? 'sine' : 'square', 3600, 0.006, -0.25, 0.2, 0.07); if (!S.soft && b > 7) note(t, N[ch] - 12, d * 0.8, 0.14, 'tri', 3000); }
      if (S.soft) { note(t, tri[[0, 1, 2, 1, 0, 1, 2, 1][i]], 0.5, 0.12, 'tri', 3000, 0.01, i % 2 ? 0.45 : -0.45); if (i === 0 || i === 5) note(t, root, i ? e8 * 3 : beat * 2.2, 0.42, 'tri', 1500); if (i % 2) hiss(t, 0.05, 0.05, true); if (i === 0) drum(t, 95, 45, 0.3, 0.45); if (i === 4) hiss(t, 0.1, 0.14, false); }
      else {
        note(t, root + (i % 4 === 3 ? 12 : 0), e8 * 0.98, 0.42, 'saw', 1300); note(t, tri[i % 3] + 12, 0.15, 0.08, 'square', 4000, 0.004, i % 2 ? 0.6 : -0.6); note(t + e8 / 2, tri[(i + 1) % 3] + 12, 0.13, 0.06, 'square', 4000, 0.004, i % 2 ? -0.6 : 0.6);
        if (i === 0 || i === 4 || i === 3 && b % 2 || i === 6 && b % 4 === 3) drum(t, 150, 42, 0.26, 0.8); if (i === 2 || i === 6) { hiss(t, 0.17, 0.6, false); drum(t, 210, 130, 0.1, 0.3); } hiss(t, i % 2 ? 0.08 : 0.04, 0.1, true);
        if (b % 8 === 7 && i > 3) { drum(t, 190 - i * 14, 70, 0.22, 0.55); drum(t + e8 / 2, 180 - i * 14, 65, 0.2, 0.42); } if (i === 0 && b % 8 === 0) hiss(t, 1.1, 0.24, true); // roulement et cymbale
      }
    }
    if (S.soft) for (const m of tri) note(t0, m, bar * 1.05, 0.06, 'saw', 1500, 0.4);
  });
  let mark = performance.now(); const rest = async () => { if (performance.now() - mark > 5) { await pause(); mark = performance.now(); } };
  for (const j of J) { j(); await rest(); }
  const D = Math.round(e8 * 1.5 * RATE), wet = new Float32Array(n); // écho : deux tours pour que la fin rejoigne le début
  for (let lap = 0; lap < 2; lap++) for (let k = 0; k < n; k++) { const q = k < D ? k - D + n : k - D; wet[k] = send[q] + wet[q] * 0.35; if (!(k % 60000)) await rest(); }
  for (let k = 0; k < n; k++) { l[k] = Math.tanh((l[k] + wet[k] * 0.8) * 0.95); r[k] = Math.tanh((r[k] + wet[k] * 0.55) * 0.95); if (!(k % 60000)) await rest(); }
  return { l, r, n, rate: RATE };
}
const cache = {};
export const songBuffer = (ctx, name) => cache[name] ||= compose(name).then(({ l, r, n, rate }) => { const b = ctx.createBuffer(2, n, rate); b.getChannelData(0).set(l); b.getChannelData(1).set(r); return b; }).catch(e => { delete cache[name]; throw e; });
