import type { MetadataRoute } from "next";
import { SITE_MENU } from "@/components/site/nav";
import { appUrl } from "@/lib/env";

/** The public pages: home, the animated experience, the menu, and the free-conversation page. */
export default function sitemap(): MetadataRoute.Sitemap {
  const base = appUrl();
  return ["/", "/experience", ...SITE_MENU.map((m) => m.href), "/talk"].map((path) => ({ url: `${base}${path === "/" ? "" : path}` }));
}
