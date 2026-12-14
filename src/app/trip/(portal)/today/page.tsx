import type { Metadata } from "next";
import { Car, Mail, Phone } from "lucide-react";
import { TODAY_COPY } from "@/content/portal/feedback";
import { TripSwitcher } from "@/components/portal/trip-switcher";
import { addDays, formatLongDate, keralaDay, toDateInputValue } from "@/domain/shared/dates";
import { loadBuilderTrip } from "@/domain/trips/queries";
import { loadPortalContact, loadPortalTrips, pickTrip } from "@/domain/trips/portal";
import { requireClientPage } from "@/lib/auth/guards";
import { contactPhone } from "@/lib/env";
import { param } from "@/lib/utils";

export const metadata: Metadata = { title: "Today" };

/**
 * Today (AC8.2): what happens today, with pickup times first-class, what is
 * first tomorrow, and who to call. Same projection as Day by day, so an
 * agency's traveller sees no prices here either.
 */
export default async function TodayPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const client = await requireClientPage();
  const trips = await loadPortalTrips(client.id);
  const current = pickTrip(trips, param(await searchParams, "trip") || undefined);
  const [trip, contact] = await Promise.all([
    current ? loadBuilderTrip(current.id, { kind: "client", clientId: client.id }) : null,
    loadPortalContact(client.id, current?.id ?? null),
  ]);
  const today = keralaDay(new Date());
  const todayKey = toDateInputValue(today);
  const tomorrowKey = toDateInputValue(addDays(today, 1));
  const day = trip?.days.find((d) => d.key === todayKey) ?? null;
  const tomorrow = trip?.days.find((d) => d.key === tomorrowKey)?.blocks[0] ?? null;
  const travelling = trip !== null && trip.days.some((d) => d.key === todayKey);
  const phone = contactPhone();

  return (
    <>
      <header className="pk-night py-12 md:py-16">
        <div className="pk-frame">
          <p className="pk-label">{formatLongDate(today)}</p>
          <h1 className="pk-h1 mt-3">{day ? `${TODAY_COPY.title} · day ${day.dayNumber}` : TODAY_COPY.title}</h1>
        </div>
      </header>
      <div className="pk-paper pb-16 pt-10 md:pb-24 md:pt-14">
        <div className="pk-frame pk-read">
          {current && <TripSwitcher trips={trips} currentId={current.id} path="/trip/today" />}
          {!travelling ? (
            <p className="pk-body text-mist-muted">{TODAY_COPY.notTravelling}</p>
          ) : (
            <>
              {!day || day.blocks.length === 0 ? (
                <p className="pk-body">{TODAY_COPY.nothing}</p>
              ) : (
                <ol aria-label="Today's plan" className="divide-y divide-paper-line border-y border-paper-line">
                  {day.blocks.map((b) => (
                    <li key={b.id} className="flex gap-5 py-5">
                      <span className="w-16 shrink-0 font-display text-[24px] tabular-nums">{b.time}</span>
                      <span className="min-w-0">
                        <span className="block text-[18px] font-medium">
                          {b.kind === "TRANSFER" && (
                            <span className="mr-2 inline-flex items-center gap-1 text-[16px] uppercase tracking-wide">
                              <Car className="h-5 w-5" aria-hidden="true" />
                              {TODAY_COPY.pickup} {b.time} ·
                            </span>
                          )}
                          {b.title}
                        </span>
                        {(b.branchLabel ?? b.place.city) && <span className="block text-[17px] text-mist-muted">{b.branchLabel ?? b.place.city}</span>}
                        {b.note && <span className="mt-1 block text-[17px]">{b.note}</span>}
                      </span>
                    </li>
                  ))}
                </ol>
              )}

              {tomorrow && (
                <p className="pk-body mt-8">
                  <span className="font-medium">{TODAY_COPY.tomorrow}:</span> {tomorrow.time} · {tomorrow.title}
                </p>
              )}

              <section aria-labelledby="call-heading" className="mt-14">
                <h2 id="call-heading" className="pk-h2">
                  {TODAY_COPY.whoToCall}
                </h2>
                <p className="pk-body mt-2 text-mist-muted">{TODAY_COPY.callNote}</p>
                <ul className="mt-4 space-y-2 text-[18px]">
                  {contact && (
                    <li className="flex min-h-12 items-center gap-3">
                      <Mail className="h-6 w-6 shrink-0" aria-hidden="true" />
                      <span>
                        {contact.name} ·{" "}
                        <a href={`mailto:${contact.email}`} className="underline underline-offset-4">
                          {contact.email}
                        </a>
                      </span>
                    </li>
                  )}
                  {phone && (
                    <li className="flex min-h-12 items-center gap-3">
                      <Phone className="h-6 w-6 shrink-0" aria-hidden="true" />
                      <a href={`tel:${phone.replace(/\s+/g, "")}`} className="underline underline-offset-4">
                        {phone}
                      </a>
                    </li>
                  )}
                </ul>
              </section>
            </>
          )}
        </div>
      </div>
    </>
  );
}
