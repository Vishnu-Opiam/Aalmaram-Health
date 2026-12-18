#!/usr/bin/env node
/**
 * Homepage paintings → web files (docs/website/landing/05 §5).
 *
 *   node scripts/landing-images.mjs "<folder with the delivered PNGs>" [id ...]
 *
 * The delivered masters are named by their GPT titles and stay outside the repo.
 * This writes public/landing/<id>-<width>.avif and .webp, and the sizes the page
 * needs to src/components/site/landing/images.json. Depth of field is baked here
 * (a blur on the layers nearest the lens), so the page never blurs at runtime.
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { isGreenScreen, keyGreen } from "./landing-key.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const OUT = path.join(ROOT, "public/landing");
const MANIFEST = path.join(ROOT, "src/components/site/landing/images.json");

/**
 * id → treatment.
 * file: start of the delivered file name. widths: output widths (never above the master).
 * blur: Gaussian sigma at master size (depth of field). trim: cut transparent margins.
 * mirror: flip so the subject faces west (left), the way the page travels.
 * luma: a black-background painting becomes light on transparency (mist), or
 *   "mask": dark shapes on white become an alpha mask (the leaf edge).
 * extract: a region of the master to keep. haze: far-off softening for ships on the horizon. night: darker, warmer grade.
 */
const ASSETS = {
  // Depth layers made from the paintings (10-layer-plan.md). "layers/…" lives next to the delivered folder.
  "01-L0": { file: "layers/01-L0", widths: [828, 1200, 1536] },
  "01-L2": { file: "layers/01-L2", widths: [828, 1536], blur: 1.5 },
  "01-L3": { file: "layers/01-L3", widths: [828, 1200, 1536] },
  "08-L0": { file: "layers/08-L0", widths: [828, 1200, 1536] },
  "08-L2": { file: "layers/08-L2", widths: [828, 1200, 1536] },
  // Cut at the waterline: the page draws its reflection, so it always matches the water.
  "08-boat": { file: "layers/08-boat", widths: [360, 720], extract: { left: 0, top: 0, width: 1536, height: 612 }, trim: true, haze: 0.15 },
  "08-post": { file: "layers/08-post", widths: [300, 588], trim: true },
  "09-sit": { file: "layers/09-sit", widths: [240, 480], trim: true },
  "10-L0": { file: "layers/10-L0", widths: [828, 1200, 1536] },
  "10-L2": { file: "layers/10-L2", widths: [828, 1200, 1536], warm: true },
  "10-L3": { file: "layers/10-L3", widths: [828, 1200, 1536] },
  "17-L0": { file: "layers/17-L0", widths: [828, 1200, 1536] },
  "17-L2": { file: "layers/17-L2", widths: [828, 1200, 1536] },
  "06-L0": { file: "layers/06-L0", widths: [828, 1200, 1535] },
  "06-L2": { file: "layers/06-L2", widths: [828, 1200, 1536] },
  "18-L0": { file: "layers/18-L0", widths: [828, 1200, 1536] },
  "18-L1": { file: "layers/18-L1", widths: [828, 1200, 1536], warm: "flame" },
  "22-L0": { file: "layers/22-L0", widths: [828, 1200, 1536] },
  "22-L1": { file: "layers/22-L1", widths: [828, 1200, 1536] },
  "22-L2": { file: "layers/22-L2", widths: [828, 1200, 1536], warm: "flame" },
  "12-L0": { file: "layers/12-L0", widths: [828, 1200, 1535] },
  "12-L1": { file: "layers/12-L1", widths: [828, 1200, 1536] },
  "12-L3": { file: "layers/12-L3", widths: [828, 1200, 1536] },
  // K1 hills
  "02": { file: "Luminous Painted Cloud Bank", widths: [1080, 2172], luma: "light", blur: 3 },
  "03": { file: "Painted Tea Bush and Silver Oak Branch", widths: [828, 1452], blur: 6, trim: true },
  "04c-night": { file: "Realistic Great Hornbill on a Branch", widths: [420, 760], trim: true, night: true },
  // K2 falls
  "07": { file: "Pepper Vine and Cardamom Foliage", widths: [640, 1024], blur: 5, trim: true },
  // K3 backwaters
  // K4 old port
  "11a": { file: "Ancient Roman Merchant Sailing Ship", widths: [360, 640], trim: true, haze: 0.35 },
  "11b": { file: "Weathered Dhow Sailboat Illustration", widths: [360, 640], trim: true, haze: 0.35 },
  "11c": { file: "Traditional Chinese Junk Ship", widths: [360, 640], trim: true, haze: 0.35 },
  "11d": { file: "Historic Wooden Galleon Under Full Sail", widths: [360, 640], trim: true, haze: 0.35 },
  "11e": { file: "Gilded Three-Masted Galleon Profile", widths: [360, 640], trim: true, haze: 0.35 },
  // K5a banyan
  "13": { file: "Banyan Root and Leaf Arch.png", widths: [640, 1024], blur: 2.5 },
  // K6 the week
  "14": { file: "Golden Path Through Tea Hills", widths: [640, 1024] },
  "15": { file: "Golden Beach with Weathered Fishing Boats", widths: [640, 1024] },
  "16": { file: "Sunlit Kerala Courtyard Lotus Pond", widths: [640, 1024] },
  "10p": { file: "Golden Chinese Fishing Nets at Dusk", widths: [640, 1024] },
  // K7 coast
  // K8 art forms
  "19": { file: "Ornate Kathakali Performer in Costume", widths: [560, 1000], trim: true },
  "20p": { file: "Lamps in the Empty Training Hall", widths: [828, 1254] },
  "20a": { file: "Warrior in Dynamic Martial Stance", widths: [560, 1000], trim: true },
  "20b": { file: "Flying Martial Artist in Midair", widths: [560, 1000], trim: true },
  "21": { file: "Graceful Mohiniyattam Dancer", widths: [480, 900], trim: true },
  "23": { file: "Kerala Mural Hornbills Among Banyan Roots", widths: [1080, 1774] },
  // K11 night banyan
  // Shared
  // Only the band where the leaves are, so the fringe keeps the painting's proportions.
  "24": { file: "Black Leaf Canopy Border", widths: [1600], luma: "mask", extract: { left: 0, top: 230, width: 2172, height: 244 } },
  "26": { file: "Warm Cream Stucco Wall Texture", widths: [1200] },
};

const Q = { avif: 50, webp: 76 };
const QA = { avif: 58, webp: 80 };

const src = process.argv[2];
if (!src || !fs.existsSync(src)) {
  console.error('Usage: node scripts/landing-images.mjs "<folder with the delivered PNGs>" [id ...]');
  process.exit(1);
}
const only = process.argv.slice(3);
const files = fs.readdirSync(src);
fs.mkdirSync(OUT, { recursive: true });
const manifest = fs.existsSync(MANIFEST) ? JSON.parse(fs.readFileSync(MANIFEST, "utf8")) : {};

/** Light painted on black → the same light on transparency; dark shapes on white → an alpha mask. */
async function fromLuma(img, mode) {
  const { data, info } = await img.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    const l = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    if (mode === "mask") {
      data[i] = data[i + 1] = data[i + 2] = 0;
      data[i + 3] = 255 - l;
    } else {
      // Keep the warm colour of the mist, normalised so the brightest stroke is near white.
      const m = Math.max(data[i], data[i + 1], data[i + 2], 1);
      data[i] = Math.min(255, (data[i] / m) * 255);
      data[i + 1] = Math.min(255, (data[i + 1] / m) * 255);
      data[i + 2] = Math.min(255, (data[i + 2] / m) * 255);
      data[i + 3] = Math.min(255, l * 1.15);
    }
  }
  return sharp(data, { raw: info });
}

let total = 0;
for (const [id, a] of Object.entries(ASSETS)) {
  if (only.length && !only.includes(id)) continue;
  const file = a.file.startsWith("layers/")
    ? path.join("..", `${a.file}.png`)
    : files.find((f) => f.startsWith(a.file) || f === a.file);
  if (!file || !fs.existsSync(path.join(src, file))) {
    console.warn(`skip ${id}: no file starting "${a.file}"`);
    continue;
  }
  let img = sharp(path.join(src, file));
  const green = await isGreenScreen(path.join(src, file));
  if (green) img = sharp(await (await keyGreen(path.join(src, file), { warm: a.warm })).png().toBuffer());
  const meta = await img.metadata();
  const alpha = Boolean(a.trim || a.luma || meta.hasAlpha || green);

  if (a.extract) img = sharp(await img.extract(a.extract).png().toBuffer());
  if (a.luma) img = await fromLuma(img, a.luma);
  if (a.trim) img = sharp(await img.trim({ threshold: 1 }).png().toBuffer());
  if (a.mirror) img = img.flop();
  if (a.blur) img = img.blur(a.blur);
  if (a.haze) img = img.modulate({ saturation: 1 - a.haze * 0.8, brightness: 1 + a.haze * 0.15 }).linear(1 - a.haze * 0.35, 255 * a.haze * 0.3);
  if (a.night) img = img.modulate({ brightness: 0.55, saturation: 0.85 }).tint({ r: 255, g: 190, b: 130 });
  if (!alpha) img = img.removeAlpha();

  const base = await img.png().toBuffer();
  const { width, height } = await sharp(base).metadata();
  const widths = a.widths.filter((w) => w <= width);
  // Plates keep their full master width for large screens; layers never need more than listed.
  if (!widths.length || (!alpha && widths.at(-1) < width * 0.9)) widths.push(width);
  const q = alpha ? QA : Q;
  let bytes = [];
  for (const w of widths) {
    const resized = sharp(base).resize({ width: w });
    const avif = await resized.clone().avif({ quality: q.avif, effort: 6 }).toBuffer();
    const webp = await resized.clone().webp({ quality: q.webp, alphaQuality: 90, effort: 6 }).toBuffer();
    fs.writeFileSync(path.join(OUT, `${id}-${w}.avif`), avif);
    fs.writeFileSync(path.join(OUT, `${id}-${w}.webp`), webp);
    bytes.push(`${w}:${Math.round(avif.length / 1024)}KB`);
    total += avif.length;
  }
  manifest[id] = { w: width, h: height, widths, alpha };
  console.log(id.padEnd(10), `${width}x${height}`.padEnd(10), bytes.join(" "));
}

fs.mkdirSync(path.dirname(MANIFEST), { recursive: true });
fs.writeFileSync(MANIFEST, `${JSON.stringify(Object.fromEntries(Object.entries(manifest).sort()), null, 2)}\n`);
console.log(`avif total ${Math.round(total / 1024)} KB`);
