// Finition de l'image : lueurs, rayons du soleil, couleurs, bords assombris et ondes de choc.
// L'image reste dans l'espace d'affichage : les matières ont exactement les mêmes couleurs qu'en rendu direct.
import * as THREE from 'three';
const VS = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const mat = (fs, un) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: un, depthTest: false, depthWrite: false, toneMapped: false });
const T = () => ({ value: null }), V = () => ({ value: new THREE.Vector2() });
const rtOf = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, ...o });

export class Post {
  constructor(renderer) {
    this.r = renderer; this.waves = [];
    this.main = rtOf({ depthBuffer: true, samples: 4, colorSpace: THREE.SRGBColorSpace }); this.main.isXRRenderTarget = true; this.main.texture.internalFormat = 'RGBA8'; // demande à Three.js des couleurs prêtes à afficher
    this.a = rtOf(); this.b = rtOf(); this.c = rtOf(); this.d = rtOf(); this.s = rtOf();
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.sc = new THREE.Scene(); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.sc.add(this.quad);
    this.bright = mat(`varying vec2 u; uniform sampler2D t; uniform vec2 px; void main(){
      vec3 c = texture2D(t,u+px*vec2(-1.,-1.)).rgb + texture2D(t,u+px*vec2(1.,-1.)).rgb + texture2D(t,u+px*vec2(-1.,1.)).rgb + texture2D(t,u+px).rgb; c *= .25;
      float m = max(c.r,max(c.g,c.b)), l = dot(c, vec3(.3,.55,.15)); gl_FragColor = vec4(c*smoothstep(.8,1.02,l*.7+m*.3), 1.); }`, { t: T(), px: V() });
    this.blur = mat(`varying vec2 u; uniform sampler2D t; uniform vec2 px; void main(){
      vec3 c = texture2D(t,u).rgb*.227; c += (texture2D(t,u+px*1.385).rgb + texture2D(t,u-px*1.385).rgb)*.316; c += (texture2D(t,u+px*3.231).rgb + texture2D(t,u-px*3.231).rgb)*.0703; gl_FragColor = vec4(c,1.); }`, { t: T(), px: V() });
    this.shaft = mat(`varying vec2 u; uniform sampler2D t; uniform vec2 sun; void main(){
      vec2 p = u, s = (sun-u)/16.*.9; float w = 1.; vec3 c = vec3(0.); for (int i=0;i<16;i++){ p += s; c += texture2D(t,clamp(p,0.,1.)).rgb*w; w *= .92; } gl_FragColor = vec4(c*.105,1.); }`, { t: T(), sun: V() });
    this.out = mat(`varying vec2 u; uniform sampler2D t, g1, g2, sh; uniform float asp, shA, dim; uniform vec4 w[3];
      void main(){
        vec2 p = u; float hot = 0.;
        for (int i=0;i<3;i++) if (w[i].w > 0.) { vec2 d = (u-w[i].xy)*vec2(asp,1.); float l = length(d), k = (l-w[i].z)/.045, e = exp(-k*k)*w[i].w; p -= d/max(l,.001)*e*.022; hot += e; }
        vec3 c = texture2D(t,p).rgb;
        vec3 g = texture2D(g1,p).rgb*.34 + texture2D(g2,p).rgb*.3 + texture2D(sh,p).rgb*shA; c = 1.-(1.-c)*(1.-clamp(g,0.,1.)*.7); c += hot*.05;
        float l = dot(c, vec3(.3,.59,.11)); c = mix(vec3(l), c, 1.13); c = clamp(c,0.,1.);
        c = mix(c, c*c*(3.-2.*c), .3); c *= mix(vec3(.95,.93,1.05), vec3(1.02,1.,.965), smoothstep(.1,.7,l));
        vec2 v = u-.5; c *= mix(vec3(1.), vec3(.66,.56,.74), smoothstep(.2,.95,dot(v,v)*2.)*dim); gl_FragColor = vec4(c,1.); }`,
    { t: T(), g1: T(), g2: T(), sh: T(), asp: { value: 1 }, shA: { value: 0 }, dim: { value: 1 }, w: { value: [0, 1, 2].map(() => new THREE.Vector4()) } });
    this.v = new THREE.Vector3(); this.k = 0;
  }
  size(w, h) {
    this.main.setSize(w, h); const q = n => [Math.max(2, w / n | 0), Math.max(2, h / n | 0)];
    this.a.setSize(...q(4)); this.b.setSize(...q(4)); this.c.setSize(...q(10)); this.d.setSize(...q(10)); this.s.setSize(...q(6));
  }
  // onde de choc qui déforme l'image, partant d'un point du monde
  wave(p, r) { if (this.waves.length > 2) this.waves.shift(); this.waves.push({ p: new THREE.Vector3(p.x, p.y, p.z), t: 0, r }); }
  pass(m, to) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.sc, this.cam); }
  soft(src, tmp, x) { const B = this.blur.uniforms; B.t.value = src.texture; B.px.value.set(x / src.width, 0); this.pass(this.blur, tmp); B.t.value = tmp.texture; B.px.value.set(0, x / src.height); this.pass(this.blur, src); }
  render(scene, cam, sun, dt) {
    const R = this.r, z = R.domElement; if (this.main.width !== z.width || this.main.height !== z.height) this.size(z.width, z.height); R.setRenderTarget(this.main); R.render(scene, cam);
    const sm = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false;
    const B = this.bright.uniforms, O = this.out.uniforms, v = this.v; B.t.value = this.main.texture; B.px.value.set(1 / this.main.width, 1 / this.main.height); this.pass(this.bright, this.a); this.soft(this.a, this.b, 1);
    this.blur.uniforms.t.value = this.a.texture; this.blur.uniforms.px.value.set(1 / this.c.width, 0); this.pass(this.blur, this.d); this.blur.uniforms.t.value = this.d.texture; this.blur.uniforms.px.value.set(0, 1 / this.c.height); this.pass(this.blur, this.c); this.soft(this.c, this.d, 1.4);
    // rayons : seulement si le soleil est du bon côté de la caméra
    let to = 0; if (sun) { v.copy(sun).multiplyScalar(200).add(cam.position); cam.worldToLocal(v); if (v.z < -10) { v.applyMatrix4(cam.projectionMatrix); const m = Math.max(Math.abs(v.x), Math.abs(v.y)); if (m < 1.5) { to = Math.min(1, (1.5 - m) * 2) * 0.24; this.shaft.uniforms.sun.value.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5); } } }
    this.k += (to - this.k) * Math.min(1, dt * 5); if (this.k > 0.01) { this.shaft.uniforms.t.value = this.a.texture; this.pass(this.shaft, this.s); }
    this.waves = this.waves.filter(w => (w.t += dt * 2.1) < 1); O.w.value.forEach((q, i) => { const w = this.waves[i]; if (!w) { q.w = 0; return; } v.copy(w.p).project(cam); const far = Math.max(3, cam.position.distanceTo(w.p)); if (v.z > 1) q.w = 0; else q.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5, (1 - (1 - w.t) ** 2) * w.r * 1.9 / far, (1 - w.t) ** 1.4 * Math.min(1.3, w.r / 2)); });
    O.t.value = this.main.texture; O.g1.value = this.a.texture; O.g2.value = this.c.texture; O.sh.value = this.s.texture; O.shA.value = this.k > 0.01 ? this.k : 0; O.asp.value = cam.aspect;
    this.pass(this.out, null); R.shadowMap.autoUpdate = sm;
  }
}
