// Local test: runs the node's real request function against agentsvc.io.
// Only the free /try endpoint and one unauthenticated call (402) are used. No paid calls.
const assert = require('node:assert');
const { callService, loadServices } = require('../dist/nodes/Agentsvc/GenericFunctions');
const { Agentsvc } = require('../dist/nodes/Agentsvc/Agentsvc.node');
const { AgentsvcApi } = require('../dist/credentials/AgentsvcApi.credentials');

// Minimal stand-in for the n8n execution context, backed by fetch.
async function http(options) {
	const res = await fetch(options.url, {
		method: options.method,
		headers: { 'content-type': 'application/json', ...(options.headers || {}) },
		body: options.body ? JSON.stringify(options.body) : undefined,
	});
	const text = await res.text();
	let body;
	try { body = JSON.parse(text); } catch { body = text; }
	if (options.returnFullResponse) return { statusCode: res.status, body };
	return body;
}
const ctx = {
	getNode: () => ({ name: 'agentsvc.io', type: 'n8n-nodes-agentsvc.agentsvc', typeVersion: 1, position: [0, 0], parameters: {}, id: 't' }),
	helpers: { httpRequest: http, httpRequestWithAuthentication: (_cred, options) => http(options) },
};

(async () => {
	// 1. node description is sane
	const d = new Agentsvc().description;
	assert.strictEqual(d.usableAsTool, true);
	assert.strictEqual(d.credentials[0].name, 'agentsvcApi');
	assert.strictEqual(new AgentsvcApi().name, 'agentsvcApi');
	console.log('ok description, usableAsTool, credential type');

	// 2. service list for the dropdown
	const services = await loadServices(ctx);
	assert(services.length > 100 && services.every((s) => s.slug));
	console.log(`ok loadOptions source: ${services.length} services`);

	// 3. free trial calls through the same request function
	const trials = [
		['email-verify', { email: 'secure@microsoft.com' }],
		['ip-lookup', { ip: '8.8.8.8' }],
		['domain-check', { domain: 'github.com' }],
		['web-scrape', { url: 'https://example.com', max_chars: 8000 }],
		['crypto-news', { coins: ['BTC', 'ETH'], limit: 10 }],
	];
	for (const [slug, input] of trials) {
		let out;
		try {
			out = await callService(ctx, slug, input, 0, 'try');
		} catch (err) {
			if (err.httpCode === '429') {
				console.log(`ok try/${slug}: daily free-trial limit reached, error reported:`, err.description);
				continue;
			}
			throw err;
		}
		assert(out && typeof out === 'object' && Object.keys(out).length > 0, slug);
		console.log(`ok try/${slug}: keys ${Object.keys(out).slice(0, 5).join(',')}`);
	}

	// 4. 402 without token on the paid endpoint
	await assert.rejects(
		() => callService(ctx, 'email-verify', { email: 'a@b.com' }, 0, 'proxy', false),
		(err) => {
			console.log('ok 402 message:', err.message, '|', err.description);
			return /Payment required/.test(err.message) && /agentsvc\.io\/start/.test(err.description);
		},
	);

	// 5. other error (trial with non-example input) is reported, not charged
	await assert.rejects(
		() => callService(ctx, 'email-verify', { email: 'x@y.com' }, 0, 'try'),
		(err) => { console.log('ok error path:', err.message, '|', err.description); return true; },
	);
	// 6. execute() maps parameters to the request body (stubbed HTTP, no network)
	async function exec(params) {
		let sent;
		const c = {
			...ctx,
			helpers: {
				...ctx.helpers,
				httpRequestWithAuthentication: async (_c, o) => {
					sent = { url: o.url, body: o.body };
					return { statusCode: 200, body: { success: true, data: { ok: true } } };
				},
			},
			getInputData: () => [{ json: {} }],
			getNodeParameter: (n, _i, def) => (n in params ? params[n] : def),
			continueOnFail: () => false,
		};
		await new Agentsvc().execute.call(c);
		return sent;
	}
	let r = await exec({ resource: 'cryptoNews', limit: 5, additionalFields: { coins: 'btc, eth', query: 'etf' } });
	assert.strictEqual(r.url, 'https://agentsvc.io/api/v1/proxy/crypto-news');
	assert.deepStrictEqual(r.body, { limit: 5, coins: ['BTC', 'ETH'], query: ['etf'] });
	r = await exec({ resource: 'service', slug: 'hash', jsonInput: '{"text":"a"}' });
	assert.deepStrictEqual(r.body, { text: 'a' });
	r = await exec({ resource: 'sanctions', name: 'X', additionalFields: { maxMatches: 3 } });
	assert.deepStrictEqual(r.body, { name: 'X', limit: 3 });
	r = await exec({ resource: 'webPage', url: 'https://example.com', additionalFields: { render: true } });
	assert.deepStrictEqual(r.body, { url: 'https://example.com', render: true });
	console.log('ok execute() body mapping');
	console.log('ALL TESTS PASSED');
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
