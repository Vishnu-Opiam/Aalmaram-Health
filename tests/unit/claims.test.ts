import { describe, expect, it } from "vitest";
import { CLAIMS, claim, type Claim, type ClaimId } from "@/content/claims";

const entries = Object.entries(CLAIMS) as [ClaimId, Claim][];

describe("claim registry", () => {
  it("shows approved text, holding text, or nothing", () => {
    expect(claim("whoDoesWhat")).toBe("We arrange. MediVision's doctors decide.");
    expect(claim("visa")).toMatch(/^Most visitors need a visa/);
    expect(claim("healthCheckPrice")).toBeNull();
    expect(claim("trustStripVetting")).toBeNull();
  });

  it("says what every unapproved claim is waiting on", () => {
    for (const [id, c] of entries) {
      if (c.status !== "approved") expect(c.waitingOn, id).toBeTruthy();
      if (c.status === "holding") expect(c.holdingText, id).toBeTruthy();
      if (c.status === "approved") expect(c.text, id).toBeTruthy();
    }
  });

  it("never renders a placeholder figure", () => {
    for (const [id] of entries) {
      expect(claim(id) ?? "", id).not.toMatch(/FIGURE NEEDED|FACT NEEDED|\[|TODO/);
    }
  });
});
