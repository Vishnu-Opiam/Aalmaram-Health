import type { Metadata } from "next";
import { BookButton, ClosingCta, frame, PageHero, Photo } from "@/components/site/blocks";
import { RealFace, ThreePlusFourBar } from "@/components/site/cues";
import { YOUR_WEEK_PAGE as PAGE } from "@/content/site/pages";
import { PHOTOS, type Photo as PhotoData } from "@/content/site/photos";
import { weekEntries } from "@/domain/health-check/site-view";
import { loadSitePackage } from "@/lib/services/site-package";
import { cn } from "@/lib/utils";

// Sample weeks come from /admin/health-check when staff have set them up (AC2.8).
export const revalidate = 300;

export const metadata: Metadata = {
  title: "Your week",
  description: PAGE.intro,
};

/**
 * Replaces Explore (Brief §6 "Your week"): makes the rest of the trip look worth
 * taking. Sample weeks carry no prices and only kinds of experience, never a
 * named provider (Part B §7: no vendor named until it agrees to be listed).
 */
export default async function YourWeekPage() {
  const { weeks } = await loadSitePackage();
  const samples = weeks
    ? weeks.map((w) => ({ title: w.name, days: weekEntries(w).map((e, i) => ({ ...e, photo: pickPhoto(e.photo, e.health, i) })) }))
    : PAGE.sampleWeeks;
  return (
    <>
      <PageHero title={PAGE.title} intro={PAGE.intro} photo={PHOTOS.river}>
        <BookButton />
        <RealFace />
      </PageHero>

      <section aria-label="The shape of a week" className={cn(frame, "bg-mist py-20 text-mist-ink")}>
        <ThreePlusFourBar tone="mist" />
      </section>

      <Gallery id="history" title="Kerala's history and culture" items={PAGE.history} />

      {/* Ayurveda: the treatment itself, large, beside a plain description. */}
      <section aria-labelledby="ayurveda-title" className={cn(frame, "grid gap-12 bg-night-raised py-28 md:grid-cols-12 md:gap-x-6 md:py-36")}>
        <Photo photo={PHOTOS.dhara} sizes="(min-width: 768px) 50vw, 100vw" className="aspect-[4/5] md:col-span-6" />
        <div className="md:col-span-5 md:col-start-8 md:self-center">
          <h2 id="ayurveda-title" className="site-head">{PAGE.ayurveda.title}</h2>
          <p data-scrub className="site-lead mt-8">{PAGE.ayurveda.text}</p>
          <p className="mt-8 text-[16px] leading-relaxed text-night-muted">{PAGE.ayurveda.note}</p>
        </div>
      </section>

      <Gallery id="places" title="Retreats, backwaters, hills and coast" items={PAGE.places} />

      {/* Sample weeks around the health days. */}
      <section aria-labelledby="samples-title" className={cn(frame, "bg-mist py-28 text-mist-ink md:py-36")}>
        <h2 id="samples-title" className="site-head max-w-[36rem]">How a week can look</h2>
        <p className="mt-6 max-w-[40rem] leading-relaxed text-mist-muted">
          {samples.length === 1 ? "An example." : "Some examples."} Every week is planned with you, around your three health days.
        </p>
        <div className="mt-16 space-y-20">
          {samples.map((week) => (
            <article key={week.title}>
              <h3 className="site-display text-[clamp(1.9rem,1.4rem+1.5vw,2.75rem)] leading-tight">{week.title}</h3>
              <ol className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-5">
                {week.days.map((day) => (
                  <li key={day.when} data-rise>
                    <Photo photo={day.photo} sizes="(min-width: 1024px) 18vw, (min-width: 640px) 45vw, 100vw" className="aspect-[4/5]" />
                    <p className="mt-4 text-[16px] text-mist-muted">{day.when}</p>
                    <p className="mt-1 font-medium">{day.title}</p>
                    <p className="mt-2 text-[16px] leading-relaxed text-mist-muted">{day.text}</p>
                  </li>
                ))}
              </ol>
            </article>
          ))}
        </div>
      </section>

      <ClosingCta photo={PHOTOS.tea} text="Tell us what you would like to see and do, and we plan the week around your health days." />
    </>
  );
}

const ROTATION: PhotoData[] = [PHOTOS.nets, PHOTOS.kochi, PHOTOS.river, PHOTOS.tea, PHOTOS.houseboat, PHOTOS.coast, PHOTOS.sadya];

/** The photograph staff chose for a day, else one from a fixed rotation; the health days always show the palms. */
function pickPhoto(key: string | null, health: boolean, index: number): PhotoData {
  if (health) return PHOTOS.palms;
  if (key && key in PHOTOS) return PHOTOS[key as keyof typeof PHOTOS];
  return ROTATION[index % ROTATION.length];
}

/** Photographs at uneven sizes, alternating sides. */
function Gallery({ id, title, items }: { id: string; title: string; items: { title: string; text: string; photo: PhotoData }[] }) {
  return (
    <section aria-labelledby={`${id}-title`} className={cn(frame, "py-28 md:py-36")}>
      <h2 id={`${id}-title`} className="site-head max-w-[36rem]">{title}</h2>
      <div className="mt-20 space-y-24 md:space-y-32">
        {items.map((item, i) => (
          <article key={item.title} className="grid gap-8 md:grid-cols-12 md:items-end md:gap-x-6">
            <Photo
              photo={item.photo}
              sizes="(min-width: 768px) 60vw, 100vw"
              className={cn("aspect-[3/2] md:col-span-7", i % 2 === 1 && "md:order-2 md:col-start-6", i % 3 === 2 && "md:col-span-6 md:aspect-[4/5]")}
            />
            <div data-rise className={cn("md:col-span-4", i % 2 === 1 ? "md:order-1 md:col-start-1" : "md:col-start-9")}>
              <h3 className="site-display text-[clamp(2.25rem,1.5rem+2vw,3.5rem)]">{item.title}</h3>
              <p className="mt-4 leading-relaxed text-night-muted">{item.text}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
