import type { Metadata } from "next";
import { articles, directory, families, models, resolveSlug } from "./data";
import { staging, page, photo } from "./paths";
import sitemapData from "@/content/sitemap.json";

export type JsonLd = Record<string, unknown>;

const SITE_NAME = "LGMG North America";
const SITE_PREVIEW_NAME = "LGMG North America Staging Preview";
const BRAND_NAME = "LGMG";
const SCHEMA_CONTEXT = "https://schema.org";
const HOME_TITLE = "Aerial Lifts & Telehandlers | LGMG North America";
const NO_INDEX: NonNullable<Metadata["robots"]> = {
  index: false,
  follow: false,
};

export const EXCLUDED_SITEMAP_SLUGS: ReadonlySet<string> = new Set([
  "survey",
  "career-interest",
  "brochure-email",
  "warranty-claim",
  "service-request",
]);

const UNSAFE_JSON_LD = /[<>&\u2028\u2029]/g;
const JSON_LD_ESCAPES: Record<string, string> = {
  "<": "\\u003c",
  ">": "\\u003e",
  "&": "\\u0026",
  "\u2028": "\\u2028",
  "\u2029": "\\u2029",
};

// Only public, statically generated routes and local assets can appear in metadata.
const origin = "https://staging.lgmgna.workers.dev";
export const preferredSlug = resolveSlug;
export function canonicalUrl(rawSlug = "") {
  if (!staging) return undefined;
  return new URL(page(preferredSlug(rawSlug)), origin).href;
}

function describe(raw: string) {
  const slug = preferredSlug(raw);
  const model = models.find((m) => m.slug === slug);
  const family = families.find((f) => f.slug === slug);
  const post = articles.find((a) => a.slug === slug);
  const title =
    directory.find((e) => e.slug === slug)?.title ??
    (slug ? BRAND_NAME : HOME_TITLE);
  const description =
    family?.description ||
    post?.body.find((b) => b.kind === "text")?.text.slice(0, 170) ||
    (model
      ? [
          model.code,
          model.name,
          "Specifications, photos and product literature.",
        ].join(" ")
      : slug
        ? title + " | " + SITE_NAME
        : "Explore aerial lifts and telehandlers, compare models and find parts and service.");
  const imageId = post?.image || model?.photos[0] || family?.cover || "jobsite";
  return {
    slug,
    title,
    description,
    model,
    family,
    post,
    image: new URL(photo(imageId), origin).href,
    url: canonicalUrl(slug),
  };
}

export function routeMetadata(rawSlug = ""): Metadata {
  const { title, description, url, post, image } = describe(rawSlug);
  if (!url) return rawSlug ? { title, description } : {};
  const images = [{ url: image, alt: title }];
  const socialTitle = title + " · Staging preview";
  return {
    title: rawSlug ? title : { absolute: HOME_TITLE },
    description,
    robots: NO_INDEX,
    alternates: { canonical: url },
    openGraph: {
      type: post ? "article" : "website",
      siteName: SITE_PREVIEW_NAME,
      locale: "en_US",
      title: socialTitle,
      description,
      url,
      images,
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description,
      images,
    },
  };
}

export function routeJsonLd(rawSlug = ""): JsonLd | null {
  if (!staging) return null;
  const { slug, title, description, model, family, post, image, url } =
    describe(rawSlug);
  const node = { name: title, description, url, image };
  const org = { "@type": "Organization", name: SITE_NAME, url: canonicalUrl() };
  if (!slug)
    return {
      "@context": SCHEMA_CONTEXT,
      "@type": "WebSite",
      ...node,
      publisher: org,
    };
  if (model)
    return {
      "@context": SCHEMA_CONTEXT,
      "@type": "Product",
      ...node,
      model: model.code,
      brand: { "@type": "Brand", name: BRAND_NAME },
    };
  if (post) {
    const stamp = Date.parse(post.date + " UTC");
    return {
      "@context": SCHEMA_CONTEXT,
      "@type": post.blog ? "BlogPosting" : "NewsArticle",
      ...node,
      headline: post.title,
      publisher: org,
      author: post.author ? { "@type": "Person", name: post.author } : org,
      ...(Number.isFinite(stamp)
        ? { datePublished: new Date(stamp).toISOString().slice(0, 10) }
        : {}),
    };
  }
  const collection =
    family || ["products", "press", "blog", "gallery"].includes(slug);
  return {
    "@context": SCHEMA_CONTEXT,
    "@type": collection
      ? "CollectionPage"
      : slug === "contact"
        ? "ContactPage"
        : slug === "about"
          ? "AboutPage"
          : "WebPage",
    ...node,
  };
}

export function serializeJsonLd(data: JsonLd): string {
  return (JSON.stringify(data) ?? "{}").replace(
    UNSAFE_JSON_LD,
    (ch) => JSON_LD_ESCAPES[ch] ?? ch,
  );
}

export function stagingSitemapSlugs(
  extraSlugs: readonly string[] = sitemapData,
): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  const candidates = ["", ...directory.map((e) => e.slug), ...extraSlugs];

  for (const raw of candidates) {
    if (typeof raw !== "string") continue;
    const trimmed = raw.trim().replace(/^\/+|\/+$/g, "");
    const slug = trimmed ? preferredSlug(trimmed) : "";
    const lower = slug.toLowerCase();
    if (EXCLUDED_SITEMAP_SLUGS.has(lower)) continue;
    if (lower === "api" || lower.startsWith("api/")) continue;
    if (lower.startsWith("_") || lower.endsWith(".pdf")) continue;
    if (seen.has(slug)) continue;
    seen.add(slug);
    result.push(slug);
  }

  return result;
}
