import type { INodeProperties } from 'n8n-workflow';
import {
	COLUMN_SEARCH_HINT,
	payoutLocator,
	searchFilterOption,
	sortByFilterOption,
	sortDirectionFilterOption,
	transactionLocator,
} from '../../shared/descriptions';
import { TRANSACTION_ALL_FIELDS, TRANSACTION_SIMPLE_FIELDS } from '../../shared/fields';
import { getManyFields, operationRouting, outputFields } from '../../shared/routing';

const show = (operation: string[]) => ({ resource: ['payoutTransaction'], operation });

export const payoutTransactionOperations: INodeProperties = {
	displayName: 'Operation',
	name: 'operation',
	type: 'options',
	noDataExpression: true,
	displayOptions: { show: { resource: ['payoutTransaction'] } },
	options: [
		{
			name: 'Delete',
			value: 'delete',
			action: 'Delete payout transaction',
			description:
				"Take one affiliate's payment out of a payout; its referrals go back to unpaid. Refused once it is paid.",
			routing: operationRouting({
				method: 'DELETE',
				path: '/payouts/{payoutId}/transactions/{transactionId}',
				deleted: true,
			}),
		},
		{
			name: 'Export',
			value: 'export',
			action: 'Export payout transactions',
			description:
				"Get a payout's transactions as flat rows for a spreadsheet: affiliate, emails, amount and currency",
			routing: operationRouting({
				method: 'GET',
				path: '/payouts/{payoutId}/transactions-export',
				rootProperty: 'transactions',
			}),
		},
		{
			name: 'Export Payout File',
			value: 'exportPayoutFile',
			action: 'Export payout file',
			description:
				"Get the rows of a PayPal Payouts file for a payout's unpaid transactions, to upload to PayPal by hand. Affiliates without a valid payment email are skipped.",
			routing: operationRouting({
				method: 'GET',
				path: '/payouts/{payoutId}/transactions-export',
				qs: { format: 'paypal' },
			}),
		},
		{
			name: 'Get Many',
			value: 'getAll',
			action: 'Get many payout transactions',
			description: "List a payout's transactions: one payment per affiliate",
			routing: operationRouting({
				method: 'GET',
				path: '/payouts/{payoutId}/transactions',
				rootProperty: 'transactions.data',
				simplifyFields: TRANSACTION_SIMPLE_FIELDS,
			}),
		},
		{
			name: 'Mark All Paid',
			value: 'markAllPaid',
			action: 'Mark all payout transactions as paid',
			description:
				"Mark every processing transaction of a payout as paid, after you've paid the affiliates",
			routing: operationRouting({
				method: 'PATCH',
				path: '/payouts/{payoutId}/transactions/bulk-action',
			}),
		},
		{
			name: 'Update Status',
			value: 'updateStatus',
			action: 'Update payout transaction status',
			description:
				"Mark one affiliate's payment as paid, or back to processing. Its referrals follow.",
			routing: operationRouting({
				method: 'PATCH',
				path: '/payouts/{payoutId}/transactions/{transactionId}',
				rootProperty: 'transaction',
				simplifyFields: TRANSACTION_SIMPLE_FIELDS,
			}),
		},
	],
	default: 'getAll',
};

const STATUS_OPTIONS = [
	{ name: 'Paid', value: 'paid' },
	{ name: 'Processing', value: 'processing', description: 'Not paid yet' },
];

export const payoutTransactionFields: INodeProperties[] = [
	{
		...payoutLocator,
		displayOptions: { show: show(['delete', 'export', 'exportPayoutFile', 'getAll', 'markAllPaid', 'updateStatus']) },
	},
	{ ...transactionLocator, displayOptions: { show: show(['delete', 'updateStatus']) } },
	{
		displayName: 'Status',
		name: 'status',
		description: 'The new status of the payment',
		type: 'options',
		options: STATUS_OPTIONS,
		default: 'paid',
		required: true,
		displayOptions: { show: show(['updateStatus']) },
		routing: { send: { type: 'body', property: 'status' } },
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
				displayName: 'Status',
				name: 'status',
				type: 'options',
				options: STATUS_OPTIONS,
				default: 'processing',
				routing: { send: { type: 'query', property: 'status' } },
			},
			searchFilterOption(
				`Matches the amount, date or ID. ${COLUMN_SEARCH_HINT}, e.g. 'affiliate_id=12'.`,
				'e.g. affiliate_id=12',
			),
			sortByFilterOption([
				{ name: 'Created At', value: 'created_at' },
				{ name: 'ID', value: 'id' },
				{ name: 'Total Amount', value: 'total_amount' },
			]),
			sortDirectionFilterOption,
		],
	},
	...getManyFields(show(['getAll'])),
	...outputFields(show(['getAll', 'updateStatus']), 'id', TRANSACTION_ALL_FIELDS),
];
