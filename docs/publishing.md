# Local Article Publishing Workflow

This workflow lets Marketing draft a new blog post or press release offline as safe plain-text JSON. A reviewer then validates and adds the draft to `content/articles.json`. Existing articles are never edited, and nothing is published automatically.

## 1. Prepare the lead photo

Create two WebP files in `public/images/` using the same base identifier.

- `public/images/<id>.webp` for the full article image
- `public/images/<id>-sm.webp` for the card thumbnail

Use a clear, unique base name with letters, numbers, and hyphens only (for example `winter-fleet-tips`). Keep the exact same letter case on both files. Verify the photo matches the article topic and every equipment model mentioned.

## 2. Draft the article in Article Desk

Open `scripts/article-desk.html` directly in a web browser. It works completely offline with no internet calls and no browser storage.

1. Choose **Blog post** or **Press release**.
2. Enter the headline, page slug, author, and publish date.
3. Click **Pick local webp** and select the matching file (or both the base and `-sm` files) from `public/images/`. The editor never fills a sample photo automatically, and typing an identifier clears any earlier preview until you inspect the file.
4. Check the confirmation box after verifying the photo matches the article and any model shown.
5. Add plain-text paragraphs, headings, and lists (one item per line). Do not paste HTML tags or Markdown syntax.
6. Click **Download JSON draft** to save `<slug>.json`. Use **Open draft** later if you need to edit a saved file.

Send `<slug>.json` along with both `.webp` files to the site maintainer.

## 3. Validate and import the draft

Requires Node.js 24. Run a dry run first from the repository root.

    node scripts/import-article.mjs path/to/your-slug.json

The importer checks JSON structure, required fields, calendar dates, plain-text rules (rejecting HTML and Markdown), collisions against all routes, forms, lookups, and aliases (case-insensitively), and the presence and case of both `.webp` files. It also flags placeholders and catalog model images, and blocks reusing an image already assigned to another article unless `--allow-shared-image` is passed after confirming the photo matches.

Review any warnings, then add the entry to `content/articles.json`.

    node scripts/import-article.mjs path/to/your-slug.json --write

The script inserts the new article in date order using the existing `content/articles.json` conventions and leaves all existing entries unchanged. Pass `--root <dir>` when testing against another copy of the repository.

## 4. Build, test, and publish

Adding an article to `content/articles.json` automatically generates its static page and search index entry during the next build.

1. Run `node --test tests/article-import.test.mjs`.
2. Run the build, type check, export tests, and browser checks documented in the repository README.
3. Open the new article locally and confirm the text, layout, search listing, and photo look right.
4. Follow the repository review and staging process before publishing, and verify the live article after deployment.
