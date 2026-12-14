import type { BookingStatus, TaskKind } from "@prisma/client";
import { Paperclip, Sparkles } from "lucide-react";
import { ActionButton } from "@/components/admin/action-button";
import { ActionForm } from "@/components/ui/action-form";
import { Alert, AppLink as Link, Badge, Card, CardHeader, Field, Input, Select, Textarea } from "@/components/ui/primitives";
import { bookingStatusLabel } from "@/domain/bookings/status";
import { isOverdue, MILESTONE_LABELS, MILESTONES } from "@/domain/bookings/ops";
import { formatLongDate, formatRelative, parseDateInput } from "@/domain/shared/dates";
import type { loadStaffTripOps } from "@/lib/services/operations";
import {
  assignCaseManagerAction,
  completeTaskAction,
  draftRequestAction,
  recordMilestoneAction,
  recordReplyAction,
  removeTravelDocumentAction,
  sendRequestAction,
  setQuestionnaireAction,
  startBookingAction,
  uploadTravelDocumentAction,
} from "@/app/admin/ops/actions";

type Ops = NonNullable<Awaited<ReturnType<typeof loadStaffTripOps>>>;

const TONE: Record<BookingStatus, "neutral" | "info" | "success" | "warning" | "danger"> = {
  PENDING: "neutral",
  REQUESTED: "info",
  CONFIRMED: "success",
  DECLINED: "danger",
  CANCELLED: "neutral",
};

export const TASK_LABELS: Record<TaskKind, string> = {
  FOLLOW_UP_BOOKING: "Chase the vendor",
  REPLACE_ITEM: "Find an alternative",
  PLAN_NEXT_TRIP: "Plan their next trip",
  OTHER: "Task",
};

/**
 * Booking and operations on the admin trip page (AC5): the team, starting to
 * book, each vendor request and reply, tasks, milestones and the timeline the
 * agency sees. Everything here is internal except the timeline titles.
 */
export function TripOperations({ tripId, ops, questionnaireUrl }: { tripId: string; ops: Ops; questionnaireUrl: string | null }) {
  const now = new Date();
  const back = `/admin/trips/${tripId}#operations`;
  const inTrip = ops.status === "READY" || ops.status === "IN_PROGRESS";

  return (
    <section id="operations" aria-labelledby="operations-heading" className="space-y-4">
      <h2 id="operations-heading" className="text-sm font-semibold text-ink-900">
        Booking and operations
      </h2>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader title="Team" description="The case manager is the agency's single contact. Required before booking." />
          <ActionForm action={assignCaseManagerAction.bind(null, tripId)} submitLabel="Save team" variant="secondary" size="sm" className="p-5">
            <Field label="Case manager" htmlFor="caseManagerId" required>
              <Select id="caseManagerId" name="caseManagerId" defaultValue={ops.caseManagerId ?? ""} required>
                <option value="" disabled>
                  Choose…
                </option>
                {ops.staff.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
            </Field>
            <fieldset>
              <legend className="text-sm font-medium text-ink-800">Assistants</legend>
              <div className="mt-2 grid gap-1 text-sm">
                {ops.staff.map((s) => (
                  <label key={s.id} className="flex items-center gap-2">
                    <input type="checkbox" name="assistantIds" value={s.id} defaultChecked={ops.assistants.some((a) => a.id === s.id)} />
                    {s.name}
                  </label>
                ))}
              </div>
            </fieldset>
          </ActionForm>
        </Card>

        <Card>
          <CardHeader title="Health questionnaire" description="MediVision's own form. We record only that it is done; answers stay with the clinic." />
          <div className="space-y-3 p-5 text-sm">
            <p>
              {ops.questionnaireCompletedAt ? (
                <Badge tone="success">Complete · {formatRelative(ops.questionnaireCompletedAt)}</Badge>
              ) : (
                <Badge tone="warning">Not done yet</Badge>
              )}
            </p>
            {questionnaireUrl && (
              <p>
                <a href={questionnaireUrl} className="underline" target="_blank" rel="noreferrer">
                  Open MediVision&rsquo;s questionnaire
                </a>
              </p>
            )}
            <ActionButton action={setQuestionnaireAction.bind(null, tripId, !ops.questionnaireCompletedAt)} fields={{}}>
              {ops.questionnaireCompletedAt ? "Mark not done" : "Mark complete"}
            </ActionButton>
          </div>
        </Card>

        <Card>
          <CardHeader title="Traveller documents" description="Vouchers, tickets and travel papers the traveller downloads from their Documents page. Never medical reports: MediVision gives those directly." />
          <div className="space-y-3 p-5 text-sm">
            {ops.documents.length > 0 ? (
              <ul className="space-y-2">
                {ops.documents.map((d) => (
                  <li key={d.id} className="flex flex-wrap items-center gap-3">
                    <a href={`/admin/files/${d.id}`} className="inline-flex items-center gap-1 underline">
                      <Paperclip className="h-3.5 w-3.5" aria-hidden="true" />
                      {d.fileName}
                    </a>
                    <ActionButton action={removeTravelDocumentAction.bind(null, d.id, tripId)} fields={{}} confirm={`Remove ${d.fileName}? The traveller will no longer see it.`}>
                      Remove
                    </ActionButton>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-ink-500">None yet.</p>
            )}
            <ActionForm action={uploadTravelDocumentAction.bind(null, tripId)} submitLabel="Upload" size="sm" className="space-y-3">
              <Field label="Document" htmlFor="travel-document" hint="PDF or image, up to 5 MB.">
                <Input id="travel-document" name="file" type="file" accept="application/pdf,image/png,image/jpeg,image/webp" required />
              </Field>
            </ActionForm>
          </div>
        </Card>

        <Card>
          <CardHeader title="Start booking" description="Starts by itself when the deposit is recorded under Billing. Every item gets a booking to request." />
          <div className="space-y-3 p-5 text-sm">
            {ops.status === "AWAITING_PAYMENT" && !ops.blocker ? (
              <ActionButton
                action={startBookingAction.bind(null, tripId)}
                fields={{}}
                variant="primary"
                pendingLabel="Starting…"
                confirm="Start booking every item in the plan now?"
              >
                Start booking
              </ActionButton>
            ) : ops.status === "AWAITING_PAYMENT" || ops.status === "PLANNING" ? (
              <p className="text-ink-600">{ops.blocker}</p>
            ) : (
              <p className="text-ink-600">
                Booking started. {ops.bookings.filter((b) => b.status === "CONFIRMED").length} of {ops.bookings.filter((b) => b.status !== "CANCELLED").length} confirmed.
              </p>
            )}
          </div>
        </Card>
      </div>

      {ops.tasks.length > 0 && (
        <Alert tone="warning" title={`${ops.tasks.length} open task${ops.tasks.length === 1 ? "" : "s"}`}>
          <ul className="mt-2 space-y-2">
            {ops.tasks.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  {TASK_LABELS[t.kind]} · {t.assignee?.name ?? "Unassigned"} · due {formatRelative(t.dueAt)}
                </span>
                <ActionButton action={completeTaskAction.bind(null, t.id, back)} fields={{}} variant="ghost">
                  Done
                </ActionButton>
              </li>
            ))}
          </ul>
        </Alert>
      )}

      {ops.bookings.length > 0 && (
        <Card>
          <CardHeader title="Bookings" description="One per item in the plan. The agency sees only “Being booked”, “Booked” or “Finding an alternative”." />
          <ul className="divide-y divide-sand-200">
            {ops.bookings.map((b) => {
              const open = b.status === "PENDING" || b.status === "REQUESTED" || b.status === "DECLINED";
              const late = isOverdue(b, now);
              const to = b.vendor.bookingEmail ?? b.vendor.email;
              return (
                <li key={b.id} className="space-y-3 p-5 text-sm" aria-label={`Booking: ${b.title}`}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-medium text-ink-900">{b.title}</p>
                      <p className="text-xs text-ink-500">
                        {formatLongDate(parseDateInput(b.day))}, {b.time} ·{" "}
                        <Link href={`/admin/vendors/${b.vendor.id}`} prefetch={false} className="underline">
                          {b.vendor.name}
                        </Link>
                        {b.vendorReference && <> · ref {b.vendorReference}</>}
                      </p>
                    </div>
                    <span className="flex flex-wrap items-center gap-2">
                      <Badge tone={TONE[b.status]}>{bookingStatusLabel(b.status)}</Badge>
                      {open && b.dueBy && (
                        <Badge tone={late ? "danger" : "neutral"}>{late ? `Overdue · was due ${formatRelative(b.dueBy)}` : `Due ${formatRelative(b.dueBy)}`}</Badge>
                      )}
                    </span>
                  </div>

                  {open && (
                    <details className="rounded-md border border-sand-200 p-3" open={!!b.requestBody && b.status !== "REQUESTED"}>
                      <summary className="cursor-pointer font-medium">Request to the vendor</summary>
                      <div className="mt-3 space-y-3">
                        <ActionButton action={draftRequestAction.bind(null, b.id, tripId)} fields={{}} pendingLabel="Drafting…">
                          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> {b.requestBody ? "Draft again (AI)" : "Draft the request (AI)"}
                        </ActionButton>
                        {b.requestBody && (
                          <ActionForm
                            action={sendRequestAction.bind(null, b.id, tripId)}
                            submitLabel={to ? `Send to ${to}` : "Send"}
                            pendingLabel="Sending…"
                            size="sm"
                            confirm={to ? `Send this request to ${to}?` : undefined}
                          >
                            <Field label="Subject" htmlFor={`subject-${b.id}`}>
                              <Input id={`subject-${b.id}`} name="subject" defaultValue={b.requestSubject ?? ""} required />
                            </Field>
                            <Field label="Message" htmlFor={`body-${b.id}`} hint="{{guest}} becomes the traveller's name when sent. No health details.">
                              <Textarea id={`body-${b.id}`} name="body" rows={8} defaultValue={b.requestBody} required />
                            </Field>
                            {!to && <p className="text-danger-600">Add a booking email on the vendor&rsquo;s page first.</p>}
                          </ActionForm>
                        )}
                      </div>
                    </details>
                  )}

                  {b.status !== "CANCELLED" && (
                    <details className="rounded-md border border-sand-200 p-3">
                      <summary className="cursor-pointer font-medium">Record the vendor&rsquo;s answer</summary>
                      <ActionForm action={recordReplyAction.bind(null, b.id, tripId)} submitLabel="Record" size="sm" className="mt-3 grid gap-3 sm:grid-cols-2">
                        <Field label="Outcome" htmlFor={`outcome-${b.id}`}>
                          <Select id={`outcome-${b.id}`} name="outcome" defaultValue={open ? "CONFIRMED" : "NOTE"}>
                            {open && <option value="CONFIRMED">Confirmed</option>}
                            {b.status === "REQUESTED" && <option value="DECLINED">Declined</option>}
                            <option value="NOTE">Note only</option>
                            <option value="CANCELLED">Cancelled</option>
                          </Select>
                        </Field>
                        <Field label="Vendor reference" htmlFor={`reference-${b.id}`}>
                          <Input id={`reference-${b.id}`} name="reference" maxLength={100} />
                        </Field>
                        <Field label="Note (internal)" htmlFor={`note-${b.id}`} hint="What they said about the booking. No health details." className="sm:col-span-2">
                          <Textarea id={`note-${b.id}`} name="note" rows={2} maxLength={1000} />
                        </Field>
                        <Field label="Confirmation file" htmlFor={`file-${b.id}`} hint="PDF or image, up to 5 MB." className="sm:col-span-2">
                          <Input id={`file-${b.id}`} name="file" type="file" accept="application/pdf,image/png,image/jpeg,image/webp" />
                        </Field>
                      </ActionForm>
                    </details>
                  )}

                  {(b.files.length > 0 || b.events.length > 0) && (
                    <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-ink-500">
                      {b.files.map((f) => (
                        <a key={f.id} href={`/admin/files/${f.id}`} className="inline-flex items-center gap-1 underline">
                          <Paperclip className="h-3 w-3" aria-hidden="true" /> {f.fileName}
                        </a>
                      ))}
                      {b.events.map((e) => (
                        <span key={e.id}>
                          {e.type.toLowerCase().replace("_", " ")} {formatRelative(e.at)}
                          {e.note && <> · “{e.note}”</>}
                        </span>
                      ))}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        {inTrip && (
          <Card>
            <CardHeader title="During the trip" description="Milestones go on the timeline the agency sees. Never results." />
            <ActionForm action={recordMilestoneAction.bind(null, tripId)} submitLabel="Record" variant="secondary" size="sm" className="grid gap-3 p-5 sm:grid-cols-2">
              <Field label="Milestone" htmlFor="milestone">
                <Select id="milestone" name="milestone" defaultValue="ARRIVED">
                  {MILESTONES.map((m) => (
                    <option key={m} value={m}>
                      {MILESTONE_LABELS[m]}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Health day" htmlFor="healthDay" hint="For “Health day done”.">
                <Select id="healthDay" name="healthDay" defaultValue="">
                  <option value="">—</option>
                  <option value="1">Day 1</option>
                  <option value="2">Day 2</option>
                  <option value="3">Day 3</option>
                </Select>
              </Field>
            </ActionForm>
          </Card>
        )}
        <Card>
          <CardHeader title="Timeline" description="What the agency sees, newest first." />
          <div className="p-5 text-sm">
            {ops.events.length === 0 ? (
              <p className="text-ink-500">Nothing yet.</p>
            ) : (
              <ol className="space-y-1">
                {ops.events.map((e) => (
                  <li key={e.id}>
                    {e.title} <span className="text-ink-500">· {formatRelative(e.at)}</span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </Card>
      </div>
    </section>
  );
}
