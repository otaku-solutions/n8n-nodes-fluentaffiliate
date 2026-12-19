---
paths: ["nodes/**", "credentials/**", "test/**", "docs/research/**"]
---
# FluentAffiliate API facts

The facts every request has to respect. Full detail and sources: `docs/research/fluentaffiliate-api.md`. Add each newly verified quirk to the list below, with the date and how it was verified.

- Docs: https://github.com/WPManageNinja/fluent-affiliate-developer-docs (`docs/restapi/`, one page and one OpenAPI file per route). The OpenAPI files document paths, query parameters and responses but leave every request body empty, so request fields come from the free plugin source (wordpress.org `fluent-affiliate`, controllers in `app/Http/Controllers/`, routes in `app/Http/Routes/api.php`). Where the docs and the source differ, the source and the live lab win; note the difference in research §5 for the vendor report.
- Auth: WordPress application password over HTTP Basic, against `{site}/wp-json/fluent-affiliate/v2`. The username is the WP login, not the email. Plain-permalink sites need `?rest_route=`. Credential test: `GET /reports/dashboard-stats` (`ReportPolicy`: any FluentAffiliate permission).
- Authorization is FluentAffiliate's own policies: `AffiliatePolicy`, `ReferralPolicy`, `PayoutPolicy`, `VisitPolicy`, `ReportPolicy`; WordPress administrators pass all of them, managers need the matching FluentAffiliate permission. Settings routes need `AdminPolicy`.
- IDs: an affiliate has its own ID (`fa_affiliates.id`), separate from its WordPress `user_id`. Creating an affiliate takes the WordPress user ID; every other affiliate route takes the affiliate ID.
- Pagination: `page` + `per_page` in the query string, clamped by `Helper::clampPerPage`. Lists are Laravel paginators wrapped in a resource key (`affiliates.data`, `referrals.data`, `visits.data`, `payouts.data`, `transactions.data`).
- Errors: 401 `rest_forbidden` for a bad or missing login. A missing record is 404 `{"message":"Not found."}`. Business refusals are 422 with only `message`. Validation errors are 422 with a field → rule → message map. A Pro route on a free site is 404 `rest_no_route`.
- Money is a decimal amount in the site currency (not cents), returned as a string or number.
- Verified quirks (add each one as it is found, with the date and how it was verified):
  - Request bodies are undocumented in the OpenAPI files (`"type": "object"` with no properties) for all 47 routes that take one (docs commit 0f6f52a, 2026-12-05).
  - Referral statuses: Create and Update take `unpaid`, `pending` or `rejected`; `paid` and `processing` are set by payouts. The docs' response enum (`pending, approved, rejected, paid`) is wrong: there is no `approved` (source 1.8.0 + live, 2026-12-05).
  - Update Affiliate replaces the record: `status` and `rate_type` are required every time, `rate` when the rate type is flat or percentage, and `payment_email` when the site pays by PayPal; `note` is cleared when left out (source 1.8.0, 2026-12-05).
  - Update Affiliate Status to the status it already has is a 422 "Affiliate status is already set to this value" (live, 2026-12-05).
  - Creating an affiliate for a user who already is one is a 422 "This user is already an affiliate" (live, 2026-12-05).
  - Process Payout and Validate Payout Config read their fields from a nested `config` object (source 1.8.0 + live, 2026-12-05).
  - Portal routes (`/portal/*`, My Affiliate Account) are 403 unless the credential's WordPress user is an active affiliate (live, 2026-12-06).
  - Set CRM Tags / Lists replace the contact's whole set with the IDs sent (source 1.8.0 + live, 2026-12-06).
  - Update Email Settings replaces the stored option; keys left out fall back to defaults. Update Referral Settings merges with the stored values (source 1.8.0, 2026-12-06).
  - Update Referral Settings without `referral_variable` saves it as an empty string (`preg_replace` on null), which breaks referral links. The node sends it every time; vendor bug, to report (source 1.8.0 + live, 2026-12-06).
  - Exports return at most 5,000 flat rows under `affiliates`, `referrals`, `visits` or `transactions` (source 1.8.0, 2026-12-06).
  - Migration Start is a 422 when FluentAffiliate already has data; Run Next Step is a 422 "Invalid stage" before a Start (live, 2026-12-06). Enable MCP Hub is a 422 when FluentHub is not active (live, 2026-12-06).
  - Affiliate list `filters[<field>][operator|value]` skips a condition whose value is `0`; search `column=value` matches only fillable columns (`id=5` finds nothing, `id:5` works) (source 1.8.0 + live, 2026-12-19).
  - An n8n option value starting with `=` is read as an expression, so the node stores the `=` operator as `equals` and maps it (live, 2026-12-19).
  - List timestamps come back as ISO 8601 UTC with an offset (`2026-12-05T19:44:15+00:00`), and record IDs only grow, so the trigger cursor is the newest ID (live, 2026-12-05).

- No workarounds (Chowderr, 2026-12-04): follow each route as documented. No pre-reads to fill required fields, no read-backs to return a record the API doesn't return, no lookups to translate an ID the API takes directly. If the API misbehaves, verify it on the lab against the latest plugin version and its changelog, then report it to WPManageNinja on the plugin's wordpress.org forum.

- Pro operations: every operation that needs FluentAffiliate Pro says so at the start of its description ("Requires FluentAffiliate Pro."), and a 404 `rest_no_route` on a Pro route becomes "This operation needs FluentAffiliate Pro".
