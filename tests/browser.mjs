import { chromium } from "playwright";
import { serve } from "../scripts/serve.mjs";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const remote = process.env.TEST_URL;
const server = remote ? null : await serve();
const url =
  remote ||
  "http://127.0.0.1:" +
    server.address().port +
    (process.env.NEXT_PUBLIC_BASE_PATH || "") +
    "/";
const errors = [];
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.BROWSER_PATH || undefined,
});
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 960 } });
  p.setDefaultTimeout(remote ? 20000 : 4500);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.status() + " " + r.url());
  });
  const go = async (slug = "") => {
    await p.goto(url + slug, { waitUntil: "networkidle" });
    await p.evaluate(() => document.fonts.ready);
  };
  const btn = (name) => p.getByRole("button", { name, exact: true });
  await go();
  assert.equal(await p.locator(".category-grid a").count(), 6);
  console.log(
    "Initial homepage transfer",
    await p.evaluate(() =>
      Math.round(
        performance
          .getEntriesByType("resource")
          .reduce(
            (n, r) => n + r.encodedBodySize,
            performance.getEntriesByType("navigation")[0].encodedBodySize,
          ) / 1024,
      ),
    ),
    "KiB",
  );
  await btn("Next slide").click();
  assert.match(await p.locator("h1").textContent(), /Articulating/i);
  await btn("Previous slide").click();
  await btn("Equipment").click();
  await p.locator("nav").getByText("All equipment", { exact: true }).click();
  await p.waitForURL("**/products/");
  await p.waitForLoadState("networkidle");
  assert.equal(await p.locator(".model-card").count(), 27);
  await p.getByLabel("Equipment family").selectOption("telehandlers");
  assert.equal(await p.locator(".model-card").count(), 2);
  await p.getByLabel("Power source").selectOption("Electric");
  assert.ok(await p.locator(".empty").isVisible());
  await btn("Reset").click();
  await p.getByLabel("Search models").fill("H1");
  for (const code of ["H1056", "H1256"])
    await p.getByRole("checkbox", { name: "Compare " + code }).check();
  await btn("Compare 2 models").click();
  assert.match(await p.locator("table").textContent(), /10,000 lb12,000 lb/);
  await p.keyboard.press("Escape");
  await btn("Search site").click();
  await p.getByRole("searchbox", { name: "Search", exact: true }).fill("t65jh");
  await p.locator(".results a").first().click();
  await p.waitForURL("**/t65j-h-high-capacity-diesel-telescopic-boom-lift/");
  await p.waitForLoadState("networkidle");
  await btn("View photo 2").click();
  assert.match(
    await p.locator(".product-photos img").first().getAttribute("src"),
    /T65J-H-2.webp/,
  );
  await p.locator("main").getByText("Request a Quote", { exact: true }).click();
  await p.waitForURL("**/Sales-Inquiry/?model=T65J-H");
  await p.waitForFunction(
    () => document.querySelector("select")?.value === "T65J-H",
  );
  assert.ok(
    (await p.locator('main a[href^="mailto:"]').getAttribute("href")).includes(
      "T65J-H",
    ),
  );
  await p.setViewportSize({ width: 390, height: 844 });
  await btn("Open menu").click();
  await btn("Parts & Service").click();
  await p.locator("nav").getByText("Product warranty", { exact: true }).click();
  await p.waitForURL("**/warranty/");
  assert.equal(await p.locator('main a[href$=".pdf"]').count(), 5);
  await go("products/telehandlers/");
  await p.locator("summary").first().click();
  assert.equal(await p.locator("details[open]").count(), 1);
  console.log(
    "Slider, menus, catalog, filters, comparison, search, gallery, quote selection, warranty and FAQs passed",
  );
  if (!remote) {
    const slugs = JSON.parse(readFileSync("content/sitemap.json"));
    for (const width of [320, 390, 768, 1101, 1280, 1440]) {
      await p.setViewportSize({ width, height: 880 });
      for (const slug of width === 320
        ? slugs
        : [
            "",
            "products",
            "products/rough-terrain-scissor-lifts",
            "telehandlers/h1056",
            "contact",
            "service",
            "press",
            "about",
            "warranty",
          ]) {
        await p.goto(url + (slug ? slug + "/" : ""), { waitUntil: "load" });
        const dimensions = await p.evaluate(async () => {
          await document.fonts.ready;
          return [
            document.documentElement.scrollWidth,
            document.body.clientWidth,
          ];
        });
        if (dimensions[0] > dimensions[1] + 1)
          errors.push("Overflow: " + slug + " " + dimensions);
      }
      console.log("Checked width", width);
    }
  }
  assert.deepEqual([...new Set(errors)], []);
} finally {
  await browser.close();
  server?.close();
}
