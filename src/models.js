// Construction des six combattants à partir de géométries Three.js.
// Chaque articulation est un "bone" (Group) ; toutes les pièces d'un bone sont
// fusionnées en un seul maillage à couleurs de sommets, pour rester fluide.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { gfx, cheapToon, richToon, oneBone } from './gfx.js';
import { BUILD2 } from './models2.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// ---------- matières ----------
const gradData = new Uint8Array([150, 200, 240, 255]);
export const toonRamp = new THREE.DataTexture(gradData, 4, 1, THREE.RedFormat);
toonRamp.minFilter = toonRamp.magFilter = THREE.NearestFilter;
toonRamp.needsUpdate = true;

export const toon = ({ rim = 0.45, ...extra } = {}) => gfx.light ? cheapToon({ vertexColors: true, side: THREE.DoubleSide, ...extra }) :
  richToon(new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonRamp, side: THREE.DoubleSide, ...extra }), rim);

const outlineMat = new THREE.MeshBasicMaterial({ color: '#1d1220', side: THREE.BackSide });
outlineMat.onBeforeCompile = s => {
  s.vertexShader = oneBone(s.vertexShader).replace('#include <begin_vertex>', 'vec3 transformed = position + normalize(normal) * 0.02;');
};
const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true });

// ---------- géométries ----------
const q = (n, min) => gfx.light ? Math.max(min, Math.round(n * 0.6)) : n; // moins de facettes en mode léger
export const sph = (r, w = 16, h = 12) => new THREE.SphereGeometry(r, q(w, 6), q(h, 4));
export const cyl = (a, b, h, s = 12, open = false) => new THREE.CylinderGeometry(a, b, h, s > 8 ? q(s, 7) : s, 1, open);
export const cone = (r, h, s = 8) => new THREE.ConeGeometry(r, h, s);
export const box = (w, h, d, r = 0.04) => new RoundedBoxGeometry(w, h, d, gfx.light ? 1 : 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export const tor = (r, t, arc = Math.PI * 2, s = 18) => new THREE.TorusGeometry(r, t, gfx.light ? 4 : 6, s > 10 ? q(s, 8) : s, arc);
// un profil décrit du haut vers le bas est retourné, pour garder les faces vers l'extérieur
export const lathe = (pts, s = 20) => new THREE.LatheGeometry((pts[0][1] > pts[pts.length >> 1][1] ? [...pts].reverse() : pts).map(p => new THREE.Vector2(p[0], p[1])), s > 8 ? q(s, 9) : s);

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
const _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color(), _up = new THREE.Vector3(0, 1, 0);

export function bone(parent, p = [0, 0, 0]) {
  const g = new THREE.Group();
  g.position.set(...p);
  g.userData.parts = [];
  g.userData.glow = [];
  parent.add(g);
  return g;
}
function prep(g, color, p = [0, 0, 0], r = [0, 0, 0], s = 1) {
  g.deleteAttribute('uv'); if (!g.index) g = mergeVertices(g);
  if (r.isQuaternion) _q.copy(r); else _q.setFromEuler(_e.set(r[0], r[1], r[2]));
  Array.isArray(s) ? _s.set(...s) : _s.setScalar(s);
  g.applyMatrix4(_m.compose(_p.set(...p), _q, _s));
  _c.set(color);
  const n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = _c.r; a[i * 3 + 1] = _c.g; a[i * 3 + 2] = _c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
export const part = (b, g, color, p, r, s) => { b.userData.parts.push(prep(g, color, p, r, s)); };
export const glow = (b, g, color, p, r, s) => { b.userData.glow.push(prep(g, color, p, r, s)); };

function shade(g, lo, hi, warm) {
  const p = g.attributes.position, c = g.attributes.color, n = g.attributes.normal; let a = 1e9, b = -1e9; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < a) a = y; if (y > b) b = y; }
  const h = b - a; if (h < 0.02) return; for (let i = 0; i < p.count; i++) { const u = (p.getY(i) - a) / h, k = (lo + (hi - lo) * u) * (n.getY(i) < -0.6 ? 0.9 : 1), t = (1 - u) * warm; c.setXYZ(i, c.getX(i) * k * (1 - t * 0.5), c.getY(i) * k * (1 - t), c.getZ(i) * k * (1 + t * 0.4)); }
}
export function finalize(root, mat, outline = true, skin = outline) {
  const list = [], solid = [], bones = [];
  root.traverse(o => { if (o.userData.parts) list.push(o); });
  for (const b of list) {
    const { parts, glow: gl, noOutline } = b.userData;
    if (parts.length) {
      if (!skin) for (const p of parts) shade(p, 0.68, 1.12, 0.1); // pas les combattants : leurs skins retrouvent les pièces à leur couleur
      const g = mergeGeometries(parts);
      if (skin && !noOutline) { // articulation rigide d'un unique maillage animé : beaucoup moins d'appels de dessin
        const n = g.attributes.position.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
        for (let i = 0; i < n; i++) { si[i * 4] = bones.length; sw[i * 4] = 1; }
        g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); solid.push(g); bones.push(b);
      } else {
        const m = new THREE.Mesh(g, mat); m.castShadow = !noOutline; m.receiveShadow = true; b.add(m);
        if (outline && !noOutline) b.add(new THREE.Mesh(g, outlineMat));
      }
    }
    if (gl.length) b.add(new THREE.Mesh(mergeGeometries(gl), glowMat));
    b.userData.parts = null;
  }
  if (solid.length) {
    const g = mergeGeometries(solid), sk = new THREE.Skeleton(bones, bones.map(() => new THREE.Matrix4())), id = new THREE.Matrix4();
    for (const mt of [mat, outlineMat]) { const m = new THREE.SkinnedMesh(g, mt); m.bind(sk, id); m.frustumCulled = false; m.castShadow = m.receiveShadow = mt === mat; root.add(m); }
  }
}

// un pic orienté selon une direction
export function spike(b, color, p, dir, len, r, seg = 7) {
  const g = cone(r, len, seg); g.translate(0, len / 2, 0);
  part(b, g, color, p, new THREE.Quaternion().setFromUnitVectors(_up, new THREE.Vector3(...dir).normalize()));
}
// un segment de membre qui descend depuis l'articulation
export function limb(b, len, r1, r2, color) {
  part(b, cyl(r1, r2, len, 12), color, [0, -len / 2, 0]);
  part(b, sph(r1, 12, 8), color);
  part(b, sph(r2, 12, 8), color, [0, -len, 0]);
}

// ---------- squelette commun ----------
export function makeRig(o) {
  const root = new THREE.Group();
  const rg = bone(root, [0, o.c, 0]); rg.rotation.order = 'YXZ';
  const hips = bone(rg);
  const tor_ = bone(hips); tor_.rotation.order = 'YXZ';
  const hd = bone(tor_, [0, o.torso, 0]); hd.rotation.order = 'YXZ';
  const J = { rg, hips, tor: tor_, hd };
  for (const [k, s] of [['L', 1], ['R', -1]]) {
    const a = J['a' + k] = bone(tor_, [s * o.sw, o.sy, 0]); a.rotation.order = 'YXZ';
    const e = J['e' + k] = bone(a, [0, -o.arm / 2, 0]);
    J['h' + k] = bone(e, [0, -o.arm / 2, 0]);
    const l = J['l' + k] = bone(hips, [s * o.hw, 0, 0]); l.rotation.order = 'YXZ';
    const n = J['k' + k] = bone(l, [0, -o.leg / 2, 0]);
    J['f' + k] = bone(n, [0, -o.leg / 2, 0]);
  }
  J.wp = bone(J.hR);
  return { root, J, o, dang: [], extras: {} };
}

// ---------- visage expressif ----------
export function face(m, f) {
  const h = m.J.hd, F = { eyes: [], happy: [], xs: [], brows: [], browA: f.browA ?? 0.35, mouthS: f.mouthS || 1 };
  const at = (x, y, k = 1) => [x, f.cy + y, Math.sqrt(Math.max(0.02, 1 - (x / f.rx) ** 2 - (y / f.ry) ** 2)) * f.rz * k + (f.oz || 0)];
  for (const s of [1, -1]) {
    const pos = at(s * f.ex, f.ey, 0.95);
    const e = bone(h, pos); e.rotation.y = s * 0.28; e.userData.noOutline = true;
    if (f.led) {
      glow(e, box(f.er * 1.7, f.er * 1.9, 0.05, 0.03), f.led);
      glow(e, box(f.er * 0.7, f.er * 0.8, 0.07, 0.02), '#ffffff', [-s * f.er * 0.2, f.er * 0.3, 0]);
    } else {
      part(e, sph(f.er * 1.12), '#2a1a22', [0, 0, -0.012], [0, 0, 0], [1, 1.12, 0.5]);
      glow(e, sph(f.er), f.white || '#ffffff', [0, 0, 0], [0, 0, 0], [1, 1.12, 0.55]);
      glow(e, sph(f.er * (f.pr || 0.56)), f.pupil || '#20130f', [-s * f.er * 0.2, 0, f.er * 0.34], [0, 0, 0], f.ps || [1, 1.15, 0.6]);
      glow(e, sph(f.er * 0.2, 8, 6), '#ffffff', [-s * f.er * 0.2 + f.er * 0.2, f.er * 0.32, f.er * 0.66]);
    }
    F.eyes.push(e);
    const hp = bone(h, pos); hp.rotation.y = s * 0.28; hp.userData.noOutline = true;
    (f.led ? glow : part)(hp, tor(f.er * 0.8, f.er * 0.2, Math.PI, 12), f.led || '#2a1218', [0, -f.er * 0.3, 0.02]);
    hp.visible = false; F.happy.push(hp);
    const x = bone(h, pos); x.rotation.y = s * 0.28; x.userData.noOutline = true;
    for (const r of [0.78, -0.78]) (f.led ? glow : part)(x, box(f.er * 2, f.er * 0.42, 0.05, 0.02), f.led ? '#ff4040' : '#2a1218', [0, 0, 0.03], [0, 0, r]);
    x.visible = false; F.xs.push(x);
    const by = f.ey + f.er * (f.browY || 1.45);
    const br = bone(h, at(s * f.ex * 1.02, by, 1.02)); br.rotation.y = s * 0.25; br.userData.noOutline = true;
    if (f.brow) part(br, sph(1, 10, 6), f.brow, [0, 0, 0], [0, 0, 0], [f.er * 1.2, f.browT || 0.035, 0.045]);
    F.brows.push(br); br.userData.y0 = br.position.y;
  }
  const mo = bone(h, at(0, f.my, 0.95)); mo.userData.noOutline = true;
  if (f.led) {
    glow(mo, box(f.mw * 2, f.mw * 0.9, 0.05, 0.03), f.led);
    for (let i = -2; i <= 2; i++) part(mo, box(0.02, f.mw * 0.9, 0.06, 0.005), '#26323a', [i * f.mw * 0.36, 0, 0.01]);
  } else {
    part(mo, sph(f.mw * 1.1), f.lip || '#7a2a30', [0, 0, -0.01], [0, 0, 0], [1, 0.82, 0.35]);
    part(mo, sph(f.mw), '#4a0d18', [0, 0, 0.006], [0, 0, 0], [1, 0.74, 0.36]);
    part(mo, sph(f.mw * 0.62), '#ff7d86', [0, -f.mw * 0.34, 0.022], [0, 0, 0], [1, 0.5, 0.45]);
    if (f.teeth !== false) glow(mo, box(f.mw * (f.oneTooth ? 0.42 : 1.15), f.mw * 0.28, 0.03, 0.01), '#fffdf4', [0, f.mw * 0.42, f.mw * 0.24]);
  }
  F.mouth = mo; mo.scale.set(0.8, 0.35, 1);
  m.F = F;
}

const EXPR = { //      sourcils  yeux  bouche(x,y)   mode
  ready:   { b: 1.0,  e: 0.86, m: [0.75, 0.32] },
  attack:  { b: 1.5,  e: 1.0,  m: [1.1, 1.15] },
  hurt:    { b: -1.2, e: 0.18, m: [0.7, 0.9] },
  happy:   { b: -0.7, e: 1,    m: [1.35, 1.15], happy: true },
  ko:      { b: -0.9, e: 1,    m: [0.6, 1.0], x: true },
  scared:  { b: -1.4, e: 1.2,  m: [0.6, 0.8] },
};
export function setExpression(m, name, blink = 1) {
  const x = EXPR[name] || EXPR.ready, F = m.F;
  F.eyes.forEach(e => { e.visible = !x.x && !x.happy; e.scale.y += (Math.max(0.08, x.e * blink) - e.scale.y) * 0.5; });
  F.happy.forEach(e => { e.visible = !!x.happy; });
  F.xs.forEach(e => { e.visible = !!x.x; });
  F.brows.forEach((b, i) => {
    const s = i ? -1 : 1;
    b.rotation.z += (s * F.browA * x.b - b.rotation.z) * 0.3;
    b.position.y = b.userData.y0 - x.b * 0.02;
  });
  const k = F.mouthS;
  F.mouth.scale.x += (x.m[0] * k - F.mouth.scale.x) * 0.35;
  F.mouth.scale.y += (x.m[1] * k - F.mouth.scale.y) * 0.35;
}

// élément souple : barbe, moustache, rubans, tentacules…
export const dang = (m, b, amp = 0.12, lag = 0.25, phase = Math.random() * 6, base = null) =>
  m.dang.push({ b, amp, lag, phase, rx: base ? base[0] : b.rotation.x, rz: base ? base[2] : b.rotation.z });

// =====================================================================
// 1. LE VIEUX MAÎTRE
// =====================================================================
function buildMaitre(mat) {
  const m = makeRig({ leg: 0.74, foot: 0.09, torso: 0.72, sw: 0.3, sy: 0.58, hw: 0.15, arm: 0.74, c: 0.95 });
  const J = m.J, robe = '#17736f', robe2 = '#0f5450', gold = '#f2b632', skin = '#eeb98a', skin2 = '#cf8f63', white = '#fbf8ef';
  // tunique
  part(J.tor, lathe([[0, -0.1], [0.31, -0.08], [0.345, 0.1], [0.35, 0.3], [0.32, 0.5], [0.2, 0.68], [0, 0.74]]), robe);
  part(J.tor, tor(0.345, 0.055), '#c8302b', [0, 0.02, 0], [Math.PI / 2, 0, 0]);
  part(J.tor, box(0.07, 0.56, 0.05, 0.02), gold, [0.05, 0.36, 0.325], [-0.12, 0.1, 0.2]);
  part(J.tor, tor(0.19, 0.045), gold, [0, 0.66, 0], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 3; i++) part(J.tor, sph(0.028, 8, 6), white, [0.16 - i * 0.045, 0.2 + i * 0.14, 0.34 - i * 0.012]);
  part(J.hips, lathe([[0.3, 0.06], [0.37, -0.14], [0.45, -0.36], [0.44, -0.38], [0.28, 0]]), robe);
  part(J.hips, tor(0.445, 0.028), gold, [0, -0.37, 0], [Math.PI / 2, 0, 0]);
  for (const s of [0.06, -0.05]) {
    const r = bone(J.hips, [0.2 + s, 0.0, 0.33]);
    part(r, box(0.08, 0.42, 0.03, 0.015), '#c8302b', [0, -0.2, 0.03]); part(r, box(0.09, 0.05, 0.035, 0.01), gold, [0, -0.38, 0.03]);
    dang(m, r, 0.1, 0.5);
  }
  for (const k of ['L', 'R']) {
    limb(J['l' + k], 0.37, 0.15, 0.13, '#efe6d2'); limb(J['k' + k], 0.37, 0.13, 0.085, '#efe6d2');
    part(J['k' + k], cyl(0.1, 0.095, 0.1), '#8f2320', [0, -0.3, 0]);
    part(J['f' + k], box(0.17, 0.12, 0.32, 0.055), '#2b2430', [0, -0.03, 0.07]);
    part(J['f' + k], box(0.18, 0.04, 0.33, 0.02), white, [0, -0.075, 0.07]);
    limb(J['a' + k], 0.37, 0.125, 0.13, robe);
    part(J['e' + k], cyl(0.13, 0.215, 0.34, 14), robe, [0, -0.15, 0]);
    part(J['e' + k], tor(0.205, 0.028), gold, [0, -0.31, 0], [Math.PI / 2, 0, 0]);
    part(J['h' + k], sph(0.1), skin, [0, 0.0, 0]);
    part(J['h' + k], sph(0.04, 8, 6), skin, [k === 'L' ? -0.08 : 0.08, 0, 0.05]);
  }
  // tête
  const cy = 0.38;
  part(J.hd, cyl(0.11, 0.13, 0.2), skin2, [0, 0.0, 0]);
  part(J.hd, sph(0.4, 22, 16), skin, [0, cy, 0], [0, 0, 0], [1, 1.02, 0.96]);
  for (const s of [1, -1]) {
    part(J.hd, sph(0.11, 10, 8), skin, [s * 0.4, cy - 0.03, 0], [0, 0, 0], [0.5, 1.25, 0.8]);
    part(J.hd, sph(0.05, 8, 6), skin2, [s * 0.425, cy - 0.16, 0.0]);
    part(J.hd, sph(0.11, 10, 8), '#f0a07c', [s * 0.23, cy - 0.08, 0.28], [0, 0, 0], [1, 0.8, 0.7]);
    // rides
    part(J.hd, tor(0.1, 0.011, 1.7, 10), skin2, [s * 0.17, cy - 0.045, 0.352], [0, s * 0.35, s > 0 ? 3.9 : 3.8]);
    part(J.hd, tor(0.13, 0.012, 1.1, 10), skin2, [s * 0.16, cy - 0.17, 0.33], [0, s * 0.4, s > 0 ? -0.5 : 2.55]);
    for (const a of [0.35, 0, -0.35]) part(J.hd, box(0.075, 0.012, 0.012, 0.005), skin2, [s * 0.335, cy + 0.06 + a * 0.09, 0.215], [0, s * 1.0, s * a]);
  }
  for (const [y, w] of [[0.2, 0.9], [0.245, 0.75]]) part(J.hd, tor(0.3, 0.011, w, 10), skin2, [0, cy + y - 0.27, 0.3 - (y - 0.2)], [-0.25, 0, Math.PI / 2 - w / 2]);
  part(J.hd, sph(0.105, 14, 10), '#e79a72', [0, cy - 0.06, 0.42], [0, 0, 0], [1.1, 0.95, 1]);
  face(m, { cy, rx: 0.4, ry: 0.41, rz: 0.385, ex: 0.145, ey: 0.055, er: 0.078, my: -0.215, mw: 0.095, pr: 0.5, brow: white, browT: 0.05, browA: 0.4, browY: 1.55, oneTooth: true, lip: '#c97a5e' });
  // longs sourcils tombants
  m.F.brows.forEach((b, i) => {
    const s = i ? -1 : 1, t = bone(b, [s * 0.09, 0, 0]);
    part(t, cyl(0.042, 0.026, 0.2, 8), white, [s * 0.05, -0.06, 0.0], [0, 0, s * 0.85]);
    const t2 = bone(t, [s * 0.12, -0.13, 0]);
    part(t2, cyl(0.028, 0.004, 0.3, 8), white, [s * 0.01, -0.13, 0.0], [0, 0, s * 0.08]);
    dang(m, t2, 0.16, 0.5);
  });
  // moustache en trois segments
  for (const s of [1, -1]) {
    let b = bone(J.hd, [s * 0.05, cy - 0.135, 0.41]);
    part(b, cyl(0.05, 0.045, 0.24, 8), white, [s * 0.09, -0.04, 0], [0, s * 0.45, s * 1.15]); part(b, sph(0.05, 8, 6), white);
    dang(m, b, 0.05, 0.1);
    b = bone(b, [s * 0.19, -0.09, -0.05]);
    part(b, sph(0.045, 8, 6), white); part(b, cyl(0.045, 0.034, 0.34, 8), white, [s * 0.035, -0.16, 0], [0, 0, s * 0.22]);
    dang(m, b, 0.14, 0.45);
    b = bone(b, [s * 0.07, -0.32, 0]);
    part(b, sph(0.034, 8, 6), white); part(b, cyl(0.034, 0.004, 0.36, 8), white, [0, -0.17, 0]);
    dang(m, b, 0.22, 0.6);
  }
  // très longue barbe
  let b = bone(J.hd, [0, cy - 0.31, 0.2]);
  part(b, sph(0.2, 14, 10), white, [0, -0.04, 0.05], [0, 0, 0], [1.25, 0.85, 0.8]);
  for (const s of [1, -1]) part(b, sph(0.1, 10, 8), white, [s * 0.24, 0.09, -0.05], [0, 0, 0], [0.7, 1.5, 1]);
  dang(m, b, 0.03, 0.08);
  const seg = [[0.2, 0.17, 0.3], [0.17, 0.125, 0.32], [0.125, 0.06, 0.34], [0.06, 0.006, 0.26]];
  let y = -0.1;
  for (const [r1, r2, l] of seg) {
    b = bone(b, [0, y, 0.05 * (y === -0.1)]);
    part(b, cyl(r1, r2, l, 12), white, [0, -l / 2, 0], [0, 0, 0], [1, 1, 0.62]);
    part(b, sph(r1, 12, 8), white, [0, 0, 0], [0, 0, 0], [1, 1, 0.62]);
    for (const s of [-0.5, 0.45]) part(b, box(0.014, l * 0.9, 0.02, 0.005), '#d5d3cf', [s * r1, -l / 2, r1 * 0.52], [0.06, 0, s * 0.12]);
    dang(m, b, 0.07, 0.3); y = -l;
  }
  // chignon et grand chapeau conique, incliné vers l'arrière pour voir le visage
  const hat = bone(J.hd, [0, cy + 0.235, -0.05]); hat.rotation.x = -0.27;
  part(hat, lathe([[0, 0.46], [0.1, 0.4], [0.34, 0.22], [0.62, 0.07], [0.82, -0.02], [0.8, -0.055], [0.4, 0.09], [0, 0.14]], 28), '#e8bd5c');
  for (const [r, yy] of [[0.81, -0.03], [0.6, 0.085], [0.37, 0.21], [0.18, 0.345]]) part(hat, tor(r, 0.018, Math.PI * 2, 28), '#a87427', [0, yy, 0], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; part(hat, box(0.014, 0.014, 0.82, 0.004), '#c4933c', [Math.sin(a) * 0.44, 0.185, Math.cos(a) * 0.44], new THREE.Quaternion().setFromEuler(new THREE.Euler(0.56, a, 0, 'YXZ'))); }
  part(hat, sph(0.07, 10, 8), '#c8302b', [0, 0.47, 0]);
  // bâton de bambou
  J.wp.rotation.x = 2.2;
  part(J.wp, cyl(0.038, 0.038, 2.1, 10), '#a9722f', [0, 0.35, 0]);
  for (const yy of [-0.66, -0.3, 0.35, 0.75, 1.36]) part(J.wp, cyl(0.05, 0.05, 0.06, 10), gold, [0, yy, 0]);
  part(J.wp, sph(0.075, 10, 8), '#c8302b', [0, 1.42, 0]);
  m.wpBase = 2.2; m.tip = [0, 1.4, 0];
  finalize(m.root, mat); return m;
}

// =====================================================================
// 2. LE BÉBÉ GUERRIER
// =====================================================================
function buildBebe(mat) {
  const m = makeRig({ leg: 0.32, foot: 0.07, torso: 0.5, sw: 0.31, sy: 0.36, hw: 0.16, arm: 0.42, c: 0.66 });
  const J = m.J, skin = '#ffd0ab', pink = '#ff9d94', gi = '#2f9bd8', yel = '#ffd23e', hair = '#17141f';
  part(J.tor, sph(0.35, 20, 14), gi, [0, 0.18, 0.02], [0, 0, 0], [1.05, 1.0, 1.0]);
  part(J.tor, sph(0.2, 14, 10), skin, [0, 0.36, 0.15], [0, 0, 0], [0.8, 0.75, 0.8]);
  for (const s of [1, -1]) part(J.tor, box(0.07, 0.34, 0.05, 0.02), '#fff6df', [s * 0.09, 0.33, 0.28], [-0.55, 0, s * -0.42]);
  part(J.tor, tor(0.345, 0.05), yel, [0, 0.04, 0.02], [Math.PI / 2, 0, 0], [1.05, 1.0, 1]);
  part(J.tor, sph(0.075, 10, 8), yel, [0, 0.03, 0.4]);
  for (const s of [1, -1]) { const r = bone(J.tor, [s * 0.03, 0.02, 0.41]); part(r, box(0.065, 0.24, 0.03, 0.012), yel, [s * 0.04, -0.11, 0], [0, 0, s * 0.25]); dang(m, r, 0.12, 0.4); }
  part(J.hips, sph(0.3, 18, 12), '#fffaf0', [0, 0.0, 0], [0, 0, 0], [1.1, 0.72, 1.06]);
  part(J.hips, sph(0.045, 8, 6), pink, [0.24, 0.05, 0.22]); part(J.hips, sph(0.045, 8, 6), pink, [-0.24, 0.05, 0.22]);
  for (const k of ['L', 'R']) {
    limb(J['l' + k], 0.16, 0.145, 0.135, skin); limb(J['k' + k], 0.16, 0.135, 0.11, skin);
    part(J['f' + k], sph(0.13, 12, 9), '#ff7a2f', [0, 0.0, 0.05], [0, 0, 0], [0.95, 0.72, 1.35]);
    part(J['f' + k], tor(0.1, 0.03), '#fff6df', [0, 0.07, 0], [Math.PI / 2, 0, 0]);
    limb(J['a' + k], 0.21, 0.135, 0.12, gi);
    part(J['a' + k], tor(0.125, 0.028), '#fff6df', [0, -0.18, 0], [Math.PI / 2, 0, 0]);
    limb(J['e' + k], 0.18, 0.11, 0.1, skin);
    part(J['e' + k], cyl(0.118, 0.118, 0.08), '#e23c35', [0, -0.13, 0]);
    part(J['h' + k], sph(0.125, 12, 9), skin, [0, -0.02, 0]);
    part(J['h' + k], sph(0.045, 8, 6), skin, [k === 'L' ? -0.09 : 0.09, 0.0, 0.07]);
  }
  const cy = 0.42;
  part(J.hd, sph(0.5, 26, 18), skin, [0, cy, 0], [0, 0, 0], [1.08, 0.94, 0.98]);
  for (const s of [1, -1]) {
    part(J.hd, sph(0.19, 14, 10), skin, [s * 0.32, cy - 0.17, 0.27], [0, 0, 0], [1, 0.92, 0.9]);
    part(J.hd, sph(0.1, 12, 8), pink, [s * 0.375, cy - 0.13, 0.39], [0, s * 0.6, 0], [1, 0.72, 0.4]);
    part(J.hd, sph(0.12, 10, 8), skin, [s * 0.53, cy - 0.05, 0], [0, 0, 0], [0.5, 1.15, 0.85]);
    part(J.hd, sph(0.07, 8, 6), pink, [s * 0.56, cy - 0.05, 0.03], [0, 0, 0], [0.4, 1.1, 0.8]);
  }
  part(J.hd, sph(0.05, 10, 8), '#ffb592', [0, cy - 0.09, 0.51], [0, 0, 0], [1.2, 0.85, 1]);
  face(m, { cy, rx: 0.54, ry: 0.47, rz: 0.49, ex: 0.185, ey: 0.03, er: 0.12, my: -0.235, mw: 0.1, pr: 0.66, brow: hair, browT: 0.038, browA: 0.5, browY: 1.32, oneTooth: true, lip: '#e8806f' });
  // cheveux noirs en pics
  const H = m.extras.hair = bone(J.hd, [0, cy + 0.05, -0.03]);
  part(H, new THREE.SphereGeometry(0.53, 22, 10, 0, Math.PI * 2, 0, 1.25), hair, [0, 0.0, -0.03], [-0.3, 0, 0], [1.06, 0.98, 1]);
  const sp = [ // position, direction, longueur, rayon
    [[0.12, 0.38, 0], [0.25, 1, -0.05], 0.72, 0.21], [[-0.14, 0.36, 0], [-0.5, 1, 0], 0.62, 0.2],
    [[0.33, 0.28, 0], [0.95, 0.85, 0], 0.7, 0.2], [[-0.34, 0.24, 0], [-1, 0.6, 0.05], 0.62, 0.19],
    [[0.42, 0.1, -0.02], [1, 0.22, -0.1], 0.62, 0.18], [[-0.42, 0.06, -0.02], [-1, 0.05, -0.05], 0.56, 0.17],
    [[0.4, -0.06, -0.12], [0.9, -0.35, -0.3], 0.42, 0.15], [[-0.4, -0.08, -0.12], [-0.9, -0.45, -0.3], 0.4, 0.15],
    [[0, 0.3, -0.28], [0.1, 0.8, -1], 0.66, 0.23], [[0.24, 0.08, -0.34], [0.5, 0.1, -1], 0.5, 0.2], [[-0.24, 0.08, -0.34], [-0.5, 0.1, -1], 0.5, 0.2],
    [[0, -0.1, -0.4], [0, -0.45, -1], 0.42, 0.19],
  ];
  for (const [p, d, l, r] of sp) spike(H, hair, p, d, l, r);
  // mèches sur le front
  for (const [p, d, l, r] of [[[0.07, 0.36, 0.33], [0.35, -0.55, 0.62], 0.34, 0.11], [[-0.08, 0.36, 0.34], [-0.2, -0.6, 0.6], 0.38, 0.11], [[-0.24, 0.3, 0.32], [-0.6, -0.6, 0.45], 0.32, 0.1], [[0.25, 0.3, 0.3], [0.75, -0.45, 0.4], 0.3, 0.1]]) spike(H, hair, p, d, l, r);
  // tétine en médaillon
  const te = bone(J.tor, [0, 0.27, 0.36]);
  part(te, tor(0.05, 0.016), '#e23c35', [0, -0.09, 0.03]); part(te, cyl(0.06, 0.06, 0.025, 14), '#fff6df', [0, -0.03, 0.02], [Math.PI / 2, 0, 0]);
  dang(m, te, 0.15, 0.4);
  finalize(m.root, mat); return m;
}

// =====================================================================
// 3. MAMIE SAVATE
// =====================================================================
function slipperParts(b, k = 1, p = [0, 0, 0]) {
  const at = (x, y, z) => [p[0] + x * k, p[1] + y * k, p[2] + z * k];
  part(b, box(0.2 * k, 0.05 * k, 0.44 * k, 0.03 * k), '#fff1dd', at(0, 0, 0));
  part(b, box(0.21 * k, 0.03 * k, 0.45 * k, 0.015 * k), '#a4552f', at(0, -0.035, 0));
  part(b, new THREE.SphereGeometry(0.115 * k, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), '#ff5c8d', at(0, 0.01, 0.09), [0, 0, 0], [1, 1, 1.25]);
  part(b, sph(0.06 * k, 10, 8), '#fff6f0', at(0, 0.125, 0.12));
}
function buildMamie(mat) {
  const m = makeRig({ leg: 0.52, foot: 0.08, torso: 0.62, sw: 0.3, sy: 0.5, hw: 0.15, arm: 0.66, c: 0.86 });
  const J = m.J, skin = '#ffcfa8', skin2 = '#dd9a77', card = '#7c4bb0', dress = '#ffd45c', hair = '#e4dff2', pink = '#ff5c8d';
  part(J.tor, lathe([[0, -0.1], [0.33, -0.06], [0.37, 0.12], [0.345, 0.32], [0.29, 0.48], [0.17, 0.6], [0, 0.64]]), card);
  part(J.tor, sph(0.33, 16, 12), dress, [0, 0.2, 0.06], [0, 0, 0], [0.72, 1.05, 1.02]);
  for (const s of [1, -1]) part(J.tor, sph(0.11, 12, 8), '#fff6f0', [s * 0.1, 0.55, 0.14], [0.6, 0, s * 0.5], [1, 0.4, 0.8]);
  for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 2.2; part(J.tor, sph(0.035, 8, 6), '#fff', [Math.sin(a) * 0.17, 0.545 - Math.cos(a) * 0.05, 0.1 + Math.cos(a) * 0.19]); }
  part(J.hips, lathe([[0.32, 0.06], [0.42, -0.12], [0.5, -0.3], [0.48, -0.32], [0.3, 0]], 24), dress);
  part(J.hips, tor(0.49, 0.03, Math.PI * 2, 26), pink, [0, -0.31, 0], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + 0.2; part(J.hips, sph(0.05, 8, 6), i % 2 ? pink : '#ff8f3c', [Math.sin(a) * 0.45, -0.16, Math.cos(a) * 0.45], [0, a, 0], [1, 1, 0.45]); }
  for (const p of [[-0.09, 0.1, 0.385], [0.09, 0.27, 0.385], [0.03, 0.03, 0.4], [-0.07, 0.34, 0.36]]) part(J.tor, sph(0.04, 8, 6), pink, p, [0, 0, 0], [1, 1, 0.45]);
  for (const k of ['L', 'R']) {
    const s = k === 'L' ? 1 : -1;
    limb(J['l' + k], 0.26, 0.12, 0.1, '#c98e6c'); limb(J['k' + k], 0.26, 0.1, 0.08, '#c98e6c');
    slipperParts(J['f' + k], 0.85, [0, -0.04, 0.07]);
    limb(J['a' + k], 0.33, 0.125, 0.11, card); limb(J['e' + k], 0.3, 0.115, 0.1, card);
    part(J['e' + k], tor(0.1, 0.03), '#fff6f0', [0, -0.27, 0], [Math.PI / 2, 0, 0]);
    part(J['h' + k], sph(0.095), skin); part(J['h' + k], sph(0.038, 8, 6), skin, [-s * 0.075, 0, 0.05]);
  }
  // sac à main à la main gauche
  const bag = bone(J.hL, [0, -0.02, 0]);
  part(bag, tor(0.11, 0.018), '#7a3b1e', [0, -0.1, 0]); part(bag, box(0.3, 0.22, 0.13, 0.05), '#d8432f', [0, -0.28, 0]);
  part(bag, sph(0.035, 8, 6), '#f2b632', [0, -0.2, 0.07]); dang(m, bag, 0.18, 0.6);
  const cy = 0.38;
  part(J.hd, cyl(0.1, 0.12, 0.16), skin2);
  part(J.hd, sph(0.41, 22, 16), skin, [0, cy, 0], [0, 0, 0], [1.03, 0.98, 0.96]);
  for (const s of [1, -1]) {
    part(J.hd, sph(0.13, 12, 8), '#ff9b8a', [s * 0.25, cy - 0.12, 0.27], [0, 0, 0], [1, 0.85, 0.7]);
    part(J.hd, sph(0.09, 10, 8), skin, [s * 0.42, cy - 0.04, 0], [0, 0, 0], [0.5, 1.2, 0.8]);
    part(J.hd, sph(0.045, 8, 6), '#fff', [s * 0.44, cy - 0.17, 0.03]);
    part(J.hd, tor(0.12, 0.011, 1.1, 10), skin2, [s * 0.15, cy - 0.19, 0.345], [0, s * 0.4, s > 0 ? -0.5 : 2.55]);
    part(J.hd, tor(0.155, 0.026, Math.PI * 2, 22), '#1fb0a6', [s * 0.17, cy + 0.03, 0.4], [0, s * 0.22, 0]);
    part(J.hd, box(0.3, 0.03, 0.03, 0.01), '#1fb0a6', [s * 0.37, cy + 0.06, 0.24], [0, s * 1.15, 0]);
  }
  part(J.hd, box(0.07, 0.03, 0.03, 0.01), '#1fb0a6', [0, cy + 0.05, 0.42]);
  part(J.hd, sph(0.075, 12, 8), '#f5a07f', [0, cy - 0.07, 0.42]);
  face(m, { cy, rx: 0.42, ry: 0.4, rz: 0.39, ex: 0.165, ey: 0.03, er: 0.115, my: -0.235, mw: 0.095, pr: 0.45, pupil: '#2c5fa8', brow: '#b9b0d0', browT: 0.03, browY: 1.75, lip: '#e2264d' });
  // mise en plis avec bigoudis et chignon
  part(J.hd, new THREE.SphereGeometry(0.44, 22, 10, 0, Math.PI * 2, 0, 1.35), hair, [0, cy + 0.03, -0.05], [-0.42, 0, 0], [1.04, 1, 1]);
  part(J.hd, sph(0.2, 14, 10), hair, [0, cy + 0.5, -0.13]); part(J.hd, tor(0.15, 0.035), pink, [0, cy + 0.38, -0.1], [Math.PI / 2 - 0.2, 0, 0]);
  for (const [x, y, z, r] of [[0, 0.4, 0.22, 0], [0.2, 0.34, 0.2, -0.45], [-0.2, 0.34, 0.2, 0.45], [0.39, 0.16, 0.08, -1.1], [-0.39, 0.16, 0.08, 1.1]]) {
    part(J.hd, cyl(0.085, 0.085, 0.19, 12), pink, [x, cy + y, z], [0, 0, Math.PI / 2 + r]);
    part(J.hd, cyl(0.1, 0.1, 0.1, 12), hair, [x, cy + y, z], [0, 0, Math.PI / 2 + r]);
  }
  // la savate, tenue comme un sabre
  J.wp.rotation.x = 2.4; slipperParts(J.wp, 1.5, [0, 0, 0]);
  J.wp.userData.parts.forEach(g => { g.rotateX(-Math.PI / 2); g.translate(0, 0.3, 0); });
  m.wpBase = 2.4; m.tip = [0, 0.6, 0];
  finalize(m.root, mat); return m;
}

// =====================================================================
// 4. GROGNAK, L'OGRE
// =====================================================================
function buildOgre(mat) {
  const m = makeRig({ leg: 0.86, foot: 0.13, torso: 0.98, sw: 0.68, sy: 0.8, hw: 0.29, arm: 1.2, c: 1.2 });
  const J = m.J, skin = '#e2452f', dark = '#a92a20', bone_ = '#fff0c9', hair = '#2a1a2e', fur = '#f2a93b';
  part(J.tor, sph(0.56, 20, 14), skin, [0, 0.62, 0], [0, 0, 0], [1.16, 0.82, 0.86]);
  part(J.tor, sph(0.5, 20, 14), skin, [0, 0.2, 0.05], [0, 0, 0], [1.06, 0.9, 1.0]);
  for (const s of [1, -1]) part(J.tor, sph(0.25, 14, 10), '#ee5a40', [s * 0.24, 0.66, 0.34], [0, 0, 0], [1.05, 0.8, 0.6]);
  part(J.tor, sph(0.03, 8, 6), dark, [0, 0.14, 0.55]);
  part(J.tor, box(0.16, 1.15, 0.05, 0.02), '#6b3a1e', [0, 0.5, 0.5], [-0.12, 0, 0.78]);
  part(J.tor, sph(0.09, 10, 8), '#f2b632', [0.05, 0.5, 0.56], [0, 0, 0], [1, 1, 0.5]);
  part(J.hips, lathe([[0.48, 0.12], [0.55, -0.08], [0.6, -0.36], [0.56, -0.38], [0.4, 0]], 18), fur);
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; part(J.hips, box(0.05, 0.2, 0.03, 0.015), hair, [Math.sin(a) * 0.585, -0.16, Math.cos(a) * 0.585], new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.15, a, 0.35, 'YXZ'))); }
  part(J.hips, tor(0.51, 0.07), '#6b3a1e', [0, 0.08, 0], [Math.PI / 2, 0, 0]);
  part(J.hips, sph(0.13, 12, 8), bone_, [0, 0.08, 0.54], [0, 0, 0], [1, 1, 0.6]);
  for (const k of ['L', 'R']) {
    limb(J['l' + k], 0.43, 0.26, 0.2, skin); limb(J['k' + k], 0.43, 0.2, 0.17, skin);
    part(J['k' + k], cyl(0.21, 0.22, 0.13), '#6b3a1e', [0, -0.28, 0]);
    part(J['f' + k], box(0.36, 0.2, 0.54, 0.09), skin, [0, -0.03, 0.12]);
    for (const x of [-0.1, 0, 0.1]) spike(J['f' + k], bone_, [x, -0.05, 0.36], [0, -0.1, 1], 0.12, 0.045);
    limb(J['a' + k], 0.6, 0.27, 0.2, skin); limb(J['e' + k], 0.6, 0.21, 0.19, skin);
    part(J['a' + k], sph(0.24, 12, 9), '#ee5a40', [0, -0.18, 0.05], [0, 0, 0], [1, 1.2, 1]);
    part(J['e' + k], cyl(0.23, 0.25, 0.24), '#6b3a1e', [0, -0.42, 0]);
    for (const a of [0, 2.1, 4.2]) spike(J['e' + k], bone_, [Math.sin(a) * 0.22, -0.42, Math.cos(a) * 0.22], [Math.sin(a), 0, Math.cos(a)], 0.15, 0.05);
    part(J['h' + k], sph(0.23, 14, 10), skin, [0, -0.08, 0]);
    part(J['h' + k], sph(0.09, 8, 6), skin, [k === 'L' ? -0.18 : 0.18, -0.04, 0.12]);
  }
  const cy = 0.32;
  part(J.hd, cyl(0.26, 0.34, 0.24), skin, [0, -0.04, 0]);
  part(J.hd, sph(0.46, 22, 16), skin, [0, cy, 0.05], [0, 0, 0], [1.05, 0.98, 0.95]);
  part(J.hd, sph(0.36, 18, 12), '#ee5a40', [0, cy - 0.25, 0.17], [0, 0, 0], [1.18, 0.66, 0.95]);
  for (const s of [1, -1]) {
    spike(J.hd, '#ee5a40', [s * 0.42, cy + 0.02, 0], [s, 0.35, -0.2], 0.34, 0.1);
    // cornes en deux segments
    part(J.hd, cyl(0.1, 0.14, 0.24, 10), bone_, [s * 0.3, cy + 0.42, 0.1], [0, 0, -s * 0.6]);
    spike(J.hd, bone_, [s * 0.36, cy + 0.5, 0.1], [s * 0.15, 1, 0.1], 0.36, 0.1);
    part(J.hd, tor(0.125, 0.025), '#f2b632', [s * 0.275, cy + 0.385, 0.1], [Math.PI / 2, s * 0.6, 0]);
    spike(J.hd, bone_, [s * 0.2, cy - 0.24, 0.45], [s * 0.22, 1, 0.22], 0.26, 0.06); // défenses
  }
  part(J.hd, sph(0.12, 12, 8), dark, [0, cy - 0.03, 0.5], [0, 0, 0], [1.3, 0.8, 0.9]);
  face(m, { cy, rx: 0.48, ry: 0.45, rz: 0.43, oz: 0.05, ex: 0.185, ey: 0.09, er: 0.1, my: -0.25, mw: 0.17, pr: 0.42, white: '#fff3a8', brow: hair, browT: 0.07, browA: 0.5, browY: 1.25, lip: dark });
  m.F.mouth.position.z = 0.5;
  for (const [p, d, l, r] of [[[0, 0.36, 0], [0, 1, -0.3], 0.42, 0.2], [[0.17, 0.34, -0.08], [0.5, 1, -0.4], 0.36, 0.17], [[-0.17, 0.34, -0.08], [-0.5, 1, -0.4], 0.36, 0.17], [[0, 0.2, -0.3], [0, 0.4, -1], 0.42, 0.24], [[0.25, 0.08, -0.26], [0.6, 0.1, -1], 0.38, 0.2], [[-0.25, 0.08, -0.26], [-0.6, 0.1, -1], 0.38, 0.2], [[0, -0.12, -0.32], [0, -0.5, -1], 0.36, 0.2]])
    spike(J.hd, hair, [p[0], cy + p[1], p[2]], d, l, r);
  // massue cloutée
  J.wp.rotation.x = 2.3;
  part(J.wp, cyl(0.07, 0.07, 0.5, 10), '#6b3a1e', [0, 0.1, 0]); part(J.wp, cyl(0.24, 0.12, 1.15, 10), '#4a4350', [0, 0.85, 0]);
  part(J.wp, sph(0.24, 12, 8), '#4a4350', [0, 1.42, 0], [0, 0, 0], [1, 0.5, 1]);
  for (let i = 0; i < 15; i++) { const a = i * 2.4, y = 0.55 + (i % 5) * 0.2, r = 0.12 + (y - 0.28) * 0.1; spike(J.wp, '#f2b632', [Math.sin(a) * r, y, Math.cos(a) * r], [Math.sin(a), 0.1, Math.cos(a)], 0.15, 0.055, 6); }
  m.wpBase = 2.3; m.tip = [0, 1.45, 0];
  finalize(m.root, mat); return m;
}

// =====================================================================
// 5. POULPINJA
// =====================================================================
function tentacle(m, parent, p, n, len, r0, r1, color, sucker, rx, rz, amp = 0.22) {
  let b = parent; const out = [];
  for (let i = 0; i < n; i++) {
    const a = r0 + (r1 - r0) * i / n, c = r0 + (r1 - r0) * (i + 1) / n;
    b = bone(b, i ? [0, -len, 0] : p);
    if (!i) b.rotation.set(rx, 0, rz);
    part(b, cyl(a, c, len, 10), color, [0, -len / 2, 0]); part(b, sph(a, 10, 8), color);
    if (i === n - 1) part(b, sph(c, 8, 6), color, [0, -len, 0]);
    for (const y of [0.3, 0.75]) part(b, sph(a * 0.42, 8, 6), sucker, [0, -len * y, a * 0.85], [0, 0, 0], [1, 1, 0.5]);
    dang(m, b, amp * (0.5 + i * 0.35), 0.18 + i * 0.12, (p[0] + p[2]) * 7 - i * 0.9);
    out.push(b);
  }
  return out;
}
function buildOcto(mat) {
  const m = makeRig({ leg: 0.62, foot: 0.07, torso: 0.6, sw: 0.27, sy: 0.48, hw: 0.14, arm: 0.98, c: 0.9 });
  const J = m.J, skin = '#8e45c9', lite = '#c98cf0', suck = '#ffc2e2', cloth = '#232a52', red = '#ff3b5c';
  part(J.tor, lathe([[0, -0.1], [0.27, -0.06], [0.3, 0.12], [0.3, 0.34], [0.22, 0.52], [0, 0.62]]), cloth);
  for (const s of [1, -1]) part(J.tor, box(0.08, 0.5, 0.05, 0.02), '#4a58a0', [s * 0.09, 0.32, 0.26], [-0.16, 0, -s * 0.4]);
  part(J.tor, tor(0.29, 0.055), red, [0, 0.02, 0], [Math.PI / 2, 0, 0]);
  part(J.hips, lathe([[0.26, 0.05], [0.33, -0.1], [0.4, -0.24], [0.26, -0.02]]), cloth);
  for (let i = 0; i < 4; i++) { const a = [2.2, 2.9, 3.5, 4.1][i]; const ts = tentacle(m, J.hips, [Math.sin(a) * 0.22, -0.02, Math.cos(a) * 0.22], 3, 0.24, 0.085, 0.025, skin, suck, 0.55, Math.sin(a) * 0.95, 0.28); ts[0].rotation.x = 0.7; m.dang.find(d => d.b === ts[0]).rx = 0.7; }
  for (const k of ['L', 'R']) {
    limb(J['l' + k], 0.31, 0.12, 0.1, skin); limb(J['k' + k], 0.31, 0.1, 0.075, skin);
    part(J['k' + k], cyl(0.1, 0.09, 0.14), cloth, [0, -0.2, 0]);
    part(J['f' + k], sph(0.1, 12, 8), skin, [0, -0.01, 0.06], [0, 0, 0], [1, 0.6, 1.7]);
    limb(J['a' + k], 0.49, 0.12, 0.1, skin); limb(J['e' + k], 0.49, 0.1, 0.09, skin);
    part(J['a' + k], cyl(0.15, 0.14, 0.2), cloth, [0, -0.06, 0]);
    for (let i = 0; i < 5; i++) part(J[(i < 2 ? 'a' : 'e') + k], sph(0.045, 8, 6), suck, [0, -0.28 - (i < 2 ? i * 0.14 : (i - 2) * 0.13 - 0.2), 0.09], [0, 0, 0], [1, 1, 0.5]);
    part(J['h' + k], sph(0.125, 12, 9), lite, [0, -0.05, 0], [0, 0, 0], [1, 1.35, 0.7]);
    for (const y of [-0.12, 0]) part(J['h' + k], sph(0.045, 8, 6), suck, [0, y, 0.075], [0, 0, 0], [1, 1, 0.5]);
  }
  const cy = 0.36;
  part(J.hd, sph(0.39, 20, 14), skin, [0, cy, 0.03], [0, 0, 0], [1.08, 0.92, 0.98]);
  part(J.hd, sph(0.46, 22, 16), skin, [0, cy + 0.42, -0.15], [-0.35, 0, 0], [1.04, 1.18, 1.05]);
  for (const [x, y, z, r] of [[0.26, 0.7, 0.13, 0.09], [-0.2, 0.86, 0.1, 0.075], [-0.35, 0.55, 0.05, 0.07], [0.1, 0.92, 0.04, 0.05], [0.42, 0.45, -0.1, 0.08]]) part(J.hd, sph(r, 10, 8), lite, [x, cy + y - 0.05, z], [0, 0, 0], [1, 1, 0.55]);
  part(J.hd, tor(0.4, 0.075, Math.PI * 2, 26), red, [0, cy + 0.235, 0.0], [Math.PI / 2 - 0.12, 0, 0], [1.06, 1, 1]);
  part(J.hd, box(0.3, 0.15, 0.05, 0.03), '#d9e2ec', [0, cy + 0.27, 0.45], [-0.1, 0, 0]);
  part(J.hd, tor(0.04, 0.012), '#5a6a80', [0, cy + 0.27, 0.48]);
  for (const s of [1, -1]) {
    let b = bone(J.hd, [s * 0.05, cy + 0.2, -0.43]); b.rotation.set(0.9, 0, s * 0.35);
    part(b, box(0.11, 0.4, 0.03, 0.012), red, [0, -0.2, 0]); dang(m, b, 0.2, 0.7, s);
    const b2 = bone(b, [0, -0.39, 0]); part(b2, box(0.1, 0.36, 0.028, 0.012), red, [0, -0.17, 0]); dang(m, b2, 0.35, 0.8, s + 1);
  }
  part(J.hd, sph(0.09, 10, 8), red, [0, cy + 0.2, -0.43]);
  face(m, { cy, rx: 0.42, ry: 0.36, rz: 0.4, oz: 0.03, ex: 0.175, ey: 0.03, er: 0.125, my: -0.2, mw: 0.085, white: '#ffe94a', pupil: '#1c1030', pr: 0.6, ps: [1.15, 0.5, 0.6], brow: '#5a2490', browT: 0.04, browA: 0.45, browY: 1.1, teeth: false, lip: lite });
  finalize(m.root, mat); return m;
}

// =====================================================================
// 6. TOASTATOR 3000
// =====================================================================
export function toastParts(b, k = 1, p = [0, 0, 0]) {
  part(b, box(0.34 * k, 0.32 * k, 0.09 * k, 0.05 * k), '#b8702c', [p[0], p[1], p[2]]);
  part(b, box(0.27 * k, 0.25 * k, 0.1 * k, 0.04 * k), '#f3c877', [p[0], p[1], p[2]]);
  for (const s of [1, -1]) part(b, sph(0.09 * k, 10, 8), '#b8702c', [p[0] + s * 0.1 * k, p[1] + 0.15 * k, p[2]], [0, 0, 0], [1, 0.8, 0.5]);
}
function buildToaster(mat) {
  const m = makeRig({ leg: 0.58, foot: 0.09, torso: 0.5, sw: 0.36, sy: 0.38, hw: 0.17, arm: 0.84, c: 0.92 });
  const J = m.J, body = '#25b7a4', chrome = '#dfe9ee', dark = '#37454f', red = '#e8372c', yel = '#ffc93c';
  part(J.tor, cyl(0.3, 0.25, 0.46, 16), chrome, [0, 0.2, 0]); part(J.tor, tor(0.29, 0.045), body, [0, 0.4, 0], [Math.PI / 2, 0, 0]);
  part(J.tor, tor(0.255, 0.04), body, [0, 0.0, 0], [Math.PI / 2, 0, 0]);
  part(J.tor, cyl(0.12, 0.12, 0.05, 16), dark, [0, 0.22, 0.27], [Math.PI / 2, 0, 0]); glow(J.tor, cyl(0.085, 0.085, 0.06, 16), '#ff8a2a', [0, 0.22, 0.275], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; part(J.tor, sph(0.025, 6, 5), dark, [Math.sin(a) * 0.3, 0.32, Math.cos(a) * 0.3]); }
  part(J.hips, sph(0.23, 14, 10), dark, [0, -0.03, 0], [0, 0, 0], [1.15, 0.7, 1]);
  for (const k of ['L', 'R']) {
    const s = k === 'L' ? 1 : -1;
    const hose = (b, len, r, n) => { for (let i = 0; i < n; i++) part(b, tor(r, r * 0.42, Math.PI * 2, 12), i % 2 ? dark : '#5b6d78', [0, -len * (i + 0.5) / n, 0], [Math.PI / 2, 0, 0]); part(b, cyl(r * 0.9, r * 0.9, len, 8), dark, [0, -len / 2, 0]); };
    hose(J['l' + k], 0.29, 0.085, 4); hose(J['k' + k], 0.29, 0.08, 4);
    part(J['k' + k], sph(0.11, 10, 8), yel, [0, 0, 0.02]);
    part(J['f' + k], box(0.25, 0.16, 0.42, 0.07), red, [0, -0.01, 0.08]); part(J['f' + k], box(0.26, 0.05, 0.43, 0.02), chrome, [0, -0.065, 0.08]);
    part(J['a' + k], sph(0.14, 12, 9), body); hose(J['a' + k], 0.42, 0.075, 6); hose(J['e' + k], 0.36, 0.075, 5);
    part(J['h' + k], cyl(0.11, 0.13, 0.12, 12), '#fff6e6', [0, 0.03, 0]);
    part(J['h' + k], sph(0.2, 16, 12), red, [0, -0.13, 0.02], [0, 0, 0], [0.95, 1.05, 1.1]);
    part(J['h' + k], sph(0.085, 10, 8), red, [-s * 0.15, -0.08, 0.1], [0, 0, 0], [0.8, 1.2, 0.9]);
  }
  // tête : le grille-pain
  const cy = 0.38;
  part(J.hd, cyl(0.08, 0.1, 0.12), dark, [0, 0.0, 0]);
  part(J.hd, box(1.0, 0.68, 0.62, 0.17), body, [0, cy, 0]);
  part(J.hd, box(1.03, 0.1, 0.65, 0.04), chrome, [0, cy - 0.29, 0]);
  part(J.hd, box(0.82, 0.05, 0.46, 0.02), chrome, [0, cy + 0.335, 0]);
  for (const z of [0.11, -0.11]) part(J.hd, box(0.7, 0.05, 0.13, 0.02), '#2a1c18', [0, cy + 0.345, z]);
  part(J.hd, box(0.78, 0.46, 0.05, 0.02), dark, [0, cy + 0.0, 0.3]);
  part(J.hd, box(0.06, 0.34, 0.05, 0.02), dark, [0.505, cy + 0.03, 0.0]);
  m.extras.lever = bone(J.hd, [0.55, cy + 0.14, 0]); part(m.extras.lever, box(0.12, 0.08, 0.18, 0.03), red);
  part(J.hd, cyl(0.07, 0.07, 0.07, 12), yel, [-0.53, cy - 0.06, 0.08], [0, 0, Math.PI / 2]);
  part(J.hd, sph(0.05, 8, 6), red, [-0.53, cy + 0.14, 0.08]);
  m.extras.toasts = [0.11, -0.11].map((z, i) => { const b = bone(J.hd, [i ? 0.12 : -0.12, cy + 0.38, z]); toastParts(b, 1.15); return b; });
  face(m, { cy, rx: 3, ry: 3, rz: 0.36, ex: 0.2, ey: 0.07, er: 0.095, my: -0.135, mw: 0.13, led: '#7dfcff', brow: yel, browT: 0.03, browA: 0.4, browY: 1.35 });
  // cordon et prise
  let b = bone(J.hips, [0, 0.0, -0.22]); b.rotation.x = 1.1;
  for (let i = 0; i < 4; i++) { if (i) { b = bone(b, [0, -0.24, 0]); b.rotation.x = -0.35; } part(b, cyl(0.03, 0.03, 0.26, 8), dark, [0, -0.12, 0]); dang(m, b, 0.18, 0.4, -i); }
  part(b, box(0.13, 0.13, 0.09, 0.03), yel, [0, -0.28, 0]); for (const s of [1, -1]) part(b, box(0.02, 0.1, 0.03, 0.005), chrome, [s * 0.035, -0.38, 0]);
  finalize(m.root, mat); return m;
}

// ---------- les trois éléments ----------
const gspike = (b, color, p, dir, len, r, seg = 6) => { const g = cone(r, len, seg); g.translate(0, len / 2, 0); glow(b, g, color, p, new THREE.Quaternion().setFromUnitVectors(_up, new THREE.Vector3(...dir).normalize())); };
const gem = r => new THREE.IcosahedronGeometry(r, 0);
function boltGeo(k = 1, d = 0.09) { // éclair en zigzag
  const s = new THREE.Shape(); [[0.02, 0.5], [-0.2, -0.04], [-0.02, -0.02], [-0.12, -0.5], [0.2, 0.12], [0.04, 0.1], [0.2, 0.5]].forEach(([x, y], i) => i ? s.lineTo(x * k, y * k) : s.moveTo(x * k, y * k));
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); g.clearGroups(); return g;
}

// 7. FEU
function buildFeu(mat) {
  const m = makeRig({ leg: 0.62, foot: 0.09, torso: 0.62, sw: 0.31, sy: 0.48, hw: 0.15, arm: 0.64, c: 0.86 }), J = m.J, coal = '#3b2229', coal2 = '#54303a', lava = '#ff7a1e', hot = '#ffd23e', skin = '#ff9238';
  part(J.tor, lathe([[0, -0.08], [0.24, -0.06], [0.29, 0.14], [0.36, 0.36], [0.31, 0.5], [0.15, 0.6], [0, 0.63]]), coal);
  for (const [x, y, r] of [[0.1, 0.36, 0.5], [-0.12, 0.3, -0.6], [0.02, 0.16, 0.1], [-0.02, 0.44, 1.4]]) glow(J.tor, box(0.035, 0.19, 0.03, 0.01), lava, [x, y, 0.315 + (y - 0.3) * 0.08], [0, x, r]);
  part(J.tor, tor(0.27, 0.05), '#c8302b', [0, -0.02, 0], [Math.PI / 2, 0, 0]); glow(J.tor, gem(0.075), hot, [0, -0.02, 0.31]);
  part(J.hips, lathe([[0.25, 0.04], [0.3, -0.12], [0.32, -0.24], [0.2, 0]]), '#c8302b');
  for (const s of [1, -1]) { const r = bone(J.hips, [s * 0.1, -0.02, 0.27]); part(r, box(0.12, 0.34, 0.03, 0.015), '#8f1f1a', [0, -0.18, 0.03]); dang(m, r, 0.12, 0.5); }
  for (const k of ['L', 'R']) {
    const s = k === 'L' ? 1 : -1; limb(J['l' + k], 0.31, 0.135, 0.12, coal2); limb(J['k' + k], 0.31, 0.12, 0.1, coal);
    glow(J['k' + k], tor(0.115, 0.022), lava, [0, -0.2, 0], [Math.PI / 2, 0, 0]); part(J['f' + k], box(0.18, 0.13, 0.32, 0.055), coal, [0, -0.02, 0.07]); glow(J['f' + k], box(0.19, 0.03, 0.33, 0.01), lava, [0, -0.07, 0.07]);
    part(J['a' + k], sph(0.17, 12, 9), coal2, [s * 0.02, 0.02, 0]); limb(J['a' + k], 0.32, 0.12, 0.105, skin); limb(J['e' + k], 0.26, 0.105, 0.11, coal);
    glow(J['e' + k], tor(0.118, 0.022), hot, [0, -0.1, 0], [Math.PI / 2, 0, 0]); part(J['h' + k], sph(0.145, 12, 9), coal, [0, -0.02, 0]);
    for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28; gspike(J['h' + k], i % 2 ? lava : hot, [Math.cos(a) * 0.09, 0.02, Math.sin(a) * 0.09], [Math.cos(a) * 0.7, 1, Math.sin(a) * 0.7], 0.24, 0.07); }
  }
  const cy = 0.38; part(J.hd, cyl(0.1, 0.12, 0.2), '#e06a1e'); part(J.hd, sph(0.4, 22, 16), skin, [0, cy, 0], [0, 0, 0], [1, 1, 0.96]);
  for (const s of [1, -1]) { part(J.hd, sph(0.09, 10, 8), '#ff6a2a', [s * 0.25, cy - 0.1, 0.27], [0, 0, 0], [1, 0.7, 0.6]); part(J.hd, cone(0.1, 0.26, 7), skin, [s * 0.44, cy + 0.03, -0.02], [0, 0, s * -1.1]); }
  face(m, { cy, rx: 0.4, ry: 0.4, rz: 0.385, ex: 0.15, ey: 0.03, er: 0.095, my: -0.2, mw: 0.1, pr: 0.52, pupil: '#8f1200', brow: '#7a1a0c', browT: 0.05, browA: 0.6, browY: 1.4, lip: '#a8320f' });
  const H = m.extras.hair = bone(J.hd, [0, cy + 0.1, -0.03]);
  part(H, new THREE.SphereGeometry(0.42, 20, 9, 0, Math.PI * 2, 0, 1.2), '#e8330f', [0, 0, -0.03], [-0.25, 0, 0]);
  for (const [p, d, l, r] of [[[0, 0.3, 0], [0.05, 1, -0.1], 0.86, 0.23], [[0.2, 0.26, 0], [0.45, 1, 0], 0.64, 0.19], [[-0.2, 0.26, 0], [-0.5, 1, 0], 0.6, 0.19], [[0.33, 0.08, -0.05], [0.9, 0.75, -0.1], 0.46, 0.16], [[-0.33, 0.08, -0.05], [-0.9, 0.7, -0.1], 0.46, 0.16], [[0, 0.16, -0.28], [0, 0.8, -1], 0.6, 0.22], [[0.15, -0.05, -0.32], [0.4, 0.3, -1], 0.42, 0.17], [[-0.15, -0.05, -0.32], [-0.4, 0.3, -1], 0.42, 0.17]]) spike(H, '#f0410f', p, d, l, r);
  for (const [p, d, l, r] of [[[0, 0.26, 0.2], [0.1, 1, 0.15], 0.56, 0.15], [[0.16, 0.22, 0.2], [0.4, 1, 0.2], 0.4, 0.12], [[-0.16, 0.22, 0.2], [-0.45, 1, 0.2], 0.38, 0.12]]) gspike(H, '#ff9a1e', p, d, l, r);
  gspike(H, '#ffe46a', [0, 0.24, 0.29], [0.05, 1, 0.12], 0.34, 0.1); gspike(H, '#ffe46a', [0.11, 0.2, 0.29], [0.4, 1, 0.12], 0.24, 0.08);
  finalize(m.root, mat); return m;
}

// 8. GLACE
function buildGlace(mat) {
  const m = makeRig({ leg: 0.52, foot: 0.11, torso: 0.72, sw: 0.47, sy: 0.54, hw: 0.21, arm: 0.76, c: 0.88 }), J = m.J, ice = '#8fdcff', deep = '#3f9be0', pale = '#dff7ff', navy = '#27408f';
  part(J.tor, gem(0.52), ice, [0, 0.36, 0], [0.2, 0.3, 0], [1.08, 0.92, 0.86]); part(J.tor, gem(0.34), deep, [0, 0.08, 0.02], [0, 0.6, 0], [1.1, 0.7, 0.95]);
  part(J.tor, gem(0.2), pale, [0.13, 0.42, 0.36], [0.4, 0, 0.4], [1, 1, 0.5]); glow(J.tor, new THREE.OctahedronGeometry(0.1), '#ffffff', [-0.1, 0.34, 0.45], [0, 0, 0], [0.8, 1.3, 0.5]);
  part(J.hips, gem(0.32), deep, [0, -0.04, 0], [0.5, 0, 0], [1.15, 0.7, 0.95]);
  part(J.tor, tor(0.24, 0.085), navy, [0, 0.7, 0.02], [Math.PI / 2, 0, 0], [1.1, 1, 1]);
  for (const s of [0, 1]) { const r = bone(J.tor, [0.2 + s * 0.09, 0.66, -0.2]); part(r, box(0.13, 0.5 - s * 0.1, 0.04, 0.02), navy, [0, -0.24, -0.02]); part(r, box(0.135, 0.06, 0.045, 0.01), pale, [0, -0.4 + s * 0.08, -0.02]); dang(m, r, 0.18, 0.7); }
  for (const k of ['L', 'R']) {
    const s = k === 'L' ? 1 : -1; limb(J['l' + k], 0.26, 0.17, 0.15, deep); part(J['k' + k], gem(0.21), ice, [0, -0.12, 0], [0.3, 0.4, 0], [1, 1.2, 1]); part(J['f' + k], gem(0.2), pale, [0, 0.0, 0.07], [0, 0.4, 0], [1, 0.62, 1.35]);
    part(J['a' + k], gem(0.27), pale, [s * 0.05, 0.03, 0], [0.3, 0, s * 0.4]); limb(J['a' + k], 0.36, 0.14, 0.12, deep);
    for (const [d, l] of [[[s * 0.5, 1, 0], 0.42], [[s * 1, 0.55, -0.2], 0.34], [[s * 0.1, 1, -0.4], 0.3]]) spike(J['a' + k], ice, [s * 0.08, 0.12, -0.02], d, l, 0.1, 5);
    part(J['e' + k], gem(0.22), ice, [0, -0.2, 0], [0.2, 0.5, 0], [0.95, 1.25, 0.95]); part(J['h' + k], gem(0.2), pale, [0, -0.02, 0], [0.4, 0.2, 0]);
  }
  const cy = 0.4; part(J.hd, sph(0.4, 20, 14), '#c4efff', [0, cy, 0], [0, 0, 0], [1.04, 0.98, 0.95]);
  for (const s of [1, -1]) { part(J.hd, sph(0.08, 10, 8), '#8fc4ff', [s * 0.26, cy - 0.1, 0.27], [0, 0, 0], [1, 0.7, 0.6]); spike(J.hd, ice, [s * 0.38, cy, -0.02], [s, 0.35, -0.2], 0.26, 0.1, 5); }
  part(J.hd, gem(0.07), deep, [0, cy - 0.05, 0.4]);
  face(m, { cy, rx: 0.41, ry: 0.39, rz: 0.38, ex: 0.155, ey: 0.05, er: 0.085, my: -0.18, mw: 0.095, pr: 0.52, pupil: '#0f3f9a', brow: '#ffffff', browT: 0.055, browA: 0.5, browY: 1.5, lip: '#4a86c8' });
  for (let i = -3; i <= 3; i++) spike(J.hd, i % 2 ? ice : pale, [i * 0.085, cy - 0.29 + Math.abs(i) * 0.035, 0.25 - Math.abs(i) * 0.035], [i * 0.06, -1, 0.12], 0.36 - Math.abs(i) * 0.05, 0.065, 5);
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28, f = Math.cos(a); spike(J.hd, i % 2 ? pale : ice, [Math.sin(a) * 0.27, cy + 0.25, f * 0.25], [Math.sin(a) * 0.45, 1, f * 0.4], i % 2 ? 0.3 : 0.48, 0.1, 5); }
  part(J.hd, tor(0.32, 0.05), navy, [0, cy + 0.24, 0], [Math.PI / 2, 0, 0]);
  finalize(m.root, mat); return m;
}

// 9. ÉCLAIR
function buildEclair(mat) {
  const m = makeRig({ leg: 0.76, foot: 0.08, torso: 0.6, sw: 0.27, sy: 0.49, hw: 0.13, arm: 0.68, c: 0.98 }), J = m.J, suit = '#4a35a8', suit2 = '#32227a', yel = '#ffd91e', skin = '#ffd9ae', white = '#fffbe6';
  part(J.tor, lathe([[0, -0.08], [0.2, -0.06], [0.22, 0.12], [0.3, 0.36], [0.27, 0.48], [0.13, 0.58], [0, 0.61]]), suit);
  part(J.tor, cyl(0.15, 0.15, 0.03, 16), white, [0, 0.33, 0.275], [Math.PI / 2 - 0.12, 0, 0]); glow(J.tor, boltGeo(0.27, 0.03), '#ffc400', [0, 0.33, 0.305], [-0.12, 0, 0]);
  part(J.tor, tor(0.21, 0.045), yel, [0, -0.02, 0], [Math.PI / 2, 0, 0]); part(J.hips, sph(0.21, 14, 10), suit2, [0, -0.03, 0], [0, 0, 0], [1.05, 0.75, 0.95]);
  part(J.tor, tor(0.15, 0.06), yel, [0, 0.58, 0], [Math.PI / 2, 0, 0]);
  for (const s of [1, -1]) { let b = bone(J.tor, [s * 0.07, 0.56, -0.15]); part(b, box(0.11, 0.34, 0.035, 0.015), yel, [0, -0.16, 0]); dang(m, b, 0.2, 0.9); b = bone(b, [0, -0.31, 0]); part(b, box(0.1, 0.32, 0.03, 0.012), '#ffb300', [0, -0.15, 0]); dang(m, b, 0.28, 0.9); }
  for (const k of ['L', 'R']) {
    const s = k === 'L' ? 1 : -1; limb(J['l' + k], 0.38, 0.115, 0.095, suit); limb(J['k' + k], 0.38, 0.095, 0.085, suit2); part(J['k' + k], cyl(0.13, 0.1, 0.2), yel, [0, -0.27, 0]);
    part(J['f' + k], box(0.16, 0.12, 0.33, 0.05), yel, [0, -0.015, 0.08]); part(J['f' + k], box(0.17, 0.035, 0.34, 0.012), white, [0, -0.065, 0.08]);
    part(J['a' + k], sph(0.135, 12, 9), yel, [s * 0.02, 0.02, 0]); limb(J['a' + k], 0.34, 0.095, 0.085, suit); limb(J['e' + k], 0.28, 0.085, 0.085, suit2); part(J['e' + k], cyl(0.095, 0.13, 0.17), yel, [0, -0.2, 0]); part(J['h' + k], sph(0.115, 12, 9), white, [0, -0.02, 0]);
    part(J['k' + k], boltGeo(0.24, 0.04), yel, [s * 0.1, -0.05, 0], [0, s * Math.PI / 2, 0]);
  }
  const cy = 0.37; part(J.hd, cyl(0.085, 0.1, 0.18), skin); part(J.hd, sph(0.385, 22, 16), skin, [0, cy, 0], [0, 0, 0], [1, 1.02, 0.95]);
  part(J.hd, new THREE.SphereGeometry(0.405, 22, 12, 0, Math.PI * 2, 0, 1.45), suit, [0, cy + 0.01, -0.015], [-0.42, 0, 0], [1, 1.02, 0.97]);
  for (const s of [1, -1]) { part(J.hd, cyl(0.11, 0.11, 0.08, 14), yel, [s * 0.385, cy, -0.02], [0, 0, Math.PI / 2]); part(J.hd, boltGeo(0.72, 0.09), yel, [s * 0.5, cy + 0.36, -0.06], [0, s > 0 ? 0 : Math.PI, s * -0.35]); }
  part(J.hd, sph(0.045, 8, 6), '#f0b080', [0, cy - 0.07, 0.38]);
  face(m, { cy, rx: 0.385, ry: 0.39, rz: 0.37, ex: 0.145, ey: 0.02, er: 0.1, my: -0.2, mw: 0.095, pr: 0.46, pupil: '#3a1fa0', brow: '#e0a000', browT: 0.045, browA: 0.55, browY: 1.35, lip: '#c97a5e' });
  const H = m.extras.hair = bone(J.hd, [0, cy + 0.34, 0.05]); for (const [x, z, l] of [[0, 0.06, 0.4], [0.02, -0.12, 0.46], [0, -0.28, 0.36]]) spike(H, yel, [x, -z * z * 0.8, z], [0, 1, z < -0.2 ? -0.9 : -0.25], l, 0.12, 4);
  finalize(m.root, mat); return m;
}
// 10. CAPITAINE BOULET
function buildPirate(mat) {
  const m = makeRig({ leg: 0.66, foot: 0.09, torso: 0.66, sw: 0.36, sy: 0.52, hw: 0.17, arm: 0.72, c: 0.9 }), J = m.J, coat = '#c9352c', coat2 = '#8f1f22', gold = '#ffc93c', skin = '#f0b388', hair = '#2a1a22', wood = '#a8713f';
  part(J.tor, lathe([[0, -0.1], [0.32, -0.08], [0.38, 0.12], [0.37, 0.34], [0.32, 0.52], [0.16, 0.64], [0, 0.67]]), coat); part(J.tor, sph(0.31, 16, 12), '#fff6e2', [0, 0.26, 0.12], [0, 0, 0], [0.78, 1.05, 0.95]);
  for (const s of [1, -1]) { part(J.tor, box(0.13, 0.58, 0.07, 0.03), coat2, [s * 0.22, 0.28, 0.33], [-0.1, s * 0.4, s * 0.12]); for (let i = 0; i < 3; i++) part(J.tor, sph(0.032, 8, 6), gold, [s * 0.23, 0.12 + i * 0.16, 0.37 - i * 0.02]); }
  part(J.tor, tor(0.345, 0.06), '#3a2228', [0, 0, 0], [Math.PI / 2, 0, 0]); part(J.tor, box(0.18, 0.15, 0.06, 0.03), gold, [0, 0, 0.39]); part(J.tor, box(0.1, 0.075, 0.07, 0.02), '#3a2228', [0, 0, 0.395]);
  part(J.hips, lathe([[0.32, 0.05], [0.4, -0.14], [0.5, -0.38], [0.47, -0.4], [0.28, 0]]), coat); part(J.hips, tor(0.49, 0.028), gold, [0, -0.38, 0], [Math.PI / 2, 0, 0]);
  for (const k of ['L', 'R']) {
    const s = k === 'L' ? 1 : -1; limb(J['l' + k], 0.33, 0.15, 0.13, '#33506e');
    if (k === 'L') { limb(J.kL, 0.33, 0.13, 0.12, '#3a2228'); part(J.kL, cyl(0.17, 0.13, 0.13), '#54323a', [0, -0.07, 0]); part(J.fL, box(0.2, 0.14, 0.36, 0.06), '#3a2228', [0, -0.02, 0.08]); part(J.fL, box(0.11, 0.09, 0.04, 0.02), gold, [0, 0.03, 0.26]); }
    else { part(J.kR, sph(0.13, 12, 8), '#33506e'); part(J.kR, cyl(0.15, 0.1, 0.16), wood, [0, -0.08, 0]); part(J.kR, cyl(0.06, 0.05, 0.3, 8), wood, [0, -0.25, 0]); part(J.fR, cyl(0.055, 0.085, 0.13, 8), '#6b4023', [0, -0.03, 0]); }
    part(J['a' + k], sph(0.18, 12, 9), coat, [s * 0.02, 0.01, 0]); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; part(J['a' + k], cyl(0.022, 0.018, 0.12, 5), gold, [s * 0.04 + Math.cos(a) * 0.15, -0.06, Math.sin(a) * 0.15]); }
    limb(J['a' + k], 0.36, 0.135, 0.12, coat); limb(J['e' + k], 0.3, 0.12, 0.11, coat); part(J['e' + k], cyl(0.13, 0.185, 0.17), coat2, [0, -0.2, 0]); part(J['e' + k], tor(0.165, 0.024), gold, [0, -0.13, 0], [Math.PI / 2, 0, 0]); part(J['h' + k], sph(0.125, 12, 9), skin, [0, -0.03, 0]);
  }
  const cy = 0.38; part(J.hd, cyl(0.12, 0.14, 0.2), skin); part(J.hd, sph(0.4, 22, 16), skin, [0, cy, 0], [0, 0, 0], [1.02, 1, 0.96]); part(J.hd, sph(0.115, 12, 9), '#e88a66', [0, cy - 0.05, 0.41], [0, 0, 0], [1.05, 0.95, 1]);
  for (const s of [1, -1]) { part(J.hd, sph(0.1, 10, 8), skin, [s * 0.41, cy - 0.02, 0], [0, 0, 0], [0.5, 1.1, 0.8]); part(J.hd, cone(0.08, 0.34, 7), hair, [s * 0.19, cy - 0.15, 0.4], [0.1, s * -0.5, s * -1.25]); part(J.hd, sph(0.14, 10, 8), hair, [s * 0.33, cy - 0.16, 0.1], [0, 0, 0], [0.75, 1.5, 1]); }
  part(J.hd, tor(0.07, 0.02, Math.PI * 2, 10), gold, [0.43, cy - 0.17, 0.02], [0, Math.PI / 2, 0]);
  face(m, { cy, rx: 0.4, ry: 0.4, rz: 0.385, ex: 0.155, ey: 0.05, er: 0.09, my: -0.21, mw: 0.095, pr: 0.5, brow: hair, browT: 0.05, browA: 0.5, browY: 1.45, oneTooth: true, lip: '#b8604a' });
  part(J.hd, sph(0.125, 12, 9), '#1c1418', [-0.15, cy + 0.05, 0.36], [0, -0.3, 0], [1, 1, 0.6]); part(J.hd, tor(0.4, 0.018, Math.PI * 2, 24), '#1c1418', [0, cy + 0.07, 0], [Math.PI / 2 - 0.12, 0.28, 0]);
  let b = bone(J.hd, [0, cy - 0.3, 0.24]); part(b, sph(0.2, 12, 9), hair, [0, -0.06, 0.02], [0, 0, 0], [1.35, 0.9, 0.75]); dang(m, b, 0.05, 0.1);
  for (const x of [-0.14, 0, 0.14]) { const t = bone(b, [x, -0.14, 0.03]); part(t, cyl(0.075, 0.03, 0.26, 8), hair, [0, -0.12, 0]); part(t, sph(0.045, 8, 6), gold, [0, -0.2, 0]); dang(m, t, 0.12, 0.35, x * 8); }
  // tricorne
  const H = bone(J.hd, [0, cy + 0.2, -0.02]); H.rotation.x = -0.14; part(H, lathe([[0, 0.36], [0.24, 0.33], [0.35, 0.16], [0.37, 0]], 20), '#2c1f33'); part(H, tor(0.375, 0.035), gold, [0, 0.04, 0], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + Math.PI, x = Math.sin(a), z = Math.cos(a), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.32, a, 0, 'YXZ')); part(H, box(0.92, 0.3, 0.05, 0.02), '#2c1f33', [x * 0.4, 0.16, z * 0.4], q); part(H, box(0.94, 0.05, 0.07, 0.02), gold, [x * 0.355, 0.3, z * 0.355], q); }
  part(H, sph(0.095, 10, 8), '#fff6e2', [0, 0.2, 0.47], [0, 0, 0], [1, 0.9, 0.5]); for (const s of [1, -1]) part(H, box(0.26, 0.04, 0.03, 0.01), '#fff6e2', [0, 0.17, 0.47], [0, 0, s * 0.55]);
  const pl = bone(H, [0.3, 0.26, -0.1]); for (let i = 0; i < 4; i++) part(pl, sph(0.1 - i * 0.012, 8, 6), i % 2 ? '#ffffff' : '#ffd9d0', [0.06 + i * 0.07, 0.08 + i * 0.09, -i * 0.06], [0, 0, -0.7], [0.7, 1.4, 0.6]); dang(m, pl, 0.1, 0.3);
  // sabre
  J.wp.rotation.x = 2.2; part(J.wp, cyl(0.045, 0.045, 0.24, 8), '#54323a', [0, 0, 0]); part(J.wp, sph(0.06, 8, 6), gold, [0, -0.14, 0]); part(J.wp, tor(0.15, 0.03, Math.PI, 12), gold, [0, 0, 0.02], [0, Math.PI / 2, -Math.PI / 2]); part(J.wp, box(0.2, 0.05, 0.22, 0.02), gold, [0, 0.14, 0]);
  for (let i = 0; i < 6; i++) part(J.wp, box(0.045, 0.24, 0.16 - i * 0.012, 0.02), i % 2 ? '#e4eef4' : '#f4fafd', [0, 0.27 + i * 0.19, -i * i * 0.013], [-i * 0.055, 0, 0]);
  m.wpBase = 2.2; m.tip = [0, 1.3, -0.3]; finalize(m.root, mat); return m;
}

// 11. REQUIN MARTEAU
function buildRequin(mat) {
  const m = makeRig({ leg: 0.52, foot: 0.09, torso: 0.8, sw: 0.44, sy: 0.6, hw: 0.2, arm: 0.78, c: 0.82 }), J = m.J, skin = '#3f86c9', dark = '#2b5f9c', pale = '#eaf6ff', red = '#ff6a3e';
  part(J.tor, lathe([[0, -0.14], [0.36, -0.08], [0.46, 0.16], [0.46, 0.42], [0.36, 0.68], [0.24, 0.84], [0, 0.9]]), skin); part(J.tor, sph(0.4, 18, 12), pale, [0, 0.28, 0.13], [0, 0, 0], [0.88, 1.12, 0.92]);
  for (const s of [1, -1]) for (let i = 0; i < 3; i++) part(J.tor, box(0.02, 0.17, 0.05, 0.008), dark, [s * (0.39 - i * 0.02), 0.6, 0.12 - i * 0.09], [0, s * 0.9, s * 0.3]);
  part(J.tor, cone(0.3, 0.72, 4), dark, [0, 0.62, -0.5], [-0.95, 0, 0], [0.3, 1, 1]); // aileron
  part(J.hips, lathe([[0.37, 0.06], [0.42, -0.1], [0.36, -0.28], [0.2, -0.3], [0.2, 0]]), red); for (const [x, y] of [[0.2, -0.08], [-0.16, -0.14], [0.02, -0.2]]) part(J.hips, sph(0.06, 8, 6), '#ffe07a', [x, y, 0.37], [0, 0, 0], [1, 1, 0.4]); part(J.hips, tor(0.4, 0.035), '#fff6e2', [0, 0.02, 0], [Math.PI / 2, 0, 0]);
  let t = bone(J.hips, [0, -0.02, -0.32]); t.rotation.x = 1.0; part(t, cyl(0.2, 0.1, 0.5, 10), skin, [0, -0.22, 0]); dang(m, t, 0.1, 0.35); t = bone(t, [0, -0.46, 0]); part(t, cone(0.2, 0.55, 4), dark, [0, -0.02, -0.2], [-1.0, 0, 0], [0.3, 1, 1]); part(t, cone(0.17, 0.42, 4), dark, [0, -0.06, 0.16], [1.3, 0, 0], [0.3, 1, 1]); dang(m, t, 0.22, 0.6);
  for (const k of ['L', 'R']) {
    const s = k === 'L' ? 1 : -1; limb(J['l' + k], 0.26, 0.18, 0.15, skin); limb(J['k' + k], 0.26, 0.15, 0.12, skin); part(J['f' + k], box(0.27, 0.12, 0.44, 0.055), dark, [0, -0.02, 0.1]); for (const x of [-0.09, 0, 0.09]) spike(J['f' + k], pale, [x, -0.05, 0.3], [0, -0.1, 1], 0.09, 0.032);
    limb(J['a' + k], 0.39, 0.17, 0.14, skin); limb(J['e' + k], 0.36, 0.14, 0.13, skin); part(J['e' + k], cone(0.14, 0.4, 4), dark, [s * 0.13, -0.12, -0.04], [0, 0, s * -0.9], [1, 1, 0.3]); part(J['e' + k], cyl(0.155, 0.155, 0.09), red, [0, -0.29, 0]); part(J['h' + k], sph(0.16, 12, 9), skin, [0, -0.04, 0]);
  }
  // tête en marteau : une barre large, un œil vers chaque bout
  const cy = 0.34; part(J.hd, cyl(0.24, 0.32, 0.3), skin, [0, 0, 0]); part(J.hd, sph(0.4, 20, 14), skin, [0, cy, 0], [0, 0, 0], [1.02, 0.92, 0.98]);
  part(J.hd, box(1.42, 0.36, 0.42, 0.17), skin, [0, cy + 0.16, 0.05]); part(J.hd, box(1.2, 0.1, 0.36, 0.05), dark, [0, cy + 0.34, 0.03]); for (const s of [1, -1]) part(J.hd, sph(0.215, 14, 10), dark, [s * 0.66, cy + 0.16, 0.05], [0, 0, 0], [0.62, 1, 1.12]);
  part(J.hd, sph(0.33, 18, 12), pale, [0, cy - 0.17, 0.13], [0, 0, 0], [1.08, 0.72, 0.95]); for (const s of [1, -1]) part(J.hd, sph(0.028, 8, 6), dark, [s * 0.08, cy + 0.04, 0.4]);
  face(m, { cy, rx: 1.3, ry: 0.6, rz: 0.27, ex: 0.42, ey: 0.17, er: 0.125, my: -0.17, mw: 0.19, pr: 0.48, pupil: '#10243e', brow: '#1f4a7e', browT: 0.055, browA: 0.45, browY: 1.3, teeth: false, lip: dark }); m.F.mouth.position.z = 0.43;
  for (let i = -3; i <= 3; i++) { spike(m.F.mouth, '#ffffff', [i * 0.05, 0.12 - Math.abs(i) * 0.012, 0.05], [0, -1, 0.1], 0.1, 0.03, 4); if (i % 2) spike(m.F.mouth, '#ffffff', [i * 0.045, -0.12, 0.05], [0, 1, 0.1], 0.07, 0.025, 4); }
  // marteau géant
  J.wp.rotation.x = 2.3; part(J.wp, cyl(0.055, 0.06, 1.35, 9), '#a8713f', [0, 0.42, 0]); for (const y of [-0.16, 0.05]) part(J.wp, cyl(0.07, 0.07, 0.07, 9), red, [0, y, 0]);
  part(J.wp, cyl(0.24, 0.24, 0.66, 14), '#7d8796', [0, 1.14, 0], [Math.PI / 2, 0, 0]); for (const s of [1, -1]) { part(J.wp, cyl(0.29, 0.29, 0.15, 14), '#aab6c4', [0, 1.14, s * 0.33], [Math.PI / 2, 0, 0]); part(J.wp, tor(0.245, 0.025), '#ffc93c', [0, 1.14, s * 0.22]); } part(J.wp, cyl(0.1, 0.1, 0.5, 10), '#ffc93c', [0, 1.16, 0]);
  m.wpBase = 2.3; m.tip = [0, 1.15, 0]; finalize(m.root, mat); return m;
}

// 12. COSMO NOVA
function buildCosmo(mat) {
  const m = makeRig({ leg: 0.66, foot: 0.1, torso: 0.62, sw: 0.32, sy: 0.47, hw: 0.16, arm: 0.68, c: 0.9 }), J = m.J, suit = '#f4f2f8', grey = '#b9b6cc', org = '#ff7a3e', navy = '#33307a', skin = '#c98a5e', cyan = '#6ff0ff';
  part(J.tor, lathe([[0, -0.1], [0.26, -0.08], [0.31, 0.12], [0.35, 0.34], [0.3, 0.5], [0.18, 0.6], [0, 0.62]]), suit); part(J.tor, box(0.36, 0.25, 0.1, 0.05), navy, [0, 0.3, 0.31], [-0.05, 0, 0]); glow(J.tor, box(0.14, 0.09, 0.03, 0.015), cyan, [-0.07, 0.34, 0.365]); for (const [x, c] of [[0.05, '#ff5a6a'], [0.12, '#ffe23e']]) glow(J.tor, sph(0.026, 8, 6), c, [x, 0.34, 0.365]); part(J.tor, box(0.24, 0.035, 0.03, 0.01), org, [0, 0.245, 0.365]);
  part(J.tor, tor(0.275, 0.05), org, [0, -0.03, 0], [Math.PI / 2, 0, 0]); part(J.hips, sph(0.27, 14, 10), suit, [0, -0.04, 0], [0, 0, 0], [1.05, 0.78, 0.95]); part(J.tor, tor(0.24, 0.07), grey, [0, 0.6, 0], [Math.PI / 2, 0, 0]);
  part(J.tor, box(0.5, 0.58, 0.24, 0.09), grey, [0, 0.32, -0.36]); for (const s of [1, -1]) { part(J.tor, cyl(0.1, 0.1, 0.5, 10), org, [s * 0.17, 0.3, -0.5]); part(J.tor, cone(0.1, 0.14, 10), suit, [s * 0.17, 0.62, -0.5]); part(J.tor, cyl(0.06, 0.1, 0.1, 10), navy, [s * 0.17, 0.0, -0.5]); gspike(J.tor, cyan, [s * 0.17, -0.04, -0.5], [0, -1, 0], 0.2, 0.065); }
  for (const k of ['L', 'R']) {
    const s = k === 'L' ? 1 : -1; limb(J['l' + k], 0.33, 0.155, 0.135, suit); part(J['l' + k], tor(0.15, 0.03), org, [0, -0.2, 0], [Math.PI / 2, 0, 0]); limb(J['k' + k], 0.33, 0.135, 0.12, suit); part(J['k' + k], cyl(0.155, 0.165, 0.2), org, [0, -0.24, 0]); part(J['f' + k], box(0.23, 0.15, 0.38, 0.06), org, [0, -0.02, 0.08]); part(J['f' + k], box(0.24, 0.05, 0.39, 0.02), navy, [0, -0.08, 0.08]);
    part(J['a' + k], sph(0.17, 12, 9), org, [s * 0.02, 0.01, 0]); limb(J['a' + k], 0.34, 0.13, 0.115, suit); part(J['a' + k], tor(0.125, 0.026), navy, [0, -0.2, 0], [Math.PI / 2, 0, 0]); limb(J['e' + k], 0.28, 0.115, 0.11, suit); part(J['e' + k], cyl(0.13, 0.145, 0.12), navy, [0, -0.2, 0]); part(J['h' + k], sph(0.15, 12, 9), org, [0, -0.03, 0]);
  }
  const cy = 0.4; part(J.hd, sph(0.36, 20, 14), skin, [0, cy, 0.06], [0, 0, 0], [1, 1, 0.94]); part(J.hd, sph(0.045, 8, 6), '#a86a42', [0, cy - 0.06, 0.41]);
  part(J.hd, new THREE.SphereGeometry(0.53, 22, 14, 0, Math.PI * 2, 0, 1.72), suit, [0, cy, 0], [-Math.PI / 2, 0, 0]); part(J.hd, tor(0.525, 0.06, Math.PI * 2, 26), org, [0, cy, 0.09]); part(J.hd, sph(0.47, 18, 12), navy, [0, cy, -0.08], [0, 0, 0], [1, 1, 0.6]);
  for (const s of [1, -1]) { part(J.hd, cyl(0.14, 0.14, 0.1, 14), navy, [s * 0.54, cy, -0.02], [0, 0, Math.PI / 2]); part(J.hd, cyl(0.02, 0.02, 0.36, 6), grey, [s * 0.57, cy + 0.27, -0.04], [0, 0, s * -0.16]); glow(J.hd, sph(0.06, 10, 8), s > 0 ? cyan : '#ff5cc8', [s * 0.6, cy + 0.47, -0.04]); }
  for (const [x, y, r] of [[0, 0.3, 0.14], [0.16, 0.25, 0.13], [-0.16, 0.25, 0.13], [0.28, 0.12, 0.1], [-0.28, 0.12, 0.1]]) part(J.hd, sph(r, 10, 8), '#ff5cc8', [x, cy + y, 0.2], [0, 0, 0], [1.1, 0.85, 1]);
  face(m, { cy, rx: 0.36, ry: 0.36, rz: 0.345, oz: 0.06, ex: 0.14, ey: 0.03, er: 0.092, my: -0.18, mw: 0.085, pr: 0.55, pupil: '#2a1a5e', brow: '#b82a8a', browT: 0.04, browA: 0.5, browY: 1.4, lip: '#8a4a34' });
  finalize(m.root, mat); return m;
}
// 13. ALI : maillot de Paris, chaussettes et claquettes
export function claquetteParts(b, k = 1, p = [0, 0, 0], C = ['#12306e', '#3f6fd0', '#e0243c', '#ffffff']) {
  const at = (x, y, z) => [p[0] + x * k, p[1] + y * k, p[2] + z * k];
  part(b, box(0.26 * k, 0.07 * k, 0.6 * k, 0.03 * k), C[0], at(0, 0, 0)); part(b, box(0.22 * k, 0.03 * k, 0.54 * k, 0.012 * k), C[1], at(0, 0.04, 0));
  for (const [z, w, c, r] of [[0.1, 0.2, C[2], 0.135], [0.1, 0.06, C[3], 0.145]]) part(b, new THREE.CylinderGeometry(r * k, r * k, w * k, 12, 1, false, Math.PI / 2, Math.PI), c, at(0, 0.03, z), [-Math.PI / 2, 0, 0]);
}
function buildAli(mat) {
  const m = makeRig({ leg: 0.68, foot: 0.09, torso: 0.62, sw: 0.3, sy: 0.48, hw: 0.15, arm: 0.68, c: 0.92 }), J = m.J, navy = '#17357c', deep = '#0f2558', red = '#e0243c', white = '#ffffff', skin = '#d99a68', skin2 = '#b87848', hair = '#1c1418';
  const P = [[0, -0.12], [0.27, -0.1], [0.28, 0.08], [0.33, 0.34], [0.29, 0.48], [0.13, 0.6], [0, 0.62]]; part(J.tor, lathe(P), navy);
  // bande rouge bordée de blanc
  for (const s of [1]) for (const [w, c, o] of [[0.25, white, 0.004], [0.17, red, 0.012]]) for (const [y, h, z, r] of [[0, 0.24, 0.272, 0.02], [0.2, 0.26, 0.3, 0.17], [0.4, 0.2, 0.312, -0.16]]) part(J.tor, box(w, h, 0.05, 0.012), c, [0, y, s * (z - 0.018 + o)], [s * r, 0, 0]);
  part(J.tor, cyl(0.05, 0.05, 0.03, 14), white, [0.19, 0.38, 0.265], [Math.PI / 2, 0, 0.0]); part(J.tor, cyl(0.036, 0.036, 0.034, 12), red, [0.19, 0.38, 0.268], [Math.PI / 2, 0, 0]);
  part(J.tor, tor(0.135, 0.035), red, [0, 0.585, 0], [Math.PI / 2, 0, 0]);
  // ALI et le numéro 10 dans le dos
  const L = (x, y, w, h, r = 0) => glow(J.tor, box(w, h, 0.03, 0.006), white, [-x, y, -0.312], [y > 0.35 ? 0.1 : -0.12, 0, r]); L(-0.125, 0.43, 0.022, 0.1, 0.32); L(-0.08, 0.43, 0.022, 0.1, -0.32); L(-0.102, 0.415, 0.045, 0.018); L(-0.02, 0.43, 0.022, 0.1); L(0.012, 0.39, 0.06, 0.022); L(0.085, 0.43, 0.022, 0.1);
  L(-0.09, 0.22, 0.045, 0.22); L(0.02, 0.22, 0.04, 0.22); L(0.11, 0.22, 0.04, 0.22); L(0.065, 0.31, 0.11, 0.04); L(0.065, 0.13, 0.11, 0.04);
  part(J.hips, lathe([[0.26, 0.06], [0.29, -0.08], [0.27, -0.14], [0, -0.16]]), deep);
  for (const k of ['L', 'R']) {
    const s = k === 'L' ? 1 : -1; limb(J['l' + k], 0.34, 0.13, 0.11, skin); part(J['l' + k], cyl(0.16, 0.2, 0.3), deep, [0, -0.13, 0]); part(J['l' + k], box(0.03, 0.28, 0.09, 0.01), red, [s * 0.175, -0.13, 0], [0, 0, s * 0.13]); limb(J['k' + k], 0.34, 0.11, 0.085, skin); part(J['k' + k], cyl(0.118, 0.1, 0.26), white, [0, -0.2, 0]); part(J['k' + k], tor(0.116, 0.018), red, [0, -0.1, 0], [Math.PI / 2, 0, 0]);
    part(J['f' + k], box(0.18, 0.13, 0.32, 0.06), white, [0, 0, 0.07]); claquetteParts(J['f' + k], 0.82, [0, -0.07, 0.09]);
    part(J['a' + k], sph(0.145, 12, 9), navy, [s * 0.01, 0, 0]); part(J['a' + k], cyl(0.145, 0.165, 0.2), navy, [0, -0.1, 0]); part(J['a' + k], tor(0.158, 0.02), red, [0, -0.19, 0], [Math.PI / 2, 0, 0]); limb(J['a' + k], 0.34, 0.1, 0.09, skin); limb(J['e' + k], 0.28, 0.09, 0.08, skin); part(J['e' + k], cyl(0.095, 0.095, 0.07), white, [0, -0.2, 0]); part(J['h' + k], sph(0.115, 12, 9), skin, [0, -0.02, 0]);
  }
  const cy = 0.37; part(J.hd, cyl(0.1, 0.12, 0.2), skin2); part(J.hd, sph(0.39, 22, 16), skin, [0, cy, 0], [0, 0, 0], [1, 1.02, 0.96]); part(J.hd, sph(0.055, 10, 8), skin2, [0, cy - 0.05, 0.385]);
  for (const s of [1, -1]) part(J.hd, sph(0.095, 10, 8), skin, [s * 0.39, cy - 0.02, 0], [0, 0, 0], [0.5, 1.15, 0.8]);
  part(J.hd, new THREE.SphereGeometry(0.405, 22, 12, 0, Math.PI * 2, 0, 1.45), '#3a2a28', [0, cy + 0.01, -0.02], [-0.42, 0, 0], [1, 1, 0.97]); // dégradé court, boucles dessus
  for (let i = 0; i < 15; i++) { const a = i * 2.4, r = Math.sqrt(i / 15) * 0.27; part(J.hd, sph(0.105, 8, 6), hair, [Math.cos(a) * r, cy + 0.41 - r * r * 1.5, Math.sin(a) * r * 0.95 + 0.02]); }
  part(J.hd, tor(0.4, 0.035, Math.PI * 2, 24), red, [0, cy + 0.19, 0.01], [Math.PI / 2 - 0.2, 0, 0], [0.93, 0.93, 1]);
  face(m, { cy, rx: 0.39, ry: 0.4, rz: 0.375, ex: 0.145, ey: 0.03, er: 0.092, my: -0.2, mw: 0.105, pr: 0.54, pupil: '#3a1c0c', brow: hair, browT: 0.05, browA: 0.45, browY: 1.45, lip: '#a85a48' });
  J.wp.rotation.x = 2.4; claquetteParts(J.wp, 1.15, [0, 0, 0]); J.wp.userData.parts.splice(0).forEach(g => { g.rotateX(-Math.PI / 2); g.translate(0, 0.3, 0); J.wp.userData.parts.push(g); });
  m.wpBase = 2.4; m.tip = [0, 0.6, 0]; finalize(m.root, mat); return m;
}
export function propClaquette(mat, k = 1.4, C) { const r = new THREE.Group(), b = bone(r); claquetteParts(b, k, undefined, C); finalize(r, mat, true, false); return r; }
// navire de l'abordage, avant vers +Z
export function propShip(mat) {
  const r = new THREE.Group(), b = bone(r), w = '#8a5230', gold = '#ffc93c';
  part(b, lathe([[0, 0], [0.75, 0.15], [1.15, 0.8], [1.3, 1.7], [1.2, 1.72], [0, 1.4]], 18), w, [0, 0, 0], [0, 0, 0], [1, 1, 2.5]); part(b, tor(1.27, 0.09, Math.PI * 2, 24), gold, [0, 1.68, 0], [Math.PI / 2, 0, 0], [1, 2.5, 1]); part(b, tor(1.12, 0.07, Math.PI * 2, 24), '#c9352c', [0, 1.0, 0], [Math.PI / 2, 0, 0], [1, 2.5, 1]);
  part(b, box(2, 1, 1.3, 0.1), w, [0, 2, -2.3]); part(b, box(2.15, 0.12, 1.45, 0.04), gold, [0, 2.5, -2.3]); part(b, cyl(0.07, 0.1, 2, 7), w, [0, 2.2, 3.7], [1.2, 0, 0]); part(b, sph(0.26, 10, 8), gold, [0, 1.8, 3.05]);
  for (const [z, h] of [[0.9, 4.6], [-1.1, 4]]) { part(b, cyl(0.09, 0.12, h, 8), '#6b4023', [0, 1.4 + h / 2, z]); for (const [y, k] of [[2.9, 1.5], [4.5, 1.1]]) { part(b, cyl(0.05, 0.05, k * 2.1, 6), '#6b4023', [0, y + 0.7, z], [0, 0, Math.PI / 2]); part(b, sph(1, 12, 8), y > 4 ? '#c9352c' : '#fff6e2', [0, y, z + 0.1], [0, 0, 0], [k, 0.68, 0.3]); } }
  part(b, sph(0.36, 10, 8), '#2c1f33', [0, 3.0, 1.32], [0, 0, 0], [1, 0.9, 0.3]); for (const s of [1, -1]) { part(b, sph(0.09, 8, 6), '#fff6e2', [s * 0.13, 3.05, 1.42]); for (const z of [-1.4, -0.3, 0.8, 1.8]) part(b, cyl(0.13, 0.13, 0.5, 9), '#2c1f33', [s * 1.25, 1.25, z], [0, 0, Math.PI / 2]); }
  finalize(r, mat, true, false); return r;
}
// déferlante, avance vers +Z
export function propWave(mat, W = 13) {
  const r = new THREE.Group(), b = bone(r), P = [[-3.2, 0], [-1.9, 0.75], [-0.9, 1.9], [0.1, 2.75], [1.1, 2.7], [1.5, 2.1], [0.9, 2.2], [0.35, 1.7], [0.3, 0.9], [0.9, 0]], strip = (Q, c, x, w) => { const s = new THREE.Shape(); Q.forEach(([z, y], i) => i ? s.lineTo(z, y) : s.moveTo(z, y)); const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }); g.clearGroups(); g.rotateY(-Math.PI / 2); part(b, g, c, [x + w, 0, 0]); };
  for (let i = 0; i < 9; i++) { const x = -W + i * W * 2 / 9, k = 0.82 + 0.18 * Math.cos((i - 4) * 0.55); strip(P.map(([z, y]) => [z - Math.abs(i - 4) * 0.22, y * k]), i % 2 ? '#2f9fe0' : '#3fb2ec', x, W * 2 / 9); }
  for (let i = 0; i < 26; i++) { const x = -W + (i + 0.5) * W / 13, q = Math.abs(x / W * 4), k = 0.82 + 0.18 * Math.cos(q * 0.55); part(b, sph(0.36 + (i % 3) * 0.09, 8, 6), '#f2fcff', [x, 2.55 * k, 1.2 - q * 0.22]); if (i % 2) part(b, sph(0.42, 8, 6), '#d8f5ff', [x, 0.18, 1.0 - q * 0.22], [0, 0, 0], [1.3, 0.6, 1]); }
  finalize(r, mat, false, false); return r;
}
export const crystalGeo = () => new THREE.OctahedronGeometry(1, 0);

export const BUILD = { maitre: buildMaitre, bebe: buildBebe, mamie: buildMamie, ogre: buildOgre, poulpe: buildOcto, toaster: buildToaster, feu: buildFeu, glace: buildGlace, eclair: buildEclair, pirate: buildPirate, requin: buildRequin, cosmo: buildCosmo, ali: buildAli, ...BUILD2 };

// skin or : remplace les couleurs du corps par un dégradé doré (yeux, sourcils et bouche gardent les leurs)
const GOLD = ['#6e3300', '#c9780a', '#ffc22e', '#fff0a0'].map(c => new THREE.Color(c));
export function paintSkin(root, key, map) {
  // la liste est figée au premier appel, avant l'ajout des accessoires, qui gardent leurs propres couleurs
  const L = root.userData.paint ||= (() => { const l = []; root.traverse(o => { if (o.isMesh && o.material !== outlineMat && o.geometry.attributes.color) l.push(o); }); return l; })();
  for (const o of L) {
    const c = o.geometry.attributes.color, d = o.userData; d.base ||= c.array.slice(); d.paints ||= {};
    if (key && !d.paints[key]) {
      const a = d.paints[key] = d.base.slice();
      if (key === 'or') { if (o.isSkinnedMesh) for (let i = 0; i < a.length; i += 3) { const l = Math.sqrt(a[i] * 0.3 + a[i + 1] * 0.55 + a[i + 2] * 0.15) * 2.999, k = Math.floor(l); _c.copy(GOLD[k]).lerp(GOLD[k + 1], l - k).toArray(a, i); } }
      else { const M = new Map(Object.entries(map).map(([x, y]) => [new THREE.Color(x).getHex(), new THREE.Color(y)])); for (let i = 0; i < a.length; i += 3) M.get(_c.fromArray(a, i).getHex())?.toArray(a, i); }
    }
    c.array.set(key ? d.paints[key] : d.base); c.needsUpdate = true;
  }
}

// coffre au trésor : corps, couvercle articulé et tas de pièces
export const coinGeo = () => prep(new THREE.CylinderGeometry(0.15, 0.15, 0.05, 12), '#ffc93c');
export function buildChest(mat, red = '#b32a26', gold = '#ffc93c') {
  const root = new THREE.Group(), b = bone(root), lid = bone(root, [0, 0.8, -0.52]), dark = '#3a1512', half = (r, w) => new THREE.CylinderGeometry(r, r, w, 14, 1, false, 0, Math.PI), Z = [0, 0, Math.PI / 2];
  part(b, box(1.6, 0.8, 1.04, 0.05), red, [0, 0.4, 0]); part(b, box(1.44, 0.03, 0.88, 0.01), dark, [0, 0.8, 0]);
  for (const x of [-0.66, 0, 0.66]) { part(b, box(0.17, 0.82, 1.12, 0.03), gold, [x, 0.4, 0]); part(lid, half(0.56, 0.17), gold, [x, 0, 0.52], Z); }
  part(b, box(1.68, 0.12, 1.12, 0.03), gold, [0, 0.07, 0]); part(lid, half(0.52, 1.6), red, [0, 0, 0.52], Z); part(lid, box(1.68, 0.1, 1.12, 0.03), gold, [0, 0.03, 0.52]);
  part(lid, box(1.4, 0.03, 0.86, 0.01), dark, [0, -0.02, 0.52]);
  part(lid, box(0.34, 0.36, 0.1, 0.05), gold, [0, -0.02, 1.1]); part(lid, sph(0.07, 10, 8), dark, [0, 0, 1.15]);
  for (let i = 0; i < 46; i++) { const a = i * 2.4, r = Math.sqrt(i / 46); part(b, new THREE.CylinderGeometry(0.15, 0.15, 0.05, 10), i % 4 ? '#ffc93c' : '#ffe58a', [Math.cos(a) * r * 0.56, 0.83 + (1 - r) * 0.17, Math.sin(a) * r * 0.32], [Math.sin(i * 7) * 0.5, 0, Math.cos(i * 5) * 0.5]); }
  finalize(root, mat, true, false); return { root, lid };
}

// petits modèles réutilisés comme projectiles
export function propSlipper(mat, k = 1.3) { const r = new THREE.Group(), b = bone(r); slipperParts(b, k); finalize(r, mat, true, false); return r; }
export function propToast(mat, k = 1.3) { const r = new THREE.Group(), b = bone(r); toastParts(b, k); finalize(r, mat, true, false); return r; }

// dragon blanc : tête + anneaux
export function buildDragon(mat, n = 30) {
  const root = new THREE.Group(), white = '#fdfdff', blue = '#8fd8ff', gold = '#ffce4a';
  const h = bone(root);
  part(h, sph(0.55, 18, 12), white, [0, 0, 0], [0, 0, 0], [0.95, 0.85, 1.15]);
  part(h, box(0.7, 0.34, 0.95, 0.15), white, [0, -0.02, 0.75]); part(h, box(0.62, 0.16, 0.8, 0.07), white, [0, -0.36, 0.6], [0.3, 0, 0]);
  part(h, box(0.5, 0.08, 0.74, 0.03), '#ff6a7a', [0, -0.25, 0.62], [0.2, 0, 0]);
  for (const s of [1, -1]) {
    part(h, sph(0.12, 10, 8), white, [s * 0.2, 0.14, 1.12]); part(h, sph(0.05, 8, 6), '#36405a', [s * 0.2, 0.17, 1.22]);
    glow(h, sph(0.15, 12, 8), '#2ff0ff', [s * 0.34, 0.26, 0.4]); part(h, sph(0.17, 10, 8), blue, [s * 0.34, 0.4, 0.36], [0.3, 0, s * -0.5], [1.2, 0.4, 1]);
    spike(h, gold, [s * 0.25, 0.4, -0.1], [s * 0.4, 0.8, -1], 1.0, 0.11); spike(h, gold, [s * 0.38, 0.72, -0.5], [s * 0.7, 0.9, -0.2], 0.4, 0.07);
    for (let i = 0; i < 4; i++) spike(h, white, [s * 0.27, -0.2, 0.5 + i * 0.2], [0, -1, 0], 0.17, 0.045);
    part(h, cyl(0.045, 0.01, 1.3, 8), blue, [s * 0.75, 0.0, 0.7], [-0.5, 0, s * 1.25]);
    for (let i = 0; i < 4; i++) spike(h, blue, [s * 0.4, 0.2 - i * 0.18, -0.25], [s * 0.7, 0.3 - i * 0.3, -1], 0.85, 0.16);
  }
  const segs = [];
  for (let i = 0; i < n; i++) {
    const b = bone(root), k = i < 3 ? 0.8 + i * 0.07 : 1 - (i / n) ** 2 * 0.8, r = 0.46 * k;
    part(b, sph(r, 12, 9), white, [0, 0, 0], [0, 0, 0], [1, 1, 1.25]); part(b, sph(r * 0.86, 10, 7), blue, [0, -r * 0.26, 0], [0, 0, 0], [0.95, 0.95, 1.2]);
    spike(b, blue, [0, r * 0.7, 0], [0, 1, -0.7], 0.42 * k, 0.12 * k);
    if (i === 6 || i === 17) for (const s of [1, -1]) { part(b, cyl(0.12, 0.08, 0.6, 8), white, [s * 0.5, -0.35, 0.1], [0, 0, s * 0.8]); for (const a of [-0.3, 0, 0.3]) spike(b, gold, [s * 0.72, -0.55, 0.1 + a * 0.3], [s * 0.4, -1, a + 0.4], 0.26, 0.05); }
    if (i === n - 1) for (const a of [-0.6, 0, 0.6]) spike(b, blue, [0, 0, 0], [a, 0.1, -1], 0.9, 0.14);
    segs.push(b);
  }
  finalize(root, mat);
  return { root, head: h, segs };
}
