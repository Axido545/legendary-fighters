// Skins de la boutique et du pass : nouvelles couleurs et accessoires 3D posés sur les articulations.
// map : couleur d'origine -> nouvelle couleur ; acc : accessoires ; spark : petites particules.
import * as THREE from 'three';
import { firstSkins } from './first.js';
import { bone, part, glow, spike, dang, finalize, sph, cyl, cone, box, tor } from './models.js';

export const RARITY = { rare: { n: 'Rare', c: '#2f9e5a' }, epique: { n: 'Épique', c: '#8a3fd0' }, legendaire: { n: 'Légendaire', c: '#e08a00' }, mythique: { n: 'Mythique', c: '#d1122f' }, divin: { n: 'Divin', c: '#1f5fd0' }, exclusif: { n: 'Exclusif', c: '#a3186e' }, or: { n: 'Or', c: '#a8740a' } };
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

// soleil de lumière dans le dos des skins suprêmes
function sun(m, y, z, r, c1, c2) {
  const o = bone(m.J.tor, [0, y, z]); glow(o, tor(r, 0.045, Math.PI * 2, 30), c1); glow(o, tor(r * 0.8, 0.02, Math.PI * 2, 28), '#ffffff');
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, l = r * (i % 2 ? 0.36 : 0.7), g = cone(0.085, l, 4); g.translate(0, l / 2, 0); glow(o, g, i % 2 ? c2 : c1, [Math.sin(a) * r * 1.07, Math.cos(a) * r * 1.07, 0], [0, 0, -a], [1, 1, 0.45]); } dang(m, o, 0.04, 0.15); return o;
}
function pads(m, k, gem) { return ['L', 'R'].map(q => { const b = bone(m.J['a' + q]), s = q === 'L' ? 1 : -1; part(b, sph(0.2 * k, 14, 9), GOLD, [s * 0.03, 0.05, 0], [0, 0, 0], [1.1, 0.75, 1.1]); spike(b, '#fff0a0', [s * 0.1, 0.12, 0], [s * 0.8, 1, 0], 0.3 * k, 0.08 * k, 5); glow(b, new THREE.OctahedronGeometry(0.06 * k), gem, [s * 0.05, 0.08, 0.2 * k]); return b; }); }

// ailes et queue de dragon
function wings(m, y, z, k, arm, skin) {
  return [1, -1].map(s => {
    const w = bone(m.J.tor, [s * 0.13, y, z]), sh = new THREE.Shape(); w.rotation.y = s * 0.32; [[0, 0], [0.42, 0.72], [1.32, 0.98], [1.12, 0.42], [0.92, 0.5], [0.74, 0.06], [0.52, 0.2], [0.3, -0.26]].forEach(([x, v], i) => sh[i ? 'lineTo' : 'moveTo'](x * s * k, v * k));
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: false }); g.clearGroups(); part(w, g, skin, [0, 0, -0.02]);
    const rib = (a, b, r) => { const d = [(b[0] - a[0]) * s * k, (b[1] - a[1]) * k, 0], l = Math.hypot(d[0], d[1]); part(w, cyl(r * 0.6, r, l, 8), arm, [(a[0] + b[0]) / 2 * s * k, (a[1] + b[1]) / 2 * k, 0], [0, 0, -Math.atan2(d[0], d[1])]); };
    rib([0, 0], [0.42, 0.72], 0.06 * k); rib([0.42, 0.72], [1.32, 0.98], 0.05 * k); rib([0.42, 0.72], [0.92, 0.5], 0.032 * k); rib([0.42, 0.72], [0.52, 0.2], 0.032 * k); spike(w, '#fff0c0', [0.42 * s * k, 0.72 * k, 0], [s * -0.1, 1, 0.2], 0.22 * k, 0.045 * k, 5); dang(m, w, 0.26, 0.6, s); return w;
  });
}
function tail(m, c1, c2, tip, k) {
  const out = []; let b = bone(m.J.hips, [0, 0.03, -0.24 * k]); b.rotation.x = 1.2; out.push(b);
  for (let i = 0; i < 4; i++) { if (i) { b = bone(b, [0, -0.27 * k, 0]); b.rotation.x = -0.24; } part(b, cyl((0.17 - i * 0.036) * k, (0.13 - i * 0.034) * k, 0.31 * k, 10), i % 2 ? c2 : c1, [0, -0.13 * k, 0]); spike(b, tip, [0, -0.12 * k, (-0.12 + i * 0.03) * k], [0, 0.4, -1], 0.17 * k, 0.055 * k, 4); dang(m, b, 0.16, 0.35, -i); }
  spike(b, tip, [0, -0.24 * k, 0], [0, -1, 0], 0.36 * k, 0.12 * k, 4); return out;
}

const S = [
  // ---------- boutique ----------
  // u et sup : ce skin remplace la super attaque du combattant (voir SUPERS dans powers.js)
  // sx : attaque suprême, en plus des quatre autres (touche I), rechargée toutes les cd secondes
  { id: 'supreme', f: 'ali', name: 'Ali Suprême', rar: 'divin', price: 10000000000, desc: 'Il a une attaque de plus que tout le monde : la Claquette Suprême, qui écrase toute l’arène !', spark: ['#ffe97a', '#ffffff', '#7fe9ff'], sx: { n: 'Claquette Suprême', s: 'Suprême', color: '#ffe14a', cd: 25 },
    map: { '#17357c': '#fffaf0', '#0f2558': '#f2c14a', '#e0243c': '#ffc22e', '#12306e': '#ffc22e', '#3f6fd0': '#fff0a0' },
    acc(m) {
      const h = bone(m.J.hd), t = bone(m.J.tor), o = bone(m.J.tor, [0, 0.62, -0.62]), out = [h, t, o]; crown(h, 0.94, 0.3, 0, '#39c0ff'); glow(h, new THREE.OctahedronGeometry(0.12), '#7fe9ff', [0, 1.42, 0], [0, 0, 0], [0.8, 1.4, 0.8]);
      // soleil de lumière dans le dos
      glow(o, tor(0.78, 0.045, Math.PI * 2, 30), '#ffe14a'); glow(o, tor(0.62, 0.02, Math.PI * 2, 28), '#ffffff'); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, l = i % 2 ? 0.28 : 0.55, g = cone(0.085, l, 4); g.translate(0, l / 2, 0); glow(o, g, i % 2 ? '#7fe9ff' : '#ffe14a', [Math.sin(a) * 0.84, Math.cos(a) * 0.84, 0], [0, 0, -a], [1, 1, 0.45]); } dang(m, o, 0.04, 0.15);
      for (const k of ['L', 'R']) { const b = bone(m.J['a' + k]), s = k === 'L' ? 1 : -1; out.push(b); part(b, sph(0.2, 14, 9), GOLD, [s * 0.03, 0.05, 0], [0, 0, 0], [1.1, 0.75, 1.1]); spike(b, '#fff0a0', [s * 0.1, 0.12, 0], [s * 0.8, 1, 0], 0.3, 0.08, 5); }
      part(t, cyl(0.12, 0.12, 0.05, 6), GOLD, [0, 0.36, 0.3], [Math.PI / 2 - 0.1, 0, 0]); glow(t, new THREE.OctahedronGeometry(0.075), '#7fe9ff', [0, 0.36, 0.34]); out.push(cape(m, 0.56, -0.28, 0.95, 1.0, '#fffaf0', '#ffd23e')); return out;
    } },
  { id: 'kaiju', f: 'bebe', name: 'Sun Roku Kaiju', rar: 'mythique', price: 1000000000, desc: 'Sa super attaque change : il devient un monstre géant et frappe deux fois plus fort !', spark: ['#ff4a1a', '#ffd23e'], u: { n: 'Transformation Kaiju', s: 'Mode Kaiju', color: '#ff5a1e' }, sup: 'kaiju',
    map: { '#ffd0ab': '#6a5a78', '#ff9d94': '#8f7aa0', '#2f9bd8': '#3a2f48', '#ffd23e': '#ff7a1e', '#fffaf0': '#3a2f48', '#ff7a2f': '#3a2f48', '#e23c35': '#ff7a1e', '#fff6df': '#ffb04a', '#17141f': '#ff3a1a', '#ffb592': '#4a3c58' },
    acc(m) {
      const h = bone(m.J.hd), t = bone(m.J.tor), out = [h, t];
      for (const s of [1, -1]) { part(h, cyl(0.075, 0.12, 0.26, 10), '#e8dcc8', [s * 0.4, 0.82, 0.12], [0, 0, s * -0.75]); spike(h, '#fff6e0', [s * 0.48, 0.9, 0.12], [s * 0.35, 1, 0.15], 0.4, 0.085); spike(h, '#ffffff', [s * 0.15, 0.13, 0.46], [0, -1, 0.1], 0.13, 0.04, 5); }
      // plaques de lave dans le dos
      for (const [y, z, l, r] of [[0.62, -0.3, 0.42, 0.13], [0.36, -0.38, 0.62, 0.17], [0.08, -0.36, 0.46, 0.14]]) for (const s of [-1, 0, 1]) { const L = s ? l * 0.7 : l, g = cone(r, L, 4); g.translate(0, L / 2, 0); glow(t, g, s ? '#ff7a1e' : '#ffc23e', [s * 0.17, y, z], [-1.15, 0, s * -0.4], [1, 1, 0.5]); }
      glow(t, box(0.05, 0.2, 0.03, 0.01), '#ffc23e', [0.05, 0.34, 0.34], [-0.4, 0, 0.5]); glow(t, box(0.045, 0.17, 0.03, 0.01), '#ff7a1e', [-0.04, 0.24, 0.37], [-0.2, 0, -0.55]);
      for (const k of ['L', 'R']) { const a = bone(m.J['h' + k]), f = bone(m.J['f' + k]); out.push(a, f); for (const x of [-0.07, 0, 0.07]) { spike(a, '#fff6e0', [x, -0.09, 0.05], [x * 2, -1, 0.4], 0.17, 0.035, 5); spike(f, '#fff6e0', [x, -0.02, 0.18], [x * 2, 0, 1], 0.15, 0.04, 5); } }
      let b = bone(m.J.hips, [0, 0.02, -0.24]); b.rotation.x = 1.2; out.push(b);
      for (let i = 0; i < 4; i++) { if (i) { b = bone(b, [0, -0.27, 0]); b.rotation.x = -0.24; } part(b, cyl(0.2 - i * 0.042, 0.155 - i * 0.042, 0.31, 10), i % 2 ? '#3a2f48' : '#4a3c58', [0, -0.13, 0]); const g = cone(0.08 - i * 0.012, 0.24, 4); g.translate(0, 0.12, 0); glow(b, g, '#ff7a1e', [0, -0.12, -0.14 + i * 0.03], [-1.4, 0, 0], [0.6, 1, 1]); dang(m, b, 0.16, 0.35, -i); }
      return out;
    } },
  { id: 'volcan', f: 'dino', name: 'Dino Volcan', rar: 'legendaire', price: 6000, desc: 'Il est né dans la lave. Depuis, il trouve tout un peu froid.', spark: ['#ff5a1a', '#ffc23e'],
    map: { '#5cb84a': '#4a3440', '#3a8a34': '#2e2029', '#ffeeb0': '#ff9a3e', '#e8c878': '#ff5a1a', '#ff8a2e': '#ff4a1a' },
    acc(m) {
      const t = bone(m.J.tor), h = bone(m.J.hd); for (const [x, y, z, r] of [[0.36, 0.45, 0.14, 0.5], [-0.38, 0.3, 0.12, -0.6], [0.4, 0.12, 0.02, -0.3], [-0.33, 0.56, 0.02, 0.4]]) glow(t, box(0.05, 0.22, 0.05, 0.015), '#ffb01e', [x, y, z], [0, 0, r]);
      part(t, cyl(0.16, 0.34, 0.42, 9), '#3a2830', [0, 0.78, -0.4], [-0.7, 0, 0]); glow(t, sph(0.15, 10, 8), '#ff7a1e', [0, 0.95, -0.54]); for (let i = 0; i < 5; i++) { const g = cone(0.07, 0.42 + (i % 2) * 0.2, 5); g.translate(0, 0.2, 0); glow(t, g, i % 2 ? '#ffd23e' : '#ff5a1a', [(i - 2) * 0.06, 0.98, -0.56], [-0.7, 0, (2 - i) * 0.3]); }
      for (const s of [1, -1]) { spike(h, '#2a1a22', [s * 0.26, 0.78, 0.0], [s * 0.7, 1, -0.2], 0.42, 0.1); glow(h, sph(0.05, 8, 6), '#ffb01e', [s * 0.52, 1.13, -0.07]); } return [t, h];
    } },
  { id: 'neon', f: 'sakura', name: 'Sakura Néon', rar: 'epique', price: 3000, desc: 'Elle vient du futur. Là-bas aussi, elle est en avance.', spark: ['#3fe9ff', '#ff4fd8'],
    map: { '#ff8fb8': '#1c2440', '#4a2a78': '#141a30', '#33265c': '#3fe9ff', '#ffd04a': '#ff4fd8', '#fff6ee': '#c8d4f0', '#241a34': '#3fd8ff', '#e0407a': '#ff4fd8', '#ffffff': '#ff8ae8', '#e8f0f8': '#ff4fd8', '#a8643a': '#1c2440' },
    acc(m) {
      const h = bone(m.J.hd), t = bone(m.J.tor); glow(h, box(0.6, 0.11, 0.06, 0.03), '#3fe9ff', [0, 0.66, 0.43], [-0.15, 0, 0]); for (const s of [1, -1]) { part(h, cyl(0.11, 0.11, 0.09, 14), '#1c2440', [s * 0.41, 0.42, 0], [0, 0, Math.PI / 2]); glow(h, tor(0.08, 0.02, Math.PI * 2, 14), '#ff4fd8', [s * 0.46, 0.42, 0], [0, Math.PI / 2, 0]); glow(t, box(0.03, 0.3, 0.03, 0.01), '#3fe9ff', [s * 0.17, 0.28, 0.285], [-0.12, 0, s * -0.2]); }
      for (const s of [1, -1]) { const w = bone(t, [s * 0.12, 0.35, -0.3]); w.rotation.y = s * 0.35; for (let i = 0; i < 3; i++) { const g = box(0.07, 0.75 - i * 0.14, 0.03, 0.012); g.translate(0, 0.38 - i * 0.07, 0); glow(w, g, i % 2 ? '#ff4fd8' : '#3fe9ff', [0, 0, 0], [0, 0, -s * (0.7 + i * 0.42)]); } dang(m, w, 0.12, 0.4, s); } return [h, t];
    } },
  { id: 'fleuri', f: 'cactus', name: 'Piquant Fleuri', rar: 'rare', price: 1500, desc: 'Au printemps, il sent bon. De loin, c’est très joli.', spark: ['#ff9fd0', '#ffe14a'],
    map: { '#4fae5a': '#5fc8a0', '#2f8544': '#3a9a80', '#c98a48': '#ffe9b0', '#d8392e': '#ff6aa8', '#8a4a2a': '#a85ad0', '#3a2418': '#5a2a6a' },
    acc(m) {
      const h = bone(m.J.hd), t = bone(m.J.tor), out = [h, t], fleur = (b, x, y, z, k, c, r = [0, 0, 0]) => { const f = bone(b, [x, y, z]); f.rotation.set(...r); for (let i = 0; i < 6; i++) { const a = i * 1.047; part(f, sph(0.1 * k, 8, 6), c, [Math.cos(a) * 0.12 * k, Math.sin(a) * 0.12 * k, 0], [0, 0, 0], [1, 1, 0.45]); } part(f, sph(0.075 * k, 8, 6), '#ffd84a', [0, 0, 0.04 * k]); };
      for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; fleur(h, Math.sin(a) * 0.43, 0.8, Math.cos(a) * 0.42, 0.8, ['#ff6aa8', '#ffffff', '#ff9a3e'][i % 3], [0, a, 0]); } fleur(t, 0.2, 0.4, 0.36, 1.1, '#ff6aa8'); fleur(t, -0.2, 0.15, 0.38, 0.9, '#ffffff'); for (const k of ['L', 'R']) { const b = bone(m.J['a' + k]), s = k === 'L' ? 1 : -1; fleur(b, s * 0.13, 0.12, 0.06, 1.1, s > 0 ? '#ff9a3e' : '#b07aff', [0, s * 0.8, 0]); out.push(b); } return out;
    } },
  { id: 'boxeur', f: 'gorille', name: 'Gorille Champion', rar: 'epique', price: 3000, desc: 'Cent combats, cent victoires, trois cents bananes.', spark: ['#ffd23e', '#ff5a4a'],
    map: { '#54486a': '#3a3f58', '#3d3350': '#262a40', '#2fa866': '#d8262f', '#ffd92e': '#ffc22e', '#4fc94a': '#d8262f', '#8a5a2e': '#d8262f' },
    acc(m) {
      const t = bone(m.J.hips), h = bone(m.J.hd), out = [t, h]; part(t, tor(0.45, 0.075), '#8a1a22', [0, 0.05, 0], FLAT); part(t, cyl(0.24, 0.24, 0.07, 20), GOLD, [0, 0.06, 0.47], FLAT); part(t, cyl(0.17, 0.17, 0.08, 20), '#d8262f', [0, 0.06, 0.475], FLAT); part(t, new THREE.OctahedronGeometry(0.1), '#fff0a0', [0, 0.06, 0.52], [0, 0, 0], [1, 1.2, 0.5]); for (const s of [1, -1]) part(t, box(0.16, 0.15, 0.06, 0.03), GOLD, [s * 0.33, 0.06, 0.36], [0, s * 0.75, 0]);
      for (const k of ['L', 'R']) { const b = bone(m.J['h' + k]), s = k === 'L' ? 1 : -1; part(b, sph(0.31, 16, 12), '#e0262f', [0, -0.1, 0.03], [0, 0, 0], [0.95, 1.05, 1.1]); part(b, sph(0.13, 10, 8), '#e0262f', [-s * 0.24, -0.02, 0.12]); part(b, cyl(0.21, 0.24, 0.14, 16), '#ffffff', [0, 0.13, 0]); out.push(b); } part(h, tor(0.41, 0.045, Math.PI * 2, 24), '#d8262f', [0, 0.54, 0], [Math.PI / 2 - 0.15, 0, 0]); return out;
    } },
  { id: 'dragonnier', f: 'chevalier', name: 'Chevalier Dragon', rar: 'legendaire', price: 6000, desc: 'Il a vaincu un dragon à la poêle. Le dragon a demandé la recette.', spark: ['#ff4a2e', '#ffc23e'],
    map: { '#aebccc': '#3a2a3a', '#7f8ea2': '#2a1c2a', '#e4ecf4': '#c8262f', '#2f62c8': '#8a1420', '#ffc93c': '#ffb01e', '#d8392e': '#ff7a1e', '#ff6a4a': '#ffd23e', '#6a7284': '#ff7a1e', '#3a3f4c': '#2a1c2a' },
    acc(m) {
      const h = bone(m.J.hd), out = [h]; for (const s of [1, -1]) { spike(h, '#fff0c9', [s * 0.36, 0.72, 0.06], [s * 0.9, 0.9, -0.1], 0.52, 0.11); const w = bone(m.J.tor, [s * 0.16, 0.46, -0.28]); w.rotation.y = s * 0.42; for (const [a, l, c] of [[0.5, 1.25, '#c8262f'], [0.95, 1.2, '#8a1420'], [1.4, 1.0, '#c8262f'], [1.8, 0.75, '#8a1420']]) { const g = cone(0.2, l, 4); g.translate(0, l / 2, 0); part(w, g, c, [0, 0, 0], [0, 0, -s * a], [1, 1, 0.22]); part(w, cyl(0.03, 0.045, l, 6), '#2a1c2a', [s * Math.sin(a) * l / 2, Math.cos(a) * l / 2, -0.04], [0, 0, -s * a]); } dang(m, w, 0.2, 0.4, s); out.push(w); } return out;
    } },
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
  // ---------- à gagner seulement dans le Coffre Suprême ----------
  { id: 'rokusup', f: 'bebe', name: 'Sun Roku Suprême', rar: 'divin', box: true, desc: 'Attaque en plus : la Boule Suprême, une boule d’énergie plus grosse qu’une maison !', spark: ['#7fe9ff', '#ffffff', '#ffe14a'], sx: { k: 'boule', n: 'Boule Suprême', s: 'Suprême', color: '#5fd8ff', cd: 25 },
    map: { '#17141f': '#e8f8ff', '#2f9bd8': '#fffaf0', '#ffd23e': '#ffc22e', '#ff7a2f': '#2a7cf0', '#e23c35': '#2a7cf0', '#fffaf0': '#ffe9a0' },
    acc(m) {
      const t = bone(m.J.tor), h = bone(m.J.hd), o = sun(m, 0.5, -0.58, 0.8, '#5fd8ff', '#ffe14a'); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; glow(o, sph(0.1, 12, 9), '#ffb01e', [Math.sin(a) * 1.42, Math.cos(a) * 1.42, 0]); glow(o, new THREE.OctahedronGeometry(0.045), '#ffffff', [Math.sin(a) * 1.42, Math.cos(a) * 1.42, 0.09]); }
      part(h, tor(0.45, 0.045, Math.PI * 2, 24), GOLD, [0, 0.62, 0.02], [Math.PI / 2 - 0.12, 0, 0]); glow(h, new THREE.OctahedronGeometry(0.1), '#5fd8ff', [0, 0.68, 0.48], [0, 0, 0], [0.8, 1.3, 0.6]);
      part(t, cyl(0.11, 0.11, 0.05, 6), GOLD, [0, 0.3, 0.34], [Math.PI / 2 - 0.1, 0, 0]); glow(t, new THREE.OctahedronGeometry(0.07), '#5fd8ff', [0, 0.3, 0.38]); return [t, h, o, ...pads(m, 0.9, '#5fd8ff')];
    } },
  { id: 'papisup', f: 'maitre', name: 'Papi Suprême', rar: 'divin', box: true, desc: 'Attaque en plus : le Bâton Suprême, si long qu’il balaie toute l’arène !', spark: ['#7dffb0', '#ffe97a', '#ffffff'], sx: { k: 'baton', n: 'Bâton Suprême', s: 'Suprême', color: '#4fe89a', cd: 25 },
    map: { '#17736f': '#fffaf0', '#f2b632': '#ffc22e', '#c8302b': '#18a868', '#efe6d2': '#ffd23e', '#8f2320': '#18a868', '#e8bd5c': '#fffaf0', '#a87427': '#ffc22e', '#c4933c': '#ffe9a0', '#a9722f': '#ffc22e' },
    acc(m) {
      const h = bone(m.J.hd), t = bone(m.J.tor), o = sun(m, 0.62, -0.62, 0.86, '#ffe14a', '#4fe89a'); glow(h, new THREE.OctahedronGeometry(0.15), '#4fe89a', [0, 1.38, -0.16], [0, 0, 0], [0.8, 1.4, 0.8]); glow(h, tor(0.24, 0.022, Math.PI * 2, 22), '#ffe14a', [0, 1.38, -0.16], [1.35, 0.25, 0]);
      part(t, tor(0.13, 0.035), '#18a868', [0, 0.28, 0.32], [-0.1, 0, 0]); part(t, cyl(0.05, 0.05, 0.05, 6), GOLD, [0, 0.28, 0.32], FLAT); return [h, t, o, ...pads(m, 1, '#4fe89a'), cape(m, 0.6, -0.3, 0.95, 1.05, '#18a868', '#ffd23e')];
    } },
  { id: 'feusup', f: 'feu', name: 'Feu Suprême', rar: 'divin', box: true, desc: 'Attaque en plus : le Cercle de feu Suprême, il se referme et tout explose !', spark: ['#ffffff', '#ffe14a', '#ff4a1a'], sx: { k: 'cercle', n: 'Cercle de feu Suprême', s: 'Suprême', color: '#ff8a2e', cd: 25 },
    map: { '#ff7a1e': '#ffb52e', '#ffd23e': '#ffffff', '#ff9238': '#ffd23e', '#ff6a2a': '#ffc22e', '#e06a1e': '#e09a1e', '#e8330f': '#ff3b1e', '#f0410f': '#ff5a1e', '#ff9a1e': '#ffd23e', '#ffe46a': '#ffffff', '#7a1a0c': '#7a3a0c', '#8f1200': '#c81e0e', '#c8302b': '#ff3b1e', '#8f1f1a': '#c82a12', '#a8320f': '#d89a1e', '#3b2229': '#fffaf0', '#54303a': '#ffe9a0' },
    acc(m) {
      const t = bone(m.J.tor), o = sun(m, 0.55, -0.6, 0.82, '#ffb01e', '#ff4a1a'), out = [t, o]; for (const s of [1, -1]) { const w = bone(m.J.tor, [s * 0.14, 0.4, -0.3]); w.rotation.y = s * 0.3; [[0.95, 1.5, '#ffffff'], [1.25, 1.35, '#ffe14a'], [1.55, 1.1, '#ffb01e'], [1.85, 0.8, '#ff4a1a']].forEach(([a, l, c], i) => { const g = cone(0.12, l, 5); g.translate(0, l / 2, 0); glow(w, g, c, [0, 0, i * 0.02], [0, 0, -s * a], [1, 1, 0.4]); }); dang(m, w, 0.2, 0.4, s); out.push(w); }
      part(t, new THREE.OctahedronGeometry(0.13), GOLD, [0, 0.4, 0.28], [0, 0, 0], [1, 1.3, 0.6]); glow(t, new THREE.OctahedronGeometry(0.07), '#ff4a1a', [0, 0.4, 0.36]); return [...out, ...pads(m, 0.95, '#ff4a1a')];
    } },
  { id: 'dinosup', f: 'dino', name: 'Dino Suprême', rar: 'divin', box: true, desc: 'Attaque en plus : les Œufs Suprêmes, et le dernier est plus gros qu’un camion !', spark: ['#ffe14a', '#5fe07a', '#ffffff'], sx: { k: 'oeufs', n: 'Œufs Suprêmes', color: '#ffd23e', s: 'Suprême', cd: 25 },
    map: { '#5cb84a': '#fffaf0', '#3a8a34': '#ffc22e', '#ffeeb0': '#ffe9a0', '#e8c878': '#ffb01e', '#ff8a2e': '#2fc85a', '#ff9d7a': '#ffc22e' },
    acc(m) { const h = bone(m.J.hd), t = bone(m.J.tor), o = sun(m, 0.55, -0.72, 0.9, '#ffe14a', '#5fe07a'); crown(h, 0.93, 0.26, -0.02, '#2fc85a'); part(t, tor(0.34, 0.05), GOLD, [0, 0.62, 0.05], [Math.PI / 2 - 0.25, 0, 0]); glow(t, new THREE.OctahedronGeometry(0.13), '#5fe07a', [0, 0.5, 0.43], [0, 0, 0], [0.8, 1.3, 0.6]); return [h, t, o, ...pads(m, 0.95, '#5fe07a')]; } },
  { id: 'sakurasup', f: 'sakura', name: 'Sakura Suprême', rar: 'divin', box: true, desc: 'Attaque en plus : les Lames du printemps, elles coupent toute l’arène !', spark: ['#ffb0d8', '#ffffff', '#ffe14a'], sx: { k: 'lames', n: 'Lames du printemps', color: '#ff8fc8', s: 'Suprême', cd: 25 },
    map: { '#ff8fb8': '#fffaf0', '#4a2a78': '#ff9fcc', '#33265c': '#ffc22e', '#ffd04a': '#fff0a0', '#241a34': '#fff2f8', '#e0407a': '#ff6ab0', '#a8643a': '#ffc22e', '#e8f0f8': '#ffc4e0' },
    acc(m) { const h = bone(m.J.hd), out = [h, sun(m, 0.48, -0.62, 0.82, '#ff9fd0', '#ffe14a')]; part(h, tor(0.42, 0.03, Math.PI, 20), GOLD, [0, 0.62, 0.06], [-0.35, 0, 0]); for (let i = -2; i <= 2; i++) glow(h, new THREE.OctahedronGeometry(i ? 0.07 : 0.11), i % 2 ? '#ffffff' : '#ff6ab0', [i * 0.17, 1.02 - i * i * 0.045, 0.14], [0, 0, 0], [0.7, 1.5, 0.6]); for (const s of [1, -1]) { const w = bone(m.J.tor, [s * 0.12, 0.4, -0.3]); w.rotation.y = s * 0.35; for (const [a, l, c] of [[0.7, 0.95, '#ffc4e0'], [1.25, 1.05, '#ffffff'], [1.8, 0.8, '#ff9fcc']]) { const g = sph(0.5, 12, 8); g.translate(0, 0.5, 0); glow(w, g, c, [0, 0, 0], [0, 0, -s * a], [0.34, l, 0.08]); } dang(m, w, 0.22, 0.45, s); out.push(w); } return [...out, ...pads(m, 0.85, '#ff6ab0')]; } },
  { id: 'cactusup', f: 'cactus', name: 'Piquant Suprême', rar: 'divin', box: true, desc: 'Attaque en plus : l’Oasis Suprême, avec le plus grand cactus du monde !', spark: ['#8fe04a', '#ffe14a', '#ffffff'], sx: { k: 'oasis', n: 'Oasis Suprême', color: '#8fe04a', s: 'Suprême', cd: 25 },
    map: { '#4fae5a': '#ffd23e', '#2f8544': '#f0a010', '#fff6d8': '#ffffff', '#c98a48': '#fffaf0', '#d8392e': '#2fb85a', '#8a4a2a': '#fffaf0', '#3a2418': '#8a4a00' },
    acc(m) { const h = bone(m.J.hd), t = bone(m.J.tor), o = sun(m, 0.5, -0.64, 0.9, '#8fe04a', '#ffe14a'); crown(h, 1.24, 0.24, -0.06, '#2fc85a'); for (let i = 0; i < 6; i++) { const a = i * 1.047; glow(t, sph(0.07, 8, 6), '#ffffff', [Math.cos(a) * 0.085 + 0.02, 0.3 + Math.sin(a) * 0.085, 0.42], [0, 0, 0], [1, 1, 0.4]); } glow(t, sph(0.055, 8, 6), '#2fc85a', [0.02, 0.3, 0.44]); return [h, t, o, ...pads(m, 1, '#5fe07a')]; } },
  { id: 'gorillesup', f: 'gorille', name: 'Gorille Suprême', rar: 'divin', box: true, desc: 'Attaque en plus : la Banane Royale, un boomerang géant qui fait tout le tour de l’arène !', spark: ['#ffe14a', '#ffffff', '#ffb01e'], sx: { k: 'royale', n: 'Banane Royale', color: '#ffe14a', s: 'Suprême', cd: 25 },
    map: { '#54486a': '#fffaf0', '#3d3350': '#e8dcc8', '#b9a2b4': '#ffd23e', '#2fa866': '#7a3fd0', '#4fc94a': '#ffc22e', '#8a5a2e': '#7a3fd0' },
    acc(m) { const h = bone(m.J.hd), t = bone(m.J.tor), o = sun(m, 0.6, -0.86, 1.0, '#ffe14a', '#b07aff'); crown(h, 0.86, 0.28, -0.04, '#7a3fd0'); part(t, tor(0.4, 0.05), GOLD, [0, 0.6, 0.12], [Math.PI / 2 - 0.55, 0, 0]); part(t, cyl(0.15, 0.15, 0.06, 6), GOLD, [0, 0.36, 0.53], FLAT); glow(t, new THREE.OctahedronGeometry(0.1), '#b07aff', [0, 0.36, 0.57]); return [h, t, o, ...pads(m, 1.35, '#b07aff')]; } },
  { id: 'chevaliersup', f: 'chevalier', name: 'Sire Suprême', rar: 'divin', box: true, desc: 'Attaque en plus : les Épées Suprêmes, elles tombent du ciel par dizaines !', spark: ['#ffe14a', '#7fb0ff', '#ffffff'], sx: { k: 'epees', n: 'Épées Suprêmes', color: '#ffe14a', s: 'Suprême', cd: 25 },
    map: { '#aebccc': '#ffc22e', '#7f8ea2': '#e09a10', '#e4ecf4': '#fff0a0', '#2f62c8': '#fffaf0', '#d8392e': '#2f7cf0', '#ff6a4a': '#7fc0ff', '#3a3f4c': '#c9880a', '#6a7284': '#fff0a0' },
    acc(m) { const h = bone(m.J.hd), out = [h, sun(m, 0.52, -0.68, 0.88, '#ffe14a', '#5f9cff'), cape(m, 0.58, -0.34, 1.0, 1.1, '#2f62c8', '#ffd23e')]; glow(h, tor(0.42, 0.035, Math.PI * 2, 26), '#ffe14a', [0, 1.42, -0.1], [Math.PI / 2 - 0.15, 0, 0]); for (const s of [1, -1]) for (let i = 0; i < 3; i++) spike(h, '#ffffff', [s * 0.44, 0.62 + i * 0.06, -0.05], [s * (0.7 + i * 0.1), 1 - i * 0.35, -0.55], 0.55 - i * 0.1, 0.08, 4); return [...out, ...pads(m, 1.15, '#5f9cff')]; } },
  { id: 'mamiesup', f: 'mamie', name: 'Mamie Suprême', rar: 'divin', box: true, desc: 'Attaque en plus : la Valse des pantoufles, et la dernière écrase toute l’arène !', spark: ['#ff9fd0', '#ffe14a', '#ffffff'], sx: { k: 'valse', n: 'Valse des pantoufles', color: '#ff8fc8', s: 'Suprême', cd: 25 },
    map: { '#7c4bb0': '#fffaf0', '#ffd45c': '#ffc22e', '#e4dff2': '#ffe9a0', '#ff5c8d': '#ff6ab0', '#1fb0a6': '#ffb01e', '#d8432f': '#ff6ab0', '#ff8f3c': '#ffffff' },
    acc(m) { const h = bone(m.J.hd), t = bone(m.J.tor), o = sun(m, 0.5, -0.6, 0.84, '#ff9fd0', '#ffe14a'); crown(h, 1.02, 0.25, -0.12, '#ff6ab0'); for (let i = 0; i < 11; i++) { const a = (i / 10 - 0.5) * 2.6; part(t, sph(0.05, 8, 6), GOLD, [Math.sin(a) * 0.24, 0.45 - Math.cos(a) * 0.09, 0.1 + Math.cos(a) * 0.27]); } glow(t, new THREE.OctahedronGeometry(0.08), '#ff6ab0', [0, 0.27, 0.41]); return [h, t, o, ...pads(m, 0.9, '#ff6ab0'), cape(m, 0.54, -0.32, 0.95, 0.85, '#ff8fc8', '#ffe9a0')]; } },
  { id: 'eclairsup', f: 'eclair', name: 'Éclair Suprême', rar: 'divin', box: true, desc: 'Attaque en plus : la Colère du ciel, la foudre tombe partout à la fois !', spark: ['#ffe23e', '#ffffff', '#a88cff'], sx: { k: 'foudre', n: 'Colère du ciel', color: '#ffe23e', s: 'Suprême', cd: 25 },
    map: { '#4a35a8': '#fffaf0', '#32227a': '#ffd23e', '#ffd91e': '#8a5cff', '#ffb300': '#b58aff', '#fffbe6': '#ffe9a0', '#e0a000': '#8a5cff' },
    acc(m) { const t = bone(m.J.tor), out = [t, sun(m, 0.46, -0.58, 0.8, '#ffe23e', '#a88cff')], Z = (b, k, p, c, r) => { const s = new THREE.Shape(); [[0.02, 0.5], [-0.2, -0.04], [-0.02, -0.02], [-0.12, -0.5], [0.2, 0.12], [0.04, 0.1], [0.2, 0.5]].forEach(([x, y], i) => i ? s.lineTo(x * k, y * k) : s.moveTo(x * k, y * k)); const g = new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: false }); g.clearGroups(); glow(b, g, c, p, r); }; for (const s of [1, -1]) { const w = bone(m.J.tor, [s * 0.75, 0.6, -0.35]); Z(w, 1.1, [0, 0, 0], '#ffe23e', [0, 0, s * -0.4]); Z(w, 0.7, [s * 0.3, 0.45, 0], '#b58aff', [0, 0, s * -0.7]); dang(m, w, 0.12, 0.3, s); out.push(w); } part(t, cyl(0.1, 0.1, 0.05, 6), GOLD, [0, 0.52, 0.2], FLAT); return [...out, ...pads(m, 0.8, '#a88cff')]; } },
  { id: 'glacesup', f: 'glace', name: 'Glace Suprême', rar: 'divin', box: true, desc: 'Attaque en plus : le Glacier Suprême, une montagne de glace tombe du ciel !', spark: ['#7fe4ff', '#ffffff', '#ffe14a'], sx: { k: 'glacier', n: 'Glacier Suprême', color: '#7fe4ff', s: 'Suprême', cd: 25 },
    map: { '#8fdcff': '#ffffff', '#3f9be0': '#ffd23e', '#dff7ff': '#a8f0ff', '#27408f': '#ffc22e', '#c4efff': '#fffaf0', '#4a86c8': '#c98a10' },
    acc(m) { const h = bone(m.J.hd), o = sun(m, 0.55, -0.68, 0.94, '#7fe4ff', '#ffe14a'); for (let i = -3; i <= 3; i++) { const g = new THREE.OctahedronGeometry(0.16 - Math.abs(i) * 0.014); glow(h, g, i % 2 ? '#7fe4ff' : '#dffaff', [i * 0.14, 1.16 - Math.abs(i) * 0.07, 0.18 - Math.abs(i) * 0.03], [0, 0, -i * 0.2], [0.6, 2.2 - Math.abs(i) * 0.3, 0.6]); } part(h, tor(0.42, 0.05), GOLD, [0, 0.84, 0.02], [Math.PI / 2 - 0.1, 0, 0]); return [h, o, ...pads(m, 1.25, '#7fe4ff'), cape(m, 0.66, -0.42, 1.15, 1.05, '#fffaf0', '#7fe4ff')]; } },
  // ---------- à gagner seulement dans les coffres épiques et mythiques ----------
  { id: 'megalodon', f: 'requin', name: 'Mégalodon', rar: 'mythique', box: true, desc: 'Le plus grand requin de tous les temps. Sa super attaque le rend géant !', spark: ['#3fe9ff', '#2a5cff'], u: { n: 'Transformation Mégalodon', s: 'Mode Méga', m: 'Mégalodon', color: '#2ab8ff' }, sup: 'kaiju',
    map: { '#3f86c9': '#1c2740', '#2b5f9c': '#0f1628', '#ff6a3e': '#19e0ff', '#7d8796': '#19e0ff', '#aab6c4': '#c8fbff', '#1f4a7e': '#0a1020' },
    acc(m) {
      const h = bone(m.J.hd), t = bone(m.J.tor), out = [h, t];
      for (const [y, z, l, r] of [[0.72, -0.3, 0.55, 0.16], [0.4, -0.42, 0.85, 0.22], [0.06, -0.4, 0.55, 0.16]]) { const g = cone(r, l, 4); g.translate(0, l / 2, 0); glow(t, g, '#19e0ff', [0, y, z], [-1.05, 0, 0], [0.45, 1, 1]); }
      for (const s of [1, -1]) { spike(h, '#1c2740', [s * 0.2, 0.72, -0.05], [s * 0.35, 1, -0.3], 0.5, 0.13, 5); for (let i = 0; i < 2; i++) glow(t, box(0.2, 0.035, 0.03, 0.01), '#19e0ff', [s * 0.3, 0.5 - i * 0.13, 0.46], [-0.1, s * 0.5, s * 0.35]); }
      let b = bone(m.J.hips, [0, 0.04, -0.34]); b.rotation.x = 1.25; out.push(b);
      for (let i = 0; i < 3; i++) { if (i) { b = bone(b, [0, -0.3, 0]); b.rotation.x = -0.22; } part(b, cyl(0.22 - i * 0.055, 0.165 - i * 0.055, 0.34, 10), i % 2 ? '#0f1628' : '#1c2740', [0, -0.14, 0]); dang(m, b, 0.16, 0.35, -i); }
      spike(b, '#19e0ff', [0, -0.26, 0], [0, -0.7, -1], 0.5, 0.12, 4); spike(b, '#19e0ff', [0, -0.26, 0], [0, -0.7, 1], 0.38, 0.1, 4); return out;
    } },
  { id: 'phenix', f: 'feu', name: 'Feu Phénix', rar: 'legendaire', box: true, desc: 'Il renaît de ses cendres. Pratique, il s’assoit souvent dessus.', spark: ['#ffe14a', '#ff5a2a'],
    map: { '#ff7a1e': '#e0243c', '#ffd23e': '#ffe97a', '#ff9238': '#ff5a3e', '#ff6a2a': '#c8142e', '#e06a1e': '#b81a2e', '#7a1a0c': '#5a0a24', '#8f1200': '#6a0a28', '#c8302b': '#f2b632', '#8f1f1a': '#c88a1e', '#3b2229': '#4a1024', '#54303a': '#7a1a34' },
    acc(m) {
      const t = bone(m.J.tor), out = [t]; for (const s of [1, -1]) { const w = bone(m.J.tor, [s * 0.12, 0.42, -0.26]); w.rotation.y = s * 0.35; [[0.45, 1.15, '#ffe14a'], [0.8, 1.2, '#ff9a1e'], [1.15, 1.05, '#ff5a2a'], [1.5, 0.82, '#e0243c'], [1.85, 0.58, '#b81a2e']].forEach(([a, l, c], i) => { const g = cone(0.13, l, 5); g.translate(0, l / 2, 0); glow(w, g, c, [0, 0, i * 0.02], [0, 0, -s * a], [1, 1, 0.4]); }); dang(m, w, 0.22, 0.45, s); out.push(w); }
      const q = bone(m.J.hips, [0, 0, -0.22]); q.rotation.x = 0.75; for (const [a, l, c] of [[0, 0.95, '#ffe14a'], [0.35, 0.8, '#ff9a1e'], [-0.35, 0.8, '#ff9a1e']]) { const g = cone(0.1, l, 5); g.rotateX(Math.PI); g.translate(0, -l / 2, 0); glow(q, g, c, [0, 0, 0], [0, 0, a], [1, 1, 0.5]); } dang(m, q, 0.2, 0.5); out.push(q);
      part(t, new THREE.OctahedronGeometry(0.1), GOLD, [0, 0.42, 0.3], [0, 0, 0], [1, 1.3, 0.6]); return out;
    } },
  { id: 'sorcier', f: 'maitre', name: 'Papi Sorcier', rar: 'legendaire', box: true, desc: 'Abracadabra ! Il a encore perdu ses lunettes.', spark: ['#ffe97a', '#a06bff'],
    map: { '#17736f': '#2f3fa8', '#f2b632': '#ffd23e', '#c8302b': '#ffd23e', '#efe6d2': '#3f56c8', '#8f2320': '#ffd23e', '#e8bd5c': '#24307e', '#a87427': '#ffd23e', '#c4933c': '#2f3fa8', '#a9722f': '#5a3a24' },
    acc(m) {
      const h = bone(m.J.hd), p = bone(m.J.hd, [0, 1.42, -0.14]), o = bone(m.J.tor, [0.72, 0.85, 0.1]); part(h, cone(0.3, 0.75, 14), '#2f3fa8', [0, 1.14, -0.1], [-0.12, 0, 0]); part(p, cone(0.12, 0.4, 10), '#24307e', [0, 0.12, -0.08], [-0.75, 0, 0]); glow(p, new THREE.OctahedronGeometry(0.1), '#ffe97a', [0, 0.26, -0.24], [0, 0, 0], [0.8, 1.3, 0.8]); dang(m, p, 0.15, 0.5);
      for (const [x, y, z] of [[0.12, 1.02, 0.12], [-0.13, 1.14, 0.06], [0.05, 1.28, 0.02]]) glow(h, new THREE.OctahedronGeometry(0.05), '#ffe97a', [x, y, z]);
      glow(o, sph(0.17, 14, 10), '#a06bff', [0, 0, 0]); glow(o, sph(0.07, 10, 8), '#ffffff', [0.05, 0.06, 0.13]); glow(o, tor(0.27, 0.022, Math.PI * 2, 24), '#ffe97a', [0, 0, 0], [1.2, 0.35, 0]); dang(m, o, 0.1, 0.3); return [h, p, o];
    } },
  { id: 'kraken', f: 'poulpe', name: 'Poulpe Kraken', rar: 'legendaire', box: true, desc: 'La terreur des profondeurs. Il a peur du noir, mais chut.', spark: ['#3fffc8', '#2a7cff'],
    map: { '#8e45c9': '#17647a', '#c98cf0': '#3fd8c0', '#ffc2e2': '#b8fff0', '#232a52': '#0a2234', '#4a58a0': '#ffc93c', '#ff3b5c': '#3fffc8', '#5a2490': '#0c3a4e', '#d9e2ec': '#ffc93c' },
    acc(m) {
      const h = bone(m.J.hd), out = [h]; crown(h, 1.4, 0.27, 0, '#19c8b0');
      [[0.5, 0.55, 1], [1.15, 0.3, 0.9], [-0.5, 0.55, 1], [-1.15, 0.3, 0.9]].forEach(([a, y, k], n) => { let b = bone(m.J.tor, [Math.sin(a) * 0.2, y, -0.3]); b.rotation.z = -a; b.rotation.x = -0.35; out.push(b); for (let i = 0; i < 4; i++) { if (i) { b = bone(b, [0, 0.27 * k, 0]); b.rotation.z = (a > 0 ? 1 : -1) * 0.38; } part(b, cyl(0.09 - i * 0.02, 0.112 - i * 0.02, 0.3 * k, 8), i % 2 ? '#0c3a4e' : '#17647a', [0, 0.13 * k, 0]); glow(b, sph(0.036 - i * 0.004, 6, 5), '#3fffc8', [0, 0.13 * k, 0.09 - i * 0.02]); dang(m, b, 0.16, 0.4, n + i); } });
      return out;
    } },
  { id: 'lave', f: 'glace', name: 'Glace Volcanique', rar: 'epique', box: true, desc: 'Un glaçon tombé dans un volcan. Il a adoré.', spark: ['#ff7a1e', '#ffd23e'],
    map: { '#8fdcff': '#54404e', '#3f9be0': '#2e222c', '#dff7ff': '#ff9a2e', '#27408f': '#1c1218', '#c4efff': '#7a5a68', '#8fc4ff': '#ff5a1e', '#4a86c8': '#3c2a34', '#0f3f9a': '#ff3a1a' },
    acc(m) {
      const h = bone(m.J.hd), t = bone(m.J.tor); part(h, cone(0.36, 0.5, 9), '#2e222c', [0, 0.92, 0]); glow(h, cyl(0.13, 0.16, 0.1, 9), '#ffb01e', [0, 1.13, 0]); for (const [a, l] of [[0, 0.3], [2.1, 0.22], [4.2, 0.22]]) glow(h, box(0.06, l, 0.04, 0.015), '#ff6a1e', [Math.sin(a) * 0.21, 1.0, Math.cos(a) * 0.21], [Math.cos(a) * -0.6, 0, Math.sin(a) * 0.6]);
      for (const [x, y, r] of [[0.06, 0.55, 0.5], [-0.08, 0.36, -0.6], [0.09, 0.2, 0.4]]) glow(t, box(0.05, 0.24, 0.04, 0.012), '#ff7a1e', [x, y, 0.5], [-0.1, 0, r]); for (const s of [1, -1]) spike(t, '#2e222c', [s * 0.25, 0.7, -0.35], [s * 0.4, 1, -0.6], 0.6, 0.16, 5); return [h, t];
    } },
  { id: 'disco', f: 'cosmo', name: 'Cosmo Disco', rar: 'epique', box: true, desc: 'Elle danse, elle brille, elle cogne en rythme.', spark: ['#ff5cc8', '#5fe9ff', '#ffe14a'],
    map: { '#ff5cc8': '#ffd23e', '#f4f2f8': '#8a3fd8', '#b9b6cc': '#5a22a0', '#ff7a3e': '#ff5cc8', '#33307a': '#2a0f58', '#b82a8a': '#e0a000' },
    acc(m) {
      const h = bone(m.J.hd), u = bone(m.J.hd, [0, 1.3, 0]); part(u, new THREE.IcosahedronGeometry(0.3, 1), '#dfe6f2', [0, 0, 0]); part(u, cyl(0.05, 0.08, 0.09, 8), GOLD, [0, 0.31, 0]); const C = ['#ff5cc8', '#5fe9ff', '#ffe14a', '#8aff7a']; for (let i = 0; i < 14; i++) { const y = -0.8 + (i % 5) * 0.4, a = i * 2.4, r = Math.sqrt(1 - y * y) * 0.29; glow(u, box(0.07, 0.07, 0.05, 0.01), C[i % 4], [Math.sin(a) * r, y * 0.29, Math.cos(a) * r], [0, a, 0]); } dang(m, u, 0.12, 0.4);
      for (const s of [1, -1]) { const g = new THREE.OctahedronGeometry(0.16); part(h, g, '#ff5cc8', [s * 0.17, 0.46, 0.45], [0, 0, 0], [1, 0.8, 0.25]); glow(h, sph(0.03, 6, 5), '#ffffff', [s * 0.17 - 0.05, 0.51, 0.49]); } part(h, box(0.16, 0.035, 0.03, 0.01), GOLD, [0, 0.47, 0.47]); return [h, u];
    } },
  { id: 'viking', f: 'pirate', name: 'Boulet Viking', rar: 'epique', box: true, desc: 'Il a pillé une boulangerie. Il a rendu les miettes.',
    map: { '#c9352c': '#3a5f86', '#8f1f22': '#27415e', '#2a1a22': '#d8742a', '#2c1f33': '#7d8796', '#33506e': '#6b4a30', '#3a2228': '#4a3424', '#54323a': '#6b4a30' },
    acc(m) {
      const h = bone(m.J.hd), t = bone(m.J.tor), b = [0, 0.38, -0.5]; for (const s of [1, -1]) { part(h, cyl(0.08, 0.115, 0.26, 10), '#e8dcc8', [s * 0.44, 0.86, 0], [0, 0, s * -1.05]); spike(h, '#fff6e0', [s * 0.54, 0.93, 0], [s * 0.4, 1, 0.1], 0.46, 0.082); part(h, tor(0.115, 0.03), GOLD, [s * 0.34, 0.8, 0], [0, Math.PI / 2, s * 0.5]); }
      part(t, cyl(0.46, 0.46, 0.08, 20), '#c8302b', b, FLAT); for (const r of [0, Math.PI / 2]) part(t, box(0.2, 0.88, 0.09, 0.02), '#fff0d0', b, [0, 0, r]); part(t, tor(0.46, 0.045), GOLD, b); part(t, sph(0.13, 12, 8), GOLD, [0, 0.38, -0.55], [0, 0, 0], [1, 1, 0.7]);
      part(t, tor(0.32, 0.11), '#8a6a4a', [0, 0.68, -0.02], FLAT, [1.05, 1, 1]); return [h, t];
    } },
  { id: 'magicien', f: 'ali', name: 'Ali Magicien', rar: 'epique', box: true, desc: 'Rien dans les mains, rien dans les claquettes. Et hop !', spark: ['#ffe97a', '#ff6bd0'],
    map: { '#17357c': '#231c34', '#0f2558': '#15101f', '#e0243c': '#a63ae0', '#12306e': '#231c34', '#3f6fd0': '#a63ae0' },
    acc(m) {
      const h = bone(m.J.hd), t = bone(m.J.tor); part(h, cyl(0.46, 0.46, 0.05, 22), '#1b1626', [0, 0.76, 0]); part(h, cyl(0.33, 0.3, 0.5, 20), '#1b1626', [0, 1.02, 0]); part(h, cyl(0.315, 0.31, 0.1, 20), '#a63ae0', [0, 0.84, 0]);
      const e = bone(h, [0.05, 1.26, 0]); part(e, sph(0.13, 12, 9), '#ffffff', [0, 0.05, 0]); for (const s of [1, -1]) { part(e, sph(0.05, 8, 7), '#ffffff', [s * 0.06, 0.25, -0.02], [0, 0, s * -0.2], [0.8, 2.6, 0.6]); part(e, sph(0.026, 6, 6), '#ff9ac0', [s * 0.06, 0.25, 0.015], [0, 0, s * -0.2], [0.8, 3.2, 0.5]); part(e, sph(0.018, 6, 5), '#1b1626', [s * 0.045, 0.08, 0.118]); } part(e, sph(0.018, 6, 5), '#ff9ac0', [0, 0.045, 0.128]); dang(m, e, 0.12, 0.6);
      for (const s of [1, -1]) part(t, cone(0.08, 0.16, 4), '#a63ae0', [s * 0.09, 0.53, 0.3], [0, 0, s * Math.PI / 2]); part(t, sph(0.04, 8, 6), GOLD, [0, 0.53, 0.32]); return [h, e, t, cape(m, 0.56, -0.27, 0.9, 0.95, '#a63ae0', '#7a22b0')];
    } },
  { id: 'chef', f: 'toaster', name: 'Toastator Chef', rar: 'rare', box: true, desc: 'Au menu ce soir : tartines, tartines ou tartines.',
    map: { '#25b7a4': '#f4f1ea', '#ffc93c': '#e0243c', '#e8372c': '#2b2a36' },
    acc(m) { const h = bone(m.J.hd), t = bone(m.J.tor); part(h, cyl(0.37, 0.35, 0.3, 18), '#ffffff', [0, 0.88, 0]); for (let i = 0; i < 6; i++) { const a = i * 1.047; part(h, sph(0.21, 12, 9), '#ffffff', [Math.sin(a) * 0.27, 1.12, Math.cos(a) * 0.27]); } part(h, sph(0.27, 12, 9), '#ffffff', [0, 1.22, 0]); part(t, tor(0.24, 0.07), '#e0243c', [0, 0.6, 0.02], FLAT); part(t, cone(0.1, 0.24, 4), '#e0243c', [0, 0.46, 0.27], [Math.PI, 0, 0], [1, 1, 0.5]); return [h, t]; } },
  { id: 'abeille', f: 'eclair', name: 'Éclair Abeille', rar: 'rare', box: true, desc: 'Bzzz ! Elle pique, puis elle offre du miel.', spark: ['#ffd23e', '#fff3b0'],
    map: { '#4a35a8': '#2a2118', '#32227a': '#1a140e', '#ffd91e': '#ffcf1e', '#e0a000': '#2a2118', '#3a1fa0': '#1a140e' },
    acc(m) {
      const h = bone(m.J.hd), t = bone(m.J.tor), out = [h, t]; for (const s of [1, -1]) { const a = bone(h, [s * 0.13, 0.76, 0.06]); part(a, cyl(0.02, 0.026, 0.38, 6), '#2a2118', [s * 0.07, 0.17, 0], [0, 0, s * -0.4]); part(a, sph(0.075, 10, 8), '#ffcf1e', [s * 0.15, 0.37, 0]); dang(m, a, 0.2, 0.7, s); out.push(a);
        const w = bone(t, [s * 0.1, 0.45, -0.26]); part(w, sph(0.3, 14, 9), '#dff4ff', [s * 0.32, 0.2, 0], [0, 0, s * -0.95], [0.55, 1.2, 0.12]); part(w, sph(0.22, 12, 8), '#bfe6fb', [s * 0.27, -0.1, 0.02], [0, 0, s * -1.75], [0.55, 1.1, 0.12]); dang(m, w, 0.3, 1.2, s); out.push(w); }
      const q = bone(m.J.hips, [0, 0.03, -0.3]); q.rotation.x = 1.05; for (let i = 0; i < 4; i++) part(q, sph(0.23 - i * 0.032, 12, 9), i % 2 ? '#2a2118' : '#ffcf1e', [0, -i * 0.13, 0], [0, 0, 0], [1, 0.6, 1]); spike(q, '#2a2118', [0, -0.46, 0], [0, -1, 0], 0.2, 0.05, 6); out.push(q); return out;
    } },
  { id: 'jardin', f: 'mamie', name: 'Mamie Jardinière', rar: 'rare', box: true, desc: 'Elle parle aux fleurs. Les fleurs se tiennent à carreau.',
    map: { '#7c4bb0': '#3f8f4a', '#ffd45c': '#ff9ac0', '#ff5c8d': '#ffd23e', '#1fb0a6': '#2f6fb5', '#ff8f3c': '#ffffff' },
    acc(m) {
      const h = bone(m.J.hd); part(h, cyl(0.6, 0.64, 0.05, 24), '#f0cf80', [0, 0.74, 0], [-0.08, 0, 0]); part(h, sph(0.36, 18, 12), '#f0cf80', [0, 0.78, -0.02], [0, 0, 0], [1, 0.85, 1]); part(h, tor(0.36, 0.045), '#3f8f4a', [0, 0.79, 0], FLAT);
      for (const [a, c] of [[0.15, '#ff5c8d'], [0.75, '#ffffff'], [-0.5, '#ffd23e']]) { const x = Math.sin(a) * 0.42, z = Math.cos(a) * 0.42; for (let i = 0; i < 5; i++) { const k = i * 1.257; part(h, sph(0.055, 8, 6), c, [x + Math.sin(k) * 0.075 * Math.cos(a), 0.84 + Math.cos(k) * 0.075, z - Math.sin(k) * 0.075 * Math.sin(a)]); } part(h, sph(0.05, 8, 6), c === '#ffd23e' ? '#a85a1e' : '#ffb01e', [x * 1.09, 0.84, z * 1.09]); } return [h];
    } },
  { id: 'marais', f: 'ogre', name: 'Grognak des marais', rar: 'rare', box: true, desc: 'Des champignons lui poussent dessus. Il les trouve jolis.',
    map: { '#e2452f': '#6fae3e', '#a92a20': '#3f7228', '#ee5a40': '#93cc5a', '#2a1a2e': '#3a2a1c', '#f2a93b': '#7a5230', '#4a4350': '#5a3f28' },
    acc(m) { const t = bone(m.J.tor); for (const [x, y, z, k, c] of [[0.5, 0.98, -0.22, 1.25, '#e0243c'], [0.7, 0.86, -0.1, 0.8, '#ff9a2e'], [-0.52, 0.98, -0.24, 1, '#ff9a2e'], [-0.72, 0.84, -0.12, 0.7, '#e0243c']]) { part(t, cyl(0.055 * k, 0.075 * k, 0.24 * k, 9), '#fff0d8', [x, y + 0.1 * k, z]); part(t, sph(0.17 * k, 14, 9), c, [x, y + 0.23 * k, z], [0, 0, 0], [1, 0.72, 1]); for (let i = 0; i < 4; i++) part(t, sph(0.034 * k, 6, 5), '#ffffff', [x + Math.sin(i * 1.6 + 0.4) * 0.115 * k, y + 0.31 * k, z + Math.cos(i * 1.6 + 0.4) * 0.115 * k]); } return [t]; } },
  // ---------- anciens skins des Pass Soleil et Galaxie, maintenant en boutique ----------
  { id: 'ninja', f: 'maitre', name: 'Papi Ninja', rar: 'epique', price: 3000, desc: 'Il disparaît dans la fumée. Puis il tousse.',
    map: { '#17736f': '#262532', '#f2b632': '#d8262f', '#c8302b': '#d8262f', '#efe6d2': '#34323f', '#8f2320': '#d8262f', '#e8bd5c': '#3a3846', '#a87427': '#d8262f', '#c4933c': '#2b2a36', '#a9722f': '#1b1a24' },
    acc(m) { const t = bone(m.J.tor); sword(t, -0.05, 0.6, '#d8262f'); sword(t, 0.05, -0.6, '#d8262f'); return [t, ...scarf(m, 0.64, 0, 0.2, 0.08, '#d8262f', '#ffffff')]; } },
  { id: 'super', f: 'mamie', name: 'Super Mamie', rar: 'legendaire', price: 6000, desc: 'Plus rapide qu’une soupe qui refroidit.', spark: ['#ffd23e', '#ffffff'],
    map: { '#7c4bb0': '#2456c8', '#ffd45c': '#e0243c', '#ff5c8d': '#ffd23e', '#1fb0a6': '#e0243c', '#ff8f3c': '#ffffff' },
    acc(m) { const t = bone(m.J.tor); part(t, cyl(0.15, 0.15, 0.05, 5), '#ffd23e', [0, 0.32, 0.38], [Math.PI / 2 - 0.12, Math.PI, 0]); for (const [x, r, l] of [[-0.06, 0, 0.13], [0.06, 0, 0.13], [-0.028, 0.6, 0.09], [0.028, -0.6, 0.09]]) part(t, box(0.026, l, 0.03, 0.006), '#e0243c', [x, 0.33 - (l < 0.1 ? -0.01 : 0), 0.415], [-0.12, 0, r]); return [t, cape(m, 0.55, -0.28, 0.85, 0.95, '#e0243c', '#b81a2e')]; } },
  { id: 'soleil', f: 'bebe', name: 'Sun Roku Soleil', rar: 'legendaire', price: 6000, desc: 'La puissance du soleil, l’heure de la sieste en moins.', spark: ['#ffe14a', '#ffffff'],
    map: { '#17141f': '#ffd83a', '#2f9bd8': '#ff7a1e', '#ffd23e': '#fff3b0', '#ff7a2f': '#d8262f', '#e23c35': '#ffd83a', '#fffaf0': '#fff3c8' },
    acc(m) {
      const h = bone(m.J.hd, [0, 0.55, -0.62]); glow(h, tor(0.92, 0.05, Math.PI * 2, 28), '#ffd83a'); glow(h, tor(0.8, 0.02, Math.PI * 2, 28), '#fff6c0');
      for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, g = cone(0.1, i % 2 ? 0.26 : 0.42, 4); g.translate(0, i % 2 ? 0.13 : 0.21, 0); glow(h, g, i % 2 ? '#ffb01e' : '#ffe14a', [Math.sin(a) * 0.98, Math.cos(a) * 0.98, 0], [0, 0, -a], [1, 1, 0.5]); } return [h];
    } },
  { id: 'robot', f: 'requin', name: 'Requin Robot', rar: 'epique', price: 3000, desc: 'Cent dents en acier et une prise pour recharger.', spark: ['#5fe9ff', '#ffffff'],
    map: { '#3f86c9': '#aeb8c8', '#2b5f9c': '#6d7890', '#ff6a3e': '#20283c', '#7d8796': '#20283c', '#aab6c4': '#5fe9ff', '#1f4a7e': '#3f4a62' },
    acc(m) {
      const h = bone(m.J.hd), t = bone(m.J.tor); part(h, cyl(0.03, 0.03, 0.4, 8), '#20283c', [0, 0.95, 0]); glow(h, sph(0.09, 12, 9), '#ff4a4a', [0, 1.18, 0]);
      part(t, cyl(0.2, 0.2, 0.08, 18), '#20283c', [0, 0.42, 0.5], [Math.PI / 2 - 0.1, 0, 0]); glow(t, cyl(0.14, 0.14, 0.1, 18), '#5fe9ff', [0, 0.42, 0.51], [Math.PI / 2 - 0.1, 0, 0]);
      for (const s of [1, -1]) { part(t, cyl(0.07, 0.09, 0.42, 10), '#6d7890', [s * 0.26, 0.85, -0.42], [-0.3, 0, 0]); glow(t, sph(0.06, 8, 6), '#ffb01e', [s * 0.26, 1.06, -0.49]); } return [h, t];
    } },
  { id: 'comete', f: 'eclair', name: 'Éclair Comète', rar: 'epique', price: 3000, desc: 'Fais un vœu, vite, il est déjà reparti !', spark: ['#7fe9ff', '#ffffff'],
    map: { '#4a35a8': '#123a6e', '#32227a': '#0a2448', '#ffd91e': '#7fe9ff', '#ffb300': '#3fa8f0', '#ffc400': '#bdf4ff', '#e0a000': '#3fa8f0', '#3a1fa0': '#0a2448' },
    acc(m) {
      const o = bone(m.J.tor, [0, 0.45, -0.4]); glow(o, sph(0.2, 14, 10), '#ffffff', [0, 0, 0]);
      for (const [x, y, l, c] of [[0, 0.35, 1.25, '#7fe9ff'], [0.28, 0.15, 0.95, '#3fa8f0'], [-0.28, 0.15, 0.95, '#3fa8f0'], [0.14, 0.5, 0.8, '#e4fbff'], [-0.14, 0.5, 0.8, '#e4fbff']]) { const g = cone(0.12, l, 8); g.translate(0, l / 2, 0); glow(o, g, c, [x * 0.4, 0, 0], [-0.75 + y * 0.4, 0, -x * 1.7]); }
      dang(m, o, 0.12, 0.4); return [o];
    } },
  { id: 'fusee', f: 'toaster', name: 'Toastator Fusée', rar: 'epique', price: 3000, desc: 'Trois, deux, un, tartines ! Décollage immédiat.', spark: ['#ffb01e', '#ffffff'],
    map: { '#25b7a4': '#f4f6fb', '#ffc93c': '#e0243c', '#e8372c': '#2456c8' },
    acc(m) {
      const h = bone(m.J.hd), t = bone(m.J.tor); part(h, cone(0.2, 0.42, 16), '#e0243c', [0, 1.02, 0]); part(h, tor(0.2, 0.035), '#ffffff', [0, 0.82, 0], FLAT); glow(h, sph(0.055, 10, 8), '#ffe14a', [0, 1.25, 0]);
      for (const s of [1, -1]) { part(t, cyl(0.13, 0.13, 0.55, 14), '#e0243c', [s * 0.2, 0.3, -0.5]); part(t, cone(0.13, 0.24, 14), '#ffffff', [s * 0.2, 0.69, -0.5]); part(t, cyl(0.09, 0.14, 0.12, 12), '#5b6478', [s * 0.2, -0.02, -0.5]); spike(t, '#2456c8', [s * 0.3, 0.12, -0.5], [s, -0.5, 0], 0.34, 0.1, 4);
        const f = cone(0.1, 0.42, 10); f.rotateX(Math.PI); glow(t, f, '#ff8a1e', [s * 0.2, -0.29, -0.5]); const g = cone(0.055, 0.26, 8); g.rotateX(Math.PI); glow(t, g, '#fff3a0', [s * 0.2, -0.2, -0.44]); }
      return [h, t];
    } },
  { id: 'etoile', f: 'cosmo', name: 'Cosmo Étoile', rar: 'legendaire', price: 6000, desc: 'La vraie star de l’équipe, c’est écrit dessus.', spark: ['#ffe14a', '#ff9ad8'],
    map: { '#ff5cc8': '#ffe14a', '#f4f2f8': '#ff7ab8', '#b9b6cc': '#d84a90', '#ff7a3e': '#ffe14a', '#33307a': '#5a1a5e', '#b82a8a': '#e0a000' },
    acc(m) {
      const h = bone(m.J.hd), o = bone(m.J.tor, [0, 0.5, -0.6]); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283, g = cone(0.27, 0.72, 4); g.translate(0, 0.36, 0); glow(o, g, i % 2 ? '#ffd23e' : '#ffe97a', [Math.sin(a) * 0.3, Math.cos(a) * 0.3, 0], [0, 0, -a], [1, 1, 0.35]); } glow(o, sph(0.36, 14, 10), '#ffe14a', [0, 0, 0], [0, 0, 0], [1, 1, 0.35]);
      for (let i = 0; i < 3; i++) glow(h, new THREE.OctahedronGeometry(0.08), i % 2 ? '#ffffff' : '#ffe14a', [(i - 1) * 0.24, 1.02 - Math.abs(i - 1) * 0.1, 0.1], [0, 0, 0], [0.8, 1.4, 0.8]); dang(m, o, 0.05, 0.2); return [h, o];
    } },
  { id: 'astro', f: 'ali', name: 'Ali Astronaute', rar: 'epique', price: 3000, desc: 'Un petit pas pour Ali, une grande claquette pour l’humanité.', spark: ['#bfe9ff', '#ffffff'],
    map: { '#17357c': '#f2f5fb', '#0f2558': '#aeb9cc', '#e0243c': '#ff8a1e', '#12306e': '#f2f5fb', '#3f6fd0': '#ff8a1e' },
    acc(m) {
      const h = bone(m.J.hd), t = bone(m.J.tor); part(t, tor(0.27, 0.075), '#dfe6f2', [0, 0.6, 0], FLAT); part(t, tor(0.27, 0.03), '#ff8a1e', [0, 0.67, 0], FLAT);
      part(t, box(0.6, 0.62, 0.26, 0.08), '#dfe6f2', [0, 0.3, -0.42]); part(t, box(0.42, 0.12, 0.05, 0.02), '#ff8a1e', [0, 0.42, -0.56]); part(t, box(0.3, 0.2, 0.09, 0.03), '#5b6478', [0, 0.24, 0.3]); for (const [x, c] of [[-0.08, '#ff4a4a'], [0, '#ffe14a'], [0.08, '#5fe08a']]) glow(t, sph(0.028, 8, 6), c, [x, 0.26, 0.355]);
      for (const s of [1, -1]) { part(h, sph(0.12, 12, 9), '#dfe6f2', [s * 0.4, 0.48, 0], [0, 0, 0], [0.6, 1, 1]); part(h, cyl(0.022, 0.022, 0.3, 6), '#8f9ab4', [s * 0.42, 0.7, 0]); glow(h, sph(0.05, 8, 6), '#ff8a1e', [s * 0.42, 0.87, 0]); }
      part(h, tor(0.42, 0.045, Math.PI), '#dfe6f2', [0, 0.52, 0]); return [h, t];
    } },
  { id: 'martien', f: 'poulpe', name: 'Poulpe Martien', rar: 'epique', price: 3000, desc: 'Il vient de Mars. Il repart quand il a gagné.', spark: ['#8aff5a', '#ff8a5a'],
    map: { '#8e45c9': '#4fc24a', '#c98cf0': '#a8f07a', '#ffc2e2': '#e4ffc4', '#232a52': '#8f2a1a', '#4a58a0': '#ff8a3e', '#ff3b5c': '#ff8a3e', '#5a2490': '#1f7a34', '#d9e2ec': '#ffd23e' },
    acc(m) {
      const h = bone(m.J.hd), out = [h]; for (const s of [1, -1]) { const b = bone(h, [s * 0.2, 0.85, 0]); part(b, cyl(0.03, 0.045, 0.42, 8), '#4fc24a', [s * 0.07, 0.18, 0], [0, 0, s * -0.35]); part(b, sph(0.12, 12, 9), '#ffffff', [s * 0.15, 0.42, 0]); part(b, sph(0.065, 10, 8), '#1b1722', [s * 0.15, 0.43, 0.085]); dang(m, b, 0.2, 0.6, s); out.push(b); }
      const u = bone(m.J.tor, [0, 0.1, 0]); part(u, tor(0.52, 0.09), '#8f9ab4', [0, 0, 0], FLAT, [1, 1, 0.6]); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; glow(u, sph(0.05, 8, 6), i % 2 ? '#ffe14a' : '#ff5a4a', [Math.sin(a) * 0.6, 0, Math.cos(a) * 0.6]); } out.push(u); return out;
    } },
  { id: 'lune', f: 'ogre', name: 'Grognak Lunaire', rar: 'legendaire', price: 6000, desc: 'Il a croqué la lune. Elle avait un goût de fromage.', spark: ['#fff3c0', '#bfc8ff'],
    map: { '#e2452f': '#aab0c8', '#a92a20': '#6f7694', '#ee5a40': '#d3d8e8', '#2a1a2e': '#2a2a5c', '#f2a93b': '#3a3a8a', '#fff0c9': '#ffe98a', '#4a4350': '#fff3b0' },
    acc(m) {
      const t = bone(m.J.tor), o = bone(m.J.tor, [0, 1, -0.75]); glow(o, tor(0.62, 0.1, Math.PI * 1.35, 26), '#ffe98a', [0, 0.35, 0], [0, 0, -0.55]);
      for (const [x, y, z, r] of [[0.3, 0.75, 0.5, 0.1], [-0.34, 0.6, 0.5, 0.07], [0.12, 0.98, 0.42, 0.055]]) part(t, cyl(r, r, 0.03, 12), '#6f7694', [x, y, z], [Math.PI / 2 - 0.2, 0, 0]);
      for (const [x, y] of [[0.95, 0.9], [-0.95, 0.6], [-0.6, 1.45], [0.7, 0.1]]) glow(o, new THREE.OctahedronGeometry(0.09), '#ffffff', [x, y - 0.4, 0], [0, 0, 0], [0.7, 1.3, 0.7]); dang(m, o, 0.06, 0.2); return [t, o];
    } },
  { id: 'cosmique', f: 'bebe', name: 'Sun Roku Cosmique', rar: 'legendaire', price: 6000, desc: 'Son niveau de puissance dépasse l’heure du coucher.', spark: ['#c58aff', '#7fe9ff'],
    map: { '#17141f': '#b04aff', '#2f9bd8': '#1d1258', '#ffd23e': '#7fe9ff', '#ff7a2f': '#3a2490', '#e23c35': '#7fe9ff', '#fffaf0': '#e4d4ff' },
    acc(m) {
      const o = bone(m.J.tor, [0, 0.3, 0]), t = bone(m.J.tor); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, l = i % 2 ? 0.55 : 0.85, g = cone(0.11, l, 5); g.translate(0, l / 2, 0); glow(o, g, i % 2 ? '#7fe9ff' : '#c58aff', [Math.sin(a) * 0.55, -0.35, Math.cos(a) * 0.55 - 0.15], [Math.cos(a) * 0.25, 0, -Math.sin(a) * 0.25]); }
      for (const [x, y, z, r, c] of [[0.75, 0.9, -0.2, 0.13, '#ffb01e'], [-0.78, 0.75, -0.15, 0.1, '#5fe0a0'], [-0.6, 1.35, -0.3, 0.08, '#ff7ab8']]) { glow(t, sph(r, 12, 9), c, [x, y, z]); glow(t, tor(r * 1.6, r * 0.18), '#ffffff', [x, y, z], [1.2, 0.3, 0]); } return [o, t];
    } },
  { id: 'galaxie', f: 'maitre', name: 'Papi Galaxie', rar: 'legendaire', price: 6000, desc: 'Il a vu naître les étoiles. Il leur a dit de se coucher tôt.', spark: ['#b58aff', '#7fe9ff'],
    map: { '#17736f': '#2b1a78', '#f2b632': '#7fe9ff', '#c8302b': '#c23fd8', '#efe6d2': '#4a2fb0', '#8f2320': '#7fe9ff', '#e8bd5c': '#1d1258', '#a87427': '#c23fd8', '#c4933c': '#3a2490', '#a9722f': '#7fe9ff' },
    acc(m) {
      const t = bone(m.J.tor), o = bone(m.J.tor, [0, 0.45, -0.72]), h = bone(m.J.hd); glow(o, tor(0.86, 0.035, Math.PI * 2, 32), '#7fe9ff'); glow(o, tor(0.62, 0.02, Math.PI * 2, 28), '#e07bff');
      for (const [a, r, R, c] of [[0.5, 0.16, 0.86, '#ff9a3e'], [2.3, 0.11, 0.86, '#5fe0a0'], [4.2, 0.2, 0.86, '#c23fd8'], [5.6, 0.1, 0.62, '#ffe14a']]) { const p = [Math.sin(a) * R, Math.cos(a) * R, 0]; glow(o, sph(r, 14, 10), c, p); if (r > 0.15) glow(o, tor(r * 1.6, r * 0.16), '#ffe9b0', p, [1.2, 0.35, 0]); }
      for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; glow(h, new THREE.OctahedronGeometry(0.055), '#ffffff', [Math.sin(a) * 0.5, 0.98, Math.cos(a) * 0.5 - 0.1], [0, 0, 0], [0.8, 1.4, 0.8]); } glow(h, new THREE.OctahedronGeometry(0.13), '#7fe9ff', [0, 1.3, -0.15], [0, 0, 0], [0.8, 1.4, 0.8]);
      dang(m, o, 0.05, 0.2); return [t, o, h];
    } },
  // ---------- exclusifs au Pass Dragon ----------
  { id: 'pompier', f: 'dino', name: 'Dino Pompier', rar: 'epique', in: 'd', pass: 1, desc: 'Avant, il crachait du feu. Maintenant, il l’éteint.', spark: ['#7fd8ff', '#ffffff'],
    map: { '#5cb84a': '#d8262f', '#3a8a34': '#9a1420', '#ffeeb0': '#ffe14a', '#e8c878': '#f2b632', '#ff8a2e': '#ffffff' },
    acc(m) {
      const h = bone(m.J.hd), t = bone(m.J.tor); part(h, cyl(0.52, 0.56, 0.06, 22), '#e0243c', [0, 0.76, -0.04], [-0.1, 0, 0]); part(h, sph(0.4, 18, 12), '#e0243c', [0, 0.8, -0.04], [0, 0, 0], [1, 0.8, 1.05]); part(h, box(0.09, 0.12, 0.86, 0.03), '#ffd23e', [0, 1.1, -0.04]); part(h, cyl(0.13, 0.13, 0.05, 6), GOLD, [0, 0.93, 0.37], [Math.PI / 2 - 0.3, 0, 0]); glow(h, new THREE.OctahedronGeometry(0.06), '#ff5a2a', [0, 0.93, 0.41]);
      for (const s of [1, -1]) { part(t, cyl(0.15, 0.15, 0.6, 14), '#ffd23e', [s * 0.18, 0.45, -0.56]); part(t, sph(0.15, 12, 8), '#fff0a0', [s * 0.18, 0.75, -0.56]); part(t, cyl(0.05, 0.05, 0.1, 8), '#5b6478', [s * 0.18, 0.92, -0.56]); } return [h, t];
    } },
  { id: 'samourai', f: 'pirate', name: 'Boulet Samouraï', rar: 'epique', in: 'd', pass: 15, desc: 'Très calme, très sage. Sauf quand on touche à son riz.',
    map: { '#c9352c': '#2b2f4a', '#8f1f22': '#c8302b', '#2a1a22': '#15131c', '#2c1f33': '#c8302b', '#33506e': '#3a3f60', '#3a2228': '#1d1a28', '#54323a': '#c8302b' },
    acc(m) {
      const h = bone(m.J.hd), t = bone(m.J.tor), out = [h, t]; part(h, sph(0.46, 20, 12), '#2b2f4a', [0, 0.72, -0.02], [0, 0, 0], [1, 0.75, 1.02]); part(h, cyl(0.47, 0.62, 0.16, 20), '#c8302b', [0, 0.66, -0.06], [-0.12, 0, 0]); part(h, cyl(0.1, 0.1, 0.05, 12), GOLD, [0, 0.86, 0.42], FLAT);
      for (const s of [1, -1]) { spike(h, GOLD, [s * 0.1, 0.9, 0.4], [s * 0.75, 1, 0.1], 0.62, 0.07, 4); const b = bone(m.J['a' + (s > 0 ? 'L' : 'R')]); out.push(b); for (let i = 0; i < 3; i++) part(b, box(0.36 + i * 0.04, 0.12, 0.36, 0.03), i % 2 ? '#c8302b' : '#2b2f4a', [s * (0.06 + i * 0.05), 0.12 - i * 0.12, 0], [0, 0, s * -0.35]); }
      sword(t, -0.05, 0.6, '#c8302b'); sword(t, 0.05, -0.6, '#c8302b'); return out;
    } },
  { id: 'corsaire', f: 'gorille', name: 'Gorille Corsaire', rar: 'epique', in: 'd', pass: 30, desc: 'Son trésor ? Une montagne de bananes, bien cachée.', spark: ['#ffd23e', '#fff0a0'],
    map: { '#2fa866': '#c8302b', '#4fc94a': '#ffc93c', '#8a5a2e': '#2a1a22', '#54486a': '#5a4038', '#3d3350': '#3a2822', '#b9a2b4': '#d8b090' },
    acc(m) {
      const h = bone(m.J.hd), t = bone(m.J.tor); part(h, cyl(0.36, 0.42, 0.3, 18), '#1f1a28', [0, 0.7, -0.04]); for (let i = 0; i < 3; i++) { const a = i * 2.094 + Math.PI; part(h, box(0.86, 0.3, 0.07, 0.03), '#2b2436', [Math.sin(a) * 0.34, 0.72, Math.cos(a) * 0.34 - 0.04], [0, a, 0]); part(h, box(0.88, 0.06, 0.09, 0.02), GOLD, [Math.sin(a) * 0.34, 0.87, Math.cos(a) * 0.34 - 0.04], [0, a, 0]); }
      for (let i = 0; i < 3; i++) spike(h, i % 2 ? '#ffffff' : '#e0243c', [0.36, 0.76, -0.1], [0.5 + i * 0.25, 1, -0.5 + i * 0.2], 0.55 - i * 0.07, 0.07, 5);
      part(t, box(0.16, 1.05, 0.05, 0.02), '#6b3a20', [0.02, 0.32, 0.5], [-0.12, 0, 0.75]); part(t, box(0.24, 0.2, 0.07, 0.03), GOLD, [0.02, 0.32, 0.54], [-0.12, 0, 0.75]); return [h, t, cape(m, 0.66, -0.5, 1.15, 1.0, '#c8302b', '#8f1f22')];
    } },
  { id: 'cristal', f: 'chevalier', name: 'Sire Cristal', rar: 'legendaire', in: 'd', pass: 45, desc: 'Son armure est en cristal. Prière de ne pas éternuer.', spark: ['#d8a8ff', '#7fe9ff', '#ffffff'],
    map: { '#aebccc': '#b79aff', '#7f8ea2': '#7a5cd8', '#e4ecf4': '#eadcff', '#2f62c8': '#1fb8c8', '#d8392e': '#ff7ad0', '#ff6a4a': '#ffb0e4', '#3a3f4c': '#3a2468', '#6a7284': '#7fe9ff' },
    acc(m) {
      const t = bone(m.J.tor), h = bone(m.J.hd), out = [t, h]; const gem = (b, c, p, l, w, r) => { const g = new THREE.OctahedronGeometry(1); g.scale(w, l, w); g.translate(0, l * 0.7, 0); glow(b, g, c, p, r); };
      for (const [a, l, c] of [[0, 0.95, '#d8a8ff'], [0.5, 0.9, '#7fe9ff'], [-0.5, 0.9, '#7fe9ff'], [0.95, 0.75, '#ff9ae0'], [-0.95, 0.75, '#ff9ae0']]) gem(t, c, [0, 0.42, -0.42], l, 0.17, [-0.12, 0, -a]);
      for (const k of ['L', 'R']) { const b = bone(m.J['a' + k]), s = k === 'L' ? 1 : -1; out.push(b); gem(b, '#d8a8ff', [s * 0.06, 0.02, 0], 0.3, 0.12, [0, 0, s * -0.5]); gem(b, '#7fe9ff', [s * 0.14, 0, 0.06], 0.22, 0.09, [0.3, 0, s * -1.1]); gem(b, '#ffffff', [s * 0.02, 0.02, -0.1], 0.2, 0.08, [-0.5, 0, s * -0.1]); }
      for (const [x, l] of [[0, 0.3], [0.17, 0.22], [-0.17, 0.22]]) gem(h, x ? '#7fe9ff' : '#ffffff', [x, 0.86, 0.34], l, 0.09, [0.12, 0, -x * 1.8]);
      gem(t, '#7fe9ff', [0, 0.2, 0.42], 0.17, 0.1, [0, 0, 0]); return out;
    } },
  { id: 'dragonne', f: 'sakura', name: 'Sakura Dragon', rar: 'legendaire', in: 'd', pass: 60, desc: 'Elle a apprivoisé un dragon. Il lui a prêté ses ailes.', spark: ['#5fffb0', '#ffe14a'],
    map: { '#ff8fb8': '#18a878', '#4a2a78': '#0c5a4a', '#33265c': '#ffc93c', '#ffd04a': '#ffe97a', '#241a34': '#0f3a34', '#e0407a': '#ffc93c', '#a8643a': '#0c5a4a', '#e8f0f8': '#8affd0' },
    acc(m) { const h = bone(m.J.hd); for (const s of [1, -1]) { spike(h, '#fff0c0', [s * 0.24, 0.74, 0], [s * 0.55, 1, -0.45], 0.46, 0.09, 6); spike(h, '#18a878', [s * 0.42, 0.5, 0], [s, 0.45, -0.3], 0.3, 0.1, 4); } return [h, ...wings(m, 0.42, -0.28, 0.95, '#0c5a4a', '#2fe09a'), ...tail(m, '#18a878', '#0c5a4a', '#ffc93c', 1)]; } },
  { id: 'dragonnoir', f: 'ogre', name: 'Grognak Dragon Noir', rar: 'legendaire', in: 'd', pass: 75, desc: 'La nuit, on ne voit que ses yeux. Et ses miettes.', spark: ['#b04aff', '#ff4ad0'],
    map: { '#e2452f': '#3a3350', '#a92a20': '#211c33', '#ee5a40': '#5a4c80', '#2a1a2e': '#b04aff', '#f2a93b': '#7a22d0', '#fff0c9': '#e8c8ff', '#4a4350': '#b04aff' },
    acc(m) {
      const t = bone(m.J.tor), out = [t]; for (const [y, z, l] of [[0.98, -0.42, 0.5], [0.68, -0.52, 0.66], [0.36, -0.5, 0.5]]) { const g = cone(0.15, l, 4); g.translate(0, l / 2, 0); glow(t, g, '#b04aff', [0, y, z], [-1, 0, 0], [0.5, 1, 1]); }
      for (const s of [1, -1]) for (let i = 0; i < 3; i++) glow(t, box(0.24, 0.04, 0.03, 0.012), '#c86aff', [s * 0.27, 0.78 - i * 0.16, 0.56 - i * 0.01], [-0.12, s * 0.4, s * 0.4]); return [...out, ...wings(m, 0.8, -0.42, 1.35, '#211c33', '#8a3fd8'), ...tail(m, '#3a3350', '#211c33', '#b04aff', 1.35)];
    } },
  { id: 'dompteur', f: 'ali', name: 'Ali Dragon', rar: 'legendaire', in: 'd', pass: 90, desc: 'Des écailles, des ailes et toujours les claquettes.', spark: ['#ff7a1e', '#ffe14a'],
    map: { '#17357c': '#d8301e', '#0f2558': '#8f1a14', '#e0243c': '#ffb01e', '#12306e': '#d8301e', '#3f6fd0': '#ffb01e' },
    acc(m) {
      // capuche en tête de dragon
      const h = bone(m.J.hd); part(h, sph(0.5, 20, 14), '#d8301e', [0, 0.66, -0.12], [0, 0, 0], [1.02, 0.85, 1]); part(h, box(0.54, 0.2, 0.44, 0.09), '#d8301e', [0, 0.92, 0.36], [0.1, 0, 0]); for (const s of [1, -1]) { part(h, sph(0.1, 12, 9), '#ffffff', [s * 0.22, 1.06, 0.2]); part(h, sph(0.055, 10, 8), '#1b1722', [s * 0.23, 1.07, 0.28]); part(h, sph(0.035, 8, 6), '#8f1a14', [s * 0.12, 1.0, 0.57]); spike(h, '#fff0c0', [s * 0.25, 1.04, -0.12], [s * 0.45, 1, -0.6], 0.42, 0.08, 6); for (let i = 0; i < 2; i++) spike(h, '#ffffff', [s * (0.1 + i * 0.12), 0.85, 0.53], [0, -1, 0.05], 0.13, 0.04, 4); }
      for (let i = 0; i < 3; i++) spike(h, '#ffb01e', [0, 1.08 - i * 0.16, -0.2 - i * 0.2], [0, 1 - i * 0.35, -0.6 - i * 0.3], 0.3, 0.09, 4); return [h, ...wings(m, 0.45, -0.28, 0.95, '#8f1a14', '#ff8a1e'), ...tail(m, '#d8301e', '#8f1a14', '#ffb01e', 1)];
    } },
  { id: 'papidragon', f: 'maitre', name: 'Papi Dragon', rar: 'mythique', in: 'd', pass: 100, desc: 'Sa super attaque change : il devient un dragon géant, et il frappe deux fois plus fort !', spark: ['#ffe14a', '#5fffb0', '#ffffff'], u: { n: 'Transformation Dragon', s: 'Mode Dragon', m: 'Dragon', color: '#2fe09a' }, sup: 'kaiju',
    map: { '#17736f': '#0f7a52', '#f2b632': '#ffd23e', '#c8302b': '#ffb01e', '#efe6d2': '#18a868', '#8f2320': '#ffb01e', '#e8bd5c': '#0f7a52', '#a87427': '#ffd23e', '#c4933c': '#18a868', '#a9722f': '#ffd23e' },
    acc(m) {
      const h = bone(m.J.hd), t = bone(m.J.tor), out = [h, t]; for (const s of [1, -1]) { spike(h, '#fff0a0', [s * 0.27, 0.92, -0.08], [s * 0.7, 1, -0.35], 0.62, 0.1, 6); spike(h, '#ffd23e', [s * 0.43, 1.18, -0.2], [s * 1, 0.55, 0], 0.3, 0.06, 5); }
      for (const [y, z, l] of [[0.6, -0.28, 0.42], [0.34, -0.34, 0.52], [0.08, -0.32, 0.4]]) { const g = cone(0.12, l, 4); g.translate(0, l / 2, 0); glow(t, g, '#ffe14a', [0, y, z], [-1.05, 0, 0], [0.5, 1, 1]); }
      const o = bone(m.J.tor, [0.74, 0.82, 0.12]); glow(o, sph(0.16, 14, 10), '#5fffb0'); glow(o, sph(0.06, 10, 8), '#ffffff', [0.05, 0.06, 0.12]); glow(o, tor(0.26, 0.022, Math.PI * 2, 24), '#ffe14a', [0, 0, 0], [1.2, 0.35, 0]); dang(m, o, 0.1, 0.3); out.push(o);
      return [...out, ...pads(m, 0.95, '#5fffb0'), ...wings(m, 0.45, -0.3, 1.15, '#ffc22e', '#18c878'), ...tail(m, '#18a868', '#0f7a52', '#ffe14a', 1.1)];
    } },
  // ---------- boutique, arrivage du Pass Dragon ----------
  { id: 'papillon', f: 'cosmo', name: 'Cosmo Papillon', rar: 'legendaire', price: 6000, desc: 'Légère comme une plume, sauf quand elle cogne.', spark: ['#ff9ae0', '#7fe9ff', '#ffe14a'],
    map: { '#ff5cc8': '#ff8a3e', '#f4f2f8': '#5a2ab0', '#b9b6cc': '#3a1a80', '#ff7a3e': '#7fe9ff', '#33307a': '#24104e', '#b82a8a': '#d85a1e' },
    acc(m) {
      const out = []; for (const s of [1, -1]) { const w = bone(m.J.tor, [s * 0.12, 0.42, -0.32]); w.rotation.y = s * 0.3; out.push(w);
        for (const [a, l, k, c, d] of [[0.85, 1.15, 0.62, '#3a1a80', 0], [0.85, 1.02, 0.5, '#ff8a3e', 0.03], [0.85, 0.55, 0.3, '#ffe14a', 0.06], [2.05, 0.8, 0.66, '#3a1a80', 0], [2.05, 0.68, 0.52, '#ff5ab8', 0.03], [2.05, 0.36, 0.3, '#7fe9ff', 0.06]]) { const g = sph(0.5, 16, 10); g.translate(0, 0.55, 0); glow(w, g, c, [0, 0, d], [0, 0, -s * a], [k, l, 0.05]); }
        const u = bone(m.J.hd, [s * 0.14, 0.92, 0.05]); part(u, cyl(0.018, 0.026, 0.42, 6), '#24104e', [s * 0.09, 0.18, 0], [0, 0, s * -0.45]); glow(u, sph(0.07, 10, 8), '#ffe14a', [s * 0.19, 0.38, 0]); dang(m, u, 0.2, 0.7, s); out.push(u); dang(m, w, 0.3, 0.9, s); } return out;
    } },
  { id: 'chateau', f: 'toaster', name: 'Toastator Château', rar: 'epique', price: 3000, desc: 'Un château fort qui fait du pain. Le roi est ravi.',
    map: { '#25b7a4': '#b8b0a4', '#ffc93c': '#2f62c8', '#e8372c': '#c8302b' },
    acc(m) {
      const h = bone(m.J.hd); for (const s of [1, -1]) { part(h, cyl(0.17, 0.19, 0.56, 14), '#cfc6b8', [s * 0.4, 0.92, -0.05]); part(h, cyl(0.21, 0.19, 0.1, 14), '#9a9286', [s * 0.4, 1.2, -0.05]); part(h, cone(0.24, 0.42, 14), '#2f62c8', [s * 0.4, 1.46, -0.05]); part(h, box(0.07, 0.15, 0.04, 0.015), '#3a2f3a', [s * 0.4, 0.98, 0.13]); part(h, cyl(0.014, 0.014, 0.3, 6), GOLD, [s * 0.4, 1.76, -0.05]); part(h, box(0.2, 0.12, 0.02, 0.008), '#e0243c', [s * 0.4 + 0.1, 1.84, -0.05]); }
      for (let i = -1; i <= 1; i++) part(h, box(0.13, 0.15, 0.13, 0.02), '#cfc6b8', [i * 0.18, 0.8, 0.24]); return [h, cape(m, 0.55, -0.42, 1.0, 0.85, '#c8302b', '#ffc93c')];
    } },
  { id: 'sherif', f: 'mamie', name: 'Mamie Shérif', rar: 'epique', price: 3000, desc: 'Cette ville est trop petite pour deux tricots.',
    map: { '#7c4bb0': '#a8622e', '#ffd45c': '#e8c890', '#ff5c8d': '#c8302b', '#1fb0a6': '#6b3a20', '#ff8f3c': '#ffd23e' },
    acc(m) {
      const h = bone(m.J.hd), t = bone(m.J.tor); part(h, cyl(0.68, 0.68, 0.05, 26), '#8a5228', [0, 0.78, -0.02], [-0.08, 0, 0], [1.05, 1, 0.92]); for (const s of [1, -1]) part(h, box(0.16, 0.07, 0.95, 0.03), '#8a5228', [s * 0.62, 0.85, -0.02], [0, 0, s * 0.6]); part(h, cyl(0.29, 0.38, 0.42, 18), '#a8622e', [0, 1.0, -0.04]); part(h, sph(0.29, 16, 9), '#a8622e', [0, 1.2, -0.04], [0, 0, 0], [1, 0.4, 0.8]); part(h, cyl(0.385, 0.395, 0.09, 18), '#3a2018', [0, 0.85, -0.04]);
      const star = (b, p, k) => { for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283, g = cone(0.062 * k, 0.17 * k, 4); g.translate(0, 0.085 * k, 0); part(b, g, GOLD, [p[0] + Math.sin(a) * 0.04 * k, p[1] + Math.cos(a) * 0.04 * k, p[2]], [0, 0, -a], [1, 1, 0.5]); } part(b, sph(0.06 * k, 10, 8), '#fff0a0', p, [0, 0, 0], [1, 1, 0.7]); }; star(t, [0.16, 0.36, 0.36], 0.9); star(h, [0, 0.94, 0.37], 0.8);
      part(t, cone(0.24, 0.24, 4), '#c8302b', [0, 0.46, 0.25], [Math.PI - 0.2, 0, 0], [1, 1, 0.5]); return [h, t];
    } },
  { id: 'plongeur', f: 'cactus', name: 'Piquant Plongeur', rar: 'rare', price: 1500, desc: 'Un cactus sous l’eau. Le poisson est très étonné.', spark: ['#bff0ff', '#ffffff'],
    map: { '#4fae5a': '#2f9fc8', '#2f8544': '#1c6f98', '#c98a48': '#ffd23e', '#d8392e': '#ff7a2e', '#8a4a2a': '#1b2a3c', '#3a2418': '#1b2a3c' },
    acc(m) {
      const t = bone(m.J.tor), h = bone(m.J.hd); for (const s of [1, -1]) { part(t, cyl(0.16, 0.16, 0.62, 14), '#ffb01e', [s * 0.19, 0.4, -0.52]); part(t, sph(0.16, 12, 8), '#ffd23e', [s * 0.19, 0.71, -0.52]); part(t, cyl(0.05, 0.05, 0.1, 8), '#5b6478', [s * 0.19, 0.89, -0.52]); part(t, box(0.09, 0.62, 0.05, 0.02), '#1b2a3c', [s * 0.24, 0.42, 0.36], [-0.1, 0, 0]); }
      part(h, cyl(0.045, 0.045, 0.85, 10), '#ff7a2e', [0.5, 0.88, 0.05]); part(h, tor(0.1, 0.045, Math.PI), '#ff7a2e', [0.4, 1.3, 0.05]); part(h, cyl(0.05, 0.05, 0.12, 10), '#ffffff', [0.3, 1.27, 0.05]); glow(t, cyl(0.1, 0.1, 0.05, 16), '#7fe9ff', [0, 0.36, 0.42], [Math.PI / 2 - 0.1, 0, 0]); return [t, h];
    } },
  { id: 'sorbet', f: 'glace', name: 'Glace à la fraise', rar: 'rare', price: 1500, desc: 'Deux boules, une cerise et un énorme coup de poing.', spark: ['#ff9ac0', '#ffffff'],
    map: { '#8fdcff': '#ff9ec4', '#3f9be0': '#e85a90', '#dff7ff': '#fff0f6', '#27408f': '#c88a48', '#c4efff': '#ffd0e2', '#4a86c8': '#a8642e' },
    acc(m) {
      const h = bone(m.J.hd), C = ['#ffe14a', '#5fd8ff', '#8aff7a', '#ffffff']; part(h, sph(0.36, 18, 12), '#fff4e4', [0, 0.98, 0], [0, 0, 0], [1.05, 0.8, 1.05]); part(h, sph(0.26, 16, 11), '#ff7ab0', [0, 1.26, 0]); part(h, sph(0.12, 14, 10), '#d8162e', [0, 1.55, 0.02]); part(h, cyl(0.012, 0.016, 0.26, 6), '#3a7a2e', [0.05, 1.74, 0], [0, 0, -0.35]);
      for (let i = 0; i < 12; i++) { const a = i * 2.4, y = i % 3, r = [0.36, 0.3, 0.23][y]; part(h, box(0.035, 0.12, 0.035, 0.012), C[i % 4], [Math.sin(a) * r, 1.02 + y * 0.13, Math.cos(a) * r], [i, a, 0.8]); }
      part(h, cyl(0.075, 0.075, 0.62, 12), '#c88a48', [-0.34, 1.32, -0.12], [0, 0, 0.5]); part(h, cyl(0.079, 0.079, 0.1, 12), '#8a5228', [-0.42, 1.46, -0.12], [0, 0, 0.5]); return [h];
    } },
  ...firstSkins({ crown, cape, pads }),
];
export const SKINS = Object.fromEntries(S.map(s => [s.id, s]));
export const SHOP = S.filter(s => s.price), PASS_SKINS = S.filter(s => s.pass), BOX_SKINS = S.filter(s => s.box), FIRST_SKINS = S.filter(s => s.first);
export const skinsOf = f => S.filter(s => s.f === f);

// construit les accessoires d'un skin la première fois qu'il est porté ; renvoie les articulations à montrer ou cacher
export function buildAcc(m, id, mat) {
  const roots = SKINS[id].acc?.(m) || []; for (const b of roots) if (b.userData.parts) finalize(b, mat, true, false); return roots;
}
