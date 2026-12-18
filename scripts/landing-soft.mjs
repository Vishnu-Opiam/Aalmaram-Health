// Out-of-focus copies of the depth layers, for depth of field (docs/website/landing/10).
// Usage: node scripts/landing-soft.mjs [id ...]   (no ids: every layer the scenes use)
// Each copy is small and blurred, so it costs a few KB; landing.css fades between the sharp
// layer and this one as the camera's focus moves, which only touches opacity.
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const OUT = "public/landing";
const LAYERS = [
  "25-L0", "03", "01-L0", "01-L2", "01-L3", "06-L0", "06-L2", "08-L0", "08-L2", "10-L0", "10-L2", "10-L3",
  "12-L0", "12-L1", "12-L3", "17-L0", "17-L2", "22-L0", "22-L1", "22-L2", "30-L0", "30-L1", "31-L0", "31-L2",
];
const ids = process.argv.slice(2).length ? process.argv.slice(2) : LAYERS;

for (const id of ids) {
  // The widest encoded copy is the best source.
  const best = fs
    .readdirSync(OUT)
    .filter((f) => f.startsWith(`${id}-`) && f.endsWith(".webp") && /^\d+$/.test(f.slice(id.length + 1, -5)))
    .sort((a, b) => Number(b.slice(id.length + 1, -5)) - Number(a.slice(id.length + 1, -5)))[0];
  if (!best) {
    console.warn(`skip ${id}: not encoded yet`);
    continue;
  }
  const out = path.join(OUT, `${id}-soft.webp`);
  // Blur at 512 px wide reads like ~10 px of lens blur at full width.
  await sharp(path.join(OUT, best)).resize(512).blur(3.2).webp({ quality: 62, alphaQuality: 80 }).toFile(out);
  console.log(id.padEnd(8), `${Math.round(fs.statSync(out).size / 1024)}KB`);
}
