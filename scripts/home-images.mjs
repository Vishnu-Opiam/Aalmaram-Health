#!/usr/bin/env node
/**
 * Main landing page images (docs/website/main-landing/IMAGE-STYLE-GUIDE.md) → web files.
 *
 *   node scripts/home-images.mjs "<folder with the approved masters>" [id ...]
 *
 * Masters (<id>.png) stay outside the repo. Writes public/home/<id>-<width>.avif/.webp and
 * the sizes the page needs to src/components/site/home/images.json.
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { isGreenScreen, keyGreen } from "./landing-key.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const OUT = path.join(ROOT, "public/home");
const MANIFEST = path.join(ROOT, "src/components/site/home/images.json");
const [dir, ...only] = process.argv.slice(2);
if (!dir) throw new Error("Usage: node scripts/home-images.mjs <masters folder> [id ...]");

/** Output widths by kind; never above the master. */
const WIDTHS = { hero: [480, 680, 900, 1400], isle: [420, 760], obj: [240, 480], cloud: [420, 900], leaf: [120, 240], near: [360, 720], far: [900, 1700], under: [828, 1400, 1920], water: [900, 1700] };

const manifest = fs.existsSync(MANIFEST) ? JSON.parse(fs.readFileSync(MANIFEST, "utf8")) : {};
fs.mkdirSync(OUT, { recursive: true });
for (const file of fs.readdirSync(dir).filter((f) => f.endsWith(".png")).sort()) {
  const id = file.slice(0, -4);
  if (only.length && !only.includes(id)) continue;
  const kind = id.split("-")[0];
  const src = path.join(dir, file);
  let img = (await isGreenScreen(src)) ? await keyGreen(src) : sharp(src);
  const { hasAlpha } = await img.metadata();
  // Trim to the cut-out itself, so CSS places the object and not its empty margin.
  const trim = hasAlpha && !["near", "under"].includes(kind);
  const buf = await (trim ? img.trim({ threshold: 6 }) : img).png().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = buf.info;
  const widths = [...new Set((WIDTHS[kind] ?? [900]).map((x) => Math.min(x, w)))];
  for (const old of fs.readdirSync(OUT).filter((f) => f.replace(/-\d+\.\w+$/, "") === id)) fs.rmSync(path.join(OUT, old));
  for (const width of widths) {
    const r = sharp(buf.data).resize({ width });
    // The hero is what a phone waits for first, so it gives up a little quality for weight.
    await r.clone().avif({ quality: kind === "hero" ? 44 : 52, effort: 6 }).toFile(path.join(OUT, `${id}-${width}.avif`));
    await r.clone().webp({ quality: 78, alphaQuality: 85 }).toFile(path.join(OUT, `${id}-${width}.webp`));
  }
  manifest[id] = { w, h, widths };
  console.log(id, `${w}x${h}`, widths.map((x) => `${x}: ${Math.round(fs.statSync(path.join(OUT, `${id}-${x}.avif`)).size / 1024)} KB`).join(", "));
}
fs.writeFileSync(MANIFEST, `${JSON.stringify(Object.fromEntries(Object.entries(manifest).sort()), null, 2)}\n`);
