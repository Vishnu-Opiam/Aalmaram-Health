import { afterEach, describe, expect, it, vi } from "vitest";
import { erasedEmail, erasureBlocker, retentionCutoff } from "@/domain/clients/privacy";
import { logger } from "@/lib/logger";

describe("privacy rules (ACX.3)", () => {
  it("refuses erasure while a trip is being paid for, booked or travelled", () => {
    expect(erasureBlocker([])).toBeNull();
    expect(erasureBlocker([{ status: "COMPLETED" }, { status: "CANCELLED" }, { status: "PLANNING" }])).toBeNull();
    expect(erasureBlocker([{ status: "BOOKING" }])).toMatch(/a trip being paid for, booked or travelled/);
    expect(erasureBlocker([{ status: "READY" }, { status: "IN_PROGRESS" }])).toMatch(/2 trips/);
  });

  it("counts the retention period back in whole calendar months", () => {
    expect(retentionCutoff(new Date("2026-12-15T10:00:00Z")).toISOString()).toBe("2024-12-15T10:00:00.000Z");
    expect(retentionCutoff(new Date("2026-03-31T00:00:00Z"), 1).toISOString().slice(0, 10)).toBe("2026-03-03");
  });

  it("gives every erased client a unique, undeliverable address", () => {
    expect(erasedEmail("abc")).toBe("erased-abc@erased.invalid");
  });
});

describe("logger redaction", () => {
  afterEach(() => vi.restoreAllMocks());

  it("never writes contact details or the free text added in AC5 to AC9", () => {
    const out = vi.spyOn(console, "log").mockImplementation(() => {});
    logger.info("test", { tripId: "t1", email: "a@b.test", phone: "+44", comment: "lovely", gpResponse: "x", staffNote: "y", response: "z", licenceReference: "L1", nested: { clientFacingNotes: "n" } });
    const line = String(out.mock.calls[0]?.[0]);
    expect(line).toContain('"tripId":"t1"');
    for (const secret of ["a@b.test", "+44", "lovely", '"x"', '"y"', '"z"', "L1", '"n"']) expect(line).not.toContain(secret);
  });
});
