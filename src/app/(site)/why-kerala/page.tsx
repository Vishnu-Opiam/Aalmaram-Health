import type { Metadata } from "next";
import { Band, BookButton, ClosingCta, PageHero, Points } from "@/components/site/blocks";
import { RealFace } from "@/components/site/cues";
import { claim } from "@/content/claims";
import { WHY_KERALA_PAGE as PAGE, YOUR_WEEK_PAGE } from "@/content/site/pages";
import { PHOTOS } from "@/content/site/photos";

export const metadata: Metadata = {
  title: "Why Kerala",
  description: PAGE.intro,
};

/** Why Kerala, health reasons first (Brief §6 "Why Kerala"): MediVision and NABL, not a list of hospitals. */
export default function WhyKeralaPage() {
  const yearRound = claim("yearRoundAvailability");
  const visa = claim("visa");
  return (
    <>
      <PageHero title={PAGE.title} intro={PAGE.intro} photo={PHOTOS.river}>
        <BookButton />
        <RealFace />
      </PageHero>

      <Band id="health-check" title="Why come here for a health check" tone="mist">
        <ul data-rise className="grid gap-x-12 gap-y-12 lg:grid-cols-2">
          {PAGE.healthCheck.map((item) => (
            <li key={item.title}>
              <h3 className="site-display text-[clamp(1.75rem,1.3rem+1.2vw,2.4rem)] leading-tight">{item.title}</h3>
              <p className="mt-3 leading-relaxed text-mist-muted">{item.text}</p>
              {"sources" in item && item.sources && (
                <p className="mt-2 text-[15px] text-mist-muted">
                  Sources:{" "}
                  {item.sources.map((s, i) => (
                    <span key={s.href}>
                      <a href={s.href} className="underline underline-offset-2" rel="noopener noreferrer">{s.label}</a>
                      {i < item.sources!.length - 1 ? ", " : ""}
                    </span>
                  ))}
                </p>
              )}
            </li>
          ))}
        </ul>
      </Band>

      <Band id="ayurveda" title={YOUR_WEEK_PAGE.ayurveda.title}>
        <p className="site-lead">{YOUR_WEEK_PAGE.ayurveda.text}</p>
        <p className="mt-8 text-[16px] leading-relaxed text-night-muted">{YOUR_WEEK_PAGE.ayurveda.note}</p>
      </Band>

      <Band id="place" title="Backwaters, hills, Kochi and the coast" tone="raised">
        <Points items={[...YOUR_WEEK_PAGE.history.slice(0, 1), ...YOUR_WEEK_PAGE.places, ...YOUR_WEEK_PAGE.history.slice(2)]} />
      </Band>

      {/* Seasons, set like a timetable. Also serves agencies ("When can my clients travel?"). */}
      <Band id="seasons" title="Kerala through the year" tone="mist">
        <dl data-rise="left" className="space-y-10">
          {PAGE.seasons.map((s) => (
            <div key={s.months} className="grid gap-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:gap-8">
              <dt className="site-display text-[clamp(1.75rem,1.3rem+1.2vw,2.4rem)] leading-tight">{s.months}</dt>
              <dd className="leading-relaxed text-mist-muted">{s.text}</dd>
            </div>
          ))}
        </dl>
        {yearRound && <p className="mt-10 leading-relaxed">{yearRound}</p>}
      </Band>

      <Band id="getting-there" title="Practical things to know">
        <Points items={[...PAGE.travel, ...(visa ? [{ title: "Visas", text: visa }] : [])]} />
      </Band>

      <ClosingCta photo={PHOTOS.hills} />
    </>
  );
}
