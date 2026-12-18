// Stack depth layers into one preview, to check they line up before they go on the page.
// node scripts/layer-preview.mjs out.png back.png [layer.png[@dx,dy] ...]
import sharp from "sharp";

const [out, back, ...layers] = process.argv.slice(2);
const base = sharp(back);
const { width, height } = await base.metadata();
const composites = await Promise.all(
  layers.map(async (spec) => {
    const [file, offset = "0,0"] = spec.split("@");
    const [left, top] = offset.split(",").map(Number);
    const input = await sharp(file).resize(width, height, { fit: "fill" }).png().toBuffer();
    return { input, left, top };
  }),
);
const flat = await base.composite(composites).png().toBuffer();
await sharp(flat).resize(900).toFile(out);
