# Launch review

Staging accepts fictional examples only. Its forms do not submit to the live site. Official links open separately. Use the live channels for genuine requests only. An external destination can change independently of this repository.

## Validate before switching the domain

| Area | What to verify in an isolated environment |
| --- | --- |
| Sales | The home and equipment quote buttons preserve the selected model. Both sales links open the same official destination. The staging preview shows the public field labels and appends equipment details to the message. Before connecting a new form, confirm whether it creates a lead or a deal, who owns it, how to match existing contacts and where website and referral values go. Verify follow-up and marketing consent separately. |
| Service, Parts and Media | Check the full request reaches the right restricted queue before a staff alert. Test notification failure and retry with the same receipt. Confirm the external Media destination with the owner. |
| Warranty | Keep registration and claim filing separate. Verify signature, date, retained documents, access and customer confirmation. Preserve the two regional claim forms and their instructions. |
| Staff | Confirm departmental access and history retention. Test with an authorized user and a user from another department. Preserve a verified export before retiring the old inbox. |
| Manuals | Check the exact North American edition for each model in each of the five manufacturer searches. Never substitute a spec sheet for a manual. |
| Service bulletins | Require an approved document and an authoritative affected-machine list. Resolve conflicts before publishing. A missing match cannot establish safety or repair status. |
| Marketing | Confirm newsletter list, signup consent and unsubscribe behavior. Check the survey destination and article publishing process. Refresh the content inventory before switching. |
| Search | Keep staging excluded. For the live domain validate all preferred URLs, legacy links, social previews, redirects, sitemap and crawl directives. Replace links that would point back to a retired form. |
| Privacy | Review retention and access with the form owners. Document which measurement tools are approved and test consent choices before enabling any tags. |

## Measurement review

The preview has no measurement scripts or tracking events. Keep existing production container IDs and user details outside this project. If measurement is approved, test first with synthetic actions in a separate property.

| Action | Count only after | Exclude |
| --- | --- | --- |
| Quote or support inquiry | The receiving system accepts a unique receipt | Sample buttons, validation failures and retries |
| Newsletter signup | The provider confirms subscription | Opening the signup form |
| Document download | A file request succeeds | Searches, missing documents and failed responses |

Verify the network trace before consent, after refusal and after revocation. No optional requests should occur in any of those states. Never include serial numbers, search terms, form values, signatures, email addresses or full query strings. Verify the consent and analytics configuration on the live build separately.

## Release and rollback

1. Recheck both site inventories and investigate any new paths. Run all three builds and checks in the README sequentially.
2. Verify the staging Worker has only the expected self-reference and static assets. Save the previous version identifier and verify the new version after deployment.
3. If staging fails, restore the previous staging version and repeat hosted checks. The staging workflow must never apply the local configuration or change a production route.
