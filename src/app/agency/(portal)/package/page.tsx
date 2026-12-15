import type { Metadata } from "next";
import { Badge, Card, CardHeader, EmptyState, PageHeader, Table, Td, Th, Tr } from "@/components/ui/primitives";
import { formatGbp, isPublishable, priceInForce } from "@/domain/health-check/pricing";
import { siteHealthDays, siteTestTables } from "@/domain/health-check/site-view";
import { VARIANT_LABELS } from "@/domain/quotes/labels";
import { requireAgencyPage } from "@/lib/auth/guards";
import { feeInForce, loadPackage } from "@/lib/services/health-check-package";
import { loadPublishedStandards } from "@/lib/services/standards";
import { formatLongDate, parseDateInput } from "@/domain/shared/dates";

export const metadata: Metadata = { title: "The package" };

/** The package as agencies sell it (AC4.1): what is included, how the days run, and what it costs them. Read-only. */
export default async function AgencyPackagePage() {
  const user = await requireAgencyPage();
  const [pkg, fee, standards] = await Promise.all([loadPackage(), feeInForce("AGENCY", user.agency.id), loadPublishedStandards()]);
  if (!pkg) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow={user.agency.name} title="The package" />
        <Card>
          <EmptyState title="The package is being set up" description="Please check back soon, or contact Aal Care." />
        </Card>
      </div>
    );
  }
  const tables = siteTestTables(pkg.tests);
  const days = siteHealthDays(
    pkg.healthDayPlans.map((d) => ({ ...d, items: (d.items as { time: string; place: string; what: string }[]) ?? [] })),
  );
  return (
    <div className="space-y-6">
      <PageHeader eyebrow={user.agency.name} title={pkg.name} description={pkg.summary ?? undefined} />

      <Card>
        <CardHeader title="What it costs you" description="Per traveller. The clinic cost and our fee are invoiced separately; you set your own selling price." />
        <Table>
          <thead>
            <tr>
              <Th>Package</Th>
              <Th className="text-right">Clinic cost</Th>
              <Th className="text-right">Aal Care fee</Th>
              <Th className="text-right">Total</Th>
            </tr>
          </thead>
          <tbody>
            {(["CORE", "FEMALE", "MALE"] as const).map((v) => {
              const row = priceInForce(pkg.prices, v);
              return (
                <Tr key={v}>
                  <Td>
                    {VARIANT_LABELS[v]}
                    {row && !isPublishable(row.status) && (
                      <Badge tone="warning" className="ml-2">
                        Planning figure
                      </Badge>
                    )}
                  </Td>
                  <Td className="text-right tabular-nums">{row ? formatGbp(row.partnerCostGbp, { pence: true }) : "Not set"}</Td>
                  <Td className="text-right tabular-nums">{fee ? formatGbp(fee.amountGbp, { pence: true }) : "Not set"}</Td>
                  <Td className="text-right font-medium tabular-nums">
                    {row && fee ? formatGbp(row.partnerCostGbp.plus(fee.amountGbp), { pence: true }) : "Not set"}
                  </Td>
                </Tr>
              );
            })}
          </tbody>
        </Table>
      </Card>

      <Card>
        <CardHeader title="How the three days run" description="Never on arrival day. Placed automatically when you plan a trip." />
        <ol className="divide-y divide-sand-200">
          {days.map((d) => (
            <li key={d.day} className="px-5 py-4 text-sm">
              <p className="font-medium text-ink-900">
                {d.day}: {d.title}
              </p>
              <p className="mt-1 text-ink-600">{d.description}</p>
              <ul className="mt-2 space-y-0.5 text-ink-600">
                {d.items.map((it) => (
                  <li key={it.time + it.text}>
                    <span className="tabular-nums">{it.time}</span> · {it.text} · {it.place}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </Card>

      {(
        [
          ["Essential, for every traveller", tables.essential],
          ["Added by age, sex and history", tables.byAgeSex],
          ["Supporting, included as standard", tables.supporting],
        ] as const
      ).map(([title, rows]) => (
        <Card key={title}>
          <CardHeader title={title} />
          <Table>
            <tbody>
              {rows.map(([a, b]) => (
                <Tr key={a}>
                  <Td className="w-1/3 font-medium text-ink-900">{a}</Td>
                  <Td className="text-ink-600">{b}</Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        </Card>
      ))}

      {standards.length > 0 && (
        <Card id="standards" className="scroll-mt-6">
          <CardHeader title="Our standards" description="How Aal Care works with providers and travellers. You may share these with your clients." />
          <dl className="divide-y divide-sand-200">
            {standards.map((s) => (
              <div key={s.key} className="px-5 py-4 text-sm">
                <dt className="font-medium text-ink-900">{s.title}</dt>
                <dd className="mt-1 whitespace-pre-line text-ink-600">{s.summary}</dd>
                <dd className="mt-1 text-xs text-ink-500">
                  Version {s.version}, published {formatLongDate(parseDateInput(s.publishedOn))}
                </dd>
              </div>
            ))}
          </dl>
        </Card>
      )}
    </div>
  );
}
