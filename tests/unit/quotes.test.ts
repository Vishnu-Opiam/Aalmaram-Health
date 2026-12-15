import { describe, expect, it } from "vitest";
import { computeQuote, defaultVariants } from "@/domain/quotes/quote";
import { proposalMayMove } from "@/domain/quotes/proposal";

const base = {
  partnerCostGbp: { CORE: "454.10", MALE: "464.31", FEMALE: "555.09" },
  feePerTravellerGbp: "500",
  rates: { INR: "110", EUR: "1.2" },
};

describe("trip quote", () => {
  it("prices one traveller: package plus fee, nothing else", () => {
    const q = computeQuote({ ...base, variants: ["CORE"], addOns: [], supplierLines: [] });
    expect(q.partnerCostGbp.toString()).toBe("454.1");
    expect(q.feeGbp.toString()).toBe("500");
    expect(q.totalCostGbp.toString()).toBe("954.1");
    expect(q.marginGbp).toBeNull();
    expect(q.problems).toEqual([]);
  });

  it("prices each traveller's own variant, fee per traveller", () => {
    const q = computeQuote({ ...base, variants: ["MALE", "FEMALE"], addOns: [], supplierLines: [] });
    expect(q.travellers.map((t) => t.partnerCostGbp.toString())).toEqual(["464.31", "555.09"]);
    expect(q.feeGbp.toString()).toBe("1000");
    expect(q.totalCostGbp.toString()).toBe("2019.4");
  });

  it("converts add-ons at today's rate and keeps supplier lines out of what is owed to us", () => {
    const q = computeQuote({
      ...base,
      variants: ["CORE"],
      addOns: [{ price: "120", currency: "EUR" }, { price: "11000", currency: "INR" }, { price: "30", currency: "GBP" }],
      supplierLines: [{ costGbp: "640" }],
      sellPriceGbp: "2400",
    });
    expect(q.addOnsCostGbp.toString()).toBe("230"); // 100 + 100 + 30
    expect(q.supplierCostGbp.toString()).toBe("640");
    expect(q.totalCostGbp.toString()).toBe("1184.1");
    expect(q.allInCostGbp.toString()).toBe("1824.1");
    expect(q.marginGbp!.toString()).toBe("575.9");
  });

  it("shows a negative margin rather than hiding it", () => {
    const q = computeQuote({ ...base, variants: ["CORE"], addOns: [], supplierLines: [], sellPriceGbp: "900" });
    expect(q.marginGbp!.isNegative()).toBe(true);
  });

  it("reports what is missing instead of guessing", () => {
    const q = computeQuote({
      ...base,
      partnerCostGbp: { CORE: "454.10" },
      variants: ["FEMALE"],
      addOns: [{ price: "10", currency: "USD" }],
      supplierLines: [],
    });
    expect(q.problems).toEqual(["There is no package price for the female variant yet.", "There is no exchange rate for USD."]);
    expect(computeQuote({ ...base, variants: [], addOns: [], supplierLines: [] }).problems).toContain("Add at least one traveller.");
  });

  it("defaults the lead traveller's variant from their sex and companions to core", () => {
    expect(defaultVariants(3, "FEMALE")).toEqual(["FEMALE", "CORE", "CORE"]);
    expect(defaultVariants(2, null, ["CORE", "MALE"])).toEqual(["CORE", "MALE"]);
    expect(defaultVariants(0, "MALE")).toEqual(["MALE"]);
  });
});

describe("proposal status", () => {
  it("goes sent → confirmed → approved, and can be withdrawn until approved", () => {
    expect(proposalMayMove("SENT", "CONFIRMED")).toBe(true);
    expect(proposalMayMove("CONFIRMED", "APPROVED")).toBe(true);
    expect(proposalMayMove("SENT", "APPROVED")).toBe(false);
    expect(proposalMayMove("CONFIRMED", "WITHDRAWN")).toBe(true);
    expect(proposalMayMove("APPROVED", "WITHDRAWN")).toBe(false);
  });
});

import { draftPlan, weekDraftInput, type PlannerInput } from "@/domain/ai/planner";
import { buildPrompt, SYSTEM } from "@/lib/ai/prompts/week-draft";
import { findMedicalClaims } from "@/domain/ai/safety";

describe("agency week draft", () => {
  const comp = (id: string, moduleName: string, tags: string[] = []) => ({
    id,
    name: id,
    moduleId: moduleName,
    moduleName,
    catalogueName: "Any",
    tags,
    durationMinutes: 120,
    recoveryMinutes: null,
  });
  const base: PlannerInput = {
    days: ["2027-02-01", "2027-02-02", "2027-02-03", "2027-02-04", "2027-02-05", "2027-02-06"],
    existing: [],
    components: [
      comp("Fort walk", "Heritage & Culture", ["history"]),
      comp("Backwater cruise", "Heritage & Culture", ["backwaters"]),
      comp("Cardiology consult", "Health & Medical"),
      comp("Abhyanga massage", "Wellness & Spa"),
    ],
    targetMix: [{ moduleId: "Health & Medical", percent: 100 }],
    pace: "RELAXED",
    mustHaves: [],
    avoid: [],
  };
  const input = weekDraftInput(base, {
    arrivalDay: "2027-02-01",
    healthDays: ["2027-02-02", "2027-02-03", "2027-02-04"],
    interests: ["backwaters"],
  });

  it("fills only free days, never arrival or health days, and offers nothing clinical", () => {
    expect(input.days).toEqual(["2027-02-05", "2027-02-06"]);
    expect(input.components.map((c) => c.id)).not.toContain("Cardiology consult");
    const picks = draftPlan(input);
    expect(picks.length).toBeGreaterThan(0);
    for (const p of picks) {
      expect(input.days).toContain(p.day);
      expect(p.componentId).not.toBe("Cardiology consult");
    }
  });

  it("leads with the traveller's interests", () => {
    expect(draftPlan(input)[0]).toMatchObject({ componentId: "Backwater cruise", day: "2027-02-05" });
  });

  it("asks the model for no medical claims and makes none in its own reasons", () => {
    expect(SYSTEM).toMatch(/never mention medical benefits/i);
    const prompt = buildPrompt({ pace: "RELAXED", interests: ["backwaters"], avoid: [], gaps: [], candidates: input.components, proposal: [] });
    expect(prompt).not.toMatch(/Cardiology/);
    for (const p of draftPlan(input)) expect(findMedicalClaims(p.reason)).toEqual([]);
  });
});
