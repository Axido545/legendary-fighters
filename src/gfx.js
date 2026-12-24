// Choix du niveau graphique. « léger » : ordinateurs sans accélération 3D ou très anciens.
import * as THREE from 'three';
let pref = 'auto', autoLight = false;
try { pref = localStorage.getItem('lf-gfx') || 'auto'; autoLight = localStorage.getItem('lf-gfx-auto') === 'light'; } catch { /* stockage indisponible */ }
function weakGpu() {
  try {
    const g = document.createElement('canvas').getContext('webgl2'); if (!g) return false;
    const e = g.getExtension('WEBGL_debug_renderer_info'), n = String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER)); g.getExtension('WEBGL_lose_context')?.loseContext();
    return /basic render|swiftshader|llvmpipe|softpipe|software|HD Graphics( [2345]\d{3})?[ ,(]|HD Graphics Family|GMA|Mali-4|Adreno.{0,6} [345]\d\d\b/i.test(n);
  } catch { return false; }
}
export const gfx = { pref, light: pref === 'light' || (pref === 'auto' && (autoLight || weakGpu())), dim: { value: 1 } };
export const rememberSlow = () => { if (pref === 'auto') try { localStorage.setItem('lf-gfx-auto', 'light'); } catch { /* idem */ } };
export function setPref(p) { try { localStorage.setItem('lf-gfx', p); localStorage.removeItem('lf-gfx-auto'); } catch { /* idem */ } location.reload(); }

// nos articulations sont rigides : une seule matrice d'os par sommet suffit
export const oneBone = v => v
  .replace('#include <skinbase_vertex>', '#ifdef USE_SKINNING\nmat4 boneMatX = getBoneMatrix(skinIndex.x);\n#endif')
  .replace('#include <skinnormal_vertex>', '#ifdef USE_SKINNING\nobjectNormal = mat3(boneMatX)*objectNormal;\n#endif')
  .replace('#include <skinning_vertex>', '#ifdef USE_SKINNING\ntransformed = (bindMatrixInverse*(boneMatX*vec4(transformed,1.))).xyz;\n#endif');
// matière « cartoon » bon marché : deux tons, une seule lumière, aucun calcul d'ombre
export function cheapToon(o = {}) {
  const { emissive, emissiveIntensity = 1, gradientMap, ...rest } = o, m = new THREE.MeshBasicMaterial(rest);
  m.emi = new THREE.Color(emissive || '#000').multiplyScalar(emissiveIntensity);
  m.onBeforeCompile = s => {
    s.uniforms.emi = { value: m.emi }; s.uniforms.gdim = gfx.dim;
    s.vertexShader = oneBone(s.vertexShader).replace('#include <common>', '#include <common>\nvarying float vL;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_SKINNING\nvec3 nL = mat3(bindMatrixInverse)*objectNormal;\n#else\nvec3 nL = normal;\n#endif\nvL = dot(normalize(mat3(modelMatrix)*nL), vec3(-.36,.76,.54));');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vL; uniform vec3 emi; uniform float gdim;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = diffuseColor.rgb*mix(vec3(.62,.50,.60), vec3(1.06,1.02,.95), smoothstep(-.02,.1,vL))*(.3+.7*gdim) + emi;');
  };
  return m;
}
