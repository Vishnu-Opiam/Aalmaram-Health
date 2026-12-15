import type { Metadata } from "next";
import { Card, CardHeader, EmptyState, PageHeader, Table, Td, Th, Tr } from "@/components/ui/primitives";
import { formatGbp } from "@/domain/health-check/pricing";
import { requireUserPage } from "@/lib/auth/guards";
import { loadBusinessReport } from "@/lib/services/business-report";

export const metadata: Metadata = { title: "Reports" };

const pct = (v: number | null) => (v === null ? "–" : `${v}%`);

/** Business reports (AC8.7), all time. */
export default async function ReportsPage() {
  await requireUserPage("/admin/reports");
  const r = await loadBusinessReport();

  return (
    <div className="space-y-6">
      <PageHeader title="Reports" description="All time. Fee revenue counts issued invoices less credit notes; void documents are left out." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Trips" value={String(r.totals.trips)} />
        <Stat label="Proposal to approved" value={pct(r.totals.conversion)} note={`${r.totals.approved} of ${r.totals.proposed} trips with a proposal`} />
        <Stat label="Fee revenue" value={formatGbp(r.totals.feeGbp, { pence: true })} />
        <Stat label="Bookings confirmed on time" value={pct(r.bookings.onTimeRate)} note={`${r.bookings.onTime} of ${r.bookings.confirmed} confirmed by their due time`} />
      </div>

      <Card>
        <CardHeader title="By channel" description="Direct travellers and each agency." />
        {r.byChannel.length === 0 ? (
          <EmptyState title="No trips yet" description="Figures appear once trips exist." />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Channel</Th>
                <Th className="text-right">Trips</Th>
                <Th className="text-right">Planning</Th>
                <Th className="text-right">Live</Th>
                <Th className="text-right">Completed</Th>
                <Th className="text-right">Cancelled</Th>
                <Th className="text-right">Proposal to approved</Th>
                <Th className="text-right">Fee revenue</Th>
              </tr>
            </thead>
            <tbody>
              {r.byChannel.map((c) => (
                <Tr key={c.channel}>
                  <Td>{c.channel}</Td>
                  <Td className="text-right tabular-nums">{c.trips}</Td>
                  <Td className="text-right tabular-nums">{c.planning}</Td>
                  <Td className="text-right tabular-nums">{c.live}</Td>
                  <Td className="text-right tabular-nums">{c.completed}</Td>
                  <Td className="text-right tabular-nums">{c.cancelled}</Td>
                  <Td className="text-right tabular-nums">
                    {pct(c.conversion)} <span className="text-ink-500">({c.approved}/{c.proposed})</span>
                  </Td>
                  <Td className="text-right tabular-nums">{formatGbp(c.feeGbp, { pence: true })}</Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>

      <Card>
        <CardHeader title="Health days" description="Trips whose health days were placed, and how many were placed again later (rescheduled)." />
        <p className="p-5 text-sm">
          {r.healthDays.placed} trips placed · {r.healthDays.rescheduled} rescheduled
        </p>
      </Card>
    </div>
  );
}

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <Card className="p-5">
      <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums text-ink-900">{value}</p>
      {note && <p className="mt-1 text-xs text-ink-500">{note}</p>}
    </Card>
  );
}
