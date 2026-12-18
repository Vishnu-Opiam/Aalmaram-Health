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
  // K1 hills
  "01": { file: "Munnar Tea Hills at Sunrise", widths: [828, 1200, 1536] },
  "01m": { file: "Sunrise Tea Hills and Mist", widths: [640, 1024] },
  "02": { file: "Luminous Painted Cloud Bank", widths: [1080, 2172], luma: "light", blur: 3 },
  "03": { file: "Painted Tea Bush and Silver Oak Branch", widths: [828, 1452], blur: 6, trim: true },
  "04a": { file: "Great Hornbill in Flight", widths: [480, 900], trim: true, mirror: true },
  "04c": { file: "Realistic Great Hornbill on a Branch", widths: [420, 760], trim: true },
  "04c-night": { file: "Realistic Great Hornbill on a Branch", widths: [420, 760], trim: true, night: true },
  // K2 falls
  "06": { file: "Golden Forest Waterfall in Mist", widths: [828, 1200, 1536] },
  "06m": { file: "Sunlit Forest Waterfall and River", widths: [640, 1024] },
  "07": { file: "Pepper Vine and Cardamom Foliage", widths: [640, 1024], blur: 5, trim: true },
  // K3 backwaters
  "08": { file: "Misty Tropical Backwater at Dawn", widths: [828, 1200, 1536] },
  "08m": { file: "Tropical Palms at Morning", widths: [640, 1024] },
  "08b": { file: "Kerala Woven Canopy Boat", widths: [360, 720], trim: true, haze: 0.25 },
  "09a": { file: "White-Throated Kingfisher on Weathered Post", widths: [360, 720], trim: true, blur: 1.2 },
  "09b": { file: "White-Throated Kingfisher Taking Flight", widths: [360, 720], trim: true },
  // K4 old port
  "10": { file: "Golden-Hour Fishing Nets by the Sea", widths: [828, 1200, 1536] },
  "10m": { file: "Golden Chinese Fishing Nets at Dusk", widths: [640, 1024] },
  "11a": { file: "Ancient Roman Merchant Sailing Ship", widths: [360, 640], trim: true, haze: 0.35 },
  "11b": { file: "Weathered Dhow Sailboat Illustration", widths: [360, 640], trim: true, haze: 0.35 },
  "11c": { file: "Traditional Chinese Junk Ship", widths: [360, 640], trim: true, haze: 0.35 },
  "11d": { file: "Historic Wooden Galleon Under Full Sail", widths: [360, 640], trim: true, haze: 0.35 },
  "11e": { file: "Gilded Three-Masted Galleon Profile", widths: [360, 640], trim: true, haze: 0.35 },
  // K5a banyan
  "12": { file: "Sunlit Banyan Courtyard with Ringed Bench", widths: [828, 1200, 1536] },
  "12m": { file: "Ancient Banyan in Warm Afternoon Light", widths: [640, 1024] },
  "13": { file: "Banyan Root and Leaf Arch.png", widths: [640, 1024], blur: 2.5 },
  // K6 the week
  "14": { file: "Golden Path Through Tea Hills", widths: [640, 1024] },
  "15": { file: "Golden Beach with Weathered Fishing Boats", widths: [640, 1024] },
  "16": { file: "Sunlit Kerala Courtyard Lotus Pond", widths: [640, 1024] },
  "10p": { file: "Golden Chinese Fishing Nets at Dusk", widths: [640, 1024] },
  "08p": { file: "Tropical Palms at Morning", widths: [640, 1024] },
  // K7 coast
  "17": { file: "Golden Coastal Cliffs at Sunset", widths: [828, 1200, 1536] },
  // K8 art forms
  "18": { file: "Lamplit Traditional Stage at Night", widths: [828, 1200, 1672] },
  "18m": { file: "Kerala Pavilion by Lamplight", widths: [640, 1024] },
  "19": { file: "Ornate Kathakali Performer in Costume", widths: [560, 1000], trim: true },
  "20p": { file: "Lamps in the Empty Training Hall", widths: [828, 1254] },
  "20a": { file: "Warrior in Dynamic Martial Stance", widths: [560, 1000], trim: true },
  "20b": { file: "Flying Martial Artist in Midair", widths: [560, 1000], trim: true },
  "21": { file: "Graceful Mohiniyattam Dancer", widths: [480, 900], trim: true },
  "23": { file: "Kerala Mural Hornbills Among Banyan Roots", widths: [1080, 1774] },
  "25": { file: "Painterly Golden Teardrop Flame", widths: [160, 320], trim: true },
  // K11 night banyan
  "22": { file: "Banyan Courtyard Under Lamplight", widths: [828, 1200, 1536] },
  "22m": { file: "Nilavilakku Beneath the Banyan Tree-1", widths: [640, 1024] },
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
  const file = files.find((f) => f.startsWith(a.file) || f === a.file);
  if (!file) {
    console.warn(`skip ${id}: no file starting "${a.file}"`);
    continue;
  }
  let img = sharp(path.join(src, file));
  const meta = await img.metadata();
  const alpha = Boolean(a.trim || a.luma || meta.hasAlpha);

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
