// Projectiles et super attaques.
import * as THREE from 'three';
import { propSlipper, propToast, buildDragon, toon } from './models.js';
import { rand, clamp, angDiff, dist2, pick, lerp } from './util.js';
import { ARENA_R } from './arena.js';
import { sfx } from './audio.js';
import { gfx } from './gfx.js';

let P = null; // modèles partagés, créés une seule fois
const props = () => P ||= { mat: toon(), slipper: propSlipper(toon(), 1.5), toast: propToast(toon(), 1.25), orb: new THREE.SphereGeometry(1, 18, 14) };
const add = (c, a = 0.9) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: a, blending: THREE.AdditiveBlending, depthWrite: false });

// ---------- projectiles ----------
export function launch(G, f, kind) {
  const p = props(), dir = new THREE.Vector3(Math.sin(f.yaw), 0, Math.cos(f.yaw)), at = f.pos.clone().addScaledVector(dir, 0.9); at.y += f.def.h * 0.5;
  const foe = f.target?.alive ? f.target : G.pickTarget(f, 20);
  const steer = (o, rate, dt) => { if (!foe?.alive || foe.inv > 0) return; const a = Math.atan2(o.v.x, o.v.z), b = Math.atan2(foe.pos.x - o.p.x, foe.pos.z - o.p.z), d = angDiff(a, b); if (Math.abs(d) > 1.3) return; const n = a + clamp(d, -rate * dt, rate * dt), s = Math.hypot(o.v.x, o.v.z); o.v.x = Math.sin(n) * s; o.v.z = Math.cos(n) * s; };
  const mk = (o, m) => { G.scene.add(m); G.projs.push({ owner: f, m, p: m.position, t: 0, hits: new Set(), dead: false, ...o }); };
  if (kind === 'orb') {
    const m = new THREE.Group(); m.add(new THREE.Mesh(p.orb, new THREE.MeshBasicMaterial({ color: '#ffffff' })), new THREE.Mesh(p.orb, add('#2fd8ff', 0.7)), new THREE.Mesh(p.orb, add('#2f8dff', 0.4)));
    m.children[0].scale.setScalar(0.24); m.children[1].scale.setScalar(0.42); m.children[2].scale.setScalar(0.62); m.position.copy(at); sfx('shoot'); G.fx.ring(at, '#6ff3ff', 1.4, 0.3, { flat: false, quat: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, f.yaw, 0)) });
    mk({ v: dir.multiplyScalar(13), r: 0.5, life: 1.8, step(o, dt) { steer(o, 1.5, dt); const s = 1 + Math.sin(o.t * 40) * 0.12; m.scale.setScalar(s); G.fx.spark(o.p, ['#6ff3ff', '#ffffff', '#3b9bff'], 2, { v: 1.2, life: 0.35, s: 0.4, r: 0.2 }); }, hit: { dmg: 46, kb: 9, up: 4.5, heavy: true }, end: o => { G.fx.explosion(o.p, '#3fd0ff', 1.5); sfx('boom'); } }, m);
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
      if (res === 'hit') { G.impact(o.owner, e, o.hit, o.p); if (o.hit.ink) e.inked = o.hit.ink; if (!o.pierce) { o.dead = true; break; } }
    }
    if (o.t > o.life || Math.hypot(o.p.x, o.p.z) > ARENA_R + 2.5) o.dead = true;
    if (o.dead) o.end?.(o);
  }
  G.projs = G.projs.filter(o => { if (o.dead) G.scene.remove(o.m); return !o.dead; });
}

// ---------- super attaques : chaque fonction renvoie { update(dt) -> terminé ? , dispose() } ----------
const area = (G, f, p, r, hit, y = 1) => { let n = 0; for (const e of G.foes(f)) if (e.touches({ x: p.x, y, z: p.z, r })) { if (e.hurt(f, { superHit: true, ...hit }, p.x, p.z) === 'hit') { n++; G.impact(f, e, { heavy: true, quiet: hit.quiet }, e.center()); } } return n; };
let dragon, spiralT;
function spiral() { // texture de tourbillon d'encre
  if (spiralT) return spiralT; const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.translate(256, 256);
  const r = g.createRadialGradient(0, 0, 10, 0, 0, 254); r.addColorStop(0, '#12062c'); r.addColorStop(0.75, '#3c1780e6'); r.addColorStop(1, '#3c178000'); g.fillStyle = r; g.beginPath(); g.arc(0, 0, 254, 0, 7); g.fill();
  for (let k = 0; k < 6; k++) { g.save(); g.rotate(k * Math.PI / 3); g.beginPath(); for (let i = 0; i <= 60; i++) { const u = i / 60, a = u * 4.2; g.lineTo(Math.cos(a) * u * 236, Math.sin(a) * u * 236); } for (let i = 60; i >= 0; i--) { const u = i / 60, a = u * 4.2 + 0.34 * u; g.lineTo(Math.cos(a) * u * 236, Math.sin(a) * u * 236); } g.fillStyle = k % 2 ? '#8b4be0' : '#c79bff'; g.fill(); g.restore(); }
  spiralT = new THREE.CanvasTexture(c); spiralT.colorSpace = THREE.SRGBColorSpace; return spiralT;
}

export const SUPERS = {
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
