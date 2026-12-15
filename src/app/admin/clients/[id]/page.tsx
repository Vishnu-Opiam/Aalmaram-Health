import type { Metadata } from "next";
import { notFound as nextNotFound } from "next/navigation";
import { Pencil, Plus } from "lucide-react";
import {
  AppLink as Link,
  ButtonLink,
  Card,
  CardHeader,
  DescriptionList,
  EmptyState,
  PageHeader,
} from "@/components/ui/primitives";
import { PortalAccessPanel } from "./portal-access-panel";
import { ActionButton } from "@/components/admin/action-button";
import { eraseClientAction } from "../actions";
import { erasedEmail } from "@/domain/clients/privacy";
import { env } from "@/lib/env";
import {
  ClientStatusBadge,
  TripStatusBadge,
} from "@/components/admin/status-badges";
import { createTripAction } from "../../trips/actions";
import { TripForm } from "../../trips/forms";
import {
  addDays,
  formatDateRange,
  formatRelative,
  formatShortDate,
  toDateInputValue,
} from "@/domain/shared/dates";
import { requireUserPage } from "@/lib/auth/guards";
import { prisma } from "@/lib/db";
import { activityLabel } from "@/lib/services/activity-log";
import { personRequestLabels } from "@/lib/services/person-request";
import { pluralise } from "@/lib/utils";
import { heldByAgency, staffMaySeeContact } from "@/domain/agencies/channel";

export const metadata: Metadata = { title: "Client" };

export default async function ClientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUserPage("/admin/clients");
  const { id } = await params;

  const client = await prisma.client.findUnique({
    where: { id },
    include: {
      relationshipManager: { select: { name: true } },
      agency: { select: { id: true, name: true } },
      trips: {
        orderBy: { startDate: "asc" },
        include: { itinerary: { select: { _count: { select: { items: true } } } } },
      },
      // Free-conversation requests from the public site, not tied to a trip yet.
      conversations: {
        where: { channel: "WEBSITE" },
        orderBy: { occurredAt: "desc" },
        select: { id: true, occurredAt: true, transcript: true },
      },
    },
  });

  if (!client) nextNotFound();

  const tripIds = client.trips.map((trip) => trip.id);

  // Activity for the client record itself plus all of its trips.
  const activity = await prisma.activityLog.findMany({
    where: {
      OR: [
        { entityType: "Client", entityId: client.id },
        { entityType: "Trip", entityId: { in: tripIds } },
      ],
    },
    orderBy: { createdAt: "desc" },
    take: 20,
  });
  const askedAbout = await personRequestLabels(activity);

  const suggestedStart = addDays(new Date(), 30);
  // AC3.7: an agency's traveller's contact details only while a trip of theirs is upcoming or under way.
  const showContact = staffMaySeeContact(client);
  const held = heldByAgency(client.agency?.name);
  const address = showContact
    ? [client.addressLine, client.city, client.postcode, client.country].filter(Boolean).join(", ")
    : held;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={
          <Link href="/admin/clients" className="hover:underline">
            Clients
          </Link>
        }
        title={client.name}
        description={`${showContact ? client.email : held}${client.country ? ` · ${client.country}` : ""}`}
        actions={
          <>
            <ButtonLink
              href={`/admin/clients/${client.id}/edit`}
              variant="secondary"
              size="sm"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              Edit
            </ButtonLink>
            <ButtonLink href="#new-trip" size="sm">
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              New trip
            </ButtonLink>
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <Card>
            <CardHeader title="Overview" />
            <div className="p-5">
              <DescriptionList
                items={[
                  {
                    term: "Status",
                    detail: <ClientStatusBadge status={client.status} />,
                  },
                  {
                    term: "Owned by",
                    detail: client.agency ? (
                      <Link href={`/admin/agencies/${client.agency.id}`} className="hover:underline">
                        {client.agency.name}
                      </Link>
                    ) : (
                      "Aal Care (direct)"
                    ),
                  },
                  { term: "Email", detail: showContact ? client.email : held },
                  { term: "Phone", detail: showContact ? (client.phone ?? "—") : held },
                  {
                    term: "Date of birth",
                    detail: client.dateOfBirth ? formatShortDate(client.dateOfBirth) : "—",
                  },
                  { term: "Address", detail: address || "—" },
                  {
                    term: "Case manager",
                    detail: client.relationshipManager?.name ?? "Not assigned",
                  },
                ]}
              />
            </div>
          </Card>

          {client.conversations.length > 0 && (
            <Card>
              <CardHeader
                title="Website requests"
                description="Written by the visitor on the public site and not verified."
              />
              <ul className="divide-y divide-sand-200">
                {client.conversations.map((request) => (
                  <li key={request.id} className="p-5">
                    <p className="text-xs font-medium text-ink-500">{formatRelative(request.occurredAt)}</p>
                    <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-ink-700">{request.transcript}</p>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <Card>
            <CardHeader
              title="Lasting preferences"
              description="True across trips. Not a medical record."
            />
            <p className="whitespace-pre-wrap p-5 text-sm leading-relaxed text-ink-700">
              {client.generalPreferences ?? "—"}
            </p>
          </Card>

          <Card>
            <CardHeader
              title="Trips"
              description="Each trip has its own requirements, conversations and itinerary."
            />
            {client.trips.length > 0 && (
              <ul className="divide-y divide-sand-200">
                {client.trips.map((trip) => (
                  <li key={trip.id}>
                    <Link
                      href={`/admin/trips/${trip.id}`}
                      className="flex items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-sand-50"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-medium text-ink-900">{trip.name}</p>
                        <p className="truncate text-xs text-ink-500">
                          {formatDateRange(trip.startDate, trip.endDate)} ·{" "}
                          {pluralise(trip.itinerary?._count.items ?? 0, "activity", "activities")}
                        </p>
                      </div>
                      <TripStatusBadge status={trip.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <details id="new-trip" className="border-t border-sand-200 px-5 py-4" open={client.trips.length === 0}>
              <summary className="cursor-pointer text-[13px] font-medium text-teal-600">
                {client.trips.length === 0 ? "Create the first trip" : "New trip"}
              </summary>
              <div className="mt-4">
                <TripForm
                  action={createTripAction}
                  clientId={client.id}
                  initial={{
                    name: "Kerala trip",
                    startDate: toDateInputValue(suggestedStart),
                    endDate: toDateInputValue(addDays(suggestedStart, 9)),
                    travellers: 1,
                  }}
                  submitLabel="Create trip"
                />
              </div>
            </details>
          </Card>
        </div>

        <div className="space-y-5">
          <Card>
            <CardHeader
              title="Portal access"
              description="Email and a password you set."
            />
            <div className="p-5">
              <PortalAccessPanel
                clientId={client.id}
                clientEmail={showContact ? client.email : held}
                signInUrl={`${env().APP_URL.replace(/\/$/, "")}/trip/sign-in`}
                passwordSetAt={
                  client.passwordSetAt
                    ? formatShortDate(client.passwordSetAt)
                    : null
                }
                lastLoginAt={
                  client.lastPortalLoginAt
                    ? formatRelative(client.lastPortalLoginAt)
                    : null
                }
              />
            </div>
          </Card>

          <Card>
            <CardHeader title="Privacy" description="Their data on request. Invoices and payments are kept either way." />
            <div className="space-y-3 px-5 py-4 text-[13px]">
              {client.email === erasedEmail(client.id) ? (
                <p className="text-ink-500">This client's personal data has been erased.</p>
              ) : (
                <>
                  <ButtonLink href={`/admin/clients/${client.id}/export`} variant="secondary" size="sm">
                    Download their data
                  </ButtonLink>
                  {user.roles.includes("ADMIN") && (
                    <ActionButton
                      action={eraseClientAction}
                      fields={{ clientId: client.id }}
                      variant="danger"
                      pendingLabel="Erasing…"
                      confirm={`Erase ${client.name}'s personal data? Name, contact details, conversations, notes, feedback words and photos, and travel documents are removed for good. Invoices and payments stay. This cannot be undone.`}
                    >
                      Erase personal data
                    </ActionButton>
                  )}
                </>
              )}
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Activity"
              description="Audit trail for this client."
            />
            {activity.length === 0 ? (
              <p className="px-5 py-8 text-center text-[13px] text-ink-400">
                Nothing recorded yet.
              </p>
            ) : (
              <ol className="divide-y divide-sand-200">
                {activity.map((entry) => (
                  <li key={entry.id} className="px-5 py-3">
                    <p className="text-[13px] text-ink-800">
                      {activityLabel(entry.action)}
                      {askedAbout.has(entry.id) && <span className="text-ink-600"> · about {askedAbout.get(entry.id)}</span>}
                    </p>
                    <p className="text-xs text-ink-400">
                      {entry.actorLabel} · {formatRelative(entry.createdAt)}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
