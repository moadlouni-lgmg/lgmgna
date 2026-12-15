# LGMG North America

[Open the Marketing preview](https://moadlouni-lgmg.github.io/lgmgna/) · [Official website](https://www.lgmgna.com/)

This public design preview uses Next.js and TypeScript. It exports static HTML and local assets. No server, database, tracking scripts or third-party widgets are needed. Customer inquiries, registrations and newsletter subscriptions continue on the official website. Selecting Email sales opens a draft in the visitor’s mail app. This preview never submits a request.

## Run locally

Use Node.js 24 and npm.

```sh
npm ci
npm run context
npm run dev
```

Open http://127.0.0.1:3000. For a production-style check, stop the development server and run the following commands.

```sh
npm run build
npm run check
npm test
npx playwright install chromium
npm run test:browser
npm start
```

The static server reads only the exported files in `out/` and listens on loopback. Set `PORT` to change ports. Set `BROWSER_PATH` to use an existing Chromium executable for tests.

## Edit content

- Update the six equipment categories and FAQ text in `content/families.json`. Each model in `content/models.json` supplies its model number, both URL variants, specifications, features, photos and original spec sheet.
- Update stories in `content/articles.json` and company, support and policy text in `content/pages.json`. Resource links and job descriptions are in `content/resources.json`. The catalog and search index are generated at build time.
- Place compressed, approved imagery in `public/images/`. Original image locations are recorded in `docs/images.json`. The two local fonts have licenses in `public/fonts/`.
- The migration checklist is `content/sitemap.json`. Keep historical paths in it even when page titles change. Test the original URLs after changing navigation.

## Publish the preview

The GitHub Pages source is GitHub Actions. The workflow builds for `/lgmgna` on pushes to main, checks the exported files and publishes only the static output. Revert an unwanted change on main and verify the next deployment. For the same path locally, export `NEXT_PUBLIC_BASE_PATH=/lgmgna` before building, testing and starting. Clear that variable before rebuilding for a root domain.

The public preview requests no search indexing. It has no custom domain. Content is a point-in-time copy, with editorial changes, of the public North American catalog and resources. Review product data, forms, privacy language, external files and redirects with their owners before a production switch. The review site depends on the existing site for live forms and on the original document hosts for downloads.
