import type { INodeProperties } from 'n8n-workflow';
import {
	affiliateLocator,
	COLUMN_SEARCH_HINT,
	searchFilterOption,
	SORT_DIRECTION_OPTIONS,
	sortByFilterOption,
	sortDirectionFilterOption,
	userLocator,
} from '../../shared/descriptions';
import {
	getManyFields,
	ID_LIST,
	affiliateConditionsToQuery,
	operationRouting,
	outputFields,
	parameterToBody,
} from '../../shared/routing';
import { chartToRows, dateRangeFields, flattenStats, statsOutputField } from '../../shared/stats';
import {
	REFERRAL_ALL_FIELDS,
	REFERRAL_SIMPLE_FIELDS,
	TRANSACTION_ALL_FIELDS,
	TRANSACTION_SIMPLE_FIELDS,
	VISIT_ALL_FIELDS,
	VISIT_SIMPLE_FIELDS,
} from '../../shared/fields';

/**
 * Fields kept by 'Simplified' for an affiliate. `user_details` carries the
 * affiliate's name and email from their WordPress user.
 */
export const AFFILIATE_SIMPLE_FIELDS = [
	'id',
	'user_id',
	'user_details',
	'status',
	'rate_details',
	'payment_email',
	'total_earnings',
	'unpaid_earnings',
	'referrals',
	'visits',
];

/** Every field an affiliate has (live, nodes-lab, FluentAffiliate 1.8.0, 2026-12-05). */
export const AFFILIATE_ALL_FIELDS = [
	'attached_coupons',
	'bank_details',
	'contact_id',
	'created_at',
	'custom_fields',
	'custom_param',
	'group',
	'group_id',
	'id',
	'lead_counts',
	'note',
	'payment_email',
	'rate',
	'rate_details',
	'rate_type',
	'referrals',
	'settings',
	'share_url',
	'status',
	'total_earnings',
	'unpaid_earnings',
	'updated_at',
	'user',
	'user_details',
	'user_id',
	'visits',
];

/** Fields kept by 'Simplified' for an affiliate's referred customers. */
const CUSTOMER_SIMPLE_FIELDS = [
	'id',
	'user_id',
	'email',
	'first_name',
	'last_name',
	'referrals_count',
	'created_at',
];

/** Every field a customer has (plugin source 1.8.0, `fa_customers`). */
const CUSTOMER_ALL_FIELDS = [
	'by_affiliate_id',
	'created_at',
	'email',
	'first_name',
	'id',
	'ip',
	'last_name',
	'referrals_count',
	'settings',
	'updated_at',
	'user_id',
];

const show = (operation: string[]) => ({ resource: ['affiliate'], operation });

const body = (property: string) => ({ send: { type: 'body' as const, property } });

/** Sends a value only when it isn't empty, so an empty optional field isn't sent as ''. */
const bodyIfSet = (property: string) => ({
	send: { type: 'body' as const, property, value: '={{ $value === "" ? undefined : $value }}' },
});

export const affiliateOperations: INodeProperties = {
	displayName: 'Operation',
	name: 'operation',
	type: 'options',
	noDataExpression: true,
	displayOptions: { show: { resource: ['affiliate'] } },
	options: [
		{
			name: 'Create',
			value: 'create',
			action: 'Create affiliate',
			description: 'Make a WordPress user an affiliate, with a status and a commission rate',
			routing: operationRouting({
				method: 'POST',
				path: '/affiliates',
				rootProperty: 'affiliate',
				simplifyFields: AFFILIATE_SIMPLE_FIELDS,
				preSend: [parameterToBody('userId', 'user_id')],
			}),
		},
		{
			name: 'Delete',
			value: 'delete',
			action: 'Delete affiliate',
			description:
				'Permanently remove an affiliate with its visits and unpaid referrals. Refused once the affiliate has paid referrals; deactivate them instead.',
			routing: operationRouting({ method: 'DELETE', path: '/affiliates/{affiliateId}', deleted: true }),
		},
		{
			name: 'Export',
			value: 'export',
			action: 'Export affiliates',
			description:
				'Get up to 5,000 affiliates in one call, as flat rows for a spreadsheet: name, email, rate, status, earnings, referrals and visits',
			routing: operationRouting({ method: 'GET', path: '/affiliates/export', rootProperty: 'affiliates' }),
		},
		{
			name: 'Get',
			value: 'get',
			action: 'Get affiliate',
			description: 'Get one affiliate with their earnings, rate and referral link',
			routing: operationRouting({
				method: 'GET',
				path: '/affiliates/{affiliateId}',
				rootProperty: 'affiliate',
				simplifyFields: AFFILIATE_SIMPLE_FIELDS,
			}),
		},
		{
			name: 'Get CRM Contact',
			value: 'getCrmContact',
			action: 'Get CRM contact of affiliate',
			description:
				"Get the tags and lists of the affiliate's FluentCRM contact. Needs FluentCRM on the site.",
			routing: operationRouting({ method: 'GET', path: '/affiliates/{affiliateId}/crm-contact' }),
		},
		{
			name: 'Get CRM Options',
			value: 'getCrmOptions',
			action: 'Get CRM tags or lists',
			description:
				"List the FluentCRM tags or lists, with their IDs, that 'Set CRM Tags' and 'Set CRM Lists' take. Needs FluentCRM on the site.",
			routing: operationRouting({
				method: 'GET',
				path: '/affiliates/{affiliateId}/crm-options',
				rootProperty: 'options',
			}),
		},
		{
			name: 'Get Chart Stats',
			value: 'getChartStats',
			action: 'Get daily stats for affiliate',
			description: "Count an affiliate's referrals and visits per day over a date range",
			routing: operationRouting({
				method: 'GET',
				path: '/affiliates/{affiliateId}/statistics',
				postReceive: [chartToRows],
			}),
		},
		{
			name: 'Get Customers',
			value: 'getCustomers',
			action: 'Get customers of affiliate',
			description: 'List the customers an affiliate referred',
			routing: operationRouting({
				method: 'GET',
				path: '/affiliates/{affiliateId}/customers',
				rootProperty: 'customers.data',
				simplifyFields: CUSTOMER_SIMPLE_FIELDS,
			}),
		},
		{
			name: 'Get Many',
			value: 'getAll',
			action: 'Get many affiliates',
			description: 'List affiliates, newest first, with optional search and status filter',
			routing: operationRouting({
				method: 'GET',
				path: '/affiliates',
				rootProperty: 'affiliates.data',
				simplifyFields: AFFILIATE_SIMPLE_FIELDS,
			}),
		},
		{
			name: 'Get Payout Transactions',
			value: 'getTransactions',
			action: 'Get payout transactions of affiliate',
			description: 'List the payments made to an affiliate in payouts',
			routing: operationRouting({
				method: 'GET',
				path: '/affiliates/{affiliateId}/transactions',
				rootProperty: 'transactions.data',
				simplifyFields: TRANSACTION_SIMPLE_FIELDS,
			}),
		},
		{
			name: 'Get Referrals',
			value: 'getReferrals',
			action: 'Get referrals of affiliate',
			description: 'List the commissions an affiliate earned',
			routing: operationRouting({
				method: 'GET',
				path: '/affiliates/{affiliateId}/referrals',
				rootProperty: 'referrals.data',
				simplifyFields: REFERRAL_SIMPLE_FIELDS,
			}),
		},
		{
			name: 'Get Stats',
			value: 'getStats',
			action: 'Get stats for affiliate',
			description:
				"Get an affiliate's totals: paid, unpaid, order value, visits, referrals and conversion rate",
			routing: operationRouting({
				method: 'GET',
				path: '/affiliates/{affiliateId}/stats',
				postReceive: [flattenStats],
			}),
		},
		{
			name: 'Get Visits',
			value: 'getVisits',
			action: 'Get visits of affiliate',
			description: "List the visits that came through an affiliate's referral link",
			routing: operationRouting({
				method: 'GET',
				path: '/affiliates/{affiliateId}/visits',
				rootProperty: 'visits.data',
				simplifyFields: VISIT_SIMPLE_FIELDS,
			}),
		},
		{
			name: 'Set CRM Lists',
			value: 'setCrmLists',
			action: 'Set CRM lists of affiliate',
			description:
				"Replace the FluentCRM lists of the affiliate's contact with these lists. Lists left out are removed. Needs FluentCRM on the site.",
			routing: operationRouting({ method: 'POST', path: '/affiliates/{affiliateId}/crm-contact/lists' }),
		},
		{
			name: 'Set CRM Tags',
			value: 'setCrmTags',
			action: 'Set CRM tags of affiliate',
			description:
				"Replace the FluentCRM tags of the affiliate's contact with these tags. Tags left out are removed. Needs FluentCRM on the site.",
			routing: operationRouting({ method: 'POST', path: '/affiliates/{affiliateId}/crm-contact/tags' }),
		},
		{
			name: 'Update',
			value: 'update',
			action: 'Update affiliate',
			description:
				"Replace an affiliate's status, commission rate, payment email and note. A note left empty is cleared.",
			routing: operationRouting({
				method: 'PATCH',
				path: '/affiliates/{affiliateId}',
				rootProperty: 'affiliate',
				simplifyFields: AFFILIATE_SIMPLE_FIELDS,
			}),
		},
		{
			name: 'Update Status',
			value: 'updateStatus',
			action: 'Update affiliate status',
			description: 'Approve, deactivate or set an affiliate back to pending',
			routing: operationRouting({
				method: 'PATCH',
				path: '/affiliates/{affiliateId}/status',
				rootProperty: 'affiliate',
				simplifyFields: AFFILIATE_SIMPLE_FIELDS,
			}),
		},
	],
	default: 'getAll',
};

const STATUS_OPTIONS = [
	{ name: 'Active', value: 'active', description: 'Earns commissions' },
	{ name: 'Inactive', value: 'inactive', description: 'Earns no commissions' },
	{ name: 'Pending', value: 'pending', description: 'Waiting for approval' },
];

const RATE_TYPE_OPTIONS = [
	{ name: 'Flat', value: 'flat', description: "A fixed amount per referral, set in 'Rate'" },
	{
		name: 'Group',
		value: 'group',
		description: "Requires FluentAffiliate Pro. The rate of the group in 'Group ID'.",
	},
	{ name: 'Percentage', value: 'percentage', description: "A share of the order, set in 'Rate'" },
	{ name: 'Site Default', value: 'default', description: 'The rate in the referral settings' },
];

const writeOps = ['create', 'update'];

export const affiliateFields: INodeProperties[] = [
	{ ...userLocator, displayOptions: { show: show(['create']) } },
	{
		...affiliateLocator,
		displayOptions: {
			show: show([
				'delete',
				'get',
				'getChartStats',
				'getCrmContact',
				'getCrmOptions',
				'getCustomers',
				'getReferrals',
				'getStats',
				'getTransactions',
				'getVisits',
				'setCrmLists',
				'setCrmTags',
				'update',
				'updateStatus',
			]),
		},
	},
	{
		displayName: 'Type',
		name: 'crmOptionType',
		description: 'Which FluentCRM options to list',
		type: 'options',
		options: [
			{ name: 'Lists', value: 'lists' },
			{ name: 'Tags', value: 'tags' },
		],
		default: 'tags',
		displayOptions: { show: show(['getCrmOptions']) },
		routing: { send: { type: 'query', property: 'type' } },
	},
	{
		displayName: 'Search',
		name: 'crmOptionSearch',
		description: 'Only options whose title contains this text',
		type: 'string',
		default: '',
		placeholder: 'e.g. Customer',
		displayOptions: { show: show(['getCrmOptions']) },
		routing: {
			send: { type: 'query', property: 'search', value: '={{ $value === "" ? undefined : $value }}' },
		},
	},
	{
		displayName: 'Tag IDs',
		name: 'crmTagIds',
		description:
			"The FluentCRM tag IDs the contact should have, separated by commas. Leave empty to remove every tag. 'Get CRM Options' lists the IDs.",
		type: 'string',
		default: '',
		placeholder: 'e.g. 18, 19',
		displayOptions: { show: show(['setCrmTags']) },
		routing: { send: { type: 'body', property: 'tag_ids', value: ID_LIST } },
	},
	{
		displayName: 'List IDs',
		name: 'crmListIds',
		description:
			"The FluentCRM list IDs the contact should be in, separated by commas. Leave empty to remove every list. 'Get CRM Options' lists the IDs.",
		type: 'string',
		default: '',
		placeholder: 'e.g. 6, 14',
		displayOptions: { show: show(['setCrmLists']) },
		routing: { send: { type: 'body', property: 'list_ids', value: ID_LIST } },
	},
	{
		displayName: 'Status',
		name: 'status',
		description: "The affiliate's status",
		type: 'options',
		options: STATUS_OPTIONS,
		default: 'active',
		required: true,
		displayOptions: { show: show([...writeOps, 'updateStatus']) },
		routing: body('status'),
	},
	{
		displayName: 'Rate Type',
		name: 'rateType',
		description: 'How the commission is worked out',
		type: 'options',
		options: RATE_TYPE_OPTIONS,
		default: 'default',
		required: true,
		displayOptions: { show: show(writeOps) },
		routing: body('rate_type'),
	},
	{
		displayName: 'Rate',
		name: 'rate',
		description:
			'The commission: an amount in the site currency (Flat) or a percent of the order (Percentage)',
		type: 'number',
		typeOptions: { minValue: 0, numberPrecision: 2 },
		default: 0,
		required: true,
		displayOptions: { show: { ...show(writeOps), rateType: ['flat', 'percentage'] } },
		routing: body('rate'),
	},
	{
		displayName: 'Group ID',
		name: 'groupId',
		description: 'Requires FluentAffiliate Pro. The ID of the affiliate group whose rate applies.',
		type: 'string',
		default: '',
		required: true,
		placeholder: 'e.g. 2',
		displayOptions: { show: { ...show(writeOps), rateType: ['group'] } },
		routing: body('group_id'),
	},
	{
		displayName: 'Payment Email',
		name: 'paymentEmail',
		description:
			'The PayPal email the affiliate is paid at. Required when the site pays affiliates by PayPal; sites that pay by bank transfer use Bank Details instead.',
		type: 'string',
		placeholder: 'e.g. nathan@example.com',
		default: '',
		displayOptions: { show: show(writeOps) },
		routing: bodyIfSet('payment_email'),
	},
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: show(['create']) },
		options: [
			{
				displayName: 'Bank Details',
				name: 'bankDetails',
				description:
					'How to pay the affiliate by bank transfer. Required instead of Payment Email when the site pays by bank transfer.',
				type: 'string',
				typeOptions: { rows: 3 },
				default: '',
				routing: body('bank_details'),
			},
		],
	},
	{
		displayName: 'Update Fields',
		name: 'updateFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: show(['update']) },
		options: [
			{
				displayName: 'Bank Details',
				name: 'bankDetails',
				description:
					'How to pay the affiliate by bank transfer. Required when the site pays by bank transfer.',
				type: 'string',
				typeOptions: { rows: 3 },
				default: '',
				routing: body('bank_details'),
			},
			{
				displayName: 'Note',
				name: 'note',
				description: 'An admin note about the affiliate. Left out, the current note is cleared.',
				type: 'string',
				typeOptions: { rows: 2 },
				default: '',
				routing: body('note'),
			},
		],
	},
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: { show: show(['export', 'getAll']) },
		options: [
			{
				displayName: 'Search',
				name: 'search',
				description: 'Matches the name, email, payment email, user ID or affiliate ID',
				type: 'string',
				default: '',
				placeholder: 'e.g. nathan',
				routing: { send: { type: 'query', property: 'search' } },
			},
			{
				displayName: 'Status',
				name: 'status',
				type: 'options',
				options: STATUS_OPTIONS,
				default: 'active',
				routing: { send: { type: 'query', property: 'status' } },
			},
			{
				displayName: 'Sort By',
				name: 'orderBy',
				type: 'options',
				options: [
					{ name: 'Created At', value: 'created_at' },
					{ name: 'ID', value: 'id' },
					{ name: 'Name', value: 'name' },
					{ name: 'Referrals', value: 'referrals' },
					{ name: 'Total Earnings', value: 'total_earnings' },
					{ name: 'Unpaid Earnings', value: 'unpaid_earnings' },
					{ name: 'Visits', value: 'visits' },
				],
				default: 'id',
				routing: { send: { type: 'query', property: 'order_by' } },
			},
			{
				displayName: 'Sort Direction',
				name: 'orderType',
				type: 'options',
				options: SORT_DIRECTION_OPTIONS,
				default: 'DESC',
				routing: { send: { type: 'query', property: 'order_type' } },
			},
		],
	},
	{
		displayName: 'Filters',
		name: 'referralFilters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: { show: show(['getReferrals']) },
		options: [
			{
				displayName: 'Status',
				name: 'status',
				type: 'options',
				options: [
					{ name: 'Paid', value: 'paid' },
					{ name: 'Pending', value: 'pending' },
					{ name: 'Processing', value: 'processing', description: 'In a payout being paid' },
					{ name: 'Rejected', value: 'rejected' },
					{ name: 'Unpaid', value: 'unpaid', description: 'Approved and waiting for a payout' },
				],
				default: 'unpaid',
				routing: { send: { type: 'query', property: 'status' } },
			},
			searchFilterOption(
				`Matches the description, amount or campaign. ${COLUMN_SEARCH_HINT}, e.g. 'provider_id=1042'.`,
				'e.g. provider_id=1042',
			),
			sortByFilterOption([
				{ name: 'Amount', value: 'amount' },
				{ name: 'Created At', value: 'created_at' },
				{ name: 'ID', value: 'id' },
			]),
			sortDirectionFilterOption,
		],
	},
	{
		displayName: 'Filters',
		name: 'visitFilters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: { show: show(['getVisits']) },
		options: [
			{
				displayName: 'Converted',
				name: 'convertStatus',
				description: 'Whether the visit led to a referral',
				type: 'options',
				options: [
					{ name: 'Converted', value: 'converted', description: 'Led to a referral' },
					{ name: 'Not Converted', value: 'not_converted' },
				],
				default: 'converted',
				routing: { send: { type: 'query', property: 'status' } },
			},
			searchFilterOption(
				`Matches the landing page, referrer or UTM tags. ${COLUMN_SEARCH_HINT}, e.g. 'utm_source=newsletter'.`,
				'e.g. utm_source=newsletter',
			),
			sortByFilterOption([
				{ name: 'Created At', value: 'created_at' },
				{ name: 'ID', value: 'id' },
			]),
			sortDirectionFilterOption,
		],
	},
	{
		displayName: 'Filters',
		name: 'transactionFilters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: { show: show(['getTransactions']) },
		options: [
			{
				displayName: 'Status',
				name: 'status',
				type: 'options',
				options: [
					{ name: 'Paid', value: 'paid' },
					{ name: 'Processing', value: 'processing', description: 'Not paid yet' },
				],
				default: 'paid',
				routing: { send: { type: 'query', property: 'status' } },
			},
			searchFilterOption(
				`Matches the amount, date or ID. ${COLUMN_SEARCH_HINT}, e.g. 'payout_id=3'.`,
				'e.g. payout_id=3',
			),
			sortByFilterOption([
				{ name: 'Created At', value: 'created_at' },
				{ name: 'ID', value: 'id' },
				{ name: 'Total Amount', value: 'total_amount' },
			]),
			sortDirectionFilterOption,
		],
	},
	{
		displayName: 'Filters',
		name: 'customerFilters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: { show: show(['getCustomers']) },
		options: [
			{
				displayName: 'Search',
				name: 'search',
				description: "Matches the customer's name or email",
				type: 'string',
				default: '',
				placeholder: 'e.g. nathan@example.com',
				routing: { send: { type: 'query', property: 'search' } },
			},
			sortByFilterOption([
				{ name: 'Created At', value: 'created_at' },
				{ name: 'Email', value: 'email' },
				{ name: 'ID', value: 'id' },
			]),
			sortDirectionFilterOption,
		],
	},
	{
		displayName: 'Conditions',
		name: 'conditions',
		description:
			"Only affiliates that match every condition. One condition per field. FluentAffiliate ignores a condition whose value is 0, so use 'Less Than' 1 to find zero.",
		type: 'fixedCollection',
		typeOptions: { multipleValues: true },
		placeholder: 'Add Condition',
		default: {},
		displayOptions: { show: show(['getAll']) },
		routing: { send: { preSend: [affiliateConditionsToQuery] } },
		options: [
			{
				displayName: 'Condition',
				name: 'condition',
				values: [
					{
						displayName: 'Field',
						name: 'field',
						type: 'options',
						options: [
							{ name: 'Payment Email', value: 'payment_email' },
							{ name: 'Referrals', value: 'referrals', description: 'Number of referrals' },
							{ name: 'Status', value: 'status' },
							{ name: 'Total Earnings', value: 'total_earnings' },
							{ name: 'Unpaid Earnings', value: 'unpaid_earnings' },
							{ name: 'Visits', value: 'visits', description: 'Number of visits' },
						],
						default: 'total_earnings',
					},
					{
						displayName: 'Operator',
						name: 'operator',
						type: 'options',
						options: [
							{ name: 'Contains', value: 'includes' },
							{ name: 'Does Not Contain', value: 'not_includes' },
							// '=' would be read as an expression, so the routing maps 'equals' to it
							{ name: 'Equals', value: 'equals' },
							{ name: 'Greater Than', value: 'gt' },
							{ name: 'Less Than', value: 'lt' },
							{ name: 'Not Equals', value: '!=' },
						],
						default: 'gt',
					},
					{
						displayName: 'Value',
						name: 'value',
						type: 'string',
						default: '',
						placeholder: 'e.g. 100',
					},
				],
			},
		],
	},
	...getManyFields(show(['getAll', 'getCustomers', 'getReferrals', 'getTransactions', 'getVisits'])),
	...dateRangeFields(show(['getChartStats'])),
	statsOutputField(show(['getChartStats', 'getStats'])),
	...outputFields(show(['create', 'get', 'getAll', 'update', 'updateStatus']), 'id', AFFILIATE_ALL_FIELDS),
];

/**
 * The per-affiliate lists share one 'Output' parameter name, so each list's
 * field picker is declared once, for its own operation.
 */
export const affiliateListOutputFields: INodeProperties[] = [
	...outputFields(show(['getReferrals']), 'id', REFERRAL_ALL_FIELDS),
	...outputFields(show(['getVisits']), 'id', VISIT_ALL_FIELDS),
	...outputFields(show(['getTransactions']), 'id', TRANSACTION_ALL_FIELDS),
	...outputFields(show(['getCustomers']), 'id', CUSTOMER_ALL_FIELDS),
];
