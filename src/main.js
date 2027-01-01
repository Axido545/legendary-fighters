// Boucle de jeu, règles du match, caméra et contrôles.
import * as THREE from 'three';
import { buildMap, MAP_NAMES } from './maps.js';
import { FX } from './fx.js';
import { Fighter } from './fighter.js';
import { AI } from './ai.js';
import { UI } from './ui.js';
import { launch, updateProjs, SUPERS } from './powers.js';
import { ROSTER, byId, DEFAULT_TEAM, DIFF, ALLY } from './roster.js';
import { sfx, initAudio, setSong } from './audio.js';
import { gfx, rememberSlow } from './gfx.js';
import { Post } from './post.js';
import { buildChest, coinGeo, toon } from './models.js';
import { skinOf, finishMatch, openChest, openAll } from './loot.js';
import { SKINS, skinsOf } from './skins.js';
import { damp, dist2, clamp, rand, angDiff, pick } from './util.js';

const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* stockage indisponible */ } } };
const FOV = 42;

class Game {
  constructor() {
    const canvas = document.getElementById('scene');
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !gfx.light, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = !gfx.light; this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 420);
    this.projs = []; this.effects = []; this.cine = null; this.hitstop = 0; this.slow = 0; this.phase = 'menu'; this.paused = false; this.time = 0; this.camMode = store.get('lf-cam', 0);
    this.diffKey = DIFF[store.get('lf-diff', 'normal')] ? store.get('lf-diff', 'normal') : 'normal'; this.diff = DIFF[this.diffKey];
    const ok = (t, n) => Array.isArray(t) && t.length === n && new Set(t).size === n && t.every(i => ROSTER.some(r => r.id === i)), t3 = store.get('lf-team', DEFAULT_TEAM), t1 = store.get('lf-solo', ['bebe']);
    this.size = 3; this.foeIds = []; this.teams = { 3: ok(t3, 3) ? t3 : [...DEFAULT_TEAM], 1: ok(t1, 1) ? t1 : ['bebe'] }; // size : 3 contre 3 ou 1 contre 1
    this.maps = {}; this.fx = new FX(this.scene); this.post = gfx.light ? null : new Post(this.renderer); this.fx.onWave = (p, r) => { if (this.quality < 3) this.post?.wave(p, r); };
    this.all = Object.fromEntries(ROSTER.map(d => [d.id, new Fighter(d, 0, this)])); this.twins = {}; this.duel = null; this.fighters = Object.values(this.all);
    this.portraits = {}; this.makePortraits(); this.makeChest(); this.quality = 0; this.newMap(); this.freshMap = true;
    this.dprMax = Math.min(window.devicePixelRatio || 1, 1.75); this.dpr = gfx.light ? Math.min(1, Math.sqrt(300000 / (innerWidth * innerHeight))) : this.dprMax; this.slowT = 0;
    this.camPos = new THREE.Vector3(0, 3, 12); this.camLook = new THREE.Vector3(0, 1.4, 0); this.shift = new THREE.Vector2(); this.shiftTo = new THREE.Vector2(); this.camSnap = true;
    this.input = { keys: new Set(), jx: 0, jy: 0 };
    this.ui = new UI(this); this.resize(); addEventListener('resize', () => this.resize());
    this.bindKeys(); this.toMenu();
    this.last = performance.now(); this.renderer.setAnimationLoop(n => this.frame(n));
  }

  // ---------- maps : construites à la demande, puis gardées ----------
  setMap(key) {
    const old = this.arena; if (this.mapKey === key) return; let A = this.maps[key]; if (!A) { A = this.maps[key] = buildMap(this.scene, key); if (gfx.light) A.bake(this.renderer); }
    if (old) { old.root.visible = false; old.sun.shadow.map?.dispose(); old.sun.shadow.map = null; } this.arena = A; this.mapKey = key; A.root.visible = true; this.scene.fog = A.fog; this.scene.background = A.bg || null; this.mapQuality();
  }
  mapQuality() { const s = this.arena.sun, n = this.quality >= 2 ? 1024 : 2048; if (s.shadow.mapSize.x !== n) { s.shadow.mapSize.set(n, n); s.shadow.map?.dispose(); s.shadow.map = null; } s.castShadow = this.quality < 4; }
  newMap() { this.setMap(pick(Object.keys(MAP_NAMES).filter(k => k !== this.mapKey))); }

  // ---------- portraits rendus depuis les modèles 3D ----------
  makePortraits() {
    const R = this.renderer, sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, 0.1, 30), v = new THREE.Vector3();
    sc.add(new THREE.HemisphereLight('#fff', '#a58ab0', 2.2)); const k = new THREE.DirectionalLight('#fff3dd', 2.8); k.position.set(2, 3, 4); sc.add(k); const r = new THREE.DirectionalLight('#ffb090', 2); r.position.set(-3, 2, -3); sc.add(r);
    R.setPixelRatio(1); R.setSize(256, 256, false);
    for (const f of this.fighters) {
      sc.background = new THREE.Color(f.def.bg); sc.add(f.root); f.reset(0, 0, 0.35); for (let i = 0; i < 30; i++) f.animate(0.05); f.expr = 'ready';
      f.root.updateMatrixWorld(true); f.m.J.hd.getWorldPosition(v); const big = { ogre: 4.0, toaster: 3.5, maitre: 3.35, poulpe: 3.9, bebe: 3.8, mamie: 3.3, feu: 3.9, glace: 3.8, eclair: 3.9, pirate: 3.7, requin: 4.1, cosmo: 3.7, ali: 3.6, dino: 4.3, sakura: 3.7, cactus: 4.0, gorille: 4.2, chevalier: 4.0 }[f.id], dy = { ogre: 0.42, poulpe: 0.52, bebe: 0.5, toaster: 0.42, maitre: 0.36, mamie: 0.5, feu: 0.52, glace: 0.42, eclair: 0.46, pirate: 0.44, requin: 0.4, cosmo: 0.42, ali: 0.44, dino: 0.42, sakura: 0.46, cactus: 0.5, gorille: 0.4, chevalier: 0.5 }[f.id];
      cam.position.set(v.x + 0.5, v.y + dy + 0.15, v.z + big); cam.lookAt(v.x, v.y + dy, v.z); 
      const out = this.portraits[f.id] = {}; // tenue de base en dernier : c'est elle qui reste
      for (const key of ['or', ...skinsOf(f.id).map(s => s.id), null]) { f.setSkin(key); for (let i = 0; i < 2; i++) f.animate(0.05); f.root.updateMatrixWorld(true); const up = SKINS[key]?.acc ? 0.16 : 0; cam.position.set(v.x + 0.5, v.y + dy + 0.15 + up, v.z + big + up * 3.4); cam.lookAt(v.x, v.y + dy + up, v.z); sc.background.set(key === 'or' ? '#7a4a12' : key ? { rare: '#23704a', epique: '#5b2a94', legendaire: '#b26a08', mythique: '#8f0f26', divin: '#123a9a', exclusif: '#5a0f4a' }[SKINS[key].rar] : f.def.bg); R.render(sc, cam); out[key || 'base'] = R.domElement.toDataURL('image/jpeg', 0.86); }
      this.scene.add(f.root);
    }
  }
  face(f) { return this.portraits[f.id][f.skin || 'base']; }
  look(id, key = skinOf(id)) { return this.portraits[id][key || 'base']; }

  // ---------- boutique : le skin choisi pose en 3D ----------
  toShop(id, key) {
    this.hideChest(); this.clearFight(); this.phase = 'shop'; this.phT = 0; this.paused = false; this.player = null; this.fighters = Object.values(this.all); this.camSnap = true; this.tryOn(id, key);
  }
  // un coffre spécial posé sur le podium de la boutique
  showBox(t) {
    if (this.phase !== 'shop') { this.clearFight(); this.phase = 'shop'; this.paused = false; this.player = null; this.fighters = Object.values(this.all); this.camSnap = true; }
    this.hideChest(); this.phT = 0; const C = this.chest = this.chests[t], R = C.root; R.visible = true; R.position.set(0, 0, 0); R.rotation.set(0, -0.45, 0); C.lid.rotation.x = 0;
    this.fx.ring(R.position, '#ffe26a', 2.6, 0.45); this.fx.spark(new THREE.Vector3(0, 0.8, 0), t === 'supreme' ? ['#7fe9ff', '#ffe14a', '#ffffff'] : t === 'mythique' ? ['#ff4238', '#ffd23e'] : ['#c58aff', '#ffd23e'], 18, { v: 4, life: 0.6, s: 0.3, r: 0.6 });
  }
  tryOn(id, key) {
    this.hideChest();
    const f = this.hero = this.all[id]; f.reset(0, 0, -0.25); f.expr = 'happy'; f.setSkin(key); f.setState('taunt', 1.4); for (let i = 0; i < 6; i++) f.animate(0.1);
    this.fx.ring(f.pos, '#ffe26a', 2.6, 0.45); this.fx.spark(f.center(), SKINS[key]?.spark || ['#ffffff', '#ffd23e'], 16, { v: 4, life: 0.6, s: 0.3, r: 0.5 });
  }

  // ---------- coffre ----------
  makeChest() {
    const mat = toon(), T = this.chests = { normal: buildChest(mat), epique: buildChest(mat, '#7a35c8', '#ffd25a'), mythique: buildChest(mat, '#2b1226', '#ff4238'), supreme: buildChest(mat, '#2a6cf0', '#fff0a0') }, c = this.chest = T.normal; for (const k in T) { T[k].root.visible = false; this.scene.add(T[k].root); }
    const g = coinGeo(); T.normal.coins = T.epique.coins = T.mythique.coins = T.supreme.coins = Array.from({ length: 16 }, () => { const m = new THREE.Mesh(g, mat); m.visible = false; m.userData.v = new THREE.Vector3(); this.scene.add(m); return m; });
  }
  // r : contenu déjà tiré, pour un coffre acheté en boutique
  toChest(all, r = all ? openAll() : openChest()) {
    if (!r) { this.toMenu(); return; } this.hideChest(); this.chest = this.chests[r.tier || 'normal'];
    this.clearFight(); this.phase = 'chest'; this.phT = 0; this.paused = false; this.player = null; this.fighters = Object.values(this.all); this.hero = null; this.reward = r; this.beat = 0; this.camSnap = true;
    this.chest.root.visible = true; this.chest.root.position.set(0, 5, 0); this.chest.root.rotation.set(0, -0.3, 0); this.chest.lid.rotation.x = 0; this.chest.coins.forEach(m => { m.visible = false; }); this.ui.chest();
  }
  chestStep(dt) {
    const C = this.chest, R = C.root, t = this.phT, p = new THREE.Vector3(R.position.x, 1.1, R.position.z), OPEN = 1.6;
    if (t < 0.4) R.position.y = 5 * (1 - (t / 0.4) ** 2); else R.position.y = t < OPEN ? Math.abs(Math.sin((t - 0.4) * 16)) * 0.09 * (t - 0.4) : 0;
    if (this.beat === 0 && t >= 0.4) { this.beat = 1; this.fx.dust(R.position, 16, 5); this.fx.shake = 0.3; sfx('heavy'); }
    if (this.beat === 1 && t >= 0.7) { this.beat = 2; sfx('rattle'); }
    R.rotation.z = t > 0.6 && t < OPEN ? Math.sin(t * 46) * 0.05 * (t - 0.4) : 0;
    if (this.beat === 2 && t >= OPEN) {
      this.beat = 3; sfx('coins'); this.fx.ring(p, '#ffe26a', 4, 0.6); this.fx.spark(p, ['#ffffff', '#ffd23e', '#ffefa0'], 40, { v: 7, g: 6, up: 0.8, life: 0.9, s: 0.35 }); this.fx.light(p, '#ffd84a', 90, 0.7);
      for (const m of C.coins) { m.visible = true; m.position.copy(p); m.userData.v.set(rand(-2.6, 2.6), rand(5, 8.5), rand(-0.4, 2.8)); }
      if (!this.reward.skin) this.ui.loot(this.reward);
    }
    if (t > OPEN) C.lid.rotation.x = damp(C.lid.rotation.x, -1.9, 9, dt);
    for (const m of C.coins) if (m.visible) { const v = m.userData.v; if (m.position.y <= 0.04 && v.y <= 0) { m.position.y = 0.04; m.rotation.set(0, 0, 0); continue; } v.y -= 17 * dt; m.position.addScaledVector(v, dt); m.rotation.x += 9 * dt; m.rotation.z += 6 * dt; if (m.position.y < 0.04) { m.position.y = 0.04; v.y = v.y < -3 ? -v.y * 0.35 : 0; v.x *= 0.5; v.z *= 0.5; } }
    if (this.reward.skin) { // le héros doré jaillit du coffre
      if (this.beat === 3 && t >= 2.3) { this.beat = 4; const f = this.hero = this.all[this.reward.skin]; f.reset(0, 0, 0.1); f.setSkin(this.reward.key || 'or'); f.setState('win'); this.fx.explosion(p, '#ffd23e', 1.8, true); this.fx.column({ x: 0, z: 0 }, '#ffd84a', 1, 9, 0.9); sfx('jackpot'); this.ui.loot(this.reward); }
      if (this.beat === 4) { const u = clamp((t - 2.3) / 0.7, 0, 1), k = this.w < this.h ? 0.75 : 1; this.hero.pos.set(1.05 * k * u, 0.8 * (1 - u) + Math.sin(u * Math.PI) * 1.9, 0.5 * u); R.position.x = damp(R.position.x, -1.25 * k, 6, dt); if (Math.random() < 0.12) this.fx.spark(this.hero.center(), ['#ffffff', '#ffd23e'], 6, { v: 3, life: 0.8, s: 0.3, r: 0.6 }); }
    }
    if (this.hero) { this.hero.t += dt; this.hero.st += dt; this.hero.animate(dt); }
  }

  resize() {
    const w = innerWidth, h = innerHeight; this.renderer.setPixelRatio(this.dpr); this.renderer.setSize(w, h, false); this.w = w; this.h = h;
    this.camera.aspect = w / h; this.camera.fov = w < h ? 52 : FOV; this.camera.updateProjectionMatrix(); this.ptScale = h * this.dpr / (2 * Math.tan(this.camera.fov * Math.PI / 360)); this.layoutMenu();
  }

  // ---------- équipes ----------
  get teamIds() { return this.teams[this.size]; }
  set teamIds(v) { this.teams[this.size] = v; }
  setSize(n) { if (this.size !== n) { this.size = n; this.foeIds = []; } this.layoutMenu(); }
  drawFoes() { // tire les adversaires au sort, sauf s'ils sont déjà connus
    if (this.duel) { this.foeIds = [this.duel.h]; return; }
    if (this.foeIds.length === this.size && !this.foeIds.some(i => this.teamIds.includes(i))) return; const L = ROSTER.map(r => r.id).filter(i => !this.teamIds.includes(i));
    for (let i = L.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [L[i], L[j]] = [L[j], L[i]]; } this.foeIds = L.slice(0, this.size);
  }
  lineUp() { this.drawFoes(); this.fighters = [...this.teamIds.map(i => this.all[i]), ...this.foeIds.map(i => this.teamIds.includes(i) ? this.twins[i] ||= new Fighter(byId[i], 1, this) : this.all[i])]; for (const f of this.every()) f.root.visible = f.shadow.visible = this.fighters.includes(f); }

  every() { return [...Object.values(this.all), ...Object.values(this.twins)]; } // twins : doubles, quand les deux joueurs d'un duel ont le même combattant
  // ---------- accès ----------
  foes(f) { return this.fighters.filter(o => o.team !== f.team && o.alive); }
  allies(t) { return this.fighters.filter(o => o.team === t); }
  pickTarget(f, maxD) {
    let b = null, bs = 1e9; const l = Math.hypot(f.mx, f.mz);
    for (const e of this.foes(f)) { const dx = e.pos.x - f.pos.x, dz = e.pos.z - f.pos.z, d = Math.hypot(dx, dz); if (d > maxD) continue; let s = d; if (l > 0.3) s += Math.abs(angDiff(Math.atan2(f.mx, f.mz), Math.atan2(dx, dz))) * 2.2; if (e.state === 'down' || e.state === 'fly') s += 1.5; if (s < bs) { bs = s; b = e; } }
    return b;
  }

  // ---------- menu ----------
  toMenu() {
    this.hideChest();    this.clearFight(); this.phase = 'menu'; this.paused = false; this.size = 3; this.foeIds = []; this.duel = null; this.player = null; this.layoutMenu(); this.camSnap = true; this.ui.show('menu'); setSong('menu');
  }
  hideChest() { for (const k in this.chests) this.chests[k].root.visible = false; this.chest.coins.forEach(m => { m.visible = false; }); this.hero = null; }
  layoutMenu() {
    if (this.phase !== 'menu') return; this.lineUp(); const mine = this.fighters.slice(0, this.size), rest = this.fighters.slice(this.size), narrow = this.w < this.h;
    const sp = narrow ? 1.35 : 1.9; (this.size === 1 ? mine : [mine[1], mine[0], mine[2]]).forEach((f, i) => { f.team = 0; f.reset([0, -1, 1][i] * sp, [2.6, 1.6, 1.7][i], [0, 0.25, -0.25][i]); });
    rest.forEach((f, i) => { f.team = 1; f.reset([-0.5, -1, 1][i] * (narrow ? 1.75 : [2.1, 3.1, 3.0][i]), narrow ? -1.6 : [-1.1, 0.1, -0.2][i], [0, 0.18, -0.18][i]); });
    for (const f of this.fighters) { f.setSkin(f.team === 0 ? skinOf(f.id) : this.duel?.key || null); for (let i = 0; i < 8; i++) f.animate(0.1); }
    this.tauntT = 1.5;
  }
  clearFight() { this.effects.forEach(e => e.dispose()); this.effects = []; this.projs.forEach(p => this.scene.remove(p.m)); this.projs = []; this.cine = null; this.hitstop = this.slow = 0; for (const f of Object.values(this.twins)) f.root.visible = f.shadow.visible = false; for (const f of this.every()) { f.glowC = null; f.sMul = f.sTo = 1; } this.input.keys.clear(); this.input.jx = this.input.jy = 0; }

  // ---------- match ----------
  startMatch() {
    this.hideChest(); this.clearFight(); store.set('lf-team', this.teams[3]); store.set('lf-solo', this.teams[1]); store.set('lf-diff', this.diffKey); this.diff = DIFF[this.duel ? 'difficile' : this.diffKey];
    if (this.freshMap) this.freshMap = false; else this.newMap(); setSong('fight'); // le premier combat garde la map du menu, les suivants en changent
    if (this.phase === 'chest') this.foeIds = []; this.lineUp(); const N = this.size, A = this.fighters.slice(0, N);
    const z = [0, -3.2, 3.2];
    this.fighters.forEach((f, i) => { const me = i < N; f.team = me ? 0 : 1; f.setSkin(me ? skinOf(f.id) : this.duel?.key || null); f.reset((me ? -1 : 1) * (i % N ? 5.6 : 4.6), z[i % N], me ? Math.PI / 2 : -Math.PI / 2); f.ai = new AI(f, this, me ? ALLY : this.diff); });
    this.player = A[0]; this.phase = 'intro'; this.phT = 0; this.paused = false; this.fightTime = 0; this.combo = { n: 0, t: 0, dmg: 0, best: 0 }; this.koCount = [0, 0]; this.swapT = 0; this.camSnap = true; this.ui.startHud(); initAudio();
    this.fighters.forEach((f, i) => { f.setState('taunt', 1.6 + (i % 3) * 0.15); });
  }
  // sx : attaque suprême, elle a sa propre recharge et garde la jauge jaune
  startSuper(f, sx = null) {
    if (sx) f.cdS = sx.cd; else f.energy = 0; f.vel.set(0, 0, 0); f.aim(30); f.setState('super'); f.inv = 3; this.cine = { f, sx, u: sx || f.ult, t: 0, dur: f === this.player ? 1.15 : 0.95, side: Math.random() < 0.5 ? 1 : -1 }; sfx('charge'); this.ui.banner(f, this.cine.u); this.camSnap = true;
  }
  strike(f, s, h, set) {
    for (const e of this.foes(f)) { if (set.has(e) || !e.touches(s)) continue; set.add(e); if (e.hurt(f, h, f.pos.x, f.pos.z) === 'hit') { const c = e.center(new THREE.Vector3()); c.x += (f.pos.x - e.pos.x) * 0.25; c.z += (f.pos.z - e.pos.z) * 0.25; this.impact(f, e, h, c); } }
  }
  impact(f, e, h, p) {
    const mine = f === this.player || e === this.player, big = h.heavy;
    if (!h.quiet) { this.fx.burst(p, big ? 2.1 : 1.3); this.fx.spark(p, ['#ffffff', '#ffe26a', f.ult.color], big ? 20 : 10, { v: big ? 10 : 7, s: 0.34, life: 0.35 }); if (big) { this.fx.ring(p, '#fff3c0', 2.2, 0.28, { flat: false, quat: this.camera.quaternion }); this.fx.light(p, '#ffd9a0', 45, 0.2); } if (mine) { this.hitstop = Math.max(this.hitstop, big ? 0.085 : 0.045); this.fx.shake = Math.max(this.fx.shake, big ? 0.24 : 0.08); } }
    else this.fx.spark(p, ['#ffffff', f.ult.color], 6, { v: 5, s: 0.3, life: 0.3 });
    sfx(h.slap ? 'slap' : big ? 'heavy' : 'hit');
  }
  onDamage(src, tgt, dmg, h) {
    this.ui.float(tgt, dmg, tgt.team === 0 ? 'bad' : h.heavy || h.superHit ? 'big' : 'hit');
    if (src === this.player) { const c = this.combo; c.n++; c.dmg += dmg; c.t = 1.5; c.best = Math.max(c.best, c.n); if (c.n > 1) this.ui.combo(c.n, c.dmg); }
  }
  onKO(f) {
    this.koCount[1 - f.team]++; this.ui.ko(f); sfx('ko'); this.fx.explosion(f.center(), '#ffd23e', 2, true); const left = this.fighters.filter(o => o.team === f.team && o.alive);
    if (!left.length) { this.phase = 'ending'; this.phT = 0; this.slow = 1.5; this.winner = 1 - f.team; for (const e of this.effects) if (e.owner.team === f.team) e.kill = true; }
    else { if (f === this.player) this.swapT = 0.9; this.slow = Math.max(this.slow, 0.35); }
  }
  swap(to) {
    if (!['fight'].includes(this.phase) || this.cine) return; const L = this.allies(0), al = L.filter(f => f.alive); if (!al.length) return;
    if (!to) { let i = L.indexOf(this.player); do { i = (i + 1) % L.length; } while (!L[i].alive); to = L[i]; }
    if (to === this.player || !to.alive) return; this.player.move(0, 0); this.player.ai.reset(); this.player = to; to.buf = {}; this.swapT = 0; sfx('swap'); this.fx.ring(to.pos, '#ffe26a', 2.4, 0.45); this.fx.column(to.pos, '#ffd84a', 0.6, 4, 0.35); this.ui.setPlayer();
  }

  // ---------- contrôles ----------
  bindKeys() {
    const MOVE = { z: 'up', w: 'up', arrowup: 'up', s: 'down', arrowdown: 'down', q: 'left', a: 'left', arrowleft: 'left', d: 'right', arrowright: 'right' };
    const ACT = { ' ': 'jump', j: 'punch', k: 'kick', l: 'special', u: 'super', i: 'supreme', shift: 'dodge' };
    addEventListener('keydown', e => {
      if (['menu', 'end', 'chest', 'shop'].includes(this.phase) || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase();
      if (k === 'escape' || k === 'p') { if (!e.repeat) this.pause(!this.paused); e.preventDefault(); return; } if (this.paused) return;
      if (MOVE[k]) { this.input.keys.add(MOVE[k]); e.preventDefault(); } else if (k === 'tab') { e.preventDefault(); if (!e.repeat) this.swap(); } else if (ACT[k]) { e.preventDefault(); if (!e.repeat) this.act(ACT[k]); } else if (k === 'c' && !e.repeat) this.toggleCam();
    });
    addEventListener('keyup', e => { const k = MOVE[e.key.toLowerCase()]; if (k) this.input.keys.delete(k); });
    addEventListener('blur', () => { this.input.keys.clear(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) this.pause(true); });
    addEventListener('pointerdown', () => initAudio(), true); addEventListener('keydown', () => initAudio(), true);
  }
  act(k) { if (this.phase !== 'fight' || this.paused || !this.player?.alive) return; if (k === 'super' && this.player.energy < 100) { this.ui.deny('super'); return; } if (k === 'supreme' && (!this.player.sx || this.player.cdS > 0)) { if (this.player.sx) this.ui.deny('supreme'); return; } if (k === 'special' && this.player.cdL > 0.2) { this.ui.deny('special'); } this.player.press(k); }
  toggleCam() { this.camMode ^= 1; store.set('lf-cam', this.camMode); this.ui.toast(this.camMode ? 'Caméra derrière ton équipe' : 'Caméra arcade'); }
  pause(on) { if (!['fight', 'intro'].includes(this.phase) || on === this.paused) return; this.paused = on; this.input.keys.clear(); this.input.jx = this.input.jy = 0; this.ui.pause(on); }
  playerMove() {
    const I = this.input, f = this.player; if (!f?.alive) return; let x = I.jx, y = I.jy; if (I.keys.has('left')) x -= 1; if (I.keys.has('right')) x += 1; if (I.keys.has('up')) y += 1; if (I.keys.has('down')) y -= 1;
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } const a = this.camYaw || 0, sx = Math.sin(a), cx = Math.cos(a); // avant = -Z caméra
    f.move(x * cx - y * sx, -x * sx - y * cx);
  }

  // ---------- simulation ----------
  step(dt) {
    if (this.cine) {
      const c = this.cine, f = c.f; c.t += dt; f.st += dt; f.t += dt; f.animate(dt); const p = f.center(); this.fx.gather(p, c.u.color, 4, 2.6); this.fx.aura(f.pos, c.u.color, f.def.h * 1.3, f.r * 1.5, 3, 0.7);
      if (c.t >= c.dur) { this.cine = null; f.setState('free'); f.inv = 0.6; this.fx.explosion(p, c.u.color, 2, true); const ef = SUPERS[c.sx ? c.sx.k || 'supreme' : SKINS[f.skin]?.sup || f.id](this, f); ef.owner = f; this.effects.push(ef); this.camSnap = true; } return;
    }
    this.fightTime += this.phase === 'fight' ? dt : 0;
    if (this.phase === 'fight') {
      for (const f of this.fighters) if (f !== this.player || this.auto) f.ai.update(dt); if (!this.auto) this.playerMove();
      if (this.swapT > 0 && (this.swapT -= dt) <= 0 && !this.player.alive) this.swap(); if (this.combo.t > 0 && (this.combo.t -= dt) <= 0) { this.combo.n = this.combo.dmg = 0; this.ui.combo(0); }
    } else for (const f of this.fighters) f.move(0, 0);
    for (const f of this.fighters) f.update(dt);
    this.separate(); updateProjs(this, dt);
    this.effects = this.effects.filter(e => { if (e.kill || e.update(dt)) { e.dispose(); return false; } return true; });
    for (const f of this.fighters) f.animate(dt);
  }
  separate() { // collision entre les corps
    const L = this.fighters; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const a = L[i], b = L[j]; if (!a.alive || !b.alive || a.state === 'scripted' && a.id === 'bebe' || b.state === 'scripted' && b.id === 'bebe' || Math.abs(a.pos.y - b.pos.y) > 1.5 || ['down', 'dodge'].includes(a.state) || ['down', 'dodge'].includes(b.state)) continue;
      const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, d = Math.hypot(dx, dz) || 0.01, m = a.r + b.r; if (d < m) { const w = b.def.r / (a.def.r + b.def.r), p = (m - d) / d; a.pos.x -= dx * p * w; a.pos.z -= dz * p * w; b.pos.x += dx * p * (1 - w); b.pos.z += dz * p * (1 - w); }
    }
  }
  logic(dt) {
    this.phT = (this.phT || 0) + dt;
    if (Math.random() < 0.1) for (const f of this.fighters) if (f.gold && f.root.visible) this.fx.spark(f.center(), ['#fff6c0'], 1, { v: 0.5, r: f.r * 1.6, life: 0.7, s: 0.32 });
    for (const f of this.fighters) if (f.root.visible && !f.gold && Math.random() < 0.12) { // petites particules des éléments et des skins
      const sp = SKINS[f.skin]?.spark; if (sp) this.fx.spark(f.center(), sp, 1, { v: 0.6, up: f.id === 'feu' ? 1.6 : 0.4, r: f.r * 1.5, life: 0.7, s: 0.3 }); else if (f.id === 'feu') { const c = f.center(); c.y += f.def.h * 0.5; this.fx.spark(c, ['#ff7a1e', '#ffc23e'], 1, { v: 1, up: 1.6, r: 0.3, life: 0.5, s: 0.32 }); } else if (f.id === 'requin') this.fx.spark(f.center(), '#a8ecff', 1, { v: 0.6, up: -0.5, g: 6, r: 0.6, life: 0.5, s: 0.18 }); else if (f.id === 'glace') this.fx.spark(f.center(), '#dff7ff', 1, { v: 0.4, up: -0.6, r: 0.8, life: 0.8, s: 0.2 }); else if (f.id === 'eclair') this.fx.spark(f.center(), ['#ffe23e', '#a88cff'], 1, { v: 3, r: 0.6, life: 0.16, s: 0.26 });
    }
    if (this.phase === 'chest') { this.chestStep(dt); return; }
    if (this.phase === 'shop') { const f = this.hero; if (!f) { this.chest.root.rotation.y += dt * 0.6; return; } f.t += dt; f.st += dt; f.yaw = this.phT < 1.6 ? f.yaw : f.yaw + dt * 0.75; if (f.state === 'taunt' && f.st > 1.4) { f.setState('free'); f.expr = 'ready'; } f.animate(dt); return; }
    if (this.phase === 'menu') { for (const f of this.fighters) { f.t += dt; f.st += dt; f.animate(dt); } if ((this.tauntT -= dt) < 0) { this.tauntT = rand(1.4, 2.6); const f = this.fighters[(Math.random() * this.fighters.length) | 0]; f.expr = 'happy'; f.setState('taunt', 1.5); setTimeout(() => { if (this.phase === 'menu') f.expr = 'ready'; }, 1500); } return; }
    if (this.phase === 'intro' && this.phT > 3.1) { this.phase = 'fight'; this.ui.fight(); sfx('gong'); this.fx.ring({ x: 0, y: 0, z: 0 }, '#ffe26a', 13, 0.8); this.camSnap = false; for (const f of this.fighters) if (f.state === 'taunt') f.setState('free'); }
    if (this.phase === 'ending') { for (const f of this.fighters) if (f.team === this.winner && f.alive && f.state === 'free' && this.phT > 0.9) f.setState('win'); if (this.phT > 3.6) { this.phase = 'end'; this.ui.end(this.winner === 0, finishMatch(this.winner === 0, this.duel ? 'difficile' : this.diffKey, this.teamIds)); sfx(this.winner === 0 ? 'win' : 'lose'); setSong('menu'); } }
    if (this.phase === 'end') { for (const f of this.fighters) if (f.team === this.winner && f.alive && f.state === 'free') f.setState('win'); if (Math.random() < 0.09) { const c = new THREE.Vector3(rand(-9, 9), rand(6, 11), rand(-13, -5)); this.fx.spark(c, [['#ff5a3a', '#ffd23e'], ['#5fe0ff', '#ffffff'], ['#ff7eb0', '#ffe26a'], ['#7dff9a', '#ffffff']][(Math.random() * 4) | 0], 34, { v: 7, g: 4, life: 1.1, s: 0.42, drag: 1.4 }); } }
    this.step(dt);
  }

  // ---------- caméra ----------
  cam(dt) {
    const P = new THREE.Vector3(), L = new THREE.Vector3(), narrow = this.w < this.h, t = this.time; let k = 5; this.shiftTo.set(0, 0);
    if (this.phase === 'menu') {
      const a = Math.sin(t * 0.22) * 0.16; P.set(Math.sin(a) * 11, 2.5 + Math.sin(t * 0.3) * 0.25, Math.cos(a) * (narrow ? 11.5 : 10.5)); L.set(0, 1.55, 0); this.shiftTo.set(narrow ? 0 : -0.2, narrow ? 0.02 : -0.02); k = 3; this.camYaw = 0;
    } else if (this.phase === 'shop') {
      const h = this.hero ? this.hero.def.h * this.hero.def.scale : narrow ? 2.5 : 1.5, d = narrow ? (h + 1.5) / 0.4 : (h + 1.5) / 0.62; P.set(0, h * 0.5 + 0.9, d); L.set(0, h * 0.5 + 0.12, 0); this.shiftTo.set(narrow ? 0 : 0.29, narrow ? 0.29 : 0); k = 6;
    } else if (this.phase === 'chest') {
      const a = Math.sin(t * 0.5) * 0.12, d = narrow ? 8.2 : 6.4; P.set(Math.sin(a) * d, 2.7, Math.cos(a) * d); L.set(0, 1.05, 0); this.shiftTo.set(this.hero && !narrow ? -0.2 : 0, narrow ? 0.04 : this.hero ? 0.02 : 0.07); k = 4;
    } else if (this.cine) {
      const f = this.cine.f, u = this.cine.t / this.cine.dur, a = f.yaw + this.cine.side * (0.75 - u * 0.4), d = (3.9 - u * 0.7) * (f.id === 'ogre' ? 1.35 : 1) * (narrow ? 1.35 : 1), h = f.def.h * f.def.scale; P.set(f.pos.x + Math.sin(a) * d, h * 0.45 + 0.15, f.pos.z + Math.cos(a) * d); L.set(f.pos.x, h * 0.68, f.pos.z); k = 9;
    } else if (this.phase === 'intro' && this.phT < 2.4) {
      const s = this.phT < 1.2 ? -1 : 1, u = (this.phT % 1.2) / 1.2; if (this.introS !== s) { this.introS = s; this.camSnap = true; } P.set(s * (-1.6 + u * 0.7), 2.0 + u * 0.3, 4.4 - u * 3.4); L.set(s * 5.4, 1.2, 0); if (narrow) P.x = s * -4; k = 30;
    } else if (this.phase === 'end' || (this.phase === 'ending' && this.phT > 1.3)) {
      const W = this.fighters.filter(f => f.team === this.winner && f.alive), c = new THREE.Vector3(); W.forEach(f => c.add(f.pos)); c.divideScalar(W.length || 1); let sp = 0; W.forEach(f => { sp = Math.max(sp, dist2(f.pos, c)); }); const a = t * 0.25, d = (5 + sp * 1.5) * (narrow ? 1.5 : 1); P.set(c.x + Math.sin(a) * d, 2.5, c.z + Math.cos(a) * d); L.set(c.x, 1.25, c.z); k = 2.5; if (this.phase === 'end') this.shiftTo.set(narrow ? 0 : 0.17, narrow ? 0.27 : 0);
    } else {
      this.introS = 0; const al = this.fighters.filter(f => f.alive), c = new THREE.Vector3(), pl = this.player; al.forEach(f => c.add(f.pos)); c.divideScalar(al.length || 1); c.lerp(pl.pos, 0.45); c.y = 0; let sp = 0; al.forEach(f => { sp = Math.max(sp, dist2(f.pos, c)); });
      const az = this.camMode ? -Math.PI / 2 : -0.2, el = this.camMode ? 0.42 : 0.27, d = clamp(6.6 + sp * 1.12, 10, 20) * clamp(1.35 / this.camera.aspect, 1, 1.75); this.camYaw = az; P.set(c.x + Math.sin(az) * Math.cos(el) * d, 1 + Math.sin(el) * d, c.z + Math.cos(az) * Math.cos(el) * d); L.set(c.x, 1.35, c.z); k = 4.2;
    }
    if (this.camSnap) { this.camPos.copy(P); this.camLook.copy(L); this.camSnap = false; if (this.phase === 'menu' || this.phase === 'shop') this.shift.copy(this.shiftTo); }
    for (const a of ['x', 'y', 'z']) { this.camPos[a] = damp(this.camPos[a], P[a], k, dt); this.camLook[a] = damp(this.camLook[a], L[a], k * 1.3, dt); }
    const s = this.fx.shake * 0.42; this.camera.position.copy(this.camPos); this.camera.position.x += rand(-s, s); this.camera.position.y += rand(-s, s); this.camera.lookAt(this.camLook);
    this.shift.x = damp(this.shift.x, this.shiftTo.x, 5, dt); this.shift.y = damp(this.shift.y, this.shiftTo.y, 5, dt); this.camera.setViewOffset(this.w, this.h, this.shift.x * this.w, this.shift.y * this.h, this.w, this.h); this.camera.updateMatrixWorld();
  }

  // pendant un gros plan, masque ceux qui passent devant la caméra
  declutter() {
    const c = this.cine; for (const f of this.fighters) { let vis = !['chest', 'shop'].includes(this.phase) || f === this.hero; if (c && f !== c.f) { const ax = this.camPos.x - c.f.pos.x, az = this.camPos.z - c.f.pos.z, u = ((f.pos.x - c.f.pos.x) * ax + (f.pos.z - c.f.pos.z) * az) / (ax * ax + az * az || 1); vis = u < 0 || Math.hypot(f.pos.x - c.f.pos.x - ax * u, f.pos.z - c.f.pos.z - az * u) > 1.3 + f.r * 1.4; } f.root.visible = f.shadow.visible = vis; }
  }
  frame(now) {
    const raw = Math.max(0, (now - this.last) / 1000); this.last = now; const real = Math.min(0.05, raw); this.adapt(raw);
    if (!this.paused) {
      this.time += real; let dt = real; if (this.hitstop > 0) { this.hitstop -= real; dt *= 0.06; } else if (this.slow > 0 && !this.cine) { this.slow -= real; dt *= 0.3; }
      for (let left = dt; left > 1e-5; left -= 1 / 60) this.logic(Math.min(left, 1 / 60));
      this.fx.update(dt, this.ptScale); this.arena.update(real, this.cine ? 0.12 : 1, this.ptScale);
    }
    this.cam(real); this.declutter(); this.ui.update(real);
    if (this.post && this.quality < 3) { const S = this.arena.sky.material.uniforms; this.post.render(this.scene, this.camera, S.sunA.value ? S.sun.value : null, this.paused ? 0 : real); } else { this.renderer.setRenderTarget(null); this.renderer.render(this.scene, this.camera); }
  }
  // baisse automatiquement la qualité si l'appareil peine
  adapt(raw) {
    if (raw > 0.6 || raw <= 0 || document.hidden) return; this.slowT = damp(this.slowT || 0.02, raw, 1.6, Math.min(raw, 0.1)); this.adT = (this.adT || 0) + raw;
    if (gfx.light) { // résolution dynamique : vise environ 30 images par seconde
      if (this.adT < 1.2) return; const T = this.slowT, lo = Math.sqrt(130000 / (this.w * this.h)), hi = Math.min(1, Math.sqrt(520000 / (this.w * this.h)));
      const to = T > 0.04 ? this.dpr * 0.86 : T < 0.024 ? this.dpr * 1.1 : this.dpr, d = clamp(to, lo, hi); this.adT = 0; if (Math.abs(d - this.dpr) > 0.015) { this.dpr = d; this.resizeQ(); } return;
    }
    if (this.adT > 3 && this.slowT > 0.0235) {
      this.quality++; this.adT = 0; if (this.quality === 1) this.dpr = Math.min(this.dpr, 1.25); else if (this.quality === 2) { this.dpr = Math.min(this.dpr, 1); this.mapQuality(); } else if (this.quality === 3) this.dpr = 0.75; else if (this.quality === 4) this.mapQuality(); else { if (this.quality === 6 && this.slowT > 0.03) rememberSlow(); return; } this.resizeQ();
    }
  }
  resizeQ() { this.renderer.setPixelRatio(this.dpr); this.renderer.setSize(this.w, this.h, false); this.ptScale = this.h * this.dpr / (2 * Math.tan(this.camera.fov * Math.PI / 360)); }
}
Game.prototype.launch = function (f, kind) { launch(this, f, kind); };

try { window.LF = new Game(); } catch (e) {
  console.error(e); const d = document.getElementById('fatal'); d.hidden = false; d.querySelector('p').textContent = /webgl/i.test(String(e)) ? "La 3D (WebGL) n'est pas disponible. Active l'accélération matérielle dans les paramètres de Chrome, puis recharge la page." : 'Le jeu n’a pas pu démarrer : ' + e.message;
}
