# LGMG North America

[Open the staging site](https://staging.lgmgna.workers.dev/) · [What to test](docs/review.md)

Use fictional details only. Staging is public. It asks search engines to skip the site. All three builds use the same catalog, media, forms, validation and sample lookups.

| Build | What happens when you test a form | Storage |
| --- | --- | --- |
| Cloudflare staging | The browser validates entries and shows a confirmation | None |
| GitHub Pages | The browser validates entries and shows a confirmation | None |
| Cloudflare on localhost | A Next.js route checks the request and writes a test record | Local Wrangler D1 database and local R2 brochure |

Forms never contact customers, providers or production systems. Explicit links on staging can open real websites, phone or mail apps. Never send test information to those destinations. Use Node.js 24, run `npm ci` and `npm run context`, and build one target at a time. Browser tests use headless Chromium. Install it with `npx playwright install chromium` or set `BROWSER_PATH` to a compatible executable.

## Cloudflare staging

The `staging` Worker uses the full Next.js build with OpenNext at the root of the Workers URL. The staging build excludes the local inbox, submission endpoint and local R2 route. It has no custom routes, credentials, storage bindings or live integrations. The Worker serves the original large brochure at `/documents/brochure.pdf` from smaller static files and supports byte ranges.

Run the staging build locally before publishing.

```sh
npm run build:staging
npm run check
npx wrangler deploy --config wrangler.staging.jsonc --dry-run
npm run start:staging
```

Run the checks in another terminal.

```sh
npm run test:staging
TEST_URL=http://127.0.0.1:8788/ npm run test:browser
```

For an authorized update, verify the account with `npx wrangler whoami` and confirm the Workers subdomain is `lgmgna.workers.dev`. Run `npm run deploy:staging` from the reviewed branch. It rebuilds the staging target and deploys only `wrangler.staging.jsonc`. Changes to the GitHub branch alone do not deploy this Worker.

Verify the published version after each update.

```sh
TEST_URL=https://staging.lgmgna.workers.dev/ npm run test:staging
TEST_URL=https://staging.lgmgna.workers.dev/ npm run test:browser
```

The checks cover route responses, search, browser behavior, file types, document hashes, indexing exclusions and unavailable private endpoints. For rollback, select a previously verified version of the staging Worker in Cloudflare and repeat the checks. Leave the production domain and GitHub Pages unchanged.

## Review the static site

For fast editing, run `npm run dev`. For a GitHub Pages check, use the environment below in the same shell for the build, tests and server.

```sh
export NEXT_PUBLIC_BASE_PATH=/lgmgna
export NEXT_TELEMETRY_DISABLED=1
npm run build
npm run check
npm test
npm run test:browser
npm start
```

Open [the local Pages build](http://127.0.0.1:3000/lgmgna/). For a root build, unset `NEXT_PUBLIC_BASE_PATH` and rebuild. Use `PORT` to change the server port. Leave `TEST_URL` unset for the full local checks.

## Review the local test inbox

Use the local target only when you need to inspect fictional form records.

```sh
npm run build:cloudflare
npm run setup:local
npm run start:cloudflare
```

Open [the local Cloudflare build](http://127.0.0.1:8787/). Pick a model, request a quote, choose **Use sample data**, and save the example to the [test inbox](http://127.0.0.1:8787/review-inbox/). In another terminal, run `npm run test:cloudflare`. This writes fictional records to the local database and checks the resulting receipts. The inbox shows the last 50 entries. Records survive a restart in the ignored `.wrangler/` directory.

The project uses OpenNext and Wrangler. Setup creates a table and loads the original brochure into local emulated R2. No Cloudflare sign-in or live resources are needed. The local `wrangler.jsonc` uses a local database placeholder, has no public routes and disables preview URLs. The server only accepts local test submissions. Never deploy this local configuration.

The local Worker and staging include the five official manual searches and the manufacturer bulletin search. These links pass no model or serial. The North American edition must be verified independently. GitHub Pages remains self-contained.

Staging also includes explicit links for public support channels, the official survey, social profiles, video and directions. Only published destinations belong in `content/public-links.json`. Do not put routing lists or provider credentials in this file. See the [launch review](docs/launch-review.md) for the remaining operational checks.

## Service bulletin lookup

The preview matches a complete sample serial number in the browser. Searches ignore case and outer whitespace. Leading zeros, internal hyphens and every other character matter. Each distinct bulletin appears once. Editing the serial clears previous results. No search terms leave the page. No AI service or login is involved.

Keep only fictional examples in `content/sample-bulletins.json`. The sample PDFs in `public/documents/` are test files. Each contains its reference, model and example serial. Verify these fields and update the hashes in `docs/documents.json` when replacing a sample.

For an approved live service, run `createBulletinLookup` from `components/bulletins.mjs` on a server with private serial and bulletin reference pairs. Keep the index, source files and customer details out of public builds. Reconcile each release against its complete affected-machine list, resolve conflicting records and verify the approved PDF for each reference. A missing document must remain visible as unavailable. An empty search result cannot establish whether a machine is safe.

## Edit content

- Equipment and FAQs come from `content/models.json` and `content/families.json`. Keep the published model names, ratings and qualifiers.
- Stories and other page copy live in `content/articles.json` and `content/pages.json`. The build generates the search index. The 110 source paths are in `content/sitemap.json`.
- Serve approved documents from `public/documents/`. Link them with site-relative paths in `content/resources.json` or model records. Record the original source and verified file hash in `docs/documents.json`. The local target serves the large brochure through a Next.js route. Staging streams it from static assets.
- Store compressed images in `public/images/` and source references in `docs/images.json`. Font licenses live in `public/fonts/`.
- Edit form fields and fictional examples in `components/workflows.ts`. Update shared validation, tests and the review checklist together.

The GitHub Actions workflow publishes the static export on pushes to main or manual dispatch. No target changes the live site or DNS when built locally. Keep credentials, private configuration, customer records and generated outputs out of Git.

## Editorial and launch review

Use the [offline article editor and importer](docs/publishing.md) to prepare a post for review. The editor stays outside the web build. On staging, each page includes a canonical preview URL, social preview metadata and structured data. The staging sitemap combines aliases and excludes the five extra form demos. Indexing remains disabled. See [launch review](docs/launch-review.md) for the remaining release checks.
