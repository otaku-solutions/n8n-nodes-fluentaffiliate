<div align="center">

# 🤝 n8n-nodes-fluentaffiliate

### Run your WordPress affiliate program from n8n workflows.

**An n8n community node for [FluentAffiliate](https://fluentaffiliate.com/), the self-hosted affiliate program plugin for WordPress.** Add and approve affiliates, record referrals, build payouts and mark them paid, and read visits and program stats. Start workflows when an affiliate joins or a referral comes in. Everything runs against the FluentAffiliate REST API on your own site, with your own WordPress login.

[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](#-license)
[![Status: pre-release](https://img.shields.io/badge/status-pre--release-orange)](#-roadmap)
[![n8n community node](https://img.shields.io/badge/n8n-community%20node-EA4B71?logo=n8n&logoColor=white)](https://docs.n8n.io/integrations/community-nodes/)
[![FluentAffiliate 1.8](https://img.shields.io/badge/FluentAffiliate-1.8-2C6AE2)](https://fluentaffiliate.com/)
[![n8n 2.46.1+](https://img.shields.io/badge/n8n-2.46.1%2B-EA4B71)](#-compatibility)
[![Works as an AI agent tool](https://img.shields.io/badge/AI%20agent-tool%20ready-111)](#-operations)

</div>

---

[Installation](#-installation) ·
[Operations](#-operations) ·
[Credentials](#-credentials) ·
[Compatibility](#-compatibility) ·
[Usage](#-usage) ·
[Resources](#-resources) ·
[Version history](#-version-history)

[n8n](https://n8n.io/) is a [fair-code licensed](https://docs.n8n.io/sustainable-use-license/) workflow automation platform.

---

## ⚡ What it does

Two nodes and one credential:

- **FluentAffiliate** covers every route of the free plugin's REST API: affiliates (with their FluentCRM contact), referrals, visits, payouts, payout transactions, reports and CSV-style exports, your own affiliate account, and the program's settings, email notifications, features, pages, integrations and migrations. It does what the WordPress user behind the credential can do in FluentAffiliate.
- **FluentAffiliate Trigger** watches for new affiliates, referrals, visits and payouts, and starts your workflow once for each one.

Typical workflows:

> _"When a new affiliate signs up, check them against our customer list and approve them."_ · _"Post every new referral to Slack with the affiliate's name."_ · _"On the first of the month, build the payout for everyone over $50 and email each affiliate their amount."_ · _"Give an AI agent the tools to answer 'how is our affiliate program doing?'"_

The FluentAffiliate node can also be used as a tool by n8n AI agents.

---

## 💬 What a workflow looks like

A referral comes in, and the workflow tells the team who earned it.

<details>
<summary><b>"Post every new referral to Slack"</b>, click to expand</summary>

```
┌───────────────────────────┐    ┌────────────────────────────┐    ┌───────────────────────────┐
│ FluentAffiliate Trigger   │    │ FluentAffiliate            │    │ Slack                     │
│ Event: New Referral       │───▶│ Affiliate › Get            │───▶│ Send Message              │
│ Poll every 5 minutes      │    │ Affiliate: from trigger    │    │ #affiliates               │
└───────────────────────────┘    └────────────────────────────┘    └───────────────────────────┘
```

**Trigger output** (one item per new referral):

```json
{
  "id": 11,
  "affiliate_id": "6",
  "description": "Order #1042",
  "status": "unpaid",
  "amount": "9",
  "type": "sale",
  "provider": "manual",
  "created_at": "2026-12-05T20:05:13+00:00"
}
```

**Affiliate › Get** takes `{{ $json.affiliate_id }}` and returns (simplified):

```json
{
  "id": 6,
  "user_id": "10",
  "user_details": { "full_name": "Rita Refund", "email": "rita@example.com" },
  "status": "active",
  "rate_details": { "type": "percentage", "rate": "10", "human_readable": "10%" },
  "payment_email": "rita.pay@example.com",
  "total_earnings": "27",
  "unpaid_earnings": "9",
  "referrals": 3,
  "visits": 0
}
```

**Slack** sends: `New referral for {{ $json.user_details.full_name }}: ${{ $('FluentAffiliate Trigger').item.json.amount }}`.

</details>

> Illustrative. The IDs and fields depend on your site. Set **Output** to **Raw** to get the full FluentAffiliate record.

---

## 🎯 Why this node?

- **🧩 Covers the whole free plugin.** All 74 operations map to the free plugin's REST routes, and a test fails if a free route is ever left without one. Pro features (affiliate groups, creatives, PayPal payouts) come later, once they can be tested on a Pro site.
- **🔎 Pick, don't paste IDs.** Affiliates, WordPress users, referrals, payouts and payout transactions come from searchable lists. You can also enter an ID.
- **📐 Follows the API as documented.** Each operation sends exactly what FluentAffiliate's REST API takes. There are no hidden extra requests, and nothing is worked around. Where the API replaces a whole record on update, the node says so on the field.
- **⏱️ A trigger that doesn't replay history.** The first check after you activate a workflow only records where to start. Old affiliates and referrals never fire it.
- **🔐 Your WordPress login, nothing else.** It uses a WordPress application password. No plugin to install on the site and no third-party service in between.
- **🛡️ Works on awkward hosts.** Plain-permalink sites and hosts that block PUT, PATCH or DELETE are both handled by credential settings.
- **🤖 Agent ready.** The action node can be handed to an n8n AI agent as a tool, with short outputs that keep the agent's context small.

---

## 🧠 How it works

```
          n8n workflow
               │
   ┌───────────┴────────────┐
   ▼                        ▼
┌──────────────────┐   ┌──────────────────────────┐
│ FluentAffiliate  │   │ FluentAffiliate Trigger  │  polls on your schedule,
│ (action node)    │   │ (polling)                │  remembers the newest ID
└────────┬─────────┘   └────────────┬─────────────┘
         │  Basic auth: WordPress username + application password
         ▼                          ▼
┌───────────────────────────────────────────────────┐
│ https://your-site/wp-json/fluent-affiliate/v2/... │  or /?rest_route=... on
│ FluentAffiliate REST API on your WordPress site   │  plain-permalink sites
└───────────────────────────────────────────────────┘
```

The action node is declarative: each operation maps to one FluentAffiliate route, with small hooks that unwrap list responses, turn report numbers into plain fields and trim the output to what you asked for. The trigger reads the newest records on each poll, sorted by ID, and remembers the highest ID it saw, so it emits each record once.

---

## 📦 Installation

Follow the [installation guide](https://docs.n8n.io/integrations/community-nodes/installation/) in the n8n community nodes documentation. The package name is `n8n-nodes-fluentaffiliate`.

---

## 🧰 Operations

### FluentAffiliate node

| Resource | Operations |
|---|---|
| Affiliate | Create, Delete, Export, Get, Get CRM Contact, Get CRM Options, Get Chart Stats, Get Customers, Get Many, Get Payout Transactions, Get Referrals, Get Stats, Get Visits, Set CRM Lists, Set CRM Tags, Update, Update Status |
| Email Notification | Get Many, Update |
| Feature | Get, Get Many, Update |
| Integration | Get, Get Many, Get Product Options, Update, Update Status |
| Lookup | Search Affiliates, Search Users |
| Migration | Get Many, Get Statistics, Run Next Step, Start, Wipe All Data |
| My Affiliate Account | Get Overview, Get Payout Transactions, Get Referrals, Get Settings, Get Stats, Get Visits, Update Settings |
| Page | Create, Get Many |
| Payout | Create, Get, Get Many, Get Referrals, Preview, Update |
| Payout Transaction | Delete, Export, Export Payout File, Get Many, Mark All Paid, Update Status |
| Referral | Create, Delete, Export, Get, Get Many, Update |
| Report | Get Chart Stats, Get Stats |
| Setting | Enable MCP Hub, Get Email Settings, Get MCP Settings, Get Referral Settings, Get Registration Fields, Install Add-On, Update Email Settings, Update MCP Settings, Update Referral Settings |
| Visit | Export, Get Many |

Affiliates, users, referrals, payouts and payout transactions can be picked from a searchable list or entered by ID. Get, Get Many, Create and Update return a simplified record (10 or fewer fields) by default. Set **Output** to **Raw** for the full record, or to **Selected Fields** to choose exactly which fields come back. The ID is always included. Stats come back as one item with a plain number per stat; chart stats as one item per day.

The node can be used as a tool by n8n AI agents. Every field has a description the agent can read.

### FluentAffiliate Trigger (polling)

- New Affiliate
- New Payout
- New Referral
- New Visit

The trigger checks FluentAffiliate on the schedule you set and starts the workflow once for each new record, oldest first. The first check after you activate the workflow only records where to start, so older records don't start it.

---

## 🔐 Credentials

You need a WordPress administrator, or a user you made a FluentAffiliate manager (**FluentAffiliate > Settings > Managers**) with the permissions your workflow needs, and an application password for that user.

1. In WordPress, go to **Users > Profile > Application Passwords**, enter a name such as `n8n` and click **Add New Application Password**. Copy the password. WordPress offers application passwords only on sites served over HTTPS.
2. In n8n, create a **FluentAffiliate API** credential:
   - **WordPress URL**: your site address, such as `https://example.com`. A pasted `/wp-json/...` or `/wp-admin/...` address is fine; it's trimmed.
   - **Username**: the WordPress login name (not the email).
   - **Application Password**: the password from step 1.
3. Click **Test**. n8n reads FluentAffiliate's dashboard stats, which answer only a signed-in FluentAffiliate user, so a test that passes means the login reached the plugin.

Advanced settings, for sites that need them:

- **URL Style**: choose **Plain Permalinks** if the site uses plain permalinks (`?p=123`). Requests then go to `/?rest_route=/fluent-affiliate/v2/...`.
- **Send PUT, PATCH and DELETE as POST**: turn on if the host or a firewall blocks those methods. Requests are sent as POST with an `X-HTTP-Method-Override` header.

If the test fails with a 401 on Apache, the server may be dropping the `Authorization` header. Add this to `.htaccess`:

```
SetEnvIf Authorization "(.*)" HTTP_AUTHORIZATION=$1
```

---

## ✅ Compatibility

- n8n 2.46.1 or later. Tested on n8n 2.50.6.
- Built against the FluentAffiliate 1.8 REST API (`fluent-affiliate/v2`), free plugin.
- Node version 1.1 (package 0.3.0) puts optional fields in **Options**, **Filters**, **Additional Fields** or **Update Fields**. Workflows saved with an earlier package keep version 1 and work unchanged.

---

## 📖 Usage

- **Affiliates and users.** Creating an affiliate takes a WordPress user (the User picker lists users who aren't affiliates yet). Every other affiliate operation takes the affiliate's own ID, which is not the user ID.
- **Update Affiliate** replaces the affiliate, as FluentAffiliate's API does: status and commission type are needed every time, and a note left out is cleared.
- **Referral status.** You can set a referral to Unpaid, Pending or Rejected. Paid and Processing are set by payouts. Paid referrals, and referrals in a payout, can't be changed or deleted.
- **Payouts.** Use **Preview** to see who a payout would pay before **Create** builds it. A new payout is Processing; mark each transaction paid with **Payout Transaction › Update Status**, or all of them with **Mark All Paid**. Deleting a transaction puts its referrals back to Unpaid.
- **Money** is a decimal amount in the site's currency, not cents.
- **My Affiliate Account** acts as the WordPress user of the credential, who must be an active affiliate. Every other resource needs a FluentAffiliate manager or a WordPress administrator.
- **Set CRM Tags / Set CRM Lists** replace the affiliate's FluentCRM tags or lists with the IDs you give. They need FluentCRM on the site.
- **Exports** return up to 5,000 flat rows, one item per row, using the same filters as Get Many.
- **Update Email Settings** replaces the stored email settings: settings you leave out go back to FluentAffiliate's defaults. **Update Referral Settings** keeps settings you leave out, but always sends **Referral Variable**, because FluentAffiliate clears it when it is missing.
- **Wipe All Data** permanently deletes every affiliate, referral, visit and payout. It runs only when **Confirmation** is exactly `WIPE ALL DATA`.

---

## ❓ FAQ

- **Do I need FluentAffiliate Pro?** No. Everything in this node works on the free plugin.
- **Do I need to install anything on WordPress?** No. The node uses the REST API that FluentAffiliate already ships and a standard WordPress application password.
- **Why does the trigger do nothing on its first run?** On purpose. The first poll after activation records where to start, so it doesn't fire for every affiliate or referral you already have. Use **Fetch Test Event** in the editor to get a sample record.
- **Can it start a workflow the moment something happens?** Not yet. FluentAffiliate has no outgoing webhooks, so the trigger polls. Choose the poll interval in the trigger.
- **Does it send PayPal payouts?** No. Sending through PayPal is a Pro feature. This node builds payouts, exports a PayPal payout file (**Payout Transaction › Export Payout File**) and records payouts as paid.
- **My host blocks DELETE requests. What now?** Turn on **Send PUT, PATCH and DELETE as POST** in the credential.

---

## 🧭 Roadmap

- Pro operations (affiliate groups, creatives, lifetime customers, PayPal payouts) once they can be tested against a Pro site.

---

## 🤝 Contributing

Development docs live in [`CLAUDE.md`](CLAUDE.md), [`AGENTS.md`](AGENTS.md) and `.claude/rules/`. The API contract is [`docs/research/fluentaffiliate-api.md`](docs/research/fluentaffiliate-api.md), and [`docs/n8n-node-checklist.md`](docs/n8n-node-checklist.md) tracks every n8n requirement.

```bash
npm install
npm run dev     # n8n with this node loaded, at http://localhost:5678
npm run lint
npm run build
npm test
```

Work is tracked with **bd (beads)**: `bd ready` to find work. One branch and one pull request per issue.

This package shares its credential and request layer with [`n8n-nodes-fluentcrm`](https://github.com/otaku-solutions/n8n-nodes-fluentcrm) and [`n8n-nodes-fluentcommunity`](https://github.com/otaku-solutions/n8n-nodes-fluentcommunity). The code is copied rather than imported, because verified community nodes can't have runtime dependencies. A fix in one goes to the others.

---

## 📚 Resources

- [n8n community nodes documentation](https://docs.n8n.io/integrations/#community-nodes)
- [FluentAffiliate REST API](https://github.com/WPManageNinja/fluent-affiliate-developer-docs/tree/main/docs/restapi)
- [WordPress application passwords](https://make.wordpress.org/core/2020/11/05/application-passwords-integration-guide/)

---

## 🕓 Version history

See [CHANGELOG.md](CHANGELOG.md).

---

## 🙏 Acknowledgments

- **[FluentAffiliate](https://fluentaffiliate.com/)** by [WPManageNinja](https://wpmanageninja.com/), for the plugin and its open REST API docs. This is an independent community node, not made or supported by WPManageNinja.
- **[n8n](https://n8n.io/)**, for the workflow platform and the `@n8n/node-cli` toolchain.
- **[WordPress](https://wordpress.org/)**, for application passwords.

---

## 📜 License

**MIT.** Copyright © 2026 Otaku Solutions.
