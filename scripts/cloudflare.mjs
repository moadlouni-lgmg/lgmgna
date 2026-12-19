import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
const env = {
  ...process.env,
  SITE_TARGET: "cloudflare",
  NEXT_PUBLIC_BASE_PATH: "",
  NEXT_TELEMETRY_DISABLED: "1",
  WRANGLER_SEND_METRICS: "false",
};
const run = (cmd, ...args) =>
  execFileSync(cmd, args, { stdio: "inherit", env });
switch (process.argv[2]) {
  case "staging": {
    env.SITE_TARGET = "staging";
    run("opennextjs-cloudflare", "build", "--config", "wrangler.staging.jsonc");
    // Next embeds absolute build-machine directories in generated runtime config.
    // These roots are informational on Workers. Do not ship a developer's path.
    const root = JSON.stringify(process.cwd());
    for (const file of [
      ".open-next/middleware/handler.mjs",
      ".open-next/server-functions/default/index.mjs",
      ".open-next/server-functions/default/handler.mjs",
      ".open-next/server-functions/default/.next/required-server-files.json",
    ]) {
      const source = readFileSync(file, "utf8");
      if (source.includes(root))
        writeFileSync(file, source.replaceAll(root, '"/app"'));
    }
    const assets = ".open-next/assets";
    const pdf = readFileSync(assets + "/documents/brochure.pdf");
    const hash = createHash("sha256").update(pdf).digest("hex");
    const originals = JSON.parse(readFileSync("docs/documents.json", "utf8"));
    if (hash !== originals.find((d) => d.id === "brochure").sha256)
      throw new Error("Unexpected brochure contents");
    // Staging has no R2 subscription. Stream the original PDF from static parts.
    const partSize = 20 * 1024 * 1024;
    mkdirSync(assets + "/brochure-parts", { recursive: true });
    for (let pos = 0; pos < pdf.length; pos += partSize) {
      writeFileSync(
        assets + "/brochure-parts/" + pos / partSize + ".bin",
        pdf.subarray(pos, pos + partSize),
      );
    }
    writeFileSync(
      ".open-next/brochure.json",
      JSON.stringify({ size: pdf.length, hash, partSize }),
    );
    writeFileSync(assets + "/.assetsignore", "/documents/brochure.pdf\n", {
      flag: "a",
    });
    writeFileSync(assets + "/robots.txt", "User-agent: *\nDisallow: /\n");
    copyFileSync("server/staging-headers", assets + "/_headers");
    break;
  }
  case "build":
    run("opennextjs-cloudflare", "build");
    // The original brochure exceeds the Worker static file limit. R2 serves the same bytes.
    writeFileSync(
      ".open-next/assets/.assetsignore",
      "/documents/brochure.pdf\n",
      { flag: "a" },
    );
    break;
  case "seed":
    run(
      "wrangler",
      "d1",
      "execute",
      "INBOX",
      "--local",
      "--file",
      "server/schema.sql",
    );
    run(
      "wrangler",
      "r2",
      "object",
      "put",
      "lgmgna-review-documents/brochure.pdf",
      "--local",
      "--file",
      "public/documents/brochure.pdf",
      "--content-type",
      "application/pdf",
    );
    break;
  default:
    throw new Error("Use build, staging or seed");
}
