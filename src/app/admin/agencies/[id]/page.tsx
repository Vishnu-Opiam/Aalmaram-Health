import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ActionButton } from "@/components/admin/action-button";
import { ActionForm } from "@/components/ui/action-form";
import { AppLink as Link, Badge, Card, CardHeader, EmptyState, Field, Input, PageHeader, Select, Table, Td, Th, Tr } from "@/components/ui/primitives";
import { AGENCY_STATUS_LABELS, nextAgencyStatuses } from "@/domain/agencies/status";
import { formatGbp } from "@/domain/health-check/pricing";
import { formatRelative, formatShortDate, toDateInputValue } from "@/domain/shared/dates";
import { requireUserPage } from "@/lib/auth/guards";
import { prisma } from "@/lib/db";
import { feeInForce } from "@/lib/services/health-check-package";
import {
  addAgencyFeeAction,
  inviteAgencyUserAction,
  resendAgencyInviteAction,
  setAgencyStatusAction,
  setAgencyUserStatusAction,
  updateAgencyAction,
} from "../actions";
import { AgencyFields } from "../agency-fields";
import { AGENCY_STATUS_TONE } from "../status";

export const metadata: Metadata = { title: "Agency" };

export default async function AgencyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireUserPage(`/admin/agencies/${id}`);
  const agency = await prisma.agency.findUnique({
    where: { id },
    include: {
      users: { orderBy: [{ status: "asc" }, { role: "asc" }, { name: "asc" }] },
      agreements: { orderBy: { acceptedAt: "desc" }, include: { acceptedBy: { select: { name: true } } } },
      clients: { orderBy: { name: "asc" }, select: { id: true, name: true, email: true, _count: { select: { trips: true } } } },
      trips: { orderBy: { startDate: "desc" }, take: 20, select: { id: true, name: true, startDate: true, status: true, client: { select: { name: true } } } },
      fees: { orderBy: { effectiveFrom: "desc" } },
      enquiry: { select: { id: true, createdAt: true } },
    },
  });
  if (!agency) notFound();
  const fee = await feeInForce("AGENCY", agency.id);
  const moves = nextAgencyStatuses(agency.status);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={<Link href="/admin/agencies" className="hover:underline">Agencies</Link>}
        title={agency.name}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <Badge tone={AGENCY_STATUS_TONE[agency.status]}>{AGENCY_STATUS_LABELS[agency.status]}</Badge>
            {agency.brandingMode === "OWN_BRAND" ? "Own brand" : "Co-branded"}
            {agency.enquiry ? ` · from a partner request of ${formatShortDate(agency.enquiry.createdAt)}` : ""}
          </span>
        }
        actions={
          moves.length ? (
            <div className="flex flex-wrap gap-2">
              {moves.map((s) => (
                <ActionButton
                  key={s}
                  action={setAgencyStatusAction}
                  fields={{ agencyId: agency.id, status: s }}
                  variant={s === "ENDED" ? "danger" : "secondary"}
                  confirm={s === "ENDED" ? "End this partnership? Its people can no longer sign in, and this cannot be undone." : s === "PAUSED" ? "Pause this agency? Its people cannot sign in until you resume it." : undefined}
                >
                  {s === "ACTIVE" ? "Resume" : s === "PAUSED" ? "Pause" : s === "ENDED" ? "End partnership" : AGENCY_STATUS_LABELS[s]}
                </ActionButton>
              ))}
            </div>
          ) : null
        }
      />

      <Card>
        <CardHeader title="People" description="Owners manage the team and the brand; agents plan trips. Links work once, for 72 hours." />
        {agency.users.length === 0 ? (
          <div className="p-5">
            <EmptyState title="No one yet" description="Invite the agency's owner to start." />
          </div>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Name</Th>
                <Th>Role</Th>
                <Th>Status</Th>
                <Th>Last signed in</Th>
                <Th className="text-right">Change</Th>
              </tr>
            </thead>
            <tbody>
              {agency.users.map((u) => (
                <Tr key={u.id}>
                  <Td>
                    <p className="font-medium text-ink-900">{u.name}</p>
                    <p className="text-xs text-ink-500">{u.email}</p>
                  </Td>
                  <Td>{u.role === "OWNER" ? "Owner" : "Agent"}</Td>
                  <Td>
                    {u.status !== "ACTIVE" ? (
                      <Badge>Deactivated</Badge>
                    ) : u.passwordSetAt ? (
                      <Badge tone="success">Active</Badge>
                    ) : (
                      <Badge tone="warning">Invited{u.inviteExpiresAt && u.inviteExpiresAt < new Date() ? ", link expired" : ""}</Badge>
                    )}
                  </Td>
                  <Td className="text-ink-600">{u.lastLoginAt ? formatRelative(u.lastLoginAt) : "Never"}</Td>
                  <Td className="text-right">
                    <div className="flex flex-wrap justify-end gap-2">
                      {u.status === "ACTIVE" ? (
                        <ActionButton action={resendAgencyInviteAction} fields={{ agencyUserId: u.id }} variant="quiet">
                          {u.passwordSetAt ? "Send reset link" : "Send new link"}
                        </ActionButton>
                      ) : null}
                      <ActionButton
                        action={setAgencyUserStatusAction}
                        fields={{ agencyUserId: u.id, active: u.status === "ACTIVE" ? "false" : "true" }}
                        variant="ghost"
                        confirm={u.status === "ACTIVE" ? `Deactivate ${u.name}? They are signed out at once.` : undefined}
                      >
                        {u.status === "ACTIVE" ? "Deactivate" : "Reactivate"}
                      </ActionButton>
                    </div>
                  </Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        )}
        <ActionForm action={inviteAgencyUserAction} submitLabel="Send invitation" variant="secondary" className="grid gap-4 border-t border-sand-200 p-5 sm:grid-cols-3">
          <input type="hidden" name="agencyId" value={agency.id} />
          <Field label="Name" htmlFor="invite-name" required>
            <Input id="invite-name" name="name" required maxLength={120} />
          </Field>
          <Field label="Email" htmlFor="invite-email" required>
            <Input id="invite-email" name="email" type="email" required />
          </Field>
          <Field label="Role" htmlFor="invite-role">
            <Select id="invite-role" name="role" defaultValue={agency.users.some((u) => u.role === "OWNER") ? "AGENT" : "OWNER"}>
              <option value="OWNER">Owner</option>
              <option value="AGENT">Agent</option>
            </Select>
          </Field>
        </ActionForm>
      </Card>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader title="Travellers" description="Clients this agency owns. We never market to them." />
          {agency.clients.length === 0 ? (
            <div className="p-5">
              <EmptyState title="No travellers yet" />
            </div>
          ) : (
            <ul className="divide-y divide-sand-200">
              {agency.clients.map((c) => (
                <li key={c.id} className="flex justify-between gap-3 px-5 py-3 text-sm">
                  <Link href={`/admin/clients/${c.id}`} className="font-medium text-ink-900 hover:underline">
                    {c.name}
                  </Link>
                  <span className="text-ink-500">{c._count.trips} trip{c._count.trips === 1 ? "" : "s"}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <CardHeader title="Recent trips" />
          {agency.trips.length === 0 ? (
            <div className="p-5">
              <EmptyState title="No trips yet" />
            </div>
          ) : (
            <ul className="divide-y divide-sand-200">
              {agency.trips.map((t) => (
                <li key={t.id} className="flex flex-wrap justify-between gap-3 px-5 py-3 text-sm">
                  <Link href={`/admin/trips/${t.id}`} className="font-medium text-ink-900 hover:underline">
                    {t.client.name} · {t.name}
                  </Link>
                  <span className="tabular-nums text-ink-500">{formatShortDate(t.startDate)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader title="Agreement" />
          <div className="p-5 text-sm">
            {agency.agreements.length === 0 ? (
              <p className="text-ink-600">Not accepted yet. The owner accepts it at first sign-in.</p>
            ) : (
              <ul className="space-y-1.5">
                {agency.agreements.map((a) => (
                  <li key={a.id} className="text-ink-700">
                    Version {a.version}, accepted by {a.acceptedBy.name} on {formatShortDate(a.acceptedAt)}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>
        <Card id="fee">
          <CardHeader
            title="Our fee for this agency"
            description={fee ? `In force: ${formatGbp(fee.amountGbp, { pence: true })} (${fee.status === "CONFIRMED" ? "confirmed" : "assumed"}${fee.agencyId ? ", this agency's own rate" : ", the general agency rate"})` : "No agency fee is set yet."}
          />
          {agency.fees.length ? (
            <ul className="divide-y divide-sand-200 border-b border-sand-200">
              {agency.fees.map((f) => (
                <li key={f.id} className="flex justify-between px-5 py-2 text-sm">
                  <span className="tabular-nums">{formatGbp(f.amountGbp, { pence: true })}</span>
                  <span className="text-ink-500">
                    {f.status === "CONFIRMED" ? "Confirmed" : "Assumed"} · from {formatShortDate(f.effectiveFrom)}
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
          <ActionForm action={addAgencyFeeAction} submitLabel="Add this agency's rate" variant="secondary" className="grid gap-4 p-5 sm:grid-cols-3">
            <input type="hidden" name="agencyId" value={agency.id} />
            <Field label="Fee (£)" htmlFor="fee-amount" required>
              <Input id="fee-amount" name="amountGbp" inputMode="decimal" required />
            </Field>
            <Field label="Status" htmlFor="fee-status">
              <Select id="fee-status" name="status" defaultValue="ASSUMED">
                <option value="ASSUMED">Assumed</option>
                <option value="CONFIRMED">Confirmed</option>
              </Select>
            </Field>
            <Field label="Applies from" htmlFor="fee-from" required>
              <Input id="fee-from" name="effectiveFrom" type="date" defaultValue={toDateInputValue(new Date())} required />
            </Field>
          </ActionForm>
        </Card>
      </div>

      <Card>
        <CardHeader title="Details" />
        <ActionForm action={updateAgencyAction} submitLabel="Save details" className="grid gap-4 p-5 sm:grid-cols-2">
          <input type="hidden" name="agencyId" value={agency.id} />
          <AgencyFields values={agency} />
        </ActionForm>
      </Card>
    </div>
  );
}
