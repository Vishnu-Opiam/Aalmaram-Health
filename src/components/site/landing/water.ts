/**
 * Moving water for the painted seas (docs/website/landing/10). A canvas laid over the water
 * part of a depth layer redraws that part of the painting through a small wave shader:
 * ripples that grow toward the viewer, and glitter in the sun's path. The painting under it
 * is the still fallback, so no WebGL, reduced motion or lite mode simply shows the painting.
 *
 * The canvas carries its settings: data-h is where the water starts (fraction of the painting
 * height), data-sun the sun's x for the glitter (omit for none), data-amp the wave strength.
 */

const VERT = `attribute vec2 p; varying vec2 v; void main(){ v = p * 0.5 + 0.5; v.y = 1.0 - v.y; gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAG = `precision mediump float;
varying vec2 v;
uniform sampler2D img;
uniform float t, h, sun, amp, aspect;
void main() {
  // v is the canvas (the water only); y is where that is in the painting.
  float y = h + v.y * (1.0 - h);
  float p = v.y;                                  // 0 at the horizon, 1 at the bottom edge
  float persp = mix(0.12, 1.0, p);                // waves are smaller and slower far out
  vec2 q = vec2(v.x * aspect / persp, v.y / (persp * persp));
  float w = sin(q.x * 9.0 + q.y * 22.0 - t * 1.1) * 0.5
          + sin(q.x * -6.0 + q.y * 37.0 - t * 1.6) * 0.32
          + sin(q.x * 2.5 + q.y * 61.0 - t * 2.2) * 0.18;
  vec2 off = vec2(0.0012, 0.0055) * amp * w * persp;
  // Never sample above the horizon, or the sky would bleed into the sea.
  vec2 uv = vec2(v.x + off.x, max(y + off.y, h + 0.002));
  vec3 col = texture2D(img, uv).rgb;
  if (sun >= 0.0) {
    float path = exp(-pow((v.x - sun) / (0.05 + 0.22 * p), 2.0));
    float crest = smoothstep(0.72, 0.98, w) * path;
    col += vec3(1.0, 0.78, 0.5) * crest * 0.32 * (1.0 - 0.5 * p);
  }
  gl_FragColor = vec4(col, 1.0);
}`;

export function startWater(canvas: HTMLCanvasElement, img: HTMLImageElement): (running: boolean) => void {
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, premultipliedAlpha: false });
  if (!gl) return () => {};
  const shader = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return () => {};
  gl.useProgram(prog);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);

  const u = (n: string) => gl.getUniformLocation(prog, n);
  const h = Number(canvas.dataset.h ?? 0.5);
  gl.uniform1f(u("h"), h);
  gl.uniform1f(u("sun"), canvas.dataset.sun ? Number(canvas.dataset.sun) : -1);
  gl.uniform1f(u("amp"), Number(canvas.dataset.amp ?? 1));
  const uT = u("t");
  const uAspect = u("aspect");

  const size = () => {
    // The water is soft and moving: 1x pixels are plenty, and keep the GPU cool on big screens.
    const w = Math.min(canvas.clientWidth, 1600);
    const ht = Math.round((w * canvas.clientHeight) / Math.max(canvas.clientWidth, 1));
    if (canvas.width !== w || canvas.height !== ht) {
      canvas.width = w;
      canvas.height = ht;
      gl.viewport(0, 0, w, ht);
      gl.uniform1f(uAspect, w / Math.max(ht, 1));
    }
  };

  let frame = 0;
  const start = performance.now();
  const draw = (now: number) => {
    size();
    gl.uniform1f(uT, (now - start) / 1000);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    // Shown only once it has drawn, so the painting never flashes blank.
    canvas.dataset.on = "";
    frame = requestAnimationFrame(draw);
  };
  return (running) => {
    cancelAnimationFrame(frame);
    if (running) frame = requestAnimationFrame(draw);
  };
}
