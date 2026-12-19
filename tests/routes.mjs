import { readFileSync } from "node:fs";
export const data = (key) =>
  JSON.parse(readFileSync("content/" + key + ".json"));
export const exportedSearch = () => JSON.parse(readFileSync("out/search.json"));
export const contentRoutes = (search) => [
  ...new Set([
    ...data("sitemap"),
    ...search.map((e) => e.slug),
    "terms---conditions",
    "products/rough-terrain-scissor-lifts/3369e",
  ]),
];
export const launchStory =
  "lgmg-na-2026-year-in-review-new-machines-national-awards-and-stronger-support";
// The original 110 routes plus five review forms, two old aliases and later stories.
export const expectedRoutes =
  117 +
  data("articles").filter((post) => !data("sitemap").includes(post.slug))
    .length;
export const forms = [
  "parts-order",
  "Sales-Inquiry",
  "contact",
  "warranty-registration",
  "newsletter-signup",
  "survey",
  "media-contact",
  "service-request",
  "service-center-inquiry-form",
  "warranty-claim",
  "career-interest",
  "brochure-email",
];
export const lookups = ["service-bulletins", "manuals-parts-bulletins"];
