import { directory, models, families, resolveSlug } from "@/components/data";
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
export async function generateMetadata({ params }: Props) {
  const slug = resolveSlug((await params).path.join("/"));
  const entry = directory.find((e) => e.slug === slug);
  return {
    title: entry?.title || "LGMG",
    description:
      families.find((f) => f.slug === slug)?.description ||
      entry?.title + " | LGMG North America",
  };
}
export default async function Route({ params }: Props) {
  const slug = resolveSlug((await params).path.join("/"));
  const m = models.find((m) => m.slug === slug);
  if (m) return <Product m={m} />;
  const family = families.find((f) => f.slug === slug);
  if (family || slug === "products") return <Listing family={family} />;
  return <PageContent slug={slug} />;
}
