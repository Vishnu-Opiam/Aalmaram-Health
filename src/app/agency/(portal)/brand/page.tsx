import type { Metadata } from "next";
import { ActionButton } from "@/components/admin/action-button";
import { ActionForm } from "@/components/ui/action-form";
import { Alert, Card, CardHeader, Field, Input, PageHeader, Select } from "@/components/ui/primitives";
import { brandContext } from "@/domain/agencies/brand";
import { requireAgencyPage } from "@/lib/auth/guards";
import { agencyScope } from "@/lib/services/agency-scope";
import { storageDriver } from "@/lib/storage";
import { removeLogoAction, updateBrandingAction, uploadLogoAction } from "../../actions";

export const metadata: Metadata = { title: "Brand" };

/** How the agency appears to its travellers: proposals, the traveller portal and emails (AC3.6). */
export default async function BrandPage() {
  const user = await requireAgencyPage();
  const agency = await agencyScope(user).agency();
  const brand = brandContext(agency);
  const owner = user.role === "OWNER";
  const uploads = storageDriver() !== "none";
  return (
    <div className="space-y-6">
      <PageHeader eyebrow={user.agency.name} title="Brand" description="How your agency appears to your travellers." />

      <Card>
        <CardHeader title="Preview" description="The top of a proposal and of your travellers' trip pages." />
        <div className="m-5 flex items-center gap-3 rounded-md border border-sand-200 bg-white px-4 py-3">
          {brand.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- a private, signed route; not optimisable
            <img src={brand.logoUrl} alt="" className="h-8 w-auto max-w-[140px] object-contain" />
          ) : null}
          <p className="font-serif text-lg" style={brand.accent ? { color: brand.accent } : undefined}>
            {brand.displayName}
          </p>
          {brand.endorsement ? <p className="text-sm text-ink-500">{brand.endorsement}</p> : null}
        </div>
      </Card>

      {owner ? (
        <>
          <Card>
            <CardHeader title="Name and colour" />
            <ActionForm action={updateBrandingAction} submitLabel="Save brand" className="grid gap-4 p-5 sm:grid-cols-2">
              <Field label="How travellers see you" htmlFor="brandingMode">
                <Select id="brandingMode" name="brandingMode" defaultValue={agency.brandingMode}>
                  <option value="CO_BRANDED">Your agency, with Aal Care</option>
                  <option value="OWN_BRAND">Your agency only</option>
                </Select>
              </Field>
              <Field label="Name your travellers see" htmlFor="clientFacingName" required>
                <Input id="clientFacingName" name="clientFacingName" defaultValue={agency.clientFacingName} required maxLength={120} />
              </Field>
              <Field label="Brand colour" htmlFor="brandColour" hint="Used for headings, so it must be dark enough to read on white (4.5:1).">
                <Input id="brandColour" name="brandColour" defaultValue={agency.brandColour ?? ""} placeholder="#1F4E5A" pattern="#[0-9A-Fa-f]{6}" />
              </Field>
              <Field label="Reply-to email" htmlFor="replyToEmail" hint="Replies to emails sent in your name go here.">
                <Input id="replyToEmail" name="replyToEmail" type="email" defaultValue={agency.replyToEmail ?? ""} />
              </Field>
            </ActionForm>
          </Card>

          <Card>
            <CardHeader title="Logo" description="PNG, JPEG or WebP, up to 512 KB. Kept private and shown only to you and your travellers." />
            {uploads ? (
              <div className="space-y-4 p-5">
                <ActionForm action={uploadLogoAction} submitLabel="Upload logo" variant="secondary">
                  <Field label="Logo file" htmlFor="logo">
                    <Input id="logo" name="logo" type="file" accept="image/png,image/jpeg,image/webp" required />
                  </Field>
                </ActionForm>
                {agency.logoKey ? (
                  <ActionButton action={removeLogoAction} fields={{}} variant="ghost" confirm="Remove the logo?">
                    Remove logo
                  </ActionButton>
                ) : null}
              </div>
            ) : (
              <div className="p-5">
                <Alert tone="info">Logo uploads open once file storage is set up on this server.</Alert>
              </div>
            )}
          </Card>
        </>
      ) : (
        <Alert tone="info">Your agency&apos;s owner manages the brand.</Alert>
      )}
    </div>
  );
}
