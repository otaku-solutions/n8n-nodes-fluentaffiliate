@AGENTS.md

# n8n-nodes-fluentaffiliate — project rules

## What this is

- n8n community node for FluentAffiliate, the WordPress affiliate program plugin by WPManageNinja (affiliates, referrals, visits, payouts). Package `n8n-nodes-fluentaffiliate`, repo `otaku-solutions/n8n-nodes-fluentaffiliate`, MIT.
- Target: verified community node, installable on n8n Cloud.
- Shape: one action node (`nodes/Fluentaffiliate`, declarative with programmatic hooks), one polling trigger node (`nodes/FluentaffiliateTrigger`; FluentAffiliate has no outgoing webhooks), one credential (`credentials/FluentaffiliateApi.credentials.ts`).
- Built from the FluentCommunity package (`otaku-solutions/n8n-nodes-fluentcommunity`), itself from the FluentCRM template. `credentials/` and `nodes/Fluentaffiliate/shared/` are copied, not imported, because verified nodes can't have runtime dependencies. A fix to shared code goes to the other Fluent packages too.

## Read first

- `AGENTS.md` and `.agents/*.md`: n8n's own guidance on nodes, credentials, properties and versioning. Not repeated here; do not edit them.
- `.claude/rules/*.md`: FluentAffiliate API facts, vendor docs first, node UX, credentials and secrets, the build/lint/test gate, release and publish, branching.
- `docs/research/fluentaffiliate-api.md`: the build contract (connection, route inventory, request bodies from the plugin source, gotchas, resource → operation map, open items). `docs/research/fluentaffiliate-routes.json`: all 116 documented routes with their Pro flag.
- `docs/n8n-node-checklist.md`: every n8n requirement with its status in this repo. `docs/n8n/`: n8n's node docs and lint rules, copied.

## Commands

`npm run dev` | `build` | `lint` | `lint:fix` | `test` | `release` (rules for each are in `.claude/rules/`).

## Work tracking

Beads (`bd`, prefix `fluentaffiliate`, DoltHub remote `chowderr/fluentaffiliate`). Start with `bd list --status in_progress`, then `bd ready`. Push beads with `bd dolt push` after every change. Epic `fluentaffiliate-vgf`. Milestones: Foundation → MVP → Release → Pro. One draft PR per issue, stacked; Chowderr merges.
