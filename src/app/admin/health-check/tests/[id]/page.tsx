import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ActionButton } from "@/components/admin/action-button";
import { ActionForm } from "@/components/ui/action-form";
import { AppLink as Link, Card, CardHeader, EmptyState, Field, Input, PageHeader, Select, Textarea } from "@/components/ui/primitives";
import { describeRule } from "@/domain/health-check/eligibility";
import { requireUserPage } from "@/lib/auth/guards";
import { prisma } from "@/lib/db";
import { addTestRuleAction, removeTestRuleAction, updatePackageTestAction } from "../../actions";

export const metadata: Metadata = { title: "Health check test" };

const CHECK = "h-4 w-4 rounded border-sand-300 text-teal-600";

/** One test of the package: plain wording, preparation, comparison prices and who it applies to. */
export default async function HealthCheckTestPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireUserPage(`/admin/health-check/tests/${id}`);
  const test = await prisma.packageTest.findUnique({
    where: { id },
    include: { rules: { orderBy: { id: "asc" } }, price: true },
  });
  if (!test) notFound();
  const money = (v: { toString(): string } | null | undefined) => (v == null ? "" : v.toString());

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={
          <Link href="/admin/health-check#tests" className="hover:underline">
            Health check package
          </Link>
        }
        title={test.name}
        description="Wording here is what travellers and agencies read. Describe what a test measures, never what a result means."
      />

      <Card>
        <CardHeader title="Test details and prices" />
        <ActionForm action={updatePackageTestAction} submitLabel="Save test" className="space-y-4">
          <input type="hidden" name="testId" value={test.id} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Plain name" htmlFor="plainName" required>
              <Input id="plainName" name="plainName" defaultValue={test.plainName} required maxLength={120} />
            </Field>
            <Field label="Typical minutes" htmlFor="typicalMinutes">
              <Input id="typicalMinutes" name="typicalMinutes" type="number" min={1} max={600} defaultValue={test.typicalMinutes ?? ""} />
            </Field>
          </div>
          <Field label="What it tells you" htmlFor="whatItTellsYou" hint="What the test measures, in one sentence." required>
            <Textarea id="whatItTellsYou" name="whatItTellsYou" rows={2} defaultValue={test.whatItTellsYou} required maxLength={300} />
          </Field>
          <Field label="Preparation" htmlFor="preparation" hint="For example: no food from 10 pm the night before.">
            <Input id="preparation" name="preparation" defaultValue={test.preparation ?? ""} maxLength={300} />
          </Field>
          <div className="flex flex-wrap gap-6 text-sm text-ink-700">
            <label className="flex items-center gap-2">
              <input type="checkbox" name="needsFasting" defaultChecked={test.needsFasting} className={CHECK} /> Needs fasting
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" name="doctorAdvisedOnly" defaultChecked={test.doctorAdvisedOnly} className={CHECK} /> Only if the doctor advises it
            </label>
          </div>
          <fieldset className="grid gap-4 rounded-md border border-sand-200 p-4 sm:grid-cols-2">
            <legend className="px-1 text-[13px] font-medium text-ink-700">Comparison prices</legend>
            <Field label="UK private price (GBP)" htmlFor="ukPrivatePriceGbp">
              <Input id="ukPrivatePriceGbp" name="ukPrivatePriceGbp" inputMode="decimal" defaultValue={money(test.price?.ukPrivatePriceGbp)} />
            </Field>
            <Field label="Partner price (INR)" htmlFor="partnerPriceInr" hint="The partner's own listed price.">
              <Input id="partnerPriceInr" name="partnerPriceInr" inputMode="decimal" defaultValue={money(test.price?.partnerPriceInr)} />
            </Field>
            <Field label="UK source name" htmlFor="ukSourceName">
              <Input id="ukSourceName" name="ukSourceName" defaultValue={test.price?.ukSourceName ?? ""} maxLength={200} />
            </Field>
            <Field label="UK source link" htmlFor="ukSourceUrl">
              <Input id="ukSourceUrl" name="ukSourceUrl" type="url" defaultValue={test.price?.ukSourceUrl ?? ""} />
            </Field>
            <label className="flex items-center gap-2 text-sm text-ink-700 sm:col-span-2">
              <input type="checkbox" name="inComparison" defaultChecked={test.price?.inComparison ?? false} className={CHECK} />
              Count this test in the published UK and India comparison
            </label>
          </fieldset>
        </ActionForm>
      </Card>

      <Card>
        <CardHeader
          title="Who it applies to"
          description={
            test.tier === "BY_AGE_SEX_HISTORY"
              ? "A traveller gets this test when any one rule matches. Without rules it applies to nobody."
              : "Essential and supporting tests apply to everyone; rules here only narrow the wording."
          }
        />
        {test.rules.length === 0 ? (
          <EmptyState title="No rules" description="Add one below." />
        ) : (
          <ul className="divide-y divide-sand-200 rounded-md border border-sand-200">
            {test.rules.map((rule) => (
              <li key={rule.id} className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
                <span className="text-ink-800">
                  {describeRule(rule)}
                  {rule.note ? <span className="text-ink-500"> ({rule.note})</span> : null}
                </span>
                <ActionButton action={removeTestRuleAction} fields={{ ruleId: rule.id, testId: test.id }} variant="ghost" confirm="Remove this rule?">
                  Remove
                </ActionButton>
              </li>
            ))}
          </ul>
        )}
        <ActionForm action={addTestRuleAction} submitLabel="Add rule" variant="secondary" className="mt-4 space-y-4">
          <input type="hidden" name="testId" value={test.id} />
          <div className="grid gap-4 sm:grid-cols-4">
            <Field label="Sex" htmlFor="sex">
              <Select id="sex" name="sex" defaultValue="ANY">
                <option value="ANY">Anyone</option>
                <option value="MALE">Men</option>
                <option value="FEMALE">Women</option>
              </Select>
            </Field>
            <Field label="Youngest age" htmlFor="minAge">
              <Input id="minAge" name="minAge" type="number" min={0} max={120} />
            </Field>
            <Field label="Oldest age" htmlFor="maxAge">
              <Input id="maxAge" name="maxAge" type="number" min={0} max={120} />
            </Field>
            <Field label="History" htmlFor="historyFlag">
              <Select id="historyFlag" name="historyFlag" defaultValue="">
                <option value="">None</option>
                <option value="HEAVY_SMOKER">Heavy smoking history</option>
                <option value="HIGHER_RISK">Higher risk, as advised</option>
              </Select>
            </Field>
          </div>
          <Field label="Note" htmlFor="note" hint="Shown to staff and agencies, for example: discussed with the doctor first.">
            <Input id="note" name="note" maxLength={200} />
          </Field>
        </ActionForm>
      </Card>
    </div>
  );
}
