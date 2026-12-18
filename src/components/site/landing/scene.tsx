import { cn } from "@/lib/utils";
import { type ImageId, Pic } from "./img";

/**
 * Depth-layer scenes (docs/website/landing/10). A scene is a 3:2 box that covers the
 * frame the way the painting would, so every layer, boat and bird is placed in the
 * painting's own coordinates (percent of the scene) and still lines up on any screen.
 * landing.css moves each layer by its depth as the chapter scrolls.
 */

/** Layers fill a 3:2 scene that is never narrower than the screen nor shorter than it. */
const SCENE_SIZES = "(max-aspect-ratio: 3/2) 150vh, 100vw";

export function Scene({
  className,
  focusX = 0.5,
  focusY = 0.5,
  children,
}: {
  className?: string;
  /** Which part of the painting stays on screen when the screen is narrower than 3:2 (0 left, 1 right). */
  focusX?: number;
  focusY?: number;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("scene", className)} style={{ "--fx": focusX, "--fy": focusY } as React.CSSProperties} aria-hidden="true">
      {children}
    </div>
  );
}

/**
 * Layers with an out-of-focus copy (scripts/landing-soft.mjs). landing.css fades that copy in
 * by how far the layer is from the camera focus, which is the depth of field.
 */
const SOFT = new Set<string>([
  "01-L0", "01-L2", "01-L3", "03", "25-L0", "06-L0", "06-L2", "08-L0", "08-L2", "10-L0", "10-L2", "10-L3",
  "12-L0", "12-L1", "12-L3", "17-L0", "17-L2", "22-L0", "22-L1", "22-L2", "30-L0", "30-L1", "31-L0",
]);

/** One painted depth: 0 is the far sky, 1 moves with the page. Children ride on the same depth. */
export function Depth({
  id,
  d,
  className,
  priority,
  sizes = SCENE_SIZES,
  water,
  children,
}: {
  id?: ImageId;
  d: number;
  className?: string;
  priority?: boolean;
  sizes?: string;
  /** Moving water below a line: h is where it starts (fraction of the height), sun the glitter x. */
  water?: { h: number; sun?: number; amp?: number };
  children?: React.ReactNode;
}) {
  return (
    <div className={cn("px", className)} style={{ "--d": d } as React.CSSProperties} aria-hidden="true">
      {id && <Pic id={id} sizes={sizes} priority={priority} className="fill" />}
      {water && (
        <canvas
          className="water"
          data-water=""
          data-h={water.h}
          data-sun={water.sun}
          data-amp={water.amp}
          style={{ height: `${(1 - water.h) * 100}%` }}
        />
      )}
      {id && SOFT.has(id) && (
        // A 512px blurred copy: no responsive set needed, and it must never compete with the LCP.
        // eslint-disable-next-line @next/next/no-img-element
        <img className="soft" src={`/landing/${id}-soft.webp`} alt="" decoding="async" loading={priority ? "eager" : "lazy"} fetchPriority="low" />
      )}
      {children}
    </div>
  );
}

/** Frame size of each sprite strip (scripts/landing-sprites.mjs prints it). */
const SPRITES = {
  "04-fly": { w: 306, h: 300, frames: 6 },
  "04-land": { w: 326, h: 300, frames: 6 },
  "09-fly": { w: 195, h: 200, frames: 6 },
} as const;
export type SpriteId = keyof typeof SPRITES;

/**
 * A wingbeat (or landing) cut into frames, stepped by CSS. The box is one frame; the strip
 * inside slides a frame at a time. `className` places and moves the box; `beat` is one cycle.
 */
export function Sprite({ id, className, beat }: { id: SpriteId; className?: string; beat?: string }) {
  const { w, h, frames } = SPRITES[id];
  return (
    <div
      className={cn("sprite", className)}
      style={{ "--frames": frames, "--beat": beat, aspectRatio: `${w} / ${h}` } as React.CSSProperties}
      aria-hidden="true"
    >
      <div
        className="sprite-strip"
        style={{ backgroundImage: `image-set(url(/landing/${id}.avif) type("image/avif"), url(/landing/${id}.webp) type("image/webp"))` }}
      />
    </div>
  );
}
