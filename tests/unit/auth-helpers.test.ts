import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword, verifyPasswordSafely } from "@/lib/auth/password";
import { clientPasswordSchema } from "@/lib/validation/schemas";

describe("client portal password rules", () => {
  it("requires at least 10 characters", () => {
    expect(clientPasswordSchema.safeParse({ clientId: "c1", password: "short" }).success).toBe(false);
    expect(clientPasswordSchema.safeParse({ clientId: "c1", password: "Kerala-2026" }).success).toBe(true);
  });
});

describe("password hashing", () => {
  it("verifies a correct password and rejects a wrong one", async () => {
    const hash = await hashPassword("Aalmaram!Demo1");
    expect(await verifyPassword("Aalmaram!Demo1", hash)).toBe(true);
    expect(await verifyPassword("wrong", hash)).toBe(false);
  });

  it("salts, so the same password hashes differently each time", async () => {
    const a = await hashPassword("same-password");
    const b = await hashPassword("same-password");
    expect(a).not.toBe(b);
  });

  it("returns false rather than throwing for an unknown account", async () => {
    expect(await verifyPasswordSafely("anything", null)).toBe(false);
    expect(await verifyPasswordSafely("anything", undefined)).toBe(false);
  });
});
