import type { Metadata } from "next";
import type { AgencyEnquiryStatus } from "@prisma/client";
import { ActionButton } from "@/components/admin/action-button";
import { Badge, Card, CardHeader, EmptyState, PageHeader } from "@/components/ui/primitives";
import { formatShortDate } from "@/domain/shared/dates";
import { requireUserPage } from "@/lib/auth/guards";
import { prisma } from "@/lib/db";
import { createAgencyFromEnquiryAction } from "../agencies/actions";
import { AppLink as Link } from "@/components/ui/primitives";
import { setAgencyEnquiryStatusAction } from "./actions";

export const metadata: Metadata = { title: "Agency requests" };

const STATUS: Record<AgencyEnquiryStatus, { label: string; tone: "neutral" | "info" | "accent" | "warning" | "success" }> = {
  NEW: { label: "New", tone: "info" },
  CONTACTED: { label: "Contacted", tone: "neutral" },
  QUALIFIED: { label: "Qualified", tone: "accent" },
  DECLINED: { label: "Declined", tone: "warning" },
  CONVERTED: { label: "Partner", tone: "success" },
};
const ORDER = Object.keys(STATUS) as AgencyEnquiryStatus[];

/** "Become a partner" requests from the For travel agencies page. AC3 turns a qualified one into an Agency. */
export default async function AgencyEnquiriesPage() {
  await requireUserPage("/admin/agency-enquiries");
  const enquiries = await prisma.agencyEnquiry.findMany({ orderBy: { createdAt: "desc" }, take: 200, include: { agency: { select: { id: true } } } });
  const open = enquiries.filter((e) => e.status === "NEW").length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Agencies"
        title="Agency requests"
        description={`Partner requests from the website. ${open} new.`}
      />
      <Card>
        <CardHeader title="Requests" description="Newest first. Move each one on as you talk to the agency." />
        {enquiries.length === 0 ? (
          <div className="p-5">
            <EmptyState title="No requests yet" description="They arrive from the Become a partner form on For travel agencies." />
          </div>
        ) : (
          <ul className="divide-y divide-sand-200">
            {enquiries.map((e) => (
              <li key={e.id} className="grid gap-3 px-5 py-4 lg:grid-cols-[minmax(0,1fr)_auto]">
                <div className="min-w-0 text-sm">
                  <p className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-ink-900">{e.agencyName}</span>
                    <Badge tone={STATUS[e.status].tone}>{STATUS[e.status].label}</Badge>
                    <span className="text-xs text-ink-500">{formatShortDate(e.createdAt)}</span>
                  </p>
                  <p className="mt-1 text-ink-700">
                    {e.contactName}
                    {e.role ? `, ${e.role}` : ""} · <a href={`mailto:${e.email}`} className="underline">{e.email}</a>
                    {e.phone ? ` · ${e.phone}` : ""}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-500">
                    {e.clientVolume}
                    {e.abtaNumber ? ` · ABTA ${e.abtaNumber}` : ""}
                    {e.website && (
                      <>
                        {" · "}
                        <a href={e.website} className="underline" rel="noopener noreferrer" target="_blank">{e.website.replace(/^https?:\/\//, "")}</a>
                      </>
                    )}
                  </p>
                  {e.message && <p className="mt-2 whitespace-pre-line text-ink-700">{e.message}</p>}
                </div>
                <div className="flex flex-wrap items-start gap-2">
                  {e.agency ? (
                    <Link href={`/admin/agencies/${e.agency.id}`} className="text-sm font-medium text-teal-700 underline underline-offset-4">
                      Open agency
                    </Link>
                  ) : e.status === "QUALIFIED" ? (
                    <ActionButton
                      action={createAgencyFromEnquiryAction}
                      fields={{ enquiryId: e.id }}
                      variant="primary"
                      confirm={`Create ${e.agencyName} as an agency and email ${e.contactName} an invitation?`}
                    >
                      Create agency
                    </ActionButton>
                  ) : null}
                  {!e.agency && ORDER.filter((s) => s !== e.status && s !== "NEW").map((s) => (
                    <ActionButton key={s} action={setAgencyEnquiryStatusAction} fields={{ enquiryId: e.id, status: s }} variant="quiet">
                      {STATUS[s].label}
                    </ActionButton>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
