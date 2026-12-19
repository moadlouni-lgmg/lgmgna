import { readFileSync } from "node:fs";
import { chromium } from "playwright";
import { serve } from "../scripts/serve.mjs";
import assert from "node:assert/strict";
import {
  contentRoutes,
  exportedSearch,
  forms,
  lookups,
  data,
} from "./routes.mjs";
const remote = process.env.TEST_URL;
const staging = [
  "http://127.0.0.1:8788/",
  "https://staging.lgmgna.workers.dev/",
].includes(remote);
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
  const requests = [];
  await p.context().route("**/*", (route) => {
    const r = route.request();
    const target = new URL(r.url());
    if (
      !r.url().startsWith(url) ||
      !["GET", "HEAD"].includes(r.method()) ||
      (target.search && !/^\?model=[A-Z0-9-]+$/.test(target.search)) ||
      (["fetch", "xhr"].includes(r.resourceType()) &&
        r.url() !== url + "search.json")
    ) {
      errors.push("Unexpected request " + r.method() + " " + r.url());
      return route.abort();
    }
    requests.push(r.url());
    return route.continue();
  });
  p.on("popup", () => errors.push("Unexpected popup"));
  p.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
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
  await p.locator(".results a").first().waitFor();
  await p.keyboard.press("ArrowDown");
  assert.ok(await p.locator(".results a:focus").count());
  await p.keyboard.press("ArrowUp");
  assert.ok(await p.locator(".search-field input:focus").count());
  await p.keyboard.press("Enter");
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
  assert.match(await p.locator(".selected-product").textContent(), /T65J-H/);
  await btn("Use sample data").click();
  assert.equal(await p.locator("#equipment").inputValue(), "T65J-H");
  await p.locator("#equipment").selectOption("H1056");
  await p.waitForFunction(
    () => document.querySelector(".selected-product img")?.naturalWidth > 0,
  );
  await p.locator(".selected-product").click();
  await p.waitForURL("**/h1056-rough-terrain-telehandler/");
  const [download] = await Promise.all([
    p.waitForEvent("download"),
    p.getByText("Spec Sheet", { exact: true }).click(),
  ]);
  assert.equal(download.url(), url + "documents/H1056.pdf");
  assert.equal(await download.failure(), null);
  await p.getByText("Request parts for H1056").click();
  await p.waitForFunction(
    () => document.querySelector("#equipment")?.value === "H1056",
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
  if (!remote || staging) {
    const visit = async (slug) => {
      await p.goto(url + slug + "/", { waitUntil: "load" });
      await p.evaluate(() => document.fonts.ready);
    };
    const submit = p.locator("main button[type=submit]");
    const assertInvalid = async (id) => {
      await submit.click();
      assert.equal(
        await p.locator("#" + id).getAttribute("aria-invalid"),
        "true",
        id,
      );
      assert.ok(await p.locator("#" + id + "-error").isVisible(), id);
    };
    for (const slug of forms) {
      await visit(slug);
      await p.locator("fieldset:not([disabled])").waitFor();
      assert.match(await p.locator(".demo-note").textContent(), /demo only/i);
      await submit.click();
      assert.ok(await p.locator("main [role=alert]").isVisible(), slug);
      assert.equal(
        await p.locator("main :focus").getAttribute("aria-invalid"),
        "true",
        slug,
      );
      await btn("Use sample data").click();
      if (slug === "contact") {
        await p.locator("#message").fill("    ");
        await assertInvalid("message");
        await p.locator("#message").fill("An example question.");
        await p.locator("#phone").fill("invalid");
        await assertInvalid("phone");
      }
      if (slug === "newsletter-signup") {
        await p.locator("#acknowledge").uncheck();
        await assertInvalid("acknowledge");
      }
      if (slug === "parts-order" || slug === "Sales-Inquiry") {
        await p.locator("#quantity").fill("0");
        await assertInvalid("quantity");
        await p.locator("#quantity").fill("1.5");
        await assertInvalid("quantity");
      }
      if (slug === "Sales-Inquiry") {
        await btn("Use sample data").click();
        await p.locator("#source").fill("");
        await assertInvalid("source");
        await p.locator("#source").fill("   ");
        await assertInvalid("source");
        await p.locator("#source").fill("Trade show");
        await p.locator("#website").fill("invalid");
        await assertInvalid("website");
        await p.locator("#website").fill("javascript:example.com");
        await assertInvalid("website");
        await p.locator("#website").fill("");
        await p.locator("#message").fill("");
        await p.locator("#phone").fill("");
        await p.locator("#equipment").selectOption("");
        await p.locator("#quantity").fill("");
        await p.locator("#timeline").selectOption("");
        const optionalCount = requests.length;
        await submit.click();
        await p.locator(".demo-result").waitFor();
        assert.equal(
          requests.length,
          optionalCount,
          "Unexpected form traffic for " + slug,
        );
        if (staging) {
          assert.equal(await p.locator(".quote-preview dd span").count(), 3);
          await btn("Edit request").click();
          assert.equal(await p.locator("#source").inputValue(), "Trade show");
          await p.locator("#website").fill("example.com");
          await p.locator("#source").fill("Show\nDemo");
          await p.locator("#message").fill("<b>Example only</b>");
          await submit.click();
          await p.locator(".quote-preview").waitFor();
          const preview = p.locator(".quote-preview");
          assert.equal(await preview.locator("b").count(), 0);
          assert.deepEqual(
            (await preview.locator("dd").allTextContents()).slice(-3),
            ["example.com", "Show\nDemo", "<b>Example only</b>"],
          );
          assert.equal(requests.length, optionalCount);
        }
        await btn("Start again").click();
        await btn("Use sample data").click();
      }
      if (slug === "warranty-registration") {
        await p.locator("#signed").fill("2024-01-01");
        await assertInvalid("signed");
        await p.locator("#year").fill("2999");
        await assertInvalid("year");
        await p.locator("#hours").fill("-1");
        await assertInvalid("hours");
      }
      if (slug === "media-contact") {
        await p.locator("#website").fill("invalid");
        await assertInvalid("website");
      }
      if (await p.locator("#email").count()) {
        await p.locator("#email").fill("broken@");
        await assertInvalid("email");
      }
      await btn("Use sample data").click();
      const before = p.url();
      const count = requests.length;
      await submit.click();
      await p.locator(".demo-result").waitFor();
      assert.match(
        await p.locator(".demo-result").textContent(),
        /Demo complete.*Nothing was sent or saved/,
        slug,
      );
      if (slug === "Sales-Inquiry" && staging) {
        const preview = p.locator(".quote-preview");
        const message = preview.locator("dd").last();
        assert.equal(
          await message.evaluate((el) => getComputedStyle(el).maxWidth),
          "none",
          "The quote message needs the full column width",
        );
        assert.deepEqual(await preview.locator("dt").allTextContents(), [
          "Name",
          "Email",
          "City",
          "State",
          "Company name",
          "Phone",
          "Website URL",
          "How did you hear about us?",
          "Comment or Message",
        ]);
        assert.deepEqual(await preview.locator("dd").allTextContents(), [
          "Alex Example",
          "alex@example.com",
          "Dallas",
          "TX",
          "Example Rentals",
          "+1 202-555-0147",
          "https://example.com",
          "Trade show",
          "Pricing for a sample rental fleet.\nModel — H1056\nQuantity — 2\nWhen needed — 1–3 months",
        ]);
      } else {
        assert.equal(await p.locator(".quote-preview").count(), 0);
      }
      assert.equal(await p.locator("main form").count(), 0, slug);
      assert.equal(p.url(), before, slug);
      assert.equal(
        requests.length,
        count,
        "Unexpected form traffic for " + slug,
      );
      await btn("Start again").click();
      assert.equal(await p.locator("main form").count(), 1, slug);
      assert.equal(await p.locator(".quote-preview").count(), 0);
      assert.equal(await p.locator("main form input:checked").count(), 0, slug);
      assert.ok(
        await p
          .locator("main input:not([type=checkbox]), main textarea")
          .evaluateAll((els) => els.every((el) => !el.value)),
        slug,
      );
      assert.deepEqual(
        await p.evaluate(() => [
          localStorage.length,
          sessionStorage.length,
          document.cookie,
        ]),
        [0, 0, ""],
      );
    }
    console.log(
      "All",
      forms.length,
      "forms passed validation, sample, confirmation, reset and privacy checks",
    );
    await visit("service-bulletins");
    await submit.click();
    const result = p.locator("#bulletin-result");
    assert.match(await result.textContent(), /Enter a sample/);
    const serial = p.locator("#serial");
    const downloadSamples = async (refs) => {
      assert.equal(await result.locator("a[download]").count(), refs.length);
      for (const ref of refs) {
        const [pdf] = await Promise.all([
          p.waitForEvent("download"),
          result
            .getByRole("link", { name: "Download " + ref + " PDF" })
            .click(),
        ]);
        const file = "documents/" + ref + ".pdf";
        assert.equal(pdf.url(), url + file);
        assert.equal(await pdf.failure(), null);
        assert.deepEqual(
          readFileSync(await pdf.path()),
          readFileSync("public/" + file),
        );
      }
    };
    await btn("DEMO-001").click();
    await serial.press("Enter");
    assert.match(
      await result.textContent(),
      /2 sample bulletins.*H1056.*DEMO-001/,
    );
    await downloadSamples(["SAMPLE-A", "SAMPLE-C"]);
    for (const input of ["  unknown  ", "DEMO-00", "DEMO-1"]) {
      await serial.fill(input);
      assert.equal(await result.textContent(), "");
      await submit.click();
      assert.match(
        await result.textContent(),
        /No matching sample.*No real machine was checked/,
      );
      assert.equal(await result.locator("a").count(), 0);
    }
    await serial.fill("DEMO--002");
    await submit.click();
    assert.equal(await serial.getAttribute("aria-invalid"), "true");
    await serial.fill("  demo-002 ");
    await submit.click();
    assert.match(
      await result.textContent(),
      /1 sample bulletin.*T65J-H.*DEMO-002/,
    );
    await downloadSamples(["SAMPLE-B"]);
    await p.locator("summary").click();
    assert.equal(await p.locator("details[open] a[download]").count(), 3);
    assert.ok(
      !requests.some((r) => /demo-00/i.test(r)),
      "Serial numbers stay in the browser",
    );
    await result.getByRole("link", { name: "Try a support inquiry" }).click();
    await p.waitForFunction(
      () => document.querySelector("#equipment")?.value === "T65J-H",
    );
    await visit("manuals-parts-bulletins");
    await submit.click();
    const library = p.locator("main [role=status]");
    assert.match(await library.textContent(), /Choose a document/);
    await p.locator("#model").selectOption("H1056");
    for (const kind of data("resources").manuals) {
      await p.locator("#type").selectOption(kind);
      await submit.click();
      assert.match(
        await library.textContent(),
        /Fictional listing.*Document unavailable/,
      );
      assert.ok((await library.textContent()).includes(kind));
      assert.equal(
        await library.locator("a[download]").getAttribute("href"),
        new URL(url + "documents/H1056.pdf").pathname,
      );
    }
    await p.locator("#model").selectOption("A30JE");
    await submit.click();
    assert.match(await library.textContent(), /No sample listing/);
    await visit("brochure");
    await btn("Show link to share").click();
    assert.equal(
      await p.locator(".share-link input").inputValue(),
      url + "brochure/",
    );
    if (staging) {
      await visit("manuals-parts-bulletins");
      assert.equal(await p.locator(".local-directory a").count(), 5);
      await visit("Sales-Inquiry");
      assert.equal(await p.locator("#source").count(), 1);
      assert.match(
        await p.locator(".sales-disclosure").textContent(),
        /opt out/,
      );
      assert.equal(
        await p.locator(".official-service a").getAttribute("href"),
        "https://www.lgmgna.com/contact",
      );
    }
    await visit("press");
    const archive = p.locator(".story-search input");
    await archive.fill("no such article");
    await btn("Show all articles").click();
    await archive.fill("H1256");
    const matches = data("articles").filter(
      (a) => !a.blog && /H1256/i.test([a.title, a.author, a.date].join(" ")),
    );
    assert.ok(matches.length >= 2);
    assert.equal(await p.locator(".stories a").count(), matches.length);
    await p.locator(".stories a").last().click();
    await btn("Show link to share").click();
    assert.equal(await p.locator(".share-link input").inputValue(), p.url());
    await visit("service-center");
    assert.equal(await p.locator(".center-details summary").count(), 2);
    await p.locator(".center-details summary").first().click();
    assert.ok(await p.locator(".center-details details[open]").isVisible());
    await visit("Sales-Inquiry");
    await p.goto(url + "Sales-Inquiry/?model=UNKNOWN", { waitUntil: "load" });
    await p.locator("fieldset:not([disabled])").waitFor();
    assert.equal(await p.locator("#equipment").inputValue(), "");
    await visit("contact");
    await p.getByText("Take the customer survey").click();
    await p.waitForURL(url + "survey/");
    await visit("gallery");
    await p.locator("main .gallery a").first().click();
    await p.waitForURL(url + "images/jobsite.webp");
    console.log(
      "Sample serial and library lookups, local downloads, article search, sharing, service details, survey and gallery passed",
    );
    const slugs = contentRoutes(
      staging
        ? await (await fetch(url + "search.json", { redirect: "error" })).json()
        : exportedSearch(),
    );
    assert.ok(
      !requests.some((target) => target.endsWith("brochure.pdf")),
      "Brochure should be loaded only on request",
    );
    assert.ok(
      !requests.some((target) => target.includes("example.com")),
      "Sample inputs cannot enter requests",
    );
    console.log("Only same-site reads observed under", new URL(url).pathname);
    const hosted = staging && remote.startsWith("https://");
    for (const width of hosted
      ? [320, 1440]
      : [320, 390, 768, 1101, 1280, 1440]) {
      await p.setViewportSize({ width, height: 880 });
      for (const slug of !hosted && width === 320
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
            ...forms,
            ...lookups,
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
