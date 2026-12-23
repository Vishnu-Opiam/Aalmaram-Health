import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import images from "@/components/site/home/images.json";

const home = path.resolve(__dirname, "../../public/home");
const films = Object.entries(images as Record<string, { build?: number[] }>).filter(([, image]) => image.build);

/** living.ts reads these by offset, so a half-written pack would show as a broken island. */
describe("the islands' building films", () => {
  it("exist for the hero and all five stories", () => {
    expect(films.map(([id]) => id)).toEqual(["hero-island", "isle-ayurveda", "isle-fun", "isle-heritage", "isle-nature", "isle-refresh"]);
  });

  it.each(films.flatMap(([id, { build }]) => [`${id}-build-${build![0]}-avif`, `${id}-build-${build![1]}-avif`, `${id}-build-${build![0]}-webp`]))("%s is whole", (name) => {
    const pack = fs.readFileSync(path.join(home, `${name}.bin`));
    const count = pack.readUInt32LE(0);
    expect(count).toBe(59);
    let end = 4 + 4 * count;
    for (let i = 0; i < count; i++) {
      expect(pack.toString("latin1", end, end + 12)).toMatch(name.endsWith("avif") ? /ftypavif/ : /^RIFF.{4}WEBP/s);
      end += pack.readUInt32LE(4 + 4 * i);
    }
    expect(end).toBe(pack.length);
  });

  it("come with a map of where the water is", () => {
    for (const [id] of films) expect(fs.existsSync(path.join(home, `${id}-wet.webp`)), id).toBe(true);
  });
});
