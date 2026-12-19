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
  // The "Next year" story (docs/website/landing/12, 13): plates, then cut-outs on green.
  "n1-room": { file: "layers/n1-room", widths: [828, 1200, 1536] },
  "n1-card": { file: "layers/n1-card", widths: [828, 1200, 1536] },
  "n7-room": { file: "layers/n7-room", widths: [828, 1200, 1536] },
  "n2-table": { file: "layers/n2-table", widths: [828, 1200, 1536] },
  "n4-sky": { file: "layers/n4-sky", widths: [828, 1200, 1536] },
  "n4-hall": { file: "layers/n4-hall", widths: [828, 1200, 1536] },
  "n5-room": { file: "layers/n5-room", widths: [828, 1200, 1536] },
  // The same photograph with breakfast brought in: only the desk, crossfaded over the room.
  "n5-breakfast": { file: "layers/n5-breakfast", widths: [280], extract: { left: 480, top: 470, width: 280, height: 160 } },
  // The cabin wall keeps its window open (keyed), so the sky shows through it.
  "n4-cabin": { file: "layers/n4-cabin", widths: [828, 1200, 1536], green: true },
  "n1-her": { file: "layers/n1-her", widths: [360, 590], trim: true, green: true },
  "n7-her": { file: "layers/n7-her", widths: [200, 288], trim: true, green: true },
  // The arrivals photograph in three takes (empty hall, the man with the card, her): full frame, untrimmed, so they stay registered.
  "n4-man": { file: "layers/n4-man", widths: [828, 1200, 1536], green: true },
  "n4-her": { file: "layers/n4-her", widths: [828, 1200, 1536], green: true },
  "n2-s1": { file: "layers/n2-s1", widths: [320, 649], trim: true, green: true },
  "n2-s2": { file: "layers/n2-s2", widths: [240, 462], trim: true, green: true },
  "n2-s3": { file: "layers/n2-s3", widths: [220, 412], trim: true, green: true },
  "n2-s4": { file: "layers/n2-s4", widths: [300, 572], trim: true, green: true },
  "n2-s5": { file: "layers/n2-s5", widths: [320, 608], trim: true, green: true },
  // The planning clutter (S2): the laptop and phone keep their screens open (keyed) for the HTML pages behind.
  "n2-laptop": { file: "layers/n2-laptop", widths: [360, 518], trim: true, green: true },
  "n2-phone": { file: "layers/n2-phone", widths: [160, 207], trim: true, green: true },
  "n2-receipt": { file: "layers/n2-receipt", widths: [160, 206], trim: true, green: true },
  "n2-bill": { file: "layers/n2-bill", widths: [200, 296], trim: true, green: true },
  "n2-ticket": { file: "layers/n2-ticket", widths: [260, 457], trim: true, green: true },
  "n2-sticky1": { file: "layers/n2-sticky1", widths: [160, 226], trim: true, green: true },
  "n2-sticky2": { file: "layers/n2-sticky2", widths: [160, 221], trim: true, green: true },
  "n2-passport": { file: "layers/n2-passport", widths: [180, 260], trim: true, green: true },
  "n2-map": { file: "layers/n2-map", widths: [260, 458], trim: true, green: true },
  "n2-pen": { file: "layers/n2-pen", widths: [220, 450], trim: true, green: true },
  "n4-cloud1": { file: "layers/n4-cloud1", widths: [640, 1304], trim: true, green: true },
  "n4-cloud2": { file: "layers/n4-cloud2", widths: [520, 1036], trim: true, green: true },
  "n4-cloud3": { file: "layers/n4-cloud3", widths: [560, 1134], trim: true, green: true },
  "n5-hand": { file: "layers/n5-hand", widths: [300, 604], trim: true, green: true },
  // The banyan's four roots are real photographs (photo-credits.md), round-cropped by CSS.
  "n6-r1": { file: "photos/n6-p1.jpg", widths: [240, 480] },
  "n6-r2": { file: "photos/n6-p2.jpg", widths: [240, 480] },
  "n6-r3": { file: "photos/n6-p3.jpg", widths: [240, 480] },
  "n6-r4": { file: "photos/n6-p4.jpg", widths: [240, 480] },
  "n3-gather": { file: "layers/n3-gather", widths: [768, 1536] },
  "n3-folder": { file: "layers/n3-folder", widths: [768, 1536] },
  "n4-wing": { file: "layers/n4-wing", widths: [768, 1536] },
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
  "22-L0": { file: "layers/22-L0", widths: [828, 1200, 1536] },
  "22-L1": { file: "layers/22-L1", widths: [828, 1200, 1536] },
  "22-L2": { file: "layers/22-L2", widths: [828, 1200, 1536], warm: "flame" },
  // Hero: the far view, then the veranda and the traveller on green.
  "30-L0": { file: "layers/30-L0", widths: [828, 1200, 1536] },
  "30-L1": { file: "layers/30-L1", widths: [828, 1200, 1536] },
  // How it works: the bank with its three landings, then the prow of our boat on green.
  "31-L0": { file: "layers/31-L0", widths: [828, 1200, 1536] },
  // Only the prow: the frond and water hyacinth of the generated layer read as stickers at this size.
  "31-L2": { file: "layers/31-L2", widths: [480, 728], extract: { left: 0, top: 500, width: 760, height: 524 }, trim: true },
  // The health days, one painting per moment; the agency's street in the UK.
  "32-roof": { file: "layers/32-roof", widths: [828, 1200, 1536] },
  "32-gate": { file: "layers/32-gate", widths: [828, 1200, 1536] },
  "32-porch": { file: "layers/32-porch", widths: [828, 1200, 1536] },
  "32-mv": { file: "layers/32-mv", widths: [828, 1200, 1536] },
  "32-pool": { file: "layers/32-pool", widths: [828, 1200, 1536] },
  "32-desk": { file: "layers/32-desk", widths: [828, 1200, 1536] },
  "33": { file: "layers/33", widths: [828, 1200, 1536] },
  // K8 courtyard: the plate, then each performer cut out on green (cream cloth despilled warm).
  "25-L0": { file: "layers/25-L0", widths: [828, 1200, 1536] },
  "25-kk": { file: "layers/25-kk", widths: [480, 920], trim: true, warm: true },
  "25-mo": { file: "layers/25-mo", widths: [480, 860], trim: true, warm: true },
  "25-ka": { file: "layers/25-ka", widths: [480, 860], trim: true, warm: true },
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
  "14": { file: "photos/14.jpg", widths: [640, 1024] },
  "15": { file: "photos/15.jpg", widths: [640, 1024] },
  "16": { file: "photos/16.jpg", widths: [640, 1024] },
  "10p": { file: "photos/10p.jpg", widths: [640, 1024] },
  // K7 coast
  // K8 art forms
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
  // "photos/…" are the real photographs (docs/website/landing/photo-credits.md), also next to the delivered folder.
  const file = a.file.startsWith("layers/")
    ? path.join("..", `${a.file}.png`)
    : a.file.startsWith("photos/")
      ? path.join("..", a.file)
      : files.find((f) => f.startsWith(a.file) || f === a.file);
  if (!file || !fs.existsSync(path.join(src, file))) {
    console.warn(`skip ${id}: no file starting "${a.file}"`);
    continue;
  }
  let img = sharp(path.join(src, file));
  // A cut-out that fills most of its crop fools the detector; recipes cut from a green sheet say so.
  const green = a.green || (await isGreenScreen(path.join(src, file)));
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
  // A listed width above a trimmed cut-out means "its full size": keep that too.
  if (!widths.length || (!alpha && widths.at(-1) < width * 0.9) || (a.widths.some((w) => w > width) && widths.at(-1) !== width)) widths.push(width);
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
