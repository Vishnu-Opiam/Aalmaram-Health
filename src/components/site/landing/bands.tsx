import { LANDING } from "@/content/site/landing";
import { ClaimText, MoreLink } from "./parts";

/** For travel agencies, after the story: a plain band, the facts only (Brief §6, agencies second). */
export function AgenciesBand() {
  const c = LANDING.agencies;
  return (
    <section id="agencies" aria-labelledby="agencies-title" className="paper paper-2 s-band">
      <div className="paper-inner">
        <p className="l-eyebrow">For travel agencies</p>
        <h2 id="agencies-title" className="l-display-l">
          {c.title.join(" ")}
        </h2>
        <p className="l-lead">{c.line}</p>
        <ClaimText id="neverMarketToClients" className="l-small" />
        <MoreLink href="/for-travel-agencies">{c.link}</MoreLink>
      </div>
    </section>
  );
}
