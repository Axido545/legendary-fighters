// Cinq combattants de plus : dino, samouraï, cactus, gorille et chevalier, avec leurs objets.
import * as THREE from 'three';
import { bone, part, glow, spike, dang, finalize, limb, makeRig, face, sph, cyl, cone, box, tor, lathe } from './models.js';
const FLAT = [Math.PI / 2, 0, 0], LR = [['L', 1], ['R', -1]];

// 14. DINO CROC
function buildDino(mat) {
  const m = makeRig({ leg: 0.56, foot: 0.1, torso: 0.74, sw: 0.36, sy: 0.5, hw: 0.21, arm: 0.6, c: 0.86 }), J = m.J, skin = '#5cb84a', dark = '#3a8a34', pale = '#ffeeb0', org = '#ff8a2e', claw = '#fff8e4';
  part(J.tor, lathe([[0, -0.16], [0.38, -0.1], [0.45, 0.12], [0.41, 0.4], [0.3, 0.64], [0.2, 0.78], [0, 0.84]]), skin); part(J.tor, sph(0.38, 18, 12), pale, [0, 0.2, 0.13], [0, 0, 0], [0.86, 1.2, 0.95]);
  for (let i = 0; i < 4; i++) part(J.tor, box(0.44 - Math.abs(i - 1) * 0.06, 0.025, 0.03, 0.01), '#e8c878', [0, 0.02 + i * 0.15, 0.49 - Math.abs(i - 1.3) * 0.045]);
  for (const [y, z, l] of [[0.66, -0.26, 0.26], [0.42, -0.38, 0.34], [0.14, -0.43, 0.32]]) spike(J.tor, org, [0, y, z], [0, 0.55, -1], l, 0.12, 4);
  part(J.hips, sph(0.4, 16, 12), skin, [0, -0.05, -0.02], [0, 0, 0], [1.05, 0.75, 0.98]);
  let t = bone(J.hips, [0, -0.02, -0.3]); t.rotation.x = 1.15;
  for (let i = 0; i < 4; i++) { if (i) { t = bone(t, [0, -0.29, 0]); t.rotation.x = 0.16; } part(t, cyl(0.24 - i * 0.05, 0.19 - i * 0.05, 0.34, 12), skin, [0, -0.14, 0]); spike(t, org, [0, -0.12, -0.17 + i * 0.045], [0, 0.35, -1], 0.24 - i * 0.03, 0.09 - i * 0.012, 4); dang(m, t, 0.12, 0.4, -i); }
  for (const [k, s] of LR) {
    limb(J['l' + k], 0.28, 0.2, 0.15, skin); limb(J['k' + k], 0.28, 0.15, 0.13, dark); part(J['f' + k], box(0.29, 0.14, 0.44, 0.06), dark, [0, -0.02, 0.1]); for (const x of [-0.09, 0, 0.09]) spike(J['f' + k], claw, [x, -0.05, 0.29], [0, -0.05, 1], 0.13, 0.045);
    part(J['a' + k], sph(0.14, 12, 9), skin, [s * 0.01, 0, 0]); limb(J['a' + k], 0.3, 0.12, 0.1, skin); limb(J['e' + k], 0.26, 0.1, 0.1, dark); part(J['h' + k], sph(0.135, 12, 9), dark, [0, -0.03, 0]); for (const x of [-0.07, 0, 0.07]) spike(J['h' + k], claw, [x, -0.1, 0.05], [x * 2, -1, 0.5], 0.13, 0.035, 5);
  }
  const cy = 0.4; part(J.hd, cyl(0.2, 0.26, 0.3), skin); part(J.hd, sph(0.42, 22, 16), skin, [0, cy, 0], [0, 0, 0], [1, 0.98, 1]); part(J.hd, sph(0.34, 20, 14), skin, [0, cy - 0.04, 0.33], [0, 0, 0], [1.02, 0.72, 1.02]); part(J.hd, sph(0.32, 18, 12), pale, [0, cy - 0.17, 0.28], [0, 0, 0], [0.98, 0.56, 1]);
  for (const [k, s] of LR) { part(J.hd, sph(0.035, 8, 6), dark, [s * 0.1, cy + 0.08, 0.63]); part(J.hd, sph(0.17, 12, 9), skin, [s * 0.2, cy + 0.25, 0.14]); part(J.hd, sph(0.07, 8, 6), '#ff9d7a', [s * 0.29, cy - 0.06, 0.4], [0, 0, 0], [0.6, 0.7, 1]); }
  for (const [y, z, l] of [[0.44, 0.08, 0.26], [0.4, -0.16, 0.34], [0.2, -0.36, 0.32]]) spike(J.hd, org, [0, cy + y - 0.05, z], [0, 1, z * 2.2 - 0.1], l, 0.11, 4);
  face(m, { cy, rx: 0.46, ry: 0.5, rz: 0.4, ex: 0.2, ey: 0.24, er: 0.125, my: -0.13, mw: 0.19, pr: 0.5, pupil: '#1c2a10', brow: dark, browT: 0.055, browA: 0.4, browY: 1.25, teeth: false, lip: dark }); m.F.mouth.position.z = 0.62;
  for (let i = -3; i <= 3; i++) spike(m.F.mouth, '#ffffff', [i * 0.05, 0.12 - Math.abs(i) * 0.012, 0.05], [0, -1, 0.1], 0.1, 0.03, 4);
  finalize(m.root, mat); return m;
}

// 15. SAKURA TRANCHE-VENT
function buildSakura(mat) {
  const m = makeRig({ leg: 0.7, foot: 0.09, torso: 0.6, sw: 0.28, sy: 0.47, hw: 0.14, arm: 0.68, c: 0.94 }), J = m.J, kim = '#ff8fb8', hak = '#4a2a78', arm = '#33265c', gold = '#ffd04a', white = '#fff6ee', skin = '#f7cda6', hair = '#241a34';
  part(J.tor, lathe([[0, -0.1], [0.25, -0.08], [0.27, 0.1], [0.31, 0.32], [0.27, 0.46], [0.13, 0.58], [0, 0.6]]), kim); for (const s of [1, -1]) part(J.tor, box(0.08, 0.42, 0.04, 0.015), white, [s * 0.07, 0.4, 0.255], [-0.15, 0, s * 0.42]);
  for (let i = 0; i < 3; i++) part(J.tor, cyl(0.29 - i * 0.008, 0.295 - i * 0.008, 0.08, 16), i % 2 ? gold : arm, [0, 0.0 + i * 0.085, 0]); part(J.tor, sph(0.07, 10, 8), gold, [0, 0.09, 0.29], [0, 0, 0], [1, 1, 0.5]);
  const k0 = bone(J.tor, [0, 0.12, -0.27]); for (const s of [1, -1]) { part(k0, sph(0.15, 12, 8), '#e0407a', [s * 0.16, 0.04, 0], [0, 0, s * 0.35], [1.2, 0.75, 0.4]); part(k0, box(0.1, 0.42, 0.03, 0.012), '#e0407a', [s * 0.08, -0.24, -0.02], [0, 0, s * 0.15]); } dang(m, k0, 0.12, 0.5);
  part(J.hips, lathe([[0.27, 0.05], [0.34, -0.14], [0.42, -0.34], [0.4, -0.36], [0.24, 0]], 22), hak); part(J.hips, tor(0.41, 0.022, Math.PI * 2, 24), gold, [0, -0.34, 0], FLAT);
  for (const [k, s] of LR) {
    limb(J['l' + k], 0.35, 0.17, 0.17, hak); part(J['k' + k], cyl(0.17, 0.21, 0.27, 14), hak, [0, -0.11, 0]); part(J['k' + k], cyl(0.09, 0.085, 0.16), white, [0, -0.28, 0]); part(J['f' + k], box(0.16, 0.1, 0.3, 0.045), white, [0, 0.0, 0.06]); part(J['f' + k], box(0.18, 0.05, 0.34, 0.02), '#a8643a', [0, -0.065, 0.06]);
    limb(J['a' + k], 0.34, 0.11, 0.11, kim); for (let i = 0; i < 3; i++) part(J['a' + k], box(0.25 - i * 0.02, 0.1, 0.27, 0.035), i % 2 ? gold : arm, [s * (0.05 + i * 0.02), 0.06 - i * 0.09, 0], [0, 0, s * 0.35]);
    part(J['e' + k], cyl(0.12, 0.2, 0.27, 14), kim, [0, -0.11, 0]); part(J['e' + k], tor(0.19, 0.022), white, [0, -0.24, 0], FLAT); limb(J['e' + k], 0.3, 0.08, 0.075, skin); part(J['h' + k], sph(0.1, 12, 9), skin, [0, -0.02, 0]);
  }
  const cy = 0.37; part(J.hd, cyl(0.08, 0.1, 0.18), skin); part(J.hd, sph(0.385, 22, 16), skin, [0, cy, 0], [0, 0, 0], [1, 1, 0.95]); part(J.hd, sph(0.035, 8, 6), '#e0a07a', [0, cy - 0.07, 0.38]);
  part(J.hd, new THREE.SphereGeometry(0.415, 22, 12, 0, Math.PI * 2, 0, 1.5), hair, [0, cy + 0.01, -0.03], [-0.45, 0, 0], [1.02, 1.03, 1]); for (let i = -2; i <= 2; i++) part(J.hd, box(0.15, 0.2, 0.05, 0.022), hair, [i * 0.115, cy + 0.24 - Math.abs(i) * 0.02, 0.325 - Math.abs(i) * 0.045], [-0.3, i * 0.28, 0]);
  for (const [k, s] of LR) { part(J.hd, sph(0.075, 10, 8), '#ff9fae', [s * 0.24, cy - 0.12, 0.275], [0, 0, 0], [1, 0.6, 0.6]); const b = bone(J.hd, [s * 0.36, cy + 0.02, 0.12]); part(b, cyl(0.06, 0.035, 0.42, 8), hair, [0, -0.2, 0]); part(b, cyl(0.065, 0.06, 0.05, 8), gold, [0, -0.3, 0]); dang(m, b, 0.1, 0.4); }
  part(J.hd, tor(0.4, 0.032, Math.PI * 2, 24), '#e0407a', [0, cy + 0.17, 0.0], [Math.PI / 2 - 0.12, 0, 0], [1, 1, 1]);
  let p = bone(J.hd, [0, cy + 0.36, -0.26]); part(p, sph(0.14, 12, 9), hair); part(p, tor(0.11, 0.035), gold, [0, 0.02, -0.06], [0.7, 0, 0]); for (let i = 0; i < 3; i++) { p = bone(p, [0, i ? -0.26 : 0.02, i ? 0 : -0.1]); p.rotation.x = i ? 0.1 : 0.6; part(p, sph(0.13 - i * 0.02, 10, 8), hair, [0, -0.14, 0], [0, 0, 0], [0.9, 1.5, 0.7]); dang(m, p, 0.16, 0.6, -i); }
  const fl = bone(J.hd, [0.33, cy + 0.3, 0.12]); for (let i = 0; i < 5; i++) { const a = i * 1.257; part(fl, sph(0.075, 8, 6), '#ffc4dc', [Math.cos(a) * 0.075, Math.sin(a) * 0.075, 0.03], [0, 0, 0], [1, 1, 0.45]); } part(fl, sph(0.045, 8, 6), gold, [0, 0, 0.06]);
  face(m, { cy, rx: 0.385, ry: 0.385, rz: 0.37, ex: 0.15, ey: 0.01, er: 0.105, my: -0.2, mw: 0.075, pr: 0.58, pupil: '#5a2468', brow: hair, browT: 0.032, browA: 0.5, browY: 1.5, lip: '#e0567a' });
  // katana
  J.wp.rotation.x = 2.2; part(J.wp, cyl(0.036, 0.036, 0.32, 8), arm, [0, 0, 0]); for (let i = 0; i < 3; i++) part(J.wp, tor(0.038, 0.012, Math.PI * 2, 8), gold, [0, -0.09 + i * 0.09, 0], FLAT); part(J.wp, cyl(0.1, 0.1, 0.03, 12), gold, [0, 0.17, 0]); for (let i = 0; i < 6; i++) part(J.wp, box(0.03, 0.22, 0.09 - i * 0.004, 0.012), i % 2 ? '#e8f0f8' : '#ffffff', [0, 0.28 + i * 0.19, -i * i * 0.007], [-i * 0.035, 0, 0]);
  m.wpBase = 2.2; m.tip = [0, 1.3, -0.15]; finalize(m.root, mat); return m;
}

// 16. SEÑOR PIQUANT
const cactusParts = (b, c, c2, w) => { // tronc côtelé, deux bras et une fleur : sert aussi aux cactus géants
  part(b, cyl(0.5, 0.56, 2.2, 14), c, [0, 1.1, 0]); part(b, sph(0.5, 16, 10), c, [0, 2.2, 0]); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; part(b, cyl(0.07, 0.08, 2.3, 6), c2, [Math.sin(a) * 0.51, 1.12, Math.cos(a) * 0.51]); for (let j = 0; j < 4; j++) spike(b, w, [Math.sin(a + 0.39) * 0.5, 0.4 + j * 0.55, Math.cos(a + 0.39) * 0.5], [Math.sin(a + 0.39), 0.2, Math.cos(a + 0.39)], 0.24, 0.04, 4); }
  for (const s of [1, -1]) { const y = s > 0 ? 1.2 : 0.85; part(b, cyl(0.24, 0.24, 0.6, 10), c, [s * 0.75, y, 0], [0, 0, Math.PI / 2]); part(b, sph(0.25, 10, 8), c, [s * 1.05, y, 0]); part(b, cyl(0.23, 0.24, 0.7, 10), c, [s * 1.05, y + 0.36, 0]); part(b, sph(0.23, 10, 8), c, [s * 1.05, y + 0.72, 0]); for (let j = 0; j < 3; j++) spike(b, w, [s * 1.27, y + 0.1 + j * 0.28, 0], [s, 0.2, 0], 0.22, 0.04, 4); }
  for (let i = 0; i < 6; i++) { const a = i * 1.047; part(b, sph(0.19, 8, 6), '#ff6aa8', [Math.sin(a) * 0.22, 2.74, Math.cos(a) * 0.22], [0, 0, 0], [1, 0.55, 1]); } part(b, sph(0.14, 8, 6), '#ffd84a', [0, 2.8, 0]);
};
function buildCactus(mat) {
  const m = makeRig({ leg: 0.54, foot: 0.1, torso: 0.7, sw: 0.4, sy: 0.46, hw: 0.17, arm: 0.72, c: 0.84 }), J = m.J, g = '#4fae5a', g2 = '#2f8544', w = '#fff6d8', hat = '#c98a48', band = '#d8392e', boot = '#8a4a2a', gold = '#ffc93c';
  part(J.tor, lathe([[0, -0.16], [0.33, -0.12], [0.39, 0.1], [0.38, 0.42], [0.33, 0.62], [0.2, 0.72], [0, 0.74]]), g); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, x = Math.sin(a), z = Math.cos(a); part(J.tor, cyl(0.035, 0.045, 0.62, 5), g2, [x * 0.375, 0.24, z * 0.375]); if (i % 2) for (const y of [0.06, 0.4]) spike(J.tor, w, [x * 0.39, y, z * 0.39], [x, 0.2, z], 0.13, 0.024, 4); }
  part(J.tor, tor(0.27, 0.085), band, [0, 0.66, 0.02], FLAT); const bd = bone(J.tor, [0, 0.62, 0.27]); part(bd, cone(0.2, 0.32, 3), band, [0, -0.11, 0.05], [Math.PI, 0, 0], [1, 1, 0.35]); for (const x of [-0.06, 0.06]) part(bd, sph(0.024, 6, 5), w, [x, -0.05, 0.1]); dang(m, bd, 0.08, 0.4);
  part(J.hips, sph(0.35, 14, 10), g, [0, -0.04, 0], [0, 0, 0], [1.05, 0.72, 1]); part(J.hips, tor(0.37, 0.05), boot, [0, 0.0, 0], [Math.PI / 2 - 0.08, 0, 0]); part(J.hips, box(0.2, 0.16, 0.06, 0.03), gold, [0, 0.0, 0.4]);
  for (const [k, s] of LR) {
    limb(J['l' + k], 0.27, 0.165, 0.15, g); limb(J['k' + k], 0.27, 0.15, 0.13, g); part(J['k' + k], cyl(0.185, 0.155, 0.22), boot, [0, -0.17, 0]); part(J['k' + k], tor(0.18, 0.022), gold, [0, -0.07, 0], FLAT); part(J['f' + k], box(0.21, 0.15, 0.4, 0.065), boot, [0, -0.015, 0.09]); part(J['f' + k], cone(0.06, 0.18, 5), gold, [0, 0.0, -0.17], [-Math.PI / 2, 0, 0]);
    part(J['a' + k], sph(0.165, 12, 9), g, [s * 0.01, 0, 0]); limb(J['a' + k], 0.36, 0.14, 0.13, g); limb(J['e' + k], 0.32, 0.13, 0.14, g); part(J['h' + k], sph(0.17, 12, 9), g, [0, -0.03, 0]);
    for (const [q, y] of [['a', -0.1], ['a', -0.26], ['e', -0.1], ['e', -0.24]]) for (const [x, z] of [[s, 0.2], [s * 0.2, 1], [s * 0.2, -1]]) spike(J[q + k], w, [x * 0.125, y, z * 0.125], [x, 0, z], 0.12, 0.022, 4);
    for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.6; spike(J['h' + k], w, [Math.sin(a) * 0.1, -0.12, Math.cos(a) * 0.1], [Math.sin(a), -1, Math.cos(a)], 0.14, 0.028, 4); }
  }
  const cy = 0.38; part(J.hd, cyl(0.37, 0.38, 0.4, 18), g, [0, cy - 0.05, 0]); part(J.hd, sph(0.385, 22, 14), g, [0, cy + 0.13, 0]); part(J.hd, sph(0.38, 20, 12), g, [0, cy - 0.2, 0], [0, 0, 0], [1, 0.6, 1]);
  for (let i = 0; i < 9; i++) { const a = 0.95 + i / 8 * 4.38, x = Math.sin(a), z = Math.cos(a); part(J.hd, cyl(0.03, 0.035, 0.52, 5), g2, [x * 0.375, cy - 0.03, z * 0.375]); spike(J.hd, w, [x * 0.39, cy - 0.12 + (i % 2) * 0.2, z * 0.39], [x, 0.2, z], 0.13, 0.024, 4); }
  for (const s of [1, -1]) part(J.hd, cone(0.075, 0.36, 7), '#3a2418', [s * 0.17, cy - 0.12, 0.4], [0.1, s * -0.4, s * -1.35]);
  face(m, { cy, rx: 0.39, ry: 0.44, rz: 0.385, ex: 0.15, ey: 0.08, er: 0.1, my: -0.22, mw: 0.095, pr: 0.52, pupil: '#2a1a10', brow: '#3a2418', browT: 0.05, browA: 0.5, browY: 1.35, lip: g2 });
  const H = bone(J.hd, [0, cy + 0.31, -0.02]); H.rotation.x = -0.12; part(H, cyl(0.68, 0.68, 0.05, 26), hat, [0, 0, 0], [0, 0, 0], [1, 1, 0.86]); part(H, tor(0.66, 0.05, Math.PI * 2, 26), hat, [0, 0.05, 0], FLAT, [1, 0.86, 1]); part(H, lathe([[0, 0.42], [0.2, 0.45], [0.31, 0.38], [0.37, 0]], 20), hat); part(H, cyl(0.365, 0.375, 0.1, 20), band, [0, 0.06, 0]); part(H, sph(0.075, 5, 4), gold, [0, 0.08, 0.37], [0, 0, 0], [1, 1, 0.4]);
  finalize(m.root, mat); return m;
}

// 17. GORILLE BANANE
const banane = (b, k, p, r = 0, c = '#ffd92e', t = '#6b4a1e') => { for (let i = -2; i <= 2; i++) { const a = i * 0.42 + r, x = Math.sin(a) * 0.62, y = -Math.cos(a) * 0.62 + 0.62; part(b, cyl((0.17 - Math.abs(i + 0.5) * 0.028) * k, (0.17 - Math.abs(i - 0.5) * 0.028) * k, 0.3 * k, 7), c, [p[0] + x * k, p[1] + y * k, p[2]], [0, 0, a + Math.PI / 2]); if (Math.abs(i) === 2) part(b, sph(0.085 * k, 7, 5), t, [p[0] + Math.sin(a + i * 0.12) * 0.64 * k, p[1] + (0.62 - Math.cos(a + i * 0.12) * 0.64) * k, p[2]]); } };
function buildGorille(mat) {
  const m = makeRig({ leg: 0.48, foot: 0.1, torso: 0.78, sw: 0.54, sy: 0.6, hw: 0.22, arm: 1.0, c: 0.82 }), J = m.J, fur = '#54486a', fur2 = '#3d3350', chest = '#b9a2b4', skin = '#c9a894', short = '#2fa866', leaf = '#4fc94a', gold = '#ffd92e';
  part(J.tor, lathe([[0, -0.14], [0.38, -0.1], [0.44, 0.12], [0.55, 0.42], [0.46, 0.66], [0.26, 0.8], [0, 0.84]]), fur); for (const s of [1, -1]) part(J.tor, sph(0.27, 16, 12), chest, [s * 0.18, 0.44, 0.31], [0, 0, 0], [0.95, 0.85, 0.7]); part(J.tor, sph(0.3, 16, 10), chest, [0, 0.12, 0.22], [0, 0, 0], [0.95, 0.85, 0.8]);
  // régime de bananes dans le dos
  part(J.tor, box(0.1, 0.95, 0.05, 0.02), '#8a5a2e', [0.12, 0.36, 0.5], [-0.12, 0, 0.75]); const bg = bone(J.tor, [0, 0.42, -0.52]); for (const [x, r] of [[-0.24, -0.5], [0, 0], [0.24, 0.5]]) { banane(bg, 0.62, [x, -0.3, x ? 0.04 : -0.1], r + Math.PI / 2 * 0); } part(bg, sph(0.1, 8, 6), '#6b8a2e', [0, 0.12, 0]); dang(m, bg, 0.05, 0.3);
  part(J.hips, lathe([[0.4, 0.07], [0.45, -0.1], [0.42, -0.24], [0.2, -0.28], [0.2, 0]]), short); part(J.hips, tor(0.41, 0.045), gold, [0, 0.03, 0], FLAT); for (const [x, y] of [[0.2, -0.1], [-0.2, -0.14]]) part(J.hips, sph(0.06, 8, 6), gold, [x, y, 0.385], [0, 0, 0], [1, 1, 0.4]);
  for (const [k, s] of LR) {
    part(J['l' + k], cyl(0.2, 0.23, 0.18), short, [0, -0.07, 0]); limb(J['l' + k], 0.24, 0.19, 0.16, fur); limb(J['k' + k], 0.24, 0.16, 0.14, fur2); part(J['f' + k], box(0.28, 0.13, 0.44, 0.06), skin, [0, -0.02, 0.1]);
    part(J['a' + k], sph(0.25, 14, 10), fur, [s * 0.04, 0.02, 0]); limb(J['a' + k], 0.5, 0.19, 0.17, fur); limb(J['e' + k], 0.46, 0.17, 0.19, fur2); part(J['e' + k], tor(0.185, 0.03), gold, [0, -0.36, 0], FLAT); part(J['h' + k], sph(0.22, 14, 10), skin, [0, -0.05, 0]); for (const x of [-0.12, -0.04, 0.04, 0.12]) part(J['h' + k], sph(0.075, 8, 6), skin, [x, -0.17, 0.07]);
  }
  const cy = 0.32; part(J.hd, sph(0.4, 22, 16), fur, [0, cy, 0], [0, 0, 0], [1, 1.02, 0.95]); part(J.hd, sph(0.24, 14, 10), fur2, [0, cy + 0.36, -0.08], [0, 0, 0], [0.85, 0.9, 1.1]); part(J.hd, sph(0.33, 18, 12), skin, [0, cy + 0.04, 0.13], [0, 0, 0], [1.02, 0.78, 0.85]); part(J.hd, sph(0.3, 18, 12), skin, [0, cy - 0.17, 0.2], [0, 0, 0], [1.12, 0.72, 0.9]); part(J.hd, box(0.56, 0.1, 0.16, 0.05), fur2, [0, cy + 0.21, 0.33]);
  for (const [k, s] of LR) { part(J.hd, sph(0.12, 10, 8), skin, [s * 0.42, cy + 0.02, -0.02], [0, 0, 0], [0.5, 1, 0.8]); part(J.hd, sph(0.04, 8, 6), '#6a4a50', [s * 0.06, cy - 0.06, 0.45]); }
  for (let i = -1; i <= 1; i++) { const l = bone(J.hd, [i * 0.1, cy + 0.52, -0.06]); l.rotation.z = -i * 0.7; part(l, sph(0.13, 8, 6), leaf, [0, 0.2, 0], [0, 0, 0], [0.7, 1.9, 0.3]); dang(m, l, 0.12, 0.4, i); }
  face(m, { cy, rx: 0.4, ry: 0.4, rz: 0.4, ex: 0.135, ey: 0.07, er: 0.09, my: -0.2, mw: 0.14, pr: 0.5, pupil: '#2a1410', brow: fur2, browT: 0.06, browA: 0.4, browY: 1.35, lip: '#8f6a62' }); m.F.mouth.position.z = 0.46;
  finalize(m.root, mat); return m;
}

// 18. SIRE CASSEROLE
export function lidParts(b, k = 1, p = [0, 0, 0], c = ['#aebccc', '#e4ecf4', '#d8392e']) { const at = z => [p[0], p[1], p[2] + z * k]; part(b, cyl(0.46 * k, 0.5 * k, 0.07 * k, 24), c[0], at(0), FLAT); part(b, sph(0.42 * k, 20, 10), c[1], at(0.02), [0, 0, 0], [1, 1, 0.32]); part(b, tor(0.48 * k, 0.045 * k, Math.PI * 2, 26), c[0], at(0)); part(b, cyl(0.05 * k, 0.05 * k, 0.12 * k, 10), c[2], at(0.17), FLAT); part(b, sph(0.095 * k, 10, 8), c[2], at(0.25)); }
function buildChevalier(mat) {
  const m = makeRig({ leg: 0.62, foot: 0.1, torso: 0.68, sw: 0.37, sy: 0.52, hw: 0.17, arm: 0.7, c: 0.88 }), J = m.J, st = '#aebccc', st2 = '#7f8ea2', hi = '#e4ecf4', blue = '#2f62c8', gold = '#ffc93c', red = '#d8392e';
  part(J.tor, lathe([[0, -0.1], [0.31, -0.08], [0.37, 0.14], [0.4, 0.36], [0.33, 0.54], [0.18, 0.66], [0, 0.68]]), st); part(J.tor, box(0.42, 0.56, 0.1, 0.05), blue, [0, 0.22, 0.34], [-0.04, 0, 0]); for (const s of [1, -1]) part(J.tor, box(0.03, 0.56, 0.03, 0.01), gold, [s * 0.2, 0.22, 0.39], [-0.04, 0, 0]);
  part(J.tor, cyl(0.12, 0.12, 0.03, 18), gold, [0, 0.31, 0.395], FLAT); part(J.tor, box(0.045, 0.2, 0.03, 0.01), gold, [0.0, 0.13, 0.39]); // une casserole pour blason
  part(J.tor, tor(0.34, 0.055), '#6b4023', [0, -0.03, 0], FLAT); part(J.tor, box(0.16, 0.14, 0.06, 0.03), gold, [0, -0.03, 0.39]); part(J.tor, tor(0.22, 0.07), st2, [0, 0.64, 0], FLAT);
  part(J.hips, lathe([[0.32, 0.05], [0.38, -0.12], [0.43, -0.28], [0.41, -0.3], [0.26, 0]], 20), st2); for (const z of [1, -1]) { const r = bone(J.hips, [0, -0.02, z * 0.36]); part(r, box(0.32, 0.46, 0.04, 0.02), blue, [0, -0.24, z * 0.05]); part(r, box(0.33, 0.05, 0.045, 0.01), gold, [0, -0.44, z * 0.05]); dang(m, r, 0.1, 0.45); }
  for (const [k, s] of LR) {
    limb(J['l' + k], 0.31, 0.155, 0.13, st2); part(J['k' + k], sph(0.16, 12, 9), hi, [0, 0, 0.04]); limb(J['k' + k], 0.31, 0.13, 0.11, st); part(J['k' + k], cyl(0.13, 0.155, 0.2), st, [0, -0.2, 0]); part(J['f' + k], box(0.2, 0.14, 0.38, 0.06), st, [0, -0.02, 0.08]); part(J['f' + k], cone(0.09, 0.14, 6), hi, [0, -0.02, 0.31], FLAT);
    part(J['a' + k], sph(0.23, 14, 10), hi, [s * 0.05, 0.04, 0], [0, 0, 0], [1, 0.82, 1]); part(J['a' + k], tor(0.2, 0.03), gold, [s * 0.05, -0.05, 0], FLAT); limb(J['a' + k], 0.35, 0.13, 0.115, st2); part(J['e' + k], sph(0.135, 10, 8), hi); limb(J['e' + k], 0.29, 0.115, 0.11, st); part(J['e' + k], cyl(0.125, 0.17, 0.16), hi, [0, -0.19, 0]); part(J['h' + k], sph(0.13, 12, 9), st2, [0, -0.03, 0]);
  }
  const sh = bone(J.eL, [0.13, -0.18, 0.05]); sh.rotation.y = 0.9; lidParts(sh, 0.82); // son bouclier est un couvercle
  const cy = 0.38; part(J.hd, cyl(0.12, 0.14, 0.2), st2); part(J.hd, sph(0.39, 22, 16), '#f3c39a', [0, cy, 0], [0, 0, 0], [1, 1, 0.96]); part(J.hd, sph(0.075, 10, 8), '#e08a70', [0, cy - 0.05, 0.4]); for (const s of [1, -1]) part(J.hd, cone(0.065, 0.3, 7), '#d8842e', [s * 0.14, cy - 0.13, 0.4], [0.1, s * -0.4, s * -1.75]);
  part(J.hd, new THREE.SphereGeometry(0.42, 22, 12, 0, Math.PI * 2, 1.35, 1.4), st, [0, cy, -0.05], [0.35, 0, 0]);
  face(m, { cy, rx: 0.39, ry: 0.39, rz: 0.375, ex: 0.15, ey: 0.04, er: 0.1, my: -0.215, mw: 0.09, pr: 0.5, pupil: '#1c3a7a', brow: '#d8842e', browT: 0.05, browA: 0.45, browY: 1.3, lip: '#b8604a' });
  // la casserole sur la tête, manche en arrière, et son plumet
  const H = bone(J.hd, [0, cy + 0.17, -0.02]); H.rotation.x = -0.1; part(H, cyl(0.42, 0.45, 0.36, 24), st, [0, 0.2, 0]); part(H, cyl(0.38, 0.42, 0.05, 24), hi, [0, 0.4, 0]); part(H, tor(0.45, 0.035, Math.PI * 2, 26), hi, [0, 0.03, 0], FLAT); part(H, box(0.1, 0.05, 0.62, 0.02), '#4a3a44', [0, 0.18, -0.72]); part(H, box(0.14, 0.09, 0.12, 0.03), st2, [0, 0.18, -0.46]); for (const s of [1, -1]) part(H, sph(0.04, 8, 6), gold, [s * 0.3, 0.2, 0.32]);
  let p = bone(H, [0, 0.42, 0]); for (let i = 0; i < 4; i++) { part(p, sph(0.12 - i * 0.014, 8, 6), i % 2 ? '#ff6a4a' : red, [0, 0.09 + i * 0.12, -i * i * 0.035], [-0.3 - i * 0.2, 0, 0], [0.7, 1.2, 0.9]); } dang(m, p, 0.12, 0.4);
  // la poêle
  J.wp.rotation.x = 2.3; part(J.wp, cyl(0.04, 0.05, 0.6, 9), '#4a3a44', [0, 0.18, 0]); part(J.wp, tor(0.05, 0.018, Math.PI * 2, 10), gold, [0, -0.16, 0]); part(J.wp, cyl(0.34, 0.3, 0.1, 22), '#3a3f4c', [0, 0.8, 0], FLAT); part(J.wp, cyl(0.29, 0.29, 0.03, 20), '#6a7284', [0, 0.8, 0.045], FLAT); part(J.wp, tor(0.33, 0.028, Math.PI * 2, 24), st, [0, 0.8, 0.05]);
  m.wpBase = 2.3; m.tip = [0, 1.05, 0]; finalize(m.root, mat); return m;
}

export const BUILD2 = { dino: buildDino, sakura: buildSakura, cactus: buildCactus, gorille: buildGorille, chevalier: buildChevalier };

// ---------- objets des attaques ----------
const prop = (mat, f) => { const r = new THREE.Group(); f(bone(r)); finalize(r, mat, true, false); return r; };
export const PROPS = {
  egg: (mat, a = '#fff6dc', c = '#5cb84a') => prop(mat, b => { part(b, sph(0.34, 14, 10), a, [0, 0, 0], [0, 0, 0], [1, 1.28, 1]); for (const [x, y, z, r] of [[0.2, 0.15, 0.22, 0.1], [-0.22, -0.05, 0.2, 0.12], [0.05, -0.2, -0.28, 0.12], [-0.12, 0.25, -0.18, 0.09], [0.28, -0.12, -0.08, 0.09]]) part(b, sph(r, 8, 6), c, [x, y, z], [0, 0, 0], [1, 1, 0.9]); }),
  foot: mat => prop(mat, b => { part(b, cyl(0.62, 0.72, 5, 16), '#5cb84a', [0, 3.1, -0.3]); part(b, box(1.7, 0.72, 2.3, 0.3), '#3a8a34', [0, 0.36, 0.1]); for (const x of [-0.55, 0, 0.55]) spike(b, '#fff8e4', [x, 0.25, 1.1], [0, -0.05, 1], 0.75, 0.24); for (const y of [1.6, 2.8, 4]) spike(b, '#ff8a2e', [0, y, -0.95], [0, 0.4, -1], 0.7, 0.3, 4); }),
  cactus: (mat, c = '#4fae5a', c2 = '#2f8544') => prop(mat, b => cactusParts(b, c, c2, '#fff6d8')),
  banana: (mat, c) => prop(mat, b => { banane(b, 0.85, [0, -0.2, 0], 0, c); b.userData.parts.forEach(g => g.rotateX(-Math.PI / 2)); }),
  barrel: (mat, c = '#a8683a') => prop(mat, b => { part(b, lathe([[0, 0.75], [0.52, 0.75], [0.66, 0.35], [0.7, 0], [0.66, -0.35], [0.52, -0.75], [0, -0.75]], 16), c, [0, 0, 0], [0, 0, Math.PI / 2]); for (const x of [-0.5, -0.2, 0.2, 0.5]) part(b, tor(0.7 - Math.abs(x) * 0.18, 0.05, Math.PI * 2, 18), '#4a4454', [x, 0, 0], [0, Math.PI / 2, 0]); for (const s of [1, -1]) banane(b, 0.5, [s * 0.77, -0.12, 0]); }),
  lid: mat => prop(mat, b => { lidParts(b, 1.05); b.userData.parts.forEach(g => g.rotateX(-Math.PI / 2)); }),
  pot: mat => prop(mat, b => { part(b, cyl(1, 1.12, 1.9, 24, true), '#aebccc', [0, 0.95, 0]); part(b, cyl(1, 1, 0.1, 24), '#e4ecf4', [0, 1.9, 0]); part(b, tor(1.12, 0.09, Math.PI * 2, 28), '#e4ecf4', [0, 0.06, 0], FLAT); for (const s of [1, -1]) part(b, tor(0.3, 0.08, Math.PI, 12), '#d8392e', [s * 1.05, 1.2, 0], [0, 0, s * -Math.PI / 2]); }),
  sword: mat => prop(mat, b => { for (const [w, c] of [[0.5, '#ffe9a0'], [0.24, '#ffffff']]) part(b, box(w, 3.4, w === 0.5 ? 0.12 : 0.18, 0.04), c, [0, 2.1, 0]); part(b, cone(0.25, 0.6, 4), '#ffe9a0', [0, 0.2, 0], [Math.PI, Math.PI / 4, 0], [1.1, 1, 0.4]); part(b, box(1.5, 0.22, 0.28, 0.08), '#ffc22e', [0, 3.85, 0]); part(b, cyl(0.12, 0.12, 0.9, 10), '#2f62c8', [0, 4.35, 0]); part(b, sph(0.2, 10, 8), '#ffc22e', [0, 4.9, 0]); }),
};
