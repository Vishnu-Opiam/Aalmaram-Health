#!/usr/bin/env node
/**
 * The islands building themselves (scripts/islands/build.py) → web files.
 *
 *   node scripts/home-builds.mjs "<aalcare-islands render folder>" <id> ...
 *
 * public/home/<id>-build-<width>-<type>.bin  every frame but the last (the page's still is the last):
 *                                     frame count, then each length (uint32 LE), then the files.
 *                                     AVIF, and a small WebP for browsers that cannot read it
 * public/home/<id>-wet.webp           white where there is water: the only part that ripples
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const ROOT = path.resolve(import.meta.dirname, "..");
const OUT = path.join(ROOT, "public/home");
const MANIFEST = path.join(ROOT, "src/components/site/home/images.json");
const [dir, ...ids] = process.argv.slice(2);
if (!ids.length) throw new Error("Usage: node scripts/home-builds.mjs <renders folder> <id> ...");
const manifest = JSON.parse(fs.readFileSync(MANIFEST, "utf8"));
const WIDTHS = (id) => (id.startsWith("hero") ? [560, 1000] : [420, 760]);
const ramp = (b, x) => { const t = Math.min(1, Math.max(0, x / b)); return t * t * (3 - 2 * t); };

for (const id of ids) {
  const src = path.join(dir, `${id}-build`);
  const master = sharp(path.join(dir, "masters", `${id}.png`));
  const full = await master.metadata();
  // The still was trimmed to the island (home-images.mjs); the frames need the very same crop.
  const { info } = await master.clone().trim({ threshold: 6 }).toBuffer({ resolveWithObject: true });
  const crop = async (file) => {
    const { width, height } = await sharp(file).metadata();
    const k = width / full.width;
    const box = { left: Math.round(-info.trimOffsetLeft * k), top: Math.round(-info.trimOffsetTop * k), width: Math.round(info.width * k), height: Math.round(info.height * k) };
    box.width = Math.min(box.width, width - box.left);
    box.height = Math.min(box.height, height - box.top);
    return { width, height, box };
  };
  const files = fs.readdirSync(src).filter((f) => /^\d{4}\.png$/.test(f)).sort().slice(0, -1);
  const [small, big] = WIDTHS(id);
  // Frames pass in a blink, so they carry less than a still would.
  const kinds = [[small, "avif", { quality: 34, effort: 5 }], [big, "avif", { quality: 38, effort: 5 }], [small, "webp", { quality: 45, alphaQuality: 70, effort: 6 }]];
  const packs = kinds.map(() => []);
  await Promise.all(
    files.map(async (f, i) => {
      const { width, height, box } = await crop(path.join(src, f));
      const px = await sharp(path.join(src, f)).toColourspace("srgb").ensureAlpha().raw({ depth: "uchar" }).toBuffer();
      // Same soft frame edge as finish.py gives the still.
      for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
        const a = (y * width + x) * 4 + 3;
        if (px[a]) px[a] *= ramp(width * 0.03, Math.min(x, width - 1 - x)) * ramp(height * 0.03, Math.min(y, height - 1 - y));
        if (px[a] < 3) px.fill(0, a - 3, a + 1);
      }
      const cut = await sharp(px, { raw: { width, height, channels: 4 } }).extract(box).png().toBuffer();
      for (const [n, [w, type, how]] of kinds.entries()) packs[n][i] = await sharp(cut).resize({ width: w, height: Math.round((w * info.height) / info.width), fit: "fill" })[type](how).toBuffer();
    }),
  );
  for (const [n, frames] of packs.entries()) {
    const [w, type] = kinds[n];
    const head = Buffer.alloc(4 + 4 * frames.length);
    head.writeUInt32LE(frames.length, 0);
    frames.forEach((b, i) => head.writeUInt32LE(b.length, 4 + 4 * i));
    fs.writeFileSync(path.join(OUT, `${id}-build-${w}-${type}.bin`), Buffer.concat([head, ...frames]));
    console.log(id, w, type, frames.length, "frames", Math.round(frames.reduce((n, b) => n + b.length, 0) / 1024), "KB");
  }
  const mask = path.join(src, "mask.png");
  const { box } = await crop(mask);
  // Only clear water: seen through a net or railings it would drag them along.
  const clear = await sharp(mask).removeAlpha().extract(box).greyscale().blur(3).threshold(228).png().toBuffer();
  await sharp(clear).blur(1).resize({ width: 420, height: Math.round((420 * info.height) / info.width), fit: "fill" }).greyscale().webp({ quality: 60 }).toFile(path.join(OUT, `${id}-wet.webp`));
  manifest[id].build = WIDTHS(id);
}
fs.writeFileSync(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`);
