import type { MetadataRoute } from "next";
import { appUrl, siteIndexable } from "@/lib/env";

/** Sign-in protects these; this only keeps crawlers from wasting time on them. */
const PRIVATE = ["/admin", "/trip", "/agency", "/login", "/api", "/proposal"];

/**
 * Search, AI search and assistant fetchers, named so a later change to "*" cannot shut them out
 * by accident. Sources: docs/website/main-landing/research-ai-crawlers.md (checked 22 Dec 2026).
 * Training-only crawlers are the owner's decision and are not listed: today "*" admits them.
 */
const SEARCH_AND_ASSISTANTS = [
  "Googlebot", "bingbot", "OAI-SearchBot", "ChatGPT-User", "Claude-SearchBot", "Claude-User", "PerplexityBot", "Perplexity-User",
  "Applebot", "DuckDuckBot", "DuckAssistBot", "meta-webindexer", "Amzn-SearchBot", "Amzn-User", "MistralAI-Index", "MistralAI-User",
];

export default function robots(): MetadataRoute.Robots {
  if (!siteIndexable()) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    // A crawler obeys only the most specific group, so each group repeats the private paths.
    rules: [SEARCH_AND_ASSISTANTS, "*"].map((userAgent) => ({ userAgent, allow: "/", disallow: PRIVATE })),
    sitemap: `${appUrl()}/sitemap.xml`,
  };
}
