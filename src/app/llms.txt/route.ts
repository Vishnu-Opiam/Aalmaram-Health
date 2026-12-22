import { MAIN } from "@/content/site/main";
import { SITE_MENU } from "@/components/site/nav";
import { appUrl } from "@/lib/env";

export const dynamic = "force-static";

/** A short map of the public site for AI tools (llmstxt.org). Every line repeats what a page already says. */
export function GET() {
  const base = appUrl().replace(/\/$/, "");
  return new Response(
    [
      "# Aal Care",
      "",
      `> ${MAIN.about}`,
      "",
      `${MAIN.people.line} ${MAIN.check.limit[0]}`,
      "",
      "## Pages",
      "",
      `- [A week in Kerala around a health check](${base}/): the week, the tests, who does what, what is included, travel and common questions`,
      ...SITE_MENU.map((m) => `- [${m.label}](${base}${m.href})`),
      `- [Book a free call](${base}/talk)`,
      "",
    ].join("\n"),
    { headers: { "Content-Type": "text/plain; charset=utf-8" } },
  );
}
