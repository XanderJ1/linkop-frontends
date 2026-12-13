import { loadEnv } from 'vite';
import { buildClientSchema, buildSchema, getIntrospectionQuery, introspectionTypes } from 'graphql';

export async function backendSchema() {
	const env = loadEnv(process.env.NODE_ENV || 'development', process.cwd(), 'VITE_');
	const url = env.VITE_APP_SERVER_API_URL;
	if (!url) throw new Error('Set VITE_APP_SERVER_API_URL in .env before checking the backend.');
	return fetchBackendSchema(url);
}

export async function fetchBackendSchema(url, request = fetch) {
	const response = await request(url, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ query: getIntrospectionQuery() }),
		signal: AbortSignal.timeout(15_000)
	});
	const result = await response.json().catch(() => null);
	const errors = Array.isArray(result?.errors) ? result.errors : [];
	if (errors.some((error) => error.extensions?.code === 'HC0046')) {
		// Hot Chocolate disables introspection outside Development, but provides this
		// documented schema-download endpoint for client tooling in production.
		const schemaUrl = new URL(url);
		schemaUrl.pathname = `${schemaUrl.pathname.replace(/\/$/, '')}/schema.graphql`;
		schemaUrl.search = '';
		schemaUrl.hash = '';
		const download = await request(schemaUrl.href, {
			headers: { Accept: 'application/graphql' },
			signal: AbortSignal.timeout(15_000)
		});
		if (!download.ok)
			throw new Error(
				`Introspection is disabled and the schema download failed (HTTP ${download.status}). Ask the backend team to provide the schema file.`
			);
		try {
			return { schema: buildSchema(await download.text()), url: schemaUrl.href };
		} catch {
			throw new Error('The schema download did not return a valid GraphQL schema.');
		}
	}
	if (errors.length)
		throw new Error(
			`Schema request failed (HTTP ${response.status}): ${errors.map((error) => error.message).join('\n')}`
		);
	if (!response.ok) throw new Error(`Schema request failed (HTTP ${response.status}).`);
	if (!result?.data?.__schema) throw new Error('The backend returned no schema.');
	// HotChocolate includes schema-search helpers with reserved names in introspection.
	// They are not application types and must not enter GraphQL code generation.
	const standardIntrospection = new Set(introspectionTypes.map((type) => type.name));
	result.data.__schema.types = result.data.__schema.types.filter(
		(type) => !type.name.startsWith('__') || standardIntrospection.has(type.name)
	);
	return { schema: buildClientSchema(result.data), url };
}
