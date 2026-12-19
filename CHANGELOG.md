# Changelog

## 0.4.0 (2026-12-19)

Every query and body field FluentAffiliate reads for a free route is now in the node (field-by-field audit against the 1.8.0 docs and source).

- Affiliate › Get Many: Conditions on total or unpaid earnings, referrals, visits, payment email or status (contains, equals, greater than and so on).
- Affiliate › Get Referrals, Get Visits and Get Payout Transactions: Search, Sort By and Sort Direction filters. Get Visits can also filter by Converted.
- Affiliate › Get Customers: Sort By and Sort Direction.
- Payout › Get Many and Visit › Get Many/Export: Sort By. Payout › Get Referrals: Search, Sort By and Sort Direction.
- Payout Transaction › Get Many and Export: Search, Sort By and Sort Direction.
- Lookup › Search Affiliates and Search Users, Integration › Get Product Options: Include IDs.
- Setting › Update Referral Settings: Enabled Integrations.
- Repository, homepage and documentation links now point to github.com/otaku-solutions.

## 0.3.0 (2026-12-08)

Changes asked for by n8n's verification review.

- New node version 1.1: optional fields now sit in a collection (Options, Filters, Additional Fields or Update Fields) instead of at the top of the form. Workflows saved with an earlier version keep node version 1 and work as before.
- Version 1.1 adds Return All and Limit to every list FluentAffiliate returns in one response (exports, lookups, pages, features, email notifications, integrations, CRM and product options).
- My Affiliate Account › Update Settings: Referral Emails is marked required, because FluentAffiliate needs it on every update.

## 0.2.0 (2026-12-06)

The node now covers every route of the free FluentAffiliate REST API (74 operations).

- Affiliate: Export, Get CRM Contact, Get CRM Options, Set CRM Lists, Set CRM Tags.
- Referral, Visit and Payout Transaction: Export. Payout Transaction: Export Payout File (PayPal format).
- New resource My Affiliate Account: Get Overview, Get Payout Transactions, Get Referrals, Get Settings, Get Stats, Get Visits, Update Settings.
- New resource Setting: email, MCP and referral settings, registration fields, Enable MCP Hub, Install Add-On.
- New resources Email Notification, Feature, Page and Lookup.
- New resources Integration (Get, Get Many, Get Product Options, Update, Update Status) and Migration (Get Many, Get Statistics, Start, Run Next Step, Wipe All Data).

## 0.1.2 (2026-12-05)

- The FluentAffiliate logo now fills its tile in the editor, instead of showing as a small blue square.

## 0.1.1 (2026-12-05)

- Credential and node documentation links now open the README's Credentials section.

## 0.1.0 (2026-12-05)

First release.

- FluentAffiliate API credential: application password, plain-permalink sites, method override.
- FluentAffiliate node: Affiliate resource (Create, Delete, Get, Get Many, Update, Update Status, Get Stats, Get Chart Stats, Get Referrals, Get Visits, Get Payout Transactions, Get Customers), Referral resource (Create, Delete, Get, Get Many, Update), Report resource (Get Stats, Get Chart Stats) and Visit resource (Get Many).
- FluentAffiliate node: Payout resource (Create, Get, Get Many, Get Referrals, Preview, Update) and Payout Transaction resource (Delete, Get Many, Mark All Paid, Update Status).
- FluentAffiliate Trigger: polls for New Affiliate, New Referral, New Visit and New Payout (newest ID cursor).
