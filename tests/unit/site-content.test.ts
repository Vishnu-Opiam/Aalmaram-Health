import { describe, expect, it } from "vitest";
import { SITE_MENU } from "@/components/site/nav";
import { claim } from "@/content/claims";
import * as healthCheck from "@/content/site/health-check";
import * as home from "@/content/site/home";
import * as pages from "@/content/site/pages";
import { PHOTOS } from "@/content/site/photos";
import * as shared from "@/content/site/shared";

// The public site must never promise outcomes or give medical advice (CLAUDE.md §4).
const FORBIDDEN = /\b(cure[sd]?|heal(s|ed|ing)?|guarantee[sd]?|reverse[sd]?|treats? your|diagnos(e|is) you|recover(y)? in|100%|risk[- ]free|miracle|detox)\b/i;

const allCopy = JSON.stringify([healthCheck, home, pages, shared], (_k, v) => (typeof v === "function" ? undefined : v));

describe("public site copy", () => {
  it("makes no outcome claims and has no placeholders left in", () => {
    expect(allCopy).not.toMatch(FORBIDDEN);
    expect(allCopy).not.toMatch(/FIGURE NEEDED|TODO|lorem/i);
  });

  it("never says a healthy result rules everything out", () => {
    const healthy = healthCheck.HEALTH_QUESTIONS.map((q) => q.a).join(" ");
    expect(healthy).toMatch(/do not rule out every condition/);
  });

  it("answers every FAQ, with claims coming through the registry", () => {
    for (const item of shared.FAQ) expect(item.a.length, item.q).toBeGreaterThan(10);
    expect(shared.FAQ.find((f) => /GP/.test(f.q))?.a).toBe(claim("resultsGpCanUse"));
  });

  it("keeps the menu in the Positioning Brief's order", () => {
    expect(SITE_MENU.map((m) => m.label)).toEqual([
      "The Health Check",
      "Your week",
      "How it works",
      "Is it safe?",
      "Why Kerala",
      "About",
      "For travel agencies",
    ]);
  });

  it("keeps the health check price off the site until it is approved", () => {
    expect(claim("healthCheckPrice")).toBeNull();
    // The only pounds on the site are the sourced UK comparison on Why Kerala.
    expect(allCopy.match(/£[\d,]+/g)).toEqual(["£929", "£1,199"]);
    expect(JSON.stringify(pages.WHY_KERALA_PAGE.healthCheck[0].sources)).toMatch(/bupa\.co\.uk/);
  });

  it("credits every photo and describes it for screen readers", () => {
    for (const photo of Object.values(PHOTOS)) {
      expect(photo.src).toMatch(/^https:\/\/images\.unsplash\.com\//);
      expect(photo.href).toMatch(/^https:\/\/unsplash\.com\/photos\//);
      expect(photo.alt.length).toBeGreaterThan(10);
      expect(photo.credit).not.toBe("");
    }
  });
});
