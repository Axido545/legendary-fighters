// Un combattant : physique, machine à états, coups, réactions et animation.
import * as THREE from 'three';
import { BUILD, toon, setExpression, paintSkin } from './models.js';
import { STANCE, newPose, JOINTS, sample, setStance, idle, run, jump, fly, down, victory } from './anim.js';
import { clamp, damp, lerp, angDiff, rand, dist2, TAU } from './util.js';
import { ARENA_R } from './arena.js';
import { sfx } from './audio.js';
import { gfx } from './gfx.js';
import { SKINS, buildAcc } from './skins.js';

const GRAV = 24, BUFFER = 0.22;
const v1 = new THREE.Vector3();
const blob = () => { // ombre de contact douce
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 4, 32, 32, 31);
  r.addColorStop(0, 'rgba(60,20,30,.5)'); r.addColorStop(1, 'rgba(60,20,30,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
};
let blobTex;

export class Fighter {
  constructor(def, team, game) {
    this.def = def; this.id = def.id; this.team = team; this.game = game;
    this.mat = toon(gfx.light ? { side: THREE.FrontSide } : { rim: 0.9 }); this.m = BUILD[def.id](this.mat); this.root = this.m.root;
    this.pos = this.root.position; this.vel = new THREE.Vector3();
    this.stance = STANCE[def.id]; this.cur = newPose(); this.tgt = newPose(); setStance(this.cur, this.stance);
    blobTex ||= blob();
    this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false })); this.shadow.rotation.x = -Math.PI / 2; this.shadow.renderOrder = 1;
    game.scene.add(this.root, this.shadow);
    this.reset(0, 0, 0);
  }
  reset(x, z, yaw) {
    this.pos.set(x, 0, z); this.vel.set(0, 0, 0); this.yaw = yaw; this.hp = this.maxHp = Math.round(this.def.hp * 1.65); this.energy = 25; this.cdS = 10; this.cdL = 0; this.cdDodge = 0;
    this.inv = 0; this.combo = 0; this.comboT = 0; this.juggle = 0; this.stagger = 0; this.flash = 0; this.sMul = 1; this.sTo = 1; this.giant = 0; this.inked = 0; this.frozen = 0; this.t = rand(0, 9); this.ph = 0; this.buf = {}; this.mx = this.mz = 0;
    this.dealt = 0; this.target = null; this.expr = 'ready'; this.blinkT = rand(1, 4); this.setState('free'); this.cur.rg[0] = this.cur.rg[1] = this.cur.rg[2] = 0; this.cur.lie[0] = 0; this.readyRang = false;
  }
  // key : null (tenue de base), 'or' ou identifiant d'un skin de skins.js
  setSkin(key = null) {
    if (key === (this.skin || null)) return; const A = this.acc ||= {}; for (const b of A[this.skin] || []) b.visible = false;
    this.skin = key; this.gold = key === 'or'; paintSkin(this.root, key, SKINS[key]?.map);
    if (SKINS[key]) { A[key] ||= buildAcc(this.m, key, this.mat); for (const b of A[key]) b.visible = true; }
  }
  get ult() { return SKINS[this.skin]?.u || this.def.u; }
  get sx() { return SKINS[this.skin]?.sx; } // attaque suprême : seulement avec certains skins
  get alive() { return this.hp > 0; }
  get r() { return this.def.r * this.sMul; }
  get grounded() { return this.pos.y <= 0.001; }
  get busy() { return this.state !== 'free'; }
  center(out = new THREE.Vector3()) { return out.set(this.pos.x, this.pos.y + this.def.h * 0.55 * this.sMul, this.pos.z); }
  setState(s, dur = 0) { this.state = s; this.st = 0; this.dur = dur; }

  // ---------- intentions (joueur ou IA) ----------
  press(k) { this.buf[k] = BUFFER; }
  move(x, z) { this.mx = x; this.mz = z; }

  canSupreme() { return !!this.sx && this.cdS <= 0 && this.canCast(); }
  canSuper() { return this.energy >= 100 && this.canCast(); }
  canCast() { return !this.giant && this.alive && this.grounded && !this.game.cine && ['free', 'attack'].includes(this.state) && this.game.foes(this).length > 0; }

  aim(maxD = 7) {
    const foe = this.game.pickTarget(this, maxD);
    if (foe) { this.target = foe; const d = Math.atan2(foe.pos.x - this.pos.x, foe.pos.z - this.pos.z); this.yaw += angDiff(this.yaw, d); }
    else if (Math.hypot(this.mx, this.mz) > 0.3) this.yaw = Math.atan2(this.mx, this.mz);
    return foe;
  }
  startAttack(a, key) {
    if (a.air) { this.vel.y = Math.min(this.vel.y, 1); const f = this.aim(6); const s = 7.5; this.vel.x = Math.sin(this.yaw) * s * (f ? 1 : 0.6); this.vel.z = Math.cos(this.yaw) * s * (f ? 1 : 0.6); }
    else { this.aim(key === 'l' ? 14 : 6.5); this.vel.x *= 0.2; this.vel.z *= 0.2; }
    this.atk = a; this.akey = key; this.hitSet = new Set(); this.fired = false; this.swung = false; this.landedHit = false; this.setState('attack', a.dur); this.atkId = (this.atkId || 0) + 1;
    if (key !== 'l') this.flameless = true;
  }
  tryActions() {
    const b = this.buf, free = this.state === 'free', inAtk = this.state === 'attack', u = inAtk ? this.st / this.dur : 0;
    if (b.supreme > 0 && this.canSupreme()) { this.buf = {}; this.game.startSuper(this, this.sx); return; }
    if (b.super > 0 && this.canSuper()) { this.buf = {}; this.game.startSuper(this); return; }
    if (b.dodge > 0 && this.cdDodge <= 0 && this.grounded && (free || (inAtk && (u < 0.3 || u > 0.62) && !this.atk.roll))) {
      this.buf = {}; const l = Math.hypot(this.mx, this.mz); let dx = this.mx / l, dz = this.mz / l;
      if (l < 0.2) { dx = -Math.sin(this.yaw); dz = -Math.cos(this.yaw); }
      const s = 13.5; this.vel.set(dx * s, 0, dz * s); this.inv = 0.4; this.cdDodge = 0.85; this.dodgeShown = false; this.setState('dodge', 0.42); sfx('dodge'); this.game.fx.dust(this.pos, 7); return;
    }
    if (b.jump > 0 && this.grounded && (free || (inAtk && u > 0.65 && !this.atk.roll))) { b.jump = 0; this.vel.y = 9.6; this.pos.y = 0.01; this.setState('free'); sfx('jump'); this.game.fx.dust(this.pos, 6, 2); return; }
    if (!this.grounded) { if (free && (b.punch > 0 || b.kick > 0)) { this.buf = {}; this.startAttack(this.def.air, 'air'); sfx('swing'); } return; }
    const chain = inAtk && this.akey === 'j' && u > 0.55;
    if (b.special > 0 && this.cdL <= 0 && (free || chain)) { b.special = 0; const a = this.def.l; this.cdL = a.cd; this.startAttack(a, 'l'); if (a.roll) sfx('dodge'); return; }
    if (b.kick > 0 && (free || chain)) { b.kick = 0; this.combo = 0; this.startAttack(this.def.k, 'k'); return; }
    if (b.punch > 0 && (free || (chain && this.combo < 3))) { b.punch = 0; if (free && this.comboT <= 0) this.combo = 0; if (this.combo >= 3) this.combo = 0; const a = this.def.j[this.combo]; this.combo++; this.comboT = 0.75; this.startAttack(a, 'j'); }
  }

  gain(e) { if (!this.alive || this.giant) return; const was = this.energy; this.energy = Math.min(100, this.energy + e); if (was < 100 && this.energy >= 100 && this.game.player === this) { sfx('ready'); this.game.ui.toast('Super attaque prête : U'); } }

  // ---------- recevoir un coup ----------
  // Renvoie 'hit', 'dodge' ou null
  hurt(src, h, fromX, fromZ) {
    if (!this.alive || this.state === 'win') return null;
    if (this.inv > 0) { if (this.state === 'dodge' && !this.dodgeShown) { this.dodgeShown = true; this.game.ui.float(this, 'Esquive !', 'dodge'); this.gain(6); } return 'dodge'; }
    const G = this.game, scale = Math.max(0.45, 1 - this.juggle * 0.07) * (src ? src.def.power * (src.giant ? 2.2 : 1) : 1) * (this.team === 0 ? G.diff.dmg : 1) * rand(0.93, 1.07);
    const dmg = Math.max(1, Math.round(h.dmg * scale)); this.hp = Math.max(0, this.hp - dmg); this.juggle++; this.juggleT = 1.4; this.flash = 1; this.gain(dmg * 0.09);
    let dx = this.pos.x - fromX, dz = this.pos.z - fromZ; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    if (src) { src.gain(h.superHit ? 0 : dmg * 0.18); src.dealt += dmg; G.onDamage(src, this, dmg, h); }
    this.yawHit = Math.atan2(-dx, -dz); const heavyF = this.id === 'ogre' ? 0.72 : 1;
    const ko = this.hp <= 0; this.stagger++; this.staggerT = 1.0;
    if (this.giant && !ko) { this.vel.x += dx * 1.5; this.vel.z += dz * 1.5; return 'hit'; } // transformé en géant : il encaisse sans broncher
    let up = h.up || 0; if (ko) up = Math.max(up, 6); else if (this.stagger >= 6 && up < 4) up = 5;
    this.atk = null; this.buf = {}; this.sTo = 1;
    if (up > 0.5 || !this.grounded || this.state === 'fly') {
      this.vel.set(dx * h.kb * heavyF, Math.max(up, 3.4) * heavyF, dz * h.kb * heavyF); this.pos.y = Math.max(this.pos.y, 0.02); this.yaw = this.yawHit; this.setState('fly');
    } else { this.vel.set(dx * h.kb * heavyF, 0, dz * h.kb * heavyF); this.yaw = this.yawHit; this.hurtClip = Math.random() < 0.5 ? 'hurt' : 'hurt2'; this.setState('hurt', h.stun || 0.34); }
    this.expr = 'hurt'; if (ko) { this.expr = 'ko'; G.onKO(this, src); }
    return 'hit';
  }
  hitSphere(a) { const c = this.sMul * this.def.scale; return { x: this.pos.x + Math.sin(this.yaw) * a.reach * c, y: this.pos.y + this.def.h * 0.5, z: this.pos.z + Math.cos(this.yaw) * a.reach * c, r: a.rad * c }; }
  // sphère contre capsule verticale
  touches(s) { const y0 = this.pos.y + this.r, y1 = this.pos.y + Math.max(this.r, this.def.h * this.sMul - this.r), y = clamp(s.y, y0, y1); const dx = s.x - this.pos.x, dy = s.y - y, dz = s.z - this.pos.z, R = s.r + this.r; return dx * dx + dy * dy * 0.55 + dz * dz < R * R; }

  // ---------- mise à jour ----------
  update(dt) {
    const G = this.game; this.st += dt; this.t += dt;
    for (const k in this.buf) this.buf[k] -= dt;
    if (this.cdS > 0 && G.phase === 'fight') { this.cdS = Math.max(0, this.cdS - dt); if (!this.cdS && this.sx && G.player === this) { sfx('ready'); G.ui.toast('Attaque suprême prête : I'); } }
    this.cdL = Math.max(0, this.cdL - dt); this.cdDodge = Math.max(0, this.cdDodge - dt); this.inv = Math.max(0, this.inv - dt); this.inked = Math.max(0, this.inked - dt); this.frozen = Math.max(0, this.frozen - dt);
    if (this.comboT > 0) this.comboT -= dt; if ((this.juggleT -= dt) < 0) this.juggle = 0; if ((this.staggerT -= dt) < 0) this.stagger = 0;
    this.sMul = damp(this.sMul, this.sTo, 9, dt);
    const speed = this.def.speed * (this.frozen > 0 ? 0.42 : this.inked > 0 ? 0.55 : 1), fr = k => { const f = Math.exp(-k * dt); this.vel.x *= f; this.vel.z *= f; };
    if (this.alive && G.phase === 'fight') this.tryActions();

    switch (this.state) {
      case 'free': {
        const l = Math.min(1, Math.hypot(this.mx, this.mz)), k = this.grounded ? 14 : 3.5;
        const can = G.phase === 'fight' ? 1 : 0;
        this.vel.x = damp(this.vel.x, this.mx * speed * can, k, dt); this.vel.z = damp(this.vel.z, this.mz * speed * can, k, dt);
        const f = this.target && this.target.alive ? this.target : (this.target = G.pickTarget(this, 99));
        let want = this.yaw; const near = f && dist2(f.pos, this.pos) < 4.6;
        if (near || (l < 0.15 && f)) want = Math.atan2(f.pos.x - this.pos.x, f.pos.z - this.pos.z); else if (l > 0.15) want = Math.atan2(this.mx, this.mz);
        this.yaw += angDiff(this.yaw, want) * (1 - Math.exp(-12 * dt)); if (this.expr !== 'happy') this.expr = 'ready'; break;
      }
      case 'attack': this.attackStep(dt, fr); break;
      case 'dodge': fr(3.2); if (Math.random() < 0.7) G.fx.aura(this.pos, this.def.color, 1.2, 0.3, 2, 0.5); if (this.st >= this.dur) this.setState('free'); break;
      case 'hurt': fr(6); if (this.st >= this.dur) this.setState('free'); break;
      case 'fly': fr(0.6); if (this.grounded && this.vel.y <= 0 && this.st > 0.08) { G.fx.dust(this.pos, 10, 3.5); sfx('hit'); this.vel.multiplyScalar(0.4); if (this.alive) { this.setState('down', 0.65); this.inv = 0.75; } else this.setState('ko'); } break;
      case 'down': fr(5); if (this.st >= this.dur) { this.setState('getup', 0.35); this.inv = 0.9; } break;
      case 'getup': fr(8); if (this.st >= this.dur) this.setState('free'); break;
      case 'ko': fr(5); if (Math.random() < 0.25) { const a = this.t * 5; v1.set(this.pos.x + Math.sin(this.yaw) * -this.def.h * 0.42 + Math.cos(a) * 0.4, 0.95, this.pos.z + Math.cos(this.yaw) * -this.def.h * 0.42 + Math.sin(a) * 0.4); G.fx.spark(v1, '#ffd23e', 1, { v: 0.2, life: 0.5, s: 0.3, r: 0 }); } break;
      case 'super': case 'win': fr(10); break;
      case 'scripted': break;
    }
    // intégration + limites de l'arène
    if (this.state !== 'scripted') {
      this.pos.x += this.vel.x * dt; this.pos.z += this.vel.z * dt;
      if (this.pos.y > 0 || this.vel.y > 0) { this.vel.y -= GRAV * dt; this.pos.y += this.vel.y * dt; if (this.pos.y <= 0) { this.pos.y = 0; if (this.vel.y < -6 && this.state === 'free') G.fx.dust(this.pos, 7, 2.4); if (this.state === 'attack' && this.atk?.air) { this.setState('free'); G.fx.dust(this.pos, 7, 2.4); } if (this.state !== 'fly') this.vel.y = 0; } }
    }
    const d = Math.hypot(this.pos.x, this.pos.z), lim = ARENA_R - this.r; if (d > lim) { this.pos.x *= lim / d; this.pos.z *= lim / d; if (this.state === 'fly') { this.vel.x *= -0.4; this.vel.z *= -0.4; } }
    if (this.inked > 0 && Math.random() < 0.3) { this.center(v1); G.fx.spark(v1, '#3b1a66', 1, { v: 1, life: 0.6, s: 0.22, g: 5, r: 0.4, solid: true }); }
    if (this.energy >= 100 && Math.random() < 0.6) G.fx.aura(this.pos, this.ult.color, this.def.h, this.r * 1.2, 1, 0.38);
  }

  attackStep(dt, fr) {
    const a = this.atk, G = this.game, u = this.st / this.dur; this.expr = 'attack';
    if (a.roll) { // roulade : reste active tout du long
      if (u > 0.14 && u < 0.88) {
        const f = this.target; if (f?.alive) this.yaw += clamp(angDiff(this.yaw, Math.atan2(f.pos.x - this.pos.x, f.pos.z - this.pos.z)), -1.6 * dt, 1.6 * dt);
        this.vel.x = Math.sin(this.yaw) * 12; this.vel.z = Math.cos(this.yaw) * 12; if (Math.random() < 0.6) G.fx.dust(this.pos, 1, 2); G.fx.aura(this.pos, '#7fd4ff', 0.9, 0.4, 1, 0.5);
        this.center(v1); G.strike(this, { x: v1.x, y: this.pos.y + 0.6, z: v1.z, r: a.hit.rad * this.sMul }, { ...a.hit, heavy: true }, this.hitSet);
      } else fr(9);
    } else if (!a.air) {
      const f = this.target, act = a.t ? a.t[0] : 0.5;
      if (a.lunge && u < act + 0.1) { let s = a.lunge * 1.6; if (f?.alive) { const gap = dist2(f.pos, this.pos) - this.r - f.r; s = gap < 0.35 ? 0 : gap < 3.2 ? Math.max(s, gap / Math.max(0.1, act * this.dur) * 0.75) : s; } s = Math.min(s, 11); this.vel.x = Math.sin(this.yaw) * s; this.vel.z = Math.cos(this.yaw) * s; } else fr(10);
    }
    if (a.t && u >= a.t[0] && u <= a.t[1]) {
      if (!this.swung) { this.swung = true; sfx('swing'); if (a.arc) { const c = this.center(new THREE.Vector3()); G.fx.slash(c, this.yaw, (a.reach + a.rad * 0.5) * this.def.scale * this.sMul, this.ult.color, a.arc, a.dir); } if (a.spin) { const c = this.center(new THREE.Vector3()); G.fx.slash(c, this.yaw, a.rad + 0.6, this.ult.color, 'h', 1); G.fx.slash(c, this.yaw + Math.PI, a.rad + 0.6, this.ult.color, 'h', 1); } }
      G.strike(this, this.hitSphere(a), a, this.hitSet);
    }
    if (a.shock && !this.fired && u > a.t[0] + 0.1) { this.fired = true; const p = this.hitSphere(a); G.fx.ring(p, '#ffe2a8', 2.4, 0.35); G.fx.debris(p, 5); G.fx.dust(p, 8, 4); G.fx.shake = Math.max(G.fx.shake, this.id === 'ogre' ? 0.32 : 0.12); sfx('heavy'); }
    if (a.fire && !this.fired && u < a.fire && a.proj === 'orb') { v1.set(this.pos.x + Math.sin(this.yaw) * 0.4, this.pos.y + 1.0, this.pos.z + Math.cos(this.yaw) * 0.4); G.fx.gather(v1, '#6ff3ff', 2, 1.1); }
    if (a.fire && !this.fired && u >= a.fire) { this.fired = true; G.launch(this, a.proj); }
    if (this.st >= this.dur && !a.air) { this.setState('free'); }
  }

  // ---------- animation ----------
  animate(dt) {
    const T = this.tgt, st = this.stance; let k = 16; const u = this.dur ? this.st / this.dur : 0; setStance(T, st);
    switch (this.state) {
      case 'free': {
        if (!this.grounded) { jump(T, this.vel.y); k = 14; break; }
        const sp = Math.hypot(this.vel.x, this.vel.z), amp = clamp(sp / 4.5, 0, 1.15);
        idle(T, this.t, this.hp < this.maxHp * 0.3 ? 1.8 : 1);
        if (amp > 0.12) { const fwd = this.vel.x * Math.sin(this.yaw) + this.vel.z * Math.cos(this.yaw); this.ph += dt * sp * (this.id === 'bebe' ? 2.9 : this.id === 'ogre' ? 1.9 : 2.4) * (fwd < -0.3 * sp ? -1 : 1); run(T, this.ph, amp, this.id); }
        break;
      }
      case 'attack': sample(this.atk.clip, u, st, T); k = 34; break;
      case 'dodge': sample('dodge', u, st, T); k = 30; break;
      case 'hurt': sample(this.hurtClip, u, st, T); k = 30; break;
      case 'fly': fly(T, this.t, this.vel.y); k = 18; break;
      case 'down': case 'ko': down(T, this.t); k = 14; break;
      case 'getup': idle(T, this.t); T.sc[1] = 0.85; k = 11; break;
      case 'super': sample('raise', this.st / 0.9, st, T); k = 18; T.ps[1] += Math.sin(this.t * 40) * 0.015; break;
      case 'scripted': sample(this.sClip || 'raise', this.sU ?? 1, st, T); k = 22; break;
      case 'taunt': sample('taunt', u, st, T); this.st += 0; if (u >= 1) this.setState('free'); k = 14; break;
      case 'win': setStance(T, st); victory(T, this.t, this.id); k = 13; this.expr = 'happy'; break;
    }
    const J = this.m.J, c = this.cur, f = 1 - Math.exp(-k * dt);
    // referme les tours complets pour ne pas « dérouler » la rotation
    for (const i of [0, 1]) if (Math.abs(T.rg[i] - c.rg[i]) > Math.PI * 1.2 && this.state !== 'attack' && this.state !== 'dodge') c.rg[i] -= Math.round((c.rg[i] - T.rg[i]) / TAU) * TAU;
    for (const j of JOINTS) { const a = c[j], b = T[j]; for (let n = 0; n < 3; n++) a[n] += (b[n] - a[n]) * f; }
    for (const j of ['tor', 'hd', 'aL', 'eL', 'aR', 'eR', 'lL', 'kL', 'lR', 'kR']) J[j].rotation.set(c[j][0], c[j][1], c[j][2]);
    J.wp.rotation.x = (this.m.wpBase || 0) + (this.m.wpBase ? c.wp[0] : 0);
    J.rg.rotation.set(c.rg[0], c.rg[1], c.rg[2]);
    // ancrage automatique des pieds au sol
    const o = this.m.o, h = o.leg / 2, leg = s => h * Math.cos(c['l' + s][0]) * Math.cos(c['l' + s][2]) + h * Math.cos(c['l' + s][0] + c['k' + s][0]);
    const hy = Math.max(leg('L'), leg('R')) + o.foot; J.hips.position.y = hy - o.c;
    J.fL.rotation.x = -(c.lL[0] + c.kL[0]) * 0.85; J.fR.rotation.x = -(c.lR[0] + c.kR[0]) * 0.85;
    const lie = c.lie[0]; J.rg.position.set(c.ps[0], lerp(o.c, this.id === 'toaster' || this.id === 'ogre' ? 0.42 : 0.3, lie) + c.ps[1], c.ps[2]);
    const s = this.def.scale * this.sMul; this.root.scale.set(s * c.sc[0], s * c.sc[1], s * c.sc[2]); this.root.rotation.y = this.yaw;
    // éléments souples
    const sp = Math.min(1.4, Math.hypot(this.vel.x, this.vel.z) / 6), vy = clamp(this.vel.y / 10, -1, 1), fwd = clamp((this.vel.x * Math.sin(this.yaw) + this.vel.z * Math.cos(this.yaw)) / 7, -1, 1), wob = 1 + sp * 1.6;
    const comp = this.id === 'maitre' ? clamp(-(c.tor[0] + c.hd[0]) * 0.5, -0.5, 0.5) : 0;
    for (const d of this.m.dang) { const w = Math.sin(this.t * (3 + sp * 5) + d.phase) * d.amp * wob; d.b.rotation.x = damp(d.b.rotation.x, d.rx + w + fwd * d.lag * 0.9 - vy * d.lag + comp * d.lag, 12, dt); d.b.rotation.z = damp(d.b.rotation.z, d.rz + Math.cos(this.t * 2.6 + d.phase) * d.amp * 0.7, 12, dt); }
    const X = this.m.extras; if (X.hair) { X.hair.scale.y = 1 + Math.sin(this.t * 9) * 0.02 - vy * 0.12; X.hair.scale.x = 1 + Math.sin(this.t * 7) * 0.012; }
    if (X.toasts) { const pop = this.state === 'win' ? Math.abs(Math.sin(this.t * 5)) * 0.5 : this.state === 'attack' && this.akey === 'l' ? (this.fired ? -0.5 : -0.12) : Math.max(0, vy) * 0.2 + sp * 0.05 * Math.abs(Math.sin(this.ph)); X.toasts.forEach((b, i) => { b.position.y = damp(b.position.y, 0.76 + pop * (i ? 0.8 : 1), 20, dt); }); X.lever.position.y = damp(X.lever.position.y, this.state === 'attack' && this.akey === 'l' && !this.fired ? 0.25 : 0.52, 18, dt); }
    // visage
    let blink = 1; if ((this.blinkT -= dt) < 0) { blink = 0.05; if (this.blinkT < -0.1) this.blinkT = rand(1.5, 4.5); }
    if (this.state === 'super' || this.state === 'scripted') this.expr = 'attack';
    setExpression(this.m, this.alive ? (this.state === 'fly' || this.state === 'down' ? 'hurt' : this.expr) : 'ko', blink);
    // éclair blanc / rouge d'impact
    this.flash = Math.max(0, this.flash - dt * 6); const e = this.mat.emi || this.mat.emissive;
    if (this.flash > 0) e.setRGB(this.flash * 0.9, this.flash * 0.55, this.flash * 0.45); else if (this.frozen > 0) e.setRGB(0.02, 0.2, 0.42); else if (this.inked > 0) e.setRGB(0.08, 0, 0.2); else if (this.glowC) e.set(this.glowC).multiplyScalar(0.13 + Math.sin(this.t * 18) * 0.06); else e.setRGB(0, 0, 0);
    this.shadow.position.set(this.pos.x, 0.025, this.pos.z); const ss = this.r * 3.6 * clamp(1 - this.pos.y * 0.12, 0.4, 1); this.shadow.scale.set(ss, ss, 1);
  }
}
