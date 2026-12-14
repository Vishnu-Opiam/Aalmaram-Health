import type { Metadata } from "next";
import { ActionForm } from "@/components/ui/action-form";
import { AppLink as Link, Alert, Card, Field, Input, PageHeader, Select } from "@/components/ui/primitives";
import { requireAgencyPage } from "@/lib/auth/guards";
import { AGE_BANDS } from "@/lib/validation/schemas";
import { createTravellerAction } from "../../../trip-actions";

export const metadata: Metadata = { title: "Add a traveller" };

export default async function NewTravellerPage() {
  await requireAgencyPage();
  return (
    <div className="max-w-2xl space-y-6">
      <PageHeader eyebrow={<Link href="/agency/travellers" className="hover:underline">Travellers</Link>} title="Add a traveller" />
      <Alert tone="info">
        We do not collect health details. Sex and age band are used only to show which tests the package includes; the
        health questionnaire is completed with the clinic.
      </Alert>
      <Card>
        <ActionForm action={createTravellerAction} submitLabel="Add traveller" className="grid gap-4 p-5 sm:grid-cols-2">
          <Field label="Full name" htmlFor="name" required>
            <Input id="name" name="name" required maxLength={200} autoComplete="off" />
          </Field>
          <Field label="Email" htmlFor="email" required hint="Used for their trip page later. We never market to your travellers.">
            <Input id="email" name="email" type="email" required autoComplete="off" />
          </Field>
          <Field label="Phone" htmlFor="phone">
            <Input id="phone" name="phone" type="tel" maxLength={50} autoComplete="off" />
          </Field>
          <Field label="Country" htmlFor="country">
            <Input id="country" name="country" maxLength={100} />
          </Field>
          <Field label="Sex" htmlFor="sex" hint="Decides the male or female test variant.">
            <Select id="sex" name="sex" defaultValue="">
              <option value="">Prefer not to say (core tests)</option>
              <option value="FEMALE">Female</option>
              <option value="MALE">Male</option>
            </Select>
          </Field>
          <Field label="Age band" htmlFor="ageBand">
            <Select id="ageBand" name="ageBand" defaultValue="">
              <option value="">Not set</option>
              {AGE_BANDS.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </Select>
          </Field>
        </ActionForm>
      </Card>
    </div>
  );
}
