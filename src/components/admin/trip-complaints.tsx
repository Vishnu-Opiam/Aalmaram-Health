import type { ComplaintSource } from "@prisma/client";
import { ActionForm } from "@/components/ui/action-form";
import { Badge, Card, CardHeader, Field, Input, Select, Textarea } from "@/components/ui/primitives";
import {
  COMPLAINT_SOURCE_LABELS,
  COMPLAINT_STATUS_LABELS,
  defaultResponseDue,
  isComplaintOverdue,
  seriousFindingsComplete,
} from "@/domain/trips/complaints";
import { formatLongDate, keralaDay, toDateInputValue } from "@/domain/shared/dates";
import type { listTripComplaints, loadSeriousFindings } from "@/lib/services/complaints";
import { openComplaintAction, saveSeriousFindingsAction, updateComplaintAction } from "@/app/admin/trips/complaint-actions";

type Complaint = Awaited<ReturnType<typeof listTripComplaints>>[number];
type Findings = Awaited<ReturnType<typeof loadSeriousFindings>>;

const SOURCES = Object.keys(COMPLAINT_SOURCE_LABELS) as ComplaintSource[];

/**
 * Complaints on the admin trip page (AC9.5). The agency reads the summary and
 * the response for its own trips, so both are written for it.
 */
export function TripComplaints({
  tripId,
  complaints,
  staff,
  defaultOwnerId,
  hasAgency,
}: {
  tripId: string;
  complaints: Complaint[];
  staff: { id: string; name: string }[];
  defaultOwnerId: string | null;
  hasAgency: boolean;
}) {
  const today = keralaDay(new Date());
  return (
    <Card id="complaints" className="scroll-mt-6">
      <CardHeader
        title="Complaints"
        description={
          hasAgency
            ? "The agency sees each complaint, its owner, the response date and our response. No health details."
            : "Each complaint has an owner and a date the response is due. No health details."
        }
      />
      <div className="grid gap-6 p-5 lg:grid-cols-2">
        <ActionForm action={openComplaintAction.bind(null, tripId)} submitLabel="Log complaint" variant="secondary" size="sm" className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Raised by" htmlFor="complaint-source" required>
              <Select id="complaint-source" name="raisedBy" defaultValue={hasAgency ? "AGENCY" : "TRAVELLER"} required>
                {SOURCES.filter((s) => hasAgency || s !== "AGENCY").map((s) => (
                  <option key={s} value={s}>
                    {COMPLAINT_SOURCE_LABELS[s]}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Owner" htmlFor="complaint-owner" required>
              <Select id="complaint-owner" name="ownerId" defaultValue={defaultOwnerId ?? ""} required>
                <option value="" disabled>
                  Choose
                </option>
                {staff.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Respond by" htmlFor="complaint-due" required>
              <Input id="complaint-due" name="responseDueOn" type="date" min={toDateInputValue(today)} defaultValue={toDateInputValue(defaultResponseDue(today))} required />
            </Field>
          </div>
          <Field label="What it is about" htmlFor="complaint-summary" required hint="Arrangements only; health wording is refused.">
            <Textarea id="complaint-summary" name="summary" rows={2} maxLength={1000} required />
          </Field>
        </ActionForm>

        <div className="text-sm">
          {complaints.length === 0 ? (
            <p className="text-ink-500">No complaints on this trip.</p>
          ) : (
            <ul aria-label="Complaints" className="divide-y divide-sand-200">
              {complaints.map((c) => (
                <li key={c.id} className="space-y-2 py-3">
                  <p className="flex flex-wrap items-center justify-between gap-2">
                    <span>
                      <span className="font-medium">{COMPLAINT_SOURCE_LABELS[c.raisedBy]}</span>
                      <span className="text-ink-500">
                        {" "}
                        · {c.owner.name} · respond by {formatLongDate(c.responseDueOn)}
                      </span>
                    </span>
                    <span className="flex gap-1.5">
                      {isComplaintOverdue(c, today) && <Badge tone="danger">Overdue</Badge>}
                      <Badge tone={c.status === "OPEN" ? "warning" : c.status === "RESPONDED" ? "info" : "success"}>{COMPLAINT_STATUS_LABELS[c.status]}</Badge>
                    </span>
                  </p>
                  <p className="text-ink-700">{c.summary}</p>
                  {c.response && <p className="text-ink-600">Response: {c.response}</p>}
                  {c.status !== "CLOSED" && (
                    <ActionForm
                      action={updateComplaintAction.bind(null, c.id, tripId)}
                      submitLabel="Save"
                      variant="ghost"
                      size="sm"
                      className="space-y-2"
                    >
                      <Field label={c.status === "OPEN" ? "Our response" : "Response (edit if needed)"} htmlFor={`response-${c.id}`}>
                        <Textarea id={`response-${c.id}`} name="response" rows={2} maxLength={1000} required={c.status === "OPEN"} defaultValue={c.response ?? ""} />
                      </Field>
                      <Field label="Then" htmlFor={`status-${c.id}`}>
                        <Select id={`status-${c.id}`} name="status" defaultValue={c.status === "OPEN" ? "RESPONDED" : "CLOSED"}>
                          {c.status === "OPEN" && <option value="RESPONDED">Mark responded</option>}
                          <option value="CLOSED">Close the complaint</option>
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

/**
 * The case manager's serious-findings checklist (AC9.4). Two ticks and nothing
 * else: what MediVision found stays with MediVision. Staff only.
 */
export function SeriousFindings({ tripId, findings, hasAgency }: { tripId: string; findings: Findings; hasAgency: boolean }) {
  const done = findings ? seriousFindingsComplete(findings, hasAgency) : false;
  return (
    <Card id="serious-findings" className="scroll-mt-6">
      <CardHeader
        title="Serious findings"
        description="Use only when MediVision tells us a result needs follow-up. Record the two steps; never what was found."
        action={findings ? <Badge tone={done ? "success" : "warning"}>{done ? "Complete" : "Open"}</Badge> : undefined}
      />
      <ActionForm action={saveSeriousFindingsAction.bind(null, tripId)} submitLabel={findings ? "Save checklist" : "Open checklist"} variant="secondary" size="sm" className="space-y-3 p-5">
        <p className="text-xs text-ink-500">
          The written serious-findings protocol is still being agreed with MediVision. Staff only: the agency and the traveller never see this checklist.
        </p>
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-700">
          <label className="flex items-center gap-2">
            <input type="checkbox" name="referralLetterGiven" defaultChecked={findings?.referralLetterGiven ?? false} className="h-4 w-4 rounded border-sand-300" />
            MediVision gave the referral letter
          </label>
          {hasAgency && (
            <label className="flex items-center gap-2">
              <input type="checkbox" name="agencyInformed" defaultChecked={findings?.agencyInformed ?? false} className="h-4 w-4 rounded border-sand-300" />
              Agency informed
            </label>
          )}
        </div>
      </ActionForm>
    </Card>
  );
}
