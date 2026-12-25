// IA : choisit une cible, s'approche, tourne autour, frappe, esquive et utilise ses pouvoirs.
import { rand, dist2, angDiff } from './util.js';
import { ARENA_R } from './arena.js';

export class AI {
  constructor(f, game, cfg) { this.f = f; this.G = game; this.c = cfg; this.reset(); }
  reset() { this.think = rand(0.2, 0.9); this.mode = 'approach'; this.side = Math.random() < 0.5 ? 1 : -1; this.combo = 0; this.retarget = 0; this.seen = new Map(); this.target = null; this.press = 0; }
  chooseTarget() {
    const { f, G } = this; let best = null, bs = 1e9;
    for (const e of G.foes(f)) { const crowd = G.fighters.filter(o => o !== f && o.team === f.team && o.alive && o.ai.target === e && o !== G.player).length; const s = dist2(e.pos, f.pos) + crowd * 3.2 + (e.hp / e.maxHp) * 2 + rand(0, 2.5) - (e === this.target ? 1.5 : 0); if (s < bs) { bs = s; best = e; } }
    this.target = best; this.retarget = rand(2, 4);
  }
  update(dt) {
    const { f, G, c } = this; f.move(0, 0); if (!f.alive || G.phase !== 'fight') return;
    this.retarget -= dt; this.think -= dt; this.press -= dt;
    if (!this.target?.alive || this.retarget < 0) this.chooseTarget();
    const e = this.target; if (!e) return; if (f.state === 'free' || f.state === 'attack') f.target = e;
    const dx = e.pos.x - f.pos.x, dz = e.pos.z - f.pos.z, d = Math.hypot(dx, dz) || 1, nx = dx / d, nz = dz / d, gap = d - f.r - e.r;

    // --- esquive des coups et projectiles qui arrivent ---
    if (f.state === 'free' && f.cdDodge <= 0) {
      for (const o of G.foes(f)) if (o.state === 'attack' && o.atk?.t && o.st / o.dur < o.atk.t[0] && this.seen.get(o) !== o.atkId) { const od = dist2(o.pos, f.pos); if (od < o.atk.reach + o.atk.rad + f.r + 0.8 && Math.abs(angDiff(o.yaw, Math.atan2(f.pos.x - o.pos.x, f.pos.z - o.pos.z))) < 0.8) { this.seen.set(o, o.atkId); if (Math.random() < c.dodge) return this.evade(o.pos); } }
      for (const p of G.projs) if (p.owner.team !== f.team && !this.seen.has(p)) { const pd = dist2(p.p, f.pos); if (pd < 3.4 && (f.pos.x - p.p.x) * p.v.x + (f.pos.z - p.p.z) * p.v.z > 0) { this.seen.set(p, 1); if (Math.random() < c.dodge * 1.3) { const s = Math.random() < 0.5 ? 1 : -1, l = Math.hypot(p.v.x, p.v.z); if (Math.random() < 0.3) { f.press('jump'); return; } f.move(-p.v.z / l * s, p.v.x / l * s); f.press('dodge'); return; } } }
      if (this.seen.size > 40) this.seen.clear();
    }
    // --- poursuite d'un enchaînement ---
    if (f.state === 'attack' && f.akey === 'j' && this.combo > 0 && gap < 2.2) { if (this.press <= 0) { this.press = 0.1; if (this.combo === 1 && this.fin) f.press('kick'); else f.press('punch'); if (f.st / f.dur > 0.5) this.combo--; } return; }
    if (f.state !== 'free') return;

    // --- décisions ---
    const reach = f.def.j[0].reach + f.def.j[0].rad * 0.5;
    if (this.think <= 0) {
      this.think = c.think * rand(0.7, 1.5); const r = Math.random();
      if (f.sx && r < 0.5 * c.aggr && f.canSupreme()) { f.press('supreme'); return; }
      if (f.energy >= 100 && r < 0.5 * c.aggr && f.canSuper()) { f.press('super'); return; }
      const crowd = G.fighters.filter(o => o !== f && o.team === f.team && o.state === 'attack' && o.target === e).length, busy = crowd >= (e === G.player ? (c.aggr > 0.9 ? 2 : 1) : 2);
      const L = f.def.l; if (f.cdL <= 0 && gap > L.range[0] && gap < L.range[1] && Math.random() < 0.5 * c.aggr) { f.press('special'); this.mode = 'approach'; return; }
      if (gap < reach && !busy && Math.random() < 0.25 + 0.75 * c.aggr) {
        if (Math.random() < 0.26) f.press('kick'); else { this.combo = 1 + ((Math.random() * 3) | 0); this.fin = Math.random() < 0.45; f.press('punch'); } this.mode = Math.random() < 0.3 ? 'retreat' : 'approach'; return;
      }
      if (gap > 2 && gap < 4.5 && Math.random() < 0.09 * c.aggr) { this.mode = 'leap'; f.press('jump'); return; }
      const q = Math.random(); if (busy || q > 0.55 + 0.4 * c.aggr) { this.mode = q > 0.93 ? 'retreat' : 'strafe'; if (Math.random() < 0.4) this.side *= -1; } else this.mode = 'approach';
      if (f.hp < f.maxHp * 0.25 && Math.random() < 0.3) this.mode = 'retreat';
    }
    // --- déplacement ---
    let mx = 0, mz = 0; const s = this.side;
    if (!f.grounded) { mx = nx; mz = nz; if (this.mode === 'leap' && f.vel.y < 1 && gap < 3) { f.press('kick'); this.mode = 'approach'; } }
    else if (this.mode === 'approach') { if (gap > reach * 0.62) { mx = nx - nz * s * 0.22; mz = nz + nx * s * 0.22; } else { mx = -nz * s * 0.3; mz = nx * s * 0.3; } }
    else if (this.mode === 'strafe') { const k = gap < 2.2 ? -0.7 : gap > 4 ? 0.7 : 0; mx = (-nz * s + nx * k) * 0.65; mz = (nx * s + nz * k) * 0.65; }
    else if (this.mode === 'retreat') { mx = -nx * 0.85 - nz * s * 0.35; mz = -nz * 0.85 + nx * s * 0.35; if (gap > 5) this.mode = 'approach'; }
    for (const o of G.fighters) if (o !== f && o.alive && o.team === f.team) { const q = dist2(o.pos, f.pos); if (q < 1.9 && q > 0.01) { mx += (f.pos.x - o.pos.x) / q * 0.5; mz += (f.pos.z - o.pos.z) / q * 0.5; } }
    const R = Math.hypot(f.pos.x, f.pos.z); if (R > ARENA_R - 2) { mx -= f.pos.x / R * 0.6; mz -= f.pos.z / R * 0.6; }
    const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; } f.move(mx, mz);
  }
  evade(from) { const f = this.f, x = f.pos.x - from.x, z = f.pos.z - from.z, l = Math.hypot(x, z) || 1, s = Math.random() < 0.5 ? 1 : -1; f.move(x / l * 0.5 - z / l * s * 0.85, z / l * 0.5 + x / l * s * 0.85); f.press('dodge'); }
}
