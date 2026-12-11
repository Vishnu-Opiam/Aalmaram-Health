import type { MetadataRoute } from "next";
import { appUrl, siteIndexable } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  if (!siteIndexable()) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/trip", "/login", "/api"] },
    sitemap: `${appUrl()}/sitemap.xml`,
  };
}
