// Green-screen keying for generated layers that come back on #00FF00 instead of real alpha.
import sharp from "sharp";

/**
 * Returns a sharp image with the green removed and green spill pulled out of the edges.
 * warm: also pulls green-leaning colours toward cream, for see-through things (net cloth) the generator tinted with the screen;
 * "flame" pulls them toward orange instead.
 */
export async function keyGreen(input, { warm = false } = {}) {
  const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
    const spill = g - Math.max(r, b);
    // Fully green above 90, fully kept below 25, a soft ramp between for painted edges.
    const keep = Math.min(1, Math.max(0, (90 - spill) / 65));
    data[i + 3] = Math.round(data[i + 3] * keep);
    if (spill > 0) data[i + 1] = Math.max(r, b);
    // Lemon and lime read green against a pink sky; cream is what the cloth is. Orange wood (g < 0.86 r) is left alone.
    // Flames keyed off green come out lime; fire is orange to yellow, so cap green under red.
    if (warm === "flame") {
      if (data[i + 1] > r * 0.8) data[i + 1] = Math.round(r * 0.8);
      // Pure yellow with no blue at all also reads lime on a dark wall; a little blue makes it amber.
      data[i + 2] = Math.max(data[i + 2], Math.round(r * 0.3));
    } else if (warm && data[i + 1] > r * 0.86) {
      data[i + 1] = Math.round(r * 0.86 + (data[i + 1] - r * 0.86) * 0.3);
      data[i + 2] = Math.max(b, Math.round(r * 0.66));
    }
  }
  return sharp(data, { raw: info });
}

/** True when the image is mostly flat green: the generator ignored "transparent". */
export async function isGreenScreen(input) {
  const { data } = await sharp(input).resize(64, 64, { fit: "fill" }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  let green = 0;
  for (let i = 0; i < data.length; i += 3) if (data[i + 1] > 180 && data[i] < 90 && data[i + 2] < 90) green++;
  return green > (64 * 64) / 4;
}
