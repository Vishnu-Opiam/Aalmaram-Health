import { ArrowRight } from "lucide-react";
import { AppLink as Link } from "@/components/ui/primitives";
import { claim, vettingClaim } from "@/content/claims";
import { LANDING } from "@/content/site/landing";
import { CONVERSATION_LINE, COORDINATOR } from "@/content/site/shared";
import { cn } from "@/lib/utils";

/**
 * A scene chapter (05 §4): a section whose height is the scroll length, a sticky
 * frame, and a stage that holds the layers. `enter` names how the stage arrives
 * over the chapter before it (landing.css). Server-rendered and complete on its own.
 */
export function Chapter({
  id,
  className,
  tone = "day",
  time,
  enter,
  labelledBy,
  children,
  after,
}: {
  id: string;
  className?: string;
  tone?: "day" | "night";
  time?: string;
  enter?: "mist" | "current" | "fade" | "dark" | "under";
  labelledBy: string;
  children: React.ReactNode;
  /** Content that flows after the pinned stretch (static fallbacks, lists). */
  after?: React.ReactNode;
}) {
  return (
    <section id={id} data-chapter data-tone={tone} data-time={time} data-enter={enter} aria-labelledby={labelledBy} className={cn("ch", className)}>
      <div className="ch-frame">
        <div className="ch-stage">{children}</div>
      </div>
      {after}
    </section>
  );
}

/** A headline whose lines rise out of their own masks (M-TXT-1). Lines are authored, never measured. */
export function Lines({ lines, as: Tag = "h2", id, className }: { lines: readonly string[]; as?: "h1" | "h2" | "h3"; id?: string; className?: string }) {
  return (
    <Tag id={id} className={cn("l-lines", className)}>
      {lines.map((line, i) => (
        <span key={line} className="l-line" style={{ "--i": i } as React.CSSProperties}>
          <span>{line} </span>
        </span>
      ))}
    </Tag>
  );
}

/** The one filled button of a screen: laterite by day, lamp at night. `data-cta` lets the header step aside. */
export function BookButton({ night, className }: { night?: boolean; className?: string }) {
  return (
    <Link href="/talk" data-cta="primary" className={cn("l-btn", night && "l-btn-night", className)}>
      {LANDING.book}
      <ArrowRight className="l-btn-arrow h-5 w-5" aria-hidden="true" />
    </Link>
  );
}

/** Beside every button: the coordinator's name once known, and always the reassurance line. */
export function RealFace({ className }: { className?: string }) {
  const { firstName, photoUrl } = COORDINATOR;
  return (
    <div className={cn("l-face", className)}>
      {photoUrl && firstName && (
        // eslint-disable-next-line @next/next/no-img-element -- a single small local portrait
        <img src={photoUrl} alt="" width={48} height={48} className="h-12 w-12 rounded-full object-cover" />
      )}
      <p>
        {firstName ? `Talk to ${firstName}. ` : ""}
        {CONVERSATION_LINE}
      </p>
    </div>
  );
}

/** The trust strip (Brief §4): approved claims only, and the way to what they mean. */
export function TrustStrip({ providersChecked, className }: { providersChecked: boolean; className?: string }) {
  const items = [claim("trustStripLab"), claim("trustStripPartner"), vettingClaim(providersChecked)].filter((t): t is string => !!t);
  return (
    <ul className={cn("l-trust", className)}>
      {items.map((text) => (
        <li key={text}>{text}</li>
      ))}
      <li>
        <Link href="/is-it-safe#nabl" className="l-link">
          What this means
        </Link>
      </li>
    </ul>
  );
}

/** A quiet text link with an arrow. */
export function MoreLink({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) {
  return (
    <Link href={href} className={cn("l-link l-more", className)}>
      {children} <ArrowRight className="h-5 w-5" aria-hidden="true" />
    </Link>
  );
}

/** A claim as a paragraph, or nothing while it waits for approval. */
export function ClaimText({ id, className }: { id: Parameters<typeof claim>[0]; className?: string }) {
  const text = claim(id);
  return text ? <p className={className}>{text}</p> : null;
}
