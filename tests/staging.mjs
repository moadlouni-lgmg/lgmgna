import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { load } from "cheerio";
import {
  contentRoutes,
  forms,
  lookups,
  expectedRoutes,
  launchStory,
} from "./routes.mjs";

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
assert.equal(pages.size, expectedRoutes);
assert.ok(pages.has("/" + launchStory + "/"));
const destinations = JSON.parse(
  readFileSync("content/public-links.json", "utf8"),
);
const allowed = new Set([
  ...Object.values(destinations),
  ...[
    "maintenance-manual-search1",
    "operation-manual-search1",
    "repair-manual-search1",
    "pic-search1",
    "hot-search1",
    "service-advisories",
  ].map((id) => "https://www.lgmglifts.com/support/" + id + ".htm"),
]);
const seen = new Set();

const preview = "https://staging.lgmgna.workers.dev";
const canonicalPages = new Set();
const demos = new Set([
  "survey",
  "career-interest",
  "brochure-email",
  "warranty-claim",
  "service-request",
]);
const assets = new Set();
const workflows = new Set();
await each(pages, async (path) => {
  const res = await read(path);
  const text = await res.text();
  const $ = load(text);
  assert.equal($("h1").length, 1, path);
  assert.match($("meta[name=robots]").attr("content"), /noindex/, path);
  const tags = $("link[rel=canonical]");
  assert.equal(tags.length, 1, path);
  const url = new URL(tags.attr("href"));
  assert.equal(url.origin, preview, path);
  assert.equal(url.href, preview + url.pathname, path);
  assert.ok(pages.has(decodeURIComponent(url.pathname)), path);
  if (path === "/telehandlers/h1056/")
    assert.equal(url.pathname, "/h1056-rough-terrain-telehandler/");
  if (!demos.has(path.slice(1, -1))) canonicalPages.add(url.href);
  assert.equal($('meta[property="og:url"]').attr("content"), url.href, path);
  const image = new URL($('meta[property="og:image"]').attr("content"));
  assert.equal(image.origin, preview);
  assert.match(image.pathname, /^\/images\/[a-z0-9_-]+\.webp$/i);
  assets.add(image.pathname);
  assert.equal(
    $('meta[name="twitter:card"]').attr("content"),
    "summary_large_image",
  );
  const ld = JSON.parse($('script[type="application/ld+json"]').text());
  assert.equal(ld["@context"], "https://schema.org");
  assert.equal(ld.url, url.href);
  assert.equal(ld.image, image.href);
  if (path === "/" + launchStory + "/")
    assert.equal(ld.datePublished, "2026-12-17");
  if (path === "/telehandlers/h1056/") assert.equal(ld.model, "H1056");
  assert.match($(".demo-banner").text(), /Staging.*No live requests/, path);
  assert.equal(
    $("[action], [formaction], form [name], iframe").length,
    0,
    path,
  );
  const directory = {
    "/manuals-parts-bulletins/": 5,
    "/service-bulletins/": 1,
  };
  assert.equal($(".local-directory a").length, directory[path] || 0, path);
  assert.equal(
    $('a[href*="lgmglifts.com"]').length,
    directory[path] || 0,
    path,
  );
  if (forms.includes(path.slice(1, -1)))
    assert.equal($(".official-service a").length, 1, path);
  if (["/contact/", "/Sales-Inquiry/"].includes(path))
    assert.equal($(".official-service a").attr("href"), destinations.contact);
  if (path === "/Sales-Inquiry/") {
    for (const id of ["source", "name", "email", "city", "region", "company"])
      assert.equal($("#" + id + "[required]").length, 1, id);
    for (const id of [
      "website",
      "phone",
      "message",
      "equipment",
      "quantity",
      "timeline",
    ])
      assert.equal($("#" + id + ":not([required])").length, 1, id);
    assert.equal($("textarea#source").length, 1);
    assert.match($(".sales-disclosure").text(), /opt out/);
  }
  if (path === "/warranty/")
    assert.equal(
      $(".claim-instructions a").attr("href"),
      destinations.warrantyEmail,
    );
  if (path === "/" + launchStory + "/")
    assert.equal($(".external-videos a").length, 2);
  if (path === "/service-bulletins/")
    assert.doesNotMatch(text, /customgpt|sharepoint/i);
  if ($("main form").length) {
    workflows.add(path.slice(1, -1));
    assert.equal($("main form").attr("method"), "dialog", path);
    assert.match($(".demo-note").text(), /Demo only/, path);
  }
  for (const el of $("[href],[src]").toArray()) {
    if (el === tags[0]) continue;
    const link = el.attribs.href ?? el.attribs.src;
    const dest = new URL(link, res.url);
    if (dest.origin !== root.origin) {
      assert.equal(el.name, "a", path);
      assert.ok(allowed.has(link), path + " " + link);
      assert.equal($(el).closest("form").length, 0);
      assert.equal($(el).attr("referrerpolicy"), "no-referrer");
      assert.match($(el).attr("rel"), /noopener noreferrer/);
      if (dest.protocol === "https:")
        assert.equal($(el).attr("target"), "_blank");
      seen.add(link);
      continue;
    }
    assert.equal(dest.origin, root.origin, link);
    if (!pages.has(decodeURIComponent(dest.pathname)))
      assets.add(dest.pathname);
  }
});
const xml = load(await (await read("/sitemap.xml")).text(), { xmlMode: true });
const locs = xml("urlset > url > loc")
  .toArray()
  .map((el) => xml(el).text());
assert.equal(locs.length, canonicalPages.size);
assert.deepEqual(new Set(locs), canonicalPages);
console.log(
  locs.length,
  "unique canonical sitemap URLs, structured data and preview cards verified",
);
assert.deepEqual(seen, allowed);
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
