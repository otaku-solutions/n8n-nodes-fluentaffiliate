import type { INodeProperties } from 'n8n-workflow';
import { SORT_DIRECTION_OPTIONS, sortByFilterOption } from '../../shared/descriptions';
import { VISIT_ALL_FIELDS, VISIT_SIMPLE_FIELDS } from '../../shared/fields';
import { getManyFields, operationRouting, outputFields } from '../../shared/routing';

const show = (operation: string[]) => ({ resource: ['visit'], operation });

export const visitOperations: INodeProperties = {
	displayName: 'Operation',
	name: 'operation',
	type: 'options',
	noDataExpression: true,
	displayOptions: { show: { resource: ['visit'] } },
	options: [
		{
			name: 'Export',
			value: 'export',
			action: 'Export visits',
			description:
				'Get up to 5,000 visits in one call, as flat rows for a spreadsheet, with the affiliate name and whether each visit converted',
			routing: operationRouting({ method: 'GET', path: '/visits/export', rootProperty: 'visits' }),
		},
		{
			name: 'Get Many',
			value: 'getAll',
			action: 'Get many visits',
			description:
				"List visits that came through any affiliate's referral link, newest first, with their UTM tags",
			routing: operationRouting({
				method: 'GET',
				path: '/visits',
				rootProperty: 'visits.data',
				simplifyFields: VISIT_SIMPLE_FIELDS,
			}),
		},
	],
	default: 'getAll',
};

export const visitFields: INodeProperties[] = [
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: { show: show(['export', 'getAll']) },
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
				routing: { send: { type: 'query', property: 'convert_status' } },
			},
			{
				displayName: 'Search',
				name: 'search',
				description:
					"Matches the landing page, referrer, UTM tags or the affiliate's name or email. Written as 'field=value' it matches one field exactly, e.g. 'affiliate_id=12' or 'utm_source=newsletter'.",
				type: 'string',
				default: '',
				placeholder: 'e.g. utm_source=newsletter',
				routing: { send: { type: 'query', property: 'search' } },
			},
			sortByFilterOption([
				{ name: 'Created At', value: 'created_at' },
				{ name: 'ID', value: 'id' },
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
	...getManyFields(show(['getAll'])),
	...outputFields(show(['getAll']), 'id', VISIT_ALL_FIELDS),
];
