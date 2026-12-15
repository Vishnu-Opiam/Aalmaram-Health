import type { Metadata } from "next";
import { notFound as nextNotFound } from "next/navigation";
import { FileText, Sparkles } from "lucide-react";
import {
  Alert,
  AppLink as Link,
  ButtonLink,
  Card,
  CardHeader,
  PageHeader,
} from "@/components/ui/primitives";
import { ActionButton } from "@/components/admin/action-button";
import { TripStatusBadge } from "@/components/admin/status-badges";
import { ItineraryBuilder } from "@/components/builder/itinerary-builder";
import { ShareProposal } from "@/components/agency/share-proposal";
import { TripOperations } from "@/components/admin/trip-operations";
import { TripIncidents } from "@/components/admin/trip-incidents";
import { listIncidents } from "@/lib/services/after-trip";
import { SeriousFindings, TripComplaints } from "@/components/admin/trip-complaints";
import { listTripComplaints, loadSeriousFindings } from "@/lib/services/complaints";
import { loadStaffTripOps } from "@/lib/services/operations";
import { TripBilling } from "@/components/admin/trip-billing";
import { loadStaffTripBilling } from "@/lib/services/billing";
import { env } from "@/lib/env";
import { PROPOSAL_STATUS_LABELS } from "@/domain/quotes/labels";
import { ActionForm } from "@/components/ui/action-form";
import { Field, Input } from "@/components/ui/primitives";
import { toDateInputValue } from "@/domain/shared/dates";
import { loadBuilderTrip, loadLibrary } from "@/domain/trips/queries";
import { formatDateRange, formatRelative, formatShortDate } from "@/domain/shared/dates";
import { requireUserPage } from "@/lib/auth/guards";
import { prisma } from "@/lib/db";
import {
  addBlockAction,
  addConversationAction,
  draftItineraryWithAiAction,
  approveAiSuggestionsAction,
  draftRequirementsWithAiAction,
  moveBlockAction,
  approveProposalStaffAction,
  placeHealthDaysStaffAction,
  removeBlockAction,
  reopenItineraryAction,
  shareProposalStaffAction,
  withdrawProposalStaffAction,
  saveItineraryNotesAction,
  saveRequirementsAction,
  setBookingStatusAction,
  suggestForStaffSlot,
  updateTripAction,
} from "../actions";
import { ConversationForm, NotesForm, RequirementsForm, TripForm } from "../forms";

export const metadata: Metadata = { title: "Trip" };

const CHANNEL_LABELS = {
  AI_CHAT: "AI chat",
  STAFF_CHAT: "Staff chat",
  CALL: "Call",
  EMAIL: "Email",
  WHATSAPP: "WhatsApp",
  IN_PERSON: "In person",
  WEBSITE: "Website",
} as const;

const PACE_LABELS = { RELAXED: "Relaxed", BALANCED: "Balanced", PACKED: "Packed" } as const;

export default async function TripPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUserPage("/admin/trips");
  const { id } = await params;

  const [trip, builder, library, ops, billing, incidents, complaints, findings] = await Promise.all([
    prisma.trip.findUnique({
      where: { id },
      include: {
        client: { select: { id: true, name: true, relationshipManager: { select: { name: true } } } },
        requirements: true,
        conversations: { orderBy: { occurredAt: "desc" }, include: { createdBy: { select: { name: true } } } },
        itinerary: { select: { adminNotes: true, clientNotes: true, report: { select: { status: true } } } },
        agency: { select: { name: true } },
        proposals: { orderBy: { sentAt: "desc" }, take: 5, select: { id: true, status: true, sentAt: true, viewedAt: true, quote: { select: { version: true } } } },
      },
    }),
    loadBuilderTrip(id, { kind: "staff" }),
    loadLibrary(),
    loadStaffTripOps(id),
    loadStaffTripBilling(id),
    listIncidents(id),
    listTripComplaints(id),
    loadSeriousFindings(id),
  ]);
  if (!trip || !builder || !ops) nextNotFound();

  const requirements = trip.requirements;
  const now = new Date();
  const nowLocal = now.toISOString().slice(0, 16);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={
          <Link href={`/admin/clients/${trip.client.id}`} className="hover:underline">
            {trip.client.name}
          </Link>
        }
        title={trip.name}
        description={`${formatDateRange(trip.startDate, trip.endDate)} · ${trip.travellers} traveller${trip.travellers === 1 ? "" : "s"}${trip.client.relationshipManager ? ` · RM ${trip.client.relationshipManager.name}` : ""}`}
        actions={
          <>
            <TripStatusBadge status={trip.status} />
            <ButtonLink href={`/admin/trips/${trip.id}/report`} variant="secondary" size="sm">
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              What-to-Expect report
            </ButtonLink>
          </>
        }
      />

      {trip.status === "AWAITING_PAYMENT" && (
        <Alert tone="warning" title="The client confirmed this itinerary">
          <p>
            Blocks and prices are locked{builder.confirmedAt ? ` since ${formatShortDate(new Date(builder.confirmedAt))}` : ""}.
            Issue the invoice under <a href="#billing" className="underline">Billing</a> and assign the case manager
            under <a href="#operations" className="underline">Booking and operations</a>; booking starts once the
            deposit is recorded. If the client asks for a change first, void the invoice and reopen it.
          </p>
          <ActionButton
            action={reopenItineraryAction}
            fields={{ tripId: trip.id }}
            pendingLabel="Reopening…"
            className="mt-3"
            confirm="Reopen the itinerary for changes? The client will be able to edit it again."
          >
            Reopen for changes
          </ActionButton>
        </Alert>
      )}

      {builder.editable && !builder.byAgency && builder.aiAwaitingReview > 0 && (
        <Alert tone="warning" title="AI suggestions need your check">
          <p>
            {builder.aiAwaitingReview === 1 ? "One activity was" : `${builder.aiAwaitingReview} activities were`} suggested
            by the assistant and marked &ldquo;Suggested&rdquo; below. Check each fits the client and their health days;
            the client cannot confirm until you approve.
          </p>
          <ActionButton
            action={approveAiSuggestionsAction}
            fields={{ tripId: trip.id }}
            variant="primary"
            pendingLabel="Approving…"
            className="mt-3"
          >
            Approve suggestions
          </ActionButton>
        </Alert>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <section id="itinerary" aria-labelledby="itinerary-heading" className="min-w-0 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="itinerary-heading" className="text-sm font-semibold text-ink-900">
              Itinerary
            </h2>
            {builder.editable && (
              <ActionButton
                action={draftItineraryWithAiAction}
                fields={{ tripId: trip.id }}
                pendingLabel="Drafting…"
                confirm="Draft suggested activities around the health core? Earlier AI suggestions are replaced; team and client blocks are kept."
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> Suggest activities (AI)
              </ActionButton>
            )}
          </div>
          <p className="text-xs text-ink-500">
            What you add here is the client&rsquo;s <strong>health core</strong>: the client sees it fixed and builds
            the rest of the trip around it.
          </p>
          <ItineraryBuilder
            trip={builder}
            library={library}
            variant="staff"
            actions={{
              add: addBlockAction,
              move: moveBlockAction,
              remove: removeBlockAction,
              suggest: suggestForStaffSlot,
              setBooking: setBookingStatusAction,
            }}
          />
        </section>

        <aside className="space-y-6">
          <Card id="proposal">
            <CardHeader
              title="Proposal"
              description={
                trip.agency
                  ? `${trip.agency.name} shares and approves this traveller's proposal.`
                  : "A page with the plan and the price, shared by a link you send. The client confirms there; you approve."
              }
            />
            <div className="space-y-3 p-5 text-sm">
              {trip.proposals.length === 0 && <p className="text-ink-500">None shared yet.</p>}
              {trip.proposals.map((p) => (
                <div key={p.id} className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    v{p.quote.version} · {PROPOSAL_STATUS_LABELS[p.status]}
                    <span className="text-ink-500"> · {formatRelative(p.sentAt)}</span>
                  </span>
                  {!trip.agency && (
                    <span className="flex gap-2">
                      {p.status === "CONFIRMED" && (
                        <ActionButton
                          action={approveProposalStaffAction.bind(null, p.id, trip.id)}
                          fields={{}}
                          variant="primary"
                          confirm="Approve? The itinerary locks and the trip moves to payment."
                        >
                          Approve
                        </ActionButton>
                      )}
                      {(p.status === "SENT" || p.status === "CONFIRMED") && (
                        <ActionButton action={withdrawProposalStaffAction.bind(null, p.id, trip.id)} fields={{}} variant="ghost">
                          Withdraw
                        </ActionButton>
                      )}
                    </span>
                  )}
                </div>
              ))}
              {builder.editable && (
                <ActionForm
                  action={placeHealthDaysStaffAction.bind(null, trip.id)}
                  submitLabel={trip.healthStartDate ? "Move health days" : "Place health days"}
                  variant="secondary"
                  size="sm"
                  className="flex flex-wrap items-end gap-3 border-t border-sand-200 pt-3"
                >
                  <Field label="Health day 1" htmlFor="healthStart" hint="Never arrival day; the scheduler checks the flight.">
                    <Input id="healthStart" name="healthStart" type="date" defaultValue={toDateInputValue(trip.healthStartDate)} required />
                  </Field>
                </ActionForm>
              )}
              {!trip.agency && builder.editable && (
                <ShareProposal action={shareProposalStaffAction.bind(null, trip.id)} label="Share proposal" />
              )}
            </div>
          </Card>
          <Card id="requirements">
            <CardHeader
              title="Requirements"
              description="What the client wants from this trip."
              action={
                trip.conversations.length > 0 ? (
                  <ActionButton
                    action={draftRequirementsWithAiAction.bind(null, trip.id)}
                    fields={{}}
                    pendingLabel="Reading…"
                    confirm={requirements ? "Replace these requirements with a draft from the conversations?" : undefined}
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> Draft with AI
                  </ActionButton>
                ) : undefined
              }
            />
            <div className="p-5">
              {requirements && (
                <dl className="mb-4 grid grid-cols-2 gap-2 text-xs text-ink-600">
                  <div>
                    <dt className="text-ink-400">Pace</dt>
                    <dd>{requirements.pace ? PACE_LABELS[requirements.pace] : "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-ink-400">Budget</dt>
                    <dd>
                      {requirements.budgetAmount ? `${requirements.budgetAmount.toString()} ${requirements.budgetCurrency ?? ""}` : "—"}
                    </dd>
                  </div>
                </dl>
              )}
              <RequirementsForm
                action={saveRequirementsAction.bind(null, trip.id)}
                initial={{
                  summary: requirements?.summary ?? "",
                  budgetAmount: requirements?.budgetAmount?.toString() ?? "",
                  budgetCurrency: requirements?.budgetCurrency ?? "",
                  pace: requirements?.pace ?? "",
                  mustHaves: requirements?.mustHaves.join("\n") ?? "",
                  avoid: requirements?.avoid.join("\n") ?? "",
                  interests: requirements?.interests ?? [],
                }}
              />
            </div>
          </Card>

          <Card id="conversations">
            <CardHeader
              title={`Conversations (${trip.conversations.length})`}
              description="Staff-only. The AI drafts requirements from these."
            />
            <ul className="divide-y divide-sand-200">
              {trip.conversations.map((conversation) => (
                <li key={conversation.id}>
                  <details className="px-5 py-3">
                    <summary className="cursor-pointer text-[13px] text-ink-800">
                      {CHANNEL_LABELS[conversation.channel]} · {formatShortDate(conversation.occurredAt)}
                      <span className="text-ink-400">
                        {" "}
                        · {conversation.createdBy?.name ?? "client"} · {formatRelative(conversation.createdAt)}
                      </span>
                    </summary>
                    {conversation.summary && (
                      <p className="mt-2 rounded bg-brass-100 p-2 text-xs text-ink-700">
                        <strong>Brief:</strong> {conversation.summary}
                      </p>
                    )}
                    <p className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap text-xs leading-relaxed text-ink-600">
                      {conversation.transcript}
                    </p>
                  </details>
                </li>
              ))}
              <li>
                <details className="px-5 py-3" open={trip.conversations.length === 0}>
                  <summary className="cursor-pointer text-[13px] font-medium text-teal-600">Record a conversation</summary>
                  <div className="mt-3">
                    <ConversationForm action={addConversationAction.bind(null, trip.id)} defaultOccurredAt={nowLocal} />
                  </div>
                </details>
              </li>
            </ul>
          </Card>

          <Card>
            <CardHeader title="Trip details" />
            <div className="p-5">
              <TripForm
                action={updateTripAction.bind(null, trip.id)}
                initial={{
                  name: trip.name,
                  startDate: builder.startDate,
                  endDate: builder.endDate,
                  travellers: trip.travellers,
                }}
                submitLabel="Save trip"
              />
            </div>
          </Card>

          <Card>
            <CardHeader title="Notes" />
            <div className="p-5">
              <NotesForm
                action={saveItineraryNotesAction.bind(null, trip.id)}
                initial={{
                  adminNotes: trip.itinerary?.adminNotes ?? "",
                  clientNotes: trip.itinerary?.clientNotes ?? "",
                }}
              />
            </div>
          </Card>
        </aside>
      </div>

      <TripBilling tripId={trip.id} billing={billing} />
      <TripOperations tripId={trip.id} ops={ops} questionnaireUrl={env().MEDIVISION_QUESTIONNAIRE_URL ?? null} />
      {(["READY", "IN_PROGRESS", "COMPLETED"] as const).some((s) => s === trip.status) && (
        <TripIncidents tripId={trip.id} incidents={incidents} trip={trip} />
      )}
      {(["IN_PROGRESS", "COMPLETED"] as const).some((s) => s === trip.status) && (
        <SeriousFindings tripId={trip.id} findings={findings} hasAgency={trip.agencyId !== null} />
      )}
      <TripComplaints
        tripId={trip.id}
        complaints={complaints}
        staff={ops.staff}
        defaultOwnerId={trip.caseManagerId}
        hasAgency={trip.agencyId !== null}
      />
    </div>
  );
}
