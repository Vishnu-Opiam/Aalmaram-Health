import type { Metadata } from "next";
import { ActionButton } from "@/components/admin/action-button";
import { TASK_LABELS } from "@/components/admin/trip-operations";
import { TripStatusBadge } from "@/components/admin/status-badges";
import { AppLink as Link, Badge, Card, CardHeader, EmptyState, PageHeader } from "@/components/ui/primitives";
import { bookingStatusLabel } from "@/domain/bookings/status";
import { formatDateRange, formatLongDate, formatRelative, keralaDay, parseDateInput } from "@/domain/shared/dates";
import { tripStatusLabel } from "@/domain/trips/status";
import { requireUserPage } from "@/lib/auth/guards";
import { loadOpsBoard } from "@/lib/services/operations";
import { listOpenComplaints } from "@/lib/services/complaints";
import { COMPLAINT_SOURCE_LABELS, isComplaintOverdue } from "@/domain/trips/complaints";
import { param } from "@/lib/utils";
import { completeTaskAction } from "./actions";

export const metadata: Metadata = { title: "Operations" };

/** The ops board (AC5.5, AC8.2): today across travellers, overdue bookings, tasks per person, live trips by stage. */
export default async function OpsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireUserPage("/admin/ops");
  const mine = param(await searchParams, "mine") === "1";
  const [board, allComplaints] = await Promise.all([loadOpsBoard(new Date(), { mine: mine ? user.id : undefined }), listOpenComplaints()]);
  const complaints = mine ? allComplaints.filter((c) => c.ownerId === user.id) : allComplaints;
  const today = keralaDay(new Date());
  const byPerson = new Map<string, typeof board.tasks>();
  for (const t of board.tasks) {
    const key = t.assignee?.name ?? "Unassigned";
    byPerson.set(key, [...(byPerson.get(key) ?? []), t]);
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Operations" description="Every live trip, what is late and who is on it. The daily run flags late bookings; it never sends anything." />

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader
            title="Today"
            description={`${formatLongDate(parseDateInput(board.date))} · every traveller's plan, health-day appointments marked`}
            action={
              <Link href={mine ? "/admin/ops" : "/admin/ops?mine=1"} prefetch={false} className="text-sm underline">
                {mine ? "Show everyone" : "Only my trips"}
              </Link>
            }
          />
          {board.today.length === 0 ? (
            <p className="p-5 text-sm text-ink-500">{mine ? "Nothing on your trips today." : "Nothing planned today."}</p>
          ) : (
            <ul aria-label="Today across travellers" className="divide-y divide-sand-200 text-sm">
              {board.today.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
                  <span>
                    <span className="tabular-nums font-medium">{a.time}</span> · {a.pickup && "Pickup: "}
                    {a.title}
                    {a.place && <span className="text-ink-500"> · {a.place}</span>} ·{" "}
                    <Link href={`/admin/trips/${a.trip.id}#operations`} prefetch={false} className="underline">
                      {a.trip.client.name}
                    </Link>
                    {a.trip.client.phone && <span className="text-ink-500"> · {a.trip.client.phone}</span>}
                    <span className="text-ink-500"> · {a.trip.caseManager?.name ?? "No case manager"}</span>
                  </span>
                  <span className="flex gap-1">
                    {a.health && <Badge tone="info">Health day</Badge>}
                    <Badge tone={a.booking === "CONFIRMED" ? "success" : "warning"}>{a.booking ? bookingStatusLabel(a.booking) : "No booking"}</Badge>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader title="Overdue bookings" description="Vendors that have not confirmed in time." />
          {board.overdue.length === 0 ? (
            <p className="p-5 text-sm text-ink-500">Nothing overdue.</p>
          ) : (
            <ul aria-label="Overdue bookings" className="divide-y divide-sand-200 text-sm">
              {board.overdue.map((b) => (
                <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
                  <span>
                    {b.title} · {b.vendor} ·{" "}
                    <Link href={`/admin/trips/${b.trip.id}#operations`} prefetch={false} className="underline">
                      {b.trip.name}
                    </Link>
                    <span className="text-ink-500"> · {b.trip.caseManager?.name ?? "No case manager"}</span>
                  </span>
                  <Badge tone="danger">
                    {bookingStatusLabel(b.status)} · due {formatRelative(b.dueBy)}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card>
        <CardHeader title="Complaints awaiting a response" description="Earliest deadline first." />
        {complaints.length === 0 ? (
          <p className="p-5 text-sm text-ink-500">No open complaints.</p>
        ) : (
          <ul aria-label="Open complaints" className="divide-y divide-sand-200 text-sm">
            {complaints.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
                <span>
                  {COMPLAINT_SOURCE_LABELS[c.raisedBy]} ·{" "}
                  <Link href={`/admin/trips/${c.tripId}#complaints`} prefetch={false} className="underline">
                    {c.trip.name}
                  </Link>
                  <span className="text-ink-500"> · {c.trip.client.name} · {c.owner.name}</span>
                </span>
                <Badge tone={isComplaintOverdue(c, today) ? "danger" : "warning"}>
                  {isComplaintOverdue(c, today) ? "Overdue" : "Respond by"} {formatLongDate(c.responseDueOn)}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card>
        <CardHeader title="Open tasks" description="By person." />
        {byPerson.size === 0 ? (
          <p className="p-5 text-sm text-ink-500">No open tasks.</p>
        ) : (
          <div className="grid gap-6 p-5 md:grid-cols-2 xl:grid-cols-3">
            {[...byPerson].map(([person, tasks]) => (
              <section key={person} aria-label={`Tasks for ${person}`}>
                <h3 className="text-sm font-semibold text-ink-900">
                  {person} <span className="font-normal text-ink-500">({tasks.length})</span>
                </h3>
                <ul className="mt-2 space-y-2 text-sm">
                  {tasks.map((t) => (
                    <li key={t.id} className="flex items-start justify-between gap-2">
                      <span>
                        {TASK_LABELS[t.kind]}
                        {t.item && <>: {t.item}</>}
                        {t.trip && (
                          <>
                            {" · "}
                            <Link href={`/admin/trips/${t.trip.id}#operations`} prefetch={false} className="underline">
                              {t.trip.name}
                            </Link>
                          </>
                        )}
                        <span className={t.overdue ? " text-danger-600" : " text-ink-500"}> · due {formatRelative(t.dueAt)}</span>
                      </span>
                      <ActionButton action={completeTaskAction.bind(null, t.id, "/admin/ops")} fields={{}} variant="ghost">
                        Done
                      </ActionButton>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </Card>

      <section aria-labelledby="stages-heading" className="space-y-3">
        <h2 id="stages-heading" className="text-sm font-semibold text-ink-900">
          Live trips
        </h2>
        {board.stages.every((s) => s.trips.length === 0) ? (
          <EmptyState title="No live trips" description="Trips appear here once a proposal is approved." />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {board.stages.map((stage) => (
              <Card key={stage.status}>
                <CardHeader title={`${tripStatusLabel(stage.status)} (${stage.trips.length})`} />
                <ul className="divide-y divide-sand-200 text-sm">
                  {stage.trips.map((t) => (
                    <li key={t.id} className="space-y-1 px-5 py-3">
                      <Link href={`/admin/trips/${t.id}#operations`} prefetch={false} className="font-medium underline">
                        {t.name}
                      </Link>
                      <p className="text-xs text-ink-500">
                        {t.client.name}
                        {t.agency && <> · {t.agency.name}</>} · {formatDateRange(t.startDate, t.endDate)}
                      </p>
                      <p className="flex flex-wrap gap-1">
                        <TripStatusBadge status={t.status} />
                        {!t.caseManager && <Badge tone="warning">No case manager</Badge>}
                        {!t.questionnaireCompletedAt && <Badge tone="neutral">Questionnaire open</Badge>}
                      </p>
                      {t.caseManager && <p className="text-xs text-ink-500">Case manager: {t.caseManager.name}</p>}
                    </li>
                  ))}
                </ul>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
