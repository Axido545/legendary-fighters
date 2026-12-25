// Projectiles et super attaques.
import * as THREE from 'three';
import { propSlipper, propToast, buildDragon, toon, crystalGeo, propShip, propWave, propClaquette } from './models.js';
import { rand, clamp, angDiff, dist2, pick, lerp } from './util.js';
import { ARENA_R } from './arena.js';
import { sfx } from './audio.js';
import { gfx } from './gfx.js';
import { SUPERS2, LAUNCH2 } from './powers2.js';

let P = null; // modèles partagés, créés une seule fois
export const props = () => P ||= { mat: toon(), slipper: propSlipper(toon(), 1.5), toast: propToast(toon(), 1.25), orb: new THREE.SphereGeometry(1, 18, 14) };
export const add = (c, a = 0.9) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: a, blending: THREE.AdditiveBlending, depthWrite: false });

const iceMat = a => new THREE.MeshBasicMaterial({ color: '#a8ecff', transparent: a < 1, opacity: a, depthWrite: a === 1 });
// éclair tombé du ciel : segments en zigzag, visibles un court instant
let segG; const _y = new THREE.Vector3(0, 1, 0);
export function bolt(G, p, w = 1) {
  segG ||= new THREE.CylinderGeometry(1, 1, 1, 5, 1, true); const g = new THREE.Group(), N = 7, H = 11; let a = new THREE.Vector3(p.x, 0, p.z);
  for (let i = 1; i <= N; i++) { const b = new THREE.Vector3(p.x + (i < N ? rand(-0.75, 0.75) : 0), i / N * H, p.z + rand(-0.4, 0.4)), d = b.clone().sub(a), m = new THREE.Mesh(segG, new THREE.MeshBasicMaterial({ color: i % 2 ? '#fffbd0' : '#ffe23e' })); m.position.copy(a).add(b).multiplyScalar(0.5); m.scale.set(0.09 * w, d.length() * 1.04, 0.09 * w); m.quaternion.setFromUnitVectors(_y, d.normalize()); g.add(m); a = b; }
  G.scene.add(g); G.fx.live.push({ m: g, t: 0, life: 0.26, own: true, f: u => { g.visible = u < 0.4 || u > 0.55; } });
  const c = { x: p.x, y: 0.5, z: p.z }; G.fx.column(p, '#8a5cff', 0.42 * w, 11, 0.24, '#fff6b0'); G.fx.ring(c, '#ffe23e', 2.2 * w, 0.35); G.fx.spark(c, ['#fff6b0', '#ffe23e', '#a88cff'], 16, { v: 9, life: 0.4, s: 0.34, up: 0.6 }); G.fx.light(c, '#fff0a0', 90, 0.25); sfx('zap');
}

// attaques suprêmes : pose bras levés et intouchable pendant l'attaque, puis explosion finale que personne n'évite
export const holdPose = (f, c) => { f.setState('scripted'); f.sClip = 'raise'; f.sU = 1; f.inv = 99; f.glowC = c; };
export const release = f => { f.glowC = null; f.inv = f.alive ? Math.min(f.inv, 0.8) : 0; if (f.state === 'scripted') f.setState('free'); };
export function finale(G, f, c, c1, c2) {
  G.fx.explosion(c, c1, 5, true); for (const [q, r, k] of [['#ffffff', 14, 0.6], [c1, 12, 0.8], [c2, 9, 1]]) G.fx.ring(c, q, r, k); G.fx.debris(c, 34, c2, 14); for (let i = 0; i < 6; i++) G.fx.column({ x: Math.cos(i * 1.047) * 6, z: Math.sin(i * 1.047) * 6 }, c1, 0.7, 12, 0.6);
  G.fx.light(c, c1, 200, 0.7); G.fx.shake = 1.2; sfx('boom'); sfx('gong'); for (const e of G.foes(f)) { e.inv = 0; e.juggle = 0; } area(G, f, c, 30, { dmg: 260, kb: 9, up: 9 }); release(f); f.inv = 0.8;
}

// ---------- projectiles ----------
export function launch(G, f, kind) {
  const p = props(), dir = new THREE.Vector3(Math.sin(f.yaw), 0, Math.cos(f.yaw)), at = f.pos.clone().addScaledVector(dir, 0.9); at.y += f.def.h * 0.5;
  const foe = f.target?.alive ? f.target : G.pickTarget(f, 20);
  const steer = (o, rate, dt) => { if (!foe?.alive || foe.inv > 0) return; const a = Math.atan2(o.v.x, o.v.z), b = Math.atan2(foe.pos.x - o.p.x, foe.pos.z - o.p.z), d = angDiff(a, b); if (Math.abs(d) > 1.3) return; const n = a + clamp(d, -rate * dt, rate * dt), s = Math.hypot(o.v.x, o.v.z); o.v.x = Math.sin(n) * s; o.v.z = Math.cos(n) * s; };
  const mk = (o, m) => { G.scene.add(m); G.projs.push({ owner: f, m, p: m.position, t: 0, hits: new Set(), dead: false, ...o }); };
  if (LAUNCH2[kind]) LAUNCH2[kind]({ G, f, dir, at, steer, mk });
  else if (kind === 'orb') {
    const m = new THREE.Group(); m.add(new THREE.Mesh(p.orb, new THREE.MeshBasicMaterial({ color: '#ffffff' })), new THREE.Mesh(p.orb, add('#2fd8ff', 0.7)), new THREE.Mesh(p.orb, add('#2f8dff', 0.4)));
    m.children[0].scale.setScalar(0.24); m.children[1].scale.setScalar(0.42); m.children[2].scale.setScalar(0.62); m.position.copy(at); sfx('shoot'); G.fx.ring(at, '#6ff3ff', 1.4, 0.3, { flat: false, quat: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, f.yaw, 0)) });
    mk({ v: dir.multiplyScalar(13), r: 0.5, life: 1.8, step(o, dt) { steer(o, 1.5, dt); const s = 1 + Math.sin(o.t * 40) * 0.12; m.scale.setScalar(s); G.fx.spark(o.p, ['#6ff3ff', '#ffffff', '#3b9bff'], 2, { v: 1.2, life: 0.35, s: 0.4, r: 0.2 }); }, hit: { dmg: 46, kb: 9, up: 4.5, heavy: true }, end: o => { G.fx.explosion(o.p, '#3fd0ff', 1.5); sfx('boom'); } }, m);
  } else if (kind === 'fire') {
    const m = new THREE.Group(); for (const [c, s, a] of [['#fff3b0', 0.26, 1], ['#ff9a1e', 0.42, 0.75], ['#ff3a0e', 0.62, 0.5]]) { const b = new THREE.Mesh(p.orb, a === 1 ? new THREE.MeshBasicMaterial({ color: c }) : new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: a, depthWrite: false })); b.scale.setScalar(s); m.add(b); } m.position.copy(at); sfx('shoot');
    mk({ v: dir.multiplyScalar(12.5), r: 0.5, life: 1.8, step(o, dt) { steer(o, 1.6, dt); m.scale.setScalar(1 + Math.sin(o.t * 45) * 0.14); G.fx.spark(o.p, ['#ff5a1a', '#ffc23e', '#ff8a2a'], 3, { v: 1.4, up: 1, life: 0.4, s: 0.45, r: 0.25 }); }, hit: { dmg: 30, kb: 7, up: 4.5, heavy: true }, end: o => { G.fx.explosion(o.p, '#ff6a1a', 1.9, true); sfx('boom'); area(G, f, o.p, 1.7, { dmg: 17, kb: 6, up: 5, superHit: false }); } }, m);
  } else if (kind === 'ice') {
    sfx('shatter'); p.crystal ||= crystalGeo(); p.ice ||= iceMat(1);
    for (const s of [-1, 0, 1]) { const m = new THREE.Mesh(p.crystal, p.ice), a = f.yaw + s * 0.2; m.scale.set(0.17, 0.17, 0.55); m.position.copy(at); m.rotation.y = a;
      mk({ v: new THREE.Vector3(Math.sin(a) * 14.5, 0, Math.cos(a) * 14.5), r: 0.42, life: 1.1, step(o, dt) { steer(o, 0.9, dt); m.rotation.y = Math.atan2(o.v.x, o.v.z); G.fx.spark(o.p, ['#dff7ff', '#7fdcff'], 1, { v: 0.6, life: 0.35, s: 0.3 }); }, hit: { dmg: 18, kb: 3, up: 0, stun: 0.45, heavy: true, freeze: 2.4 }, end: o => { G.fx.spark(o.p, ['#ffffff', '#a8ecff', '#5fc0ff'], 12, { v: 6, life: 0.5, s: 0.26, g: 10 }); sfx('shatter'); } }, m); }
  } else if (kind === 'zap') {
    const q = foe?.alive ? foe.pos.clone().addScaledVector(foe.vel, 0.12) : f.pos.clone().addScaledVector(dir, 4); q.y = 0.1; let t = 0; G.fx.ring(q, '#ffe23e', 1.3, 0.34, { r0: 1.25 });
    G.effects.push({ owner: f, update(dt) { t += dt; if (t < 0.3) return false; bolt(G, q); area(G, f, q, 1.15, { dmg: 40, kb: 2, up: 0, stun: 0.95, superHit: false }); return true; }, dispose() {} });
  } else if (kind === 'claquette') { // trois claquettes en éventail, elles tournent et suivent la cible
    p.claq ||= propClaquette(toon(), 1.45); sfx('swing');
    for (const s of [0, -1, 1]) { const m = p.claq.clone(), a = f.yaw + s * 0.22; m.position.copy(at); m.rotation.z = 0.35;
      mk({ v: new THREE.Vector3(Math.sin(a) * 14, 0, Math.cos(a) * 14), r: 0.5, life: 1.3, step(o, dt) { steer(o, 1.7, dt); m.rotation.y += dt * 24; G.fx.spark(o.p, ['#4a8dff', '#ff5a6a', '#ffffff'], 1, { v: 0.6, life: 0.3, s: 0.34 }); }, hit: { dmg: 17, kb: s ? 4 : 7, up: s ? 0 : 3.5, stun: 0.45, slap: true, heavy: true }, end: o => { G.fx.spark(o.p, ['#ffffff', '#ff5a6a', '#4a8dff'], 8, { v: 5, life: 0.35, s: 0.3 }); } }, m); }
  } else if (kind === 'cannon') {
    p.iron ||= new THREE.MeshBasicMaterial({ color: '#2a2634' }); p.shine ||= new THREE.MeshBasicMaterial({ color: '#8f8aa6' }); const m = new THREE.Group(), a = new THREE.Mesh(p.orb, p.iron), b = new THREE.Mesh(p.orb, p.shine); a.scale.setScalar(0.4); b.scale.setScalar(0.12); b.position.set(-0.14, 0.2, 0.22); m.add(a, b); m.position.copy(at); sfx('boom'); G.fx.explosion(at, '#ffb52e', 0.9);
    mk({ v: dir.multiplyScalar(12.5), vy: 3.2, r: 0.55, life: 1.7, step(o, dt) { o.vy -= 12 * dt; o.p.y += o.vy * dt; if (o.p.y < 0.5) { o.p.y = 0.5; o.vy = 3; G.fx.dust(o.p, 4, 2.5); } steer(o, 1.5, dt); G.fx.spark(o.p, '#5a5264', 1, { v: 0.5, life: 0.5, s: 0.35, solid: true, grow: 1, a: 0.5 }); G.fx.spark(o.p, ['#ffb52e', '#ff7a1e'], 1, { v: 1, life: 0.3, s: 0.35 }); }, hit: { dmg: 34, kb: 8, up: 5, heavy: true }, end: o => { G.fx.explosion(o.p, '#ff9a2e', 1.8, true); G.fx.debris(o.p, 6, '#3a3444', 7); sfx('boom'); area(G, f, o.p, 1.6, { dmg: 16, kb: 6, up: 5, superHit: false }); } }, m);
  } else if (kind === 'water' || kind === 'laser') { // rafales : plusieurs tirs à la suite
    const W = kind === 'water', N = W ? 6 : 4, gap = W ? 0.06 : 0.09; p.drop ||= new THREE.MeshBasicMaterial({ color: '#5fd0ff' }); p.beam ||= new THREE.MeshBasicMaterial({ color: '#ff6ad8' }); p.core ||= new THREE.MeshBasicMaterial({ color: '#ffffff' }); let n = 0, t = 0; sfx('charge');
    const shot = last => {
      const a = f.yaw + (W ? rand(-0.05, 0.05) : 0), m = new THREE.Group(), x = new THREE.Mesh(p.orb, W ? p.drop : p.beam), y = new THREE.Mesh(p.orb, p.core); if (W) { x.scale.set(0.3, 0.3, 0.42); y.scale.set(0.15, 0.15, 0.24); y.position.y = 0.17; } else { x.scale.set(0.13, 0.13, 0.62); y.scale.set(0.07, 0.07, 0.66); } m.add(x, y);
      m.position.set(f.pos.x + Math.sin(a) * 0.9, f.pos.y + f.def.h * 0.5, f.pos.z + Math.cos(a) * 0.9); m.rotation.y = a; sfx(W ? 'ink' : 'shoot'); const s = W ? 14 : 19;
      mk({ v: new THREE.Vector3(Math.sin(a) * s, 0, Math.cos(a) * s), r: W ? 0.48 : 0.42, life: W ? 0.95 : 0.8, step(o, dt) { steer(o, W ? 1.3 : 1.6, dt); m.rotation.y = Math.atan2(o.v.x, o.v.z); if (W) G.fx.spark(o.p, ['#a8ecff', '#5fd0ff'], 1, { v: 1.2, g: 9, life: 0.45, s: 0.26, solid: true }); else G.fx.spark(o.p, ['#ff8ae0', '#b58aff'], 1, { v: 0.4, life: 0.25, s: 0.34 }); }, hit: { dmg: last ? 16 : W ? 7 : 11, kb: last ? 8 : 2, up: last ? 4 : 0, stun: 0.42, heavy: last, quiet: !last }, end: o => { G.fx.spark(o.p, W ? ['#dff7ff', '#5fd0ff'] : ['#ffffff', '#ff6ad8'], 9, { v: 5, life: 0.4, s: 0.28, g: W ? 11 : 0 }); } }, m);
    };
    G.effects.push({ owner: f, update(dt) { if (!f.alive || ['hit', 'fly', 'down'].includes(f.state)) return true; t -= dt; if (t <= 0) { t = gap; shot(++n === N); } return n >= N; }, dispose() {} });
  } else if (kind === 'slipper') {
    const m = p.slipper.clone(); m.position.copy(at); sfx('swing');
    mk({ v: dir.multiplyScalar(13.5), r: 0.5, life: 2.2, pierce: true, step(o, dt) { m.rotation.y += dt * 22; m.rotation.z = 0.4; if (o.t < 0.62) steer(o, 1.6, dt); else { if (!o.back) { o.back = true; o.hits.clear(); sfx('swing'); } const a = Math.atan2(f.pos.x - o.p.x, f.pos.z - o.p.z), s = 15; o.v.x += (Math.sin(a) * s - o.v.x) * Math.min(1, dt * 6); o.v.z += (Math.cos(a) * s - o.v.z) * Math.min(1, dt * 6); if (o.t > 0.9 && dist2(o.p, f.pos) < 0.9) o.dead = true; } G.fx.spark(o.p, '#ff8fc0', 1, { v: 0.6, life: 0.3, s: 0.35 }); }, hit: { dmg: 27, kb: 5, up: 0, stun: 0.5, slap: true, heavy: true } }, m);
  } else if (kind === 'quake') {
    const m = new THREE.Group(); m.position.set(at.x, 0.3, at.z); sfx('boom'); G.fx.shake = 0.35; G.fx.ring(at, '#ffb14a', 3, 0.4);
    mk({ v: dir.multiplyScalar(10.5), r: 0.95, life: 1.15, pierce: true, n: 0, step(o, dt) { steer(o, 0.7, dt); if ((o.n -= dt) < 0) { o.n = 0.06; const q = { x: o.p.x + rand(-0.4, 0.4), y: 0.2, z: o.p.z + rand(-0.4, 0.4) }; G.fx.debris(q, 3, pick(['#c69c78', '#a5553c', '#8c6f78']), 6); G.fx.dust(q, 3, 2.5); G.fx.spark(q, ['#ff8a2a', '#ffd23e'], 4, { v: 4, up: 1.2, life: 0.4, s: 0.35 }); } }, hit: { dmg: 42, kb: 6, up: 7, heavy: true } }, m);
  } else if (kind === 'ink') {
    const m = new THREE.Group(); for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(p.orb, p.ink ||= gfx.light ? new THREE.MeshBasicMaterial({ color: '#4a1f86' }) : new THREE.MeshToonMaterial({ color: '#4a1f86', emissive: '#1c0640' })); b.scale.setScalar(i ? 0.17 : 0.32); if (i) b.position.set(Math.sin(i * 1.6) * 0.26, Math.cos(i * 2.2) * 0.2, Math.cos(i * 1.6) * 0.26); m.add(b); }
    m.position.copy(at); sfx('ink');
    mk({ v: dir.multiplyScalar(14), vy: 1.2, r: 0.5, life: 1.6, step(o, dt) { steer(o, 1.7, dt); m.rotation.x += dt * 12; m.rotation.y += dt * 9; o.p.y = Math.max(0.6, o.p.y - dt * 0.2); G.fx.spark(o.p, ['#4a1f86', '#7b3fd0'], 1, { v: 0.6, life: 0.4, s: 0.24, solid: true, g: 3 }); }, hit: { dmg: 36, kb: 5, up: 0, stun: 0.6, heavy: true, ink: 2.6 }, end: o => { G.fx.spark(o.p, ['#4a1f86', '#6a2fc0', '#2a1050'], 26, { v: 7, life: 0.7, s: 0.32, solid: true, g: 12 }); G.fx.ring(o.p, '#9a5cff', 2, 0.35, { y: o.p.y }); sfx('ink'); } }, m);
  } else if (kind === 'toast') {
    sfx('toast');
    for (const s of [-1, 1]) { const m = p.toast.clone(); m.position.set(f.pos.x, f.pos.y + 2.1, f.pos.z); const a = f.yaw + s * 0.16;
      mk({ v: new THREE.Vector3(Math.sin(a) * 11, 0, Math.cos(a) * 11), vy: 3.4, r: 0.5, life: 2, step(o, dt) { o.vy -= 11 * dt; o.p.y += o.vy * dt; if (o.p.y < 0.75) { o.p.y = 0.75; o.vy = 2.2; } steer(o, 2.3, dt); m.rotation.y = Math.atan2(o.v.x, o.v.z); m.rotation.x += dt * 14; G.fx.spark(o.p, ['#ff8a2a', '#ffd23e'], 1, { v: 0.5, life: 0.35, s: 0.42 }); if (Math.random() < 0.3) G.fx.spark(o.p, '#6b5a55', 1, { v: 0.4, life: 0.5, s: 0.25, solid: true, grow: 1, a: 0.5 }); }, hit: { dmg: 25, kb: 5, up: 3, heavy: true }, end: o => { G.fx.explosion(o.p, '#ff8a2a', 0.95); G.fx.spark(o.p, ['#b8702c', '#f3c877'], 9, { v: 5, g: 14, life: 0.7, s: 0.2, solid: true }); sfx('hit'); } }, m); }
  }
}
export function updateProjs(G, dt) {
  for (const o of G.projs) {
    o.t += dt; o.p.x += o.v.x * dt; o.p.z += o.v.z * dt; o.step(o, dt);
    if (o.dead) continue;
    for (const e of G.foes(o.owner)) {
      if (o.hits.has(e) || !e.touches({ x: o.p.x, y: o.p.y, z: o.p.z, r: o.r })) continue;
      const res = e.hurt(o.owner, o.hit, o.p.x - o.v.x * 0.1, o.p.z - o.v.z * 0.1); if (res) o.hits.add(e);
      if (res === 'hit') { G.impact(o.owner, e, o.hit, o.p); if (o.hit.ink) e.inked = o.hit.ink; if (o.hit.freeze) e.frozen = o.hit.freeze; if (!o.pierce) { o.dead = true; break; } }
    }
    if (o.t > o.life || Math.hypot(o.p.x, o.p.z) > ARENA_R + 2.5) o.dead = true;
    if (o.dead) o.end?.(o);
  }
  G.projs = G.projs.filter(o => { if (o.dead) G.scene.remove(o.m); return !o.dead; });
}

// ---------- super attaques : chaque fonction renvoie { update(dt) -> terminé ? , dispose() } ----------
export const area = (G, f, p, r, hit, y = 1) => { let n = 0; for (const e of G.foes(f)) if (e.touches({ x: p.x, y, z: p.z, r })) { if (e.hurt(f, { superHit: true, ...hit }, p.x, p.z) === 'hit') { n++; G.impact(f, e, { heavy: true, quiet: hit.quiet }, e.center()); } } return n; };
let dragon, spiralT;
function spiral() { // texture de tourbillon d'encre
  if (spiralT) return spiralT; const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.translate(256, 256);
  const r = g.createRadialGradient(0, 0, 10, 0, 0, 254); r.addColorStop(0, '#12062c'); r.addColorStop(0.75, '#3c1780e6'); r.addColorStop(1, '#3c178000'); g.fillStyle = r; g.beginPath(); g.arc(0, 0, 254, 0, 7); g.fill();
  for (let k = 0; k < 6; k++) { g.save(); g.rotate(k * Math.PI / 3); g.beginPath(); for (let i = 0; i <= 60; i++) { const u = i / 60, a = u * 4.2; g.lineTo(Math.cos(a) * u * 236, Math.sin(a) * u * 236); } for (let i = 60; i >= 0; i--) { const u = i / 60, a = u * 4.2 + 0.34 * u; g.lineTo(Math.cos(a) * u * 236, Math.sin(a) * u * 236); } g.fillStyle = k % 2 ? '#8b4be0' : '#c79bff'; g.fill(); g.restore(); }
  spiralT = new THREE.CanvasTexture(c); spiralT.colorSpace = THREE.SRGBColorSpace; return spiralT;
}

export const SUPERS = {
  ...SUPERS2,
  // Dragon blanc : il jaillit, puis traverse les ennemis l'un après l'autre
  maitre(G, f) {
    const D = dragon ||= buildDragon(toon({ emissive: '#6fb8e8', emissiveIntensity: 0.35 })); G.scene.add(D.root); sfx('dragon');
    const p = f.pos.clone(); p.y = 0.5; const trail = [], v = new THREE.Vector3(0, 13, 0), look = new THREE.Vector3(), want = new THREE.Vector3(); for (let i = 0; i < 260; i++) trail.push(p.clone().setY(0.5 - i * 0.06));
    let t = 0, queue = G.foes(f).sort((a, b) => dist2(a.pos, f.pos) - dist2(b.pos, f.pos)), passes = 2, chase = 0; const cool = new Map();
    G.fx.column(f.pos, '#6fdcff', 1.3, 12, 0.8);
    return {
      update(dt) {
        t += dt; let sp = 19;
        if (t < 0.65) { want.set(Math.sin(t * 10 + f.yaw) * 9, 12, Math.cos(t * 10 + f.yaw) * 9); }
        else {
          queue = queue.filter(e => e.alive); chase += dt;
          if (queue.length && t < 4.6) { const e = queue[0]; want.set(e.pos.x - p.x, e.pos.y + 1.05 - p.y, e.pos.z - p.z); if (want.length() < 1.3 || chase > 1.1) { queue.push(queue.shift()); chase = 0; if (--passes < -G.foes(f).length) queue = []; } }
          else { want.set(v.x * 0.4, 14, v.z * 0.4); sp = 26; }
        }
        want.normalize().multiplyScalar(sp); v.lerp(want, Math.min(1, dt * (t < 0.65 ? 5 : 8.5))); v.setLength(sp); p.addScaledVector(v, dt); p.y = Math.max(0.65, p.y);
        const last = trail[0]; let d = p.distanceTo(last); while (d > 0.12) { trail.unshift(trail[0].clone().lerp(p, 0.12 / d)); trail.length = 260; d -= 0.12; }
        D.head.position.copy(p); D.head.lookAt(look.copy(p).add(v));
        D.segs.forEach((s, i) => { const a = trail[Math.min(259, 5 + i * 5)], b = trail[Math.min(259, 2 + i * 5)]; s.position.copy(a); if (a.distanceToSquared(b) > 1e-5) s.lookAt(b); s.position.y += Math.sin(t * 9 - i * 0.5) * 0.1; if (i % 7 === 0) G.fx.spark(a, ['#bff2ff', '#ffffff'], 1, { v: 0.8, life: 0.5, s: 0.45, r: 0.4 }); });
        G.fx.spark(p, ['#6fe6ff', '#ffffff'], 3, { v: 2, life: 0.4, s: 0.5, r: 0.5 });
        for (const e of G.foes(f)) { if ((cool.get(e) || 0) > t) continue; if (e.touches({ x: p.x, y: p.y, z: p.z, r: 1.15 })) { if (e.hurt(f, { dmg: 62, kb: 7, up: 7, superHit: true }, p.x - v.x, p.z - v.z) === 'hit') { G.impact(f, e, { heavy: true }, e.center()); G.fx.explosion(e.center(), '#7fe4ff', 1.7); sfx('boom'); } cool.set(e, t + 0.75); } }
        return p.y > 26 || t > 7;
      }, dispose() { G.scene.remove(D.root); },
    };
  },
  // Bébé destructeur : géant, trois écrasements
  bebe(G, f) {
    let n = 0, t = 0, from = f.pos.clone(), to = null; f.setState('scripted'); f.sTo = 2.9; f.glowC = '#ffb52e'; f.sClip = 'raise'; f.sU = 1; f.inv = 99; sfx('cry');
    const next = () => { const L = G.foes(f); from = f.pos.clone(); to = (L.length ? pick(L).pos : f.pos).clone().setY(0); const d = Math.hypot(to.x, to.z), m = ARENA_R - 2.5; if (d > m) to.multiplyScalar(m / d); f.yaw = Math.atan2(to.x - from.x, to.z - from.z) || f.yaw; t = 0; sfx('jump'); };
    let grow = 0.45;
    return {
      update(dt) {
        G.fx.aura(f.pos, '#ffd23e', 4, 1.5, 4, 1.1);
        if (grow > 0) { grow -= dt; if (grow <= 0) next(); return false; }
        if (n >= 3) { t += dt; f.sTo = 1; f.sClip = 'taunt'; f.sU = Math.min(1, t * 2); return t > 0.5; }
        t += dt; const D = 0.62, u = clamp(t / D, 0, 1); f.pos.x = lerp(from.x, to.x, u); f.pos.z = lerp(from.z, to.z, u); f.pos.y = Math.sin(u * Math.PI) * 4.2; f.sClip = 'slam'; f.sU = u < 0.6 ? 0.2 + u * 0.23 : 0.34 + (u - 0.6) * 0.5;
        if (u >= 1) { f.pos.y = 0; f.sU = 0.6; const c = f.pos.clone().setY(0.5); G.fx.explosion(c, '#ffc52e', 3, true); G.fx.ring(c, '#fff2b0', 7, 0.6); G.fx.ring(c, '#ff8a2a', 5, 0.8); G.fx.debris(c, 26, '#c69c78', 11); G.fx.shake = 0.8; sfx('boom'); if (n < 2) sfx('cry'); area(G, f, c, 3.6, { dmg: [44, 44, 62][n], kb: 8, up: 8 }); n++; t = -0.18; if (n < 3) { const k = t; next(); t = k; } }
        return false;
      }, dispose() { f.sTo = 1; f.glowC = null; f.pos.y = 0; f.inv = 0.5; if (f.state === 'scripted') f.setState('free'); },
    };
  },
  // Transformation Kaiju : il grandit, rugit, puis reste géant et dirigeable ; la barre d'énergie sert de minuteur
  kaiju(G, f) {
    const D = 12, SIZE = 2.5; let t = 0, roar = false, step = 0, back = false; f.setState('scripted'); f.sClip = 'raise'; f.sU = 1; f.inv = 99; f.giant = 1; f.sTo = SIZE; const U = f.ult, C = f.glowC = U.color; sfx('dragon');
    return {
      update(dt) {
        t += dt; if (!f.alive) return true; const c = f.pos.clone().setY(0.4);
        if (t < 0.9) { G.fx.aura(f.pos, C, 5, 1.6, 5, 1.2); G.fx.shake = Math.max(G.fx.shake, 0.25); return false; }
        if (!roar) { roar = true; G.fx.explosion(c, C, 3.4, true); G.fx.ring(c, '#ffffff', 9, 0.7); G.fx.ring(c, C, 6.5, 0.9); G.fx.debris(c, 28, '#7a3428', 12); G.fx.light(c, C, 120, 0.5); G.fx.shake = 0.9; sfx('boom'); sfx('cry'); area(G, f, c, 5, { dmg: 34, kb: 10, up: 7 }); f.setState('free'); f.inv = 0.3; if (f === G.player) G.ui.toast(`${U.m || 'Kaiju'} ! Tu es géant pendant 12 secondes`); }
        f.energy = Math.max(0, 99 * (1 - (t - 0.9) / D)); if (Math.random() < 0.5) G.fx.aura(f.pos, C, 4, 1.3, 1, 0.8);
        if (f.grounded && Math.hypot(f.vel.x, f.vel.z) > 2 && (step -= dt) <= 0) { step = 0.4; G.fx.ring(c, C, 2.4, 0.35); G.fx.dust(f.pos, 5, 4); G.fx.shake = Math.max(G.fx.shake, 0.16); }
        if (t > D + 0.4 && !back) { back = true; G.fx.ring(c, '#ffd23e', 4, 0.5); sfx('dodge'); }
        return t > D + 0.9;
      }, dispose() { f.giant = 0; f.sTo = 1; f.glowC = null; f.energy = 0; f.inv = f.alive ? 0.5 : 0; if (f.state === 'scripted') f.setState('free'); },
    };
  },
  // Pluie de pantoufles, puis LA pantoufle géante
  mamie(G, f) {
    const p = props(); let t = 0, next = 0, n = 0; const L = [];
    const drop = big => { const T = G.foes(f); if (!T.length) return; const e = pick(T), a = big ? 0 : rand(0, 1.3), th = rand(0, 6.3), x = e.pos.x + e.vel.x * 0.2 + Math.cos(th) * a, z = e.pos.z + e.vel.z * 0.2 + Math.sin(th) * a, m = p.slipper.clone(); m.scale.setScalar(big ? 5.5 : 1.7); m.position.set(x, big ? 17 : 13, z); m.rotation.set(-0.3, rand(0, 6), 0); G.scene.add(m); L.push({ m, big, v: big ? 21 : rand(18, 24), w: rand(-7, 7) }); G.fx.ring({ x, y: 0, z }, '#ff5c9a', big ? 3.4 : 1.1, big ? 0.75 : 0.55, { r0: big ? 3.3 : 1 }); };
    return {
      update(dt) {
        t += dt; if (n < 22 && t > next) { next = t + 0.085; n++; drop(false); } if (n === 22 && t > 2.2) { n++; drop(true); sfx('dragon'); }
        for (const o of L) { if (o.done) continue; o.m.position.y -= o.v * dt; if (!o.big) o.m.rotation.y += o.w * dt; G.fx.spark(o.m.position, '#ff8fc0', 1, { v: 0.5, life: 0.35, s: o.big ? 1 : 0.4, r: o.big ? 1.2 : 0.1 }); if (o.m.position.y < 0.25) { o.done = true; G.scene.remove(o.m); const c = o.m.position.clone().setY(0.4); if (o.big) { G.fx.explosion(c, '#ff5c9a', 3, true); G.fx.debris(c, 22, '#ffb7d2', 10); sfx('boom'); area(G, f, c, 3.4, { dmg: 58, kb: 9, up: 8 }); } else { G.fx.burst(c, 1.5); G.fx.ring(c, '#ff8fc0', 1.7, 0.3); G.fx.dust(c, 4); sfx('slap'); area(G, f, c, 1.05, { dmg: 17, kb: 1.5, up: 0, stun: 0.4, quiet: true }); } } }
        return n >= 23 && L.every(o => o.done) && t > 2.4 || t > 5;
      }, dispose() { L.forEach(o => G.scene.remove(o.m)); },
    };
  },
  // Éruption : cercles d'alerte puis colonnes de lave
  ogre(G, f) {
    let t = 0, wave = 0; const Q = []; sfx('boom'); G.fx.debris(f.pos, 24, '#8c4a3a', 9); G.fx.ring(f.pos, '#ff8a2a', 5, 0.5);
    return {
      update(dt) {
        t += dt; if (wave < 4 && t > wave * 0.55) { const pts = G.foes(f).map(e => ({ x: e.pos.x + e.vel.x * 0.18, y: 0.1, z: e.pos.z + e.vel.z * 0.18 })); for (let i = 0; i < 3; i++) pts.push({ x: rand(-9, 9), y: 0.1, z: rand(-8, 8) }); for (const p of pts) { Q.push({ p, at: t + 0.48 }); G.fx.ring(p, '#ff3a1a', 1.6, 0.5, { r0: 1.5 }); } wave++; }
        for (const q of Q) { if (q.done) continue; if (Math.random() < 0.5) G.fx.spark(q.p, '#ff8a2a', 1, { v: 2, up: 1.5, life: 0.4, s: 0.35, r: 1 }); if (t >= q.at) { q.done = true; G.fx.column(q.p, '#ff4a12', 1.15, 9, 0.6, '#ffd65a'); G.fx.debris(q.p, 6, '#7a3428', 9); G.fx.spark(q.p, ['#ff5a1a', '#ffc23e', '#fff0a0'], 18, { v: 9, up: 1, life: 0.7, s: 0.45, g: 9 }); G.fx.light(q.p, '#ff6a1a', 90, 0.4); G.fx.shake = Math.max(G.fx.shake, 0.3); sfx('boom'); area(G, f, q.p, 1.05, { dmg: 40, kb: 4, up: 8 }); } }
        return wave >= 4 && Q.every(q => q.done);
      }, dispose() {},
    };
  },
  // Tourbillon : aspire les ennemis, puis tentacules géants
  poulpe(G, f) {
    const L = G.foes(f), c = new THREE.Vector3(); L.forEach(e => c.add(e.pos)); c.divideScalar(L.length || 1).setY(0); const d = c.length(); if (d > ARENA_R - 4) c.multiplyScalar((ARENA_R - 4) / d);
    let t = 0, tick = 0.2, fin = false; const discs = [0, 1].map(i => { const m = new THREE.Mesh(new THREE.CircleGeometry(4.8 - i * 1.3, 48), new THREE.MeshBasicMaterial({ map: spiral(), transparent: true, opacity: i ? 0.8 : 1, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.copy(c).setY(0.05 + i * 0.04); m.renderOrder = 2 + i; G.scene.add(m); return m; });
    sfx('dragon');
    return {
      update(dt) {
        t += dt; const s = Math.min(1, t * 3) * (fin ? Math.max(0, 1 - (t - 2.1) * 3) : 1); discs.forEach((m, i) => { m.rotation.z += dt * (6 + i * 4); m.scale.setScalar(Math.max(0.01, s)); });
        if (t < 2.1) {
          for (let i = 0; i < 3; i++) { const a = rand(0, 6.3), r = rand(1, 4.6); G.fx.spark({ x: c.x + Math.cos(a) * r, y: 0.2, z: c.z + Math.sin(a) * r }, ['#a56bff', '#5c2bb0'], 1, { v: 1.5, up: 2, life: 0.5, s: 0.4 }); }
          for (const e of G.foes(f)) { const dx = c.x - e.pos.x, dz = c.z - e.pos.z, l = Math.hypot(dx, dz); if (l < 5.6 && l > 0.2 && e.inv <= 0) { const k = 5.2 * dt / l; e.pos.x += dx * k - dz * k * 0.7; e.pos.z += dz * k + dx * k * 0.7; } }
          if ((tick -= dt) < 0) { tick = 0.26; sfx('ink'); area(G, f, c, 4.0, { dmg: 11, kb: 0.4, up: 0, stun: 0.34, quiet: true }); }
        } else if (!fin) { fin = true; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; G.fx.column({ x: c.x + Math.cos(a) * 2.2, z: c.z + Math.sin(a) * 2.2 }, '#7b3fd0', 0.55, 6.5, 0.6, '#e2c6ff'); } G.fx.explosion(c.clone().setY(1), '#9a5cff', 3.2, true); G.fx.spark(c.clone().setY(1), ['#4a1f86', '#2a1050', '#7b3fd0'], 40, { v: 11, g: 14, life: 0.9, s: 0.4, solid: true }); sfx('boom'); area(G, f, c, 4.2, { dmg: 58, kb: 8, up: 9 }); }
        return t > 2.7;
      }, dispose() { discs.forEach(m => { G.scene.remove(m); m.geometry.dispose(); }); },
    };
  },
  // Tornade de feu : elle poursuit les ennemis et les soulève
  feu(G, f) {
    const g = new THREE.Group(), geo = new THREE.TorusGeometry(1, 0.2, 5, 18), N = 9, D = 3.6, c = f.pos.clone().setY(0); let t = 0, tick = 0.25, to = null, chase = 0;
    const rs = Array.from({ length: N }, (_, i) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff3208').lerp(new THREE.Color('#ffd23e'), i / (N - 1)), transparent: true, opacity: 0.82 })); g.add(m); return m; }); G.scene.add(g); sfx('dragon'); G.fx.ring(c, '#ff7a1e', 5, 0.5);
    return {
      update(dt) {
        t += dt; chase -= dt; const L = G.foes(f); if (!to?.alive || chase < 0) { to = L.length ? L.reduce((a, b) => dist2(a.pos, c) * (a === to ? 3 : 1) < dist2(b.pos, c) * (b === to ? 3 : 1) ? a : b) : null; chase = 1.1; }
        if (to) { const dx = to.pos.x - c.x, dz = to.pos.z - c.z, l = Math.hypot(dx, dz) || 1, s = Math.min(8.5 * dt, l); c.x += dx / l * s; c.z += dz / l * s; } g.position.copy(c);
        const k = Math.min(1, t * 3) * clamp((D - t) * 4, 0, 1); rs.forEach((m, i) => { const r = (0.55 + i * 0.2) * Math.max(0.01, k); m.scale.set(r, r, r * 0.9); m.position.set(Math.sin(t * 9 + i * 0.7) * 0.05 * i, 0.2 + i * 0.52, Math.cos(t * 8 + i * 0.7) * 0.05 * i); m.rotation.set(Math.PI / 2 + Math.sin(t * 11 + i) * 0.16, Math.cos(t * 10 + i * 1.3) * 0.16, 0); });
        for (let i = 0; i < 4; i++) { const a = rand(0, 6.3), y = rand(0, 4.4), r = 0.5 + y * 0.4; G.fx.spark({ x: c.x + Math.cos(a) * r, y, z: c.z + Math.sin(a) * r }, ['#ff5a1a', '#ffc23e', '#fff0a0'], 1, { v: 3, up: 1.2, life: 0.5, s: 0.5 }); }
        for (const e of L) { const dx = c.x - e.pos.x, dz = c.z - e.pos.z, l = Math.hypot(dx, dz); if (l < 3.6 && l > 0.3 && e.inv <= 0) { e.pos.x += dx / l * 3 * dt; e.pos.z += dz / l * 3 * dt; } }
        if ((tick -= dt) < 0 && t < D - 0.2) { tick = 0.3; area(G, f, c, 1.7, { dmg: 19, kb: 1.5, up: 5, quiet: true }); }
        if (t >= D) { const q = c.clone().setY(0.8); G.fx.explosion(q, '#ff6a1a', 3, true); G.fx.debris(q, 18, '#7a3428', 10); sfx('boom'); area(G, f, c, 3.2, { dmg: 52, kb: 9, up: 8 }); return true; } return false;
      }, dispose() { G.scene.remove(g); geo.dispose(); rs.forEach(m => m.material.dispose()); },
    };
  },
  // Ère glaciaire : le sol gèle, les ennemis sont pris dans des blocs qui éclatent
  glace(G, f) {
    const p = props(); p.crystal ||= crystalGeo(); let t = 0, step = 0; const c = f.pos.clone().setY(0), L = [], floor = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshBasicMaterial({ color: '#c8f2ff', transparent: true, opacity: 0.62, depthWrite: false })); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0.05, 0); floor.renderOrder = 2; G.scene.add(floor); sfx('charge'); G.fx.ring(c, '#dff7ff', 13, 0.8);
    return {
      update(dt) {
        t += dt; floor.scale.setScalar(Math.max(0.01, Math.min(1, t * 2.2) * (ARENA_R - 0.3))); if (t > 2) floor.material.opacity = Math.max(0, 0.62 - (t - 2));
        G.fx.spark({ x: rand(-9, 9), y: rand(1, 5), z: rand(-9, 9) }, '#ffffff', 2, { v: 1.2, up: -1, life: 0.8, s: 0.26 });
        if (step === 0 && t > 0.45) { step = 1; sfx('shatter'); for (const e of G.foes(f)) { if (e.hurt(f, { dmg: 26, kb: 0, up: 0, stun: 1.35, superHit: true }, c.x, c.z) !== 'hit') continue; e.frozen = 3; const m = new THREE.Mesh(p.crystal, iceMat(0.5)); m.position.copy(e.pos).setY(e.def.h * 0.5); m.scale.set(e.r * 2.1, e.def.h * 0.85, e.r * 2.1); m.rotation.y = rand(0, 3); G.scene.add(m); L.push({ e, m }); G.fx.ring(e.pos, '#a8ecff', 2, 0.4); } }
        if (step === 1) for (const o of L) if (o.e.alive) { o.e.vel.x = o.e.vel.z = 0; o.m.position.x = o.e.pos.x; o.m.position.z = o.e.pos.z; if (t > 1.3) o.m.rotation.z = Math.sin(t * 60) * 0.04; }
        if (step === 1 && t > 1.7) { step = 2; G.fx.shake = 0.6; sfx('boom'); sfx('shatter'); for (const o of L) { G.scene.remove(o.m); const q = o.m.position.clone(); G.fx.debris(q, 14, '#a8ecff', 9); G.fx.explosion(q, '#7fdcff', 1.9, true); if (o.e.alive) { if (o.e.hurt(f, { dmg: 74, kb: 7, up: 8, superHit: true }, c.x, c.z) === 'hit') G.impact(f, o.e, { heavy: true }, o.e.center()); } } }
        return t > 2.6;
      }, dispose() { G.scene.remove(floor); floor.geometry.dispose(); floor.material.dispose(); L.forEach(o => { G.scene.remove(o.m); o.m.material.dispose(); }); },
    };
  },
  // Orage divin : la foudre frappe encore et encore
  eclair(G, f) {
    let t = 0, n = 0, next = 0.2; const Q = [];
    return {
      update(dt) {
        t += dt; G.fx.aura(f.pos, '#ffe23e', 2.4, 0.7, 2, 0.7);
        if (n < 11 && t > next) { next = t + 0.2; n++; const L = G.foes(f), e = L.length && pick(L), q = e ? { x: e.pos.x + e.vel.x * 0.14, y: 0.1, z: e.pos.z + e.vel.z * 0.14 } : { x: rand(-7, 7), y: 0.1, z: rand(-7, 7) }; G.fx.ring(q, '#a88cff', 1.2, 0.2, { r0: 1.15 }); Q.push({ q, at: t + 0.17 }); }
        for (const o of Q) if (!o.done && t >= o.at) { o.done = true; bolt(G, o.q); G.fx.shake = Math.max(G.fx.shake, 0.22); area(G, f, o.q, 1.15, { dmg: 25, kb: 1.5, up: 0, stun: 0.5, quiet: true }); }
        if (n === 11 && t > next + 0.25) { n++; for (const e of G.foes(f)) { bolt(G, e.pos, 2); G.fx.explosion(e.center(), '#ffe23e', 2, true); if (e.hurt(f, { dmg: 46, kb: 8, up: 8, superHit: true }, f.pos.x, f.pos.z) === 'hit') G.impact(f, e, { heavy: true }, e.center()); } sfx('boom'); G.fx.shake = 0.7; return true; }
        return t > 5;
      }, dispose() {},
    };
  },
  // Tempête de claquettes : elles tournent autour d'Ali, puis partent une à une, et la géante conclut
  ali(G, f) {
    const p = props(); p.claq ||= propClaquette(toon(), 1.45); const N = 18, L = []; let t = 0, next = 0.7, n = 0, big = null; sfx('charge');
    for (let i = 0; i < N; i++) { const m = p.claq.clone(); G.scene.add(m); L.push({ m, a: i / N * 6.283, s: 0 }); }
    return {
      update(dt) {
        t += dt;
        L.forEach((o, i) => {
          if (o.s === 2) return; const q = o.m.position; o.m.rotation.y += 18 * dt;
          if (!o.s) { const a = o.a + t * 7, r = Math.min(1, t * 3) * (1.7 + (i % 3) * 0.35); q.set(f.pos.x + Math.cos(a) * r, 0.7 + (i % 3) * 0.6, f.pos.z + Math.sin(a) * r); return; }
          if (!o.e.alive) o.e = G.foes(f)[0] || o.e; const c = o.e.center(), dx = c.x - q.x, dy = c.y - q.y, dz = c.z - q.z, l = Math.hypot(dx, dy, dz) || 1, k = Math.min(l, 21 * dt) / l; q.x += dx * k; q.y += dy * k; q.z += dz * k; o.l += dt; G.fx.spark(q, ['#4a8dff', '#ff5a6a', '#ffffff'], 1, { v: 0.5, life: 0.3, s: 0.36 });
          if (l < 0.75 || o.l > 1.2) { o.s = 2; G.scene.remove(o.m); G.fx.burst(q.clone(), 1.4); sfx('slap'); area(G, f, q, 0.8, { dmg: 13, kb: 1.2, up: 0, stun: 0.42, quiet: true, slap: true }, Math.max(0.6, q.y)); }
        });
        if (n < N && t > next) { next = t + 0.085; const T = G.foes(f); if (T.length) { const o = L[n]; o.s = 1; o.l = 0; o.e = T[n % T.length]; sfx('swing'); } n++; }
        if (n === N && !big && t > next + 0.2) { const T = G.foes(f); if (!T.length) return true; const e = pick(T); big = p.claq.clone(); big.scale.setScalar(5); big.position.set(e.pos.x, 16, e.pos.z); G.scene.add(big); G.fx.ring({ x: e.pos.x, y: 0, z: e.pos.z }, '#ff5a6a', 3.4, 0.75, { r0: 3.3 }); }
        if (big) { big.position.y -= 21 * dt; if (big.position.y < 0.3) { const c = big.position.clone().setY(0.4); G.fx.explosion(c, '#4a8dff', 3, true); G.fx.ring(c, '#ff5a6a', 6, 0.6); G.fx.debris(c, 20, '#c9d8ff', 10); G.fx.shake = 0.8; sfx('boom'); sfx('slap'); area(G, f, c, 3.4, { dmg: 58, kb: 9, up: 8 }); return true; } }
        return t > 6;
      }, dispose() { L.forEach(o => G.scene.remove(o.m)); if (big) G.scene.remove(big); },
    };
  },
  // Boule Suprême : une énorme boule d'énergie portée à bout de bras, puis lancée
  boule(G, f) {
    const p = props(), Y = '#5fd8ff', m = new THREE.Group(), a = new THREE.Mesh(p.orb, new THREE.MeshBasicMaterial({ color: '#ffffff' })), b = new THREE.Mesh(p.orb, add('#5fd8ff', 0.6)), d = new THREE.Mesh(p.orb, add('#2a6cff', 0.35)); a.scale.setScalar(0.72); b.scale.setScalar(0.92); d.scale.setScalar(1.12); m.add(a, b, d); G.scene.add(m);
    let t = 0, z = 0, go = null, done = 0; const from = new THREE.Vector3(); holdPose(f, Y); sfx('dragon');
    return {
      update(dt) {
        t += dt; if (!f.alive || !done && !G.foes(f).length) return true; const u = Math.min(1, t / 1.9);
        if (!go) { m.scale.setScalar(0.2 + 2.9 * u); m.position.set(f.pos.x, f.def.h + 0.7 + 3 * u + Math.sin(t * 9) * 0.06, f.pos.z); G.fx.gather(m.position, Y, 4, 4 * u + 1); G.fx.spark(m.position, [Y, '#ffffff', '#ffe14a'], 2, { v: 3, life: 0.4, s: 0.45, r: 2.6 * u }); G.fx.aura(f.pos, Y, 4, 1.4, 2, 0.9); G.fx.shake = Math.max(G.fx.shake, 0.1 * u); if (t > 1.95) { const T = G.foes(f); go = new THREE.Vector3(); T.forEach(e => go.add(e.pos)); go.divideScalar(T.length).setY(0.6); from.copy(m.position); f.yaw = Math.atan2(go.x - f.pos.x, go.z - f.pos.z); f.sClip = 'cast'; sfx('laser'); G.fx.ring({ x: go.x, y: 0, z: go.z }, '#ff5a3a', 6, 0.7, { r0: 5.8 }); } return false; }
        if (!done) { z = Math.min(1, z + dt / 0.65); m.position.lerpVectors(from, go, z * z); m.scale.setScalar(3.1 + Math.sin(t * 40) * 0.1); G.fx.spark(m.position, [Y, '#ffffff'], 4, { v: 2, life: 0.5, s: 0.6, r: 2.4 }); if (z >= 1) { done = t; finale(G, f, go, Y, '#ffe14a'); } return false; }
        const v = (t - done) / 0.6; m.scale.setScalar(3.1 + v * 7); a.visible = v < 0.25; b.material.opacity = Math.max(0, 0.6 * (1 - v)); d.material.opacity = Math.max(0, 0.35 * (1 - v)); return v >= 1;
      }, dispose() { G.scene.remove(m); for (const q of [a, b, d]) q.material.dispose(); release(f); },
    };
  },
  // Bâton Suprême : le bâton grandit, balaie toute l'arène deux fois, puis s'abat
  baton(G, f) {
    const p = props(), Y = '#4fe89a', m = new THREE.Group(), L = 27, mk = (g, c) => { const q = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c })); m.add(q); return q; };
    p.stick ||= new THREE.CylinderGeometry(0.42, 0.42, 1, 12); mk(p.stick, '#ffc22e').scale.y = L; for (const s of [1, -1]) { const e = mk(p.stick, '#fff0a0'); e.scale.set(1.5, 2, 1.5); e.position.y = s * (L / 2 - 1); const r = mk(p.stick, '#18a868'); r.scale.set(1.3, 0.7, 1.3); r.position.y = s * L * 0.25; } const g = mk(p.stick, Y); g.scale.set(1.25, 3, 1.25); m.children.forEach(q => { q.material.side = THREE.DoubleSide; }); G.scene.add(m);
    const w = new THREE.Group(); G.scene.add(w); w.add(m); let t = 0, turn = 0, done = 0, fall = 0; const last = new Map(); holdPose(f, Y); sfx('charge');
    return {
      update(dt) {
        t += dt; if (!f.alive || !done && !G.foes(f).length) return true; if (!done) G.fx.aura(f.pos, Y, 4, 1.4, 2, 0.9);
        if (t < 0.8) { const u = t / 0.8; w.position.set(f.pos.x, f.def.h + 1 + 2 * u, f.pos.z); m.scale.set(0.3 + 0.7 * u, 0.08 + 0.92 * u, 0.3 + 0.7 * u); m.rotation.set(Math.PI / 2, 0, 0); w.rotation.y = t * 14; G.fx.spark(w.position, [Y, '#ffe14a', '#ffffff'], 2, { v: 4, life: 0.4, s: 0.4 }); return false; }
        if (turn < 6.283 * 1.5) { // chaque demi-tour passe sur tout le monde
          const k = 7.5 * dt; turn += k; w.rotation.y += k; w.position.y += (1.15 - w.position.y) * Math.min(1, dt * 12); w.position.x *= 1 - Math.min(1, dt * 6); w.position.z *= 1 - Math.min(1, dt * 6); m.scale.set(1, 1, 1); if (Math.floor(turn / 1.57) !== Math.floor((turn - k) / 1.57)) sfx('swing');
          for (const s of [1, -1]) { const r = rand(4, 13) * s; G.fx.spark({ x: w.position.x + Math.sin(w.rotation.y) * r, y: 1.1, z: w.position.z + Math.cos(w.rotation.y) * r }, [Y, '#ffe14a'], 3, { v: 1.5, life: 0.4, s: 0.5 }); }
          for (const e of G.foes(f)) { const dx = e.pos.x - w.position.x, dz = e.pos.z - w.position.z, c = Math.abs(dx * Math.cos(w.rotation.y) - dz * Math.sin(w.rotation.y)); if (c < 0.95 + e.r && t - (last.get(e) ?? -9) > 0.33) { last.set(e, t); if (e.hurt(f, { dmg: 26, kb: 2, up: 0, stun: 0.5, superHit: true, quiet: true }, w.position.x, w.position.z) === 'hit') G.impact(f, e, { heavy: true, quiet: true }, e.center()); } } return false;
        }
        if (!done) { fall += dt; const u = Math.min(1, fall / 0.75); if (u < 0.5) { w.position.y = 1.15 + 13 * u * 2; m.rotation.x = Math.PI / 2 * (1 - u * 2); } else { m.rotation.x = 0; w.position.y = 14.15 + L / 2 * 0 - (u - 0.5) * 2 * 1.2; } w.position.x *= 0.9; w.position.z *= 0.9; if (u >= 1) { done = t; finale(G, f, new THREE.Vector3(0, 0.4, 0), Y, '#ffe14a'); } return false; }
        w.position.y -= 26 * dt * Math.max(0, t - done - 0.25); return t > done + 1.3;
      }, dispose() { G.scene.remove(w); m.children.forEach(q => q.material.dispose()); release(f); },
    };
  },
  // Cercle de feu Suprême : des murs de flammes se referment, puis tout explose au centre
  cercle(G, f) {
    const Y = '#ff8a2e', C = ['#ff5a1a', '#ffb01e', '#ff3b1e']; let t = 0, n = 0, next = 0.7, done = 0; holdPose(f, Y); sfx('charge'); G.fx.ring({ x: 0, y: 0, z: 0 }, Y, 13.5, 0.7, { r0: 13 });
    return {
      update(dt) {
        t += dt; if (!f.alive || !done && !G.foes(f).length) return true; if (!done) { G.fx.aura(f.pos, Y, 5, 1.4, 3, 1); G.fx.spark({ x: 0, y: 1, z: 0 }, C, 2, { v: 5, up: 1.4, life: 0.6, s: 0.5, r: 1.5 }); }
        if (n < 5 && t > next) { // 5 cercles de plus en plus petits
          next = t + 0.34; const r = 12.5 - n * 2.5, N = Math.max(6, Math.round(r * 1.1)), o = n * 0.3; for (let i = 0; i < N; i++) { const a = o + i / N * 6.283, q = { x: Math.cos(a) * r, y: 0.3, z: Math.sin(a) * r }; G.fx.column(q, C[(i + n) % 3], 0.75, 5 + n * 0.8, 0.42, '#fff3b0'); G.fx.spark(q, C, 3, { v: 4, up: 1.5, life: 0.5, s: 0.5 }); }
          G.fx.ring({ x: 0, y: 0, z: 0 }, C[n % 3], r, 0.4, { r0: r - 0.5 }); G.fx.shake = Math.max(G.fx.shake, 0.3); sfx('boom');
          for (const e of G.foes(f)) { const d = Math.hypot(e.pos.x, e.pos.z) || 1; if (e.hurt(f, { dmg: 16, kb: 0, up: 0, stun: 0.5, superHit: true, quiet: true }, e.pos.x * 2, e.pos.z * 2) === 'hit') { G.impact(f, e, { heavy: true, quiet: true }, e.center()); if (d > r) { e.vel.x = -e.pos.x / d * 7; e.vel.z = -e.pos.z / d * 7; } } } n++;
        }
        if (n === 5 && !done && t > next + 0.25) { done = t; G.fx.column({ x: 0, z: 0 }, Y, 3.6, 18, 0.9, '#fff3b0'); finale(G, f, new THREE.Vector3(0, 0.4, 0), Y, '#ff3b1e'); }
        return done && t > done + 0.8;
      }, dispose() { release(f); },
    };
  },
  // Claquette Suprême : une pluie de claquettes en or, puis une claquette géante qui écrase toute l'arène
  supreme(G, f) {
    const p = props(), Y = '#ffe14a', N = 12, L = []; p.gold ||= propClaquette(toon(), 1.45, ['#c9780a', '#ffd23e', '#fff0a0', '#ffffff']); let t = 0, next = 0.9, n = 0, big = null, done = 0; f.setState('scripted'); f.sClip = 'raise'; f.sU = 1; f.inv = 99; f.glowC = Y; sfx('charge');
    for (let i = 0; i < N; i++) { const m = p.gold.clone(); G.scene.add(m); L.push({ m, a: i / N * 6.283, s: 0 }); }
    G.fx.column(f.pos, Y, 1.5, 14, 1.4);
    return {
      update(dt) {
        t += dt; if (!f.alive) return true; const T = G.foes(f); if (!done) { G.fx.aura(f.pos, Y, 4, 1.4, 3, 1); if (!T.length) return true; }
        L.forEach(o => {
          if (o.s === 2) return; const q = o.m.position; o.m.rotation.y += 16 * dt;
          if (!o.s) { const a = o.a + t * 6, r = Math.min(1, t * 2) * 2.3; q.set(f.pos.x + Math.cos(a) * r, 1.4 + Math.min(1, t * 1.4) * 2 + Math.sin(a * 2) * 0.3, f.pos.z + Math.sin(a) * r); G.fx.spark(q, [Y, '#ffffff'], 1, { v: 0.3, life: 0.3, s: 0.3 }); return; }
          q.x += (o.x - q.x) * Math.min(1, dt * 9); q.z += (o.z - q.z) * Math.min(1, dt * 9); o.v += 60 * dt; q.y -= o.v * dt; G.fx.spark(q, [Y, '#ffffff', '#7fe9ff'], 2, { v: 0.6, life: 0.35, s: 0.45 });
          if (q.y < 0.4) { o.s = 2; G.scene.remove(o.m); const c = q.clone().setY(0.4); G.fx.explosion(c, Y, 1.5); G.fx.column(c, Y, 0.4, 8, 0.25); sfx('slap'); area(G, f, c, 1.5, { dmg: 13, kb: 1.5, up: 0, stun: 0.5, slap: true, quiet: true }); }
        });
        if (n < N && t > next && T.length) { next = t + 0.1; const o = L[n], e = T[n % T.length]; o.s = 1; o.v = -7; o.m.scale.setScalar(1.8); o.x = e.pos.x + e.vel.x * 0.25; o.z = e.pos.z + e.vel.z * 0.25; G.fx.ring({ x: o.x, y: 0, z: o.z }, Y, 1.5, 0.4, { r0: 1.4 }); sfx('swing'); n++; }
        if (n === N && !big && !done && t > next + 0.45) { big = p.gold.clone(); big.scale.setScalar(13); big.position.set(0, 26, 0); big.rotation.y = f.yaw; G.scene.add(big); G.fx.ring({ x: 0, y: 0, z: 0 }, '#ff5a3a', 12, 0.9, { r0: 11.6 }); G.fx.ring({ x: 0, y: 0, z: 0 }, Y, 7, 0.9, { r0: 6.7 }); sfx('dragon'); }
        if (big && !done) { big.position.y -= 30 * dt; if (big.position.y < 0.7) { big.position.y = 0.7; done = t; const c = new THREE.Vector3(0, 0.4, 0); G.fx.explosion(c, Y, 5, true); for (const [r, k, q] of [['#ffffff', 14, 0.6], [Y, 12, 0.8], ['#7fe9ff', 9, 1]]) G.fx.ring(c, r, k, q); G.fx.debris(c, 34, '#ffd23e', 14); for (let i = 0; i < 6; i++) G.fx.column({ x: Math.cos(i * 1.047) * 6, z: Math.sin(i * 1.047) * 6 }, Y, 0.7, 12, 0.6); G.fx.light(c, Y, 200, 0.7); G.fx.shake = 1.2; sfx('boom'); sfx('slap'); sfx('gong'); for (const e of G.foes(f)) { e.inv = 0; e.juggle = 0; } area(G, f, c, 17, { dmg: 260, kb: 9, up: 9, slap: true }); f.setState('free'); f.inv = 0.8; } }
        if (done && t > done + 0.35) big.position.y -= 3 * dt;
        return done && t > done + 0.9 || t > 9;
      }, dispose() { L.forEach(o => G.scene.remove(o.m)); if (big) G.scene.remove(big); f.glowC = null; f.inv = f.alive ? Math.min(f.inv, 0.8) : 0; if (f.state === 'scripted') f.setState('free'); },
    };
  },
  // À l'abordage : le navire traverse l'arène deux fois
  pirate(G, f) {
    const p = props(), S = p.ship ||= propShip(toon()), c = new THREE.Vector3(), d = new THREE.Vector3(); let t = 0, n = 0, x = 0; const hit = new Set(); G.scene.add(S);
    const go = () => { const L = G.foes(f); c.set(0, 0, 0); if (!L.length) return; const e = n ? pick(L) : L.reduce((a, b) => dist2(a.pos, f.pos) < dist2(b.pos, f.pos) ? a : b); c.copy(e.pos).setY(0); const o = L.find(q => q !== e); if (o) d.set(o.pos.x - c.x, 0, o.pos.z - c.z); else d.set(c.x - f.pos.x, 0, c.z - f.pos.z); if (d.lengthSq() < 0.1) d.set(1, 0, 0); d.normalize(); if (n) d.negate(); x = -21; hit.clear(); sfx('dragon'); };
    go();
    return {
      update(dt) {
        t += dt; x += 23 * dt; S.position.set(c.x + d.x * x, Math.sin(t * 7) * 0.12 - 0.35 - Math.max(0, Math.abs(x) - 15) * 0.7, c.z + d.z * x); S.rotation.set(Math.sin(t * 7) * 0.05, Math.atan2(d.x, d.z), Math.sin(t * 5) * 0.05);
        const nose = { x: S.position.x + d.x * 2.6, y: 0.3, z: S.position.z + d.z * 2.6 }; for (const s of [1, -1]) G.fx.spark({ x: nose.x + d.z * s, y: 0.3, z: nose.z - d.x * s }, ['#dff7ff', '#7fd8ff', '#ffffff'], 2, { v: 4, up: 1.3, g: 9, life: 0.6, s: 0.42, solid: true }); if (Math.abs(x) < 13) G.fx.shake = Math.max(G.fx.shake, 0.18);
        for (const e of G.foes(f)) { if (hit.has(e)) continue; const a = e.pos.x - S.position.x, b = e.pos.z - S.position.z, al = a * d.x + b * d.z, off = Math.abs(a * d.z - b * d.x); if (al > -3 && al < 4 && off < 1.7 + e.r && e.hurt(f, { dmg: 60, kb: 9, up: 9, superHit: true }, S.position.x, S.position.z) === 'hit') { hit.add(e); G.impact(f, e, { heavy: true }, e.center()); G.fx.explosion(e.center(), '#ffb52e', 1.8); sfx('boom'); } }
        if (x > 21) { if (++n < 2 && G.foes(f).length) go(); else return true; } return t > 6;
      }, dispose() { G.scene.remove(S); },
    };
  },
  // Raz-de-marée : une vague balaie toute l'arène
  requin(G, f) {
    const p = props(), W = p.wave ||= propWave(toon()), L = G.foes(f), c = new THREE.Vector3(); L.forEach(e => c.add(e.pos)); c.divideScalar(L.length || 1); const d = new THREE.Vector3(c.x - f.pos.x, 0, c.z - f.pos.z); if (d.lengthSq() < 0.1) d.set(Math.sin(f.yaw), 0, Math.cos(f.yaw)); d.normalize(); let x = -17, t = 0; const hit = new Set(); G.scene.add(W); sfx('dragon'); sfx('boom');
    return {
      update(dt) {
        t += dt; x += 14.5 * dt; const k = clamp((x + 17) / 4, 0.02, 1) * clamp((17 - x) / 4, 0.02, 1); W.scale.set(1, k, 1); W.position.set(d.x * x, Math.sin(t * 9) * 0.05, d.z * x); W.rotation.y = Math.atan2(d.x, d.z); G.fx.shake = Math.max(G.fx.shake, 0.2);
        for (let i = 0; i < 5; i++) { const s = rand(-11, 11); G.fx.spark({ x: W.position.x + d.x * 1.3 + d.z * s, y: rand(0.3, 2.6) * k, z: W.position.z + d.z * 1.3 - d.x * s }, ['#ffffff', '#a8ecff', '#5fd0ff'], 1, { v: 3.5, up: 1, g: 9, life: 0.6, s: 0.4, solid: true }); }
        for (const e of G.foes(f)) { const al = e.pos.x * d.x + e.pos.z * d.z - x; if (hit.has(e)) { if (al < 2 && al > -1.5 && e.inv <= 0) { e.pos.x += d.x * 6 * dt; e.pos.z += d.z * 6 * dt; } continue; } if (al < 1.6 && al > -2 && e.pos.y < 3 && e.hurt(f, { dmg: 88, kb: 11, up: 9, superHit: true }, e.pos.x - d.x, e.pos.z - d.z) === 'hit') { hit.add(e); G.impact(f, e, { heavy: true }, e.center()); G.fx.explosion(e.center(), '#5fd8ff', 1.9); sfx('ink'); } }
        return x > 17;
      }, dispose() { G.scene.remove(W); W.scale.set(1, 1, 1); },
    };
  },
  // Pluie de météores, le dernier est énorme
  cosmo(G, f) {
    const p = props(); p.rock ||= new THREE.IcosahedronGeometry(1, 0); p.rockM ||= [new THREE.MeshBasicMaterial({ color: '#5a3f5c' }), new THREE.MeshBasicMaterial({ color: '#ff8a2e' })]; let t = 0, n = 0, next = 0.1; const L = [], N = 13; sfx('charge');
    const drop = big => { const T = G.foes(f); if (!T.length) return; const e = pick(T), a = big ? 0 : rand(0, 1), th = rand(0, 6.3), x = e.pos.x + e.vel.x * 0.25 + Math.cos(th) * a, z = e.pos.z + e.vel.z * 0.25 + Math.sin(th) * a, r = big ? 1.7 : rand(0.42, 0.62), m = new THREE.Group(), k = new THREE.Mesh(p.rock, p.rockM[0]), h = new THREE.Mesh(p.rock, p.rockM[1]); k.scale.setScalar(r); h.scale.setScalar(r * 0.8); h.position.set(0.1 * r, -0.36 * r, 0.1 * r); m.add(k, h); const H = big ? 17 : 13; m.position.set(x - H * 0.35, H, z - H * 0.12); G.scene.add(m); L.push({ m, k, big, r, x, z, v: big ? 20 : 22 }); G.fx.ring({ x, y: 0, z }, '#b58aff', big ? 3.4 : 1.3, big ? 0.8 : 0.55, { r0: big ? 3.3 : 1.2 }); };
    return {
      update(dt) {
        t += dt; if (n < N && t > next) { next = t + 0.13; n++; drop(false); } if (n === N && t > 2.1) { n++; drop(true); sfx('dragon'); }
        for (const o of L) { if (o.done) continue; const q = o.m.position; q.y -= o.v * dt; q.x += o.v * 0.35 * dt; q.z += o.v * 0.12 * dt; o.k.rotation.x += 7 * dt; o.k.rotation.y += 5 * dt; G.fx.spark(q, ['#ff8a2e', '#ffd23e', '#b58aff'], o.big ? 4 : 2, { v: 1, up: 0.6, life: 0.45, s: o.big ? 1.1 : 0.55, r: o.r * 0.6 });
          if (q.y < 0.3) { o.done = true; G.scene.remove(o.m); const c = new THREE.Vector3(o.x, 0.4, o.z); G.fx.debris(c, o.big ? 24 : 4, '#6a4a6c', o.big ? 11 : 6); sfx('boom'); if (o.big) { G.fx.explosion(c, '#ff8a2e', 3.2, true); G.fx.ring(c, '#b58aff', 7, 0.6); G.fx.shake = 0.8; area(G, f, c, 3.5, { dmg: 62, kb: 9, up: 8 }); } else { G.fx.explosion(c, '#ff8a2e', 1.2); G.fx.shake = Math.max(G.fx.shake, 0.18); area(G, f, c, 1.3, { dmg: 23, kb: 2, up: 0, stun: 0.45, quiet: true }); } } }
        return n > N && L.every(o => o.done) || t > 5;
      }, dispose() { L.forEach(o => G.scene.remove(o.m)); },
    };
  },
  // Rayon surchauffe : laser qui suit sa cible
  toaster(G, f) {
    f.setState('scripted'); f.sClip = 'beam'; f.sU = 0; f.inv = 99; f.glowC = '#ff5a36'; f.vel.set(0, 0, 0); let t = 0, tick = 0; const g = new THREE.Group(), geo = new THREE.CylinderGeometry(1, 1, 1, 18, 1, true); geo.rotateX(Math.PI / 2); geo.translate(0, 0, 0.5);
    const ms = [['#ffffff', 0.2, 1], ['#ffcf4a', 0.36, 0.7], ['#ff3a1a', 0.62, 0.5]].map(([c, r, a]) => { const m = new THREE.Mesh(geo, add(c, a)); m.userData.r = r; g.add(m); return m; }); G.scene.add(g); sfx('laser'); f.aim(30); const LEN = 24, D = 1.9;
    return {
      update(dt) {
        t += dt; const L = G.foes(f); let e = f.target?.alive ? f.target : L[0]; if (e) f.yaw += clamp(angDiff(f.yaw, Math.atan2(e.pos.x - f.pos.x, e.pos.z - f.pos.z)), -1.5 * dt, 1.5 * dt);
        const sx = Math.sin(f.yaw), sz = Math.cos(f.yaw); g.position.set(f.pos.x + sx * 0.5, 1.45, f.pos.z + sz * 0.5); g.rotation.y = f.yaw; const w = Math.min(1, t * 9) * Math.min(1, (D - t) * 7); ms.forEach(m => { const r = m.userData.r * w * (1 + Math.sin(t * 70) * 0.12); m.scale.set(Math.max(0.001, r), Math.max(0.001, r), LEN); });
        for (let i = 0; i < 4; i++) { const k = rand(0.5, 16); G.fx.spark({ x: g.position.x + sx * k, y: 1.4, z: g.position.z + sz * k }, ['#ff5a2a', '#ffd23e'], 1, { v: 3, life: 0.35, s: 0.4, r: 0.4 }); }
        G.fx.light({ x: g.position.x + sx * 3, y: 1.6, z: g.position.z + sz * 3 }, '#ff5a2a', 70, 0.2); G.fx.shake = Math.max(G.fx.shake, 0.16);
        if ((tick -= dt) < 0) { tick = 0.17; for (const o of L) { const dx = o.pos.x - f.pos.x, dz = o.pos.z - f.pos.z, al = dx * sx + dz * sz, off = Math.abs(dx * sz - dz * sx); if (al > 0 && al < LEN && off < 0.6 + o.r && o.pos.y < 2.2) { const last = t > D - 0.35; if (o.hurt(f, { dmg: 17, kb: last ? 11 : 2.2, up: last ? 5 : 0, stun: 0.36, superHit: true }, f.pos.x, f.pos.z) === 'hit') G.impact(f, o, { quiet: true, heavy: last }, o.center()); } } }
        return t > D;
      }, dispose() { G.scene.remove(g); geo.dispose(); f.glowC = null; f.inv = 0.3; G.fx.spark(f.center(), '#8a7a78', 12, { v: 2, solid: true, life: 0.9, s: 0.5, grow: 1.2, a: 0.6, up: 1 }); if (f.state === 'scripted') f.setState('free'); },
    };
  },
};
