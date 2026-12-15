import type { Metadata } from "next";
import { ActionButton } from "@/components/admin/action-button";
import { ActionForm } from "@/components/ui/action-form";
import { Badge, Card, CardHeader, EmptyState, Field, Input, PageHeader, AppLink as Link } from "@/components/ui/primitives";
import { formatShortDate } from "@/domain/shared/dates";
import { requireUserPage } from "@/lib/auth/guards";
import { listFeedback } from "@/lib/services/feedback";
import { approveTestimonialAction, withdrawTestimonialAction } from "./actions";
import { Pager } from "@/components/admin/pager";
import { pageOf, pageRequest } from "@/domain/shared/pagination";
import { param } from "@/lib/utils";

export const metadata: Metadata = { title: "Feedback" };

const consent = (at: Date | null) => (at ? <Badge tone="success">Yes</Badge> : <Badge tone="neutral">No</Badge>);

/**
 * Traveller feedback (AC8.5). A quote reaches the website only when the
 * traveller agreed to be quoted and someone here approves it. The GP answer
 * is for us only and never goes on the site.
 */
export default async function FeedbackPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireUserPage("/admin/feedback");
  const paging = pageRequest(param(await searchParams, "page"));
  const { rows, page, hasNext } = pageOf(await listFeedback(paging), paging);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Feedback"
        description="What travellers told us after their trip. Approve a quote to show it on the website; only quotes with the traveller's consent can be approved."
      />
      {rows.length === 0 ? (
        <EmptyState title="No feedback yet" description="Travellers can send it from their trip page from the last day of the trip." />
      ) : (
        rows.map((f) => (
          <Card key={f.id}>
            <CardHeader
              title={
                <>
                  <Link href={`/admin/trips/${f.trip.id}`} prefetch={false} className="underline">
                    {f.trip.name}
                  </Link>{" "}
                  <span className="font-normal text-ink-500">
                    · {f.trip.client.name}
                    {f.trip.agency && <> · {f.trip.agency.name}</>} · {formatShortDate(f.createdAt)}
                  </span>
                </>
              }
              action={<Badge tone={f.score >= 4 ? "success" : f.score === 3 ? "neutral" : "warning"}>{f.score} / 5</Badge>}
            />
            <div className="grid gap-5 p-5 text-sm lg:grid-cols-2">
              <div className="space-y-3">
                {f.comment ? <blockquote className="border-l-2 border-sand-300 pl-3 text-ink-800">{f.comment}</blockquote> : <p className="text-ink-500">No comment.</p>}
                {f.gpResponse && (
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-500">How their GP responded (staff only)</h3>
                    <p className="mt-1 text-ink-700">{f.gpResponse}</p>
                  </div>
                )}
                {f.photos.length > 0 && (
                  <ul aria-label="Photos" className="flex flex-wrap gap-2">
                    {f.photos.map((p) => (
                      <li key={p.id}>
                        <a href={`/admin/files/${p.id}`} className="underline">
                          {p.fileName}
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="space-y-3">
                <dl className="grid grid-cols-2 gap-x-4 gap-y-1">
                  <dt className="text-ink-500">May quote their words</dt>
                  <dd>{consent(f.quoteConsentAt)}</dd>
                  <dt className="text-ink-500">May use their photos</dt>
                  <dd>{consent(f.photoConsentAt)}</dd>
                  <dt className="text-ink-500">May quote the GP answer</dt>
                  <dd>{consent(f.gpConsentAt)}</dd>
                  <dt className="text-ink-500">Consent wording</dt>
                  <dd>{f.consentVersion ?? "None given"}</dd>
                </dl>
                {f.approvedAt ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="success">On the website as “{f.attribution}”</Badge>
                    <ActionButton action={withdrawTestimonialAction.bind(null, f.id)} fields={{}} variant="ghost">
                      Take it off
                    </ActionButton>
                  </div>
                ) : f.quoteConsentAt && f.comment ? (
                  <ActionForm action={approveTestimonialAction.bind(null, f.id)} submitLabel="Approve for the website" variant="secondary" size="sm" className="flex flex-wrap items-end gap-2">
                    <Field label="Credit as" htmlFor={`attribution-${f.id}`} hint="First name and town, as the traveller would want it.">
                      <Input id={`attribution-${f.id}`} name="attribution" maxLength={80} defaultValue={`${f.trip.client.name.split(" ")[0]}${f.trip.client.city ? `, ${f.trip.client.city}` : ""}`} required />
                    </Field>
                  </ActionForm>
                ) : (
                  <p className="text-ink-500">Not quotable: the traveller has not agreed to be quoted.</p>
                )}
              </div>
            </div>
          </Card>
        ))
      )}
      <Pager path="/admin/feedback" page={page} hasNext={hasNext} />
    </div>
  );
}
