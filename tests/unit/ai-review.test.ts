import { describe, expect, it } from "vitest";
import { aiItemsAwaitingReview } from "@/domain/itineraries/ai-review";

const at = (iso: string) => new Date(`2026-12-15T${iso}:00Z`);

describe("AI review gate (ACX.8)", () => {
  const items = [
    { addedBy: "TEAM", createdAt: at("09:00") },
    { addedBy: "CLIENT", createdAt: at("12:00") },
    { addedBy: "AI", createdAt: at("10:00") },
    { addedBy: "AI", createdAt: at("11:00") },
  ];

  it("counts every AI item until staff approve", () => expect(aiItemsAwaitingReview(items, null)).toBe(2));
  it("counts only AI items added after the approval", () => expect(aiItemsAwaitingReview(items, at("10:30"))).toBe(1));
  it("is clear once approved after the last AI item", () => expect(aiItemsAwaitingReview(items, at("11:00"))).toBe(0));
  it("never counts team, client or agency items", () => expect(aiItemsAwaitingReview(items.slice(0, 2), null)).toBe(0));
});
