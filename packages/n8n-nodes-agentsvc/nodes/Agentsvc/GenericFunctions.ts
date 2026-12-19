import type {
	IDataObject,
	IExecuteFunctions,
	IHttpRequestOptions,
	JsonObject,
	ILoadOptionsFunctions,
	INode,
} from 'n8n-workflow';
import { NodeApiError, NodeOperationError } from 'n8n-workflow';

export const BASE_URL = 'https://agentsvc.io';
export const START_URL = 'https://agentsvc.io/start';

export type AgentsvcContext = IExecuteFunctions;

export interface ServiceInfo {
	slug: string;
	name: string;
	description: string;
	price_usdc: number;
}

/** Split a comma or newline separated string into trimmed, non-empty values. */
export function splitList(value: string): string[] {
	return value
		.split(/[,\n]/)
		.map((entry) => entry.trim())
		.filter((entry) => entry !== '');
}

/** Drop empty strings, undefined and null so optional fields are not sent. */
export function cleanBody(body: IDataObject): IDataObject {
	const out: IDataObject = {};
	for (const [key, value] of Object.entries(body)) {
		if (value === undefined || value === null || value === '') continue;
		if (Array.isArray(value) && value.length === 0) continue;
		out[key] = value;
	}
	return out;
}

function describeError(body: unknown, fallback: string): string {
	if (body && typeof body === 'object') {
		const b = body as IDataObject;
		const message = typeof b.message === 'string' ? b.message : '';
		const hint = typeof b.hint === 'string' ? b.hint : '';
		const error = typeof b.error === 'string' ? b.error : '';
		return [message || error || fallback, hint].filter((part) => part !== '').join(' ');
	}
	return fallback;
}

/**
 * Call one agentsvc.io service.
 *
 * mode "proxy" is the paid endpoint and sends the credential token as Bearer header.
 * mode "try" is the free endpoint that only accepts the example input (used for tests).
 * Failed calls are not charged by agentsvc.io.
 */
export async function callService(
	context: AgentsvcContext,
	slug: string,
	body: IDataObject,
	itemIndex = 0,
	mode: 'proxy' | 'try' = 'proxy',
	authenticated = true,
): Promise<IDataObject> {
	const options: IHttpRequestOptions = {
		method: 'POST',
		url: `${BASE_URL}/api/v1/${mode}/${encodeURIComponent(slug)}`,
		body,
		json: true,
		returnFullResponse: true,
		ignoreHttpStatusErrors: true,
		timeout: 60000,
	};

	const response = (await (authenticated
		? context.helpers.httpRequestWithAuthentication.call(context, 'agentsvcApi', options)
		: context.helpers.httpRequest(options))) as {
		statusCode: number;
		body: unknown;
	};

	const { statusCode, body: responseBody } = response;

	if (statusCode === 402) {
		throw new NodeApiError(
			context.getNode(),
			{ statusCode, body: responseBody } as unknown as JsonObject,
			{
				message: 'Payment required: API token missing, invalid or credit balance empty',
				description: `Get a token with $0.10 free start credit at ${START_URL} and add it in the agentsvc.io API credentials, or top up the balance. The call was not charged.`,
				httpCode: '402',
				itemIndex,
			},
		);
	}

	if (statusCode >= 400) {
		throw new NodeApiError(
			context.getNode(),
			{ statusCode, body: responseBody } as unknown as JsonObject,
			{
				message: `agentsvc.io returned HTTP ${statusCode}`,
				description: `${describeError(responseBody, 'Request failed')} (not charged)`,
				httpCode: String(statusCode),
				itemIndex,
			},
		);
	}

	if (!responseBody || typeof responseBody !== 'object') {
		throw new NodeOperationError(context.getNode(), 'Unexpected response from agentsvc.io', {
			itemIndex,
		});
	}

	const parsed = responseBody as IDataObject;
	if (parsed.success === false) {
		throw new NodeApiError(
			context.getNode(),
			{ statusCode, body: parsed } as unknown as JsonObject,
			{
				message: 'agentsvc.io reported an error',
				description: describeError(parsed, 'Request failed'),
				httpCode: String(statusCode),
				itemIndex,
			},
		);
	}

	const data = parsed.data;
	if (data && typeof data === 'object' && !Array.isArray(data)) return data as IDataObject;
	return { data: data ?? parsed } as IDataObject;
}

/** Load the public service list (no token needed). */
export async function loadServices(
	context: ILoadOptionsFunctions | Pick<IExecuteFunctions, 'helpers'>,
): Promise<ServiceInfo[]> {
	const response = (await context.helpers.httpRequest({
		method: 'GET',
		url: `${BASE_URL}/api/v1/services`,
		json: true,
		timeout: 30000,
	})) as { data?: ServiceInfo[] };
	return Array.isArray(response.data) ? response.data : [];
}

export function nodeError(node: INode, message: string, itemIndex: number): NodeOperationError {
	return new NodeOperationError(node, message, { itemIndex });
}
