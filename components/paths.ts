export const staging = process.env.NEXT_PUBLIC_STAGING === "1";
export const localReview = process.env.NEXT_PUBLIC_LOCAL_INBOX === "1";
export const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
export const page = (slug = "") => base + "/" + (slug ? slug + "/" : "");
export const photo = (id: string, small = false) =>
  base + "/images/" + id + (small ? "-sm" : "") + ".webp";
// Content paths are root-relative. Only document files omit the route slash.
export function resource(path: string) {
  if (!/^\/(?!\/)/.test(path) || path.includes("\\") || path.includes("..")) {
    throw new Error("Expected a local content path");
  }
  if (localReview && path === "/documents/brochure.pdf")
    return page("api/brochure");
  return path.endsWith(".pdf") ? base + path : page(path.slice(1));
}
export type Entry = {
  slug: string;
  title: string;
  topic: string;
  keywords?: string;
};
export type Section = { label: string; links: Entry[] };
export type Choice = {
  code: string;
  slug: string;
  name: string;
  energy: string;
  family: string;
  specs: Record<string, string | undefined>;
  photo: string;
};
export type Family = { name: string; id: string; slug: string; image: string };
