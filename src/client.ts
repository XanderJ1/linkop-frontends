import { HoudiniClient } from '$houdini';
import { auth } from '#stores/auth.store.svelte.js';

export default new HoudiniClient({
	// Query callers handle rejected requests; include GraphQL failures in that path.
	throwOnError: { operations: ['query'] },
	fetchParams({ metadata }) {
		// Public pages (event register/accept links) must render without a token
		if (metadata?.public || !auth.accessToken) return {};

		return {
			headers: { Authorization: `Bearer ${auth.accessToken}` }
		};
	}
});
