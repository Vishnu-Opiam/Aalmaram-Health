import { afterEach, describe, expect, it, vi } from "vitest";
import robots from "@/app/robots";

afterEach(() => vi.unstubAllEnvs());

describe("robots.txt", () => {
  it("shuts everyone out until the site is ready to be found", () => {
    vi.stubEnv("SITE_INDEXABLE", "");
    expect(robots().rules).toEqual({ userAgent: "*", disallow: "/" });
  });

  it("keeps every private path out of every group, because groups are not combined", () => {
    vi.stubEnv("SITE_INDEXABLE", "true");
    const rules = robots().rules as { userAgent: string | string[]; allow: string; disallow: string[] }[];
    expect(rules.map((r) => r.userAgent)).toContain("*");
    expect(rules.flatMap((r) => r.userAgent)).toContain("OAI-SearchBot");
    for (const rule of rules) {
      expect(rule.allow).toBe("/");
      expect(rule.disallow).toEqual(["/admin", "/trip", "/agency", "/login", "/api", "/proposal"]);
    }
  });
});
