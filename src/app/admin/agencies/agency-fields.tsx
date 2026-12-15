import { Field, Input, Textarea } from "@/components/ui/primitives";

type Values = {
  name?: string;
  tradingName?: string | null;
  clientFacingName?: string | null;
  abtaNumber?: string | null;
  website?: string | null;
  country?: string;
  replyToEmail?: string | null;
  notes?: string | null;
};

/** The agency's details, shared by the create and edit forms. */
export function AgencyFields({ values = {} }: { values?: Values }) {
  return (
    <>
      <Field label="Agency name" htmlFor="name" required>
        <Input id="name" name="name" defaultValue={values.name ?? ""} required maxLength={200} />
      </Field>
      <Field label="Trading name" htmlFor="tradingName">
        <Input id="tradingName" name="tradingName" defaultValue={values.tradingName ?? ""} maxLength={200} />
      </Field>
      <Field label="Name travellers see" htmlFor="clientFacingName" hint="Defaults to the trading name, then the agency name.">
        <Input id="clientFacingName" name="clientFacingName" defaultValue={values.clientFacingName ?? ""} maxLength={200} />
      </Field>
      <Field label="ABTA number" htmlFor="abtaNumber">
        <Input id="abtaNumber" name="abtaNumber" defaultValue={values.abtaNumber ?? ""} maxLength={40} />
      </Field>
      <Field label="Website" htmlFor="website">
        <Input id="website" name="website" type="url" defaultValue={values.website ?? ""} placeholder="https://" />
      </Field>
      <Field label="Country" htmlFor="country" hint="Two letters, such as GB.">
        <Input id="country" name="country" defaultValue={values.country ?? "GB"} maxLength={2} />
      </Field>
      <Field label="Reply-to email" htmlFor="replyToEmail">
        <Input id="replyToEmail" name="replyToEmail" type="email" defaultValue={values.replyToEmail ?? ""} />
      </Field>
      <Field label="Notes" htmlFor="notes" hint="Internal. Never shown to the agency." className="sm:col-span-2">
        <Textarea id="notes" name="notes" rows={3} defaultValue={values.notes ?? ""} />
      </Field>
    </>
  );
}
