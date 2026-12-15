import type { Metadata } from "next";
import { ActionButton } from "@/components/admin/action-button";
import { ActionForm } from "@/components/ui/action-form";
import { Alert, AppLink as Link, Badge, Card, CardHeader, Field, Input, PageHeader, Textarea } from "@/components/ui/primitives";
import { CLAIMS, vettingClaim } from "@/content/claims";
import { formatShortDate } from "@/domain/shared/dates";
import { STANDARD_KEYS, STANDARD_LABELS } from "@/domain/site/standards";
import { requireUserPage } from "@/lib/auth/guards";
import { listStandards, vettingCoverage } from "@/lib/services/standards";
import { publishStandardAction, saveStandardAction } from "./actions";

export const metadata: Metadata = { title: "Standards" };

/**
 * What the trust pages say about how we work (AC9.2, AC9.3): whether every
 * bookable provider is checked in person, and the six SOP summaries. A summary
 * shows on Is it safe?, For travel agencies and in the agency portal only once
 * it is published.
 */
export default async function StandardsPage() {
  await requireUserPage("/admin/standards");
  const [rows, coverage] = await Promise.all([listStandards(), vettingCoverage()]);
  const byKey = new Map(rows.map((r) => [r.key, r]));
  const shown = vettingClaim(coverage.bookable > 0 && coverage.unchecked === 0) !== null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Standards"
        description="How we work, as the website and agencies see it. Nothing here is public until it is published."
      />

      <Card className="p-5">
        <h2 className="text-sm font-semibold text-ink-900">&ldquo;{CLAIMS.trustStripVetting.text}&rdquo;</h2>
        <p className="mt-1 text-sm text-ink-600">
          {shown ? (
            <Badge tone="success">On the website</Badge>
          ) : (
            <Badge tone="neutral">Not shown</Badge>
          )}{" "}
          {coverage.bookable === 0
            ? "No bookable providers yet."
            : coverage.unchecked === 0
              ? `All ${coverage.bookable} bookable providers are checked in person.`
              : `${coverage.unchecked} of ${coverage.bookable} bookable providers have no current visit and licence check.`}{" "}
          <Link href="/admin/vendors" prefetch={false} className="underline">
            Vendors
          </Link>
        </p>
        <p className="mt-2 text-xs text-ink-500">
          The trust strip shows this line once every active provider with something to book has a current vetting record.
        </p>
      </Card>

      <Alert tone="info" title="Summaries of the written procedures">
        Publish a summary once its procedure is agreed. No medical claims and no claims of legal or regulatory compliance: saving refuses them.
      </Alert>

      {STANDARD_KEYS.map((key) => {
        const row = byKey.get(key);
        return (
          <Card key={key} id={key} className="scroll-mt-6">
            <CardHeader
              title={STANDARD_LABELS[key]}
              description={row?.publishedAt ? `Published ${formatShortDate(row.publishedAt)}, version ${row.version}.` : "Not published."}
              action={
                row ? (
                  <ActionButton
                    action={publishStandardAction.bind(null, key)}
                    fields={row.publishedAt ? {} : { publish: "on" }}
                    pendingLabel="Saving…"
                    confirm={row.publishedAt ? undefined : "Publish this summary on the website and in the agency portal?"}
                  >
                    {row.publishedAt ? "Take down" : "Publish"}
                  </ActionButton>
                ) : undefined
              }
            />
            <ActionForm action={saveStandardAction.bind(null, key)} submitLabel="Save" variant="secondary" size="sm" className="space-y-3 p-5">
              <div className="grid gap-3 sm:grid-cols-[1fr_8rem]">
                <Field label="Title" htmlFor={`${key}-title`} required>
                  <Input id={`${key}-title`} name="title" maxLength={120} defaultValue={row?.title ?? STANDARD_LABELS[key]} required />
                </Field>
                <Field label="Version" htmlFor={`${key}-version`} required>
                  <Input id={`${key}-version`} name="version" maxLength={20} defaultValue={row?.version ?? "1.0"} required />
                </Field>
              </div>
              <Field label="Summary" htmlFor={`${key}-summary`} required hint="A few plain sentences for travellers and agencies.">
                <Textarea id={`${key}-summary`} name="summary" rows={4} maxLength={2000} defaultValue={row?.summary ?? ""} required />
              </Field>
            </ActionForm>
          </Card>
        );
      })}
    </div>
  );
}
