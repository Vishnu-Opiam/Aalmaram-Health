import type { Metadata } from "next";
import type { PackageVariant, PriceStatus, TestTier } from "@prisma/client";
import { ActionForm } from "@/components/ui/action-form";
import {
  AppLink as Link,
  Alert,
  Badge,
  ButtonLink,
  Card,
  CardHeader,
  EmptyState,
  Field,
  Input,
  PageHeader,
  Select,
  Table,
  Td,
  Th,
  Textarea,
  Tr,
} from "@/components/ui/primitives";
import { describeRule } from "@/domain/health-check/eligibility";
import { formatGbp, formatInr } from "@/domain/health-check/pricing";
import { formatShortDate, toDateInputValue } from "@/domain/shared/dates";
import { requireUserPage } from "@/lib/auth/guards";
import { prisma } from "@/lib/db";
import {
  currentFxRates,
  feeInForce,
  healthDaysOf,
  loadPackage,
  loadWeekTemplates,
  packageMoney,
} from "@/lib/services/health-check-package";
import {
  addFeeAction,
  addFxRateAction,
  addPackagePriceAction,
  updateHealthDayAction,
  updatePackageSettingsAction,
} from "./actions";

export const metadata: Metadata = { title: "Health check package" };

const TIERS: { tier: TestTier; label: string }[] = [
  { tier: "ESSENTIAL", label: "Essential, for every traveller" },
  { tier: "BY_AGE_SEX_HISTORY", label: "Added by age, sex and history" },
  { tier: "SUPPORTING", label: "Supporting, included as standard" },
];

const VARIANT_LABEL: Record<PackageVariant, string> = { CORE: "Core (every traveller)", MALE: "Man (adds PSA)", FEMALE: "Woman (adds HPV and mammogram)" };
const PLACE_LABEL = {
  HOTEL_COLLECTION: "Hotel, morning samples",
  CENTRE_QUICK: "Centre, quick checks",
  CENTRE_SCAN: "Centre, scans",
  CENTRE_SECOND_DAY: "Centre, health day 2",
} as const;

function PriceBadge({ status }: { status: PriceStatus }) {
  // Assumed figures are working numbers only: never on the site, a proposal or an invoice.
  return status === "CONFIRMED" ? <Badge tone="success">Confirmed</Badge> : <Badge tone="warning">Assumed</Badge>;
}

/**
 * The Aal Care Preventive Health Check as data (AC2.5): tests and their rules,
 * comparison prices, MediVision's international price and our fee (both kept
 * as effective-dated history), exchange rates, health-day timetables and the
 * sample weeks. The site, agency builder and invoices read from here.
 */
export default async function HealthCheckPage() {
  await requireUserPage("/admin/health-check");
  const [pkg, fx, directFee, agencyFee, feeHistory, weeks, partners] = await Promise.all([
    loadPackage(),
    currentFxRates(),
    feeInForce("DIRECT"),
    feeInForce("AGENCY"),
    prisma.feeSchedule.findMany({ where: { agencyId: null }, orderBy: { effectiveFrom: "desc" }, take: 12 }),
    loadWeekTemplates({ includeInactive: true }),
    prisma.vendor.findMany({
      where: { status: "ACTIVE", module: { name: "Health & Medical" } },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  if (!pkg) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Product" title="Health check package" />
        <EmptyState
          title="The package has not been set up"
          description="Run `npm run package:seed` on this database to load the Aal Care Preventive Health Check from the package document."
        />
      </div>
    );
  }

  const money = packageMoney(pkg);
  const today = toDateInputValue(new Date());

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Product"
        title={pkg.name}
        description={`${pkg.tests.length} tests over ${pkg.healthDays} health days at ${pkg.clinicalPartner?.name ?? "no clinical partner yet"}. Version ${pkg.version}.`}
        actions={
          <>
            <Badge tone={pkg.status === "ACTIVE" ? "success" : "neutral"}>{pkg.status.toLowerCase()}</Badge>
            {pkg.approvedByClinicalPartnerAt ? (
              <Badge tone="success">Approved by the clinical partner {formatShortDate(pkg.approvedByClinicalPartnerAt)}</Badge>
            ) : (
              <Badge tone="warning">Not yet approved by the clinical partner</Badge>
            )}
          </>
        }
      />

      <nav aria-label="On this page" className="flex flex-wrap gap-2 text-[13px]">
        {[
          ["#prices", "Prices and fees"],
          ["#tests", "Tests"],
          ["#health-days", "Health days"],
          ["#weeks", "Sample weeks"],
          ["#settings", "Settings"],
        ].map(([href, label]) => (
          <a key={href} href={href} className="rounded-md border border-sand-200 bg-white px-3 py-1.5 text-ink-700 hover:bg-sand-100">
            {label}
          </a>
        ))}
      </nav>

      {/* ------------------------------------------------------------ money */}
      <Card id="prices" className="scroll-mt-6">
        <CardHeader
          title="Prices and fees"
          description="Per traveller. A changed price is a new row from a date; quotes and invoices keep the price they were made with."
        />
        <Table>
          <thead>
            <tr>
              <Th>Variant</Th>
              <Th className="text-right">Same tests in the UK</Th>
              <Th className="text-right">MediVision Indian price</Th>
              <Th className="text-right">MediVision international price</Th>
              <Th>Status</Th>
            </tr>
          </thead>
          <tbody>
            {money.map((m) => (
              <Tr key={m.variant}>
                <Td className="font-medium text-ink-900">{VARIANT_LABEL[m.variant]}</Td>
                <Td className="text-right tabular-nums">{formatGbp(m.ukGbp)}</Td>
                <Td className="text-right tabular-nums">{formatInr(m.partnerInr)}</Td>
                <Td className="text-right tabular-nums">{m.price ? formatGbp(m.price.partnerCostGbp, { pence: true }) : "Not set"}</Td>
                <Td>{m.price ? <PriceBadge status={m.price.status} /> : <Badge tone="danger">Missing</Badge>}</Td>
              </Tr>
            ))}
          </tbody>
        </Table>
        <p className="border-t border-sand-200 px-5 py-2.5 text-xs text-ink-500">
          Assumed prices and fees are working figures: they never appear on the site, in a proposal or on an invoice.
        </p>

        <div className="grid gap-6 border-t border-sand-200 p-5 xl:grid-cols-3">
          <section aria-labelledby="new-price">
            <h3 id="new-price" className="text-sm font-semibold text-ink-900">New international price</h3>
            <p className="mt-1 text-[13px] text-ink-500">From MediVision. Mark it confirmed only once they have agreed it in writing.</p>
            <ActionForm action={addPackagePriceAction} submitLabel="Add price" size="sm" className="mt-3">
              <input type="hidden" name="packageId" value={pkg.id} />
              <Field label="Variant" htmlFor="variant">
                <Select id="variant" name="variant" defaultValue="CORE">
                  {Object.entries(VARIANT_LABEL).map(([v, l]) => (
                    <option key={v} value={v}>{l}</option>
                  ))}
                </Select>
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Price (£)" htmlFor="partnerCostGbp">
                  <Input id="partnerCostGbp" name="partnerCostGbp" type="number" min={0} step="0.01" required />
                </Field>
                <Field label="From" htmlFor="effectiveFrom">
                  <Input id="effectiveFrom" name="effectiveFrom" type="date" defaultValue={today} required />
                </Field>
              </div>
              <Field label="Status" htmlFor="status">
                <Select id="status" name="status" defaultValue="ASSUMED">
                  <option value="ASSUMED">Assumed (planning only)</option>
                  <option value="CONFIRMED">Confirmed by MediVision</option>
                </Select>
              </Field>
              <Field label="Note" htmlFor="note">
                <Input id="note" name="note" placeholder="What the price includes" />
              </Field>
            </ActionForm>
          </section>

          <section aria-labelledby="fees">
            <h3 id="fees" className="text-sm font-semibold text-ink-900">Our fee per traveller</h3>
            <dl className="mt-2 space-y-1 text-[13px]">
              {[
                ["Direct travellers", directFee],
                ["Through an agency (trade)", agencyFee],
              ].map(([label, fee]) => (
                <div key={label as string} className="flex items-center justify-between gap-2">
                  <dt className="text-ink-600">{label as string}</dt>
                  <dd className="flex items-center gap-2 tabular-nums">
                    {fee && typeof fee === "object" ? (
                      <>
                        {formatGbp(fee.amountGbp)} <PriceBadge status={fee.status} />
                      </>
                    ) : (
                      "Not set"
                    )}
                  </dd>
                </div>
              ))}
            </dl>
            <ActionForm action={addFeeAction} submitLabel="Add fee" size="sm" className="mt-3">
              <div className="grid grid-cols-2 gap-3">
                <Field label="Channel" htmlFor="channel">
                  <Select id="channel" name="channel" defaultValue="AGENCY">
                    <option value="AGENCY">Agency (trade)</option>
                    <option value="DIRECT">Direct</option>
                  </Select>
                </Field>
                <Field label="Fee (£)" htmlFor="amountGbp">
                  <Input id="amountGbp" name="amountGbp" type="number" min={0} step="0.01" required />
                </Field>
                <Field label="From" htmlFor="feeFrom">
                  <Input id="feeFrom" name="effectiveFrom" type="date" defaultValue={today} required />
                </Field>
                <Field label="Status" htmlFor="feeStatus">
                  <Select id="feeStatus" name="status" defaultValue="ASSUMED">
                    <option value="ASSUMED">Assumed</option>
                    <option value="CONFIRMED">Decided</option>
                  </Select>
                </Field>
              </div>
            </ActionForm>
            {feeHistory.length > 1 && (
              <details className="mt-3 text-[13px] text-ink-600">
                <summary className="cursor-pointer">History</summary>
                <ul className="mt-2 space-y-1">
                  {feeHistory.map((f) => (
                    <li key={f.id}>
                      {f.channel === "AGENCY" ? "Trade" : "Direct"} {formatGbp(f.amountGbp)} from {formatShortDate(f.effectiveFrom)} ({f.status.toLowerCase()})
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </section>

          <section aria-labelledby="fx">
            <h3 id="fx" className="text-sm font-semibold text-ink-900">Exchange rates</h3>
            <ul className="mt-2 space-y-1 text-[13px] text-ink-700">
              {fx.rows.map((r) => (
                <li key={r.id}>
                  £1 = {r.rate.toString()} {r.quote} <span className="text-ink-500">· {formatShortDate(r.takenAt)} · {r.source}</span>
                </li>
              ))}
              {fx.rows.length === 0 && <li>No rates yet. Vendor prices cannot be converted to pounds.</li>}
            </ul>
            <ActionForm action={addFxRateAction} submitLabel="Add rate" size="sm" className="mt-3">
              <div className="grid grid-cols-2 gap-3">
                <Field label="Currency" htmlFor="quote">
                  <Select id="quote" name="quote" defaultValue="INR">
                    <option value="INR">INR</option>
                    <option value="EUR">EUR</option>
                    <option value="USD">USD</option>
                  </Select>
                </Field>
                <Field label="£1 =" htmlFor="rate">
                  <Input id="rate" name="rate" type="number" min={0} step="0.0001" required />
                </Field>
                <Field label="Date" htmlFor="takenAt">
                  <Input id="takenAt" name="takenAt" type="date" defaultValue={today} required />
                </Field>
                <Field label="Source" htmlFor="source">
                  <Input id="source" name="source" required placeholder="Bank rate, 14 Dec" />
                </Field>
              </div>
            </ActionForm>
          </section>
        </div>

        <details className="border-t border-sand-200 px-5 py-3 text-[13px] text-ink-600">
          <summary className="cursor-pointer">Price history</summary>
          <ul className="mt-2 space-y-1">
            {pkg.prices.map((p) => (
              <li key={p.id}>
                {VARIANT_LABEL[p.variant]}: {formatGbp(p.partnerCostGbp, { pence: true })} from {formatShortDate(p.effectiveFrom)} ({p.status.toLowerCase()}){p.note ? `. ${p.note}` : ""}
              </li>
            ))}
          </ul>
        </details>
      </Card>

      {/* ------------------------------------------------------------ tests */}
      <Card id="tests" className="scroll-mt-6">
        <CardHeader
          title="Tests"
          description="Who gets each test comes from its rules; the MediVision doctor approves each traveller's final list. 'In the comparison' marks the tests the UK total counts."
        />
        {TIERS.map(({ tier, label }) => {
          const tests = pkg.tests.filter((t) => t.tier === tier);
          return (
            <section key={tier} aria-label={label}>
              <h3 className="border-b border-sand-200 bg-sand-50 px-5 py-2 text-[12px] font-semibold uppercase tracking-[0.08em] text-ink-500">
                {label} · {tests.length}
              </h3>
              <Table>
                <thead className="sr-only">
                  <tr>
                    <Th>Test</Th>
                    <Th>Who</Th>
                    <Th>Where</Th>
                    <Th>UK</Th>
                    <Th>MediVision</Th>
                    <Th>Edit</Th>
                  </tr>
                </thead>
                <tbody>
                  {tests.map((t) => (
                    <Tr key={t.id}>
                      <Td className="w-[28%]">
                        <p className="font-medium text-ink-900">{t.plainName}</p>
                        <p className="text-xs text-ink-500">{t.whatItTellsYou}</p>
                      </Td>
                      <Td className="text-[13px] text-ink-700">
                        {t.rules.length === 0 ? "Everyone" : t.rules.map((r) => describeRule(r)).join("; ")}
                        {t.doctorAdvisedOnly && <span className="block text-xs text-ink-500">Only if the doctor advises</span>}
                      </Td>
                      <Td className="text-[13px] text-ink-600">
                        {PLACE_LABEL[t.place]}
                        {t.needsFasting && <span className="block text-xs text-ink-500">Fasting</span>}
                      </Td>
                      <Td className="text-right tabular-nums text-[13px]">{t.price?.ukPrivatePriceGbp ? formatGbp(t.price.ukPrivatePriceGbp) : "–"}</Td>
                      <Td className="text-right tabular-nums text-[13px]">
                        {t.price?.partnerPriceInr ? formatInr(t.price.partnerPriceInr) : "–"}
                        {t.price?.inComparison && <span className="block text-xs text-ink-500">In the comparison</span>}
                      </Td>
                      <Td className="text-right">
                        <Link href={`/admin/health-check/tests/${t.id}`} className="text-[13px] font-medium text-teal-700 hover:underline">
                          Edit<span className="sr-only"> {t.plainName}</span>
                        </Link>
                      </Td>
                    </Tr>
                  ))}
                </tbody>
              </Table>
            </section>
          );
        })}
      </Card>

      {/* ------------------------------------------------------- health days */}
      <Card id="health-days" className="scroll-mt-6">
        <CardHeader
          title="Health days"
          description="The sample timetable the scheduler places in every trip. Times are typical and confirmed with MediVision per traveller."
        />
        <div className="grid gap-5 p-5 lg:grid-cols-3">
          {pkg.healthDayPlans.map((day) => {
            const items = healthDaysOf({ healthDayPlans: [day] })[0].items;
            return (
              <section key={day.id} className="rounded-md border border-sand-200 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-400">Health day {day.dayNumber}</p>
                <ul className="mt-2 space-y-1 text-[13px] text-ink-700">
                  {items.map((i) => (
                    <li key={`${i.time}-${i.what}`}>
                      <span className="tabular-nums font-medium">{i.time}</span> {i.what}, {i.place.toLowerCase()} ({i.durationMinutes} min)
                      {i.fasting ? ", fasting" : ""}
                    </li>
                  ))}
                </ul>
                <ActionForm action={updateHealthDayAction} submitLabel="Save" size="sm" variant="secondary" className="mt-3">
                  <input type="hidden" name="id" value={day.id} />
                  <Field label="Title" htmlFor={`title-${day.id}`}>
                    <Input id={`title-${day.id}`} name="title" defaultValue={day.title} required />
                  </Field>
                  <Field label="Description" htmlFor={`desc-${day.id}`}>
                    <Textarea id={`desc-${day.id}`} name="description" rows={3} defaultValue={day.description} required />
                  </Field>
                </ActionForm>
              </section>
            );
          })}
        </div>
      </Card>

      {/* ------------------------------------------------------ sample weeks */}
      <Card id="weeks" className="scroll-mt-6">
        <CardHeader
          title="Sample weeks"
          description="Weeks around the health days, shown on Your week (without prices) and used by the trip drafter."
          action={<ButtonLink href="/admin/health-check/weeks/new" size="sm" variant="secondary">New sample week</ButtonLink>}
        />
        {weeks.length === 0 ? (
          <div className="p-5">
            <EmptyState title="No sample weeks yet" description="Add two or three so agencies and travellers can see a week around the health days." />
          </div>
        ) : (
          <ul className="divide-y divide-sand-200">
            {weeks.map((w) => (
              <li key={w.id} className="flex items-start justify-between gap-4 px-5 py-3">
                <div className="min-w-0 text-sm">
                  <p className="font-medium text-ink-900">{w.name}</p>
                  <p className="text-[13px] text-ink-600">{w.description}</p>
                  <p className="mt-1 text-xs text-ink-500">
                    {w.totalDays} days, health days {w.healthStartDay} to {w.healthStartDay + 2} ·{" "}
                    {w.days.reduce((n, d) => n + d.components.length, 0)} experiences
                  </p>
                </div>
                <Link href={`/admin/health-check/weeks/${w.id}`} className="shrink-0 text-[13px] font-medium text-teal-700 hover:underline">
                  Edit<span className="sr-only"> {w.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {/* ---------------------------------------------------------- settings */}
      <Card id="settings" className="scroll-mt-6">
        <CardHeader title="Settings" />
        <div className="p-5">
          {!pkg.clinicalPartner && (
            <Alert tone="warning" className="mb-4">
              No clinical partner is linked. Link MediVision so its health-day blocks can be placed in trips.
            </Alert>
          )}
          <ActionForm action={updatePackageSettingsAction} submitLabel="Save settings" className="max-w-2xl">
            <input type="hidden" name="packageId" value={pkg.id} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Status" htmlFor="pkgStatus" hint="Only an active package can be added to trips.">
                <Select id="pkgStatus" name="status" defaultValue={pkg.status}>
                  <option value="DRAFT">Draft</option>
                  <option value="ACTIVE">Active</option>
                  <option value="RETIRED">Retired</option>
                </Select>
              </Field>
              <Field label="Clinical partner" htmlFor="clinicalPartnerVendorId">
                <Select id="clinicalPartnerVendorId" name="clinicalPartnerVendorId" defaultValue={pkg.clinicalPartnerVendorId ?? ""}>
                  <option value="">None</option>
                  {partners.map((v) => (
                    <option key={v.id} value={v.id}>{v.name}</option>
                  ))}
                </Select>
              </Field>
            </div>
            <Field label="Summary" htmlFor="summary">
              <Textarea id="summary" name="summary" rows={3} defaultValue={pkg.summary} required />
            </Field>
            <label className="flex items-center gap-2 text-sm text-ink-700">
              <input type="checkbox" name="approved" defaultChecked={Boolean(pkg.approvedByClinicalPartnerAt)} className="h-4 w-4" />
              MediVision's doctors have approved the test list and wording
            </label>
          </ActionForm>
        </div>
      </Card>
    </div>
  );
}
