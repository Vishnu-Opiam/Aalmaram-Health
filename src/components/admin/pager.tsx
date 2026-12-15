import { ButtonLink } from "@/components/ui/primitives";
import { buildQuery } from "@/lib/utils";

/**
 * Previous / next links for a paged list (ACX.6). Keeps the list's filters in the
 * query string. When everything fits on one page it shows `summary` (e.g. "12 clients").
 */
export function Pager({
  path,
  page,
  hasNext,
  query = {},
  summary,
}: {
  path: string;
  page: number;
  hasNext: boolean;
  query?: Record<string, string>;
  summary?: string;
}) {
  if (page === 1 && !hasNext) return summary ? <p className="px-4 py-2.5 text-xs text-ink-400">{summary}</p> : null;
  const href = (p: number) => path + buildQuery({ ...query, page: p === 1 ? undefined : p });
  return (
    <nav aria-label="Pages" className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs text-ink-500">
      <span>Page {page}</span>
      <span className="flex gap-2">
        {page > 1 && (
          <ButtonLink href={href(page - 1)} variant="secondary" size="sm" rel="prev">
            Previous
          </ButtonLink>
        )}
        {hasNext && (
          <ButtonLink href={href(page + 1)} variant="secondary" size="sm" rel="next">
            Next
          </ButtonLink>
        )}
      </span>
    </nav>
  );
}
