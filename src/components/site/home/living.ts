/**
 * Moving water and self-building islands for the landing page.
 *
 * Every canvas[data-isle] lies over its picture and redraws it through one shared WebGL context:
 * where the water mask is white, reflections are bent by a sum of waves. Each wave runs at the
 * speed its length gives it (deep-water dispersion), rounded so the whole sea repeats every LOOP
 * seconds. With data-build, scrolling picks the frame of the island's construction.
 *
 * The picture underneath is the fallback: no WebGL, reduced motion or a slow device shows it still.
 */
const LOOP = 12;
const ARRIVAL = 4200; // ms
const G = 2.2; // gentler than 9.81: the islands are models, and full-size waves read as nervous
const WAVES: [length: number, heading: number, height: number][] = [
  [2.9, 1.35, 1], [1.9, 1.95, 0.8], [1.25, 0.95, 0.6], [0.8, 2.3, 0.42], [0.52, 1.5, 0.3], [0.36, 0.6, 0.2],
];
const wave = ([length, heading, height]: (typeof WAVES)[number]) => {
  const k = (2 * Math.PI) / length;
  const w = (2 * Math.PI * Math.max(1, Math.round((Math.sqrt(G * k) * LOOP) / (2 * Math.PI)))) / LOOP;
  const [x, y] = [Math.cos(heading), Math.sin(heading)];
  const f = (n: number) => n.toFixed(4);
  return `s += vec2(${f(x * height)}, ${f(y * height)}) * cos(dot(q, vec2(${f(x * k)}, ${f(y * k)})) - ${f(w)} * t);`;
};

const VERT = "attribute vec2 p; varying vec2 v; void main(){ v = vec2(p.x, -p.y) * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }";
const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v;
uniform sampler2D img, wet;
uniform vec4 crop;   // part of the picture the canvas shows
uniform vec2 metres; // size of the water in view
uniform float t, open, amp;
void main() {
  float m = open > 0.5 ? 1.0 : texture2D(wet, v).r;
  // Open water runs to the horizon at the top edge; around an island it is seen from one height.
  float far = open > 0.5 ? 1.0 / (0.12 + 0.88 * v.y) : 1.0;
  vec2 q = open > 0.5 ? vec2((v.x - 0.5) * metres.x, metres.y) * far : v * metres;
  vec2 s = vec2(0.0);
  ${WAVES.map(wave).join("\n  ")}
  s *= m / far;
  vec2 off = s * vec2(0.0022, 0.0062) * amp;
  vec2 to = clamp(v + off, 0.0, 1.0);
  if (open < 0.5) to = v + (to - v) * texture2D(wet, to).r; // land never smears into the water
  vec4 c = texture2D(img, crop.xy + to * crop.zw);
  float light = s.y * 0.032 + smoothstep(1.5, 2.9, s.y + s.x) * 0.11;
  gl_FragColor = vec4(clamp(c.rgb + light * c.a * amp, 0.0, c.a), c.a);
}`;

type Isle = {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  img: HTMLImageElement;
  still?: WebGLTexture;
  wet?: WebGLTexture;
  film?: WebGLTexture;
  /** Those of the film's `total` that have arrived. */
  frames?: Blob[];
  total: number;
  /** The hero has nothing to scroll past yet, so it builds by itself, once, when the page arrives. */
  arrive: boolean;
  /** Waiting for that film, with nothing drawn; ends when it starts, or when home.css gives up and shows the picture. */
  hold: boolean;
  /** Building is on only once the island has been seen from below the screen, so it never un-builds in view. */
  armed: boolean;
  shown: number;
  frame: number;
  busy: boolean;
  near: boolean;
  dirty: boolean;
};

export function startLiving() {
  const canvases = [...document.querySelectorAll<HTMLCanvasElement>("canvas[data-isle]")];
  const board = document.createElement("canvas");
  const gl = board.getContext("webgl", { antialias: false, depth: false, failIfMajorPerformanceCaveat: true });
  if (!gl || !canvases.length) return () => {};

  const prog = gl.createProgram()!;
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return () => {};
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(p);
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const at = Object.fromEntries(["wet", "crop", "metres", "t", "open", "amp"].map((n) => [n, gl.getUniformLocation(prog, n)]));
  gl.uniform1i(at.wet, 1);

  const upload = (pic: TexImageSource, old?: WebGLTexture) => {
    const tex = old ?? gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pic);
    for (const [k, val] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, val);
    return tex;
  };
  const picture = async (src: string) => {
    const i = new Image();
    i.src = src;
    await i.decode();
    return i;
  };
  /** Off the main thread where the browser can. */
  const decode = async (file: Blob): Promise<TexImageSource> => {
    if ("createImageBitmap" in window) return createImageBitmap(file, { premultiplyAlpha: "premultiply" });
    const url = URL.createObjectURL(file);
    return picture(url).finally(() => URL.revokeObjectURL(url));
  };

  const net = (navigator as { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  const films = !net?.saveData && !/2g/.test(net?.effectiveType ?? "");
  let still = false; // the device could not keep up: no more waves

  const load = async (isle: Isle) => {
    const { canvas, img } = isle;
    img.loading = "eager";
    await img.decode();
    // A copy without srcset: naturalWidth of the page's own picture is its size on the page, not the file's.
    isle.still = upload((isle.img = await picture(img.currentSrc)));
    if (canvas.dataset.open === undefined) isle.wet = upload(await picture(`/home/${canvas.dataset.isle}-wet.webp`));
    isle.dirty = true;
    if (!canvas.dataset.build || !films) return;
    const widths = canvas.dataset.build.split(",");
    // Phones always take the small film, whatever their pixel density: it moves, and the sharp still ends it.
    const px = canvas.clientWidth * Math.min(devicePixelRatio, 2);
    const type = img.currentSrc.endsWith(".avif") ? "avif" : "webp"; // <picture> has already found out
    const file = await fetch(`/home/${canvas.dataset.isle}-build-${type === "avif" && innerWidth >= 768 && px > Number(widths[0]) * 1.35 ? widths[1] : widths[0]}-${type}.bin`);
    if (!file.ok) return;
    // Frames play as they arrive: a third of the film is head start enough for the rest to keep ahead.
    const reader = file.body!.getReader();
    const frames: Blob[] = [];
    let sizes: number[] | undefined;
    let rest = new Uint8Array(0);
    for (let part = await reader.read(); !part.done; part = await reader.read()) {
      const both = new Uint8Array(rest.length + part.value.length);
      both.set(rest);
      both.set(part.value, rest.length);
      rest = both;
      const head = new DataView(rest.buffer);
      if (!sizes && rest.length >= 4 && rest.length >= 4 + 4 * head.getUint32(0, true)) {
        sizes = Array.from({ length: head.getUint32(0, true) }, (_, i) => head.getUint32(4 + 4 * i, true));
        rest = rest.slice(4 + 4 * sizes.length);
      }
      for (; sizes && frames.length < sizes.length && rest.length >= sizes[frames.length]; rest = rest.slice(sizes[frames.length - 1])) {
        frames.push(new Blob([rest.slice(0, sizes[frames.length])], { type: `image/${type}` }));
      }
      if (!sizes || isle.frames || frames.length < sizes.length / 3) continue;
      [isle.frames, isle.total] = [frames, sizes.length];
      if (isle.hold) [isle.armed, isle.shown] = [true, 0];
    }
    if (!sizes || frames.length < sizes.length) throw new Error("film cut short");
  };

  const isles = canvases.map<Isle>((canvas) => ({
    canvas, ctx: canvas.getContext("2d")!, img: canvas.parentElement!.querySelector("img")!, arrive: canvas.dataset.arrive !== undefined, hold: canvas.dataset.arrive !== undefined && document.documentElement.dataset.arrive !== undefined, armed: false, total: 0, shown: 1, frame: -1, busy: false, near: false, dirty: true,
  }));

  const show = (isle: Isle, tex: WebGLTexture, t: number) => {
    const { canvas, ctx, img } = isle;
    const open = canvas.dataset.open !== undefined;
    const w = Math.round(Math.min(canvas.clientWidth * Math.min(devicePixelRatio, 2), img.naturalWidth, open ? 1100 : 1400));
    const h = Math.round((w * canvas.clientHeight) / canvas.clientWidth);
    if (!w || !h) return;
    if (canvas.width !== w || canvas.height !== h) [canvas.width, canvas.height] = [w, h];
    if (board.width < w || board.height < h) [board.width, board.height] = [Math.max(board.width, w), Math.max(board.height, h)];
    gl.viewport(0, 0, w, h);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, isle.wet ?? tex);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    // object-fit: cover, for the open sea; an island always fills its box exactly.
    const fit = (w / h) * (img.naturalHeight / img.naturalWidth);
    const [cw, ch] = open ? [Math.min(1, fit), Math.min(1, 1 / fit)] : [1, 1];
    gl.uniform4f(at.crop, (1 - cw) / 2, (1 - ch) / 2, cw, ch);
    const wide = Number(canvas.dataset.metres);
    gl.uniform2f(at.metres, wide, open ? 9 : (wide * h * 4.45) / w); // 4.45: the camera looks 13 degrees down
    gl.uniform1f(at.open, open ? 1 : 0);
    gl.uniform1f(at.amp, still ? 0 : 1);
    gl.uniform1f(at.t, t % LOOP);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(board, 0, board.height - h, w, h, 0, 0, w, h);
    canvas.parentElement!.dataset.living = "";
    isle.dirty = false;
  };

  let raf = 0;
  let last = 0;
  let painted = 0;
  let slow = 0;
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(now - last, 100);
    last = now;
    // Ten slow frames more than quick ones: this phone would rather scroll than ripple.
    if (!still && (slow = Math.max(0, slow + (dt > 40 ? 1 : -0.34))) > 24) still = true;
    const paint = now - painted > 30;
    if (paint) painted = now;
    for (const isle of isles) {
      if (!isle.near || !isle.still) continue;
      const { top, bottom, height } = isle.canvas.getBoundingClientRect();
      const on = top < innerHeight && bottom > 0;
      if (isle.hold && isle.film) isle.hold = false;
      // Too late for the film: home.css has begun to show the finished picture.
      if (isle.hold && getComputedStyle(isle.canvas.parentElement!.querySelector("img")!).opacity !== "0") [isle.hold, isle.frames] = [false, undefined];
      if (isle.frames) {
        // From the ground coming into view (it lies in the picture's lower third) to the island standing near the top of the screen.
        const [from, to] = [innerHeight * 0.95 - height * 0.72, innerHeight * 0.1];
        const want = Math.min(1, Math.max(0, (from - top) / Math.max(from - to, 240)));
        if (want <= 0 && !isle.arrive) isle.armed = true;
        const goal = isle.armed && !isle.arrive ? want : 1;
        if (isle.arrive) isle.shown = Math.min(1, isle.shown + (isle.hold ? 0 : dt / ARRIVAL));
        else isle.shown += (goal - isle.shown) * (1 - Math.exp(-dt / 110));
        if (!on || Math.abs(goal - isle.shown) < 0.004) isle.shown = goal;
        if (isle.armed && isle.frames.length < isle.total) isle.shown = Math.min(isle.shown, (isle.frames.length - 1) / isle.total);
        const frame = Math.round(isle.shown * isle.total);
        if (frame !== isle.frame && !isle.busy) {
          if (frame === isle.total) [isle.frame, isle.dirty] = [frame, true];
          else {
            isle.busy = true;
            decode(isle.frames[frame]).then((pic) => {
              isle.film = upload(pic, isle.film);
              if ("close" in pic) pic.close();
              [isle.frame, isle.dirty] = [frame, true];
            }).catch(() => (isle.frames = undefined)).finally(() => (isle.busy = false));
          }
        }
      }
      if (on && !isle.hold && (isle.dirty || (paint && !still))) show(isle, isle.frames && isle.film && isle.frame < isle.total ? isle.film : isle.still, now / 1000);
    }
  };

  const seen = new Set<Isle>();
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const isle = isles.find((i) => i.canvas === e.target)!;
      isle.near = e.isIntersecting;
      if (e.isIntersecting && !seen.has(isle)) {
        seen.add(isle);
        load(isle).catch(() => { [isle.frames, isle.dirty] = [undefined, true]; }); // the picture stays
      }
    }
    cancelAnimationFrame(raf);
    if (isles.some((i) => i.near)) raf = requestAnimationFrame(tick);
  }, { rootMargin: "90% 0px 250% 0px" });
  canvases.forEach((c) => io.observe(c));

  return () => {
    io.disconnect();
    cancelAnimationFrame(raf);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  };
}
