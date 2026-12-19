import type { INodeProperties } from 'n8n-workflow';
import {
	affiliateLocator,
	COLUMN_SEARCH_HINT,
	payoutLocator,
	searchFilterOption,
	SORT_DIRECTION_OPTIONS,
	sortByFilterOption,
	sortDirectionFilterOption,
} from '../../shared/descriptions';
import { FROM_VERSION_1_1 } from '../../shared/versioning';
import { REFERRAL_ALL_FIELDS, REFERRAL_SIMPLE_FIELDS } from '../../shared/fields';
import { DAY_VALUE } from '../../shared/stats';
import {
	getManyFields,
	operationRouting,
	optionalParameterToQuery,
	outputFields,
} from '../../shared/routing';

/** Fields kept by 'Simplified' for a payout. */
const PAYOUT_SIMPLE_FIELDS = [
	'id',
	'title',
	'description',
	'status',
	'total_amount',
	'currency',
	'payout_method',
	'referrals_count',
	'transactions_count',
	'created_at',
];

/** Every field a payout has (live, nodes-lab, FluentAffiliate 1.8.0, 2026-12-05). */
const PAYOUT_ALL_FIELDS = [
	'affiliates_count',
	'created_at',
	'created_by',
	'creator',
	'currency',
	'description',
	'failed_count',
	'id',
	'payout_method',
	'processing_amount',
	'processing_count',
	'referrals_count',
	'settings',
	'status',
	'title',
	'total_amount',
	'transactions_count',
	'updated_at',
];

const show = (operation: string[]) => ({ resource: ['payout'], operation });

const body = (property: string) => ({ send: { type: 'body' as const, property } });

/** Create and Preview read their fields from one nested `config` object. */
const config = (property: string, value = '={{ $value }}') => ({
	send: { type: 'body' as const, property: `config.${property}`, value },
});

export const payoutOperations: INodeProperties = {
	displayName: 'Operation',
	name: 'operation',
	type: 'options',
	noDataExpression: true,
	displayOptions: { show: { resource: ['payout'] } },
	options: [
		{
			name: 'Create',
			value: 'create',
			action: 'Create payout',
			description:
				"Collect the affiliates' unpaid referrals into a payout to pay, with one transaction per affiliate. Use Preview first to see who it pays.",
			routing: operationRouting({
				method: 'POST',
				path: '/payouts/process-payout',
				rootProperty: 'payout',
				simplifyFields: PAYOUT_SIMPLE_FIELDS,
			}),
		},
		{
			name: 'Get',
			value: 'get',
			action: 'Get payout',
			description: 'Get one payout with its totals and how much is still processing',
			routing: operationRouting({
				method: 'GET',
				path: '/payouts/{payoutId}',
				rootProperty: 'payout',
				simplifyFields: PAYOUT_SIMPLE_FIELDS,
			}),
		},
		{
			name: 'Get Many',
			value: 'getAll',
			action: 'Get many payouts',
			description: 'List payouts, newest first',
			routing: operationRouting({
				method: 'GET',
				path: '/payouts',
				rootProperty: 'payouts.data',
				simplifyFields: PAYOUT_SIMPLE_FIELDS,
			}),
		},
		{
			name: 'Get Referrals',
			value: 'getReferrals',
			action: 'Get referrals in payout',
			description: 'List the referrals a payout pays',
			routing: operationRouting({
				method: 'GET',
				path: '/payouts/{payoutId}/referrals',
				rootProperty: 'referrals.data',
				simplifyFields: REFERRAL_SIMPLE_FIELDS,
				preSend: [optionalParameterToQuery(['affiliateId', 'payoutReferralFilters.affiliateId'], 'affiliate_id')],
			}),
		},
		{
			name: 'Preview',
			value: 'preview',
			action: 'Preview payout',
			description:
				'See which affiliates and amounts a payout with these settings would pay, without creating it',
			routing: operationRouting({ method: 'POST', path: '/payouts/validate-payout-config' }),
		},
		{
			name: 'Update',
			value: 'update',
			action: 'Update payout',
			description: "Replace a payout's title and description",
			routing: operationRouting({
				method: 'PATCH',
				path: '/payouts/{payoutId}',
				rootProperty: 'payout',
				simplifyFields: PAYOUT_SIMPLE_FIELDS,
			}),
		},
	],
	default: 'getAll',
};

const configOps = ['create', 'preview'];

export const payoutFields: INodeProperties[] = [
	{ ...payoutLocator, displayOptions: { show: show(['get', 'getReferrals', 'update']) } },
	{
		displayName: 'Title',
		name: 'title',
		description: 'A name for the payout, e.g. the month it pays',
		type: 'string',
		default: '',
		required: true,
		placeholder: 'e.g. November 2026 commissions',
		displayOptions: { show: show(configOps) },
		routing: config('title'),
	},
	{
		displayName: 'Description',
		name: 'description',
		description: 'A note about the payout',
		type: 'string',
		typeOptions: { rows: 2 },
		default: '',
		required: true,
		placeholder: 'e.g. Commissions for orders in November',
		displayOptions: { show: show(configOps) },
		routing: config('description'),
	},
	{
		displayName: 'Title',
		name: 'payoutTitle',
		description: 'The payout name, 3 to 255 characters',
		type: 'string',
		default: '',
		required: true,
		placeholder: 'e.g. November 2026 commissions',
		displayOptions: { show: show(['update']) },
		routing: body('title'),
	},
	{
		displayName: 'Description',
		name: 'payoutDescription',
		description: 'A note about the payout, 3 to 500 characters',
		type: 'string',
		typeOptions: { rows: 2 },
		default: '',
		required: true,
		placeholder: 'e.g. Commissions for orders in November',
		displayOptions: { show: show(['update']) },
		routing: body('description'),
	},
	{
		displayName: 'Options',
		name: 'options',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: { show: show(configOps) },
		options: [
			{
				displayName: 'Affiliate IDs',
				name: 'affiliateIds',
				description:
					'Pay only these affiliates: affiliate IDs separated by commas. Leave out to pay every affiliate with unpaid referrals.',
				type: 'string',
				default: '',
				placeholder: 'e.g. 3, 12, 15',
				routing: config(
					'affiliate_ids',
					'={{ String($value).split(",").map(id => Number(id.trim())).filter(id => id > 0) }}',
				),
			},
			{
				displayName: 'End Date',
				name: 'endDate',
				description: 'Include referrals up to this day. Default: now.',
				type: 'dateTime',
				default: '',
				routing: config('end_date', DAY_VALUE),
			},
			{
				displayName: 'Ignore Holding Period',
				name: 'ignoreHoldingPeriod',
				description:
					'Whether to include referrals still inside the holding period set in the referral settings',
				type: 'boolean',
				default: false,
				routing: config('ignore_holding_period', '={{ $value ? "yes" : "no" }}'),
			},
			{
				displayName: 'Minimum Payout',
				name: 'minPayout',
				description: 'Leave out affiliates whose unpaid total is below this amount',
				type: 'number',
				typeOptions: { minValue: 0, numberPrecision: 2 },
				default: 0,
				routing: config('min_payout'),
			},
			{
				displayName: 'Start Date',
				name: 'startDate',
				description: 'Include referrals from this day. Default: all unpaid referrals.',
				type: 'dateTime',
				default: '',
				routing: config('start_date', DAY_VALUE),
			},
		],
	},
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: { show: show(['getAll']) },
		options: [
			{
				displayName: 'Search',
				name: 'search',
				description: 'Matches the title or description',
				type: 'string',
				default: '',
				placeholder: 'e.g. November',
				routing: { send: { type: 'query', property: 'search' } },
			},
			{
				displayName: 'Status',
				name: 'status',
				type: 'options',
				options: [
					{ name: 'Paid', value: 'paid' },
					{ name: 'Processing', value: 'processing', description: 'Created, not fully paid yet' },
				],
				default: 'processing',
				routing: { send: { type: 'query', property: 'status' } },
			},
			sortByFilterOption([
				{ name: 'Created At', value: 'created_at' },
				{ name: 'ID', value: 'id' },
				{ name: 'Title', value: 'title' },
				{ name: 'Total Amount', value: 'total_amount' },
			]),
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
		// Version 1.1: 'Only Affiliate' joins these options (see version1_1.ts).
		displayName: 'Filters',
		name: 'payoutReferralFilters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: { show: { ...show(['getReferrals']), ...FROM_VERSION_1_1 } },
		options: [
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
		...affiliateLocator,
		required: false,
		displayName: 'Only Affiliate',
		description: "List only this affiliate's referrals in the payout. Leave empty for all.",
		default: { mode: 'list', value: '' },
		displayOptions: { show: show(['getReferrals']) },
	},
	...getManyFields(show(['getAll', 'getReferrals'])),
	...outputFields(show(['create', 'get', 'getAll', 'update']), 'id', PAYOUT_ALL_FIELDS),
	...outputFields(show(['getReferrals']), 'id', REFERRAL_ALL_FIELDS),
];
