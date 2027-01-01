// Skins exclusifs des numéros 1 mondiaux : un par combattant (« n1… »), et six pour le premier des trophées (« roi… »).
// Ils ne s'achètent pas et ne se trouvent pas : on les a tant qu'on est premier du classement en ligne (bag.first dans loot.js).
import * as THREE from 'three';
import { bone, part, glow, spike, dang, sph, cyl, cone, box, tor } from './models.js';

const GOLD = '#ffc93c', FLAT = [Math.PI / 2, 0, 0];
// rôle de chaque couleur d'origine : n fond, d foncé, m moyen, a couleur du combattant, g or, l clair
const ROLE = {
  maitre: { n: '17736f e8bd5c', g: 'f2b632 a87427 a9722f', a: 'c8302b 8f2320', m: 'efe6d2 c4933c' },
  bebe: { g: '17141f ffd23e', n: '2f9bd8', a: 'ff7a2f e23c35', m: 'fffaf0' },
  mamie: { n: '7c4bb0', g: 'ffd45c ff8f3c', l: 'e4dff2', a: 'ff5c8d 1fb0a6 d8432f' },
  ogre: { n: 'e2452f', d: 'a92a20', m: 'ee5a40', g: '2a1a2e 4a4350', a: 'f2a93b' },
  poulpe: { n: '8e45c9', m: 'c98cf0', a: 'ffc2e2 232a52 ff3b5c', g: '4a58a0 d9e2ec', d: '5a2490' },
  toaster: { n: '25b7a4', g: 'ffc93c', a: 'e8372c' },
  feu: { a: 'ff7a1e ff9238 ff6a2a e06a1e', l: 'ffd23e ffe46a', n: 'e8330f f0410f c8302b 3b2229', d: '7a1a0c 8f1200 8f1f1a', g: 'ff9a1e a8320f', m: '54303a' },
  glace: { m: '8fdcff', n: '3f9be0', a: 'dff7ff c4efff', g: '27408f 4a86c8' },
  eclair: { n: '4a35a8', d: '32227a', a: 'ffd91e', g: 'ffb300 e0a000', l: 'fffbe6' },
  pirate: { n: 'c9352c', d: '8f1f22 3a2228', a: '2a1a22 54323a', m: '2c1f33 33506e' },
  requin: { n: '3f86c9', d: '2b5f9c 1f4a7e', a: 'ff6a3e', g: '7d8796', l: 'aab6c4' },
  cosmo: { a: 'ff5cc8 b82a8a', n: 'f4f2f8', m: 'b9b6cc', g: 'ff7a3e', d: '33307a' },
  ali: { n: '17357c 12306e', a: '0f2558 3f6fd0', g: 'e0243c' },
  dino: { n: '5cb84a', a: '3a8a34 ff9d7a', l: 'ffeeb0', g: 'e8c878 ff8a2e' },
  sakura: { n: 'ff8fb8', m: '4a2a78', d: '33265c', g: 'ffd04a a8643a', a: '241a34 e0407a', l: 'e8f0f8' },
  cactus: { n: '4fae5a', m: '2f8544', a: 'fff6d8 d8392e', g: 'c98a48', d: '8a4a2a 3a2418' },
  gorille: { n: '54486a', d: '3d3350', l: 'b9a2b4', a: '2fa866 8a5a2e', g: '4fc94a' },
  chevalier: { n: 'aebccc', d: '7f8ea2 3a3f4c', g: 'e4ecf4 ff6a4a 6a7284', a: '2f62c8 d8392e' },
};
const paint = (f, C) => Object.fromEntries(Object.entries(ROLE[f]).flatMap(([r, L]) => L.split(' ').map(c => ['#' + c, C[r]])));
const mix = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
// [combattant, nom, couleur, haut de la tête, taille, recul du dos, médaille : hauteur et avancée]
const ONE = [
  ['maitre', 'Longue-Barbe', '#2fe0a8', 1.3, 1, -0.6, 0.3, 0.34], ['bebe', 'Bébé Boum', '#3fb8ff', 1.3, 0.9, -0.56, 0.3, 0.36], ['mamie', 'Mamie Savate', '#ff5cb8', 1.15, 0.9, -0.58, 0.27, 0.42],
  ['ogre', 'Grognak', '#ff4a2e', 1.0, 1.35, -0.9, 0.42, 0.56], ['poulpe', 'Poulpinja', '#b86aff', 1.25, 0.95, -0.6, 0.34, 0.34], ['toaster', 'Toastator', '#2fe0d0', 1.1, 1, -0.68, 0.3, 0.46],
  ['feu', 'Feu', '#4fd8ff', 1.35, 0.95, -0.58, 0.36, 0.36], ['glace', 'Glace', '#7fe4ff', 1.15, 1.15, -0.7, 0.4, 0.46], ['eclair', 'Éclair', '#ffe23e', 1.25, 0.9, -0.56, 0.36, 0.32],
  ['pirate', 'Boulet', '#ff5a3e', 1.3, 1, -0.64, 0.34, 0.4], ['requin', 'Requin', '#3f9cff', 1.05, 1.1, -0.72, 0.36, 0.46], ['cosmo', 'Cosmo', '#ff7ae0', 1.2, 0.95, -0.6, 0.34, 0.36],
  ['ali', 'Ali', '#ff3a52', 1.05, 0.95, -0.58, 0.32, 0.36], ['dino', 'Dino Croc', '#6fe04a', 1.1, 1.1, -0.72, 0.4, 0.46], ['sakura', 'Sakura', '#ff8fc8', 1.15, 0.85, -0.56, 0.32, 0.32],
  ['cactus', 'Piquant', '#a8f04a', 1.35, 1, -0.64, 0.3, 0.46], ['gorille', 'Gorille', '#ffb01e', 1.0, 1.3, -0.86, 0.36, 0.58], ['chevalier', 'Casserole', '#5f9cff', 1.25, 1.1, -0.68, 0.36, 0.46],
];
const KING = [['bebe', 'Roi Sun Roku', 'Il'], ['maitre', 'Roi Papi', 'Il'], ['mamie', 'Reine Mamie', 'Elle'], ['ali', 'Roi Ali', 'Il'], ['feu', 'Roi du Feu', 'Il'], ['dino', 'Roi Dino', 'Il']];

// un grand « 1 »
function one(b, p, k, c, make) { make(b, box(0.1 * k, 0.46 * k, 0.07 * k, 0.02 * k), c, p); make(b, box(0.09 * k, 0.2 * k, 0.07 * k, 0.02 * k), c, [p[0] - 0.08 * k, p[1] + 0.15 * k, p[2]], [0, 0, -0.8]); make(b, box(0.28 * k, 0.08 * k, 0.07 * k, 0.02 * k), c, [p[0], p[1] - 0.22 * k, p[2]]); }
// la Terre, posée au-dessus de la tête, avec son anneau d'or
function world(m, y, k, c) {
  const o = bone(m.J.hd, [0, y + 0.32 * k, -0.04]); glow(o, sph(0.2 * k, 20, 14), '#2f8cf0');
  for (const [a, b, s] of [[0.3, 0.3, 1], [1.5, -0.2, 0.8], [2.7, 0.35, 1.1], [3.9, -0.35, 0.9], [5.1, 0.15, 1], [0.7, -0.6, 0.6]]) glow(o, sph(0.1 * k * s, 9, 7), '#4fd06a', [Math.sin(a) * Math.cos(b) * 0.13 * k, Math.sin(b) * 0.13 * k, Math.cos(a) * Math.cos(b) * 0.13 * k]);
  glow(o, tor(0.31 * k, 0.024 * k, Math.PI * 2, 28), '#ffe14a', [0, 0, 0], [1.25, 0.3, 0]); glow(o, sph(0.05 * k, 10, 8), c, [0.29 * k, 0.1 * k, 0.05 * k]); dang(m, o, 0.1, 0.35); return o;
}
// deux branches de laurier derrière le dos, avec un grand 1 lumineux au sommet
function laurel(m, z, k, c) {
  const o = bone(m.J.tor, [0, 0.55 * k, z]), r = 0.92 * k; for (const s of [1, -1]) for (let i = 0; i < 9; i++) { const a = Math.PI - s * (0.16 + i * 0.29), x = Math.sin(a) * r, y = Math.cos(a) * r; for (const q of [0.55, -0.55]) { const g = sph(0.5, 9, 7); g.translate(0, 0.45, 0); part(o, g, q > 0 ? GOLD : '#fff0a0', [x, y, 0], [0, 0, -a + s * Math.PI / 2 + q * s], [0.13 * k, 0.34 * k, 0.06 * k]); } glow(o, sph(0.035 * k, 8, 6), c, [x, y, 0.05 * k]); }
  one(o, [0, r * 1.08, 0], 1.05 * k, c, glow); dang(m, o, 0.04, 0.15); return o;
}
function medal(m, y, z, k, c) {
  const d = bone(m.J.tor, [0, y, z]); part(d, cyl(0.14 * k, 0.14 * k, 0.05, 20), GOLD, [0, 0, 0], FLAT); part(d, tor(0.14 * k, 0.024 * k, Math.PI * 2, 22), '#fff0a0', [0, 0, 0.02]); one(d, [0, 0, 0.045], 0.36 * k, c, glow);
  for (const s of [1, -1]) part(d, box(0.075 * k, 0.26 * k, 0.03, 0.01), c, [s * 0.09 * k, 0.24 * k, -0.05], [-0.15, 0, s * -0.4]); return d;
}

// h : outils partagés avec skins.js
export const firstSkins = h => [
  ...KING.map(([f, name, who]) => {
    const [, , , y, k, z, my, mz] = ONE.find(o => o[0] === f);
    return { id: 'roi' + f, f, name, rar: 'exclusif', first: '*', desc: `Réservé au n°1 mondial des trophées. ${who} devient géant${who === 'Elle' ? 'e' : ''} et frappe deux fois plus fort !`, spark: ['#ffe14a', '#ff3a5c', '#ffffff'], u: { n: 'Transformation Royale', s: 'Mode Royal', m: 'Royal', color: '#ff3a5c' }, sup: 'kaiju',
      map: paint(f, { n: '#b8142f', d: '#6e0a1c', m: '#fff4ea', a: '#6a2bc8', g: '#ffc22e', l: '#fff4ea' }),
      acc(m) {
        const H = bone(m.J.hd), c = bone(m.J.tor, [0, 0.56, 0]), o = bone(m.J.tor, [0, 0.55 * k, z]); h.crown(H, y - 0.12, 0.34 * k, -0.04, '#ff2e55');
        // col d'hermine
        for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, R = 0.34 * k; part(c, sph(0.115 * k, 10, 8), '#ffffff', [Math.sin(a) * R * 1.15, Math.cos(a) * 0.03, Math.cos(a) * R]); if (i % 2) part(c, sph(0.035 * k, 7, 5), '#1b1722', [Math.sin(a) * R * 1.45, 0.05, Math.cos(a) * R * 1.3]); }
        // arc-en-ciel de joyaux
        ['#ff3a5c', '#ff8a2e', '#ffe14a', '#5fe07a', '#3fb8ff', '#8a5cff', '#ff7ae0'].forEach((q, i) => { const a = (i - 3) * 0.42; glow(o, new THREE.OctahedronGeometry(0.15 * k), q, [Math.sin(a) * 1.15 * k, Math.cos(a) * 1.15 * k, 0], [0, 0, -a], [0.75, 1.5, 0.6]); }); glow(o, tor(0.9 * k, 0.03, Math.PI * 2, 30), '#ffe14a'); dang(m, o, 0.04, 0.15);
        return [H, c, o, medal(m, my, mz, k, '#ff2e55'), ...h.pads(m, k, '#ff2e55'), h.cape(m, 0.54, z * 0.55, 1.05 * k, 1.05, '#b8142f', '#fff4ea')];
      } };
  }),
  ...ONE.map(([f, n, c, y, k, z, my, mz]) => ({ id: 'n1' + f, f, name: n + ' n°1', rar: 'exclusif', first: f, desc: `Réservé au n°1 mondial avec ${n}. Personne d’autre ne peut l’avoir !`, spark: [c, '#ffe14a', '#ffffff'],
    map: paint(f, { n: mix('#15122a', c, 0.12), d: '#0e0c1c', m: mix('#2e2850', c, 0.25), a: c, g: '#ffc22e', l: '#fff0c0' }),
    acc(m) { return [world(m, y, k, c), laurel(m, z, k, c), medal(m, my, mz, k, c), ...h.pads(m, k, c)]; } })),
];
