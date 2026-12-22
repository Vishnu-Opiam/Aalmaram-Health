import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Copy guard for the Aal Care pivot (Website Positioning Brief §3 "Never say").
 * Scans user-facing source for banned wording. The rebuild removes old copy page
 * by page, so existing hits are recorded in a baseline that may only shrink:
 * a new hit fails, and so does a baseline that is higher than reality (lower it).
 *
 * Refresh the baseline after removing copy: COPY_GUARD_WRITE=1 npx vitest run tests/unit/copy-guard.test.ts
 */

const ROOT = path.resolve(__dirname, "../..");
const BASELINE_FILE = path.join(__dirname, "copy-guard.baseline.json");

/** Where words reach a visitor, an agency or a traveller. */
const SCAN = [
  "src/app/(site)",
  "src/app/(home)",
  "src/app/trip",
  "src/app/agency",
  "src/components/site",
  "src/components/portal",
  "src/content",
  "src/domain/reports",
  "src/domain/site",
  "src/domain/ai/chat.ts",
  "src/lib/errors.ts",
];

export const BANNED: { term: string; pattern: RegExp; why: string }[] = [
  { term: "medical tourism", pattern: /medical tourism/gi, why: "Never used, in any form" },
  { term: "preventative", pattern: /preventative/gi, why: "The package is 'preventive'" },
  { term: "health dossier", pattern: /health dossier/gi, why: "On hold until a GDPR consultant advises" },
  { term: "50+", pattern: /\b50\s?\+/g, why: "No age label; write 'aged 50 and over' for a test rule" },
  { term: "no markup", pattern: /no markup|add a markup|without a markup/gi, why: "No explanation of our fees" },
  { term: "we send you clients", pattern: /we send you clients/gi, why: "Dropped: direct enquiries stay with Aal Care" },
  { term: "GP will accept", pattern: /GP will accept|GPs? (must|will) accept/gi, why: "No provider can promise this" },
  { term: "NABH", pattern: /\bNABH\b/g, why: "MediVision's lab is NABL-accredited; NABH is for hospitals" },
  { term: "JCI", pattern: /\bJCI\b/g, why: "Swap hospital accreditation emphasis for MediVision and NABL" },
  { term: "before it's too late", pattern: /before it['’]s too late/gi, why: "Reassure, never frighten" },
  { term: "em dash", pattern: /—/g, why: "No em dashes in copy" },
  { term: "Aalmaram Health", pattern: /Aalmaram Health/g, why: "The brand is Aal Care" },
  { term: "euro price", pattern: /€|\bEUR\b/g, why: "Prices are in pounds" },
];

function listFiles(rel: string): string[] {
  const abs = path.join(ROOT, rel);
  if (!fs.existsSync(abs)) return [];
  if (fs.statSync(abs).isFile()) return [rel];
  return fs
    .readdirSync(abs, { withFileTypes: true })
    .flatMap((entry) => (entry.isDirectory() ? listFiles(path.posix.join(rel, entry.name)) : /\.(tsx?|md)$/.test(entry.name) ? [path.posix.join(rel, entry.name)] : []));
}

/** Drops whole-line comments; words in comments are for developers, not readers. */
function copyLines(source: string): string {
  return source
    .split(/\r?\n/)
    .filter((line) => !/^\s*(\/\/|\/\*|\*|\{\/\*)/.test(line))
    .join("\n");
}

function scan(): Record<string, Record<string, number>> {
  const hits: Record<string, Record<string, number>> = {};
  for (const file of SCAN.flatMap(listFiles).sort()) {
    const text = copyLines(fs.readFileSync(path.join(ROOT, file), "utf8"));
    for (const { term, pattern } of BANNED) {
      const count = text.match(pattern)?.length ?? 0;
      if (count) (hits[file] ??= {})[term] = count;
    }
  }
  return hits;
}

describe("copy guard", () => {
  const actual = scan();

  if (process.env.COPY_GUARD_WRITE === "1") {
    fs.writeFileSync(BASELINE_FILE, `${JSON.stringify(actual, null, 2)}\n`);
  }
  const baseline: Record<string, Record<string, number>> = JSON.parse(fs.readFileSync(BASELINE_FILE, "utf8"));

  it("finds no banned wording beyond the recorded baseline", () => {
    const over: string[] = [];
    for (const [file, terms] of Object.entries(actual)) {
      for (const [term, count] of Object.entries(terms)) {
        const allowed = baseline[file]?.[term] ?? 0;
        if (count > allowed) over.push(`${file}: "${term}" ×${count} (baseline ${allowed}). ${BANNED.find((b) => b.term === term)?.why}`);
      }
    }
    expect(over).toEqual([]);
  });

  it("has a baseline no higher than reality (lower it when copy is fixed)", () => {
    const stale: string[] = [];
    for (const [file, terms] of Object.entries(baseline)) {
      for (const [term, allowed] of Object.entries(terms)) {
        const count = actual[file]?.[term] ?? 0;
        if (count < allowed) stale.push(`${file}: "${term}" baseline ${allowed}, now ${count}`);
      }
    }
    expect(stale).toEqual([]);
  });

  it("catches each banned term", () => {
    const samples = [
      "medical tourism",
      "preventative",
      "Health Dossier",
      "50+",
      "No markup",
      "We send you clients",
      "your GP will accept these results",
      "NABH",
      "JCI",
      "before it's too late",
      "a — b",
      "Aalmaram Health",
      "€100",
    ];
    BANNED.forEach(({ term, pattern }, i) => {
      pattern.lastIndex = 0;
      expect(pattern.test(samples[i]), term).toBe(true);
      pattern.lastIndex = 0;
    });
    expect(/\b50\s?\+/.test("aged 50 and over")).toBe(false);
    expect(/\bNABH\b/.test("NABL")).toBe(false);
  });
});
