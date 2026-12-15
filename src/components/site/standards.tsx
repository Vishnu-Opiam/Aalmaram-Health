import { formatLongDate, parseDateInput } from "@/domain/shared/dates";
import type { PublishedStandard } from "@/lib/services/standards";
import { cn } from "@/lib/utils";

/** The published SOP summaries (AC9.3), each with its version and date. */
export function StandardsList({ standards, tone = "night" }: { standards: PublishedStandard[]; tone?: "night" | "mist" }) {
  const muted = tone === "mist" ? "text-mist-muted" : "text-night-muted";
  return (
    <dl data-rise className="space-y-10">
      {standards.map((s) => (
        <div key={s.key}>
          <dt className="text-[21px] font-medium">{s.title}</dt>
          <dd className={cn("mt-2 max-w-[40rem] whitespace-pre-line leading-relaxed", muted)}>{s.summary}</dd>
          <dd className={cn("mt-2 text-[16px]", muted)}>
            Version {s.version}, published {formatLongDate(parseDateInput(s.publishedOn))}
          </dd>
        </div>
      ))}
    </dl>
  );
}
