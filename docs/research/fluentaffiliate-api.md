# FluentAffiliate REST API: build contract for n8n-nodes-fluentaffiliate

Researched 2026-12-05 from the vendor docs repo `WPManageNinja/fluent-affiliate-developer-docs` (commit 0f6f52a, 2026-11-20), the free plugin source (wordpress.org `fluent-affiliate` 1.8.0, released 2026-11-20) and the lab site (nodes-lab.anypress.site, FluentAffiliate 1.8.0 free). No Pro licence: Pro routes are listed, not tested.

## 1. Connection

- Base: `{site}/wp-json/fluent-affiliate/v2`, or `{site}/?rest_route=/fluent-affiliate/v2/...` on plain-permalink sites.
- Auth: WordPress application password over HTTP Basic (`username:app_password`). HTTPS required. Some Apache hosts strip `Authorization`; the fix (`SetEnvIf Authorization ...`) is in the credential's notice.
- Method override: the plugin's own admin sends PUT, PATCH and DELETE as POST with `X-HTTP-Method-Override`; the credential's toggle does the same for hosts that block those methods.
- Credential test: `GET /reports/dashboard-stats`. `ReportPolicy` lets in any user with at least one FluentAffiliate permission. 200 with the app password, 401 `rest_forbidden` without it or with a wrong one (live, 2026-12-05).

## 2. Shape of requests and responses

- Lists: `page`, `per_page` (clamped by `Helper::clampPerPage`), `search`, `status`, `order_by`, `order_type` (`ASC`/`DESC`). The response is a Laravel paginator under a key: `affiliates`, `referrals`, `visits`, `payouts`, `transactions`, `customers` (`{ current_page, data, last_page, per_page, total, ... }`).
- Single records come wrapped: `{ affiliate }`, `{ referral }`, `{ payout }`, `{ transaction }`. Writes add `message`.
- Delete answers `{ message }`.
- Money: decimal amounts in the site currency (settings `currency`, default USD), sent as numbers and returned as strings or numbers. Not cents.
- Timestamps: ISO 8601 with offset in JSON (`2026-12-05T19:44:15+00:00`).
- Errors (live, 2026-12-05): 401 `rest_forbidden` (bad login); 404 `{"message":"Not found."}` (missing record, from `findOrFail`); 404 `rest_no_route` (Pro route on a free site); 422 `{message}` (business refusal, e.g. "This user is already an affiliate"); 422 `{field: {rule: message}}` (validation).

## 3. Route inventory

116 routes in 12 modules (`fluentaffiliate-routes.json` lists them all with the Pro flag from the docs). Free routes the node uses or may use:

| Module | Routes (free) | Pro routes |
|---|---|---|
| Affiliates | list, export, create, get, update, update status, delete, stats, statistics (chart), referrals, visits, transactions, customers, CRM contact/options/tags/lists (needs FluentCRM) | customer search, link, unlink (lifetime commissions) |
| Referrals | list, export, create, get, update, delete | |
| Payouts | list, validate config (preview), process (create), get, update, referrals, transactions, transactions export, update transaction, mark all paid (bulk-action), delete transaction | PayPal send, sync, recover batch, mark not sent |
| Visits | list, export | |
| Reports | dashboard stats, dashboard chart stats | |
| Portal | the logged-in affiliate's own stats, referrals, transactions, visits, settings | portal creatives |
| Settings, MCP | admin configuration (emails, features, integrations, pages, referral config, migrations, registration fields, MCP) | groups, creatives, connected sites, licence, managers, captcha, PayPal settings |

Left out of the node on purpose: exports (the same records as the lists, CSV-shaped), Portal (acts as the logged-in affiliate, not useful from a server), Settings/MCP/migrations (site admin, not automation), CRM tag and list sync (FluentCRM has its own node).

## 4. Events (trigger)

No outgoing webhooks in free or Pro, and no subscription API. WordPress actions exist (`fluent_affiliate/affiliate_created`, `referral/...`) but only PHP code can hook them. The trigger polls lists sorted by `id` descending; IDs only grow, so the cursor is the newest ID.

## 5. Request bodies (from the source, 1.8.0) and docs mismatches

The OpenAPI files give every request body as an empty object. Fields below are from the controllers.

- **Create Affiliate** `POST /affiliates`: `user_id` (required, WordPress user), `status` (required: `pending`, `active`, `inactive`), `rate_type` (required: `default`, `group`, `flat`, `percentage`), `rate` (required for flat and percentage, number ≥ 0), `group_id` (required for group; groups are Pro), `payment_email` (required unless the payout method is bank transfer), `bank_details` (required when it is). Returns `{ message, affiliate }`.
- **Update Affiliate** `PATCH /affiliates/{id}`: replaces the record. `status`, `rate_type` required; `rate` for flat/percentage; `group_id` for group; `payment_email` per the registration field settings (PayPal); `bank_details` (bank transfer); `note` (cleared when left out).
- **Update Affiliate Status** `PATCH /affiliates/{id}/status`: `status` (`pending`, `active`, `inactive`). The same status again is a 422.
- **Delete Affiliate**: refused (422) when the affiliate has paid referrals or referrals in a payout. Deletes the affiliate's visits and referrals; keeps transactions.
- **Create Referral** `POST /referrals`: `affiliate_id`, `amount` (≥ 0), `status` (`unpaid`, `pending`, `rejected`), `type` (`sale`, `opt_in`) required; `description`, `provider` (default `manual`), `provider_id` optional.
- **Update Referral** `PATCH /referrals/{id}`: `amount`, `status`, `type` required; `description` optional. Refused for a paid referral or one in a payout.
- **Delete Referral**: refused for a paid referral or one in a payout.
- **Process Payout** `POST /payouts/process-payout` and **Validate Payout Config** `POST /payouts/validate-payout-config`: one `config` object: `title` (required, ≤ 255), `description` (required), `affiliate_ids` (array), `start_date`, `end_date`, `min_payout` (≥ 0), `ignore_holding_period` (`yes`/`no`). Process creates a payout with status `processing` and one transaction per affiliate.
- **Update Payout** `PATCH /payouts/{id}`: `title` (3–255) and `description` (3–500), both required.
- **Update Payout Transaction** `PATCH /payouts/{id}/transactions/{transaction_id}`: `status` (`processing`, `paid`).
- **Mark All Paid** `PATCH /payouts/{id}/transactions/bulk-action`: no body.

### 5a. Query parameters (field audit, 2026-12-19, plugin 1.8.0, docs 0f6f52a)

Every query key a free controller reads, checked against the node (test `test/fields.test.ts`):

- Lists: `search`, `order_by`, `order_type` on affiliates, referrals, visits, payouts and transactions (also each affiliate's referrals, visits, transactions and customers, a payout's referrals and transactions, and the exports). `order_by` takes any column (`sanitize_sql_orderby`), except customers (`id`, `created_at`, `email`) and affiliates (their own list).
- `status`: affiliates, referrals, payouts, transactions. An affiliate's visits take `status` = `converted`/`not_converted`; the visit list and export take `convert_status` instead.
- Search syntax on referrals, visits, payouts and transactions: plain text matches the searchable columns, `column:value` is a LIKE on one column (fillable columns and `id`), `column=value` an exact match (fillable columns only, so `id=5` matches nothing).
- Affiliates `GET /affiliates`: `filters[<key>][operator|value]` for `total_earnings`, `unpaid_earnings`, `referrals`, `visits`, `payment_email`, `status` (operators `includes`, `not_includes`, `gt`, `lt`, `=`, `!=`, `IN` with an array) and `group` (Pro). A condition whose value is `0` is skipped (`! $value`), so "earnings > 0" can't be asked (seen live 2026-12-19).
- Pickers: `include_ids[]` on `/settings/options/affiliates`, `/settings/options/users` (max 20) and `/settings/integration/product_cat_options` (string IDs allowed).
- Body extra: `referral_config.enabled_integrations` (array of integration keys) replaces the list of integrations that track sales and turns each listed one on.
- Not exposed on purpose: `with_affiliate_lists=yes` on a payout's referrals (adds the admin filter menu's affiliate list), `config.payout_method` on payouts (only Pro registers a method besides `manual`), email setting `template` (one template exists).

Docs mismatches to report to WPManageNinja (wordpress.org forum, one topic):

1. Every request body in the OpenAPI files is an empty object (47 routes).
2. The referral `status` enum in responses (`pending, approved, rejected, paid`) is not what the plugin uses (`unpaid, pending, rejected, paid, processing, cancelled`).
3. (Bug, not docs) Update Referral Settings without `referral_variable` saves it as an empty string: `SettingController::saveReferralConfig` runs `preg_replace` on the missing value (1.8.0, seen live 2026-12-06).
4. The OpenAPI files give every list the same four query parameters (`per_page`, `page`, `search`, `status`). Several lists ignore `search`/`status` (portal lists, customers' `status`, features, integrations, migrations, email notifications), the visit list's filter is `convert_status`, and the real `order_by`, `order_type`, `filters`, `include_ids` and `exclude_affiliates` parameters are missing (2026-12-19).
5. (Bug) Affiliate list `filters[...]`: a condition whose value is `0` is ignored (2026-12-19).

## 6. Resource → operation map

| Resource | Operations | Routes |
|---|---|---|
| Affiliate | Create, Delete, Get, Get Many, Update, Update Status, Get Stats, Get Referrals, Get Visits, Get Transactions, Get Customers | `/affiliates...` |
| Referral | Create, Delete, Get, Get Many, Update | `/referrals...` |
| Visit | Get Many | `/visits` |
| Payout | Create, Preview, Get, Get Many, Update, Get Referrals | `/payouts...` |
| Payout Transaction | Get Many, Update Status, Mark All Paid, Delete | `/payouts/{id}/transactions...` |
| Report | Get Stats, Get Chart Stats | `/reports...` |
| Trigger | New Affiliate, New Referral, New Visit, New Payout | lists, by `id` |

Added in 0.2.0 (every free route, test "free API coverage"):

| Resource | Operations | Routes |
|---|---|---|
| Affiliate | Export, Get CRM Contact, Get CRM Options, Set CRM Lists, Set CRM Tags | `/affiliates/export`, `/affiliates/{id}/crm-*` |
| Referral, Visit, Payout Transaction | Export (+ Export Payout File) | `*/export`, `/payouts/{id}/transactions-export`, `/payouts/{id}/export` |
| My Affiliate Account | Get Overview, Get Payout Transactions, Get Referrals, Get Settings, Get Stats, Get Visits, Update Settings | `/portal/*` |
| Setting, Email Notification, Feature, Page, Lookup | settings reads and writes | `/settings/*` |
| Integration, Migration | Get, Get Many, Get Product Options, Update, Update Status; Get Many, Get Statistics, Start, Run Next Step, Wipe All Data | `/settings/integration*`, `/settings/migrations*` |

Pro, later (issue fluentaffiliate-4nq): Affiliate Group, Creative, lifetime customer link/unlink, PayPal payout sending.

## 7. Lab data (nodes-lab, permanent, 2026-12-05)

- Affiliates 1 Lab Member (active, default rate), 2 Cora Active (active, 25%), 3 Penny Pending (pending), 4 Blake Blocked (inactive, flat 10), 5 Dana Second (active, flat 15).
- Referrals 1–6 (manual): 1 unpaid 12.50 and 2 pending 30 (affiliate 1); 3 unpaid 45 and 4 rejected opt-in (affiliate 2); 5 and 6 (affiliate 5) in payout 1.
- Visits 1–3 for affiliates 1, 2 and 5 (UTM newsletter/email).
- Payout 1 "Lab payout November" (processing, affiliate 5, 17.00).
- Added by the live node test (2026-12-05): affiliate 6 Rita Refund (WP user 10, active, 10%); referral 7 (affiliate 6, 20, paid in payout 2) and referrals 10, 11 (affiliate 6, unpaid, trigger test); payout 2 "Lab payout December" (all paid). WP user 11 Carl Cancel was made an affiliate and deleted again by the test, so it stays free for Create Affiliate checks.
- Added by the 0.2.0 live test (2026-12-06): affiliate 8 = the lab admin (WP user 1, active), so My Affiliate Account can be tested; page 38 "Lab Affiliate Portal". FluentCRM tags/lists were set on an affiliate's contact. Referral variable stays `ref`.
- Infisical prod `/n8n-nodes-fluentaffiliate`: WP_URL, WP_USER, WP_APP_PASSWORD (application password "n8n-nodes-fluentaffiliate" on the lab admin).

## 8. Open items

- Pro routes: untested until a Pro licence exists.
- Bank-transfer sites: Create/Update need `bank_details` instead of `payment_email`; the lab pays by PayPal, so only that path is tested.
