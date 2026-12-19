import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, it } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { importArticle, parseDate } from "../scripts/import-article.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CLI = path.resolve(HERE, "..", "scripts", "import-article.mjs");
const DESK = path.resolve(HERE, "..", "scripts", "article-desk.html");
const WEBP = Buffer.from("RIFF\x04\x00\x00\x00WEBP");
const tempDirs = [];

function mkImg(dir, id, bytes = WEBP) {
  const imgDir = path.join(dir, "public", "images");
  mkdirSync(imgDir, { recursive: true });
  writeFileSync(path.join(imgDir, `${id}.webp`), bytes);
  writeFileSync(path.join(imgDir, `${id}-sm.webp`), bytes);
}

function makeWorkspace(overrides = {}) {
  const dir = mkdtempSync(path.join(os.tmpdir(), "lgmg-article-test-"));
  tempDirs.push(dir);
  mkdirSync(path.join(dir, "content"), { recursive: true });
  mkdirSync(path.join(dir, "public", "images"), { recursive: true });
  const articles = overrides.articles ?? [{
    slug: "existing-story",
    title: "Existing Story",
    author: "Jane Doe",
    date: "November 19, 2026",
    blog: true,
    image: "existing-photo",
    body: [
      { kind: "heading", text: "Overview" },
      { kind: "text", text: "Existing content stays untouched." },
    ],
  }];
  writeFileSync(path.join(dir, "content", "articles.json"), JSON.stringify(articles, null, 2) + "\n");
  writeFileSync(path.join(dir, "content", "sitemap.json"), JSON.stringify(overrides.sitemap ?? ["", "about", "blog"]));
  writeFileSync(path.join(dir, "content", "models.json"), JSON.stringify(overrides.models ?? [{ code: "M100", slug: "products/lifts/m100", name: "Model 100", photos: ["m100-hero"] }]));
  writeFileSync(path.join(dir, "content", "families.json"), JSON.stringify(overrides.families ?? [{ id: "lifts", name: "Lifts", slug: "products/lifts", image: "fam-lifts" }]));
  writeFileSync(path.join(dir, "content", "pages.json"), JSON.stringify(overrides.pages ?? { "company-info": { title: "Company" } }));
  writeFileSync(path.join(dir, "content", "resources.json"), JSON.stringify(overrides.resources ?? [{ slug: "safety-guide", href: "/guide-page" }]));
  mkdirSync(path.join(dir, "app", "custom-static"), { recursive: true });
  writeFileSync(path.join(dir, "app", "custom-static", "page.tsx"), "export default function P() { return null; }\n");
  mkdirSync(path.join(dir, "components"), { recursive: true });
  writeFileSync(path.join(dir, "components", "data.ts"), 'export const aliases = { "legacy-news": "blog" };\nexport function resolveSlug(s: string) { if (s === "old-story") return "existing-story"; return s; }\n');
  if (overrides.images !== false) {
    mkImg(dir, "existing-photo");
    mkImg(dir, "fresh-photo");
    mkImg(dir, "m100-hero");
  }
  return dir;
}

function writeDraft(dir, data, name = "draft.json") {
  const p = path.join(dir, name);
  writeFileSync(p, typeof data === "string" ? data : JSON.stringify(data, null, 2) + "\n");
  return p;
}

function sampleDraft(patch = {}) {
  return {
    slug: "winter-fleet-tips",
    title: "Winter Fleet Tips",
    author: "LGMG North America",
    date: "2026-12-18",
    blog: true,
    image: "fresh-photo",
    body: [
      { kind: "heading", text: "Cold weather prep" },
      { kind: "text", text: "Check batteries and hydraulic fluid before early shifts." },
      { kind: "list", items: ["Store lifts indoors", "Inspect cables daily"] },
    ],
    ...patch,
  };
}

afterEach(() => {
  while (tempDirs.length) rmSync(tempDirs.pop(), { recursive: true, force: true });
});

describe("import-article", () => {
  it("does not run CLI during module import", () => {
    const res = spawnSync(process.execPath, ["--input-type=module", "-e", `await import(${JSON.stringify(pathToFileURL(CLI).href)})`], { encoding: "utf8" });
    assert.equal(res.status, 0);
    assert.equal(res.stdout, "");
    assert.equal(res.stderr, "");
  });

  it("performs dry-run by default without modifying articles.json", () => {
    const dir = makeWorkspace();
    const articlesPath = path.join(dir, "content", "articles.json");
    const before = readFileSync(articlesPath, "utf8");
    const draft = writeDraft(dir, sampleDraft());
    const cli = spawnSync(process.execPath, [CLI, draft, "--root", dir], { encoding: "utf8" });
    assert.equal(cli.status, 0);
    assert.match(cli.stdout, /Dry run passed/);
    assert.equal(readFileSync(articlesPath, "utf8"), before);
  });

  it("writes normalized article in date order and preserves existing entries", () => {
    const dir = makeWorkspace();
    const draft = writeDraft(dir, sampleDraft());
    const res = importArticle(draft, { rootDir: dir, write: true });
    assert.equal(res.ok, true);
    assert.equal(res.written, true);
    assert.equal(res.insertIndex, 0);
    const saved = JSON.parse(readFileSync(path.join(dir, "content", "articles.json"), "utf8"));
    assert.equal(saved.length, 2);
    assert.equal(saved[0].date, "December 18, 2026");
    assert.deepEqual(saved[0].body[2], { kind: "list", items: ["Store lifts indoors", "Inspect cables daily"] });
    assert.equal(saved[1].slug, "existing-story");
    assert.equal(saved[1].body[1].text, "Existing content stays untouched.");

    mkImg(dir, "older-photo");
    const older = writeDraft(dir, sampleDraft({ slug: "autumn-note", date: "October 1, 2026", image: "older-photo" }), "older.json");
    const res2 = importArticle(older, { rootDir: dir, write: true });
    assert.equal(res2.ok, true);
    const saved2 = JSON.parse(readFileSync(path.join(dir, "content", "articles.json"), "utf8"));
    assert.deepEqual(saved2.map((a) => a.slug), ["winter-fleet-tips", "existing-story", "autumn-note"]);
  });

  it("matches existing flat list and omitted blog conventions", () => {
    const dir = makeWorkspace({
      articles: [{
        slug: "press-one",
        title: "Press One",
        date: "November 1, 2026",
        image: "existing-photo",
        body: [{ kind: "text", text: "Intro." }, { kind: "item", text: "Point A" }],
      }],
    });
    const draft = writeDraft(dir, sampleDraft({ slug: "press-two", blog: false, author: "" }));
    const res = importArticle(draft, { rootDir: dir, write: true });
    assert.equal(res.ok, true);
    assert.equal(Object.hasOwn(res.article, "blog"), false);
    assert.equal(Object.hasOwn(res.article, "author"), false);
    assert.deepEqual(res.article.body.slice(2), [
      { kind: "item", text: "Store lifts indoors" },
      { kind: "item", text: "Inspect cables daily" },
    ]);
  });

  it("rejects overwrite and route or alias collisions case-insensitively", () => {
    const dir = makeWorkspace();
    mkdirSync(path.join(dir, "out"), { recursive: true });
    writeFileSync(path.join(dir, "out", "search.json"), JSON.stringify([{ slug: "indexed-page" }]));
    const before = readFileSync(path.join(dir, "content", "articles.json"), "utf8");
    const colliding = [
      "existing-story", "EXISTING-STORY", "about", "products/lifts/m100",
      "company-info", "safety-guide", "guide-page", "indexed-page",
      "custom-static", "legacy-news", "old-story", "terms---conditions",
      "products/rough-terrain-scissor-lifts/3369e", "Sales-Inquiry", "sales-inquiry",
      "service-bulletins", "api", "images", "search",
    ];
    for (const slug of colliding) {
      const draft = writeDraft(dir, sampleDraft({ slug }));
      const res = importArticle(draft, { rootDir: dir, write: true });
      assert.equal(res.ok, false, `expected collision for ${slug}`);
      assert.ok(res.errors.some((e) => /collides/i.test(e)), `missing collision message for ${slug}`);
    }
    assert.equal(readFileSync(path.join(dir, "content", "articles.json"), "utf8"), before);
  });

  it("validates dates strictly", () => {
    assert.equal(parseDate("February 29, 2024")?.formatted, "February 29, 2024");
    assert.equal(parseDate("2026-01-05")?.formatted, "January 5, 2026");
    for (const bad of ["February 29, 2025", "February 30, 2026", "April 31, 2026", "2026-13-01", "Nov 19, 2026", "11/19/2026", "November 09, 2026", "yesterday", ""]) {
      assert.equal(parseDate(bad), null, `expected invalid date for ${bad}`);
    }
  });

  it("rejects markup, unknown fields, empty body, and prototype pollution", () => {
    const dir = makeWorkspace();
    const badDrafts = [
      sampleDraft({ title: "Hello <script>alert(1)</script>" }),
      sampleDraft({ body: [{ kind: "text", text: "Use <b>bold</b> text" }] }),
      sampleDraft({ body: [{ kind: "text", text: "Encoded &lt;tag&gt;" }] }),
      sampleDraft({ body: [{ kind: "text", text: "Markdown **bold** text" }] }),
      sampleDraft({ body: [{ kind: "text", text: "See [site](example.com)" }] }),
      sampleDraft({ body: [{ kind: "text", text: "## Heading in text" }] }),
      sampleDraft({ body: [{ kind: "text", text: "javascript:alert(1)" }] }),
      sampleDraft({ body: [{ kind: "text", text: "Line one\nLine two" }] }),
      sampleDraft({ body: [{ kind: "heading", text: "Only heading" }] }),
      sampleDraft({ body: [] }),
      sampleDraft({ body: [{ kind: "html", text: "x" }] }),
      sampleDraft({ extra: "nope" }),
    ];
    for (const d of badDrafts) {
      const res = importArticle(writeDraft(dir, d), { rootDir: dir });
      assert.equal(res.ok, false);
    }
    const rawProto = '{"__proto__":{"polluted":true},"slug":"proto-test","title":"T","author":"A","date":"2026-12-18","blog":true,"image":"fresh-photo","body":[{"kind":"text","text":"Hi"}]}';
    const protoRes = importArticle(writeDraft(dir, rawProto), { rootDir: dir });
    assert.equal(protoRes.ok, false);
    assert.equal(({}).polluted, undefined);
  });

  it("validates image files, placeholders, symlinks, and shared image warnings", () => {
    const dir = makeWorkspace();
    writeFileSync(path.join(dir, "public", "images", "only-full.webp"), WEBP);
    writeFileSync(path.join(dir, "outside.webp"), WEBP);
    writeFileSync(path.join(dir, "outside-sm.webp"), WEBP);
    try {
      symlinkSync(path.join(dir, "outside.webp"), path.join(dir, "public", "images", "escape.webp"));
      symlinkSync(path.join(dir, "outside-sm.webp"), path.join(dir, "public", "images", "escape-sm.webp"));
    } catch {}

    for (const image of ["missing-img", "only-full", "fresh-photo.webp", "fresh-photo-sm", "../escape", "sub/img", "placeholder", "sample-image", "escape"]) {
      const res = importArticle(writeDraft(dir, sampleDraft({ image })), { rootDir: dir });
      assert.equal(res.ok, false, `expected invalid image ${image}`);
    }
    const shared = importArticle(writeDraft(dir, sampleDraft({ image: "existing-photo" })), { rootDir: dir });
    assert.equal(shared.ok, false);
    const sharedOk = importArticle(writeDraft(dir, sampleDraft({ image: "existing-photo" })), { rootDir: dir, allowSharedImage: true });
    assert.equal(sharedOk.ok, true);
    assert.ok(sharedOk.warnings.some((w) => w.includes("existing-story")));

    const modelImg = importArticle(writeDraft(dir, sampleDraft({ image: "m100-hero" })), { rootDir: dir });
    assert.equal(modelImg.ok, true);
    assert.ok(modelImg.warnings.some((w) => w.includes("M100")));
  });

  it("handles CLI help and bad flags and keeps article-desk offline and safe", () => {
    assert.equal(spawnSync(process.execPath, [CLI, "--help"], { encoding: "utf8" }).status, 0);
    assert.equal(spawnSync(process.execPath, [CLI, "--unknown"], { encoding: "utf8" }).status, 1);
    assert.equal(spawnSync(process.execPath, [CLI], { encoding: "utf8" }).status, 1);
    const html = readFileSync(DESK, "utf8");
    for (const pat of [/localStorage/i, /sessionStorage/i, /indexedDB/i, /\bfetch\s*\(/, /XMLHttpRequest/, /WebSocket/, /innerHTML/, /outerHTML/, /insertAdjacentHTML/, /document\.write/, /\beval\s*\(/, new RegExp("https?://")]) {
      assert.equal(pat.test(html), false, `unexpected pattern ${pat} in article-desk.html`);
    }
  });
});
