# Read first

This is the public LGMG North America design preview. Run `npm run context` to see the branch, local changes and page counts. Source, releases and GitHub Pages output are public. Keep company systems, secrets, personal configuration, browser data and unpublished information out of the repository.

- Use Node.js 24. The App Router supports GitHub Pages, a local test inbox and the Cloudflare staging site. Use the helpers in `components/paths.ts` for internal URLs and assets.
- Keep content local and use published manufacturer documents. Preserve model numbers and rating qualifiers. Verify each photo and PDF against the model before changing them.
- Never test by submitting a live form. Keep direct customer interactions on the official site. Do not add tracking, a custom domain or production integrations without review.
- Staging uses `wrangler.staging.jsonc` on the Workers subdomain only. Keep the inbox and server submissions local. Never deploy the localhost configuration. A push to main publishes GitHub Pages, so use a separate branch for staging.
- Update the accompanying tests and documentation with behavior changes. Run the build, type check, export tests and browser checks from the README. For staging, also run the staging checks and browser tests at the deployed URL. Always verify a published change on the deployed site.
