import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { load } from "cheerio";
import { contentRoutes, forms, lookups } from "./routes.mjs";

const root = new URL(process.env.TEST_URL || "http://127.0.0.1:8788/");
assert.ok(
  ["http://127.0.0.1:8788/", "https://staging.lgmgna.workers.dev/"].includes(
    root.href,
  ),
);
const read = async (path, options = {}, status = 200) => {
  const url = new URL(path, root);
  assert.equal(url.origin, root.origin);
  const res = await fetch(url, {
    redirect: "error",
    signal: AbortSignal.timeout(90000),
    ...options,
  });
  assert.equal(res.status, status, path + " " + res.status);
  if (status === 200)
    assert.match(res.headers.get("x-robots-tag") || "", /noindex/, path);
  return res;
};
async function each(items, fn) {
  const queue = [...items];
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      while (queue.length) await fn(queue.shift());
    }),
  );
}

const search = await (await read("/search.json")).json();
const pages = new Set(
  contentRoutes(search).map((s) => (s ? "/" + s + "/" : "/")),
);
assert.equal(pages.size, 116);
const assets = new Set();
const workflows = new Set();
await each(pages, async (path) => {
  const res = await read(path);
  const text = await res.text();
  const $ = load(text);
  assert.equal($("h1").length, 1, path);
  assert.match($("meta[name=robots]").attr("content"), /noindex/, path);
  assert.match($(".demo-banner").text(), /Staging.*No live requests/, path);
  assert.equal(
    $("[action], [formaction], form [name], iframe").length,
    0,
    path,
  );
  assert.equal($(".local-directory, [href*='lgmglifts.com']").length, 0, path);
  if (lookups.includes(path.slice(1, -1)))
    assert.doesNotMatch(text, /lgmglifts\.com/i, path);
  if ($("main form").length) {
    workflows.add(path.slice(1, -1));
    assert.equal($("main form").attr("method"), "dialog", path);
    assert.match($(".demo-note").text(), /Demo only/, path);
  }
  for (const el of $("[href],[src]").toArray()) {
    const link = el.attribs.href ?? el.attribs.src;
    const dest = new URL(link, res.url);
    assert.equal(dest.origin, root.origin, link);
    if (!pages.has(decodeURIComponent(dest.pathname)))
      assets.add(dest.pathname);
  }
});
assert.deepEqual(workflows, new Set([...forms, ...lookups]));
console.log(
  pages.size,
  "staging pages,",
  forms.length,
  "forms and",
  lookups.length,
  "lookups",
);
const docs = JSON.parse(readFileSync("docs/documents.json", "utf8"));
assert.deepEqual(
  new Set([...assets].filter((k) => k.endsWith(".pdf"))),
  new Set(docs.map((d) => "/documents/" + d.id + ".pdf")),
);
const kinds = {
  webp: "image/webp",
  png: "image/png",
  js: /^(application|text)\/javascript$/,
  css: "text/css",
  woff2: "font/woff2",
  pdf: "application/pdf",
};
await each(assets, async (path) => {
  const kind = kinds[path.split(".").pop()];
  assert.ok(kind, path);
  const res = await read(path, {
    method: kind === "application/pdf" ? "GET" : "HEAD",
  });
  const type = res.headers.get("content-type")?.split(";")[0];
  if (kind instanceof RegExp) assert.match(type, kind, path);
  else assert.equal(type, kind, path);
  if (kind === "application/pdf") {
    const hash = createHash("sha256");
    for await (const chunk of res.body) hash.update(chunk);
    assert.equal(
      hash.digest("hex"),
      docs.find((d) => path === "/documents/" + d.id + ".pdf").sha256,
      path,
    );
  }
});
console.log(
  assets.size,
  "linked files,",
  docs.length,
  "PDFs matched their verified SHA-256 hashes",
);
const brochure = "/documents/brochure.pdf";
const orig = readFileSync("public" + brochure);
const boundary = 20 * 1024 * 1024;
for (const [range, bytes] of [
  ["0-4", orig.subarray(0, 5)],
  [
    boundary - 8 + "-" + (boundary + 7),
    orig.subarray(boundary - 8, boundary + 8),
  ],
  ["-16", orig.subarray(-16)],
]) {
  const part = await read(
    brochure,
    { headers: { Range: "bytes=" + range } },
    206,
  );
  assert.deepEqual(Buffer.from(await part.arrayBuffer()), bytes, range);
}
await read(brochure, { headers: { Range: "bytes=" + orig.length + "-" } }, 416);
assert.match(await (await read("/robots.txt")).text(), /Disallow: \/\s*$/);
for (const missing of [
  "/review-inbox/",
  "/api/requests/",
  "/api/brochure/",
  "/missing-staging-page/",
])
  await read(missing, { method: "HEAD" }, 404);
console.log(
  "Brochure ranges, crawler exclusions, missing pages and local-only route exclusions passed",
);
