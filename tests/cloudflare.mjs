import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { chromium } from "playwright";
import { load } from "cheerio";
import { forms, contentRoutes, expectedRoutes } from "./routes.mjs";

// Never use a configurable network destination for test POSTs.
const origin = "http://127.0.0.1:8787";
const manufacturerLinks = {
  "manuals-parts-bulletins": [
    [
      "Maintenance Manuals",
      "https://www.lgmglifts.com/support/maintenance-manual-search1.htm",
    ],
    [
      "Operator Manuals",
      "https://www.lgmglifts.com/support/operation-manual-search1.htm",
    ],
    [
      "Service & Repair Manuals",
      "https://www.lgmglifts.com/support/repair-manual-search1.htm",
    ],
    ["Parts Manuals", "https://www.lgmglifts.com/support/pic-search1.htm"],
    ["Parts Catalogs", "https://www.lgmglifts.com/support/hot-search1.htm"],
  ],
  "service-bulletins": [
    [
      "Manufacturer service bulletin search",
      "https://www.lgmglifts.com/support/service-advisories.htm",
    ],
  ],
};
const path = (s) => origin + "/" + (s ? s + "/" : "");
const endpoint = path("api/requests");
const cases = {
  workflow: "newsletter-signup",
  id: randomUUID(),
  values: { email: "alex@example.com", acknowledge: "yes" },
};
const submit = (data, headers = {}) =>
  fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: origin, ...headers },
    body: JSON.stringify(data),
    redirect: "error",
  });
const read = async (s) => {
  const response = await fetch(path(s), { redirect: "error" });
  assert.equal(response.status, 200, s);
  return load(await response.text());
};
const inbox = await read("review-inbox");
assert.match(inbox("h1").text(), /Test inbox/);
assert.equal(inbox(".local-directory, a[href*='lgmglifts.com']").length, 0);
const routes = contentRoutes(
  await (await fetch(origin + "/search.json", { redirect: "error" })).json(),
);
assert.equal(routes.length, expectedRoutes);
for (const slug of routes) {
  const $ = await read(slug);
  assert.match($(".demo-banner").text(), /Local staging/, slug);
  assert.equal($("h1").length, 1, slug);
  assert.equal(
    $("main form").length > 0 &&
      $("main .demo-note").text().includes("Nothing is sent or saved"),
    false,
  );
  const external = $("a[href]")
    .toArray()
    .filter((el) => new URL(el.attribs.href, path(slug)).origin !== origin);
  if (Object.hasOwn(manufacturerLinks, slug)) {
    const expected = manufacturerLinks[slug];
    assert.equal($(".local-directory").length, 1, slug);
    assert.equal($("form .local-directory").length, 0, slug);
    assert.equal($("iframe, object, embed, [ping]").length, 0, slug);
    assert.match($("main .demo-note").text(), /Demo only/i, slug);
    if (slug === "service-bulletins")
      assert.match(
        $(".local-directory").text(),
        /North American serial lookup.*not yet verified/i,
        slug,
      );
    const dirLinks = $(".local-directory a[href]").toArray();
    assert.equal(external.length, expected.length, slug);
    assert.deepEqual(
      external.map((el) => el.attribs.href),
      dirLinks.map((el) => el.attribs.href),
      slug,
    );
    assert.deepEqual(
      dirLinks.map((el) => [
        $(el).children("span").first().text().trim(),
        el.attribs.href,
      ]),
      expected,
      slug,
    );
    for (const el of dirLinks) {
      const dest = new URL(el.attribs.href);
      assert.equal(dest.origin, "https://www.lgmglifts.com", slug);
      assert.equal(dest.search, "", slug);
      assert.equal(dest.hash, "", slug);
      assert.equal(el.attribs.target, "_blank", slug);
      assert.equal(el.attribs.rel, "noopener noreferrer", slug);
      assert.equal(el.attribs.referrerpolicy, "no-referrer", slug);
    }
  } else {
    assert.equal($(".local-directory").length, 0, slug);
    assert.equal(external.length, 0, slug);
  }
}
console.log(
  routes.length,
  "routes and local-only manufacturer reference links verified on local Workers",
);
assert.equal(
  (await submit(cases, { Origin: "https://example.invalid" })).status,
  403,
);
assert.equal(
  (await submit(cases, { "Content-Type": "text/plain" })).status,
  415,
);
assert.equal(
  (await submit({ ...cases, values: { extra: "unknown" } })).status,
  400,
);
assert.equal((await submit({ ...cases, workflow: "unknown" })).status, 400);
assert.equal(
  (await submit({ ...cases, values: { email: "bad" } })).status,
  422,
);
assert.equal(
  (await submit({ ...cases, values: { email: "x".repeat(17000) } })).status,
  413,
);
assert.equal((await submit(cases)).status, 201);
assert.equal((await submit(cases)).status, 200);
assert.equal(
  (
    await submit({
      ...cases,
      values: { ...cases.values, email: "sam@example.com" },
    })
  ).status,
  409,
);
const afterRetry = await read("review-inbox");
assert.equal(
  afterRetry("summary").filter((_, e) =>
    afterRetry(e).text().includes(cases.id.slice(0, 8)),
  ).length,
  1,
);
console.log(
  "Origin, payload limits, validation, idempotent replay and conflict checks passed",
);
const pdf = await fetch(path("api/brochure"));
assert.equal(pdf.headers.get("content-type"), "application/pdf");
const manifest = JSON.parse(readFileSync("docs/documents.json"));
assert.equal(
  createHash("sha256")
    .update(Buffer.from(await pdf.arrayBuffer()))
    .digest("hex"),
  manifest.find((d) => d.id === "brochure").sha256,
);
const sample = await fetch(path("api/brochure"), {
  headers: { Range: "bytes=0-4" },
});
assert.equal(sample.status, 206);
assert.equal(await sample.text(), "%PDF-");
console.log("R2 brochure matches original and supports byte ranges");
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_PATH || undefined,
});
const errors = [];
try {
  const p = await browser.newPage();
  p.setDefaultTimeout(6000);
  p.on("pageerror", (e) => errors.push(e.message));
  const calls = [];
  await p.context().route("**/*", (r) => {
    const req = r.request();
    if (req.url() === endpoint && req.method() === "POST")
      calls.push(req.postDataJSON().workflow);
    else if (!req.url().startsWith(origin + "/") || req.method() !== "GET") {
      errors.push(req.method() + " " + req.url());
      return r.abort();
    }
    return r.continue();
  });
  for (const slug of forms) {
    await p.goto(path(slug));
    const button = p.getByRole("button", { name: "Save to test inbox" });
    const before = calls.length;
    await button.click();
    await p.locator("main [role=alert]").waitFor();
    assert.equal(calls.length, before);
    await p.getByText("Use sample data").click();
    await button.click();
    const receipt = p.locator(".demo-result");
    await receipt.waitFor();
    const id = (await receipt.locator("p").last().textContent()).split(
      " · ",
    )[1];
    assert.match(id, /^[a-f0-9]{8}$/);
    await receipt.getByText("View test inbox").click();
    const summary = p.locator("summary").first();
    assert.ok((await summary.textContent()).includes(id), slug);
    await summary.click();
    assert.ok(await p.locator("details[open] dd").first().isVisible(), slug);
  }
  assert.deepEqual(calls, forms);
  for (const [slug, expected] of Object.entries(manufacturerLinks)) {
    await p.goto(path(slug));
    if (slug === "service-bulletins") {
      await p.locator("#serial").fill("DEMO-001");
      await p.locator("main button[type=submit]").click();
      await p.locator("#bulletin-result .demo-result").waitFor();
    } else {
      await p.locator("#type").selectOption("Operator Manuals");
      await p.locator("#model").selectOption("H1056");
      await p.locator("main button[type=submit]").click();
      await p.locator("main [role=status] .demo-result").waitFor();
    }
    const found = await p.locator(".local-directory a").evaluateAll((els) =>
      els.map((el) => ({
        href: el.getAttribute("href"),
        target: el.getAttribute("target"),
        rel: el.getAttribute("rel"),
        referrerPolicy: el.getAttribute("referrerpolicy"),
      })),
    );
    assert.deepEqual(
      found,
      expected.map(([, href]) => ({
        href,
        target: "_blank",
        rel: "noopener noreferrer",
        referrerPolicy: "no-referrer",
      })),
      slug,
    );
  }
  assert.deepEqual(errors, []);
  console.log(
    "All",
    forms.length,
    "fictional workflows verified from browser through local D1 inbox",
  );
} finally {
  await browser.close();
}
