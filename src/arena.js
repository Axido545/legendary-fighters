// L'arène : plateau flottant, pics karstiques, temples, lanternes et ciel de fin d'après-midi.
import * as THREE from 'three';
import { bone, part, finalize, toon, sph, cyl, cone, box, tor, lathe } from './models.js';
import { rand, TAU } from './util.js';
import { gfx, cheapToon } from './gfx.js';

export const ARENA_R = 14;
// toile de sol : deux fois plus fine en beaux graphismes ; F reste 512 pour les dessins
export function floorCanvas(paint) {
  const k = gfx.light ? 1 : 2, S = 1024, c = document.createElement('canvas'); c.width = c.height = S * k; const g = c.getContext('2d'), F = S / 2; g.scale(k, k); g.translate(F, F); g.save(); paint(g, F); g.restore();
  for (let i = 0; i < 900; i++) { const a = rand(0, TAU), r = Math.sqrt(Math.random()) * F, l = rand(3, 26); g.strokeStyle = i % 2 ? 'rgba(255,255,255,.10)' : 'rgba(50,15,40,.09)'; g.lineWidth = rand(1, 3.4); g.beginPath(); g.arc(0, 0, r, a, a + l / (r + 20)); g.stroke(); }
  const light = (mode, stops, x = 0, y = 0, r = F) => { const q = g.createRadialGradient(x, y, 0, x, y, r); stops.forEach(([o, col]) => q.addColorStop(o, col)); g.globalCompositeOperation = mode; g.fillStyle = q; g.fillRect(-F, -F, S, S); g.globalCompositeOperation = 'source-over'; };
  light('multiply', [[0, '#ffffff'], [0.45, '#f6ecf0'], [0.8, '#d2bccb'], [0.95, '#a98ba6'], [1, '#8d6f90']]); light('soft-light', [[0, 'rgba(255,244,214,.32)'], [0.6, 'rgba(255,236,200,.1)'], [1, 'rgba(255,236,200,0)']], -F * 0.12, -F * 0.1, F * 0.8);
  return c;
}
const FOG = '#ffc59b';

function sky() {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { lin: { value: 0 }, t: { value: 0 }, dim: { value: 1 }, sun: { value: new THREE.Vector3(0.35, 0.2, -1).normalize() }, sunA: { value: 1 } },
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform float t, dim, lin; uniform vec3 sun;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float fbm(vec2 p){ return n(p)*.5+n(p*2.1)*.27+n(p*4.3)*.15+n(p*8.7)*.08; }
      void main(){
        vec3 v = normalize(d); float y = v.y;
        vec3 c = mix(vec3(1.,.80,.56), vec3(1.,.52,.44), smoothstep(-.02,.14,y));
        c = mix(c, vec3(.93,.45,.62), smoothstep(.12,.28,y));
        c = mix(c, vec3(.26,.52,.80), smoothstep(.24,.55,y));
        c = mix(c, vec3(.07,.20,.50), smoothstep(.5,1.,y));
        float s = dot(v, sun);
        c += vec3(1.,.6,.25)*(pow(max(s,0.),22.)*.24+pow(max(s,0.),6.)*.12);
        c = mix(c, vec3(1.,.95,.74), smoothstep(.9945,.9952,s));
        c += vec3(1.,.8,.4)*smoothstep(.984,.9925,s)*.16;
        float a = atan(v.x, -v.z);
        float cl = fbm(vec2(a*3.2 + t*.012, y*13.)) ;
        float band = smoothstep(.04,.14,y)*(1.-smoothstep(.36,.62,y));
        float m = smoothstep(.50,.56,cl)*band;
        c = mix(c, mix(vec3(1.,.74,.62), vec3(1.,.95,.84), smoothstep(.56,.68,cl)), m*.8);
        if (lin > .5) c = pow(c, vec3(2.2)); gl_FragColor = vec4(c*dim, 1.);
      }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(230, 32, 20), mat);
  m.frustumCulled = false; m.renderOrder = -10;
  return m;
}

function floorTexture() {
  const S = 1024, c = floorCanvas((g, R) => {
  g.fillStyle = '#d9b48c'; g.fillRect(-R, -R, S, S);
  const cols = ['#e3c19a', '#d8b18a', '#dcb893', '#cfa67f', '#e6c8a4'];
  const rings = [[0.98, 0.82, 40], [0.82, 0.67, 32], [0.67, 0.52, 26], [0.5, 0.36, 18]];
  for (const [o, i, n] of rings) for (let k = 0; k < n; k++) {
    const a = k / n * TAU, b = (k + 1) / n * TAU;
    g.fillStyle = cols[(Math.random() * 5) | 0]; g.strokeStyle = '#8d6248'; g.lineWidth = 4;
    g.beginPath(); g.arc(0, 0, o * R, a, b); g.arc(0, 0, i * R, b, a, true); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = 'rgba(255,240,215,.5)'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, o * R - 6, a + 0.02, b - 0.02); g.stroke();
  }
  // anneau rouge laqué et frise dorée
  const ring = (r, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r * R, 0, TAU); g.stroke(); };
  ring(0.51, 26, '#b3302a'); ring(0.533, 6, '#f2b632'); ring(0.487, 6, '#f2b632'); ring(0.975, 22, '#b3302a'); ring(0.95, 6, '#f2b632');
  g.strokeStyle = '#ffd777'; g.lineWidth = 4;
  for (let k = 0; k < 36; k++) { g.save(); g.rotate(k / 36 * TAU); g.translate(0.51 * R, 0); g.strokeRect(-7, -13, 14, 16); g.strokeRect(-3, -7, 7, 8); g.restore(); }
  // rosace centrale
  g.fillStyle = '#a92d29'; g.beginPath(); g.arc(0, 0, 0.34 * R, 0, TAU); g.fill();
  ring(0.34, 8, '#f2b632');
  g.strokeStyle = '#f7c64f'; g.lineWidth = 7;
  for (let k = 0; k < 12; k++) { // volutes de nuages
    g.save(); g.rotate(k / 12 * TAU); g.translate(0.235 * R, 0);
    g.beginPath(); g.arc(0, 0, 27, 0.4, 5.4); g.arc(6, 5, 14, 5.4, 1.6, true); g.stroke(); g.restore();
  }
  g.fillStyle = '#f2b632';
  for (let k = 0; k < 8; k++) { g.save(); g.rotate(k / 8 * TAU); g.beginPath(); g.moveTo(0, -0.045 * R); g.lineTo(0.15 * R, 0); g.lineTo(0, 0.045 * R); g.fill(); g.restore(); }
  g.fillStyle = '#a92d29'; g.beginPath(); g.arc(0, 0, 0.055 * R, 0, TAU); g.fill();
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (gfx.light) t.minFilter = THREE.LinearMipmapNearestFilter; else t.anisotropy = 8;
  return t;
}

// toit chinois à pans courbes et coins relevés
function roof(b, w, h, y, color, p = [0, 0, 0]) {
  const g = lathe([[w * 1.0, 0.16 * h], [w * 0.98, 0.08 * h], [w * 0.78, 0.12 * h], [w * 0.52, 0.36 * h], [w * 0.3, 0.72 * h], [w * 0.2, h], [0, h]], 4);
  // relève les coins
  const a = g.attributes.position;
  part(b, g, color, [p[0], p[1] + y, p[2]], [0, Math.PI / 4, 0]);
  for (let i = 0; i < 4; i++) {
    const an = i * Math.PI / 2 + Math.PI / 4, x = Math.sin(an), z = Math.cos(an);
    part(b, cone(0.05 * w, 0.36 * w, 5), '#f2b632', [p[0] + x * w * 1.02, p[1] + y + 0.26 * h, p[2] + z * w * 1.02], new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(x, 1.1, z).normalize()));
  }
}
function pagoda(b, x, y, z, s, levels, jade = '#1f8f7d') {
  part(b, box(4.4 * s, 0.5 * s, 4.4 * s, 0.05), '#e8d3b0', [x, y + 0.25 * s, z]);
  let yy = y + 0.5 * s, w = 1.55 * s;
  for (let i = 0; i < levels; i++) {
    const h = 1.5 * s * (1 - i * 0.07);
    part(b, box(w * 1.7, h, w * 1.7, 0.04), '#c43a2e', [x, yy + h / 2, z]);
    for (const a of [-1, 1]) for (const c of [-1, 1]) part(b, cyl(0.1 * s, 0.1 * s, h, 6), '#8f221d', [x + a * w * 0.98, yy + h / 2, z + c * w * 0.98]);
    part(b, box(w * 0.6, h * 0.7, w * 1.74, 0.03), '#ffd98a', [x, yy + h * 0.42, z]); part(b, box(w * 1.74, h * 0.45, w * 0.6, 0.03), '#ffd98a', [x, yy + h * 0.5, z]);
    part(b, box(w * 2.1, 0.12 * s, w * 2.1, 0.03), '#f2b632', [x, yy + h, z]);
    roof(b, w * 1.75, 0.95 * s, yy + h, jade, [x, 0, z]);
    yy += h + 0.72 * s; w *= 0.8;
  }
  part(b, cyl(0.06 * s, 0.1 * s, 1.0 * s, 6), '#f2b632', [x, yy + 0.4 * s, z]); part(b, sph(0.2 * s, 8, 6), '#f2b632', [x, yy + 0.6 * s, z]);
}
function karst(b, x, y0, z, r, h, seed) {
  const g = new THREE.CylinderGeometry(r * 0.5, r, h, 11, 9), p = g.attributes.position, c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const u = (p.getY(i) + h / 2) / h, a = Math.atan2(p.getX(i), p.getZ(i));
    const k = 1 + 0.18 * Math.sin(a * 3 + seed + u * 5) + 0.12 * Math.sin(a * 5 - seed * 2 + u * 11);
    p.setX(i, p.getX(i) * k + Math.sin(u * 3 + seed) * r * 0.12); p.setZ(i, p.getZ(i) * k);
  }
  g.computeVertexNormals();
  part(b, g, c.setHSL(0.56 - 0.03 * Math.sin(seed), 0.28, 0.5 + 0.07 * Math.sin(seed * 3)).getStyle(), [x, y0 + h / 2, z]);
  for (let i = 0; i < 5; i++) part(b, sph(r * rand(0.3, 0.46), 9, 7), i % 2 ? '#3fa07a' : '#2f8a70', [x + rand(-0.35, 0.35) * r + Math.sin(3 + seed) * r * 0.12, y0 + h + rand(-0.05, 0.12) * r, z + rand(-0.3, 0.3) * r], [0, 0, 0], [1, 0.62, 1]);
  for (let i = 0; i < 4; i++) { const u = rand(0.4, 0.85), a = rand(0, TAU), rr = r * (1 - u * 0.5); part(b, sph(r * 0.2, 7, 5), '#3fa07a', [x + Math.sin(a) * rr, y0 + h * u, z + Math.cos(a) * rr], [0, 0, 0], [1, 0.5, 1]); }
}
function cherry(b, x, y, z, s) {
  part(b, cyl(0.12 * s, 0.24 * s, 1.5 * s, 7), '#5b3140', [x, y + 0.7 * s, z], [0, 0, 0.14]);
  part(b, cyl(0.07 * s, 0.12 * s, 1.1 * s, 6), '#5b3140', [x + 0.25 * s, y + 1.7 * s, z], [0.1, 0, -0.75]);
  part(b, cyl(0.07 * s, 0.12 * s, 1.0 * s, 6), '#5b3140', [x - 0.45 * s, y + 1.65 * s, z], [0, 0.4, 0.7]);
  for (const [a, c, d, r, k] of [[0, 2.35, 0, 0.85, 0], [0.85, 2.1, 0.1, 0.62, 1], [-0.95, 2.05, 0.15, 0.64, 1], [0.3, 2.0, 0.65, 0.55, 2], [-0.3, 2.15, -0.6, 0.6, 2], [0.45, 2.75, -0.1, 0.5, 1]])
    part(b, sph(r * s, 10, 8), ['#ff9fc0', '#ff86ae', '#ffb9d0'][k], [x + a * s, y + c * s, z + d * s], [0, 0, 0], [1, 0.74, 1]);
}
function lanternMesh(b, gl, x, y, z, s, glows) {
  gl(sph(0.3 * s, 12, 9), '#ff4a2e', [x, y, z], [0, 0, 0], [1, 0.84, 1]);
  gl(sph(0.2 * s, 8, 6), '#ffb04a', [x, y - 0.06 * s, z], [0, 0, 0], [1.2, 0.8, 1.2]);
  for (const k of [0.24, -0.24]) part(b, cyl(0.14 * s, 0.14 * s, 0.07 * s, 10), '#f2b632', [x, y + k * s, z]);
  part(b, cyl(0.012 * s, 0.05 * s, 0.32 * s, 6), '#f2b632', [x, y - 0.42 * s, z]);
  glows.push([x, y, z, s]);
}

export function buildArena(scene) {
  const root = new THREE.Group(), A = { t: 0, root, fog: new THREE.Fog(FOG, 45, 200) }, mat = toon(); scene.add(root);
  A.sky = sky(); root.add(A.sky);

  // ---- plateau
  const top = new THREE.Mesh(new THREE.CircleGeometry(ARENA_R + 1.2, 64), gfx.light ? cheapToon({ map: floorTexture(), color: '#e9dcd6' }) : new THREE.MeshToonMaterial({ map: floorTexture(), color: '#dccac4' }));
  top.rotation.x = -Math.PI / 2; top.receiveShadow = true; root.add(top);
  const st = new THREE.Group(), b = bone(st), R = ARENA_R + 1.2, glows = [];
  const lampMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  const lampG = new THREE.Group(), lb = bone(lampG); const gl = (...a) => part(lb, ...a);
  part(b, cyl(R + 0.15, R + 0.15, 0.4, 64, true), '#b3302a', [0, -0.22, 0]);
  part(b, tor(R + 0.12, 0.13, TAU, 72), '#f2b632', [0, -0.02, 0], [Math.PI / 2, 0, 0]);
  part(b, cyl(R + 0.1, R - 0.9, 1.5, 48, true), '#c69c78', [0, -1.15, 0]);
  // roche sous l'île
  { const g = new THREE.CylinderGeometry(R - 1, 1.2, 20, 22, 8, true), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getX(i), p.getZ(i)), k = 1 + 0.12 * Math.sin(a * 5 + p.getY(i)) + 0.08 * Math.sin(a * 9 - p.getY(i) * 0.7); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
    g.computeVertexNormals(); part(b, g, '#8c6f78', [0, -11.6, 0]); }
  // mâts à lanternes sur l'arc du fond, bornes basses devant la caméra
  const posts = [];
  for (let i = 0; i < 20; i++) {
    const a = i / 20 * TAU, x = Math.sin(a) * (R - 0.35), z = Math.cos(a) * (R - 0.35), back = z < -3.5;
    if (back && i % 2 === 0) {
      part(b, box(0.75, 0.55, 0.75, 0.08), '#e8d3b0', [x, 0.27, z]);
      part(b, cyl(0.15, 0.18, 5, 10), '#c43a2e', [x, 2.9, z]);
      for (const y of [0.75, 5.1]) part(b, cyl(0.23, 0.23, 0.18, 10), '#f2b632', [x, y, z]);
      roof(b, 0.75, 0.55, 5.35, '#1f8f7d', [x, 0, z]);
      lanternMesh(b, gl, x * 0.94, 4.3, z * 0.94, 1.25, glows); posts.push([x, 5.0, z]);
    } else {
      part(b, box(0.55, 0.6, 0.55, 0.08), '#e8d3b0', [x, 0.3, z], [0, a, 0]); part(b, sph(0.24, 10, 8), '#f2b632', [x, 0.76, z]);
    }
  }
  // guirlandes entre les mâts
  for (let i = 0; i < posts.length - 1; i++) {
    const p = posts[i], q = posts[i + 1]; if (Math.hypot(p[0] - q[0], p[2] - q[2]) > 11) continue;
    let prev = null;
    for (let k = 0; k <= 8; k++) {
      const u = k / 8, v = new THREE.Vector3(p[0] + (q[0] - p[0]) * u, p[1] - Math.sin(u * Math.PI) * 0.9, p[2] + (q[2] - p[2]) * u);
      if (prev) { const d = v.clone().sub(prev), l = d.length(); part(b, cyl(0.02, 0.02, l, 4), '#6b2a2a', prev.clone().addScaledVector(d, 0.5).toArray(), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); }
      if (k === 2 || k === 4 || k === 6) lanternMesh(b, gl, v.x, v.y - 0.42, v.z, 0.75, glows);
      prev = v;
    }
  }
  // cerisiers au bord
  cherry(b, -13.6, -0.1, -8.6, 1.7); cherry(b, 13.9, -0.1, -8.2, 1.8);

  // tout ce qui suit est lointain : en mode léger, on le photographie une fois dans un panorama
  const far = new THREE.Group(), fst = new THREE.Group(), fb = bone(fst), lampF = new THREE.Group(), lbF = bone(lampF), nearGlows = glows.length; const glF = (...a) => part(lbF, ...a);
  // ---- île du grand temple, reliée par un pont
  part(fb, cyl(13, 3.5, 13, 18), '#9a7f80', [0, -6.9, -36]); part(fb, cyl(13.1, 13.1, 0.5, 26), '#62b086', [0, -0.35, -36]);
  part(fb, box(4, 0.35, 11, 0.1), '#b3302a', [0, -0.12, -19.6]);
  for (const s of [1, -1]) { part(fb, box(0.2, 0.18, 11, 0.05), '#f2b632', [s * 1.9, 0.95, -19.6]); for (let i = 0; i < 6; i++) part(fb, cyl(0.1, 0.1, 1, 6), '#8f221d', [s * 1.9, 0.45, -15 - i * 1.85]); }
  // portique
  for (const s of [1, -1]) part(fb, cyl(0.42, 0.48, 7.6, 12), '#c43a2e', [s * 3.6, 3.7, -25.5]);
  part(fb, box(9.4, 0.7, 0.8, 0.1), '#b3302a', [0, 6.5, -25.5]); part(fb, box(8, 1, 0.5, 0.08), '#1b5e74', [0, 5.6, -25.5]); part(fb, box(2.4, 1.3, 0.62, 0.08), '#f2b632', [0, 5.7, -25.5]);
  { const rg = new THREE.Group(); roof(fb, 3.2, 1.5, 6.9, '#1f8f7d', [0, 0, -25.5]); for (const s of [1, -1]) roof(fb, 1.9, 1.1, 6.8, '#1f8f7d', [s * 3.9, 0, -25.5]); }
  for (const s of [1, -1]) lanternMesh(fb, glF, s * 2.2, 4.4, -25.4, 1.6, glows);
  // temple principal
  for (let i = 0; i < 4; i++) part(fb, box(17 - i * 1.2, 0.4, 11 - i * 1.2, 0.04), i % 2 ? '#e8d3b0' : '#d9bd95', [0, 0.1 + i * 0.4, -37]);
  part(fb, box(12, 3.4, 6.4, 0.05), '#c43a2e', [0, 3.2, -37]);
  for (let i = 0; i < 6; i++) { part(fb, cyl(0.28, 0.3, 3.6, 10), '#8f221d', [-6 + i * 2.4, 3.2, -33.2]); if (i < 5) part(fb, box(1.5, 2.3, 0.1, 0.02), '#ffd98a', [-4.8 + i * 2.4, 2.8, -33.75]); }
  { const roofBox = (w, d, h, y) => { const g = lathe([[1, 0.16 * h], [0.97, 0.07 * h], [0.76, 0.14 * h], [0.5, 0.42 * h], [0.32, h], [0, h]], 4); g.rotateY(Math.PI / 4); g.scale(w / 1.414, 1, d / 1.414); part(fb, g, '#1f8f7d', [0, y, -37]); };
    part(fb, box(13.4, 0.5, 7.8, 0.05), '#f2b632', [0, 5.1, -37]); roofBox(19, 13, 2.6, 5.3);
    part(fb, box(7.4, 1.8, 4, 0.05), '#c43a2e', [0, 8.4, -37]); part(fb, box(5.6, 1.1, 4.1, 0.03), '#ffd98a', [0, 8.4, -37]); part(fb, box(8, 0.35, 4.7, 0.05), '#f2b632', [0, 9.3, -37]); roofBox(12, 8.6, 2.6, 9.4); part(fb, box(4.2, 0.35, 0.5, 0.1), '#f2b632', [0, 12.1, -37]); }
  cherry(fb, -10, -0.1, -29.5, 2.1); cherry(fb, 10.2, -0.1, -30, 2.3);
  // pagodes sur pitons
  for (const [x, y, z, s, l] of [[-34, -2, -34, 1.7, 4], [36, 1, -40, 1.8, 5], [-52, 8, -66, 2, 4], [56, 4, -20, 1.7, 3], [-46, 0, 2, 1.6, 4], [44, 2, 26, 1.6, 4], [-40, 1, 34, 1.6, 3]]) { karst(fb, x, y - 26, z, 7.5 * s * 0.75, 26, x); pagoda(fb, x, y + 1.2, z, s, l, l % 2 ? '#2a78a8' : '#1f8f7d'); }
  finalize(fst, mat, false); finalize(lampF, lampMat, false); far.add(fst, lampF); for (const g of [fst, lampF]) g.traverse(o => { if (o.isMesh) o.castShadow = false; });
  if (gfx.light) glows.length = nearGlows;
  finalize(st, mat, false); st.traverse(o => { if (o.isMesh) { o.castShadow = false; } }); root.add(st);
  finalize(lampG, lampMat, false); lampG.traverse(o => { if (o.isMesh) o.castShadow = false; }); root.add(lampG);
  A.lampMat = lampMat;

  // ---- montagnes lointaines
  const mt = new THREE.Group(), mb = bone(mt);
  for (let i = 0; i < 46; i++) { const a = i / 46 * TAU + rand(-0.06, 0.06), d = rand(70, 150), h = rand(24, 62) * (d / 105); if (Math.abs(Math.sin(a - Math.PI) * d) < 16 && Math.cos(a) < 0) continue; karst(mb, Math.sin(a) * d, -26, Math.cos(a) * d, rand(5, 11), h, i * 1.7); }
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, h = rand(48, 78); part(mb, cone(rand(26, 40), h, 7), ['#7fa3c4', '#8fb0cc', '#7796bd'][i % 3], [Math.sin(a) * 175, h / 2 - 28, Math.cos(a) * 175]); part(mb, cone(9.5, h * 0.27, 7), '#fff3ea', [Math.sin(a) * 175, h - 28 - h * 0.13, Math.cos(a) * 175]); }
  finalize(mt, mat, false); mt.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = false; } }); far.add(mt);

  // ---- mer de nuages
  const cg = new THREE.SphereGeometry(1, 10, 7), cm = gfx.light ? new THREE.MeshBasicMaterial({ color: '#ffdcc4' }) : new THREE.MeshToonMaterial({ color: '#ffe9da', emissive: '#d98f78', emissiveIntensity: 0.35 });
  const CN = 230, clouds = new THREE.InstancedMesh(cg, cm, CN), m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (let i = 0; i < CN; i++) { const a = rand(0, TAU), d = 24 + Math.sqrt(Math.random()) * 125, s = rand(4, 12); m4.compose(new THREE.Vector3(Math.sin(a) * d, -14 - rand(0, 5) - (d < 45 ? 3 : 0), Math.cos(a) * d), q, new THREE.Vector3(s * 1.5, s * 0.42, s)); clouds.setMatrixAt(i, m4); }
  clouds.frustumCulled = false; far.add(clouds); A.clouds = clouds;

  // ---- halos des lanternes
  A.lanternN = glows.length;
  const SKY = gfx.light ? 0 : 46, total = glows.length + SKY, gp = new Float32Array(total * 3), gs = new Float32Array(total);
  glows.forEach((g, i) => { gp.set(g.slice(0, 3), i * 3); gs[i] = g[3] * 2.6; });
  A.fly = []; const flyG = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.42, 0.3, 0.85, 8), new THREE.MeshBasicMaterial({ color: '#ffb35a' }), SKY); flyG.frustumCulled = false;
  for (let i = 0; i < SKY; i++) { const a = rand(0, TAU), d = rand(22, 75); A.fly.push({ x: Math.sin(a) * d, y: rand(-12, 40), z: Math.cos(a) * d, v: rand(0.4, 1.1), s: rand(0.8, 1.7), p: rand(0, 6) }); gs[glows.length + i] = 3.6; }
  far.add(flyG); A.flyG = flyG;
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(gp, 3)); gg.setAttribute('size', new THREE.BufferAttribute(gs, 1));
  A.halo = new THREE.Points(gg, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { scale: { value: 500 }, t: { value: 0 }, dim: { value: 1 } },
    vertexShader: 'attribute float size; uniform float scale,t; varying float f; void main(){ vec4 p = modelViewMatrix*vec4(position,1.); f = .8+.2*sin(t*5.+position.x*3.); gl_PointSize = size*scale/-p.z; gl_Position = projectionMatrix*p; }',
    fragmentShader: 'varying float f; uniform float dim; void main(){ float d = length(gl_PointCoord-.5)*2.; float a = pow(max(0.,1.-d),2.2)*.55*f; gl_FragColor = vec4(1.,.42,.14,1.)*a; }',
  }));
  A.halo.frustumCulled = false; root.add(A.halo);

  // ---- pétales
  const PN = gfx.light ? 40 : 110; A.petals = new THREE.InstancedMesh(new THREE.CircleGeometry(0.085, 5), new THREE.MeshBasicMaterial({ color: '#ff9dbf', side: THREE.DoubleSide }), PN); A.petals.frustumCulled = false; root.add(A.petals);
  A.pet = Array.from({ length: PN }, () => ({ x: rand(-20, 20), y: rand(0, 11), z: rand(-16, 14), p: rand(0, 6), v: rand(0.5, 1.1) }));

  root.add(far);
  A.bake = renderer => { // panorama cubique du décor lointain
    const rt = new THREE.WebGLCubeRenderTarget(1024, { colorSpace: THREE.SRGBColorSpace, generateMipmaps: false }), cam = new THREE.CubeCamera(0.5, 400, rt), sc = new THREE.Scene(); cam.position.set(0, 3.5, 3); sc.fog = A.fog; A.sky.material.uniforms.lin.value = 1; sc.add(A.sky, far, cam); cam.updateMatrixWorld(true); cam.update(renderer, sc); A.bg = rt.texture;
  };
  // ---- lumières
  A.hemi = new THREE.HemisphereLight('#fff0e6', '#b98aa8', 2.05); if (!gfx.light) root.add(A.hemi);
  A.sun = new THREE.DirectionalLight('#fff0d0', 2.5); A.sun.position.set(-9, 17, 11); A.sun.castShadow = true;
  A.sun.shadow.mapSize.set(2048, 2048); const sc = A.sun.shadow.camera; sc.left = sc.bottom = -17; sc.right = sc.top = 17; sc.near = 2; sc.far = 48; A.sun.shadow.bias = -0.0006; A.sun.shadow.normalBias = 0.07;
  if (!gfx.light) root.add(A.sun);
  A.rim = new THREE.DirectionalLight('#ff8f6b', 1.1); A.rim.position.set(7, 6, -18); if (!gfx.light) root.add(A.rim);
  A.warm = new THREE.PointLight('#ff7a3a', 30, 22, 1.6); A.warm.position.set(0, 4.6, -11); if (!gfx.light) root.add(A.warm);
  A.dim = 1;

  const e = new THREE.Euler(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  A.update = (dt, dimTo, scale) => {
    A.t += dt; const t = A.t; A.dim += (dimTo - A.dim) * Math.min(1, dt * 9);
    A.sky.material.uniforms.t.value = t; A.sky.material.uniforms.dim.value = 0.25 + 0.75 * A.dim;
    A.halo.material.uniforms.t.value = t; A.halo.material.uniforms.scale.value = scale;
    A.hemi.intensity = 2.05 * (0.3 + 0.7 * A.dim); A.sun.intensity = 2.5 * (0.25 + 0.75 * A.dim); A.rim.intensity = 1.1 * A.dim;
    gfx.dim.value = A.dim; if (gfx.light) { scene.backgroundIntensity = 0.25 + 0.75 * A.dim; lampMat.color.setScalar(0.5 + 0.5 * A.dim); }
    else { cm.emissiveIntensity = 0.35 * A.dim; cm.color.setScalar(0).lerp(A.cc || (A.cc = new THREE.Color('#ffe9da')), 0.3 + 0.7 * A.dim); }
    A.warm.intensity = 30 + Math.sin(t * 9) * 4 + Math.sin(t * 23) * 3;
    clouds.rotation.y = t * 0.004;
    A.fly.forEach((f, i) => { f.y += f.v * dt; if (f.y > 48) f.y = -14; const x = f.x + Math.sin(t * 0.4 + f.p) * 1.5; m4.compose(v.set(x, f.y, f.z), q.identity(), one.setScalar(f.s)); flyG.setMatrixAt(i, m4); gp.set([x, f.y - 0.2, f.z], (A.lanternN + i) * 3); });
    one.setScalar(1); flyG.instanceMatrix.needsUpdate = true; gg.attributes.position.needsUpdate = true;
    A.pet.forEach((p, i) => { p.y -= p.v * dt; p.x += (0.7 + Math.sin(t + p.p) * 0.8) * dt; p.z += Math.cos(t * 0.8 + p.p) * 0.5 * dt; if (p.y < 0.03) { p.y = rand(8, 11); p.x = rand(-20, 16); } m4.compose(v.set(p.x, p.y, p.z), q.setFromEuler(e.set(t * 2 + p.p, t * 1.3, p.p)), one); A.petals.setMatrixAt(i, m4); });
    A.petals.instanceMatrix.needsUpdate = true; q.identity();
  };
  return A;
}
