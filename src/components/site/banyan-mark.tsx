import { cn } from "@/lib/utils";

// On its own so the landing page does not load the link and image code the other cues need.
/**
 * The banyan: long life, shelter, staying rooted. A placeholder drawing (canopy,
 * trunk, aerial roots) until the final artwork arrives (Brief §10).
 */
export function BanyanMark({ className, title }: { className?: string; title?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={cn("h-8 w-8", className)} role={title ? "img" : undefined} aria-hidden={title ? undefined : true} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      {title && <title>{title}</title>}
      <path d="M6 22c0-8 8-14 18-14s18 6 18 14c0 3-3 5-6 5H12c-3 0-6-2-6-5Z" />
      <path d="M24 27v15M18 42h12" />
      <path d="M13 27v9M35 27v9M19 27v6M29 27v6" />
    </svg>
  );
}
