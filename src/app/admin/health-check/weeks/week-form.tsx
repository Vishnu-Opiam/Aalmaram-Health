import { ActionForm } from "@/components/ui/action-form";
import { Field, Input, Select, Textarea } from "@/components/ui/primitives";
import { PHOTOS } from "@/content/site/photos";
import { prisma } from "@/lib/db";
import { saveWeekTemplateAction } from "../actions";

type WeekDay = { day: number; title: string; note: string | null; photo?: string | null; componentIds: string[] };
export type WeekFormValues = {
  id: string;
  name: string;
  description: string;
  totalDays: number;
  healthStartDay: number;
  status: "ACTIVE" | "INACTIVE";
  days: WeekDay[];
};

const MAX_DAYS = 14;

/**
 * A sample week: the non-health days around the three locked health days. The
 * form always shows {@link MAX_DAYS} rows; rows past the week's length and the
 * health days themselves are ignored when saved.
 */
export async function WeekForm({ week }: { week: WeekFormValues | null }) {
  const options = await prisma.component.findMany({
    where: { status: "ACTIVE", vendor: { status: "ACTIVE" }, kind: { notIn: ["HEALTH_CHECK", "CONSULTATION"] } },
    orderBy: [{ catalogue: { name: "asc" } }, { name: "asc" }],
    select: { id: true, name: true, catalogue: { select: { name: true } } },
  });
  const groups = new Map<string, { id: string; name: string }[]>();
  for (const o of options) groups.set(o.catalogue.name, [...(groups.get(o.catalogue.name) ?? []), o]);
  const byDay = new Map((week?.days ?? []).map((d) => [d.day, d]));
  const totalDays = week?.totalDays ?? 8;
  const healthStart = week?.healthStartDay ?? 3;

  return (
    <ActionForm action={saveWeekTemplateAction} submitLabel="Save sample week" className="space-y-5">
      {week ? <input type="hidden" name="id" value={week.id} /> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name" htmlFor="name" required>
          <Input id="name" name="name" defaultValue={week?.name ?? ""} required maxLength={120} />
        </Field>
        <Field label="Status" htmlFor="status">
          <Select id="status" name="status" defaultValue={week?.status ?? "ACTIVE"}>
            <option value="ACTIVE">Active, offered on the site and to agencies</option>
            <option value="INACTIVE">Inactive</option>
          </Select>
        </Field>
      </div>
      <Field label="Description" htmlFor="description" required>
        <Textarea id="description" name="description" rows={2} defaultValue={week?.description ?? ""} required maxLength={600} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Days in the week" htmlFor="totalDays" hint={`5 to ${MAX_DAYS}, arrival and departure days included.`}>
          <Input id="totalDays" name="totalDays" type="number" min={5} max={MAX_DAYS} defaultValue={totalDays} required />
        </Field>
        <Field label="First health day" htmlFor="healthStartDay" hint="Never the arrival day. Health days take this day and the two after it.">
          <Input id="healthStartDay" name="healthStartDay" type="number" min={2} max={MAX_DAYS - 2} defaultValue={healthStart} required />
        </Field>
      </div>

      <fieldset className="space-y-3">
        <legend className="text-[13px] font-medium text-ink-700">Days</legend>
        <p className="text-[13px] text-ink-500">
          Leave the three health days empty: the package fills them. Days past the week&apos;s length are not saved.
        </p>
        {Array.from({ length: MAX_DAYS }, (_, i) => i + 1).map((day) => {
          const d = byDay.get(day);
          return (
            <div key={day} className="grid gap-3 rounded-md border border-sand-200 p-3 lg:grid-cols-[4rem_1fr_1fr]">
              <div className="text-sm font-medium text-ink-700">Day {day}</div>
              <div className="space-y-2">
                <Input aria-label={`Day ${day} title`} name={`day${day}Title`} placeholder="Title, e.g. Fort Kochi on foot" defaultValue={d?.title ?? ""} maxLength={120} />
                <Input aria-label={`Day ${day} note`} name={`day${day}Note`} placeholder="Note (optional)" defaultValue={d?.note ?? ""} maxLength={300} />
                <Select aria-label={`Day ${day} photograph`} name={`day${day}Photo`} defaultValue={d?.photo ?? ""}>
                  <option value="">Photograph: chosen for you</option>
                  {Object.entries(PHOTOS).map(([key, photo]) => (
                    <option key={key} value={key}>
                      {photo.alt}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-2">
                {[1, 2, 3].map((n) => (
                  <Select key={n} aria-label={`Day ${day} experience ${n}`} name={`day${day}c${n}`} defaultValue={d?.componentIds[n - 1] ?? ""}>
                    <option value="">No experience</option>
                    {[...groups].map(([catalogue, items]) => (
                      <optgroup key={catalogue} label={catalogue}>
                        {items.map((o) => (
                          <option key={o.id} value={o.id}>
                            {o.name}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </Select>
                ))}
              </div>
            </div>
          );
        })}
      </fieldset>
    </ActionForm>
  );
}
