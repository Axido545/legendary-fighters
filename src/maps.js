// Les maps : le temple (arena.js) et cinq décors construits ici à partir d'une fiche.
import * as THREE from 'three';
import { buildArena, ARENA_R, floorCanvas } from './arena.js';
import { bone, part, finalize, toon, sph, cyl, cone, box, tor, lathe } from './models.js';
import { rand, TAU, pick } from './util.js';
import { gfx, cheapToon } from './gfx.js';

const R = ARENA_R + 1.2, PI = Math.PI, UP = new THREE.Vector3(0, 1, 0);
const raw = h => { const c = new THREE.Color(h).convertLinearToSRGB(); return new THREE.Vector3(c.r, c.g, c.b); };
const to = (x, y, z) => new THREE.Quaternion().setFromUnitVectors(UP, new THREE.Vector3(x, y, z).normalize());
const gem = r => new THREE.IcosahedronGeometry(r, 0);

// ---------- ciel ----------
function sky(S) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { lin: { value: 0 }, t: { value: 0 }, dim: { value: 1 }, c: { value: S.c.map(raw) }, sun: { value: new THREE.Vector3(...(S.sun || [0.35, 0.2, -1])).normalize() }, sunC: { value: raw(S.sunC || '#fff2bd') }, sunA: { value: S.sunC ? 1 : 0 }, cl: { value: raw(S.cloud || '#ffffff') }, clA: { value: S.cloud ? S.cloudA || 0.8 : 0 }, star: { value: S.star || 0 }, aur: { value: S.aurora || 0 } },
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform float t, dim, lin, sunA, clA, star, aur; uniform vec3 sun, sunC, cl, c[5];
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float fbm(vec2 p){ return n(p)*.5+n(p*2.1)*.27+n(p*4.3)*.15+n(p*8.7)*.08; }
      void main(){
        vec3 v = normalize(d); float y = v.y, a = atan(v.x, -v.z), s = dot(v, sun);
        vec3 k = mix(c[0], c[1], smoothstep(-.02,.14,y)); k = mix(k, c[2], smoothstep(.12,.28,y)); k = mix(k, c[3], smoothstep(.24,.55,y)); k = mix(k, c[4], smoothstep(.5,1.,y));
        vec2 g = vec2(a*28., y*34.), q = floor(g); float r = h(q); vec2 o = fract(g)-.5-(vec2(h(q+3.),h(q+7.))-.5)*.6;
        k += star*step(.80,r)*smoothstep(.11,.0,length(o))*(.6+.4*sin(t*2.+r*40.));
        float w = y-.17-sin(a*2.+t*.1)*.06-fbm(vec2(a*3.,t*.03))*.16;
        k += aur*mix(vec3(.15,.95,.6),vec3(.45,.35,1.),smoothstep(0.,.3,w))*smoothstep(0.,.02,w)*exp(-max(w,0.)*7.)*(.45+.55*n(vec2(a*26.,t*.2)))*.75;
        k += sunC*pow(max(s,0.),22.)*.18*sunA; k = mix(k, sunC, smoothstep(.9945,.9952,s)*sunA);
        float f = fbm(vec2(a*3.2+t*.012, y*13.)), b = smoothstep(.04,.14,y)*(1.-smoothstep(.36,.62,y));
        k += sunC*pow(max(s,0.),6.)*.12*sunA; k = mix(k, mix(cl*mix(vec3(.80,.82,.94), vec3(1.), smoothstep(.54,.68,f)), cl, .25), smoothstep(.49,.57,f)*b*clA);
        if (lin > .5) k = pow(max(k,0.), vec3(2.2)); gl_FragColor = vec4(k*dim, 1.);
      }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(230, 32, 20), mat); m.frustumCulled = false; m.renderOrder = -10; return m;
}
function tex(S, paint, rep) {
  let c; if (S) { c = document.createElement('canvas'); c.width = c.height = S; paint(c.getContext('2d'), S); } else c = floorCanvas(paint);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); } if (gfx.light) t.minFilter = THREE.LinearMipmapNearestFilter; else t.anisotropy = 8; return t;
}
const floorTex = paint => tex(0, (g, F) => { g.lineJoin = g.lineCap = 'round'; paint(g, F); });
const ring = (g, r, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); };
const disc = (g, x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const star = (g, n, a, b, col, rot = 0) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i < n * 2; i++) { const t = i / n * PI + rot - PI / 2, r = i % 2 ? b : a; g.lineTo(Math.cos(t) * r, Math.sin(t) * r); } g.closePath(); g.fill(); };
// dalles irrégulières en couronnes
function plates(g, F, rings, cols, line, lw) {
  for (const [o, i, n] of rings) for (let k = 0; k < n; k++) { const a = k / n * TAU, b = (k + 1) / n * TAU; g.fillStyle = pick(cols); g.strokeStyle = line; g.lineWidth = lw; g.beginPath(); g.arc(0, 0, o * F, a, b); g.arc(0, 0, i * F, b, a, true); g.closePath(); g.fill(); g.stroke(); }
}
// place des objets autour du plateau : hauts au fond, bas devant la caméra
function around(n, back, front) { for (let i = 0; i < n; i++) { const a = i / n * TAU, x = Math.sin(a) * (R - 0.4), z = Math.cos(a) * (R - 0.4); (z < -3.5 ? back : front)(x, z, a, i); } }

// ---------- objets ----------
function palm(b, x, y, z, s, lean = 0.3) {
  let px = x, py = y; for (let i = 0; i < 5; i++) { const k = lean * i * 0.28; part(b, cyl((0.15 - i * 0.014) * s, (0.19 - i * 0.014) * s, 0.95 * s, 7), i % 2 ? '#a8713f' : '#93602f', [px, py + 0.45 * s, z], [0, 0, -k]); px += Math.sin(k) * 0.86 * s; py += Math.cos(k) * 0.86 * s; }
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, dx = Math.sin(a), dz = Math.cos(a); for (const [r, h, l, d] of [[0.6, 0.18, 1.35, 0.12], [1.65, -0.18, 1.2, -0.75]]) part(b, cone(0.3 * s, l * s, 4), i % 2 ? '#2f9e58' : '#45b868', [px + dx * r * s, py + h * s, z + dz * r * s], to(dx, d, dz).multiply(new THREE.Quaternion().setFromAxisAngle(UP, 0)), [1, 1, 0.45]); }
  for (let i = 0; i < 3; i++) part(b, sph(0.17 * s, 8, 6), '#6b4023', [px + Math.sin(i * 2.1) * 0.24 * s, py - 0.12 * s, z + Math.cos(i * 2.1) * 0.24 * s]);
}
function pine(b, x, y, z, s) { part(b, cyl(0.14 * s, 0.2 * s, 0.8 * s, 6), '#5a3a34', [x, y + 0.3 * s, z]); for (let i = 0; i < 3; i++) { const r = (1.05 - i * 0.27) * s, yy = y + (1.15 + i * 0.75) * s; part(b, cone(r, 1.25 * s, 8), i % 2 ? '#2c7d78' : '#256a70', [x, yy, z]); part(b, cone(r * 0.66, 0.82 * s, 8), '#f4fbff', [x, yy + 0.24 * s, z]); } }
function lolly(b, x, y, z, s, c1, c2) { part(b, cyl(0.09 * s, 0.09 * s, 2.6 * s, 7), '#fffaf2', [x, y + 1.3 * s, z]); part(b, cyl(0.95 * s, 0.95 * s, 0.26 * s, 20), c1, [x, y + 3.2 * s, z], [PI / 2, 0, 0]); for (const r of [0.72, 0.42, 0.14]) part(b, tor(r * s, 0.1 * s), c2, [x, y + 3.2 * s, z + 0.12 * s]); }
function cane(b, x, y, z, s, c = '#e8344e', turn = 1) { for (let i = 0; i < 8; i++) part(b, cyl(0.17 * s, 0.17 * s, 0.42 * s, 9), i % 2 ? c : '#fffaf2', [x, y + (0.2 + i * 0.42) * s, z]); for (let i = 0; i < 6; i++) { const a = PI - (i + 0.5) / 6 * PI * 1.1; part(b, cyl(0.17 * s, 0.17 * s, 0.4 * s, 9), i % 2 ? c : '#fffaf2', [x + turn * (0.6 + Math.cos(a) * 0.6) * s, y + (3.36 + Math.sin(a) * 0.6) * s, z], [0, 0, turn * (a - PI)]); } }
function berg(b, x, y, z, s, seed) { part(b, gem(1), '#bfe9fb', [x, y, z], [0.3, seed, 0.2], [s * 1.2, s * 1.5, s]); part(b, gem(1), '#e9f8ff', [x + s * 0.6, y - s * 0.1, z + s * 0.3], [0, seed * 2, 0.4], [s * 0.8, s, s * 0.7]); part(b, gem(1), '#86c8ec', [x - s * 0.7, y - s * 0.2, z + s * 0.2], [0.5, seed, 0], [s * 0.7, s * 0.8, s * 0.7]); }
function cupcake(b, x, y, z, s, icing) { part(b, cyl(1.25 * s, 0.9 * s, 1.4 * s, 14), '#d98f55', [x, y + 0.7 * s, z]); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; part(b, box(0.1 * s, 1.36 * s, 0.1 * s, 0.02), '#b66a35', [x + Math.sin(a) * 1.08 * s, y + 0.7 * s, z + Math.cos(a) * 1.08 * s], [Math.cos(a) * 0.24, 0, -Math.sin(a) * 0.24]); } for (let i = 0; i < 4; i++) part(b, sph((1.4 - i * 0.33) * s, 14, 9), icing, [x, y + (1.55 + i * 0.55) * s, z], [0, 0, 0], [1, 0.5, 1]); part(b, sph(0.32 * s, 10, 8), '#e8243e', [x, y + 3.6 * s, z]); }
function boat(b, x, y, z, s, col) { part(b, box(3.2 * s, 0.7 * s, 1.1 * s, 0.25 * s), col, [x, y + 0.3 * s, z]); part(b, cyl(0.07 * s, 0.07 * s, 3.4 * s, 6), '#7a4a2a', [x, y + 2.2 * s, z]); part(b, cone(1.35 * s, 2.7 * s, 4), '#fffaf0', [x + 0.55 * s, y + 2.3 * s, z], [0, PI / 4, 0], [1, 1, 0.08]); }

// ---------- fiches des maps ----------
const MAP = {
  volcan: {
    n: 'Volcan en colère', fog: ['#a8332a', 45, 210], sky: { c: ['#ff9a3e', '#ee5a30', '#9c2c3c', '#48183c', '#1a0c26'], cloud: '#5a2338', cloudA: 0.85 }, tint: '#e6dadd',
    light: ['#ffd2b8', '#7a2f3a', 1.9, '#ffd9b0', 2.3, '#ff4a1e'], edge: ['#2f2128', '#ff7a1e', '#4a343c'], rock: '#3a2830',
    sea: { y: -7, c: ['#e8410e', '#ff8a1e', '#ffd04a'] }, dots: { c: '#ffb03e', s: 0.07, v: -1.1 },
    floor(g, F) {
      g.fillStyle = '#ff7a1e'; g.fillRect(-F, -F, F * 2, F * 2); plates(g, F, [[0.99, 0.84, 26], [0.83, 0.67, 22], [0.66, 0.5, 18], [0.49, 0.36, 12]], ['#5b434b', '#4e3a42', '#66505a', '#564048'], '#ff7a1e', 7);
      for (let i = 0; i < 46; i++) { const a = rand(0, TAU), r = rand(0.4, 0.95) * F; g.strokeStyle = 'rgba(255,170,70,.75)'; g.lineWidth = 3; g.beginPath(); g.moveTo(Math.cos(a) * r, Math.sin(a) * r); g.lineTo(Math.cos(a + 0.05) * (r + 22), Math.sin(a + 0.05) * (r + 22)); g.lineTo(Math.cos(a + 0.02) * (r + 44), Math.sin(a + 0.02) * (r + 44)); g.stroke(); }
      disc(g, 0, 0, 0.35 * F, '#7d1d14'); ring(g, 0.35 * F, 12, '#ffb23e'); star(g, 10, 0.31 * F, 0.17 * F, '#f2611c'); star(g, 10, 0.21 * F, 0.11 * F, '#ffc33e', 0.31); disc(g, 0, 0, 0.055 * F, '#7d1d14'); ring(g, 0.97 * F, 14, '#2a1b22');
    },
    near(b, gl) {
      around(22, (x, z, a, i) => { for (let k = 0; k < 3; k++) { const h = 1.4 + ((i * 7 + k * 5) % 6) * 0.55, dx = Math.sin(k * 2.1 + i) * 0.55, dz = Math.cos(k * 2.1 + i) * 0.55; part(b, cyl(0.42, 0.46, h, 6), k % 2 ? '#4a3740' : '#5e4852', [x + dx, h / 2 - 0.1, z + dz]); if ((i + k) % 3 === 0) gl(cyl(0.3, 0.36, 0.1, 6), '#ffa02e', [x + dx, h - 0.04, z + dz]); } },
        (x, z, a, i) => { part(b, gem(0.42), '#4a3740', [x, 0.12, z], [a, i, 0]); if (i % 2) gl(gem(0.16), '#ff8a1e', [x, 0.5, z], [i, 0, 0]); });
    },
    far(b, gl) {
      const vol = (x, y, z, r, h) => { part(b, lathe([[r, 0], [r * 0.72, h * 0.22], [r * 0.45, h * 0.55], [r * 0.24, h * 0.92], [r * 0.22, h], [r * 0.15, h * 0.94]], 16), '#4b3440', [x, y, z]); gl(cyl(r * 0.2, r * 0.2, h * 0.02, 14), '#ffb02e', [x, y + h * 0.96, z]); for (let i = 0; i < 5; i++) { const a = -0.9 + i * 0.45, dx = Math.sin(a), dz = Math.cos(a); gl(cyl(r * 0.018, r * 0.045, Math.hypot(r * 0.46, h * 0.7), 6), i % 2 ? '#ff6a1a' : '#ff9a2a', [x + dx * r * 0.47, y + h * 0.58, z + dz * r * 0.47], to(-dx * 0.46 * r, 0.7 * h, -dz * 0.46 * r)); } for (let i = 0; i < 7; i++) part(b, sph(r * (0.16 + i * 0.05), 9, 7), i % 2 ? '#6b4550' : '#7d5058', [x + Math.sin(i * 1.7) * r * 0.12 + i * r * 0.06, y + h * (1.06 + i * 0.1), z]); };
      vol(5, -9, -92, 40, 31); vol(-88, -9, -70, 30, 34); vol(92, -9, -54, 28, 30); vol(-70, -9, 72, 28, 32); vol(74, -9, 78, 28, 30);
      for (let i = 0; i < 40; i++) { const a = rand(0, TAU), d = rand(26, 80), h = rand(4, 13); part(b, cone(rand(1.4, 3.4), h, 6), pick(['#4a323c', '#5a3e48', '#3c2832']), [Math.sin(a) * d, h / 2 - 8, Math.cos(a) * d], [rand(-0.15, 0.15), 0, rand(-0.15, 0.15)]); }
    },
  },
  banquise: {
    n: 'Banquise des aurores', fog: ['#7fb4e0', 50, 220], sky: { c: ['#a9dcf2', '#5c9fdc', '#3a5fb4', '#1d2c78', '#0a103e'], star: 1, aurora: 1 }, tint: '#e4ecf6',
    light: ['#dff2ff', '#7f8fd0', 2.1, '#ffffff', 2.2, '#5fd8ff'], edge: ['#7cc4ea', '#f4fcff', '#a9def5'], rock: '#7fbfe4',
    sea: { y: -4, c: ['#23609e', '#2f77b4', '#8fd0ee'] }, dots: { c: '#ffffff', s: 0.07, v: 1.3 },
    floor(g, F) {
      const q = g.createRadialGradient(0, 0, 0, 0, 0, F); q.addColorStop(0, '#e6f7ff'); q.addColorStop(1, '#a9d8ef'); g.fillStyle = q; g.fillRect(-F, -F, F * 2, F * 2);
      for (let i = 0; i < 70; i++) { let a = rand(0, TAU), r = rand(0.36, 0.95) * F, x = Math.cos(a) * r, y = Math.sin(a) * r; g.strokeStyle = i % 3 ? 'rgba(255,255,255,.85)' : 'rgba(86,158,206,.6)'; g.lineWidth = rand(2, 6); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { a += rand(-0.9, 0.9); x += Math.cos(a) * 34; y += Math.sin(a) * 34; g.lineTo(x, y); } g.stroke(); }
      for (let i = 0; i < 30; i++) { const a = rand(0, TAU), r = rand(0.7, 0.97) * F; disc(g, Math.cos(a) * r, Math.sin(a) * r, rand(14, 40), 'rgba(255,255,255,.7)'); }
      ring(g, 0.62 * F, 16, '#4f9bd6'); ring(g, 0.59 * F, 5, '#ffffff'); disc(g, 0, 0, 0.35 * F, '#3f86cc'); ring(g, 0.35 * F, 10, '#ffffff');
      g.strokeStyle = '#ffffff'; g.lineWidth = 13; for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -0.29 * F); for (const [y, l] of [[0.13, 0.07], [0.21, 0.06]]) { g.moveTo(0, -y * F); g.lineTo(l * F, -(y + l * 0.8) * F); g.moveTo(0, -y * F); g.lineTo(-l * F, -(y + l * 0.8) * F); } g.stroke(); g.restore(); }
    },
    near(b, gl) {
      around(20, (x, z, a, i) => { const h = i % 2 ? 3.4 : 2.2; for (const [k, dx, s] of [[1, 0, 1], [0.66, 0.55, 0.8], [0.5, -0.5, 0.7]]) part(b, cone(0.42 * s, h * k, 5), k === 1 ? '#a5e0fa' : '#dcf5ff', [x + dx, h * k / 2 - 0.1, z + dx * 0.4], [0, i, -dx * 0.35]); if (i % 4 === 1) gl(gem(0.2), '#bff6ff', [x, h + 0.35, z]); },
        (x, z, a, i) => part(b, sph(0.5, 10, 7), i % 2 ? '#ffffff' : '#e4f5ff', [x, 0.02, z], [0, 0, 0], [1.2, 0.62, 1.2]));
      pine(b, -13.4, -0.1, -8.4, 1.5); pine(b, 13.6, -0.1, -8.2, 1.7); pine(b, 11.6, -0.1, -10.6, 1.1);
    },
    far(b, gl) {
      part(b, cyl(17, 14, 5, 20), '#eaf7ff', [0, -2.6, -37]); // îlot et igloo
      part(b, sph(6, 18, 12), '#d5effc', [0, -0.2, -37], [0, 0, 0], [1, 0.86, 1]); for (const [y, r] of [[1.2, 5.92], [2.7, 5.35], [4, 4.2]]) part(b, tor(r, 0.1, TAU, 30), '#8cc6e6', [0, y, -37], [PI / 2, 0, 0]);
      part(b, cyl(2, 2, 3.4, 14), '#c2e6f7', [0, 0.6, -31], [PI / 2, 0, 0]); part(b, tor(1.9, 0.34, TAU, 16), '#ffffff', [0, 0.6, -29.3]); gl(cyl(1.6, 1.6, 0.1, 14), '#ffc861', [0, 0.6, -29.2], [PI / 2, 0, 0]);
      for (const [x, z, s] of [[-11, -33, 2.6], [11, -34, 2.9], [-8, -43, 3.2], [13.5, -40, 2.4], [8, -45, 3]]) pine(b, x, -0.2, z, s);
      for (let i = 0; i < 22; i++) { const a = i / 22 * TAU + rand(-0.1, 0.1), d = rand(34, 72); if (Math.cos(a) < -0.85 && d < 58) continue; berg(b, Math.sin(a) * d, -3.6, Math.cos(a) * d, rand(2.4, 6), i); }
      for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, h = rand(34, 64); part(b, cone(rand(20, 32), h, 6), pick(['#5d8fc6', '#6fa0d2', '#4f80ba']), [Math.sin(a) * 160, h / 2 - 12, Math.cos(a) * 160], [0, i, 0]); part(b, cone(10, h * 0.36, 6), '#f4fbff', [Math.sin(a) * 158, h * 0.83 - 11.4, Math.cos(a) * 158], [0, i, 0]); }
    },
  },
  plage: {
    n: 'Plage des cocotiers', fog: ['#c9f0f2', 60, 230], sky: { c: ['#fff0c4', '#a5e6f2', '#58c0f0', '#2c92e2', '#1764c0'], sunC: '#fffbe0', sun: [0.42, 0.42, -1], cloud: '#ffffff', cloudA: 0.95 }, tint: '#f2ece0',
    light: ['#ffffff', '#d8b98a', 2.2, '#fff4d8', 2.6, '#ffd08a'], edge: ['#e9c987', '#fff3d2', '#d9b26c'], rock: '#c99a5c',
    sea: { y: -1.7, c: ['#1fb6c4', '#3fd0d2', '#d8fbf6'] }, dots: { c: '#ffffff', s: 0.045, v: 0.4 },
    floor(g, F) {
      g.fillStyle = '#f2d79c'; g.fillRect(-F, -F, F * 2, F * 2); for (let i = 0; i < 2600; i++) { const a = rand(0, TAU), r = Math.sqrt(Math.random()) * F; g.fillStyle = pick(['#e3c07c', '#fbe8ba', '#d9b26c']); g.fillRect(Math.cos(a) * r, Math.sin(a) * r, 4, 4); }
      for (let r = 0.42; r < 0.92; r += 0.05) { g.strokeStyle = 'rgba(196,150,86,.5)'; g.lineWidth = 6; g.beginPath(); for (let i = 0; i <= 120; i++) { const a = i / 120 * TAU, q = (r + Math.sin(a * 12) * 0.008) * F; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.stroke(); }
      for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + 0.2, r = (0.66 + (i % 3) * 0.1) * F; g.save(); g.translate(Math.cos(a) * r, Math.sin(a) * r); g.rotate(i); if (i % 2) star(g, 5, 26, 11, '#f0704a'); else { disc(g, 0, 0, 17, '#ffd9d9'); g.strokeStyle = '#e08f96'; g.lineWidth = 3; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(0, 14); g.lineTo(k * 6, -14); g.stroke(); } } g.restore(); }
      disc(g, 0, 0, 0.36 * F, '#1f9fc0'); ring(g, 0.36 * F, 14, '#ffffff'); star(g, 16, 0.31 * F, 0.22 * F, '#ffcf3e'); disc(g, 0, 0, 0.19 * F, '#ff9a3e'); disc(g, 0, 0, 0.15 * F, '#ffe07a'); ring(g, 0.975 * F, 24, '#fff3d2');
    },
    near(b, gl) {
      around(18, (x, z, a, i) => { if (i % 2) { part(b, cyl(0.11, 0.14, 2.7, 7), '#9a6534', [x, 1.35, z]); part(b, cyl(0.3, 0.18, 0.5, 8), '#6b4023', [x, 2.8, z]); gl(cone(0.24, 0.72, 7), '#ff9a2e', [x, 3.3, z]); gl(cone(0.13, 0.42, 6), '#fff0a0', [x, 3.25, z + 0.14]); } else part(b, gem(0.55), '#c9ab84', [x, 0.15, z], [i, a, 0], [1.2, 0.8, 1]); },
        (x, z, a, i) => part(b, gem(0.4), i % 2 ? '#d8bd96' : '#b99b76', [x, 0.06, z], [i, a, 0], [1.2, 0.75, 1]));
      palm(b, -13.2, -0.1, -8.8, 1.35, 0.5); palm(b, 13.3, -0.1, -8.6, 1.45, -0.5); palm(b, -10.6, -0.1, -11, 1.1, 0.25);
      part(b, cyl(0.07, 0.07, 3.2, 6), '#fffaf0', [9.4, 1.6, -11.6], [0, 0, 0.1]); for (let i = 0; i < 8; i++) { const g = new THREE.ConeGeometry(1.9, 0.75, 3, 1, false, i / 8 * TAU, TAU / 8); part(b, g, i % 2 ? '#fffaf0' : '#e8443e', [9.25, 3.2, -11.6], [0, 0, 0.1]); }
    },
    far(b, gl) {
      const isle = (x, z, r, n) => { part(b, sph(r, 18, 8), '#f2d79c', [x, -2.2, z], [0, 0, 0], [1, 0.16, 0.8]); part(b, sph(r * 0.6, 14, 8), '#4fb56a', [x, -1.6, z - r * 0.1], [0, 0, 0], [1, 0.36, 0.8]); for (let i = 0; i < n; i++) palm(b, x + Math.sin(i * 2.4) * r * 0.45, -0.7, z + Math.cos(i * 2.4) * r * 0.3, 1.7 + (i % 3) * 0.35, Math.sin(i * 2.4) * 0.5); };
      isle(-4, -42, 15, 5); isle(-46, -36, 13, 4); isle(44, -46, 14, 4); isle(-40, 40, 13, 3); isle(48, 34, 13, 3);
      for (let i = 0; i < 6; i++) part(b, cyl(1.9 - i * 0.2, 2.1 - i * 0.2, 2, 14), i % 2 ? '#fffaf0' : '#e0403a', [4, 0.8 + i * 2, -43]); part(b, cyl(1.1, 1.1, 1.2, 12), '#fffaf0', [4, 13.2, -43]); gl(cyl(0.85, 0.85, 0.8, 10), '#ffe06a', [4, 13.2, -42.7]); part(b, cone(1.4, 1.3, 12), '#e0403a', [4, 14.4, -43]);
      boat(b, 17, -1.7, -30, 1.5, '#e8553e'); boat(b, -20, -1.7, -34, 1.3, '#2f7fd0'); boat(b, 34, -1.7, -22, 1.2, '#f0b53a');
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, h = rand(14, 26); part(b, sph(rand(22, 34), 14, 8), pick(['#7cc8c4', '#8fd2cc', '#6fbcc0']), [Math.sin(a) * 170, -4, Math.cos(a) * 170], [0, 0, 0], [1, h / 34, 0.6]); }
    },
  },
  espace: {
    n: 'Base lunaire', fog: ['#120a30', 90, 420], sky: { c: ['#3a1f78', '#241456', '#160c3e', '#0c0728', '#060416'], star: 1.5, cloud: '#6a2f9c', cloudA: 0.42 }, tint: '#e2e0ee',
    light: ['#e4e0ff', '#5a4aa0', 2.0, '#ffffff', 2.4, '#7a5cff'], edge: ['#2f3158', '#4fe0ff', '#8a8aa6'], rock: '#6f6f90',
    dots: { c: '#bfe8ff', s: 0.045, v: -0.25 },
    floor(g, F) {
      g.fillStyle = '#b4b4c8'; g.fillRect(-F, -F, F * 2, F * 2); for (let i = 0; i < 1500; i++) { const a = rand(0, TAU), r = Math.sqrt(Math.random()) * F; g.fillStyle = pick(['#a3a3ba', '#c5c5d6', '#9898b0']); g.fillRect(Math.cos(a) * r, Math.sin(a) * r, 5, 5); }
      for (let i = 0; i < 26; i++) { const a = i * 2.4, r = (0.42 + (i * 0.37 % 1) * 0.48) * F, s = 14 + (i * 13) % 34, x = Math.cos(a) * r, y = Math.sin(a) * r; disc(g, x, y, s, '#d3d3e2'); disc(g, x + 3, y + 3, s * 0.82, '#8888a2'); disc(g, x + 5, y + 5, s * 0.62, '#9c9cb4'); }
      ring(g, 0.96 * F, 26, '#2f3158'); ring(g, 0.96 * F, 6, '#4fe0ff'); disc(g, 0, 0, 0.36 * F, '#23264e'); ring(g, 0.36 * F, 10, '#4fe0ff'); ring(g, 0.3 * F, 4, '#4fe0ff');
      for (let i = 0; i < 24; i++) { g.save(); g.rotate(i / 24 * TAU); g.fillStyle = i % 6 ? '#4fe0ff' : '#ffd23e'; g.fillRect(-3, -0.345 * F, 6, i % 6 ? 14 : 24); g.restore(); } star(g, 5, 0.25 * F, 0.105 * F, '#ffd23e'); star(g, 5, 0.17 * F, 0.072 * F, '#fff2b0');
    },
    near(b, gl) {
      around(18, (x, z, a, i) => { if (i % 2) { part(b, cyl(0.34, 0.5, 0.5, 8), '#4a4d7a', [x, 0.25, z]); part(b, cyl(0.12, 0.16, 3.8, 8), '#e8e8f4', [x, 2.2, z]); gl(sph(0.3, 10, 8), i % 4 === 1 ? '#4fe0ff' : '#ff5cc8', [x, 4.3, z]); gl(tor(0.2, 0.045), '#ffffff', [x, 1.5, z], [PI / 2, 0, 0]); } else part(b, gem(0.6), '#8f8fac', [x, 0.2, z], [i, a, 0], [1.2, 0.9, 1]); },
        (x, z, a, i) => { part(b, cyl(0.24, 0.34, 0.4, 8), '#4a4d7a', [x, 0.2, z]); gl(sph(0.15, 8, 6), i % 2 ? '#4fe0ff' : '#ffd23e', [x, 0.46, z]); });
      part(b, cyl(0.05, 0.05, 3, 6), '#e8e8f4', [-9.8, 1.5, -11.2]); part(b, box(1.5, 0.95, 0.05, 0.02), '#ff7a3e', [-9.05, 2.5, -11.2]); part(b, cyl(0.24, 0.24, 0.06, 5), '#ffe06a', [-9.05, 2.5, -11.16], [PI / 2, 0, 0]);
    },
    far(b, gl) {
      const stone = (x, y, z, r, i) => part(b, gem(r), pick(['#77779a', '#8a8aac', '#666688']), [x, y, z], [i, i * 2, 0], [1.2, 0.8, 1]);
      part(b, cyl(17, 6, 7, 16), '#8686a4', [0, -4, -40]); // îlot de la fusée
      part(b, lathe([[0, 13], [0.9, 11.4], [1.9, 8.6], [2.1, 5.5], [1.5, 2.2], [1.1, 1.6], [0, 1.6]], 16), '#f4f4fb', [0, 0, -38]); part(b, lathe([[0, 13.1], [0.92, 11.45], [1.5, 10], [0, 9.9]], 16), '#e8384e', [0, 0, -38]); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + 0.6; part(b, box(0.3, 3, 1.9, 0.1), '#e8384e', [Math.sin(a) * 2.1, 2, -38 + Math.cos(a) * 2.1], [0, a, 0]); } part(b, tor(0.85, 0.2), '#4a4d7a', [0, 7.4, -36]); gl(cyl(0.75, 0.75, 0.1, 14), '#6fe6ff', [0, 7.4, -36], [PI / 2, 0, 0]);
      for (const [x, z, s] of [[-9, -36, 3.2], [9, -38, 3.8]]) { part(b, sph(s, 16, 10), '#e4e4f0', [x, -0.4, z], [0, 0, 0], [1, 0.8, 1]); part(b, tor(s, 0.2, TAU, 20), '#4a4d7a', [x, 0, z], [PI / 2, 0, 0]); for (const k of [-0.5, 0, 0.5]) gl(box(s * 0.26, s * 0.26, 0.12, 0.04), '#ffd76a', [x + k * s, s * 0.3, z + s * 0.9]); }
      part(b, sph(27, 26, 18), '#ff9a6a', [-78, 46, -120]); for (const [y, r] of [[52, 26.4], [44, 27.1], [38, 25.9]]) part(b, tor(r - 0.6, 1.5, TAU, 40), '#e8744e', [-78, y, -120], [PI / 2, 0, 0]); for (const [r, c] of [[38, '#ffe0a8'], [44, '#e8b0ff'], [49, '#ffe0a8']]) part(b, tor(r, 1.9, TAU, 60), c, [-78, 46, -120], [PI / 2 - 0.35, 0.3, 0], [1, 1, 0.16]);
      part(b, sph(17, 24, 16), '#3f8fe8', [74, 40, -110]); for (const [x, y, z, r] of [[66, 47, -98, 7], [80, 36, -95.5, 6], [70, 32, -97, 4.6]]) part(b, sph(r, 10, 8), '#4fc47a', [x, y, z], [0, 0, 0], [1, 0.8, 0.5]); part(b, sph(12, 18, 12), '#5fd0b0', [90, 58, 70]); part(b, sph(16, 18, 12), '#b06ae8', [-90, 44, 76]);
      for (let i = 0; i < 34; i++) { const a = rand(0, TAU), d = rand(30, 100); stone(Math.sin(a) * d, rand(-22, 26), Math.cos(a) * d - 4, rand(1.2, 4.2), i); }
      part(b, sph(4, 18, 8), '#c8c8e0', [24, 17, -52], [0, 0, 0.12], [1, 0.26, 1]); part(b, sph(1.9, 14, 10), '#7ff0d0', [23.9, 18, -52]); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; gl(sph(0.34, 7, 5), i % 2 ? '#ffe23e' : '#ff5cc8', [24 + Math.sin(a) * 3.2, 16.4, -52 + Math.cos(a) * 3.2]); }
    },
  },
  bonbons: {
    n: 'Royaume des bonbons', fog: ['#ffd0e6', 50, 215], sky: { c: ['#fff0f4', '#ffcbe4', '#f0aef0', '#b49cf4', '#7f86ec'], cloud: '#ffffff', cloudA: 0.9, sunC: '#fffbe6', sun: [0.4, 0.34, -1] }, tint: '#efe4e8',
    light: ['#ffffff', '#e8a0d0', 2.15, '#fff2e2', 2.4, '#ff8fd0'], edge: ['#f27aae', '#fffaf2', '#c98650'], rock: '#a8663a',
    sea: { y: -6, c: ['#f59ac4', '#fbb8d6', '#fff0f6'] }, dots: { c: '#ffffff', s: 0.06, v: 0.7 },
    floor(g, F) {
      g.fillStyle = '#e0a468'; g.fillRect(-F, -F, F * 2, F * 2); plates(g, F, [[0.99, 0.8, 24], [0.8, 0.62, 20]], ['#e6ae74', '#dc9e60', '#ecb981'], '#b8743c', 6);
      for (let i = 0; i < 70; i++) { const a = rand(0, TAU), r = rand(0.65, 0.96) * F; g.save(); g.translate(Math.cos(a) * r, Math.sin(a) * r); g.rotate(rand(0, 6)); g.fillStyle = pick(['#ff5c9a', '#5fd0ff', '#ffe04a', '#7fe08a', '#ffffff']); g.fillRect(-13, -4, 26, 8); g.restore(); }
      for (let k = 0; k < 12; k++) { g.fillStyle = k % 2 ? '#fff6f8' : ['#ff7fb0', '#7fcff5', '#ffd45e'][(k / 2 | 0) % 3]; g.beginPath(); g.moveTo(0, 0); for (let i = 0; i <= 24; i++) { const u = i / 24, a = k / 12 * TAU + u * 1.5; g.lineTo(Math.cos(a) * u * 0.6 * F, Math.sin(a) * u * 0.6 * F); } for (let i = 24; i >= 0; i--) { const u = i / 24, a = (k + 1) / 12 * TAU + u * 1.5; g.lineTo(Math.cos(a) * u * 0.6 * F, Math.sin(a) * u * 0.6 * F); } g.fill(); }
      ring(g, 0.6 * F, 18, '#e0447e'); ring(g, 0.6 * F, 6, '#ffffff'); disc(g, 0, 0, 0.09 * F, '#e0447e'); ring(g, 0.975 * F, 26, '#fff6f8');
    },
    near(b) {
      const C = ['#ff6fa6', '#5fc8f5', '#ffd24a', '#7fdc8a', '#b98af5'];
      around(20, (x, z, a, i) => { if (i % 2) cane(b, x, -0.1, z, 0.95, i % 4 === 1 ? '#e8344e' : '#3fb58a', x > 0 ? -1 : 1); else part(b, sph(0.62, 12, 9), C[i % 5], [x, 0.1, z], [0, 0, 0], [1, 1.1, 1]); },
        (x, z, a, i) => part(b, sph(0.4, 10, 8), C[i % 5], [x, 0.05, z], [0, 0, 0], [1, 1.05, 1]));
      lolly(b, -13, -0.1, -9.2, 1.35, '#ff7fb0', '#fff6f8'); lolly(b, 13.2, -0.1, -9, 1.45, '#5fc8f5', '#fff6f8');
    },
    far(b) {
      part(b, cyl(17, 13, 6, 22), '#d99a5e', [0, -3.2, -38]); part(b, cyl(17.2, 17.2, 0.7, 26), '#fff0f6', [0, -0.1, -38]); // gâteau-château
      for (const [r, y, h, c] of [[7.5, 0.3, 3.6, '#ffb3d2'], [5.4, 3.9, 3.2, '#fff0f6'], [3.5, 7.1, 2.8, '#a8dcf8']]) { part(b, cyl(r, r, h, 24), c, [0, y + h / 2, -38]); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; part(b, sph(r * 0.13, 8, 6), '#ffffff', [Math.sin(a) * r, y + h, -38 + Math.cos(a) * r]); } } part(b, sph(1.3, 12, 9), '#e8243e', [0, 10.9, -38]);
      for (const s of [1, -1]) { part(b, cyl(1.7, 1.8, 9, 14), '#fff6f8', [s * 9.2, 4.4, -36]); for (let i = 0; i < 4; i++) part(b, tor(1.76, 0.24, TAU, 18), '#ff6fa6', [s * 9.2, 1.4 + i * 2.1, -36], [PI / 2, 0.16, 0]); part(b, cone(2.6, 4.4, 14), s > 0 ? '#8f7af0' : '#ff7fb0', [s * 9.2, 11, -36]); }
      for (const [x, z, s, c] of [[-38, -44, 6, '#ff9cc4'], [40, -48, 6.6, '#a8dcf8'], [-62, -8, 6, '#c9a8f8'], [62, -6, 6, '#ffe08a'], [-36, 48, 6, '#a8f0c0'], [40, 46, 6, '#ff9cc4']]) cupcake(b, x, -7, z, s, c);
      for (const [x, z, s, c] of [[-24, -34, 3.4, '#ffd24a'], [25, -34, 3.2, '#ff7fb0'], [-18, -56, 5, '#7fdc8a'], [22, -62, 5.4, '#b98af5'], [-54, -52, 5, '#5fc8f5'], [56, -30, 4.6, '#ff8a5c']]) lolly(b, x, -7, z, s, c, '#fff6f8');
      for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; part(b, sph(rand(24, 38), 14, 9), pick(['#f7a8d0', '#d9a8f0', '#a8c4f8', '#ffc9a8']), [Math.sin(a) * 160, -12, Math.cos(a) * 160], [0, 0, 0], [1, rand(0.7, 1.25), 0.7]); }
    },
  },
};
export const MAP_NAMES = { temple: 'Temple des lanternes', ...Object.fromEntries(Object.entries(MAP).map(([k, m]) => [k, m.n])) };

function build(world, T) {
  const root = new THREE.Group(); world.add(root); const A = { t: 0, dim: 1, root, fog: new THREE.Fog(...T.fog) }, mat = toon(), lampMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  A.sky = sky(T.sky); root.add(A.sky);
  const map = floorTex(T.floor), top = new THREE.Mesh(new THREE.CircleGeometry(R, 64), gfx.light ? cheapToon({ map, color: T.tint }) : new THREE.MeshToonMaterial({ map, color: T.tint })); top.rotation.x = -PI / 2; top.receiveShadow = true; root.add(top);
  const st = new THREE.Group(), b = bone(st), lg = new THREE.Group(), lb = bone(lg);
  part(b, cyl(R + 0.15, R + 0.15, 0.4, 64, true), T.edge[0], [0, -0.22, 0]); part(b, tor(R + 0.12, 0.13, TAU, 72), T.edge[1], [0, -0.02, 0], [PI / 2, 0, 0]); part(b, cyl(R + 0.1, R - 0.9, 1.5, 48, true), T.edge[2], [0, -1.15, 0]);
  { const g = new THREE.CylinderGeometry(R - 1, 1.2, 20, 22, 8, true), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getX(i), p.getZ(i)), k = 1 + 0.12 * Math.sin(a * 5 + p.getY(i)) + 0.08 * Math.sin(a * 9 - p.getY(i) * 0.7); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals(); part(b, g, T.rock, [0, -11.6, 0]); }
  T.near(b, (...a) => part(lb, ...a)); finalize(st, mat, false); finalize(lg, lampMat, false); root.add(st, lg);
  // tout le lointain : photographié une seule fois en mode léger
  const far = new THREE.Group(), fs = new THREE.Group(), fb = bone(fs), fl = new THREE.Group(), flb = bone(fl); T.far(fb, (...a) => part(flb, ...a)); finalize(fs, mat, false); finalize(fl, lampMat, false); far.add(fs, fl); root.add(far);
  for (const g of [st, lg, far]) g.traverse(o => { if (o.isMesh) o.castShadow = false; });
  if (T.sea) {
    const t = tex(256, (g, S) => { g.fillStyle = T.sea.c[0]; g.fillRect(0, 0, S, S); for (let i = 0; i < 26; i++) { const x = rand(20, S - 60), y = rand(12, S - 12), l = rand(20, 44); g.strokeStyle = T.sea.c[i % 4 ? 1 : 2]; g.lineWidth = i % 4 ? 7 : 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 9, x + l, y); g.stroke(); } }, 26);
    const s = A.sea = new THREE.Mesh(new THREE.CircleGeometry(225, 48), new THREE.MeshBasicMaterial({ map: t })); s.rotation.x = -PI / 2; s.position.y = T.sea.y; far.add(s);
  }
  const D = T.dots, PN = gfx.light ? 40 : 110; A.dots = new THREE.InstancedMesh(new THREE.CircleGeometry(D.s, 6), new THREE.MeshBasicMaterial({ color: D.c, side: THREE.DoubleSide }), PN); A.dots.frustumCulled = false; root.add(A.dots);
  const pt = Array.from({ length: PN }, () => ({ x: rand(-20, 20), y: rand(0, 11), z: rand(-16, 14), p: rand(0, 6), v: rand(0.6, 1.3) }));
  A.bake = renderer => {
    const rt = new THREE.WebGLCubeRenderTarget(1024, { colorSpace: THREE.SRGBColorSpace, generateMipmaps: false }), cam = new THREE.CubeCamera(0.5, 400, rt), sc = new THREE.Scene(); cam.position.set(0, 3.5, 3); sc.fog = A.fog; A.sky.material.uniforms.lin.value = 1; sc.add(A.sky, far, cam); cam.updateMatrixWorld(true); cam.update(renderer, sc); A.bg = rt.texture;
    sc.traverse(o => { if (o.isMesh) { o.geometry.dispose(); } });
  };
  const [hs, hg, hi, sc, si, rc] = T.light; A.hemi = new THREE.HemisphereLight(hs, hg, hi); A.sun = new THREE.DirectionalLight(sc, si); A.sun.position.set(-9, 17, 11); A.sun.castShadow = true; A.sun.shadow.mapSize.set(2048, 2048);
  const q = A.sun.shadow.camera; q.left = q.bottom = -17; q.right = q.top = 17; q.near = 2; q.far = 48; A.sun.shadow.bias = -0.0006; A.sun.shadow.normalBias = 0.07;
  A.rim = new THREE.DirectionalLight(rc, 1.1); A.rim.position.set(7, 6, -18); A.warm = new THREE.PointLight(rc, 24, 22, 1.6); A.warm.position.set(0, 4.6, -11); if (!gfx.light) root.add(A.hemi, A.sun, A.rim, A.warm);
  const m4 = new THREE.Matrix4(), e = new THREE.Euler(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), qt = new THREE.Quaternion();
  A.update = (dt, dimTo) => {
    A.t += dt; const t = A.t; A.dim += (dimTo - A.dim) * Math.min(1, dt * 9); const d = A.dim, u = A.sky.material.uniforms; u.t.value = t; u.dim.value = 0.25 + 0.75 * d;
    A.hemi.intensity = hi * (0.3 + 0.7 * d); A.sun.intensity = si * (0.25 + 0.75 * d); A.rim.intensity = 1.1 * d; A.warm.intensity = 24 * d; gfx.dim.value = d; lampMat.color.setScalar(0.5 + 0.5 * d); if (gfx.light) world.backgroundIntensity = 0.25 + 0.75 * d;
    if (A.sea) { A.sea.material.map.offset.set(t * 0.012, t * 0.006); A.sea.material.color.setScalar(0.3 + 0.7 * d); }
    pt.forEach((p, i) => { p.y -= p.v * D.v * dt; p.x += Math.sin(t + p.p) * 0.6 * dt; if (p.y < 0.03) p.y = 11; else if (p.y > 11) p.y = 0.04; m4.compose(v.set(p.x, p.y, p.z), qt.setFromEuler(e.set(t + p.p, t * 0.8, p.p)), one); A.dots.setMatrixAt(i, m4); }); A.dots.instanceMatrix.needsUpdate = true;
  };
  return A;
}
export const buildMap = (world, key) => key === 'temple' ? buildArena(world) : build(world, MAP[key]);
