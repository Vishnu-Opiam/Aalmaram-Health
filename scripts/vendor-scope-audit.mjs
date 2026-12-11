/**
 * AC0.7: sorts the researched partners (data/partners/*.json) against the Aal Care
 * rules, for a human to review. Reads only; changes no data.
 *
 *   node scripts/vendor-scope-audit.mjs > docs/platform/vendor-scope-audit.md
 *
 * Rules (Part B §7, Brief §3): MediVision is the only clinical partner; health
 * add-ons are consultations only (heart, joints, dental, eyes), never procedures;
 * no health or wellness vendor other than MediVision is named until it agrees.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../data/partners");

// First match wins, so the narrow buckets come before the broad ones.
const BUCKETS = [
  { key: "clinical", title: "Clinical partner", action: "Keep. The health check runs here.", test: (p) => p.slug === "medivision" },
  {
    key: "procedure",
    title: "Procedure or aesthetic providers",
    action: "Deactivate. Their offer is procedures, which no package or trip may include.",
    test: (p) => /plastic|cosmetic|aesthetic|beauty|skin|dermatolog|hair/i.test(`${p.type} ${p.name}`),
  },
  {
    key: "consult-dental",
    title: "Dental: consultation candidates",
    action: "Decide per provider: keep only as a dental consultation (no treatment), or deactivate.",
    test: (p) => /dental/i.test(p.type),
  },
  {
    key: "consult-eyes",
    title: "Eyes: consultation candidates",
    action: "Decide per provider: keep only as an eye consultation, or deactivate.",
    test: (p) => p.category === "Health" && /eye/i.test(p.type),
  },
  {
    key: "hospital",
    title: "Hospitals: heart or joints consultation candidates, or the treatment introduction",
    action:
      "Decide: keep a few as heart or joints consultations; the rest serve only the 'introduction to an accredited hospital' answer, outside the package, and leave the catalogue.",
    test: (p) => p.category === "Health" && /hospital|medical college|cardio|teaching/i.test(p.type) && !/ayurved/i.test(p.type),
  },
  {
    key: "ayurveda-health",
    title: "Ayurveda listed under Health",
    action: "Move to Wellness (programmes, never outcomes), or deactivate if the offer is treatment.",
    test: (p) => p.category === "Health",
  },
  { key: "wellness", title: "Wellness and stays", action: "Keep. Named publicly only after listing consent.", test: (p) => p.category === "Wellness" },
  { key: "culture", title: "History and culture", action: "Keep. Public places; naming needs no consent, bookable tours still need an agreement.", test: (p) => p.category === "Culture" },
  { key: "other", title: "Unsorted", action: "Look at by hand.", test: () => true },
];

const partners = fs
  .readdirSync(DIR)
  .filter((f) => f.endsWith(".json") && !f.startsWith("_"))
  .map((f) => JSON.parse(fs.readFileSync(path.join(DIR, f), "utf8")))
  .sort((a, b) => a.name.localeCompare(b.name));

const grouped = new Map(BUCKETS.map((b) => [b.key, []]));
for (const p of partners) grouped.get(BUCKETS.find((b) => b.test(p)).key).push(p);

const out = [
  "# Vendor scope audit (AC0.7)",
  "",
  `Generated from \`data/partners/\` (${partners.length} partners) by \`scripts/vendor-scope-audit.mjs\`. Nothing has been changed: this list is for Nivedith's review, and AC2.6 applies the decisions.`,
  "",
  "| Group | Count | Suggested action |",
  "|---|---|---|",
  ...BUCKETS.filter((b) => grouped.get(b.key).length).map((b) => `| ${b.title} | ${grouped.get(b.key).length} | ${b.action} |`),
  "",
];
for (const b of BUCKETS) {
  const list = grouped.get(b.key);
  if (!list.length) continue;
  out.push(`## ${b.title} (${list.length})`, "", `Suggested: ${b.action}`, "", "| Partner | Type | City |", "|---|---|---|");
  for (const p of list) out.push(`| ${p.name} | ${p.type} | ${p.city ?? ""} |`);
  out.push("");
}
process.stdout.write(out.join("\n"));
