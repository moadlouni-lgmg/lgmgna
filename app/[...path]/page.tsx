import type { Metadata } from "next";
import { directory, models, families } from "@/components/data";
import {
  preferredSlug,
  routeJsonLd,
  routeMetadata,
  serializeJsonLd,
} from "@/components/metadata";
import { Listing, Product } from "@/components/Products";
import { PageContent } from "@/components/Pages";
import sitemap from "@/content/sitemap.json";

export const dynamicParams = false;

export function generateStaticParams() {
  const paths = new Set([
    ...sitemap,
    ...directory.map((e) => e.slug),
    "terms---conditions",
    "products/rough-terrain-scissor-lifts/3369e",
  ]);
  return [...paths].filter(Boolean).map((s) => ({ path: s.split("/") }));
}

type Props = { params: Promise<{ path: string[] }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return routeMetadata((await params).path.join("/"));
}

export default async function Route({ params }: Props) {
  const raw = (await params).path.join("/");
  const slug = preferredSlug(raw);
  const m = models.find((item) => item.slug === slug);
  const family = families.find((item) => item.slug === slug);
  const content = m ? (
    <Product m={m} />
  ) : family || slug === "products" ? (
    <Listing family={family} />
  ) : (
    <PageContent slug={slug} />
  );
  const jsonLd = routeJsonLd(raw);
  if (!jsonLd) return content;
  return (
    <>
      {content}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
    </>
  );
}
