import type { INodeProperties } from 'n8n-workflow';
import { IF_SET, operationRouting, YES_NO } from '../../shared/routing';
import { INTEGRATIONS } from '../integration';

/**
 * Site-wide settings (`/settings/*`, FluentAffiliate's `AdminPolicy`): referral
 * and email settings, registration fields, MCP and add-ons. Email
 * notifications, features, pages and pickers have resources of their own.
 */
const show = (operation: string[]) => ({ resource: ['setting'], operation });

const yesNoOption = (displayName: string, name: string, description: string, property: string) => ({
	displayName,
	name,
	description,
	type: 'boolean' as const,
	default: false,
	routing: { send: { type: 'body' as const, property, value: YES_NO } },
});

export const settingOperations: INodeProperties = {
	displayName: 'Operation',
	name: 'operation',
	type: 'options',
	noDataExpression: true,
	displayOptions: { show: { resource: ['setting'] } },
	options: [
		{
			name: 'Enable MCP Hub',
			value: 'enableMcpHub',
			action: 'Enable MCP hub',
			description:
				"Turn on FluentAffiliate in the FluentHub MCP server, so AI apps connected to FluentHub can use it. Needs FluentHub on the site and a WordPress administrator's login.",
			routing: operationRouting({ method: 'POST', path: '/settings/mcp/enable-hub' }),
		},
		{
			name: 'Get Email Settings',
			value: 'getEmailSettings',
			action: 'Get email settings',
			description:
				'Get the sender, reply-to, admin recipients, footer and design used by every FluentAffiliate email',
			routing: operationRouting({ method: 'GET', path: '/settings/email-config', rootProperty: 'settings' }),
		},
		{
			name: 'Get MCP Settings',
			value: 'getMcpSettings',
			action: 'Get MCP settings',
			description:
				"Get whether FluentAffiliate's own MCP server is on, its endpoint URL, and the MCP adapter and FluentHub status",
			routing: operationRouting({ method: 'GET', path: '/settings/mcp' }),
		},
		{
			name: 'Get Referral Settings',
			value: 'getReferralSettings',
			action: 'Get referral settings',
			description:
				'Get the default commission rate, cookie duration, holding days, referral link format, currency and payout method',
			routing: operationRouting({ method: 'GET', path: '/settings/referral-config', rootProperty: 'config' }),
		},
		{
			name: 'Get Registration Fields',
			value: 'getRegistrationFields',
			action: 'Get registration fields',
			description: 'Get the fields of the affiliate signup form and its settings',
			routing: operationRouting({ method: 'GET', path: '/settings/registration-fields' }),
		},
		{
			name: 'Install Add-On',
			value: 'installAddon',
			action: 'Install plugins',
			description:
				'Install and activate WPManageNinja plugins that work with FluentAffiliate, from wordpress.org. Needs a login that may install and activate plugins.',
			routing: operationRouting({ method: 'POST', path: '/settings/addons/install' }),
		},
		{
			name: 'Update Email Settings',
			value: 'updateEmailSettings',
			action: 'Update email settings',
			description:
				'Save the email settings. Settings left out go back to their defaults, so send every setting you want to keep.',
			routing: operationRouting({ method: 'POST', path: '/settings/email-config', rootProperty: 'settings' }),
		},
		{
			name: 'Update MCP Settings',
			value: 'updateMcpSettings',
			action: 'Update MCP settings',
			description:
				"Turn FluentAffiliate's own MCP server on or off for AI agents. Needs a WordPress administrator's login.",
			routing: operationRouting({ method: 'POST', path: '/settings/mcp' }),
		},
		{
			name: 'Update Referral Settings',
			value: 'updateReferralSettings',
			action: 'Update referral settings',
			description:
				"Change referral settings. Settings left out keep their current values, except 'Referral Variable', which is always sent.",
			routing: operationRouting({ method: 'POST', path: '/settings/referral-config', rootProperty: 'config' }),
		},
	],
	default: 'getReferralSettings',
};

const referral = (property: string, value = '={{ $value }}') => ({
	send: { type: 'body' as const, property: `referral_config.${property}`, value },
});

const email = (property: string, value = '={{ $value }}') => ({
	send: { type: 'body' as const, property: `settings.${property}`, value },
});

export const settingFields: INodeProperties[] = [
	{
		// FluentAffiliate 1.8.0 saves an empty referral variable when the request leaves it out,
		// so the API needs it on every update (verified live and in source, 2026-12-06).
		displayName: 'Referral Variable',
		name: 'referralVariable',
		description:
			'The query parameter of referral links, such as ref in ?ref=12. Letters, hyphens and underscores only. FluentAffiliate needs it on every update and clears it when it is left out.',
		type: 'string',
		required: true,
		default: 'ref',
		placeholder: 'e.g. ref',
		displayOptions: { show: show(['updateReferralSettings']) },
		routing: referral('referral_variable'),
	},
	{
		displayName: 'Settings',
		name: 'referralSettings',
		type: 'collection',
		placeholder: 'Add Setting',
		default: {},
		displayOptions: { show: show(['updateReferralSettings']) },
		options: [
			{
				displayName: 'Cookie Duration (Days)',
				name: 'cookieDuration',
				description: 'How many days a visit through a referral link still earns a commission',
				type: 'number',
				typeOptions: { minValue: 0 },
				default: 30,
				routing: referral('cookie_duration'),
			},
			{
				displayName: 'Credit Last Referrer',
				name: 'creditLastReferrer',
				description:
					'Whether the last referral link a visitor used gets the commission, instead of the first',
				type: 'boolean',
				default: true,
				routing: referral('credit_last_referrer', YES_NO),
			},
			{
				displayName: 'Currency',
				name: 'currency',
				description: 'The three-letter currency code of commissions',
				type: 'string',
				default: 'USD',
				placeholder: 'e.g. USD',
				routing: referral('currency'),
			},
			{
				displayName: 'Currency Symbol Position',
				name: 'currencySymbolPosition',
				type: 'options',
				options: [
					{ name: 'Left', value: 'left' },
					{ name: 'Right', value: 'right' },
				],
				default: 'left',
				routing: referral('currency_symbol_position'),
			},
			{
				displayName: 'Enabled Integrations',
				name: 'enabledIntegrations',
				description:
					"The plugins FluentAffiliate tracks sales from. Replaces the current list: integrations left out stop tracking. 'Integration › Get Many' shows which are installed.",
				type: 'multiOptions',
				options: INTEGRATIONS,
				default: [],
				routing: referral('enabled_integrations'),
			},
			{
				displayName: 'Exclude Discount',
				name: 'excludeDiscount',
				description: 'Whether discounts are taken off the order total before the commission',
				type: 'boolean',
				default: true,
				routing: referral('exclude_discount', YES_NO),
			},
			{
				displayName: 'Exclude Shipping',
				name: 'excludeShipping',
				description: 'Whether shipping is left out of the order total commissions are based on',
				type: 'boolean',
				default: true,
				routing: referral('exclude_shipping', YES_NO),
			},
			{
				displayName: 'Exclude Tax',
				name: 'excludeTax',
				description: 'Whether tax is left out of the order total commissions are based on',
				type: 'boolean',
				default: true,
				routing: referral('exclude_tax', YES_NO),
			},
			{
				displayName: 'Holding Days',
				name: 'holdingDays',
				description: 'How many days a referral waits before it can be paid, e.g. for refunds',
				type: 'number',
				typeOptions: { minValue: 0 },
				default: 0,
				routing: referral('holding_days'),
			},
			{
				displayName: 'Number Format',
				name: 'numberFormat',
				type: 'options',
				options: [
					{ name: 'Comma Separated (1,000.00)', value: 'comma_separated' },
					{ name: 'Dot Separated (1.000,00)', value: 'dot_separated' },
				],
				default: 'comma_separated',
				routing: referral('number_format'),
			},
			{
				displayName: 'Payout Method',
				name: 'payoutMethod',
				description: 'How affiliates are paid; decides which payment details they give',
				type: 'options',
				options: [
					{ name: 'Bank Transfer', value: 'bank_transfer' },
					{ name: 'PayPal', value: 'paypal' },
				],
				default: 'paypal',
				routing: referral('payout_method'),
			},
			{
				displayName: 'Portal Page ID',
				name: 'dashboardPageId',
				description:
					"The WordPress page that shows the affiliate portal. 'Page › Get Many' lists the pages.",
				type: 'number',
				typeOptions: { minValue: 0 },
				default: 0,
				routing: referral('dashboard_page_id'),
			},
			{
				displayName: 'Rate',
				name: 'rate',
				description: "The default commission: a percentage, or an amount when 'Rate Type' is Fixed",
				type: 'number',
				typeOptions: { minValue: 0, numberPrecision: 2 },
				default: 20,
				routing: referral('rate'),
			},
			{
				displayName: 'Rate Type',
				name: 'rateType',
				type: 'options',
				options: [
					{ name: 'Fixed', value: 'fixed', description: 'An amount per referral' },
					{ name: 'Percentage', value: 'percentage', description: 'A share of the order' },
				],
				default: 'percentage',
				routing: referral('rate_type'),
			},
			{
				displayName: 'Referral Link Format',
				name: 'referralFormat',
				description: "What the referral link carries after 'Referral Variable'",
				type: 'options',
				options: [
					{ name: 'Affiliate ID', value: 'id' },
					{ name: 'Username', value: 'username' },
				],
				default: 'id',
				routing: referral('referral_format'),
			},
			{
				displayName: 'Self-Referral Disabled',
				name: 'selfReferralDisabled',
				description: 'Whether affiliates earn nothing on their own orders',
				type: 'boolean',
				default: true,
				routing: referral('self_referral_disabled', YES_NO),
			},
		],
	},
	{
		displayName: 'Settings',
		name: 'emailSettings',
		type: 'collection',
		placeholder: 'Add Setting',
		default: {},
		displayOptions: { show: show(['updateEmailSettings']) },
		options: [
			{
				displayName: 'Admin Emails',
				name: 'adminEmail',
				description: 'Who gets the admin emails, separated by commas',
				type: 'string',
				default: '',
				placeholder: 'e.g. name@email.com, team@email.com',
				routing: email('admin_email'),
			},
			{
				displayName: 'Background Color',
				name: 'bodyBg',
				description: 'The color around the email, e.g. #f3f4f6',
				type: 'color',
				default: '#f3f4f6',
				routing: email('body_bg'),
			},
			{
				displayName: 'Content Background Color',
				name: 'contentBg',
				type: 'color',
				default: '#ffffff',
				routing: email('content_bg'),
			},
			{
				displayName: 'Content Text Color',
				name: 'contentColor',
				type: 'color',
				default: '#374151',
				routing: email('content_color'),
			},
			{
				...yesNoOption(
					'Disable Powered By',
					'disablePoweredBy',
					"Whether to leave out the 'Powered by FluentAffiliate' line",
					'settings.disable_powered_by',
				),
			},
			{
				displayName: 'Font Family',
				name: 'fontFamily',
				type: 'string',
				default: '',
				placeholder: 'e.g. Arial, sans-serif',
				routing: email('font_family'),
			},
			{
				displayName: 'Footer',
				name: 'emailFooter',
				description: 'The footer of every email. HTML and smart codes such as {{site.name}} work.',
				type: 'string',
				typeOptions: { rows: 3 },
				default: '',
				routing: email('email_footer'),
			},
			{
				displayName: 'Footer Text Color',
				name: 'footerContentColor',
				type: 'color',
				default: '#6b7280',
				routing: email('footer_content_color'),
			},
			{
				displayName: 'Highlight Background Color',
				name: 'highlightBg',
				type: 'color',
				default: '#f9fafb',
				routing: email('highlight_bg'),
			},
			{
				displayName: 'Highlight Text Color',
				name: 'highlightColor',
				type: 'color',
				default: '#374151',
				routing: email('highlight_color'),
			},
			{
				displayName: 'Logo URL',
				name: 'logo',
				type: 'string',
				default: '',
				placeholder: 'e.g. https://example.com/logo.png',
				routing: email('logo'),
			},
			{
				displayName: 'Reply-To Email',
				name: 'replyToEmail',
				type: 'string',
				default: '',
				placeholder: 'e.g. name@email.com',
				routing: email('reply_to_email'),
			},
			{
				displayName: 'Reply-To Name',
				name: 'replyToName',
				type: 'string',
				default: '',
				routing: email('reply_to_name'),
			},
			{
				displayName: 'Send From Email',
				name: 'sendFromEmail',
				type: 'string',
				default: '',
				placeholder: 'e.g. name@email.com',
				routing: email('send_from_email'),
			},
			{
				displayName: 'Send From Name',
				name: 'sendFromName',
				type: 'string',
				default: '',
				routing: email('send_from_name'),
			},
			{
				displayName: 'Summary Email',
				name: 'summaryEmailDay',
				description: 'How often the admin summary email goes out',
				type: 'string',
				default: 'daily',
				placeholder: 'e.g. daily',
				routing: email('summary_email_day'),
			},
		],
	},
	{
		displayName: 'MCP Server On',
		name: 'mcpEnabled',
		description: "Whether AI agents can connect to FluentAffiliate's MCP server",
		type: 'boolean',
		default: true,
		displayOptions: { show: show(['updateMcpSettings']) },
		routing: { send: { type: 'body', property: 'settings.enabled', value: YES_NO } },
	},
	{
		displayName: 'Target',
		name: 'mcpHubTarget',
		description: "Where to turn FluentAffiliate on. 'hub' is the FluentHub MCP server.",
		type: 'string',
		default: 'hub',
		displayOptions: { show: show(['enableMcpHub']) },
		routing: { send: { type: 'body', property: 'target', value: IF_SET } },
	},
	{
		displayName: 'Add-Ons',
		name: 'addonKeys',
		description: 'The plugins to install and activate',
		type: 'multiOptions',
		options: [
			{ name: 'Fluent Forms', value: 'fluentform' },
			{ name: 'Fluent SMTP', value: 'fluent_smtp' },
			{ name: 'FluentBooking', value: 'fluent_booking' },
			{ name: 'FluentCart', value: 'fluent_cart' },
			{ name: 'FluentCRM', value: 'fluent_crm' },
			{ name: 'Paymattic', value: 'paymattic' },
		],
		default: [],
		required: true,
		displayOptions: { show: show(['installAddon']) },
		routing: { send: { type: 'body', property: 'addon_keys' } },
	},
];

