import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { chromium } from "playwright";
import { load } from "cheerio";
import { forms, contentRoutes } from "./routes.mjs";

// Never use a configurable network destination for test POSTs.
const origin = "http://127.0.0.1:8787";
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
const routes = contentRoutes(
  await (await fetch(origin + "/search.json", { redirect: "error" })).json(),
);
assert.equal(routes.length, 116);
for (const slug of routes) {
  const $ = await read(slug);
  assert.match($(".demo-banner").text(), /Local staging/, slug);
  assert.equal($("h1").length, 1, slug);
  assert.equal(
    $("main form").length > 0 &&
      $("main .demo-note").text().includes("Nothing is sent or saved"),
    false,
  );
}
console.log(routes.length, "routes on local Workers");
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
  assert.deepEqual(errors, []);
  console.log(
    "All",
    forms.length,
    "fictional workflows verified from browser through local D1 inbox",
  );
} finally {
  await browser.close();
}
