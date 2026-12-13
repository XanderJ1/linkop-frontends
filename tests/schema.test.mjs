import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildSchema, introspectionFromSchema, printSchema } from 'graphql';
import { fetchBackendSchema } from '../scripts/backend-schema.mjs';

const endpoint = 'https://api.example.test/graphql';
const sdl = 'type Query { hello: String }';
const blocked = () =>
	Response.json(
		{ errors: [{ message: 'Introspection is not allowed.', extensions: { code: 'HC0046' } }] },
		{ status: 400 }
	);

test('schema loading retains development introspection and removes reserved search helpers', async () => {
	const data = introspectionFromSchema(buildSchema(sdl));
	data.__schema.types.push({ kind: 'OBJECT', name: '__SearchResult' });
	const calls = [];
	const result = await fetchBackendSchema(endpoint, async (url, options) => {
		calls.push({ url, options });
		return Response.json({ data });
	});
	assert.equal(result.url, endpoint);
	assert.equal(printSchema(result.schema), printSchema(buildSchema(sdl)));
	assert.equal(calls.length, 1);
	assert.equal(calls[0].options.method, 'POST');
	assert.equal(result.schema.getType('__SearchResult'), undefined);
});

test('disabled introspection uses the documented schema download on the same GraphQL endpoint', async () => {
	const calls = [];
	const result = await fetchBackendSchema(`${endpoint}/`, async (url, options) => {
		calls.push({ url, options });
		return calls.length === 1
			? blocked()
			: new Response(sdl, { headers: { 'Content-Type': 'application/graphql' } });
	});
	assert.equal(result.url, `${endpoint}/schema.graphql`);
	assert.equal(printSchema(result.schema), printSchema(buildSchema(sdl)));
	assert.equal(calls.length, 2);
	assert.equal(calls[1].url, `${endpoint}/schema.graphql`);
	assert.equal(calls[1].options.headers.Accept, 'application/graphql');
	assert.equal(calls[1].options.body, undefined);
});

test('authentication, server, malformed and network failures never trigger a schema download', async () => {
	for (const status of [401, 403, 500]) {
		let calls = 0;
		await assert.rejects(
			fetchBackendSchema(endpoint, async () => {
				calls++;
				return Response.json({ errors: [{ message: 'Request rejected' }] }, { status });
			}),
			new RegExp(`HTTP ${status}.*Request rejected`)
		);
		assert.equal(calls, 1);
	}
	for (const response of [
		new Response('Bad gateway', { status: 502 }),
		Response.json({ data: null })
	]) {
		let calls = 0;
		await assert.rejects(
			fetchBackendSchema(endpoint, async () => {
				calls++;
				return response;
			})
		);
		assert.equal(calls, 1);
	}
	let calls = 0;
	await assert.rejects(
		fetchBackendSchema(endpoint, async () => {
			calls++;
			throw new Error('Offline');
		}),
		/Offline/
	);
	assert.equal(calls, 1);
});

test('unavailable or invalid schema downloads fail instead of returning a usable contract', async () => {
	for (const response of [
		new Response('Unauthorized', { status: 401 }),
		new Response('Unavailable', { status: 503 }),
		new Response('<html>Sign in</html>', { headers: { 'Content-Type': 'text/html' } })
	]) {
		let calls = 0;
		await assert.rejects(
			fetchBackendSchema(endpoint, async () => (++calls === 1 ? blocked() : response)),
			/schema download/i
		);
		assert.equal(calls, 2);
	}
});
