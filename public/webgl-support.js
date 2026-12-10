// Can this browser draw three.js scenes? three.js (r187) needs WebGL 2. Asking first lets a screen keep its flat
// drawing without loading three.js, which would otherwise write "Error creating WebGL context" to the console
// before the fallback took over (10 December 2026). The probe context is released straight away.
let known;
export function webglAvailable() {
  if (known !== undefined) return known;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    known = Boolean(gl) && !gl.isContextLost();
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    known = false;
  }
  return known;
}
