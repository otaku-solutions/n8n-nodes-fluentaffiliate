import type { INodeProperties } from 'n8n-workflow';
import { ID_LIST, IF_SET, operationRouting } from '../../shared/routing';
import { FROM_VERSION_1_1 } from '../../shared/versioning';

/** Short name-and-ID lists for pickers (`/settings/options/*`). */
const show = (operation: string[]) => ({ resource: ['lookup'], operation });

export const lookupOperations: INodeProperties = {
	displayName: 'Operation',
	name: 'operation',
	type: 'options',
	noDataExpression: true,
	displayOptions: { show: { resource: ['lookup'] } },
	options: [
		{
			name: 'Search Affiliates',
			value: 'searchAffiliates',
			action: 'Search affiliates by name',
			description: 'Find affiliates by name or email and get their IDs and labels',
			routing: operationRouting({
				method: 'GET',
				path: '/settings/options/affiliates',
				rootProperty: 'affiliates',
			}),
		},
		{
			name: 'Search Users',
			value: 'searchUsers',
			action: 'Search users',
			description:
				"Find up to 20 WordPress users by name or email and get their user IDs, e.g. to pick one for 'Affiliate › Create'",
			routing: operationRouting({ method: 'GET', path: '/settings/options/users', rootProperty: 'users' }),
		},
	],
	default: 'searchUsers',
};

const includeIds = (description: string): INodeProperties => ({
	displayName: 'Include IDs',
	name: 'includeIds',
	description,
	type: 'string',
	default: '',
	placeholder: 'e.g. 3, 12',
	routing: { send: { type: 'query', property: 'include_ids', value: ID_LIST } },
});

export const lookupFields: INodeProperties[] = [
	// Version 1.1: 'Search' and 'Only Non-Affiliates' join these options (see version1_1.ts).
	{
		displayName: 'Filters',
		name: 'affiliateLookupFilters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: { show: { ...show(['searchAffiliates']), ...FROM_VERSION_1_1 } },
		options: [
			includeIds(
				'Affiliate IDs to add to the results even when the search leaves them out, separated by commas',
			),
		],
	},
	{
		displayName: 'Filters',
		name: 'userLookupFilters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: { show: { ...show(['searchUsers']), ...FROM_VERSION_1_1 } },
		options: [
			includeIds(
				'WordPress user IDs (up to 20) to add to the results even when the search leaves them out, separated by commas',
			),
		],
	},
	{
		displayName: 'Search',
		name: 'lookupSearch',
		description: 'The name or email to look for. Leave empty for the first results.',
		type: 'string',
		default: '',
		placeholder: 'e.g. nathan',
		displayOptions: { show: show(['searchAffiliates', 'searchUsers']) },
		routing: { send: { type: 'query', property: 'search', value: IF_SET } },
	},
	{
		displayName: 'Only Non-Affiliates',
		name: 'excludeAffiliates',
		description: 'Whether to leave out users who already are affiliates',
		type: 'boolean',
		default: false,
		displayOptions: { show: show(['searchUsers']) },
		routing: {
			send: { type: 'query', property: 'exclude_affiliates', value: '={{ $value ? 1 : undefined }}' },
		},
	},
];
