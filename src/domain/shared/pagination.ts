/**
 * Offset paging for the long staff and agency lists (ACX.6).
 *
 * Queries ask for one row more than a page: if it comes back there is a next page, so
 * no count query is needed. `?page=` is untrusted input: anything that is not a
 * positive whole number means page 1.
 */
export const PAGE_SIZE = 50;

export type PageRequest = { page: number; skip: number; take: number };

export function pageRequest(raw: string | undefined, size = PAGE_SIZE): PageRequest {
  const n = Number(raw);
  const page = Number.isInteger(n) && n > 0 && n <= 10_000 ? n : 1;
  return { page, skip: (page - 1) * size, take: size + 1 };
}

/** Drops the look-ahead row and says whether it was there. */
export function pageOf<T>(rows: T[], request: PageRequest): { rows: T[]; page: number; hasNext: boolean } {
  const size = request.take - 1;
  return { rows: rows.slice(0, size), page: request.page, hasNext: rows.length > size };
}
