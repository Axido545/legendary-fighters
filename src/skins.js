// Skins de la boutique et du pass : nouvelles couleurs et accessoires 3D posés sur les articulations.
// map : couleur d'origine -> nouvelle couleur ; acc : accessoires ; spark : petites particules.
import * as THREE from 'three';
import { bone, part, glow, spike, dang, finalize, sph, cyl, cone, box, tor } from './models.js';

export const RARITY = { rare: { n: 'Rare', c: '#2f9e5a' }, epique: { n: 'Épique', c: '#8a3fd0' }, legendaire: { n: 'Légendaire', c: '#e08a00' }, or: { n: 'Or', c: '#a8740a' } };
const FLAT = [Math.PI / 2, 0, 0], GOLD = '#ffc93c';

// ---------- accessoires communs ----------
function crown(b, y, r, z = 0, gem = '#e0243c') {
  part(b, cyl(r, r * 0.94, r * 0.5, 16), GOLD, [0, y, z]); part(b, tor(r, r * 0.1), '#fff0a0', [0, y - r * 0.22, z], FLAT);
  for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283, x = Math.sin(a) * r * 0.86, w = Math.cos(a) * r * 0.86; spike(b, GOLD, [x, y + r * 0.2, z + w], [Math.sin(a) * 0.25, 1, Math.cos(a) * 0.25], r * 0.62, r * 0.27, 5); part(b, sph(r * 0.13, 8, 6), i % 2 ? gem : '#5fd8ff', [Math.sin(a) * r * 1.02, y, z + Math.cos(a) * r * 1.02]); }
}
function cape(m, y, z, w, len, color, lining) {
  const b = bone(m.J.tor, [0, y, z]); b.rotation.x = 0.16;
  for (let i = -2; i <= 2; i++) { part(b, box(w / 4.4, len, 0.05, 0.02), i % 2 ? lining : color, [i * w / 5, -len / 2, Math.abs(i) * 0.05], [0, i * -0.16, i * 0.05]); }
  dang(m, b, 0.12, 0.5); return b;
}
function scarf(m, y, z, r, t, color, tip) {
  const b = bone(m.J.tor, [0, y, z]); part(b, tor(r, t), color, [0, 0, 0], FLAT, [1, 1, 1.1]);
  const e = bone(b, [r * 0.55, 0, -r * 0.8]); part(e, box(t * 2, r * 1.7, 0.06, 0.02), color, [0, -r * 0.8, 0]); part(e, box(t * 2.05, r * 0.25, 0.065, 0.02), tip, [0, -r * 1.45, 0]); dang(m, e, 0.25, 0.8); return [b, e];
}
function sword(b, x, tilt, grip) {
  const c = Math.cos(tilt), s = -Math.sin(tilt), at = l => [x + s * l, 0.35 + c * l, -0.42], r = [0, 0, tilt];
  part(b, box(0.08, 0.95, 0.06, 0.02), '#1b1722', at(-0.1), r); part(b, box(0.2, 0.04, 0.12, 0.01), GOLD, at(0.4), r); part(b, cyl(0.035, 0.035, 0.3, 8), grip, at(0.56), r); part(b, sph(0.05, 8, 6), GOLD, at(0.72));
}

const S = [
  // ---------- boutique ----------
  { id: 'noel', f: 'maitre', name: 'Papi Noël', rar: 'legendaire', price: 6000, desc: 'Sa hotte est pleine de cadeaux et de coups de bâton.', spark: ['#ffffff', '#d8f2ff'],
    map: { '#17736f': '#cf2430', '#f2b632': '#fff6ea', '#c8302b': '#2b1f22', '#efe6d2': '#b51d28', '#8f2320': '#fff6ea', '#e8bd5c': '#d8262f', '#a87427': '#ffffff', '#c4933c': '#b81d26', '#a9722f': '#e0303a' },
    acc(m) {
      const h = bone(m.J.hd); part(h, sph(0.15, 12, 9), '#ffffff', [0, 1.08, -0.18]);
      const b = bone(m.J.tor); part(b, sph(0.4, 16, 12), '#9a5b2c', [0, 0.36, -0.55], [0, 0, 0], [1.05, 1.15, 0.85]); part(b, tor(0.2, 0.05), '#f2c14a', [0, 0.8, -0.52], FLAT);
      part(b, box(0.26, 0.26, 0.26, 0.03), '#2f9e5a', [0.1, 0.94, -0.55], [0.2, 0.4, 0.2]); part(b, box(0.27, 0.06, 0.27, 0.01), '#ffd23e', [0.1, 0.94, -0.55], [0.2, 0.4, 0.2]); part(b, box(0.2, 0.2, 0.2, 0.03), '#3f86e0', [-0.16, 0.92, -0.5], [0, 0.2, -0.3]); part(b, box(0.05, 0.21, 0.21, 0.01), '#ffffff', [-0.16, 0.92, -0.5], [0, 0.2, -0.3]);
      return [h, b];
    } },
  { id: 'dragon', f: 'bebe', name: 'Bébé Dragon', rar: 'epique', price: 3000, desc: 'Il crache du feu. Enfin, surtout du lait.',
    map: { '#2f9bd8': '#3fae4a', '#ffd23e': '#ffe27a', '#fffaf0': '#2f8f3c', '#ff7a2f': '#2f8f3c', '#e23c35': '#ffcf4a', '#17141f': '#1d5f30' },
    acc(m) {
      const h = bone(m.J.hd), t = bone(m.J.tor), out = [h, t];
      for (const s of [1, -1]) { spike(h, '#fff0c9', [s * 0.27, 0.86, 0.3], [s * 0.5, 1, 0.25], 0.46, 0.11); part(h, tor(0.11, 0.03), '#ffcf4a', [s * 0.28, 0.88, 0.31], [Math.PI / 2, s * 0.4, 0]);
        const w = bone(t, [s * 0.16, 0.36, -0.3]); w.rotation.y = s * 0.45; for (const [a, l] of [[0.35, 0.72], [0.85, 0.68], [1.35, 0.52]]) spike(w, a > 1 ? '#2f8f3c' : '#56cf62', [0, 0, 0], [s * Math.sin(a), Math.cos(a), -0.1], l, 0.11, 4); dang(m, w, 0.2, 0.4, s); out.push(w); }
      let b = bone(m.J.hips, [0, 0, -0.26]); b.rotation.x = 1.15; out.push(b);
      for (let i = 0; i < 3; i++) { if (i) { b = bone(b, [0, -0.24, 0]); b.rotation.x = -0.25; } part(b, cyl(0.13 - i * 0.035, 0.095 - i * 0.035, 0.27, 9), '#3fae4a', [0, -0.12, 0]); spike(b, '#ffe27a', [0, -0.1, -0.08], [0, 0.3, -1], 0.17, 0.06, 4); dang(m, b, 0.2, 0.4, -i); }
      spike(b, '#ffcf4a', [0, -0.22, 0], [0, -1, 0], 0.22, 0.1, 4); return out;
    } },
  { id: 'rock', f: 'mamie', name: 'Mamie Rock', rar: 'epique', price: 3000, desc: 'Le volume à fond, et le bingo après le concert.',
    map: { '#7c4bb0': '#23202b', '#ffd45c': '#e0243c', '#e4dff2': '#ff4fb0', '#ff5c8d': '#35e0d0', '#1fb0a6': '#14121a', '#ff8f3c': '#ffffff', '#b9b0d0': '#c22a83' },
    acc(m) {
      const h = bone(m.J.hd), out = [h]; [[0.22, 0.42], [0.06, 0.6], [-0.12, 0.66], [-0.3, 0.52], [-0.42, 0.4]].forEach(([z, l], i) => spike(h, i % 2 ? '#35e0d0' : '#ff2f9c', [0, 0.74 - Math.abs(z) * 0.35, z], [0, 1, z * 1.1], l, 0.13, 5));
      for (const k of ['L', 'R']) { const b = bone(m.J['a' + k]), s = k === 'L' ? 1 : -1; out.push(b); for (const z of [-0.09, 0, 0.09]) spike(b, '#d9e2ec', [s * 0.05, 0.08, z], [s * 0.6, 1, z * 3], 0.16, 0.04, 5); }
      return out;
    } },
  { id: 'yeti', f: 'ogre', name: 'Grognak des neiges', rar: 'epique', price: 3000, desc: 'On a vu ses traces dans la neige. On a couru.', spark: ['#ffffff', '#bfe9ff'],
    map: { '#e2452f': '#e4f1fa', '#a92a20': '#7fb2d6', '#ee5a40': '#c6e0f2', '#2a1a2e': '#a9cfe8', '#f2a93b': '#3f6fb5', '#fff0c9': '#5b6f92', '#4a4350': '#8fdcff' },
    acc: m => scarf(m, 0.98, 0.06, 0.36, 0.11, '#d8262f', '#ffffff') },
  { id: 'shogun', f: 'poulpe', name: 'Poulpe Shogun', rar: 'legendaire', price: 6000, desc: 'Huit bras, deux sabres, un honneur immense.',
    map: { '#8e45c9': '#d43a34', '#c98cf0': '#ff9a7a', '#ffc2e2': '#ffe4c4', '#232a52': '#2a1c22', '#4a58a0': '#f2b632', '#ff3b5c': '#f2b632', '#5a2490': '#6e1414', '#d9e2ec': '#2a1c22' },
    acc(m) {
      const h = bone(m.J.hd), t = bone(m.J.tor), out = [h, t]; part(h, cyl(0.12, 0.12, 0.06, 14), GOLD, [0, 0.66, 0.5], [Math.PI / 2 - 0.1, 0, 0]); part(h, sph(0.06, 8, 6), '#e0243c', [0, 0.66, 0.53]);
      for (const s of [1, -1]) { part(h, cyl(0.05, 0.075, 0.34, 8), GOLD, [s * 0.2, 0.78, 0.49], [0, 0, s * -0.95]); spike(h, GOLD, [s * 0.33, 0.86, 0.49], [s * 0.35, 1, 0], 0.46, 0.052, 6); sword(t, s * -0.05, s * 0.6, '#e0243c'); }
      for (const k of ['L', 'R']) { const b = bone(m.J['a' + k]), s = k === 'L' ? 1 : -1; out.push(b); for (let i = 0; i < 3; i++) part(b, box(0.36, 0.09, 0.36, 0.03), i % 2 ? GOLD : '#8f1f22', [s * (0.03 + i * 0.03), 0.09 - i * 0.09, 0], [0, 0, s * -0.3]); }
      return out;
    } },
  { id: 'police', f: 'toaster', name: 'Toastator Police', rar: 'rare', price: 1500, desc: 'Tu as le droit de garder le silence. Et la confiture.',
    map: { '#25b7a4': '#2456c8', '#ffc93c': '#ffffff', '#e8372c': '#1b2333' },
    acc(m) {
      const h = bone(m.J.hd), t = bone(m.J.tor); for (const [s, c] of [[1, '#ff3b3b'], [-1, '#3fa0ff']]) { part(h, cyl(0.13, 0.14, 0.06, 12), '#1b2333', [s * 0.38, 0.76, 0]); glow(h, sph(0.12, 12, 9), c, [s * 0.38, 0.81, 0], [0, 0, 0], [1, 1.25, 1]); glow(h, sph(0.045, 8, 6), '#ffffff', [s * 0.38 - 0.04, 0.89, 0.08]); }
      part(t, cyl(0.1, 0.1, 0.04, 6), GOLD, [0.14, 0.37, 0.29], FLAT); part(t, sph(0.04, 8, 6), '#fff0a0', [0.14, 0.37, 0.32]); return [h, t];
    } },
  { id: 'bleu', f: 'feu', name: 'Feu Bleu', rar: 'rare', price: 1500, desc: 'Plus chaud que chaud. Demande à ton prof de chimie.', spark: ['#39c0ff', '#e4fbff'],
    map: { '#ff7a1e': '#1ea0ff', '#ffd23e': '#bdf4ff', '#ff9238': '#6fb4ff', '#ff6a2a': '#3f7bff', '#e06a1e': '#3f82d8', '#e8330f': '#1746d8', '#f0410f': '#1f5cf0', '#ff9a1e': '#39c0ff', '#ffe46a': '#e4fbff', '#7a1a0c': '#0f2a80', '#8f1200': '#0a2f9a', '#c8302b': '#5a2fc0', '#8f1f1a': '#3c1f8a', '#a8320f': '#1c3fa0', '#3b2229': '#1d2340', '#54303a': '#2c3560' } },
  { id: 'fraise', f: 'glace', name: 'Glace à la fraise', rar: 'epique', price: 3000, desc: 'Deux boules, une cerise, zéro pitié.', spark: ['#ffd0e2', '#ffffff'],
    map: { '#8fdcff': '#ff9ec4', '#3f9be0': '#e85a92', '#dff7ff': '#fff0f6', '#27408f': '#8a4b2a', '#c4efff': '#ffd0e2', '#8fc4ff': '#ff7aa8', '#4a86c8': '#b83a68', '#0f3f9a': '#7a1f40' },
    acc(m) {
      const h = bone(m.J.hd), t = bone(m.J.tor); part(h, sph(0.24, 14, 10), '#fff6ea', [0, 0.92, 0], [0, 0, 0], [1.1, 0.8, 1.1]); part(h, sph(0.17, 12, 9), '#e0142c', [0, 1.14, 0]); glow(h, sph(0.035, 8, 6), '#ffffff', [0.06, 1.2, 0.13]); part(h, cyl(0.016, 0.016, 0.26, 6), '#4a7a2a', [0.05, 1.37, 0], [0, 0, -0.35]);
      for (const a of [0.35, 0.6]) part(h, cyl(0.05, 0.05, 0.62, 8), a > 0.5 ? '#c98a44' : '#e2a85c', [-0.32 - (a - 0.35) * 0.5, 1.02, -0.12], [0, 0, a]);
      const C = ['#ffd23e', '#5fd8ff', '#7de06a', '#8a4bd0']; for (let i = 0; i < 12; i++) { const a = -1.1 + (i % 6) * 0.44, y = 0.24 + (i % 4) * 0.12; part(t, box(0.1, 0.035, 0.035, 0.012), C[i % 4], [Math.sin(a) * 0.5, y, Math.cos(a) * 0.45], [0, a, i]); }
      return [h, t];
    } },
  { id: 'choco', f: 'eclair', name: 'Éclair au chocolat', rar: 'rare', price: 1500, desc: 'La pâtisserie la plus rapide du monde. Attrape-la !', spark: ['#fff0d0', '#a8642e'],
    map: { '#4a35a8': '#6b3a1e', '#32227a': '#4a2512', '#ffd91e': '#ffe9bf', '#ffb300': '#e0b878', '#ffc400': '#6b3a1e', '#e0a000': '#6b3a1e', '#3a1fa0': '#3a1c0c' },
    acc(m) { const h = bone(m.J.hd); [[0.27, 0.8], [0.21, 0.95], [0.14, 1.08]].forEach(([r, y], i) => part(h, tor(r * 0.7, r * 0.5), i % 2 ? '#fff0d8' : '#fffaf0', [0, y, 0], FLAT)); spike(h, '#fffaf0', [0, 1.1, 0], [0.15, 1, 0], 0.24, 0.1); part(h, box(0.09, 0.3, 0.05, 0.02), '#4a2512', [0.2, 1.05, 0.05], [0, 0.3, -0.5]); return [h]; } },
  { id: 'fantome', f: 'pirate', name: 'Boulet Fantôme', rar: 'legendaire', price: 6000, desc: 'Il hante les sept mers et parfois ton frigo.', spark: ['#7dffcf', '#d8fff0'],
    map: { '#c9352c': '#1f7a70', '#8f1f22': '#12504c', '#ffc93c': '#7dffcf', '#f0b388': '#a8ffd9', '#e88a66': '#6fe8b8', '#2a1a22': '#d8fff0', '#2c1f33': '#0f3a3c', '#a8713f': '#4f7a74', '#6b4023': '#35544f', '#33506e': '#1c4a4c', '#3a2228': '#123034', '#54323a': '#1c4a4c', '#b8604a': '#3fae8a', '#ffd9d0': '#7dffcf', '#1c1418': '#0a2426' },
    acc(m) {
      const b = bone(m.J.hL, [0, -0.05, 0]), t = bone(m.J.tor); part(b, tor(0.09, 0.016), '#0f3a3c', [0, -0.09, 0]); part(b, cyl(0.06, 0.13, 0.08, 8), '#0f3a3c', [0, -0.2, 0]); glow(b, cyl(0.09, 0.09, 0.2, 8), '#aaffdf', [0, -0.33, 0]); for (let i = 0; i < 4; i++) part(b, box(0.025, 0.2, 0.025, 0.005), '#0f3a3c', [Math.sin(i * 1.571) * 0.1, -0.33, Math.cos(i * 1.571) * 0.1]); part(b, cyl(0.13, 0.13, 0.05, 8), '#0f3a3c', [0, -0.45, 0]); dang(m, b, 0.2, 0.6);
      for (const [x, y, z, r] of [[0.62, 1.15, -0.2, 0.1], [-0.66, 0.95, -0.25, 0.08], [0.1, 0.5, -0.75, 0.12]]) { glow(t, sph(r, 10, 8), '#aaffdf', [x, y, z]); glow(t, cone(r * 0.9, r * 2.4, 8), '#7dffcf', [x, y + r * 1.1, z]); } return [b, t];
    } },
  { id: 'roi', f: 'requin', name: 'Requin Roi', rar: 'legendaire', price: 6000, desc: 'Le roi de l’océan. Il règne à coups de marteau en or.',
    map: { '#3f86c9': '#6a48c8', '#2b5f9c': '#43298f', '#ff6a3e': '#ffc93c', '#7d8796': '#ffc22e', '#aab6c4': '#fff0a0', '#1f4a7e': '#2c1866' },
    acc(m) { const h = bone(m.J.hd), t = bone(m.J.tor); crown(h, 0.82, 0.3); part(t, tor(0.34, 0.1), '#fffaf0', [0, 0.72, -0.03], FLAT); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; part(t, sph(0.03, 6, 5), '#2a1a22', [Math.sin(a) * 0.4, 0.78, Math.cos(a) * 0.4 - 0.03]); } return [h, t, cape(m, 0.72, -0.4, 1.05, 1.15, '#c8232c', '#a81a24')]; } },
  { id: 'alien', f: 'cosmo', name: 'Cosmo Alien', rar: 'epique', price: 3000, desc: 'Elle vient en paix. Sauf entre deux gongs.', spark: ['#7fe04a', '#3fe0a0'],
    map: { '#c98a5e': '#7fe04a', '#a86a42': '#5ab82e', '#ff5cc8': '#b04aff', '#f4f2f8': '#322a4c', '#b9b6cc': '#5a4f80', '#ff7a3e': '#3fe0a0', '#33307a': '#150f28', '#b82a8a': '#3a7a1c', '#8a4a34': '#2f6a18' },
    acc(m) {
      const h = bone(m.J.hd), u = bone(m.J.hd, [0, 1.36, 0]); part(h, sph(0.105, 12, 9), '#15240c', [0, 0.6, 0.35], [0, 0, 0], [1, 1.1, 0.6]); glow(h, sph(0.092, 12, 9), '#ffffff', [0, 0.6, 0.365], [0, 0, 0], [1, 1.1, 0.6]); glow(h, sph(0.05, 10, 8), '#2a1a5e', [0, 0.6, 0.41], [0, 0, 0], [1, 1.2, 0.6]);
      part(u, sph(0.34, 18, 10), '#8f9ab4', [0, 0, 0], [0, 0, 0], [1, 0.26, 1]); part(u, tor(0.3, 0.04), '#5a4f80', [0, 0, 0], FLAT); glow(u, sph(0.16, 12, 9), '#8affc8', [0, 0.07, 0], [0, 0, 0], [1, 0.9, 1]); for (let i = 0; i < 6; i++) glow(u, sph(0.035, 6, 5), i % 2 ? '#ffe23e' : '#ff5cc8', [Math.sin(i * 1.047) * 0.29, -0.05, Math.cos(i * 1.047) * 0.29]); dang(m, u, 0.12, 0.4); return [h, u];
    } },
  { id: 'champion', f: 'ali', name: 'Ali Champion', rar: 'legendaire', price: 6000, desc: 'La couronne, la médaille et les claquettes de gala.',
    map: { '#17357c': '#1b1824', '#0f2558': '#0f0d15', '#e0243c': '#f2c14a', '#12306e': '#1b1824', '#3f6fd0': '#f2c14a' },
    acc(m) { const h = bone(m.J.hd), t = bone(m.J.tor), d = bone(m.J.tor, [0, 0.52, 0.27]); crown(h, 0.98, 0.25); for (const s of [1, -1]) part(t, box(0.06, 0.3, 0.03, 0.01), '#3f7be8', [s * 0.07, 0.42, 0.33], [-0.1, 0, s * -0.42]); part(d, cyl(0.105, 0.105, 0.035, 16), GOLD, [0, -0.27, 0.09], FLAT); part(d, cyl(0.06, 0.06, 0.045, 12), '#fff0a0', [0, -0.27, 0.09], FLAT); dang(m, d, 0.08, 0.3); return [h, t, d]; } },
  // ---------- exclusifs au pass ----------
  { id: 'ninja', f: 'maitre', name: 'Papi Ninja', rar: 'epique', pass: 1, desc: 'Il disparaît dans la fumée. Puis il tousse.',
    map: { '#17736f': '#262532', '#f2b632': '#d8262f', '#c8302b': '#d8262f', '#efe6d2': '#34323f', '#8f2320': '#d8262f', '#e8bd5c': '#3a3846', '#a87427': '#d8262f', '#c4933c': '#2b2a36', '#a9722f': '#1b1a24' },
    acc(m) { const t = bone(m.J.tor); sword(t, -0.05, 0.6, '#d8262f'); sword(t, 0.05, -0.6, '#d8262f'); return [t, ...scarf(m, 0.64, 0, 0.2, 0.08, '#d8262f', '#ffffff')]; } },
  { id: 'super', f: 'mamie', name: 'Super Mamie', rar: 'legendaire', pass: 25, desc: 'Plus rapide qu’une soupe qui refroidit.', spark: ['#ffd23e', '#ffffff'],
    map: { '#7c4bb0': '#2456c8', '#ffd45c': '#e0243c', '#ff5c8d': '#ffd23e', '#1fb0a6': '#e0243c', '#ff8f3c': '#ffffff' },
    acc(m) { const t = bone(m.J.tor); part(t, cyl(0.15, 0.15, 0.05, 5), '#ffd23e', [0, 0.32, 0.38], [Math.PI / 2 - 0.12, Math.PI, 0]); for (const [x, r, l] of [[-0.06, 0, 0.13], [0.06, 0, 0.13], [-0.028, 0.6, 0.09], [0.028, -0.6, 0.09]]) part(t, box(0.026, l, 0.03, 0.006), '#e0243c', [x, 0.33 - (l < 0.1 ? -0.01 : 0), 0.415], [-0.12, 0, r]); return [t, cape(m, 0.55, -0.28, 0.85, 0.95, '#e0243c', '#b81a2e')]; } },
  { id: 'soleil', f: 'bebe', name: 'Sun Roku Soleil', rar: 'legendaire', pass: 50, desc: 'La puissance du soleil, l’heure de la sieste en moins.', spark: ['#ffe14a', '#ffffff'],
    map: { '#17141f': '#ffd83a', '#2f9bd8': '#ff7a1e', '#ffd23e': '#fff3b0', '#ff7a2f': '#d8262f', '#e23c35': '#ffd83a', '#fffaf0': '#fff3c8' },
    acc(m) {
      const h = bone(m.J.hd, [0, 0.55, -0.62]); glow(h, tor(0.92, 0.05, Math.PI * 2, 28), '#ffd83a'); glow(h, tor(0.8, 0.02, Math.PI * 2, 28), '#fff6c0');
      for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, g = cone(0.1, i % 2 ? 0.26 : 0.42, 4); g.translate(0, i % 2 ? 0.13 : 0.21, 0); glow(h, g, i % 2 ? '#ffb01e' : '#ffe14a', [Math.sin(a) * 0.98, Math.cos(a) * 0.98, 0], [0, 0, -a], [1, 1, 0.5]); } return [h];
    } },
];
export const SKINS = Object.fromEntries(S.map(s => [s.id, s]));
export const SHOP = S.filter(s => s.price), PASS_SKINS = S.filter(s => s.pass);
export const skinsOf = f => S.filter(s => s.f === f);

// construit les accessoires d'un skin la première fois qu'il est porté ; renvoie les articulations à montrer ou cacher
export function buildAcc(m, id, mat) {
  const roots = SKINS[id].acc?.(m) || []; for (const b of roots) if (b.userData.parts) finalize(b, mat, true, false); return roots;
}
