import type { IncidentKind } from "@prisma/client";
import { ActionForm } from "@/components/ui/action-form";
import { Badge, Card, CardHeader, Field, Input, Select, Textarea } from "@/components/ui/primitives";
import { INCIDENT_KIND_LABELS, INCIDENT_RESOLUTION_LABELS } from "@/domain/trips/after-trip";
import { formatLongDate, keralaDay, toDateInputValue } from "@/domain/shared/dates";
import type { listIncidents } from "@/lib/services/after-trip";
import { logIncidentAction, resolveIncidentAction } from "@/app/admin/ops/actions";

type Incident = Awaited<ReturnType<typeof listIncidents>>[number];

const KINDS = Object.keys(INCIDENT_KIND_LABELS) as IncidentKind[];

/**
 * Logistics incidents on the admin trip page (AC8.3). The note is for staff;
 * the agency sees the kind and how it ended, as fixed wording. A health matter
 * is only ever "Referred to MediVision", with no note.
 */
export function TripIncidents({ tripId, incidents, trip }: { tripId: string; incidents: Incident[]; trip: { startDate: Date; endDate: Date } }) {
  // Most incidents are logged on the day: default to today, kept within the trip.
  const today = keralaDay(new Date());
  const day = today < trip.startDate ? trip.startDate : today > trip.endDate ? trip.endDate : today;
  return (
    <Card id="incidents" className="scroll-mt-6">
      <CardHeader
        title="Incidents"
        description="Logistics only: late transfers, room changes, missed items. For anything about health, choose “Referred to MediVision” and write nothing more."
      />
      <div className="grid gap-6 p-5 lg:grid-cols-2">
        <ActionForm action={logIncidentAction.bind(null, tripId)} submitLabel="Log incident" variant="secondary" size="sm" className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="What happened" htmlFor="incident-kind" required>
              <Select id="incident-kind" name="kind" defaultValue="LATE_TRANSFER" required>
                {KINDS.map((k) => (
                  <option key={k} value={k}>
                    {INCIDENT_KIND_LABELS[k]}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Day" htmlFor="incident-day" required>
              <Input
                id="incident-day"
                name="occurredOn"
                type="date"
                min={toDateInputValue(trip.startDate)}
                max={toDateInputValue(trip.endDate)}
                defaultValue={toDateInputValue(day)}
                required
              />
            </Field>
          </div>
          <Field label="Staff note" htmlFor="incident-note" hint="Internal. Logistics only; health wording is refused. Leave empty for a referral.">
            <Textarea id="incident-note" name="note" rows={2} maxLength={500} />
          </Field>
        </ActionForm>

        <div className="text-sm">
          {incidents.length === 0 ? (
            <p className="text-ink-500">No incidents on this trip.</p>
          ) : (
            <ul aria-label="Incidents" className="divide-y divide-sand-200">
              {incidents.map((i) => (
                <li key={i.id} className="space-y-2 py-3">
                  <p className="flex flex-wrap items-center justify-between gap-2">
                    <span>
                      <span className="font-medium">{INCIDENT_KIND_LABELS[i.kind]}</span>
                      <span className="text-ink-500"> · {formatLongDate(i.occurredOn)}</span>
                    </span>
                    <Badge tone={i.resolution ? "success" : "warning"}>{i.resolution ? INCIDENT_RESOLUTION_LABELS[i.resolution] : "Open"}</Badge>
                  </p>
                  {i.note && <p className="text-ink-600">{i.note}</p>}
                  {!i.resolution && (
                    <ActionForm
                      action={resolveIncidentAction.bind(null, i.id, tripId)}
                      submitLabel="Close"
                      variant="ghost"
                      size="sm"
                      className="flex flex-wrap items-end gap-2"
                    >
                      <Field label="Outcome" htmlFor={`resolution-${i.id}`}>
                        <Select id={`resolution-${i.id}`} name="resolution" defaultValue={i.kind === "REFERRED_TO_MEDIVISION" ? "REFERRED" : "RESOLVED"}>
                          {(i.kind === "REFERRED_TO_MEDIVISION" ? (["REFERRED"] as const) : (["RESOLVED", "REPLACED", "REFUNDED", "NO_ACTION_NEEDED"] as const)).map((r) => (
                            <option key={r} value={r}>
                              {INCIDENT_RESOLUTION_LABELS[r]}
                            </option>
                          ))}
                        </Select>
                      </Field>
                    </ActionForm>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Card>
  );
}
