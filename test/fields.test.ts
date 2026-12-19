import type { INodeProperties } from 'n8n-workflow';
import { describe, expect, it } from 'vitest';
import { Fluentaffiliate } from '../nodes/Fluentaffiliate/Fluentaffiliate.node';
import { affiliateConditionsToQuery } from '../nodes/Fluentaffiliate/shared/routing';
import { context } from './helpers';

/**
 * Field coverage: every query and body key that FluentAffiliate 1.8.0 reads for
 * a free route (docs commit 0f6f52a for query and path parameters; the plugin's
 * controllers for request bodies, which the docs leave empty) is one the node
 * can send on its default version. `page` and `per_page` come from paging, and
 * path parameters from the locators, so they are not listed.
 *
 * Left out on purpose: `with_affiliate_lists` on Payout > Get Referrals (adds a
 * second list for the admin's filter menu; the operation returns referrals),
 * `config.payout_method` on Payout > Create/Preview (only Pro registers a method
 * other than manual) and the email setting `template` (the plugin has one template).
 */
const EXPECTED: Record<string, string[]> = {
	'affiliate.getAll': ['search', 'status', 'order_by', 'order_type', 'filters'],
	'affiliate.export': ['search', 'status', 'order_by', 'order_type'],
	'affiliate.create': ['user_id', 'status', 'rate_type', 'rate', 'group_id', 'payment_email', 'bank_details'],
	'affiliate.update': ['status', 'rate_type', 'rate', 'group_id', 'payment_email', 'bank_details', 'note'],
	'affiliate.updateStatus': ['status'],
	'affiliate.getCrmOptions': ['type', 'search'],
	'affiliate.setCrmTags': ['tag_ids'],
	'affiliate.setCrmLists': ['list_ids'],
	'affiliate.getVisits': ['search', 'status', 'order_by', 'order_type'],
	'affiliate.getReferrals': ['search', 'status', 'order_by', 'order_type'],
	'affiliate.getCustomers': ['search', 'order_by', 'order_type'],
	'affiliate.getTransactions': ['search', 'status', 'order_by', 'order_type'],
	'affiliate.getChartStats': ['start_date', 'end_date'],
	'report.getChartStats': ['start_date', 'end_date'],
	'referral.getAll': ['search', 'status', 'order_by', 'order_type'],
	'referral.export': ['search', 'status', 'order_by', 'order_type'],
	'referral.create': ['affiliate_id', 'amount', 'description', 'provider', 'provider_id', 'status', 'type'],
	'referral.update': ['amount', 'description', 'status', 'type'],
	'visit.getAll': ['search', 'convert_status', 'order_by', 'order_type'],
	'visit.export': ['search', 'convert_status', 'order_by', 'order_type'],
	'payout.getAll': ['search', 'status', 'order_by', 'order_type'],
	'payout.update': ['title', 'description'],
	'payout.getReferrals': ['affiliate_id', 'search', 'order_by', 'order_type'],
	'payoutTransaction.getAll': ['search', 'status', 'order_by', 'order_type'],
	'payoutTransaction.export': ['search', 'status', 'order_by', 'order_type'],
	'payoutTransaction.updateStatus': ['status'],
	'integration.get': ['integration'],
	'integration.update': ['integration', 'config'],
	'integration.updateStatus': ['integration', 'is_enabled'],
	'integration.getProductOptions': ['integration', 'object_type', 'search', 'include_ids'],
	'lookup.searchAffiliates': ['search', 'include_ids'],
	'lookup.searchUsers': ['search', 'exclude_affiliates', 'include_ids'],
	'page.getAll': ['search'],
	'page.create': ['title'],
	'migration.start': ['migrator', 'reset_migration'],
	'migration.getStatistics': ['migrator'],
	'migration.runNextStep': ['migrator'],
	'feature.update': ['is_enabled', 'settings'],
	'emailNotification.update': [
		'email_key',
		'data.active',
		'data.subject',
		'data.is_default_body',
		'data.email_body',
	],
	'portal.updateSettings': [
		'settings.payment_email',
		'settings.bank_details',
		'settings.ref_email_notification',
	],
	'setting.installAddon': ['addon_keys'],
	'setting.enableMcpHub': ['target'],
	'setting.updateMcpSettings': ['settings.enabled'],
	'setting.updateReferralSettings': [
		'cookie_duration',
		'credit_last_referrer',
		'currency',
		'currency_symbol_position',
		'dashboard_page_id',
		'enabled_integrations',
		'exclude_discount',
		'exclude_shipping',
		'exclude_tax',
		'holding_days',
		'number_format',
		'payout_method',
		'rate',
		'rate_type',
		'referral_format',
		'referral_variable',
		'self_referral_disabled',
	].map((key) => `referral_config.${key}`),
	'setting.updateEmailSettings': [
		'admin_email',
		'body_bg',
		'content_bg',
		'content_color',
		'disable_powered_by',
		'email_footer',
		'font_family',
		'footer_content_color',
		'highlight_bg',
		'highlight_color',
		'logo',
		'reply_to_email',
		'reply_to_name',
		'send_from_email',
		'send_from_name',
		'summary_email_day',
	].map((key) => `settings.${key}`),
};

/** Keys a preSend hook sends, by operation: they have no `routing.send.property`. */
const PRE_SEND_KEYS: Record<string, string[]> = {
	'affiliate.create': ['user_id'],
	'affiliate.getAll': ['filters'],
	'referral.create': ['affiliate_id'],
	'payout.getReferrals': ['affiliate_id'],
};

const description = new Fluentaffiliate().description;
const properties = description.properties;

type Condition = { _cnd: { gte: number } };

function showsOnDefault(property: INodeProperties, resource: string, operation: string) {
	const show = property.displayOptions?.show ?? {};
	if (show.resource && !(show.resource as string[]).includes(resource)) return false;
	if (show.operation && !(show.operation as string[]).includes(operation)) return false;
	const versions = show['@version'] as Array<number | Condition> | undefined;
	return (
		!versions ||
		versions.some((rule) => (typeof rule === 'number' ? rule === 1.1 : 1.1 >= rule._cnd.gte))
	);
}

function sentKeys(property: INodeProperties, keys: Set<string>) {
	const property_ = property.routing?.send?.property;
	if (typeof property_ === 'string') keys.add(property_);
	for (const option of (property.options ?? []) as INodeProperties[]) {
		if ('type' in option) sentKeys(option, keys);
	}
}

describe('field coverage (FluentAffiliate 1.8.0)', () => {
	for (const [key, expected] of Object.entries(EXPECTED)) {
		const [resource, operation] = key.split('.');
		it(`${resource} ${operation} can send ${expected.length} fields`, () => {
			const keys = new Set<string>(PRE_SEND_KEYS[key] ?? []);
			for (const property of properties) {
				if (property.name === 'operation' || property.name === 'resource') continue;
				if (showsOnDefault(property, resource, operation)) sentKeys(property, keys);
			}
			expect([...keys]).toEqual(expect.arrayContaining(expected));
		});
	}
});

describe('affiliateConditionsToQuery', () => {
	it('sends each condition as filters[field][operator] and [value]', async () => {
		const { ctx } = context({
			'conditions.condition': [
				{ field: 'total_earnings', operator: 'gt', value: ' 100 ' },
				{ field: 'payment_email', operator: 'includes', value: 'example.com' },
				{ field: 'status', operator: 'equals', value: 'active' },
				{ field: 'visits', operator: 'lt', value: '' },
			],
		});
		const out = await affiliateConditionsToQuery.call(ctx, { url: '/affiliates', qs: { search: 'a' } });
		expect(out.qs).toEqual({
			search: 'a',
			'filters[total_earnings][operator]': 'gt',
			'filters[total_earnings][value]': '100',
			'filters[payment_email][operator]': 'includes',
			'filters[payment_email][value]': 'example.com',
			'filters[status][operator]': '=',
			'filters[status][value]': 'active',
		});
	});

	it('changes nothing without conditions', async () => {
		const { ctx } = context({});
		const out = await affiliateConditionsToQuery.call(ctx, { url: '/affiliates' });
		expect(out.qs).toEqual({});
	});
});
