import type { INodeProperties } from 'n8n-workflow';
import {
	IF_SET,
	jsonBody,
	objectValues,
	operationRouting,
	STRING_ID_LIST,
	YES_NO,
} from '../../shared/routing';
import { FROM_VERSION_1_1 } from '../../shared/versioning';

/** Store and form plugin connectors (`/settings/integrations`, `/settings/integration/*`). */
const show = (operation: string[]) => ({ resource: ['integration'], operation });

export const integrationOperations: INodeProperties = {
	displayName: 'Operation',
	name: 'operation',
	type: 'options',
	noDataExpression: true,
	displayOptions: { show: { resource: ['integration'] } },
	options: [
		{
			name: 'Get',
			value: 'get',
			action: 'Get integration',
			description: "Get an integration's settings and the fields they take",
			routing: operationRouting({ method: 'GET', path: '/settings/integration/config' }),
		},
		{
			name: 'Get Many',
			value: 'getAll',
			action: 'Get many integrations',
			description:
				"List the plugins FluentAffiliate tracks sales from, such as FluentCart and WooCommerce, and whether each is on. 'is_unavailable' means the plugin isn't active on the site.",
			routing: operationRouting({
				method: 'GET',
				path: '/settings/integrations',
				postReceive: [objectValues('integrations')],
			}),
		},
		{
			name: 'Get Product Options',
			value: 'getProductOptions',
			action: 'Get products or categories of integration',
			description:
				"List an integration's products or categories with their IDs, for custom commission rates",
			routing: operationRouting({
				method: 'GET',
				path: '/settings/integration/product_cat_options',
				rootProperty: 'options',
			}),
		},
		{
			name: 'Update',
			value: 'update',
			action: 'Update integration',
			description:
				"Save an integration's settings. Send the whole 'config' object that 'Get' returns, with your changes.",
			routing: operationRouting({ method: 'POST', path: '/settings/integration/config' }),
		},
		{
			name: 'Update Status',
			value: 'updateStatus',
			action: 'Turn integration on or off',
			description: 'Turn sales tracking from one plugin on or off, keeping its settings',
			routing: operationRouting({ method: 'POST', path: '/settings/integration/update-status' }),
		},
	],
	default: 'getAll',
};

export const INTEGRATIONS = [
	{ name: 'Easy Digital Downloads', value: 'edd' },
	{ name: 'Fluent Forms', value: 'fluent_forms' },
	{ name: 'FluentBooking', value: 'fluent_booking' },
	{ name: 'FluentCart', value: 'fluent_cart' },
	{ name: 'GiveWP', value: 'give' },
	{ name: 'LifterLMS', value: 'lifter' },
	{ name: 'MemberPress', value: 'memberpress' },
	{ name: 'Paid Memberships Pro', value: 'pmp' },
	{ name: 'Paymattic', value: 'paymattic' },
	{ name: 'ProfilePress', value: 'profilepress' },
	{ name: 'SureCart', value: 'surecart' },
	{ name: 'Tutor LMS', value: 'tutorlms' },
	{ name: 'Voxel', value: 'voxel' },
	{ name: 'WooCommerce', value: 'woo' },
];

const integrationParam = (name: string, operations: string[], type: 'body' | 'query') => ({
	displayName: 'Integration',
	name,
	description: "The plugin. 'Get Many' lists the keys and which ones are active on the site.",
	type: 'options' as const,
	options: INTEGRATIONS,
	default: 'fluent_cart',
	required: true,
	displayOptions: { show: show(operations) },
	routing: { send: { type, property: 'integration' } },
});

export const integrationFields: INodeProperties[] = [
	{
		// Version 1.1: 'Search' joins these options (see version1_1.ts).
		displayName: 'Filters',
		name: 'productOptionFilters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: { show: { ...show(['getProductOptions']), ...FROM_VERSION_1_1 } },
		options: [
			{
				displayName: 'Include IDs',
				name: 'includeIds',
				description:
					'Product or category IDs to add to the results even when the search leaves them out, separated by commas',
				type: 'string',
				default: '',
				placeholder: 'e.g. 42, 57',
				routing: { send: { type: 'query', property: 'include_ids', value: STRING_ID_LIST } },
			},
		],
	},
	integrationParam('integrationKey', ['get', 'getProductOptions'], 'query'),
	integrationParam('integrationName', ['update', 'updateStatus'], 'body'),
	{
		displayName: 'Config',
		name: 'integrationConfig',
		description:
			"The integration's settings as JSON, e.g. {\"is_enabled\": \"yes\", \"disable_on_upgrades\": \"yes\"}",
		type: 'json',
		default: '{\n  "is_enabled": "yes"\n}',
		required: true,
		displayOptions: { show: show(['update']) },
		routing: jsonBody('config'),
	},
	{
		displayName: 'On',
		name: 'integrationEnabled',
		description: 'Whether FluentAffiliate tracks sales from this plugin',
		type: 'boolean',
		default: true,
		displayOptions: { show: show(['updateStatus']) },
		routing: { send: { type: 'body', property: 'is_enabled', value: YES_NO } },
	},
	{
		displayName: 'Type',
		name: 'productOptionType',
		type: 'options',
		options: [
			{ name: 'Category', value: 'category' },
			{ name: 'Product', value: 'product' },
		],
		default: 'product',
		displayOptions: { show: show(['getProductOptions']) },
		routing: { send: { type: 'query', property: 'object_type' } },
	},
	{
		displayName: 'Search',
		name: 'productOptionSearch',
		description: 'Only products or categories whose name contains this text',
		type: 'string',
		default: '',
		placeholder: 'e.g. course',
		displayOptions: { show: show(['getProductOptions']) },
		routing: { send: { type: 'query', property: 'search', value: IF_SET } },
	},
];
