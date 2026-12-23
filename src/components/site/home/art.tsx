import { cn } from "@/lib/utils";
import images from "./images.json";

const MANIFEST: Record<string, { w: number; h: number; widths: number[]; build?: number[] }> = images;

/**
 * A landing-page cut-out or plate, pre-encoded by scripts/home-images.mjs. Every one is
 * decorative (a model of a place, never a photograph of ours), so alt is empty unless the
 * picture says something the text does not. Until a file exists, a labelled box holds its place.
 */
export function Art({ id, sizes, alt = "", className, priority }: { id: string; sizes: string; alt?: string; className?: string; priority?: boolean }) {
  const image = MANIFEST[id];
  if (!image) return <span className={cn("hp-art hp-art-missing", className)} data-missing={id} aria-hidden="true" />;
  const set = (type: string) => image.widths.map((w) => `/home/${id}-${w}.${type} ${w}w`).join(", ");
  return (
    <picture>
      <source type="image/avif" srcSet={set("avif")} sizes={sizes} />
      {/* eslint-disable-next-line @next/next/no-img-element -- pre-encoded files, see above */}
      <img
        src={`/home/${id}-${image.widths.at(-1)}.webp`}
        srcSet={set("webp")}
        sizes={sizes}
        width={image.w}
        height={image.h}
        alt={alt}
        draggable={false}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : undefined}
        decoding="async"
        className={cn("hp-art", className)}
      />
    </picture>
  );
}

/**
 * A picture whose water moves (living.ts), `metres` wide as modelled. With `build`, scrolling builds the
 * island from its film (or its arrival on screen does) once scripts/home-builds.mjs has made one. `open` is a sea without an island.
 */
export function Living({ metres, build, open, ...art }: Parameters<typeof Art>[0] & { metres: number; build?: boolean | "arrive"; open?: boolean }) {
  return (
    <div className="hp-living">
      <Art {...art} />
      {(open || MANIFEST[art.id]?.build) && <canvas aria-hidden="true" data-isle={art.id} data-metres={metres} data-open={open || undefined} data-arrive={build === "arrive" || undefined} data-build={build ? MANIFEST[art.id].build?.join() : undefined} />}
    </div>
  );
}
