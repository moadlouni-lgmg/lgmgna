export const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
export const page = (slug = "") => base + "/" + (slug ? slug + "/" : "");
export const photo = (id: string, small = false) =>
  base + "/images/" + id + (small ? "-sm" : "") + ".webp";
export const official = "https://www.lgmgna.com/";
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
