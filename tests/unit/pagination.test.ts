import { describe, expect, it } from "vitest";
import { pageOf, pageRequest, PAGE_SIZE } from "@/domain/shared/pagination";

describe("pagination (ACX.6)", () => {
  it("asks for one row more than a page", () => {
    expect(pageRequest(undefined)).toEqual({ page: 1, skip: 0, take: PAGE_SIZE + 1 });
    expect(pageRequest("3", 10)).toEqual({ page: 3, skip: 20, take: 11 });
  });

  it("treats anything but a sensible positive whole number as page 1", () => {
    for (const raw of ["", "0", "-2", "1.5", "abc", "1e9", "Infinity", "20000"]) expect(pageRequest(raw).page).toBe(1);
  });

  it("drops the look-ahead row and reports a next page", () => {
    const req = pageRequest("2", 2);
    expect(pageOf(["a", "b", "c"], req)).toEqual({ rows: ["a", "b"], page: 2, hasNext: true });
    expect(pageOf(["a", "b"], req)).toEqual({ rows: ["a", "b"], page: 2, hasNext: false });
    expect(pageOf([], req)).toEqual({ rows: [], page: 2, hasNext: false });
  });
});
