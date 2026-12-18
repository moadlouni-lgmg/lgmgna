import models from "@/content/models.json";
import families from "@/content/families.json";
import articles from "@/content/articles.json";
import pages from "@/content/pages.json";
import links from "@/content/resources.json";
import type { Entry, Section, Choice } from "./paths";
export { models, families, articles, pages, links };
export const model = (code: string) => models.find((m) => m.code === code)!;
export const category = (id: string) => families.find((f) => f.id === id)!;
export const choice = (m: (typeof models)[number]): Choice => ({
  code: m.code,
  slug: m.slug,
  name: m.name,
  energy: m.energy,
  family: m.family,
  specs: m.specs,
  photo: m.photos[0],
});
export const sections: Section[] = [
  {
    label: "Equipment",
    links: [
      {
        slug: "products",
        title: "All equipment",
        topic: "Equipment",
        keywords: "models products catalog compare",
      },
      ...families.map((f) => ({
        slug: f.slug,
        title: f.name,
        topic: "Equipment",
      })),
    ],
  },
  {
    label: "Parts & Service",
    links: [
      [
        "service",
        "Service & support",
        "technical support regional contacts map",
      ],
      ["parts-order", "Order parts", "replacement parts"],
      [
        "service-center",
        "North Carolina Service Center",
        "Charlotte Gastonia repair",
      ],
      [
        "manuals-parts-bulletins",
        "Manuals & parts catalogs",
        "operation maintenance repair",
      ],
      ["service-bulletins", "Service bulletins", "serial number"],
      ["warranty", "Product warranty", "claims form"],
      ["warranty-registration", "Warranty registration", "ownership"],
      ["annual-inspection-forms", "Inspection forms", "annual PDI"],
    ].map(([slug, title, keywords]) => ({
      slug,
      title,
      keywords,
      topic: "Parts & Service",
    })),
  },
  {
    label: "Resources",
    links: [
      ["brochure", "Product brochure"],
      ["blog", "Blog"],
      ["press", "News & press"],
      ["gallery", "Photo gallery"],
      ["newsletter-signup", "Newsletter signup"],
    ].map(([slug, title]) => ({ slug, title, topic: "Resources" })),
  },
  {
    label: "Company",
    links: [
      ["about", "About LGMG North America"],
      ["company-overview", "Company overview"],
      ["why-work-with-lgmg", "Why work with LGMG?"],
      ["careers", "Careers"],
      ["media-contact", "Media contact"],
    ].map(([slug, title]) => ({ slug, title, topic: "Company" })),
  },
];
export const directory: Entry[] = [
  ...sections.flatMap((s) => s.links),
  ...[
    ["contact", "Contact us"],
    ["survey", "Customer survey"],
    ["brochure-email", "Email a brochure"],
    ["service-request", "Service & technical support inquiry"],
    ["warranty-claim", "Warranty claim"],
    ["career-interest", "Career interest"],
    ["Sales-Inquiry", "Request a quote"],
    ["service-center-inquiry-form", "Service center inquiry"],
  ].map(([slug, title]) => ({ slug, title, topic: "Contact" })),
  ...[
    ["privacy-policy", "Privacy policy"],
    ["terms-conditions", "Terms and conditions"],
    ["terms-of-use", "Terms of use"],
  ].map(([slug, title]) => ({ slug, title, topic: "Legal" })),
  ...models.map((m) => ({
    slug: m.slug,
    title: m.code + " " + m.name,
    topic: "Model",
    keywords: category(m.family).name + " " + m.energy,
  })),
  ...articles.map((a) => ({
    slug: a.slug,
    title: a.title,
    topic: a.blog ? "Blog" : "Press",
    keywords: a.author,
  })),
];
export function resolveSlug(path: string) {
  const s = decodeURIComponent(path);
  if (s === "articulating-boom-lifts/2")
    return "products/articulating-boom-lifts";
  if (s === "terms---conditions") return "terms-conditions";
  if (s === "sales-inquiry") return "Sales-Inquiry";
  if (s === "products/rough-terrain-scissor-lifts/3369e")
    return model("SR3369E").slug;
  return models.find((m) => m.alias === s)?.slug ?? s;
}
