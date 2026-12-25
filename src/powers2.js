// Attaques des cinq nouveaux combattants et des nouveaux skins suprêmes.
import * as THREE from 'three';
import { props, add, bolt, area, holdPose, release, finale } from './powers.js';
import { PROPS } from './models2.js';
import { toon } from './models.js';
import { rand, clamp, pick, dist2 } from './util.js';
import { ARENA_R } from './arena.js';
import { sfx } from './audio.js';

const get = (k, make) => { const p = props(); return p[k] ||= make(toon()); }; // modèles partagés, créés une seule fois
const V = (x, y, z) => new THREE.Vector3(x, y, z), PI2 = Math.PI * 2;

// ---------- attaques spéciales (L) : reçoit les outils de launch() ----------
export const LAUNCH2 = {
  egg({ G, f, dir, at, steer, mk }) { // un œuf qui rebondit et explose
    const m = get('egg', PROPS.egg).clone(); m.position.copy(at); sfx('swing');
    mk({ v: dir.multiplyScalar(11.5), vy: 4, r: 0.55, life: 1.8, step(o, dt) { o.vy -= 14 * dt; o.p.y += o.vy * dt; if (o.p.y < 0.45) { o.p.y = 0.45; o.vy = 4; G.fx.dust(o.p, 4, 2.5); } steer(o, 1.7, dt); m.rotation.x += dt * 13; m.rotation.z += dt * 5; G.fx.spark(o.p, ['#fff6dc', '#8fe07a'], 1, { v: 0.6, life: 0.35, s: 0.34 }); }, hit: { dmg: 33, kb: 7, up: 5, heavy: true }, end: o => { G.fx.explosion(o.p, '#8fe07a', 1.8, true); G.fx.debris(o.p, 9, '#fff6dc', 8); sfx('boom'); area(G, f, o.p, 1.7, { dmg: 17, kb: 6, up: 5, superHit: false }); } }, m);
  },
  petal({ G, f, dir, at, steer, mk }) { // un croissant de vent qui traverse tout le monde
    const p = props(); p.moon ||= new THREE.RingGeometry(0.75, 1.05, 22, 1, 0.35, Math.PI - 0.7); const m = new THREE.Group(); for (const [c, s, a] of [['#ff8fc0', 1.15, 0.75], ['#ffffff', 1, 1]]) { const q = new THREE.Mesh(p.moon, new THREE.MeshBasicMaterial({ color: c, transparent: a < 1, opacity: a, side: THREE.DoubleSide })); q.scale.setScalar(s); q.rotation.x = Math.PI / 2; m.add(q); } m.position.copy(at); sfx('swing'); sfx('shoot');
    mk({ v: dir.multiplyScalar(15), r: 0.95, life: 1.15, pierce: true, step(o, dt) { steer(o, 1.2, dt); m.rotation.y = Math.atan2(o.v.x, o.v.z); m.rotation.z = Math.sin(o.t * 9) * 0.25; G.fx.spark(o.p, ['#ffc4dc', '#ff8fc0', '#ffffff'], 2, { v: 1.6, life: 0.5, s: 0.28, r: 0.7, g: 2 }); }, hit: { dmg: 40, kb: 6, up: 4, stun: 0.5, heavy: true }, end: o => G.fx.spark(o.p, ['#ffc4dc', '#ff8fc0'], 16, { v: 5, life: 0.7, s: 0.3, g: 5 }) }, m);
  },
  spine({ G, f, at, steer, mk }) { // cinq épines en éventail
    const p = props(); p.needle ||= new THREE.ConeGeometry(0.09, 0.85, 6).rotateX(Math.PI / 2); p.needleM ||= new THREE.MeshBasicMaterial({ color: '#fff2b8' }); sfx('shoot');
    for (let i = -2; i <= 2; i++) { const m = new THREE.Mesh(p.needle, p.needleM), a = f.yaw + i * 0.15; m.position.copy(at); m.rotation.y = a; mk({ v: V(Math.sin(a) * 16, 0, Math.cos(a) * 16), r: 0.42, life: 0.95, step(o, dt) { steer(o, 1.1, dt); m.rotation.y = Math.atan2(o.v.x, o.v.z); G.fx.spark(o.p, ['#fff2b8', '#8fe07a'], 1, { v: 0.4, life: 0.25, s: 0.26 }); }, hit: { dmg: 13, kb: 3, up: i ? 0 : 3, stun: 0.45, heavy: !i }, end: o => G.fx.spark(o.p, ['#ffffff', '#8fe07a'], 7, { v: 5, life: 0.35, s: 0.24 }) }, m); }
  },
  banana({ G, f, dir, at, steer, mk }) { // elle part, puis elle revient
    const m = get('banana', PROPS.banana).clone(); m.position.copy(at); sfx('swing');
    mk({ v: dir.multiplyScalar(13.5), r: 0.65, life: 2.2, pierce: true, step(o, dt) { m.rotation.y += dt * 20; if (o.t < 0.62) steer(o, 1.6, dt); else { if (!o.back) { o.back = true; o.hits.clear(); sfx('swing'); } const a = Math.atan2(f.pos.x - o.p.x, f.pos.z - o.p.z); o.v.x += (Math.sin(a) * 15 - o.v.x) * Math.min(1, dt * 6); o.v.z += (Math.cos(a) * 15 - o.v.z) * Math.min(1, dt * 6); if (o.t > 0.9 && dist2(o.p, f.pos) < 1) o.dead = true; } G.fx.spark(o.p, ['#ffe14a', '#fff6b0'], 1, { v: 0.6, life: 0.3, s: 0.36 }); }, hit: { dmg: 29, kb: 5, up: 2, stun: 0.5, slap: true, heavy: true } }, m);
  },
  lid({ G, f, dir, at, mk }) { // le couvercle rebondit d'un ennemi à l'autre
    const m = get('lid', PROPS.lid).clone(); m.position.copy(at); sfx('clang'); const seen = new Set(); let to = f.target?.alive ? f.target : null;
    mk({ v: dir.multiplyScalar(15), r: 0.6, life: 2, pierce: true, step(o, dt) { m.rotation.y += dt * 26; for (const e of o.hits) if (!seen.has(e)) { seen.add(e); sfx('clang'); to = G.foes(f).filter(q => !seen.has(q)).sort((a, b) => dist2(a.pos, o.p) - dist2(b.pos, o.p))[0]; if (!to) { o.life = Math.min(o.life, o.t + 0.35); } } if (to?.alive && !seen.has(to)) { const a = Math.atan2(to.pos.x - o.p.x, to.pos.z - o.p.z), k = Math.min(1, dt * (seen.size ? 14 : 3)); o.v.x += (Math.sin(a) * 15 - o.v.x) * k; o.v.z += (Math.cos(a) * 15 - o.v.z) * k; } G.fx.spark(o.p, ['#e4ecf4', '#ffd23e'], 1, { v: 0.6, life: 0.3, s: 0.34 }); }, hit: { dmg: 34, kb: 5, up: 2, stun: 0.55, heavy: true } }, m);
  },
};

// ---------- supers ----------
const fade = (L, dt) => { for (const o of L) { o.t += dt; const u = Math.min(1, o.t / 0.5); o.m.scale.set(Math.min(1, u * 5) * 16, 0.34 * (1 - u) + 0.001, 0.34 * (1 - u) + 0.001); o.m.visible = u < 1; } };
// base des attaques suprêmes : pose, aura, puis explosion finale quand step() répond vrai
const sup = (G, f, Y, c2, o) => {
  let t = 0, done = 0; holdPose(f, Y); sfx('charge'); G.fx.column(f.pos, Y, 1.4, 14, 1.1);
  return { update(dt) { t += dt; if (!f.alive || !done && (!G.foes(f).length || t > 8)) return true; if (!done) { G.fx.aura(f.pos, Y, 4, 1.4, 2, 0.9); if (o.step(t, dt)) { done = t; finale(G, f, V(0, 0.4, 0), Y, c2); } return false; } o.after?.(t - done, dt); return t > done + 0.8; }, dispose() { o.clean?.(); release(f); } };
};
const jab = (G, f, e, dmg, x, z) => { if (e.hurt(f, { dmg, kb: 0.8, up: 0, stun: 0.5, superHit: true, quiet: true }, x, z) === 'hit') G.impact(f, e, { heavy: true, quiet: true }, e.center()); };
// des objets tombent selon un motif, puis le même en géant s'écrase au centre
// Bloc de glace : une teinte claire par facette
const facets = () => {
  const g = new THREE.OctahedronGeometry(1, 0), c = new THREE.Color(), C = ['#f2fdff', '#a8ecff', '#6fcdf5', '#c9f4ff', '#8edcfb', '#52b4e8', '#dff9ff', '#7ad4f8'], v = [];
  for (let i = 0; i < g.attributes.position.count; i++) { c.set(C[(i / 3 | 0) % 8]); v.push(c.r, c.g, c.b); }
  return g.setAttribute('color', new THREE.Float32BufferAttribute(v, 3));
};
const chute = (G, f, o) => {
  const L = [], N = o.n; let n = 0, next = 0.8, big = null; const put = (m, s) => { m.scale.setScalar(s); if (o.squash) m.scale.x = m.scale.z = s * o.squash; G.scene.add(m); return m; };
  return sup(G, f, o.Y, o.c2, {
    step(t, dt) {
      if (n < N && t > next) { next = t + o.gap; const q = o.at(n, G.foes(f)); n++; const m = put(o.make(), o.s); m.position.set(q.x, 15, q.z); m.rotation.y = o.turn ? rand(0, PI2) : Math.atan2(q.x, q.z); L.push({ m, v: 14, end: 0 }); G.fx.ring({ x: q.x, y: 0, z: q.z }, o.Y, 1.6, 0.45, { r0: 1.5 }); if (n % 2) sfx('swing'); }
      for (const k of L) { if (k.end) { if (t > k.end && k.m.visible) { k.m.visible = false; G.fx.spark(k.m.position, [o.Y, '#ffffff'], 8, { v: 5, life: 0.4, s: 0.35 }); } continue; } const p = k.m.position; k.v += 40 * dt; p.y -= k.v * dt; if (o.spin) k.m.rotation.x += dt * o.spin; G.fx.spark(p, [o.Y, '#ffffff', o.c2], 2, { v: 0.6, life: 0.35, s: 0.45 }); if (p.y < o.y) { p.y = o.y; k.end = t + (o.stay || 0.01); const c = V(p.x, 0.4, p.z); G.fx.explosion(c, o.Y, 1.6); G.fx.debris(c, 4, o.c2, 7); sfx(o.snd); area(G, f, c, 1.7, { dmg: 14, kb: 1, up: 0, stun: 0.5, quiet: true }); } }
      if (n === N && !big && t > next + 0.35) { big = put(o.make(), o.S); big.position.set(0, 26, 0); big.rotation.set(0, f.yaw, 0); G.fx.ring({ x: 0, y: 0, z: 0 }, '#ff5a3a', 12, 0.85, { r0: 11.6 }); sfx('dragon'); }
      if (big) { big.position.y -= 32 * dt; if (big.position.y <= o.Y0) { big.position.y = o.Y0; sfx(o.snd); return true; } } return false;
    }, after(u, dt) { if (u > 0.35) big.position.y -= 6 * dt; }, clean() { L.forEach(k => G.scene.remove(k.m)); if (big) G.scene.remove(big); },
  });
};
const near = (e, k = 0.25) => ({ x: e.pos.x + e.vel.x * k, z: e.pos.z + e.vel.z * k });
const inside = v => { const d = Math.hypot(v.x, v.z), m = ARENA_R - 1; if (d > m) { v.x *= m / d; v.z *= m / d; } return v; };

export const SUPERS2 = {
  // Piétinement géant : une patte de dinosaure s'abat cinq fois
  dino(G, f) {
    const m = get('foot', PROPS.foot); let t = 0, n = 0, s = 0, u = 0; G.scene.add(m); m.scale.setScalar(1.25); m.position.y = 20; sfx('dragon'); const c = V(0, 0, 0);
    return { update(dt) {
      t += dt; u += dt; const last = n === 4;
      if (s === 0) { const T = G.foes(f); if (!T.length || t > 7) return true; const q = near(pick(T), 0.3); c.set(q.x, 0, q.z); m.position.set(c.x, 18, c.z); m.rotation.y = Math.atan2(c.x - f.pos.x, c.z - f.pos.z); m.scale.setScalar(last ? 1.9 : 1.25); G.fx.ring(c, '#ff5a3a', last ? 4 : 2.6, 0.5, { r0: last ? 3.9 : 2.5 }); s = 1; u = 0; }
      else if (s === 1) { if (u > 0.22) m.position.y -= 46 * dt; if (m.position.y <= 0) { m.position.y = 0; s = 2; u = 0; const q = V(c.x, 0.4, c.z); G.fx.explosion(q, '#8fe07a', last ? 3 : 2, true); G.fx.debris(q, last ? 22 : 10, '#c69c78', 9); G.fx.dust(q, 14, 6); G.fx.shake = last ? 0.9 : 0.5; sfx('boom'); area(G, f, q, last ? 3.8 : 2.4, last ? { dmg: 66, kb: 9, up: 8 } : { dmg: 34, kb: 3, up: 0, stun: 0.6 }); } }
      else { if (u > 0.16) m.position.y += 48 * dt; if (u > 0.42) { if (++n > 4) return true; s = 0; } } return false;
    }, dispose() { G.scene.remove(m); } };
  },
  // Mille lames : elle disparaît et frappe partout à la fois
  sakura(G, f) {
    let t = 0, n = 0, next = 0.12, end = 0; const N = 13, home = f.pos.clone(), P = ['#ffc4dc', '#ff8fc0', '#ffffff']; f.setState('scripted'); f.inv = 99; f.sClip = 'swingR'; f.sU = 0.5; f.glowC = '#ff8fc0'; sfx('charge');
    return { update(dt) {
      t += dt; if (!f.alive) return true; f.vel.set(0, 0, 0); G.fx.spark({ x: rand(-8, 8), y: rand(1, 5), z: rand(-8, 8) }, P, 2, { v: 1, up: -0.6, life: 0.9, s: 0.26 }); const T = G.foes(f); if (!T.length && !end) return true;
      if (n < N && t > next) { next = t + 0.135; const e = T[n % T.length], a = rand(0, PI2); G.fx.spark(f.center(), P, 10, { v: 4, life: 0.4, s: 0.3 }); const q = inside(V(e.pos.x + Math.sin(a) * 1.4, 0, e.pos.z + Math.cos(a) * 1.4)); f.pos.set(q.x, 0, q.z); f.yaw = Math.atan2(e.pos.x - q.x, e.pos.z - q.z); f.sClip = n % 2 ? 'swingL' : 'swingR'; f.sU = 0.5; const c = e.center(); G.fx.slash(c, f.yaw, 2.3, P[n % 2], n % 3 ? 'h' : 'v', n % 2 ? 1 : -1); G.fx.spark(c, P, 8, { v: 7, life: 0.35, s: 0.3 }); sfx('swing'); sfx('hit'); for (const o of T) if (o === e || dist2(o.pos, e.pos) < 1.8) jab(G, f, o, 20, q.x, q.z); n++; }
      if (n === N && !end && t > next + 0.25) { end = t; f.pos.copy(inside(home.clone())); f.pos.y = 0; f.sClip = 'raise'; f.sU = 1; sfx('zap'); }
      if (end && t > end + 0.45) { for (const e of T) { const c = e.center(); G.fx.explosion(c, '#ff8fc0', 2, true); for (const k of ['h', 'v']) G.fx.slash(c, f.yaw, 3, '#ffffff', k, 1); if (e.hurt(f, { dmg: 62, kb: 8, up: 8, superHit: true }, f.pos.x, f.pos.z) === 'hit') G.impact(f, e, { heavy: true }, c); } sfx('boom'); G.fx.shake = 0.6; return true; } return false;
    }, dispose() { release(f); } };
  },
  // Forêt piquante : des cactus géants jaillissent sous les ennemis, puis explosent
  cactus(G, f) {
    const L = []; let t = 0, w = 0; sfx('dragon');
    const plant = q => { inside(q); G.fx.ring({ x: q.x, y: 0, z: q.z }, '#4fe06a', 1.5, 0.35, { r0: 1.4 }); L.push({ x: q.x, z: q.z, at: t + 0.38, s: 0 }); };
    return { update(dt) {
      t += dt; if (w < 5 && t > w * 0.48) { w++; for (const e of G.foes(f)) plant(near(e, 0.2)); plant({ x: rand(-8, 8), z: rand(-8, 8) }); }
      for (const o of L) { if (o.s === 0 && t > o.at) { o.s = 1; o.m = get('cactus', PROPS.cactus).clone(); o.m.position.set(o.x, 0, o.z); o.m.rotation.y = rand(0, PI2); G.scene.add(o.m); const c = V(o.x, 0.4, o.z); G.fx.debris(c, 7, '#c69c78', 8); G.fx.dust(c, 6, 4); sfx('boom'); G.fx.shake = Math.max(G.fx.shake, 0.25); area(G, f, c, 1.35, { dmg: 25, kb: 2, up: 6 }); } if (o.s === 1) { const u = (t - o.at) / 0.18; o.m.scale.set(1, clamp(u < 1 ? u * 1.25 : 1.25 - (u - 1) * 0.25, 1e-3, 1.25), 1); if (u > 2) o.m.scale.y = 1; } }
      if (w === 5 && t > 3) { for (const o of L) { if (!o.m) continue; const c = V(o.x, 1, o.z); G.fx.explosion(c, '#8fe07a', 1.8); G.fx.spark(c, '#fff2b8', 14, { v: 12, life: 0.5, s: 0.3 }); } sfx('boom'); G.fx.shake = 0.8; for (const e of G.foes(f)) if (e.hurt(f, { dmg: 52, kb: 8, up: 8, superHit: true }, 0, 0) === 'hit') G.impact(f, e, { heavy: true }, e.center()); return true; } return false;
    }, dispose() { L.forEach(o => o.m && G.scene.remove(o.m)); } };
  },
  // Tonneaux fous : ils roulent à travers toute l'arène
  gorille(G, f) {
    const L = [], N = 10; let t = 0, n = 0, next = 0; sfx('dragon');
    const roll = big => { const T = G.foes(f); if (!T.length) return; const e = pick(T), a = rand(0, PI2), d = { x: Math.sin(a), z: Math.cos(a) }, m = get('barrel', PROPS.barrel).clone(), r = big ? 2 : 0.85, s = r / 0.7; m.scale.setScalar(s); m.rotation.order = 'YXZ'; m.rotation.y = a; m.position.set(e.pos.x - d.x * 15, r, e.pos.z - d.z * 15); G.scene.add(m); L.push({ m, d, r, big, x: 0, v: big ? 15 : 17, hits: new Set() }); sfx(big ? 'boom' : 'swing'); };
    return { update(dt) {
      t += dt; if (n < N && t > next) { next = t + 0.2; n++; roll(false); } if (n === N && t > next + 0.5) { n++; roll(true); }
      for (const o of L) { if (o.done) continue; const p = o.m.position; p.x += o.d.x * o.v * dt; p.z += o.d.z * o.v * dt; o.x += o.v * dt; p.y = o.r + Math.abs(Math.sin(o.x * 0.7)) * 0.25; o.m.rotation.x += o.v / o.r * dt; if (Math.random() < 0.6) G.fx.dust({ x: p.x, z: p.z }, 1, 2); if (o.big) G.fx.shake = Math.max(G.fx.shake, 0.25); for (const e of G.foes(f)) if (!o.hits.has(e) && e.touches({ x: p.x, y: 1, z: p.z, r: o.r })) { const h = e.hurt(f, { dmg: o.big ? 64 : 27, kb: o.big ? 10 : 5, up: o.big ? 9 : 3, superHit: true }, p.x - o.d.x, p.z - o.d.z); if (h) o.hits.add(e); if (h === 'hit') { G.impact(f, e, { heavy: true, quiet: !o.big }, e.center()); if (o.big) G.fx.explosion(e.center(), '#ffd23e', 2, true); } } if (o.x > 31) { o.done = true; G.scene.remove(o.m); } }
      return n > N && L.every(o => o.done) || t > 7;
    }, dispose() { L.forEach(o => G.scene.remove(o.m)); } };
  },
  // À la marmite ! : une marmite tombe sur chaque ennemi, trois coups de gong, et tout saute
  chevalier(G, f) {
    const L = G.foes(f).map(e => { const m = get('pot', PROPS.pot).clone(); m.position.set(e.pos.x, 13, e.pos.z); m.scale.set(1.15, e.def.h / 1.75, 1.15); G.scene.add(m); G.fx.ring(e.pos, '#ffd23e', 1.6, 0.5, { r0: 1.5 }); return { e, m, on: false }; }); let t = 0, n = 0; sfx('swing');
    return { update(dt) {
      t += dt; for (const o of L) { if (!o.e.alive) { o.m.visible = false; continue; } const p = o.m.position; p.x = o.e.pos.x; p.z = o.e.pos.z; if (!o.on) { p.y -= 27 * dt; if (p.y <= 0) { p.y = 0; o.on = true; o.e.inv = 0; if (o.e.hurt(f, { dmg: 26, kb: 0, up: 0, stun: 2.2, superHit: true }, f.pos.x, f.pos.z) === 'hit') G.impact(f, o.e, { heavy: true }, o.e.center()); G.fx.dust(p, 10, 4); sfx('clang'); } } else { o.e.vel.x = o.e.vel.z = 0; o.m.rotation.z *= 1 - Math.min(1, dt * 8); } }
      if (n < 3 && t > 0.85 + n * 0.4) { n++; sfx('gong'); sfx('clang'); G.fx.shake = 0.35; for (const o of L) if (o.on && o.e.alive) { o.m.rotation.z = n % 2 ? 0.16 : -0.16; G.fx.ring({ x: o.e.pos.x, y: 1.2, z: o.e.pos.z }, '#ffe14a', 3, 0.35, { y: 1.2 }); jab(G, f, o.e, 18, f.pos.x, f.pos.z); } }
      if (t > 2.35) { for (const o of L) { if (!o.e.alive) continue; const c = o.e.center(); G.fx.explosion(c, '#ffb52e', 2.2, true); G.fx.debris(c, 12, '#aebccc', 10); if (o.e.hurt(f, { dmg: 74, kb: 8, up: 9, superHit: true }, f.pos.x, f.pos.z) === 'hit') G.impact(f, o.e, { heavy: true }, c); } sfx('boom'); G.fx.shake = 0.7; return true; } return false;
    }, dispose() { L.forEach(o => G.scene.remove(o.m)); } };
  },

  // ---------- attaques suprêmes ----------
  oeufs: (G, f) => chute(G, f, { Y: '#ffd23e', c2: '#5fe07a', n: 12, gap: 0.12, s: 2, S: 11, y: 0.6, Y0: 4, spin: 9, snd: 'boom', make: () => get('eggG', m => PROPS.egg(m, '#ffd23e', '#fffaf0')).clone(), at: (i, T) => inside(near(T[i % T.length])) }),
  valse: (G, f) => chute(G, f, { Y: '#ff8fc8', c2: '#ffe14a', n: 18, gap: 0.075, s: 2.4, S: 14, y: 0.3, Y0: 0.8, turn: true, snd: 'slap', make: () => props().slipper.clone(), at: (i, T) => i % 3 ? { x: Math.sin(i * 0.75) * (2 + i * 0.5), z: Math.cos(i * 0.75) * (2 + i * 0.5) } : inside(near(T[i % T.length])) }),
  glacier: (G, f) => chute(G, f, { Y: '#7fe4ff', c2: '#dff7ff', n: 16, gap: 0.085, s: 2.3, S: 9, y: 1.4, Y0: 5.5, squash: 0.42, stay: 1.3, snd: 'shatter', make: () => { const p = props(); p.iceB ||= facets(); p.iceBM ||= new THREE.MeshBasicMaterial({ vertexColors: true }); return new THREE.Mesh(p.iceB, p.iceBM); }, at: (i, T) => { if (i % 4 === 3) return inside(near(T[i % T.length])); const r = 10.5 - (i >> 2) * 2.6, a = i * 2.1; return { x: Math.sin(a) * r, z: Math.cos(a) * r }; } }),
  epees: (G, f) => chute(G, f, { Y: '#ffe14a', c2: '#5f9cff', n: 13, gap: 0.11, s: 0.9, S: 4.2, y: 0, Y0: -1.2, stay: 1.6, snd: 'clang', make: () => get('sword', PROPS.sword).clone(), at: (i, T) => i % 2 ? { x: Math.sin(i / 13 * PI2) * 7, z: Math.cos(i / 13 * PI2) * 7 } : inside(near(T[(i >> 1) % T.length])) }),
  // Colère du ciel : la foudre tourne en spirale, puis frappe tout le monde
  foudre(G, f) {
    let n = 0, next = 0.7; return sup(G, f, '#ffe23e', '#a88cff', { step(t) {
      if (n < 18 && t > next) { next = t + 0.095; const a = n * 0.7, r = 2 + n * 0.5; for (const s of [0, Math.PI]) bolt(G, { x: Math.sin(a + s) * r, z: Math.cos(a + s) * r }, 1.2); if (n % 4 === 1) for (const e of G.foes(f)) { bolt(G, e.pos, 1); jab(G, f, e, 14, 0, 0); } G.fx.shake = Math.max(G.fx.shake, 0.25); n++; }
      if (n === 18 && t > next + 0.4) { for (const e of G.foes(f)) bolt(G, e.pos, 4); bolt(G, { x: 0, z: 0 }, 9); return true; } return false; } });
  },
  // Lames du printemps : de grandes entailles de lumière traversent l'arène dans une tempête de pétales
  lames(G, f) {
    const L = []; let n = 0, next = 0.75; const p = props(); p.blade ||= new THREE.OctahedronGeometry(1, 0);
    return sup(G, f, '#ff8fc8', '#ffe9f4', { step(t, dt) {
      for (let i = 0; i < 4; i++) { const a = t * 3 + i * 1.57, r = rand(2, 11); G.fx.spark({ x: Math.sin(a) * r, y: rand(0.5, 4), z: Math.cos(a) * r }, ['#ffc4dc', '#ff8fc0', '#ffffff'], 1, { v: 2, life: 0.7, s: 0.34 }); }
      if (n < 8 && t > next) { next = t + 0.21; const T = G.foes(f), e = T[n % T.length], a = n * 0.95, m = new THREE.Mesh(p.blade, add(n % 2 ? '#ffffff' : '#ff9fcc', 0.95)); m.position.set(e.pos.x, 1.1, e.pos.z); m.rotation.set(0, a, rand(-0.12, 0.12)); G.scene.add(m); L.push({ m, t: 0 }); sfx('swing'); sfx('zap'); G.fx.shake = Math.max(G.fx.shake, 0.3); for (const o of T) { const dx = o.pos.x - e.pos.x, dz = o.pos.z - e.pos.z; if (Math.abs(dx * Math.sin(a) + dz * Math.cos(a)) < 1.4) jab(G, f, o, 16, 0, 0); } n++; }
      fade(L, dt); return n === 8 && t > next + 0.45;
    }, after: (u, dt) => fade(L, dt), clean() { L.forEach(o => { G.scene.remove(o.m); o.m.material.dispose(); }); } });
  },
  // Cactus roi : des cercles de cactus en or, puis le plus grand cactus du monde
  oasis(G, f) {
    const L = []; let n = 0, next = 0.7, king = null, k0 = 0; const mk = (x, z) => { const m = get('cacG', q => PROPS.cactus(q, '#ffc22e', '#e08a00')).clone(); m.position.set(x, 0, z); m.rotation.y = Math.atan2(x, z); m.scale.set(1, 0.01, 1); G.scene.add(m); return m; };
    return sup(G, f, '#8fe04a', '#ffd23e', { step(t) {
      if (n < 4 && t > next) { next = t + 0.36; const r = 11 - n * 2.6, N = 9 - n * 1; for (let i = 0; i < N; i++) { const a = i / N * PI2 + n * 0.4; L.push({ m: mk(Math.sin(a) * r, Math.cos(a) * r), t }); G.fx.dust({ x: Math.sin(a) * r, z: Math.cos(a) * r }, 3, 3); } for (const e of G.foes(f)) { G.fx.column(e.pos, '#8fe04a', 0.6, 5, 0.4); G.fx.spark(e.center(), '#fff2b8', 10, { v: 8, life: 0.4, s: 0.3 }); jab(G, f, e, 15, 0, 0); } sfx('boom'); G.fx.shake = Math.max(G.fx.shake, 0.4); n++; }
      for (const o of L) o.m.scale.y = clamp((t - o.t) / 0.16, 0.01, 1); if (n === 4 && !king && t > next + 0.1) { king = mk(0, 0); k0 = t; sfx('dragon'); G.fx.ring({ x: 0, y: 0, z: 0 }, '#ff5a3a', 12, 0.7, { r0: 11.6 }); }
      if (king) { const u = Math.min(1, (t - k0) / 0.7); king.scale.setScalar(0.1 + 3.6 * u * u); king.rotation.y += 0.05; return u >= 1; } return false;
    }, after(u) { king.scale.setScalar(Math.max(0.01, 3.7 * (1 - Math.max(0, u - 0.45) * 2.8))); L.forEach(o => { o.m.visible = u < 0.15; }); }, clean() { L.forEach(o => G.scene.remove(o.m)); if (king) G.scene.remove(king); } });
  },
  // Banane royale : un boomerang géant en or fait des tours de plus en plus grands, puis s'écrase
  royale(G, f) {
    const m = get('banG', q => PROPS.banana(q, '#ffc22e')).clone(), last = new Map(); G.scene.add(m); let a = f.yaw, r = 1, k = 0;
    return sup(G, f, '#ffe14a', '#8fe04a', { step(t, dt) {
      if (t < 0.7) { m.position.set(f.pos.x, f.def.h + 1.4 + t, f.pos.z); m.scale.setScalar(0.5 + t * 6); m.rotation.y += dt * 12; return false; }
      if (t < 3) { const u = (t - 0.7) / 2.3; a += dt * 7.4; r = 1.5 + Math.sin(u * Math.PI) * 7.5; const x = Math.sin(a) * r, z = Math.cos(a) * r, h = Math.min(1, dt * 14); m.position.x += (x - m.position.x) * h; m.position.z += (z - m.position.z) * h; m.position.y += (1.1 - m.position.y) * h; m.scale.setScalar(4.7); m.rotation.y += dt * 19; G.fx.spark(m.position, ['#ffe14a', '#ffffff', '#ffb01e'], 4, { v: 2, life: 0.45, s: 0.6, r: 1.6 }); if ((k -= dt) < 0) { k = 0.22; sfx('swing'); } for (const e of G.foes(f)) if (dist2(e.pos, m.position) < 3 + e.r && t - (last.get(e) ?? -9) > 0.4) { last.set(e, t); jab(G, f, e, 17, m.position.x, m.position.z); } return false; }
      if (t < 3.45) { const h = Math.min(1, dt * 9); m.position.x *= 1 - h; m.position.z *= 1 - h; m.position.y += 26 * dt; m.scale.setScalar(4.7 + (t - 3) * 14); m.rotation.y += dt * 10; return false; }
      m.position.y -= 42 * dt; m.rotation.y += dt * 6; if (m.position.y < 1.2) { sfx('slap'); return true; } return false;
    }, after(u, dt) { if (u > 0.35) m.position.y -= 8 * dt; }, clean() { G.scene.remove(m); } });
  },
};
