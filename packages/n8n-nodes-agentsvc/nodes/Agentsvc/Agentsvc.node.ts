import type {
	IDataObject,
	IExecuteFunctions,
	ILoadOptionsFunctions,
	INodeExecutionData,
	INodePropertyOptions,
	INodeType,
	INodeTypeDescription,
} from 'n8n-workflow';
import { NodeApiError, NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';

import { callService, cleanBody, loadServices, nodeError, splitList } from './GenericFunctions';

const show = (resource: string) => ({ resource: [resource] });

export class Agentsvc implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'agentsvc.io',
		name: 'agentsvc',
		icon: { light: 'file:../../icons/agentsvc.svg', dark: 'file:../../icons/agentsvc.dark.svg' },
		group: ['input'],
		version: [1],
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description:
			'Pay-per-call web, data and verification services (email check, news, web scraping, IP, domain, sanctions)',
		defaults: {
			name: 'agentsvc.io',
		},
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		usableAsTool: true,
		credentials: [
			{
				name: 'agentsvcApi',
				required: true,
			},
		],
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'Any Service', value: 'service' },
					{ name: 'Crypto Headline', value: 'cryptoNews' },
					{ name: 'Domain', value: 'domain' },
					{ name: 'Email', value: 'email' },
					{ name: 'IP Address', value: 'ip' },
					{ name: 'News Article', value: 'news' },
					{ name: 'Sanction Check', value: 'sanctions' },
					{ name: 'Web Page', value: 'webPage' },
					{ name: 'Web Search', value: 'webSearch' },
				],
				default: 'email',
			},

			// ---------- Operations (one per resource) ----------
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: show('service') },
				options: [
					{
						name: 'Call',
						value: 'call',
						description: 'Call any agentsvc.io service by name with a JSON input',
						action: 'Call any service',
					},
				],
				default: 'call',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: show('cryptoNews') },
				options: [
					{
						name: 'Get Many',
						value: 'getAll',
						description: 'Get recent crypto headlines, filtered by coin or keyword ($0.0025)',
						action: 'Get many crypto headlines',
					},
				],
				default: 'getAll',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: show('domain') },
				options: [
					{
						name: 'Check',
						value: 'check',
						description: 'Check a domain (registration, DNS, SSL) ($0.009)',
						action: 'Check a domain',
					},
				],
				default: 'check',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: show('email') },
				options: [
					{
						name: 'Verify',
						value: 'verify',
						description: 'Check whether a mailbox exists via SMTP probe, no email is sent ($0.005)',
						action: 'Verify an email address',
					},
				],
				default: 'verify',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: show('ip') },
				options: [
					{
						name: 'Look Up',
						value: 'lookup',
						description: 'Get location and network data for an IP address ($0.002)',
						action: 'Look up an IP address',
					},
				],
				default: 'lookup',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: show('news') },
				options: [
					{
						name: 'Search',
						value: 'search',
						description: 'Search news articles ($0.005)',
						action: 'Search news',
					},
				],
				default: 'search',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: show('sanctions') },
				options: [
					{
						name: 'Screen',
						value: 'screen',
						description: 'Screen a name against sanctions lists ($0.005)',
						action: 'Screen a name against sanctions lists',
					},
				],
				default: 'screen',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: show('webPage') },
				options: [
					{
						name: 'Scrape',
						value: 'scrape',
						description: 'Read a web page as Markdown ($0.0015)',
						action: 'Scrape a web page',
					},
				],
				default: 'scrape',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: show('webSearch') },
				options: [
					{
						name: 'Search',
						value: 'search',
						description: 'Search the web ($0.0055)',
						action: 'Search the web',
					},
				],
				default: 'search',
			},

			// ---------- Any Service ----------
			{
				displayName: 'Service Name or ID',
				name: 'slug',
				type: 'options',
				required: true,
				default: '',
				typeOptions: { loadOptionsMethod: 'getServices' },
				displayOptions: { show: show('service') },
				description:
					'Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>',
			},
			{
				displayName: 'Input (JSON)',
				name: 'jsonInput',
				type: 'json',
				required: true,
				default: '{}',
				displayOptions: { show: show('service') },
				description:
					'Request body for the service. Fields per service are listed at https://agentsvc.io/api/v1/services.',
			},

			// ---------- Email ----------
			{
				displayName: 'Email',
				name: 'email',
				type: 'string',
				placeholder: 'name@email.com',
				required: true,
				default: '',
				displayOptions: { show: show('email') },
				description: 'Email address to verify',
			},

			// ---------- News ----------
			{
				displayName: 'Query',
				name: 'query',
				type: 'string',
				required: true,
				default: '',
				displayOptions: { show: show('news') },
				description: 'Search query, for example "Apple earnings"',
			},
			{
				displayName: 'Limit',
				name: 'limit',
				type: 'number',
				typeOptions: { minValue: 1, maxValue: 100 },
				default: 50,
				displayOptions: { show: show('news') },
				description: 'Max number of results to return',
			},
			{
				displayName: 'Additional Fields',
				name: 'additionalFields',
				type: 'collection',
				placeholder: 'Add Field',
				default: {},
				displayOptions: { show: show('news') },
				options: [
					{
						displayName: 'Since',
						name: 'since',
						type: 'string',
						default: '',
						placeholder: '2026-12-01T00:00:00Z',
						description:
							'Only articles published after this time (ISO 8601 or Unix seconds). Leave empty for no filter.',
					},
					{
						displayName: 'Category',
						name: 'category',
						type: 'options',
						options: [
							{ name: 'Business', value: 'business' },
							{ name: 'General', value: 'general' },
							{ name: 'Health', value: 'health' },
							{ name: 'Politics', value: 'politics' },
							{ name: 'Science', value: 'science' },
							{ name: 'Tech', value: 'tech' },
						],
						default: 'general',
					},
					{
						displayName: 'Days Back',
						name: 'days',
						type: 'number',
						typeOptions: { minValue: 1, maxValue: 14 },
						default: 7,
						description: 'How many days back to search (1 to 14)',
					},
					{
						displayName: 'Sort',
						name: 'sort',
						type: 'options',
						options: [
							{ name: 'Newest First', value: 'date' },
							{ name: 'Relevance', value: 'relevance' },
						],
						default: 'relevance',
					},
				],
			},

			// ---------- Web Page ----------
			{
				displayName: 'URL',
				name: 'url',
				type: 'string',
				placeholder: 'https://example.com',
				required: true,
				default: '',
				displayOptions: { show: show('webPage') },
				description: 'Public http(s) URL to read',
			},
			{
				displayName: 'Additional Fields',
				name: 'additionalFields',
				type: 'collection',
				placeholder: 'Add Field',
				default: {},
				displayOptions: { show: show('webPage') },
				options: [
					{
						displayName: 'Render JavaScript',
						name: 'render',
						type: 'boolean',
						default: false,
						description:
							'Whether to render the page with a headless browser (for JavaScript-heavy pages). Returns plain text instead of Markdown.',
					},
					{
						displayName: 'Include Links',
						name: 'include_links',
						type: 'boolean',
						default: false,
						description: 'Whether to also return up to 100 absolute links found on the page',
					},
					{
						displayName: 'Max Characters',
						name: 'max_chars',
						type: 'number',
						typeOptions: { minValue: 1, maxValue: 60000 },
						default: 8000,
						description: 'Truncate the Markdown after this many characters',
					},
				],
			},

			// ---------- Web Search ----------
			{
				displayName: 'Query',
				name: 'query',
				type: 'string',
				required: true,
				default: '',
				displayOptions: { show: show('webSearch') },
				description: 'Search query, max 300 characters',
			},
			{
				displayName: 'Additional Fields',
				name: 'additionalFields',
				type: 'collection',
				placeholder: 'Add Field',
				default: {},
				displayOptions: { show: show('webSearch') },
				options: [
					{
						displayName: 'Result Count',
						name: 'count',
						type: 'number',
						typeOptions: { minValue: 1, maxValue: 10 },
						default: 10,
						description: 'Number of results to return (1 to 10)',
					},
				],
			},

			// ---------- Crypto News ----------
			{
				displayName: 'Limit',
				name: 'limit',
				type: 'number',
				typeOptions: { minValue: 1, maxValue: 50 },
				default: 50,
				displayOptions: { show: show('cryptoNews') },
				description: 'Max number of results to return',
			},
			{
				displayName: 'Additional Fields',
				name: 'additionalFields',
				type: 'collection',
				placeholder: 'Add Field',
				default: {},
				displayOptions: { show: show('cryptoNews') },
				options: [
					{
						displayName: 'Coins',
						name: 'coins',
						type: 'string',
						default: '',
						placeholder: 'BTC, ETH',
						description: 'Comma-separated tickers to filter by. Leave empty for all coins.',
					},
					{
						displayName: 'Query',
						name: 'query',
						type: 'string',
						default: '',
						placeholder: 'etf, hack',
						description:
							'Comma-separated keywords to filter by. Leave empty for no keyword filter.',
					},
					{
						displayName: 'Hours Back',
						name: 'hours',
						type: 'number',
						typeOptions: { minValue: 1, maxValue: 168 },
						default: 48,
						description: 'How many hours back to look (1 to 168)',
					},
				],
			},

			// ---------- Domain ----------
			{
				displayName: 'Domain',
				name: 'domain',
				type: 'string',
				placeholder: 'example.com',
				required: true,
				default: '',
				displayOptions: { show: show('domain') },
				description: 'Domain name without protocol',
			},

			// ---------- IP ----------
			{
				displayName: 'IP Address',
				name: 'ip',
				type: 'string',
				placeholder: '8.8.8.8',
				required: true,
				default: '',
				displayOptions: { show: show('ip') },
				description: 'Public IPv4 or IPv6 address',
			},

			// ---------- Sanctions ----------
			{
				displayName: 'Name',
				name: 'name',
				type: 'string',
				required: true,
				default: '',
				displayOptions: { show: show('sanctions') },
				description: 'Person or company name to screen',
			},
			{
				displayName: 'Additional Fields',
				name: 'additionalFields',
				type: 'collection',
				placeholder: 'Add Field',
				default: {},
				displayOptions: { show: show('sanctions') },
				options: [
					{
						displayName: 'Max Matches',
						name: 'maxMatches',
						type: 'number',
						typeOptions: { minValue: 1, maxValue: 25 },
						default: 10,
						description: 'Number of matches to return (1 to 25)',
					},
					{
						displayName: 'Match Threshold',
						name: 'threshold',
						type: 'number',
						typeOptions: { minValue: 0.5, maxValue: 1, numberPrecision: 2 },
						default: 0.85,
						description: 'Minimum similarity from 0.5 to 1',
					},
					{
						displayName: 'Type',
						name: 'type',
						type: 'options',
						options: [
							{ name: 'Entity', value: 'entity' },
							{ name: 'Individual', value: 'individual' },
						],
						default: 'individual',
					},
				],
			},
		],
	};

	methods = {
		loadOptions: {
			async getServices(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
				const services = await loadServices(this);
				return services
					.map((service) => ({
						name: service.slug,
						value: service.slug,
						description: `$${service.price_usdc} per call. ${service.name}.`,
					}))
					.sort((a, b) => a.name.localeCompare(b.name));
			},
		},
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];

		for (let i = 0; i < items.length; i++) {
			try {
				const resource = this.getNodeParameter('resource', i) as string;
				const fields = (): IDataObject =>
					this.getNodeParameter('additionalFields', i, {}) as IDataObject;
				let slug: string;
				let body: IDataObject;

				switch (resource) {
					case 'email':
						slug = 'email-verify';
						body = { email: this.getNodeParameter('email', i) as string };
						break;
					case 'news':
						slug = 'news-search';
						body = {
							query: this.getNodeParameter('query', i) as string,
							limit: this.getNodeParameter('limit', i) as number,
							...fields(),
						};
						break;
					case 'webPage':
						slug = 'web-scrape';
						body = {
							url: this.getNodeParameter('url', i) as string,
							...fields(),
						};
						break;
					case 'webSearch':
						slug = 'web-search';
						body = { query: this.getNodeParameter('query', i) as string, ...fields() };
						break;
					case 'cryptoNews': {
						slug = 'crypto-news';
						const opts = fields();
						body = {
							limit: this.getNodeParameter('limit', i) as number,
							...opts,
							coins: splitList((opts.coins as string) ?? '').map((c) => c.toUpperCase()),
							query: splitList((opts.query as string) ?? ''),
						};
						break;
					}
					case 'domain':
						slug = 'domain-check';
						body = { domain: this.getNodeParameter('domain', i) as string };
						break;
					case 'ip':
						slug = 'ip-lookup';
						body = { ip: this.getNodeParameter('ip', i) as string };
						break;
					case 'sanctions': {
						slug = 'sanctions-screen';
						const { maxMatches, ...rest } = fields();
						body = { name: this.getNodeParameter('name', i) as string, ...rest, limit: maxMatches };
						break;
					}
					case 'service': {
						slug = this.getNodeParameter('slug', i) as string;
						if (slug === '') throw nodeError(this.getNode(), 'Select a service', i);
						const raw = this.getNodeParameter('jsonInput', i, '{}') as string | IDataObject;
						try {
							body = typeof raw === 'string' ? (JSON.parse(raw || '{}') as IDataObject) : raw;
						} catch {
							throw nodeError(this.getNode(), 'Input (JSON) is not valid JSON', i);
						}
						break;
					}
					default:
						throw nodeError(this.getNode(), `Unknown resource: ${resource}`, i);
				}

				const result = await callService(this, slug, cleanBody(body), i);
				returnData.push({ json: result, pairedItem: { item: i } });
			} catch (error) {
				if (this.continueOnFail()) {
					returnData.push({
						json: { error: (error as Error).message },
						pairedItem: { item: i },
					});
					continue;
				}
				if (error instanceof NodeApiError || error instanceof NodeOperationError) {
					throw error as NodeApiError;
				}
				throw new NodeOperationError(this.getNode(), error as Error, { itemIndex: i });
			}
		}

		return [returnData];
	}
}
