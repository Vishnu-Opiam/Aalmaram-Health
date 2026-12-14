import type { Metadata } from "next";
import { ActionForm } from "@/components/ui/action-form";
import { AppLink as Link, ButtonLink, Card, EmptyState, Field, Input, PageHeader, Select, Textarea } from "@/components/ui/primitives";
import { requireAgencyPage } from "@/lib/auth/guards";
import { agencyScope } from "@/lib/services/agency-scope";
import { createTripAction } from "../../../trip-actions";

export const metadata: Metadata = { title: "Plan a trip" };

export default async function NewAgencyTripPage({ searchParams }: { searchParams: Promise<{ traveller?: string }> }) {
  const user = await requireAgencyPage();
  const { traveller } = await searchParams;
  const clients = await agencyScope(user).clients();
  return (
    <div className="max-w-2xl space-y-6">
      <PageHeader eyebrow={<Link href="/agency/trips" className="hover:underline">Trips</Link>} title="Plan a trip" />
      {clients.length === 0 ? (
        <Card>
          <EmptyState
            title="Add a traveller first"
            description="A trip belongs to one of your travellers."
            action={<ButtonLink href="/agency/travellers/new">Add a traveller</ButtonLink>}
          />
        </Card>
      ) : (
        <Card>
          <ActionForm action={createTripAction} submitLabel="Create trip" className="grid gap-4 p-5 sm:grid-cols-2">
            <Field label="Traveller" htmlFor="clientId" required className="sm:col-span-2" hint="Not listed? Add them first.">
              <Select id="clientId" name="clientId" defaultValue={clients.some((c) => c.id === traveller) ? traveller : ""} required>
                <option value="" disabled>
                  Choose a traveller
                </option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Trip name" htmlFor="name" required className="sm:col-span-2">
              <Input id="name" name="name" required maxLength={200} placeholder="Health check week in Kerala" />
            </Field>
            <Field label="Arrival day" htmlFor="startDate" required>
              <Input id="startDate" name="startDate" type="date" required />
            </Field>
            <Field label="Departure day" htmlFor="endDate" required>
              <Input id="endDate" name="endDate" type="date" required />
            </Field>
            <Field label="Flight lands (Kerala time)" htmlFor="arrivalTime" hint="Optional. Flights are a note only.">
              <Input id="arrivalTime" name="arrivalTime" type="time" />
            </Field>
            <Field label="Flight leaves (Kerala time)" htmlFor="departureTime" hint="A late flight lets the results day fall on departure day.">
              <Input id="departureTime" name="departureTime" type="time" />
            </Field>
            <Field label="Travellers" htmlFor="travellers" required>
              <Input id="travellers" name="travellers" type="number" min={1} max={20} defaultValue={1} required />
            </Field>
            <Field label="Interests" htmlFor="interests" hint="Comma separated, for example: history, backwaters, food.">
              <Input id="interests" name="interests" maxLength={500} />
            </Field>
            <Field label="Stay and notes" htmlFor="stayNotes" className="sm:col-span-2" hint="Hotel, room preferences, anything we should plan around. No health details.">
              <Textarea id="stayNotes" name="stayNotes" rows={3} maxLength={2000} />
            </Field>
          </ActionForm>
        </Card>
      )}
    </div>
  );
}
