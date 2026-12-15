import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Sparkles } from "lucide-react";
import { ActionButton } from "@/components/admin/action-button";
import { ShareProposal } from "@/components/agency/share-proposal";
import { ItineraryBuilder } from "@/components/builder/itinerary-builder";
import { ActionForm } from "@/components/ui/action-form";
import {
  AppLink as Link,
  Alert,
  Badge,
  Card,
  CardHeader,
  DescriptionList,
  Field,
  Input,
  PageHeader,
  Select,
  Table,
  Td,
  Th,
  Tr,
  Textarea,
} from "@/components/ui/primitives";
import { INVOICE_STATUS_LABELS } from "@/domain/billing/invoice";
import { formatGbp } from "@/domain/health-check/pricing";
import { healthStartWindow } from "@/domain/health-check/schedule";
import { agencyTripStage, PROPOSAL_STATUS_LABELS, VARIANT_LABELS } from "@/domain/quotes/labels";
import { addDays, formatDateRange, formatLongDate, formatRelative, parseDateInput, toDateInputValue } from "@/domain/shared/dates";
import { isItineraryEditable } from "@/domain/trips/status";
import { loadBuilderTrip, loadLibrary } from "@/domain/trips/queries";
import { requireAgencyPage } from "@/lib/auth/guards";
import { prisma } from "@/lib/db";
import { liveQuote } from "@/lib/services/agency-trips";
import { loadAgencyTripOps } from "@/lib/services/operations";
import { agencyTripComplaints } from "@/lib/services/complaints";
import { COMPLAINT_SOURCE_LABELS, COMPLAINT_STATUS_LABELS } from "@/domain/trips/complaints";
import { AutoRefresh } from "@/components/agency/auto-refresh";
import { healthDaysOf, loadPackage } from "@/lib/services/health-check-package";
import {
  addSupplierLineAction,
  agencyAddBlockAction,
  agencyMoveBlockAction,
  agencyRemoveBlockAction,
  approveProposalAction,
  draftWeekAction,
  keepSuggestionsAction,
  placeHealthDaysAction,
  removeSupplierLineAction,
  setAgencyPriceAction,
  setVariantsAction,
  shareProposalAction,
  withdrawProposalAction,
} from "../../../trip-actions";

export const metadata: Metadata = { title: "Trip" };

export default async function AgencyTripPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireAgencyPage();
  const agencyId = user.agency.id;

  const trip = await prisma.trip.findFirst({
    where: { id, agencyId },
    select: {
      id: true,
      name: true,
      status: true,
      startDate: true,
      endDate: true,
      travellers: true,
      arrivalTime: true,
      departureTime: true,
      healthStartDate: true,
      stayNotes: true,
      client: { select: { id: true, name: true } },
      requirements: { select: { interests: true } },
      itinerary: { select: { confirmedAt: true } },
      agencyPrice: { select: { sellPriceGbp: true, showOnProposal: true } },
      supplierLines: { orderBy: [{ day: "asc" }, { time: "asc" }], select: { id: true, day: true, time: true, name: true, description: true, costGbp: true } },
      proposals: { orderBy: { sentAt: "desc" }, take: 5, select: { id: true, status: true, sentAt: true, viewedAt: true, clientConfirmedAt: true, quote: { select: { version: true } } } },
    },
  });
  if (!trip || !trip.itinerary) notFound();

  const [builder, library, quote, pkg, ops, complaints] = await Promise.all([
    loadBuilderTrip(trip.id, { kind: "agency", agencyId }),
    // Health-day blocks come from the package, never from the catalogue.
    loadLibrary({ excludeKinds: ["HEALTH_CHECK"] }),
    liveQuote(trip.id, { kind: "agency", user }),
    loadPackage(),
    loadAgencyTripOps(trip.id, agencyId),
    agencyTripComplaints(trip.id, agencyId),
  ]);
  if (!builder || !ops) notFound();
  const live = trip.status !== "PLANNING" && trip.status !== "CANCELLED";

  const editable = isItineraryEditable(trip.status, trip.itinerary.confirmedAt);
  const window = pkg
    ? healthStartWindow({ startDate: trip.startDate, endDate: trip.endDate, departureTime: trip.departureTime, days: healthDaysOf(pkg) })
    : null;
  const open = trip.proposals.find((p) => p.status === "SENT" || p.status === "CONFIRMED") ?? null;
  const stage = agencyTripStage(trip.status, open?.status ?? null, trip.healthStartDate !== null);
  const suggested = builder.days.reduce((n, d) => n + d.blocks.filter((b) => b.addedBy === "AI").length, 0);
  const tripDays = Array.from({ length: builder.days.length }, (_, i) => toDateInputValue(addDays(trip.startDate, i)));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={
          <Link href={`/agency/travellers/${trip.client.id}`} className="hover:underline">
            {trip.client.name}
          </Link>
        }
        title={trip.name}
        description={formatDateRange(trip.startDate, trip.endDate)}
        actions={<Badge tone={open?.status === "CONFIRMED" ? "warning" : "neutral"}>{stage}</Badge>}
      />

      {open?.status === "CONFIRMED" && (
        <Alert tone="warning">
          {trip.client.name} confirmed the proposal. Review it below and approve to lock the plan.
        </Alert>
      )}

      <Card className="p-5">
        <DescriptionList
          items={[
            { term: "Travellers", detail: String(trip.travellers) },
            { term: "Flight lands", detail: trip.arrivalTime ?? "Not set" },
            { term: "Flight leaves", detail: trip.departureTime ?? "Not set" },
            { term: "Interests", detail: trip.requirements?.interests.join(", ") || "Not set" },
            { term: "Stay and notes", detail: trip.stayNotes ?? "None" },
          ]}
        />
      </Card>

      {live && (
        <Card id="operations" className="scroll-mt-6">
          {(trip.status === "BOOKING" || trip.status === "READY" || trip.status === "IN_PROGRESS") && <AutoRefresh />}
          <CardHeader
            title="Booking and progress"
            description="Updated as we go. This page refreshes itself every minute."
            action={
              trip.status === "COMPLETED" ? (
                <Link href={`/agency/trips/${trip.id}/summary`} prefetch={false} className="text-sm underline">
                  Trip summary
                </Link>
              ) : undefined
            }
          />
          <div className="grid gap-6 p-5 text-sm md:grid-cols-2">
            <div className="space-y-4">
              <div>
                <h3 className="font-medium text-ink-900">Your contact at Aal Care</h3>
                {ops.contact ? (
                  <p className="mt-1">
                    {ops.contact.name} ·{" "}
                    <a href={`mailto:${ops.contact.email}`} className="underline">
                      {ops.contact.email}
                    </a>
                  </p>
                ) : (
                  <p className="mt-1 text-ink-500">We are assigning a case manager.</p>
                )}
              </div>
              <div>
                <h3 className="font-medium text-ink-900">Invoice</h3>
                {ops.invoice ? (
                  <p className="mt-1">
                    <Link href={`/agency/billing/${ops.invoice.id}`} prefetch={false} className="underline">
                      {ops.invoice.number}
                    </Link>{" "}
                    <Badge tone={ops.invoice.status === "PAID" ? "success" : "warning"}>{INVOICE_STATUS_LABELS[ops.invoice.status]}</Badge>
                  </p>
                ) : (
                  <p className="mt-1 text-ink-500">Aal Care issues it once you approve the plan. Booking starts when the deposit arrives.</p>
                )}
              </div>
              <div>
                <h3 className="font-medium text-ink-900">Health questionnaire</h3>
                <p className="mt-1">
                  {ops.questionnaireCompletedAt ? (
                    <Badge tone="success">Complete</Badge>
                  ) : (
                    <>
                      <Badge tone="warning">Not done yet</Badge>{" "}
                      {ops.questionnaireUrl && (
                        <a href={ops.questionnaireUrl} target="_blank" rel="noreferrer" className="underline">
                          MediVision&rsquo;s questionnaire
                        </a>
                      )}
                    </>
                  )}
                </p>
                <p className="mt-1 text-xs text-ink-500">The traveller fills it in with the clinic. We only see whether it is done.</p>
              </div>
              {(ops.bookings.length > 0 || trip.supplierLines.length > 0) && (
                <div>
                  <h3 className="font-medium text-ink-900">Bookings</h3>
                  <ul className="mt-1 divide-y divide-sand-200">
                    {ops.bookings.map((b) => (
                      <li key={b.id} className="flex items-center justify-between gap-3 py-1.5">
                        <span>
                          {b.title} <span className="text-ink-500">· {formatLongDate(parseDateInput(b.day))}</span>
                        </span>
                        <Badge tone={b.progress === "Booked" ? "success" : b.progress === "Finding an alternative" ? "warning" : "neutral"}>{b.progress}</Badge>
                      </li>
                    ))}
                    {trip.supplierLines.map((l) => (
                      <li key={l.id} className="flex items-center justify-between gap-3 py-1.5">
                        <span>{l.name}</span>
                        <Badge tone="neutral">Booked by your agency</Badge>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            <div>
              <h3 className="font-medium text-ink-900">Timeline</h3>
              {ops.timeline.length === 0 ? (
                <p className="mt-1 text-ink-500">Nothing yet. Booking starts once payment arrives.</p>
              ) : (
                <ol className="mt-1 space-y-1.5" aria-label="Trip timeline">
                  {ops.timeline.map((e) => (
                    <li key={e.id}>
                      {e.title} <span className="text-ink-500">· {formatRelative(e.at)}</span>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </div>
        </Card>
      )}

      {complaints.length > 0 && (
        <Card id="complaints" className="scroll-mt-6">
          <CardHeader title="Complaints" description="Who at Aal Care owns each one, and when we respond by." />
          <ul aria-label="Complaints" className="divide-y divide-sand-200 text-sm">
            {complaints.map((c) => (
              <li key={c.id} className="space-y-1.5 px-5 py-3">
                <p className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    <span className="font-medium">{COMPLAINT_SOURCE_LABELS[c.raisedBy]}</span>
                    <span className="text-ink-500">
                      {" "}
                      · {c.ownerName} · respond by {formatLongDate(c.responseDueOn)}
                    </span>
                  </span>
                  <Badge tone={c.status === "CLOSED" ? "success" : c.status === "RESPONDED" ? "info" : "warning"}>{COMPLAINT_STATUS_LABELS[c.status]}</Badge>
                </p>
                <p className="text-ink-700">{c.summary}</p>
                {c.response && <p className="text-ink-600">Our response: {c.response}</p>}
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card id="health" className="scroll-mt-6">
        <CardHeader
          title="Health days"
          description="Three days in a row, never on arrival day. Day 1 starts early and fasting; day 3 is the results consultation."
        />
        <div className="space-y-4 p-5">
          {trip.healthStartDate ? (
            <p className="text-sm text-ink-700">
              Day 1 is <strong>{formatLongDate(trip.healthStartDate)}</strong>. The health-day blocks are locked in the plan below.
            </p>
          ) : (
            <p className="text-sm text-ink-700">Not placed yet. Choose day 1 and the three days are added to the plan.</p>
          )}
          {!window ? (
            <Alert tone="danger">
              This trip is too short for the three health days: travellers rest on arrival day, and the results
              consultation needs time before the flight home. Lengthen the trip or set a later flight.
            </Alert>
          ) : editable ? (
            <ActionForm
              action={placeHealthDaysAction.bind(null, trip.id)}
              submitLabel={trip.healthStartDate ? "Move the health days" : "Place the health days"}
              className="flex flex-wrap items-end gap-3"
            >
              <Field
                label="Day 1"
                htmlFor="healthStart"
                hint={`Between ${formatLongDate(window.earliest)} and ${formatLongDate(window.latest)}.`}
              >
                <Input
                  id="healthStart"
                  name="healthStart"
                  type="date"
                  min={toDateInputValue(window.earliest)}
                  max={toDateInputValue(window.latest)}
                  defaultValue={toDateInputValue(trip.healthStartDate ?? window.earliest)}
                  required
                />
              </Field>
            </ActionForm>
          ) : null}
        </div>
      </Card>

      <section id="itinerary" className="scroll-mt-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-ink-900">The plan</h2>
          {editable && trip.healthStartDate && (
            <span className="flex flex-wrap gap-2">
              {suggested > 0 && (
                <ActionButton action={keepSuggestionsAction.bind(null, trip.id)} fields={{}} variant="primary">
                  Keep all {suggested} suggestions
                </ActionButton>
              )}
              <ActionButton
                action={draftWeekAction.bind(null, trip.id)}
                fields={{}}
                pendingLabel="Drafting…"
                confirm={suggested > 0 ? "Replace the current suggestions with a new draft?" : undefined}
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> Draft the free days (AI)
              </ActionButton>
            </span>
          )}
        </div>
        {suggested > 0 && (
          <p className="text-xs text-ink-500">
            Items marked Suggested are a draft: remove the ones you do not want, then keep the rest.
          </p>
        )}
        <ItineraryBuilder
          trip={builder}
          library={library}
          variant="staff"
          hint="Press + to add from the vetted catalogue, drag a block to another day, or use “Change time”. The health days stay where the package placed them."
          totalNote={
            <p key="total" className="text-sm text-ink-700">
              Trip costs you <strong className="tabular-nums">{formatGbp(quote.allInCostGbp, { pence: true })}</strong>.{" "}
              <a href="#pricing" className="underline">
                See pricing
              </a>
            </p>
          }
          actions={{ add: agencyAddBlockAction, move: agencyMoveBlockAction, remove: agencyRemoveBlockAction }}
        />
      </section>

      <Card id="suppliers" className="scroll-mt-6">
        <CardHeader
          title="Booked by your agency"
          description="Your own suppliers: shown in the plan and the proposal, counted in your margin, never invoiced by Aal Care."
        />
        {trip.supplierLines.length > 0 && (
          <Table>
            <thead>
              <tr>
                <Th>Day</Th>
                <Th>What</Th>
                <Th className="text-right">Your cost</Th>
                {editable ? <Th className="text-right">Change</Th> : null}
              </tr>
            </thead>
            <tbody>
              {trip.supplierLines.map((l) => (
                <Tr key={l.id}>
                  <Td className="tabular-nums text-ink-600">
                    {formatLongDate(l.day)}
                    {l.time ? `, ${l.time}` : ""}
                  </Td>
                  <Td>
                    <p className="font-medium text-ink-900">{l.name}</p>
                    {l.description && <p className="text-xs text-ink-500">{l.description}</p>}
                  </Td>
                  <Td className="text-right tabular-nums">{formatGbp(l.costGbp, { pence: true })}</Td>
                  {editable ? (
                    <Td className="text-right">
                      <ActionButton action={removeSupplierLineAction.bind(null, l.id)} fields={{}} variant="ghost" confirm={`Remove "${l.name}"?`}>
                        Remove
                      </ActionButton>
                    </Td>
                  ) : null}
                </Tr>
              ))}
            </tbody>
          </Table>
        )}
        {editable && (
          <ActionForm action={addSupplierLineAction.bind(null, trip.id)} submitLabel="Add" variant="secondary" className="grid gap-4 border-t border-sand-200 p-5 sm:grid-cols-4">
            <Field label="Day" htmlFor="supplier-day" required>
              <Select id="supplier-day" name="day" required defaultValue={tripDays[0]}>
                {tripDays.map((d) => (
                  <option key={d} value={d}>
                    {formatLongDate(new Date(`${d}T00:00:00Z`))}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Time" htmlFor="supplier-time">
              <Input id="supplier-time" name="time" type="time" />
            </Field>
            <Field label="What it is" htmlFor="supplier-name" required className="sm:col-span-2">
              <Input id="supplier-name" name="name" required maxLength={200} placeholder="Stay: Lakeside Villa, 4 nights" />
            </Field>
            <Field label="Details for the traveller" htmlFor="supplier-description" className="sm:col-span-3">
              <Textarea id="supplier-description" name="description" rows={2} maxLength={1000} />
            </Field>
            <Field label="Your cost (£)" htmlFor="supplier-cost" required>
              <Input id="supplier-cost" name="costGbp" type="number" min={0} step="0.01" required />
            </Field>
          </ActionForm>
        )}
      </Card>

      <Card id="pricing" className="scroll-mt-6">
        <CardHeader title="Pricing" description="Only your agency sees this. The traveller sees your selling price, or none." />
        <div className="space-y-5 p-5">
          {quote.assumed && (
            <Alert tone="info">
              Clinic prices are planning figures until the clinic confirms its international price. Your proposal shows only
              your own selling price.
            </Alert>
          )}
          {quote.problems.length > 0 && (
            <Alert tone="warning">
              <ul className="list-disc space-y-0.5 pl-4">
                {quote.problems.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </Alert>
          )}
          <ActionForm action={setVariantsAction.bind(null, trip.id)} submitLabel="Update packages" variant="secondary" size="sm">
            <Table>
              <thead>
                <tr>
                  <Th>Traveller</Th>
                  <Th>Package</Th>
                  <Th className="text-right">Clinic cost</Th>
                  <Th className="text-right">Aal Care fee</Th>
                </tr>
              </thead>
              <tbody>
                {quote.travellers.map((t, i) => (
                  <Tr key={i}>
                    <Td>{i === 0 ? trip.client.name : `Traveller ${i + 1}`}</Td>
                    <Td>
                      <label htmlFor={`variant-${i}`} className="sr-only">
                        Package for traveller {i + 1}
                      </label>
                      <Select id={`variant-${i}`} name="variants" defaultValue={t.variant} disabled={!editable}>
                        {(["CORE", "FEMALE", "MALE"] as const).map((v) => (
                          <option key={v} value={v}>
                            {VARIANT_LABELS[v]}
                          </option>
                        ))}
                      </Select>
                    </Td>
                    <Td className="text-right tabular-nums">{formatGbp(t.partnerCostGbp, { pence: true })}</Td>
                    <Td className="text-right tabular-nums">{formatGbp(t.feeGbp, { pence: true })}</Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          </ActionForm>

          <dl className="divide-y divide-sand-200 rounded-md border border-sand-200 text-sm">
            {[
              ["Health check, clinic cost", quote.partnerCostGbp],
              ["Aal Care fee", quote.feeGbp],
              ["Add-ons from the catalogue, at vendor cost", quote.addOnsCostGbp],
            ].map(([label, v]) => (
              <div key={String(label)} className="flex justify-between gap-4 px-4 py-2">
                <dt className="text-ink-600">{String(label)}</dt>
                <dd className="tabular-nums">{formatGbp(v as never, { pence: true })}</dd>
              </div>
            ))}
            <div className="flex justify-between gap-4 bg-sand-50 px-4 py-2 font-medium">
              <dt>You pay Aal Care</dt>
              <dd className="tabular-nums">{formatGbp(quote.totalCostGbp, { pence: true })}</dd>
            </div>
            <div className="flex justify-between gap-4 px-4 py-2">
              <dt className="text-ink-600">Your own suppliers (you pay them)</dt>
              <dd className="tabular-nums">{formatGbp(quote.supplierCostGbp, { pence: true })}</dd>
            </div>
            <div className="flex justify-between gap-4 bg-sand-50 px-4 py-2 font-medium">
              <dt>Trip costs you</dt>
              <dd className="tabular-nums">{formatGbp(quote.allInCostGbp, { pence: true })}</dd>
            </div>
            {quote.marginGbp && (
              <div className="flex justify-between gap-4 px-4 py-2 font-medium">
                <dt>Your margin</dt>
                <dd className={quote.marginGbp.isNegative() ? "tabular-nums text-danger-600" : "tabular-nums text-success-600"}>
                  {formatGbp(quote.marginGbp, { pence: true })}
                </dd>
              </div>
            )}
          </dl>

          {editable && (
            <ActionForm action={setAgencyPriceAction.bind(null, trip.id)} submitLabel="Save selling price" variant="secondary" className="flex flex-wrap items-end gap-4">
              <Field label="Your selling price for the trip (£)" htmlFor="sellPriceGbp" required>
                <Input
                  id="sellPriceGbp"
                  name="sellPriceGbp"
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  defaultValue={trip.agencyPrice?.sellPriceGbp.toString() ?? ""}
                />
              </Field>
              <label className="flex items-center gap-2 pb-2 text-sm text-ink-700">
                <input type="checkbox" name="showOnProposal" defaultChecked={trip.agencyPrice?.showOnProposal ?? true} className="h-4 w-4" />
                Show this price on the proposal
              </label>
            </ActionForm>
          )}
        </div>
      </Card>

      <Card id="proposal" className="scroll-mt-6">
        <CardHeader
          title="Proposal"
          description="A page in your brand with the plan and your price. You send the link yourself; we contact nobody."
        />
        <div className="space-y-4 p-5">
          {trip.proposals.length > 0 && (
            <ul className="divide-y divide-sand-200 rounded-md border border-sand-200 text-sm">
              {trip.proposals.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-2">
                  <span>
                    Version {p.quote.version} · {PROPOSAL_STATUS_LABELS[p.status]}
                    <span className="text-ink-500">
                      {" "}
                      · shared {formatRelative(p.sentAt)}
                      {p.viewedAt ? ", opened" : ", not opened yet"}
                    </span>
                  </span>
                  <span className="flex gap-2">
                    {p.status === "CONFIRMED" && (
                      <ActionButton
                        action={approveProposalAction.bind(null, p.id, trip.id)}
                        fields={{}}
                        variant="primary"
                        confirm="Approve? The plan locks and the trip moves to payment."
                      >
                        Approve
                      </ActionButton>
                    )}
                    {(p.status === "SENT" || p.status === "CONFIRMED") && (
                      <ActionButton action={withdrawProposalAction.bind(null, p.id, trip.id)} fields={{}} variant="ghost" confirm="Withdraw? The link stops working.">
                        Withdraw
                      </ActionButton>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {editable ? (
            <ShareProposal action={shareProposalAction.bind(null, trip.id)} label={open ? "Share a new version" : "Share proposal"} />
          ) : (
            <p className="text-sm text-ink-600">The plan is locked. Changes now go through Aal Care.</p>
          )}
        </div>
      </Card>
    </div>
  );
}
