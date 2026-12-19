# LGMG North America review

[Open staging](https://staging.lgmgna.workers.dev/). Look for the **Staging** banner. Choose **Use sample data** on forms. Test entries stay in your browser until you leave the page or reset the form. No email, lead, claim or registration is created.

## What to try

| Start | Try | Expected result |
| --- | --- | --- |
| Equipment | Compare two or three models, switch photos and request a quote or parts | The model carries through to the form. An unknown model cannot inject a value. |
| Sales | [Start a T65J-H quote](https://staging.lgmgna.workers.dev/Sales-Inquiry/?model=T65J-H), choose **Use sample data** and **Preview quote request**. Select **Edit request** and clear the referral source. | Staging displays all nine fields. The message includes the model, quantity and timing when provided. Editing preserves your entries. A missing referral prevents a second preview. **Start again** clears contact details. |
| Support | Search for DEMO-001, then DEMO-002. Download each PDF. Try DEMO-00. | H1056 has SAMPLE-A and SAMPLE-C. T65J-H has SAMPLE-B. Each PDF should match the model, sample serial and reference. An incomplete serial returns no match. |
| Manuals | Try H1056 and A30JE across the five document types | A fictional listing or a no-sample message. The original manufacturer spec sheet is available separately. |
| Forms | Leave fields blank, use sample data and clear the quote referral field. Try a malformed website URL, then leave it blank | Field errors, confirmation and restart. Only local Cloudflare mode writes an inbox entry. |
| Warranty | Review the five PDFs, try registration and a sample claim | No actual registration, signature, eligibility check or claim. |
| News and resources | Search by title, author or date. Open a gallery image and reveal a share link. | Local pages and images. A share link can be copied. Labeled video links open YouTube. |
| Downloads | Open a model sheet, inspection form, job description or brochure | The 43 original documents and three fictional bulletin PDFs have verified hashes. The brochure loads only on request. |

## What the preview covers

There are 27 equipment models, six equipment families and 23 articles. The 12 forms use sample information and cannot deliver a request. The quote demo includes the nine original sales fields. Name, email, city, state or province, company name and referral source are required. Phone, website, message and the three equipment and timing questions are optional. The official sales link opens a separate page without copying your entries. The serial and document searches show fictional results. Original manufacturer documents are available separately. The preview does not verify job availability, warranty eligibility or service instructions.

On staging, official links open a real site or app. Do not send test requests there. Manual searches, the manufacturer bulletin tool, the survey and video links open in a separate tab. The preview does not embed third-party scripts. Some original documents contain printed contact details. To report an issue, include the staging page URL, device, browser, what you tried, what you expected and a screenshot with no personal information.

## Checks

- Static export tests cover the 110 original paths and all added content routes, original model aliases, search reachability, headings, local anchors, form behavior without a server, document hashes and browser asset paths. They reject Cloudflare inbox code in the public bundle.
- Browser checks exercise all 12 workflows (including quote-form referral validation, optional website URL behavior and optional quoting context), both lookups, keyboard navigation, filters, comparison, image switching, archives, galleries, service details, downloads and mobile navigation. Outbound and non-read requests are blocked in the static tests. Width checks cover every content route at 320 px and representative pages and all workflows through 1440 px.
- Local Cloudflare tests use the loopback server only. They verify all 117 content routes, D1 read-back for each form, bad origins and input, retry safety, conflict handling, and R2 full and partial reads. Static exports omit the three Cloudflare-only JavaScript entry points.
- Staging checks cover all 117 pages on the hosted Next.js build, the linked files and their media types, all 43 original PDF hashes and three sample PDF hashes, partial brochure reads, indexing exclusions and the absence of the local-only routes. No hosted test sends a form request.

## Before a production release

Follow the [launch review](launch-review.md).

Confirm approved content, forms and recipients, consent requirements, access controls, the document library and the authoritative serial lookup. Test any approved integrations in isolation. Review redirects, accessibility, privacy, indexing and rollback separately before any production change.

The [OpenNext adapter](https://opennext.js.org/cloudflare/get-started) runs the Next.js application on Cloudflare Workers. The brochure exceeds the [single-file limit](https://developers.cloudflare.com/workers/platform/limits/). Staging streams its original bytes from three static parts. The local inbox build uses emulated R2 and the static build serves the original file directly.

[Prepare a new article offline](publishing.md) or review the [launch checklist](launch-review.md). The sitemap and link previews use staging addresses. Indexing stays off during review.
