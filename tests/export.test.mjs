import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync, readdirSync } from "node:fs";
import { load } from "cheerio";
const read = (path) => readFileSync(path, "utf8");
import { createHash } from "node:crypto";
import {
  data,
  contentRoutes,
  exportedSearch,
  expectedRoutes,
  launchStory,
  forms,
  lookups,
} from "./routes.mjs";
const search = exportedSearch(),
  routes = contentRoutes(search);
const models = data("models"),
  articles = data("articles"),
  families = data("families");
const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
const path = (slug) => base + "/" + (slug ? slug + "/" : "");
const html = (slug) =>
  load(read("out/" + (slug ? slug + "/" : "") + "index.html"));
const files = new Set(readdirSync("out", { recursive: true }));
const pdfs = JSON.parse(read("docs/documents.json"));

test("Every exported page, link, form, fragment and asset stays within the project path", () => {
  assert.equal(new Set(data("sitemap")).size, 110);
  assert.equal(routes.length, expectedRoutes);
  assert.ok(
    [...files].every(
      (file) => !file.startsWith("api/") && !file.startsWith("review-inbox"),
    ),
  );
  for (const file of files)
    if (file.endsWith(".js"))
      assert.doesNotMatch(
        read("out/" + file),
        /api\/requests|review-inbox|mcp\.cloudflare\.com|irp\.cdn-website\.com|lgmglifts\.com/,
        file,
      );
  const exported = [...files]
    .filter((n) => n.endsWith("index.html"))
    .map((n) => n.replace(/\/?index\.html$/, ""));
  assert.deepEqual(
    new Set(exported),
    new Set([...routes, "404", "_not-found"]),
  );
  const seen = new Set();
  const downloads = new Set();
  const formRoutes = [];
  for (const slug of [...exported, "404.html"]) {
    const raw = read(
      slug === "404.html"
        ? "out/404.html"
        : "out/" + (slug ? slug + "/" : "") + "index.html",
    );
    const $ = load(raw);
    assert.ok($("title").text().trim(), slug);
    assert.equal($("h1").length, 1, slug);
    assert.match($("meta[name=robots]").attr("content"), /noindex/, slug);
    assert.match($(".demo-banner").text(), /demo/i, slug);
    assert.equal(
      $(
        "iframe,object,embed,[action],[formaction],[ping],a:not([href]),img:not([alt]),meta[http-equiv=refresh]",
      ).length,
      0,
      slug,
    );
    assert.equal(
      $(".local-directory, [href*='lgmglifts.com']").length,
      0,
      slug,
    );
    if (lookups.includes(slug))
      assert.doesNotMatch(raw, /lgmglifts\.com/i, slug);
    if ($("form").length) {
      formRoutes.push(slug);
      assert.equal($("form").length, 1, slug);
      assert.equal($("form").attr("method"), "dialog", slug);
      assert.equal($("form [name], input[type=file]").length, 0, slug);
      assert.match($("main .demo-note").text(), /demo only/i, slug);
      if (forms.includes(slug)) {
        assert.equal($("fieldset[disabled]").length, 1);
        assert.match($("form").text(), /Nothing is sent or saved/);
      }
      for (const el of $("form :is(input,select,textarea)").toArray()) {
        assert.ok(
          $(el).parents("label").length ||
            $('label[for="' + el.attribs.id + '"]').length,
          slug + " " + el.attribs.id,
        );
      }
    }
    for (const el of $(
      "[href],[src],[srcset],[poster],[imagesrcset]",
    ).toArray()) {
      for (const key of ["href", "src", "srcset", "poster", "imagesrcset"]) {
        const value = el.attribs[key];
        if (value === undefined) continue;
        for (const href of key.endsWith("srcset")
          ? value.split(",").map((x) => x.trim().split(/\s/)[0])
          : [value]) {
          const here = slug + " → " + href;
          if (href.startsWith("#")) {
            assert.equal($('[id="' + href.slice(1) + '"]').length, 1, here);
            continue;
          }
          if (seen.has(href)) continue;
          seen.add(href);
          assert.ok(
            href.startsWith(base + "/") && !href.startsWith("//"),
            here,
          );
          const target = new URL(href, "https://preview.invalid");
          assert.equal(target.origin, "https://preview.invalid", here);
          const pathname = decodeURIComponent(target.pathname);
          assert.ok(pathname.startsWith(base + "/"), here);
          const rel = pathname.slice(base.length + 1);
          const file = rel + (pathname.endsWith("/") ? "index.html" : "");
          assert.ok(files.has(file) && statSync("out/" + file).size > 0, here);
          if (target.hash)
            assert.equal(
              load(read("out/" + file))('[id="' + target.hash.slice(1) + '"]')
                .length,
              1,
              here,
            );
          if (file.endsWith(".pdf")) downloads.add(file);
          if (target.search)
            assert.ok(
              models.some((m) => target.search === "?model=" + m.code),
              here,
            );
        }
      }
    }
  }
  assert.deepEqual(formRoutes.sort(), [...forms, ...lookups].sort());
  assert.deepEqual(
    downloads,
    new Set(pdfs.map((p) => "documents/" + p.id + ".pdf")),
  );
  console.log(
    routes.length,
    "content routes,",
    seen.size,
    "unique URLs,",
    downloads.size,
    "PDFs",
  );
});
test("Original and sample PDFs match their verified hashes", () => {
  assert.equal(pdfs.filter((p) => !p.sample).length, 43);
  assert.equal(pdfs.filter((p) => p.sample).length, 3);
  assert.equal(new Set(pdfs.map((p) => p.id)).size, pdfs.length);
  for (const { id, sha256 } of pdfs) {
    const file = readFileSync("out/documents/" + id + ".pdf");
    assert.equal(file.subarray(0, 5).toString(), "%PDF-", id);
    assert.match(file.subarray(-1024).toString(), /%%EOF/, id);
    assert.equal(createHash("sha256").update(file).digest("hex"), sha256, id);
  }
});
test("Each primary page is reachable from the home page without search", () => {
  const reached = new Set([""]);
  for (const slug of reached) {
    const $ = html(slug);
    for (const el of $("a[href]").toArray()) {
      const href = el.attribs.href;
      if (!href.startsWith(base + "/")) continue;
      const address = decodeURIComponent(
        new URL(href, "https://preview.invalid").pathname,
      );
      if (address.endsWith("/"))
        reached.add(address.slice(base.length + 1).replace(/\/$/, ""));
    }
  }
  for (const entry of search) assert.ok(reached.has(entry.slug), entry.slug);
});
test("Model identity, specifications, legacy URLs and spec sheets agree", () => {
  assert.equal(families.length, 6);
  assert.equal(models.length, 27);
  assert.equal(new Set(models.map((m) => m.code)).size, 27);
  for (const m of models) {
    assert.equal(m.pdf, "/documents/" + m.code + ".pdf");
    const pdf = pdfs.find((p) => p.id === m.code);
    assert.ok(
      [".", "_", "-"].some((sep) => pdf.source.includes("_" + m.code + sep)),
      m.pdf,
    );
    assert.ok(Object.keys(m.specs).length >= 5);
    assert.ok(m.photos.length >= 1);
    for (const id of m.photos)
      for (const suffix of ["", "-sm"])
        assert.ok(existsSync("out/images/" + id + suffix + ".webp"), id);
    const f = families.find((f) => f.id === m.family);
    assert.ok(html(f.slug)('a[href="' + path(m.slug) + '"]').length, m.slug);
    for (const slug of [m.slug, m.alias]) {
      const $ = html(slug);
      assert.equal($("h1").text(), m.code);
      assert.equal($("main dl dd").length, Object.keys(m.specs).length);
      assert.equal($('a[href="' + base + m.pdf + '"]').length, 1);
    }
  }
});
test("Article archive and FAQ content are complete", () => {
  const original = articles.filter((a) => data("sitemap").includes(a.slug));
  assert.equal(original.length, 23);
  assert.equal(original.filter((a) => a.blog).length, 7);
  assert.equal(new Set(articles.map((a) => a.slug)).size, articles.length);
  assert.match(
    html(launchStory)(".byline").text(),
    /Barb Canibano.*December 17, 2026/,
  );
  for (const p of articles) {
    const $ = html(p.slug);
    assert.equal($("h1").text(), p.title);
    assert.ok(
      $("article .prose").text().length > (original.includes(p) ? 850 : 0),
      p.slug,
    );
  }
  for (const f of families) {
    assert.equal(html(f.slug)("details").length, 4);
    assert.ok(f.faq.every((x) => x.answer.length > 120));
  }
});
