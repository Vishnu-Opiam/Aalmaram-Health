// Turns a generated sprite sheet (3 columns x 2 rows of frames) into one horizontal strip that
// CSS can step through. Frames are re-aligned on a colour anchor (the hornbill's yellow casque,
// the kingfisher's red beak) because the generator never puts the body in exactly the same place.
//
//   node scripts/landing-sprites.mjs <sheet.png> <out-id> <anchor: yellow|red|none> [height]
//
// Writes public/landing/<out-id>.webp and .avif, and prints the frame size for the CSS.
import sharp from "sharp";
import { isGreenScreen, keyGreen } from "./landing-key.mjs";

const [given, id, anchor = "none", outH = "220"] = process.argv.slice(2);
const sheet = (await isGreenScreen(given)) ? await (await keyGreen(given)).png().toBuffer() : given;
const COLS = 3;
const ROWS = 2;

const { data, info } = await sharp(sheet).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const cw = Math.floor(info.width / COLS);
const ch = Math.floor(info.height / ROWS);

function hueSat(r, g, b) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const s = max === 0 ? 0 : (max - min) / max;
  let h = 0;
  if (max !== min) {
    if (max === r) h = ((g - b) / (max - min)) % 6;
    else if (max === g) h = (b - r) / (max - min) + 2;
    else h = (r - g) / (max - min) + 4;
  }
  return [(h * 60 + 360) % 360, s, max];
}

const isAnchor = {
  yellow: (h, s, v) => h >= 35 && h <= 55 && s > 0.55 && v > 150,
  red: (h, s, v) => (h <= 12 || h >= 350) && s > 0.55 && v > 110,
  none: () => false,
}[anchor];

const frames = [];
for (let row = 0; row < ROWS; row++) {
  for (let col = 0; col < COLS; col++) {
    const hits = [];
    let [x0, y0, x1, y1] = [cw, ch, 0, 0];
    for (let y = 0; y < ch; y++) {
      for (let x = 0; x < cw; x++) {
        const i = ((row * ch + y) * info.width + col * cw + x) * 4;
        if (data[i + 3] < 24) continue;
        x0 = Math.min(x0, x);
        y0 = Math.min(y0, y);
        x1 = Math.max(x1, x);
        y1 = Math.max(y1, y);
        const [h, s, v] = hueSat(data[i], data[i + 1], data[i + 2]);
        if (isAnchor(h, s, v)) hits.push([x, y]);
      }
    }
    // The birds fly left, so the anchor is the front of the head: the anchor-coloured pixels
    // nearest the leading edge (feet and wing flashes can share the colour further back).
    let [ax, ay] = [cw / 2, ch / 2];
    if (hits.length >= 30) {
      const front = Math.min(...hits.map((p) => p[0]));
      const near = hits.filter((p) => p[0] < front + 40);
      ax = near.reduce((a, p) => a + p[0], 0) / near.length;
      ay = near.reduce((a, p) => a + p[1], 0) / near.length;
    }
    frames.push({ col, row, ax, ay, box: [x0, y0, x1, y1] });
  }
}

// Shift every frame so its anchor sits where the first frame's does, then crop to the union.
const ref = frames[0];
let [u0, v0, u1, v1] = [Infinity, Infinity, -Infinity, -Infinity];
for (const f of frames) {
  f.dx = Math.round(ref.ax - f.ax);
  f.dy = Math.round(ref.ay - f.ay);
  u0 = Math.min(u0, f.box[0] + f.dx);
  v0 = Math.min(v0, f.box[1] + f.dy);
  u1 = Math.max(u1, f.box[2] + f.dx);
  v1 = Math.max(v1, f.box[3] + f.dy);
}
const pad = 6;
const fw = u1 - u0 + 1 + pad * 2;
const fh = v1 - v0 + 1 + pad * 2;

const tiles = await Promise.all(
  frames.map(async (f, k) => {
    const cell = await sharp(sheet)
      .extract({ left: f.col * cw, top: f.row * ch, width: cw, height: ch })
      .png()
      .toBuffer();
    return { input: cell, left: k * fw + f.dx - u0 + pad, top: f.dy - v0 + pad };
  }),
);

// A cell can poke past its neighbour's slot only by its own transparent margin; clip each tile.
const strip = await sharp({ create: { width: fw * frames.length, height: fh, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
  .composite(
    await Promise.all(
      tiles.map(async (t, k) => {
        const left = Math.max(t.left, k * fw);
        const top = Math.max(t.top, 0);
        const cropL = left - t.left;
        const cropT = top - t.top;
        const width = Math.min(cw - cropL, (k + 1) * fw - left);
        const height = Math.min(ch - cropT, fh - top);
        const input = await sharp(t.input).extract({ left: cropL, top: cropT, width, height }).png().toBuffer();
        return { input, left, top };
      }),
    ),
  )
  .png()
  .toBuffer();

const h = Number(outH);
const w = Math.round((fw / fh) * h) * frames.length;
const out = sharp(strip).resize(w, h, { fit: "fill" });
await out.clone().webp({ quality: 82, alphaQuality: 90 }).toFile(`public/landing/${id}.webp`);
await out.clone().avif({ quality: 60 }).toFile(`public/landing/${id}.avif`);
console.log(id, `${frames.length} frames`, `frame ${w / frames.length}x${h}`, "shifts", frames.map((f) => `${f.dx},${f.dy}`).join(" "));
