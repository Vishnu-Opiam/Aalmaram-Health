import type { Metadata } from "next";
import { Check } from "lucide-react";
import { FEEDBACK_COPY } from "@/content/portal/feedback";
import {
  FeedbackForm,
  NextTripForm,
  PhotoForm,
} from "@/components/portal/feedback-forms";
import { TripSwitcher } from "@/components/portal/trip-switcher";
import {
  loadPortalBrand,
  loadPortalTrips,
  pickTrip,
} from "@/domain/trips/portal";
import { requireClientPage } from "@/lib/auth/guards";
import {
  loadTravellerFeedback,
  MAX_FEEDBACK_PHOTOS,
} from "@/lib/services/feedback";
import { param } from "@/lib/utils";
import {
  addFeedbackPhotoAction,
  removeFeedbackPhotoAction,
  requestNextTripAction,
  saveFeedbackAction,
} from "../../actions";

export const metadata: Metadata = { title: "Your feedback" };

/**
 * After the trip (AC8.5, AC8.6): a score, the traveller's own words, an
 * optional GP answer, three separate consents, photos only with consent, and
 * "plan another trip" (to the agency for an agency's traveller).
 */
export default async function FeedbackPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const client = await requireClientPage();
  const query = await searchParams;
  const trips = await loadPortalTrips(client.id);
  const current = pickTrip(trips, param(query, "trip") || undefined);
  const [state, brand] = await Promise.all([
    current ? loadTravellerFeedback(client.id, current.id) : null,
    loadPortalBrand(client.id),
  ]);
  const f = state?.feedback ?? null;
  const agency = brand.kind === "DIRECT" ? null : brand.displayName;

  return (
    <>
      <header className="pk-night py-12 md:py-16">
        <div className="pk-frame">
          <p className="pk-label">Feedback</p>
          <h1 className="pk-h1 mt-3">{FEEDBACK_COPY.title}</h1>
          <p className="pk-body pk-read mt-5 text-night-muted">
            {FEEDBACK_COPY.lead}
          </p>
        </div>
      </header>
      <div className="pk-paper pb-16 pt-10 md:pb-24 md:pt-14">
        <div className="pk-frame pk-read">
          {current && (
            <TripSwitcher
              trips={trips}
              currentId={current.id}
              path="/trip/feedback"
            />
          )}
          {!current || !state?.open ? (
            <p className="pk-body text-mist-muted">{FEEDBACK_COPY.notYet}</p>
          ) : (
            <>
              {param(query, "saved") === "1" && (
                <p
                  role="status"
                  className="mb-8 flex items-start gap-3 text-[18px]"
                >
                  <span
                    className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-success-600 text-white"
                    aria-hidden="true"
                  >
                    <Check className="h-4 w-4" strokeWidth={3} />
                  </span>
                  {FEEDBACK_COPY.saved}
                </p>
              )}
              <FeedbackForm
                action={saveFeedbackAction.bind(null, current.id)}
                consentsOffered={state.consentsOffered}
                initial={{
                  score: f?.score ?? null,
                  comment: f?.comment ?? "",
                  gpResponse: f?.gpResponse ?? "",
                  quote: Boolean(f?.quoteConsentAt),
                  photos: Boolean(f?.photoConsentAt),
                  gp: Boolean(f?.gpConsentAt),
                }}
              />

              {state.consentsOffered && (
                <section aria-labelledby="photos-heading" className="mt-14">
                  <h2 id="photos-heading" className="pk-h2">
                    {FEEDBACK_COPY.photosTitle}
                  </h2>
                  <p className="pk-body mt-2 text-mist-muted">
                    {FEEDBACK_COPY.photosLead}
                  </p>
                  {!f?.photoConsentAt ? (
                    <p className="pk-body mt-4">
                      {FEEDBACK_COPY.photosNeedConsent}
                    </p>
                  ) : (
                    <>
                      {state.photos.length > 0 && (
                        <ul className="mt-4 space-y-3">
                          {state.photos.map((p) => (
                            <li
                              key={p.id}
                              className="flex flex-wrap items-center gap-3 text-[18px]"
                            >
                              <span className="min-w-0 break-words">
                                {p.fileName}
                              </span>
                              <PhotoForm
                                action={removeFeedbackPhotoAction.bind(
                                  null,
                                  current.id,
                                  p.id,
                                )}
                                remove={p.fileName}
                              />
                            </li>
                          ))}
                        </ul>
                      )}
                      {state.photos.length < MAX_FEEDBACK_PHOTOS && (
                        <PhotoForm
                          action={addFeedbackPhotoAction.bind(null, current.id)}
                        />
                      )}
                    </>
                  )}
                </section>
              )}

              <section aria-labelledby="next-heading" className="mt-14">
                <h2 id="next-heading" className="pk-h2">
                  {FEEDBACK_COPY.nextTripTitle}
                </h2>
                <p className="pk-body mt-2 text-mist-muted">
                  {agency
                    ? FEEDBACK_COPY.nextTripAgency(agency)
                    : FEEDBACK_COPY.nextTripDirect}
                </p>
                {param(query, "next") === "1" ? (
                  <p role="status" className="mt-6 text-[18px]">
                    {FEEDBACK_COPY.nextTripSent}
                  </p>
                ) : (
                  <NextTripForm
                    action={requestNextTripAction.bind(null, current.id)}
                    label={agency ? `Tell ${agency}` : "Plan another trip"}
                  />
                )}
              </section>
            </>
          )}
        </div>
      </div>
    </>
  );
}
