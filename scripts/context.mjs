import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
const load = (key) => JSON.parse(readFileSync("content/" + key + ".json"));
console.log(execFileSync("git", ["status", "-sb"], { encoding: "utf8" }));
console.log(
  "Static review site · live forms on lgmgna.com · search indexing disabled",
);
for (const key of ["sitemap", "families", "models", "articles"])
  console.log(key, load(key).length);
console.log(
  "Local build:",
  existsSync("out/index.html") ? "present" : "run npm run build",
);
