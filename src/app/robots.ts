import type { MetadataRoute } from "next";
import { env, siteIndexable } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  if (!siteIndexable()) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/trip", "/login", "/api"] },
    sitemap: `${env().APP_URL}/sitemap.xml`,
  };
}
