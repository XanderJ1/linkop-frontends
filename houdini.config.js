// Houdini's browser runtime imports this file, so it must not use Node-only APIs.
/** @type {import('houdini').ConfigFile} */
export default {
	// In development, requests go through the Vite proxy in vite.config.ts to avoid CORS.
	url: import.meta.env?.DEV
		? '/graphql'
		: (import.meta.env?.VITE_APP_SERVER_API_URL ??
			globalThis.process?.env?.VITE_APP_SERVER_API_URL),
	schemaPath: './schema.graphql',
	runtimeDir: '.houdini',
	plugins: { 'houdini-svelte': {} },
	scalars: {
		UUID: { type: 'string' },
		DateTime: { type: 'string' }
	}
};
