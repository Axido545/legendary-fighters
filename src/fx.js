// Effets visuels : particules, ondes, éclats d'impact, débris, lumières, colonnes.
import * as THREE from 'three';
import { rand, clamp, TAU } from './util.js';
import { toonRamp } from './models.js';
import { gfx } from './gfx.js';

class Pool {
  constructor(scene, n, additive) {
    this.n = n; this.i = 0; this.p = Array.from({ length: n }, () => ({ life: 0 }));
    const g = this.g = new THREE.BufferGeometry();
    this.pos = new Float32Array(n * 3); this.col = new Float32Array(n * 4); this.siz = new Float32Array(n);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('acol', new THREE.BufferAttribute(this.col, 4)); g.setAttribute('size', new THREE.BufferAttribute(this.siz, 1));
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { scale: { value: 500 } },
      vertexShader: 'attribute vec4 acol; attribute float size; uniform float scale; varying vec4 c; void main(){ c = acol; vec4 p = modelViewMatrix*vec4(position,1.); gl_PointSize = size*scale/max(.1,-p.z); gl_Position = projectionMatrix*p; }',
      fragmentShader: additive
        ? 'varying vec4 c; void main(){ float d = length(gl_PointCoord-.5)*2.; float a = max(0.,1.-d); vec2 q = abs(gl_PointCoord-.5)*2.; float st = max(0.,1.-q.x*9.)*(1.-q.y) + max(0.,1.-q.y*9.)*(1.-q.x); a = a*a*1.4 + smoothstep(.42,.16,d)*.8 + st*.55; gl_FragColor = vec4(c.rgb, a*c.a); }'
        : 'varying vec4 c; void main(){ float d = length(gl_PointCoord-.5)*2.; float a = smoothstep(1.,.82,d); float s = smoothstep(.1,.9,length(gl_PointCoord-vec2(.38,.34))); gl_FragColor = vec4(c.rgb*(1.08-.3*s), a*c.a); }',
    });
    this.o = new THREE.Points(g, this.mat); this.o.frustumCulled = false; this.o.renderOrder = additive ? 6 : 5; scene.add(this.o);
  }
  add(o) { const p = this.p[this.i]; this.i = (this.i + 1) % this.n; Object.assign(p, { g: 0, drag: 0, grow: 0, a: 1 }, o); p.max = p.life; }
  update(dt) {
    for (let i = 0; i < this.n; i++) {
      const p = this.p[i]; if (p.life <= 0) { this.siz[i] = 0; continue; }
      p.life -= dt; const u = clamp(p.life / p.max, 0, 1), k = Math.exp(-p.drag * dt);
      p.vx *= k; p.vy = p.vy * k - p.g * dt; p.vz *= k; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.y < 0.04 && p.g > 0) { p.y = 0.04; p.vy *= -0.4; }
      this.pos[i * 3] = p.x; this.pos[i * 3 + 1] = p.y; this.pos[i * 3 + 2] = p.z;
      this.col[i * 4] = p.r; this.col[i * 4 + 1] = p.gr; this.col[i * 4 + 2] = p.b; this.col[i * 4 + 3] = p.a * Math.min(1, u * 1.8);
      this.siz[i] = p.s * (p.grow > 0 ? 1 + (1 - u) * p.grow : u * 0.75 + 0.25);
    }
    for (const a of ['position', 'acol', 'size']) this.g.attributes[a].needsUpdate = true;
  }
}

function burstTex() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.translate(128, 128);
  { const q = g.createRadialGradient(0, 0, 10, 0, 0, 126); q.addColorStop(0, 'rgba(255,190,70,.95)'); q.addColorStop(0.55, 'rgba(255,110,30,.45)'); q.addColorStop(1, 'rgba(255,70,20,0)'); g.fillStyle = q; g.fillRect(-128, -128, 256, 256); }
  const grad = (R, a, b) => { const q = g.createRadialGradient(0, 0, 0, 0, 0, R); q.addColorStop(0.25, a); q.addColorStop(1, b); return q; };
  const star = (R, r, n, col, rot) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI + rot, q = (i % 2 ? r : R * (0.7 + 0.3 * Math.sin(i * 7.3))); g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.fill(); };
  star(122, 44, 12, grad(122, '#ff9a24', '#f2380f'), 0); star(98, 36, 12, grad(98, '#fff08a', '#ffb01e'), 0.1); star(64, 26, 11, grad(64, '#ffffff', '#fff3b0'), 0.2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const col = new THREE.Color(), tmp = new THREE.Vector3();

export class FX {
  constructor(scene) {
    this.scene = scene; this.glow = new Pool(scene, gfx.light ? 500 : 1300, true); this.solid = new Pool(scene, gfx.light ? 200 : 420, false);
    this.live = []; this.shake = 0;
    const flat = new THREE.RingGeometry(0.55, 1, 56, 3), disc = new THREE.SphereGeometry(1, 24, 16);
    { const n = flat.attributes.position.count, c = new Float32Array(n * 3), K = [0, 0.22, 1, 0]; for (let i = 0; i < n; i++) c.fill(K[Math.floor(i / 57)], i * 3, i * 3 + 3); flat.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
    const mk = (geo, n, add = true) => Array.from({ length: n }, () => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending })); m.visible = false; m.renderOrder = 5; scene.add(m); return m; });
    this.rings = mk(flat, 22); this.rings.forEach(m => { m.material.vertexColors = true; }); this.balls = mk(disc, 12);
    // les boules d'énergie sont creuses : lumineuses au bord, légères au centre
    this.balls.forEach(m => { m.material.side = THREE.FrontSide; m.material.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vE;').replace('#include <project_vertex>', '#include <project_vertex>\nvE = 1.-abs(dot(normalize(normalMatrix*normal), normalize(mvPosition.xyz)));'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vE;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= .28+1.1*vE*vE;'); }; });
    const arc = new THREE.RingGeometry(0.62, 1.12, 30, 1, 0, 2.5), ac = new Float32Array(arc.attributes.position.count * 3);
    for (let i = 0; i < arc.attributes.position.count; i++) { const u = (i % 31) / 30, k = u * u * (i > 30 ? 0.35 : 1); ac.fill(k, i * 3, i * 3 + 3); }
    arc.setAttribute('color', new THREE.BufferAttribute(ac, 3)); this.arcs = mk(arc, 14); this.arcs.forEach(a => { a.material.vertexColors = true; });
    const bt = burstTex();
    this.bursts = Array.from({ length: 16 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: bt, transparent: true, depthWrite: false, depthTest: false })); s.visible = false; s.renderOrder = 8; scene.add(s); return s; });
    this.idx = { rings: 0, balls: 0, bursts: 0, arcs: 0, lights: 0 };
    this.lights = [0, 1].map(() => { const l = new THREE.PointLight('#fff', 0, 16, 1.4); if (!gfx.light) scene.add(l); return l; });
    this.dn = 130; this.deb = Array.from({ length: this.dn }, () => ({ life: 0 })); this.di = 0;
    this.debM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.8, 0.9), gfx.light ? new THREE.MeshBasicMaterial() : new THREE.MeshToonMaterial({ gradientMap: toonRamp }), this.dn); this.debM.castShadow = true; this.debM.frustumCulled = false;
    for (let i = 0; i < this.dn; i++) this.debM.setColorAt(i, col.set('#fff')); scene.add(this.debM);
    this.colG = new THREE.CylinderGeometry(1, 1, 1, 22, 1, true); this.colG.translate(0, 0.5, 0);
  }
  take(k) { const a = this[k], m = a[this.idx[k]]; this.idx[k] = (this.idx[k] + 1) % a.length; this.live = this.live.filter(l => l.m !== m); m.visible = true; return m; }
  spark(p, color, n = 10, o = {}) {
    const { v = 6, life = 0.4, s = 0.3, g = 0, drag = 3, up = 0.3, r = 0.1, solid = false, grow = 0, a = 1 } = o; const pool = solid ? this.solid : this.glow;
    if (gfx.light) n = Math.ceil(n * 0.55);
    for (let i = 0; i < n; i++) {
      col.set(Array.isArray(color) ? color[i % color.length] : color);
      const c = solid ? col.convertLinearToSRGB() : col; const th = rand(0, TAU), ph = Math.acos(rand(-1, 1)), sp = v * rand(0.35, 1), dx = Math.sin(ph) * Math.cos(th), dy = Math.cos(ph), dz = Math.sin(ph) * Math.sin(th);
      pool.add({ x: p.x + dx * r, y: p.y + dy * r, z: p.z + dz * r, vx: dx * sp, vy: dy * sp + up * v, vz: dz * sp, r: c.r, gr: c.g, b: c.b, life: life * rand(0.6, 1.2), s: s * rand(0.6, 1.3), g, drag, grow, a });
    }
  }
  dust(p, n = 8, v = 3, color = '#f3dcc0') { for (let i = 0; i < n; i++) { const a = rand(0, TAU); col.set(color).convertLinearToSRGB(); this.solid.add({ x: p.x + Math.cos(a) * 0.2, y: 0.12, z: p.z + Math.sin(a) * 0.2, vx: Math.cos(a) * v * rand(0.4, 1), vy: rand(0.3, 1.4), vz: Math.sin(a) * v * rand(0.4, 1), r: col.r, gr: col.g, b: col.b, life: rand(0.3, 0.6), s: rand(0.25, 0.5), drag: 4, grow: 0.8, a: 0.75 }); } }
  // converge vers un point (charge d'énergie)
  gather(p, color, n = 3, r = 2) { for (let i = 0; i < n; i++) { col.set(color); const a = rand(0, TAU), b = rand(-1, 1), q = Math.sqrt(1 - b * b), life = rand(0.25, 0.45); this.glow.add({ x: p.x + q * Math.cos(a) * r, y: p.y + b * r, z: p.z + q * Math.sin(a) * r, vx: -q * Math.cos(a) * r / life, vy: -b * r / life, vz: -q * Math.sin(a) * r / life, r: col.r, gr: col.g, b: col.b, life, s: rand(0.18, 0.4) }); } }
  aura(p, color, h = 1.8, r = 0.5, n = 2, s = 0.45) { for (let i = 0; i < n; i++) { col.set(color); const a = rand(0, TAU); this.glow.add({ x: p.x + Math.cos(a) * r, y: p.y + rand(0, h * 0.5), z: p.z + Math.sin(a) * r, vx: 0, vy: rand(2, 5), vz: 0, r: col.r, gr: col.g, b: col.b, life: rand(0.25, 0.5), s: rand(0.6, 1.2) * s, a: 0.7 }); } }
  ring(p, color, r1, life = 0.4, o = {}) {
    const m = this.take('rings'); m.position.set(p.x, o.flat === false ? p.y : Math.max(0.06, o.y ?? 0.06), p.z); m.material.color.set(color);
    if (o.quat) m.quaternion.copy(o.quat); else m.rotation.set(-Math.PI / 2, 0, 0);
    this.live.push({ m, t: 0, life, f: (u, m) => { const e = 1 - (1 - u) ** 3; m.scale.setScalar((o.r0 || 0.3) + (r1 - (o.r0 || 0.3)) * e); m.material.opacity = (1 - u) * (o.a || 1); } });
  }
  ball(p, color, r1, life = 0.35, a = 0.8) { const m = this.take('balls'); m.position.copy(p); m.material.color.set(color); this.live.push({ m, t: 0, life, f: (u, m) => { m.scale.setScalar(r1 * (0.25 + 0.75 * (1 - (1 - u) ** 3))); m.material.opacity = a * (1 - u) ** 1.5; } }); }
  burst(p, size = 1.2, life = 0.22) { const m = this.take('bursts'); m.position.copy(p); m.material.rotation = rand(0, TAU); this.live.push({ m, t: 0, life, f: (u, m) => { m.scale.setScalar(size * (0.5 + Math.min(1, u * 5) * 0.6)); m.material.opacity = u < 0.55 ? 1 : (1 - u) / 0.45; } }); }
  slash(p, yaw, r, color, kind = 'h', dir = 1) {
    const m = this.take('arcs'); m.position.set(p.x, p.y, p.z); m.material.color.set(color); m.rotation.order = 'YXZ';
    if (kind === 'v') m.rotation.set(0, yaw - Math.PI / 2, 0); else m.rotation.set(-Math.PI / 2 + 0.12, yaw, 0);
    m.scale.set(r * (kind === 'v' ? 1 : dir), r, r);
    const z0 = kind === 'v' ? 0.5 : dir > 0 ? -Math.PI / 2 - 1.25 : 1.25 - Math.PI * 1.5, w = kind === 'v' ? -1.5 : 1.3 * dir;
    this.live.push({ m, t: 0, life: 0.2, f: (u, m) => { m.rotation.z = z0 + (u - 0.4) * w; m.material.opacity = (1 - u) * 0.95; } });
  }
  light(p, color, power = 60, life = 0.35) { const l = this.lights[this.idx.lights]; this.idx.lights ^= 1; l.position.set(p.x, Math.max(0.8, p.y), p.z); l.color.set(color); l.userData = { t: 0, life, power }; }
  debris(p, n, color = '#c69c78', v = 7) { for (let i = 0; i < n; i++) { const a = rand(0, TAU), s = rand(0.1, 0.32), k = this.di; this.di = (this.di + 1) % this.dn; Object.assign(this.deb[k], { x: p.x, y: 0.2, z: p.z, vx: Math.cos(a) * v * rand(0.2, 0.8), vy: v * rand(0.5, 1.2), vz: Math.sin(a) * v * rand(0.2, 0.8), s, life: rand(0.8, 1.4), rx: rand(0, 6), rz: rand(0, 6), w: rand(-9, 9) }); this.debM.setColorAt(k, col.set(color).multiplyScalar(rand(0.7, 1.15))); } this.debM.instanceColor.needsUpdate = true; }
  explosion(p, color, r = 2, big = false) {
    this.ball(p, '#ffffff', r * 0.4, 0.14, 0.8); this.ball(p, color, r * 0.85, 0.36, 0.5); this.ring(p, color, r * 1.8, 0.5); this.burst(p, r * 1.7, 0.25);
    this.spark(p, [color, '#ffffff', '#ffd23e'], big ? 46 : 22, { v: r * 5, s: 0.4, life: 0.55 }); this.spark(p, ['#fff2df', '#ffd9b0'], big ? 14 : 6, { v: r * 1.6, s: r * 0.45, life: 0.6, solid: true, grow: 0.8, a: 0.7 });
    this.onWave?.(p, big ? r * 1.25 : r * 0.7);
    this.light(p, color, big ? 80 : 45, 0.4); this.shake = Math.max(this.shake, big ? 0.55 : 0.25);
  }
  // colonne verticale (lave, téléportation, tentacule d'encre)
  column(p, color, r, h, life, core = '#ffffff') {
    const g = new THREE.Group(); g.position.set(p.x, 0, p.z);
    const ms = [[r, color, 0.62], [r * 0.55, core, 0.8]].map(([q, c, a]) => { const m = new THREE.Mesh(this.colG, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: a, side: THREE.DoubleSide, depthWrite: false })); m.userData = { q, a }; g.add(m); return m; });
    this.scene.add(g);
    this.live.push({ m: g, t: 0, life, own: true, f: u => { const up = Math.min(1, u * 6), f = 1 - Math.max(0, (u - 0.6) / 0.4); for (const m of ms) { const { q, a } = m.userData; m.scale.set(q * f * (1 + Math.sin(u * 60) * 0.07), h * up, q * f * (1 + Math.cos(u * 60) * 0.07)); m.material.opacity = a * f; } } });
  }
  update(dt, scale) {
    this.glow.mat.uniforms.scale.value = this.solid.mat.uniforms.scale.value = scale; this.glow.update(dt); this.solid.update(dt);
    this.live = this.live.filter(l => { l.t += dt; const u = l.t / l.life; if (u >= 1) { if (l.own) { this.scene.remove(l.m); l.m.children.forEach(c => c.material.dispose()); } else l.m.visible = false; return false; } l.f(u, l.m); return true; });
    for (const l of this.lights) { const d = l.userData; if (!d.life) continue; d.t += dt; l.intensity = Math.max(0, 1 - d.t / d.life) * d.power; }
    const m4 = this._m || (this._m = new THREE.Matrix4()), q = this._q || (this._q = new THREE.Quaternion()), e = this._e || (this._e = new THREE.Euler()), sc = this._s || (this._s = new THREE.Vector3());
    for (let i = 0; i < this.dn; i++) { const d = this.deb[i]; if (d.life > 0) { d.life -= dt; d.vy -= 22 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; if (d.y < d.s / 2) { d.y = d.s / 2; d.vy *= -0.35; d.vx *= 0.6; d.vz *= 0.6; d.w *= 0.6; } d.rx += d.w * dt; d.rz += d.w * 0.7 * dt; } const s = d.life > 0 ? d.s * Math.min(1, d.life * 4) : 0; m4.compose(tmp.set(d.x || 0, d.y || -50, d.z || 0), q.setFromEuler(e.set(d.rx || 0, 0, d.rz || 0)), sc.setScalar(s)); this.debM.setMatrixAt(i, m4); }
    this.debM.instanceMatrix.needsUpdate = true;
    this.shake = Math.max(0, this.shake - dt * 1.6);
  }
}
