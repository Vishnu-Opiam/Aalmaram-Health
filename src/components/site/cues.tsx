import { AppLink as Link } from "@/components/ui/primitives";
import { claim, vettingClaim } from "@/content/claims";
import { CONVERSATION_LINE, COORDINATOR } from "@/content/site/shared";
import { cn } from "@/lib/utils";

/**
 * The site's small cues (Positioning Brief §4 "MicroStimuli"): each does one job
 * at the moment someone decides. Every cue that carries a claim renders nothing
 * until the claim registry allows it.
 */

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

/** Next to the main call to action on Home, The Health Check, Is it safe? and For travel agencies. */
/** `providersChecked` comes from the vetting records (loadSiteTrust); without it the vetting line waits for approval. */
export function TrustStrip({ tone = "night", className, providersChecked = false }: { tone?: "night" | "mist"; className?: string; providersChecked?: boolean }) {
  const items = [claim("trustStripLab"), claim("trustStripPartner"), vettingClaim(providersChecked)].filter((t): t is string => !!t);
  return (
    <div data-cue="trust-strip" className={cn("flex flex-wrap items-start gap-x-6 gap-y-3 text-[16px] leading-snug", tone === "mist" ? "text-mist-ink" : "text-night-ink", className)}>
      <BanyanMark className="mt-0.5 h-7 w-7 shrink-0" />
      <ul className="flex max-w-[44rem] flex-1 flex-wrap gap-x-6 gap-y-2">
        {items.map((text) => (
          <li key={text}>{text}</li>
        ))}
        <li>
          <Link href="/is-it-safe#nabl" className="underline underline-offset-4">
            What this means
          </Link>
        </li>
      </ul>
    </div>
  );
}

/** Three days "Health", the rest "Kerala's history and culture". Words carry the meaning, not only colour. */
export function ThreePlusFourBar({ totalDays = 7, tone = "night", className }: { totalDays?: number; tone?: "night" | "mist"; className?: string }) {
  const rest = totalDays - 3;
  return (
    <figure data-cue="three-plus-four" className={cn("w-full", className)}>
      <div className="flex h-16 w-full overflow-hidden rounded-full text-[16px] font-medium sm:h-20 sm:text-[18px]" role="img" aria-label={`${totalDays} days: 3 days for health, ${rest} days for Kerala's history and culture`}>
        <div className="flex items-center justify-center bg-brass px-4 text-night" style={{ flexGrow: 3 }}>
          3 days · Health
        </div>
        <div className={cn("flex items-center justify-center px-4", tone === "mist" ? "bg-night text-night-ink" : "bg-mist text-mist-ink")} style={{ flexGrow: rest }}>
          {rest} days · Kerala&apos;s history and culture
        </div>
      </div>
      <figcaption className={cn("mt-3 text-[16px]", tone === "mist" ? "text-mist-muted" : "text-night-muted")}>
        The three health days can fall anywhere in your week, never straight after a long flight.
      </figcaption>
    </figure>
  );
}

/**
 * The UK price for the same tests, then ours, large and side by side, with the
 * source underneath. Hidden until our price and fee are confirmed (see
 * site-package.ts): one number alone would invite a question we cannot answer yet.
 */
export function TwoNumbers({ prices, className, tone = "mist" }: { prices: { ours: string; uk: string } | null; className?: string; tone?: "night" | "mist" }) {
  if (!prices) return null;
  const { ours, uk } = prices;
  const muted = tone === "mist" ? "text-mist-muted" : "text-night-muted";
  return (
    <figure data-cue="two-numbers" className={className}>
      <div className="grid gap-8 sm:grid-cols-2">
        <div>
          <p className={cn("text-[16px]", muted)}>The same tests, bought one by one in the UK</p>
          <p className="site-display mt-2 text-[clamp(3rem,2rem+4vw,6rem)] leading-none tabular-nums">{uk}</p>
        </div>
        <div>
          <p className={cn("text-[16px]", muted)}>The Aal Care Preventive Health Check</p>
          <p className="site-display mt-2 text-[clamp(3rem,2rem+4vw,6rem)] leading-none tabular-nums">{ours}</p>
        </div>
      </div>
      <figcaption className={cn("mt-6 max-w-[40rem] text-[15px] leading-relaxed", muted)}>
        {claim("priceLabel")} UK figure: {CLAIM_SOURCE_UK}
      </figcaption>
    </figure>
  );
}

const CLAIM_SOURCE_UK = "published UK self-pay prices for the same tests, without consultation fees.";

/** An English report in UK units and the GP letter. Waits on MediVision's format and a photograph. */
export function TakeHomePack() {
  const text = claim("gpReadyFormat");
  if (!text) return null;
  return (
    <p data-cue="take-home-pack" className="site-lead">
      {text}
    </p>
  );
}

/**
 * Beside every "Book a free conversation": the coordinator's face and first name
 * once we have them, and always the reassurance line.
 */
export function RealFace({ tone = "night", className }: { tone?: "night" | "mist"; className?: string }) {
  const { firstName, photoUrl } = COORDINATOR;
  return (
    <div data-cue="real-face" className={cn("flex items-center gap-3", className)}>
      {photoUrl && firstName && (
        // eslint-disable-next-line @next/next/no-img-element -- a single small local portrait
        <img src={photoUrl} alt="" width={48} height={48} className="h-12 w-12 rounded-full object-cover" />
      )}
      <p className={cn("text-[15px]", tone === "mist" ? "text-mist-muted" : "text-night-ink/90")}>
        {firstName ? `Talk to ${firstName}. ` : ""}
        {CONVERSATION_LINE}
      </p>
    </div>
  );
}
