import { cn } from "@/lib/utils";
import images from "./images.json";

/**
 * The homepage paintings, pre-encoded by scripts/landing-images.mjs into fixed
 * AVIF and WebP widths (05 §5). A plain <picture>, not next/image: the bytes are
 * decided at encode time, and the hero needs no optimiser round trip.
 * Every painting is decorative; what it says is always in the text beside it.
 */
export type ImageId = keyof typeof images;

const srcSet = (id: ImageId, type: "avif" | "webp") => images[id].widths.map((w) => `/landing/${id}-${w}.${type} ${w}w`).join(", ");

/** Portrait plates replace landscape ones on tall screens, so a phone never downloads the wide painting. */
const PORTRAIT = "(max-aspect-ratio: 5/6)";

export function Pic({
  id,
  portrait,
  sizes = "100vw",
  className,
  priority,
  style,
}: {
  id: ImageId;
  /** The tall version of this plate. */
  portrait?: ImageId;
  sizes?: string;
  className?: string;
  /** The hero plate: fetched first, never lazy. */
  priority?: boolean;
  style?: React.CSSProperties;
}) {
  const { w, h, widths } = images[id];
  return (
    <picture>
      {portrait && <source media={PORTRAIT} type="image/avif" srcSet={srcSet(portrait, "avif")} sizes={sizes} />}
      {portrait && <source media={PORTRAIT} type="image/webp" srcSet={srcSet(portrait, "webp")} sizes={sizes} />}
      <source type="image/avif" srcSet={srcSet(id, "avif")} sizes={sizes} />
      {/* eslint-disable-next-line @next/next/no-img-element -- pre-encoded files, see above */}
      <img
        src={`/landing/${id}-${widths.at(-1)}.webp`}
        srcSet={srcSet(id, "webp")}
        sizes={sizes}
        width={w}
        height={h}
        alt=""
        draggable={false}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : undefined}
        decoding={priority ? "sync" : "async"}
        className={cn("l-img", className)}
        style={style}
      />
    </picture>
  );
}

/** The width-to-height ratio of a painting, for boxes that must match it. */
export const ratio = (id: ImageId) => images[id].w / images[id].h;
