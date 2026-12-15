import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { load } from "cheerio";
const read = (path) => readFileSync(path, "utf8");
const data = (name) => JSON.parse(read("content/" + name + ".json"));
const routes = data("sitemap"),
  models = data("models"),
  articles = data("articles"),
  families = data("families");
const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
const path = (slug) => base + "/" + (slug ? slug + "/" : "");
const html = (slug) =>
  load(read("out/" + (slug ? slug + "/" : "") + "index.html"));
const search = JSON.parse(read("out/search.json"));
test("Every original page has a title, one main heading, a search exclusion, and working local links and assets", () => {
  assert.equal(new Set(routes).size, 109);
  const seen = new Set();
  for (const slug of new Set([
    ...routes,
    "terms---conditions",
    "products/rough-terrain-scissor-lifts/3369e",
    ...search.map((e) => e.slug),
  ])) {
    const $ = html(slug);
    assert.ok($("title").text().trim(), slug);
    assert.equal($("h1").length, 1, slug);
    assert.match($("meta[name=robots]").attr("content"), /noindex/, slug);
    assert.equal($("form,iframe,img:not([alt])").length, 0, slug);
    for (const el of $(
      "a[href],script[src],img[src],link[href],source[srcset]",
    ).toArray()) {
      const href = el.attribs.href || el.attribs.src || el.attribs.srcset;
      if (seen.has(href)) continue;
      seen.add(href);
      if (/^(https:\/\/|tel:|mailto:|#)/.test(href)) continue;
      assert.ok(href.startsWith(base + "/"), slug + " > " + href);
      const key = decodeURIComponent(
        new URL(href, "https://preview.invalid").pathname,
      ).slice(base.length);
      const local = "out" + key + (key.endsWith("/") ? "index.html" : "");
      assert.ok(
        existsSync(local) && statSync(local).size > 0,
        slug + " > " + local,
      );
    }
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
    assert.ok(
      m.pdf.includes("_" + m.code + ".") ||
        m.pdf.includes("_" + m.code + "_") ||
        m.pdf.includes("_" + m.code + "-"),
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
      assert.equal($('a[href="' + m.pdf + '"]').length, 1);
    }
  }
});
test("Article archive and FAQ content are complete", () => {
  assert.equal(articles.length, 22);
  assert.equal(articles.filter((a) => a.blog).length, 6);
  for (const p of articles) {
    const $ = html(p.slug);
    assert.equal($("h1").text(), p.title);
    assert.ok($("article .prose").text().length > 850, p.slug);
  }
  for (const f of families) {
    assert.equal(html(f.slug)("details").length, 4);
    assert.ok(f.faq.every((x) => x.answer.length > 120));
  }
});
