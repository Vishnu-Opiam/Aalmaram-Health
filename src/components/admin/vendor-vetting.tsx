import { ActionForm } from "@/components/ui/action-form";
import { Badge, Card, CardHeader, Field, Input, Table, Td, Th, Tr, Textarea, type BadgeTone } from "@/components/ui/primitives";
import { formatLongDate, keralaDay, toDateInputValue } from "@/domain/shared/dates";
import { defaultNextReview, isVettingCurrent, vettingState, VETTING_STATE_LABELS, type VettingState } from "@/domain/vendors/vetting";
import type { listVettings } from "@/lib/services/standards";
import { recordVettingAction } from "@/app/admin/vendors/actions";

type Vetting = Awaited<ReturnType<typeof listVettings>>[number];

export const VETTING_TONES: Record<VettingState, BadgeTone> = { CURRENT: "success", DUE_SOON: "warning", EXPIRED: "danger", NONE: "neutral" };

const yesNo = (v: boolean) => (v ? "Yes" : "No");

/**
 * The vendor page's vetting record (AC9.1). Internal: only "checked or not"
 * leaves admin. Without a current record nothing from this vendor can be added
 * to a trip.
 */
export function VendorVetting({ vendorId, vettings }: { vendorId: string; vettings: Vetting[] }) {
  const today = keralaDay(new Date());
  const state = vettingState(vettings, today);
  return (
    <Card id="vetting" className="scroll-mt-6">
      <CardHeader
        title="Vetting"
        description={
          state === "CURRENT" || state === "DUE_SOON"
            ? "Checked in person. Internal: agencies and travellers never see these records."
            : "Not checked in person: nothing from this vendor can be added to a new trip until a visit with a licence check is recorded."
        }
        action={<Badge tone={VETTING_TONES[state]}>{VETTING_STATE_LABELS[state]}</Badge>}
      />
      {vettings.length > 0 && (
        <Table>
          <thead>
            <tr>
              <Th>Visited</Th>
              <Th>By</Th>
              <Th>Licence</Th>
              <Th>Insurance seen</Th>
              <Th>Next review</Th>
            </tr>
          </thead>
          <tbody>
            {vettings.map((v) => (
              <Tr key={v.id}>
                <Td>{formatLongDate(v.visitedInPersonAt)}</Td>
                <Td>{v.visitedBy}</Td>
                <Td>
                  {v.licenceChecked ? "Checked" : "Not checked"}
                  {v.licenceReference && <span className="block text-xs text-ink-500">{v.licenceReference}</span>}
                </Td>
                <Td>{yesNo(v.insuranceSeen)}</Td>
                <Td>
                  {formatLongDate(v.nextReviewDue)}
                  {!isVettingCurrent(v, today) && <span className="block text-xs text-ink-500">Not current</span>}
                  {v.notes && <span className="block text-xs text-ink-500">{v.notes}</span>}
                </Td>
              </Tr>
            ))}
          </tbody>
        </Table>
      )}
      <details className="border-t border-sand-200 px-5 py-3" open={vettings.length === 0}>
        <summary className="cursor-pointer text-sm font-medium text-teal-600">Record a visit</summary>
        <ActionForm action={recordVettingAction.bind(null, vendorId)} submitLabel="Record visit" variant="secondary" size="sm" className="mt-4 space-y-3">
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Visited on" htmlFor="vet-visited" required>
              <Input id="vet-visited" name="visitedInPersonAt" type="date" max={toDateInputValue(today)} defaultValue={toDateInputValue(today)} required />
            </Field>
            <Field label="Visited by" htmlFor="vet-by" required>
              <Input id="vet-by" name="visitedBy" maxLength={120} required />
            </Field>
            <Field label="Next review" htmlFor="vet-review" required hint="A year by default.">
              <Input id="vet-review" name="nextReviewDue" type="date" defaultValue={toDateInputValue(defaultNextReview(today))} required />
            </Field>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-700">
            <label className="flex items-center gap-2">
              <input type="checkbox" name="licenceChecked" className="h-4 w-4 rounded border-sand-300" />
              Licence checked
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" name="insuranceSeen" className="h-4 w-4 rounded border-sand-300" />
              Insurance seen
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Licence reference" htmlFor="vet-licence" hint="Internal.">
              <Input id="vet-licence" name="licenceReference" maxLength={120} />
            </Field>
            <Field label="Notes" htmlFor="vet-notes" hint="Internal.">
              <Textarea id="vet-notes" name="notes" rows={2} maxLength={1000} />
            </Field>
          </div>
        </ActionForm>
      </details>
    </Card>
  );
}
