import { loadEnv } from 'vite';
import { buildClientSchema, getIntrospectionQuery, introspectionTypes } from 'graphql';

export async function backendSchema() {
	const env = loadEnv(process.env.NODE_ENV || 'development', process.cwd(), 'VITE_');
	const url = env.VITE_APP_SERVER_API_URL;
	if (!url) throw new Error('Set VITE_APP_SERVER_API_URL in .env before checking the backend.');
	const response = await fetch(url, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ query: getIntrospectionQuery() }),
		signal: AbortSignal.timeout(15_000)
	});
	if (!response.ok) throw new Error(`Schema request failed (HTTP ${response.status}).`);
	const result = await response.json();
	if (result.errors?.length)
		throw new Error(result.errors.map((error) => error.message).join('\n'));
	if (!result.data) throw new Error('The backend returned no schema.');
	// HotChocolate includes schema-search helpers with reserved names in introspection.
	// They are not application types and must not enter GraphQL code generation.
	const standardIntrospection = new Set(introspectionTypes.map((type) => type.name));
	result.data.__schema.types = result.data.__schema.types.filter(
		(type) => !type.name.startsWith('__') || standardIntrospection.has(type.name)
	);
	return { schema: buildClientSchema(result.data), url };
}
