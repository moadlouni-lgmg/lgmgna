import type { MetadataRoute } from "next";
import { canonicalUrl, stagingSitemapSlugs } from "@/components/metadata";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  if (process.env.NEXT_PUBLIC_STAGING !== "1") return [];
  const entries: MetadataRoute.Sitemap = [];
  for (const slug of stagingSitemapSlugs()) {
    const url = canonicalUrl(slug);
    if (url) entries.push({ url });
  }
  return entries;
}
